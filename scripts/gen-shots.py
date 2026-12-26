#!/usr/bin/env python3
# 본문용 화면 이미지 생성. public/projects 의 원본 PNG 에서 imageCrops 에 적은 부분만 잘라
# 폭 2000 이하 webp 로 public/shots 에 둔다. 본문은 이 파일을 쓰고, 눌러 크게 볼 때만 원본을 받는다.
# 캡처나 자를 자리를 바꾸면 다시 돌린다(Pillow 필요).
import re
import shutil
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
out = root / 'public/shots'
crops = {k: [int(n) for n in v.split(',')] for k, v in re.findall(
    r"'(/projects/[^']+)': \[([^\]]+)\]", (root / 'src/content/imageCrops.ts').read_text())}


def make(png: Path):
    key = '/' + str(png.relative_to(root / 'public'))
    im = Image.open(png).convert('RGB')
    if key in crops:
        x, y, w, h = crops[key]
        im = im.crop((x, y, min(x + w, im.width), min(y + h, im.height)))
    if im.width > 2000:
        im = im.resize((2000, round(im.height * 2000 / im.width)), Image.LANCZOS)
    dst = (out / png.relative_to(root / 'public/projects')).with_suffix('.webp')
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, 'WEBP', quality=86)


if __name__ == '__main__':
    shutil.rmtree(out, ignore_errors=True)
    files = sorted((root / 'public/projects').rglob('*.png'))
    with ProcessPoolExecutor(6) as pool:
        list(pool.map(make, files))
    print(len(files), '장')
