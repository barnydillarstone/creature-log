"""Placeholder sprites for creature log cards, in the same blocky style as blackfish-edit-system/tools/graphics/sprites.py.
Drawn on a coarse grid, then scaled up with nearest-neighbour."""
from PIL import Image, ImageDraw


def _out(g, gw, gh, scale):
    return g.resize((gw * scale, gh * scale), Image.NEAREST)


def bluntnose_sixgill(scale=5):
    gw, gh = 58, 18
    g = Image.new('RGBA', (gw, gh), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    body = (98, 90, 84, 255); belly = (146, 136, 124, 255); dark = (54, 48, 44, 255); eye = (120, 235, 160, 255)
    d.polygon([(1, 9), (3, 5), (10, 3), (28, 3), (38, 5), (44, 8), (44, 11), (38, 13), (28, 14), (10, 14), (3, 13)], fill=body)
    d.polygon([(3, 12), (10, 13), (28, 13), (38, 12), (43, 11), (28, 11), (10, 11)], fill=belly)
    d.polygon([(42, 7), (57, 2), (57, 5), (50, 10), (44, 12)], fill=body)     # long upper tail lobe
    d.polygon([(34, 5), (37, 1), (40, 5)], fill=body)                        # single dorsal, far back
    d.polygon([(14, 13), (19, 17), (20, 13)], fill=body)                     # pectoral
    for x in (8, 10, 12, 14, 16, 18):                                       # six gill slits
        d.line([(x, 7), (x, 11)], fill=dark)
    d.rectangle([4, 6, 5, 7], fill=eye)
    d.line([(1, 10), (4, 11)], fill=dark)
    return _out(g, gw, gh, scale)


def whitefin_chimaera(scale=5):
    gw, gh = 58, 22
    g = Image.new('RGBA', (gw, gh), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    silver = (156, 164, 172, 255); dark = (92, 100, 108, 255); pale = (196, 202, 206, 255)
    white = (236, 240, 242, 255); eye = (120, 235, 160, 255)
    d.polygon([(1, 11), (3, 7), (8, 5), (16, 6), (26, 8), (36, 10), (46, 11), (57, 12), (46, 13), (36, 14), (26, 16), (14, 16), (6, 15), (2, 13)], fill=silver)
    d.polygon([(4, 14), (14, 15), (26, 15), (36, 13), (26, 13), (14, 13)], fill=pale)
    d.polygon([(10, 6), (12, 0), (13, 6)], fill=dark)                       # dorsal spine, longer than the fin
    d.polygon([(13, 6), (15, 2), (19, 3), (20, 7)], fill=dark)              # first dorsal
    d.line([(15, 2), (19, 3)], fill=white)                                  # white edge on the first dorsal
    d.line([(19, 3), (20, 6)], fill=white)
    d.polygon([(22, 7), (24, 6), (46, 10), (24, 9)], fill=dark)             # long low second dorsal
    d.polygon([(12, 15), (20, 21), (24, 21), (20, 15)], fill=dark)          # big pectoral fin
    d.rectangle([4, 8, 6, 10], fill=eye)
    d.point((5, 9), fill=(20, 40, 30, 255))
    return _out(g, gw, gh, scale)


def _spurdog(gw, gh, snout, fin_h, scale):
    g = Image.new('RGBA', (gw, gh), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    body = (112, 118, 122, 255); belly = (176, 180, 182, 255); dark = (60, 64, 68, 255)
    spine = (230, 230, 220, 255); eye = (120, 235, 160, 255)
    top = gh - 10
    d.polygon([(0, top + 4), (snout, top + 1), (snout + 10, top), (36, top), (46, top + 2), (50, top + 4), (46, top + 6), (36, top + 8), (snout + 10, top + 8), (snout, top + 7)], fill=body)
    d.polygon([(snout, top + 6), (snout + 10, top + 7), (36, top + 7), (46, top + 5), (36, top + 5), (snout + 10, top + 5)], fill=belly)
    d.polygon([(48, top + 3), (gw - 1, top - 3), (gw - 3, top + 4), (gw - 1, top + 9), (48, top + 5)], fill=body)
    d.polygon([(18, top), (20, top - fin_h), (25, top)], fill=body)          # first dorsal
    d.line([(19, top), (20, top - fin_h)], fill=spine)                      # its spine
    d.polygon([(36, top), (38, top - 4), (41, top + 1)], fill=body)          # second dorsal
    d.line([(37, top), (38, top - 4)], fill=spine)
    d.polygon([(16, top + 8), (20, top + 10), (22, top + 8)], fill=body)     # pectoral
    d.line([(snout + 8, top + 3), (snout + 8, top + 5)], fill=dark)          # gill slit
    d.rectangle([snout + 1, top + 2, snout + 2, top + 3], fill=eye)         # green eye
    return _out(g, gw, gh, scale)


def western_longnose_spurdog(scale=5):
    return _spurdog(58, 16, 7, 5, scale)


def western_highfin_spurdog(scale=5):
    return _spurdog(58, 18, 4, 8, scale)


EXTRA = {
    'bluntnose_sixgill': bluntnose_sixgill,
    'whitefin_chimaera': whitefin_chimaera,
    'western_longnose_spurdog': western_longnose_spurdog,
    'western_highfin_spurdog': western_highfin_spurdog,
}
