// Sample the same modules used by the desktop plugin, without loading a window.
const config = require("../config");
const motion = require("../engine/motion");
const engine = require("../engine/tween");
const render = require("../engine/render");
const pets = require("../pets/index");
const step = 50; // Keep fast interaction beats at 20 FPS.
const jobs = {};
const delays = {};
const shaders = {};

function frame(pet, name, pose = {}) {
    const ratio = name === "done" ? 1.48 : 256 / 192; // Leave headroom for jumps.
    const image = pet.images[name] || pet.images.idle;
    const scale = n => Math.abs(n) < .001 ? .001 : n;
    return {
        pet: pet.id, image: `pets/${pet.id}/${image}`,
        params: [scale(pose.x ?? 1), scale(pose.y ?? 1),
            (pose.dx || 0) / (160 * ratio), (pose.dy || 0) / (160 * ratio),
            pose.angle || 0, ratio, pet.images[name] ? pose.kind || 0 : 0,
            pose.a || 0, pose.b || 0, pose.c || 0, 1, config.render.sharpness, pose.opacity ?? 1],
    };
}

for (const pet of pets) {
    shaders[pet.id] = render(pet.effects);
    const clips = engine.create(pet);
    clips.names.forEach((name, i) => {
        // The dragon sways over three breaths; end the jump at a neutral breath.
        const dragon = pet.id === "dragon-girl";
        let duration = clips.periods[i];
        if (dragon && name === "idle") duration *= 3;
        if (dragon && name === "done") duration = 3400;
        const key = `${pet.id}/${name}`;
        const delay = ["idle", "waiting", "thinking"].includes(name) ? 100 : 80;
        delays[key] = delay;
        const count = Math.max(2, Math.round(duration / delay));
        jobs[key] = Array.from({ length: count }, (_, j) => {
            const t = duration * j / count;
            const pose = clips.sample(name, t, config.tween, true);
            return frame(pet, name, pose);
        });
    });
}

const dragon = pets.find(p => p.id === "dragon-girl");
const whale = pets.find(p => p.id === "deepseek-whale");
if (dragon && whale) {
    for (const flip of [false, true]) {
        const action = motion({ ...config.interaction, flipChance: Number(flip) });
        action.poke(300);
        jobs[flip ? "interaction/flip" : "interaction/poke"] =
            Array.from({ length: flip ? 90 : 26 }, (_, j) =>
                frame(flip ? whale : dragon, "idle", action.sample(j * step)));
    }
    for (const swap of [false, true]) {
        const transition = motion.transition(config.transition);
        const frames = [];
        if (!swap) {
            transition.request("second", -1000);
            transition.sample(-1);
        }
        for (let t = 0; t < 3600; t += step) {
            if (t % 1800 === 0) {
                if (swap) transition.reset(); // A new pack starts with an entrance.
                transition.request(t === 0 ? "first" : "second", t);
            }
            const { scale } = transition.sample(t);
            // A fully transparent frame can encode as an empty GIF rectangle.
            const visible = Math.max(.04, scale);
            const first = transition.current() === "first";
            frames.push(frame(swap && !first ? whale : dragon,
                swap ? "idle" : first ? "thinking" : "working", { x: visible, y: visible }));
        }
        // Start on a fully visible frame so static thumbnails are useful.
        jobs[swap ? "interaction/switch" : "interaction/transition"] =
            frames.slice(18).concat(frames.slice(0, 18));
    }
}
process.stdout.write(JSON.stringify({ step, delays, shaders, jobs }));
