"""Scenes by time of day and theme, the extra icons, and a review sheet.

Usage: python3 build2.py <out dir>
"""
import os
import re
import sys

from art_base import ICONS, SKIN, bunny, cloud, grad, head, shine, star, svg

OUT = sys.argv[1]

PERIODS = ["sang", "trua", "chieu", "toi"]
POSES = ["awake", "sleep"]
THEMES = ["light", "dark", "night"]

# The frame of a scene (spec 2026-12-24 lần 2, R17). The status card of the
# home page starts at CARD, 75% of the height; what lies below it is under the
# card. The greeting and the baby's name are read over the band left of BAND_X
# and above BAND_Y, so nothing but sky may be drawn there (R18).
W, H = 390, 244
CARD = 183
BAND_X, BAND_Y = 240, 66
# The awake baby is drawn smaller so that its head fits between the band and
# the card (R18: a factor from 0.8 to 1.0); the sleeping baby keeps its size
# and the whole bed moves up by SLEEP_UP.
AWAKE_SCALE = 0.9
AWAKE_HEAD_Y = 133
SLEEP_UP = 84

# Page colour under the scene, per theme (lavender stands in for the 5 light themes).
PAGE = {"light": "#E3DDE9", "dark": "#0F0B12", "night": "#0A0705"}

# Sky top/bottom, sun or moon (x, y, r, colour), hill colours.
SKY = {
    "light": {
        "sang": ("#BFE0F7", "#FFE6CF"),
        "trua": ("#A9D6F8", "#EAF6FF"),
        "chieu": ("#FFD3A6", "#FBC6CC"),
        "toi": ("#BFB2EE", "#F2D3E6"),
    },
    "dark": {
        "sang": ("#2A3552", "#5A4460"),
        "trua": ("#243A5C", "#3E5578"),
        "chieu": ("#4A3350", "#7A4B55"),
        "toi": ("#1B1638", "#3A2850"),
    },
    "night": {p: ("#0A0705", "#1C1009") for p in PERIODS},
}
BODY = {
    "sang": (62, 95, 26, "#FFD27A"),
    "trua": (318, 70, 30, "#FFD764"),
    "chieu": (344, 97, 30, "#FFB25C"),
}
# Three clouds per daytime sky, as (x, y, scale, opacity).
CLOUDS = {
    "sang": [(326, 114, 0.9, 0.9), (254, 94, 0.5, 0.8), (20, 134, 0.42, 0.85)],
    "trua": [(64, 114, 0.9, 0.9), (252, 100, 0.5, 0.8), (366, 126, 0.42, 0.85)],
    "chieu": [(62, 116, 0.9, 0.9), (262, 94, 0.5, 0.8), (16, 148, 0.42, 0.85)],
}
HILLS = {
    "sang": ("#D5EFC6", "#BFE5B0", "#A5D896"),
    "trua": ("#D5EFC6", "#BFE5B0", "#A5D896"),
    "chieu": ("#E2E3B0", "#CFDD9C", "#B5CF86"),
    "toi": ("#BFD6CF", "#A9C9C0", "#93BBB0"),
}


def hex_rgb(c):
    return int(c[1:3], 16), int(c[3:5], 16), int(c[5:7], 16)


def rgb_hex(r, g, b):
    return "#%02X%02X%02X" % (round(r), round(g), round(b))


def to_dark(c):
    r, g, b = hex_rgb(c)
    k, t = 0.62, 0.12
    base = (36, 26, 34)
    return rgb_hex(*(v * k * (1 - t) + bv * t for v, bv in zip((r, g, b), base)))


def to_night(c):
    r, g, b = hex_rgb(c)
    lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    t = (lum**1.4) * 0.66
    lo, hi = hex_rgb("#0A0705"), hex_rgb("#D9895C")
    return rgb_hex(*(a + (z - a) * t for a, z in zip(lo, hi)))


def to_night_icon(c):
    r, g, b = hex_rgb(c)
    lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    t = min(1.0, (lum**1.1) * 1.05)
    lo, hi = hex_rgb("#2A160B"), hex_rgb("#F4A070")
    return rgb_hex(*(a + (z - a) * t for a, z in zip(lo, hi)))


MAP = {"light": lambda c: c, "dark": to_dark, "night": to_night, "night-icon": to_night_icon}


def remap(text, theme):
    return re.sub(r"#[0-9A-Fa-f]{6}", lambda m: MAP[theme](m.group(0)), text)


