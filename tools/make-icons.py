#!/usr/bin/env python3
"""PWA 아이콘 생성기 — 원본 PNG 한 장에서 192/512 아이콘을 만든다.

사용법
    python3 tools/make-icons.py ../../downloads/hair-icon-client-raw.png icons/client
    python3 tools/make-icons.py ../../downloads/hair-icon-admin-raw.png  icons/admin

- 원본이 둥근 모서리(흰 여백)로 잘려 있으면 모서리를 배경색으로 채워 풀블리드(full-bleed) 정사각형으로 만든다.
- 가운데 84%로 살짝 잘라 아이콘 안에서 그림이 조금 더 크게 보이도록 한다.
- 결과는 <출력접두어>-192.png, <출력접두어>-512.png. (예: icons/client-192.png)
"""
import sys
from PIL import Image, ImageDraw

CROP = 0.84          # 가운데 84%만 사용(모서리 제거 + 그림 확대)
THRESH = 40          # 모서리 여백으로 볼 색 차이 허용치


def make(src, prefix):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    bg = im.getpixel((w // 2, max(2, h // 100)))          # 위쪽 가장자리 배경색
    for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        ImageDraw.floodfill(im, seed, bg, thresh=THRESH)  # 둥근 모서리 여백 → 배경색
    if CROP < 1:
        cw = int(min(w, h) * CROP)
        off_x, off_y = (w - cw) // 2, (h - cw) // 2
        im = im.crop((off_x, off_y, off_x + cw, off_y + cw))
    im.resize((512, 512), Image.LANCZOS).save(prefix + '-512.png', optimize=True)
    im.resize((192, 192), Image.LANCZOS).save(prefix + '-192.png', optimize=True)
    print('wrote', prefix + '-512.png', prefix + '-192.png')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    make(sys.argv[1], sys.argv[2])
