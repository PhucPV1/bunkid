"""Writes the Kim Bun illustration set as SVG files, plus one review sheet."""
import os
import sys


SKIN = "#F7D3BD"
SKIN_D = "#EDBBA2"
CHEEK = "#F4A3A8"
HAIR = "#7A5240"
LINE = "#5A3B2E"


def svg(w, h, body, defs=""):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" '
        f'width="{w}" height="{h}"><defs>{defs}</defs>{body}</svg>\n'
    )


def grad(gid, top, bottom, x2=0, y2=1):
    return (
        f'<linearGradient id="{gid}" x1="0" y1="0" x2="{x2}" y2="{y2}">'
        f'<stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bottom}"/>'
        "</linearGradient>"
    )


def star(cx, cy, r, fill, op=1):
    # Four-point sparkle.
    k = r * 0.28
    d = (
        f"M{cx} {cy - r}Q{cx + k} {cy - k} {cx + r} {cy}"
        f"Q{cx + k} {cy + k} {cx} {cy + r}"
        f"Q{cx - k} {cy + k} {cx - r} {cy}"
        f"Q{cx - k} {cy - k} {cx} {cy - r}Z"
    )
    return f'<path d="{d}" fill="{fill}" opacity="{op}"/>'


def cloud(x, y, s, fill, op=1):
    return (
        f'<g transform="translate({x} {y}) scale({s})" fill="{fill}" opacity="{op}">'
        '<ellipse cx="0" cy="0" rx="46" ry="20"/><circle cx="-18" cy="-12" r="18"/>'
        '<circle cx="10" cy="-20" r="22"/><circle cx="32" cy="-6" r="14"/></g>'
    )


def bunny(x, y, s):
    return _bunny(x, y, s).replace('#FFFFFF', '#F6E4D6')


def _bunny(x, y, s):
    return (
        f'<g transform="translate({x} {y}) scale({s})">'
        '<ellipse cx="-9" cy="-34" rx="7" ry="20" fill="#FFFFFF" transform="rotate(-12 -9 -34)"/>'
        '<ellipse cx="-9" cy="-34" rx="3" ry="13" fill="#F9C5CF" transform="rotate(-12 -9 -34)"/>'
        '<ellipse cx="10" cy="-33" rx="7" ry="20" fill="#FFFFFF" transform="rotate(14 10 -33)"/>'
        '<ellipse cx="10" cy="-33" rx="3" ry="13" fill="#F9C5CF" transform="rotate(14 10 -33)"/>'
        '<ellipse cx="0" cy="22" rx="20" ry="18" fill="#FFFFFF"/>'
        '<circle cx="0" cy="0" r="19" fill="#FFFFFF"/>'
        f'<circle cx="-7" cy="-2" r="2" fill="{LINE}"/><circle cx="7" cy="-2" r="2" fill="{LINE}"/>'
        '<ellipse cx="0" cy="4" rx="2.6" ry="2" fill="#F08BA0"/>'
        '<circle cx="-12" cy="5" r="3.5" fill="#F9C5CF" opacity="0.8"/>'
        '<circle cx="12" cy="5" r="3.5" fill="#F9C5CF" opacity="0.8"/>'
        '<ellipse cx="-15" cy="30" rx="8" ry="6" fill="#FFFFFF"/>'
        '<ellipse cx="15" cy="30" rx="8" ry="6" fill="#FFFFFF"/></g>'
    )


