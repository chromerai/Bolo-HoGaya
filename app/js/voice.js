(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; } if (root) { root.Voice = api; }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  // Bolo, Ho Gaya voice layer: browser ASR + TTS + WebAudio earcons (no UI).
  var G = typeof globalThis !== "undefined" ? globalThis : {};
  var SR = G.SpeechRecognition || G.webkitSpeechRecognition || null;
  var synth = G.speechSynthesis || null;
  var START_TIMEOUT_MS = 10000;      // nobody started speaking at all
  var SILENCE_MS = 1400;             // this much quiet after a word = done
  var MAX_LISTEN_MS = 30000;         // hard safety cap for one turn
  var MAX_RESTARTS = 4;              // mobile Chrome ends sessions at pauses
  var SPEECH_BASE_MS = 1500;         // cushion for a hung synthesiser
  var SPEECH_PER_CHAR_MS = 120;      // rough hi-IN estimate at rate 0.9
  var PERMISSION_ERRORS = ["not-allowed", "service-not-allowed", "permission-denied", "permission_denied"];
  var supported = { recognition: !!SR, speech: !!synth };
  var activeSettle = null;           // settles the pending listenOnce()
  var finishSpeech = null;           // settles the pending speak()
  var audioCtx = null;
  function safe(fn) { try { fn(); } catch (e) { /* browser quirks are not errors here */ } }

  // "hi" / "hi-IN" / "en" / "en-IN" -> a locale the recogniser and voice know.
  function localeFor(lang) {
    var value = String(lang == null ? "" : lang).toLowerCase();
    if (value.indexOf("en") === 0) { return "en-IN"; }
    return "hi-IN";
  }

  // Picks the best of the alternatives: highest confidence wins.
  function bestAlternative(results) {
    var best = null;
    for (var i = 0; i < results.length; i += 1) {
      var text = String(results[i].transcript || "").trim();
      var confidence = typeof results[i].confidence === "number" && !isNaN(results[i].confidence) ? results[i].confidence : 0;
      if (text && (!best || confidence > best.confidence)) { best = { text: text, confidence: confidence }; }
    }
    return best;
  }

  // One turn: the mic stays open while the user talks and closes after a pause,
  // never after a fixed short window. Interim results keep mobile Chrome alive.
  function listenOnce(options) {
    if (!supported.recognition) {
      return Promise.resolve({ error: "unsupported" });
    }
    if (activeSettle) { activeSettle({ error: "silence" }); }   // never two cycles
    var lang = localeFor(options && options.lang);

    return new Promise(function (resolve) {
      var rec = null;
      var settled = false, finals = {}, interim = "", finalText = "", confidence = 0;
      var heard = false, restarts = 0, lastActivity = 0;
      var startTimer = null, maxTimer = null, silenceTimer = null;

      function transcript() {
        var pieces = Object.keys(finals).sort(function (a, b) { return Number(a) - Number(b); })
          .map(function (key) { return finals[key]; });
        if (interim) { pieces.push(interim); }
        return [finalText].concat(pieces).join(" ").replace(/\s+/g, " ").trim();
      }
      function cleanup() {
        [startTimer, maxTimer, silenceTimer].forEach(function (id) { if (id) { clearTimeout(id); } });
        startTimer = maxTimer = silenceTimer = null;
        if (rec) {
          rec.onresult = null; rec.onerror = null; rec.onend = null;
          safe(function () { rec.abort(); });    // stop the microphone
        }
        if (activeSettle === settle) { activeSettle = null; }
      }
      function heardSomething() {
        var text = transcript();
        return text ? { text: text, confidence: confidence } : { error: "silence" };
      }
      function settle(value) {
        if (settled) { return; }
        settled = true;
        cleanup();
        resolve(value);
      }
      // The user paused after speaking: keep the whole sentence and close the mic.
      function waitForSilence() {
        if (silenceTimer) { clearTimeout(silenceTimer); }
        silenceTimer = setTimeout(function () {
          if (heard) { settle(heardSomething()); }
        }, SILENCE_MS);
      }
      function onResult(event) {
        if (!event || !event.results) { return; }
        var seen = transcript();
        for (var i = 0; i < event.results.length; i += 1) {
          var result = event.results[i];
          if (!result) { continue; }
          var piece = bestAlternative(result);
          if (!piece) { continue; }
          if (typeof piece.confidence === "number" && piece.confidence > confidence) {
            confidence = piece.confidence;
          }
          if (result.isFinal) { finals[i] = piece.text; interim = ""; }
          else { interim = piece.text; }
        }
        if (transcript() !== seen) {
          // A new word arrived: restart the quiet countdown.
          heard = true;
          lastActivity = Date.now();
          if (startTimer) { clearTimeout(startTimer); startTimer = null; }
          waitForSilence();
        }
      }
      function onError(event) {
        var code = String((event && event.error) || "");
        var denied = PERMISSION_ERRORS.indexOf(code) >= 0;
        settle(heard || transcript() ? heardSomething() : { error: denied ? "denied" : "silence" });
      }
      function onEnd() {
        if (settled) { return; }
        // Some phones end recognition at every pause even with continuous = true.
        // Carry the words over into a fresh session and keep the mic open.
        if (heard && restarts < MAX_RESTARTS && Date.now() - lastActivity < SILENCE_MS + 900) {
          restarts += 1;
          finalText = transcript(); finals = {}; interim = "";
          open();
          return;
        }
        settle(heard || transcript() ? heardSomething() : { error: "silence" });
      }
      function open() {
        rec = new SR();
        rec.lang = lang;
        rec.maxAlternatives = 3;
        rec.interimResults = true;     // partial words prove the user is still talking
        rec.continuous = true;         // do not hang up at the first short pause
        rec.onresult = onResult;
        rec.onerror = onError;
        rec.onend = onEnd;
        try { rec.start(); } catch (e) { settle({ error: "silence" }); }
      }

      startTimer = setTimeout(function () {
        if (!heard) { settle({ error: "silence" }); }
      }, START_TIMEOUT_MS);
      maxTimer = setTimeout(function () {
        settle(heard || transcript() ? heardSomething() : { error: "silence" });
      }, MAX_LISTEN_MS);

      activeSettle = settle;
      open();
    });
  }

  // Voices for the language we are about to speak (Hindi first, then English).
  function pickVoice(locale) {
    if (!synth || typeof synth.getVoices !== "function") { return null; }
    var voices = []; safe(function () { voices = synth.getVoices() || []; });
    var english = locale.indexOf("en") === 0;
    var exact = null, sameLanguage = null, anyEnglish = null, anyHindi = null;
    voices.forEach(function (voice) {
      var lang = String(voice.lang || "").toLowerCase().replace("_", "-");
      if (!exact && lang === locale.toLowerCase()) { exact = voice; }
      if (!sameLanguage && lang.indexOf(locale.slice(0, 2).toLowerCase() + "-") === 0) { sameLanguage = voice; }
      if (lang.indexOf("en-in") === 0 && !anyEnglish) { anyEnglish = voice; }
      if ((lang === "hi" || lang.indexOf("hi-in") === 0) && !anyHindi) { anyHindi = voice; }
    });
    if (english) { return exact || sameLanguage || anyEnglish || null; }
    return exact || sameLanguage || anyHindi || anyEnglish || null;
  }

  function speak(text, lang) {
    var message = String(text == null ? "" : text).trim();
    if (!supported.speech || !message) { return Promise.resolve(); }
    if (activeSettle) { activeSettle({ error: "silence" }); }   // never talk over the mic
    var locale = localeFor(lang);
    return new Promise(function (resolve) {
      var settled = false, timer = null;
      function finish() {
        if (settled) { return; }
        settled = true;
        if (timer) { clearTimeout(timer); timer = null; }
        if (finishSpeech === finish) { finishSpeech = null; }
        resolve();
      }
      var utterance = new G.SpeechSynthesisUtterance(message);
      utterance.lang = locale;
      utterance.rate = locale.indexOf("en") === 0 ? 0.95 : 0.9;
      var voice = pickVoice(locale);
      if (voice) { utterance.voice = voice; }
      utterance.onend = finish; utterance.onerror = finish;
      finishSpeech = finish;
      // If onend never fires, this timer settles the promise anyway.
      timer = setTimeout(function () { safe(function () { synth.cancel(); }); finish(); },
        SPEECH_BASE_MS + message.length * SPEECH_PER_CHAR_MS);
      try { synth.speak(utterance); } catch (e) { finish(); }
    });
  }

  // Created on first call, which must come from a user gesture so the
  // browser's autoplay policy lets it play.
  function audio() {
    if (!audioCtx) {
      var Ctx = G.AudioContext || G.webkitAudioContext;
      if (!Ctx) { return null; }
      safe(function () { audioCtx = new Ctx(); });
      if (!audioCtx) { return null; }
    }
    if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
      safe(function () { audioCtx.resume(); });
    }
    return audioCtx;
  }

  function tone(ctx, frequency, startAt, duration, type, peak) {
    var oscillator = ctx.createOscillator(), gain = ctx.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(peak || 0.15, startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.start(startAt); oscillator.stop(startAt + duration + 0.02);
  }

  function earcon(kind) {
    var ctx = audio();
    if (!ctx) { return false; }
    var now = ctx.currentTime + 0.01;
    if (kind === "listen") { tone(ctx, 660, now, 0.12); tone(ctx, 990, now + 0.13, 0.16); }     // rising
    else if (kind === "saved") { tone(ctx, 880, now, 0.12); tone(ctx, 1320, now + 0.16, 0.14); }  // double chime
    else if (kind === "error") { tone(ctx, 160, now, 0.35, "sawtooth", 0.12); }                    // low buzz
    else { return false; }
    return true;
  }

  function cancel() {
    if (activeSettle) { activeSettle({ error: "silence" }); }
    if (synth) { safe(function () { synth.cancel(); }); }
    if (finishSpeech) { finishSpeech(); }
  }

  return {
    supported: supported,
    speak: speak,
    listenOnce: listenOnce,
    cancel: cancel,
    earcon: earcon,
    localeFor: localeFor
  };
});
