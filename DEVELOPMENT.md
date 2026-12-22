# Floating Pet 1.6 · 制作桌宠包

[返回首页](README.md) · [生成动画预览](#生成动画预览)

右键桌宠 → **切换桌宠**，或在「桌宠设置」顶部选择角色。切换会停止预览并跟随当前会话。角色选择、各角色的动画与画质偏好自动保存；位置、大小和可见性共用。小龙娘沿用 1.5 的动画设置。隐藏后按 `Ctrl+Shift+P` 搜索「桌宠：显示或隐藏」。

## 用一张 PNG 开始

1. 复制 `pets/template/` 为 `pets/my-pet/`，把 `images/idle.png` 换成透明底 PNG，推荐四周留白的正方形图。
2. 在新目录 `pet.js` 中把 `id` 改成 `my-pet`（唯一且与目录同名），改 `name`。`size` 用于初始大小和重置。不要复制小龙娘用于旧设置兼容的 `legacy` 标记。
3. 在 `pets/index.js` 的数组里添加一行 `require("./my-pet/pet"),`。保存并重新加载插件，若桌面端提示，核对来源后确认启用。角色包能执行 JS，只注册可信代码。
4. 右键切到新角色，用「预览全部动画」检查。切换前后不会改动原图。

`images` 路径相对角色目录，必须提供 `idle`。其余状态可选，缺图或加载失败时显示空闲图。可省略整个 `animations` 字段使用默认预设。

| 状态 | 默认预设 |
| --- | --- |
| idle 空闲 | breathe |
| thinking 思考 | tilt |
| working 调用工具 | typing |
| waiting 等待用户 | expect |
| replying 回复 | talk |
| done 完成 | jump |
| error 失败 | panic |

另有 `float`、`sway`、`jelly`、`sleep`、`none`。`none` 静止。预设定义见 `engine/presets.js`。

## 独立动画脚本

在 `pet.js` 使用 `animations: require("./animations")`，对应的 `animations.js` 可以混用三种写法：

```js
module.exports = {
    idle: { preset: "float", amplitude: 8, duration: 3000 },
    thinking: "tilt",
    done: {
        name: "庆祝", duration: 900, loop: false, pivot: "bottom",
        y: [[0, 0], [350, -20, "quadOut"], [800, 0]],
        scaleY: [[0, 1], [120, .9], [350, 1.05], [800, 1]],
    },
    working: {
        name: "点头", duration: 800,
        sample({ u }) { return { rotation: 4 * Math.sin(2 * Math.PI * u) }; },
    },
};
```

- 关键帧按时间严格递增：`[毫秒, 值, 到达该帧的缓动]`。可用 `linear`、`sineInOut`（默认）、`quadOut`、`smooth`、`backOut`，整段可设 `easing`。
- `x/y` 是以 160 为基准的位移，向右、向下为正；`scaleX/scaleY` 默认 1，`rotation` 为度，`opacity` 在 0～1 之间。`pivot` 可为 `center`（默认）、`bottom`、`top`。
- `delay` 是首次延迟，`duration` 是单程时长，单位毫秒。`yoyo: true` 加一段反向播放，`loop: false` 停在末帧。预设可覆盖 `amplitude`，具体单位随预设变化。
- `sample` 可读 `t`（当前单程时间）、`u`（0～1）、`elapsed`（延迟后的总时间）、`duration`、`strength`、`amplitude` 和 `easing`。返回上面的变换值，同名关键帧优先。引擎会应用动作幅度和进入缓动。单次动作需要持续采样时返回 `keepAlive: true`。

## 局部效果（可选）

在 `pet.js` 中用 `effects: require("./effects")` 导出 WGSL 代码字符串。`engine/render.js` 将其插入片元函数，再交给 OpenCode 的 `Shaders.Create`。`art` 是图片归一化采样坐标；`kind` 按上表顺序为 1～7；`a/b/c` 来自采样函数或关键帧，由作者自行控制幅度。可修改 `art`、`glow` 和 `paper`。关闭局部动画或使用回退图时跳过该段。

参考 `pets/dragon-girl/animations.js` 和 `effects.js`。替换这套图时也要重新定位遮罩，或直接去掉 `effects` 字段。通用变形、高清采样和锐化仍然可用。

## 制作经验：DeepSeek 娘为什么显得灵动

可以先关掉「局部动画」，只看身体动作能否传达情绪。再逐个加回尾巴、发梢和道具。**每个状态选一个最想让人注意的动作，其他部位轻一点、错开一点。**

### 先排节奏，再调幅度

对照 [DeepSeek 娘的动画脚本](pets/deepseek-whale/animations.js) 和 [局部特效](pets/deepseek-whale/effects.js)：

| 想表达的感觉 | 这套角色的做法 | 换角色时可以怎么试 |
| --- | --- | --- |
| 空闲时漂在水里 | 身体用 5.2 秒起伏一次，最多上浮 3.8 个单位、侧倾 1.4°。鲸尾在同一周期摆两次，发梢稍晚跟上 | 先固定身体，只调尾巴。让根部接近静止，越靠近末端摆幅越大，再打开身体动作看两者是否合拍 |
| 想到了好主意 | 先慢慢歪头，约 2.15 秒时轻压身体，2.39 秒开始弹起，灯泡随之放大、提亮，亮度比身体多停留一会儿 | 让表情和道具共享同一个触发时刻，分别设置持续时间 |
| 专注工作 | 2.6 秒里安排 8 次间隔不等的敲击，末尾留约半秒停顿。鲸尾摆幅缩到空闲时的约三分之一 | 连续动作中留一点停顿；想突出敲击时，先减弱旁边抢眼的动作 |

这套包的 `clip()` 约定 `a = u`（周期进度）、`b = strength`（动作幅度）、`c = accent`（本次强调动作的强弱）。例如灯泡用 `b*c` 同时控制放大和发亮。**调幅度时只放大位移、角度或亮度，保持周期进度不变**，这样调到 150% 也能平滑接回下一轮。身体变换已由引擎乘过 `strength`，脚本里无需再乘一次。

### 看清贴纸边缘，再决定怎么动

在深色背景上放大每张 PNG，检查透明区、白描边和遮挡。逐张确认部位的位置：DeepSeek 娘思考时鲸尾在左侧，其他六张在右侧。照搬空闲图的坐标就会拉动错误的区域。

- **沙漏和发饰共用白边。** 最初尝试整圈翻转，转到侧面时原位置露出一圈残边。最后用 `pet_mask` 让旋转角度向边缘逐渐减到零，中心默认只摆约 6°，配一点暖光。遇到饰品贴着头发、手指压着道具的图，也可以先试这种做法。
- **气泡靠近头发。** 两颗气泡各用一个小遮罩，在原位错开起伏。想让它们更显眼时，先试轻微放大和提亮，避免大幅移动牵扯发丝。
- **留意坐标单位。** 身体位移以 160 为基准；这套特效里的 `p = art * 341.0` 使用 341 单位的正方形画布。鲸尾末端移动 5 个画布单位，在 160 大小下约为 `5 × 160 / 341 ≈ 2.35` 个显示单位。换图时按新图在正方形内的实际位置重定遮罩。

### 交付前检查

1. 在常用大小（160）看动作能否读懂，再放大到 320，分别用深浅背景检查白边、重影和被误拉动的部位。
2. 将动作幅度从 100% 调到 150%，观察跳跃最高点、尾鳍最远端、道具旋转到极限时有没有裁切或接缝。检查后恢复原设置。
3. 循环动作至少看两轮，留意首尾有没有突然跳一下。完成和失败动作要看落地、回稳以及恢复空闲的过程。
4. 开关「局部动画」对比，试一次连戳和角色切换。在插件目录运行 `node --test test/animation.test.cjs` 检查采样和交互逻辑。白边、遮挡和动作节奏仍需在桌面端看实际效果。

## 生成动画预览

预览工具只在制作文档时使用。准备 Node.js 20+、Python 3.11+ 和支持 WebGPU 的图形驱动，在仓库根目录运行：

```sh
python -m pip install "wgpu==0.33.0" "Pillow>=12,<13"
python tools/generate-previews.py
```

默认输出到 `assets/previews/`：两个角色各七个状态，以及四个互动演示。命令会覆盖同名预览。新增角色后，在 `pets/index.js` 注册，再按 ID 单独生成：

```sh
python tools/generate-previews.py --pack my-pet
```

`--pack` 可以重复使用；`--pack interaction` 只导出互动。用 `--output` 指定另一个目录，`--webp` 同时生成支持半透明的动画 WebP。工具会通过 Node 加载已注册的所有角色脚本，请先确认来源可信。

### 预览和桌面端有什么区别？

- [preview-frames.cjs](tools/preview-frames.cjs) 每 80～100 毫秒采样一次角色动作，按 50 毫秒间隔调用 `engine/motion.js` 重现按压、倒立和切换。倒立演示固定触发，角色切换演示按新角色入场处理。小龙娘空闲动画包含三次呼吸，以完整呈现一次左右摇摆。
- [generate-previews.py](tools/generate-previews.py) 为 `engine/render.js` 提供精简的离线着色器接口，将 PNG 和角色特效渲染到 256 × 256 透明画布，再缩小至 160 × 160。每段 GIF 共用一套调色板，透明度按阈值转换。桌面端的半透明边缘、颜色和刷新率可能略有不同。
- 为方便重复观看，完成、失败和互动演示都会循环。实际使用时，完成和失败默认在 4 秒后恢复空闲。发布前检查 GIF 首帧、循环衔接和透明背景，再用真实插件确认效果。
