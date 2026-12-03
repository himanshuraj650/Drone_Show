/* Drone show portrait: everything is drawn on one <canvas>, no libraries, all local. */
(function () {
"use strict";
var cv = document.getElementById("c"), ctx = cv.getContext("2d");
var W = 0, H = 0, DPR = 1, skyC = null, A = null, DR = [], LAY = null;
var NAME = "", startMs = performance.now(), soundOn = false, LOOP = 27;
var Q = new URLSearchParams(location.search);

// ---------- small helpers ----------
function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function sm(x) { x = cl(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); } // smootherstep
function mix(a, b, t) { return a + (b - a) * t; }
function pct(arr, p) { if (!arr.length) return 0; var s = Float32Array.from(arr).sort(); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function hs(r, g, b) { var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
  if (d) { if (mx === r) h = ((g - b) / d + 6) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; }
  return [h, mx ? d / mx : 0]; }
function rgb(c) { return "rgb(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + ")"; }

// ---------- single-stroke drone font (4x6 boxes, y down) ----------
var O_ = [[1,0],[3,0],[4,1],[4,5],[3,6],[1,6],[0,5],[0,1],[1,0]], P_ = [[0,6],[0,0],[3,0],[4,1],[4,2],[3,3],[0,3]];
var F = {
 A:[[[0,6],[2,0],[4,6]],[[.7,4],[3.3,4]]], B:[[[0,6],[0,0],[3,0],[4,1],[4,2],[3,3],[0,3]],[[3,3],[4,4],[4,5],[3,6],[0,6]]],
 C:[[[4,1],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5]]], D:[[[0,0],[0,6],[2.5,6],[4,4.5],[4,1.5],[2.5,0],[0,0]]],
 E:[[[4,0],[0,0],[0,6],[4,6]],[[0,3],[3,3]]], F:[[[4,0],[0,0],[0,6]],[[0,3],[3,3]]],
 G:[[[4,1],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5],[4,3.5],[2.5,3.5]]], H:[[[0,0],[0,6]],[[4,0],[4,6]],[[0,3],[4,3]]],
 I:[[[1,0],[3,0]],[[2,0],[2,6]],[[1,6],[3,6]]], J:[[[4,0],[4,5],[3,6],[1,6],[0,5]]],
 K:[[[0,0],[0,6]],[[4,0],[0,3.5]],[[1.3,2.6],[4,6]]], L:[[[0,0],[0,6],[4,6]]], M:[[[0,6],[0,0],[2,3],[4,0],[4,6]]],
 N:[[[0,6],[0,0],[4,6],[4,0]]], O:[O_], P:[P_], Q:[O_,[[2.5,4.5],[4,6]]], R:[P_,[[2,3],[4,6]]],
 S:[[[4,1],[3,0],[1,0],[0,1],[0,2],[1,3],[3,3],[4,4],[4,5],[3,6],[1,6],[0,5]]], T:[[[0,0],[4,0]],[[2,0],[2,6]]],
 U:[[[0,0],[0,5],[1,6],[3,6],[4,5],[4,0]]], V:[[[0,0],[2,6],[4,0]]], W:[[[0,0],[1,6],[2,3],[3,6],[4,0]]],
 X:[[[0,0],[4,6]],[[4,0],[0,6]]], Y:[[[0,0],[2,3],[4,0]],[[2,3],[2,6]]], Z:[[[0,0],[4,0],[0,6],[4,6]]],
 "-":[[[1,3],[3,3]]], "!":[[[2,0],[2,4.2]],[[2,6],[2,6]]], ".":[[[2,6],[2,6]]]
};

// ---------- scene: sky + skyline (skyline pre-rendered once) ----------
function drawSky(g) {
  var gr = g.createLinearGradient(0, 0, 0, H * 0.965);
  gr.addColorStop(0, "#010207"); gr.addColorStop(1, "#0a0b1a");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function buildSky() {
  skyC = document.createElement("canvas"); skyC.width = W * DPR; skyC.height = H * DPR;
  var g = skyC.getContext("2d"); g.scale(DPR, DPR);
  var base = H * 0.965, k = cl(W / 1100, 0.45, 1), x = 0;
  var gr = g.createLinearGradient(0, H * 0.8, 0, base); // faint city glow behind buildings
  gr.addColorStop(0, "rgba(70,35,90,0)"); gr.addColorStop(1, "rgba(90,45,80,0.45)");
  g.fillStyle = gr; g.fillRect(0, H * 0.8, W, base - H * 0.8);
  while (x < W) {
    var bw = (18 + Math.random() * 55) * k, bh = H * (0.03 + Math.random() * Math.random() * (W > H ? 0.10 : 0.07));
    g.fillStyle = "#030306"; g.fillRect(x, base - bh, bw, bh + 1);
    if (Math.random() < 0.12) g.fillRect(x + bw / 2 - 1, base - bh - H * 0.025, 2, H * 0.025);
    for (var wy = base - bh + 4; wy < base - 4; wy += 7) for (var wx = x + 3; wx < x + bw - 4; wx += 6)
      if (Math.random() < 0.06) { g.fillStyle = "rgba(255," + (190 + Math.random() * 50 | 0) + ",120," + (0.25 + Math.random() * 0.35) + ")"; g.fillRect(wx, wy, 2, 2); }
    x += bw;
  }
  g.fillStyle = "#030306"; g.fillRect(0, base, W, H - base);
}

// ---------- reading the photo ----------
function analyze(img) {
  var w = 360, h = Math.max(8, Math.round(img.naturalHeight * w / img.naturalWidth)), n = w * h, i, x, y;
  var c = document.createElement("canvas"); c.width = w; c.height = h;
  var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  var d = g.getImageData(0, 0, w, h).data;
  function d3(a, b) { var r = a[0] - b[0], gg = a[1] - b[1], bb = a[2] - b[2]; return Math.sqrt(r * r + gg * gg + bb * bb); }
  // a) learn background colours from top rows and side columns (k-means, k=4)
  var S = [];
  function addS(p) { S.push([d[p * 4], d[p * 4 + 1], d[p * 4 + 2]]); }
  for (y = 0; y < 3; y++) for (x = 0; x < w; x++) addS(y * w + x);
  var uh = Math.floor(h * 0.62);
  for (y = 0; y < uh; y++) for (x = 0; x < 3; x++) { addS(y * w + x); addS(y * w + w - 1 - x); }
  var C = [], cnt = [0, 0, 0, 0], it, k;
  for (k = 0; k < 4; k++) C.push(S[Math.floor((k + 0.5) * S.length / 4)].slice());
  for (it = 0; it < 10; it++) {
    var sum = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
    S.forEach(function (s) { var b = 0, bd = 1e9; C.forEach(function (cc, kk) { var q = d3(cc, s); if (q < bd) { bd = q; b = kk; } });
      sum[b][0] += s[0]; sum[b][1] += s[1]; sum[b][2] += s[2]; sum[b][3]++; });
    sum.forEach(function (m, kk) { cnt[kk] = m[3]; if (m[3]) C[kk] = [m[0] / m[3], m[1] / m[3], m[2] / m[3]]; });
  }
  C = C.filter(function (cc, kk) { return cnt[kk] >= S.length * 0.1; });
  if (!C.length) C = [[0, 0, 0]];
  function bgd(rgbv) { var m = 1e9; for (var kk = 0; kk < C.length; kk++) m = Math.min(m, d3(C[kk], rgbv)); return m; }
  var sd = S.map(bgd), tol = cl(pct(sd, 0.85) * 1.6 + 16, 24, 72);
  var bgD = new Float32Array(n);
  for (i = 0; i < n; i++) bgD[i] = bgd([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  // flood-fill background from the borders, never entering the protected oval
  function flood(ov) {
    var bg = new Uint8Array(n), q = new Int32Array(n), qh = 0, qt = 0;
    function ok(px, py) { var p = py * w + px; if (bg[p]) return false; var a = (px - ov.cx) / ov.rx, b = (py - ov.cy) / ov.ry; if (a * a + b * b < 1) return false; return d[p * 4 + 3] < 128 || bgD[p] < tol; }
    function push(px, py) { if (ok(px, py)) { var p = py * w + px; bg[p] = 1; q[qt++] = p; } }
    for (x = 0; x < w; x++) { push(x, 0); push(x, h - 1); } for (y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (qh < qt) { var p = q[qh++], px = p % w, py = (p / w) | 0; if (px > 0) push(px - 1, py); if (px < w - 1) push(px + 1, py); if (py > 0) push(px, py - 1); if (py < h - 1) push(px, py + 1); }
    return bg;
  }
  function comps(m, minS) { // connected pieces (4-neighbour)
    var seen = new Uint8Array(n), out = [];
    for (var s = 0; s < n; s++) if (m[s] && !seen[s]) {
      var pix = [s], qh = 0; seen[s] = 1;
      while (qh < pix.length) { var p = pix[qh++], px = p % w, py = (p / w) | 0, o;
        if (px > 0 && m[o = p - 1] && !seen[o]) { seen[o] = 1; pix.push(o); }
        if (px < w - 1 && m[o = p + 1] && !seen[o]) { seen[o] = 1; pix.push(o); }
        if (py > 0 && m[o = p - w] && !seen[o]) { seen[o] = 1; pix.push(o); }
        if (py < h - 1 && m[o = p + w] && !seen[o]) { seen[o] = 1; pix.push(o); } }
      if (pix.length >= minS) out.push(pix);
    }
    return out;
  }
  function subjectFrom(bg) {
    var m = new Uint8Array(n); for (i = 0; i < n; i++) m[i] = (bg[i] || d[i * 4 + 3] < 128) ? 0 : 1;
    var cs = comps(m, 1), best = null; cs.forEach(function (p) { if (!best || p.length > best.length) best = p; });
    var r = new Uint8Array(n); if (best) best.forEach(function (p) { r[p] = 1; }); return r;
  }
  // b) face finding by skin colour (YCbCr) or brightness for black-and-white photos
  function findFace(sb) {
    var Ys = new Float32Array(n), cntS = 0, mc = 0, top = h, bot = 0;
    for (i = 0; i < n; i++) if (sb[i]) { var r = d[i*4], gg = d[i*4+1], b = d[i*4+2]; Ys[i] = 0.299*r + 0.587*gg + 0.114*b; mc += Math.max(r, gg, b) - Math.min(r, gg, b); cntS++; var yy = (i / w) | 0; if (yy < top) top = yy; if (yy > bot) bot = yy; }
    mc /= Math.max(1, cntS);
    var m = new Uint8Array(n), arr = [];
    if (mc < 16) {
      var lim = top + (bot - top) * 0.7;
      for (i = 0; i < n; i++) if (sb[i] && i / w < lim) arr.push(Ys[i]);
      var th = pct(arr, 0.62); for (i = 0; i < n; i++) if (sb[i] && i / w < lim && Ys[i] > th) m[i] = 1;
    } else {
      var sk = new Uint8Array(n);
      for (i = 0; i < n; i++) if (sb[i]) { var r2 = d[i*4], g2 = d[i*4+1], b2 = d[i*4+2], Y = Ys[i], Cb = 128 - 0.1687*r2 - 0.3313*g2 + 0.5*b2, Cr = 128 + 0.5*r2 - 0.4187*g2 - 0.0813*b2;
        if (Y > 30 && Cr > 136 && Cr < 178 && Cb > 80 && Cb < 132 && r2 > b2) { sk[i] = 1; arr.push(Y); } }
      var t90 = pct(arr, 0.9); for (i = 0; i < n; i++) if (sk[i] && Ys[i] > 0.55 * t90) m[i] = 1;
    }
    var best = null, bs = 0;
    comps(m, Math.max(30, n * 0.0004)).forEach(function (pix) {
      var x0 = w, x1 = 0, y0 = h, y1 = 0; pix.forEach(function (p) { var px = p % w, py = (p / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; });
      var bw = x1 - x0 + 1, bh = y1 - y0 + 1, area = pix.length, asp = bh / bw, fill = area / (bw * bh);
      var s = Math.sqrt(area) * ((asp >= 0.7 && asp <= 3) ? 1 : 0.35) * (fill > 0.4 ? 1 : fill > 0.25 ? 0.6 : 0.3);
      if (x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1) s *= 0.12;
      if (area > n * 0.25) s *= 0.1;
      s *= 1 - 0.6 * Math.min(1, Math.abs((x0 + x1) / 2 / w - 0.5) * 1.2);
      s *= 1 - 0.7 * cl((y0 - top) / Math.max(1, bot - top), 0, 1);
      if (s > bs) { bs = s; best = { pix: pix, x0: x0, y0: y0, y1: y1, bh: bh }; }
    });
    if (!best) { var fw0 = w * 0.3; return { cx: w * 0.5, cy: h * 0.4, fw: fw0, fh: fw0 * 1.32, rx: fw0 / 2 * 1.06, ry: fw0 * 1.32 / 2 * 1.06 }; }
    // size the face from the top 45% of the blob's rows (before neck / shoulders)
    var rows = {}, lim2 = best.y0 + best.bh * 0.45;
    best.pix.forEach(function (p) { var px = p % w, py = (p / w) | 0; if (py > lim2) return; var r = rows[py] || (rows[py] = [px, px]); if (px < r[0]) r[0] = px; if (px > r[1]) r[1] = px; });
    var ws = [], cxs = 0, nr = 0; for (var ky in rows) { ws.push(rows[ky][1] - rows[ky][0] + 1); cxs += (rows[ky][0] + rows[ky][1]) / 2; nr++; }
    var fw = pct(ws, 0.7), fh = fw * 1.32, ftop = best.y0 - 0.08 * fw;
    return { cx: cxs / nr, cy: ftop + fh / 2, fw: fw, fh: fh, rx: fw / 2 * 1.06, ry: fh / 2 * 1.06 };
  }
  // separate the subject; if the background leaks into hair/clothes, retry with a tighter tolerance
  var tol0 = tol, subj, face, tot = 0;
  for (var ts = [1, 0.75, 0.55, 0.4, 0.3, 0.2], ti = 0; ti < ts.length; ti++) {
    tol = tol0 * ts[ti];
    subj = subjectFrom(flood({ cx: w * 0.5, cy: h * 0.42, rx: w * 0.13, ry: h * 0.18 }));
    face = findFace(subj);
    subj = subjectFrom(flood({ cx: face.cx, cy: face.cy, rx: face.rx * 1.2, ry: face.ry * 1.2 }));
    tot = 0; for (i = 0; i < n; i++) tot += subj[i];
    if (tot >= n * 0.05 && tot <= n * 0.92) break;
  }
  if (tot < n * 0.05 || tot > n * 0.92) { // cannot separate: soft head-and-shoulders oval around the face
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var a = (x - face.cx) / (face.fw * 1.7), b = (y - (face.cy + face.fh * 0.7)) / (face.fh * 1.9); subj[y * w + x] = a * a + b * b < 1 ? 1 : 0; }
  }
  function inFace(px, py, s) { var a = (px - face.cx) / (face.rx * (s || 1)), b = (py - face.cy) / (face.ry * (s || 1)); return a * a + b * b < 1; }
  // d) exposure: stretch, then gamma so the face reads bright and clear
  var R = new Uint8ClampedArray(n), G = new Uint8ClampedArray(n), B = new Uint8ClampedArray(n), L = new Float32Array(n), Ls = [];
  for (i = 0; i < n; i++) { R[i] = d[i*4]; G[i] = d[i*4+1]; B[i] = d[i*4+2]; L[i] = (0.299*R[i] + 0.587*G[i] + 0.114*B[i]) / 255; if (subj[i]) Ls.push(L[i]); }
  var lo = pct(Ls, 0.02), hi = pct(Ls, 0.985), fv = [];
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (subj[i] && inFace(x, y)) fv.push(cl((L[i] - lo) / (hi - lo + 1e-6), 0, 1)); }
  var v60 = cl(pct(fv, 0.6), 0.03, 0.97), gam = Math.log(0.66) / Math.log(v60);
  for (i = 0; i < n; i++) if (subj[i]) { var nl = Math.pow(cl((L[i] - lo) / (hi - lo + 1e-6), 0, 1), gam), kk2 = nl / Math.max(0.004, L[i]);
    R[i] = R[i] * kk2; G[i] = G[i] * kk2; B[i] = B[i] * kk2; L[i] = nl; }
  // e) skin map from the face's average colour
  var ar = 0, ag = 0, ab = 0, an = 0, fl = 0, fn = 0;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (!subj[i]) continue;
    if (inFace(x, y, 0.5)) { ar += R[i]; ag += G[i]; ab += B[i]; an++; } if (inFace(x, y)) { fl += L[i]; fn++; } }
  var avg = an ? [ar / an, ag / an, ab / an] : [200, 160, 130], faceB = fn ? fl / fn : 0.6, FACE_L = Math.max(0.3, faceB);
  var skin = new Uint8Array(n);
  for (i = 0; i < n; i++) if (subj[i] && d3([R[i], G[i], B[i]], avg) < 62 && L[i] > 0.6 * faceB) skin[i] = 1;
  // f) bust shape: gentle curved bottom with rounded shoulders
  var bust = new Uint8Array(n), bx0 = w, bx1 = 0, by0 = h, by1 = 0;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (!subj[i]) continue; var dx = (x - face.cx) / (w / 2);
    if (y < h * 0.985 - h * 0.06 * dx * dx) { bust[i] = 1; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; } }
  if (bx1 <= bx0) throw new Error("no subject");
  // real edge of the subject against the background (not the bottom curve)
  var edge = [];
  for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (bust[i] && (!subj[i-1] || !subj[i+1] || !subj[i-w] || !subj[i+w])) edge.push(i); }
  // integral image of brightness for local averages, and a 3x3 blurred copy for hair lines
  var I2 = new Float64Array((w + 1) * (h + 1));
  for (y = 0; y < h; y++) { var rs = 0; for (x = 0; x < w; x++) { rs += L[y*w+x]; I2[(y+1)*(w+1)+x+1] = I2[y*(w+1)+x+1] + rs; } }
  var Lb = new Float32Array(n);
  for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { var sB = 0; for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) sB += L[(y+oy)*w + x + ox]; Lb[y*w+x] = sB / 9; }
  return { w: w, h: h, R: R, G: G, B: B, L: L, skin: skin, bust: bust, edge: edge, face: face, FACE_L: FACE_L, avg: avg, I2: I2, Lb: Lb,
    ox: bx0, oy: by0, AW: bx1 - bx0 + 1, AH: by1 - by0 + 1 };
}

