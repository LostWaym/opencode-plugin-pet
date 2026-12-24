const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const config = require("../config");
const motion = require("../engine/motion");
const engine = require("../engine/tween");
const pets = require("../pets/index");
const tween = engine.create(pets[0]);

test("按压时变宽、回弹时变窄，连续点击接续原形变", () => {
    const action = motion({ ...config.interaction, flipChance: 0 });
    action.poke(0);
    const low = action.sample(350 * .23);
    assert.equal(low.x, 1.1);
    assert.equal(low.y, .7);
    const high = action.sample(350 * .51);
    assert.equal(high.x, .95);
    assert.equal(high.y, 1.15);
    const middle = action.sample(210);
    action.poke(210);
    assert.deepEqual(action.sample(210), middle);
    assert.deepEqual(action.sample(560), { x: 1, y: 1, dx: 0, next: 0 });
});

test("倒立后再戳保持倒立，横向挤压后恢复", () => {
    const action = motion({ ...config.interaction, flipChance: 1 });
    action.poke(0);
    assert.equal(action.sample(85).x, 1.1);
    assert.equal(action.sample(300).y, -1);
    action.poke(300);
    assert.equal(action.sample(365).x, 1.08);
    assert.equal(action.sample(365).y, -.75);
    assert.equal(action.sample(445).x, .96);
    assert.equal(action.sample(4000).next, 0);
});

test("七套动画的幅度、周期、单次结果、帧率与局部开关", () => {
    for (const [i, name] of tween.names.entries()) {
        const prefs = { ...config.tween, fps: 15, intensity: 1.5 };
        const poses = Array.from({ length: 600 }, (_, j) => tween.sample(name, j * 10, prefs));
        assert.ok(poses.every(p => Object.values(p).every(Number.isFinite) && p.x > 0 && p.y > 0));
        assert.ok(poses.some(p => p.kind === i + 1 && p.a !== 0));
        assert.ok(poses.some(p => p.next === 67));
        assert.equal(tween.sample(name, 600, { ...prefs, details: false }).kind, 0);
        assert.equal(tween.sample(name, 600, { ...prefs, enabled: false }), null);
        assert.equal(tween.sample(name, 600, { ...prefs, [name]: { ...prefs[name], enabled: false } }), null);
        if (i < 5) {
            const period = i === 0 ? 10800 : tween.periods[i];
            const a = tween.sample(name, period - .001, prefs);
            const b = tween.sample(name, period, prefs);
            for (const k of ["x","y","dx","dy","angle","b","c"]) assert.ok(Math.abs(a[k] - b[k]) < .001);
            assert.ok(Math.abs(Math.sin(a.a) - Math.sin(b.a)) < .001);
        }
    }
    assert.equal(tween.sample("error", 4500, config.tween).next, 0);
    // After celebrating, vertical motion comes only from foot-anchored breathing.
    const rest = tween.sample("done", 4410, config.tween);
    assert.ok(Math.abs(rest.dy + (rest.y - 1) * 73) < 1e-8);
    assert.equal(rest.angle, 0);
    assert.equal(rest.a + rest.b + rest.c, 0);
});

