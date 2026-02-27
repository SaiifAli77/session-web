// Anticipation Music — Pure Web Audio API drone synthesizer
// Zero external files. Deep cinematic drone that builds with scroll.

export function setupAudio() {
  let audioCtx = null;
  let initialized = false;
  let masterGain = null;
  let filter = null;
  let lfo = null;
  let lfoGain = null;
  let osc1 = null; // 55Hz sine (A1)
  let osc2 = null; // 82.4Hz sine (E2)
  let osc3 = null; // 110Hz triangle (A2) — fades in after 50%
  let osc3Gain = null;

  function initAudio() {
    if (initialized) return;
    initialized = true;

    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();

      // Master gain — starts barely audible
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.04;
      masterGain.connect(audioCtx.destination);

      // Low-pass filter — starts warm, opens with scroll
      filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      filter.Q.value = 1.0;
      filter.connect(masterGain);

      // LFO for organic breathing tremolo
      lfo = audioCtx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.15;
      lfoGain = audioCtx.createGain();
      lfoGain.gain.value = 0.015; // subtle tremolo depth
      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);
      lfo.start();

      // Oscillator 1: 55Hz sine (A1) — deep foundation
      osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 55;
      osc1.connect(filter);
      osc1.start();

      // Oscillator 2: 82.4Hz sine (E2) — perfect fifth
      osc2 = audioCtx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 82.41;
      osc2.connect(filter);
      osc2.start();

      // Oscillator 3: 110Hz triangle (A2) — harmonic enrichment, fades in after 50%
      osc3Gain = audioCtx.createGain();
      osc3Gain.gain.value = 0;
      osc3Gain.connect(filter);
      osc3 = audioCtx.createOscillator();
      osc3.type = 'triangle';
      osc3.frequency.value = 110;
      osc3.connect(osc3Gain);
      osc3.start();

      audioCtx.resume();
    } catch (e) {
      // Web Audio not supported — fail silently
      initialized = false;
    }
  }

  // Listen for first user interaction to init (autoplay policy)
  const interactionEvents = ['click', 'touchstart', 'scroll', 'keydown'];
  function onFirstInteraction() {
    initAudio();
    interactionEvents.forEach(evt =>
      window.removeEventListener(evt, onFirstInteraction, { capture: true })
    );
  }
  interactionEvents.forEach(evt =>
    window.addEventListener(evt, onFirstInteraction, { capture: true, once: false, passive: true })
  );

  return {
    updateScroll(progress) {
      if (!audioCtx || !initialized) return;

      // Resume if suspended (additional autoplay safety)
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      // Volume: 0.04 (barely audible) → 0.12 (present but subtle)
      const volume = 0.04 + progress * 0.08;
      masterGain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.1);

      // Filter: 400Hz → 1200Hz (tone brightens with depth)
      const freq = 400 + progress * 800;
      filter.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.1);

      // 3rd oscillator fades in after 50% scroll (harmonic enrichment)
      const osc3Vol = progress > 0.5 ? (progress - 0.5) * 2 * 0.06 : 0;
      osc3Gain.gain.setTargetAtTime(osc3Vol, audioCtx.currentTime, 0.1);

      // LFO speed: 0.15Hz → 0.35Hz (subtle tension build)
      const lfoFreq = 0.15 + progress * 0.2;
      lfo.frequency.setTargetAtTime(lfoFreq, audioCtx.currentTime, 0.1);
    },
  };
}
