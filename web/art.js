"use strict";
function canvas(w, h) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a;
}
function fill(c, p, col) {
  c.beginPath();
  for (const v of p) c.lineTo(...v);
  c.closePath();
  c.fillStyle = col;
  c.fill();
}
function grain(c, amt) {
  const { width: w, height: h } = c.canvas;
  const img = c.getImageData(0, 0, w, h),
    d = img.data;
  let seed = 401;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const x = amt * (seed / 2147483647 - 0.5);
    d[i] += x;
    d[i + 1] += x;
    d[i + 2] += x;
  }
  c.putImageData(img, 0, 0);
}
function gradient(c, from, to, ...colors) {
  const g = c.createLinearGradient(...from, ...to);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function room() {
  const stage = canvas(1200, 780),
    c = stage.getContext("2d");
  const quad = (p, col) => fill(c, p, col);
  c.fillStyle = gradient(c, [80, 0], [1190, 650], "#968d7e", "#ddd1b9", "#cec3b0", "#928578");
  c.fillRect(0, 0, 1200, 780);
  quad(
    [
      [0, 0],
      [87, 0],
      [107, 702],
      [0, 780],
    ],
    gradient(c, [0, 0], [97, 0], "#312920", "#736452"),
  );
  quad(
    [
      [1080, 0],
      [1200, 0],
      [1200, 662],
      [1066, 639],
    ],
    gradient(c, [1080, 0], [1200, 14], "#6d6054", "#9e9184"),
  );
  quad(
    [
      [1118, 87],
      [1200, 83],
      [1200, 658],
      [1104, 646],
    ],
    "#241f1b",
  );
  quad(
    [
      [1126, 94],
      [1200, 91],
      [1200, 620],
      [1146, 619],
    ],
    gradient(c, [1128, 98], [1167, 98], "#151619", "#433a30"),
  );
  quad(
    [
      [0, 0],
      [512, 0],
      [314, 700],
      [55, 742],
    ],
    "#42322135",
  );
  for (let i = 0; i < 4; i++) {
    const x = i * 112;
    quad(
      [
        [x + 175, 0],
        [x + 190, 0],
        [x - 37, 701],
        [x - 51, 701],
      ],
      "#5b432521",
    );
  }
  quad(
    [
      [108, 675],
      [1067, 623],
      [1067, 640],
      [107, 704],
    ],
    "#514c43",
  );
  quad(
    [
      [108, 676],
      [1067, 624],
      [1067, 627],
      [107, 681],
    ],
    "#efe5cc72",
  );
  quad(
    [
      [0, 780],
      [107, 701],
      [1067, 639],
      [1200, 654],
      [1200, 780],
    ],
    gradient(c, [765, 646], [785, 772], "#544d44", "#938677", "#b8a996"),
  );
  for (let i = 0; i < 10; i++) {
    const x = 110 + i * 115;
    quad(
      [
        [x, 702 - i * 7.35],
        [x + 1, 702 - i * 7.35],
        [x + (x - 590) * 0.35, 780],
      ],
      "#211c1733",
    );
  }
  quad(
    [
      [0, 764],
      [1200, 690],
      [1200, 692],
      [0, 766],
    ],
    "#ffffff39",
  );
  c.save();
  c.filter = "blur(15px)";
  quad(
    [
      [47, 700],
      [280, 703],
      [400, 723],
      [90, 745],
    ],
    "#28201577",
  );
  c.restore();
  for (let i = 0; i < 17; i++) {
    c.save();
    c.translate(95, 591);
    c.rotate(Math.sin(i * 5) * 1.03);
    const len = 120 + Math.sin(43 * i) * 77;
    c.fillStyle = gradient(c, [0, -len], [19, 2], "#4a5c35", "#222d1d");
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-14, -len * 0.4, -36, -len, -4, -len - 48);
    c.quadraticCurveTo(29, -len * 0.38, 0, 0);
    c.fill();
    c.restore();
  }
  quad(
    [
      [28, 567],
      [167, 567],
      [148, 722],
      [45, 722],
    ],
    gradient(c, [28, 600], [163, 600], "#3d3327", "#bf9c78", "#695039"),
  );
  c.fillStyle = "#4c4030";
  c.beginPath();
  c.ellipse(97, 568, 69, 8, 0, 0, Math.PI * 2);
  c.fill();
  c.font = "bold 35px Arial";
  c.fillStyle = "#ede2c5";
  c.fillText("03", 1117, 309);
  c.font = "10px Arial";
  c.fillText("GALLERY", 1118, 326);
  const fixture = Dock.map(Dock.hom(Dock.box(0, 0, 420, 255), sampleWall), Dock.box(316, 104, 42, 47));
  c.shadowColor = "#211613aa";
  c.shadowOffsetY = 7;
  c.shadowBlur = 8;
  quad(fixture, "#474239");
  c.shadowColor = "transparent";
  const [x, y] = fixture[0];
  c.fillStyle = "#c4bbab";
  c.fillRect(x + 8, y + 8, 68, 77);
  c.fillStyle = "#57534f";
  c.fillRect(x + 15, y + 15, 55, 22);
  c.fillStyle = "#f4f1dd";
  c.font = "15px Arial";
  c.fillText("24.0", x + 24, y + 31);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = "#787064";
    c.fillRect(x + 15 + i * 19, y + 48, 15, 20);
  }
  grain(c, 14);
  return stage;
}
// An original print with a field of phase-shifted ribbons.
function poster() {
  const a = canvas(1500, 1100),
    c = a.getContext("2d");
  c.fillStyle = "#261554";
  c.fillRect(0, 0, 1500, 1100);
  c.fillStyle = "#bdabfa";
  c.fillRect(0, 0, 1500, 1000);
  c.fillStyle = "#ff5828";
  c.beginPath();
  c.arc(1085, 435, 368, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#241653";
  c.font = "bold 190px Arial";
  c.fillText("Echo", 62, 198);
  c.font = "bold 36px Arial";
  c.fillText("FORM    ×    SOUND", 75, 267);
  c.save();
  c.beginPath();
  c.rect(0, 315, 1500, 685);
  c.clip();
  for (let i = 0; i < 36; i++) {
    const y = 600 + 22 * i;
    c.fillStyle = i % 2 ? "#d2f643" : "#3423ba";
    c.beginPath();
    c.moveTo(-10, y - 105);
    c.bezierCurveTo(530, y - 585 + i * 12, 465, y + 541 - i * 13, 934, y - 14);
    c.bezierCurveTo(1120, y - 267, 1310, y - 51 - i * 7, 1510, y - 298);
    c.lineTo(1510, 1130);
    c.lineTo(-10, 1130);
    c.closePath();
    c.fill();
  }
  c.restore();
  c.fillStyle = "#fff5da";
  c.font = "bold 35px Arial";
  c.fillText("03    /    SONIC STUDIES", 68, 1064);
  c.fillText("EXHIBITION     01 — 09", 1010, 1064);
  grain(c, 13);
  return a;
}
const sampleWall = [
  [141, 64],
  [1019, 101],
  [1005, 606],
  [157, 655],
];
const sampleBeam = [
  [204, 147],
  [965, 66],
  [1001, 576],
  [225, 638],
];
const sampleHoles = [[316, 104, 42, 47]];
function chart(w, h) {
  const a = canvas(w, h),
    c = a.getContext("2d");
  c.fillStyle = "#202128";
  c.fillRect(0, 0, w, h);
  c.lineWidth = w / 600;
  c.strokeStyle = "#808287";
  c.beginPath();
  for (let i = 1; i < 16; i++) {
    c.moveTo((i * w) / 16, 0);
    c.lineTo((i * w) / 16, h);
  }
  for (let i = 1; i < 10; i++) {
    c.moveTo(0, (i * h) / 10);
    c.lineTo(w, (i * h) / 10);
  }
  c.stroke();
  c.strokeStyle = "#fff";
  c.lineWidth = w / 65;
  c.strokeRect(0, 0, w, h);
  Dock.unit.forEach(([x, y], i) => {
    c.fillStyle = "#e5fe62";
    c.fillRect(x * (w - h * 0.14), y * h * 0.86, h * 0.14, h * 0.14);
    c.fillStyle = "#18191d";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold " + h * 0.082 + "px Arial";
    c.fillText(i + 1, x * (w - h * 0.14) + h * 0.07, (y * 0.86 + 0.07) * h);
  });
  c.strokeStyle = "#f4fa5f";
  c.lineWidth = w / 360;
  c.beginPath();
  c.arc(w / 2, h / 2, h * 0.27, 0, Math.PI * 2);
  c.stroke();
  return a;
}
