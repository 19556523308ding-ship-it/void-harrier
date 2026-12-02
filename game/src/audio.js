// VOID HARRIER — all sound is synthesized with WebAudio: no audio
// files, nothing to download. The context is created on the first user
// gesture (browsers block audio before that), and every effect is a
// short oscillator or filtered-noise burst.
export function makeAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
  };

  audio.ensure = () => {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.35;
      audio.master.connect(audio.ctx.destination);
    } catch {
      audio.ctx = null;
    }
  };

  function tone(freqFrom, freqTo, seconds, type, volume) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + seconds);
  }

  function noise(seconds, filterFreq, volume) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime;
    const len = Math.floor(audio.ctx.sampleRate * seconds);
    const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(t0);
  }

  audio.shoot = () => tone(880, 220, 0.09, 'square', 0.12);
  audio.boom = (big) => {
    noise(big ? 0.45 : 0.25, big ? 900 : 1600, big ? 0.5 : 0.3);
    tone(big ? 160 : 220, 40, big ? 0.4 : 0.22, 'sawtooth', 0.25);
  };
  audio.hit = () => {
    noise(0.3, 700, 0.45);
    tone(300, 60, 0.3, 'sawtooth', 0.3);
  };
  audio.pickup = () => {
    tone(660, 660, 0.07, 'sine', 0.25);
    setTimeout(() => tone(990, 990, 0.1, 'sine', 0.25), 70);
  };
  audio.graze = () => tone(1400, 1900, 0.06, 'sine', 0.14);
  audio.waveHorn = () => {
    tone(220, 440, 0.35, 'triangle', 0.3);
    setTimeout(() => tone(330, 660, 0.3, 'triangle', 0.25), 120);
  };
  audio.gameOver = () => {
    tone(392, 392, 0.25, 'triangle', 0.3);
    setTimeout(() => tone(311, 311, 0.25, 'triangle', 0.3), 240);
    setTimeout(() => tone(233, 116, 0.6, 'triangle', 0.3), 480);
  };
  audio.toggleMute = () => {
    audio.muted = !audio.muted;
    return audio.muted;
  };
  return audio;
}
