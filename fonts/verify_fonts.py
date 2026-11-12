# -*- coding: utf-8 -*-
"""AMG ONE self-hosted webfont audit - fontTools based PASS/FAIL gate.

Usage (from anywhere):
    python fonts/verify_fonts.py
    python fonts/verify_fonts.py --quiet

Checks, for every delivered woff2 in fonts/:
  1. the file exists and parses as WOFF2 (requires brotli);
  2. family / subfamily / weight in the internal name table match the plan;
  3. file size is within its budget (CJK <= 300 KB per weight, serif <= 250 KB,
     mono <= 40 KB);
  4. glyph coverage: every non-ASCII character in the current index.html and
     en.html is covered - either by the CJK faces (site text) or, for the two
     symbols Noto Sans/Serif CJK does not ship (U+2082 SUBSCRIPT TWO used in
     "CO2", U+2715 MULTIPLICATION X used by the lightbox close button), by the
     IBM Plex Mono faces;
  5. union coverage of index.html + en.html is 100% (hard gate);
  6. the full fonts/chars.txt inventory is covered by the CJK faces (minus the
     documented mono handoff) and the mono symbol inventory is covered by the
     mono faces.

Uncovered characters never raise: they are listed and the run reports FAIL,
so a later copy edit that adds new characters fails loudly instead of
crashing.  Exit code: 0 = PASS, 1 = FAIL.
"""
import argparse
import html
import pathlib
import sys

FONTS = pathlib.Path(__file__).resolve().parent
ROOT = FONTS.parent

SITE_FILES = ("index.html", "en.html")
TEXT_FILES = ("index.html", "en.html", "js/main.js", "css/style.css")

# Characters Noto Sans/Serif CJK do not carry (verified against the upstream
# OTFs); they are covered by the IBM Plex Mono subsets instead.
#   U+2082 SUBSCRIPT TWO  - "CO₂" in the spec table / legal note
#   U+2715 MULTIPLICATION X - lightbox close button label
HANDOFF = {0x2082: "\u2082", 0x2715: "\u2715"}

# Symbols the mono faces must carry (site labels: units, arrows, ranges...).
MONO_SYMBOLS = "\u00d7\u00b0\u2082\u00b3\u00b7\u2014\u2013\u2011\u2192\u2191\u2193\u2190\u2194\u00b1\u2248\u2264\u2265\u2030\u2032\u2033\u2026\u201c\u201d\u2018\u2019\u2022\u00a9\u00ae\u20ac\u2122\u2715"

FONT_SPECS = [
    dict(file="noto-sans-sc-400.woff2", family="Noto Sans SC", subfamily="Regular",
         weight=400, limit=300 * 1024, kind="cjk"),
    dict(file="noto-sans-sc-500.woff2", family="Noto Sans SC", subfamily="Medium",
         weight=500, limit=300 * 1024, kind="cjk"),
    dict(file="noto-sans-sc-700.woff2", family="Noto Sans SC", subfamily="Bold",
         weight=700, limit=300 * 1024, kind="cjk"),
    dict(file="noto-serif-sc-600.woff2", family="Noto Serif SC", subfamily="SemiBold",
         weight=600, limit=250 * 1024, kind="cjk"),
    dict(file="plex-mono-400.woff2", family="IBM Plex Mono", subfamily="Regular",
         weight=400, limit=40 * 1024, kind="mono"),
    dict(file="plex-mono-500.woff2", family="IBM Plex Mono", subfamily="Medium",
         weight=500, limit=40 * 1024, kind="mono"),
]


def fmt_chars(codepoints) -> str:
    """Printable 'char (U+XXXX)' list, safe for any console encoding."""
    return " ".join(f"{chr(cp)} (U+{cp:04X})" for cp in sorted(codepoints))


def read_text(path: pathlib.Path) -> str:
    return path.read_text(encoding="utf-8-sig")


def site_chars() -> tuple[set, dict]:
    """Non-ASCII characters rendered by the site pages (literal + entities)."""
    chars, per_file = set(), {}
    for rel in SITE_FILES:
        p = ROOT / rel
        if not p.exists():
            continue
        raw = read_text(p)
        rendered = html.unescape(raw)
        found = {c for c in raw + rendered if ord(c) > 127}
        chars |= found
        per_file[rel] = len(found)
    return chars, per_file


def inventory_chars(explicit: set) -> tuple[set, list]:
    """fonts/chars.txt inventory; any site char missing from it is reported."""
    p = FONTS / "chars.txt"
    if not p.exists():
        return set(), []
    inv = set(read_text(p))
    return inv, sorted(explicit - inv)


def font_cmap(font) -> set:
    cmap = font.getBestCmap() or {}
    return set(cmap)


