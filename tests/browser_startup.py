"""Check extracted browser assets in actual Chromium. Requires Playwright."""
from pathlib import Path
import tempfile
import zipfile
import sys
from playwright.sync_api import sync_playwright

def main():
    archive = Path(sys.argv[1])
    with tempfile.TemporaryDirectory(prefix="forma-browser-smoke-") as d:
        with zipfile.ZipFile(archive) as z:
            z.extractall(d)
        url = (Path(d)/"Nectra-Forma/index.html").resolve().as_uri()
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            page=browser.new_page(viewport={"width":1440,"height":900})
            errors=[]
            page.on("pageerror",lambda error:errors.append(str(error)))
            page.goto(url,wait_until="load",timeout=30000)
            page.wait_for_function("window.formaStartup?.ready && window.formaStartup.renderedFrames>=1",timeout=15000)
            assert page.evaluate("formaSafeMode")
            page.locator("#tab-library").click(timeout=10000)
            page.locator("#look-satinloop").click(timeout=10000)
            page.wait_for_function("layers[selectedLayer].look==='satinloop' && !dirty && window.formaStartup.renderedFrames>=2",timeout=15000)
            assert page.evaluate("preview.width>0 && preview.height>0")
            assert page.evaluate("window.formaStartup.renderErrorCount===0")
            assert not errors, errors
            browser.close()
    print("Extracted browser startup and visual selection passed.")
if __name__=="__main__":
    main()
