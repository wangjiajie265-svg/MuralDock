# MuralDock · 墙面投影校准

**A projector, a wall, and a thermostat in the way.** Photograph one calibration grid, mark the usable rectangle and draw keep-out zones on a rectified wall. MuralDock finds the largest upright placement for a fixed-aspect artwork and exports a full-frame prewarped PNG.

[Download the offline app](https://github.com/wangjiajie265-svg/MuralDock/releases/download/v0.1.0/MuralDock.html) · [Rectified view](docs/rectified.png) · [Mobile view](docs/mobile.png)

![An original exhibition poster placed to the left of a thermostat](docs/preview.png)

## 现场用法

1. 下载 HTML，在浏览器打开。选择投影分辨率，下载校准网格，在投影仪上全屏无裁切显示。
2. 用一张照片拍全投影网格外框和矩形平墙，量好墙面宽高。上传照片，把青色角点对到墙角，黄色角点对到投影网格最外角。按左上、右上、右下、左下顺序标记。拖动时有放大镜，支持方向键微调。
3. 输入尺寸、设置留白、选择作品，在墙面正视图框出开关、告示牌等矩形障碍，最多四处。更换照片会清空障碍。重新定位墙角后请核对避让区。
4. 导出投影图，沿用网格的分辨率、缩放、镜头位置和梯形设置。全屏显示，保留黑边。画面在屏幕上会变形，投到墙上后现场复核。

内置画廊和海报是程序绘制的示例。420 × 255 cm 的墙，留白 5 cm，避开 42 × 47 cm 的温控器后，最大画幅约为 272.4 × 199.8 cm，保留无遮挡时 93.0% 的可用画面面积。照片和作品只在当前页面内处理。

## Geometry

Corner pinning is established in tools such as [Keystone](https://github.com/davidbouchard/keystone) and [MapMap](https://github.com/mapmapteam/mapmap). This implementation combines two four-point measurements in **one photo** with physical clearances and an automatic obstacle-aware placement. No third-party runtime.

* The inverse wall homography brings all four observed projector corners into centimeters. The intersection of the wall and the projector footprint bounds the artwork.
* For a unit outward normal (a,b), inside half-plane ax + by ≤ d, artwork center (x,y), half-height t, ratio r and margin m, require ax + by + (|a|r + |b|)t ≤ d − m.
* Each obstacle adds an OR of four side inequalities. The margin inflates obstacles by a rectangle, so diagonal corner clearance is conservative. For each choice of sides the feasible set is a bounded polytope. A positive maximum height is attained at a vertex. Enumerating support triples from the pooled planes and checking **all** disjunctions finds a global maximum in this model, up to floating-point tolerance. At most 24 planes and 2024 triples. No rotation, cropping or deformation of the intended wall image.
* A second homography maps the result into the original projector raster. Inverse mapping uses pixel centers with bilinear sampling. Transparent source pixels composite onto black.

## Limits

Flat walls and a pinhole camera/projector model only. Use the same output mode for calibration and display. Lens distortion, walls with relief, cast shadows, black level, automatic keystoning and hand-picked corner error can all affect the physical result. Allow extra clearance and test in place. The demo has no physical projection validation. Photos and artwork are decoded locally from JPEG, PNG or WebP ≤36 MB, resized to 1800 and 4096 px longest side respectively. Output presets range from 1024 × 768 to 3840 × 2160. The Chinese UI keeps edits in memory until reload.

## Verification

```sh
node --test tests/core.test.js
python build.py
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

The offline browser suite covers five sizes, pointer drawing, keyboard adjustment, invalid dimensions, local import and PNG exports. Optional independent numerical replay with Python 3.12 and Node 22.

```sh
python -m pip install numpy scipy opencv-python-headless
python tools/check.py
```

OpenCV recovers the illuminated polygon and checks the round trip through projector, camera and wall. SciPy/HiGHS solves a separate mixed-integer formulation using the top-left corner, full height and one binary flag per obstacle side. With the included seed, 250 synthetic layouts and one fully blocked wall matched within 0.0001 cm in height. All 1000 projected corners passed the same numerical tolerance. This tolerance describes agreement of the mathematical models only.

MIT license.
