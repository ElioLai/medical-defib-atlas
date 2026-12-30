"""Bundle the two public course entry points. Never crawl the parent project."""
from base64 import b64encode
from datetime import date
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
DESKTOP = ROOT / "tools" / "desktop"
OUTPUT = ROOT / "离线分发"
CACHE = ROOT / ".portable-cache"
NAME = "Defib-Atlas"
HTML = NAME + ".html"
EXE = NAME + ".exe"
ZIP = NAME + "-HTML.zip"
FILES = {HTML, EXE, ZIP}

# Asset changes need a review. Course text and JavaScript can be updated normally.
APPROVED = {
    "vendor/three.min.js": "170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa",
    "vendor/emc-atlas.js": "1e100845ddd433ecbc495844b929b98d6c064d6175454d173d9ae2fa397a7ec4",
    "icons/defib.svg": "6828d5022ad13a54a9d71ab9a4e707403ca371add8a05d2b62d36b651450fd26",
    "icons/defib-32.png": "08c8a636efebf509ed89137faa37069f3377ff18c4c6b94a071fd1f39f76c1aa",
    "icons/defib-180.png": "b6739edc9ead78c5122aa8fd8fd677404626791704c1cbef34e60d9d435ed121",
    "icons/defib-192.png": "2c1a2bc9e7801658436965bdca9723c23550cc0bbc2a55e538d91f4cbf0262e8",
}
NOTICES = ("LICENSE", "Alarm-Atlas.LICENSE.txt", "vendor/emc-atlas.LICENSE.txt", "vendor/three.LICENSE.txt")
COMMON = ["vendor/three.min.js", "vendor/emc-atlas.js", "kit.js"]
LAB = [name + ".js" for name in (
    "model", "instrument", "playback", "geometry", "scope-body", "fixture", "generator",
    "patient", "earthing", "detector", "display", "guides", "scene", "schematic", "chart",
    "animation", "course", "learning",
)]
SPECIAL = ["particular/" + name + ".js" for name in
           ("sources", "rules", "bench", "diagram", "learn", "records", "app")]
LAYOUT = {
    "lab": ("index.html", ["base.css", "lab.css"], LAB),
    "special": ("particular/index.html", ["particular/preview.css"], SPECIAL),
}
ALLOWED = set(COMMON + LAB + SPECIAL) | set(APPROVED) | set(NOTICES) | {
    "index.html", "particular/index.html", "base.css", "lab.css", "particular/preview.css",
    "tools/desktop/desktop.js", "tools/desktop/desktop.css", "tools/desktop/lab-session.js",
    "tools/desktop/special-session.js", "tools/desktop/changes.json", "tools/desktop/readme.txt",
    "tools/desktop/DefibAtlas.cs", "tools/desktop/app.manifest",
}
BLOCKED = {
    "local path": r"(?:\bfile\s*:/|(?<![\w.])[a-z]:(?:/(?!/)|\\+[^\\\x22'])|\\\\(?:server|users|localhost)\\|/users/[^/\s]+/|/home/[^/\s]+/)",
    "private viewer": r"(?:window\.localDocs\s*=|window\.sources\s*=|localAlarmArchive|[本私]机资料|本机核对索引)",
    "document or archive": r"(?:%PDF-|data:(?:application|audio|video)/|(?<!localDocs)\.(?:pdf|pptx?|ppsx?|docx?|xlsx?|sqlite3?|nupkg)\b)",
    "credential": r"(?:-----BEGIN [\w ]*PRIVATE KEY|github_pat_[\w]{20,}|gh[pousr]_\w{26,}|sk-[\w-]{26,}|AKIA[0-9A-Z]{16}|(?:api[_-]?key|password|access[_-]?token)\s*[:=]\s*['\x22][^'\x22]{6,})",
    "private endpoint": r"https?://(?:localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)",
}
IMAGE = re.compile(r"data:image/[\w.+-]+;base64,[a-zA-Z0-9+/=]+")


def check_public(name, text):
    for problem, pattern in BLOCKED.items():
        if re.search(pattern, text, re.I):
            raise ValueError(f"{name}: blocked {problem}")
    # Only the builder may create data URLs. No payloads hidden in course sources.
    if re.search(r"(?:;\s*base64\s*,|[A-Za-z0-9+/]{500,})", text, re.I):
        raise ValueError(f"{name}: unexpected encoded attachment")


def reviewed_bytes(name):
    path = ROOT / name
    if name not in ALLOWED or path.resolve() != path or not path.is_file():
        raise ValueError(f"Unreviewed or missing build input: {name}")
    data = path.read_bytes()
    if path.suffix != ".png":
        data = data.decode("utf-8-sig").replace("\r\n", "\n").encode("utf8")
    if name in APPROVED and sha256(data).hexdigest() != APPROVED[name]:
        raise ValueError(f"Review updated artwork or vendor code before packaging: {name}")
    return data


