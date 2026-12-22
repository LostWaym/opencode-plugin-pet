const clamp = n => Math.max(0, Math.min(1, n));
const sine = u => (1 - Math.cos(Math.PI * u)) / 2;
const smooth = u => u * u * (3 - 2 * u);
const out = u => 1 - (1 - u) ** 2;
const back = u => 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2;

// Each key optionally supplies the easing for the segment leading into it.
function track(t, keys) {
    for (let i = 1; i < keys.length; i++) {
        const [end, b, ease = sine] = keys[i];
        if (t > end) continue;
        const [start, a] = keys[i - 1];
        return a + (b - a) * ease(clamp((t - start) / (end - start)));
    }
    return keys[keys.length - 1][1];
}

module.exports = { track, clamp, smooth, back, out, sine };
