# The opening film

One shader, `film.glsl`, draws the whole film. To change it:

```sh
python name.py Forum.ttf /tmp/name.bin                      # the letters (pillow, numpy, scipy)
node render.cjs /tmp/name.bin /tmp/wide 3200 1800 0 216      # frames, twice the final size (playwright)
node render.cjs /tmp/name.bin /tmp/tall 1440 3120 0 216
sh encode.sh /tmp/wide 1600 900 ../client/public/film/aurum-wide.mp4   # ffmpeg
sh encode.sh /tmp/tall 720 1560 ../client/public/film/aurum-tall.mp4
```

For a quick look, render a few frames small: `node render.cjs /tmp/name.bin /tmp/look 800 450 0 216 15`.