// Simulate the native clock and UI services without decoding any image files.
function desktop(saved = {}) {
    let now = 10000, n = 0, dirty = false, slot, dialog, uniform, visibility, layer;
    const menu = {};
    const commands = {}, jobs = new Map(), seen = new Set();
    const events = {};
    const node = (props, children = []) => ({ ...props, children });
    const modules = {
        "@opencode/plugin": { defineWindow: fn => fn },
        "@opencode/ui": new Proxy({}, { get: (_, key) => key === "text" ? text => ({ text }) : node }),
        "./engine/motion": motion, "./engine/tween": engine, "./config": config, "./config.js": config,
        "./pets/index": pets, "./engine/render": require("../engine/render"),
    };
    function load(file) {
        const mod = { exports: {} };
        vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", file + ".js"), "utf8"), {
            module: mod, require: id => modules[id], Date: { now: () => now },
            clearTimeout: k => jobs.delete(k),
            setTimeout(fn, delay) { jobs.set(++n, { at: now + delay, fn }); return n; },
        });
        return mod.exports;
    }
    modules["./settings"] = load("settings");
    const services = {
        Menu: { async OpenAsync(spec) { menu.spec = spec; return menu.choice; } },
        Dialog: { Open(id) { menu.dialog = id; } },
        Store: { Value: (k, d) => ({ Get: () => saved[k] || d, Set: v => { saved[k] = v; } }) },
        Images: { Load: file => file, State: () => ({ status: "loaded" }), Release() {} },
        Shaders: {
            Create: source => source, Release() {}, Status: () => "ready", Uniforms: () => "u",
            SetUniforms(_, values) { uniform = values; if (values[6]) seen.add(values[6]); },
        },
        App: { VisibilityChanged: { Connect: fn => { visibility = fn; } } },
        Sessions: { Routed: () => ({ serverId: "a", id: "s" }), RoutedChanged: { Connect() {} } },
        Server: { OnEvent: type => ({ Connect: fn => { events[type] = fn; } }) },
        Toast: { Info() {} },
    };
    load("init")({
        GetService: name => services[name], CreateSignal: () => ({ Fire() {}, Version() {} }),
        AddCommand: c => { commands[c.id] = c.run; }, AddDialog: d => { dialog = d; },
        AddSlot(s) { dirty = true; slot = s; return { Refresh() { dirty = true; } }; },
        Disposing: { Connect() {} },
    });
    function advance(ms) {
        const until = now + ms;
        for (let i = 0; i < 5000; i++) {
            if (dirty) {
                dirty = false;
                layer = slot.render({}, { width: 900, height: 800 });
            }
            const job = [...jobs].sort((a, b) => a[1].at - b[1].at)[0];
            if (!job || job[1].at > until) { now = until; return; }
            jobs.delete(job[0]);
            now = job[1].at;
            job[1].fn();
        }
        assert.fail("timer loop");
    }
    function control(key) {
        const visit = el => el.key === key ? el : el.children?.map(visit).find(Boolean);
        return visit(dialog.render());
    }
    return {
        commands, advance, jobs, saved, seen, control, visibility, menu, layer: () => layer,
        frame: () => uniform,
        emit: (type, data = {}) => events[type]({ type, data: { sessionID: "s", id: "t", ...data }, serverId: "a" }),
    };
}

test("生成补丁时开始工作，长调用执行完毕无需额外保持", () => {
    const h = desktop();
    h.advance(1000);
    h.emit("session.tool.input.started", { name: "patch" });
    h.advance(900);
    assert.match(h.layer().children[0].image, /working\.png$/);
    h.advance(2000);
    h.emit("session.tool.called");
    h.emit("session.tool.success");
    h.advance(800);
    assert.match(h.layer().children[0].image, /thinking\.png$/);
});

test("瞬间完成的工具也能播放工作动画，到期自动切换到最新状态", () => {
    const h = desktop();
    h.advance(1000);
    h.emit("session.tool.called");
    h.emit("session.tool.success");
    h.emit("session.text.started");
    h.advance(1400);
    assert.match(h.layer().children[0].image, /working\.png$/);
    assert.ok(h.seen.has(3));
    h.advance(1000);
    assert.match(h.layer().children[0].image, /replying\.png$/);
});

test("并行工具分别结束，其他会话不影响当前状态", () => {
    const h = desktop();
    h.emit("session.tool.input.started");
    h.emit("session.tool.called", { id: "other" });
    h.emit("session.tool.failed");
    h.emit("session.tool.called", { sessionID: "elsewhere" });
    h.advance(2300);
    assert.match(h.layer().children[0].image, /working\.png$/);
    h.emit("session.tool.success", { id: "other" });
    h.advance(900);
    assert.match(h.layer().children[0].image, /thinking\.png$/);
});

test("等待授权和执行结束均可打断工作保持", () => {
    for (const [end, state] of [["succeeded", "done"], ["failed", "error"], ["interrupted", "idle"]]) {
        const h = desktop();
        h.advance(900);
        h.emit("session.tool.called");
        h.emit("permission.asked");
        h.advance(900);
        assert.match(h.layer().children[0].image, /waiting\.png$/);
        h.emit("permission.replied");
        h.emit("session.tool.success");
        h.advance(850);
        assert.match(h.layer().children[0].image, /working\.png$/);
        h.emit("session.execution." + end);
        h.advance(550);
        assert.ok(h.layer().children[0].image.endsWith(`/${state}.png`));
    }
});

