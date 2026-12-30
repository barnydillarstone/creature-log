"""Creature sprites for the cards: one PNG per creature in sprites/, drawn at 1 px per block.
The art window is 320 x 140, so at 2 px blocks a sprite can be up to about 148 x 62.
"""
import os
from PIL import Image
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sprites')


def _load(path):
    def sprite(scale=2):
        im = Image.open(path).convert('RGBA')
        return im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    return sprite


EXTRA = {f[:-4]: _load(os.path.join(DIR, f)) for f in sorted(os.listdir(DIR)) if f.endswith('.png')}
