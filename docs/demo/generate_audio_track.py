import asyncio
import os
import subprocess
import numpy as np
import scipy.io.wavfile as wavfile
import edge_tts

# Audio settings
SAMPLE_RATE = 44100
TOTAL_DURATION = 385.0 # Seconds matching PRANVYRA_COMPLETE_DEMO.mp4 (06:24.97)
TOTAL_SAMPLES = int(SAMPLE_RATE * TOTAL_DURATION)

VOICE = "en-IN-PrabhatNeural"
OUTPUT_DIR = os.path.dirname(os.path.abspath(__file__))
CLIPS_DIR = os.path.join(OUTPUT_DIR, "voice_clips")
os.makedirs(CLIPS_DIR, exist_ok=True)

# 15 Scenes with exact timestamps and script
SCENES = [
    {
        "id": 1,
        "name": "Introduction & Overview Dashboard",
        "start": 2.0,
        "text": "Welcome to PRANVYRA — your intelligent urban air quality assistant. Air pollution is more than an environmental challenge. It directly affects our daily routines, family health, and quality of life. PRANVYRA transforms air quality information into practical, personalized actions."
    },
    {
        "id": 2,
        "name": "Air Quality Intelligence",
        "start": 27.0,
        "text": "With Air Intelligence, users can understand their surrounding air quality, explore multi-pollutant indicators, and access relevant environmental insights. The platform helps turn complex environmental information into understandable decisions."
    },
    {
        "id": 3,
        "name": "Live CAAQMS Ground Map",
        "start": 52.0,
        "text": "The interactive map helps users explore air quality information geographically. Citizens can examine nearby monitoring stations, view pollutant sub-indices, and check real-time air quality across urban localities."
    },
    {
        "id": 4,
        "name": "Weather & Dispersion Context",
        "start": 77.0,
        "text": "Weather Intelligence adds important context by helping users understand how changing atmospheric conditions can influence pollution dispersion, surface inversions, and outdoor exposure."
    },
    {
        "id": 5,
        "name": "Family Air Guardian",
        "start": 97.0,
        "text": "Family Air Guardian helps users make more informed decisions for their household routines. It connects environmental conditions with practical recommendations to support everyday family protection."
    },
    {
        "id": 6,
        "name": "Indoor Room Check & Air Audit",
        "start": 122.0,
        "text": "Indoor Room Check brings attention to the air we breathe inside our homes. Users can explore indoor air improvement strategies and practical ways to create healthier indoor environments."
    },
    {
        "id": 7,
        "name": "Daily Routine Optimizer",
        "start": 142.0,
        "text": "The Daily Routine Optimizer helps users plan daily activities around environmental conditions, identifying safe windows for outdoor exercise and daily commutes."
    },
    {
        "id": 8,
        "name": "Clean Route Planner",
        "start": 162.0,
        "text": "Clean Route Planner supports more informed route choices, helping users consider personal exposure and air quality variations while planning their daily journeys."
    },
    {
        "id": 9,
        "name": "AI Copilot",
        "start": 187.0,
        "text": "PRANVYRA also integrates an AI-powered conversational assistant to make environmental information easier to understand, answering questions grounded in authoritative air quality data."
    },
    {
        "id": 10,
        "name": "Hybrid AI Architecture",
        "start": 212.0,
        "text": "Its hybrid AI architecture is designed to use on-device and cloud intelligence where supported and configured. Powered by Firebase AI Logic, requests leverage local Chrome Gemini Nano models for instant private inference, with resilient cloud fallback."
    },
    {
        "id": 11,
        "name": "Hybrid AI Initialization Centre",
        "start": 247.0,
        "text": "The Hybrid AI Initialization Centre enables gesture-triggered on-device model setup, offering full visibility into download progress, verified App Check origins, and transparent inference source reporting."
    },
    {
        "id": 12,
        "name": "Community Action",
        "start": 277.0,
        "text": "Beyond individual decisions, PRANVYRA encourages community awareness and meaningful environmental action. Citizens can report localized pollution concerns, which are transparently tracked."
    },
    {
        "id": 13,
        "name": "Sustainability Impact Tracker",
        "start": 302.0,
        "text": "Its sustainability features help users understand and track their collective contributions, measuring avoided emissions and positive environmental impacts."
    },
    {
        "id": 14,
        "name": "Persistent Voice Assistant",
        "start": 322.0,
        "text": "With voice interaction, users can access the platform through a more natural, hands-free experience, supported by bilingual speech synthesis and conversational intelligence."
    },
    {
        "id": 15,
        "name": "Conclusion & Public Availability",
        "start": 347.0,
        "text": "PRANVYRA brings together environmental intelligence, artificial intelligence, family protection, and actionable insights in one platform. Our vision is simple: understand the air around us, make smarter everyday decisions, and build healthier urban communities. PRANVYRA — breathe smarter, live better."
    }
]

