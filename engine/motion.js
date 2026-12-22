// Pure time sampling keeps a delayed frame or a repeated poke from queuing animations.
function tween(t, points) {
    for (let i = 1; i < points.length; i++) {
        const [end, b] = points[i];
        if (t > end) continue;
        const [start, a] = points[i - 1];
        const u = Math.max(0, (t - start) / (end - start));
        return a + (b - a) * u * u * (3 - 2 * u);
    }
    return points[points.length - 1][1];
}

module.exports = function motion(c) {
    const rest = { x: 1, y: 1, dx: 0, next: 0 };
    let action = null;
    function sample(now) {
        if (!action) return rest;
        const { start, mode, from } = action;
        const t = Math.max(0, now - start);
        const vertical = y => ({ x: 1, y, dx: 0, next: 16 });
        const stretch = (c.squashWidth ?? 1.10) - 1;
        if (mode === "squash") {
            if (t >= c.squashDuration) return rest;
            const u = t / c.squashDuration;
            const x = tween(u, [[0, from.x], [.23, 1 + stretch], [.51, 1 - stretch * .5],
                [.75, 1 + stretch * .2], [1, 1]]);
            return { ...vertical(tween(u, [[0, from.y], [.23, c.squashScale], [.51, 1.15], [.75, .95], [1, 1]])), x };
        }
        const elapsed = t - (mode === "flip" ? 220 : 0);
        if (elapsed < 0) return {
            ...vertical(tween(t, [[0, from.y], [85, 0], [150, -1.15], [220, -1]])),
            x: tween(t, [[0, from.x], [85, 1 + stretch], [150, 1 - stretch * .4], [220, 1]]),
        };
        const left = c.flipDuration - elapsed;
        if (left > 0) {
            if (mode === "repoke" && t < 260) {
                return {
                    ...vertical(tween(t, [[0, from.y], [65, -.75], [145, -1.10], [260, -1]])),
                    x: tween(t, [[0, from.x], [65, 1 + stretch * .8], [145, 1 - stretch * .4], [260, 1]]),
                };
            }
            if (left > c.shakeDuration) return { ...vertical(-1), next: left - c.shakeDuration };
            if (left <= 50) return { ...vertical(-1), next: left };
            const ms = c.shakeDuration - left;
            const u = ms / (c.shakeDuration - 50);
            // Integrate a linear frequency ramp to keep the phase continuous.
            const cycles = ms / 1000 * (c.shakeStartHz + (c.shakeEndHz - c.shakeStartHz) * u / 2);
            return { ...vertical(-1), dx: c.shakeAmplitude * (.22 + .78 * u) * Math.sin(2 * Math.PI * cycles) };
        }
        if (-left >= c.recoverDuration) return rest;
        const k = tween(-left / c.recoverDuration, [[0, c.recoverScale], [.42, c.overshootScale], [.68, .93], [.85, 1.04], [1, 1]]);
        return { x: k, y: k, dx: 0, next: 16 };
    }
    function poke(now) {
        const from = sample(now);
        const mode = from.y < 0 ? "repoke" : Math.random() < c.flipChance ? "flip" : "squash";
        action = { start: now, from, mode };
    }
    return { sample, poke, reset() { action = null; } };
};

module.exports.transition = function transition(c) {
    let image, target, phase, start;
    function begin(name, now) { phase = name; start = now; }
    function request(ready, now) {
        // An unloaded target cancels a pending swap, keeping the current image visible.
        const next = ready ?? image;
        if (next === target) return false;
        target = next;
        if (image == null) {
            image = target;
            begin("in", now);
        } else if (phase !== "out" && phase !== "in") {
            begin(image === target ? null : "wait", now);
        }
        return true;
    }
    function sample(now) {
        const t = Math.max(0, now - start);
        if (phase === "wait") {
            if (t < c.debounceMs) return {scale: 1, next: c.debounceMs - t};
            begin("out", now);
            return {scale: 1, next: 16};
        }
        if (phase === "out") {
            if (t < c.shrinkDuration) return {
                scale: tween(t / c.shrinkDuration, [[0,1],[.39,c.anticipationScale],[1,0]]),
                next: Math.min(16, c.shrinkDuration - t)
            };
            const swap = image !== target;
            image = target;
            begin("in", now);
            return {scale: 0, next: 16, swap};
        }
        if (phase === "in") {
            if (t < c.expandDuration) return {
                scale: tween(t / c.expandDuration, [[0,0],[.405,c.overshootScale],[.62,c.bounceScale],[.81,c.reboundScale],[1,1]]),
                next: Math.min(16, c.expandDuration - t)
            };
            begin(image === target ? null : "wait", now);
        }
        return {scale: 1, next: phase ? Math.max(1, c.debounceMs) : 0};
    }
    return { request, sample, current: () => image, reset() { image = target = phase = null; } };
};
