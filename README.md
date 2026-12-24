<h1 align="center">Floating Pet</h1>

<p align="center">住在 OpenCode 窗口里的小龙娘和 DeepSeek 娘</p>

<p align="center">
  <img src="assets/previews/dragon-girl/thinking.gif" width="160" alt="小龙娘歪头思考，灯泡亮起">
  <img src="assets/previews/deepseek-whale/done.gif" width="160" alt="DeepSeek 娘跃起点赞，星星依次闪亮">
</p>

<p align="center">
  <a href="GALLERY.md"><strong>查看全部 14 段状态动画</strong></a> ·
  <a href="#安装">安装</a> ·
  <a href="#桌宠设置">桌宠设置</a> ·
  <a href="DEVELOPMENT.md">制作自己的桌宠</a>
</p>

小龙娘开始敲键盘，说明 OpenCode 正在调用工具。DeepSeek 娘踮起脚、身边亮起沙漏，说明轮到你回答问题或确认授权了。

桌宠跟随当前会话，在**空闲、思考、工作、等待、回复、完成、失败**七种状态间切换。每个角色都有独立动作：小龙娘会舒展翅膀，DeepSeek 娘的鲸尾和发梢会随着身体轻轻摆动。

生成补丁等工具参数时，桌宠就会开始敲键盘。为了让快速完成的工具调用也能看清动作，`config.js` 中的 `workingMinMs` 默认设为 `1500` 毫秒，从工具开始时计时，包含切图过渡。设为 `0` 可关闭这段额外保持时间。等待授权、任务结束或中断时，桌宠会优先切换到对应状态。

## 安装

适用于 **OpenCode 桌面端**，在 Windows 上使用 OpenCode 2.6.6 验证。插件运行时直接加载 JavaScript、PNG 和着色器，无需安装预览工具。

在 PowerShell 中运行：

```powershell
git clone https://github.com/LostWaym/opencode-plugin-pet.git "$HOME/.config/opencode/plugins/floating-pet"
```

也可以[下载 ZIP](https://github.com/LostWaym/opencode-plugin-pet/archive/refs/heads/main.zip)，解压后将目录改名为 `floating-pet`，放到 `~/.config/opencode/plugins/` 下。确认 `floating-pet/plugin.toml` 就在第一层。

打开 OpenCode 桌面端，核对插件来源和 `shaders` 权限后启用 **Floating Pet**。这个权限用于动画变形、局部发光和高清采样。已有同名目录时，请先备份自定义角色和配置，避免直接覆盖。

## 戳一下试试

| 轻戳回弹 | 偶尔倒立 | 会话状态切换 | 更换角色 |
| :---: | :---: | :---: | :---: |
| ![小龙娘受挤压后回弹](assets/previews/interaction/poke.gif) | ![DeepSeek 娘倒立、抖动后恢复](assets/previews/interaction/flip.gif) | ![从思考切换到工作](assets/previews/interaction/transition.gif) | ![小龙娘与 DeepSeek 娘轮流登场](assets/previews/interaction/switch.gif) |

- **左键单击**：戳戳桌宠，默认有 10% 的概率触发倒立。倒立时还能再戳一下。
- **左键拖动**：移动桌宠。按住 **Ctrl** 滚动滚轮，围绕鼠标位置缩放。
- **右键**：切换角色、预览全部动画、调整画质和大小，或隐藏桌宠。
- **找不到桌宠？** 按 `Ctrl+Shift+P` 搜索「桌宠：显示或隐藏」或「桌宠：恢复默认位置和大小」。

## 桌宠设置

右键桌宠 → **桌宠设置**，或从命令面板运行「桌宠：打开设置」。

<p align="center">
  <img src="assets/screenshots/settings.png" width="400" alt="OpenCode 桌宠设置面板，显示 DeepSeek 娘、画质选项和七种动作的预览按钮">
</p>

可以单独关闭某个动作，也可以只保留点击互动。预览会临时播放所选动作，结束后回到实际会话状态，原来的开关保持不变。

| 选项 | 可调范围 |
| --- | --- |
| 动画 | 状态动画、局部动画、点击互动、切换动画，以及七个状态的独立开关 |
| 节奏 | 幅度 25%～150%，速度 50%～200%，15 / 30 / 60 FPS |
| 画质 | 标准、高清、超清；高清和超清可调整锐化强度 |
| 大小 | 64～320，默认 160 |

每个角色分别保存动画和画质偏好。位置、大小和可见性由所有角色共用。

## 想让自己的角色住进来？

从 [单图模板](pets/template/) 开始，一张透明 PNG 就能使用内置动作。想让尾巴摆动、灯泡发亮，可以参考[小龙娘](pets/dragon-girl/)和 [DeepSeek 娘](pets/deepseek-whale/) 的独立动画脚本。

**[阅读中文开发指南 →](DEVELOPMENT.md)**　包含角色注册、12 种预设、关键帧、局部特效、动画调试经验和 GIF 生成方法。
