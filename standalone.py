"""Build an offline, redistributable page using only public application files."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent

def read(name):
    path = (ROOT / name).resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError(name)
    return path.read_text(encoding="utf-8")

def script(match):
    data = read(match[1]).replace("</script", r"<\/script")
    return "<script>\n" + data + "\n</script>"

def assemble():
    page = read("index.html")
    page = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: "<style>" + read(m[1]) + "</style>", page)
    page = re.sub(r'<script src="([^"]+)"></script>', script, page)
    for forbidden in ['file://', 'window.localDocs=', '<script src="', '<link rel="stylesheet"', 'data:application/pdf']:
        if forbidden in page:
            raise ValueError("Unexpected reference: " + forbidden)
    return page

if __name__ == "__main__":
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / "Defib-Atlas.html"
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.resolve() == ROOT / "index.html":
        raise ValueError("Choose a separate destination for the standalone page")
    output.write_text(assemble(), encoding="utf-8")
    print(output.name, output.stat().st_size, "bytes")
