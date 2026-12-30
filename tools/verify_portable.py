"""Offline release checks for the exact files produced by build_portable.py.

Run from any directory with Python, PowerShell 7 and (for the UI tests)
Playwright, pywin32 and Edge. No profile from a regular browser is used.
"""
from argparse import ArgumentParser
from contextlib import contextmanager
import csv
from datetime import date
import gzip
import io
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from uuid import uuid4
from zipfile import ZipFile

from build_portable import app_icon, get_package, make_resources, make_zip, notes
from portable_page import (
    ROOT, OUTPUT, CACHE, EXE, HTML, ZIP, FILES, NOTICES, assemble, check_public,
    check_html, read, reviewed_bytes,
)

MARKER = "practice-" + uuid4().hex[:16]


def verify_files():
    assert {p.name for p in OUTPUT.iterdir()} == FILES
    for name in FILES:
        path = OUTPUT / name
        assert path.resolve() == path and not path.is_symlink() and path.is_file()
    with ZipFile(OUTPUT / ZIP) as z:
        assert z.namelist() == [HTML, "README.txt"] and not z.comment and z.testzip() is None
        course = (OUTPUT / HTML).read_bytes()
        assert z.read(HTML) == course
        guide = z.read("README.txt")
        version = date.fromisoformat(guide.decode("utf-8-sig").splitlines()[0][-10:]).isoformat()
        assert guide == notes(version)
    assert (OUTPUT / ZIP).read_bytes() == make_zip(course, version)
    check_html(course)
    assert course == assemble(version).encode("utf8"), "Outdated distribution. Rebuild it first."
    assert b"window.localDocs=" not in course and b"connect-src 'none'" in course
    assert b"src=\"file:" not in course and b"data:application/" not in course
    manifest = json.loads((ROOT / "site.webmanifest").read_text("utf8"))
    for name in ["index.html", "particular/index.html"]:
        page = read(name)
        assert 'rel="manifest"' in page and 'site.webmanifest' in page
        assert "portableButton" not in page
    assert manifest["display"] == "standalone" and all(
        (ROOT / icon["src"]).is_file() for icon in manifest["icons"])
    for path in NOTICES:
        assert read(path).splitlines()[0].encode() in course
    # Exercise rejection logic as well as checking the happy path.
    for text in ["file:///private", r"D:\temporary\private", "/Users/someone/private",
                 "private.pptx", "patient.xlsx", "manual.pdf", "data:application/pdf;base64,",
                 "-----BEGIN PRIVATE KEY-----", "window.localDocs={}", "token ghp_" + "0" * 30]:
        try:
            check_public("negative fixture", text)
        except ValueError:
            continue
        raise AssertionError("An unsafe input passed the public-file guard")
    for path in ["../private.js", "extra.js", "sample.pdf", ".env", "tools/verify_portable.py"]:
        try:
            reviewed_bytes(path)
        except ValueError:
            continue
        raise AssertionError("Unlisted build input was accepted")
    executable = (OUTPUT / EXE).read_bytes()
    assert executable.startswith(b"MZ")
    for size in (32, 192):
        png = reviewed_bytes(f"icons/defib-{size}.png")
        assert png in app_icon() and png in executable
    inspector = ROOT / "tools" / "inspect_resources.ps1"
    result = subprocess.check_output(
        ["pwsh", "-NoProfile", "-NonInteractive", "-File", str(inspector), "-Path", str(OUTPUT / EXE)],
        encoding="utf8")
    entries = json.loads(result)
    with get_package(offline=True) as sdk:
        resources = make_resources(sdk, course)
    assert len(entries) == len(resources)
    assert {item["name"] for item in entries} == resources.keys()
    for item in entries:
        start, size, name = item["start"], item["size"], item["name"]
        assert start > 0 and 0 < size <= len(executable) - start
        assert gzip.decompress(executable[start:start + size]) == resources[name], name
    if (ROOT / ".git").exists():
        paths = [OUTPUT.name, CACHE.name]
        subprocess.run(["git", "check-ignore", "-q", paths[0]], cwd=ROOT, check=True)
        subprocess.run(["git", "check-ignore", "-q", paths[1]], cwd=ROOT, check=True)
        assert not subprocess.check_output(["git", "ls-files", "--", *paths], cwd=ROOT)
    print(f"PASS {version} · ZIP contains just HTML + instructions. All {len(entries)} EXE resources, "
          "icons, notices, SDK, HTML and Git exclusions verified.", flush=True)
    return course, version


