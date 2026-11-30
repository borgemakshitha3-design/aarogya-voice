/**
 * Browser Web Speech API (SpeechRecognition + SpeechSynthesis) wrapper
 * for Aarogya Voice. Handles Telugu (te-IN), Hindi (hi-IN), and Indian English (en-IN),
 * interim transcripts, confidence reporting, silence timeouts, and error recovery.
 */
(function () {
  const LOCALE_MAP = {
    en: 'en-IN',
    hi: 'hi-IN',
    te: 'te-IN'
  };

  class VoiceController {
    constructor(handlers = {}) {
      this.handlers = handlers;
      this.SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
      this.recognition = null;
      this.isListening = false;
      this.voiceEnabled = true;
      this.language = 'en';
      this.silenceTimer = null;
      this.voices = [];

      if ('speechSynthesis' in window) {
        this.loadVoices();
        window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
      }
    }

    isRecognitionSupported() {
      return Boolean(this.SpeechRecognition);
    }

    isSynthesisSupported() {
      return 'speechSynthesis' in window;
    }

    loadVoices() {
      if (!this.isSynthesisSupported()) return;
      this.voices = window.speechSynthesis.getVoices() || [];
    }

    setLanguage(lang) {
      this.language = LOCALE_MAP[lang] ? lang : 'en';
      if (this.isListening) {
        this.stopListening();
      }
    }

    setVoiceEnabled(enabled) {
      this.voiceEnabled = Boolean(enabled);
      if (!this.voiceEnabled) {
        this.stopSpeaking();
      }
    }

    pickVoice(lang) {
      const targetLocale = LOCALE_MAP[lang] || 'en-IN';
      const prefix = targetLocale.split('-')[0];
      if (!this.voices.length) this.loadVoices();

      return (
        this.voices.find((v) => v.lang && v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
        this.voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix)) ||
        null
      );
    }

    stopSpeaking() {
      if (this.isSynthesisSupported()) {
        window.speechSynthesis.cancel();
      }
      if (this.handlers.onSpeakEnd) this.handlers.onSpeakEnd();
    }

    speak(text, lang) {
      const activeLang = lang || this.language;
      if (!this.voiceEnabled || !this.isSynthesisSupported() || !text) {
        return Promise.resolve({ spoken: false, reason: 'muted_or_unsupported' });
      }

      return new Promise((resolve) => {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          const locale = LOCALE_MAP[activeLang] || 'en-IN';
          utterance.lang = locale;
          const voice = this.pickVoice(activeLang);
          if (voice) {
            utterance.voice = voice;
          }
          utterance.rate = 0.95;
          utterance.pitch = 1.0;

          let settled = false;
          const finish = (result) => {
            if (settled) return;
            settled = true;
            if (this.handlers.onSpeakEnd) this.handlers.onSpeakEnd();
            resolve(result);
          };

          utterance.onstart = () => {
            if (this.handlers.onSpeakStart) this.handlers.onSpeakStart();
          };
          utterance.onend = () => finish({ spoken: true });
          utterance.onerror = (ev) => {
            finish({ spoken: false, reason: ev.error || 'tts_error' });
          };

          window.speechSynthesis.speak(utterance);

          // Safety fallback in case browser blocks autoplay without firing onerror
          setTimeout(() => {
            if (!settled && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
              finish({ spoken: false, reason: 'autoplay_blocked' });
            }
          }, 900);
        } catch (err) {
          resolve({ spoken: false, reason: err.message || 'tts_exception' });
        }
      });
    }

    startListening(lang) {
      const activeLang = lang || this.language;
      this.language = activeLang;

      if (!this.isRecognitionSupported()) {
        if (this.handlers.onError) {
          this.handlers.onError(
            'unsupported',
            'Voice recognition is unavailable in this browser. Please use the typed input below.'
          );
        }
        return false;
      }

      // Stop TTS before opening microphone
      this.stopSpeaking();

      if (this.isListening) {
        this.stopListening();
        return false;
      }

      try {
        const recognition = new this.SpeechRecognition();
        this.recognition = recognition;
        recognition.lang = LOCALE_MAP[activeLang] || 'en-IN';
        recognition.interimResults = true;
        recognition.maxAlternatives = 2;
        recognition.continuous = false;

        let gotFinalResult = false;
        this.isListening = true;
        if (this.handlers.onListenStart) this.handlers.onListenStart();

        this.clearSilenceTimer();
        this.silenceTimer = setTimeout(() => {
          if (this.isListening && !gotFinalResult) {
            this.stopListening();
            if (this.handlers.onNoResponse) this.handlers.onNoResponse();
          }
        }, 9000);

        recognition.onresult = (event) => {
          this.clearSilenceTimer();
          let interim = '';
          let finalText = '';
          let confidence = 0.85;

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const alt = res[0];
            if (res.isFinal) {
              finalText += alt.transcript;
              if (typeof alt.confidence === 'number' && alt.confidence > 0) {
                confidence = alt.confidence;
              }
            } else {
              interim += alt.transcript;
            }
          }

          if (interim && this.handlers.onInterim) {
            this.handlers.onInterim(interim.trim());
          }

          if (finalText.trim()) {
            gotFinalResult = true;
            this.isListening = false;
            if (this.handlers.onListenEnd) this.handlers.onListenEnd();
            if (this.handlers.onResult) {
              this.handlers.onResult(finalText.trim(), confidence);
            }
          }
        };

        recognition.onerror = (event) => {
          this.clearSilenceTimer();
          this.isListening = false;
          if (this.handlers.onListenEnd) this.handlers.onListenEnd();

          const code = event.error || 'unknown';
          if (code === 'no-speech') {
            if (this.handlers.onNoResponse) this.handlers.onNoResponse();
            return;
          }
          if (code === 'aborted') {
            return;
          }

          const messageMap = {
            'not-allowed': 'Microphone permission was denied. Please allow microphone access in browser settings or type below.',
            'service-not-allowed': 'Speech service is blocked by this browser. You can retry or use typed input below.',
            network: 'Speech recognition needs an active internet connection in this browser. Please retry or type below.',
            'audio-capture': 'No working microphone was detected. Please check your device microphone or type below.'
          };
          if (this.handlers.onError) {
            this.handlers.onError(code, messageMap[code] || 'Could not capture voice cleanly. Please retry or type below.');
          }
        };

        recognition.onend = () => {
          this.clearSilenceTimer();
          if (this.isListening) {
            this.isListening = false;
            if (this.handlers.onListenEnd) this.handlers.onListenEnd();
            if (!gotFinalResult && this.handlers.onNoResponse) {
              this.handlers.onNoResponse();
            }
          }
        };

        recognition.start();
        return true;
      } catch (err) {
        this.clearSilenceTimer();
        this.isListening = false;
        if (this.handlers.onListenEnd) this.handlers.onListenEnd();
        if (this.handlers.onError) {
          this.handlers.onError('start_failed', err.message || 'Unable to start microphone.');
        }
        return false;
      }
    }

    stopListening() {
      this.clearSilenceTimer();
      this.isListening = false;
      if (this.recognition) {
        try {
          this.recognition.stop();
        } catch {
          // ignore
        }
      }
      if (this.handlers.onListenEnd) this.handlers.onListenEnd();
    }

    clearSilenceTimer() {
      if (this.silenceTimer) {
        clearTimeout(this.silenceTimer);
        this.silenceTimer = null;
      }
    }
  }

  window.AarogyaVoiceController = VoiceController;
})();
