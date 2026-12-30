#!/usr/bin/env python3
"""INFU RETRO 폴대 시뮬레이터 — 하드웨어 없이 서비스 전체를 돌려 보기 위한 가상 장치.

· 장치 안의 계산은 펌웨어와 같은 기준 파이프라인(ml/infu/core.py)과 학습된 CNN 가중치를 그대로 쓴다.
  (C 펌웨어는 같은 골든 벡터로 이 파이썬 코드와 0 불일치가 확인되어 있다.)
· 로드셀 신호는 학습에 쓴 물리 가정(방울 갱신 과정·느린 흔들림·크리프·잡음)을 1초씩 스트리밍으로 만든다.
· MQTT 계약은 docs/ARCHITECTURE.md 와 같다: telemetry(2초) · event(QoS1) · status(retained+LWT) · cmd 구독.

사용:
  python sim.py                         # 시연 폴대 9대(IVP-3A-01~09), 실시간
  python sim.py --speed 5 --scenario demo
  python sim.py inject IVP-3A-03 1 FREE_FLOW --dur 300    # 실행 중인 시뮬레이터에 이상 주입
  python sim.py inject IVP-3A-07 0 CALL                    # 침상 호출 버튼
  python sim.py inject IVP-3A-04 1 BACKFLOW --dur 30       # 역류 (무게 역증가) · FORCE: 줄 당김
  python sim.py inject IVP-3A-06 0 FALL --dur 60           # 폴대 전도 (60초 뒤 다시 세움)
  python sim.py inject IVP-3A-08 0 LEAVE                   # 폴대 제거 (브로커에서 빠짐) · JOIN: 다시 참여
"""
from __future__ import annotations

import argparse
import json
import pathlib
import random
import sys
import threading
import time

import numpy as np
import paho.mqtt.client as mqtt

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "ml"))
from infu.core import Channel, PoleGuard  # noqa: E402
from infu.model import fast_forward  # noqa: E402
from infu.signals import DROP_G  # noqa: E402

FW = "sim-1.1.0"
FILLS: dict = {}   # (폴대, 채널) → 처음 남은 비율 (--fill IVP-3A-01:1=0.62)
PREFIX = "infu/v1/pole"
FLEET = "infu/v1/fleet/cmd"                              # 모든 폴대 공통 명령 (announce 등)
_m = json.loads((ROOT / "ml/artifacts/model.json").read_text())
MODEL_ID = f"cnn{_m['params']}-{_m['trained_at'][:10].replace('-', '')}"     # 펌웨어 INFU_MODEL_ID 와 같은 식별자


