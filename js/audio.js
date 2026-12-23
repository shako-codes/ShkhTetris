export class AudioEffects {
  constructor() {
    this.enabled = false;
    this.context = null;
  }

  setEnabled(enabled) {
    if (!enabled) {
      this.enabled = false;
      return false;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    if (!this.context) this.context = new AudioContextClass();
    this.enabled = true;
    if (this.context.state === "suspended") {
      this.context.resume().then(() => {
        if (this.enabled) this.play("toggle");
      }).catch((error) => {
        this.enabled = false;
        console.warn("ShkhTetris could not enable audio.", error);
      });
    } else this.play("toggle");
    return true;
  }

  play(name) {
    if (!this.enabled || !this.context) return;
    const patterns = {
      toggle: [[440, 0.09], [660, 0.11]],
      move: [[220, 0.045]],
      rotate: [[370, 0.07]],
      land: [[145, 0.11]],
      softdrop: [[285, 0.035]],
      harddrop: [[175, 0.13], [110, 0.16]],
      lineclear: [[523, 0.11], [659, 0.15]],
      tetris: [[523, 0.13], [659, 0.16], [784, 0.2]],
      gameover: [[220, 0.13], [165, 0.18], [110, 0.25]],
      levelup: [[587, 0.1], [784, 0.16]],
    };
    const pattern = patterns[name];
    if (!pattern) return;
    const now = this.context.currentTime;
    let offset = 0;
    for (const [frequency, duration] of pattern) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const start = now + offset;
      const end = start + duration;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      if (name === "harddrop" || name === "land" || name === "gameover") {
        oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.72, end);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(end + 0.01);
      offset += duration * 0.72;
    }
  }
}
