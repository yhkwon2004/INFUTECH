"""web/에서 npm run pair:build 후 python3 pair/tests/flow.py 실행.

Python Playwright와 Chromium이 필요하다. 실제 병동으로 요청하지 않고 로컬 포트를 자동 배정한다.
"""
from contextlib import contextmanager
from pathlib import Path
from shutil import which
from subprocess import PIPE, Popen

from playwright.sync_api import expect, sync_playwright

PAIR = Path(__file__).resolve().parents[1]


@contextmanager
def isolated_demo():
    if not (PAIR / "dist/index.html").is_file():
        raise RuntimeError("먼저 web/에서 npm run pair:build 를 실행하세요.")
    startup = """
        import { createPairServer } from './server/index.mjs'
        const server = createPairServer({previewHost: ''})
        server.listen(0, '127.0.0.1', () => console.log(server.address().port))
    """
    with Popen(["node", "--input-type=module", "-e", startup], cwd=PAIR, stdout=PIPE, text=True) as process:
        try:
            port = int(process.stdout.readline())
            yield f"http://127.0.0.1:{port}"
        finally:
            process.terminate()


def snapshot(page):
    # 화면에서 숨기는 것만으로는 충분하지 않으므로 브라우저가 받은 데이터도 검사한다.
    return page.evaluate("""async () => {
        const res = await fetch('api/v1/state', {headers:{'X-Infulab':'1'}})
        if (!res.ok) throw Error('조회 실패')
        return res.json()
    }""")


def click(scope, label):
    scope.get_by_role("button", name=label, exact=True).click()


def single_bed(page, bed_id):
    state = snapshot(page)
    assert [bed["id"] for bed in state["beds"]] == [bed_id]
    return state["beds"][0]


def locked(page):
    state = snapshot(page)
    assert state["beds"] == [] and not state.get("sharedUntil")
    assert not state.get("pairingCode") and not state.get("issued")
    expect(page.locator(".hero")).to_have_count(0)
    expect(page.locator("footer button")).to_have_count(0)


def read_code(page, test_id):
    field = page.get_by_test_id(test_id)
    expect(field).to_be_visible()
    digits = "".join(c for c in field.inner_text() if c.isdigit())
    assert len(digits) == 6
    return digits


def connect(page, code, *, guardian=False, replay=False):
    label, submit = ("연결 코드", "연결하기") if guardian else ("병동 연결 코드", "내 정보 연결")
    page.get_by_label(label, exact=True).fill(code)
    with page.expect_response(lambda res: res.url.endswith("/api/v1/action")) as action:
        click(page, submit)
    if replay:
        assert action.value.status == 403
        locked(page)
    else:
        assert action.value.ok
        expect(page.locator(".hero")).to_be_visible()
    assert code not in page.url