def read(name):
    text = reviewed_bytes(name).decode("utf8")
    if name not in APPROVED:
        check_public(name, text)
    return text


def icon(name):
    mime = "svg+xml" if name.endswith(".svg") else "png"
    return f"data:image/{mime};base64," + b64encode(reviewed_bytes("icons/" + name)).decode("ascii")


def check_html(data):
    text = data.decode("utf8")
    allowed = {icon("defib.svg"), icon("defib-180.png")}
    if set(IMAGE.findall(text)) != allowed:
        raise ValueError("Unexpected or missing image in standalone course")
    check_public(HTML, IMAGE.sub("ICON", text))
    if text.count("<script>") != 1 or text.count("</script>") != 1:
        raise ValueError("Unexpected executable block in standalone course")


class Entry(HTMLParser):
    """Match the checked-in script order exactly. Reject unbundled assets."""

    def __init__(self, name):
        super().__init__()
        self.name = name
        self.scripts = []
        self.styles = []

    def resolve(self, value):
        return (ROOT / self.name).parent.joinpath(value).resolve().relative_to(ROOT).as_posix()

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if any(key.startswith("on") for key in attr):
            raise ValueError("Inline handlers are not public course inputs")
        if tag == "script":
            self.scripts.append(self.resolve(attr["src"]))
        elif tag == "link" and attr.get("rel") == "stylesheet":
            self.styles.append(self.resolve(attr["href"]))
        elif tag == "img" and self.resolve(attr["src"]) == "icons/defib.svg":
            pass
        elif tag in ("iframe", "object", "embed", "style", "base", "form") or any(
            key in attr for key in ("src", "srcset", "poster", "action", "srcdoc")
        ):
            raise ValueError(f"Review new asset in {self.name}: {tag}")


def entry(key):
    name, styles, scripts = LAYOUT[key]
    source = read(name)
    parser = Entry(name)
    parser.feed(source)
    parser.close()
    if parser.scripts != COMMON + scripts or parser.styles != styles:
        raise ValueError(f"{name}: update the reviewed assets and their order in tools/portable_page.py")
    html = source[source.index("<header"):source.index("<script")].strip()
    html = re.sub(r'src="(?:\.\./)?icons/defib\.svg"', 'data-atlas-icon', html)
    html = html.replace('href="particular/index.html#records"', 'href="#records"')
    html = html.replace('href="particular/index.html"', 'href="#particular"')
    html = html.replace('href="../index.html"', 'href="#general"')
    for path in NOTICES:
        html = html.replace(f'href="../{path}"', 'href="#licences"')
    html = html.replace("仅本页保存，刷新前请导出。", '<span data-portable-status>本机保存练习，分享副本不含进度。</span>')
    html = html.replace("练习数据只保留在当前页面。", "练习只在本机保存，分享副本不含进度。")
    html = html.replace("本次演示记录", "本机演示记录")
    for link in re.findall(r'\bhref="([^"]*)"', html):
        if not link.startswith(("#", "https://")):
            raise ValueError("Unbundled link in " + name)
    css = "\n".join(read(path) for path in styles)
    if re.search(r"@import|url\s*\(", css, re.I):
        raise ValueError("Stylesheet includes an unreviewed resource: " + name)
    return {
        "title": re.search(r"<title>(.*?)</title>", source).group(1),
        "markup": html, "css": css,
        "scripts": [read(f"tools/desktop/{key}-session.js")] + [read(path) for path in scripts],
    }


def literal(data):
    return (json.dumps(data, ensure_ascii=False, separators=(",", ":"))
            .replace("</", r"<\/").replace("<script>", r"\u003cscript>"))


def assemble(version=None):
    version = version or date.today().isoformat()
    date.fromisoformat(version)
    course = {
        "version": version, "changes": json.loads(read("tools/desktop/changes.json")),
        "logo": icon("defib.svg"), "touch": icon("defib-180.png"),
        "notices": "\n\n".join(read(name) for name in NOTICES),
        "common": [read(name) for name in COMMON],
        "lab": entry("lab"), "special": entry("special"),
        "css": read("tools/desktop/desktop.css"),
    }
    head = """<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#ffffff"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>Defib Atlas · 防除颤试验离线培训</title></head><body><script>"""
    tail = "</script></body></html>\n"
    # Capture the immutable script at first parse. A saved copy is byte-for-byte
    # identical to the distributed file, independent of the live DOM and storage.
    runtime = read("tools/desktop/desktop.js")
    output = (head + "\n;(() => {\n" +
              f"const prefix={literal(head)}, suffix={literal(tail)}\n" +
              f"const course={literal(course)}\n" + runtime + "\n})()\n" + tail)
    check_html(output.encode("utf8"))
    return output
