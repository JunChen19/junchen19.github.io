/* Tabletop troupe. One unit = one design pixel. All motion is clocked in beats. */
(() => {
  'use strict';
  const { sin, cos, PI, max, min, sqrt, hypot, atan2 } = Math;
  const tau = 2 * PI, sides = [-1, 1];
  const clamp = (x, y, z) => max(y, min(x, z));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
  const stroke = (c, path, color, width = 1) => {
    c.strokeStyle = color; c.lineWidth = width; c.stroke(new Path2D(path));
  };
  const path = (c, d, color) => {
    c.fillStyle = color; c.fill(new Path2D(d));
  };
  const oval = (c, x, y, w, h, color) => {
    c.fillStyle = color; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, tau); c.fill();
  };
  function ramp(c, x, y, u, v, ...colors) {
    const g = c.createLinearGradient(x, y, u, v);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  }
  // Rasterise satin, seams and small highlights once, not on every frame.
  function sprite(x, y, w, h, paint) {
    const tile = document.createElement('canvas'), scale = 3;
    tile.width = w * scale; tile.height = h * scale;
    const c = tile.getContext('2d');
    c.scale(scale, scale); c.translate(-x, -y);
    c.lineJoin = c.lineCap = 'round';
    paint(c);
    return ctx => ctx.drawImage(tile, x, y, w, h);
  }
  function mirror(c, s, fn) {
    c.save(); c.scale(s, 1); fn(); c.restore();
  }
  const fabrics = [
    ['#0a090f', '#1d1922', '#39303c', '#786471', '#140f16'],
    ['#937664', '#ddc3a3', '#fff4da', '#fffdf5', '#cab098'],
    ['#06060f', '#181624', '#302e44', '#675879', '#100e1a'],
    ['#0b090f', '#211b22', '#433336', '#826063', '#140d14'],
    ['#070912', '#161924', '#30364a', '#646c80', '#10121e'],
    ['#070913', '#141b2a', '#293752', '#586887', '#0d1320']
  ];
  const gold = (c, x, y, h) => ramp(c, x, y, x + h, y + h, '#a35f22', '#fff6b8', '#eda74e', '#86471e');
  function button(c, x, y, r = 1.8) {
    oval(c, x + .2, y + 1, r + .5, r + .8, '#22100a8c');
    oval(c, x, y, r, r, gold(c, x - r, y - r, r * 2));
    oval(c, x - .5, y - .6, r * .42, r * .34, '#fffdd8');
  }
  function cloth(c, id, w, h) {
    const [deep, base, mid, light, shade] = fabrics[id];
    return ramp(c, -w, 0, w, h * .04, deep, shade, base, base, mid, mid, light, base, shade);
  }
  function jacket(id) {
    return sprite(-44, -92, 88, 112, c => {
      const [deep, base, mid, light, shade] = fabrics[id], cream = id === 1;
      const isBlack = id === 0 || id === 2 || id === 4;
      const trim = cream ? '#fffce7' : '#f5bc76';
      // Tailored, two-piece coat and a separate shirt visible behind the lapels.
      path(c, 'M-39 -66 Q-38 -73 -12 -77 L12 -77 Q38 -73 39 -66 L30 -18 L35 10 Q22 17 10 13 L3 4 L-6 14 Q-21 17 -35 10 L-30 -18 Z',
        ramp(c, -34, -9, 33, -17, shade, mid, base, shade, base, mid, shade));
      path(c, 'M-24 -69 L-13 -79 L13 -79 L24 -69 L5 -15 L-5 -15 Z',
        isBlack ? ramp(c, -13, -71, 15, -45, '#070609', '#2f2934', '#070709') :
          ramp(c, -19, -64, 17, -48, '#9d8890', '#fff5db', '#fffcee', '#b69b8a'));
      // Neck, collar shadow, and open collar.
      const tip = id === 5 ? -59 : id === 4 ? -51 : isBlack ? -38 : -48;
      path(c, 'M-14 -81 L-13 -64 L0 ' + tip + ' L13 -64 L14 -81 Z',
        ramp(c, 0, -80, 2, -44, '#6d301f', '#bc7150', '#f7be89'));
      if (id === 4) path(c, 'M-19 -58 L0 -31 L19 -58 L14 -15 L-13 -15 Z', '#11111b');
      for (const s of sides) mirror(c, s, () => {
        const silk = ramp(c, 12, -76, 25, -43, mid, light, mid, base, shade);
        path(c, 'M14 -81 L5 -62 L17 -49 L22 -71 Z', '#10091a55');
        path(c, 'M13 -82 L5 -64 L15 -53 L21 -72 Z',
          isBlack ? ramp(c, 13, -81, 16, -56, '#5e5256', '#1a1820') :
            ramp(c, 13, -81, 16, -56, '#debf9f', '#fffcf0', '#e7d4be'));
        path(c, 'M15 -79 L31 -65 L24 -61 L32 -59 L-4 -11 Z', deep);
        path(c, 'M15 -80 L30 -66 L23 -62 L30 -61 Q19 -38 -3 -12 Q11 -46 15 -80', silk);
        stroke(c, 'M16 -79 L30 -66 L23 -62 L30 -61', trim + '96', .85);
        stroke(c, 'M15 -78 Q11 -44 -3 -13', trim + '5c', .8);
        stroke(c, 'M16 -76 Q30 -73 36 -69', trim, 1);
        path(c, 'M12 -12 L30 -14 L30 -8 L12 -7 Z', shade);
        stroke(c, 'M12 -12 L30 -14', light, .9);
        path(c, 'M15 -20 L31 -32 L30 -26 Z', deep + '85');
        path(c, 'M6 -3 L31 -3 L32 2 Z', mid + '80');
        stroke(c, 'M33 8 Q22 13 13 12', trim + '68', .8);
      });
      stroke(c, 'M-3 -13 L-2 -2 L-9 12', deep, 1.2);
      button(c, 1, -14); button(c, 1, -4, 1.5);
      if (id === 2 || id === 1) {
        // Star brooch and two draped gold chains.
        stroke(c, 'M23 -38 Q29 -10 32 -33 M23 -39 Q26 -16 32 -34', '#e09e45', .85);
        path(c, 'M22 -48 L24 -42 L29 -41 L24 -39 L22 -33 L20 -39 L16 -41 L20 -42 Z', gold(c, 17, -45, 10));
        button(c, 22, -41, 2);
      } else if (id !== 0) {
        path(c, 'M20 -39 L24 -44 L26 -42 L29 -45 L32 -39 Z',
          id === 5 ? '#b54e4f' : '#f4e3d5');
        stroke(c, 'M19 -38 L33 -39', light, 1.6);
      }
    });
  }
  function sleeve(id, fore) {
    return sprite(-18, -17, 36, 54, c => {
      const [deep, base, mid, light] = fabrics[id];
      if (fore) {
        path(c, 'M-9 18 H9 V31 Q0 34 -9 31 Z', ramp(c, -9, 0, 9, 0, '#89706a', '#fff6dd', '#c2a799'));
        path(c, 'M-12 0 C-11 -15 12 -16 13 0 L11 26 Q0 30 -11 26 Z', cloth(c, id, 13, 30));
        stroke(c, 'M12 2 L10.5 24', '#ffdfa8a6', .95);
        stroke(c, 'M-10 24 Q0 27 10 24', deep, 1);
        button(c, 7, 22, 1.4); button(c, 7.5, 17.5, 1.4);
      } else {
        path(c, 'M-14 -2 Q-13 -15 1 -14 Q14 -13 14 0 L13 29 Q0 37 -12 29 Z', cloth(c, id, 15, 30));
        stroke(c, 'M-6 -12 Q12 -19 14 1 L13 20', '#ffce88ba', 1.2);
        stroke(c, 'M-12 1 L-12 19', '#aca5ff80', .95);
        path(c, 'M-12 13 Q-3 21 9 20 L-12 23 Z', deep + 'c0');
        path(c, 'M11 16 Q10 24 -5 26 L13 24 Z', light + '78');
        path(c, 'M-10 -5 Q-2 -14 10 -7 Q0 -11 -10 -5', mid);
        stroke(c, 'M-10 25 Q-1 27 10 23', base, 1.4);
      }
    });
  }
  function vent(id) {
    return sprite(6, -29, 32, 45, c => {
      const [deep, base, mid, light] = fabrics[id];
      path(c, 'M19 -27 L29 -27 Q30 -4 36 11 Q23 14 9 10 Z',
        ramp(c, 17, -11, 35, -16, deep, base, mid, base));
      stroke(c, 'M29 -26 Q30 -4 36 11 L24 12', light, 1.15);
      stroke(c, 'M31 -7 L35 9', '#ffc67480', .85);
    });
  }
  function trouser(id, lower) {
    return sprite(-20, -18, 40, 58, c => {
      const [deep, base, mid, light] = fabrics[id];
      if (!lower) {
        path(c, 'M-18 0 Q-16 -23 15 -9 Q22 -8 16 17 L14 33 Q5 42 -14 35 Z', cloth(c, id, 18, 34));
        stroke(c, 'M17 8 L14 29', '#e7a96076', 1.25);
        path(c, 'M-15 18 L14 13 Q-3 15 -14 22 Z', mid);
        path(c, 'M-14 17 Q-8 22 7 22 L-14 25 Z', deep + 'bd');
      } else {
        path(c, 'M-15 2 Q-15 -13 1 -13 Q16 -13 15 3 L13 26 L15 33 Q6 39 -13 36 Z', cloth(c, id, 15, 35));
        stroke(c, 'M14 2 L13 23', '#e7a960a6', 1);
        path(c, 'M-14 0 Q-6 -12 11 -7 Q10 -4 -14 0', light + '83');
        path(c, 'M-14 8 L11 2 L-14 12 Z', deep + 'c7');
        path(c, 'M13 21 Q7 27 -9 28 L14 31 Z', base);
        path(c, 'M-12 31 L10 23 L-10 33 Z', light + '77');
        stroke(c, 'M-11 34 Q3 36 13 32', deep, 1.6);
      }
    });
  }
  function boot(id) {
    return sprite(-19, -15, 52, 29, c => {
      const cream = id === 1;
      path(c, 'M-16 0 H27 Q32 3 28 8 Q21 12 -3 9 L-5 7 L-14 8 Z', '#080710');
      path(c, 'M-16 4 Q-17 -12 -9 -12 L10 -11 Q12 -7 21 -6 Q31 -3 29 4 Q16 10 -16 4',
        ramp(c, 1, -12, 0, 6, '#070914', cream ? '#efd5a8' : '#211c29', cream ? '#fffaed' : '#403d4c', '#0a0710', '#171219'));
      stroke(c, 'M-15 4 Q13 9 29 4', '#df9b53', 1);
      path(c, 'M13 -6 Q25 -6 27 0 Q21 -4 13 -2 Z', '#fff6debd');
      stroke(c, 'M-11 0 Q-11 -5 -8 -7', '#b59aeb86');
      stroke(c, 'M2 -6 L11 -7 M6 -4 L14 -5', cream ? '#583a2c' : '#e5cda097', 1.3);
    });
  }
  function hand(kind, watch) {
    return sprite(-14, -8, 29, 42, c => {
      const skin = (x, y) => ramp(c, x, 0, y, 0, '#8e422a', '#d48559', '#ffcb96', '#eb976a');
      if (kind) {
        stroke(c, 'M-4 9 Q-5 17 -7 22', '#9c4829', 7);
        stroke(c, 'M-4 8 Q-5 15 -7 22', skin(-11, -4), 5.9);
        if (kind === 2) {
          stroke(c, 'M2 9 L5 21', '#9c4829', 7);
          stroke(c, 'M2 9 L5 21', skin(1, 7), 5.9);
        }
      }
      path(c, 'M-7 -4 L7 -4 Q13 0 11 8 Q10 17 1 16 L-7 14 Q-14 8 -7 -4', skin(-11, 11));
      for (let i = kind; i < 4; i++) {
        const x = i * 4.3 - 6, y = 11 - (i - 1) * (i - 1) * .75;
        oval(c, x, y + 1, 2.85, 5.35, '#a35432');
        oval(c, x, y, 2.75, 4.85, skin(x - 3, x + 3));
      }
      path(c, 'M-7 -2 Q-14 6 -8 10 Q-1 14 1 9 Q2 6 -5 4', skin(-12, 0));
      stroke(c, 'M-8 9 Q-1 14 1 9', '#8e3e1f9a', .9);
      if (watch) {
        stroke(c, 'M-9 -2 Q0 0 9 -2', '#542b16', 6.5);
        stroke(c, 'M-9 -2 Q0 0 9 -2', gold(c, -2, -3, 5), 4.6);
        button(c, 1, -2, 5.4); oval(c, 1, -2, 3.9, 3.9, '#1a1824');
        stroke(c, 'M-1 -4 L1 -2 L3 -3', '#fff3b6', 1);
      }
    });
  }
  const suits = [], hands = [];
  function suit(id) {
    if (suits[id]) return suits[id];
    return suits[id] = {
      coat: jacket(id), vent: vent(id), arm: sleeve(id, false), cuff: sleeve(id, true),
      thigh: trouser(id, false), shin: trouser(id, true), shoe: boot(id)
    };
  }
  // Dance score. Angles describe the upper and lower arm relative to the
  // downward axis, mirrored at the centreline. Feet are separate floor targets.
  function score(id, b, burst) {
    const t = PI * (b - (id === 3 ? .38 : 0));
    const sw = sin(t), rock = cos(t), alt = sin(t * .5), tap = sin(2 * t);
    const up = max(0, -cos(2 * t));
    const solo = {
      x: -9 * sw, lean: .17 * sw, squat: 6 + 6 * cos(2 * t),
      nod: .07 * tap, roll: -.16 * rock, jump: 0, arms: [], feet: []
    };
    const a = solo.arms, f = solo.feet;
    switch (id) {
      case 0: // Fast shoulder rolls and alternating biceps.
        solo.lean = .31 * sw + .085 * tap;
        solo.nod = .17 * sin(2 * t + .7);
        solo.jump = 8 * up;
        for (const s of sides) {
          a.push([.85 + .67 * s * sw, -.98 - 1.24 * s * sw, 0]);
          const step = max(0, sw * s);
          f.push([s * (26 + 17 * step), 19 * step, .32 * step]);
        }
        break;
      case 1: // Alternating heel slides and a floating, one-finger point.
        solo.x = -16 * alt;
        solo.lean = .26 * alt + .05 * tap;
        solo.squat *= .68;
        solo.roll = -.2 * alt;
        for (const s of sides) {
          const foot = max(0, s * sw);
          a.push([.62 + .44 * s * alt, s > 0 ? 1.66 + .66 * sw : -.95 - .42 * rock, s > 0 ? 1 : 0]);
          f.push([23 * s + 19 * sw - 11 * alt, 13 * foot, .56 * foot + .13 * rock]);
        }
        break;
      case 2: // One hand on the cans, one scratching across the waist.
        solo.x = 8 * alt;
        solo.squat = 8 + 7 * cos(2 * t);
        solo.nod = .13 * tap - .16 * sw;
        solo.lean = .12 * alt;
        a.push([.52 + .26 * tap, -1.7 + .48 * tap, 1], [1.32 + .25 * rock, 2.94 + .23 * sw, 0]);
        for (const s of sides) f.push([31 * s + 6 * alt, 10 * max(0, sw * s), .2 * sw]);
        break;
      case 3: // Consistently behind the beat. Both arms spring into a V.
        solo.x = 9 * sw;
        solo.lean = -.32 * sw;
        solo.nod = .26 * rock;
        solo.squat = 7 + 7 * rock;
        solo.jump = 21 * max(0, -rock);
        for (const s of sides) {
          a.push([1.13 - .93 * rock, .91 - 1.69 * rock + .42 * s * tap, rock < -.12 ? 2 : 0]);
          const leap = max(0, -rock);
          f.push([s * (21 + 36 * leap), 9 * leap, -.46 * leap]);
        }
        break;
      case 4: // Drum rolls, finished with a pair of flying kicks.
        solo.lean = .21 * rock + .1 * tap;
        solo.jump = up * (7 + 11 * max(0, -alt));
        for (const s of sides) {
          const kick = max(0, sw * s);
          a.push([.68 + .47 * s * sw, -1 + 1.34 * s * sin(t + .73), 0]);
          f.push([s * (26 + kick * (10 - 24 * alt)), 30 * kick, -.67 * kick]);
        }
        break;
      default: // Popping: the wave travels from one wrist to the other.
        solo.x = -12 * sw;
        solo.lean = .29 * sw;
        solo.nod = -.17 * sin(t + .8);
        solo.squat = 7 + 6 * sin(t * 2 + .75);
        for (const s of sides) {
          const pop = sin(t + s * 1.2);
          a.push([1.03 + .57 * pop, 1.51 + 1.27 * sin(t + s * 2.16), 1]);
          f.push([s * (29 + 10 * pop), 17 * max(0, s * sw), .26 * pop]);
        }
    }

    // Beats 8–12: riding pony. 12–16: synchronised disco kicks.
    const phase = ((b % 16) + 16) % 16;
    const unison = ease((phase - 7.65) * 2.8) * ease((16 - phase) * 2.8);
    const disco = ease((phase - 11.6) * 2.5);
    const u = PI * b, r = sin(u), p = cos(2 * u), sway = sin(.5 * u);
    const hop = max(0, -p), star = burst * hop;
    solo.x = mix(solo.x, -9 * r, unison) * (1 - .5 * star);
    solo.squat = mix(solo.squat, 6 + 8 * p, unison) + burst * 3 * p;
    solo.lean = mix(solo.lean, mix(.14 * r, .31 * sway, disco), unison) * (1 - .55 * star);
    solo.jump = mix(solo.jump, hop * mix(16, 10, disco), unison) + star * 24;
    solo.nod = mix(solo.nod, .13 * sin(2 * u), unison) + .13 * burst * r;
    solo.roll = mix(solo.roll, -.1 * r, unison);
    for (let k = 0; k < 2; k++) {
      const s = sides[k], kick = max(0, r * s);
      const point = ease(.5 - 1.4 * s * sway);
      a[k][0] = mix(a[k][0], mix(.35 + .16 * p, .58 + 1.45 * point, disco), unison);
      a[k][1] = mix(a[k][1], mix(-1.9 + .32 * p + .27 * s, -1.22 + 3.22 * point, disco), unison);
      f[k][0] = mix(f[k][0], s * (24 + kick * mix(14, 33, disco)), unison);
      f[k][1] = mix(f[k][1], kick * mix(17, 26, disco), unison);
      f[k][2] = mix(f[k][2], -.53 * kick, unison);
      if (unison > .5) a[k][2] = disco * point > .5 ? 1 : 0;
      if (star > 0) {
        a[k][0] = mix(a[k][0], 1.97, star);
        a[k][1] = mix(a[k][1], 2.38, star);
        if (star > .6) a[k][2] = 2;
        f[k][0] = mix(f[k][0], 67 * s, star);
        f[k][1] = mix(f[k][1], 20, star);
        f[k][2] = mix(f[k][2], -.6, star);
      }
    }
    return solo;
  }
  function joint(c, x, y, angle, sx, sy, paint) {
    c.save(); c.translate(x, y); c.rotate(angle); c.scale(sx, sy);
    paint(c);
    c.restore();
  }
  function limb(c, tile, s, x, y, ex, ey, length, width = 1) {
    const dx = ex - x, dy = ey - y;
    joint(c, x, y, atan2(-dx, dy), width * s, hypot(dx, dy) / length, tile);
  }
  function leg(c, tiles, s, pose, hipY, foot) {
    const [footX, lift, angle] = foot, footY = -9 - pose.jump - lift;
    const hipX = pose.x + 14 * s, dx = footX - hipX, dy = footY - hipY;
    // Two-link inverse kinematics. Turn knees slightly towards the camera
    // when the leg folds and keep the supporting shoe planted on the table.
    const length = max(1, hypot(dx, dy));
    const bend = .68 * s * sqrt(max(0, 35 * 35 - .25 * length * length));
    const kneeX = hipX + .5 * dx + dy / length * bend;
    const kneeY = hipY + .5 * dy - dx / length * bend;
    const flare = 1 + .11 * lift / 30;
    limb(c, tiles.thigh, s, hipX, hipY, kneeX, kneeY, 32, flare);
    joint(c, footX, footY - max(0, 19 * sin(angle)), angle * s, s * flare, flare, tiles.shoe);
    limb(c, tiles.shin, s, kneeX, kneeY, footX, footY, 34, flare);
  }
  function arm(c, id, tiles, s, pose, hipY, arm) {
    const [a, b, gesture] = arm, ca = cos(pose.lean), sa = sin(pose.lean);
    const x = pose.x + 32 * s * ca + 57 * sa;
    const y = hipY + 32 * s * sa - 57 * ca + 4 * s * sin(pose.roll * 5);
    // Foreshorten both links together as the hand reaches towards the camera.
    const raw = x + s * (30 * sin(a - s * pose.lean) + 29 * sin(b - s * pose.lean));
    const limit = gesture ? 88 : 97;
    const wx = clamp(raw, -limit, limit);
    const ex = x + s * 30 * sin(a - s * pose.lean) + (wx - raw) / 2;
    const ey = y + 30 * cos(a - s * pose.lean);
    const wy = ey + 29 * cos(b - s * pose.lean);
    const watch = s > 0 && id % 2 === 0;
    const key = gesture + (watch ? 3 : 0);
    if (!hands[key]) hands[key] = hand(gesture, watch);
    limb(c, tiles.arm, s, x, y, ex, ey, 29);
    limb(c, tiles.cuff, s, ex, ey, wx, wy, 31);
    joint(c, wx, wy, pose.lean - b * s, s, 1, hands[key]);
  }
  function jewelry(c, id, swing) {
    if (id === 5) {
      c.save(); c.translate(0, -62);
      c.rotate(swing * .31);
      path(c, 'M-2 0 L-6 34 L0 42 L6 34 L2 0 Z', ramp(c, -6, 0, 5, 0, '#111220', '#414d6a', '#181a2d'));
      stroke(c, 'M-4 18 L3 14 M-4 21 L3 17 M-5 30 L5 25', '#bf9769', 1.2);
      c.restore();
      path(c, 'M-5 -67 L5 -67 L3 -60 L-3 -60 Z', '#232538');
    } else if (id < 3) {
      const x = swing * 6;
      stroke(c, 'M-13 -67 Q' + x + ' -30 13 -67', '#a85f27', id === 0 ? 3.5 : 1.6);
      c.save(); c.setLineDash([2.5, 1.5]);
      stroke(c, 'M-13 -68 Q' + x + ' -31 13 -68', '#ffe290', id === 0 ? 2.3 : 1);
      c.restore();
      if (id !== 0) {
        stroke(c, 'M' + (x * .5) + ' -49 l' + x + ' 8', '#dda34c', 1);
        button(c, x * 1.5, -41, 2.8);
      }
    }
  }

  window.drawMini = function drawMini(ctx, id, beat, drawHead, energy = 1) {
    const burst = clamp((energy - 1) * 2.5, 0, 1);
    const tiles = suit(id), pose = score(id, beat, burst);
    const hipY = -80 + pose.squat - pose.jump;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    const near = pose.feet[0][1] > pose.feet[1][1] ? 0 : 1;
    for (const k of [1 - near, near]) leg(ctx, tiles, sides[k], pose, hipY, pose.feet[k]);
    ctx.save(); ctx.translate(pose.x, hipY); ctx.rotate(pose.lean);
    // Let the two side vents lag the waist on turns, then flare on jumps.
    for (const s of sides) {
      ctx.save();
      ctx.scale(s, 1); ctx.translate(26, -24);
      ctx.rotate(-.05 - pose.jump * .008 + s * .13 * sin(PI * beat - .8));
      ctx.translate(-26, 24); tiles.vent(ctx);
      ctx.restore();
    }
    tiles.coat(ctx);
    jewelry(ctx, id, sin(PI * beat - .8) - pose.lean);
    ctx.restore();
    for (const k of [1, 0]) arm(ctx, id, tiles, sides[k], pose, hipY, pose.arms[k]);
    const chinX = pose.x + 75 * sin(pose.lean), chinY = hipY - 75 * cos(pose.lean) + 2.5 * sin(tau * beat);
    drawHead(ctx, id, chinX, chinY, 150 + 5 * burst, pose.lean * .38 + pose.nod);
    ctx.restore();
  };
})();
