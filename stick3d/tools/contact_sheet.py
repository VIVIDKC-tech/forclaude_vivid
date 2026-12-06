#!/usr/bin/env python3
"""usage: contact_sheet.py <frameDir> <outPrefix> [every=15] [fps=30]  -> <outPrefix>_0.png ... (7x6 grids with timestamps)"""
import sys, glob, os, subprocess, tempfile
d, pre = sys.argv[1], sys.argv[2]; ev = int(sys.argv[3]) if len(sys.argv) > 3 else 15; fps = 30
fr = sorted(glob.glob(os.path.join(d, 'f*.png'))); tmp = tempfile.mkdtemp(); small = []
for k, f in enumerate(fr[::ev]):
    o = os.path.join(tmp, 'c%03d.png' % k)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-vf', "scale=240:-1,drawtext=text='%.1f':x=6:y=6:fontsize=22:fontcolor=yellow:box=1:boxcolor=black@0.6" % (k * ev / fps), o]); small.append(o)
for s in range(0, len(small), 42):
    lst = os.path.join(tmp, 'l%d.txt' % s); open(lst, 'w').write(''.join("file '%s'\nduration 1\n" % p for p in small[s:s + 42]))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-vf', 'tile=7x6', '-frames:v', '1', '-update', '1', '%s_%d.png' % (pre, s // 42)])
print('sheets written')