// ---------- layout + placing the drones ----------
function build() {
  DR = []; LAY = null; if (!A) return;
  var a = A, w = a.w, h = a.h, R = a.R, G = a.G, B = a.B, L = a.L, skin = a.skin, bust = a.bust, fc = a.face, FL = a.FACE_L, i, x, y;
  var hasName = !!NAME, textH = hasName ? Math.min(H * 0.06, W * 0.1) : 0, gap = hasName ? H * 0.02 : 0;
  var horizon = H * 0.965, room = horizon - H * (W > H ? 0.14 : 0.11);
  var sc = Math.min(W * 0.9 / a.AW, (room - textH - gap) / a.AH), pw = a.AW * sc, ph = a.AH * sc;
  var spare = room - ph - gap - textH, top = Math.max(W > H ? spare - H * 0.04 : spare * 0.45, H * 0.025), left = (W - pw) / 2;
  function inF(px, py) { var q = (px - fc.cx) / fc.rx, r = (py - fc.cy) / fc.ry; return q * q + r * r < 1; }
  var skinArea = 0; for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (bust[i] && (skin[i] || inF(x, y))) skinArea++; }
  var sp = Math.max(5, Math.sqrt(skinArea * sc * sc / (2400 * 0.62 * cl(pw / 900, 0.6, 1))));
  var spp = sp / sc, rad = Math.max(1, Math.round(spp * 0.4));
  // spatial hash so no drone sits too close to another
  var HM = new Map();
  function near(u, v, md) { var cx = Math.floor(u / spp), cy = Math.floor(v / spp), m2 = md * md;
    for (var p = -1; p <= 1; p++) for (var q = -1; q <= 1; q++) { var l = HM.get((cx + p) * 100003 + cy + q); if (l) for (var k = 0; k < l.length; k++) { var dx = l[k].u - u, dy = l[k].v - v; if (dx * dx + dy * dy < m2) return true; } }
    return false; }
  function patch(u, v, r) { var xi = Math.round(u), yi = Math.round(v), sr = 0, sg = 0, sb = 0, c = 0, sk = 0, dk = 0, br = 0, sl = 0;
    for (var yy = yi - r; yy <= yi + r; yy++) for (var xx = xi - r; xx <= xi + r; xx++) { if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; var p = yy * w + xx;
      sr += R[p]; sg += G[p]; sb += B[p]; sl += L[p]; c++; if (skin[p]) sk++; if (L[p] < FL * 0.38) dk++; if (L[p] > FL * 1.05) br++; }
    return c ? { r: sr / c, g: sg / c, b: sb / c, L: sl / c, sk: sk / c, dk: dk / c, br: br / c } : null; }
  function col(p, mode) { // rich, bright ASCII-art style colours
    var r = p.r * 1.35 + 30, g = p.g * 1.35 + 20, b = p.b * 1.35 + 25, m = (r + g + b) / 3;
    r = Math.max(0, m + (r - m) * 1.45); g = Math.max(0, m + (g - m) * 1.45); b = Math.max(0, m + (b - m) * 1.45);
    var k = 255 / Math.max(r, g, b, 1); r *= k; g *= k; b *= k;
    if (mode === 0) { var v = Math.min(1, 0.5 + 0.7 * Math.pow(p.L, 0.9)); r *= v; g *= v; b *= v; }
    else { r = r * 0.62 + 76.5; g = g * 0.62 + 76.5; b = b * 0.62 + 76.5; }
    return [r, g, b]; }
  function addD(u, v, mode, p, o) { o = o || {}; o.u = u; o.v = v; o.mode = mode; o.pL = p.L; o.c = col(p, mode);
    var key = Math.floor(u / spp) * 100003 + Math.floor(v / spp); var l = HM.get(key); if (!l) { l = []; HM.set(key, l); } l.push(o); DR.push(o); return o; }
  function local(xi, yi) { var x0 = Math.max(0, xi - 8), x1 = Math.min(w, xi + 9), y0 = Math.max(0, yi - 8), y1 = Math.min(h, yi + 9), W1 = w + 1;
    return (a.I2[y1 * W1 + x1] - a.I2[y0 * W1 + x1] - a.I2[y1 * W1 + x0] + a.I2[y0 * W1 + x0]) / ((x1 - x0) * (y1 - y0)); }
  var skinCol = col({ r: a.avg[0], g: a.avg[1], b: a.avg[2], L: FL }, 0);

  // 1) silhouette: drones evenly spaced along the real edge
  var cx0 = a.ox + a.AW / 2, cy0 = a.oy + a.AH / 2;
  var edge = a.edge.slice().sort(function (p, q) { return Math.atan2((p / w | 0) - cy0, p % w - cx0) - Math.atan2((q / w | 0) - cy0, q % w - cx0); });
  edge.forEach(function (p) { var u = p % w, v = (p / w) | 0; if (near(u, v, 0.92 * spp)) return;
    var dx = cx0 - u, dy = cy0 - v, dl = Math.hypot(dx, dy) || 1, iu = u + dx / dl * 2.2 * rad, iv = v + dy / dl * 2.2 * rad, pa = patch(iu, iv, rad);
    if (pa) addD(u, v, pa.sk > 0.5 ? 0 : 1, pa, { face: inF(u, v) }); });

  // 2) skin FILL on a clean hex grid, leaving gaps for eyes, brows, nostrils, smile
  var rs = spp * 0.866, row = 0, ftop = fc.cy - fc.fh / 2;
  for (y = a.oy + rs / 2; y < a.oy + a.AH; y += rs, row++) for (x = a.ox + spp / 2 + ((row & 1) ? spp / 2 : 0); x < a.ox + a.AW; x += spp) {
    var xi = Math.round(x), yi = Math.round(y); if (xi >= w || yi >= h || !bust[yi * w + xi]) continue;
    var f = inF(x, y), p = patch(x, y, rad); if (!p || !(f || p.sk > 0.5)) continue;
    if (near(x, y, 0.62 * spp)) continue;
    var rel = (y - ftop) / fc.fh, eyeZone = f && rel > 0.12 && rel < 0.5;
    if (f) { var hh = hs(p.r, p.g, p.b), lip = (hh[0] < 15 || hh[0] > 335) && hh[1] > 0.3, gp = false;
      if (!lip && (p.dk > 0.3 || p.L < 0.8 * local(xi, yi))) gp = true;
      if (p.L < FL * 0.6) gp = true;
      if (gp) { if (eyeZone && p.dk > 0.3) { var hd = addD(x, y, 0, p, { face: true, hid: true }); hd.c = skinCol; } continue; } }
    addD(x, y, 0, p, { face: f, eye: eyeZone && p.dk > 0.08 && p.br > 0.08 });
  }

  // 3) hair and clothes as LINES: strongest brightness gradients, never filled
  var cand = [], mags = [];
  for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (bust[i] && !skin[i] && !inF(x, y)) {
    var m = Math.abs(a.Lb[i + 1] - a.Lb[i - 1]) + Math.abs(a.Lb[i + w] - a.Lb[i - w]); cand.push([m, x, y]); mags.push(m); } }
  var th = pct(mags, 0.62);
  cand.filter(function (q) { return q[0] >= th; }).sort(function (p, q) { return q[0] - p[0]; }).forEach(function (q) {
    if (near(q[1], q[2], 0.98 * spp)) return; var pa = patch(q[1], q[2], rad); if (pa) addD(q[1], q[2], 1, pa, { face: false }); });

  // screen positions, fade, hair sway weights
  DR.forEach(function (o) {
    o.x = left + (o.u - a.ox) * sc; o.y = top + (o.v - a.oy) * sc;
    o.pf = 0.12 + 0.88 * sm((a.AH * 0.985 - (o.v - a.oy)) / (a.AH * 0.2));
    if (o.mode === 1 && !o.face && o.pL < 0.4) { var e = Math.sqrt(Math.pow((o.u - fc.cx) / fc.rx, 2) + Math.pow((o.v - fc.cy) / fc.ry, 2)) - 1;
      o.hw = cl((o.y - top) / (ph * 0.6), 0, 1) * sm(e / 0.5); o.side = o.u > fc.cx ? 1 : -1; } });

  // the name, written in single-stroke drone letters
  if (hasName) {
    var str = NAME.toUpperCase().slice(0, 24), total = 0, k;
    for (k = 0; k < str.length; k++) total += (str[k] === " " ? 2.5 : 4) + (k ? 1.6 : 0);
    var u1 = Math.min(textH / 6, W * 0.82 / total), x0 = (W - total * u1) / 2, y0 = top + ph + gap + (textH - 6 * u1) / 2, cx = 0, step = 0.78, np = [];
    for (k = 0; k < str.length; k++) { var ch = str[k]; if (ch === " ") { cx += 2.5 + 1.6; continue; }
      (F[ch] || []).forEach(function (pl) { for (var s = 0; s < pl.length - 1 || (pl.length === 2 && s === 0); s++) { var p0 = pl[s], p1 = pl[s + 1] || pl[s], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ns = Math.max(1, Math.round(len / step));
        for (var j = 0; j <= ns; j++) { var gx = x0 + (cx + mix(p0[0], p1[0], j / ns)) * u1, gy = y0 + mix(p0[1], p1[1], j / ns) * u1, dup = false;
          for (var z = 0; z < np.length; z++) if (Math.hypot(np[z][0] - gx, np[z][1] - gy) < 0.7 * step * u1) { dup = true; break; }
          if (!dup) np.push([gx, gy]); } } });
      cx += 4 + 1.6; }
    np.forEach(function (q) { DR.push({ x: q[0], y: q[1], v: 0, c: [255, 196, 140], mode: 2, name: true, pf: 1 }); });
  }
  var N = DR.length; if (!N) return;
  // globe: Fibonacci sphere, matched to where each drone sits in the picture (bands by y, then by x)
  var byY = DR.slice().sort(function (p, q) { return p.y - q.y; }), sph = [];
  for (i = 0; i < N; i++) { var yy2 = -1 + 2 * (i + 0.5) / N, rr = Math.sqrt(1 - yy2 * yy2), th2 = i * 2.399963; sph.push({ x: Math.cos(th2) * rr, y: yy2, z: Math.sin(th2) * rr }); }
  var nb = Math.max(1, Math.round(Math.sqrt(N) / 1.4));
  for (var bi = 0; bi < nb; bi++) { var s0 = Math.floor(bi * N / nb), s1 = Math.floor((bi + 1) * N / nb);
    var l1 = byY.slice(s0, s1).sort(function (p, q) { return p.x - q.x; }), l2 = sph.slice(s0, s1).sort(function (p, q) { return p.x - q.x; });
    for (var kk = 0; kk < l1.length; kk++) l1[kk].g = l2[kk]; }
  // launch spots behind the skyline, left to right
  var cols = Math.ceil(N / 10);
  DR.slice().sort(function (p, q) { return p.x - q.x; }).forEach(function (o, idx) { o.lx = W * 0.06 + Math.floor(idx / 10) / cols * W * 0.88; o.ly = H * 0.975 + (idx % 10) * H * 0.0016; o.d = Math.random() * 0.22; });
  // cached colour strings (dot colour and its lighter centre)
  DR.forEach(function (o) { o.s1 = rgb(o.c); o.s2 = rgb([o.c[0] + (255 - o.c[0]) * 0.7, o.c[1] + (255 - o.c[1]) * 0.7, o.c[2] + (255 - o.c[2]) * 0.7]); });
  var blockH = ph + gap + textH, pad = 0.1 * Math.min(W, H);
  LAY = { sc: sc, left: left, top: top, pw: pw, ph: ph, sp: sp, R: Math.max(1.4, sp * 0.2), gcx: left + pw / 2, gcy: top + 0.47 * blockH, gR: 0.4 * Math.min(pw, blockH),
    bx: left + (fc.cx - a.ox) * sc, by: top + (fc.cy + fc.fh / 2 - a.oy) * sc, skinCol: skinCol,
    box: { x: left - pad, y: top - pad, w: pw + 2 * pad, h: blockH + 2 * pad } };
}

