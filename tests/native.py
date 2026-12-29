# тесты страниц в Chrome, Firefox и Safari
"""Exercise the six pages at exact CSS widths in installed browsers."""
import os
from pathlib import Path
import shutil
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

def launch(browser):
    if browser == "safari":
        return webdriver.Safari()
    if browser == "firefox":
        opts = webdriver.FirefoxOptions()
        opts.add_argument("-headless")
        return webdriver.Firefox(options=opts)
    opts = webdriver.ChromeOptions()
    opts.add_argument("--headless=new")
    opts.binary_location = shutil.which("google-chrome")
    return webdriver.Chrome(options=opts)

pages = [
    ("index.html", "#ranking-top li", 5),
    ("countries.html", "#countries-grid .card", 12),
    ("country.html?name=Moldova", "#factor-scales .factor-row", 6),
    ("compare.html", "#compare-table tbody tr", 6),
    ("factors.html", "#calculator-inputs input", 6),
    ("about.html", "main dt", 10)
]

if __name__ == "__main__":
    browser = os.environ["BROWSER"]
    harness = Path("viewport-test.html")
    harness.write_text('<!doctype html><meta charset="utf-8"><title>Viewport</title><iframe height="900" style="border:0"></iframe>', encoding="utf-8")
    try:
        with launch(browser) as driver:
            print(driver.capabilities.get("browserName"), driver.capabilities.get("browserVersion"))
            driver.get("http://127.0.0.1:8000/viewport-test.html")
            wait = WebDriverWait(driver, 25)
            for width in [320, 768, 1280]:
                for page, selector, count in pages:
                    frame = driver.find_element(By.TAG_NAME, "iframe")
                    driver.execute_script("arguments[0].width = arguments[1];arguments[0].src=arguments[2]", frame, width, page)
                    driver.switch_to.frame(frame)
                    wait.until(lambda d: d.execute_script("return location.href.endsWith(arguments[0]) && document.readyState==='complete'", page))
                    wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, selector)) == count)
                    driver.execute_async_script("const ok=arguments[0];document.fonts.ready.then(()=>ok(true))")
                    dims = driver.execute_script("return [innerWidth,document.documentElement.scrollWidth]")
                    print(browser, page, selector, count, dims, flush=True)
                    assert dims[0] == width and dims[1] <= width, (page, dims)
                    if page == "countries.html":
                        driver.execute_script("const v=document.querySelector('#catalog-view');v.value='table';v.dispatchEvent(new Event('change'))")
                        wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, '#countries-table tbody tr')) == 12)
                        assert driver.execute_script('return document.documentElement.scrollWidth <= innerWidth')
                    driver.switch_to.default_content()
            print("PASS 6 pages x 3 widths")
    finally:
        harness.unlink(missing_ok=True)
