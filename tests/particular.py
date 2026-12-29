"""Browser acceptance checks for the public equipment lessons and synthetic records."""

import csv
import io
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = (
    "https://eliolai.github.io/medical-defib-atlas/"
    if "--pages" in sys.argv
    else root.as_uri() + "/"
)
settings = {}
if "--proxy" in sys.argv:
    proxy = urlparse(os.environ["HTTPS_PROXY"])
    settings["proxy"] = {"server": f"{proxy.scheme}://{proxy.hostname}:{proxy.port}"}


def exercise(t):
    def click(selector):
        t.locator(selector).first.click()

    def select(field, value):
        t.select_option(f'[data-field="{field}"]', str(value))

    def subject(key):
        click(f'#subjects [data-to="{key}"]')

    def preset(i):
        click(f'[data-preset="{i}"]')

    def step(i):
        click(f'[data-step="{i}"]')

    def verdict(ok):
        assert t.locator("#verdict").get_attribute("class") == (
            "pass" if ok else "fail"
        ), t.inner_text("#verdict")

    def setrange(key, value):
        t.locator("#range-" + key).evaluate(
            "(el,v) => {el.value = v; el.dispatchEvent(new Event('input',{bubbles:true}))}",
            value,
        )

    def fits(w):
        t.set_viewport_size({"width": w, "height": 830})
        t.wait_for_timeout(70)
        assert t.evaluate("document.documentElement.scrollWidth <= innerWidth"), w
        assert t.evaluate("""() => ![...document.querySelectorAll('.panel, .title-row, .topline, header nav, .transport')]
            .some(el=>el.scrollWidth>el.clientWidth+1)"""), w

    t.goto(base + "index.html")
    for w in (320, 390, 768, 1024, 1366):
        t.set_viewport_size({"width": w, "height": 840})
        t.wait_for_timeout(40)
        assert t.evaluate("document.documentElement.scrollWidth <= innerWidth"), w
    click("a.partLink")
    t.wait_for_selector("#webgl canvas")
    assert t.locator("#subjects button").count() == 7
    assert t.is_visible("#webgl")
    assert not t.locator('[href^="file:"]').count()
    assert t.inner_text("h1") == "心电监护"
    for w in (320, 390, 710, 768, 930, 970, 1160, 1440):
        fits(w)
    assert t.inner_text("#fig").startswith("图 201.103")
    for i, expected in enumerate([True, False, False]):
        preset(i)
        verdict(expected)
    click('[data-action="defaults"]')
    select("device", "II")
    assert "金属箔" in t.inner_text("#earth")
    select("pol", -1)
    click('[data-view="logic"]')
    step(3)
    assert "S₃ 合" in t.inner_text("#logic")
    assert "−5 kV" in t.inner_text("#logic")
    click("[data-action=enlarge]")
    assert t.is_visible(".big-diagram svg")
    t.keyboard.press("Escape")
    click('[data-mode="dm"]')
    select("leads", 3)
    select("terminal", "RL")
    click('[data-pin="2"]')
    assert "备用" in t.inner_text(".mapping")
    assert "20 s" in t.inner_text("#config")
    assert "S₃" not in t.inner_text("#logic")
    select("leads", 2)
    assert t.locator("[data-pin]").count() == 1
    subject("225")
    click("[data-mode=dm]")
    assert t.locator("[data-pin]").count() == 10
    click('[data-pin="9"]')
    assert "V6" in t.inner_text(".mapping")
    select("leads", 3)
    select("terminal", "LL+RL")
    click('[data-pin="2"]')
    assert "RL" in t.inner_text(".mapping")
    click("[data-mode=energy]")
    assert t.input_value('[data-field="method"]') == "scope"
    step(1)
    assert "示波器" in t.inner_text("#caption") and "示波器积分" in t.inner_text("#logic")
    initial_verdict = t.inner_text("#verdict")
    select("method", "integrated")
    assert "工装" in t.inner_text("#caption") and "集成工装" in t.inner_text("#logic")
    assert "method=integrated" in t.get_attribute("#plotbox a","href")
    assert t.inner_text("#verdict") == initial_verdict
    assert t.locator("#stepLabels button").count() == 7
    step(1)
    assert "工装内部电源" in t.inner_text("#caption")
    assert "内置高压源" in t.inner_text("#logic")
    step(4)
    assert "重新储能" in t.inner_text("#caption")
    assert "已移去" in t.inner_text("#logic")
    step(5)
    assert "E₂" in t.inner_text("#caption") and "100 Ω" in t.inner_text("#caption")
    click("#records")
    click("[data-record=import]")
    assert "集成工装" in t.locator("[data-cell=note]").first.input_value()
    t.keyboard.press("Escape")
    select("method", "scope")
    assert "method=scope" in t.get_attribute("#plotbox a","href")
    assert t.locator("#stepLabels button").count() == 5
    assert "E₂" in t.inner_text("#caption")
    preset(0)
    verdict(True)
    preset(1)
    verdict(False)
    step(2)
    assert "移去" in t.inner_text("#logic")
    assert "100 Ω" in t.inner_text("#logic")
    click('[data-view="3d"]')
    subject("234")
    preset(0)
    verdict(True)
    preset(2)
    verdict(False)
    assert "不足 30 s" in t.inner_text("#verdict")
    setrange("base", 29)
    assert "试验条件需调整" in t.inner_text("#verdict")
    click("[data-mode=barrier]")
    preset(2)
    verdict(False)
    assert "201.102" in t.inner_text("#fig")
    select("sensor", "tip")
    verdict(True)
    setrange("length", 80)
    assert "72 cm" in t.inner_text("#verdict")
    setrange("length", 100)
    assert "75 cm" in t.inner_text("#verdict")
    setrange("neg", 1.01)
    verdict(False)
    select("sensor", "single")
    assert not t.locator("#range-length").count()
    print(
        "PASS ECG, diagnostic ECG, IBP, 3D, diagrams, presets, default and mobile layouts",
        flush=True,
    )
    subject("249")
    click('[data-module="261"]')
    click("[data-field=wearable]")
    assert "仅对应" in t.inner_text("#decisions")
    assert t.locator(".module-row").count() == 3
    click('.module-row [data-to="261"]')
    assert t.locator('[data-field="host"]').input_value() == "integrated"
    for key in (247, 230, 261):
        subject(key)
        select("classified", "yes")
        assert "已声明防除颤" in t.inner_text(".path")
        if key == 230:
            select("connection", "yes")
            assert "要求防除颤" in t.inner_text(".path")
        fits(390)
        fits(1360)
    click("#versions")
    assert t.locator(".edition").count() == 18
    assert "2026" in t.inner_text("#detail")
    assert "2017" not in t.inner_text("#detail")
    t.keyboard.press("Escape")
    click("#quiz")
    for i, ans in enumerate([1, 0, 2, 1, 0, 2, 1, 1, 0, 2, 1]):
        click(f'[data-answer="{ans}"]')
        assert "回答正确" in t.inner_text("#detail"), i + 1
        click(".quiznav .solid")
    assert "11 / 11" in t.inner_text("#detail")
    click("[data-action=restart]")
    assert t.locator(".answer:disabled").count() == 0
    t.keyboard.press("Escape")
    print(
        "PASS multi-parameter, conditional requirements, 18 edition references, 11 quizzes",
        flush=True,
    )
    subject("227")
    click("[data-mode=cm]")
    click("#records")
    click("[data-record=example]")
    assert t.locator('.form-table input[data-cell="plus"]').first.input_value() == "216"
    t.select_option("[data-record-option=unit]", "V")
    assert (
        t.locator('.form-table input[data-cell="plus"]').first.input_value() == "0.216"
    )
    t.select_option("[data-record-option=unit]", "mV")
    t.locator("[data-cell=plus]").first.fill("1000")
    assert "5 行满足" in t.inner_text("#record-result")
    t.locator("[data-cell=minus]").first.fill("1001")
    assert "1 行未满足" in t.inner_text("#record-result")
    t.locator("[data-cell=applies]").first.select_option("na")
    t.locator("[data-cell=note]").first.fill("")
    assert "补充原因" in t.inner_text("#row-result-0")
    t.locator("[data-cell=note]").first.fill("练习用说明")
    assert "不适用" in t.inner_text("#row-result-0")
    click("[data-record=recovery]")
    click("[data-record=import]")
    assert t.locator("[data-cell=time]").nth(1).input_value() == "4.2"
    assert t.locator("[data-cell=limit]").nth(1).input_value() == ""
    click("[data-record=example]")
    assert "幅度不足" in t.inner_text("#record-result")
    t.locator("[data-cell=after]").nth(1).fill("8")
    assert "2 行满足" in t.inner_text("#record-result")
    t.select_option("[data-record-option=device]", "234")
    click("[data-record=example]")
    assert t.locator(".form-table tbody tr").count() == 1
    assert "保持不足" in t.inner_text("#record-result")
    t.locator("[data-cell=hold]").first.fill("30")
    assert "1 行满足" in t.inner_text("#record-result")
    t.locator("[data-cell=limit]").first.fill("5")
    assert "超过随机文件" in t.inner_text("#record-result")
    t.select_option("[data-record-option=polarity]", "-")
    assert t.locator("[data-cell=limit]").first.input_value() == ""
    t.select_option("[data-record-option=device]", "227")
    click("[data-record=energy]")
    click("[data-record=example]")
    t.select_option("[data-record-option=unit]", "mJ")
    assert t.locator("[data-cell=e1]").first.input_value() == "306000"
    t.select_option("[data-record-option=site]", "RA")
    assert t.locator("[data-cell=e1]").first.input_value() == ""
    t.select_option("[data-record-option=site]", "LA")
    assert t.locator("[data-cell=e1]").first.input_value() == "306000"
    t.locator("[data-cell=note]").first.fill('=1+2,"demo"')
    with t.expect_download() as download:
        click("[data-record=export]")
    data = list(csv.reader(io.StringIO(download.value.path().read_text("utf-8-sig"))))
    assert len(data) == 3 and data[1][-1].startswith("'="), data[1]
    assert data[1][data[0].index("E₁ 接入 / mJ")] == "306000"
    assert data[1][data[0].index("E₂ 移去 / mJ")] == "340000"
    assert data[1][data[0].index("适用性")] == "适用"
    assert all("非实测" in row[0] for row in data[1:])
    for w in (390, 320, 960):
        fits(w)
        if w < 710:
            assert t.evaluate(
                "document.querySelector('.table-wrap').scrollWidth<=document.querySelector('.table-wrap').clientWidth+1"
            )
    click("[data-record=blank]")
    assert not t.locator("[data-cell=e1]").first.input_value()
    click("[data-record=undo]")
    assert t.locator("[data-cell=e1]").first.input_value() == "306000"
    t.keyboard.press("Escape")
    t.goto(base + "index.html")
    click("a.recordLink")
    t.wait_for_selector("dialog[open] .form-table")
    assert t.locator("[data-cell=plus]").first.input_value() == ""
    t.keyboard.press("Escape")
    print(
        "PASS records in three forms, conversion, polarity, conditional fields, CSV and clean reload",
        flush=True,
    )
    click("[data-action=play]")
    t.locator('.play[aria-label="重播"]').wait_for(state="visible", timeout=28000)
    assert "06 / 06" in t.inner_text("#caption")
    print("PASS real-time playback through the final reading", flush=True)


