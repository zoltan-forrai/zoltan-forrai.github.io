/**
 * UI sound effects, synthesized live with the Web Audio API (no audio files).
 *
 * HOW THE WEB AUDIO API WORKS (the short version)
 * ------------------------------------------------
 * Web Audio is a graph of "nodes" wired together. Sound flows from a source
 * node, through any processing nodes, and out to ctx.destination (the speakers):
 *
 *     OscillatorNode  ──►  GainNode  ──►  ctx.destination
 *     (makes a tone)       (volume)       (speakers)
 *
 *  - AudioContext     The container for the whole graph. It also owns the audio
 *                     clock, ctx.currentTime: seconds since the context started,
 *                     as a float. All scheduling is done against this clock.
 *  - OscillatorNode   Generates a repeating waveform ("sine" = a pure, soft tone)
 *                     at a given frequency in Hz. Each oscillator can be started
 *                     and stopped only ONCE, so we create a fresh one per sound.
 *  - GainNode         A volume knob. gain.gain.value of 1 = unchanged, 0 = silent.
 *
 * AudioParams (osc.frequency, gain.gain) are special: instead of assigning a
 * value directly, you SCHEDULE changes on the audio clock. That is what makes
 * the sounds sample-accurate and smooth. The methods used below:
 *
 *  - setValueAtTime(v, t)             Jump to value v at time t.
 *  - linearRampToValueAtTime(v, t)    Straight-line change from the previous
 *                                     event's value to v, arriving at time t.
 *  - exponentialRampToValueAtTime(v,t) Same, but along an exponential curve.
 *                                     Sounds more natural for fades (we hear
 *                                     loudness logarithmically), but v can
 *                                     never be 0, which is why we fade to a
 *                                     tiny value (SILENCE) instead of zero.
 *
 * Typical "pluck" volume envelope used throughout this file:
 *
 *   gain
 *    peak │      /\
 *         │     /  \___
 *         │    /       \____
 *  SILENCE│___/              \______
 *         └──┬──┬───────────┬──┬────► time
 *         start attack   fadeOutAt  stopAt
 *
 * BROWSER AUTOPLAY RULE: browsers keep an AudioContext "suspended" until the
 * user has interacted with the page (click, tap, keypress). getCtx() below
 * handles this by creating the context lazily and resuming it on every use.
 */

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * "Effectively silent" gain. Exponential ramps can't start from or reach 0
 * (the math breaks down), so we use a very small value as our floor.
 */
const SILENCE = 0.001;

// ---------------------------------------------------------------------------
// Shared AudioContext
// ---------------------------------------------------------------------------

let audioCtx = null;

/**
 * Returns the single shared AudioContext, creating it on first use.
 * Browsers limit how many contexts a page can have, so we reuse one.
 */
function getCtx() {
  if (!audioCtx) audioCtx = new AudioContext();

  // Autoplay policy: the context may start (or fall back to) "suspended".
  // resume() is a no-op if it's already running, and works once the user
  // has interacted with the page.
  if (audioCtx.state === "suspended") audioCtx.resume();

  return audioCtx;
}

// ---------------------------------------------------------------------------
// Core helper: play one short tone
// ---------------------------------------------------------------------------

/**
 * Plays a single sine tone with a quick fade-in / fade-out volume envelope,
 * and optionally glides its pitch to another frequency.
 *
 * All time values are in SECONDS and are measured from the tone's own start.
 *
 * @param {object} options
 * @param {number} options.frequency      Starting pitch in Hz.
 * @param {number} options.peakGain       Loudest volume reached (0 to 1).
 * @param {number} options.attack         Seconds to fade in from silence to peakGain.
 * @param {number} options.fadeOutAt      Seconds at which the fade-out reaches silence.
 * @param {number} options.stopAt         Seconds at which the oscillator is shut off.
 *                                        Should be a little after fadeOutAt so the
 *                                        tone is already silent when it stops
 *                                        (stopping abruptly would cause a click).
 * @param {number} [options.delay=0]      Seconds to wait before the tone begins.
 * @param {number|null} [options.glideTo=null]  If set, pitch slides linearly from
 *                                        `frequency` to this value (Hz).
 * @param {number} [options.glideDuration=0]    How long that slide takes.
 */
