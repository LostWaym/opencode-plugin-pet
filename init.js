const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");
const config = require("./config.js");
const engine = require("./engine/tween");
const render = require("./engine/render");
const pets = require("./pets/index");

module.exports = plugin.defineWindow(ctx => {
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const selection = ctx.GetService("Store").Value("pet", config.pet);
    let pet = pets.find(p => p.id === selection.Get()) || pets[0];
    let tween = engine.create(pet);
    const defaults = { size: clamp(Number(pet.size || config.render.size) || 160, 64, 320), x: null, y: null, visible: true };
    const store = ctx.GetService("Store").Value("layout", defaults);
    const images = ctx.GetService("Images");
    let layout = { ...store.Get() };
    let drag = null, saveTimer;
    const sessions = ctx.GetService("Sessions");
    const server = ctx.GetService("Server");
    const cache = new Map();
    const active = new Map();
    const workingMinMs = clamp(Number(config.workingMinMs) || 0, 0, 60000);
    const key = s => JSON.stringify([s.serverId, s.id]);
    const asset = state => `pets/${pet.id}/${pet.images[state] || pet.images.idle}`;
    let bounds;
    const motion = require("./engine/motion")(config.interaction);
    const shaders = ctx.GetService("Shaders");
    let shader, uniform, animationTimer, warned = false;
    let petSize = 160, visible = true, preview = null, shown = null, started = 0;
    let readyState = null, previewEnd = 0, resume = 0, detailsReady = false, thumbnailDirty = false;
    let lastPose, pressPose, pressedAt = 0;
    const paddingFor = size => Math.ceil(size * .30);
    const transition = require("./engine/motion").transition(config.transition);
    const settings = require("./settings")(ctx, {
        pets, pet: () => pet, labels: () => tween.labels,
        switchPet(next, preferences) {
            pet = next;
            prefs = preferences;
            tween = engine.create(pet);
            selection.Set(pet.id);
            defaults.size = clamp(Number(pet.size || config.render.size) || 160, 64, 320);
            transition.reset();
            motion.reset();
            drag = preview = shown = readyState = lastPose = pressPose = null;
            started = previewEnd = resume = 0;
            detailsReady = warned = false;
            if (shader) shaders.Release(shader);
            for (const image of cache.values()) images.Release(image);
            cache.clear();
            setupShader();
            slot.Refresh();
            wake();
        },
        change(next) {
            if (prefs.transition !== next.transition) {
                transition.reset();
                readyState = null;
            }
            if (!next.interaction) motion.reset();
            prefs = next;
            if (preview) previewEnd = 0;
            slot.Refresh();
            wake();
        },
        selected: () => preview?.name,
        preview: setPreview, thumbnail, failed,
        size: () => layout.size, resize,
        reset: () => apply({ ...defaults }),
        hide: () => apply({ ...layout, visible: false }),
    });
    let prefs = settings.prefs;
    setupShader();
    function setupShader() {
        shader = null;
        try {
            shader = shaders.Create(render(pet.effects));
            const k = prefs.transition ? .001 : 1;
            const initial = [k, k, 0, 0, 0, 1.6, 0, 0, 0, 0, prefs.quality, prefs.sharpness, 1];
            if (uniform) shaders.SetUniforms(uniform, initial);
            else if (shader) uniform = shaders.Uniforms(initial);
        } catch (e) { console.warn(String(e)); }
    }

    function failed() {
        return !shader || !uniform || ["failed", "missing"].includes(shaders.Status(shader));
    }
    function wake(delay = 0) {
        clearTimeout(animationTimer);
        if (visible && (layout.visible || preview) && Number.isFinite(delay))
            animationTimer = setTimeout(animate, delay);
    }
    function setPreview(name) {
        if (!name && !preview) return;
        const all = name === "all";
        preview = name ? { name: all ? tween.names[0] : name, all } : null;
        previewEnd = started = 0;
        motion.reset();
        settings.refresh();
        slot.Refresh();
        wake();
    }
    function advance() {
        const next = tween.names[tween.names.indexOf(preview.name) + 1];
        if (!preview.all || !next) return setPreview(null);
        preview.name = next;
        previewEnd = started = 0;
        settings.refresh();
        slot.Refresh();
        wake();
    }
    function show(name) {
        if (shown === name) return;
        shown = name;
        detailsReady = !!pet.effects && !!pet.images[name]
            && images.State(load(asset(name))).status === "loaded";
        lastPose = pressPose = null;
        started = previewEnd = 0;
        thumbnailDirty = true;
    }
    function animate() {
        clearTimeout(animationTimer);
        if (!visible || (!layout.visible && !preview)) return;
        if (failed()) {
            if (preview) setPreview(null);
            return;
        }
        const now = Date.now();
        const pose = motion.sample(now);
        const change = prefs.transition ? transition.sample(now) : { scale: 1, next: 0 };
        if (change.swap) {
            show(transition.current());
            slot.Refresh();
        }
        if (thumbnailDirty) {
            thumbnailDirty = false;
            settings.refresh();
        }
        const stable = shown && shown === readyState && !change.next;
        if (stable && !started) started = now;
        if (preview && stable && shown === preview.name && !previewEnd) {
            const length = tween.periods[tween.names.indexOf(shown)];
            previewEnd = now + Math.max(1500, length / (prefs.speed * prefs[shown].speed));
        }
        if (previewEnd && now >= previewEnd) return advance();
        const blocked = pose.next || drag?.moved;
        if (blocked) resume = now;
        const pressing = stable && pose.next && pressPose && now - pressedAt < 80;
        const amount = pressing ? 1 - (now - pressedAt) / 80 : Math.min(1, (now - resume) / 160);
        const state = pressing ? pressPose :
            stable && !blocked ? tween.sample(shown, now - started, prefs, !!preview) : null;
        lastPose = state;
        // Interaction and transition deform the whole layer. Artwork-specific
        // masks are enabled only for the matching original PNG.
        const detail = state && detailsReady ? state.kind : 0;
        const safe = n => Math.abs(n) < .001 ? .001 : n;
        const padding = paddingFor(petSize);
        const ratio = 1 + 2 * padding / petSize;
        const unit = amount / (160 * ratio);
        shaders.SetUniforms(uniform, [
            safe(pose.x * change.scale * (1 + ((state?.x ?? 1) - 1) * amount)),
            safe(pose.y * change.scale * (1 + ((state?.y ?? 1) - 1) * amount)),
            pose.dx / (petSize + 2 * padding) + (state?.dx || 0) * unit,
            (state?.dy || 0) * unit, (state?.angle || 0) * amount, ratio, detail,
            state?.a || 0, state?.b || 0, state?.c || 0,
            prefs.quality, prefs.sharpness, 1 + ((state?.opacity ?? 1) - 1) * amount,
        ]);
        wake(Math.min(pose.next || Infinity, change.next || Infinity, state?.next || Infinity,
            previewEnd ? previewEnd - now : Infinity));
    }

    function poke() {
        if (!prefs.interaction) return;
        if (failed()) {
            if (!warned) ctx.GetService("Toast").Show({ title: "桌宠动画不可用，请检查 shaders 权限和着色器状态" });
            warned = true;
            return;
        }
        const now = Date.now();
        if (!motion.sample(now).next) {
            pressPose = lastPose;
            pressedAt = now;
        }
        motion.poke(now);
        animate();
    }

    function save() {
        clearTimeout(saveTimer);
        saveTimer = null;
        store.Set({ ...layout });
    }
    function resize(value, pointer = null) {
        if (!Number.isFinite(value)) return;
        layout.size = clamp(Math.round(value), 64, 320);
        if (bounds) {
            const { width, height, size, x, y } = bounds;
            const next = Math.min(layout.size, width, height);
            const anchor = pointer || { x: size / 2, y: size / 2 };
            layout.x = clamp(Math.round(x + anchor.x * (1 - next / size)), 0, width - next);
            layout.y = clamp(Math.round(y + anchor.y * (1 - next / size)), 0, height - next);
        }
        clearTimeout(saveTimer);
        saveTimer = setTimeout(save, 250);
        settings.refresh();
        slot.Refresh();
    }

    function currentState() {
        const s = sessions.Routed();
        if (!s) return "idle";
        const run = active.get(key(s));
        if (!run) return s.busy ? "thinking" : "idle";
        if (run.waiting.size) return "waiting";
        if (run.tools.size || run.hold != null) return "working";
        return run.phase;
    }

    function load(name) {
        if (!cache.has(name)) cache.set(name, images.Load(name));
        return cache.get(name);
    }
    function picture(state) {
        const file = asset(state);
        const fallback = asset("idle");
        let image = load(file);
        if (file !== fallback && images.State(image).status === "failed") image = load(fallback);
        return image;
    }
    function imageFor(state) {
        const image = picture(state);
        if (failed()) return image;
        const status = images.State(image).status;
        if (status === "failed" && preview) {
            previewEnd = previewEnd || Date.now() + 1000;
            wake();
        }
        const ready = status === "loaded" && shaders.Status(shader) !== "pending";
        if (ready && readyState !== state) {
            readyState = state;
            if (prefs.transition) {
                transition.request(state, Date.now());
                show(transition.current());
            } else show(state);
            wake();
        }
        return shown ? picture(shown) : image;
    }
    function textures(state, image) {
        if (!prefs.quality || !/\.png$/i.test(asset(state))) return [];
        return [{ image, fit: /** @type {const} */ ("fit") }];
    }
    function thumbnail() {
        const state = shown || preview?.name || currentState();
        const image = picture(state);
        if (failed() || (!layout.visible && !preview)) return ui.image({ image, w: 144, h: 144, fit: "contain" });
        return ui.shader({ key: "thumbnail", w: 144, h: 144, shader, uniformId: uniform, textures: textures(state, image) }, [
            ui.surface({ key: "sample", image, fit: "contain", w: 90, h: 90, pin: { left: 27, top: 27 } }),
        ]);
    }

    function clearHold(run) {
        clearTimeout(run.hold);
        run.hold = null;
    }
    function holdWorking(run, id) {
        clearHold(run);
        if (!workingMinMs || run.waiting.size) return;
        run.hold = setTimeout(() => {
            run.hold = null;
            const s = sessions.Routed();
            if (!run.tools.size && s && key(s) === id && layout.visible) slot.Refresh();
        }, workingMinMs);
    }
    function onEvent({type, data, serverId}) {
        const d = type === "form.created" ? data.form : data;
        if (!d?.sessionID) return;
        const id = key({ serverId, id: d.sessionID });
        let run = active.get(id);
        if (!run || type === "session.execution.started") {
            if (run) clearHold(run);
            run = { phase: "thinking", waiting: new Set(), tools: new Set() };
            active.set(id, run);
        }
        switch (type) {
            case "session.execution.started": break;
            case "session.reasoning.started": run.phase = "thinking"; break;
            case "session.text.started": run.phase = "replying"; break;
            case "session.tool.input.started":
            case "session.tool.called":
                // 参数生成和实际执行共用调用 ID，长调用结束后无需再等一次。
                if (!run.tools.has(d.id)) holdWorking(run, id);
                run.tools.add(d.id);
                run.phase = "thinking";
                break;
            case "session.tool.success": case "session.tool.failed": run.tools.delete(d.id); break;
            case "permission.asked": case "form.created":
                clearHold(run);
                run.waiting.add(d.id);
                break;
            case "permission.replied": case "form.replied": case "form.cancelled":
                if (run.waiting.delete(d.requestID ?? d.id) && !run.waiting.size && run.tools.size)
                    holdWorking(run, id);
                break;
            case "session.execution.interrupted":
                clearHold(run);
                active.delete(id);
                break;
            case "session.execution.succeeded": case "session.execution.failed":
                clearHold(run);
                run.tools.clear(); run.waiting.clear();
                run.phase = type.endsWith("failed") ? "error" : "done";
                setTimeout(() => {
                    if (active.get(id) !== run) return;
                    active.delete(id);
                    slot.Refresh();
                }, clamp(Number(config.resultMs) || 4000, 100, 60000));
                break;
        }
        const s = sessions.Routed();
        if (s && key(s) === id && layout.visible) slot.Refresh();
    }

    const slot = ctx.AddSlot({
        id: "pet", at: "window.overlay",
        render(view, props) {
            const { width, height } = props;
            if ((!layout.visible && !preview) || !width || !height) return null;
            const size = Math.min(layout.size, width, height);
            if (size !== petSize) {
                petSize = size;
                wake();
            }
            const x = clamp(Math.round(layout.x ?? width - size - 24), 0, width - size);
            const y = clamp(Math.round(layout.y ?? height - size - 174), 0, height - size);
            bounds = { width, height, size, x, y };
            // Transparent margin for overshoot. Only the original surface takes pointer input.
            const pad = failed() ? 0 : paddingFor(size);
            const layerSize = size + 2 * pad;
            function move(e) {
                if (!drag) return;
                if (!drag.moved && Math.hypot(e.x - drag.x, e.y - drag.y) < 5) return;
                if (!drag.moved) {
                    drag.moved = true;
                    motion.reset();
                    wake();
                }
                // Pointer coordinates are local to the moving surface.
                layout.x = clamp(x + e.x - drag.x, 0, width - size);
                layout.y = clamp(y + e.y - drag.y, 0, height - size);
                slot.Refresh();
            }
            const state = preview?.name || currentState();
            const image = imageFor(state);
            const surface = ui.surface({
                key: "pet", w: size, h: size, pin: pad ? { left: pad, top: pad } : { left: x, top: y },
                image, fit: "contain", placeholder: "#00000000",
                cursor: drag ? "grabbing" : "grab", focusable: false,
                label: "悬浮桌宠，点击互动，右键菜单，左键拖动，Ctrl + 滚轮缩放",
                onPointerDown(e) {
                    if (e.button === "left") drag = { x: e.x, y: e.y };
                },
                onPointerMove(e) {
                    if (e.buttons & 1) move(e);
                    else if (drag && drag.moved) { drag = null; save(); wake(); }
                },
                onPointerUp(e) {
                    if (e.button === "right" && !drag) {
                        return settings.contextMenu(x + e.x, y + e.y);
                    }
                    if (!drag || (e.button && e.button !== "left" && e.button !== "none")) return;
                    move(e);
                    const moved = drag.moved;
                    drag = null;
                    if (moved) { save(); wake(); }
                    else poke();
                },
                onScroll(e) {
                    if (!e.ctrl || !e.dy || drag) return;
                    resize(layout.size + Math.sign(e.dy) * 16, e);
                }
            });
            if (!pad) return surface;
            return ui.shader({ key: "pet-layer", shader, uniformId: uniform,
                textures: textures(shown || state, image),
                w: layerSize, h: layerSize, pin: { left: x - pad, top: y - pad }
            }, [surface]);
        }
    });

    function apply(next) {
        drag = null;
        motion.reset();
        preview = null;
        previewEnd = 0;
        if (!next.visible || !layout.visible) {
            transition.reset();
            readyState = shown = null;
            if (uniform && prefs.transition) shaders.SetUniforms(uniform, [.001, .001, 0]);
        }
        layout = next;
        save();
        slot.Refresh();
        wake();
    }
    ctx.AddCommand({ id: "toggle", title: "桌宠：显示或隐藏", keywords: "pet gif",
        run: () => apply({ ...layout, visible: !layout.visible }) });
    ctx.AddCommand({ id: "reset", title: "桌宠：恢复默认位置和大小", keywords: "pet reset",
        run: () => apply({ ...defaults }) });
    sessions.RoutedChanged.Connect(() => slot.Refresh());
    ctx.GetService("App").VisibilityChanged.Connect(value => {
        visible = value;
        wake();
    });
    ctx.Disposing.Connect(() => {
        for (const run of active.values()) clearHold(run);
        clearTimeout(animationTimer);
        if (saveTimer) { clearTimeout(saveTimer); store.Set({ ...layout }); }
    });
    for (const type of ["session.execution.started", "session.execution.succeeded",
        "session.execution.failed", "session.execution.interrupted", "session.reasoning.started",
        "session.text.started", "session.tool.input.started", "session.tool.called", "session.tool.success", "session.tool.failed",
        "permission.asked", "permission.replied", "form.created", "form.replied", "form.cancelled"]) {
        server.OnEvent(type, { server: "*" }).Connect(onEvent);
    }
});
