// WGSL fragment body. All landmarks refer to this pack's 341-point canvas.
module.exports = `
    var p = art * 341.0;
    if (kind == 1) {
        let wing = pet_mask(vec2<f32>(abs(p.x-170.0), p.y), vec2<f32>(107.0,243.0), vec2<f32>(57.0,62.0));
        p.y += 3.4 * a * wing;
        p.x -= sign(p.x-170.0) * 2.4 * a * wing;
    } else if (kind == 2) {
        let bulb = vec2<f32>(278.0,92.0);
        p = pet_pop(p, bulb, vec2<f32>(27.0,35.0), 0.14*a);
        glow = vec3<f32>(0.19,0.12,0.005) * a * pet_mask(p,bulb,vec2<f32>(19.0,22.0));
    } else if (kind == 3) {
        let screen = vec2<f32>(p.x - 0.28*(p.y-223.0), p.y);
        glow = vec3<f32>(0.015,0.14,0.24) * a * pet_mask(screen, vec2<f32>(100.0,223.0), vec2<f32>(45.0,28.0));
    } else if (kind == 4) {
        let pivot = vec2<f32>(279.5,116.5);
        let d = p - pivot;
        if (abs(d.x) < 14.0 && abs(d.y) < 20.0) {
            let q = vec2<f32>(d.x / (1.0-0.42*abs(sin(a))), d.y);
            let ink = pet_rotate(q,a) / (1.0 - 0.32*abs(sin(a*2.0)));
            if (abs(ink.x) <= 13.0 && abs(ink.y) <= 19.5) {
                p = pivot + ink;
            } else {
                paper = 1.0;
            }
        }
    } else if (kind == 5) {
        let bubble = vec2<f32>(287.0,117.0);
        p = pet_pop(p, bubble, vec2<f32>(36.0,33.0), 0.12*a);
        p.y += 3.8*a*pet_mask(p,bubble,vec2<f32>(36.0,33.0));
    } else if (kind == 6) {
        let star1 = vec2<f32>(269.0,111.0);
        let star2 = vec2<f32>(280.0,132.0);
        let star3 = vec2<f32>(62.0,169.0);
        p = pet_pop(p,star1,vec2<f32>(16.0,20.0),0.24*a);
        p = pet_pop(p,star2,vec2<f32>(12.0,13.0),0.25*b);
        p = pet_pop(p,star3,vec2<f32>(14.0,18.0),0.25*c);
        glow = vec3<f32>(0.48,0.32,0.12) * (a*pet_mask(p,star1,vec2<f32>(14.0,17.0))
             + b*pet_mask(p,star2,vec2<f32>(11.0,13.0)) + c*pet_mask(p,star3,vec2<f32>(13.0,16.0)));
    } else if (kind == 7) {
        let mark = vec2<f32>(277.0,100.0);
        p = pet_pop(p,mark,vec2<f32>(21.0,31.0),0.22*a);
        p.x -= 3.0*b*pet_mask(p,mark,vec2<f32>(19.0,29.0));
    }
    art = p / 341.0;
`;
