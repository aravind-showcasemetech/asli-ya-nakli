/** Browser audio: the ringtone, the caller's voice, and hearing when the player stops talking. */

const SPEECH_MARGIN = 2.6;
const MIN_SPEECH_LEVEL = 0.012;
const END_SILENCE_MS = 1300;
const NO_SPEECH_MS = 9000;
/** Sarvam's limit is 30 seconds for one recording. */
const MAX_REPLY_MS = 28_000;

const RECORDING_TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

function levelOf(analyser: AnalyserNode, buffer: Float32Array<ArrayBuffer>): number {
  analyser.getFloatTimeDomainData(buffer);
  let sum = 0;
  for (const sample of buffer) sum += sample * sample;
  return Math.sqrt(sum / buffer.length);
}

export class CallAudio {
  private context: AudioContext;
  private stream: MediaStream | null = null;
  private source: AudioBufferSourceNode | null = null;
  private ring: { stop: () => void } | null = null;
  private stopListening: ((send: boolean) => void) | null = null;
  private closed = false;

  /** Create this inside a tap, or phones will keep it silent. */
  constructor() {
    this.context = new AudioContext();
    void this.context.resume();
  }

  startRinging() {
    if (this.ring || this.closed) return;
    const gain = this.context.createGain();
    gain.gain.value = 0;
    gain.connect(this.context.destination);
    const tones = [440, 480].map((frequency) => {
      const tone = this.context.createOscillator();
      tone.frequency.value = frequency;
      tone.connect(gain);
      tone.start();
      return tone;
    });
    const burst = () => {
      const now = this.context.currentTime;
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.setValueAtTime(0, now + 0.9);
      navigator.vibrate?.(500);
    };
    burst();
    const timer = setInterval(burst, 2400);
    this.ring = {
      stop: () => {
        clearInterval(timer);
        tones.forEach((tone) => tone.stop());
        gain.disconnect();
      },
    };
  }

  stopRinging() {
    this.ring?.stop();
    this.ring = null;
  }

  async openMicrophone(): Promise<boolean> {
    if (this.stream) return true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (this.closed) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }
      this.stream = stream;
      return true;
    } catch {
      return false;
    }
  }

  /** Plays one line and resolves when it ends or is stopped. */
  async play(base64: string): Promise<void> {
    if (this.closed) return;
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const buffer = await this.context.decodeAudioData(bytes.buffer);
    if (this.closed) return;
    if (this.context.state !== "running") await this.context.resume();
    await new Promise<void>((resolve) => {
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.connect(this.context.destination);
      source.onended = () => resolve();
      this.source = source;
      source.start();
    });
    this.source = null;
  }

  stopPlaying() {
    this.source?.stop();
  }

  /**
   * Records one reply. Ends by itself after a pause, on `finishReply`, or after a long silence.
   * Resolves to null when nothing was said, and to undefined when it was cancelled.
   */
  async listen(onLevel: (level: number) => void): Promise<Blob | null | undefined> {
    const stream = this.stream;
    if (!stream || this.closed) return undefined;
    const input = this.context.createMediaStreamSource(stream);
    const analyser = this.context.createAnalyser();
    analyser.fftSize = 1024;
    input.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);

    const mimeType = RECORDING_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => chunks.push(event.data);

    return new Promise((resolve) => {
      const began = performance.now();
      let noise = 0.01;
      let spoke = false;
      let lastSpeech = began;

      const finish = (send: boolean, heard: boolean) => {
        clearInterval(timer);
        this.stopListening = null;
        recorder.onstop = () => {
          input.disconnect();
          onLevel(0);
          if (!send) resolve(undefined);
          else resolve(heard ? new Blob(chunks, { type: recorder.mimeType }) : null);
        };
        recorder.stop();
      };

      const timer = setInterval(() => {
        const now = performance.now();
        const level = levelOf(analyser, samples);
        onLevel(Math.min(1, level * 12));
        if (level > Math.max(MIN_SPEECH_LEVEL, noise * SPEECH_MARGIN)) {
          spoke = true;
          lastSpeech = now;
        } else {
          noise = noise * 0.95 + level * 0.05;
        }
        if (spoke && now - lastSpeech > END_SILENCE_MS) finish(true, true);
        else if (!spoke && now - began > NO_SPEECH_MS) finish(true, false);
        else if (now - began > MAX_REPLY_MS) finish(true, spoke);
      }, 50);

      // The player pressing "done" counts as speech even when it was too quiet to notice.
      this.stopListening = (send) => finish(send, true);
      recorder.start();
    });
  }

  finishReply() {
    this.stopListening?.(true);
  }

  cancelReply() {
    this.stopListening?.(false);
  }

  /** Ends sound and releases the microphone. */
  close() {
    if (this.closed) return;
    this.closed = true;
    this.stopRinging();
    this.cancelReply();
    this.stopPlaying();
    this.stream?.getTracks().forEach((track) => track.stop());
    void this.context.close();
  }
}