async def generate_voice_clips():
    print(f"Generating {len(SCENES)} voiceover clips using voice: {VOICE}...")
    clip_durations = []
    
    for s in SCENES:
        clip_id = s["id"]
        mp3_path = os.path.join(CLIPS_DIR, f"scene_{clip_id:02d}.mp3")
        wav_path = os.path.join(CLIPS_DIR, f"scene_{clip_id:02d}.wav")
        
        # Edge TTS Communicate
        communicate = edge_tts.Communicate(s["text"], voice=VOICE, rate="+0%", pitch="+0Hz")
        await communicate.save(mp3_path)
        
        # Convert to 44.1kHz mono WAV
        cmd = [
            "ffmpeg", "-y", "-i", mp3_path,
            "-ar", str(SAMPLE_RATE), "-ac", "1",
            wav_path
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        
        # Read duration
        sr, data = wavfile.read(wav_path)
        duration = len(data) / sr
        clip_durations.append({
            "id": clip_id,
            "name": s["name"],
            "start": s["start"],
            "duration": duration,
            "end": s["start"] + duration,
            "wav_path": wav_path
        })
        print(f"Scene {clip_id:02d}: {s['name'][:30]:<30} Start: {s['start']:5.1f}s | Duration: {duration:4.1f}s | End: {s['start']+duration:5.1f}s")
        
    return clip_durations

def build_speech_timeline(clips):
    print("Building full speech timeline...")
    speech_track = np.zeros(TOTAL_SAMPLES, dtype=np.float32)
    voice_mask = np.zeros(TOTAL_SAMPLES, dtype=np.float32)
    
    for c in clips:
        sr, data = wavfile.read(c["wav_path"])
        # convert int16 to float32 (-1.0 to 1.0)
        if data.dtype == np.int16:
            data = data.astype(np.float32) / 32768.0
        elif data.dtype == np.int32:
            data = data.astype(np.float32) / 2147483648.0
            
        start_idx = int(c["start"] * SAMPLE_RATE)
        clip_len = len(data)
        end_idx = min(start_idx + clip_len, TOTAL_SAMPLES)
        actual_len = end_idx - start_idx
        
        speech_track[start_idx:end_idx] += data[:actual_len]
        # Mark voice mask with lead-in and tail margin for ducking
        lead_idx = max(0, start_idx - int(0.2 * SAMPLE_RATE))
        tail_idx = min(TOTAL_SAMPLES, end_idx + int(0.4 * SAMPLE_RATE))
        voice_mask[lead_idx:tail_idx] = 1.0
        
    # Smooth the voice mask with a Gaussian / moving average filter for smooth ducking
    window_size = int(0.6 * SAMPLE_RATE) # 600ms transition
    window = np.ones(window_size) / window_size
    smoothed_mask = np.convolve(voice_mask, window, mode='same')
    smoothed_mask = np.clip(smoothed_mask, 0.0, 1.0)
    
    return speech_track, smoothed_mask

def synthesize_ambient_music(total_duration, sample_rate):
    print(f"Synthesizing high-quality corporate ambient music track ({total_duration}s)...")
    t = np.linspace(0, total_duration, int(total_duration * sample_rate), endpoint=False)
    
    # Chord progression: A major - F#m - D major - E major ambient pad progression
    # Frequencies:
    # A maj: A2 (110.0), C#3 (138.59), E3 (164.81), A3 (220.0), E4 (329.63)
    # F# min: F#2 (92.50), A2 (110.0), C#3 (138.59), F#3 (185.00), C#4 (277.18)
    # D maj: D2 (73.42), A2 (110.0), D3 (146.83), F#3 (185.00), A3 (220.0)
    # E maj: E2 (82.41), B2 (123.47), E3 (164.81), G#3 (207.65), B3 (246.94)
    
    chord_duration = 16.0 # 16 seconds per chord
    chords = [
        [110.0, 138.59, 164.81, 220.0, 329.63, 440.0],
        [92.50, 110.0, 138.59, 185.00, 277.18, 370.0],
        [73.42, 110.0, 146.83, 185.00, 220.0, 293.66],
        [82.41, 123.47, 164.81, 207.65, 246.94, 329.63],
    ]
    
    left = np.zeros_like(t, dtype=np.float32)
    right = np.zeros_like(t, dtype=np.float32)
    
    num_chords = int(np.ceil(total_duration / chord_duration))
    
    for i in range(num_chords):
        c_idx = i % len(chords)
        chord_freqs = chords[c_idx]
        
        t_start = i * chord_duration
        t_end = min((i + 1) * chord_duration + 3.0, total_duration) # 3s crossfade
        idx_start = int(t_start * sample_rate)
        idx_end = int(t_end * sample_rate)
        seg_len = idx_end - idx_start
        
        if seg_len <= 0 or idx_start >= len(t):
            break
            
        t_seg = t[idx_start:idx_end] - t_start
        
        # Envelope: soft attack (2s), sustain, soft release (3s)
        env = np.ones(seg_len, dtype=np.float32)
        attack_len = int(2.0 * sample_rate)
        if seg_len > attack_len:
            env[:attack_len] = 0.5 * (1 - np.cos(np.pi * np.arange(attack_len) / attack_len))
        release_len = int(3.0 * sample_rate)
        if seg_len > release_len:
            env[-release_len:] = 0.5 * (1 + np.cos(np.pi * np.arange(release_len) / release_len))
            
        # Add harmonic voices with gentle chorus detuning and stereo spread
        for fi, f in enumerate(chord_freqs):
            amp = 0.15 / (1.0 + fi * 0.4)
            # Left: slight negative detune (-0.15 Hz), subtle LFO vibrato
            v_l = amp * np.sin(2 * np.pi * (f - 0.12) * t_seg + 0.3 * np.sin(2 * np.pi * 0.2 * t_seg))
            # Right: slight positive detune (+0.12 Hz)
            v_r = amp * np.sin(2 * np.pi * (f + 0.15) * t_seg + 0.3 * np.cos(2 * np.pi * 0.25 * t_seg))
            
            # Subtle octave harmonic
            h_l = (amp * 0.25) * np.sin(2 * np.pi * (f * 2.01) * t_seg)
            h_r = (amp * 0.25) * np.sin(2 * np.pi * (f * 1.99) * t_seg)
            
            left[idx_start:idx_end] += (v_l + h_l) * env
            right[idx_start:idx_end] += (v_r + h_r) * env
            
    # Add subtle rhythmic acoustic warm pulse (soft plucked sine harmonics every 2 seconds)
    pulse_times = np.arange(0, total_duration, 2.0)
    for pt in pulse_times:
        p_idx = int(pt * sample_rate)
        p_len = int(1.2 * sample_rate)
        if p_idx + p_len < len(t):
            t_pulse = np.linspace(0, 1.2, p_len, endpoint=False)
            decay = np.exp(-3.5 * t_pulse)
            freq_p = 440.0 if int(pt / 4.0) % 2 == 0 else 329.63
            bell_l = 0.04 * decay * np.sin(2 * np.pi * freq_p * t_pulse)
            bell_r = 0.04 * decay * np.sin(2 * np.pi * (freq_p * 1.002) * t_pulse)
            left[p_idx:p_idx+p_len] += bell_l
            right[p_idx:p_idx+p_len] += bell_r
            
    # Global fade in (2.0s) and fade out (4.0s)
    fade_in_len = int(2.0 * sample_rate)
    left[:fade_in_len] *= np.linspace(0, 1, fade_in_len)
    right[:fade_in_len] *= np.linspace(0, 1, fade_in_len)
    
    fade_out_len = int(4.0 * sample_rate)
    left[-fade_out_len:] *= np.linspace(1, 0, fade_out_len)
    right[-fade_out_len:] *= np.linspace(1, 0, fade_out_len)
    
    # Normalize music bed to -12 dB peak before ducking
    max_amp = max(np.max(np.abs(left)), np.max(np.abs(right)), 1e-6)
    target_peak = 0.25 # ~ -12 dBFS
    left = (left / max_amp) * target_peak
    right = (right / max_amp) * target_peak
    
    return np.vstack([left, right]).T

def mix_tracks(speech_mono, music_stereo, ducking_mask):
    print("Mixing speech with dynamically ducked background music...")
    # Ducking parameters:
    # When mask == 1.0 (speech active): music gain = -18 dB (factor ~0.125)
    # When mask == 0.0 (silence): music gain = 0 dB (factor 1.0 relative to music bed)
    ducking_attenuation = 0.12  # -18.4 dB
    
    # Calculate per-sample music gain envelope
    music_gain = 1.0 - ducking_mask * (1.0 - ducking_attenuation)
    music_gain = music_gain[:, np.newaxis] # (N, 1) for stereo broadcast
    
    ducked_music = music_stereo * music_gain
    
    # Speech stereo expansion (centered, high clarity)
    speech_stereo = np.vstack([speech_mono, speech_mono]).T
    
    # Boost speech slightly for broadcast clarity
    speech_stereo *= 1.35
    
    # Master mix
    mixed = speech_stereo + ducked_music
    
    # Master Limiter / Normalization: target peak -1.0 dBFS (0.89)
    peak = np.max(np.abs(mixed))
    print(f"Pre-normalized peak amplitude: {peak:.4f}")
    if peak > 0.0:
        mixed = (mixed / peak) * 0.89
        
    return mixed

async def main():
    print("=" * 70)
    print("PRANVYRA AUDIO PRODUCTION PIPELINE")
    print("=" * 70)
    
    # 1. Synthesize voice clips
    clips = await generate_voice_clips()
    
    # 2. Build speech track & ducking mask
    speech_track, ducking_mask = build_speech_timeline(clips)
    
    # 3. Synthesize ambient music bed
    music_bed = synthesize_ambient_music(TOTAL_DURATION, SAMPLE_RATE)
    
    # 4. Mix
    final_master = mix_tracks(speech_track, music_bed, ducking_mask)
    
    # 5. Export master audio WAV
    master_wav = os.path.join(OUTPUT_DIR, "PRANVYRA_MASTER_AUDIO.wav")
    final_master_int16 = (final_master * 32767.0).astype(np.int16)
    wavfile.write(master_wav, SAMPLE_RATE, final_master_int16)
    print(f"Master audio track exported: {master_wav} ({os.path.getsize(master_wav):,} bytes)")
    
    # 6. Mux with original video using FFmpeg
    video_in = os.path.join(OUTPUT_DIR, "PRANVYRA_COMPLETE_DEMO.mp4")
    video_out = os.path.join(OUTPUT_DIR, "PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4")
    
    print(f"\nMuxing audio into video without re-encoding visuals (-c:v copy)...")
    cmd_mux = [
        "ffmpeg", "-y",
        "-i", video_in,
        "-i", master_wav,
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        video_out
    ]
    res = subprocess.run(cmd_mux, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"FFmpeg muxing error:\n{res.stderr}")
        raise RuntimeError("FFmpeg muxing failed.")
        
    print(f"SUCCESS! Output demo with audio created: {video_out}")
    print(f"Output file size: {os.path.getsize(video_out):,} bytes")

if __name__ == "__main__":
    asyncio.run(main())
