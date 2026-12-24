"""Rebuild the 16 public expression candies (Python 3, NumPy, Pillow).

Each candy's outer shell, two poses, pointer mask, fracture sections and
two-layer filling are sampled from the same parametric profile. Other models
are left intact. Run from a checkout with the committed assets in place.
"""
import ast
import json
from math import cos, sin, pi, hypot
from pathlib import Path
import struct
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / 'docs'
# Stable keys are used by the catalog, saved recipes and material settings.
# key, tint, radius x/y, number of lobes, relief, phase, tilt
STYLES = [
    ('hoop', 'ff9b3f', .369, .367, 8, .02, 0, .01),
    ('puddle', '8fe494', .374, .36, 7, .125, -.45, -.01),
    ('bokchoi', '8bd65d', .347, .403, 3, .074, 1.54, -.09),
    ('mikan', 'ffac47', .386, .358, 10, .032, .10, .05),
    ('giggle', 'ffcd48', .362, .362, 12, .102, .13, .03),
    ('meadow', 'ffe4b5', .388, .316, 6, .116, .19, .015),
    ('hiss', 'ffbe4c', .38, .368, 3, .13, -1.57, -.02),
    ('mochi', 'ffb0c1', .366, .37, 4, .066, .77, -.025),
    ('orbit', 'ffe264', .36, .36, 5, .174, -1.57, .01),
    ('sodaPop', 'fe8caa', .333, .402, 3, .048, -1.57, -.13),
    ('cocoa', 'ce855d', .393, .32, 2, .044, 0., .04),
    ('polar', 'bedb7b', .369, .348, 4, .107, .72, .065),
    ('decree', 'ffca5c', .375, .311, 4, .139, .45, -.09),
    ('puff', 'e69e57', .382, .347, 6, .055, 0., .03),
    ('tide', '6ad3ee', .389, .332, 8, .095, .22, .05),
    ('hop', 'ff9667', .336, .40, 3, .065, 1.57, .11),
]

def read(name):
    source = (ROOT / (name + '.js')).read_text()
    if name == 'groups':
        groups = source.split('export const groups = ', 1)[1].split('export const rootFor', 1)[0]
        return ast.literal_eval(groups.strip().rstrip(';'))
    return json.loads(source.split('export default ')[1].strip())

def write(name, seq, about):
    rows = ',\n'.join(json.dumps(row, separators=(',', ':')) for row in seq)
    (ROOT / (name + '.js')).write_text('// ' + about + '\nexport default [\n' + rows + '\n]\n')

def shape(i, angle):
    _, _, rx, ry, n, relief, phase, tilt = STYLES[i]
    x, y = np.cos(angle), np.sin(angle)
    radius = (1 + relief * np.cos(n * (angle - phase)) + tilt * y)
    if i in (10, 12):
        radius *= 1 - .29 * np.exp(-13*x*x) * np.maximum(0., -y)
    if i in (9, 15):
        radius *= 1 + .16*y*(1 if i == 9 else -1)*x*x
    return radius / np.hypot(x/rx, y/ry)

def height(i, r):
    return np.maximum(0, 1 - r**2.8)**.55 * (.171 + .014*cos(i))

def mesh(i, pose):
    # Closed 3D surface with one shared equator. Positive Y is down on screen.
    sectors, rings = 96, 32
    points, faces = [(0., 0., float(height(i, 0)))], []
    for j in range(1, rings):
        a = j * pi / rings
        r = sin(a)
        z = height(i, r) * (1 if j < rings/2 else -.68)
        for k in range(sectors):
            t = k * 2*pi/sectors
            rad = r * shape(i, t)
            dent = pose * .022 * (1-r)**2
            points.append((rad*cos(t), rad*sin(t), z - dent))
    bottom = len(points)
    points.append((0., 0., -.68*height(i, 0)))
    for k in range(sectors):
        a, b = 1+k, 1+(k+1)%sectors
        faces.append((0, a, b))
        for j in range(1, rings-1):
            faces.extend([(a, a+sectors, b), (b, a+sectors, b+sectors)])
            a += sectors
            b += sectors
        faces.append((a, bottom, b))
    xyz = np.rint(np.asarray(points)*32767).astype('<i2')
    indices = np.asarray(faces, dtype='<u2')
    return struct.pack('<II', len(points), indices.size) + xyz.tobytes() + indices.tobytes()

