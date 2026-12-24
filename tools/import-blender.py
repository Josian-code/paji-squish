"""Import one game mesh, its embedded skin and filling columns into Blender.

blender --background --factory-startup --python-exit-code 1 \
  --python tools/import-blender.py -- jellykey --output .local/jelly.blend

The mesh uses the game's quantized runtime vertices, not the original sculpt.
"""
import argparse
import json
from pathlib import Path
import struct
import sys

import bpy


ROOT = Path(__file__).resolve().parents[1] / 'docs'


def data(name):
    source = (ROOT / (name + '.js')).read_text(encoding='utf-8')
    return json.loads(source.split('export default ', 1)[1].strip())


def load_mesh(path):
    raw = path.read_bytes()
    n, count = struct.unpack_from('<II', raw)
    assert count % 3 == 0 and len(raw) == 8 + n*6 + count*2
    # Map game Y-down to Blender Y-up. Reflection also reverses winding.
    xyz = [(x/32767., -y/32767., z/32767.)
           for x, y, z in struct.iter_unpack('<hhh', raw[8:8+6*n])]
    faces = [(a, c, b) for a, b, c in struct.iter_unpack('<HHH', raw[8+6*n:])]
    return xyz, faces


def new_object(name, vertices, faces=(), edges=()):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, edges, faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add_skin(obj, path):
    layer = obj.data.uv_layers.new(name='Front')
    for loop in obj.data.loops:
        x, y, _ = obj.data.vertices[loop.vertex_index].co
        layer.data[loop.index].uv = (x+.5, y+.5)
    for face in obj.data.polygons:
        face.use_smooth = True
    mat = bpy.data.materials.new(obj.name)
    mat.use_nodes = True
    tree = mat.node_tree
    shader = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    tex = tree.nodes.new('ShaderNodeTexImage')
    tex.location = (-420, 100)
    tex.image = bpy.data.images.load(str(path))
    tex.image.pack()
    tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = .38
    obj.data.materials.append(mat)


def add_columns(idx, key):
    stamps = data('molds')[idx]
    inserts = data('inserts')[idx]
    assert len(stamps) == len(inserts)
    vertices, edges, groups = [], [], {}
    for stamp, filling in zip(stamps, inserts):
        code, xy = divmod(stamp, 675)
        row, col = divmod(xy, 25)
        row -= 13
        section, extra = divmod(code, 6)
        levels = extra+2
        depth = (filling >> 8)/1024.
        for k in range(levels):
            u = .117*(col-12+.5*(row & 1))
            v = .117*(row*.866+(k & 1)*.577)
            z = .071 + depth*k/(levels-1)
            j = len(vertices)
            vertices.append((.342*u, .342*v, .342*z))
            groups.setdefault(section, []).append(j)
            if k:
                edges.append((j-1, j))
    obj = new_object(key + ' filling', vertices, edges=edges)
    for section, indices in groups.items():
        obj.vertex_groups.new(name='Section %02d' % section).add(indices, 1., 'REPLACE')
    obj.display_type = 'WIRE'
    obj.hide_render = True
    obj.hide_set(True)
    return obj


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('key', help='e.g. jellykey or paw')
    parser.add_argument('--pose', choices=('0', '2'), default='0')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    path = args.output.resolve()
    if path.suffix != '.blend' or path.exists():
        parser.error('Choose a new .blend path')
    keys = json.loads((ROOT.parent/'tools'/'catalog.json').read_text(encoding='utf-8'))
    if args.key not in keys:
        parser.error('Unknown model. See tools/catalog.json')
    index = keys.index(args.key)
    name = args.key + args.pose
    model, = ROOT.rglob('assets/models/' + name + '.bin')
    art = model.parent.parent/'skins'/(name+'.png')
    if bpy.data.filepath or bpy.data.is_dirty:
        parser.error('Launch with --background --factory-startup in a fresh Blender session')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell = new_object(name, *load_mesh(model))
    add_skin(shell, art)
    columns = add_columns(index, args.key)
    bpy.context.view_layer.objects.active = shell
    shell.select_set(True)
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    print('Exported', args.key, len(shell.data.polygons), 'faces,', len(columns.data.vertices), 'points')


if __name__ == '__main__':
    main()
