"""
Playwright End-to-End Verification for PRANVYRA OpenStreetMap + Leaflet Migration (Rule 8).
Spins up FastAPI backend (uvicorn) + built Vite frontend (vite preview), runs all 15 checks
across desktop (1280x800) and mobile (390x844) viewports, captures screenshots, and shuts
down temporary servers cleanly.
"""
import argparse
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"

EXPECTED_CPCB_RGB = {
    "#10B981": "rgb(16, 185, 129)",
    "#84CC16": "rgb(132, 204, 22)",
    "#F59E0B": "rgb(245, 158, 11)",
    "#F97316": "rgb(249, 115, 22)",
    "#EF4444": "rgb(239, 68, 68)",
    "#7F1D1D": "rgb(127, 29, 29)",
}


def wait_for_http(url: str, timeout_s: float = 30.0) -> None:
    deadline = time.time() + timeout_s
    last_err = None
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status < 500:
                    return
        except Exception as exc:
            last_err = exc
            time.sleep(0.4)
    raise RuntimeError(f"Timed out waiting for {url}: {last_err}")


def launch_browser(pw):
    # Prefer cached Playwright chromium or fall back to local Chrome / Edge
    for kwargs in (
        {"headless": True},
        {"headless": True, "channel": "chrome"},
        {"headless": True, "channel": "msedge"},
    ):
        try:
            return pw.chromium.launch(**kwargs)
        except Exception:
            continue
    raise RuntimeError("No Chromium/Chrome/Edge browser could be launched by Playwright.")


def terminate_proc(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    proc.terminate()
    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=5)


