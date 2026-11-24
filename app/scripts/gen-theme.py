import re, sys
root = sys.argv[1]
fm = open(f"{root}/DESIGN.md").read().split("---")[1]
colors = dict(re.findall(r'^  ([a-z0-9-]+): "(#[0-9A-Fa-f]+)"', fm.split("typography:")[0], re.M))
light = {k: v for k, v in colors.items() if not k.endswith("-dark")}
def dark(k): return colors.get(f"{k}-dark", light[k])

# HeroUI semantic variable -> v2 token
hero = {
  "background": "bg", "foreground": "ink",
  "surface": "surface", "surface-foreground": "ink",
  "surface-secondary": "surface-2", "surface-secondary-foreground": "ink",
  "surface-tertiary": "control-fill", "surface-tertiary-foreground": "ink",
  "overlay": "surface-sheet", "overlay-foreground": "ink", "backdrop": "scrim",
  "muted": "ink-3",
  "default": "control-fill", "default-foreground": "ink",
  "accent": "brand", "accent-foreground": "on-brand",
  "field-background": "surface", "field-foreground": "ink",
  "field-placeholder": "ink-3", "field-border": "field-outline",
  "success": "brand-ink", "success-foreground": "on-brand",
  "warning": "warning", "warning-foreground": "on-danger",
  "danger": "danger", "danger-foreground": "on-danger",
  "segment": "segmented-thumb", "segment-foreground": "ink",
  "border": "separator", "separator": "separator",
  "focus": "brand-ink", "link": "brand-ink",
}
# v2 tokens exposed as Tailwind colors (names HeroUI already owns are skipped)
skip = {"surface", "danger", "warning", "separator", "bg"}
own = [k for k in light if k not in skip]

def block(mode):
    get = (lambda k: light[k]) if mode == "light" else dark
    out = [f"    @variant {mode} {{", "      /* HeroUI semantic variables, mapped to v2 tokens */"]
    out += [f"      --{h}: {get(t)};" for h, t in hero.items()]
    out += ["      --surface-shadow: 0 0 0 0 transparent;",
            "      --overlay-shadow: 0 0 0 0 transparent;",
            "      --field-shadow: 0 0 0 0 transparent;",
            "", "      /* v2 tokens (DESIGN.md) */"]
    out += [f"      --color-{k}: {get(k)};" for k in own]
    out.append("    }")
    return "\n".join(out)

typo = {
 # name: (size, line, weight, tracking_em)
 "display": (52,56,"bold",-0.015), "large-title": (34,41,"bold",-0.006),
 "title": (28,34,"bold",-0.005), "headline-small": (24,32,"semibold",0),
 "countdown": (22,26,"bold",-0.003), "title-medium": (22,28,"semibold",0),
 "headline": (17,24,"semibold",0), "body-17": (17,22,"normal",0),
 "body": (16,22,"normal",0), "body-reading": (16,26,"normal",0),
 "body-strong": (16,22,"semibold",0), "callout": (15,20,"medium",0),
 "callout-strong": (15,20,"semibold",0), "footnote": (13,18,"normal",0),
 "footnote-medium": (13,18,"medium",0), "footnote-strong": (13,18,"semibold",0),
 "caption": (12,16,"medium",0), "caption-strong": (12,16,"semibold",0),
 "tab": (11,13,"medium",0),
}
utils = []
for n,(s,l,w,t) in typo.items():
    ls = f"\n  letter-spacing: {round(s*t,2)}px;" if t else ""
    utils.append(f"@utility type-{n} {{\n  font-family: var(--font-{w});\n  font-size: {s}px;\n  line-height: {l}px;{ls}\n}}")

radius = dict(re.findall(r'^  ([a-z]+): "(\d+)px"', fm.split("rounded:")[1].split("spacing:")[0], re.M))

css = f"""/* Generated from DESIGN.md by scripts/gen-theme.py. Edit DESIGN.md, then regenerate. */
@import 'tailwindcss';
@import 'uniwind';
@import 'heroui-native/styles';

/* HeroUI 내부 컴포넌트가 쓰는 유틸리티 클래스도 생성 (패키지는 저장소 루트 node_modules에 설치됨) */
@source '../node_modules/heroui-native/lib';

@theme {{
  /* Paperlogy, one family per weight (React Native has no font fallback) */
  --font-normal: 'Paperlogy-Regular';
  --font-medium: 'Paperlogy-Medium';
  --font-semibold: 'Paperlogy-SemiBold';
  --font-bold: 'Paperlogy-Bold';

  /* Radius */
{chr(10).join(f'  --radius-{k}: {v}px;' for k, v in radius.items())}
}}

@layer theme {{
  :root {{
{block("light")}

{block("dark")}
  }}
}}

/* Type scale. Paperlogy digits share one advance width, so figures line up without tnum. */
{chr(10).join(utils)}
"""
open(f"{root}/app/global.css", "w").write(css)
print(len(own), "own tokens;", len(hero), "hero vars;", len(typo), "type styles;", radius)