// ---------- the show (27 s loop) ----------
function rotPhi(t) { return 2 * Math.PI * (sm((t - 1.5) / 6.5) + sm((t - 19.6) / 6.5)); }
function ease(t, t0, t1, d) { return sm(((t - t0) / (t1 - t0) - d) / (1 - d)); }
function blinkAmt(t) { var T = t % 15.5, b = 0, S = [1.2, 5.1, 5.45, 9.6, 13.4]; for (var k = 0; k < S.length; k++) { var u = (T - S[k]) / 0.26; if (u >= 0 && u < 1) b = Math.max(b, Math.pow(Math.sin(Math.PI * u), 0.7)); } return b; }
function drawDrones(g, t, noBlink) {
  if (!LAY || !DR.length) return;
  var L = LAY, phi = rotPhi(t), cs = Math.cos(phi), sn = Math.sin(phi);
  var wt = sm((t - 8.3) / 0.8) * (1 - sm((t - 18.5) / 0.8)); // how "alive" (breathing, sway, blink) we are
  var bs = 1 + 0.007 * Math.sin(2 * Math.PI * t / 4.8) * wt, lift = -0.003 * L.ph * wt * (0.5 + 0.5 * Math.sin(2 * Math.PI * t / 4.8));
  var bl = noBlink ? 0 : blinkAmt(t) * wt, R = L.R, TWO = Math.PI * 2;
  for (var i = 0; i < DR.length; i++) {
    var o = DR[i], x, y, al = 1, gw = 0, pw = 0, sh = 1, q, G = null, px = o.x, py = o.y;
    if (wt > 0 && !o.name) { px = L.bx + (px - L.bx) * bs; py = L.by + (py - L.by) * bs + lift;
      if (o.hw) { var w = o.hw * wt; px += w * (3.4 * Math.sin(1.1 * t - o.y * 0.011) + Math.sin(2.3 * t + o.y * 0.03)) + w * o.side * 1.1 * Math.sin(0.55 * t - o.y * 0.0055); py += w * 0.6 * Math.sin(1.1 * t - o.y * 0.011 + 1.3); } }
    if (t >= 1.2 && t < 26.2) { var g0 = o.g, gx = g0.x * cs + g0.z * sn, gz = -g0.x * sn + g0.z * cs, pp = 1 / (1.6 - gz * 0.5);
      G = { x: L.gcx + L.gR * gx * pp * 1.25, y: L.gcy + L.gR * g0.y * pp * 1.25, sh: 0.35 + 0.65 * (gz + 1) / 2 }; sh = G.sh; }
    if (t < 1.2) { x = o.lx; y = o.ly; al = 0.5 * sm((t - o.d * 2.5) / 0.5); }
    else if (t < 4) { q = ease(t, 1.2, 4, o.d); x = mix(o.lx, G.x, q); y = mix(o.ly, G.y, q); al = 0.5 + 0.5 * q; gw = q; }
    else if (t < 4.8) { x = G.x; y = G.y; gw = 1; }
    else if (t < 8.3) { q = ease(t, 4.8, 8.3, o.d); x = mix(G.x, px, q); y = mix(G.y, py, q); gw = 1 - q; pw = q; }
    else if (t < 19.3) { x = px; y = py; pw = 1; }
    else if (t < 22.8) { q = ease(t, 19.3, 22.8, o.d); x = mix(px, G.x, q); y = mix(py, G.y, q); gw = q; pw = 1 - q; }
    else if (t < 26.2) { q = ease(t, 22.8, 26.2, o.d); x = mix(G.x, o.lx, q); y = mix(G.y, o.ly, q); gw = 1 - q; al = 0.5 + 0.5 * (1 - q); }
    else { x = o.lx; y = o.ly; al = 0.5; }
    if (t >= 26) al *= 1 - sm(t - 26);
    al *= (1 + (sh - 1) * gw) * (1 + (o.pf - 1) * pw);
    var s1 = o.s1, s2 = o.s2;
    if (bl > 0.001 && (o.eye || o.hid)) { var sk = L.skinCol, c = o.eye ? [mix(o.c[0], sk[0], bl), mix(o.c[1], sk[1], bl), mix(o.c[2], sk[2], bl)] : sk;
      if (o.hid) al *= bl; s1 = rgb(c); s2 = rgb([c[0] + (255 - c[0]) * 0.7, c[1] + (255 - c[1]) * 0.7, c[2] + (255 - c[2]) * 0.7]); }
    else if (o.hid) continue;
    if (al < 0.02) continue;
    g.globalAlpha = Math.min(1, al);
    g.fillStyle = s1; g.beginPath(); g.arc(x, y, R, 0, TWO); g.fill();
    g.fillStyle = s2; g.beginPath(); g.arc(x, y, R * 0.58, 0, TWO); g.fill();
  }
  g.globalAlpha = 1;
}

