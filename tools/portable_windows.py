"""Drive only a disposable copy of the real WinForms/WebView2 host.

Adapted from Medical Alarm Atlas (Alarm-Atlas.LICENSE.txt). The product has
no debug listener. Only this child process receives the temporary test flags.
"""
from contextlib import contextmanager
import json
import os
import socket
import subprocess
import time
from urllib.request import build_opener, ProxyHandler

import win32con
import win32gui
import win32process

from portable_page import EXE
ORIGIN = "https://defib-atlas.invalid/"


def windows(pid):
    found = []

    def visit(hwnd, _):
        if win32process.GetWindowThreadProcessId(hwnd)[1] == pid and win32gui.IsWindowVisible(hwnd):
            found.append((hwnd, win32gui.GetClassName(hwnd), win32gui.GetWindowText(hwnd)))

    win32gui.EnumWindows(visit, None)
    return found


def close_host(pid):
    for hwnd, kind, title in windows(pid):
        if kind.startswith("WindowsForms10.Window") and "Defib Atlas" in title:
            win32gui.PostMessage(hwnd, win32con.WM_SYSCOMMAND, win32con.SC_CLOSE, 0)


def close_cleanly(proc):
    close_host(proc.pid)
    proc.wait(timeout=15)
    assert proc.returncode == 0


def check_missing_runtime(folder):
    """Simulate an unavailable WebView2 for this copy only. Never open a default browser."""
    root = folder.parent / "Missing WebView2"
    empty = root / "Empty runtime"
    empty.mkdir(parents=True)
    data = root / "Local"
    data.mkdir()
    env = dict(os.environ, LOCALAPPDATA=str(data), WEBVIEW2_USER_DATA_FOLDER=str(root / "Profile"),
               WEBVIEW2_BROWSER_EXECUTABLE_FOLDER=str(empty),
               WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--disable-background-networking --host-resolver-rules="MAP * ~NOTFOUND"')
    proc = subprocess.Popen([str(folder / EXE)], cwd=folder, env=env)
    try:
        deadline = time.monotonic() + 15
        while time.monotonic() < deadline and proc.poll() is None:
            dialog = next((hwnd for hwnd, kind, title in windows(proc.pid)
                           if kind == "#32770" and title == "Defib Atlas"), None)
            if dialog:
                assert win32gui.GetDlgItem(dialog, win32con.IDYES)
                assert win32gui.GetDlgItem(dialog, win32con.IDNO)
                win32gui.PostMessage(dialog, win32con.WM_COMMAND, win32con.IDNO, 0)
                proc.wait(timeout=8)
                assert proc.returncode == 0 and not list(root.rglob("*.html"))
                return
            time.sleep(.1)
        raise AssertionError("Expected an offer to open the HTML when the runtime is unavailable")
    finally:
        if proc.poll() is None:
            proc.terminate()
            proc.wait(timeout=10)


def connect(pw, proc, address):
    local = build_opener(ProxyHandler({}))
    deadline = time.monotonic() + 50
    while time.monotonic() < deadline and proc.poll() is None:
        if any(kind == "#32770" for _, kind, _ in windows(proc.pid)):
            raise RuntimeError("The test EXE opened an error dialog before WebView2 was ready")
        try:
            with local.open(f"http://{address}/json/list", timeout=1) as stream:
                targets = json.load(stream)
            if any(target.get("url", "").startswith(ORIGIN) for target in targets):
                break
        except OSError:
            pass
        time.sleep(.15)
    else:
        raise TimeoutError(f"Disposable host did not initialize (exit {proc.poll()})")
    with local.open(f"http://{address}/json/version", timeout=4) as stream:
        ws = json.load(stream)["webSocketDebuggerUrl"]
    assert ws.startswith(f"ws://{address}/")
    browser = pw.chromium.connect_over_cdp(ws, timeout=20000)
    return next(p for ctx in browser.contexts for p in ctx.pages if p.url.startswith(ORIGIN))


@contextmanager
def host(pw, folder):
    folder = folder.resolve()
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    profile = folder.parent / "WebView test profile"
    data = folder.parent / "Local AppData"
    data.mkdir(exist_ok=True)
    env = dict(os.environ, LOCALAPPDATA=str(data), WEBVIEW2_USER_DATA_FOLDER=str(profile),
               WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=(
                   f"--remote-debugging-port={port} --remote-debugging-address=127.0.0.1 "
                   "--disable-background-networking --disable-sync --enable-unsafe-swiftshader "
                   '--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE localhost"'))
    proc = subprocess.Popen([str(folder / EXE)], cwd=folder, env=env)
    try:
        page = connect(pw, proc, f"127.0.0.1:{port}")
        page.set_default_timeout(16000)
        page.wait_for_selector("#portableButton")
        page.wait_for_selector("#portableEdition:text-is('Windows 离线版')", state="attached")
        assert profile.is_dir() and any(data.rglob("WebView2Loader.dll"))
        assert any("Defib Atlas" in title for _, _, title in windows(proc.pid))
        page.context.set_offline(True)
        yield page, proc
    finally:
        if proc.poll() is None:
            close_host(proc.pid)
            for _ in range(25):
                if proc.poll() is not None:
                    break
                for hwnd, kind, _ in windows(proc.pid):
                    if kind == "#32770":
                        win32gui.PostMessage(hwnd, win32con.WM_COMMAND, win32con.IDCANCEL, 0)
                time.sleep(.15)
            if proc.poll() is None:
                proc.terminate()
                proc.wait(timeout=10)
        time.sleep(.6)


def save_copy(page, proc, destination):
    """Use the real Save As dialog in the test process, never a global keypress."""
    page.click("#portableButton")
    assert "Microsoft.Web.WebView2" in page.text_content("#portableNotices")
    page.click("#saveOfflineHtml", no_wait_after=True)
    deadline = time.monotonic() + 12
    while time.monotonic() < deadline:
        dialog = next((hwnd for hwnd, kind, _ in windows(proc.pid) if kind == "#32770"), None)
        if dialog:
            edits = []

            def visit(child, _):
                if (win32gui.GetClassName(child) == "Edit" and win32gui.IsWindowVisible(child)
                        and win32gui.GetDlgCtrlID(child) in (1001, 1152)):
                    edits.append(child)

            win32gui.EnumChildWindows(dialog, visit, None)
            if len(edits) == 1:
                win32gui.SendMessage(edits[0], win32con.WM_SETTEXT, 0, str(destination.resolve()))
                win32gui.PostMessage(dialog, win32con.WM_COMMAND, win32con.IDOK, 0)
                break
        time.sleep(.1)
    else:
        raise AssertionError("No filename control in the host's Save As dialog")
    while time.monotonic() < deadline:
        if destination.exists() and not win32gui.IsWindow(dialog):
            page.click("#portableClose")
            return
        time.sleep(.15)
    raise AssertionError("The host did not finish saving a clean copy")


def export_csv(page, selector, destination):
    """Redirect only the disposable test profile's download to its own folder."""
    destination.mkdir()
    cdp = page.context.browser.new_browser_cdp_session()
    cdp.send("Browser.setDownloadBehavior", dict(behavior="allow", downloadPath=str(destination)))
    page.click(selector)
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        files = list(destination.glob("*.csv"))
        if len(files) == 1 and files[0].stat().st_size:
            return files[0].read_text("utf-8-sig")
        page.wait_for_timeout(150)
    raise AssertionError("No CSV in the WebView test folder")