def sky_part(period, theme):
    top, bottom = SKY[theme][period]
    defs = grad("sky", top, bottom)
    b = f'<rect width="{W}" height="{H}" fill="url(#sky)"/>'
    fig = ""
    if period == "toi":
        glow = "#FFF6D6"
        fig += f'<circle cx="312" cy="78" r="80" fill="url(#glow)"/>'
        fig += '<path d="M330 44a38 38 0 1 0 22 62a30 30 0 0 1-22-62z" fill="#FFE9A3"/>'
        fig += '<circle cx="322" cy="92" r="3" fill="#F6D67C"/><circle cx="334" cy="74" r="2" fill="#F6D67C"/>'
        # No star or cloud in the top 66 of the picture left of x = 240: the
        # greeting and the baby's name are read there, in every theme.
        for x, y, r, o in [(52, 96, 7, 0.95), (24, 76, 4, 0.7), (102, 82, 3.5, 0.75), (150, 74, 4, 0.8), (238, 72, 4, 0.9), (250, 30, 3.5, 0.7), (372, 132, 4, 0.7)]:
            fig += star(x, y, r, "#FFFFFF", o)
        fig += cloud(72, 124, 0.62, "#FFFFFF", 0.5) + cloud(266, 104, 0.5, "#FFFFFF", 0.45)
    else:
        x, y, r, colour = BODY[period]
        glow = "#FFF1B8"
        fig += f'<circle cx="{x}" cy="{y}" r="{r * 2.8}" fill="url(#glow)"/><circle cx="{x}" cy="{y}" r="{r}" fill="{colour}"/>'
        # The clouds stay below the header band, like the stars above.
        for cx, cy, s, o in CLOUDS[period]:
            fig += cloud(cx, cy, s, "#FFFFFF", o)
    glow_def = (
        f'<radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="{MAP[theme](glow)}" stop-opacity="{0.9 if theme == "light" else 0.45}"/>'
        f'<stop offset="1" stop-color="{MAP[theme](glow)}" stop-opacity="0"/></radialGradient>'
    )
    return defs + glow_def, b + remap(fig, theme)


def awake_part(period):
    h2, h1a, h1b = HILLS[period]
    defs = grad("hill1", h1a, h1b) + grad("hill2", h2, h1a) + grad("suit", "#FFE08A", "#FFD064")
    b = f'<path d="M-10 170Q90 100 210 156T400 134V{H}H-10Z" fill="url(#hill2)"/>'
    b += f'<path d="M-10 206Q120 146 240 192T400 182V{H}H-10Z" fill="url(#hill1)"/>'
    for x, y in [(40, 220), (332, 212), (300, 236), (92, 236)]:
        b += f'<g transform="translate({x} {y})">'
        for a in range(0, 360, 72):
            b += f'<ellipse cx="0" cy="-7.5" rx="3.6" ry="5" fill="#FFFFFF" transform="rotate({a})"/>'
        b += '<circle r="3.4" fill="#FFD764"/></g>'
    # The baby, drawn as before around its head at (195, 168), then scaled
    # about that point and moved so the head sits at AWAKE_HEAD_Y.
    s = AWAKE_SCALE
    b += f'<g id="figure" transform="translate({round(195 * (1 - s), 2)} {round(AWAKE_HEAD_Y - 168 * s, 2)}) scale({s})">'
    b += f'<path d="M158 214Q132 176 124 164" fill="none" stroke="{SKIN}" stroke-width="20" stroke-linecap="round"/>'
    b += f'<path d="M232 214Q258 176 266 164" fill="none" stroke="{SKIN}" stroke-width="20" stroke-linecap="round"/>'
    b += f'<ellipse cx="150" cy="292" rx="30" ry="17" fill="{SKIN}" transform="rotate(-14 150 292)"/>'
    b += f'<ellipse cx="240" cy="292" rx="30" ry="17" fill="{SKIN}" transform="rotate(14 240 292)"/>'
    b += '<path d="M152 216Q195 196 238 216Q252 262 236 296Q195 310 154 296Q138 262 152 216Z" fill="url(#suit)"/>'
    b += '<path d="M148 226Q134 204 128 192L148 184Q160 204 170 214Z" fill="#FFD064"/>'
    b += '<path d="M242 226Q256 204 262 192L242 184Q230 204 220 214Z" fill="#FFD064"/>'
    b += star(195, 258, 12, "#FFFFFF", 0.9)
    b += head(195, 168, 46, False) + "</g>"
    b += bunny(306, 164, 0.7)
    return defs, b