// ---------- fireworks ----------
var FX = { rockets: [], sparks: [], flashes: [] }, nextLaunch = 1, PAL = [[0,30],[45,55],[120,160],[190,210],[280,320],[330,350]];
function pickTarget() { var tx, ty, b = LAY && LAY.box;
  for (var i = 0; i < 30; i++) { tx = W * (0.04 + Math.random() * 0.92); ty = H * 0.965 * (0.08 + Math.random() * 0.72); if (!b || tx < b.x || tx > b.x + b.w || ty < b.y || ty > b.y + b.h) return [tx, ty]; }
  return null; } // nowhere safe found: skip this launch so fireworks never cover the face
function launchRocket() { var tg = pickTarget(); if (!tg) return; var dur = 0.9 + Math.random() * 0.6, sx = tg[0] + (Math.random() - 0.5) * W * 0.08;
  FX.rockets.push({ sx: sx, sy: H * 0.965, tx: tg[0], ty: tg[1], age: 0, dur: dur }); sndLaunch(sx, dur); }
function burst(x, y, silent, fx) {
  var m = Math.min(W, H), n = 110 + Math.floor(Math.random() * 81), base = m * (0.2 + Math.random() * 0.12), pal = PAL[Math.floor(Math.random() * PAL.length)], h = pal[0] + Math.random() * (pal[1] - pal[0]), anyWillow = false;
  for (var i = 0; i < n; i++) { var a = Math.random() * 6.2832, r = Math.random(), ring = r < 0.3, wil = !ring && r < 0.48, sp = ring ? base : base * (0.3 + 0.7 * Math.random());
    if (wil) anyWillow = true;
    fx.sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: wil ? 2.6 + Math.random() : 1.3 + Math.random() * 0.9, drag: wil ? 1.6 : 1.1, col: wil ? "rgb(255,200,120)" : "hsl(" + h + ",100%,64%)" }); }
  fx.flashes.push({ x: x, y: y, age: 0 });
  if (!silent) sndBurst(x, y, anyWillow);
}
function stepFx(fx, dt, t, live) {
  var i; for (i = fx.sparks.length - 1; i >= 0; i--) { var s = fx.sparks[i]; s.life += dt; if (s.life >= s.max) { fx.sparks.splice(i, 1); continue; }
    var k = Math.max(0, 1 - s.drag * dt); s.vx *= k; s.vy = s.vy * k + H * 0.09 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
  for (i = fx.flashes.length - 1; i >= 0; i--) { fx.flashes[i].age += dt; if (fx.flashes[i].age > 0.6) fx.flashes.splice(i, 1); }
  if (!live) return;
  for (i = fx.rockets.length - 1; i >= 0; i--) { var r = fx.rockets[i]; r.age += dt; if (r.age >= r.dur) { burst(r.tx, r.ty, false, FX); fx.rockets.splice(i, 1); } }
  nextLaunch -= dt;
  if (nextLaunch <= 0) { var busy = t >= 6 && t < 20; launchRocket(); if (busy && Math.random() < 0.3) launchRocket();
    nextLaunch = busy ? 0.3 + Math.random() * 0.5 : 0.9 + Math.random() * 1.3; }
}
function drawFx(g, fx) {
  g.globalCompositeOperation = "lighter"; g.lineCap = "round";
  fx.flashes.forEach(function (f) { var rr = 0.32 * Math.min(W, H), gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr), a = 0.22 * (1 - f.age / 0.6);
    gr.addColorStop(0, "rgba(255,230,200," + a + ")"); gr.addColorStop(1, "rgba(255,230,200,0)"); g.fillStyle = gr; g.fillRect(f.x - rr, f.y - rr, rr * 2, rr * 2); });
  g.lineWidth = 2; g.strokeStyle = "rgba(255,220,180,0.8)";
  fx.rockets.forEach(function (r) { function P(u) { var e = 1 - (1 - u) * (1 - u); return [mix(r.sx, r.tx, e), mix(r.sy, r.ty, e)]; }
    var u = r.age / r.dur, a = P(u), b = P(Math.max(0, u - 0.07)); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.stroke(); });
  g.lineWidth = 1.8;
  fx.sparks.forEach(function (s) { var u = s.life / s.max, al = Math.pow(1 - u, 1.5); if (u > 0.6) al *= 0.6 + 0.4 * Math.sin(40 * s.life);
    g.globalAlpha = cl(al, 0, 1); g.strokeStyle = s.col; g.beginPath(); g.moveTo(s.x - s.vx * 0.07, s.y - s.vy * 0.07); g.lineTo(s.x, s.y); g.stroke(); });
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
}

