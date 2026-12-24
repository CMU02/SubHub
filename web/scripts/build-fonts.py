# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.60.1", "brotli==1.2.0"]
# ///
"""app/assets/fonts의 Paperlogy를 웹용 woff2 조각으로 나눔. 실행: web에서 `bun run fonts`

- 나머지 조각(rest-*): 글꼴의 모든 글자를 코드 순서로 나눈 것. 문구와 상관없이 늘 같음
- 문구 조각(shared, ko, ja, ko-privacy, ja-privacy): 지금 문구에 쓰인 글자만 모은 것
문구 조각을 CSS에서 뒤에 선언하므로 겹치는 글자는 문구 조각에서 받음.
문구에 새 글자가 생기면 이 스크립트를 돌리지 않아도 나머지 조각에서 받아 빠지지 않음.
"""

import hashlib
import io
import json
import re
import subprocess
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

WEB = Path(__file__).resolve().parent.parent
SOURCE = WEB.parent / "app/assets/fonts"
OUT = WEB / "public/fonts/paperlogy"
CSS = WEB / "src/app/fonts.css"
MANIFEST = WEB / "src/lib/fontFiles.ts"

# 화면에 쓰는 굵기만. 늘리면 src의 font-* 클래스와 함께 고침
WEIGHTS = {400: "4Regular", 600: "6SemiBold", 700: "7Bold"}
# 첫 화면에 바로 쓰여 미리 받을 조각
PRELOAD = {"ko": ["shared", "ko"], "en": ["shared"], "ja": ["shared", "ja"]}

ASCII = "".join(map(chr, range(0x20, 0x7F)))
SYMBOLS = "\u00a0©·×–—‘’“”•…→✓₩¥€"
HANGUL = range(0xAC00, 0xD7A4)
HANGUL_CHUNK = 400
CJK_CHUNK = 450


def chunks(points: list[int], size: int) -> list[list[int]]:
    return [points[i : i + size] for i in range(0, len(points), size)]


def make_slices(cmap: set[int]) -> dict[str, tuple[list[int], str]]:
    """이름 → (글자, unicode-range). 뒤에 있는 것이 우선함"""
    out: dict[str, tuple[list[int], str]] = {}

    # 나머지 조각은 범위를 이어서 적어 CSS를 줄임
    def rest(name: str, points: list[int]) -> None:
        out[name] = (points, f"U+{points[0]:X}-{points[-1]:X}")

    kana = [c for c in sorted(cmap) if 0x3040 <= c <= 0x30FF]
    cjk = [c for c in sorted(cmap) if 0x4E00 <= c <= 0x9FFF]
    hangul = [c for c in sorted(cmap) if c in HANGUL]
    other = sorted(cmap - set(kana) - set(cjk) - set(hangul))
    out["rest-other"] = (other, to_ranges(other))
    rest("rest-kana", kana)
    for i, part in enumerate(chunks(cjk, CJK_CHUNK)):
        rest(f"rest-kanji-{i}", part)
    for i, part in enumerate(chunks(hangul, HANGUL_CHUNK)):
        rest(f"rest-hangul-{i}", part)

    text = json.loads(
        subprocess.run(
            ["bun", "scripts/font-text.ts"], cwd=WEB, check=True, capture_output=True, text=True
        ).stdout
    )
    used: set[int] = set()

    def copy(name: str, value: str) -> None:
        points = sorted(({ord(c) for c in value} & cmap) - used)
        if points:
            used.update(points)
            out[name] = (points, to_ranges(points))

    copy("shared", ASCII + SYMBOLS + text["shared"] + text["landing"]["en"] + text["privacy"]["en"])
    for locale in ("ko", "ja"):
        copy(locale, text["landing"][locale])
        copy(f"{locale}-privacy", text["privacy"][locale])
    return out


def to_ranges(points: list[int]) -> str:
    parts: list[list[int]] = []
    for c in points:
        if parts and parts[-1][1] == c - 1:
            parts[-1][1] = c
        else:
            parts.append([c, c])
    return ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in parts)


def build(source: Path, points: list[int]) -> bytes:
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.legacy_kern = True
    # OFL 조건에 따라 저작권·상표·라이선스 표기를 파일 안에 남김
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 7, 13, 14]
    # 만든 시각이 들어가면 내용이 같아도 파일 이름(해시)이 바뀜
    font = TTFont(source, recalcTimestamp=False)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=points)
    subsetter.subset(font)
    buffer = io.BytesIO()
    subset.save_font(font, buffer, options)
    return buffer.getvalue()


def main() -> None:
    slices = make_slices(set(TTFont(SOURCE / f"Paperlogy-{WEIGHTS[400]}.ttf").getBestCmap()))
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.woff2"):
        old.unlink()

    rules, files = [], {}
    for name, (points, ranges) in slices.items():
        for weight, style in WEIGHTS.items():
            data = build(SOURCE / f"Paperlogy-{style}.ttf", points)
            file = f"{name}-{weight}.{hashlib.sha256(data).hexdigest()[:8]}.woff2"
            (OUT / file).write_bytes(data)
            files[(name, weight)] = file
            rules.append(
                "@font-face {\n"
                '  font-family: "Paperlogy";\n'
                f"  font-weight: {weight};\n"
                "  font-display: swap;\n"
                f'  src: url("/fonts/paperlogy/{file}") format("woff2");\n'
                f"  unicode-range: {ranges};\n"
                "}\n"
            )
            if not name.startswith("rest"):
                print(f"{file}: {len(points)}자, {len(data) / 1024:.1f}KB")

    note = "scripts/build-fonts.py가 만든 파일. 직접 고치지 않음"
    CSS.write_text(f"/* {note} */\n" + "\n".join(rules))
    preload = {
        locale: [f"/fonts/paperlogy/{files[(n, w)]}" for n in names for w in WEIGHTS]
        for locale, names in PRELOAD.items()
    }
    body = re.sub(r'"(\w+)":', r"\1:", json.dumps(preload, indent=2))
    MANIFEST.write_text(
        f'// {note}\nimport type {{ Locale }} from "@/content/locales";\n\n'
        f"/** 첫 화면에 바로 쓰여 미리 받는 글꼴 조각 */\n"
        f"export const FONT_PRELOADS: Record<Locale, readonly string[]> = {body};\n"
    )
    subprocess.run(
        ["bunx", "biome", "check", "--write", str(CSS), str(MANIFEST)], cwd=WEB.parent, check=True
    )
    total = sum(f.stat().st_size for f in OUT.glob("*.woff2"))
    print(f"파일 {len(files)}개, 모두 {total / 1024 / 1024:.1f}MB")


if __name__ == "__main__":
    main()
