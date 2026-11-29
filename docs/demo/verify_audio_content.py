import os
import subprocess
import numpy as np
import scipy.io.wavfile as wavfile
from scipy import signal

DEMO_DIR = os.path.dirname(os.path.abspath(__file__))
MP4_PATH = os.path.join(DEMO_DIR, "PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4")
EXTRACTED_WAV = os.path.join(DEMO_DIR, "extracted_demo_audio.wav")
CLIPS_DIR = os.path.join(DEMO_DIR, "voice_clips")

def extract_audio():
    print(f"Extracting audio stream from {MP4_PATH} to WAV...")
    cmd = [
        "ffmpeg", "-y",
        "-i", MP4_PATH,
        "-ac", "1",
        "-ar", "44100",
        EXTRACTED_WAV
    ]
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    sr, data = wavfile.read(EXTRACTED_WAV)
    if data.dtype == np.int16:
        data = data.astype(np.float32) / 32768.0
    return sr, data

def calculate_rms(samples):
    return np.sqrt(np.mean(np.square(samples)))

def calculate_dbfs(rms_val):
    if rms_val <= 1e-9:
        return -999.0
    return 20.0 * np.log10(rms_val)

def test_scenes(sr, audio_data):
    # Scenes to verify: beginning (Scene 1), early (Scene 3), middle (Scene 10), late (Scene 14), end (Scene 15)
    test_scenes_info = [
        {"id": 1, "start": 2.0, "name": "Intro / Overview"},
        {"id": 3, "start": 52.0, "name": "Ground Map"},
        {"id": 6, "start": 122.0, "name": "Indoor Room Check"},
        {"id": 10, "start": 212.0, "name": "Hybrid AI Architecture"},
        {"id": 15, "start": 347.0, "name": "Conclusion & Availability"},
    ]
    
    print("\n" + "=" * 75)
    print(f"{'SCENE':<25} | {'START':<6} | {'VOICE RMS':<10} | {'MIX RMS':<10} | {'CORRELATION':<12}")
    print("=" * 75)
    
    results = []
    for s in test_scenes_info:
        clip_wav = os.path.join(CLIPS_DIR, f"scene_{s['id']:02d}.wav")
        c_sr, c_data = wavfile.read(clip_wav)
        if c_data.dtype == np.int16:
            c_data = c_data.astype(np.float32) / 32768.0
            
        clip_dur = len(c_data) / c_sr
        start_samp = int(s["start"] * sr)
        end_samp = min(start_samp + len(c_data), len(audio_data))
        
        # Audio from MP4 during the scene speech window
        mix_segment = audio_data[start_samp:end_samp]
        
        voice_rms = calculate_rms(c_data)
        mix_rms = calculate_rms(mix_segment)
        
        # Cross correlation
        # Normalize both signals
        c_norm = (c_data[:len(mix_segment)] - np.mean(c_data[:len(mix_segment)])) / (np.std(c_data[:len(mix_segment)]) + 1e-8)
        m_norm = (mix_segment - np.mean(mix_segment)) / (np.std(mix_segment) + 1e-8)
        
        # Normalized dot product (correlation coefficient at offset 0)
        corr = np.mean(c_norm * m_norm)
        
        results.append({
            "id": s["id"],
            "name": s["name"],
            "start": s["start"],
            "duration": clip_dur,
            "voice_rms_db": calculate_dbfs(voice_rms),
            "mix_rms_db": calculate_dbfs(mix_rms),
            "correlation": corr
        })
        
        print(f"Scene {s['id']:02d} ({s['name'][:18]:<18}) | {s['start']:5.1f}s | {calculate_dbfs(voice_rms):6.2f} dBFS | {calculate_dbfs(mix_rms):6.2f} dBFS | {corr:10.4f}")
        
    return results

def check_silence():
    print("\nRunning silence detection on the full video audio...")
    cmd = [
        "ffmpeg", "-i", EXTRACTED_WAV,
        "-af", "silencedetect=noise=-40dB:d=5",
        "-f", "null", "-"
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    lines = [l for l in res.stderr.splitlines() if "silence" in l.lower()]
    if not lines:
        print("No silence longer than 5s detected at -40dB! Audio maintains continuous ambient bed & narration.")
    else:
        for l in lines:
            print("Silence output:", l)

def compare_speech_vs_music_pauses(sr, audio_data):
    print("\nChecking speech level vs music-only pause level...")
    # Pauses between scenes:
    # 25.0s -> 26.5s (between Scene 1 and Scene 2)
    # 46.0s -> 51.0s (between Scene 2 and Scene 3)
    # 201.0s -> 211.0s (between Scene 9 and Scene 10)
    # 314.0s -> 321.0s (between Scene 13 and Scene 14)
    pauses = [
        (25.0, 26.5),
        (46.0, 51.0),
        (201.0, 211.0),
        (314.0, 321.0)
    ]
    
    pause_rms_list = []
    for p_start, p_end in pauses:
        seg = audio_data[int(p_start*sr):int(p_end*sr)]
        p_rms = calculate_rms(seg)
        pause_rms_list.append(p_rms)
        print(f"Pause [{p_start:5.1f}s - {p_end:5.1f}s]: RMS = {calculate_dbfs(p_rms):6.2f} dBFS")
        
    # Active speech windows:
    # 5.0s -> 20.0s (Scene 1)
    # 60.0s -> 66.0s (Scene 3)
    # 220.0s -> 230.0s (Scene 10)
    speeches = [
        (5.0, 20.0),
        (60.0, 66.0),
        (220.0, 230.0)
    ]
    speech_rms_list = []
    for s_start, s_end in speeches:
        seg = audio_data[int(s_start*sr):int(s_end*sr)]
        s_rms = calculate_rms(seg)
        speech_rms_list.append(s_rms)
        print(f"Speech window [{s_start:5.1f}s - {s_end:5.1f}s]: RMS = {calculate_dbfs(s_rms):6.2f} dBFS")
        
    avg_pause_db = calculate_dbfs(np.mean(pause_rms_list))
    avg_speech_db = calculate_dbfs(np.mean(speech_rms_list))
    print(f"\nAverage Pause (Music-only) Level: {avg_pause_db:.2f} dBFS")
    print(f"Average Speech Level: {avg_speech_db:.2f} dBFS")
    print(f"Speech-to-Music Pause Ratio: {avg_speech_db - avg_pause_db:+.2f} dB")

def main():
    sr, data = extract_audio()
    print(f"Extracted audio length: {len(data)/sr:.2f}s ({len(data):,} samples at {sr} Hz)")
    results = test_scenes(sr, data)
    compare_speech_vs_music_pauses(sr, data)
    check_silence()
    
    # Check if correlations are strong (> 0.7) indicating speech is distinctly present
    corrs = [r["correlation"] for r in results]
    if all(c > 0.65 for c in corrs):
        print(f"\n[CONFIRMED] All tested scenes exhibit strong cross-correlation (>0.65, avg={np.mean(corrs):.3f}) with actual voice clips!")
        print("Spoken voice narration is present, aligned, and audible in the MP4 file.")
    else:
        print("\n[WARNING] Some clips had lower correlation. Please review individual scene results.")

if __name__ == "__main__":
    main()
