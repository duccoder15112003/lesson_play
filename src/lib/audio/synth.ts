/**
 * Web Audio API synthesized sound effects for LessonPlay classroom games.
 * Zero external audio file dependencies; safely no-ops in SSR, muted, or
 * environments without Web Audio support.
 */

let sharedAudioContext: AudioContext | null = null;
let globalMuted = false;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function getAudioContext(): AudioContext | null {
  if (globalMuted) {
    return null;
  }
  if (typeof window === 'undefined') {
    return null;
  }

  const win = window as WindowWithWebkitAudio;
  const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
  if (typeof AudioCtx !== 'function') {
    return null;
  }

  try {
    if (sharedAudioContext === null || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }
    if (sharedAudioContext.state === 'suspended') {
      void sharedAudioContext.resume().catch(() => undefined);
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function setAudioMuted(muted: boolean): void {
  globalMuted = muted;
}

export function isAudioMuted(): boolean {
  return globalMuted;
}

function playTone(
  frequency: number,
  durationSec: number,
  options: {
    type?: OscillatorType;
    gain?: number;
    delaySec?: number;
    endFrequency?: number;
  } = {}
): void {
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  try {
    const startTime = ctx.currentTime + (options.delaySec ?? 0);
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = options.type ?? 'sine';
    oscillator.frequency.setValueAtTime(frequency, startTime);
    if (options.endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, options.endFrequency),
        startTime + durationSec
      );
    }

    const peakGain = options.gain ?? 0.14;
    gainNode.gain.setValueAtTime(0.0001, startTime);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + durationSec + 0.01);
  } catch {
    // Graceful no-op when audio playback is blocked by browser autoplay policy
  }
}

export function playClick(enabled = true): void {
  if (!enabled) return;
  playTone(620, 0.055, { type: 'triangle', gain: 0.09, endFrequency: 420 });
}

export function playCorrect(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0.11, { type: 'triangle', gain: 0.14 });
  playTone(659.25, 0.14, { type: 'triangle', gain: 0.14, delaySec: 0.08 });
  playTone(783.99, 0.18, { type: 'triangle', gain: 0.14, delaySec: 0.16 });
}

export function playWrong(enabled = true): void {
  if (!enabled) return;
  playTone(260, 0.14, { type: 'sawtooth', gain: 0.09, endFrequency: 185 });
  playTone(185, 0.18, { type: 'sawtooth', gain: 0.08, delaySec: 0.11, endFrequency: 130 });
}

export function playSpinTick(enabled = true): void {
  if (!enabled) return;
  playTone(880, 0.035, { type: 'square', gain: 0.06, endFrequency: 660 });
}

export function playReveal(enabled = true): void {
  if (!enabled) return;
  playTone(440, 0.1, { type: 'sine', gain: 0.11 });
  playTone(587.33, 0.14, { type: 'sine', gain: 0.12, delaySec: 0.07 });
}

export function playWin(enabled = true): void {
  if (!enabled) return;
  const fanfare = [523.25, 659.25, 783.99, 1046.5];
  fanfare.forEach((freq, idx) => {
    playTone(freq, idx === fanfare.length - 1 ? 0.32 : 0.13, {
      type: 'triangle',
      gain: 0.15,
      delaySec: idx * 0.09,
    });
  });
}
