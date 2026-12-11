#!/usr/bin/env python3
"""Generate the app's cut-paper style SVG illustrations (app/public/images).

Original artwork in the design palette: simple signing figures with hands posed
for each sign. Re-run after editing: python tools/illustrations/make_illustrations.py
"""
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "app" / "public" / "images"
PEACH, PARCH, OCHRE, INK, ACCENT, TEAL, SAGE = "#F5E4D3", "#FBF6EE", "#EEDCC5", "#251916", "#C84B31", "#00647D", "#2D6A4F"
SKIN = ["#C98A5E", "#A8693F", "#D9A17A"]


def capsule(x, y, w, l, ang, fill):
    return f'<rect x="{x - w / 2:.1f}" y="{y - l:.1f}" width="{w}" height="{l}" rx="{w / 2}" fill="{fill}" transform="rotate({ang} {x} {y})"/>'


def hand(x, y, ang=0, s=1.0, fingers=(1, 1, 1, 1), thumb=1, fill=SKIN[0], mirror=False):
    """A stylised hand. (x, y) = wrist, ang = rotation (0 = fingers up). fingers: index..pinky extended (1) or folded (0)."""
    parts = []
    parts.append(f'<rect x="-18" y="-40" width="36" height="42" rx="12" fill="{fill}"/>')
    lens = [30, 34, 31, 24]
    xs = [-13, -4.5, 4.5, 13]
    for fx, L, ext in zip(xs, lens, fingers):
        parts.append(capsule(fx, -34, 8.5, L if ext else 9, 0, fill))
    tl = 24 if thumb else 12
    parts.append(capsule(-16, -10, 9, tl, -55 if thumb else -20, fill))
    # knuckle crease for character
    parts.append(f'<path d="M-12 -26 Q0 -22 12 -26" stroke="{INK}" stroke-opacity=".18" stroke-width="2" fill="none" stroke-linecap="round"/>')
    sx = -s if mirror else s
    return f'<g transform="translate({x} {y}) rotate({ang}) scale({sx} {s})">' + "".join(parts) + "</g>"


def fist(x, y, ang=0, s=1.0, fill=SKIN[0]):
    return hand(x, y, ang, s, (0, 0, 0, 0), 0, fill)


def person(cx, base, s, skin, shirt, hair=INK, child=False):
    """Bust: shoulders + head, simple calm face."""
    hr = 46 * s
    hy = base - 150 * s
    p = [
        f'<path d="M{cx - 120 * s} 640 L{cx - 120 * s} {base} Q{cx - 115 * s} {base - 95 * s} {cx} {base - 98 * s} Q{cx + 115 * s} {base - 95 * s} {cx + 120 * s} {base} L{cx + 120 * s} 640 Z" fill="{shirt}"/>',
        f'<rect x="{cx - 14 * s}" y="{hy + 30 * s}" width="{28 * s}" height="{30 * s}" fill="{skin}"/>',
        f'<circle cx="{cx}" cy="{hy}" r="{hr}" fill="{skin}"/>',
    ]
    if child:
        p.append(f'<path d="M{cx - hr} {hy - 4 * s} Q{cx - hr} {hy - hr * 1.15} {cx} {hy - hr * 1.05} Q{cx + hr} {hy - hr * 1.15} {cx + hr} {hy - 4 * s} Q{cx + hr * .4} {hy - hr * .55} {cx - hr} {hy - 4 * s} Z" fill="{hair}"/>')
        p.append(f'<circle cx="{cx + hr * .85}" cy="{hy - hr * .55}" r="{12 * s}" fill="{hair}"/>')
    else:
        p.append(f'<path d="M{cx - hr * 1.05} {hy + 18 * s} Q{cx - hr * 1.2} {hy - hr * 1.3} {cx} {hy - hr * 1.08} Q{cx + hr * 1.2} {hy - hr * 1.3} {cx + hr * 1.05} {hy + 18 * s} Q{cx + hr * .7} {hy - hr * .5} {cx - hr * .2} {hy - hr * .7} Q{cx - hr * .8} {hy - hr * .4} {cx - hr * 1.05} {hy + 18 * s} Z" fill="{hair}"/>')
    ey = hy + 2 * s
    p.append(f'<path d="M{cx - 18 * s} {ey} q6 {-5 * s} 12 0 M{cx + 6 * s} {ey} q6 {-5 * s} 12 0" stroke="{INK}" stroke-width="{3 * s}" fill="none" stroke-linecap="round"/>')
    p.append(f'<path d="M{cx - 11 * s} {hy + 22 * s} Q{cx} {hy + 31 * s} {cx + 11 * s} {hy + 22 * s}" stroke="{INK}" stroke-width="{3 * s}" fill="none" stroke-linecap="round"/>')
    p.append(f'<circle cx="{cx - 26 * s}" cy="{hy + 16 * s}" r="{6 * s}" fill="{ACCENT}" fill-opacity=".25"/><circle cx="{cx + 26 * s}" cy="{hy + 16 * s}" r="{6 * s}" fill="{ACCENT}" fill-opacity=".25"/>')
    return "".join(p), (cx, hy, hr)


def motion(d):
    return f'<path d="{d}" stroke="{INK}" stroke-width="3" stroke-dasharray="6 7" fill="none" stroke-linecap="round"/>'


def arrowhead(x, y, ang):
    return f'<path d="M-9 -7 L3 0 L-9 7" transform="translate({x} {y}) rotate({ang})" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'


