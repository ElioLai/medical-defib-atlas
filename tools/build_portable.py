"""Build Defib Atlas for Windows and browsers. Adapted from Medical Alarm Atlas.
See Alarm-Atlas.LICENSE.txt. Requires the .NET Framework compiler on Windows.
"""
from argparse import ArgumentParser
from datetime import date
import gzip
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from portable_page import CACHE, EXE, FILES, HTML, OUTPUT, ROOT, ZIP, assemble, read, reviewed_bytes

SDK = "1.0.4402.50"
PACKAGE = "microsoft.web.webview2"
PACKAGE_FILE = f"Microsoft.Web.WebView2.{SDK}.nupkg"
URL = f"https://api.nuget.org/v3-flatcontainer/{PACKAGE}/{SDK}/{PACKAGE}.{SDK}.nupkg"
PACKAGE_SHA256 = "ce932a5fc2e49a050839434eec3d31f8ff0b7cb8e2ffcc79cb541b256f4b1f2b"
COMPILER = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Microsoft.NET/Framework/v4.0.30319/csc.exe"
MANAGED = ("Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll")


def ensure_folders():
    for folder in (CACHE, OUTPUT):
        if folder.resolve() != folder or folder.is_symlink() or (folder.exists() and not folder.is_dir()):
            raise ValueError("Unexpected build directory: " + str(folder))
    if OUTPUT.exists():
        for item in OUTPUT.iterdir():
            if item.name not in FILES or not item.is_file() or item.is_symlink() or item.resolve() != item:
                raise ValueError("Keep the distribution folder separate from other files: " + item.name)


def get_package(offline=True, sdk_package=None):
    """Use only a byte-identical pinned NuGet package, including on first use."""
    ensure_folders()
    cache = CACHE / PACKAGE_FILE
    if cache.is_symlink() or cache.resolve() != cache:
        raise ValueError("Unexpected SDK cache path")
    if sdk_package:
        content = Path(sdk_package).read_bytes()
    elif cache.is_file():
        content = cache.read_bytes()
    elif offline:
        raise FileNotFoundError("Use --sdk-package to seed the pinned WebView2 SDK or build once online.")
    else:
        with urlopen(URL, timeout=90) as source:
            content = source.read()
    if sha256(content).hexdigest() != PACKAGE_SHA256:
        raise ValueError("The WebView2 SDK does not match the reviewed NuGet package")
    if not cache.is_file() or sdk_package:
        CACHE.mkdir(exist_ok=True)
        with TemporaryDirectory(dir=CACHE) as tmp:
            candidate = Path(tmp) / PACKAGE_FILE
            candidate.write_bytes(content)
            os.replace(candidate, cache)
    return ZipFile(BytesIO(content))


def app_icon():
    images = []
    for size in (32, 192):
        png = reviewed_bytes(f"icons/defib-{size}.png")
        if png[:8] != b"\x89PNG\r\n\x1a\n" or struct.unpack(">II", png[16:24]) != (size, size):
            raise ValueError("Unexpected application icon")
        images.append((size, png))
    offset = 6 + 16 * len(images)
    ico = bytearray(struct.pack("<HHH", 0, 1, len(images)))
    for size, png in images:
        ico.extend(struct.pack("<BBBBHHII", size, size, 0, 0, 1, 32, len(png), offset))
        offset += len(png)
    return bytes(ico) + b"".join(png for _, png in images)


def make_resources(package, course):
    notices = ["Microsoft.Web.WebView2 " + SDK]
    notices.extend(package.read(name).decode("utf-8-sig") for name in ("LICENSE.txt", "NOTICE.txt"))
    resources = {
        "sdk-version": SDK.encode("ascii"),
        HTML: course,
        "notices.json": json.dumps("\n\n".join(notices)).encode("ascii"),
    }
    for name in MANAGED:
        resources[name] = package.read("lib/net462/" + name)
    for arch in ("x64", "x86", "arm64"):
        resources[arch + ".loader"] = package.read(f"runtimes/win-{arch}/native/WebView2Loader.dll")
    return resources