def check_font(spec: dict, site: set, inventory: set, quiet: bool) -> dict:
    """Return a result dict; never raises on missing glyphs."""
    res = dict(spec=spec, ok=True, problems=[], warnings=[], info=[])
    path = FONTS / spec["file"]
    res["size"] = 0
    res["glyphs"] = 0
    res["coverage"] = "n/a"
    res["cmap"] = set()

    if not path.exists():
        res["problems"].append("file is missing")
        res["ok"] = False
        return res
    res["size"] = path.stat().st_size
    if res["size"] > spec["limit"]:
        res["problems"].append(
            f"too large: {res['size']/1024:.1f} KB > budget {spec['limit']/1024:.0f} KB")
        res["ok"] = False
    elif res["size"] < 1024:
        res["problems"].append(f"suspiciously small: {res['size']} bytes")
        res["ok"] = False

    try:
        from fontTools.ttLib import TTFont  # imported here so a missing dep is reported cleanly
        font = TTFont(str(path))
    except Exception as exc:                    # malformed font: FAIL, do not crash
        res["problems"].append(f"cannot parse: {type(exc).__name__}: {exc}")
        res["ok"] = False
        return res

    try:
        if font.flavor != "woff2":
            res["problems"].append(f"not a WOFF2 container (flavor={font.flavor!r})")
        res["glyphs"] = font["maxp"].numGlyphs
        family = font["name"].getDebugName(1) or "?"
        subfamily = font["name"].getDebugName(2) or "?"
        weight = font["OS/2"].usWeightClass
        res["family"], res["subfamily"], res["weight"] = family, subfamily, weight
        if family != spec["family"]:
            res["problems"].append(f"internal family {family!r} != {spec['family']!r}")
        if subfamily != spec["subfamily"]:
            res["problems"].append(f"internal style {subfamily!r} != {spec['subfamily']!r}")
        if int(weight) != spec["weight"]:
            res["problems"].append(f"OS/2 weight {weight} != {spec['weight']}")
        res["cmap"] = font_cmap(font)
        cmap = font.getBestCmap() or {}

        if spec["kind"] == "cjk":
            handoff_chars = {chr(cp) for cp in HANDOFF}
            required = site - handoff_chars
            missing = {ord(c) for c in required if ord(c) not in cmap}
            inv_required = inventory - handoff_chars
            inv_missing = {ord(c) for c in inv_required if ord(c) not in cmap}
            if missing:
                res["problems"].append(
                    f"site coverage missing {len(missing)} char(s): {fmt_chars(missing)}")
            if inv_missing:
                res["warnings"].append(
                    f"chars.txt inventory missing {len(inv_missing)} char(s): "
                    f"{fmt_chars(inv_missing)}")
            covered = len(site - handoff_chars - {chr(c) for c in missing})
            total = len(site - handoff_chars)
            res["coverage"] = f"{covered}/{total} site chars"
            res["info"].append(
                "mono handoff: " + fmt_chars(set(HANDOFF) & {ord(c) for c in site}) if
                (set(HANDOFF) & {ord(c) for c in site}) else "no mono handoff needed")
        else:
            required = set(range(0x20, 0x7F)) | {ord(c) for c in MONO_SYMBOLS}
            missing = {cp for cp in required if cp not in cmap}
            if missing:
                res["problems"].append(
                    f"mono inventory missing {len(missing)} codepoint(s): "
                    + " ".join(f"U+{cp:04X}" for cp in sorted(missing)))
            covered = len(required - missing)
            res["coverage"] = f"{covered}/{len(required)} mono glyphs"
            if not missing:
                res["info"].append("symbols: " + MONO_SYMBOLS)
    finally:
        font.close()

    res["ok"] = res["ok"] and not res["problems"]
    return res


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="AMG ONE webfont audit")
    parser.add_argument("--quiet", action="store_true", help="only print the summary")
    args = parser.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

    site, per_file = site_chars()
    inventory, site_not_in_inventory = inventory_chars(site)
    cjk_site = {c for c in site if ord(c) not in HANDOFF}

    print("AMG ONE webfont verification")
    print(f"  fonts dir : {FONTS}")
    print(f"  site chars: index.html + en.html -> {len(site)} non-ASCII "
          f"({', '.join(f'{k} {v}' for k, v in per_file.items())})")
    print(f"  inventory : fonts/chars.txt -> {len(inventory)} codepoints")
    if site_not_in_inventory:
        print("  WARN chars.txt is stale; site has chars not in the inventory: "
              + fmt_chars({ord(c) for c in site_not_in_inventory}))
        print("       -> re-run: python fonts/_build/extract_chars.py && "
              "python fonts/_build/build_fonts.py")
    print()

    results = []
    for spec in FONT_SPECS:
        res = check_font(spec, site, inventory, args.quiet)
        results.append(res)
        status = "PASS" if res["ok"] else "FAIL"
        size_kb = res["size"] / 1024
        line = (f"[{status}] {spec['file']:24s} {size_kb:6.1f} KB / "
                f"{spec['limit']/1024:.0f} KB  {res['glyphs']:5d} glyphs  "
                f"family={res.get('family', '?'):14s} weight={res.get('weight', '?')}  "
                f"{res['coverage']}")
        if res["ok"]:
            print(line)
        else:
            print(line)
            for p in res["problems"]:
                print(f"         x {p}")
        if not args.quiet:
            for p in res["warnings"]:
                print(f"         ! {p}")
            if res["ok"]:
                for i in res["info"]:
                    print(f"         - {i}")

    # Union coverage over all delivered faces: the hard site gate.
    union = set()
    for res in results:
        if res["size"]:
            union |= res["cmap"]
    missing_union = {ord(c) for c in site if ord(c) not in union}
    union_ok = not missing_union
    print()
    if union_ok:
        print(f"[PASS] union site coverage: {len(site)}/{len(site)} non-ASCII chars "
              f"covered by the self-hosted set")
    else:
        print(f"[FAIL] union site coverage: {len(site) - len(missing_union)}/{len(site)}; "
              f"missing {len(missing_union)}: {fmt_chars(missing_union)}")

    fonts_ok = all(r["ok"] for r in results)
    size_ok = all(r["size"] <= r["spec"]["limit"] for r in results if r["size"])
    result = "PASS" if (fonts_ok and union_ok and size_ok) else "FAIL"
    print()
    print(f"RESULT: {result}  ({len(results)} fonts checked, "
          f"limits {'ok' if size_ok else 'violated'}, "
          f"site coverage {'100%' if union_ok else 'incomplete'})")
    if not union_ok:
        print("Re-generate the subsets after a copy change:")
        print("  python fonts/_build/extract_chars.py && python fonts/_build/build_fonts.py")
    return 0 if result == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