def sleep_part():
    defs = grad("blanket", "#F7B6C6", "#EE94AC")
    # The bed as before, moved up as one piece; only the three Z differ, laid
    # flatter so that none reaches the header band.
    b = f'<g id="figure" transform="translate(0 {-SLEEP_UP})">'
    b += cloud(120, 276, 2.3, "#FFFFFF", 0.95) + cloud(292, 290, 2.0, "#FFFFFF", 0.95)
    b += '<rect x="0" y="286" width="390" height="54" fill="#FFFFFF" opacity="0.95"/>'
    b += '<path d="M150 262C168 196 300 184 332 250C340 268 336 282 326 288L146 288Z" fill="url(#blanket)"/>'
    for x, y in [(206, 232), (246, 216), (286, 236), (228, 262), (270, 262), (310, 266), (186, 266)]:
        b += star(x, y, 5, "#FFFFFF", 0.75)
    b += '<rect x="146" y="246" width="62" height="17" rx="8.5" fill="#FFF7EC" transform="rotate(-24 177 254)"/>'
    b += head(132, 222, 40, True, rot=-14)
    b += f'<circle cx="186" cy="246" r="9" fill="{SKIN}"/>'
    b += bunny(66, 250, 0.8)
    b += '<g fill="none" stroke="#7B66D9" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.85">'
    b += '<path d="M178 176h12l-12 14h12"/><path d="M200 164h9l-9 10h9" stroke-width="2.6"/><path d="M218 156h6l-6 7h6" stroke-width="2.2"/></g>'
    return defs, b + "</g>"


def scene(pose, period, theme, fade_out=True):
    sky_defs, sky_body = sky_part(period, theme)
    fig_defs, fig_body = awake_part(period) if pose == "awake" else sleep_part()
    page = PAGE[theme]
    fade = (
        f'<linearGradient id="bottom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{page}" stop-opacity="0"/>'
        f'<stop offset="1" stop-color="{page}"/></linearGradient>'
    )
    figures = remap(fig_body, theme)
    if theme != "light":
        figures = figures.replace(MAP[theme]("#7B66D9"), "#B9AEFF" if theme == "dark" else "#D9895C")
    if not fade_out:
        # The app fades the bottom with a CSS mask, so one file serves every theme of a family.
        return svg(W, H, sky_body + figures, sky_defs + remap(fig_defs, theme))
    body = sky_body + figures + f'<rect x="0" y="{CARD}" width="{W}" height="{H - CARD}" fill="url(#bottom)"/>'
    return svg(W, H, body, sky_defs + remap(fig_defs, theme) + fade)


# ---- Extra icons -----------------------------------------------------------

ICONS["temp"] = (
    grad("a", "#FF9D8A", "#F0685A") + grad("b", "#FFEDE4", "#FFD2BE"),
    '<g transform="rotate(35 32 32)"><rect x="25" y="3" width="14" height="42" rx="7" fill="url(#b)"/>'
    '<circle cx="32" cy="48" r="12" fill="url(#b)"/>'
    '<rect x="29" y="18" width="6" height="28" rx="3" fill="url(#a)"/><circle cx="32" cy="48" r="8" fill="url(#a)"/>'
    '<path d="M41 12h-4M41 19h-4M41 26h-4" stroke="#F0685A" stroke-width="2" stroke-linecap="round"/></g>'
    + shine(40, 46, 3, 1.6, 0, 0.6),
)

ICONS["solids"] = (
    grad("a", "#FFC58F", "#F5994F"),
    '<g transform="rotate(28 46 22)"><ellipse cx="46" cy="10" rx="6" ry="8" fill="#B79CF2"/><rect x="44" y="16" width="4" height="22" rx="2" fill="#B79CF2"/></g>'
    '<path d="M14 28a18 12 0 0 1 36 0z" fill="#A5D896"/>'
    '<circle cx="24" cy="22" r="3" fill="#F5994F"/><circle cx="36" cy="20" r="2.5" fill="#FFD764"/>'
    '<path d="M8 30h48a24 24 0 0 1-48 0z" fill="url(#a)"/>'
    '<rect x="5" y="26" width="54" height="8" rx="4" fill="#FFE4C4"/>'
    '<rect x="22" y="52" width="20" height="6" rx="3" fill="#E0823A"/>'
    + shine(18, 40, 6, 2.4, -20, 0.4),
)

