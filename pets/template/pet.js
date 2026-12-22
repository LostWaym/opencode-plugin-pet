// 复制整个目录，改成与新目录同名的 id，替换 idle.png 即可。
module.exports = {
    id: "template",
    name: "单图示例 · 漂浮",
    version: "1.0.0",
    size: 160,
    images: { idle: "images/idle.png" },
    animations: require("./animations"),
};
