# -*- coding: utf-8 -*-
"""Build the AMG ONE self-hosted webfont subsets.

Usage (from repo root):
    python fonts/_build/extract_chars.py     # refresh fonts/chars.txt from site
    python fonts/_build/build_fonts.py       # subset -> fonts/*.woff2
    python fonts/verify_fonts.py             # PASS/FAIL audit

Sources are downloaded to %TEMP%\\amgfonts (see README.md for URLs).
Deliverables:
    fonts/noto-sans-sc-400.woff2      Noto Sans SC Regular    (<= 300 KB)
    fonts/noto-sans-sc-500.woff2      Noto Sans SC Medium     (<= 300 KB)
    fonts/noto-sans-sc-700.woff2      Noto Sans SC Bold       (<= 300 KB)
    fonts/noto-serif-sc-600.woff2    Noto Serif SC SemiBold  (<= 250 KB)
    fonts/plex-mono-400.woff2        IBM Plex Mono Regular   (<= 40 KB)
    fonts/plex-mono-500.woff2        IBM Plex Mono Medium    (<= 40 KB)

Notes
-----
* CJK text is subset from fonts/chars.txt, which is derived from the *actual*
  copy in index.html + en.html + js/main.js + css/style.css (non-ASCII) plus
  ASCII as a Latin fallback inside Chinese runs.
* Noto Sans/Serif CJK upstream does not carry U+2082 SUBSCRIPT TWO (used in
  "CO₂") or U+2715 MULTIPLICATION X (the lightbox close glyph).  Both symbols
  are instead added to the IBM Plex Mono subsets: U+2082 ships natively in
  Plex Mono, U+2715 is merged from Noto Sans Symbols 2 (SIL OFL 1.1, upem
  1000 - identical to both families).  U+2011 NON-BREAKING HYPHEN (not in
  Plex Mono) is mapped to Plex Mono's hyphen glyph.  Result: every non-ASCII
  character in the pages is covered by the self-hosted set.
"""
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]      # .../amg-one
FONTS = ROOT / "fonts"
BUILD = pathlib.Path(__file__).resolve().parent
PY = sys.executable
SRC = pathlib.Path(os.environ.get("TEMP", tempfile.gettempdir())) / "amgfonts"

# Sources: (filename downloaded into %TEMP%/amgfonts)
SANS_SRC = {
    400: SRC / "NotoSansCJKsc-Regular.otf",
    500: SRC / "NotoSansCJKsc-Medium.otf",
    700: SRC / "NotoSansCJKsc-Bold.otf",
}
SERIF_SRC = SRC / "NotoSerifSC-SemiBold.otf"
MONO_SRC = {
    400: SRC / "IBMPlexMono-Regular.ttf",
    500: SRC / "IBMPlexMono-Medium.ttf",
}
SYMBOLS_SRC = SRC / "NotoSansSymbols2-Regular.ttf"

CJK_TARGETS = [
    # (outfile, source, family, subfamily, postscript, weight, max_bytes)
    ("noto-sans-sc-400.woff2", SANS_SRC[400], "Noto Sans SC", "Regular", "NotoSansSC-Regular", 400, 300 * 1024),
    ("noto-sans-sc-500.woff2", SANS_SRC[500], "Noto Sans SC", "Medium", "NotoSansSC-Medium", 500, 300 * 1024),
    ("noto-sans-sc-700.woff2", SANS_SRC[700], "Noto Sans SC", "Bold", "NotoSansSC-Bold", 700, 300 * 1024),
    ("noto-serif-sc-600.woff2", SERIF_SRC, "Noto Serif SC", "SemiBold", "NotoSerifSC-SemiBold", 600, 250 * 1024),
]
MONO_TARGETS = [
    ("plex-mono-400.woff2", MONO_SRC[400], "IBM Plex Mono", "Regular", "IBMPlexMono-Regular", 400, 40 * 1024),
    ("plex-mono-500.woff2", MONO_SRC[500], "IBM Plex Mono", "Medium", "IBMPlexMono-Medium", 500, 40 * 1024),
]