ICONS["water"] = (
    grad("a", "#A9D4FA", "#6FA9EA") + grad("b", "#F2FAFF", "#D5EAFB"),
    '<path d="M38 36L46 5" stroke="#F58AA5" stroke-width="4.5" stroke-linecap="round"/>'
    '<path d="M15 12h34l-4 43a5 5 0 0 1-5 4H24a5 5 0 0 1-5-4z" fill="url(#b)"/>'
    '<path d="M17 30h30l-2.300 25a5 5 0 0 1-5 4H24a5 5 0 0 1-5-4z" fill="url(#a)"/>'
    + shine(24, 42, 2.4, 8, 6, 0.5)
    + '<circle cx="38" cy="44" r="2.5" fill="#FFFFFF" opacity="0.6"/><circle cx="33" cy="50" r="1.6" fill="#FFFFFF" opacity="0.6"/>',
)

ICONS["note"] = (
    grad("a", "#FFF1BD", "#FFDD7A"),
    '<rect x="10" y="8" width="40" height="50" rx="8" fill="url(#a)"/>'
    '<rect x="10" y="8" width="40" height="12" rx="6" fill="#F2B93B"/>'
    '<path d="M18 30h24M18 38h24M18 46h13" stroke="#D29A2B" stroke-width="3" stroke-linecap="round"/>'
    '<g transform="rotate(38 48 42)"><rect x="44.500" y="22" width="8" height="26" rx="2.500" fill="#7DB7F0"/>'
    f'<path d="M44.500 48h8l-4 8z" fill="{SKIN}"/><rect x="44.500" y="22" width="8" height="6" rx="2.500" fill="#F58AA5"/></g>',
)

ICONS["symptom"] = (
    grad("a", "#FF9D8A", "#EE6A5C"),
    '<rect x="6" y="12" width="52" height="42" rx="13" fill="url(#a)"/>'
    '<path d="M13 34h9l4-9l7 18l5-9h13" fill="none" stroke="#FFFFFF" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round"/>'
    + shine(16, 21, 6, 2.6)
    + '<path d="M50 12c-5-3.500-7-6-7-8.500a3.800 3.800 0 0 1 7-2a3.800 3.800 0 0 1 7 2c0 2.500-2 5-7 8.500z" fill="#FFD764"/>',
)

ICONS["noise"] = (
    grad("a", "#D6CCFB", "#A794F0"),
    '<g fill="url(#a)"><ellipse cx="24" cy="40" rx="19" ry="11"/><circle cx="16" cy="33" r="10"/><circle cx="28" cy="28" r="12"/></g>'
    + shine(22, 24, 5, 2.4)
    + '<path d="M46 24q7 9 0 18M53 17q12 16 0 32" fill="none" stroke="#8C76E8" stroke-width="3.800" stroke-linecap="round"/>',
)

ICONS["music"] = (
    grad("a", "#FF9DB0", "#F0688A"),
    '<path d="M22 14l28-7v9l-28 7z" fill="#D94F6C"/>'
    '<rect x="22" y="14" width="5.500" height="32" rx="2.700" fill="#D94F6C"/><rect x="44.500" y="8" width="5.500" height="32" rx="2.700" fill="#D94F6C"/>'
    '<ellipse cx="17" cy="47" rx="10.500" ry="8" fill="url(#a)" transform="rotate(-16 17 47)"/>'
    '<ellipse cx="39.500" cy="41" rx="10.500" ry="8" fill="url(#a)" transform="rotate(-16 39.500 41)"/>'
    + shine(13, 44, 3.6, 1.8)
    + star(12, 16, 6, "#FFD764"),
)

ICONS["holding"] = (
    grad("a", "#FF8FA3", "#EE5C7C"),
    '<path d="M32 38C21 30.500 17 25 17 19.500a7.500 7.500 0 0 1 15-3a7.500 7.500 0 0 1 15 3C47 25 43 30.500 32 38z" fill="url(#a)"/>'
    + shine(23, 18, 4, 2)
    + f'<path d="M6 38c7-2 13 0 17 6l9 4l9-4c4-6 10-8 17-6v7c-4 10-14 15-26 15S10 55 6 45z" fill="{SKIN}"/>'
    '<path d="M23 44l9 4l9-4" fill="none" stroke="#EDBBA2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
)

NEW_ICONS = ["temp", "solids", "water", "note", "symptom", "noise", "music", "holding"]

FILES = {}
for pose in POSES:
    for period in PERIODS:
        for theme in THEMES:
            FILES[f"scene-{pose}-{period}-{theme}"] = scene(pose, period, theme)