class BagPhysics:
    """한 갈고리에 걸린 수액백의 무게를 1초씩 만든다 (signals.py와 같은 가정의 스트리밍 판)."""

    def __init__(self, rng: np.random.Generator, bag_ml: float, tare_g: float, rate_mlh: float, drip_set: int,
                 fill: float = 1.0):
        self.rng, self.tare, self.rate = rng, tare_g, rate_mlh
        self.drop_g = DROP_G.get(drip_set, 0.05)
        self.liquid = bag_ml * fill                     # 남은 수액 [g] (밀도 1)
        self.noise = rng.uniform(0.02, 0.05)
        self.creep, self.creep_tau = rng.uniform(0, 1.5), rng.uniform(120, 600)
        self.drift = rng.uniform(0.05, 0.2)
        self.walk = 0.0
        self.acc = 0.0                                   # 방울 갱신 과정 누적 [방울]
        self.next_mark = rng.gamma(4.0, 0.25)
        self.t = 0
        self.mult, self.mult_until = 1.0, -1            # 이상(급속·폐색) 배율
        self.touch, self.touch_until = 0.0, -1
        self.bump: list[float] = []
        self.extra, self.back_rate, self.back_until = 0.0, 0.0, -1   # 역류 · 외력으로 더해진 무게 [g]
        self.spread = 0.0                               # 이번 1초 안의 흔들림 폭 [g]

    def step(self) -> float:
        self.t += 1
        # 느린 흔들림: 학습 신호(rate_profile)와 같은 크기(표준편차 ≈ 0.25 × drift)의 AR(1) 과정
        self.walk = 0.995 * self.walk + self.rng.normal(0, 0.025)
        m = 1.0 + float(np.clip(self.walk, -1, 1)) * self.drift
        if self.t < self.mult_until:
            m = self.mult
        if self.t < self.back_until:                     # 역류: 수액이 내려가지 않고 무게가 도로 는다
            m = 0.0; self.extra += self.back_rate
        if self.liquid > 0:
            self.acc += self.rate / 3600.0 * max(m, 0.0) / self.drop_g
            while self.acc >= self.next_mark and self.liquid > 0:
                self.liquid = max(0.0, self.liquid - self.drop_g)
                self.next_mark += self.rng.gamma(4.0, 0.25)
        w = self.tare + self.liquid + self.extra + self.creep * np.exp(-self.t / self.creep_tau)
        self.spread = abs(float(self.rng.normal(0, 2 * self.noise)))
        if self.t < self.touch_until:
            w += self.touch
        if self.bump:
            b = self.bump.pop(0); w += b; self.spread += 4 * abs(b)
        return float(w + self.rng.normal(0, self.noise))

    def anomaly(self, kind: str, dur: int, mag: float | None = None):
        if kind == "FREE_FLOW":
            self.mult = mag or self.rng.uniform(2.0, 3.5)
        elif kind == "OCCLUSION":
            self.mult = mag if mag is not None else self.rng.uniform(0.0, 0.2)
        self.mult_until = self.t + dur

    def clear(self):
        self.mult_until = -1; self.back_until = -1; self.extra = 0.0


