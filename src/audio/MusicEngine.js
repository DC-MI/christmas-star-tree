export class MusicEngine {
  constructor() {
    this.btn = document.getElementById('musicBtn');
    this.ctx = null;
    this.master = null;
    this.playing = false;
    this.timer = null;
    this.nextNoteTime = 0;
    this.scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
    this.scaleIndex = 3;
    this.noteCount = 0;

    this.btn.addEventListener('click', () => this.toggle());
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else if (this.playing) this.ctx.resume();
    });
  }

  async toggle() {
    try {
      if (!this.ctx) this.build();
      const now = this.ctx.currentTime;
      if (this.playing) {
        this.playing = false;
        this.btn.classList.remove('on');
        this.btn.setAttribute('aria-pressed', 'false');
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(0.0001, now, 0.12);
        await new Promise((r) => setTimeout(r, 420));
        if (!this.playing) this.ctx.suspend();
      } else {
        await this.ctx.resume();
        this.playing = true;
        this.btn.classList.add('on');
        this.btn.setAttribute('aria-pressed', 'true');
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
        this.master.gain.setTargetAtTime(0.5, now, 0.3);
        this.nextNoteTime = now + 0.1;
        if (!this.timer) this.timer = setInterval(() => this.scheduler(), 200);
      }
    } catch (err) {
      console.warn('[audio] 音乐引擎启动失败', err);
    }
  }

  build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 5500;

    const dry = this.ctx.createGain();
    dry.gain.value = 0.75;

    this.master.connect(filter);
    filter.connect(dry);
    dry.connect(this.ctx.destination);

    const conv = this.ctx.createConvolver();
    conv.buffer = this.impulse(2.2);
    const wet = this.ctx.createGain();
    wet.gain.value = 0.32;
    filter.connect(conv);
    conv.connect(wet);
    wet.connect(this.ctx.destination);
  }

  impulse(seconds) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(seconds * rate);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let x = ch + 7;
      for (let i = 0; i < len; i++) {
        x = (x * 16807) % 2147483647;
        const n = (x / 2147483647) * 2 - 1;
        data[i] = n * Math.pow(1 - i / len, 2.6);
      }
    }
    return buf;
  }

  scheduler() {
    if (!this.playing || !this.ctx) return;
    while (this.nextNoteTime < this.ctx.currentTime + 0.6) {
      this.playNoteAt(this.nextNoteTime);
      this.nextNoteTime += 0.42 + Math.random() * 0.5;
    }
  }

  playNoteAt(time) {
    const step = Math.random() < 0.5 ? -1 : 1;
    this.scaleIndex = Math.min(this.scale.length - 1, Math.max(0, this.scaleIndex + step));
    const freq = this.scale[this.scaleIndex];
    this.bell(freq, time, 0.16);

    this.noteCount++;
    if (Math.random() < 0.15) this.bell(freq * 2, time + 0.12, 0.05);
    if (this.noteCount % 8 === 0) this.bell(293.66, time, 0.05);
  }

  bell(freq, time, gainPeak) {
    const { ctx } = this;
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const amp = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.value = freq;
    modulator.type = 'sine';
    modulator.frequency.value = freq * 2.76;

    modGain.gain.setValueAtTime(freq * 2.2, time);
    modGain.gain.exponentialRampToValueAtTime(0.01, time + 1.8);
    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    amp.gain.setValueAtTime(0.0001, time);
    amp.gain.exponentialRampToValueAtTime(gainPeak, time + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, time + 2.4);

    carrier.connect(amp);
    amp.connect(this.master);

    carrier.start(time);
    modulator.start(time);
    carrier.stop(time + 2.6);
    modulator.stop(time + 2.6);
    carrier.onended = () => {
      carrier.disconnect();
      modulator.disconnect();
      modGain.disconnect();
      amp.disconnect();
    };
  }
}