def head(cx, cy, r, asleep, rot=0):
    eyes = (
        f'<path d="M{-r * 0.5} {r * 0.1}q{r * 0.17} {r * 0.16} {r * 0.34} 0M{r * 0.16} {r * 0.1}q{r * 0.17} {r * 0.16} {r * 0.34} 0" '
        f'fill="none" stroke="{LINE}" stroke-width="{r * 0.07}" stroke-linecap="round"/>'
        if asleep
        else f'<circle cx="{-r * 0.33}" cy="{r * 0.1}" r="{r * 0.09}" fill="{LINE}"/>'
        f'<circle cx="{r * 0.33}" cy="{r * 0.1}" r="{r * 0.09}" fill="{LINE}"/>'
        f'<circle cx="{-r * 0.30}" cy="{r * 0.07}" r="{r * 0.03}" fill="#FFFFFF"/>'
        f'<circle cx="{r * 0.36}" cy="{r * 0.07}" r="{r * 0.03}" fill="#FFFFFF"/>'
    )
    mouth = (
        f'<path d="M{-r * 0.1} {r * 0.42}q{r * 0.1} {r * 0.09} {r * 0.2} 0" fill="none" stroke="{LINE}" stroke-width="{r * 0.06}" stroke-linecap="round"/>'
        if asleep
        else f'<path d="M{-r * 0.2} {r * 0.36}q{r * 0.2} {r * 0.3} {r * 0.4} 0z" fill="#D9566B"/>'
    )
    return (
        f'<g transform="translate({cx} {cy}) rotate({rot})">'
        f'<circle cx="{-r * 0.98}" cy="{r * 0.12}" r="{r * 0.2}" fill="{SKIN_D}"/>'
        f'<circle cx="{r * 0.98}" cy="{r * 0.12}" r="{r * 0.2}" fill="{SKIN_D}"/>'
        f'<circle cx="0" cy="0" r="{r}" fill="{SKIN}"/>'
        # Hair: a cap over the top of the head with a little curl.
        f'<path d="M{-r * 0.96} {-r * 0.28}A{r} {r} 0 0 1 {r * 0.96} {-r * 0.28}'
        f'Q{r * 0.55} {-r * 0.62} {r * 0.1} {-r * 0.5}Q{-r * 0.2} {-r * 0.2} {-r * 0.96} {-r * 0.28}Z" fill="{HAIR}"/>'
        f'<path d="M{-r * 0.05} {-r * 0.98}q{r * 0.3} {-r * 0.3} {r * 0.12} {-r * 0.42}" fill="none" stroke="{HAIR}" stroke-width="{r * 0.14}" stroke-linecap="round"/>'
        f'<ellipse cx="{-r * 0.58}" cy="{r * 0.36}" rx="{r * 0.2}" ry="{r * 0.14}" fill="{CHEEK}" opacity="0.7"/>'
        f'<ellipse cx="{r * 0.58}" cy="{r * 0.36}" rx="{r * 0.2}" ry="{r * 0.14}" fill="{CHEEK}" opacity="0.7"/>'
        f"{eyes}{mouth}</g>"
    )


def shine(x, y, rx=6, ry=3.2, rot=-30, op=0.55):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#FFFFFF" opacity="{op}" transform="rotate({rot} {x} {y})"/>'


ICONS = {}

ICONS["feed"] = (
    grad("a", "#FF8FA3", "#EE5C7C"),
    '<path d="M32 54C12 41 6 30 6 21A13 13 0 0 1 32 16A13 13 0 0 1 58 21C58 30 52 41 32 54Z" fill="url(#a)"/>'
    + shine(18, 19, 7, 3.6)
    + '<path d="M49 36c-5 7-8 11-8 15a8 8 0 0 0 16 0c0-4-3-8-8-15z" fill="#FFFFFF"/>'
    '<path d="M49 41c-3 5-5 8-5 10a5 5 0 0 0 10 0c0-2-2-5-5-10z" fill="#FFE9C9"/>',
)

ICONS["bottle"] = (
    grad("a", "#FFE9A3", "#FFD064") + grad("b", "#FFFFFF", "#FFF2DC"),
    '<path d="M26 11c0-5 3-8 6-8s6 3 6 8z" fill="#F7B089"/>'
    '<rect x="21" y="11" width="22" height="8" rx="3.5" fill="#F08A3C"/>'
    '<path d="M22 19h20l3 7v27a7 7 0 0 1-7 7H26a7 7 0 0 1-7-7V26z" fill="url(#b)"/>'
    '<path d="M19 36h26v17a7 7 0 0 1-7 7H26a7 7 0 0 1-7-7z" fill="url(#a)"/>'
    '<path d="M37 30h5M37 38h5M37 46h5" stroke="#F08A3C" stroke-width="2.4" stroke-linecap="round"/>'
    + shine(25, 30, 2.4, 8, 0, 0.7),
)

ICONS["sleep"] = (
    grad("a", "#B7A6F7", "#8C76E8"),
    '<path d="M40 6a24 24 0 1 0 17 37a20 20 0 0 1-17-37z" fill="url(#a)"/>'
    + shine(24, 20, 6, 3)
    + star(50, 18, 8, "#FFD764")
    + star(38, 30, 4, "#FFE9A3")
    + '<g fill="#FFFFFF"><ellipse cx="22" cy="52" rx="15" ry="7"/><circle cx="15" cy="47" r="7"/><circle cx="25" cy="44" r="8"/></g>',
)

ICONS["diaper"] = (
    grad("a", "#A9D4FA", "#74B0EE"),
    '<path d="M5 18h54v8c0 6-7 8-11 10c-3 2-3 16-16 16S19 38 16 36C12 34 5 32 5 26z" fill="url(#a)"/>'
    '<path d="M5 18h54v7H5z" fill="#FFFFFF"/>'
    '<rect x="5" y="19" width="10" height="5" rx="2" fill="#FFD764"/><rect x="49" y="19" width="10" height="5" rx="2" fill="#FFD764"/>'
    + star(32, 36, 6, "#FFFFFF", 0.9)
    + star(22, 31, 3, "#FFFFFF", 0.8)
    + star(42, 31, 3, "#FFFFFF", 0.8),
)