class Pole:
    def __init__(self, pole_id: str, client: mqtt.Client, rng: np.random.Generator, weights: dict, speed: float,
                 low_bag: bool = False):
        self.id, self.c, self.rng, self.W, self.speed = pole_id, client, rng, weights, speed
        self.boot = f"{int(time.time()) % 100000:05d}"
        self.seq = 0
        self.ch = [Channel(weights, cnn=fast_forward) for _ in range(4)]
        self.guard = PoleGuard()                         # 폴대 단위 충격 · 전도
        self.fall_left = 0                               # 넘어져 있는 남은 시간 [s]
        self.left = False                                # leave 로 빠진 상태
        self.bags: list[BagPhysics | None] = [None] * 4
        self.last: list = [None] * 4
        self.bat = float(rng.uniform(45, 100)); self.usb = bool(rng.random() < 0.3)
        self.rssi = int(rng.integers(-72, -48))
        self.low_bag = low_bag
        self.lock = threading.Lock()

    # ---------- MQTT ----------
    def topic(self, kind): return f"{PREFIX}/{self.id}/{kind}"

    def publish(self, kind, payload, qos=0, retain=False):
        if self.left: return
        self.c.publish(self.topic(kind), json.dumps(payload, ensure_ascii=False, separators=(",", ":")), qos=qos, retain=retain)

    def online(self):
        self.left = False
        self.publish("status", {"online": True, "fw": FW, "boot": self.boot, "ip": "sim", "chip": "simulator",
                                "model": MODEL_ID, "nch": 4, "use": 15, "tel": 2}, qos=1, retain=True)

    def leave(self):
        """제거: removed 를 알리고 retained 자기소개를 지운다 (펌웨어 leaveBroker 와 같은 순서)."""
        self.publish("status", {"online": False, "removed": True, "fw": FW, "boot": self.boot}, qos=1)
        if isinstance(self.c, mqtt.Client): self.c.publish(self.topic("status"), "", qos=1, retain=True)
        self.left = True
        log(self.id, "브로커에서 빠짐 (leave)")

    def on_cmd(self, cmd: dict):
        t, i = cmd.get("type"), int(cmd.get("ch", 0)) - 1
        with self.lock:
            if t == "config" and 0 <= i < 4:
                rx = float(cmd.get("rx") or 0) or None
                bag, tare, drip = float(cmd.get("bag", 500)), float(cmd.get("tare", 30)), int(cmd.get("drip", 20))
                self.ch[i].set_prescription(rx, bag_ml=bag, tare_g=tare, drip_set=drip)
                if self.bags[i] is None:                     # 간호사가 백을 건다
                    fill = FILLS.get((self.id, i + 1)) or (0.08 if self.low_bag and i == 0 else float(self.rng.uniform(0.35, 1.0)))
                    rate = rx or float(self.rng.uniform(60, 160))
                    self.bags[i] = BagPhysics(self.rng, bag, tare, rate, drip, fill)
                elif rx:
                    self.bags[i].rate = rx
                log(self.id, f"CH{i + 1} 처방 수신 · {bag:.0f} mL · {('%.0f mL/h' % rx) if rx else '자가측정'} · {drip} gtt/mL")
            elif t == "ack" and i < 0:
                self.guard.ack(); self.fall_left = 0
                log(self.id, "폴대 전도 알림 확인(ACK)")
            elif t == "announce":
                self.online()
            elif t == "leave":
                self.leave()
            elif t == "ack" and 0 <= i < 4:
                self.ch[i].ack()
                if self.bags[i]: self.bags[i].clear()       # 간호사가 원인을 처치했다고 본다
                log(self.id, f"CH{i + 1} 알림 확인(ACK) → RECOVER")
            elif t == "reset" and 0 <= i < 4:
                self.bags[i] = None
                log(self.id, f"CH{i + 1} 투여 종료 · 백 제거")
            elif t == "tare":
                log(self.id, f"CH{i + 1} 영점 명령 (시뮬레이터는 기록만)")
            elif t == "buzzer":
                log(self.id, f"부저 {'켜짐' if cmd.get('on') else '꺼짐'}")

    def inject(self, d: dict):
        kind, i = d.get("kind"), int(d.get("ch", 0)) - 1
        with self.lock:
            if kind == "CALL":
                self.event(-1, "CALL_BUTTON"); return
            if kind == "BATTERY":
                self.bat, self.usb = 12.0, False; return
            if kind == "FALL":
                self.fall_left = int(d.get("dur", 60)); log(self.id, f"주입: 폴대 전도 {self.fall_left}s"); return
            if kind == "LEAVE":
                self.leave(); return
            if kind == "JOIN":
                self.online(); log(self.id, "다시 참여 (join)"); return
            b = self.bags[i] if 0 <= i < 4 else None
            if b is None:
                log(self.id, f"CH{i + 1} 백이 없어 주입 무시"); return
            dur = int(d.get("dur", 300))
            if kind in ("FREE_FLOW", "OCCLUSION"):
                b.anomaly(kind, dur, d.get("mag"))
            elif kind == "BACKFLOW":
                b.back_rate, b.back_until = float(d.get("mag") or 0.5), b.t + min(dur, 60)
            elif kind == "FORCE":
                b.extra += float(d.get("mag") or 12)
            elif kind == "TOUCH":
                b.touch, b.touch_until = float(d.get("mag", 40)), b.t + int(d.get("dur", 4))
            elif kind == "BUMP":
                n = np.arange(12); b.bump = list(float(d.get("mag", 8)) * np.exp(-n / 2.5) * np.sin(2 * np.pi * 1.3 * n))
            elif kind == "REMOVE":
                self.bags[i] = None
            log(self.id, f"CH{i + 1} 주입: {kind} {dur}s")

    def event(self, i: int, typ: str, o=None):
        self.seq += 1
        e = {"id": f"{self.id}-{self.boot}-{self.seq}", "ts": int(time.time() * 1000), "ch": i + 1, "type": typ}
        if o is not None:
            ch = self.ch[i]
            if ch.last_probs is not None: e["p"] = [round(float(x), 4) for x in ch.last_probs]
            e["pat"] = [int(x) for x in ch.ring]
            e["w"], e["flow"], e["rem"] = round(o.w, 2), round(o.flow_mlh, 1), round(o.remaining_ml, 1)
        self.publish("event", e, qos=1)
        if typ not in ("HELD",):
            log(self.id, f"이벤트 {typ}" + (f" CH{i + 1}" if i >= 0 else ""))

    # ---------- 1초 주기 ----------
    def tick(self):
        with self.lock:
            zs, sps = [], []
            for i in range(4):
                z = self.bags[i].step() if self.bags[i] else 0.0
                sp = self.bags[i].spread if self.bags[i] else 0.05
                if self.fall_left > 0:                   # 넘어진 폴대: 로드셀 축이 누워 갈고리 자중까지 빠진다
                    z, sp = -10.0 + float(self.rng.normal(0, 0.3)), 0.4
                zs.append(z); sps.append(sp)
            if self.fall_left > 0: self.fall_left -= 1
            for ev in self.guard.step(zs, sps):
                self.event(-1, ev)
            for i in range(4):
                z = zs[i]
                o = self.ch[i].step(z)
                self.last[i] = o
                for ev in o.events:
                    if ev in ("HELD", "CALIB_RETRY"):
                        continue
                    self.event(i, ev, o)
            self.bat = min(100.0, self.bat + 0.004) if self.usb else max(0.0, self.bat - 0.0015)
            self.seq += 1

    def telemetry(self):
        chs = []
        with self.lock:
            for i, o in enumerate(self.last):
                if o is None or "HELD" in o.events: continue
                d = {"i": i + 1, "ph": o.phase, "w": round(o.w or 0.0, 2), "flow": round(o.flow_mlh, 1),
                     "rem": round(max(o.remaining_ml, 0.0), 1),
                     "eta": -1 if o.eta_s < 0 else round(o.eta_s / self.speed),
                     "fsm": o.fsm, "lab": o.label or ""}
                if o.probs is not None: d["p"] = [round(float(x), 4) for x in o.probs]
                if o.alarm: d["alm"] = o.alarm
                chs.append(d)
            mv = int(3300 + 9 * self.bat)
            self.publish("telemetry", {"ts": int(time.time() * 1000), "seq": self.seq, "fw": FW,
                                       "bat": {"pct": int(self.bat), "mv": mv, "chg": self.usb and self.bat < 99, "usb": self.usb},
                                       "rssi": self.rssi + int(self.rng.integers(-3, 4)), "ai": MODEL_ID,
                                       "pole": "FALL" if self.guard.fallen else "OK", "ch": chs})