def frame(content, bg=PEACH, blob=OCHRE, label=None):
    lab = ""
    if label:
        lab = f'<text x="300" y="572" text-anchor="middle" font-family="DM Mono, monospace" font-size="20" letter-spacing="2" fill="{INK}" fill-opacity=".55">{label}</text>'
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">'
        f'<rect width="600" height="600" fill="{bg}"/>'
        f'<path d="M90 120 C170 40 430 50 510 140 C590 230 560 430 470 500 C380 570 170 560 100 470 C30 380 10 200 90 120 Z" fill="{blob}"/>'
        '<g fill="#251916" fill-opacity=".05">'
        + "".join(f'<circle cx="{(i * 97) % 600}" cy="{(i * 53) % 600}" r="2"/>' for i in range(40))
        + "</g>"
        + content
        + lab
        + "</svg>"
    )


def sign_scene(sign, skin=SKIN[0], shirt=ACCENT, child=True):
    body, (cx, hy, hr) = person(300, 485, 1.9, skin, shirt, child=child)
    S = 2.0
    h = ""
    if sign == "namaste":
        h = hand(286, 480, 8, S, fill=skin) + hand(314, 480, -8, S, fill=skin, mirror=True)
    elif sign == "water":
        h = hand(350, 410, -15, S, (1, 1, 1, 0), 0, fill=skin)
        h += f'<path d="M420 250 l18 -12 M426 270 l22 0" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    elif sign == "thankyou":
        h = hand(360, 430, 30, S, fill=skin)
        h += motion("M420 300 Q500 300 535 380") + arrowhead(535, 380, 65)
    elif sign == "mother":
        h = hand(430, 350, -25, S, fill=skin, mirror=True)
        h += f'<path d="M455 170 l18 -14 M462 192 l24 0" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    elif sign == "help":
        h = hand(180, 490, 90, S, fill=skin) + fist(300, 455, 0, 1.8, fill=skin)
        h += motion("M450 500 L450 400") + arrowhead(450, 396, -90)
    elif sign == "play":
        h = hand(140, 470, -25, S, (0, 0, 0, 1), 1, fill=skin) + hand(460, 470, 25, S, (0, 0, 0, 1), 1, fill=skin, mirror=True)
        h += motion("M70 300 q-24 40 0 80") + motion("M530 300 q24 40 0 80")
    return frame(body + h)


def duo(scene):
    """Two people (adult + child), used for hero / lesson pictures."""
    a, (ax, ay, ar) = person(200, 470, 1.5, SKIN[1], TEAL)
    c, (cx, cy, cr) = person(430, 540, 1.1, SKIN[2], ACCENT, child=True)
    extra = ""
    if scene == "hero":
        extra = hand(190, 470, 8, 1.5, fill=SKIN[1]) + hand(210, 470, -8, 1.5, fill=SKIN[1], mirror=True)
        extra += hand(422, 560, 8, 1.1, fill=SKIN[2]) + hand(438, 560, -8, 1.1, fill=SKIN[2], mirror=True)
        extra += f'<path d="M290 220 q20 -24 40 0 q20 -24 40 0 q-6 22 -40 40 q-34 -18 -40 -40Z" fill="{ACCENT}"/>'
    elif scene == "greeting":
        extra = hand(320, 400, 20, 1.5, fill=SKIN[1]) + hand(540, 520, -20, 1.1, fill=SKIN[2], mirror=True)
        extra += f'<circle cx="520" cy="110" r="40" fill="#F2B84B"/>'
    elif scene == "meal":
        extra = f'<rect x="0" y="540" width="600" height="60" fill="#8C4D3F"/>'
        extra += f'<path d="M300 470 h56 l-6 70 h-44 Z" fill="{PARCH}" stroke="{INK}" stroke-width="3"/><path d="M308 490 h40" stroke="{TEAL}" stroke-width="6"/>'
        extra += hand(490, 520, -12, 1.1, (1, 1, 1, 0), 0, fill=SKIN[2])
    elif scene == "feelings":
        extra = f'<g fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"><path d="M80 120 q20 -20 40 0"/><path d="M500 140 q20 -20 40 0"/></g>'
        extra += f'<path d="M455 160 q14 -18 28 0 q14 -18 28 0 q-4 16 -28 30 q-24 -14 -28 -30Z" fill="{ACCENT}"/>'
        extra += hand(540, 530, 25, 1.1, fill=SKIN[2], mirror=True)
    return frame(a + c + extra)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files = {
        "sign-namaste.svg": sign_scene("namaste", SKIN[0], ACCENT),
        "sign-water.svg": sign_scene("water", SKIN[2], TEAL),
        "sign-thankyou.svg": sign_scene("thankyou", SKIN[1], SAGE),
        "sign-mother.svg": sign_scene("mother", SKIN[0], "#8C4D3F", child=False),
        "sign-help.svg": sign_scene("help", SKIN[2], ACCENT),
        "sign-play.svg": sign_scene("play", SKIN[1], TEAL),
        "hero-family.svg": duo("hero"),
        "lesson-greeting.svg": duo("greeting"),
        "lesson-mealtime.svg": duo("meal"),
        "lesson-feelings.svg": duo("feelings"),
    }
    for name, svg in files.items():
        (OUT / name).write_text(svg)
    print(f"wrote {len(files)} illustrations to {OUT}")


if __name__ == "__main__":
    main()
