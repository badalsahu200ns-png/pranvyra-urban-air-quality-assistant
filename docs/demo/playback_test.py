import os
import subprocess
import json

DEMO_DIR = os.path.dirname(os.path.abspath(__file__))
MP4_PATH = os.path.join(DEMO_DIR, "PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4")

def test_playback_segment(start_time, duration, label):
    print(f"\n--- Testing Playback Segment: {label} (Start: {start_time}s, Duration: {duration}s) ---")
    cmd = [
        "ffmpeg", "-v", "error",
        "-ss", str(start_time),
        "-t", str(duration),
        "-i", MP4_PATH,
        "-f", "null", "-"
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode == 0 and len(res.stderr.strip()) == 0:
        print(f"[PASSED] Segment '{label}' decodes cleanly with 0 errors.")
        return True
    else:
        print(f"[FAILED] Segment '{label}' errors:\n{res.stderr}")
        return False

def full_integrity_test():
    print(f"\n--- Testing Full Video Integrity (0.0s to 384.97s) ---")
    cmd = [
        "ffmpeg", "-v", "error",
        "-i", MP4_PATH,
        "-f", "null", "-"
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode == 0 and len(res.stderr.strip()) == 0:
        print(f"[PASSED] Entire 385-second file decodes completely with 0 stream/container errors!")
        return True
    else:
        print(f"[FAILED] Integrity errors:\n{res.stderr}")
        return False

def main():
    print("=" * 70)
    print("AUTOMATED PLAYBACK & STREAM INTEGRITY TEST")
    print(f"Target: {MP4_PATH}")
    print("=" * 70)
    
    seg1 = test_playback_segment(0, 30, "First 30 Seconds (Intro & Dashboard)")
    seg2 = test_playback_segment(180, 30, "Middle 30 Seconds (AI Copilot & Hybrid AI)")
    seg3 = test_playback_segment(355, 30, "Final 30 Seconds (Conclusion & Links)")
    full = full_integrity_test()
    
    all_passed = seg1 and seg2 and seg3 and full
    print("\n" + "=" * 70)
    if all_passed:
        print("ALL PLAYBACK INTEGRITY CHECKS PASSED SUCCESSFULLY (100% DECODABILITY).")
    else:
        print("SOME PLAYBACK CHECKS FAILED.")
    print("=" * 70)

if __name__ == "__main__":
    main()
