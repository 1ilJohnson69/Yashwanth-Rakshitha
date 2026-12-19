"""Fit a family photo to the arched temple frame on the families page.

  python3 tools/fit-niche-photo.py INPUT.jpg assets/photos/OUTPUT.jpg

The frame's opening is taller than most photos (about 0.86 : 1), so cropping a group photo to it
cuts people off at the sides. This keeps the whole photo, places it at the bottom of the opening, and
fills the arch's curved top with a soft, blurred continuation of the photo's own background.
"""
import sys
from PIL import Image, ImageFilter

OPENING = 1033 * 0.64 / (1200 * 0.637)   # width / height of the photo area in the frame
W = 900

def main(src, dst):
    im = Image.open(src).convert('RGB')
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    H = round(W / OPENING)
    if im.height >= H:  # already tall enough: crop from the top
        out = im.crop((0, im.height - H, W, im.height))
    else:
        out = Image.new('RGB', (W, H))
        top = H - im.height
        # the photo's top band, stretched up and heavily blurred, as a quiet background for the arch
        # (only the very top rows: they are background, clear of anyone's head)
        band = im.crop((0, 0, W, max(12, im.height // 40))).resize((W, top + 120), Image.BICUBIC)
        band = band.filter(ImageFilter.GaussianBlur(28))
        out.paste(band, (0, 0))
        # blend the photo in over a soft seam
        mask = Image.new('L', im.size, 255)
        seam = 90
        for y in range(seam):
            mask.paste(round(255 * y / seam), (0, y, W, y + 1))
        out.paste(im, (0, top), mask)
    out.save(dst, quality=86, optimize=True, progressive=True)
    print(dst, out.size)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