ICONS["pump"] = (
    grad("a", "#D9C8FA", "#B79CF2") + grad("b", "#FFFFFF", "#F3ECFF"),
    '<path d="M8 8l16 9v10L8 34z" fill="url(#a)"/>'
    '<rect x="22" y="15" width="18" height="12" rx="4" fill="#9B7BE6"/>'
    '<rect x="27" y="25" width="14" height="7" rx="2.5" fill="#7B5BD0"/>'
    '<path d="M24 32h20v21a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z" fill="url(#b)"/>'
    '<path d="M24 44h20v9a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z" fill="#FFE9C9"/>'
    '<path d="M38 38h4M38 46h4" stroke="#9B7BE6" stroke-width="2.2" stroke-linecap="round"/>'
    '<path d="M40 21h8a6 6 0 0 1 6 6v3" fill="none" stroke="#9B7BE6" stroke-width="3.4" stroke-linecap="round"/>'
    '<circle cx="54" cy="35" r="5.5" fill="#F58AA5"/>',
)

ICONS["tummy"] = (
    grad("a", "#BFE9B3", "#8FD080"),
    '<rect x="4" y="44" width="56" height="13" rx="6.5" fill="url(#a)"/>'
    f'<ellipse cx="42" cy="40" rx="15" ry="9" fill="#FFD064"/>'
    f'<path d="M30 44q-6 -1 -9 3" fill="none" stroke="{SKIN}" stroke-width="7" stroke-linecap="round"/>'
    + head(22, 28, 14, False)
    + f'<ellipse cx="56" cy="42" rx="5" ry="4" fill="{SKIN}"/>',
)

ICONS["med"] = (
    grad("a", "#FF9D8A", "#F0685A") + grad("b", "#FFE9DD", "#FFD2BE"),
    '<g transform="rotate(-38 32 32)"><rect x="6" y="20" width="52" height="24" rx="12" fill="url(#b)"/>'
    '<path d="M6 32a12 12 0 0 1 12-12h14v24H18a12 12 0 0 1-12-12z" fill="url(#a)"/>'
    + shine(20, 26, 8, 2.6, 0, 0.6)
    + "</g>"
    + star(50, 14, 6, "#FFD764"),
)

ICONS["bath"] = (
    grad("a", "#A9D4FA", "#6FA9EA") + grad("b", "#FFFFFF", "#EAF4FF"),
    '<circle cx="20" cy="18" r="7" fill="#FFFFFF" opacity="0.95"/><circle cx="31" cy="12" r="5" fill="#FFFFFF" opacity="0.9"/>'
    '<circle cx="42" cy="20" r="6" fill="#FFFFFF" opacity="0.95"/><circle cx="30" cy="23" r="6" fill="#FFFFFF"/>'
    '<path d="M6 30h52v6a17 17 0 0 1-17 17H23A17 17 0 0 1 6 36z" fill="url(#a)"/>'
    '<rect x="3" y="26" width="58" height="8" rx="4" fill="url(#b)"/>'
    '<path d="M18 52l-3 7M46 52l3 7" stroke="#4F8FD6" stroke-width="4" stroke-linecap="round"/>'
    '<circle cx="48" cy="19" r="7" fill="#FFD764"/><path d="M53 19l7 2l-7 3z" fill="#F08A3C"/><circle cx="49" cy="17" r="1.4" fill="#5A3B2E"/>'
    + shine(16, 41, 7, 2.6, -14, 0.45),
)

ICONS["growth"] = (
    grad("a", "#FFC58F", "#F5994F") + grad("b", "#FFF7EC", "#FFE4C4"),
    '<rect x="8" y="8" width="48" height="9" rx="4.5" fill="url(#b)"/>'
    '<rect x="28" y="16" width="8" height="8" fill="#F5994F"/>'
    '<rect x="8" y="22" width="48" height="36" rx="12" fill="url(#a)"/>'
    '<circle cx="32" cy="40" r="13" fill="#FFFFFF"/>'
    '<path d="M32 30v3M22 40h3M39 40h3M25 33l2 2M39 33l-2 2" stroke="#F5C9A0" stroke-width="2" stroke-linecap="round"/>'
    '<path d="M32 40l6-7" stroke="#E0556E" stroke-width="2.8" stroke-linecap="round"/><circle cx="32" cy="40" r="2.6" fill="#E0556E"/>',
)