function playTone({
  frequency,
  peakGain,
  attack,
  fadeOutAt,
  stopAt,
  delay = 0,
  glideTo = null,
  glideDuration = 0,
}) {
  const ctx = getCtx();
  const start = ctx.currentTime + delay; // absolute time on the audio clock

  // Build the mini audio graph: oscillator -> gain -> speakers.
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.connect(gain);
  gain.connect(ctx.destination);

  // Pitch: start at `frequency`, optionally sliding to `glideTo`.
  osc.frequency.setValueAtTime(frequency, start);
  if (glideTo !== null) {
    osc.frequency.linearRampToValueAtTime(glideTo, start + glideDuration);
  }

  // Volume envelope: silence -> peak (attack) -> exponential fade to silence.
  // Starting and ending near zero avoids audible clicks.
  gain.gain.setValueAtTime(SILENCE, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + attack);
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + fadeOutAt);

  // Schedule the oscillator's lifetime. Once stopped, it and its gain node
  // become unreferenced and are garbage collected automatically.
  osc.start(start);
  osc.stop(start + stopAt);
}

// ---------------------------------------------------------------------------
// Mute state
// ---------------------------------------------------------------------------

/** Whether the user has muted UI sounds (persisted in localStorage). */
export function isMuted() {
  return localStorage.getItem("muted") === "true";
}

// ---------------------------------------------------------------------------
// Sound: mute / unmute chime
// ---------------------------------------------------------------------------

/**
 * A soft three-note major chord, played as a quick arpeggio (notes staggered
 * by 30ms). Used as feedback when the user toggles mute.
 *
 * Deliberately does NOT check isMuted(): the user needs to hear the confirmation
 * for the toggle itself. Muting is quieter and fades across the notes;
 * unmuting is slightly louder and more even.
 *
 * @param {boolean} muting  true if the user is turning sound off.
 */
export function playMuteClick(muting) {
  const ROOT_HZ = 523.25; // C5

  // Frequency ratios for a major chord, using equal temperament, where one
  // semitone = 2^(1/12): root (0 semitones), major third (+4), fifth (+7).
  const chordRatios = [1, Math.pow(2, 4 / 12), Math.pow(2, 7 / 12)];

  chordRatios.forEach((ratio, i) => {
    // Per-note volume, divided by note count so the full chord isn't too loud.
    // Note: when muting, the third note works out to exactly 0 (silent),
    // so the "mute" chime is effectively a two-note falling-in-volume chime.
    const peakGain =
      muting ?
        (0.1 - i * 0.05) / chordRatios.length
      : (0.1 - i * 0.02) / chordRatios.length;

    playTone({
      frequency: ROOT_HZ * ratio,
      delay: i * 0.03, // stagger each note slightly
      peakGain,
      attack: 0.04,
      fadeOutAt: 0.38,
      stopAt: 0.42,
    });
  });
}

// ---------------------------------------------------------------------------
// Sound: pop
// ---------------------------------------------------------------------------

/**
 * A short "bloop" whose pitch slides up or down. Good for things appearing
 * (rising) or disappearing (falling).
 *
 * @param {boolean} [rising=true]  true = pitch goes up (600 -> 880 Hz),
 *                                 false = pitch goes down (440 -> 280 Hz).
 */
export function playPop(rising = true) {
  if (isMuted()) return;

  playTone({
    frequency: rising ? 600 : 440,
    glideTo: rising ? 880 : 280,
    glideDuration: 0.12,
    peakGain: 0.04,
    attack: 0.005, // near-instant onset gives it the "pop"
    fadeOutAt: 0.18,
    stopAt: 0.2,
  });
}

// ---------------------------------------------------------------------------
// Sound: details shimmer
// ---------------------------------------------------------------------------

/**
 * Two layered tones that both settle toward ~200 Hz, for expanding or
 * collapsing a "details" section.
 *
 * @param {boolean} [opening=true]  true = details opening, false = closing.
 */
export function playDetails(opening = true) {
  if (isMuted()) return;

  // Layer 1: the louder, lower body of the sound (starts at 280 Hz).
  //
  // Opening: slides down to 200 Hz over 0.2s.
  // Closing: no slide, the pitch stays flat at 280 Hz. (The original code
  // scheduled this ramp at a negative time offset, i.e. in the past, which
  // means it never actually produced an audible slide.)
  playTone({
    frequency: 280,
    glideTo: opening ? 200 : null,
    glideDuration: 0.2,
    peakGain: 0.12,
    attack: 0.03,
    fadeOutAt: 0.26,
    stopAt: 0.28,
  });

  // Layer 2: the quieter, higher "shimmer" (starts at 340 Hz) that slides
  // down faster. When closing it lands 0.15 Hz off 200, which makes no
  // audible difference.
  playTone({
    frequency: 340,
    glideTo: opening ? 200 : 200.15,
    glideDuration: 0.15,
    peakGain: 0.05,
    attack: 0.03,
    fadeOutAt: 0.18,
    stopAt: 0.2,
  });
}