def monitor(page, base):
    errors = []
    page.set_default_timeout(15000)
    page.on("pageerror", lambda err: errors.append(str(err)[:200]))
    page.on("console", lambda msg: errors.append(msg.text[:200]) if msg.type == "error" else None)
    allowed = urlsplit(base)

    def request(req):
        url = urlsplit(req.url)
        if url.scheme in ("blob", "data", "about"):
            return
        if (url.scheme, url.netloc, url.path) != (allowed.scheme, allowed.netloc, allowed.path):
            errors.append("External or sibling request: " + req.url[:140])

    page.on("request", request)
    page.on("response", lambda res: errors.append((res.status, res.url[:120])) if res.status >= 400 else None)
    return errors


def check_loaded(p, selector, version):
    p.wait_for_selector(selector)
    assert p.evaluate("navigator.onLine === false")
    assert p.text_content("#portableVersion") == version
    assert p.locator("#portableChanges li").count() >= 1
    assert not p.is_visible("#portableAlert")
    assert p.evaluate("""() => [...document.images].every(i => i.complete && i.naturalWidth > 0 &&
        i.src.startsWith('data:image/')) && !document.querySelector('script[src], link[rel=stylesheet], iframe')""")
    assert p.locator("a[href^='file:']").count() == 0
    assert p.evaluate("!window.localDocs && !window.sources")
    assert all(read(name).strip() in p.text_content("#portableNotices") for name in NOTICES)


@contextmanager
def webpage(pw, folder, file, channel, fallback=False):
    flags = ["--disable-background-networking", "--disable-sync", "--no-first-run",
             "--host-resolver-rules=MAP * ~NOTFOUND", "--disable-webgl" if fallback else "--enable-unsafe-swiftshader"]
    ctx = pw.chromium.launch_persistent_context(
        str(folder), headless=True, channel=channel, timeout=40000, args=flags, offline=True, accept_downloads=True,
        downloads_path=str(folder.parent / "downloads"), viewport={"width": 1366, "height": 860},
        reduced_motion="reduce")
    try:
        p = ctx.pages[0]
        errors = monitor(p, file.as_uri())
        p.goto(file.as_uri())
        yield p
        assert not errors, errors[:6]
    finally:
        ctx.close()


def download(p, selector, destination):
    with p.expect_download() as download_event:
        p.click(selector)
    download_event.value.save_as(destination)
    return destination.read_bytes()


def general_practice(p):
    assert p.locator("#modes button").count() == 3
    assert "图 9" in p.inner_text("#figure") and "0 组" in p.inner_text("#count")
    p.select_option("#pe", "0")
    p.select_option("#target", "pe")
    p.click("#alarms summary")
    p.locator("#checklist input").first.check()
    assert "1 / 4" in p.inner_text("#checkCount")
    p.click("#run")
    p.locator("#modes button").nth(1).click()
    p.select_option("#lead", "1")
    p.locator("#steps button").nth(4).click()
    assert "放电采集" in p.inner_text("#steps .current")
    p.locator("#modes button").nth(2).click()
    p.click("#atPeak")
    assert "67.13 J" in p.inner_text("#sampleReadings")
    p.click("#otherMethod")
    p.select_option("#rate", "4")
    p.click('[data-shot="2"]')
    p.click("#replayCapture")
    p.wait_for_selector('#play[aria-pressed="false"]', timeout=18000)
    assert "360.36 J" in p.inner_text("#joule2")
    p.click("#cameras [data-key=source]")
    p.locator("#steps button").nth(6).click()
    assert "机内再充" in p.inner_text("#steps .current") and "kV" in p.inner_text("#quick")
    p.click("#run")
    p.click("#history summary")
    p.click("header nav button:nth-child(3)")
    p.locator("#questions button").first.click()
    assert "已答 1 /" in p.inner_text("#score")
    p.click("header nav button:first-child")


def check_general(p):
    assert "图 11" in p.inner_text("#figure") and p.input_value("#rate") == "4"
    assert "机内再充" in p.inner_text("#steps .current")
    assert p.get_attribute('#methods [data-method=integrated]', "aria-pressed") == "true"
    assert p.get_attribute('#cameras [data-key=source]', "aria-pressed") == "true"
    assert "2 组" in p.inner_text("#count") and "已答 1 /" in p.text_content("#score")
    assert p.locator("#history").evaluate("e=>e.open")
    assert p.locator("#questions button:disabled").count() >= 2


def check_general_csv(text):
    rows = list(csv.reader(io.StringIO(text)))
    assert len(rows) == 5 and all(len(row) == 11 for row in rows)
    assert "集成工装" in rows[1][-1] and "示波器峰值" in rows[-1][-1]
    assert "1 / 4" in rows[3][8] and "正极性" in rows[1][5]


