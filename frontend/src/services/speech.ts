/**
 * Modular Voice & Speech Engine for PRANVYRA.
 * Supports SpeechRecognition (STT) and SpeechSynthesis (TTS)
 * in Indian English, Hindi, Hinglish, and Regional Indian Languages:
 * Odia, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi.
 * Implements real-time turn-taking, interruption detection, and four-tier fallback.
 */

export const REGIONAL_INDIAN_LANG_MAP: Record<string, { code: string; name: string }> = {
  hi: { code: 'hi-IN', name: 'Hindi (हिन्दी)' },
  en: { code: 'en-IN', name: 'Indian English' },
  or: { code: 'or-IN', name: 'Odia (ଓଡ଼ିଆ)' },
  bn: { code: 'bn-IN', name: 'Bengali (বাংলা)' },
  ta: { code: 'ta-IN', name: 'Tamil (தமிழ்)' },
  te: { code: 'te-IN', name: 'Telugu (తెలుగు)' },
  mr: { code: 'mr-IN', name: 'Marathi (मराठी)' },
  gu: { code: 'gu-IN', name: 'Gujarati (ગુજરાતી)' },
  kn: { code: 'kn-IN', name: 'Kannada (ಕನ್ನಡ)' },
  ml: { code: 'ml-IN', name: 'Malayalam (മലയാളം)' },
  pa: { code: 'pa-IN', name: 'Punjabi (ਪੰਜਾਬੀ)' },
};

export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  availableVoices: SpeechSynthesisVoice[];
  supportsHindiVoice: boolean;
  supportsIndianEnglishVoice: boolean;
  supportedRegionalVoices: string[];
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function detectSpeechCapabilities(): SpeechCapabilities {
  const recognitionSupported = typeof window !== 'undefined' && 
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  
  const synthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  let availableVoices: SpeechSynthesisVoice[] = [];
  let supportsHindiVoice = false;
  let supportsIndianEnglishVoice = false;
  const supportedRegionalVoices: string[] = [];

  if (synthesisSupported) {
    try {
      availableVoices = window.speechSynthesis.getVoices();
      availableVoices.forEach((voice) => {
        const lang = voice.lang.toLowerCase();
        if (lang.includes('hi')) supportsHindiVoice = true;
        if (lang.includes('en-in') || lang.includes('en_in')) supportsIndianEnglishVoice = true;
        
        Object.entries(REGIONAL_INDIAN_LANG_MAP).forEach(([key, info]) => {
          if (lang.includes(info.code.toLowerCase()) || lang.includes(key)) {
            if (!supportedRegionalVoices.includes(info.name)) {
              supportedRegionalVoices.push(info.name);
            }
          }
        });
      });
    } catch (e) {
      console.warn('Speech synthesis voice inspection error', e);
    }
  }

  return {
    recognitionSupported,
    synthesisSupported,
    availableVoices,
    supportsHindiVoice,
    supportsIndianEnglishVoice,
    supportedRegionalVoices,
  };
}

export async function checkMicrophonePermission(): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  if (navigator.permissions && navigator.permissions.query) {
    try {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      return status.state;
    } catch {
      // Some browsers don't support microphone query; proceed to prompt
    }
  }
  return 'prompt';
}

export class SpeechEngine {
  private recognition: any = null;
  private isListening: boolean = false;
  private isSpeaking: boolean = false;
  private volume: number = 1.0;
  private onTranscriptCallback: ((text: string, isFinal: boolean) => void) | null = null;
  private onErrorCallback: ((error: string) => void) | null = null;
  private onStateChangeCallback: ((listening: boolean) => void) | null = null;