def exercise(browser, root):
    errors = []
    pages = []

    def local_only(route):
        if route.request.url.startswith(root + "/"):
            route.continue_()
        else:
            errors.append("외부 요청")
            route.abort()

    def view(role, width, height):
        # browser.new_page는 호출마다 새 BrowserContext를 연다. 역할별 쿠키를 섞지 않는다.
        page = browser.new_page(viewport={"width": width, "height": height}, locale="ko-KR",
                                service_workers="block")
        pages.append(page)
        page.context.route("**/*", local_only)
        page.on("pageerror", lambda _: errors.append("화면 실행 오류"))
        page.goto(f"{root}/{role}/")
        if role == "nurse":
            expect(page.locator(".bed")).to_have_count(8)
        else:
            label = "병동 연결 코드" if role == "mobile" else "연결 코드"
            expect(page.get_by_label(label, exact=True)).to_be_visible()
            locked(page)
        return page

    nurse = view("nurse", 1180, 820)
    # 상태가 바뀌어도 용기·포트의 색은 유지되고 액체와 명시적인 상태 문구만 구분된다.
    colors = nurse.locator("button.bed").evaluate_all("""cards => cards.map(btn => {
        const svg = btn.querySelector('.iv svg')
        const liquid = svg.querySelector('linearGradient[id$="water"] stop')
        return [getComputedStyle(liquid).stopColor,
                getComputedStyle(svg.querySelector('g[stroke] path')).stroke,
                getComputedStyle(svg.querySelector('rect[height="10"]')).fill]
    })""")
    assert len({tuple(c[1:]) for c in colors}) == 1
    assert [colors[i][0] for i in [0, 1, 3]] == ['rgb(37, 99, 235)', 'rgb(217, 119, 6)', 'rgb(220, 38, 38)']
    expect(nurse.locator("button.bed.off .iv.unknown")).to_have_count(1)
    nurse.locator(".tab.priority").click()
    expect(nurse.locator("button.bed")).to_have_count(5)
    expect(nurse.locator("button.bed").first).to_contain_text("302-2")
    expect(nurse.locator("button.bed").nth(1)).to_contain_text("302-1")
    nurse.locator(".tab.calls").click()
    expect(nurse.locator("button.bed")).to_have_count(1)
    nurse.locator(".tab.all").click()
    nurse.get_by_title("목록으로 보기").click()
    expect(nurse.locator(".columns")).to_be_visible()
    nurse.get_by_title("카드로 보기").click()
    demo = view("mobile", 360, 800)
    click(demo, "가상 환자로 둘러보기")
    expect(demo.locator(".hero")).to_be_visible()
    single_bed(demo, "301-1")

    # 다른 브라우저에서 병동이 지정한 침상만 연동한다. 코드 재사용은 허용되지 않는다.
    patient = view("mobile", 390, 844)
    bed = nurse.locator("button.bed").filter(has_text="301-2")
    bed.click()
    click(nurse.get_by_role("dialog"), "환자 연결 코드 발급")
    patient_code = read_code(nurse, "patient-code")
    assert not snapshot(nurse).get("issued")
    connect(patient, patient_code)
    connect(view("mobile", 375, 812), patient_code, replay=True)
    nurse.keyboard.press("Escape")
    expect(nurse.get_by_role("dialog")).not_to_be_visible()
    patient.reload()
    expect(patient.locator(".hero")).to_be_visible()
    original = single_bed(patient, "301-2")
    assert original["name"] and original["drug"]
    assert original["name"] != single_bed(demo, "301-1")["name"]

    guardian = view("guardian", 360, 800)
    share = patient.get_by_role("button", name="보호자 공유")
    share.click()
    dialog = patient.get_by_role("dialog")
    click(dialog, "동의하고 1시간 공유")
    guardian_code = read_code(patient, "pair-code")
    locked(guardian)
    connect(guardian, guardian_code, guardian=True)
    expect(guardian.get_by_text("읽기 전용")).to_be_visible()
    connect(view("guardian", 320, 680), guardian_code, guardian=True, replay=True)
    patient.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    guardian.reload()
    expect(guardian.get_by_text("읽기 전용")).to_be_visible()
    shared = single_bed(guardian, "301-2")
    assert not shared.get("name") and not shared.get("drug") and shared.get("flowMlh") is None
    assert shared["volumeMl"] == original["volumeMl"] and shared["status"] == original["status"]
    assert not snapshot(guardian).get("pairingCode")
    expect(guardian.locator("body")).not_to_contain_text(original["name"])
    expect(guardian.locator("body")).not_to_contain_text(original["drug"])
    expect(guardian.locator("footer button")).to_have_count(0)

    click(patient, "간호사 호출")
    click(dialog, "호출하기")
    expect(guardian.get_by_text("간호사 확인 대기 중")).to_be_visible()
    nurse.locator(".tab.calls").click()
    expect(nurse.locator("button.bed")).to_have_count(2)
    expect(nurse.locator("button.bed").first).to_contain_text("302-1")
    click(nurse, "301-2 호출 확인")
    expect(nurse.locator("button.bed")).to_have_count(1)
    nurse.locator(".tab.all").click()
    for page in (patient, guardian):
        expect(page.get_by_text("간호사가 호출을 확인했습니다")).to_be_visible()
        assert single_bed(page, "301-2")["call"]["status"] == "ACKED"
    assert single_bed(demo, "301-1")["call"] is None

    for action, visible, hidden in (
        ("투여 일시 중지", ".noReading", ".amount"),
        ("투여 재개", ".amount", ".noReading"),
    ):
        bed.click()
        click(nurse.get_by_role("dialog"), action)
        for page in (patient, guardian):
            expect(page.locator(visible)).to_be_visible()
            expect(page.locator(hidden)).to_have_count(0)
        assert single_bed(demo, "301-1")["status"] == "RUNNING"

    # 보호자가 오프라인일 때 철회한 경우, 재연결해도 과거 공유 정보는 없어야 한다.
    guardian.context.set_offline(True)
    expect(guardian.locator(".connecting")).to_be_visible()
    expect(guardian.locator(".hero")).to_have_count(0)
    share.click()
    click(dialog, "공유 중단")
    expect(dialog).not_to_be_visible()
    guardian.context.set_offline(False)
    expect(guardian.get_by_label("연결 코드", exact=True)).to_be_visible()
    locked(guardian)

    for page in pages:
        assert page.evaluate("localStorage.length + sessionStorage.length") == 0
        assert page.evaluate("async () => (await indexedDB.databases()).length") == 0
        assert page.evaluate("async () => (await caches.keys()).length") == 0
        assert page.evaluate("document.cookie") == ""
        cookies = page.context.cookies()
        assert len(cookies) == 1 and cookies[0]["httpOnly"] and cookies[0]["sameSite"] == "Strict"
    assert not errors, errors


if __name__ == "__main__":
    expect.set_options(timeout=12_000)
    with isolated_demo() as base, sync_playwright() as pw:
        chromium = pw.chromium.launch(headless=True, executable_path=which("chromium"))
        try:
            exercise(chromium, base)
            print("INFUTECH 환자 연동, 보호자 권한과 철회, 호출·확인 및 침상 간 정보 격리 검사 통과")
        finally:
            chromium.close()
