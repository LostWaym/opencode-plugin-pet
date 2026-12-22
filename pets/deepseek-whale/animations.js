const wave = u => Math.sin(2 * Math.PI * u);
const swell = u => (1 - Math.cos(2 * Math.PI * u)) / 2;
const pulse = (t, start, length) => swell(Math.max(0, Math.min(1, (t - start) / length)));

// The shader uses normalized time independently of intensity, so turns and
// bubble cycles still join cleanly at every speed and amplitude.
function clip(name, duration, pose, loop = true) {
    return { name, duration, loop,
        sample({ t, u, strength, easing }) {
            const { accent = 0, ...body } = pose(t, u, easing);
            return { ...body, a: u, b: strength, c: accent };
        },
    };
}

module.exports = {
    idle: clip("随波漂浮", 5200, (_, u) => ({
        x: 1.2 * wave(u), y: -3.8 * swell(u), rotation: 1.4 * wave(u),
        scaleY: 1 + .014 * wave(2*u), scaleX: 1 - .006 * wave(2*u),
    })),
    thinking: clip("灵光一闪", 4400, (t, u, { track, back }) => {
        const idea = pulse(t, 2390, 1120);
        return {
            rotation: track(t, [[0,0],[1200,3],[2250,4],[2680,-2,back],[3480,-1],[4400,0]]),
            y: -1.5 * swell(u) - 3 * pulse(t, 2390, 680),
            scaleY: 1 - .04 * pulse(t, 2150, 310) + .035 * idea, accent: idea,
        };
    }),
    working: clip("专注敲击", 2600, (t, u) => {
        const tap = [0, 240, 460, 820, 1060, 1320, 1680, 1910]
            .reduce((v, start) => v + pulse(t, start, 205), 0);
        return { x: -1.5*swell(u), y: 1.7*tap, rotation: -2*swell(u) + .65*tap,
            scaleY: 1 - .022*tap, accent: tap };
    }),
    waiting: clip("踮脚盼望", 5000, (t, u) => {
        const toe = pulse(t, 470, 720) + .7*pulse(t, 1190, 520) + pulse(t, 3000, 730);
        return { y: -3*toe, scaleY: 1+.018*toe, rotation: 1.8*wave(u), accent: swell(2*u) };
    }),
    replying: clip("挥手讲解", 3200, (t, u) => {
        const beat = pulse(t, 0, 780) + .65*pulse(t, 800, 540) + pulse(t, 1550, 970);
        return { x: -2*beat, y: -3*beat, rotation: -2.8*beat + wave(u),
            scaleX: 1+.013*beat, scaleY: 1+.018*beat, accent: beat };
    }),
    done: clip("跃起点赞", 2400, (t, u, { track, out }) => {
        const squash = track(t, [[0,0],[200,.12],[390,-.06],[750,.085],[920,-.035],[1210,.05],[1480,0]]);
        return { scaleX: 1+squash*.7, scaleY: 1-squash,
            y: 72*squash + track(t, [[0,0],[200,0],[460,-21,out],[750,0],[965,-11,out],[1210,0]]),
            rotation: 6*wave(2*u)*(1-u), accent: pulse(t, 220, 850) + .7*pulse(t, 1120, 680) };
    }, false),
    error: clip("晕头转向", 3600, (t, u) => {
        const shock = pulse(t, 0, 560);
        const shake = Math.max(0, 1-t/800);
        return { x: 5*shake*wave(t/145), y: -6*shock + 3*swell(u),
            rotation: 6*wave(3*u)*swell(u), scaleX: 1-.04*shock, scaleY: 1+.055*shock,
            accent: shock + .55*pulse(t, 600, 580) };
    }, false),
};
