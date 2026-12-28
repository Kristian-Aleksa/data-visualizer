"""Copies the bundled fonts out of their Fontsource packages into public/fonts.

Each face is kept twice: the WOFF2 the browser shows, and a TTF (letter shapes and kerning only)
that opentype.js reads when text is exported as outlines. Needed only to add or update a font:

    pip install fonttools brotli
    npm i --prefix /tmp/fonts @fontsource/allo ...        (every package named below)
    python3 scripts/import-fonts.py /tmp/fonts/node_modules/@fontsource
    npm run gen:metrics && npm run licenses
"""
import shutil
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

STYLE = {'400': 'Regular', '500': 'Medium', '600': 'SemiBold', '700': 'Bold', '800': 'ExtraBold', '400i': 'Italic'}
FIVE = ['400', '500', '600', '700', '800']
# package: (file name, the faces it has)
FONTS = {
    'allo': ('Allo', FIVE),
    'geist-serif': ('GeistSerif', ['400']),
    'google-sans-flex': ('GoogleSansFlex', FIVE),
    'katagami-sans': ('KatagamiSans', FIVE + ['400i']),
    'paper-mono': ('PaperMono', FIVE),
    'sixrow': ('Sixrow', FIVE + ['400i']),
    'stack-sans-headline': ('StackSansHeadline', FIVE[:4]),
    'stack-sans-notch': ('StackSansNotch', FIVE[:4]),
    'stack-sans-text': ('StackSansText', FIVE[:4]),
}

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / 'public' / 'fonts'
for slug, (name, faces) in FONTS.items():
    (out / slug / 'ttf').mkdir(parents=True, exist_ok=True)
    shutil.copy(src / slug / 'LICENSE', out / slug / 'LICENSE.txt')
    for face in faces:
        file = src / slug / 'files' / f"{slug}-latin-{face[:3]}-{'italic' if face == '400i' else 'normal'}.woff2"
        shutil.copy(file, out / slug / f'{name}-{STYLE[face]}.woff2')
        font = TTFont(file)
        opts = Options(layout_features=['kern'], hinting=False, notdef_outline=True, name_IDs=['*'])
        sub = Subsetter(opts)
        sub.populate(unicodes=list(font.getBestCmap()))
        sub.subset(font)
        font.flavor = None
        font.save(out / slug / 'ttf' / f'{name}-{STYLE[face]}.ttf')
    print(slug, len(faces), 'faces')