def compile_exe(folder, resources, version):
    flags = [
        str(COMPILER), "/nologo", "/target:winexe", "/platform:anycpu", "/optimize+",
        "/codepage:65001", "/warnaserror+", "/utf8output", "/out:" + EXE,
        "/win32icon:defib.ico", "/win32manifest:app.manifest",
        "/reference:System.Windows.Forms.dll", "/reference:System.Drawing.dll",
    ]
    (folder / "defib.ico").write_bytes(app_icon())
    for name in ("DefibAtlas.cs", "app.manifest"):
        (folder / name).write_bytes(read("tools/desktop/" + name).encode("utf8"))
    for name, content in resources.items():
        if name in MANAGED:
            (folder / name).write_bytes(content)
            flags.append("/reference:" + name)
        (folder / (name + ".gz")).write_bytes(gzip.compress(content, compresslevel=9, mtime=0))
        flags.append(f"/resource:{name}.gz,{name}")
    dt = date.fromisoformat(version)
    (folder / "Version.cs").write_text(
        f'[assembly: System.Reflection.AssemblyFileVersion("{dt.year}.{dt.month}.{dt.day}.0")]\n'
        f'[assembly: System.Reflection.AssemblyInformationalVersion("{version}")]\n', encoding="utf8")
    subprocess.run(flags + ["DefibAtlas.cs", "Version.cs"], cwd=folder, check=True)


def notes(version):
    text = read("tools/desktop/readme.txt").replace("__VERSION__", version)
    return text.replace("\n", "\r\n").encode("utf-8-sig")


def make_zip(course, version):
    dt = date.fromisoformat(version)
    stream = BytesIO()
    with ZipFile(stream, "w") as package:
        for name, content in ((HTML, course), ("README.txt", notes(version))):
            entry = ZipInfo(name, (dt.year, dt.month, dt.day, 0, 0, 0))
            package.writestr(entry, content, compress_type=ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()


def publish(folder):
    """Only replace the three named outputs after the entire build succeeds."""
    ensure_folders()
    OUTPUT.mkdir(exist_ok=True)
    replaced = []
    try:
        for name in sorted(FILES):
            target = OUTPUT / name
            if target.exists():
                (folder / (name + ".previous")).write_bytes(target.read_bytes())
            os.replace(folder / name, target)
            replaced.append(name)
    except OSError:
        for name in reversed(replaced):
            old = folder / (name + ".previous")
            if old.exists():
                os.replace(old, OUTPUT / name)
            else:
                os.replace(OUTPUT / name, folder / name)
        raise
    for name in sorted(FILES):
        print(name, (OUTPUT / name).stat().st_size, "bytes")


def build(offline=False, sdk_package=None, version=None):
    ensure_folders()
    if not COMPILER.is_file():
        raise FileNotFoundError("Use a Windows build machine with .NET Framework 4.6.2 or later")
    version = version or date.today().isoformat()
    course = assemble(version).encode("utf8")
    with get_package(offline, sdk_package) as sdk:
        resources = make_resources(sdk, course)
    # Use the destination volume, so replacing a running EXE never truncates it.
    with TemporaryDirectory(prefix="build-", dir=CACHE) as tmp:
        folder = Path(tmp)
        compile_exe(folder, resources, version)
        (folder / HTML).write_bytes(course)
        (folder / ZIP).write_bytes(make_zip(course, version))
        publish(folder)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--offline", action="store_true", help="Never download packages")
    parser.add_argument("--sdk-package", type=Path, help="Seed the cache from an existing pinned nupkg")
    parser.add_argument("--verify", action="store_true", help="Run isolated browser and Windows acceptance tests")
    args = parser.parse_args()
    build(args.offline, args.sdk_package)
    if args.verify:
        subprocess.run([sys.executable, "-B", "-X", "utf8", "tools/verify_portable.py"],
                       cwd=ROOT, check=True)
