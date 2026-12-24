"""Рисует иконку приложения из пиксель-арта 16x16.

Запуск из корня репозитория:  python3 tools/icon.py
Создаёт:
  app/src/main/res/mipmap-*/ic_launcher.png             обычная иконка (старые Android)
  app/src/main/res/mipmap-*/ic_launcher_foreground.png  передний слой адаптивной иконки
  app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml    адаптивная иконка (Android 8+)
  app/src/main/res/values/colors.xml                    цвет фона иконки
  store/graphics/icon-512.png                           иконка для Google Play
"""
import os
from PIL import Image

ART = [
"................",
"................",
".......OO.......",
".......YY.......",
"........C.......",
"....CCCCCCCC....",
"...CDDDDDDDDC...",
"...CDWWDDWWDC...",
"...CDWKDDWKDC...",
"...CDDDDDDDDC...",
"...CDDOOOODDC...",
"...CDDDDDDDDC...",
"....CCCCCCCC....",
"..LLLLLLLLLLLL..",
"..LBBLLRRLLGGL..",
"................",
]
BG = (29, 24, 36)
PAL = {'C': (63, 208, 182), 'D': (18, 15, 23), 'W': (239, 233, 244), 'K': (63, 208, 182),
       'O': (255, 90, 54), 'Y': (255, 200, 60), 'L': (120, 80, 50), 'B': (90, 140, 255),
       'R': (255, 90, 54), 'G': (120, 220, 90)}
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RES = os.path.join(ROOT, 'app', 'src', 'main', 'res')


def art(transparent):
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0) if transparent else BG + (255,))
    for y, row in enumerate(ART):
        for x, ch in enumerate(row):
            if ch != '.':
                im.putpixel((x, y), PAL[ch] + (255,))
    return im


def centered(size, scale, transparent):
    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0) if transparent else BG + (255,))
    a = art(True).resize((16 * scale, 16 * scale), Image.NEAREST)
    off = (size - 16 * scale) // 2
    canvas.alpha_composite(a, (off, off))
    return canvas


DENS = [('mdpi', 48, 108), ('hdpi', 72, 162), ('xhdpi', 96, 216), ('xxhdpi', 144, 324), ('xxxhdpi', 192, 432)]
for d, legacy, fg in DENS:
    out = os.path.join(RES, 'mipmap-' + d)
    os.makedirs(out, exist_ok=True)
    art(False).convert('RGB').resize((legacy, legacy), Image.NEAREST).save(os.path.join(out, 'ic_launcher.png'))
    # робот примерно в половину слоя: так его не обрезает круглая маска лаунчера
    centered(fg, int(fg * 0.55 / 16), True).save(os.path.join(out, 'ic_launcher_foreground.png'))

os.makedirs(os.path.join(RES, 'mipmap-anydpi-v26'), exist_ok=True)
with open(os.path.join(RES, 'mipmap-anydpi-v26', 'ic_launcher.xml'), 'w') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n'
            '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
            '    <background android:drawable="@color/ic_launcher_background"/>\n'
            '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
            '</adaptive-icon>\n')
with open(os.path.join(RES, 'values', 'colors.xml'), 'w') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
            '    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % BG)

os.makedirs(os.path.join(ROOT, 'store', 'graphics'), exist_ok=True)
centered(512, 24, False).save(os.path.join(ROOT, 'store', 'graphics', 'icon-512.png'))
print('ok')
