"""HTML-only compatibility entry point. Uses the same course as EXE and ZIP."""
from pathlib import Path
import sys

from tools.portable_page import ROOT, HTML, assemble

if __name__ == "__main__":
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / HTML
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.resolve() in (ROOT / "index.html", ROOT / "particular" / "index.html"):
        raise ValueError("Choose a separate destination for the standalone page")
    output.write_bytes(assemble().encode("utf8"))
    print(output.name, output.stat().st_size, "bytes")
