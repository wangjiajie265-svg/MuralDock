"use strict";
const Dock = (() => {
  const box = (x, y, w, h) => [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
  const unit = box(0, 0, 1, 1);
  function requireOK(ok, message) {
    if (!ok) throw Error(message);
  }
  function quad(p) {
    requireOK(p.length === 4 && p.every((v) => v.length === 2 && v.every(Number.isFinite)), "角点坐标错误");
    const len = Math.max(...p.map(([x, y], i) => Math.hypot(x - p[(i + 1) % 4][0], y - p[(i + 1) % 4][1])));
    const good = p.every(([x, y], i) => {
      const [a, b] = p[(i + 1) % 4],
        [u, v] = p[(i + 2) % 4];
      return (a - x) * (v - b) - (b - y) * (u - a) > len * len * 0.0001;
    });
    requireOK(good, "四角需按左上、右上、右下、左下顺序围成凸四边形");
  }
  function linear(rows) {
    const a = rows.map((r) => r.slice());
    const n = a.length;
    for (let i = 0; i < n; i++) {
      let best = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[best][i])) best = j;
      if (Math.abs(a[best][i]) < 1e-10) return null;
      [a[i], a[best]] = [a[best], a[i]];
      const f = a[i][i];
      for (let k = i; k <= n; k++) a[i][k] /= f;
      for (let j = 0; j < n; j++)
        if (j !== i) {
          const s = a[j][i];
          for (let k = i; k <= n; k++) a[j][k] -= s * a[i][k];
        }
    }
    return a.map((r) => r[n]);
  }
  function hom(from, to) {
    quad(from);
    quad(to);
    const rows = [];
    from.forEach(([x, y], i) => {
      const [u, v] = to[i];
      rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    });
    const h = linear(rows);
    requireOK(h, "校准无解，请拉开角点");
    h.push(1);
    const sign = from.map(([x, y]) => h[6] * x + h[7] * y + 1);
    requireOK(sign.every((s) => s > 1e-6) || sign.every((s) => s < -1e-6), "视角过于倾斜，请重新拍照");
    return h;
  }
  function at(h, [x, y]) {
    const d = h[6] * x + h[7] * y + h[8];
    return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d];
  }
  function map(h, p) {
    return p.map((v) => at(h, v));
  }
  // Normals point outward. Offset by support of a centered r:1 box.
  function edges(p, r, m) {
    quad(p);
    return p.map(([x, y], i) => {
      const [u, v] = p[(i + 1) % 4];
      const s = Math.hypot(v - y, x - u),
        a = (v - y) / s,
        b = (x - u) / s;
      return [a, b, Math.abs(a) * r + Math.abs(b), a * x + b * y - m];
    });
  }
  // Each disjoint box must lie beyond one of an obstacle's four sides.
  function choices([x, y, w, h], r, m) {
    return [
      [1, 0, r, x - m],
      [-1, 0, r, -x - w - m],
      [0, 1, 1, y - m],
      [0, -1, 1, -y - h - m],
    ];
  }
  function fit(w, h, light, r, m, holes = []) {
    requireOK([w, h, r, m].every(Number.isFinite) && w > 0 && h > 0 && r > 0 && m >= 0, "尺寸无效");
    requireOK(
      holes.length <= 4 &&
        holes.every((a) => a.length === 4 && a.every(Number.isFinite) && a[2] > 0 && a[3] > 0),
      "避让区无效",
    );
    const planes = [...edges(box(0, 0, w, h), r, m), ...edges(light, r, m)];
    const groups = holes.map((s) => choices(s, r, m));
    let best = null;
    const all = planes.concat(...groups);
    // Pool all possible support triples. Check the disjunctions directly
    // instead of generating every combination of obstacle assignments.
    const eps = 1e-8 * Math.max(w, h);
    for (let i = 0; i < all.length; i++)
      for (let j = 0; j < i; j++)
        for (let k = 0; k < j; k++) {
          const v = linear([all[k], all[j], all[i]]);
          if (!v) continue;
          const [x, y, t] = v;
          if (t <= eps || (best && t < best.t - eps * 1e-3)) continue;
          const ok = ([a, b, c, d]) => a * x + b * y + c * t <= d + eps;
          if (!planes.every(ok) || !groups.every((g) => g.some(ok))) continue;
          const dist = Math.hypot(x - w / 2, y - h / 2);
          if (best && t <= best.t + eps * 1e-3 && dist >= best.dist) continue;
          best = {
            x,
            y,
            t,
            dist,
            width: 2 * r * t,
            height: 2 * t,
            corners: box(x - r * t, y - t, 2 * r * t, 2 * t),
          };
        }
    return best;
  }
  function setup({ w, h, wall, beam, ratio, m, holes }) {
    const plane = box(0, 0, w, h);
    const camera = hom(plane, wall),
      unproject = hom(wall, plane);
    quad(beam);
    const light = map(unproject, beam);
    quad(light);
    const full = fit(w, h, light, ratio, m);
    const best = holes.length ? fit(w, h, light, ratio, m, holes) : full;
    const lens = hom(light, unit);
    const target = best ? map(lens, best.corners) : null;
    if (target) quad(target);
    return { camera, unproject, light, lens, full, best, target };
  }
  // Pixel centers are sampled by inverse mapping into the original image.
  function warp(src, sw, sh, dst, w, h, p, alpha = 1, uv = unit) {
    const u = hom(p, uv);
    const left = Math.max(0, Math.floor(Math.min(...p.map((a) => a[0]))));
    const right = Math.min(w, Math.ceil(Math.max(...p.map((a) => a[0]))));
    const top = Math.max(0, Math.floor(Math.min(...p.map((a) => a[1]))));
    const bottom = Math.min(h, Math.ceil(Math.max(...p.map((a) => a[1]))));
    for (let j = top; j < bottom; j++)
      for (let i = left; i < right; i++) {
        const a = i + 0.5,
          b = j + 0.5,
          d = u[6] * a + u[7] * b + 1;
        const x = (u[0] * a + u[1] * b + u[2]) / d,
          y = (u[3] * a + u[4] * b + u[5]) / d;
        if (x < 0 || x >= 1 || y < 0 || y >= 1) continue;
        const s = Math.min(sw - 1, Math.max(0, x * sw - 0.5)),
          t = Math.min(sh - 1, Math.max(0, y * sh - 0.5));
        const l = Math.floor(s),
          k = Math.floor(t),
          xx = s - l,
          yy = t - k;
        const q = 4 * (l + k * sw),
          r = l < sw - 1 ? q + 4 : q,
          off = k < sh - 1 ? sw * 4 : 0;
        const z = 4 * (i + j * w);
        for (let c = 0; c < 3; c++) {
          const v =
            (src[q + c] * (1 - xx) + src[r + c] * xx) * (1 - yy) +
            (src[q + off + c] * (1 - xx) + src[r + off + c] * xx) * yy;
          dst[z + c] = dst[z + c] * (1 - alpha) + v * alpha;
        }
        dst[z + 3] = 255;
      }
    return dst;
  }
  return { box, unit, quad, linear, hom, map, at, fit, setup, warp };
})();
if (typeof module !== "undefined") module.exports = Dock;