class HttpTransport:
    """MQTT 대신 HTTPS로 서버(/api/v1/device)에 보낸다 — 서버리스 배포용. 응답의 cmds 를 폴대에 전달."""

    def __init__(self, base: str, key: str, poles: dict):
        from concurrent.futures import ThreadPoolExecutor
        self.base, self.key, self.poles = base.rstrip("/"), key, poles
        self.pool = ThreadPoolExecutor(max_workers=8)

    def publish(self, topic, body, qos=0, retain=False):
        _, _, _, pid, kind = topic.split("/")
        self.pool.submit(self._post, pid, kind, body)

    def _post(self, pid, kind, body):
        import urllib.request
        req = urllib.request.Request(f"{self.base}/api/v1/device/{pid}/{kind}", data=body.encode(), method="POST",
                                     headers={"Content-Type": "application/json", "X-Device-Key": self.key})
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                for cmd in json.loads(r.read() or b"{}").get("cmds", []):
                    self.poles[pid].on_cmd(cmd)
        except Exception as e:  # noqa: BLE001
            log(pid, f"전송 실패 {kind}: {e}")


def start_control(poles: dict, port: int):
    """HTTPS 모드에는 MQTT 브로커가 없으므로, 이상 주입은 로컬 제어 포트로 받는다 (127.0.0.1 전용)."""
    import threading
    from http.server import BaseHTTPRequestHandler, HTTPServer

    class H(BaseHTTPRequestHandler):
        def do_POST(self):
            d = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            p = poles.get(d.get("pole"))
            if p: p.inject(d)
            self.send_response(200 if p else 404); self.end_headers()

        def log_message(self, *_): pass

    srv = HTTPServer(("127.0.0.1", port), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    log("sim", f"이상 주입 제어: http://127.0.0.1:{port}")


def log(pid, msg):
    print(time.strftime("%H:%M:%S"), f"[{pid}]", msg, flush=True)


DEMO = [  # (시뮬레이션 초, 폴대, 채널, 종류, 지속)  — MONITOR 진입(약 2~6분) 뒤에 일어나도록
    (90, "IVP-3A-07", 0, "CALL", 0),
    (420, "IVP-3A-03", 1, "FREE_FLOW", 400),
    (480, "IVP-3A-02", 1, "BUMP", 0),
    (600, "IVP-3A-05", 1, "OCCLUSION", 500),
    (660, "IVP-3A-01", 2, "TOUCH", 5),
]


def run(args):
    W = json.loads((ROOT / "ml/artifacts/model.json").read_text())["float"]
    rng = np.random.default_rng(args.seed)
    ids = args.poles or [f"IVP-3A-{i:02d}" for i in range(1, 10)]
    poles: dict[str, Pole] = {}

    if args.http:
        c = HttpTransport(args.http, args.key or "", poles)
    else:
        c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"infu-sim-{random.randint(0, 99999)}")
        if args.user: c.username_pw_set(args.user, args.password)

    def on_connect(cl, *_):
        cl.subscribe(f"{PREFIX}/+/cmd", qos=1)
        cl.subscribe(FLEET, qos=1)
        cl.subscribe("infu/v1/sim/+/inject", qos=1)
        for p in poles.values():
            if not p.left: p.online()
        log("sim", f"브로커 연결 · 폴대 {len(poles)}대")

    def on_message(cl, _ud, msg):
        parts = msg.topic.split("/")
        try:
            d = json.loads(msg.payload)
        except ValueError:
            return
        if msg.topic == FLEET:                           # 공통 명령은 참여 중인 모든 폴대가 받는다
            if d.get("type") in ("announce", "buzzer", "interval"):
                for q in poles.values():
                    if not q.left: q.on_cmd(d)
            return
        p = poles.get(parts[3])
        if p is None: return
        if parts[-1] == "cmd": p.on_cmd(d)
        elif parts[-1] == "inject": p.inject(d)

    if not args.http:
        c.on_connect, c.on_message = on_connect, on_message
    for pid in ids:
        # 각 폴대는 LWT를 따로 가질 수 없어(클라이언트 1개) 종료 시 offline을 직접 보낸다
        poles[pid] = Pole(pid, c, np.random.default_rng(rng.integers(1 << 31)), W, args.speed,
                          low_bag=(pid == "IVP-3A-09"))
    if args.http:
        for p in poles.values(): p.online()
        log("sim", f"HTTPS 전송 → {args.http} · 폴대 {len(poles)}대")
        start_control(poles, args.control_port)
    else:
        host, port = args.broker.split(":") if ":" in args.broker else (args.broker, "1883")
        c.connect(host, int(port), keepalive=20)
        c.loop_start()

    sched = sorted(DEMO) if args.scenario == "demo" else []
    t, step_dt = 0, 1.0 / args.speed
    nxt = time.monotonic()
    try:
        while True:
            t += 1
            for p in poles.values(): p.tick()
            if t % 2 == 0:
                for p in poles.values(): p.telemetry()
            while sched and sched[0][0] <= t:
                _, pid, ch, kind, dur = sched.pop(0)
                if pid in poles: poles[pid].inject({"ch": ch, "kind": kind, "dur": dur})
            nxt += step_dt
            time.sleep(max(0.0, nxt - time.monotonic()))
    except KeyboardInterrupt:
        pass
    finally:
        for p in poles.values():
            p.publish("status", {"online": False, "fw": FW, "boot": p.boot}, qos=1, retain=True)
        time.sleep(0.3)
        if not args.http: c.loop_stop(); c.disconnect()


