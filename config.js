// 角色包由 pets/index.js 注册，角色图片和动作在各自的目录中。
module.exports = {
    pet: "dragon-girl",
    resultMs: 4000,          // 完成或失败后，多久恢复空闲（毫秒）
    workingMinMs: 1500,      // 从工具开始计时，含切图过渡；设为 0 关闭保持
    render: {
        quality: "hd",       // standard 标准、hd 高清、ultra 超清
        sharpness: 0.30,     // 高清、超清的锐化强度，0~1
        size: 160,           // 初始及重置大小，64~320
    },
    // 命令面板 → 桌宠：打开设置。界面保存的覆盖值优先，恢复默认后使用以下配置。
    tween: {
        enabled: true,
        intensity: 1,        // 全局动作幅度，0.25~1.5
        speed: 1,            // 全局播放速度，0.5~2
        fps: 30,             // 15、30 或 60，仅影响状态动画
        details: true,       // 角色包提供的局部动效
        idle:     { enabled: true, intensity: 1, speed: 1 },
        thinking: { enabled: true, intensity: 1, speed: 1 },
        working:  { enabled: true, intensity: 1, speed: 1 },
        waiting:  { enabled: true, intensity: 1, speed: 1 },
        replying: { enabled: true, intensity: 1, speed: 1 },
        done:     { enabled: true, intensity: 1, speed: 1 },
        error:    { enabled: true, intensity: 1, speed: 1 }
    },
    transition: {
        enabled: true,            // 切图、首次加载和重新显示时播放动画
        debounceMs: 150,          // 合并短时间内的状态变化
        shrinkDuration: 180,      // 旧图收缩时间（毫秒）
        expandDuration: 420,      // 新图弹出时间（毫秒）
        anticipationScale: 1.08,  // 收缩前蓄力
        overshootScale: 1.22,     // 弹出峰值
        bounceScale: 0.92,        // 回弹低点
        reboundScale: 1.04        // 第二次回弹
    },
    interaction: {
        enabled: true,
        squashScale: 0.70,    // 普通点击压扁到原高度的 70%
        squashWidth: 1.10,    // 压下时撑宽至 110%，设为 1 关闭横向挤压
        squashDuration: 350,
        flipChance: 0.10,     // 改成 1 可测试必定倒立
        flipDuration: 3000,   // 倒立时再戳，从头计时（毫秒）
        shakeDuration: 1200,  // 倒立末段震动，含最后 50 ms 停顿
        shakeAmplitude: 5,    // 最大水平位移（像素）
        shakeStartHz: 3,
        shakeEndHz: 24,
        recoverScale: 0.5,
        overshootScale: 1.25,
        recoverDuration: 450
    }
};
