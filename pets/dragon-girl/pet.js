module.exports = {
    id: "dragon-girl",
    legacy: true,
    name: "小龙娘",
    version: "1.0.0",
    size: 160,
    images: {
        idle: "images/idle.png",
        thinking: "images/thinking.png",
        working: "images/working.png",
        waiting: "images/waiting.png",
        replying: "images/replying.png",
        done: "images/done.png",
        error: "images/error.png",
    },
    animations: require("./animations"),
    effects: require("./effects"),
};