test("预览中切换角色，单图回退、独立设置和重载恢复", async () => {
    const h = desktop({ animation: { speed: 1.25 } });
    h.advance(900);
    h.commands.preview();
    h.advance(100);
    h.menu.choice = "pet:template";
    await h.layer().children[0].onPointerUp({button: "right", x: 40, y: 50});
    h.advance(1000);
    assert.equal(h.saved.pet, "template");
    assert.equal(h.control("speed").value, 100);
    assert.equal(h.control("all").text, "全部预览");
    assert.equal(h.layer().shader.includes("341.0"), false);
    h.control("speed").onChange({numberValue: 150});
    h.emit("session.tool.called");
    h.advance(1200);
    assert.equal(h.layer().textures[0].image, "pets/template/images/idle.png");
    assert.equal(h.frame()[6], 0);
    const reload = desktop(h.saved);
    reload.advance(1100);
    assert.equal(reload.control("speed").value, 150);
    reload.menu.choice = "pet:dragon-girl";
    await reload.control("pet-picker").onPress();
    reload.advance(1100);
    assert.equal(reload.control("speed").value, 125);
    assert.equal(reload.frame()[6], 1);
    assert.ok(reload.layer().shader.includes("341.0"));
});

test("DeepSeek 娘：七套动作、局部特效、沙漏微光、单次动作复位与角色切换", async () => {
    const pet = pets.find(p => p.id === "deepseek-whale");
    const clips = engine.create(pet);
    const prefs = { ...config.tween, intensity: 1.5 };
    for (const [i, name] of clips.names.entries()) {
        assert.equal(pet.images[name], `images/${name}.png`);
        assert.ok(fs.existsSync(path.join(__dirname, "..", "pets", pet.id, pet.images[name])));
        const duration = clips.periods[i];
        const at = t => clips.sample(name, t, prefs);
        const poses = Array.from({ length: 100 }, (_, j) => at(j*duration/100));
        assert.ok(poses.every(p => p.kind === i+1 && Object.values(p).every(Number.isFinite)));
        assert.ok(poses.some(p => Math.abs(p.angle) > .01));
        assert.equal(clips.sample(name, 500, { ...prefs, details: false }).kind, 0);
        const end = at(duration);
        assert.equal(end.next, i < 5 ? 33 : 0);
        assert.ok(Math.abs(end.angle)+Math.abs(end.dy)+Math.abs(end.dx) < 1e-6);
        assert.equal(end.x, 1);
        assert.equal(end.y, 1);
    }
    assert.equal(clips.sample("waiting", 1250, prefs).c, 1);
    assert.equal(clips.sample("waiting", 2500, prefs).c, 0);
    const h = desktop();
    h.advance(1000);
    h.menu.choice = "pet:deepseek-whale";
    await h.control("pet-picker").onPress();
    h.advance(1000);
    assert.equal(h.layer().textures[0].image, "pets/deepseek-whale/images/idle.png");
    h.seen.clear();
    h.commands.preview();
    h.advance(35000);
    assert.deepEqual([...h.seen], [1,2,3,4,5,6,7]);
    assert.equal(h.frame()[6], 1);
});

test("关键帧延迟、往返、底部锚点、透明度与所有预设", () => {
    const clip = engine.create({ animations: { idle: {
        delay: 200, duration: 1000, loop: false, yoyo: true, pivot: "bottom",
        easing: "linear", opacity: [[0,1],[1000,0]], scaleY: [[0,1],[1000,.5]],
    } } });
    const at = t => clip.sample("idle", t, config.tween);
    assert.equal(at(150).opacity, 1);
    assert.equal(at(450).opacity, .75);
    assert.equal(at(1200).dy, 40);
    assert.deepEqual(at(450), at(1950));
    assert.equal(at(2200).next, 0);
    for (const preset of Object.keys(require("../engine/presets"))) {
        const t = engine.create({animations:{ idle: preset }});
        const pose = t.sample("idle", 350, config.tween);
        assert.ok(Object.values(pose).every(Number.isFinite), preset);
        assert.equal(pose.next === 0, preset === "none");
    }
});

