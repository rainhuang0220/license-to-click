"""Build a local stdio bundle using the locked, production-only packages."""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

here = Path(__file__).resolve().parent
root = here.parent
out = root / "dist"
out.mkdir(exist_ok=True)
manifest = json.loads((here / "manifest.json").read_text(encoding="utf-8"))
for folder in (here, root):
    package = json.loads((folder / "package.json").read_text(encoding="utf-8"))
    if package["version"] != manifest["version"]:
        raise ValueError(f"Check version in {folder.name}/package.json")

# Never copy a developer's working directory, credentials, or installed modules.
# Build an empty staging tree from the explicit source files and npm lockfile.
with tempfile.TemporaryDirectory(prefix="ltc-", dir=out) as temp:
    stage = Path(temp)
    for name in [
        "LICENSE",
        "docs/cases.js",
        "docs/sheet.js",
        "mcp/server.mjs",
        "mcp/package.json",
        "mcp/package-lock.json",
    ]:
        dest = stage / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(root / name, dest)
    shutil.copyfile(here / "manifest.json", stage / "manifest.json")
    subprocess.run(
        ["npm", "ci", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"],
        cwd=stage / "mcp",
        check=True,
    )
    modules = stage / "mcp" / "node_modules"
    (modules / ".package-lock.json").unlink(missing_ok=True)
    lock = json.loads((here / "package-lock.json").read_text(encoding="utf-8"))
    for name, spec in lock["packages"].items():
        if not name:
            continue
        folder = stage / "mcp" / name
        if spec.get("dev"):
            if folder.exists():
                raise ValueError(f"Unexpected development dependency {name}")
            continue
        if not (folder / "LICENSE").is_file():
            raise ValueError(f"Missing third-party license for {name}")

    dest = out / "license-to-click.mcpb"
    with ZipFile(dest, "w") as archive:
        for file in sorted(stage.rglob("*")):
            if file.is_symlink():
                raise ValueError(f"Unexpected symlink {file}")
            if not file.is_file():
                continue
            info = ZipInfo(file.relative_to(stage).as_posix())
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, file.read_bytes(), compress_type=ZIP_DEFLATED)
    print(f"{dest.name} · {dest.stat().st_size} bytes")