// ---------- firecracker sound (Web Audio, synthesized live) ----------
var AC = null, master, comp, nbuf;
function initAudio() { if (AC) return true; var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
  AC = new C(); comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; master = AC.createGain(); master.gain.value = 0.7; master.connect(comp); comp.connect(AC.destination);
  nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return true; }
function panNode(x) { if (!AC.createStereoPanner) return master; var p = AC.createStereoPanner(); p.pan.value = cl(x / W * 2 - 1, -1, 1); p.connect(master); return p; }
function envl(g, t, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(dst, t, f0, f1, dur, peak) { var o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); envl(g, t, peak, dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.05); }
function noise(dst, t, type, f0, f1, dur, peak, qv) { var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nbuf; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); if (qv) f.Q.value = qv;
  envl(g, t, peak, dur); s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 0.5, dur + 0.05); s.stop(t + dur + 0.06); }
function sndLaunch(x, dur) { if (!soundOn || !AC) return; var dst = panNode(x), t = AC.currentTime;
  if (Math.random() < 0.55) tone(dst, t, 700 + Math.random() * 300, 1800 + Math.random() * 900, dur, 0.035);
  noise(dst, t, "bandpass", 2500, 5000, dur, 0.05, 2); }
function sndBurst(x, y, willow) { if (!soundOn || !AC) return; var dst = panNode(x), far = cl((H * 0.965 - y) / H, 0, 1), t = AC.currentTime + 0.04 + 0.18 * far, vol = 1 - 0.5 * far;
  tone(dst, t, 95, 38, 0.45, 0.6 * vol); noise(dst, t, "lowpass", 1200, 160, 1.2 + Math.random() * 0.8, 0.3 * vol); noise(dst, t, "highpass", 1500, 1500, 0.12, 0.35 * vol);
  if (willow || Math.random() < 0.35) { var np = 26 + Math.floor(Math.random() * 31), st = willow ? 1.4 : 0.8; for (var i = 0; i < np; i++) noise(dst, t + st + Math.random() * 1.1, "highpass", 3000, 3000, 0.012 + Math.random() * 0.02, 0.12 * vol); } }