def special_practice(p, version):
    p.click(".partLink")
    check_loaded(p, "#subjects button", version)
    assert p.locator("#subjects button").count() == 7 and p.is_visible("#webgl canvas")
    for key in ["225", "234", "249", "247", "230", "261", "227"]:
        p.click(f'#subjects [data-to="{key}"]')
        assert p.is_visible("h1")
        if key == "225":
            p.click("[data-mode=dm]")
            p.click('[data-pin="9"]')
            assert "V6" in p.inner_text(".mapping")
        if key == "234":
            p.click("[data-mode=barrier]")
            p.click('[data-preset="2"]')
            assert "201.102" in p.inner_text("#fig")
        if key == "249":
            p.click('[data-module="230"]')
    p.click("#versions")
    assert p.locator(".edition").count() == 18
    p.click("[data-action=close]")
    p.click("#quiz")
    p.click('[data-answer="1"]')
    assert "回答正确" in p.inner_text("#detail")
    p.click("[data-action=close]")
    p.click("#records")
    p.click("[data-record=example]")
    p.select_option("[data-record-option=unit]", "V")
    assert p.locator("[data-cell=plus]").first.input_value() == "0.216"
    p.click("[data-record=recovery]")
    p.click("[data-record=example]")
    assert "幅度不足" in p.inner_text("#record-result")
    p.click("[data-action=close]")
    p.click("[data-mode=energy]")
    p.select_option("[data-field=method]", "integrated")
    p.click('[data-step="4"]')
    p.click('[data-view="logic"]')
    assert "重新储能" in p.inner_text("#caption") and "集成工装" in p.inner_text("#logic")
    p.click("#records")
    p.click("[data-record=import]")
    p.select_option("[data-record-option=unit]", "mJ")
    assert p.locator("[data-cell=e1]").first.input_value() == "294000"
    # No waiting or manual flush before closing this profile.
    p.locator("[data-cell=note]").first.fill(MARKER)


def check_special(p, version):
    check_loaded(p, "#sheet[open] [data-cell=note]", version)
    assert "重新储能" in p.inner_text("#caption")
    assert p.locator("[data-cell=note]").first.input_value() == MARKER
    assert p.locator("[data-cell=e1]").first.input_value() == "294000"
    assert p.input_value("[data-field=method]") == "integrated" and p.is_visible("#logic svg")


def check_special_csv(text):
    rows = list(csv.reader(io.StringIO(text)))
    assert len(rows) == 3 and rows[1][-1] == MARKER
    assert "294000" in rows[1] and "培训模拟" in rows[1][0]


def saved_lessons(p):
    p.click("[data-action=close]")
    p.click("#quiz")
    assert "回答正确" in p.inner_text("#detail")
    p.click("[data-action=close]")
    p.click("[data-mode=cm]")
    p.click("#records")
    assert p.locator("[data-cell=after]").nth(1).input_value() == "7.9"
    p.click("[data-record=peak]")
    assert p.locator("[data-cell=plus]").first.input_value() == "0.216"
    p.click("[data-action=close]")
    p.click('#subjects [data-to="225"]')
    assert "V6" in p.inner_text(".mapping")
    p.click('#subjects [data-to="249"]')
    assert p.get_attribute('[data-module="230"]', "aria-pressed") == "true"
    p.click('#subjects [data-to="227"]')
    p.click("[data-mode=energy]")
    p.click("#plotbox a.back")
    p.wait_for_selector("#playbackTitle")
    assert "集成工装" in p.inner_text("#playbackTitle")
    p.click(".recordLink")
    p.wait_for_selector("#sheet[open] [data-cell=note]")
    assert p.locator("[data-cell=note]").first.input_value() == MARKER
    p.click("[data-action=close]")
    p.click(".top nav .back")
    p.wait_for_selector("#scene canvas")
    p.locator("#modes button").first.click()
    assert p.input_value("#pe") == "0" and p.input_value("#target") == "pe"
    p.locator("#modes button").nth(1).click()
    assert p.input_value("#lead") == "1"


