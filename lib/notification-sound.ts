let audioContext: AudioContext | null = null;
let unlocked = false;

export function unlockNotificationSound() {
  if (typeof window === "undefined") {
    return;
  }

  const Context = window.AudioContext;
  if (!Context) {
    return;
  }

  if (!audioContext) {
    audioContext = new Context();
  }

  if (audioContext.state === "suspended") {
    void audioContext.resume();
  }

  unlocked = audioContext.state === "running";
}

export function playNotificationSound() {
  if (!unlocked || !audioContext || audioContext.state !== "running") {
    return;
  }

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, now);
  oscillator.frequency.linearRampToValueAtTime(1175, now + 0.09);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.34);
}
