// Every sound is synthesized with WebAudio — no audio files, no
// network. Short, soft garden sounds: a hoe thock, a seed pop, water
// sprinkling, a harvest chime, coins, and a little dawn arpeggio when
// a new day begins. M mutes; the first click or key wakes the context.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function wake() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();
  }

  function tone(freq, seconds, type = 'sine', gainPeak = 0.12, slideTo = null) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
  }

  function noise(seconds, filterFreq, gainPeak = 0.08) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(now);
  }

  return {
    wake,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    hoe() {
      tone(140, 0.12, 'triangle', 0.16, 70);
      noise(0.08, 500, 0.05);
    },
    plant() {
      tone(520, 0.09, 'sine', 0.1, 760);
    },
    water() {
      noise(0.45, 2400, 0.09);
      tone(900, 0.2, 'sine', 0.03, 600);
    },
    refill() {
      tone(300, 0.25, 'sine', 0.08, 520);
      noise(0.2, 1800, 0.05);
    },
    harvest() {
      tone(660, 0.12, 'triangle', 0.12);
      setTimeout(() => tone(880, 0.16, 'triangle', 0.12), 70);
    },
    coin() {
      tone(1180, 0.08, 'square', 0.05);
      setTimeout(() => tone(1560, 0.14, 'square', 0.05), 60);
    },
    error() {
      tone(180, 0.14, 'sawtooth', 0.05, 130);
    },
    quest() {
      tone(784, 0.14, 'triangle', 0.12);
      setTimeout(() => tone(988, 0.14, 'triangle', 0.12), 110);
      setTimeout(() => tone(1175, 0.22, 'triangle', 0.12), 220);
    },
    dawn() {
      tone(523, 0.3, 'sine', 0.09);
      setTimeout(() => tone(659, 0.3, 'sine', 0.09), 140);
      setTimeout(() => tone(784, 0.45, 'sine', 0.09), 280);
    },
    click() {
      tone(700, 0.05, 'sine', 0.06);
    },
  };
}
