"use strict";
const $ = (x) => document.getElementById(x);
const { box, unit, map, at, hom, warp, setup } = Dock;
const view = $("view"),
  c = view.getContext("2d", { willReadFrequently: true });
const yellow = "#edff64",
  cyan = "#48f7f4",
  salmon = "#ff6852";
let photo,
  wallTexture,
  art,
  source,
  preview,
  wall,
  beam,
  holes,
  mode,
  marks,
  pick = 0,
  drag,
  drawing,
  action,
  custom,
  last,
  scale,
  ox,
  oy,
  points;
const copy = (p) => p.map((v) => v.slice());
const constrain = (x, min, max) => Math.min(max, Math.max(min, x));
const scaleTo = (p, x, y) => p.map(([u, v]) => [u * x, v * y]);
const dimensions = () => $("res").value.split(" × ").map(Number);
const cm = (v) => v.toFixed(1);
function thumb(t, a) {
  const b = $(t),
    ctx = b.getContext("2d"),
    k = Math.max(96 / a.width, 72 / a.height);
  ctx.drawImage(a, (96 - a.width * k) / 2, (72 - a.height * k) / 2, a.width * k, a.height * k);
}
function assignRoom(a) {
  photo = a;
  thumb("roomThumb", a);
  wallTexture = a.getContext("2d").getImageData(0, 0, a.width, a.height);
}
function assignArt(a) {
  art = a;
  thumb("artThumb", art);
  const read = (x) => x.getContext("2d").getImageData(0, 0, x.width, x.height);
  source = read(a);
  const k = Math.min(1, 900 / Math.max(a.width, a.height)),
    p = canvas(Math.max(1, Math.round(a.width * k)), Math.max(1, Math.round(a.height * k)));
  p.getContext("2d").drawImage(a, 0, 0, p.width, p.height);
  preview = read(p);
}
function update(modeName = mode) {
  mode = modeName;
  action = null;
  drag = null;
  drawing = null;
  for (const key of ["scene", "surface", "screen"]) $(key).setAttribute("aria-pressed", mode === key);
  $("overlay").disabled = mode === "screen";
  draw();
}
function reset() {
  assignRoom(room());
  assignArt(poster());
  wall = copy(sampleWall);
  beam = copy(sampleBeam);
  holes = copy(sampleHoles);
  $("w").value = 420;
  $("h").value = 255;
  $("margin").value = 5;
  $("res").selectedIndex = 0;
  $("points").selectedIndex = 0;
  pick = 0;
  marks = true;
  custom = false;
  list();
  update("scene");
}
function list() {
  $("list").replaceChildren();
  holes.forEach(([x, y, w, h], i) => {
    const row = document.createElement("div");
    row.className = "line zone";
    row.innerHTML = `<span>${i + 1}　${cm(w)} × ${cm(h)} cm</span><button aria-label="删除区域 ${i + 1}">移除</button>`;
    row.querySelector("button").onclick = () => {
      holes.splice(i, 1);
      list();
      update();
    };
    $("list").append(row);
  });
  $("add").disabled = holes.length >= 4;
}
function state() {
  return {
    w: +$("w").value,
    h: +$("h").value,
    m: +$("margin").value,
    ratio: art.width / art.height,
    wall,
    beam,
    holes,
  };
}
function place(p) {
  return p.map(([x, y]) => [x * scale + ox, y * scale + oy]);
}
function drawWarp(ctx, src, polygon, opacity = 1, uv = unit) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height;
  const img = ctx.getImageData(0, 0, w, h);
  warp(src.data, src.width, src.height, img.data, w, h, polygon, opacity, uv);
  ctx.putImageData(img, 0, 0);
}
function outline(p, color, shade, dash = false) {
  c.beginPath();
  p.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  if (shade) {
    c.fillStyle = shade;
    c.fill();
  }
  c.strokeStyle = color;
  c.lineWidth = 2.8;
  c.setLineDash(dash ? [10, 7] : []);
  c.stroke();
  c.setLineDash([]);
}
function handles(p, col, offset) {
  p.forEach(([x, y], i) => {
    c.beginPath();
    c.arc(x, y, pick === offset + i ? 21 : 16, 0, 2 * Math.PI);
    c.fillStyle = col;
    c.strokeStyle = "#181821";
    c.lineWidth = 3;
    c.fill();
    c.stroke();
    c.fillStyle = "#19181e";
    c.font = "bold 21px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(i + 1, x, y + 1);
  });
}
function warning(t) {
  $("notice").className = "warn";
  $("notice").textContent = t;
}
function draw() {
  const s = state(),
    { w, h, m } = s;
  const scene = mode === "scene",
    screen = mode === "screen";
  $("overlay").textContent = marks ? "隐藏标记" : "显示标记";
  $("add").textContent = action ? "取消框选" : "＋ 框选";
  $("source").textContent = custom ? "本地照片" : "模拟现场";
  $("value").textContent = m + " cm";
  $("save").disabled = true;
  $("notice").className = "";
  for (const id of ["dims", "area", "retain"]) $(id).textContent = "—";
  const [cw, ch] = scene ? [photo.width, photo.height] : screen ? dimensions() : [w || 1, h || 1];
  const pad = screen ? 0 : scene ? 12 : 65;
  scale = Math.min((view.width - pad * 2) / cw, (view.height - pad * 2) / ch);
  ox = (view.width - cw * scale) / 2;
  oy = (view.height - ch * scale) / 2;
  c.fillStyle = scene ? "#15161a" : "#101115";
  c.fillRect(0, 0, 1200, 780);
  if (scene) c.drawImage(photo, ox, oy, cw * scale, ch * scale);
  else {
    c.fillStyle = screen ? "#000" : "#49494e";
    c.fillRect(ox, oy, cw * scale, ch * scale);
  }
  points = place([...wall, ...beam]);
  last = null;
  try {
    if (!$("w").validity.valid || !$("h").validity.valid)
      throw Error("墙面宽高须为 20 至 3000 厘米，可保留一位小数。");
    const r = setup(s);
    if (mode === "surface")
      drawWarp(
        c,
        wallTexture,
        place(box(0, 0, w, h)),
        0.82,
        scaleTo(wall, 1 / photo.width, 1 / photo.height),
      );
    if (!screen) {
      const p = scene ? place(beam) : place(r.light);
      if (marks) fill(c, p, "#fffbdd24");
    }
    if (r.best) {
      const p = scene ? map(r.camera, r.best.corners) : screen ? scaleTo(r.target, cw, ch) : r.best.corners;
      drawWarp(c, preview, place(p), scene ? 0.95 : 1);
      last = r;
      $("save").disabled = false;
      $("dims").textContent = cm(r.best.width) + " × " + cm(r.best.height);
      $("area").textContent = ((100 * r.best.width * r.best.height) / w / h).toFixed(1) + "%";
      $("retain").textContent = (100 * (r.best.t / r.full.t) ** 2).toFixed(1) + "%";
      $("notice").textContent = action
        ? "拖出矩形框选障碍，按 Esc 取消。"
        : scene
          ? "拖动角标对齐照片，方向键微调，按住 Shift 加速。"
          : screen
            ? "以相同投影设置全屏显示 PNG，保持四周黑边。"
            : "按实测比例展开墙面。橙红框内不放置作品。";
    } else
      warning(
        action
          ? "拖出矩形框选障碍，按 Esc 取消。"
          : "当前放不下作品，请减少留白、移除避让区或调整投影范围。",
      );
    if (!screen && marks) {
      function wallShape(rect) {
        const q = box(...rect);
        return place(scene ? map(r.camera, q) : q);
      }
      for (const hole of holes) outline(wallShape(hole), salmon, "#ff694438", true);
      if (drawing) outline(wallShape(drawing), salmon, "#ff695556");
      if (!scene) {
        outline(place(r.light), yellow, null, true);
        outline(place(box(0, 0, w, h)), cyan);
      }
    }
  } catch (e) {
    warning(e.message);
  }
  if (scene && marks) {
    const p = points.slice(0, 4),
      q = points.slice(4);
    outline(p, cyan);
    outline(q, yellow, null, true);
    handles(p, cyan, 0);
    handles(q, yellow, 4);
    if (drag) {
      const [x, y] = [...wall, ...beam][pick];
      const u = points[pick][0] < 600 ? 1046 : 154,
        v = 148;
      const d = 220 / (scale * 3.5);
      c.save();
      c.beginPath();
      c.arc(u, v, 113, 0, Math.PI * 2);
      c.clip();
      c.fillStyle = "#232323";
      c.fillRect(u - 113, v - 113, 226, 226);
      c.drawImage(photo, x - d / 2, y - d / 2, d, d, u - 113, v - 113, 226, 226);
      c.lineWidth = 4;
      c.strokeStyle = "#101014";
      c.beginPath();
      for (const i of [-1, 1]) {
        c.moveTo(u + i * 6, v);
        c.lineTo(u + i * 57, v);
        c.moveTo(u, v + i * 6);
        c.lineTo(u, v + i * 57);
      }
      c.stroke();
      c.lineWidth = 2;
      c.strokeStyle = pick < 4 ? cyan : yellow;
      c.stroke();
      c.beginPath();
      c.arc(u, v, 110, 0, Math.PI * 2);
      c.lineWidth = 6;
      c.stroke();
      c.restore();
    }
  }
  view.style.cursor = action ? "crosshair" : scene && marks ? "grab" : "default";
}
const mouse = (e) => {
  const r = view.getBoundingClientRect();
  return [((e.clientX - r.left) * 1200) / r.width, ((e.clientY - r.top) * 780) / r.height];
};
function local(p, w, h) {
  return [constrain((p[0] - ox) / scale, 0, w), constrain((p[1] - oy) / scale, 0, h)];
}
function move(v) {
  const data = pick < 4 ? wall : beam;
  data[pick % 4] = [constrain(v[0], 0, photo.width), constrain(v[1], 0, photo.height)];
  draw();
}
view.onpointerdown = (e) => {
  if (drag || e.button !== 0) return;
  const [x, y] = mouse(e);
  if (action) drag = { start: local([x, y], state().w, state().h), id: e.pointerId };
  else if (mode === "scene" && marks) {
    const ranks = points.map(([a, b], i) => ({ i, d: Math.hypot(a - x, b - y) })).sort((a, b) => a.d - b.d);
    if (ranks[0].d > Math.max(26, (23 * 1200) / view.clientWidth)) return;
    pick = ranks.some((r) => r.d === ranks[0].d && r.i === pick) ? pick : ranks[0].i;
    $("points").selectedIndex = pick;
    const [px, py] = points[pick];
    drag = { dx: px - x, dy: py - y, id: e.pointerId };
    draw();
  } else return;
  view.focus({ preventScroll: true });
  view.setPointerCapture(e.pointerId);
};
view.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const [x, y] = mouse(e);
  if (action) {
    const [a, b] = drag.start,
      [u, v] = local([x, y], state().w, state().h);
    drawing = [Math.min(a, u), Math.min(b, v), Math.abs(a - u), Math.abs(b - v)];
    draw();
  } else move(local([x + drag.dx, y + drag.dy], photo.width, photo.height));
};
view.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  view.onpointermove(e);
  if (action && drawing && drawing[2] >= 0.5 && drawing[3] >= 0.5) {
    holes.push(drawing);
    list();
    update();
  } else {
    drag = null;
    drawing = null;
    draw();
  }
};
view.onpointercancel = () => update();
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && (drag || action)) update();
});
view.onkeydown = (e) => {
  const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!delta || mode !== "scene" || !marks) return;
  e.preventDefault();
  move([...wall, ...beam][pick].map((x, i) => x + delta[i] * (e.shiftKey ? 10 : 1)));
};