ICONS["vaccine"] = (
    grad("a", "#9BE3D4", "#55C2AE") + grad("b", "#FFFFFF", "#E6FAF5"),
    '<g transform="rotate(45 32 32)"><rect x="29.5" y="-2" width="5" height="12" rx="2" fill="#3BAA98"/>'
    '<rect x="23" y="8" width="18" height="5" rx="2.5" fill="#3BAA98"/>'
    '<rect x="24" y="13" width="16" height="32" rx="4" fill="url(#b)"/>'
    '<rect x="24" y="27" width="16" height="18" rx="4" fill="url(#a)"/>'
    '<path d="M35 18h5M35 24h5M35 30h5" stroke="#3BAA98" stroke-width="2" stroke-linecap="round"/>'
    '<rect x="30.5" y="45" width="3" height="14" rx="1.5" fill="#9AA7B5"/></g>'
    '<path d="M44 34l11 4v8c0 7-5 11-11 13c-6-2-11-6-11-13v-8z" fill="#7CCB6C"/>'
    '<path d="M38.5 46l4 4l7-8" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
)

ICONS["milestone"] = (
    grad("a", "#BFE9B3", "#86C977") + grad("b", "#FFE38A", "#FFC94A"),
    '<rect x="4" y="44" width="56" height="14" rx="5" fill="url(#a)"/>'
    '<rect x="18" y="32" width="42" height="14" rx="5" fill="#A5D896"/>'
    '<rect x="32" y="20" width="28" height="14" rx="5" fill="#BFE9B3"/>'
    '<path d="M46 2l4.3 8.7l9.6 1.4l-7 6.8l1.7 9.5L46 23.900l-8.600 4.500l1.700 -9.500l-7 -6.800l9.600 -1.400z" fill="url(#b)"/>'
    + star(14, 22, 5, "#FFD764")
    + star(24, 10, 3, "#FFE9A3"),
)

ICONS["memory"] = (
    grad("a", "#FF9DB0", "#F0688A") + grad("b", "#FFFFFF", "#FFF2F4"),
    '<rect x="8" y="12" width="44" height="46" rx="8" fill="url(#a)"/>'
    '<rect x="8" y="12" width="9" height="46" rx="4" fill="#D94F6C"/>'
    '<g transform="rotate(8 38 30)"><rect x="22" y="6" width="34" height="38" rx="5" fill="url(#b)"/>'
    '<rect x="26" y="10" width="26" height="22" rx="3" fill="#BFDDF7"/>'
    '<circle cx="45" cy="16" r="3.4" fill="#FFD764"/><path d="M26 30l8-9l6 6l4-4l8 7v0a2 2 0 0 1-2 2H28a2 2 0 0 1-2-2z" fill="#8FD080"/></g>'
    '<path d="M27 54c-4.500-3-6-5.200-6-7.500a3.400 3.400 0 0 1 6-2a3.400 3.400 0 0 1 6 2c0 2.300-1.500 4.500-6 7.500z" fill="#FFE1E7"/>',
)

ICONS["stats"] = (
    grad("a", "#B7A6F7", "#8C76E8") + grad("b", "#A9D4FA", "#74B0EE") + grad("c", "#FF9DB0", "#F0688A"),
    '<rect x="6" y="52" width="52" height="6" rx="3" fill="#D9D2F2"/>'
    '<rect x="10" y="32" width="12" height="22" rx="4" fill="url(#b)"/>'
    '<rect x="26" y="18" width="12" height="36" rx="4" fill="url(#a)"/>'
    '<rect x="42" y="26" width="12" height="28" rx="4" fill="url(#c)"/>'
    + star(48, 12, 6, "#FFD764"),
)

ICONS["sick"] = (
    grad("a", "#FF9DB0", "#EE5C7C") + grad("b", "#FFFFFF", "#FFF0F2"),
    '<path d="M24 12a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v4h-5v-4h-6v4h-5z" fill="#D94F6C"/>'
    '<rect x="6" y="15" width="52" height="42" rx="11" fill="url(#a)"/>'
    '<circle cx="32" cy="36" r="14" fill="url(#b)"/>'
    '<path d="M32 27v18M23 36h18" stroke="#EE5C7C" stroke-width="6" stroke-linecap="round"/>'
    + shine(15, 24, 6, 2.6),
)

ICONS["sun"] = (
    grad("a", "#FFE38A", "#FFC94A"),
    "".join(
        f'<rect x="29.5" y="3" width="5" height="11" rx="2.5" fill="#FFC94A" transform="rotate({a} 32 32)"/>'
        for a in range(0, 360, 45)
    )
    + '<circle cx="32" cy="32" r="15" fill="url(#a)"/>'
    + shine(26, 26, 5, 2.6),
)

