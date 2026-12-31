"""Renderiza piezas del modelo con fondo transparente, para decorar las hojas del album.

blender -b --factory-startup -P blender/sprites.py -- src/features/album/album.glbz public
"""
import gzip
import sys
import tempfile
from math import radians
from pathlib import Path

import bpy

SPRITES = {
    # Nombre: piezas, tamano en pixeles y brillo del entorno, que es lo que refleja el metal.
    "flowers": (["DriedFlowers"], 560, 0.5),
    "snitch": (["SnitchBody", "SnitchWingL", "SnitchWingR"], 260, 1.1),
}

model, folder = sys.argv[sys.argv.index("--") + 1:]

bpy.ops.wm.read_factory_settings(use_empty=True)
with tempfile.TemporaryDirectory() as temporary:
    plain = Path(temporary, "album.glb")
    plain.write_bytes(gzip.decompress(Path(model).read_bytes()))
    bpy.ops.import_scene.gltf(filepath=str(plain))

scene = bpy.context.scene
scene.frame_set(0)

camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
camera.data.type = "ORTHO"
camera.rotation_euler = (radians(90), 0, 0)
scene.collection.objects.link(camera)
scene.camera = camera

sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
sun.data.energy = 2.7
sun.data.angle = radians(12)
sun.data.color = (1, 0.94, 0.85)
sun.rotation_euler = (radians(52), 0, radians(-34))
scene.collection.objects.link(sun)

softbox = bpy.data.objects.new("Softbox", bpy.data.lights.new("Softbox", "AREA"))
softbox.data.energy = 26
softbox.data.size = 0.9
softbox.location = (0.55, -1.75, 2.45)
softbox.rotation_euler = (radians(56), 0, radians(-26))
scene.collection.objects.link(softbox)

gold = bpy.data.materials["Gold"].node_tree.nodes["Principled BSDF"].inputs
gold["Base Color"].default_value = (0.86, 0.5, 0.13, 1)

scene.world = bpy.data.worlds.new("World")
scene.world.use_nodes = True
background = scene.world.node_tree.nodes["Background"].inputs[0]

scene.render.engine = "CYCLES"
scene.cycles.samples = 96
scene.render.film_transparent = True
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 86

for name, (pieces, size, glow) in SPRITES.items():
    shown = [bpy.data.objects[piece] for piece in pieces]
    background.default_value = (glow, glow * 0.96, glow * 0.92, 1)

    for item in bpy.data.objects:
        item.hide_render = item not in shown and item is not sun

    softbox.hide_render = name != "snitch"
    bpy.context.view_layer.update()
    points = [item.matrix_world @ vertex.co for item in shown for vertex in item.data.vertices]
    low = [min(point[axis] for point in points) for axis in range(3)]
    high = [max(point[axis] for point in points) for axis in range(3)]
    camera.data.ortho_scale = max(high[0] - low[0], high[2] - low[2]) * 1.06
    camera.location = ((low[0] + high[0]) / 2, low[1] - 3, (low[2] + high[2]) / 2)
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.filepath = str(Path(folder, f"{name}.webp").resolve())
    bpy.ops.render.render(write_still=True)
