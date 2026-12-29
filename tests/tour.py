"""Play the narrated tour end to end in Chrome, including the actual 3D renderer."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

source = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "index.html"

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    tab = browser.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    tab.on("pageerror", lambda e: errors.append(str(e)))
    tab.on("console", lambda e: errors.append(e.text[:250]) if e.type == "error" else None)
    tab.goto(source.as_uri())
    assert tab.is_visible("#scene canvas") and not tab.is_visible("#feedback"), errors
    tab.select_option("#rate", "4")
    # Observe the rendered UI only. Leave requestAnimationFrame and the clock untouched.
    tab.evaluate("""() => {
      const fields = ['figure','polarity','steps','cameras']
      const log = new Set()
      function capture(){
        log.add(fields.map((id,i)=>{
          const node=document.getElementById(id)
          return (i===0 ? node : node.querySelector('[aria-pressed=true]'))?.textContent
        }).join('/'))
      }
      const observer = new MutationObserver(capture)
      fields.forEach(id=>observer.observe(document.getElementById(id),{subtree:true,attributes:true,childList:true}))
      window.readTour = () => Array.from(log)
    }""")
    tab.click("#all")
    tab.wait_for_function("document.querySelector('#all').getAttribute('aria-pressed')==='false'", timeout=120000)
    states = tab.evaluate("window.readTour()")
    print("Transitions observed", len(states))
    for fig in (9, 10, 11):
        for polarity in ("正极性", "负极性"):
            rows = [r for r in states if r.startswith("图 " + str(fig) + "　") and polarity in r]
            print(fig, polarity, [x.split("/")[2] for x in rows])
            phases = (["测 E1", "移除设备", "再充", "测 E2", "比较能量"] if fig == 11
                      else ["选观察点", "放电采集", "读取峰值", "核查恢复"])
            for phase in phases:
                assert any(phase in r for r in rows), (phase, rows)
            assert any("示波器" in r and ("放电采集" in r or "测 E1" in r) for r in rows), rows
    assert tab.inner_text("#badge") == "本组结束 · 两种极性"
    assert tab.inner_text("#count") == "0 组"
    assert not errors and not tab.is_visible("#feedback"), errors
    print("PASS – three animated circuits, two polarities each, no automatic measurements")
    tab.click("#methods [data-method=integrated]")
    tab.click("#play")
    tab.wait_for_function("document.querySelector('#play').getAttribute('aria-pressed')==='false'", timeout=90000)
    states = tab.evaluate("window.readTour()")
    for polarity in ("正极性", "负极性"):
        rows = [r for r in states if "图 11" in r and polarity in r]
        for phase in ("机内充电", "放电测 E1", "机内再充", "放电测 E2"):
            assert any(phase in r and "工装面板" in r for r in rows), (phase, rows)
        assert not any("机内剖视" in r for r in rows), rows
    assert "能量保持" in tab.inner_text("#recordState")
    assert tab.inner_text("#count") == "0 组"
    assert not errors and not tab.is_visible("#feedback"), errors
    print("PASS – both polarities use the closed tester panel for both charge and discharge cycles")
    browser.close()