  constructor() {
    this.initRecognition();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public getVolume(): number {
    return this.volume;
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking;
  }

  private initRecognition(): void {
    if (typeof window !== 'undefined') {
      const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognitionClass) {
        this.recognition = new SpeechRecognitionClass();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 1;

        this.recognition.onresult = (event: any) => {
          let interimTranscript = '';
          let finalTranscript = '';

          // Interruption: if user speaks while assistant is speaking, halt playback immediately!
          if (this.isSpeaking) {
            this.stopSpeaking();
          }

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            this.onTranscriptCallback?.(finalTranscript, true);
          } else if (interimTranscript) {
            this.onTranscriptCallback?.(interimTranscript, false);
          }
        };

        this.recognition.onerror = (event: any) => {
          console.warn('Speech recognition error event:', event.error);
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            this.isListening = false;
            this.onStateChangeCallback?.(false);
            this.onErrorCallback?.('permission-denied');
          } else if (event.error === 'no-speech') {
            this.onErrorCallback?.('no-speech');
          } else {
            this.isListening = false;
            this.onStateChangeCallback?.(false);
            this.onErrorCallback?.(event.error || 'recognition-error');
          }
        };

        this.recognition.onend = () => {
          // If we intended to keep listening, we can restart, otherwise mark stopped
          if (this.isListening) {
            try {
              this.recognition.start();
            } catch {
              this.isListening = false;
              this.onStateChangeCallback?.(false);
            }
          } else {
            this.onStateChangeCallback?.(false);
          }
        };
      }
    }
  }

  public isAvailable(): boolean {
    return this.recognition !== null;
  }

  public getSpeakingState(): boolean {
    return this.isSpeaking;
  }

  public startListening(
    lang: string = 'en',
    onTranscript: (text: string, isFinal: boolean) => void,
    onError: (err: string) => void,
    onStateChange: (listening: boolean) => void
  ): boolean {
    // Interruption check: stop any current speech before listening
    if (this.isSpeaking) {
      this.stopSpeaking();
    }

    if (!this.recognition) {
      this.initRecognition();
      if (!this.recognition) {
        onError('not-supported');
        return false;
      }
    }

    this.onTranscriptCallback = onTranscript;
    this.onErrorCallback = onError;
    this.onStateChangeCallback = onStateChange;

    // Resolve dialect code
    const langInfo = REGIONAL_INDIAN_LANG_MAP[lang];
    const targetCode = langInfo ? langInfo.code : (lang === 'hi' ? 'hi-IN' : 'en-IN');
    this.recognition.lang = targetCode;

    try {
      this.recognition.start();
      this.isListening = true;
      this.onStateChangeCallback(true);
      return true;
    } catch (e: any) {
      // If already started, consider it active
      if (e.name === 'InvalidStateError') {
        this.isListening = true;
        this.onStateChangeCallback(true);
        return true;
      }
      console.warn('Speech recognition start failed', e);
      onError(e.message || 'start-failed');
      return false;
    }
  }

  public stopListening(): void {
    this.isListening = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (e) {
        console.warn('Speech stop error', e);
      }
      this.onStateChangeCallback?.(false);
    }
  }

  public speak(
    text: string,
    lang: string = 'en',
    onStart?: () => void,
    onEnd?: () => void
  ): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }

    try {
      window.speechSynthesis.cancel(); // Cancel any existing speech

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95; // Clear, calm pacing
      utterance.pitch = 1.0;
      utterance.volume = this.volume;

      const langInfo = REGIONAL_INDIAN_LANG_MAP[lang];
      const targetCode = langInfo ? langInfo.code : (lang === 'hi' ? 'hi-IN' : 'en-IN');
      utterance.lang = targetCode;

      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = voices.find(
        (v) => v.lang.toLowerCase().replace('_', '-') === targetCode.toLowerCase()
      ) || voices.find(
        (v) => v.lang.toLowerCase().startsWith(lang)
      );

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        this.isSpeaking = true;
        onStart?.();
      };

      utterance.onend = () => {
        this.isSpeaking = false;
        onEnd?.();
      };

      utterance.onerror = (e) => {
        console.warn('Speech synthesis utterance error:', e);
        this.isSpeaking = false;
        onEnd?.();
      };

      window.speechSynthesis.speak(utterance);
      return true;
    } catch (e) {
      console.warn('Speech synthesis error', e);
      this.isSpeaking = false;
      onEnd?.();
      return false;
    }
  }

  public stopSpeaking(): void {
    this.isSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.warn('Cancel speech synthesis error', e);
      }
    }
  }
}

export const speechEngine = new SpeechEngine();