# Symbols handed from Noto CJK to the mono subset (see module docstring).
HANDOFF_CJK = {"\u2082", "\u2715"}
# Extra glyph merged into the mono faces (absent from IBM Plex Mono).
MONO_MERGED = {0x2715: "uni2715"}           # source: Noto Sans Symbols 2
# cmap aliases: codepoint -> existing glyph name in IBM Plex Mono.
MONO_ALIASES = {0x2011: "hyphen"}           # non-breaking hyphen

# ASCII + Latin-1 punctuation/symbols + arrows/math used in labels.
MONO_UNICODES = ",".join([
    "U+0020-007E", "U+00A0", "U+00A9", "U+00AE", "U+00B0-00B3", "U+00B7",
    "U+00D7", "U+2010-2015", "U+2018-201D", "U+2022", "U+2026", "U+2030",
    "U+2032-2033", "U+2039-203A", "U+2044", "U+2080-2089", "U+20AC",
    "U+2122", "U+2190-2199", "U+2212", "U+221E", "U+2248", "U+2264-2265",
])

from fontTools.ttLib import TTFont                     # noqa: E402
from fontTools.pens.ttGlyphPen import TTGlyphPen       # noqa: E402
from fontTools.pens.recordingPen import DecomposingRecordingPen  # noqa: E402


def run(cmd: list) -> None:
    print("  $", " ".join(str(c) for c in cmd))
    p = subprocess.run([str(c) for c in cmd], capture_output=True, text=True)
    if p.returncode != 0:
        sys.stderr.write(p.stdout + p.stderr)
        raise SystemExit(f"command failed ({p.returncode}): {cmd[2]}")
    out = (p.stdout + p.stderr).strip()
    if out:
        print("    " + out.replace("\n", "\n    ")[:1200])


def set_names(font: TTFont, family: str, subfamily: str, ps_name: str, weight: int) -> None:
    """Give the subset clean, CSS-friendly internal names."""
    name = font["name"]
    for rec in list(name.names):
        if rec.nameID in (1, 2, 3, 4, 6, 16, 17):
            name.names.remove(rec)
    for pid, eid, lid in ((3, 1, 0x409), (1, 0, 0)):
        name.setName(family, 1, pid, eid, lid)
        name.setName(subfamily, 2, pid, eid, lid)
        name.setName(f"{family} {subfamily}", 4, pid, eid, lid)
        name.setName(ps_name, 6, pid, eid, lid)
        name.setName(family, 16, pid, eid, lid)
        name.setName(subfamily, 17, pid, eid, lid)
    font["OS/2"].usWeightClass = weight
    if "CFF " in font:
        cff = font["CFF "].cff
        top = cff[cff.fontNames[0]]
        top.FullName = f"{family} {subfamily}"
        top.FamilyName = family
        old = cff.fontNames[0]
        if old != ps_name:
            cff.fontNames[0] = ps_name
            font["CFF "].cff.topDictIndex[0].FullName = f"{family} {subfamily}"


def add_glyph(dst: TTFont, src: TTFont, codepoint: int, glyph_name: str) -> None:
    """Copy one glyph outline (components flattened) from src into dst."""
    if dst["head"].unitsPerEm != src["head"].unitsPerEm:
        raise SystemExit("upem mismatch - scaling not implemented")
    src_name = src.getBestCmap()[codepoint]
    src_gs = src.getGlyphSet()
    rec = DecomposingRecordingPen(src_gs)
    src_gs[src_name].draw(rec)
    pen = TTGlyphPen(None)
    rec.replay(pen)
    glyph = pen.glyph()

    order = dst.getGlyphOrder()
    if glyph_name not in order:
        dst.setGlyphOrder(order + [glyph_name])
    dst["glyf"][glyph_name] = glyph
    glyph.recalcBounds(dst["glyf"])
    adv = round(src["hmtx"][src_name][0] * dst["head"].unitsPerEm / src["head"].unitsPerEm)
    dst["hmtx"].metrics[glyph_name] = (adv, glyph.xMin)
    for table in dst["cmap"].tables:
        if table.isUnicode():
            table.cmap[codepoint] = glyph_name
    dst["maxp"].numGlyphs = len(dst.getGlyphOrder())
    print(f"    merged U+{codepoint:04X} ({glyph_name}) from {src['name'].getDebugName(4)}")


