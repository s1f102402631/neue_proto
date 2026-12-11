"use strict";

const sound = (() => {
  const button = document.querySelector("#audio");
  const tracks = {
    garden: {
      step: .37,
      chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 69]],
      melody: [76, 79, 83, 79, 76, 74, 72, null, 76, 81, 84, 81, 79, 76, 74, null,
        72, 76, 81, 79, 76, 74, 72, null, 74, 79, 81, 83, 81, 79, 74, null],
    },
  };

  let context;
  let output;
  let ticker;
  let theme = "garden";
  let playing = false;
  let roundOver = false;
  let beat = 0;
  let nextNote = 0;

  function tone(note, time, duration, volume, type = "sine") {
    const osc = context.createOscillator();
    const envelope = context.createGain();
    osc.type = type;
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + .018);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    osc.connect(envelope).connect(output);
    osc.start(time);
    osc.stop(time + duration);
  }

  function fillMusic() {
    if (!playing || roundOver || document.hidden) return;
    const track = tracks[theme];
    if (nextNote < context.currentTime) nextNote = context.currentTime + .035;
    while (nextNote < context.currentTime + .12) {
      const note = track.melody[beat % track.melody.length];
      const chord = track.chords[Math.floor(beat / 8) % track.chords.length];
      if (note !== null) tone(note, nextNote, .38, .042, "triangle");
      tone(chord[[0, 2, 1, 3][beat % 4]], nextNote, .45, .029);
      if (beat % 4 === 0) tone(chord[0] - 12, nextNote, .8, .055);
      nextNote += track.step;
      beat++;
    }
  }

  function soundEffect(kind) {
    if (!playing || context.state !== "running") return;
    const now = context.currentTime + .01;
    if (kind === "garden") {
      [79, 86].forEach((note, index) => tone(note, now + index * .055, .18, .085, "triangle"));
    }
    if (kind === "finish") {
      [72, 76, 79, 84].forEach((note, index) => tone(note, now + .24 + index * .115, .48, .11, "triangle"));
    }
  }

  button.addEventListener("click", async () => {
    if (playing) {
      playing = false;
      output.gain.setTargetAtTime(0, context.currentTime, .02);
      clearInterval(ticker);
    } else {
      try {
        if (!context) {
          context = new AudioContext();
          output = context.createGain();
          output.gain.value = 0;
          output.connect(context.destination);
        }
        await context.resume();
        playing = true;
        output.gain.setTargetAtTime(.6, context.currentTime, .04);
        nextNote = context.currentTime;
        fillMusic();
        clearInterval(ticker);
        ticker = setInterval(fillMusic, 72);
        if (roundOver) soundEffect("finish");
      } catch {
        button.title = "音声を再生できません";
        return;
      }
    }
    button.textContent = playing ? "🔊" : "🔇";
    button.setAttribute("aria-pressed", String(playing));
  });

  return {
    play: soundEffect,
    start(gameTheme) {
      theme = gameTheme;
      roundOver = false;
      beat = 0;
      nextNote = context?.currentTime ?? 0;
      fillMusic();
    },
    finish() {
      roundOver = true;
      soundEffect("finish");
    },
  };
})();
