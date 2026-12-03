/**
 * Procedural Canvas 2D Artwork for "The Blank Grimoire & the Lost Skillbooks" LP.
 * Mirrors the game's zero-image canvas path & gradient aesthetic (src/art.ts & src/ui.ts).
 */
(() => {
  const TAU = Math.PI * 2;

  const STAR_FIELD = Array.from({ length: 64 }, (_, i) => ({
    x: ((i * 173 + 29) % 997) / 997,
    y: ((i * 311 + 53) % 613) / 950,
    r: i % 5 === 0 ? 2.2 : 1.3,
    phase: i * 0.9,
  }));

  const LIGHT_MOTES = Array.from({ length: 22 }, (_, i) => ({
    x: ((i * 137 + 41) % 887) / 887,
    speed: 0.035 + (i % 4) * 0.014,
    phase: i * 0.7,
  }));

  const FLOAT_BOOK_COLORS = ['#e05050', '#50a0ff', '#60c878', '#ffd84a', '#b878ff', '#ff9848'];

  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    return g;
  }

  function rad(ctx, x0, y0, r0, x1, y1, r1, stops) {
    const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    return g;
  }

  function ellipsePath(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  }

  function circlePath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
  }

  function groundShadow(ctx, x, y, rx, ry, alpha = 0.32) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = rad(ctx, 0, 0, 0, 0, 0, rx, [
      [0, `rgba(10,6,4,${alpha})`],
      [0.6, `rgba(10,6,4,${alpha * 0.75})`],
      [1, 'rgba(10,6,4,0)'],
    ]);
    circlePath(ctx, 0, 0, rx);
    ctx.fill();
    ctx.restore();
  }

  function glow(ctx, x, y, r, color, alpha = 0.4) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rad(ctx, x, y, 0, x, y, r, [
      [0, color],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.globalAlpha *= alpha;
    circlePath(ctx, x, y, r);
    ctx.fill();
    ctx.restore();
  }

  function cuteEye(ctx, x, y, rx, ry, closed, color = '#1f3350') {
    if (closed) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(x - rx, y);
      ctx.lineTo(x + rx, y);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = color;
    ellipsePath(ctx, x, y, rx, ry);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    circlePath(ctx, x + rx * 0.35, y - ry * 0.35, Math.max(0.32, rx * 0.38));
    ctx.fill();
  }

  function blush(ctx, x, y, rx, ry) {
    ctx.fillStyle = 'rgba(255,120,140,0.45)';
    ellipsePath(ctx, x, y, rx, ry);
    ctx.fill();
  }

  function arm(ctx, sx, sy, ang, len, thick, sleeve, handColor) {
    const hx = sx + Math.sin(ang) * len;
    const hy = sy + Math.cos(ang) * len;
    ctx.strokeStyle = sleeve;
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = handColor;
    circlePath(ctx, hx, hy, thick * 0.52);
    ctx.fill();
    return { hx, hy };
  }

  function limb(ctx, x0, y0, x1, y1, _len, thick, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function boot(ctx, x, y, color) {
    ctx.fillStyle = color;
    ellipsePath(ctx, x + 1.2, y - 0.8, 3.6, 1.8);
    ctx.fill();
  }

  // ------------------------------------------------------------------ Books & Items

  function drawBook(ctx, x, y, color, size = 22) {
    const s = size / 20;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    glow(ctx, 0, 0, 20, '#ffe080', 0.45);
    ctx.fillStyle = '#f2e8d0';
    ctx.beginPath();
    ctx.roundRect(-8, -9, 17, 19, 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-9, -10, 17, 19, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-9, -10, 3, 19);
    ctx.fillStyle = '#f0d060';
    ctx.beginPath();
    ctx.moveTo(0.5, -5);
    ctx.lineTo(4, -0.5);
    ctx.lineTo(0.5, 4);
    ctx.lineTo(-3, -0.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBlankGrimoire(c, cx, cy, t, scale = 1) {
    const bob = Math.sin(t * 2.1) * 3;
    c.save();
    c.translate(cx, cy + bob);
    c.scale(scale, scale);
    const aura = c.createRadialGradient(0, 0, 2, 0, 0, 44);
    aura.addColorStop(0, 'rgba(255, 244, 196, 0.58)');
    aura.addColorStop(0.55, 'rgba(143, 216, 255, 0.24)');
    aura.addColorStop(1, 'rgba(143, 216, 255, 0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, 44, 0, TAU);
    c.fill();
    c.fillStyle = '#c89a3a';
    c.beginPath();
    c.roundRect(-22, -13, 44, 26, 3);
    c.fill();
    c.fillStyle = '#faf6ee';
    c.fillRect(-19, -11, 18, 22);
    c.fillRect(1, -11, 18, 22);
    c.fillStyle = '#d8cbb8';
    c.fillRect(-1, -11, 2, 22);
    for (let i = 0; i < 4; i++) {
      const py = -14 - ((t * 18 + i * 9) % 26);
      const px = Math.sin(t * 2 + i * 1.7) * 14;
      c.fillStyle = `rgba(255, 240, 170, ${(1 - (-py - 14) / 26).toFixed(2)})`;
      c.fillRect(px - 1, py - 1, 2.5, 2.5);
    }
    c.restore();
  }

  function drawChest(ctx, x, y, kind, open, time) {
    const pal =
      kind === 'legend'
        ? { body: ['#7a3ab0', '#4a1a70'], lid: ['#9a52d0', '#5e2690'], band: '#e8c050', bandD: '#a07820' }
        : kind === 'locked'
          ? { body: ['#7a7a90', '#4a4a5c'], lid: ['#9090a8', '#5a5a70'], band: '#c8ccd8', bandD: '#7a7e8c' }
          : { body: ['#9a6334', '#5e3a1a'], lid: ['#b67a40', '#7a4c22'], band: '#5a3a1a', bandD: '#3a2410' };
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 17, 5, 0.35);
    if (kind === 'legend' && !open) glow(ctx, 0, -12, 30, '#c080ff', 0.35 + Math.sin(time * 3) * 0.12);
    if (open) {
      ctx.fillStyle = lin(ctx, 0, -32, 0, -22, [
        [0, pal.lid[1]],
        [1, '#2a1608'],
      ]);
      ctx.beginPath();
      ctx.roundRect(-13.5, -31, 27, 10, [6, 6, 1, 1]);
      ctx.fill();
    }
    ctx.fillStyle = lin(ctx, 0, -16, 0, 0, [
      [0, pal.body[0]],
      [1, pal.body[1]],
    ]);
    ctx.beginPath();
    ctx.roundRect(-13, -16, 26, 16, 2);
    ctx.fill();
    if (open) {
      ctx.fillStyle = '#1a0e06';
      ellipsePath(ctx, 0, -16, 12, 3);
      ctx.fill();
      glow(ctx, 0, -17, 15, '#ffd860', 0.42);
    } else {
      ctx.fillStyle = lin(ctx, 0, -25, 0, -15, [
        [0, pal.lid[0]],
        [1, pal.lid[1]],
      ]);
      ctx.beginPath();
      ctx.roundRect(-13.6, -24.5, 27.2, 9.5, [7, 7, 1, 1]);
      ctx.fill();
    }
    ctx.fillStyle = pal.band;
    for (const bx of [-10, 7]) {
      ctx.fillRect(bx, open ? -16 : -24.2, 3, open ? 16 : 24.2);
      ctx.fillStyle = pal.bandD;
      ctx.fillRect(bx + 2.2, open ? -16 : -24.2, 0.8, open ? 16 : 24.2);
      ctx.fillStyle = pal.band;
    }
    if (!open) {
      ctx.fillStyle = '#e8c060';
      ctx.beginPath();
      ctx.roundRect(-2.6, -18, 5.2, 6, 1);
      ctx.fill();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Shiori

  function drawShiori(ctx, x, y, time, facing = 1, silent = false) {
    const bob = Math.sin(time * (silent ? 1.2 : 2.6)) * 2;
    const flap = silent ? 0.7 : Math.sin(time * 9) * 0.35;
    ctx.save();
    if (silent) ctx.globalAlpha = 0.5;
    ctx.translate(x, y + bob);
    glow(ctx, 0, 0, 17, '#8fd8ff', 0.4 + Math.sin(time * 3) * 0.08);
    ctx.scale(facing, 1);
    ctx.rotate(Math.sin(time * 1.7) * 0.08);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 3.4, -1);
      ctx.scale(s, 1);
      ctx.rotate(-0.35 + flap);
      ctx.fillStyle = '#fffaf0';
      ctx.strokeStyle = 'rgba(120,150,190,0.7)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(5, -5, 8.5, -3.5);
      ctx.quadraticCurveTo(8, 1.5, 0, 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = '#e86a8a';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.quadraticCurveTo(-3, -13, -5.5 + Math.sin(time * 2.2), -11.5);
    ctx.moveTo(0, -8.5);
    ctx.quadraticCurveTo(-1, -13.5, -2.5 + Math.sin(time * 2.2 + 0.6), -14.5);
    ctx.stroke();

    ctx.fillStyle = lin(ctx, 0, -9, 0, 10, [
      [0, '#e8f8ff'],
      [0.5, '#a8dcf8'],
      [1, '#5aa4dc'],
    ]);
    ctx.strokeStyle = '#2f5f8a';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-4.6, -7.5);
    ctx.quadraticCurveTo(-4.6, -9, -3, -9);
    ctx.lineTo(3, -9);
    ctx.quadraticCurveTo(4.6, -9, 4.6, -7.5);
    ctx.lineTo(4.6, 10);
    ctx.lineTo(0, 6.6);
    ctx.lineTo(-4.6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#f0d060';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-3.2, 4);
    ctx.lineTo(3.2, 4);
    ctx.stroke();
    ctx.fillStyle = '#e86a8a';
    circlePath(ctx, 0, -8, 0.9);
    ctx.fill();

    const closed = silent || time % 3.4 < 0.13;
    cuteEye(ctx, -1.5, -2.6, 0.95, 1.5, closed, '#1f3350');
    cuteEye(ctx, 2.1, -2.6, 0.95, 1.5, closed, '#1f3350');
    blush(ctx, -2.8, -0.2, 0.9, 0.6);
    blush(ctx, 3.3, -0.2, 0.9, 0.6);
    ctx.strokeStyle = '#1f3350';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(-0.5, -0.4);
    ctx.quadraticCurveTo(0.3, 0.5, 1.1, -0.4);
    ctx.stroke();
    ctx.restore();
  }

  // ------------------------------------------------------------------ Weapons & Hunter

  function drawShortSword(ctx, x, y, ang, wtype = 'hero') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // hilt
    ctx.fillStyle = '#5a3818';
    ctx.fillRect(-1.1, -3, 2.2, 5);
    ctx.fillStyle = '#e8c050';
    ctx.fillRect(-3.6, -0.8, 7.2, 1.8);
    // blade
    const len = wtype === 'mythril' ? 17 : 14;
    ctx.fillStyle = lin(ctx, -1.6, 0, 1.6, 0, [
      [0, '#b8c8dc'],
      [0.5, '#ffffff'],
      [1, '#78889e'],
    ]);
    ctx.beginPath();
    ctx.moveTo(-1.5, 1);
    ctx.lineTo(-1.3, len - 3);
    ctx.lineTo(0, len);
    ctx.lineTo(1.3, len - 3);
    ctx.lineTo(1.5, 1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStaff(ctx, x, y, tilt, charge = 0, time = 0) {
    const dx = Math.sin(tilt);
    const dy = -Math.cos(tilt);
    const bx = x - dx * 9;
    const by = y - dy * 9;
    const tx = x + dx * 17;
    const ty = y + dy * 17;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = lin(ctx, bx - dy, by + dx, bx + dy, by - dx, [
      [0, '#f4ecd4'],
      [1, '#8a7858'],
    ]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = '#e8c050';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(
        tx - dy * side * 3.4 + dx * 1.5,
        ty + dx * side * 3.4 + dy * 1.5,
        tx + dx * 4.5 - dy * side * 1,
        ty + dy * 4.5 + dx * side * 1
      );
    }
    ctx.stroke();
    const gx = tx + dx * 3;
    const gy = ty + dy * 3;
    const shine = Math.min(1, charge + 0.45);
    glow(ctx, gx, gy, 8 + shine * 7 + Math.sin(time * 6) * 0.8, '#8fd8ff', 0.4 + shine * 0.45);
    ctx.fillStyle = rad(ctx, gx - 0.8, gy - 0.8, 0.2, gx, gy, 2.6, [
      [0, '#ffffff'],
      [0.45, '#a8e0ff'],
      [1, '#3a6ac8'],
    ]);
    circlePath(ctx, gx, gy, 2.5);
    ctx.fill();
    ctx.restore();
  }

  function drawShield(ctx, x, y, view = 'side', scale = 1) {
    const rx = (view === 'side' ? 3.2 : 6.6) * scale;
    const ry = 8.4 * scale;
    ctx.save();
    ctx.shadowColor = '#ffd860';
    ctx.shadowBlur = 5;
    ctx.fillStyle = lin(ctx, x - rx, y - ry, x + rx, y + ry, [
      [0, '#e8eef6'],
      [1, '#68727e'],
    ]);
    ellipsePath(ctx, x, y, rx, ry);
    ctx.fill();
    ctx.strokeStyle = '#e0b048';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffd860';
    circlePath(ctx, x + (view === 'side' ? 1 : 0), y, 1.8);
    ctx.fill();
    ctx.restore();
  }

  function drawHunter(ctx, x, y, opts) {
    const {
      facing = 1,
      dir = 'side',
      moving = false,
      walk = 0,
      attack = -1,
      time = 0,
      wtype = 'sword',
      auraColor = null,
    } = opts;

    const mv = moving ? 1 : 0;
    const u = mv ? Math.abs(Math.cos(walk)) * -1.2 : Math.sin(time * 2.2) * 0.35;
    const skin = '#f0c29a';
    const skinD = '#d9a47c';
    const shirt = '#dcc189';
    const shirtD = '#a98e5a';
    const pants = '#44507a';
    const pantsD = '#323b5c';
    const bootC = '#3b2416';

    ctx.save();
    ctx.translate(x, y);
    if (auraColor) {
      glow(ctx, 0, -20, 26, auraColor, 0.38 + Math.sin(time * 5) * 0.12);
    }

    if (dir === 'down') {
      const sd = -1;
      const kk = attack >= 0 ? Math.sin((1 - (1 - attack) ** 2) * Math.PI) : 0;
      const flap = Math.sin(time * 9) * 0.6;
      // backpack
      ctx.fillStyle = '#5e3b1d';
      ctx.beginPath();
      ctx.roundRect(-9.5, -29 + u, 19, 14, 3);
      ctx.fill();
      ctx.fillStyle = lin(ctx, 0, -35 + u, 0, -30 + u, [
        [0, '#7f9a6a'],
        [1, '#4e6a42'],
      ]);
      ctx.beginPath();
      ctx.roundRect(-11.5, -35.5 + u, 23, 5.5, 2.7);
      ctx.fill();
      // legs
      for (const s of [-1, 1]) {
        ctx.strokeStyle = pants;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s * 3.4, -13 + u);
        ctx.lineTo(s * 3.4, -1.5);
        ctx.stroke();
        ctx.fillStyle = bootC;
        ellipsePath(ctx, s * 3.4, -0.5, 3.2, 1.8);
        ctx.fill();
      }
      // torso
      ctx.fillStyle = lin(ctx, -7, 0, 7, 0, [
        [0, '#b39459'],
        [0.5, shirt],
        [1, '#b39459'],
      ]);
      ctx.beginPath();
      ctx.roundRect(-7, -28 + u, 14, 15, [4, 4, 2.5, 2.5]);
      ctx.fill();
      // vest
      ctx.fillStyle = '#55391f';
      ctx.fillRect(-7, -28 + u, 4.8, 13.5);
      ctx.fillRect(2.2, -28 + u, 4.8, 13.5);
      // belt
      ctx.fillStyle = '#3b2614';
      ctx.fillRect(-7, -15.5 + u, 14, 2.6);
      ctx.fillStyle = '#e0b24a';
      ctx.fillRect(-1.5, -16 + u, 3, 3.4);
      // scarf
      ctx.fillStyle = '#c8322c';
      ctx.beginPath();
      ctx.moveTo(3, -27 + u);
      ctx.quadraticCurveTo(9, -24 + u + flap, 12, -20 + u + flap * 1.4);
      ctx.lineTo(9.5, -18.5 + u + flap * 1.2);
      ctx.quadraticCurveTo(6, -22 + u, 2, -24 + u);
      ctx.closePath();
      ctx.fill();
      ellipsePath(ctx, 0, -27.2 + u, 7.2, 2.6);
      ctx.fill();
      // other arm
      arm(ctx, 7.2, -26.5 + u, -0.18, 10, 3.5, shirtD, skinD);
      // head
      const hy = -34.5 + u;
      ctx.fillStyle = rad(ctx, 0, hy - 2, 1, 0, hy, 7.5, [
        [0, '#fbdcbc'],
        [0.7, skin],
        [1, skinD],
      ]);
      circlePath(ctx, 0, hy, 6.8);
      ctx.fill();
      const blink = time % 3.7 < 0.12;
      cuteEye(ctx, -2.3, hy - 0.5, 1, 1.35, blink, '#2a1a10');
      cuteEye(ctx, 2.3, hy - 0.5, 1, 1.35, blink, '#2a1a10');
      ctx.fillStyle = 'rgba(230,110,90,0.3)';
      circlePath(ctx, -3.6, hy + 1.8, 1.3);
      circlePath(ctx, 3.6, hy + 1.8, 1.3);
      ctx.fill();
      ctx.strokeStyle = '#a0604a';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-1.2, hy + 3.2);
      ctx.quadraticCurveTo(0, hy + 4, 1.2, hy + 3.2);
      ctx.stroke();
      // hat
      ctx.fillStyle = lin(ctx, 0, hy - 6, 0, hy - 2, [
        [0, '#8a5529'],
        [1, '#5e3818'],
      ]);
      ellipsePath(ctx, 0, hy - 4.2, 11.2, 3.2);
      ctx.fill();
      ctx.fillStyle = lin(ctx, -5, 0, 5, 0, [
        [0, '#6b3f1c'],
        [0.5, '#9a6232'],
        [1, '#7a4822'],
      ]);
      ctx.beginPath();
      ctx.moveTo(-5.6, hy - 5.2);
      ctx.lineTo(-5, hy - 11);
      ctx.quadraticCurveTo(0, hy - 13.6, 5, hy - 11);
      ctx.lineTo(5.6, hy - 5.2);
      ctx.quadraticCurveTo(0, hy - 4.2, -5.6, hy - 5.2);
      ctx.fill();
      ctx.fillStyle = '#2b180b';
      ctx.fillRect(-5.4, hy - 7.3, 10.8, 2.1);

      // weapon hand
      let hx = sd * 8.4;
      let hyHand = -15.5 + u;
      let bladeA = sd * 0.4;
      if (wtype === 'staff') {
        hyHand -= kk * 8;
        drawStaff(ctx, hx, hyHand, sd * 0.08, kk, time);
      } else if (wtype === 'shield') {
        hx = sd * (7.5 - kk * 5);
        hyHand = -18 + u;
      } else {
        if (attack >= 0) {
          const k = 1 - (1 - attack) ** 2;
          hx = sd * (9.5 - k * 6.5);
          hyHand = -39 + u + k * 27;
          bladeA = Math.PI * 0.9 * (1 - k) - 0.1 * k;
        }
        drawShortSword(ctx, hx, hyHand, bladeA, 'mythril');
      }
      ctx.strokeStyle = shirt;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sd * 7.2, -26.5 + u);
      ctx.lineTo(hx, hyHand);
      ctx.stroke();
      ctx.fillStyle = skin;
      circlePath(ctx, hx, hyHand, 1.9);
      ctx.fill();
      if (wtype === 'shield') drawShield(ctx, hx, hyHand + 1, 'front', 1 + kk * 0.1);

      ctx.restore();
      return;
    }

    // Side view (used for combat demo)
    ctx.scale(facing, 1);
    const hipY = -13 + u;
    const legPos = (ph) => ({ fx: Math.sin(ph) * 6.5 * mv, fy: -Math.max(0, Math.cos(ph)) * 3 * mv });
    arm(ctx, -1, -25 + u, mv ? Math.sin(walk) * 0.6 : 0.1, 10, 3.4, shirtD, skinD);
    const lb = legPos(walk + Math.PI);
    limb(ctx, -1, hipY, lb.fx - 1, lb.fy - 1.2, 7, 4.2, pantsD);
    boot(ctx, lb.fx - 1, lb.fy, '#2a190f');

    ctx.fillStyle = lin(ctx, -6, 0, 6, 0, [
      [0, '#b39459'],
      [0.55, shirt],
      [1, '#ecd7a6'],
    ]);
    ctx.beginPath();
    ctx.roundRect(-6, -28 + u, 12, 15, [4, 4, 2.5, 2.5]);
    ctx.fill();
    ctx.fillStyle = lin(ctx, -6, 0, 1, 0, [
      [0, '#55391f'],
      [1, '#7a5532'],
    ]);
    ctx.beginPath();
    ctx.roundRect(-6, -28 + u, 7, 14, [4, 1, 1, 2.5]);
    ctx.fill();

    // backpack
    ctx.fillStyle = '#7a4f28';
    ctx.beginPath();
    ctx.roundRect(-13, -29 + u, 8.5, 15, 3);
    ctx.fill();
    ctx.fillStyle = '#628050';
    ctx.beginPath();
    ctx.roundRect(-14.5, -34.5 + u, 11, 5, 2.5);
    ctx.fill();

    const lf = legPos(walk);
    limb(ctx, 1, hipY, lf.fx + 1, lf.fy - 1.2, 7, 4.4, pants);
    boot(ctx, lf.fx + 1, lf.fy, bootC);

    // scarf
    const flap = Math.sin(time * 9) * (0.8 + mv * 1.2);
    const tail = 9 + mv * 5;
    ctx.fillStyle = '#c8322c';
    ctx.beginPath();
    ctx.moveTo(-3, -28.5 + u);
    ctx.quadraticCurveTo(-tail * 0.5, -29 + u + flap, -tail, -26.5 + u + flap * 1.6);
    ctx.lineTo(-tail + 1.5, -24.5 + u + flap * 1.4);
    ctx.quadraticCurveTo(-tail * 0.45, -26 + u + flap * 0.6, -2.5, -25.5 + u);
    ctx.closePath();
    ctx.fill();
    ellipsePath(ctx, 0.5, -27.2 + u, 6, 2.4);
    ctx.fill();

    // head
    const hx = 1.6;
    const hy = -34.5 + u;
    ctx.fillStyle = skinD;
    ctx.fillRect(-0.5, -30.5 + u, 3.4, 3.5);
    ctx.fillStyle = rad(ctx, hx + 2.5, hy - 2.5, 0.5, hx, hy, 7.2, [
      [0, '#fbdcbc'],
      [0.7, skin],
      [1, skinD],
    ]);
    circlePath(ctx, hx, hy, 6.8);
    ctx.fill();
    ctx.fillStyle = skin;
    ellipsePath(ctx, hx + 6.6, hy + 0.9, 1.5, 1.3);
    ctx.fill();
    ctx.fillStyle = '#4a2a12';
    ctx.beginPath();
    ctx.arc(hx, hy, 6.9, Math.PI * 0.55, Math.PI * 1.25);
    ctx.lineTo(hx - 1, hy - 1);
    ctx.closePath();
    ctx.fill();
    cuteEye(ctx, hx + 4.3, hy - 0.5, 1, 1.4, time % 3.7 < 0.12, '#2a1a10');

    // hat
    ctx.fillStyle = '#744620';
    ellipsePath(ctx, hx + 0.8, hy - 4.2, 11.2, 2.6, -0.04);
    ctx.fill();
    ctx.fillStyle = '#8e572a';
    ctx.beginPath();
    ctx.moveTo(hx - 5.2, hy - 4.6);
    ctx.lineTo(hx - 4.4, hy - 10);
    ctx.quadraticCurveTo(hx + 0.6, hy - 12.8, hx + 5.8, hy - 10.4);
    ctx.lineTo(hx + 6.6, hy - 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b180b';
    ctx.fillRect(hx - 4.9, hy - 7.1, 11.1, 2);

    // weapon hand
    if (wtype === 'staff') {
      const k = attack >= 0 ? 1 - (1 - attack) ** 2 : 0;
      const a = attack >= 0 ? 0.3 + Math.sin(k * Math.PI) * 0.9 : mv ? 0.25 - Math.sin(walk) * 0.25 : 0.25;
      const hand = arm(ctx, 1.5, -25 + u, a, 10.5, 3.7, shirt, skin);
      const tilt = attack >= 0 ? 0.12 + Math.sin(k * Math.PI) * 1.1 : 0.12;
      drawStaff(ctx, hand.hx, hand.hy, tilt, attack >= 0 ? 1 - attack : 0.3, time);
    } else if (wtype === 'shield') {
      const k = attack >= 0 ? 1 - (1 - attack) ** 2 : 0;
      const a = 0.7 + (attack >= 0 ? Math.sin(k * Math.PI) * 0.8 : mv ? -Math.sin(walk) * 0.15 : 0);
      const hand = arm(ctx, 1.5, -25 + u, a, 10.5, 3.7, shirt, skin);
      drawShield(ctx, hand.hx + 1.5, hand.hy - 1, 'side', 1);
    } else {
      let a;
      if (attack >= 0) {
        const k = 1 - (1 - attack) ** 2;
        a = -2.3 + k * 3.4;
      } else {
        a = mv ? -Math.sin(walk) * 0.6 : 0.18;
      }
      const hand = arm(ctx, 1.5, -25 + u, a, 10.5, 3.7, shirt, skin);
      drawShortSword(ctx, hand.hx, hand.hy, a + 1.35, 'mythril');
      if (attack >= 0 && attack < 0.72) {
        ctx.strokeStyle = `rgba(255,244,200,${(0.65 * (1 - attack)).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(1.5, -25 + u, 22, -Math.PI / 2 - 0.9, -Math.PI / 2 + (-2.3 + (1 - (1 - attack) ** 2) * 3.4) * 0.9 + 1.2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ------------------------------------------------------------------ Monsters & Villains

  function drawSlime(ctx, x, y, t) {
    const hop = Math.max(0, Math.sin(t * 4.5));
    const sq = Math.sin(t * 4.5) * 0.12;
    const w = 13 * (1 + sq);
    const h = 15 * (1 - sq);
    const lift = hop * 6;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 14 - lift * 0.4, 4.5 - lift * 0.12);
    ctx.translate(0, -lift);
    ctx.fillStyle = rad(ctx, -2, -h * 0.6, 1, 0, -h * 0.4, w * 1.1, [
      [0, '#9cf07a'],
      [0.55, '#52b84a'],
      [1, '#2b7a2a'],
    ]);
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.bezierCurveTo(-w * 1.05, -h * 0.7, -w * 0.4, -h, 0, -h);
    ctx.bezierCurveTo(w * 0.4, -h, w * 1.05, -h * 0.7, w, 0);
    ctx.quadraticCurveTo(0, 2, -w, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ellipsePath(ctx, -w * 0.35, -h * 0.65, 2.5, 1.3, -0.5);
    ctx.fill();
    const blink = t % 3.2 < 0.12;
    cuteEye(ctx, -2.5, -h * 0.46, 1.2, 1.8, blink, '#133015');
    cuteEye(ctx, 4.5, -h * 0.46, 1.2, 1.8, blink, '#133015');
    blush(ctx, -5, -h * 0.25, 1.5, 0.8);
    blush(ctx, 6.5, -h * 0.25, 1.5, 0.8);
    ctx.restore();
  }

  function drawBat(ctx, x, y, t) {
    const hv = Math.sin(t * 3.5) * 3;
    const flap = Math.sin(t * 14);
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 10, 3.2, 0.25);
    ctx.translate(0, -14 + hv);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.fillStyle = s === 1 ? '#6a4c94' : '#4a326c';
      ctx.beginPath();
      ctx.moveTo(3, -1);
      ctx.quadraticCurveTo(9, -5 - flap * 9, 17, -2 - flap * 10);
      ctx.quadraticCurveTo(13, 3, 9, 4);
      ctx.quadraticCurveTo(5, 2, 2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = rad(ctx, 0, -2, 1, 0, 0, 9, [
      [0, '#8d6cb8'],
      [1, '#4a326c'],
    ]);
    ellipsePath(ctx, 0, 0, 6.5, 6);
    ctx.fill();
    // ears
    ctx.fillStyle = '#5a3c82';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 2, -4);
      ctx.lineTo(s * 5.5, -11);
      ctx.lineTo(s * 6, -3);
      ctx.closePath();
      ctx.fill();
    }
    cuteEye(ctx, -2.2, -0.5, 1.1, 1.4, false, '#ffdf5e');
    cuteEye(ctx, 2.2, -0.5, 1.1, 1.4, false, '#ffdf5e');
    ctx.restore();
  }

  function drawGoblin(ctx, x, y, t) {
    const bob = Math.sin(t * 3.5) * 0.6;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 11, 4);
    // legs
    limb(ctx, -3, -10 + bob, -3.5, -1, 5, 3.4, '#4d8038');
    limb(ctx, 3, -10 + bob, 3.5, -1, 5, 3.4, '#4d8038');
    // body
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.roundRect(-6, -21 + bob, 12, 12, 3);
    ctx.fill();
    // fang necklace
    ctx.fillStyle = '#f2e8d0';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 2 - 0.7, -19 + bob);
      ctx.lineTo(i * 2, -16.5 + bob);
      ctx.lineTo(i * 2 + 0.7, -19 + bob);
      ctx.fill();
    }
    // head
    const hy = -27 + bob;
    ctx.fillStyle = '#71ad55';
    ellipsePath(ctx, 0, hy, 6.8, 5.8);
    ctx.fill();
    // pointy ears
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 5.5, hy - 1);
      ctx.lineTo(s * 12, hy - 4);
      ctx.lineTo(s * 6, hy + 2.5);
      ctx.closePath();
      ctx.fill();
    }
    // red bandana
    ctx.fillStyle = '#c8322c';
    ctx.beginPath();
    ctx.roundRect(-7, hy - 5.5, 14, 3.5, 1.5);
    ctx.fill();
    // eyes
    ctx.fillStyle = '#ffe050';
    circlePath(ctx, -2.3, hy, 1.3);
    circlePath(ctx, 2.3, hy, 1.3);
    ctx.fill();
    // club
    const swing = Math.sin(t * 4) * 0.15;
    ctx.save();
    ctx.translate(8, -16 + bob);
    ctx.rotate(-0.4 + swing);
    ctx.fillStyle = '#6e4521';
    ctx.beginPath();
    ctx.roundRect(-1.5, -14, 3.4, 15, 1.5);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawSkeleton(ctx, x, y, t) {
    const bob = Math.sin(t * 3) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 11, 4);
    ctx.strokeStyle = '#e8e4d0';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    // legs
    ctx.beginPath();
    ctx.moveTo(-3, -11 + bob);
    ctx.lineTo(-3, -1);
    ctx.moveTo(3, -11 + bob);
    ctx.lineTo(3, -1);
    ctx.stroke();
    // ribcage
    ctx.fillStyle = '#d8d2bc';
    ctx.beginPath();
    ctx.roundRect(-5, -22 + bob, 10, 11, 2);
    ctx.fill();
    ctx.fillStyle = '#241c2c';
    for (let ry = -20; ry <= -14; ry += 3) {
      ctx.fillRect(-3.5, ry + bob, 7, 1.3);
    }
    // red scarf
    ctx.fillStyle = '#a83440';
    ctx.fillRect(-5.5, -23 + bob, 11, 2.5);
    // skull
    const hy = -28.5 + bob;
    ctx.fillStyle = '#f2eedc';
    circlePath(ctx, 0, hy, 6.2);
    ctx.fill();
    ctx.fillRect(-3.5, hy + 2.5, 7, 4);
    // iron helmet + horns
    ctx.fillStyle = '#6c7484';
    ctx.beginPath();
    ctx.arc(0, hy - 1, 6.6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#d8ccb0';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 5.5, hy - 3);
      ctx.quadraticCurveTo(s * 10, hy - 6, s * 8.5, hy - 10);
      ctx.quadraticCurveTo(s * 7, hy - 6, s * 4.5, hy - 5);
      ctx.fill();
    }
    // glowing eyes
    ctx.fillStyle = '#181020';
    circlePath(ctx, -2.2, hy, 1.5);
    circlePath(ctx, 2.2, hy, 1.5);
    ctx.fill();
    ctx.fillStyle = '#60d8ff';
    circlePath(ctx, -2.2, hy, 0.7);
    circlePath(ctx, 2.2, hy, 0.7);
    ctx.fill();
    // sword
    drawShortSword(ctx, 8, -16 + bob, -0.5 + Math.sin(t * 3) * 0.1);
    ctx.restore();
  }

  function drawGhost(ctx, x, y, t) {
    const hv = Math.sin(t * 2.8) * 3;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 10, 3.2, 0.18);
    ctx.translate(0, -hv);
    glow(ctx, 0, -16, 22, '#8aa0ff', 0.35);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = rad(ctx, 0, -22, 1, 0, -16, 18, [
      [0, 'rgba(250,252,255,0.98)'],
      [0.6, 'rgba(205,215,255,0.85)'],
      [1, 'rgba(130,150,240,0.28)'],
    ]);
    ctx.beginPath();
    ctx.moveTo(8.5, -16);
    ctx.bezierCurveTo(9, -30, -9, -30, -8.5, -16);
    const wv = (k) => Math.sin(t * 6 + k) * 2;
    ctx.lineTo(-9, -3 + wv(0));
    ctx.quadraticCurveTo(-4.5, -6 + wv(1), 0, -2 + wv(2));
    ctx.quadraticCurveTo(4.5, -6 + wv(3), 9, -3 + wv(4));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    const blink = t % 3.4 < 0.12;
    cuteEye(ctx, -2.5, -18, 1.1, 1.6, blink, '#222a48');
    cuteEye(ctx, 2.5, -18, 1.1, 1.6, blink, '#222a48');
    blush(ctx, -4.6, -15.5, 1.2, 0.7);
    blush(ctx, 4.6, -15.5, 1.2, 0.7);
    ctx.restore();
  }

  function drawGolem(ctx, x, y, t) {
    const bob = Math.sin(t * 2.2) * 0.6;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 18, 5.5, 0.4);
    // legs
    ctx.fillStyle = '#5a5862';
    ctx.fillRect(-9, -12 + bob, 6, 12);
    ctx.fillRect(3, -12 + bob, 6, 12);
    // bulky stone torso
    ctx.fillStyle = lin(ctx, -14, -36 + bob, 14, -10 + bob, [
      [0, '#b4b2b8'],
      [0.5, '#8a8890'],
      [1, '#55535c'],
    ]);
    ctx.beginPath();
    ctx.roundRect(-13, -34 + bob, 26, 24, 5);
    ctx.fill();
    // arms
    ctx.fillStyle = '#787680';
    ctx.beginPath();
    ctx.roundRect(-19, -32 + bob, 6, 19, 3);
    ctx.roundRect(13, -32 + bob, 6, 19, 3);
    ctx.fill();
    // glowing shoulder crystals
    glow(ctx, -11, -35 + bob, 10, '#ff9a40', 0.45 + Math.sin(t * 4) * 0.15);
    glow(ctx, 11, -35 + bob, 10, '#ff9a40', 0.45 + Math.sin(t * 4) * 0.15);
    ctx.fillStyle = '#ffecb8';
    for (const sx of [-11, 11]) {
      ctx.beginPath();
      ctx.moveTo(sx, -42 + bob);
      ctx.lineTo(sx + 3.5, -33 + bob);
      ctx.lineTo(sx - 3.5, -33 + bob);
      ctx.closePath();
      ctx.fill();
    }
    // visor face
    ctx.fillStyle = '#242228';
    ctx.fillRect(-7, -29 + bob, 14, 4);
    ctx.fillStyle = '#ff9840';
    ctx.fillRect(-4.5, -28 + bob, 3, 2);
    ctx.fillRect(1.5, -28 + bob, 3, 2);
    ctx.restore();
  }

  function drawCultist(ctx, x, y, t, look = 'base') {
    const palette =
      look === 'pope'
        ? ['#1e102e', '#4c2678', '#ffd860', '#f0c8a0', '#e0a0ff']
        : look === 'officer'
          ? ['#321422', '#702844', '#e08090', '#2a1820', '#ff7a8a']
          : ['#261838', '#52347a', '#b088e0', '#1c1228', '#c8a0ff'];
    const [dark, light, trim, mask, eye] = palette;
    const bob = Math.sin(t * 2.4) * 0.5;
    ctx.save();
    ctx.translate(x, y);
    groundShadow(ctx, 0, 0, 11, 4);
    if (look === 'pope') {
      glow(ctx, 0, -20 + bob, 28, '#c080ff', 0.35 + Math.sin(t * 3) * 0.1);
      ctx.strokeStyle = 'rgba(255,230,160,0.85)';
      ctx.lineWidth = 1.2;
      ellipsePath(ctx, 0, -33 + bob, 11, 11);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = t * 1.1 + (i / 6) * TAU;
        ctx.save();
        ctx.translate(Math.cos(a) * 18, -19 + bob + Math.sin(a) * 5);
        ctx.fillStyle = ['#c0402a', '#3a6ac8', '#c8a040', '#58a848', '#8a50e0', '#3ab0d0'][i];
        ctx.fillRect(-2.5, -3, 5, 6);
        ctx.restore();
      }
    }
    ctx.fillStyle = lin(ctx, -9, 0, 9, 0, [
      [0, dark],
      [0.5, light],
      [1, dark],
    ]);
    ctx.beginPath();
    ctx.moveTo(-5.5, -25 + bob);
    ctx.quadraticCurveTo(-8.5, -14 + bob, -8.8, -2.5);
    ctx.lineTo(8.8, -2.5);
    ctx.quadraticCurveTo(8.5, -14 + bob, 5.5, -25 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // hood
    ctx.fillStyle = dark;
    circlePath(ctx, 0, -30 + bob, 6.8);
    ctx.fill();
    ctx.fillStyle = mask;
    ellipsePath(ctx, 0, -29 + bob, 4.4, 4);
    ctx.fill();
    ctx.fillStyle = eye;
    circlePath(ctx, -1.8, -29.5 + bob, 1);
    circlePath(ctx, 1.8, -29.5 + bob, 1);
    ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------------ Night Backdrop

  function drawNightBackdrop(ctx, w, h, t, withBooks = true) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a0718');
    sky.addColorStop(0.5, '#191334');
    sky.addColorStop(0.82, '#2d1e42');
    sky.addColorStop(1, '#432846');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    for (const s of STAR_FIELD) {
      const a = 0.28 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
      ctx.fillStyle = `rgba(255, 248, 220, ${a.toFixed(2)})`;
      ctx.fillRect(Math.floor(s.x * w), Math.floor(s.y * h), s.r, s.r);
    }

    const mx = w * 0.84;
    const my = h * 0.18;
    const moonGlow = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
    moonGlow.addColorStop(0, 'rgba(255, 236, 176, 0.36)');
    moonGlow.addColorStop(1, 'rgba(255, 236, 176, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, 130, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff0c4';
    ctx.beginPath();
    ctx.arc(mx, my, 24, 0, TAU);
    ctx.fill();

    const groundY = h * 0.81;
    ctx.fillStyle = '#151026';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, groundY - 12);
    ctx.quadraticCurveTo(w * 0.25, groundY - 52, w * 0.52, groundY - 14);
    ctx.quadraticCurveTo(w * 0.78, groundY + 14, w, groundY - 28);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    const huts = [
      [w * 0.06, groundY - 22, 48, 26],
      [w * 0.12, groundY - 32, 40, 36],
      [w * 0.78, groundY - 28, 44, 32],
      [w * 0.85, groundY - 38, 54, 42],
    ];
    for (const [hx, hy, hw, hh] of huts) {
      ctx.fillStyle = '#1b142d';
      ctx.fillRect(hx, hy, hw, hh);
      ctx.beginPath();
      ctx.moveTo(hx - 4, hy);
      ctx.lineTo(hx + hw / 2, hy - 14);
      ctx.lineTo(hx + hw + 4, hy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 210, 110, 0.78)';
      ctx.fillRect(hx + hw * 0.28, hy + 8, 6, 7);
      if (hw > 42) ctx.fillRect(hx + hw * 0.62, hy + 8, 6, 7);
    }

    const grass = ctx.createLinearGradient(0, groundY, 0, h);
    grass.addColorStop(0, '#1e2c26');
    grass.addColorStop(1, '#0b0910');
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, groundY + 14);
    ctx.quadraticCurveTo(w * 0.5, groundY - 18, w, groundY + 16);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    if (withBooks) {
      FLOAT_BOOK_COLORS.forEach((col, idx) => {
        const left = idx % 2 === 0;
        const bx = left ? w * (0.08 + idx * 0.05) : w * (0.92 - (idx - 1) * 0.05);
        const by = h * (0.24 + (idx % 3) * 0.18) + Math.sin(t * 1.4 + idx * 1.3) * 10;
        drawBook(ctx, bx, by, col, w < 640 ? 18 : 24);
      });
    }

    for (const m of LIGHT_MOTES) {
      const prog = (t * m.speed + m.phase) % 1;
      const px = m.x * w + Math.sin(t * 1.5 + m.phase) * 14;
      const py = h * (0.92 - prog * 0.78);
      const alpha = Math.sin(prog * Math.PI) * 0.65;
      ctx.fillStyle = `rgba(255, 232, 160, ${alpha.toFixed(2)})`;
      ctx.fillRect(px, py, 2.5, 2.5);
    }
  }

  window.SkillbookArt = {
    drawNightBackdrop,
    drawBlankGrimoire,
    drawShiori,
    drawHunter,
    drawBook,
    drawChest,
    drawSlime,
    drawBat,
    drawGoblin,
    drawSkeleton,
    drawGhost,
    drawGolem,
    drawCultist,
    glow,
    circlePath,
  };
})();