test("右键定位与子菜单：设置、切换画质、开关、大小和隐藏，右键不会触发戳戳", async () => {
    const h = desktop();
    h.advance(900);
    const choose = async id => {
        h.menu.choice = id;
        const surface = h.layer().children[0];
        const e = { x: 70, y: 65, button: "right" };
        surface.onPointerDown(e);
        await surface.onPointerUp(e);
        h.advance(100);
    };
    await choose("settings");
    assert.equal(h.menu.dialog, "animation");
    assert.equal(h.menu.spec.x, 900 - 160 - 24 + 70);
    assert.equal(h.menu.spec.y, 800 - 160 - 174 + 65);
    assert.ok(h.frame()[1] > .98);
    assert.equal(h.menu.spec.items.find(e => e.title === "渲染质量").children[1].checked, true);
    await choose("quality:ultra");
    assert.equal(h.saved.animation.quality, "ultra");
    assert.equal(h.frame()[10], 2);
    assert.equal(h.control("quality-ultra").variant, "primary");
    assert.equal(h.layer().textures[0].image, "pets/dragon-girl/images/idle.png");
    h.control("sharpness").onChange({ numberValue: 0 });
    h.advance(50);
    assert.equal(h.frame()[11], 0);
    h.control("quality-standard").onPress();
    h.advance(50);
    assert.equal(h.layer().textures.length, 0);
    assert.ok(h.control("sharpness").disabled);
    await choose("interaction");
    assert.equal(h.control("interaction").checked, false);
    await choose("size:224");
    h.advance(300);
    assert.equal(h.saved.layout.size, 224);
    assert.equal(h.control("size").value, 224);
    assert.ok(h.saved.layout.x <= 900 - 224);
    await choose("reset");
    assert.equal(h.saved.layout.size, 160);
    await choose("hide");
    assert.equal(h.layer(), null);
});

test("滚轮和面板共用尺寸，左键拖动不弹菜单", () => {
    const h = desktop();
    h.advance(1000);
    const surface = h.layer().children[0];
    surface.onPointerDown({ button: "left", x: 50, y: 40 });
    surface.onPointerUp({ button: "left", x: 20, y: 30 });
    assert.equal(h.menu.spec, undefined);
    h.advance(100);
    h.layer().children[0].onScroll({ ctrl: true, x: 20, y: 40, dy: 1 });
    h.advance(300);
    assert.equal(h.control("size").value, 176);
    h.control("size").onChange({ numberValue: 320 });
    h.advance(300);
    assert.equal(h.saved.layout.size, 320);
    assert.equal(h.layer().children[0].w, 320);
});

test("隐藏、最小化和关闭状态动画停表；全部预览逐个播放并还原", () => {
    const h = desktop();
    h.advance(1000);
    assert.equal(h.frame()[6], 1);
    h.visibility(false);
    assert.equal(h.jobs.size, 0);
    h.visibility(true);
    h.advance(50);
    assert.equal(h.jobs.size, 1);
    h.commands.tween();
    h.advance(500);
    assert.equal(h.jobs.size, 0);
    h.commands.preview();
    h.advance(35000);
    assert.deepEqual([...h.seen], [1,2,3,4,5,6,7]);
    assert.equal(h.saved.animation.enabled, false);
    assert.equal(h.jobs.size, 0);
    h.commands.tween();
    h.advance(100);
    h.commands.toggle();
    assert.equal(h.jobs.size, 0);
});

test("关闭切换动画仍可单独预览；切换状态、调整帧率、恢复默认", () => {
    const h = desktop();
    h.advance(800);
    h.control("transition").onChange({ checked: false });
    h.control("idle").onChange({ checked: false });
    h.advance(100);
    assert.equal(h.jobs.size, 0);
    h.control("preview-idle").onPress();
    h.advance(250);
    assert.equal(h.frame()[6], 1);
    h.advance(4000);
    assert.equal(h.jobs.size, 0);
    h.emit("session.execution.started");
    h.advance(200);
    assert.equal(h.frame()[6], 2);
    h.emit("session.tool.called");
    h.advance(150);
    assert.equal(h.frame()[6], 3);
    h.control("fps60").onPress();
    h.control("speed").onChange({ numberValue: 150 });
    assert.equal(h.saved.animation.fps, 60);
    assert.equal(h.saved.animation.speed, 1.5);
    h.control("defaults").onPress();
    assert.equal(Object.keys(h.saved.animation).length, 0);
});
