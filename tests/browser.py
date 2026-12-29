"""UI regression checks for the multi-file site and an optional standalone file."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import csv
import io
import sys
from tempfile import TemporaryDirectory

source = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "index.html"
private = "window.localDocs=" in source.read_text(encoding="utf8")

def check_app(tab):
    def click(selector):
        tab.locator(selector).first.click()

    def option(id, value):
        tab.select_option("#" + id, str(value))

    def slider(id, value):
        tab.locator("#" + id).evaluate("""(node,value)=>{
          node.value=value
          node.dispatchEvent(new Event('input',{bubbles:true}))
        }""", str(value))

    def step(n):
        tab.locator("#steps button").nth(n).click()

    def fig(n):
        tab.locator("#modes button").nth(n-9).click()

    def camera(key):
        click('#cameras [data-key="'+key+'"]')

    def check_text(selector, content):
        actual = tab.inner_text(selector)
        assert content in actual, (selector, content, actual[:350])

    def fits():
        assert tab.evaluate("document.body.scrollWidth <= innerWidth+1"), tab.viewport_size
        assert tab.evaluate("""()=>[...document.querySelectorAll('aside, #workbench, .player, .transport, #steps')]
          .every(el=>el.scrollWidth<=el.clientWidth+2)"""), tab.viewport_size

    assert tab.is_visible("#scene canvas") and tab.is_hidden("#feedback")
    assert tab.locator("#cameras button").count() == 9
    assert tab.locator("#steps button").count() == 7
    check_text("#trial","1 / 17")
    check_text("#quick","FE 移除")
    assert tab.is_hidden("#methods") and tab.is_hidden("#integralStudy")
    check_text("#methodNote","Y₁ 与 Y₂")
    check_text("#sampleReadings","0.85 V")
    assert tab.locator("#target option").count() == 8
    click("#labels")
    tab.wait_for_function("getComputedStyle(document.querySelector('.guides')).display==='none'")
    click("#labels")
    def pick(label):
        guide = tab.locator(".guides g").filter(has_text=label).first.locator("circle")
        bounds = guide.bounding_box()
        x = bounds["x"] + bounds["width"] / 2
        y = bounds["y"] + bounds["height"] / 2
        tab.mouse.click(x,y)
    pick("外壳接触箔")
    assert tab.input_value("#target")=="foil"
    pick("底部箔")
    assert tab.input_value("#target")=="base"
    camera("earth")
    pick("PE 接通")
    assert tab.input_value("#pe")=="0"
    option("pe",1)
    camera("network")
    tab.wait_for_function("document.querySelector('.guides').textContent.includes('R1')")
    click("#plus")
    click("#reset")
    if tab.is_visible("#full"):
        click("#full")
        tab.wait_for_function("document.fullscreenElement!==null")
        assert tab.is_visible("#modes")
        click("#exitFull")
        tab.wait_for_function("document.fullscreenElement===null")
        assert tab.is_visible("#modes")

    option("pe", 0)
    option("target", "pe")
    step(1)
    check_text("#explain","机壳侧")
    check_text("#statusGrid","外部 FE 移除")
    click("#view")
    assert tab.is_visible("#diagram svg") and tab.is_hidden("#badge")
    check_text("#diagram","100 kΩ")
    check_text("#diagram","Zin > 1 MΩ")
    click('#diagram [data-point="foil"]')
    assert tab.input_value("#target") == "foil"
    option("case",1)
    option("lead",3)
    option("target","ecg")
    option("unused",1)
    check_text("#statusGrid","ECG · LA")
    check_text("#progress","42 组")
    option("pol",-1)
    step(5)
    check_text("#diagram","0.92 V")
    check_text("#sampleReadings","0.92 V")
    click("#polarity button:nth-child(2)")
    check_text("#explain","反转 VT")
    click("#view")
    assert tab.is_visible("#scene canvas") and tab.is_visible("#badge")
    slider("peak0",100)
    slider("peak1",101)
    option("recover0",1)
    option("recover1",3)
    check_text("#explain","缺少预期")
    assert tab.locator("#cameras [data-key=monitor]").get_attribute("aria-pressed")=="true"
    tab.fill("#delay","-1")
    assert tab.is_disabled("#run")
    tab.fill("#delay","")
    assert tab.is_enabled("#run")
    click("#alarmCase")
    click("#checklist input")
    check_text("#checkCount","1 / 4")
    click("#polarity button:nth-child(2)")
    check_text("#checkCount","0 / 4")
    click("#run")
    check_text("#result","听觉报警信号缺失")
    check_text("#result","1.00 V 未超限")
    check_text("#result","1.01 V 超过")
    click("#alarmOptions button:nth-of-type(2)")
    check_text("#explain","音频暂停")
    tab.select_option("#rate","4")
    click("#alarmOptions button:nth-of-type(3)")
    tab.wait_for_function("document.querySelector('#play').getAttribute('aria-pressed')==='false'")
    check_text("#explain","复位")
    click("#batch summary")
    expect(tab.locator("#conditions tbody tr")).to_have_count(42)
    click("#missing")
    check_text("#trial","1 / 42")
    click("#next")
    check_text("#trial","2 / 42")

    fig(10)
    check_text("#progress","68 组")
    option("lead",1)
    step(2)
    check_text("#explain","RA、LL、IBP")
    option("case",0)
    step(2)
    check_text("#explain","RA、LL")
    assert "IBP" not in tab.inner_text("#explain")
    check_text("#progress","51 组")
    click("#zoom")
    check_text("#wave","30%")
    click("#zoom")
    step(4)
    assert tab.locator("#sweep").get_attribute("visibility") == "visible"

    fig(11)
    assert tab.is_hidden("#alarms") and tab.is_hidden("#alarmCase")
    assert tab.locator("#steps button").count() == 9
    check_text("#progress","3 组")
    assert tab.is_visible("#methods") and tab.is_visible("#integralStudy")
    assert tab.get_attribute("#methods [data-method=scope]","aria-pressed")=="true"
    click("#inspect")
    click("#atPeak")
    check_text("#traceCaption","0.4 ms")
    check_text("#sampleReadings","3.862 kV")
    check_text("#sampleReadings","67.13 J")
    check_text("#captureCue","20.1%")
    assert float(tab.input_value("#cursor")) < 1
    click("#wholePulse")
    check_text("#sampleReadings","333.97 J")
    click('#playback [data-sign="-1"]')
    click("#atPeak")
    check_text("#sampleReadings","-3.862 kV")
    check_text("#sampleReadings","149.15 kW")
    check_text("#sampleReadings","67.13 J")
    seek = tab.input_value("#seek")
    click("#otherMethod")
    assert tab.input_value("#seek") == seek
    check_text("#playbackTitle","集成工装")
    assert tab.is_hidden("#integralStudy") and "67.13" not in tab.inner_text("#playback")
    check_text("#joule1","采集中")
    click('#playback [data-shot="2"]')
    check_text("#sampleReadings","360.36 J")
    check_text("#sampleReadings","333.972 J")
    check_text("#quick","360.36 J")
    click("#view")
    check_text("#diagram","集成工装")
    check_text("#diagram","内置采集")
    click("#otherMethod")
    check_text("#diagram","示波器")
    check_text("#diagram","高压隔离")
    slider("cursor",2)
    check_text("#cursorTime","2.00 ms")
    assert tab.is_visible("#activeFill")
    assert tab.get_attribute('#playback [data-shot="2"]','aria-pressed')=='true'
    click("#replayCapture")
    tab.wait_for_function("document.getElementById('play').getAttribute('aria-pressed')==='false'")
    check_text("#recordState","捕获完成")
    check_text("#sampleReadings","360.36 J")
    click("#view")
    click("#toBench")
    print("PASS – linked scope cursor, negative waveform, isolated front end and integrated readings")
    click("#methods [data-method=integrated]")
    check_text("#cameras", "工装面板")
    check_text("#cameras", "机内剖视")
    camera("scope")
    step(3)
    check_text("#recordState", "机内充电")
    check_text("#quick", "kV")
    check_text("#joule1", "待测")
    assert " J" not in tab.inner_text("#sampleReadings")
    step(4)
    check_text("#recordState", "能量保持")
    check_text("#quick", "333.972 J")
    step(5)
    check_text("#joule1", "333.972 J")
    check_text("#joule2", "待测")
    step(6)
    check_text("#steps .current", "机内再充")
    check_text("#quick", "kV")
    check_text("#joule1", "333.972 J")
    check_text("#joule2", "待测")
    camera("source")
    click("#view")
    camera("overview")
    check_text("#diagram", "集成工装内部")
    assert "kV" in tab.text_content("#fixtureMeter")
    step(7)
    check_text("#quick", "360.36 J")
    step(8)
    assert "360.36 J" in tab.text_content("#fixtureMeter")
    option("rate", 4)
    click("#replayCapture")
    check_text("#steps .current", "机内再充")
    tab.wait_for_function("document.getElementById('play').getAttribute('aria-pressed')==='false'")
    check_text("#recordState", "能量保持")
    check_text("#joule2", "360.36 J")
    option("rate", 1)
    click("#view")
    click("#methods [data-method=scope]")
    print("PASS – two internal charge cycles, cutaway, energy hold and synchronized replay")
    option("shunt",0)
    click("#run")
    check_text("#result","低于")
    option("shunt",5000)
    step(5)
    check_text("#statusGrid","设备已移除")
    check_text("#quick","E1")
    check_text("#joule1","353.16")
    click("#view")
    check_text("#diagram","设备已退出回路")
    check_text("#diagram","无感负载")
    check_text("#diagram","开路")
    step(8)
    check_text("#diagram","98.002")
    check_text("#joule2","360.36")
    click("#view")
    option("shunt","")
    assert tab.is_hidden("#integralStudy")
    check_text("#traceCaption","无原始波形")
    tab.fill("#e20","0")
    assert tab.is_disabled("#run") and tab.is_disabled("#all")
    assert tab.is_disabled("#replayCapture")
    check_text("#sampleReadings","—")
    tab.fill("#e20","300")
    tab.fill("#e11","269.999")
    click("#run")
    check_text("#result","达到")
    check_text("#result","低于")
    click("#history summary")
    check_text("#count","3 组")
    with TemporaryDirectory() as output:
        with tab.expect_download() as event:
            click("#save")
        path = Path(output) / "report.csv"
        event.value.save_as(path)
        rows = list(csv.reader(io.StringIO(path.read_text("utf-8-sig"))))
        assert len(rows)==7 and len(rows[0])==11 and all(len(r)==11 for r in rows)
        assert "269.999" in rows[2][6] and "1 / 4" in rows[5][8]
        assert "负极性" in rows[5][5] and "预期的听觉" in rows[5][9]
        assert "示波器积分" in rows[1][10] and "示波器峰值" in rows[5][10]
    tab.once("dialog", lambda d: d.accept())
    click("#clear")
    check_text("#count","0 组")
    assert tab.is_disabled("#save")
    print("PASS – cases, spot selection, PE, ECG/IBP, alarm checks, thresholds, CSV, fullscreen")

    click("nav button:nth-child(2)")
    check_text("#audit","303.06")
    check_text("#audit","176 µs")
    assert tab.locator("#refs .card").count()>=16
    assert tab.locator(".gallery img").count()==(8 if private else 0)
    if private:
        click(".gallery img")
        tab.wait_for_function("document.querySelector('dialog')?.open && document.querySelector('dialog img').naturalWidth>0")
        assert tab.is_visible("dialog img")
        tab.keyboard.press("Escape")
        tab.locator('dialog').wait_for(state='hidden')
        assert tab.is_hidden("dialog")
        assert tab.locator('#refs a[href^="file:"]').count()>=16
        assert tab.locator('#alarmRefs a[href^="file:"]').count()==5
        assert tab.locator('#alarmCN a[href^="file:"]').count()==5
    else:
        assert tab.locator('[href^="file:"]').count()==0
    click("nav button:nth-child(3)")
    check_text("#score","18 题")
    tab.evaluate("()=>quiz.forEach((q,i)=>document.querySelectorAll('#questions .card')[i].querySelectorAll('button')[q[2]].click())")
    check_text("#score","答对 18 题")
    click("#retry")
    assert tab.locator("#questions button:disabled").count()==0
    click("nav button")
    for w,h in [(1536,864),(1280,720),(1024,768),(912,768),(768,1024),(390,844),(360,760)]:
        tab.set_viewport_size({"width":w,"height":h})
        for f in [11,9]:
            fig(f)
            fits()
    print("PASS – reference materials, quiz reset, desktop, tablet and phone widths")

def run(browser, fallback=False):
    tab = browser.new_page(viewport={"width":1440,"height":960},reduced_motion="reduce")
    tab.set_default_timeout(8500)
    errors=[]
    external=[]
    tab.on("pageerror",lambda e:errors.append(str(e)))
    tab.on("console",lambda m:errors.append(m.text[:240]) if m.type=="error" else None)
    tab.on("request",lambda r:external.append(r.url) if r.url.startswith("http") else None)
    tab.goto(source.as_uri())
    try:
        if fallback:
            assert tab.is_visible("#diagram svg") and tab.is_disabled("#view")
            tab.locator("#modes button").nth(2).click()
            tab.locator("#steps button").nth(8).click()
            assert "E1 / E2" in tab.inner_text("#diagram")
            # Compare follows E2. Scrub both captures at their own voltage peaks.
            tab.click("#atPeak")
            assert tab.text_content("#activeJ") == "68.21 J"
            tab.click('#playback [data-shot="1"]')
            tab.click("#atPeak")
            assert tab.text_content("#activeJ") == "67.13 J"
            tab.click("#otherMethod")
            assert "集成工装" in tab.inner_text("#diagram")
            assert tab.is_hidden("#integralStudy")
            print("PASS – WebGL unavailable, working SVG playback")
        else:
            wiring = Path(__file__).with_name("wiring.js").read_text("utf8")
            checked = tab.evaluate(wiring)
            assert checked == (185+7)*2 + 7*4, checked
            print("PASS – Three.js leads and measurement endpoints in",checked,"pulse configurations")
            clearance = Path(__file__).with_name("clearance.js").read_text("utf8")
            report = tab.evaluate(clearance, False)
            assert report["poses"] >= 108, report
            print("PASS – Three.js wire spacing and plug travel in", report["poses"], "poses")
            check_app(tab)
    finally:
        if errors:print("PAGE ERRORS",errors)
        if external:print("NETWORK",external)
        assert not errors and not external
        tab.close()

with sync_playwright() as p:
    for fallback in [False,True]:
        flags=["--disable-webgl"] if fallback else ["--enable-unsafe-swiftshader"]
        b=p.chromium.launch(channel="chrome",args=flags)
        run(b,fallback)
        b.close()
