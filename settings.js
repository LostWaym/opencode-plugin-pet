const ui = require("@opencode/ui");
const { names } = require("./engine/tween");
const config = require("./config");
const qualities = [["standard", "标准"], ["hd", "高清"], ["ultra", "超清"]];
const controls = [
    ["enabled", "状态动画"], ["details", "局部动画"],
    ["interaction", "点击互动"], ["transition", "切换动画"],
];
const sizes = [[96, "迷你"], [128, "小型"], [160, "中型"], [224, "大型"], [320, "超大"]];

function preferences(overrides) {
    const t = config.tween;
    const flag = (key, fallback) => typeof overrides[key] === "boolean" ? overrides[key] : fallback !== false;
    const number = (v, lo, hi) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 1;
    const fps = overrides.fps ?? t.fps;
    const quality = overrides.quality ?? config.render.quality;
    const prefs = {
        quality: Math.max(0, qualities.findIndex(([id]) => id === quality)),
        sharpness: number(overrides.sharpness ?? config.render.sharpness, 0, 1),
        enabled: flag("enabled", t.enabled), details: flag("details", t.details),
        transition: flag("transition", config.transition.enabled),
        interaction: flag("interaction", config.interaction.enabled),
        intensity: number(overrides.intensity ?? t.intensity, .25, 1.5),
        speed: number(overrides.speed ?? t.speed, .5, 2),
        fps: [15, 30, 60].includes(fps) ? fps : 30,
    };
    for (const name of names) {
        const local = t[name] || {};
        prefs[name] = {
            enabled: flag(name, local.enabled),
            intensity: number(local.intensity, .25, 1.5),
            speed: number(local.speed, .5, 2),
        };
    }
    return prefs;
}

