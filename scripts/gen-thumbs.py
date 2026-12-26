#!/usr/bin/env python3
# 글마다 첫 이미지로 두 가지를 만든다. 첫 이미지나 자를 자리를 바꾸면 gen-shots.py 다음에 돌린다(Pillow 필요).
#   public/thumbs/<slug>.webp  홈 목록 썸네일(폭 480)
#   public/og/<slug>.jpg       링크를 공유할 때 뜨는 그림(1200x630, 옅은 바탕 위에 화면을 띄운 모양)
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
thumbs, og = root / 'public/thumbs', root / 'public/og'
thumbs.mkdir(exist_ok=True)
og.mkdir(exist_ok=True)


def share_card(im: Image.Image) -> Image.Image:
    card = Image.new('RGB', (1200, 630), '#e6eaf1')
    w = 1040 if im.width / im.height > 0.75 else 320
    win = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    h = min(win.height, 570)
    x, y = (1200 - w) // 2, 60 if win.height >= 570 else (630 - h) // 2
    shadow = Image.new('L', card.size, 0)
    ImageDraw.Draw(shadow).rounded_rectangle((x, y + 10, x + w, y + h + 10), 14, fill=70)
    card.paste('#0f172a', mask=shadow.filter(ImageFilter.GaussianBlur(18)))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w, h + (40 if win.height >= 570 else 0)), 14, fill=255)
    card.paste(win.crop((0, 0, w, h)), (x, y), mask)
    return card


for name in ['builds.ts', 'ai.ts']:
    text = (root / 'src/content' / name).read_text()
    for part in re.split(r"(?=\n    slug: ')", text)[1:]:
        slug = re.search(r"slug: '([^']+)'", part)[1]
        first = re.search(r"type: 'image', src: '([^']+)'", part) or re.search(r"src: '([^']+)'", part)
        if not first:
            print('이미지 없음:', slug)
            continue
        src = first[1]
        path = root / 'public' / src.lstrip('/')
        shot = Path(str(path).replace('/projects/', '/shots/')).with_suffix('.webp')
        im = Image.open(shot if shot.exists() else path).convert('RGB')
        im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS).save(thumbs / f'{slug}.webp', 'WEBP', quality=78)
        share_card(im).save(og / f'{slug}.jpg', quality=86)
