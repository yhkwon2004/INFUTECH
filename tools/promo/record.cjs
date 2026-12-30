const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const T0 = Date.now(); const marks = [];
const mark = (n) => { marks.push([n, ((Date.now() - T0) / 1000).toFixed(1)]); console.log(n, marks[marks.length - 1][1]); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function cap(page, title, sub = '') {
  await page.evaluate(([t, s]) => {
    let el = document.getElementById('__cap');
    if (!el) {
      el = document.createElement('div'); el.id = '__cap';
      el.style.cssText = 'position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:99999;background:rgba(15,27,51,.93);color:#fff;padding:16px 30px;border-radius:14px;font-family:"Pretendard Variable",Pretendard,sans-serif;text-align:center;box-shadow:0 12px 32px rgba(15,27,51,.3);transition:opacity .35s;max-width:1180px;letter-spacing:-0.01em;pointer-events:none';
      document.body.appendChild(el);
    }
    el.style.opacity = 0;
    setTimeout(() => { el.innerHTML = `<div style="font-size:27px;font-weight:700">${t}</div>` + (s ? `<div style="font-size:18px;color:#cbd5e1;margin-top:6px">${s}</div>` : ''); el.style.opacity = 1 }, 300);
  }, [title, sub]);
}
const hideCap = (page) => page.evaluate(() => { const el = document.getElementById('__cap'); if (el) el.style.opacity = 0 });
const ring = (loc) => loc.evaluate((el) => { el.style.transition = 'box-shadow .3s'; el.style.boxShadow = '0 0 0 4px rgba(37,99,235,.55)' });

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });   // 제품 장면의 영상 자동 재생
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, storageState: 'state.json',
    recordVideo: { dir: 'raw', size: { width: 1600, height: 900 } } });
  const p = await ctx.newPage();
  mark('start');
  await p.goto('http://localhost:8800/title.html'); mark('title'); await wait(6500);
  await p.goto('http://localhost:8800/problem.html'); mark('problem'); await wait(8000);
  await p.goto('http://localhost:8800/device.html'); mark('device'); await wait(13500);   // 실제 제품 사진 → 3D 설계 렌더
  await p.goto('http://localhost:8800/live.html'); mark('live'); await wait(11200);       // 실제 시연 촬영

  // ── 간호사 대시보드 ─────────────────────────────
  await p.goto('http://localhost:5175/'); await p.waitForSelector('text=병동 현황'); await wait(1200); mark('ward');
  await cap(p, '간호사실에서 병동 전체를 한 화면에', '침상마다 잔량 · 유속 · 끝나는 시간 — 보드가 보낸 실제 데이터'); await wait(5500);
  await cap(p, '보드 안의 AI가 1초마다 유속 패턴을 판정합니다', '4×4 유속 패턴 → CNN → 정상 · 급속 · 폐색'); await wait(4500);

  // 급속 주입 발생 (301A-1 CH1: 클램프 풀림을 흉내)
  spawnSync('python3', ['sim.py', 'inject', 'IVP-3A-01', '1', 'FREE_FLOW', '--dur', '900', '--mag', '3.0'], { cwd: '/home/user/infutech/simulator' });
  mark('inject');
  await cap(p, '301A-1 · 수액이 갑자기 빨리 들어가기 시작합니다', '클램프가 풀린 상황'); 
  await p.waitForSelector('text=급속 주입 의심', { timeout: 40000 }); mark('alarm');
  await wait(600);
  await cap(p, '수 초 만에 경보 — 침상이 빨갛게, 알림음과 함께', 'AI 판정 확률과 서버 재검증 결과를 한 줄로'); await wait(5500);

  const card = p.locator('main button', { hasText: '301A-1' }).first();
  await hideCap(p); await card.click(); await wait(2200); mark('drawer');
  await cap(p, '침상을 누르면 상세', '잔량 · 유속 그래프와 AI 판정 확률'); await wait(4200);
  const why = p.locator('div.fixed.inset-0 button:has-text("근거")').first();
  if (await why.count()) { await why.click(); await wait(400); }
  await cap(p, '근거 — AI가 본 최근 16초 유속 패턴', '빨강 = 기준보다 빠름'); await wait(4000);
  await p.locator('div.fixed.inset-0 button:has-text("확인 · 조치")').first().click(); mark('ack');
  await cap(p, '확인 · 조치 → 보드로 확인 명령이 내려가고 회복을 감시', '누가 언제 조치했는지 간호 기록에 자동으로'); await wait(4500);
  await p.mouse.click(300, 450); await wait(500);

  // ── 환자 앱 ─────────────────────────────────────
  await p.goto('http://localhost:8800/phone.html'); mark('phone'); await wait(5500);
  await p.evaluate(() => { document.getElementById('step').textContent = '▶ 301A-2 이철수 님이 간호사를 부릅니다' });
  await wait(1500); await p.mouse.click(375, 805); await wait(1300); await p.mouse.click(442, 499); mark('call');
  await wait(2200);
  await p.evaluate(() => { document.getElementById('step').textContent = '✓ 간호사 대시보드로 즉시 전달' });
  await wait(2000);

  // ── 다시 대시보드: 호출 수신 ─────────────────────
  await p.goto('http://localhost:5175/'); await p.waitForSelector('text=병동 현황'); await wait(1000); mark('ward2');
  await cap(p, '환자 호출이 간호사실에 바로 도착', '담당 간호사 지정 · 확인까지 한 번에'); await wait(5000);
  await p.goto('http://localhost:5175/stats'); await wait(1200); mark('stats');
  await cap(p, '통계 · 업무량', '간호사별 긴급 · 30분 내 교체 · 미확인 알림'); await wait(4500);

  await p.goto('http://localhost:8800/closing.html'); mark('closing'); await wait(9000);
  mark('end');
  await ctx.close(); await b.close();
  require('fs').writeFileSync('marks.json', JSON.stringify(marks));
})();