def skin(i, pose):
    s = 768
    y, x = (np.indices((s,s), dtype=np.float32)+.5) / s - .5
    r = np.hypot(x, y) / shape(i, np.arctan2(y,x))
    dz, dx = np.gradient(height(i, r) * s)
    sun = (.37*dx+.61*dz+.89) / np.sqrt(1+dx*dx+dz*dz)
    tint = np.array(list(bytes.fromhex(STYLES[i][1])))
    shade = .735 + .237*sun - .18*y
    pearl = np.maximum(0, sun - 1.00)*.37 + .09*np.exp(-90*(r-.93)**2)
    cocoa = np.stack([shade,shade**1.24,shade**1.32], axis=2) * tint
    silk = .43*np.exp(-((x+.125)**2/.039 + (y+.19)**2/.018))
    silk += .28*np.exp(-((x-.13)**2/.039 + (y-.20)**2/.011))
    if i == 5:
        spots = ((x+.22)**2+(y+.265)**2<.017) | ((x-.307)**2+(y-.183)**2<.011)
        cocoa[spots] *= [.58,.39,.37]
    if i == 0:
        seams = np.minimum(abs(x),abs(y+.29*x+.17))
        seams = np.minimum(seams, abs(abs(x)-.29+1.3*y*y))
        cocoa[seams<.004] *= [.89,.65,.53]
    if i == 13:
        for k in (-1,0,1):
            slit = ((x-k*.102+(y+.185)*.45)/.026)**2 + ((y+.185)/.078)**2
            cocoa[slit<1] = [255,224,162]
    rgba = np.empty((s,s,4), np.uint8)
    rgba[:,:,:3] = np.clip(cocoa+(255-cocoa)*(silk+pearl)[:,:,None],0,255)
    rgba[:,:,3] = np.clip((1-r)*s*.35+1.5,0,1)*255
    im = Image.fromarray(rgba)
    d=ImageDraw.Draw(im)
    ink='#572e32'
    def pt(x,y):
        return round((.5+x)*s), round((.5+y)*s)
    def ellipse(x,y,w,h,color):
        d.ellipse((pt(x-w,y-h),pt(x+w,y+h)),fill=color)
    def arc(x,y,w,h,a,b,color=ink,lw=10):
        d.arc((pt(x-w,y-h),pt(x+w,y+h)),a,b,fill=color,width=lw)
    # Facial marks are printed under the glaze. The expression changes on contact.
    y0 = .009 + .026*sin(i*1.6)
    for side in (-1,1):
        u=side*(.112+.012*cos(i))
        ellipse(u*1.29,y0+.051,.042,.021,'#ee826f' if i%2 else '#fb8273')
        if pose or (i%4==0 and side==1):
            arc(u,y0-.002,.038,.031,195,345)
        elif i%4==2:
            arc(u,y0-.01,.034,.031,20,160)
        else:
            ellipse(u,y0,.023,.033,ink)
            ellipse(u-.007,y0-.011,.008,.01,'#fffdf0')
    if pose or i%4==1:
        ellipse(0,y0+.049,.054,.045,ink)
        ellipse(0,y0+.067,.034,.017,'#ff9193')
    elif i%4==3:
        ellipse(0,y0+.049,.023,.026,ink)
        ellipse(0,y0+.053,.011,.012,'#ffb6ad')
    else:
        arc(0,y0+.019,.049,.039,9,171)
    # A pair of uneven specular marks follows the rim of each mold.
    for theta, a, b in [(-2.25,.042,.018),(-2.47,.014,.012)]:
        rad=.73*shape(i,theta)
        ellipse(rad*cos(theta),rad*sin(theta),a,b,'#fff9e4')
    return im.resize((480,480),Image.Resampling.LANCZOS)

def mask(i):
    y,x = (np.indices((128,128))+.5)/128-.5
    inside=np.hypot(x,y)<shape(i, np.arctan2(y,x))
    return [np.flatnonzero(np.diff(np.pad(row,1))).tolist() for row in inside]

def filling(i, anchors):
    columns, inserts = [], []
    for row in range(-13,14):
        for col in range(-12,13):
            x=(col+.5*(row&1))*.040014
            y=row*.866*.040014
            r=hypot(x,y)/shape(i, np.arctan2(y,x))
            if r>=1:
                continue
            section=min(range(len(anchors)), key=lambda k:
                hypot(x-anchors[k][0]*.001,y+anchors[k][1]*.001))
            count=round(2+3.65*height(i,r)/height(i,0))
            columns.append(((section*6+count-2)*675)+(row+13)*25+col+12)
            seam=.45+.16*sin(9*x+5*y+i)+.11*cos(6*y-7*x)
            inserts.append(round((count-1)*.093*1024)*256+round(seam*255))
    assert len({n//4050 for n in columns})==len(anchors)
    return columns,inserts

def main():
    groups, profiles, molds, layers = map(read, ['groups','profiles','molds','inserts'])
    atlas = Image.open(ROOT/'detail/assets/catalog.png').convert('RGBA')
    spans = {}
    for i, (key,*_) in enumerate(STYLES):
        idx = 27+i
        bundle = ROOT / groups[idx] / 'assets'
        for pose in (0,2):
            name = key + str(pose)
            for sub in ('models','skins'):
                (bundle/sub).mkdir(exist_ok=True,parents=True)
            (bundle/'models'/(name+'.bin')).write_bytes(mesh(i,pose))
            im = skin(i,pose)
            im.save(bundle/'skins'/(name+'.png'),optimize=True)
            spans[name]=mask(i)
            if not pose:
                tile=im.resize((160,160),Image.Resampling.LANCZOS)
                atlas.paste(tile,(idx%10*160,idx//10*160))
        molds[idx],layers[idx] = filling(i,profiles[idx][7])
    write('molds',molds,'Each stamp encodes column, row, height and fracture group.')
    write('inserts',layers,'Upper bits hold depth (1/1024 units), low byte holds the seam.')
    (ROOT/'castSpans.js').write_text('// Public expression candy hit masks.\nexport default '+
        json.dumps(spans,separators=(',',':'))+'\n')
    atlas.save(ROOT/'detail/assets/catalog.png', optimize=True)

if __name__ == '__main__':
    main()
