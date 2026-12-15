from pathlib import Path
import argparse
import json
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("path", type=Path, nargs="?", default=Path("dist/MuralDock.html"))
parser.add_argument("--channel")
parser.add_argument("--screens", type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=args.channel)
    page = browser.new_page(offline=True, viewport={"width": 1400, "height": 950})
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.goto(args.path.resolve().as_uri())
    loc = page.locator
    for width in (1400, 1024, 820, 320, 390):
        page.set_viewport_size({"width":width, "height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        if args.screens and width in (1400,390):
            args.screens.mkdir(exist_ok=True, parents=True)
            img = "preview.png" if width == 1400 else "mobile.png"
            page.screenshot(path=args.screens / img, full_page=True)
    assert "272.4" in loc("#dims").inner_text()
    assert "93.0%" in loc("#retain").inner_text()
    def png(key, width, height):
        with page.expect_download() as event:
            loc("#"+key).click()
        data=event.value.path().read_bytes()
        assert data[:4]==b"\x89PNG"
        assert int.from_bytes(data[16:20],"big")==width
        assert int.from_bytes(data[20:24],"big")==height
        return data
    grid=png("pattern",1920,1080)
    result=png("save",1920,1080)
    loc("#add").click()
    view=loc("#view")
    bounds=view.bounding_box()
    x,y,w,h=(bounds[k] for k in ["x","y","width","height"])
    page.mouse.move(x+.35*w,y+.3*h)
    page.mouse.down()
    page.mouse.move(x+.65*w,y+.7*h,steps=4)
    page.mouse.up()
    assert loc("#list button").count()==2
    loc("#list button").nth(1).click()
    loc("#points").select_option(index=5)
    view.press("ArrowLeft")
    assert page.evaluate("beam[1][0]")==964
    loc("#overlay").click()
    loc("#screen").click()
    assert loc("#overlay").is_disabled()
    loc("#w").fill("0")
    assert loc("#save").is_disabled()
    loc("#reset").click()
    def upload(button,data):
        with page.expect_file_chooser() as chooser:
            loc(button).click()
        chooser.value.set_files({"name":"local.png","mimeType":"image/png","buffer":data})
    upload("#photo",grid)
    page.wait_for_function("custom")
    assert loc("#list button").count()==0
    upload("#picture",result)
    page.wait_for_function("art.width===1920")
    loc("#res").select_option(index=4)
    png("save",1024,768)
    loc("#guide").click()
    assert loc("#help").is_visible()
    loc("#close").click()
    assert not errors, errors
    browser.close()
    print("PASS offline desktop, mobile, interactions and exports")
