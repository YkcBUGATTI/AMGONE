# -*- coding: utf-8 -*-
"""Extract the site's actual character inventory -> fonts/chars.txt

Sources (read-only):
  index.html, en.html        (rendered pages, incl. HTML entities)
  js/main.js, css/style.css  (any Chinese in strings / comments / content:)

Output: fonts/chars.txt (UTF-8, one logical line: all codepoints used by the
Chinese webfonts).  ASCII printable is included as a fallback so mixed
Latin/number strings inside Chinese runs still render with Noto instead of a
system serif.
"""
import html
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]      # .../amg-one
FONTS = pathlib.Path(__file__).resolve().parents[1]     # .../amg-one/fonts
OUT = FONTS / "chars.txt"

TEXT_FILES = ["index.html", "en.html", "js/main.js", "css/style.css"]

# GB2312 / common Chinese punctuation, always kept even if a page happens to
# omit one today (editorial copy will use them).
EXTRA_PUNCT = "，。、；：？！“”‘’（）《》〈〉【】「」『』〔〕—…·～￥％＃＆＊＋－＝＜＞·"

# Technical symbols used in spec tables / labels (all present in Noto CJK;
# U+2082 ₂ and U+2715 ✕ are site-only symbols not carried by Noto CJK and are
# covered by the IBM Plex Mono subset instead - see build_fonts.py).
EXTRA_SYMBOLS = "×°℃‰±≈≤≥μΣΔπ→←↑↓↗↘·—–"

# ASCII printable: fallback glyphs inside mixed runs.
ASCII = "".join(chr(c) for c in range(0x20, 0x7F))


def collect() -> tuple[str, dict]:
    chars = set()
    per_file = {}
    for rel in TEXT_FILES:
        p = ROOT / rel
        raw = p.read_text(encoding="utf-8")
        # literal non-ASCII codepoints
        lit = {c for c in raw if ord(c) > 127}
        # rendered text after HTML entity decoding (covers &times; / &mdash; ...)
        rendered = {c for c in html.unescape(raw) if ord(c) > 127}
        chars |= lit | rendered
        per_file[rel] = (len(lit), len(rendered))
    extra = {c for c in EXTRA_PUNCT + EXTRA_SYMBOLS if ord(c) > 127}
    ascii_set = set(ASCII)
    before = len(chars)
    chars |= extra
    chars |= ascii_set
    return chars, {"per_file": per_file, "site_nonascii": before,
                   "extra_nonascii": len(extra)}


def main() -> int:
    chars, meta = collect()
    # sort: ASCII first, then by codepoint
    ordered = "".join(sorted(chars, key=lambda c: (ord(c) > 127, ord(c))))
    OUT.write_text(ordered, encoding="utf-8", newline="\n")

    nonascii = [c for c in ordered if ord(c) > 127]
    cjk = [c for c in nonascii if 0x4E00 <= ord(c) <= 0x9FFF]
    print(f"wrote {OUT}")
    print(f"total codepoints: {len(ordered)}  (ascii 95 + non-ascii {len(nonascii)})")
    print(f"CJK unified ideographs: {len(cjk)}")
    print(f"site non-ascii before extras: {meta['site_nonascii']}, extras added: {meta['extra_nonascii']}")
    for rel, (lit, rendered) in meta["per_file"].items():
        print(f"  {rel:16s} literal={lit:5d}  rendered-incl-entities={rendered:5d}")
    missing = sorted({c for c in ordered if 0x4E00 <= ord(c) <= 0x9FFF} - set(cjk))  # never
    print("first 80 non-ascii:", "".join(nonascii[:80]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
