#!/bin/sh
# sh encode.sh <frames dir> <width> <height> <out.mp4> : halves the size of 60 fps frames, adds bloom, deepens the blacks, encodes.
ffmpeg -v error -y -framerate 60 -i "$1/%04d.jpg" -filter_complex "[0]scale=$2:$3:flags=area,split[a][b];[b]curves=all='0/0 0.62/0 1/0.75',scale=iw/4:-2,gblur=sigma=7,scale=$2:$3[g];[a][g]blend=all_mode=screen,format=yuv444p,curves=all='0/0 0.09/0.035 0.5/0.5 1/1',format=yuv420p" \
  -c:v libx264 -preset slow -crf 26 -g 60 -maxrate 5M -bufsize 5M -profile:v high -movflags +faststart -an "$4"

# The light copy most visitors get: AV1 at 720p (640 wide for the phone film), about a seventh of the size.
[ "$2" -gt "$3" ] && small=1280:720 || small=640:-2
ffmpeg -v error -y -i "$4" -vf scale=$small:flags=lanczos -c:v libsvtav1 -preset 4 -crf 57 -g 480 -pix_fmt yuv420p -an "${4%.mp4}.webm"
