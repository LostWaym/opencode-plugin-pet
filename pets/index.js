// 每个目录注册一行。只加载自己信任的本地角色包。
module.exports = [
    require("./dragon-girl/pet"),
    require("./deepseek-whale/pet"),
    require("./template/pet"),
];
