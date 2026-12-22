// Displacements are in points at the default 160-point size; positive Y is down.
// a/b/c drive this pack's effects.js.
const names = ["idle", "thinking", "working", "waiting", "replying", "done", "error"];
const labels = ["空闲呼吸", "歪头思考", "敲击键盘", "踮脚等待", "活泼讲解", "开心庆祝", "慌张失败"];
const periods = [3600, 3800, 2400, 5000, 2800, 4000, 4000];
const wave = u => Math.sin(2 * Math.PI * u);
function pose(index, ms, { track, clamp, smooth, back, out, sine }) {
    const pulse = (t, start, length) => sine(2 * clamp((t - start) / length));
    const period = periods[index];
    const t = index < 5 ? ms % period : ms;
    const u = t / period;
    let x = 0, y = 0, dx = 0, dy = 0, tilt = 0, a = 0, b = 0, c = 0;
    switch (index) {
        case 0:
            y = .015 * wave(u);
            x = -.4 * y;
            tilt = 1.5 * wave(ms / 10800) * pulse(ms % 10800, 0, 10800);
            a = wave(u);
            break;
        case 1:
            tilt = track(t, [[0,0],[820,-6],[1550,-6],[2040,0],[2460,4,back],[3060,4],[3800,0]]);
            a = pulse(t, 1770, 1560);
            dy = -4 * pulse(t, 2100, 720);
            y = .018 * pulse(t, 2100, 720);
            break;
        case 2: {
            // Short clusters, then a pause to read the screen.
            const keys = [0, 155, 318, 690, 850, 1370, 1510, 1670, 1830];
            for (const [i, start] of keys.entries()) {
                const press = track(t - start, [[0,0],[52,1,out],[138,0]]);
                y -= press * (i % 3 ? .018 : .025);
                tilt += press * (i % 2 ? 1 : -1);
            }
            const lean = pulse(t, 1970, 430);
            tilt -= 1.2 * lean;
            dx = -1.5 * lean;
            a = .6 * pulse(t, 0, period) - 14 * y;
            break;
        }
        case 3: {
            const reach = track(t, [[0,0],[490,1],[1700,1],[2440,0]]);
            x = y = .03 * reach;
            dy = -5 * pulse(t, 460, 450) - 3 * pulse(t, 930, 370);
            tilt = track(t, [[0,0],[700,-2],[1570,4],[2580,4],[3400,0]]);
            // Two half-turns per loop, with a still interval between them.
            a = Math.PI * (smooth(clamp((t - 1100) / 620)) + smooth(clamp((t - 3600) / 620)));
            break;
        }
        case 4: {
            const beat = pulse(t, 0, 580) + .6 * pulse(t, 650, 480) +
                pulse(t, 1300, 720) + .5 * pulse(t, 2070, 440);
            x = .02 * pulse(t, 1250, 860);
            y = .018 * wave(4 * u);
            dy = -3.5 * beat;
            tilt = 2.5 * wave(u);
            a = beat;
            break;
        }
        case 5:
            y = track(t, [[0,0],[150,-.15],[315,.07,out],[490,0],[655,-.12],[790,.035],[930,0],[1030,-.05],[1190,0]]);
            if (t > 1800) y = .012 * wave((t - 1800) / 3200);
            x = -.5 * y;
            dy = track(t, [[0,0],[150,0],[410,-22,out],[635,0],[700,0],[850,-10,out],[1010,0]]);
            tilt = track(t, [[0,0],[380,-8],[650,0],[850,5],[1060,0],[1260,-5],[1510,4],[1800,0]]);
            a = pulse(t, 130, 770) + pulse(t, 1250, 660);
            b = pulse(t, 440, 740) + pulse(t, 1510, 780);
            c = pulse(t, 770, 780) + pulse(t, 1900, 640);
            break;
        case 6: {
            x = y = track(t, [[0,0],[120,.12,out],[410,0],[1600,0],[2100,-.10],[3600,0]]);
            const shake = clamp((t - 120) / 530);
            dx = 5 * wave(6 * shake) * (1 - shake);
            tilt = track(t, [[0,0],[650,0],[810,-10],[1080,9],[1360,-6],[1600,3],[2100,-3],[2780,2],[3600,0]]);
            a = track(t, [[0,0],[155,1,back],[670,.38],[1380,0]]);
            b = dx / 5;
            break;
        }
    }
    return { x, y, dx, dy, tilt, a, b, c };
}

module.exports = Object.fromEntries(names.map((name, index) => [name, {
    name: labels[index], duration: periods[index], loop: index < 5,
    sample({ elapsed, strength, easing }) {
        const p = pose(index, elapsed, easing);
        return {
            x: p.dx, y: p.dy - p.y * 73, scaleX: 1 + p.x, scaleY: 1 + p.y, rotation: p.tilt,
            // Rotating the hourglass must always cover exactly two half-turns.
            a: index === 3 ? p.a : p.a * strength, b: p.b * strength, c: p.c * strength,
            keepAlive: index === 5,
        };
    },
}]));
