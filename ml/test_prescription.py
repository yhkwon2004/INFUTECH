"""처방 변경 회귀 검사. ml/에서 python -m unittest test_prescription 으로 실행한다."""
import json
import subprocess
import unittest

from golden import OUT, ROOT, sample_row
from infu.core import Channel, T_SETTLE_MAX, T_WARM, T_WARM_RX, WINDOW


class PrescriptionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.weights = json.loads((ROOT / "artifacts/model.json").read_text())["float"]
        cls.vectors = []
        subprocess.run(["make", "-C", str(OUT.parent), "test_golden"], check=True)

    def start(self, rx):
        self.ch = Channel(self.weights, rx_mlh=rx)
        self.initial_rx = rx or 0
        self.weight = 530.0
        self.rows = []

    def prescribe(self, rx, drip=20):
        self.rows.append(f"RX {rx or 0} {drip}")
        self.ch.set_prescription(rx, drip_set=drip)

    def advance(self, rate, seconds):
        events = []
        for _ in range(seconds):
            self.weight -= rate / 3600
            self.out = self.ch.step(self.weight)
            self.rows.append(sample_row(self.weight, self.out))
            events.extend(self.out.events)
        return events

    def tearDown(self):
        self.vectors.append(f"CASE {self._testMethodName} 30 500 {self.initial_rx} 20 {self.ch.t}")
        self.vectors.extend(self.rows)

    @classmethod
    def tearDownClass(cls):
        # 같은 입력, 명령 순서와 Python의 매초 기대 출력을 C 코어에 그대로 대조한다.
        text = "\n".join(cls.vectors) + "\n"
        subprocess.run([str(OUT.parent / "test_golden"), "-"], input=text, text=True, check=True)
        # 웹 데모의 이식본(web/src/edge/core.ts)도 같은 벡터로 검사한다: cd web && npm test
        if text.count("CASE ") == len(unittest.defaultTestLoader.getTestCaseNames(cls)):
            OUT.with_name("golden_rx.txt").write_text(text)

    def test_nonfinite_readings_are_held(self):
        self.start(90)
        self.advance(90, 210)
        before = self.out
        for invalid in (float("nan"), float("inf"), float("-inf")):
            out = self.ch.step(invalid)
            self.rows.append(sample_row(invalid, out))
            self.assertEqual(out.events, ["HELD"])
            self.assertEqual((out.w, out.flow_mlh, out.fsm), (before.w, before.flow_mlh, before.fsm))
        self.assertEqual(self.advance(90, 30), [])
        self.assertGreater(self.out.eta_s, 0)

    def test_change_discards_old_evidence(self):
        self.start(90)
        self.advance(90, 240)
        self.advance(270, 12)
        self.assertEqual(self.out.fsm, "SUSPECT")
        self.prescribe(270)
        self.assertEqual((self.ch.m, self.ch.k_confirm), (3, 6))
        self.assertEqual((self.ch.fsm, self.ch.run, self.ch.n_states), ("MONITOR", 0, 0))
        self.advance(270, self.ch.m)
        self.assertEqual(self.out.eta_s, -1)
        self.advance(270, 1)
        self.assertGreater(self.out.eta_s, 0)
        self.assertEqual(self.advance(270, 70 - self.ch.m), [])
        self.assertEqual(self.out.label, "NORMAL")
        self.assertEqual(self.advance(90, 60), ["ALARM_OCCLUSION"])

    def test_duplicate_config_and_latched_alarm(self):
        self.start(90)
        self.advance(90, 240)
        self.advance(270, 12)
        self.assertEqual(self.out.fsm, "SUSPECT")
        self.prescribe(90)
        self.assertEqual(self.ch.run, self.out.run)
        self.assertEqual(self.advance(270, 10), ["ALARM_FREE_FLOW"])
        self.prescribe(270)
        self.advance(270, 40)
        self.assertEqual(self.out.fsm, "ALARM")
        self.rows.append("ACK")
        self.ch.ack()
        self.prescribe(180)
        self.advance(180, WINDOW)
        self.assertEqual(self.out.fsm, "RECOVER")
        self.assertEqual(self.advance(180, 20), ["RECOVERED"])

    def test_sharp_reduction(self):
        self.start(1500)
        self.advance(1500, 240)
        self.prescribe(10)
        self.assertEqual(self.advance(10, 90), [])
        self.assertAlmostEqual(self.out.flow_mlh, 10, delta=0.2)

    def test_rx_during_calibration(self):
        self.start(None)
        self.advance(90, 60)
        self.assertEqual(self.out.phase, "CALIB")
        self.prescribe(270)
        self.assertEqual(self.advance(270, T_WARM_RX - 60), [])
        self.assertEqual(self.advance(270, 1), ["MONITOR_START"])
        self.assertEqual(self.ch.vn, 270 / 3600)
        self.assertEqual(self.advance(270, 40), [])

    def test_rx_after_calibration_retry(self):
        self.start(None)
        self.assertIn("CALIB_RETRY", self.advance(0, 1 + T_WARM + T_SETTLE_MAX))
        self.prescribe(90)
        self.assertEqual(self.advance(90, 1), ["MONITOR_START"])
        self.assertEqual(self.advance(90, 40), [])

    def test_auto_to_rx_and_back(self):
        self.start(None)
        self.advance(120, 200)
        self.assertEqual(self.out.phase, "MONITOR")
        self.prescribe(270)
        self.assertEqual(self.advance(270, 50), [])
        self.prescribe(270, 60)
        self.assertEqual((self.ch.m, self.ch.k_confirm), (1, 4))
        self.assertEqual(self.advance(270, 40), [])
        self.prescribe(None)
        self.assertEqual(self.advance(90, 1), [])
        self.assertEqual(self.out.phase, "CALIB")
        self.assertEqual(self.advance(90, 200), ["MONITOR_START"])
        self.assertAlmostEqual(self.ch.vn * 3600, 90, delta=3)