def inject(args):
    d = {"ch": args.ch, "kind": args.kind, "dur": args.dur}
    if args.mag is not None: d["mag"] = args.mag
    try:                                        # HTTPS 모드 시뮬레이터면 로컬 제어 포트로 (프록시 설정은 무시)
        import urllib.request
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        body = json.dumps({"pole": args.pole, **d}).encode()
        opener.open(urllib.request.Request(f"http://127.0.0.1:{args.control_port}/", data=body, method="POST"), timeout=3)
        print("주입:", args.pole, d); return
    except OSError:
        pass                                    # 제어 포트가 없으면 MQTT 로
    host, port = args.broker.split(":") if ":" in args.broker else (args.broker, "1883")
    c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"infu-inject-{random.randint(0, 999999)}")
    if args.user: c.username_pw_set(args.user, args.password)
    ready = threading.Event()
    c.on_connect = lambda *_: ready.set()
    try:
        c.connect(host, int(port))
    except OSError as e:
        sys.exit(f"브로커 {host}:{port} 에 연결할 수 없습니다: {e}")
    c.loop_start()
    try:
        # CONNACK 을 받은 뒤에 발행한다 — 그 전에 보낸 PUBLISH 는 내장 브로커(Moquette)가 처리하지 못해 멈춘다
        if not ready.wait(5): sys.exit(f"브로커 {host}:{port} 연결 응답 없음")
        info = c.publish(f"infu/v1/sim/{args.pole}/inject", json.dumps(d), qos=1)
        info.wait_for_publish(5)
        if not info.is_published(): sys.exit("주입 전송 실패: 브로커가 5초 안에 확인하지 않았습니다")
    finally:
        c.loop_stop(); c.disconnect()
    print("주입:", args.pole, d)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--broker", default="localhost:1883")
    ap.add_argument("--http", help="MQTT 대신 HTTPS 서버 주소 (예: https://infutech-server.vercel.app)")
    ap.add_argument("--key", help="장치 키 (서버의 DEVICE_KEY)")
    ap.add_argument("--control-port", type=int, default=8899, help="HTTPS 모드 이상 주입 제어 포트 (inject 에도 사용)")
    ap.add_argument("--user"); ap.add_argument("--password")
    sub = ap.add_subparsers(dest="cmd")
    r = sub.add_parser("run"); i = sub.add_parser("inject")
    for p in (ap, r):
        p.add_argument("--speed", type=float, default=1.0, help="시뮬레이션 배속 (1 = 실시간)")
        p.add_argument("--scenario", choices=["none", "demo"], default="demo")
        p.add_argument("--seed", type=int, default=7)
        p.add_argument("--poles", nargs="*")
    i.add_argument("pole"); i.add_argument("ch", type=int)
    i.add_argument("kind", choices=["FREE_FLOW", "OCCLUSION", "BACKFLOW", "FORCE", "TOUCH", "BUMP", "REMOVE", "CALL", "BATTERY",
                                    "FALL", "LEAVE", "JOIN"])
    i.add_argument("--dur", type=int, default=300); i.add_argument("--mag", type=float)
    for p in (ap, r):
        p.add_argument("--fill", action="append", default=[], help="처음 남은 비율 지정: 폴대:채널=비율 (여러 번)")
    a = ap.parse_args()
    for f in getattr(a, "fill", []) or []:
        k, v = f.split("="); pid, c = k.split(":"); FILLS[(pid, int(c))] = float(v)
    inject(a) if a.cmd == "inject" else run(a)
