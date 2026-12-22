const wave = u => Math.sin(2 * Math.PI * u);
const bump = u => (1 - Math.cos(2 * Math.PI * u)) / 2;
const pulse = (t, start, length) => bump(Math.max(0, Math.min(1, (t - start) / length)));

module.exports = {
    breathe: {
        name: "呼吸", duration: 3600, amplitude: .015, pivot: "bottom",
        sample: ({ u, amplitude: a }) => ({ scaleX: 1 - .4*a*wave(u), scaleY: 1 + a*wave(u) }),
    },
    float: {
        name: "轻轻漂浮", duration: 3200, amplitude: 6,
        sample: ({ u, amplitude: a }) => ({ y: -a*bump(u), rotation: 2*wave(u) }),
    },
    sway: {
        name: "摇摆", duration: 3600, amplitude: 4, pivot: "bottom",
        sample: ({ u, amplitude: a }) => ({ rotation: a*wave(u) }),
    },
    tilt: {
        name: "歪头思考", duration: 3800, amplitude: 6,
        sample: ({ u, amplitude: a }) => ({ rotation: a*(pulse(u,.58,.38)*.7 - pulse(u,0,.55)) }),
    },
    typing: {
        name: "敲击键盘", duration: 2100, amplitude: .026, pivot: "bottom",
        sample: ({ u, amplitude: a }) => ({ scaleY: 1 - a*bump(12*u)*(u < .75 ? 1 : .15) }),
    },
    expect: {
        name: "踮脚等待", duration: 4200, amplitude: 6,
        sample: ({ u, amplitude: a }) => ({ y: -a*(pulse(u,.1,.14) + .65*pulse(u,.25,.12)), rotation: 3*pulse(u,.35,.53) }),
    },
    talk: {
        name: "讲解", duration: 2800, amplitude: 4,
        sample: ({ u, amplitude: a }) => ({ y: -a*bump(4*u), rotation: 2.5*wave(u) }),
    },
    jump: {
        name: "跳跃", duration: 1250, amplitude: 20, loop: false,
        sample: ({ u, amplitude: a }) => ({ y: -a*(pulse(u,.08,.42) + .5*pulse(u,.52,.32)) }),
    },
    panic: {
        name: "慌张震动", duration: 1600, amplitude: 5, loop: false,
        sample: ({ u, amplitude: a }) => ({ x: a*wave(10*u)*(1-u), rotation: 8*wave(3*u)*(1-u) }),
    },
    jelly: {
        name: "果冻弹性", duration: 1600, amplitude: .08, pivot: "bottom",
        sample: ({ u, amplitude: a }) => ({ scaleX: 1+a*wave(u), scaleY: 1-a*wave(u) }),
    },
    sleep: {
        name: "打瞌睡", duration: 5500, amplitude: 6, pivot: "bottom",
        sample: ({ u, amplitude: a }) => ({ rotation: a*bump(u), scaleY: 1-.05*bump(u) }),
    },
    none: { name: "静止", duration: 1500, loop: false, still: true },
};
