"""Builds ado-everywhere.user.js from src/ado.js and the vendored Dark Reader library."""
import pathlib

ROOT = pathlib.Path(__file__).parent
LIBRARY = ROOT / "vendor" / "darkreader-4.9.135.js"
MARK = "  /* @@DARKREADER@@ */"
NL = chr(10)

source = (ROOT / "src" / "ado.js").read_text(encoding="utf-8")
library = LIBRARY.read_text(encoding="utf-8")
assert source.count(MARK) == 1

version = LIBRARY.stem.split("-")[1]
bundle = NL.join([
    "  // Dark Reader " + version + ", MIT License, Copyright (c) Dark Reader Ltd., see vendor/LICENSE-darkreader",
    "  const DarkReader = (function () {",
    "    const exports = {};",
    "    const module = { exports };",
    library,
    "    return module.exports;",
    "  })();",
])
target = ROOT / "ado-everywhere.user.js"
target.write_text(source.replace(MARK, bundle), encoding="utf-8", newline=NL)
print("built", target.stat().st_size, "bytes")
