const test = require("node:test"),
  assert = require("node:assert/strict");
const { unit, box, map, hom, at, fit, setup, warp } = require("../web/core");
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + " vs " + b);
test("Rectangular beam and exact clearances", () => {
  const q = box(0, 0, 800, 510);
  const rect = fit(800, 510, q, 2, 10);
  close(rect.width, 780);
  close(rect.height, 390);
  const split = fit(800, 510, q, 2, 10, [[310, 50, 70, 390]]);
  close(split.width, 400);
  close(split.x, 590);
  assert.equal(fit(800, 510, q, 1, 5, [[-1, -1, 803, 514]]), null);
});
test("A projected diamond has a smaller axial square", () => {
  const q = [
    [50, 0],
    [100, 50],
    [50, 100],
    [0, 50],
  ];
  const r = fit(100, 100, q, 1, 7);
  close(r.width, 50 - 7 * Math.sqrt(2));
  close(r.y, 50);
});
test("Reject crossed and collapsed points", () => {
  assert.throws(() =>
    hom(unit, [
      [0, 0],
      [1, 1],
      [0, 1],
      [1, 0],
    ]),
  );
  assert.throws(() => hom(unit, box(0, 0, 0, 1)));
  assert.throws(() => fit(4, 5, unit, 1, -1));
});
test("Synthetic camera changes leave the projected rectangle invariant", () => {
  const conf = {
    w: 390,
    h: 250,
    wall: box(0, 0, 390, 250),
    beam: [
      [35, 5],
      [347, 40],
      [330, 225],
      [-14, 241],
    ],
    ratio: 1.4,
    m: 8,
    holes: [
      [50, 45, 42, 112],
      [227, 23, 33, 20],
    ],
  };
  const reference = setup(conf);
  for (let i = 0; i < 120; i++) {
    const wall = [
      [130, 36 + i],
      [780 - i, 75],
      [712, 440 - i],
      [100, 515],
    ];
    const camera = hom(conf.wall, wall);
    const current = setup({ ...conf, wall, beam: map(camera, conf.beam) });
    close(current.best.width, reference.best.width);
    const inverse = hom(unit, conf.beam);
    map(inverse, current.target)
      .flat()
      .forEach((x, j) => close(x, current.best.corners.flat()[j]));
  }
});
test("Pixel centers, black borders and a masked crop", () => {
  const src = new Uint8ClampedArray([255, 1, 1, 255, 1, 255, 1, 255, 1, 1, 255, 255, 99, 65, 43, 255]);
  const dst = new Uint8ClampedArray(64);
  warp(src, 2, 2, dst, 4, 4, box(1, 1, 2, 2));
  assert.deepEqual([...dst.slice(20, 28)], [...src.slice(0, 8)]);
  assert.deepEqual([...dst.slice(36, 44)], [...src.slice(8, 16)]);
  assert.equal(dst[0], 0);
  const crop = new Uint8ClampedArray(4);
  warp(src, 2, 2, crop, 1, 1, unit, 1, box(0.5, 0.5, 0.5, 0.5));
  assert.deepEqual([...crop], [99, 65, 43, 255]);
});
test("Extra constraints never enlarge the answer", () => {
  for (let i = 0; i < 24; i++) {
    const q = [
      [0, 10],
      [190, 0],
      [180, 139],
      [10, 157],
    ];
    let previous = Infinity,
      holes = [];
    for (let j = 0; j <= 4; j++) {
      const r = fit(200, 160, q, 1.1, 4, holes);
      const size = r?.height || 0;
      assert.ok(size <= previous + 1e-6);
      previous = size;
      holes.push([(37 * i + 93 * j) % 180, (33 * i + 52 * j) % 120, 18, 24]);
    }
  }
});