// ---------- main loop ----------
var last = performance.now();
function frame(now) {
  var dt = Math.min(0.05, (now - last) / 1000); last = now;
  var t = ((now - startMs) / 1000) % LOOP;
  drawSky(ctx); stepFx(FX, dt, t, true); drawFx(ctx, FX);
  drawDrones(ctx, t, false);
  ctx.drawImage(skyC, 0, 0, W, H);
  requestAnimationFrame(frame);
}

// ---------- save: the complete drone view as a PNG ----------
function save() {
  if (!LAY) return;
  var c = document.createElement("canvas"); c.width = W * DPR; c.height = H * DPR; var g = c.getContext("2d"); g.scale(DPR, DPR);
  drawSky(g);
  var fx = { rockets: [], sparks: [], flashes: [] }, sx = [[0.12, 0.3], [0.88, 0.3], [0.07, 0.62], [0.93, 0.62], [0.3, 0.09], [0.7, 0.09]];
  sx.forEach(function (p) { burst(W * p[0], H * p[1], true, fx); }); for (var k = 0; k < 11; k++) stepFx(fx, 0.05, 0, false);
  drawFx(g, fx); drawDrones(g, 14, true); g.drawImage(skyC, 0, 0, W, H);
  c.toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = (NAME ? NAME.replace(/[^\w\-]+/g, "-") : "portrait") + "-drone-show.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); });
}

