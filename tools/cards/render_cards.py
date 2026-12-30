"""Render creature log cards for the website.
Needs blackfish-edit-system/tools/graphics on PYTHONPATH and BLACKFISH_FONTS set (see pixelkit.py there).
    PYTHONPATH=../blackfish-edit-system/tools/graphics python tools/cards/render_cards.py
"""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
import sprites
from extra_sprites import EXTRA
sprites.SPRITES.update(EXTRA)
import creature_card
creature_card.SPRITES.update(EXTRA)
from pixelkit import scale
out_dir = os.path.join(here, '..', '..', 'cards')
for spec in json.load(open(os.path.join(here, 'specs.json'))):
    scale(creature_card.render(spec), 2).save(os.path.join(out_dir, spec['out']))
    print('wrote', spec['out'])
    # shiny version: a looping animation, plus a still for people who turn animations off
    name = spec['out'][:-4]
    frames = [scale(creature_card.render_shiny(spec, i / 24), 2).convert('RGB') for i in range(24)]
    os.makedirs(os.path.join(out_dir, 'shiny'), exist_ok=True)
    frames[4].save(os.path.join(out_dir, 'shiny', name + '.png'))
    frames[0].save(os.path.join(out_dir, 'shiny', name + '.webp'), save_all=True, append_images=frames[1:], duration=110, loop=0, lossless=True, method=4)