module.exports = function settings(ctx, actions) {
    const storage = ctx.GetService("Store");
    // The original pack keeps the existing 1.5 preference key.
    const profile = pet => storage.Value(pet.legacy ? "animation" : "animation-" + pet.id, {});
    let store = profile(actions.pet());
    const dialog = ctx.GetService("Dialog");
    const menu = ctx.GetService("Menu");
    let overrides = store.Get() || {};
    let prefs = preferences(overrides);
    const changed = ctx.CreateSignal();
    const choices = () => actions.pets.map(p => ({
        id: "pet:" + p.id, title: p.name, checked: p === actions.pet(),
    }));
    function select(id) {
        const pet = actions.pets.find(p => "pet:" + p.id === id);
        if (!pet || pet === actions.pet()) return;
        store = profile(pet);
        overrides = store.Get() || {};
        prefs = preferences(overrides);
        actions.switchPet(pet, prefs);
        changed.Fire();
    }

    function update(patch) {
        overrides = patch ? { ...overrides, ...patch } : {};
        prefs = preferences(overrides);
        store.Set(overrides);
        actions.change(prefs);
        changed.Fire();
    }

    function toggle(key, label, checked) {
        return ui.switch({
            key, label, checked,
            onChange: e => update({ [key]: e.checked === true }),
        });
    }
    function row(content) {
        return ui.row({ w: "full", align: "center", gap: 10 }, content);
    }
    function label(text) {
        return ui.text(text, { size: 13, grow: 1, color: "text-base" });
    }
    function button(key, text, onPress, selected = false) {
        return ui.button({ key, text, size: "small", variant: selected ? "primary" : "neutral", onPress });
    }
    function slider(key, caption, min, max) {
        const size = key === "size";
        const value = size ? actions.size() : Math.round(prefs[key] * 100);
        return row([
            ui.text(caption, { w: 68, size: 13 }),
            ui.slider({ key, grow: 1, min, max, step: size ? 8 : 5, value, showValue: false,
                disabled: key === "sharpness" && !prefs.quality,
                onChange(e) {
                    if (!Number.isFinite(e.numberValue)) return;
                    if (size) actions.resize(e.numberValue);
                    else update({ [key]: e.numberValue / 100 });
                }
            }),
            ui.text(value + (size ? "px" : "%"), { w: 48, size: 12, tabular: true }),
        ]);
    }
    const all = () => actions.preview("all");
    const open = () => dialog.Open("animation");
    let menuOpen = false;
    async function contextMenu(x, y) {
        if (menuOpen) return;
        menuOpen = true;
        try {
            const id = await menu.OpenAsync({
                x, y, label: "桌宠快捷菜单", minWidth: 196,
                items: [
                    { id: "settings", title: "桌宠设置", icon: "sliders" },
                    { title: "切换桌宠", children: choices() },
                    { id: "preview", title: actions.selected() ? "停止预览" : "预览全部动画" },
                    { kind: "separator" },
                    ...controls.map(([id, title]) => ({ id, title, checked: prefs[id] })),
                    { kind: "separator" },
                    { title: "渲染质量",
                        children: qualities.map(([key, title], i) => ({
                            id: "quality:" + key, title, checked: prefs.quality === i,
                        })) },
                    { title: "桌宠大小",
                        children: sizes.map(([value, title]) => ({
                            id: "size:" + value, title: `${title}  ${value}px`, checked: actions.size() === value,
                        })) },
                    { kind: "separator" },
                    { id: "reset", title: "恢复位置和大小" },
                    { id: "hide", title: "隐藏桌宠" },
                ],
            });
            if (!id) return;
            if (id === "settings") open();
            else if (id.startsWith("pet:")) select(id);
            else if (id === "preview") actions.preview(actions.selected() ? null : "all");
            else if (id === "reset") actions.reset();
            else if (id === "hide") actions.hide();
            else if (id.startsWith("quality:")) update({ quality: id.slice(8) });
            else if (id.startsWith("size:")) actions.resize(Number(id.slice(5)));
            else if (controls.some(([key]) => key === id)) update({ [id]: !prefs[id] });
        } finally {
            menuOpen = false;
        }
    }
    ctx.AddDialog({
        id: "animation", size: "normal", title: "桌宠设置",
        onDismiss: () => actions.preview(null),
        render() {
            changed.Version();
            const selected = actions.selected();
            const labels = actions.labels();
            return ui.col({ w: "full" }, [
                ui.dialogHeader({ title: "桌宠设置", closeLabel: "关闭" }),
                ui.col({ w: "full", px: 20, pb: 16, gap: 8 }, [
                    row([label("切换桌宠"), button("pet-picker", actions.pet().name + " ▾", async () =>
                        select(await menu.OpenAsync({ anchorKey: "pet-picker", items: choices(), label: "切换桌宠" })))]),
                    ui.row({ w: "full", gap: 12, align: "center" }, [
                        actions.thumbnail(),
                        ui.col({ grow: 1, gap: 8 }, controls.map(([key, title]) =>
                            row([label(title), toggle(key, title, prefs[key])]))),
                    ]),
                    row([label("渲染质量"), ...qualities.map(([id, title], i) =>
                        button("quality-" + id, title, () => update({ quality: id }), prefs.quality === i))]),
                    slider("sharpness", "锐化强度", 0, 100),
                    slider("size", "桌宠大小", 64, 320),
                    ui.row({ w: "full", h: 1, fill: "border-weak" }, []),
                    slider("intensity", "动作幅度", 25, 150),
                    slider("speed", "播放速度", 50, 200),
                    row([label("动画帧率"), ...[15,30,60].map(fps =>
                        button("fps" + fps, fps + " FPS", () => update({ fps }), prefs.fps === fps))]),
                    ui.row({ w: "full", h: 1, fill: "border-weak" }, []),
                    ...names.map((name, i) => row([
                        label(labels[i]), toggle(name, labels[i], prefs[name].enabled),
                        button("preview-" + name, selected === name ? "停止" : "预览",
                            () => actions.preview(selected === name ? null : name), selected === name),
                    ])),
                    ui.text(actions.failed() ? "着色器不可用，请检查 shaders 权限。" :
                        "设置自动保存。预览会临时播放所选动作，不改变开关。", {
                        wrap: true, size: 11, color: actions.failed() ? "status-danger" : "text-muted",
                    }),
                    row([
                        button("defaults", "恢复默认", () => { update(null); actions.resize(actions.pet().size || config.render.size); }),
                        ui.row({ grow: 1 }, []),
                        button("all", selected ? "停止预览" : "全部预览",
                            () => selected ? actions.preview(null) : all(), true),
                    ]),
                ]),
            ]);
        },
    });
    ctx.AddCommand({ id: "settings", title: "桌宠：打开设置", keywords: "pet tween settings 动画设置 画质",
        run: open });
    ctx.AddCommand({ id: "tween", title: "桌宠：开关状态动画", keywords: "pet tween toggle",
        run() {
            update({ enabled: !prefs.enabled });
            ctx.GetService("Toast").Info("桌宠状态动画已" + (prefs.enabled ? "开启" : "关闭"));
        } });
    ctx.AddCommand({ id: "preview", title: "桌宠：预览全部动画", keywords: "pet preview",
        run: all });
    return { prefs, contextMenu, refresh: () => changed.Fire() };
};
