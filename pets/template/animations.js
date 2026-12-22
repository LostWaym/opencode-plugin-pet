module.exports = {
    idle: { preset: "float", amplitude: 8, duration: 3000 },
    thinking: "tilt",
    working: "typing",
    waiting: "expect",
    replying: "talk",
    done: {
        name: "弹跳庆祝", duration: 1200, loop: false, pivot: "bottom",
        easing: "sineInOut",
        y: [[0, 0], [150, 0], [410, -20, "quadOut"], [635, 0], [850, -9], [1010, 0]],
        scaleX: [[0, 1], [150, 1.12], [410, .96], [635, 1.1], [860, 1]],
        scaleY: [[0, 1], [150, .88], [410, 1.04], [635, .9], [860, 1]],
    },
    error: "panic",
};