def run(p, fallback):
    flags = ["--disable-webgl"] if fallback else ["--enable-unsafe-swiftshader"]
    b = p.chromium.launch(channel="chrome", args=flags, **settings)
    t = b.new_page(viewport={"width": 1366, "height": 860}, accept_downloads=True)
    t.set_default_timeout(10500)
    if "--pages" in sys.argv:
        t.set_default_navigation_timeout(65000)
    errors = []
    t.on("pageerror", lambda e: errors.append(str(e)))
    t.on(
        "console", lambda m: errors.append(m.text[:260]) if m.type == "error" else None
    )
    t.on(
        "request",
        lambda r: (
            errors.append("Unexpected request " + r.url)
            if r.url.startswith("http") and not r.url.startswith(base)
            else None
        ),
    )
    t.on(
        "response",
        lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None,
    )
    try:
        if fallback:
            t.goto(base + "particular/index.html#234/barrier")
            assert t.is_visible("#logic svg")
            assert t.is_disabled('[data-view="3d"]')
            t.click('[data-preset="2"]')
            assert "图 201.102" in t.inner_text("#fig")
            t.goto(base + "index.html")
            assert t.is_visible("#diagram svg") and t.is_disabled("#view")
            print("PASS direct link and WebGL fallback in both lessons")
        else:
            exercise(t)
    finally:
        if errors:
            print("Errors", errors[:8])
        b.close()
    assert not errors, errors


with sync_playwright() as p:
    run(p, False)
    run(p, True)
