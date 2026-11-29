import os
import sys
import time
import subprocess
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT / "backend"
FRONTEND_DIR = ROOT / "frontend"
SCREENSHOTS_DIR = ROOT / "docs" / "screenshots"

def wait_for_url(url: str, timeout: float = 30.0):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status < 500:
                    return True
        except Exception:
            time.sleep(0.5)
    return False

def main():
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)

    # Start FastAPI backend
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=str(BACKEND_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    # Start Vite preview server for built frontend
    preview_proc = subprocess.Popen(
        ["npm.cmd", "run", "preview", "--", "--port", "4173", "--host", "127.0.0.1"],
        cwd=str(FRONTEND_DIR),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        print("Waiting for backend on http://127.0.0.1:8000/health...")
        if not wait_for_url("http://127.0.0.1:8000/health", timeout=15):
            print("Warning: Backend health check timed out, proceeding...")

        print("Waiting for frontend on http://127.0.0.1:4173...")
        if not wait_for_url("http://127.0.0.1:4173", timeout=15):
            raise RuntimeError("Frontend server failed to start")

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, channel="msedge")
            
            # Desktop Context
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()
            page.goto("http://127.0.0.1:4173", wait_until="networkidle")
            time.sleep(2)

            # 01 Overview
            page.screenshot(path=str(SCREENSHOTS_DIR / "01_overview_dashboard.png"), full_page=False)
            print("Captured 01_overview_dashboard.png")

            # 02 Air Intelligence
            page.get_by_role("button", name="Air Intelligence", exact=True).click()
            time.sleep(2)
            page.screenshot(path=str(SCREENSHOTS_DIR / "02_air_intelligence.png"), full_page=False)
            print("Captured 02_air_intelligence.png")

            # 03 Map focus
            map_elem = page.locator(".leaflet-container, .maplibregl-map, [aria-label*='map']").first
            if map_elem.count() > 0:
                map_elem.screenshot(path=str(SCREENSHOTS_DIR / "03_air_quality_map.png"))
            else:
                page.screenshot(path=str(SCREENSHOTS_DIR / "03_air_quality_map.png"))
            print("Captured 03_air_quality_map.png")

            # 04 Weather Intelligence
            page.get_by_role("button", name="Overview", exact=True).click()
            time.sleep(1)
            weather_card = page.locator("text=Live Temperature & Weather").first
            if weather_card.count() > 0:
                weather_card.scroll_into_view_if_needed()
                time.sleep(1)
            page.screenshot(path=str(SCREENSHOTS_DIR / "04_weather_intelligence.png"))
            print("Captured 04_weather_intelligence.png")

            # 05 Family Defense
            page.get_by_role("button", name="Family Planner", exact=True).click()
            time.sleep(1.5)
            page.screenshot(path=str(SCREENSHOTS_DIR / "05_family_air_guardian.png"))
            print("Captured 05_family_air_guardian.png")

            # 06 Indoor Air Audit
            page.get_by_role("button", name="Indoor Air", exact=True).click()
            time.sleep(1.5)
            page.screenshot(path=str(SCREENSHOTS_DIR / "06_indoor_room_check.png"))
            print("Captured 06_indoor_room_check.png")

            # 07 Daily Routine Optimizer
            page.get_by_role("button", name="Daily Routine", exact=True).click()
            time.sleep(1.5)
            page.screenshot(path=str(SCREENSHOTS_DIR / "07_daily_routine_optimizer.png"))
            print("Captured 07_daily_routine_optimizer.png")

            # 08 Clean Route Planner (Inside Air Intelligence)
            page.get_by_role("button", name="Air Intelligence", exact=True).click()
            time.sleep(1.5)
            route_card = page.locator("text=Exposure-Aware Clean Route Planner").first
            if route_card.count() > 0:
                route_card.scroll_into_view_if_needed()
                time.sleep(1)
            page.screenshot(path=str(SCREENSHOTS_DIR / "08_clean_route_planner.png"))
            print("Captured 08_clean_route_planner.png")

            # 09 Sustainability Impact
            page.get_by_role("button", name="Sustainability Tracker", exact=True).click()
            time.sleep(1.5)
            page.screenshot(path=str(SCREENSHOTS_DIR / "09_sustainability_impact.png"))
            print("Captured 09_sustainability_impact.png")

            # 10 AI Copilot
            page.get_by_role("button", name="AI Copilot", exact=True).click()
            time.sleep(1.5)
            page.screenshot(path=str(SCREENSHOTS_DIR / "10_ai_copilot.png"))
            print("Captured 10_ai_copilot.png")

            # 11 Hybrid Intelligence
            page.get_by_role("button", name="Hybrid Intelligence", exact=True).click()
            time.sleep(1.5)
            page.screenshot(path=str(SCREENSHOTS_DIR / "11_hybrid_intelligence.png"))
            print("Captured 11_hybrid_intelligence.png")

            # 12 Hybrid Initialization Center
            init_btn = page.locator("text=INITIALIZE ON-DEVICE AI").first
            if init_btn.count() > 0:
                init_btn.scroll_into_view_if_needed()
                time.sleep(1)
            page.screenshot(path=str(SCREENSHOTS_DIR / "12_hybrid_initialization.png"))
            print("Captured 12_hybrid_initialization.png")

            # 15 Community Action
            page.get_by_role("button", name="Community", exact=True).click()
            time.sleep(1.5)
            page.screenshot(path=str(SCREENSHOTS_DIR / "15_community_action.png"))
            print("Captured 15_community_action.png")

            # 16 Voice Assistant Modal
            page.locator("button[aria-label*='Voice'], button:has-text('Talk to PRANVYRA')").first.click()
            time.sleep(2)
            page.screenshot(path=str(SCREENSHOTS_DIR / "16_voice_assistant.png"))
            print("Captured 16_voice_assistant.png")

            # Close desktop page
            page.close()
            context.close()

            # 17 Mobile Dashboard
            mobile_context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
            mob_page = mobile_context.new_page()
            mob_page.goto("http://127.0.0.1:4173", wait_until="networkidle")
            time.sleep(2)
            mob_page.screenshot(path=str(SCREENSHOTS_DIR / "17_mobile_dashboard.png"))
            print("Captured 17_mobile_dashboard.png")

            mob_page.close()
            mobile_context.close()
            browser.close()

        print("All screenshots successfully captured!")
    finally:
        preview_proc.terminate()
        backend_proc.terminate()

if __name__ == "__main__":
    main()