// ---------- loading photos, resize, UI ----------
var wel = document.getElementById("welcome"), fileIn = document.getElementById("file"), wname = document.getElementById("wname"), bar = document.getElementById("bar");
function loadSrc(src) { var im = new Image(); im.onload = function () { try { A = analyze(im); wel.hidden = true; build(); startMs = performance.now(); } catch (e) { console.warn(e); A = null; wel.hidden = false; } };
  im.onerror = function () { wel.hidden = false; }; im.src = src; }
function readFile(f) { if (!f || !/^image/.test(f.type)) return; if (!NAME && wname.value.trim()) { NAME = wname.value.trim().slice(0, 24); ls("ds_name", NAME); }
  var fr = new FileReader(); fr.onload = function () { loadSrc(fr.result); }; fr.readAsDataURL(f); }
function setSize() { W = innerWidth; H = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2); cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); buildSky(); build(); }
var rt; addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(setSize, 150); });
function askName() { var v = prompt("Name to write in drones (empty = none)", NAME); if (v === null) return; NAME = v.trim().slice(0, 24); ls("ds_name", NAME); build(); }
function toggleSound() { soundOn = !soundOn; if (soundOn) { if (!initAudio()) soundOn = false; else AC.resume(); } ls("ds_sound", soundOn ? "1" : "0"); drawIcons(); }
function replay() { startMs = performance.now(); }
var ICON = {
  photo: "M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z",
  name: "M2.5 4v3h5v12h3V7h5V4h-13zm19 5h-9v3h3v7h3v-7h3V9z",
  replay: "M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z",
  save: "M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z",
  on: "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z",
  off: "M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" };