for name, (defs, body) in ICONS.items():
    FILES[f"icon-{name}"] = svg(64, 64, body, defs)


def prefixed(inner_svg, prefix):
    """The inside of one file with its gradient ids made unique, for inlining."""
    inner = re.sub(r'id="([^"]+)"', lambda m: f'id="{prefix}{m.group(1)}"', inner_svg)
    return re.sub(r"url\(#([^)]+)\)", lambda m: f"url(#{prefix}{m.group(1)})", inner)


def strip_icons(names, theme, bg, tile):
    """One strip of icons on tiles, as a single file."""
    parts = []
    for i, name in enumerate(names):
        defs, body = ICONS[name]
        inner = prefixed(f"<defs>{defs}</defs>{body}", f"i{i}")
        x = 10 + i * 78
        parts.append(f'<rect x="{x}" y="10" width="66" height="66" rx="22" fill="{tile}"/>')
        parts.append(f'<g transform="translate({x + 11} 21) scale(0.6875)">{remap(inner, theme)}</g>')
    w = 20 + len(names) * 78 - 12
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 86" width="{w}" height="86">'
        f'<rect width="{w}" height="86" fill="{bg}"/>' + "".join(parts) + "</svg>\n"
    )


STRIP = ["feed", "bottle", "sleep", "diaper", "med", "bath", "growth", "vaccine"]
FILES["strip-icons-dark"] = strip_icons(STRIP, "light", "#0F0B12", "#241C26")
FILES["strip-icons-night"] = strip_icons(STRIP, "night-icon", "#0A0705", "#1A110B")

for name, text in FILES.items():
    with open(os.path.join(OUT, f"{name}.svg"), "w") as f:
        f.write(text)

# Review sheet (local only): scenes 4 x 6, then every icon.
cells = []
row = 0
for theme in THEMES:
    for pose in POSES:
        for col, period in enumerate(PERIODS):
            cells.append(f'<image href="scene-{pose}-{period}-{theme}.svg" x="{col * 200}" y="{row * 132}" width="195" height="122"/>')
        row += 1
y0 = row * 132 + 10
for i, name in enumerate(ICONS):
    x, y = 10 + (i % 8) * 98, y0 + (i // 8) * 98
    cells.append(f'<rect x="{x}" y="{y}" width="86" height="86" rx="24" fill="#EEE9F3"/>')
    cells.append(f'<image href="icon-{name}.svg" x="{x + 14}" y="{y + 14}" width="58" height="58"/>')
y1 = y0 + ((len(ICONS) + 7) // 8) * 98
cells.append(f'<image href="strip-icons-dark.svg" x="0" y="{y1}" width="632" height="86"/>')
cells.append(f'<image href="strip-icons-night.svg" x="0" y="{y1 + 90}" width="632" height="86"/>')
h = y1 + 186
with open(os.path.join(OUT, "_sheet.svg"), "w") as f:
    f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 {h}" width="800" height="{h}"><rect width="800" height="{h}" fill="#E3DDE9"/>' + "".join(cells) + "</svg>")
print(len(FILES), "files")


# ---- The files the app ships (spec 2026-12-24): <out>/app/scenes and <out>/app/icons.
APP_ICONS = [
    "feed", "bottle", "sleep", "diaper", "pump", "tummy", "med", "temp", "solids", "water", "bath", "note", "symptom",
    "growth", "vaccine", "milestone", "memory", "stats", "noise", "music", "holding",
]
app = os.path.join(OUT, "app")
os.makedirs(os.path.join(app, "scenes"), exist_ok=True)
os.makedirs(os.path.join(app, "icons"), exist_ok=True)
for pose in POSES:
    for period in PERIODS:
        for theme in THEMES:
            with open(os.path.join(app, "scenes", f"{pose}-{period}-{theme}.svg"), "w") as f:
                f.write(scene(pose, period, theme, fade_out=False))
for name in APP_ICONS:
    defs, body = ICONS[name]
    with open(os.path.join(app, "icons", f"{name}.svg"), "w") as f:
        f.write(svg(64, 64, body, defs))
    with open(os.path.join(app, "icons", f"{name}.night.svg"), "w") as f:
        f.write(svg(64, 64, remap(body, "night-icon"), remap(defs, "night-icon")))
print("app:", len(os.listdir(os.path.join(app, "scenes"))), "scenes,", len(os.listdir(os.path.join(app, "icons"))), "icon files")
