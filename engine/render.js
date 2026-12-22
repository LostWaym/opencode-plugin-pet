// Rune accepts shader source via Shaders.Create, but has no WGSL include loader.
module.exports = (effects = "") => `
fn pet_rotate(p: vec2<f32>, angle: f32) -> vec2<f32> {
    let c = cos(angle);
    let s = sin(angle);
    return vec2<f32>(c*p.x + s*p.y, c*p.y - s*p.x);
}

fn pet_mask(p: vec2<f32>, origin: vec2<f32>, radius: vec2<f32>) -> f32 {
    return 1.0 - smoothstep(0.48, 1.0, length((p-origin)/radius));
}

fn pet_pop(p: vec2<f32>, origin: vec2<f32>, radius: vec2<f32>, amount: f32) -> vec2<f32> {
    return p - (p-origin) * pet_mask(p, origin, radius) * amount;
}

// Fetch the original PNG, avoiding the second resampling of a small UI surface.
// dx/dy span one output pixel in the deformed image, including rotation.
fn pet_filtered(uv: vec2<f32>, dx: vec2<f32>, dy: vec2<f32>, quality: f32) -> vec4<f32> {
    let texels = rune_tex_size(0u);
    let footprint = max(length(dx * texels), length(dy * texels));
    var pixel: vec4<f32>;
    if (footprint <= 1.0) {
        pixel = rune_tex0(uv);
    } else {
        // Linear sampling already covers a texel. Reduce the extra blur near 1:1.
        let spread = sqrt(max(0.0, 1.0 - 1.0 / (footprint * footprint)));
        if (quality < 1.5) {
            let h = (dx + dy) * (0.25 * spread);
            let v = (dx - dy) * (0.25 * spread);
            pixel = (rune_tex0(uv+h) + rune_tex0(uv-h) + rune_tex0(uv+v) + rune_tex0(uv-v)) * 0.25;
        } else {
            let h = dx * (spread / 3.0);
            let v = dy * (spread / 3.0);
            pixel = (rune_tex0(uv) + rune_tex0(uv+h) + rune_tex0(uv-h) + rune_tex0(uv+v) + rune_tex0(uv-v)
                + rune_tex0(uv+h+v) + rune_tex0(uv+h-v) + rune_tex0(uv-h+v) + rune_tex0(uv-h-v)) / 9.0;
        }
    }
    let strength = rune_param(11u);
    if (strength > 0.0 && pixel.a > 0.95) {
        let around = (rune_tex0(uv+dx) + rune_tex0(uv-dx) + rune_tex0(uv+dy) + rune_tex0(uv-dy)) * 0.25;
        // Skip transparent boundaries; cap the correction to avoid bright halos.
        let edge = clamp(pixel.rgb - around.rgb, vec3<f32>(-0.20), vec3<f32>(0.20));
        let rgb = pixel.rgb + edge * strength * smoothstep(0.92,1.0,around.a);
        pixel = vec4<f32>(clamp(rgb,vec3<f32>(0.0),vec3<f32>(pixel.a)),pixel.a);
    }
    return pixel;
}

@fragment
fn fs_main(in: RuneShaderIn) -> @location(0) vec4<f32> {
    let center = vec2<f32>(0.5);
    let scale = vec2<f32>(rune_param(0u), rune_param(1u));
    let offset = vec2<f32>(rune_param(2u), rune_param(3u));
    let ratio = max(1.0, rune_param(5u));
    let kind = i32(rune_param(6u));
    let a = rune_param(7u);
    let b = rune_param(8u);
    let c = rune_param(9u);
    var art = pet_rotate(in.uv - center - offset, rune_param(4u)) * ratio / scale + center;
    var glow = vec3<f32>(0.0);
    var paper = 0.0;
    if (kind != 0) {
        ${effects}
    }
    let dx = dpdx(art);
    let dy = dpdy(art);
    if (any(art < vec2<f32>(0.0)) || any(art > vec2<f32>(1.0))) {
        return vec4<f32>(0.0);
    }
    let quality = rune_param(10u);
    var pixel: vec4<f32>;
    if (quality > 0.0 && all(rune_tex_size(0u) > vec2<f32>(1.0))) {
        pixel = pet_filtered(art, dx, dy, quality);
    } else {
        pixel = rune_sample((art - center) / ratio + center);
    }
    let color = min(pixel.rgb + glow * pixel.a, vec3<f32>(pixel.a));
    return mix(vec4<f32>(color,pixel.a),vec4<f32>(1.0),paper) * rune_param(12u);
}
`;
