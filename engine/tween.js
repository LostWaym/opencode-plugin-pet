const easing = require("./easing");
const presets = require("./presets");
const names = ["idle", "thinking", "working", "waiting", "replying", "done", "error"];
const defaults = ["breathe", "tilt", "typing", "expect", "talk", "jump", "panic"];
const curves = {
    linear: t => t, sineInOut: easing.sine, quadOut: easing.out,
    smooth: easing.smooth, backOut: easing.back,
};

function compile(spec) {
    const input = typeof spec === "string" ? { preset: spec } : spec;
    const def = { duration: 2000, loop: true, delay: 0, ...presets[input.preset], ...input };
    const tracks = [];
    for (const key of ["x", "y", "scaleX", "scaleY", "rotation", "opacity", "a", "b", "c"]) {
        if (!Array.isArray(def[key]) || !def[key].length) continue;
        const keys = def[key].map(([t, value, curve]) => [t, value, curves[curve || def.easing] || easing.sine]);
        tracks.push({ key, keys });
    }
    const duration = Math.max(1, Number(def.duration) || 2000);
    const delay = Math.max(0, Number(def.delay) || 0);
    const cycle = duration * (def.yoyo ? 2 : 1);
    return {
        label: def.name, period: delay + cycle,
        frame(ms, strength) {
            const elapsed = Math.max(0, ms - delay);
            const phase = def.loop ? elapsed % cycle : Math.min(elapsed, cycle);
            const t = phase > duration ? cycle - phase : phase;
            const p = ms < delay ? {} : { ...def.sample?.({
                t, u: t / duration, elapsed, duration, strength, easing, amplitude: def.amplitude,
            }) };
            if (ms >= delay) for (const { key, keys } of tracks) p[key] = easing.track(t, keys);
            const x = 1 + ((p.scaleX ?? 1) - 1) * strength;
            const y = 1 + ((p.scaleY ?? 1) - 1) * strength;
            const angle = (p.rotation ?? 0) * strength * Math.PI / 180;
            const pivot = def.pivot === "bottom" ? 80 : def.pivot === "top" ? -80 : 0;
            return {
                x, y, angle,
                dx: (p.x ?? 0) * strength + pivot * y * Math.sin(angle),
                dy: (p.y ?? 0) * strength + pivot * (1 - y * Math.cos(angle)),
                opacity: easing.clamp(1 + ((p.opacity ?? 1) - 1) * strength),
                a: p.a ?? 0, b: p.b ?? 0, c: p.c ?? 0,
                running: !def.still && (def.loop || elapsed < cycle || p.keepAlive),
            };
        },
    };
}

function create(pet) {
    const clips = names.map((name, i) => compile(pet.animations?.[name] ?? defaults[i]));
    return {
        names, labels: clips.map((clip, i) => clip.label || names[i]),
        periods: clips.map(clip => clip.period),
        sample(name, elapsed, prefs, preview = false) {
            const i = names.indexOf(name);
            const local = prefs[name];
            if (i < 0 || (!preview && (!prefs.enabled || !local.enabled))) return null;
            const strength = Math.min(1.5, prefs.intensity * local.intensity) * easing.smooth(easing.clamp(elapsed / 120));
            const { running, ...pose } = clips[i].frame(elapsed * prefs.speed * local.speed, strength);
            return { ...pose, kind: pet.effects && prefs.details ? i + 1 : 0,
                next: running ? Math.round(1000 / prefs.fps) : 0 };
        },
    };
}
module.exports = { names, create };