var BTN = [["photo", "Photo (U)", function () { fileIn.click(); }], ["name", "Name (N)", askName], ["replay", "Replay (R)", replay], ["save", "Save (S)", save], ["sound", "Sound (M)", toggleSound]];
function drawIcons() { bar.innerHTML = ""; BTN.forEach(function (b) { var el = document.createElement("button"), p = b[0] === "sound" ? (soundOn ? ICON.on : ICON.off) : ICON[b[0]];
  el.title = b[1]; el.setAttribute("aria-label", b[1]); el.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + p + '"/></svg>'; el.onclick = b[2]; bar.appendChild(el); }); }
var hideT; function wake() { bar.classList.add("show"); clearTimeout(hideT); hideT = setTimeout(function () { bar.classList.remove("show"); }, 2800); }
["mousemove", "pointerdown", "touchstart"].forEach(function (e) { addEventListener(e, wake, { passive: true }); });
fileIn.onchange = function () { readFile(fileIn.files[0]); fileIn.value = ""; };
addEventListener("dragover", function (e) { e.preventDefault(); });
addEventListener("drop", function (e) { e.preventDefault(); readFile(e.dataTransfer.files[0]); });
addEventListener("keydown", function (e) { if (e.target === wname || e.ctrlKey || e.metaKey) return; var k = e.key.toLowerCase();
  if (k === "u") fileIn.click(); else if (k === "n") askName(); else if (k === "r") replay(); else if (k === "s") save(); else if (k === "m") toggleSound(); wake(); });
// clicking the sky jumps to the reveal; also resumes sound if it was on last time
cv.addEventListener("pointerdown", function () { startMs = performance.now() - 4.8 * 1000; });
addEventListener("pointerdown", function () { if (!soundOn && ls("ds_sound") === "1" && !AC) toggleSound(); }, { once: true });

(function init() {
  var q = Q.get("name"), st = ls("ds_name"); NAME = (q !== null ? q : (st !== null ? st : (window.DEFAULT_NAME || ""))).trim().slice(0, 24);
  drawIcons(); setSize(); wake();
  var src = Q.get("photo") || window.PHOTO_SRC; if (src) loadSrc(src); else wel.hidden = false;
  requestAnimationFrame(frame);
})();
})();