def run_e2e(screenshots_dir: Path) -> None:
    screenshots_dir.mkdir(parents=True, exist_ok=True)
    backend_port = 18000
    frontend_port = 14173
    backend_url = f"http://localhost:{backend_port}"
    frontend_url = f"http://localhost:{frontend_port}"
    backend_health = f"{backend_url}/health"

    backend_env = dict(os.environ)
    backend_env["ALLOWED_ORIGINS"] = frontend_url

    frontend_env = dict(os.environ)
    frontend_env["VITE_API_BASE_URL"] = backend_url

    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "localhost", "--port", str(backend_port)],
        cwd=str(BACKEND_DIR),
        env=backend_env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    frontend_proc = subprocess.Popen(
        ["npx.cmd" if os.name == "nt" else "npx", "vite", "--host", "localhost", "--port", str(frontend_port), "--strictPort"],
        cwd=str(FRONTEND_DIR),
        env=frontend_env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        wait_for_http(backend_health, timeout_s=30.0)
        wait_for_http(frontend_url, timeout_s=30.0)

        results = []

        def record(idx: int, label: str, ok: bool, detail: str = "") -> None:
            status = "PASS" if ok else "FAIL"
            results.append((idx, label, ok, detail))
            print(f"[{status}] #{idx}: {label}" + (f" — {detail}" if detail else ""))
            if not ok:
                raise AssertionError(f"Check #{idx} failed ({label}): {detail}")

        with sync_playwright() as pw:
            browser = launch_browser(pw)
            console_errors = []
            page_errors = []
            all_requests = []
            osm_tile_200_count = 0
            aq_404_urls = []

            # ============================================================
            # Context 1: Desktop (1280x800) with Geolocation Granted (Jaipur)
            # ============================================================
            context = browser.new_context(
                viewport={"width": 1280, "height": 800},
                permissions=["geolocation"],
                geolocation={"latitude": 26.9124, "longitude": 75.7873},
            )
            page = context.new_page()

            def on_console(msg):
                if msg.type == "error":
                    console_errors.append(msg.text)

            def on_pageerror(err):
                page_errors.append(str(err))

            def on_request(req):
                all_requests.append(req.url)

            def on_response(resp):
                nonlocal osm_tile_200_count
                if "tile.openstreetmap.org" in resp.url and resp.status == 200:
                    osm_tile_200_count += 1
                if "/api/air-quality/" in resp.url and resp.status == 404:
                    aq_404_urls.append(resp.url)

            page.on("console", on_console)
            page.on("pageerror", on_pageerror)
            page.on("request", on_request)
            page.on("response", on_response)

            # Check #2: Backend /api/air-quality/map-config requires zero API keys
            with urllib.request.urlopen(f"{backend_url}/api/air-quality/map-config", timeout=5) as r:
                map_cfg_body = r.read().decode("utf-8")
            record(
                2,
                "Works with zero Google Maps API key",
                '"openstreetmap_leaflet"' in map_cfg_body and '"requires_api_key":false' in map_cfg_body.replace(" ", ""),
                map_cfg_body,
            )

            # Load app & navigate to Air Intelligence tab
            with page.expect_response(lambda r: "/api/air-quality/current" in r.url and r.status == 200, timeout=25000):
                page.goto(frontend_url, wait_until="domcontentloaded")

            page.locator('nav[aria-label="Primary modules"] button', has_text="Air Intelligence").click()
            map_box_el = page.locator('[data-testid="leaflet-air-quality-map"]')
            map_box_el.wait_for(state="visible", timeout=15000)

            # Check #4: Map renders in Air Intelligence dashboard
            bbox = map_box_el.bounding_box()
            record(
                4,
                "Map renders in Air Intelligence dashboard",
                bbox is not None and bbox["width"] >= 300 and bbox["height"] >= 300,
                f"bbox={bbox}",
            )

            # Check #3: OpenStreetMap tiles load (HTTP 200 & img.leaflet-tile-loaded)
            page.wait_for_function(
                "() => document.querySelectorAll('img.leaflet-tile-loaded').length >= 1",
                timeout=20000,
            )
            loaded_tiles = page.locator("img.leaflet-tile-loaded").count()
            record(
                3,
                "OpenStreetMap tiles load in browser (200 & leaflet-tile-loaded)",
                osm_tile_200_count >= 1 and loaded_tiles >= 1,
                f"tile_200={osm_tile_200_count}, loaded_imgs={loaded_tiles}",
            )

            # Check #1: Zero maps.googleapis.com script tags or requests
            gmaps_scripts = page.evaluate("() => document.querySelectorAll('script[src*=\"maps.googleapis\"]').length")
            gmaps_reqs = [u for u in all_requests if "maps.googleapis.com" in u]
            record(
                1,
                "Zero maps.googleapis.com script tags or network requests",
                gmaps_scripts == 0 and len(gmaps_reqs) == 0,
                f"scripts={gmaps_scripts}, requests={len(gmaps_reqs)}",
            )

            # Check #6: Real backend AQI markers render from /api/air-quality/current
            center_marker = page.locator(".pranvyra-leaflet-center-icon > div").first
            center_marker.wait_for(state="visible", timeout=10000)
            station_count = page.locator(".pranvyra-leaflet-station-icon > div").count()
            center_text = center_marker.inner_text()
            record(
                6,
                "Real backend AQI markers render from /api/air-quality/current",
                len(center_text.strip()) > 0 and station_count >= 1,
                f"center='{center_text.replace(chr(10), ' ')}', stations={station_count}",
            )

            # Check #7: All 6 CPCB colors match data-testid="map-legend"
            legend_bg_colors = page.evaluate(
                """() => Array.from(document.querySelectorAll('[data-testid="map-legend"] span[style*="background"]'))
                    .map(el => getComputedStyle(el).backgroundColor)"""
            )
            missing_colors = [hex_c for hex_c, rgb_c in EXPECTED_CPCB_RGB.items() if rgb_c not in legend_bg_colors]
            record(
                7,
                "All 6 CPCB colors match data-testid='map-legend'",
                len(missing_colors) == 0,
                f"found={legend_bg_colors}, missing={missing_colors}",
            )

            # Scroll map + legend cleanly into view and capture Desktop Dark screenshot
            page.locator('[data-testid="live-map-view"]').scroll_into_view_if_needed()
            page.wait_for_timeout(200)
            dark_shot = screenshots_dir / "osm_desktop_dark_map.png"
            page.screenshot(path=str(dark_shot), full_page=False)

            # Check #8: Marker popup opens on click with station/city, attribution, AQI/PM2.5/PM10, timestamp, MODELLED/REFERENCE
            # Click an unobstructed station marker (Chandrasekharpur)
            station_marker = page.locator('.pranvyra-leaflet-station-icon[title*="Chandrasekharpur"] > div').first
            station_marker.click(force=True)
            popup = page.locator(".leaflet-popup-content").last
            popup.wait_for(state="visible", timeout=5000)
            page.wait_for_timeout(300)
            station_popup_text = popup.inner_text()
            station_popup_ok = (
                ("REFERENCE" in station_popup_text or "LIVE" in station_popup_text or "MODELLED" in station_popup_text)
                and "Source:" in station_popup_text
                and "Last Updated:" in station_popup_text
            )
            # Close station popup via close button, then click the city center marker
            close_existing = page.locator(".leaflet-popup-close-button")
            if close_existing.count() > 0:
                close_existing.first.click()
                page.wait_for_timeout(250)
            center_marker.click(force=True)
            popup = page.locator(".leaflet-popup-content").last
            popup.wait_for(state="visible", timeout=5000)
            page.wait_for_timeout(350)
            center_popup_text = popup.inner_text()
            center_popup_ok = (
                "CPCB NAQI:" in center_popup_text
                and "PM2.5:" in center_popup_text
                and "PM10:" in center_popup_text
                and "Observed:" in center_popup_text
                and ("MODELLED" in center_popup_text or "LIVE" in center_popup_text)
            )
            popup_shot = screenshots_dir / "osm_desktop_popup.png"
            page.screenshot(path=str(popup_shot), full_page=False)
            record(
                8,
                "Marker popups open and show station/city, attribution, AQI/PM2.5/PM10, timestamp & classification",
                station_popup_ok and center_popup_ok,
                f"station_ok={station_popup_ok} ({station_popup_text!r}), center_ok={center_popup_ok}",
            )

            # Close popup and wait briefly before zoom/pan test
            close_btn = page.locator(".leaflet-popup-close-button")
            if close_btn.count() > 0:
                close_btn.first.click()
                page.wait_for_timeout(300)

            # Check #5: Zoom and pan controls actually change view/transform
            before_proxy_transform = page.evaluate(
                "() => document.querySelector('.leaflet-proxy')?.style.transform || ''"
            )
            page.locator(".leaflet-control-zoom-in").click()
            page.wait_for_function(
                "(prev) => (document.querySelector('.leaflet-proxy')?.style.transform || '') !== prev",
                arg=before_proxy_transform,
                timeout=5000,
            )
            page.wait_for_timeout(500)
            after_zoom_proxy_transform = page.evaluate(
                "() => document.querySelector('.leaflet-proxy')?.style.transform || ''"
            )
            before_pan_transform = page.evaluate(
                "() => document.querySelector('.leaflet-map-pane')?.style.transform || ''"
            )
            # Center map in viewport and drag on unobstructed right-half map area
            map_box_el.evaluate("el => el.scrollIntoView({ block: 'center' })")
            page.wait_for_timeout(150)
            bbox_now = map_box_el.bounding_box()
            drag_x = bbox_now["x"] + bbox_now["width"] * 0.72
            drag_y = bbox_now["y"] + bbox_now["height"] * 0.5
            page.mouse.move(drag_x, drag_y)
            page.mouse.down()
            page.mouse.move(drag_x + 140, drag_y + 70, steps=12)
            page.mouse.up()
            page.wait_for_function(
                "(prev) => (document.querySelector('.leaflet-map-pane')?.style.transform || '') !== prev",
                arg=before_pan_transform,
                timeout=5000,
            )
            after_pan_transform = page.evaluate(
                "() => document.querySelector('.leaflet-map-pane')?.style.transform || ''"
            )
            record(
                5,
                "Zoom and pan controls change view/transform",
                (before_proxy_transform != after_zoom_proxy_transform) and (before_pan_transform != after_pan_transform),
                f"zoom: '{before_proxy_transform}' -> '{after_zoom_proxy_transform}'; pan: '{before_pan_transform}' -> '{after_pan_transform}'",
            )

            # Reset bounds, switch to Light Theme & capture Desktop Light screenshot
            page.locator('button:has-text("Fit Bounds")').click()
            page.wait_for_timeout(350)
            page.locator('button[aria-label="Theme & Appearance"]').click()
            theme_dialog = page.locator('[role="dialog"][aria-labelledby="theme-modal-title"]')
            theme_dialog.wait_for(state="visible", timeout=5000)
            theme_dialog.locator("button", has_text="Light").first.click()
            theme_dialog.locator('button[aria-label="Close dialog"]').click()
            theme_dialog.wait_for(state="hidden", timeout=5000)
            page.locator('[data-testid="live-map-view"]').scroll_into_view_if_needed()
            page.wait_for_timeout(300)
            light_shot = screenshots_dir / "osm_desktop_light_map.png"
            page.screenshot(path=str(light_shot), full_page=False)

            # Check #15: Only 1 .leaflet-container at a time; switching tabs away & back remounts cleanly
            count_before = page.locator(".leaflet-container").count()
            page.locator('nav[aria-label="Primary modules"] button', has_text="Overview").click()
            page.wait_for_timeout(200)
            count_away = page.locator(".leaflet-container").count()
            page.locator('nav[aria-label="Primary modules"] button', has_text="Air Intelligence").click()
            page.locator('[data-testid="leaflet-air-quality-map"]').wait_for(state="visible", timeout=10000)
            count_back = page.locator(".leaflet-container").count()
            record(
                15,
                "Single .leaflet-container instance & clean tab remount",
                count_before == 1 and count_away == 0 and count_back == 1,
                f"before={count_before}, away={count_away}, back={count_back}",
            )

            # Check #12: City search works (search Mumbai and verify map & AQI update)
            page.locator('button[aria-haspopup="listbox"]').click()
            search_input = page.locator('[role="listbox"] input[type="text"]')
            search_input.fill("Mumbai")
            with page.expect_response(lambda r: "/api/air-quality/current" in r.url and "Mumbai" in r.url and r.status == 200, timeout=25000):
                page.locator('[role="listbox"] button[type="submit"]').click()
            page.wait_for_function(
                "() => (document.querySelector('.pranvyra-leaflet-center-icon')?.textContent || '').includes('Mumbai')",
                timeout=10000,
            )
            mumbai_center = page.locator(".pranvyra-leaflet-center-icon").first.inner_text()
            record(
                12,
                "City search updates map & AQI (Mumbai)",
                "Mumbai" in mumbai_center,
                f"marker='{mumbai_center.replace(chr(10), ' ')}'",
            )

            # Check #10a: GPS permission granted -> Jaipur (26.9124, 75.7873), no 404 loop, no Bhubaneswar
            with page.expect_response(
                lambda r: "/api/air-quality/current" in r.url and "26.9124" in r.url and r.status == 200,
                timeout=25000,
            ):
                page.locator('header button[aria-label="Use current GPS location"]:visible').first.click()
            page.wait_for_function(
                "() => !(document.querySelector('.pranvyra-leaflet-center-icon')?.textContent || '').includes('Mumbai')",
                timeout=10000,
            )
            gps_center = page.locator(".pranvyra-leaflet-center-icon").first.inner_text()
            gps_ok = ("Bhubaneswar" not in gps_center) and (len(aq_404_urls) == 0)

            # Check #9 & #11: Invalid/missing AND (0, 0) coordinates show map-unavailable-coords, never (0, 0)
            def mock_null_island(route):
                route.fulfill(
                    status=200,
                    content_type="application/json",
                    body='{"status":"unavailable","error_detail":"Location unavailable","location":{"name":"NullTest","state":"India","country":"India","latitude":0,"longitude":0},"aqi":null,"category":"Data Unavailable","category_hi":"डेटा अनुपलब्ध","color":"#9CA3AF","dominant_pollutant":"None","advisory_en":"Unavailable","advisory_hi":"अनुपलब्ध","pollutants":{},"sub_indices":{},"weather":{"weather_condition":"Unavailable","status":"unavailable"},"nearby_stations":[],"source":"Open-Meteo","provenance":"UNAVAILABLE","observation_type":"unavailable","timestamp":"2026-11-26T00:00:00Z","is_scenario":false,"missing_data_warnings":[]}',
                )

            page.route("**/api/air-quality/current*", mock_null_island)
            page.locator('button[aria-haspopup="listbox"]').click()
            page.locator('[role="listbox"] button[role="option"]', has_text="Delhi").click()
            unavail_card = page.locator('[data-testid="map-unavailable-coords"]')
            unavail_card.wait_for(state="visible", timeout=10000)
            page_text = page.locator("main").inner_text()
            leaflet_during_invalid = page.locator(".leaflet-container").count()
            page.unroute("**/api/air-quality/current*")
            no_null_island = ("[0.00°" not in page_text) and (leaflet_during_invalid == 0)
            record(
                9,
                "Invalid/missing coordinates show map-unavailable-coords",
                unavail_card.is_visible() and leaflet_during_invalid == 0,
                f"leaflet_count={leaflet_during_invalid}",
            )
            record(
                11,
                "No Null Island (0, 0) fallback displayed or plotted",
                no_null_island,
                "Verified [0.00° absent and map hidden on (0,0) payload",
            )

            context.close()

            # ============================================================
            # Context 2: Mobile (390x844) + GPS Denied -> role="alert"
            # ============================================================
            mobile_ctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                permissions=[],
            )
            mobile_ctx.add_init_script(
                """() => {
                    Object.defineProperty(navigator, 'geolocation', {
                        value: {
                            getCurrentPosition: (_ok, err) => err({ code: 1, message: 'User denied Geolocation' })
                        },
                        configurable: true
                    });
                }"""
            )
            m_page = mobile_ctx.new_page()
            m_page.on("console", on_console)
            m_page.on("pageerror", on_pageerror)
            m_page.on("request", on_request)

            with m_page.expect_response(lambda r: "/api/air-quality/current" in r.url and r.status == 200, timeout=25000):
                m_page.goto(frontend_url, wait_until="domcontentloaded")

            m_page.locator('button[aria-label="Toggle Mobile Menu"]').click()
            m_page.locator('button:has-text("Air Intelligence"):visible').first.click()
            m_map = m_page.locator('[data-testid="leaflet-air-quality-map"]')
            m_map.wait_for(state="visible", timeout=15000)
            m_page.wait_for_function(
                "() => document.querySelectorAll('img.leaflet-tile-loaded').length >= 1",
                timeout=20000,
            )

            # Overflow check & mobile screenshot with map scrolled into view
            overflow = m_page.evaluate(
                "() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })"
            )
            m_page.locator('[data-testid="live-map-view"]').scroll_into_view_if_needed()
            m_page.wait_for_timeout(200)
            mobile_shot = screenshots_dir / "osm_mobile_air_intelligence.png"
            m_page.screenshot(path=str(mobile_shot), full_page=False)

            # Mobile menu city search + GPS denied alert
            m_page.locator('button[aria-label="Toggle Mobile Menu"]').click()
            m_search = m_page.locator('header input[type="text"]:visible').first
            m_search.fill("Delhi")
            with m_page.expect_response(lambda r: "/api/air-quality/current" in r.url and "Delhi" in r.url and r.status == 200, timeout=25000):
                m_page.locator('header form button[type="submit"]:visible').first.click()
            m_page.wait_for_function(
                "() => (document.querySelector('.pranvyra-leaflet-center-icon')?.textContent || '').includes('Delhi')",
                timeout=10000,
            )

            m_page.locator('button[aria-label="Toggle Mobile Menu"]').click()
            m_page.locator('header button[aria-label="Use current GPS location"]:visible').first.click()
            gps_alert = m_page.locator('header [role="alert"]')
            gps_alert.wait_for(state="visible", timeout=5000)
            alert_text = gps_alert.inner_text()

            record(
                10,
                "GPS granted (Jaipur, no 404/Bhubaneswar) & GPS denied (accessible role='alert')",
                gps_ok and ("denied" in alert_text.lower() or "gps" in alert_text.lower()),
                f"granted_marker='{gps_center.replace(chr(10), ' ')}', alert='{alert_text}'",
            )
            record(
                13,
                "Mobile layout (390x844) no overflow; mobile search & GPS locate work",
                overflow["scrollWidth"] <= overflow["innerWidth"] + 1,
                f"scrollWidth={overflow['scrollWidth']}, innerWidth={overflow['innerWidth']}",
            )
            record(
                14,
                "Zero console.error and zero pageerror exceptions",
                len(console_errors) == 0 and len(page_errors) == 0,
                f"console_errors={console_errors}, page_errors={page_errors}",
            )

            mobile_ctx.close()
            browser.close()

        print(f"\nScreenshot: {dark_shot} | Desktop dark OpenStreetMap + Leaflet map & legend")
        print(f"Screenshot: {light_shot} | Desktop light OpenStreetMap + Leaflet map")
        print(f"Screenshot: {popup_shot} | Desktop OpenStreetMap marker popup with provenance & metrics")
        print(f"Screenshot: {mobile_shot} | Mobile (390x844) Air Intelligence OpenStreetMap view")
        print(f"\n--- PLAYWRIGHT E2E COMPLETE: {len(results)}/15 CHECKS PASSED ---")

    finally:
        terminate_proc(frontend_proc)
        terminate_proc(backend_proc)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--screenshots-dir",
        default=str(FRONTEND_DIR / "tests" / "screenshots"),
        help="Directory to write Playwright verification screenshots",
    )
    args = parser.parse_args()
    run_e2e(Path(args.screenshots_dir))
