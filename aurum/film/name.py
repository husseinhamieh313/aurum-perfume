"""Writes the name's signed-distance field (float32, 1536 x 614) for the film. Usage: python name.py Forum.ttf out.bin"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

W, H, SS = 1536, 614, 2          # the field is 1.25 name-widths across and 0.5 high
font = ImageFont.truetype(sys.argv[1], 400)
gap, text = 0.055, 'AURUM'
advance = [font.getlength(c) + gap * 400 for c in text]
scale = W * SS / 1.25 / (sum(advance) - gap * 400)
font = ImageFont.truetype(sys.argv[1], round(400 * scale))
img = Image.new('L', (W * SS, H * SS))
draw, x = ImageDraw.Draw(img), W * SS * 0.1
top, bottom = font.getbbox('U')[1], font.getbbox('A')[3]
for c, a in zip(text, advance):
    draw.text((x, H * SS / 2 - (top + bottom) / 2), c, font=font, fill=255)
    x += a * scale
ink = np.asarray(img) > 127
d = nd.distance_transform_edt(~ink) - nd.distance_transform_edt(ink)
d = nd.gaussian_filter(d, 2.2)[::SS, ::SS] / (W * SS / 1.25)
d.astype('<f4').tofile(sys.argv[2])
