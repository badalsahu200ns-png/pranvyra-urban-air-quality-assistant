import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCREENSHOTS_DIR = ROOT / "docs" / "screenshots"
DEMO_DIR = ROOT / "docs" / "demo"
OUTPUT_MP4 = DEMO_DIR / "PRANVYRA_COMPLETE_DEMO.mp4"

# Sequence of slides (screenshot name, duration in seconds)
SLIDES = [
    ("01_overview_dashboard.png", 25),
    ("02_air_intelligence.png", 25),
    ("03_air_quality_map.png", 25),
    ("04_weather_intelligence.png", 20),
    ("05_family_air_guardian.png", 25),
    ("06_indoor_room_check.png", 20),
    ("07_daily_routine_optimizer.png", 20),
    ("08_clean_route_planner.png", 25),
    ("10_ai_copilot.png", 25),
    ("11_hybrid_intelligence.png", 35),
    ("12_hybrid_initialization.png", 30),
    ("15_community_action.png", 25),
    ("09_sustainability_impact.png", 20),
    ("16_voice_assistant.png", 25),
    ("17_mobile_dashboard.png", 20),
]

def main():
    concat_file = DEMO_DIR / "concat_list.txt"
    with open(concat_file, "w", encoding="utf-8") as f:
        for img_name, dur in SLIDES:
            img_path = (SCREENSHOTS_DIR / img_name).resolve()
            if img_path.exists():
                # Write file in ffmpeg concat format
                f.write(f"file '{img_path.as_posix()}'\n")
                f.write(f"duration {dur}\n")
        # Final image repeat for last duration
        last_img = (SCREENSHOTS_DIR / SLIDES[-1][0]).resolve()
        f.write(f"file '{last_img.as_posix()}'\n")

    cmd = [
        "ffmpeg",
        "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", str(concat_file),
        "-vf", "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,format=yuv420p",
        "-r", "30",
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        str(OUTPUT_MP4),
    ]

    print("Rendering PRANVYRA demonstration video via FFmpeg...")
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("FFmpeg error:", res.stderr)
        return False

    print(f"Video rendered successfully: {OUTPUT_MP4}")
    if OUTPUT_MP4.exists():
        print(f"File size: {OUTPUT_MP4.stat().st_size} bytes")
    return True

if __name__ == "__main__":
    main()