def build_cjk(tmp: pathlib.Path) -> None:
    chars = (FONTS / "chars.txt").read_text(encoding="utf-8")
    cjk_chars = "".join(c for c in chars if c not in HANDOFF_CJK)
    text_file = tmp / "cjk-chars.txt"
    text_file.write_text(cjk_chars, encoding="utf-8", newline="\n")
    print(f"  CJK text: {len(cjk_chars)} codepoints "
          f"(handoff to mono: {' '.join('U+%04X' % ord(c) for c in sorted(HANDOFF_CJK))})")

    for outname, src, family, subfamily, ps, weight, limit in CJK_TARGETS:
        out = FONTS / outname
        print(f"[CJK {weight}] {outname}  <- {src.name}")
        if not src.exists():
            raise SystemExit(f"missing source {src}")
        run([PY, "-m", "fontTools.subset", src,
             f"--text-file={text_file}",
             "--flavor=woff2",
             "--layout-features=*",
             "--no-hinting",
             "--desubroutinize",
             "--drop-tables+=DSIG",
             f"--output-file={out}"])
        font = TTFont(out)
        set_names(font, family, subfamily, ps, weight)
        font.flavor = "woff2"
        font.save(out)
        size = out.stat().st_size
        print(f"    -> {size/1024:6.1f} KB  (limit {limit/1024:.0f} KB)")
        if size > limit:
            raise SystemExit(f"{outname} too large: {size/1024:.1f} KB")


def build_mono(tmp: pathlib.Path) -> None:
    symbols = TTFont(SYMBOLS_SRC, lazy=True)
    for outname, src, family, subfamily, ps, weight, limit in MONO_TARGETS:
        out = FONTS / outname
        raw = tmp / f"mono-{weight}-raw.ttf"
        print(f"[MONO {weight}] {outname}  <- {src.name}")
        if not src.exists():
            raise SystemExit(f"missing source {src}")
        run([PY, "-m", "fontTools.subset", src,
             f"--unicodes={MONO_UNICODES}",
             "--no-hinting",
             "--layout-features=kern",
             "--drop-tables+=DSIG",
             f"--output-file={raw}"])
        font = TTFont(raw)
        for cp, gname in MONO_MERGED.items():
            add_glyph(font, symbols, cp, gname)
        for cp, gname in MONO_ALIASES.items():
            if font.getBestCmap().get(gname) is None and gname not in font.getGlyphOrder():
                print(f"    WARN alias glyph {gname} missing, skipped")
                continue
            for table in font["cmap"].tables:
                if table.isUnicode():
                    table.cmap[cp] = gname
            print(f"    aliased U+{cp:04X} -> {gname}")
        set_names(font, family, subfamily, ps, weight)
        font.flavor = "woff2"
        font.save(out)
        size = out.stat().st_size
        print(f"    -> {size/1024:6.1f} KB  (limit {limit/1024:.0f} KB)")
        if size > limit:
            raise SystemExit(f"{outname} too large: {size/1024:.1f} KB")
    symbols.close()


def main() -> int:
    if not (FONTS / "chars.txt").exists():
        raise SystemExit("fonts/chars.txt missing - run fonts/_build/extract_chars.py first")
    missing = [p.name for p in list(SANS_SRC.values()) + [SERIF_SRC] +
               list(MONO_SRC.values()) + [SYMBOLS_SRC] if not p.exists()]
    if missing:
        raise SystemExit("missing source fonts in %s: %s" % (SRC, ", ".join(missing)))
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="amgfonts-build-"))
    try:
        build_cjk(tmp)
        build_mono(tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print("\nbuilt:")
    for f in sorted(FONTS.glob("*.woff2")):
        if not f.name.startswith("mbcorpo"):
            print(f"  {f.name:26s} {f.stat().st_size/1024:7.1f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
