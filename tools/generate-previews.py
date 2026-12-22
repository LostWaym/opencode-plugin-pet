"""Render Floating Pet previews using Node, wgpu-py and Pillow."""
import argparse
import json
from pathlib import Path
import struct
import subprocess

from PIL import Image, ImageSequence
import wgpu

ROOT = Path(__file__).resolve().parents[1]
SIZE = 256  # Render above the GIF resolution for smoother downsampling.
OUTPUT_SIZE = 160
# Minimal offline adapter for the Rune functions used by engine/render.js.
PRELUDE = """
struct RuneShaderIn {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
};
@group(0) @binding(0) var img: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var<uniform> params: array<vec4<f32>,4>;
fn rune_param(k:u32)->f32 { return params[k/4u][k%4u]; }
fn rune_tex_size(k:u32)->vec2<f32> { return vec2<f32>(textureDimensions(img)); }
fn rune_tex0(p:vec2<f32>)->vec4<f32> { return textureSampleLevel(img,smp,p,0.0); }
fn rune_sample(p:vec2<f32>)->vec4<f32> { return rune_tex0((p-0.5)*rune_param(5u)+0.5); }
@vertex fn vs(@builtin(vertex_index) i:u32) -> RuneShaderIn {
    let p=vec2<f32>(f32((i<<1u)&2u),f32(i&2u));
    return RuneShaderIn(vec4<f32>(p.x*2.-1.,1.-2.*p.y,0.,1.),p);
}
"""


class Renderer:
    def __init__(self, shaders):
        self.shaders = shaders
        self.pipelines = {}
        self.groups = {}
        d = self.device = wgpu.gpu.request_adapter_sync().request_device_sync()
        self.target = d.create_texture(size=(SIZE, SIZE, 1), format="rgba8unorm",
            usage=wgpu.TextureUsage.RENDER_ATTACHMENT | wgpu.TextureUsage.COPY_SRC)
        self.params = d.create_buffer(size=64, usage=wgpu.BufferUsage.UNIFORM | wgpu.BufferUsage.COPY_DST)
        self.sampler = d.create_sampler(mag_filter="linear", min_filter="linear")

    def bind(self, pet, image):
        d = self.device
        if pet not in self.pipelines:
            module = d.create_shader_module(code=PRELUDE + self.shaders[pet])
            self.pipelines[pet] = d.create_render_pipeline(layout="auto",
                vertex={"module": module, "entry_point": "vs"},
                fragment={"module": module, "entry_point": "fs_main",
                          "targets": [{"format": "rgba8unorm"}]})
        pipeline = self.pipelines[pet]
        if image not in self.groups:
            with Image.open(ROOT / image) as src:
                art = src.convert("RGBA")
            side = max(art.size)
            canvas = Image.new("RGBA", (side, side))
            canvas.paste(art, ((side-art.width)//2, (side-art.height)//2))
            texture = d.create_texture(size=(side, side, 1), format="rgba8unorm",
                usage=wgpu.TextureUsage.TEXTURE_BINDING | wgpu.TextureUsage.COPY_DST)
            d.queue.write_texture({"texture": texture}, canvas.convert("RGBa").tobytes(),
                                  {"bytes_per_row": side*4}, (side, side, 1))
            self.groups[image] = d.create_bind_group(layout=pipeline.get_bind_group_layout(0),
                entries=[{"binding": 0, "resource": texture.create_view()},
                         {"binding": 1, "resource": self.sampler},
                         {"binding": 2, "resource": {"buffer": self.params, "size": 64}}])
        return pipeline, self.groups[image]

    def draw(self, pet, image, params):
        d = self.device
        pipeline, group = self.bind(pet, image)
        d.queue.write_buffer(self.params, 0, struct.pack("<13f", *params))
        cmd = d.create_command_encoder()
        render = cmd.begin_render_pass(color_attachments=[{
            "view": self.target.create_view(), "load_op": "clear", "store_op": "store",
            "clear_value": (0, 0, 0, 0)}])
        render.set_pipeline(pipeline)
        render.set_bind_group(0, group)
        render.draw(3)
        render.end()
        d.queue.submit([cmd.finish()])
        pixels = d.queue.read_texture({"texture": self.target}, {"bytes_per_row": SIZE*4},
                                      (SIZE, SIZE, 1))
        return Image.frombytes("RGBa", (SIZE, SIZE), bytes(pixels)).convert("RGBA")


def gif_frames(frames):
    # One palette per clip limits flicker. Reserve index 255 for transparency.
    samples = frames[::max(1, len(frames)//12)]
    atlas = Image.new("RGB", (OUTPUT_SIZE, OUTPUT_SIZE * len(samples)))
    for i, frame in enumerate(samples):
        atlas.paste(frame, (0, OUTPUT_SIZE*i))
    palette = atlas.quantize(127)
    for frame in frames:
        indexed = frame.convert("RGB").quantize(palette=palette, dither=Image.Dither.NONE)
        indexed = indexed.point(list(range(127)) + [0]*129)
        indexed.paste(255, mask=frame.getchannel("A").point(lambda a: 255 if a < 128 else 0))
        yield indexed


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", action="append", help="Pack ID or interaction; repeatable")
    parser.add_argument("--output", type=Path, default=ROOT / "assets/previews")
    parser.add_argument("--webp", action="store_true", help="Also export animated WebP")
    args = parser.parse_args()
    data = json.loads(subprocess.check_output(["node", "tools/preview-frames.cjs"], cwd=ROOT))
    packs = args.pack or ["dragon-girl", "deepseek-whale", "interaction"]
    available = {key.split("/")[0] for key in data["jobs"]}
    if set(packs) - available:
        parser.error(f"Available packs: {sorted(available)}")
    renderer = Renderer(data["shaders"])
    for name, job in data["jobs"].items():
        if name.split("/")[0] not in packs:
            continue
        path = args.output / (name + ".gif")
        path.parent.mkdir(parents=True, exist_ok=True)
        delay = data["delays"].get(name, data["step"])
        frames = [renderer.draw(**frame).resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.Resampling.LANCZOS)
                  for frame in job]
        if args.webp:
            frames[0].save(path.with_suffix(".webp"), save_all=True, append_images=frames[1:],
                           duration=delay, loop=0, quality=90)
        indexed = list(gif_frames(frames))
        indexed[0].save(path, save_all=True, append_images=indexed[1:], duration=delay,
                        loop=0, disposal=2, transparency=255, background=255, optimize=False)
        # Encoders can merge identical frames; verify playback time after decoding.
        with Image.open(path) as gif:
            duration = 0
            for f in ImageSequence.Iterator(gif):
                duration += f.info["duration"]
                box = f.convert("RGBA").getbbox()
                if box and min(box[0], box[1], OUTPUT_SIZE-box[2], OUTPUT_SIZE-box[3]) == 0:
                    raise ValueError(f"Possible clipping in {path} at {duration} ms")
            if duration != len(job)*delay or gif.info.get("loop") != 0:
                raise ValueError(f"Invalid animation duration or loop: {path}")
        print(name, len(frames), path.stat().st_size, flush=True)


if __name__ == "__main__":
    main()
