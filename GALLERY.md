# 七种会话状态 · 动画图鉴

[返回首页](README.md) · [如何制作这些动画](DEVELOPMENT.md)

两位桌宠对同一件事有不同的反应。试着对照「等待」这一行：小龙娘的沙漏会翻转，DeepSeek 娘的沙漏只轻轻摆动，亮起一层暖光。

| 会话状态 | 小龙娘 | DeepSeek 娘 |
| :---: | :---: | :---: |
| **空闲**<br>等待新任务 | ![小龙娘呼吸、摆动和舒展翅膀](assets/previews/dragon-girl/idle.gif)<br>空闲呼吸 | ![DeepSeek 娘漂浮，鲸尾轻摆、气泡起伏](assets/previews/deepseek-whale/idle.gif)<br>随波漂浮 |
| **思考**<br>开始处理或推理 | ![小龙娘歪头，灯泡亮起](assets/previews/dragon-girl/thinking.gif)<br>歪头思考 | ![DeepSeek 娘先低头再轻轻弹起](assets/previews/deepseek-whale/thinking.gif)<br>灵光一闪 |
| **工作**<br>调用工具 | ![小龙娘敲键盘，屏幕蓝光起伏](assets/previews/dragon-girl/working.gif)<br>敲击键盘 | ![DeepSeek 娘前倾敲击，屏幕掠过蓝光](assets/previews/deepseek-whale/working.gif)<br>专注敲击 |
| **等待**<br>需要确认或回答 | ![小龙娘踮脚，沙漏翻转](assets/previews/dragon-girl/waiting.gif)<br>踮脚等待 | ![DeepSeek 娘踮脚，沙漏轻摆发光](assets/previews/deepseek-whale/waiting.gif)<br>踮脚盼望 |
| **回复**<br>正在输出文字 | ![小龙娘说话，对话气泡弹动](assets/previews/dragon-girl/replying.gif)<br>活泼讲解 | ![DeepSeek 娘轻轻挥手讲解](assets/previews/deepseek-whale/replying.gif)<br>挥手讲解 |
| **完成**<br>本轮执行成功 | ![小龙娘蓄力双跳，星星闪烁](assets/previews/dragon-girl/done.gif)<br>开心庆祝 | ![DeepSeek 娘跳起点赞，星星依次点亮](assets/previews/deepseek-whale/done.gif)<br>跃起点赞 |
| **失败**<br>本轮执行失败 | ![小龙娘受惊震动，感叹号弹出](assets/previews/dragon-girl/error.gif)<br>慌张失败 | ![DeepSeek 娘晃动，螺旋眼轻转](assets/previews/deepseek-whale/error.gif)<br>晕头转向 |

预览为 160 × 160 的循环 GIF，帧率、透明边缘和色彩与桌面端略有差异。实际使用时，完成和失败动作只播放一次，默认 4 秒后回到空闲。
