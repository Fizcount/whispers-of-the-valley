import base64, json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent
C = ROOT / 'assets'
uri = lambda p, m: f'data:{m};base64,' + base64.b64encode(p.read_bytes()).decode()
img = dict(floor='map/tileset_floor.png', village='map/tileset_village_abandoned.png', interior='map/tileset_interior_floor.png',
           anim='map/tileset_animated.png', blue='character/samurai_blue/sprite.png', green='character/samurai_green/samurai_green.png',
           ninja='character/ninja_blue/sprite.png', shadow='character/Shadow.png', grass='destroyable/grass.png', crate='destroyable/crate.png',
           pot='destroyable/pot.png', leaf='particle/particle_grass.png', petal='particle/particle_leaf_pink.png', rockfx='particle/particle_rock.png',
           wood='particle/particle_wood.png', heart='ui/heart.png', axe='weapon/axe/in_hand.png', axe2='weapon/axe/sprite.png',
           book='weapon/book/sprite.png', bone='weapon/bone/sprite.png', sword='weapon/big_sword/sprite.png')
music = {k: uri(C / f'music/{n}.mp3', 'audio/mpeg') for k, n in
         dict(plain='theme_plain', dream='theme_dream', lost='theme_lost_village', swamp='theme_swamp').items()}
assets = dict(img={k: uri(C / v, 'image/png') for k, v in img.items()}, music=music)
js = "'use strict';\nconst ASSETS=" + json.dumps(assets) + ';\n' + '\n'.join((ROOT / 'src' / f).read_text() for f in ('data.js', 'engine.js', 'game.js', 'ui.js'))
html = (ROOT / 'src/shell.html').read_text().replace('__FONT__', uri(C / 'font/font_normal.ttf', 'font/ttf')).replace('__SCRIPT__', js)
(ROOT / 'index.html').write_text(html)
print(round(len(html) / 1e6, 2), 'MB')