function download(a, file) {
  a.toBlob((blob) => {
    if (!blob) {
      warning("PNG 编码失败，请选择较小的输出尺寸");
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = file;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }, "image/png");
}
$("save").onclick = () => {
  if (!last) return;
  const [w, h] = dimensions(),
    out = canvas(w, h),
    ctx = out.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  drawWarp(ctx, source, scaleTo(last.target, w, h));
  download(out, "MuralDock-" + w + "x" + h + ".png");
};
$("pattern").onclick = () => {
  const [w, h] = dimensions();
  download(chart(w, h), "MuralDock-grid-" + w + "x" + h + ".png");
};
let inputType,
  version = 0;
for (const id of ["picture", "photo"])
  $(id).onclick = () => {
    inputType = id;
    $("local").click();
  };
$("local").onchange = async () => {
  const file = $("local").files[0],
    kind = inputType,
    step = ++version;
  $("local").value = "";
  if (!file) return;
  let bitmap;
  try {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 36e6)
      throw Error("请使用 36 MB 以内的 PNG、JPEG 或 WebP 文件");
    bitmap = await createImageBitmap(file);
    if (step !== version) return;
    const k = Math.min(1, (kind === "photo" ? 1800 : 4096) / Math.max(bitmap.width, bitmap.height));
    const a = canvas(Math.round(bitmap.width * k), Math.round(bitmap.height * k));
    if (a.width < 16 || a.height < 16 || Math.max(a.width / a.height, a.height / a.width) > 30)
      throw Error("图片太窄，请检查宽高比例");
    const ctx = a.getContext("2d");
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, a.width, a.height);
    ctx.drawImage(bitmap, 0, 0, a.width, a.height);
    if (kind === "photo") {
      assignRoom(a);
      custom = true;
      holes = [];
      list();
      wall = scaleTo(box(0.07, 0.08, 0.86, 0.84), a.width, a.height);
      beam = scaleTo(box(0.2, 0.2, 0.6, 0.6), a.width, a.height);
      marks = true;
      pick = 0;
      $("points").selectedIndex = 0;
      update("scene");
    } else {
      assignArt(a);
      update();
    }
  } catch (e) {
    warning("无法导入。" + e.message);
  } finally {
    bitmap?.close();
  }
};
for (const k of ["scene", "surface", "screen"]) $(k).onclick = () => update(k);
$("overlay").onclick = () => {
  marks = !marks;
  update();
};
$("add").onclick = () => {
  const start = !action;
  marks = true;
  update("surface");
  action = start;
  draw();
  if (start) view.scrollIntoView({ block: "center" });
};
for (let i = 0; i < 8; i++)
  $("points").add(
    new Option(
      (i < 4 ? "墙面 " : "投影 ") + ((i % 4) + 1) + " · " + ["左上", "右上", "右下", "左下"][i % 4],
    ),
  );
$("points").onchange = () => {
  pick = $("points").selectedIndex;
  marks = true;
  update("scene");
  view.focus({ preventScroll: true });
};
$("guide").onclick = () => $("help").showModal();
$("close").onclick = () => $("help").close();
let old = [420, 255];
$("reset").onclick = () => {
  version++;
  old = [420, 255];
  reset();
};
for (const id of ["w", "h", "margin", "res"])
  $(id).oninput = () => {
    const s = state();
    if ($("w").validity.valid && $("h").validity.valid) {
      holes = holes.map((v) => v.map((x, i) => (x * [s.w, s.h][i % 2]) / old[i % 2]));
      old = [s.w, s.h];
      list();
    }
    update();
  };
reset();
