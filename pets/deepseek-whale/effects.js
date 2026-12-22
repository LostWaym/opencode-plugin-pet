// Coordinates are in the sticker's fitted square. a = cycle, b = intensity,
// c = expression envelope.
module.exports = `
    var p = art * 341.0;
    let phase = 6.2831853*a;
    let side = select(1.0, -1.0, kind == 2);
    let lateral = side*(p.x-171.0);
    var fin = sin(2.0*phase-0.7);
    if (kind == 2) { fin = 0.38*fin + 0.55*c; }
    if (kind == 3) { fin = 0.34*sin(phase); }
    if (kind == 4) { fin = 0.78*sin(5.0*phase); }
    if (kind == 6) { fin = 1.3*sin(4.0*phase)*(1.0-a); }
    if (kind == 7) { fin = sin(3.0*phase)*smoothstep(0.2,0.5,a)*(1.0-a); }
    // Bend from the root, leaving the skirt fixed. Feather the join with the hair.
    let tail = smoothstep(54.0,120.0,lateral)*smoothstep(190.0,232.0,p.y);
    p.y -= 5.0*b*tail*fin;
    p.x -= 1.8*b*tail*side*fin;
    let flow = select(1.0, sin(3.14159265*a), kind >= 6);
    let lock = pet_mask(vec2<f32>(abs(p.x-164.0),p.y), vec2<f32>(72.0,218.0), vec2<f32>(34.0,48.0));
    p.x -= 2.2*b*flow*lock*sin(phase-1.1+0.026*(p.y-218.0));
    p.x -= 3.8*b*flow*sin(2.0*phase-0.55)*pet_mask(p,vec2<f32>(164.0,31.0),vec2<f32>(39.0,29.0));
    if (kind == 1) {
        let bubble = vec2<f32>(67.5,105.5);
        let ripple = 0.5-0.5*cos(phase*2.0);
        let large = pet_mask(p,bubble,vec2<f32>(22.0,21.0));
        let small = pet_mask(p,vec2<f32>(77.0,125.5),vec2<f32>(11.0,11.0));
        p.y += b*(2.6*ripple*large+1.3*small*sin(phase*2.0));
        p = pet_pop(p,bubble,vec2<f32>(21.0,20.0),0.075*b*ripple);
        glow = vec3<f32>(0.08,0.12,0.16)*b*(large*ripple+small*(1.0-ripple));
    } else if (kind == 2) {
        let bulb = vec2<f32>(270.0,78.0);
        p = pet_pop(p,bulb,vec2<f32>(39.0,46.0),0.085*b*c);
        glow = vec3<f32>(0.19,0.12,0.008)*b*c*pet_mask(p,bulb,vec2<f32>(27.0,32.0));
    } else if (kind == 3) {
        let screen = vec2<f32>(p.x-0.30*(p.y-219.0),p.y);
        let sweep = pow(0.5+0.5*cos(phase-0.092*(screen.x-60.0)),4.0);
        glow = vec3<f32>(0.045,0.16,0.24)*b*(0.25+0.75*sweep)*pet_mask(screen,vec2<f32>(92.0,219.0),vec2<f32>(41.0,29.0));
        glow += vec3<f32>(0.24,0.26,0.32)*b*c*pet_mask(p,vec2<f32>(92.0,217.0),vec2<f32>(19.0,14.0));
    } else if (kind == 4) {
        let pivot = vec2<f32>(272.5,82.5);
        let d = p-pivot;
        // Keep the shared white outline continuous where the glass meets the bow.
        let glass = pet_mask(p,pivot,vec2<f32>(28.0,37.0));
        p = pivot + pet_rotate(d,0.105*b*glass*sin(2.0*phase))*(1.0-0.045*b*c*glass);
        glow = vec3<f32>(0.16,0.10,0.015)*b*c*glass;
    } else if (kind == 5) {
        let speech = vec2<f32>(63.0,95.0);
        p = pet_pop(p,speech,vec2<f32>(42.0,37.0),0.075*b*c);
        p.y += 3.0*b*c*pet_mask(p,speech,vec2<f32>(42.0,37.0));
        p.y += 2.3*b*c*pet_mask(p,vec2<f32>(103.0,194.0),vec2<f32>(29.0,23.0));
    } else if (kind == 6) {
        let stars = array<vec2<f32>,3>(vec2<f32>(81.0,87.0),vec2<f32>(71.0,117.0),vec2<f32>(274.0,125.0));
        for (var i=0; i<3; i++) {
            let t = clamp((a-0.07-0.105*f32(i))*2.4,0.0,1.0);
            let flash = b*pow(sin(t*3.1415926),2.0);
            let radius = vec2<f32>(17.0,20.0);
            p = pet_pop(p,stars[i],radius,0.25*flash);
            glow += vec3<f32>(0.50,0.35,0.12)*flash*pet_mask(p,stars[i],radius);
        }
        p.y += 3.5*b*c*pet_mask(p,vec2<f32>(116.0,185.0),vec2<f32>(22.0,27.0));
    } else if (kind == 7) {
        let eye = vec2<f32>(select(135.5,187.5,p.x>161.0),143.0);
        let d = p-eye;
        let spin = 0.46*b*sin(phase*4.0)*sin(phase*0.5);
        p = eye + mix(d,pet_rotate(d,spin),1.0-smoothstep(10.0,13.5,length(d)));
        p = pet_pop(p,vec2<f32>(74.0,86.0),vec2<f32>(25.0,36.0),0.24*b*c);
        p.x += 3.0*b*c*sin(phase*14.0)*pet_mask(p,vec2<f32>(74.0,86.0),vec2<f32>(24.0,36.0));
        p -= vec2<f32>(4.0,-3.0)*b*c*pet_mask(p,vec2<f32>(259.0,88.0),vec2<f32>(23.0,25.0));
    }
    art = p/341.0;
`;