def verify_browser(pw, temp, channel, course, version):
    folder = temp / channel
    folder.mkdir()
    with ZipFile(OUTPUT / ZIP) as z:
        original = Path(z.extract(HTML, folder))
    html = original.rename(folder / "防除颤 课程 #11.html")
    assert list(folder.iterdir()) == [html]
    profile = temp / (channel + "-fresh")
    print(f"Checking {channel} in a fresh offline profile...", flush=True)
    with webpage(pw, profile, html, channel) as p:
        check_loaded(p, "#scene canvas", version)
        general_practice(p)
        csv_file = temp / "general.csv"
        check_general_csv(download(p, "#save", csv_file).decode("utf-8-sig"))
    with webpage(pw, profile, html, channel) as p:
        check_loaded(p, "#scene canvas", version)
        check_general(p)
        special_practice(p, version)
    with webpage(pw, profile, html, channel) as p:
        check_special(p, version)
        csv_file = temp / "special.csv"
        check_special_csv(download(p, "[data-record=export]", csv_file).decode("utf-8-sig"))
        with p.expect_download() as shortcut:
            p.keyboard.press("Control+s")
        assert Path(shortcut.value.path()).read_bytes() == course
        saved_lessons(p)
        p.click("#portableButton")
        copy = folder / "新的分享副本.html"
        payload = download(p, "#saveOfflineHtml", copy)
        assert payload == course and MARKER.encode() not in payload
        p.click("#portableClose")
        for width in (320, 390, 768, 1024, 1366):
            p.set_viewport_size({"width": width, "height": 840})
            p.wait_for_timeout(90)
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width
        p.click("#portableButton")
        p.once("dialog", lambda dialog: dialog.accept())
        p.click("#portableClear")
        p.wait_for_selector("#save:disabled", state="attached")
        assert "0 组" in p.inner_text("#count") and not p.locator("#questions button:disabled").count()
        assert p.evaluate("!JSON.stringify(localStorage).includes(" + json.dumps(MARKER) + ")")
    with webpage(pw, temp / (channel + "-recipient"), copy, channel, fallback=True) as p:
        check_loaded(p, "#diagram svg", version)
        assert p.is_disabled("#view") and p.is_disabled("#save")
        p.click(".partLink")
        p.wait_for_selector("#logic svg")
        assert p.is_disabled('[data-view="3d"]')
        p.click("#records")
        assert not p.locator("[data-cell=note]").first.input_value()
        # A privacy-restricted browser must still permit learning and CSV export.
        p.add_init_script("""Object.defineProperty(window, 'localStorage', {
            get() { throw new DOMException('Test: unavailable storage', 'SecurityError') }
        })""")
        p.goto(copy.as_uri() + "#general")
        p.wait_for_selector("#portableAlert")
        p.click("#run")
        p.click("#history summary")
        limited = download(p, "#save", temp / "no-storage.csv")
        assert "示波器峰值" in limited.decode("utf-8-sig")
    print(f"PASS {channel} · clean offline starts, two restarts, 3D, fallback, quizzes, seven subjects, "
          "worksheets, both CSV exports, clean sharing, clear, no web requests.", flush=True)


def verify_desktop(pw, temp, course, version):
    from portable_windows import ORIGIN, check_missing_runtime, close_cleanly, export_csv, host, save_copy
    folder = temp / "独立运行 #8"
    folder.mkdir()
    print("Checking the actual Windows host in an isolated profile...", flush=True)
    shutil.copyfile(OUTPUT / EXE, folder / EXE)
    with host(pw, folder) as (p, proc):
        errors = monitor(p, ORIGIN)
        # Repeat the navigation with WebView marked offline as well as DNS blocked.
        p.reload()
        check_loaded(p, "#scene canvas", version)
        general_practice(p)
        check_general_csv(export_csv(p, "#save", temp / "Desktop export"))
        assert not errors, errors
        close_cleanly(proc)
    with host(pw, folder) as (p, proc):
        errors = monitor(p, ORIGIN)
        check_loaded(p, "#scene canvas", version)
        check_general(p)
        special_practice(p, version)
        assert not errors, errors
        close_cleanly(proc)
    with host(pw, folder) as (p, proc):
        errors = monitor(p, ORIGIN)
        check_special(p, version)
        check_special_csv(export_csv(p, "[data-record=export]", temp / "Table export"))
        p.click("[data-action=close]")
        target = temp / "转发副本 #11.html"
        save_copy(p, proc, target)
        assert target.read_bytes() == course and MARKER.encode() not in target.read_bytes()
        p.click(".top nav .back")
        p.wait_for_selector("#scene canvas")
        check_general(p)
        assert not errors, errors
        close_cleanly(proc)
    check_missing_runtime(folder)
    assert list(folder.iterdir()) == [folder / EXE]
    print("PASS Windows EXE · isolated WebView2, three launches, offline 3D, both CSV exports, "
          "native Save As, clean HTML, restored state, no sidecar files, missing-runtime prompt.", flush=True)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--files-only", action="store_true", help="Skip all GUI checks")
    parser.add_argument("--chrome", action="store_true", help="Test Chrome as well as Edge")
    parser.add_argument("--only", choices=["chrome", "msedge", "desktop"], help="Run one UI target")
    args = parser.parse_args()
    if not __debug__:
        raise RuntimeError("Verification requires Python assertions. Do not use -O.")
    course, version = verify_files()
    if args.files_only:
        return
    from playwright.sync_api import sync_playwright
    targets = [args.only] if args.only else ["msedge", "desktop"] + (["chrome"] if args.chrome else [])
    with TemporaryDirectory(prefix="defib-verify-", ignore_cleanup_errors=True) as temp:
        with sync_playwright() as pw:
            for target in targets:
                if target == "desktop":
                    verify_desktop(pw, Path(temp), course, version)
                else:
                    verify_browser(pw, Path(temp), target, course, version)


if __name__ == "__main__":
    main()
