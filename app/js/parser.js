(function (root, factory) {
  "use strict";

  var api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  if (root) {
    root.Parser = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* ------------------------------------------------------------------ *
   * Vocabularies: Hindi (roman), Hinglish, English, Devanagari.
   * ------------------------------------------------------------------ */

  var NUMBER_WORDS = Object.freeze({
    ek: 1, eak: 1, ik: 1,
    do: 2, dv: 2,
    teen: 3, tin: 3, trai: 3,
    char: 4, chaar: 4,
    paanch: 5, panch: 5, panchh: 5,
    chh: 6, chhe: 6, che: 6, chah: 6,
    saat: 7, sat: 7,
    aath: 8, ath: 8,
    nau: 9,
    das: 10, dus: 10,
    gyarah: 11, barah: 12, terah: 13, chaudah: 14,
    pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19,
    bees: 20, bis: 20,
    ikees: 21, bais: 22, teis: 23, chaubees: 24, pachees: 25,
    chhabbees: 26, sattais: 27, atthais: 28, untees: 29, tees: 30,
    chalis: 40, pachas: 50, sattar: 70, assi: 80, nabbe: 90,

    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
    eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
    eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
    forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,

    "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5,
    "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10,
    "ग्यारह": 11, "बारह": 12, "तेरह": 13, "चौदह": 14,
    "पंद्रह": 15, "सोलह": 16, "सत्रह": 17, "अठारह": 18,
    "उन्नीस": 19, "बीस": 20, "तीस": 30
  });

  // Only three dose slots exist in the contract: morning, afternoon, night.
  var TIME_WORDS = Object.freeze({
    subah: "morning", subha: "morning", subeh: "morning", saver: "morning",
    savere: "morning", subahko: "morning", morning: "morning",
    dopahar: "afternoon", dupahar: "afternoon", dopher: "afternoon",
    afternoon: "afternoon", "दोपहर": "afternoon",

    shaam: "night", sham: "night", saam: "night", evening: "night",
    raat: "night", rat: "night", raatko: "night", night: "night",
    "शाम": "night", "रात": "night", "सुबह": "morning",
    "सुबेह": "morning", "सवेरे": "morning"
  });

  var UNIT_WORDS = new Set([
    "goli", "goliyan", "goliyon", "tablet", "tablets", "tab", "tabs",
    "dawa", "dawai", "davai", "dawaiya", "medicine", "medicines",
    "capsule", "capsules", "syrup", "drops", "injection", "dose",
    "गोली", "गोलियां", "गोलियाँ", "दवा", "दवाई", "टैबलेट", "कैप्सूल", "खुराक"
  ]);

  var STOCK_WORDS = new Set([
    "stock", "paas", "pas", "bachi", "bacha", "bache", "bachi", "left",
    "remaining", "baaki", "baki", "shessh", "बची", "बचा", "बाकी", "पास", "स्टॉक"
  ]);

  var DURATION_WORDS = new Set([
    "din", "dino", "dinon", "day", "days", "hafte", "hafta", "hafton",
    "week", "weeks", "mahina", "mahine", "month", "months", "saal", "sal",
    "year", "years", "दिन", "हफ्ता", "हफ्ते", "महीना", "महीने", "साल"
  ]);

  var FREQ_WORDS = new Set([
    "baar", "bar", "times", "time", "once", "twice", "thrice", "daily",
    "roz", "roj", "बार", "प्रतिदिन"
  ]);

  var FILLER_WORDS = new Set([
    "ko", "ka", "ki", "ke", "se", "mein", "me", "par", "pe", "har",
    "aur", "and", "for", "of", "the", "a", "an", "hai", "hain", "h",
    "ho", "hua", "gaya", "gayi", "lena", "lene", "leni", "liye", "le",
    "khana", "khane", "khaiye", "khaya", "after", "before", "baad",
    "pehle", "wala", "wali", "ka", "baje", "bajkar", "please", "plz",
    "zara", "thoda", "sirf", "bhi", "to", "toh", "na", "ji", "meri",
    "mera", "mere", "मेरी", "मेरा", "को", "का", "की", "के", "में", "से",
    "और", "है", "हैं", "लेना", "लेनी", "लिए", "खाना", "खाने",
    // English sentence glue: "I took my medicine in the night".
    "i", "took", "take", "taken", "taking", "my", "have", "has", "had",
    "am", "is", "are", "was", "were", "just", "also", "every", "in", "on",
    "at", "with", "from", "to", "will", "would", "should", "can", "could",
    "want", "need", "remind", "show", "give"
  ]);

  var CONNECTOR_WORDS = new Set(["ki", "ka", "ke", "of", "का", "की", "के"]);

  var STOP_WORDS = new Set(["stop", "ruko", "ruk", "bas", "band", "chup", "shant", "रुको", "बस", "बंद"]);
  var UNDO_WORDS = new Set(["undo", "wapas", "waapas", "wapis", "piche", "peeche", "undo", "वापस", "पीछे"]);
  var REPEAT_WORDS = new Set(["repeat", "dobara", "dohrao", "dohraye", "dohrana", "phir", "batao", "बताओ", "दोबारा", "दोहराओ", "फिर"]);
  var HELP_WORDS = new Set(["help", "madad", "madat", "मदद", "सहायता"]);
  var YES_WORDS = new Set(["haan", "ha", "han", "yes", "ok", "okay", "haanji", "हाँ", "हां", "जी"]);
  var NO_WORDS = new Set(["nahi", "nahin", "no", "nhi", "na", "नहीं", "ना"]);

  // Which language did the user speak? Devanagari is Hindi for sure; otherwise the
  // Hindi and English words around the request decide. null means "cannot tell".
  var HINDI_MARKERS = new Set([
    "hai", "hain", "kya", "mera", "meri", "mere", "mujhe", "main", "hum", "aap",
    "tum", "ki", "ka", "ke", "ko", "se", "mein", "dawai", "dawa", "goli", "goliyan",
    "subah", "dopahar", "shaam", "raat", "din", "kitni", "kitna", "kitne", "kaun",
    "kaunsi", "kab", "kahan", "batao", "bolo", "boliye", "karna", "karni", "kar",
    "chahiye", "nahi", "nahin", "haan", "acha", "theek", "kal", "aaj", "parso",
    "baje", "baad", "pehle", "liye", "lena", "leni", "kha", "gaya", "gayi", "ho",
    "raha", "rahi", "wala", "wali", "bhai", "ji", "apna", "apni", "bachi", "bacha"
  ]);
  var ENGLISH_MARKERS = new Set([
    "the", "is", "are", "am", "i", "me", "my", "mine", "you", "your", "want",
    "need", "take", "took", "have", "has", "had", "please", "every", "morning",
    "afternoon", "evening", "night", "day", "days", "week", "weeks", "tablet",
    "tablets", "medicine", "medicines", "today", "tomorrow", "yesterday", "what",
    "when", "which", "how", "many", "much", "time", "times", "book", "left",
    "remaining", "stock", "yes", "okay", "thanks", "hello", "and", "of", "for",
    "with", "from", "to", "in", "on", "at", "after", "before", "give", "show",
    "list", "remind", "call", "does", "can", "could", "would", "should", "doses",
    "taking", "appointments"
  ]);

  // "hi", "en", or null when the words do not prove either language (a bare
  // "haan", "undo", a number). Callers keep their current language on null.
  function detectLanguage(input) {
    var raw = String(input == null ? "" : input);
    if (/[\u0900-\u097F]/.test(raw)) {
      return "hi";
    }
    var words = raw.toLowerCase().replace(/[^a-z'\s]/g, " ").split(/\s+/);
    var hindi = 0, english = 0;
    words.forEach(function (word) {
      if (!word) { return; }
      if (HINDI_MARKERS.has(word)) { hindi += 1; }
      if (ENGLISH_MARKERS.has(word)) { english += 1; }
    });
    if (hindi === english) { return null; }
    return hindi > english ? "hi" : "en";
  }

  var MEDICINE_HINT = new Set([
    "goli", "goliyan", "dawa", "dawai", "davai", "tablet", "tablets",
    "medicine", "capsule", "capsules", "syrup", "drops", "dose",
    "गोली", "दवा", "दवाई", "टैबलेट"
  ]);

  var DOCTOR_STOPWORDS = new Set([
    "doctor", "dr", "daktar", "docter", "appointment", "book", "booking",
    "milna", "milne", "mil", "karna", "kar", "karo", "hai", "hain",
    "ko", "ka", "ki", "ke", "se", "mein", "me", "par", "pe", "please",
    "plz", "jaldi", "kal", "aaj", "parso", "next", "week", "weeks",
    "din", "day", "days", "subah", "dopahar", "shaam",
    "raat", "morning", "afternoon", "evening", "night", "baje", "time",
    "clinic", "hospital", "ke", "liye", "एक", "मुझे", "मेरा", "डॉक्टर"
  ]);

  /* ------------------------------------------------------------------ *
   * Text helpers.
   * ------------------------------------------------------------------ */

  var DEVANAGARI_DIGITS = /[\u0966-\u096F]/g;
  var EDGE_PUNCT = /^[^a-z0-9\u0900-\u097F]+|[^a-z0-9\u0900-\u097F]+$/g;

  function normalize(text) {
    return String(text == null ? "" : text)
      .toLowerCase()
      .replace(DEVANAGARI_DIGITS, function (digit) {
        return String(digit.charCodeAt(0) - 0x0966);
      })
      .replace(/[\u2018\u2019]/g, "'");
  }

  function toNumber(word) {
    if (word == null) {
      return null;
    }
    var value = String(word).trim();
    if (/^\d+$/.test(value)) {
      return parseInt(value, 10);
    }
    if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, value)) {
      return NUMBER_WORDS[value];
    }
    return null;
  }

  // Keeps commas/periods as "gap" markers so we know when two words belong to
  // the same phrase ("BP ki goli") versus two separate clauses ("... , tees goli").
  function tokenize(text) {
    var spaced = normalize(text).replace(/([,.!?;:|/()"'\[\]{}<>-])/g, " $1 ");
    var pieces = spaced.split(/\s+/);
    var tokens = [];
    var gap = false;

    pieces.forEach(function (piece) {
      if (!piece) {
        return;
      }
      var word = piece.replace(EDGE_PUNCT, "").replace(/[^a-z0-9\u0900-\u097F']/g, "");
      if (!word) {
        gap = true;
        return;
      }
      tokens.push({ word: word, gap: gap });
      gap = false;
    });

    return tokens;
  }

  /* ------------------------------------------------------------------ *
   * Tagging.
   * ------------------------------------------------------------------ */

  function tagWord(word) {
    if (Object.prototype.hasOwnProperty.call(TIME_WORDS, word)) {
      return "time";
    }
    if (toNumber(word) != null) {
      return "count";
    }
    if (UNIT_WORDS.has(word)) {
      return "unit";
    }
    if (STOCK_WORDS.has(word)) {
      return "stock";
    }
    if (DURATION_WORDS.has(word)) {
      return "duration";
    }
    if (FREQ_WORDS.has(word)) {
      return "freq";
    }
    if (CONNECTOR_WORDS.has(word)) {
      return "connector";
    }
    if (FILLER_WORDS.has(word)) {
      return "filler";
    }
    return "name";
  }

  function tagTokens(tokens) {
    tokens.forEach(function (token) {
      token.tag = tagWord(token.word);
    });
    return tokens;
  }

  // First meaningful word next to `index`, walking in `step` direction.
  // Punctuation ("gap") ends the walk, which keeps separate clauses apart.
  function contentNear(tokens, index, step, maxSteps) {
    var steps = 0;
    for (var k = index + step; k >= 0 && k < tokens.length && steps < maxSteps; k += step, steps += 1) {
      var token = tokens[k];
      if (token.gap || (step < 0 && tokens[k + 1] && tokens[k + 1].gap)) {
        return -1;                       // a comma sits between the two words
      }
      if (token.tag === "filler" || token.tag === "connector") {
        continue;
      }
      return k;
    }
    return -1;
  }

  // Looks for the dose count next to a time word: "subah ek", "raat ko do".
  // "do baar" is a frequency, so it is rejected here.
  function countNear(tokens, index, step, maxSteps, used) {
    var steps = 0;
    for (var k = index + step; k >= 0 && k < tokens.length && steps < maxSteps; k += step, steps += 1) {
      var token = tokens[k];
      if (token.gap || (step < 0 && tokens[k + 1] && tokens[k + 1].gap)) {
        return -1;
      }
      if (token.tag === "filler" || token.tag === "connector" ||
          token.tag === "unit" || token.tag === "duration") {
        continue;
      }
      if (token.tag !== "count" || used[k]) {
        return -1;
      }
      var after = contentNear(tokens, k, 1, 2);
      if (after >= 0 && tokens[after].tag === "freq") {
        return -1;
      }
      var before = contentNear(tokens, k, -1, 2);
      if (before >= 0 && tokens[before].tag === "freq") {
        return -1;
      }
      return k;
    }
    return -1;
  }

  /* ------------------------------------------------------------------ *
   * Slot extractors.
   * ------------------------------------------------------------------ */

  function addDose(doses, time, count) {
    for (var i = 0; i < doses.length; i += 1) {
      if (doses[i].time === time) {
        doses[i].count += count;
        return;
      }
    }
    doses.push({ time: time, count: count });
  }

  function sortDoses(doses) {
    var order = { morning: 0, afternoon: 1, night: 2 };
    return doses.slice().sort(function (a, b) {
      return order[a.time] - order[b.time];
    });
  }

  // "subah ek", "ek subah", "raat ko do goli", "subah shaam".
  function extractDoses(tokens, used) {
    var doses = [];
    tokens.forEach(function (token, i) {
      if (token.tag !== "time" || used[i]) {
        return;
      }
      used[i] = true;
      var time = TIME_WORDS[token.word];
      var countIndex = countNear(tokens, i, 1, 3, used);
      if (countIndex < 0) {
        countIndex = countNear(tokens, i, -1, 3, used);
      }
      var count = countIndex >= 0 ? toNumber(tokens[countIndex].word) : null;
      if (countIndex >= 0) {
        used[countIndex] = true;
      }
      if (count == null || count < 1) {
        count = 1; // a time with no number still means one dose
      }
      addDose(doses, time, count);
    });
    return sortDoses(doses);
  }

  // "din mein do baar", "twice a day", "stock mein ...", "30 din": noise for
  // the name, but they must be consumed before name building.
  function markNoise(tokens, used) {
    tokens.forEach(function (token, i) {
      if (token.tag === "stock" || token.tag === "duration" || token.tag === "freq") {
        used[i] = true;
        // "din mein do baar", "30 din": the number belongs to the phrase.
        if (token.tag === "freq" || token.tag === "duration") {
          var back = contentNear(tokens, i, -1, 2);
          if (back >= 0 && tokens[back].tag === "count") {
            used[back] = true;
          }
        }
      }
    });
  }

  // A unit right next to a dose number is the unit of that dose, not the name.
  function markDoseUnits(tokens, used) {
    tokens.forEach(function (token, i) {
      if (token.tag !== "unit" || used[i]) {
        return;
      }
      var back = contentNear(tokens, i, -1, 2);
      var forward = contentNear(tokens, i, 1, 2);
      if (back >= 0 && used[back] &&
          (tokens[back].tag === "count" || tokens[back].tag === "time")) {
        used[i] = true;
        return;
      }
      if (forward >= 0 && used[forward] &&
          (tokens[forward].tag === "count" || tokens[forward].tag === "time")) {
        used[i] = true;
      }
    });
  }

  // "tees goli" = 30 tablets in stock. Duration is a separate, unused slot.
  function extractStock(tokens, used) {
    var hasCue = tokens.some(function (token) {
      return token.tag === "stock";
    });
    var candidates = [];

    tokens.forEach(function (token, i) {
      if (token.tag !== "count" || used[i]) {
        return;
      }
      var back = contentNear(tokens, i, -1, 2);
      var forward = contentNear(tokens, i, 1, 2);
      var nextToUnit =
        (forward >= 0 && tokens[forward].tag === "unit") ||
        (back >= 0 && tokens[back].tag === "unit");
      if (nextToUnit || hasCue) {
        candidates.push(i);
      }
    });

    if (!candidates.length) {
      return null;
    }

    var pick = candidates[candidates.length - 1];
    used[pick] = true;
    return toNumber(tokens[pick].word);
  }
  /* ------------------------------------------------------------------ *
   * Name reconstruction.
   * ------------------------------------------------------------------ */

  function buildName(tokens, used) {
    var material = [];

    tokens.forEach(function (token, i) {
      if (token.tag === "filler" || (used[i] && token.tag !== "unit")) {
        return;
      }
      if (token.tag === "name" || token.tag === "connector") {
        material.push(i);
        return;
      }
      if (token.tag === "unit") {
        var prev = i - 1;
        var next = i + 1;
        var joinsPrev = prev >= 0 && !token.gap && material.indexOf(prev) >= 0;
        var joinsNext = next < tokens.length && !tokens[next].gap &&
          (tokens[next].tag === "name" || tokens[next].tag === "connector");
        // "subah ek goli BP ki": the unit belongs to the name when the name
        // word sits right after it, even though the unit was also used as a dose unit.
        var ownsNextName = used[i] && next < tokens.length && !tokens[next].gap &&
          tokens[next].tag === "name" && !used[next];
        if (joinsPrev || joinsNext || ownsNextName) {
          material.push(i);
        }
      }
    });

    var tailConnector = null;
    while (material.length && tokens[material[material.length - 1]].tag === "connector") {
      tailConnector = tokens[material.pop()].word;
    }
    while (material.length && tokens[material[0]].tag === "connector") {
      material.shift();
    }
    if (!material.length) {
      return null;
    }

    var words = material.map(function (i) {
      return tokens[i].word;
    });

    // "goli BP" (unit said first) reads better as "BP ki goli".
    if (tokens[material[0]].tag === "unit" && words.length > 1) {
      var unitWord = words.shift();
      if (tailConnector) {
        words.push(tailConnector);
      }
      words.push(unitWord);
    }

    var name = words.join(" ").replace(/\s+/g, " ").trim();
    return name || null;
  }

  /* ------------------------------------------------------------------ *
   * Intents.
   * ------------------------------------------------------------------ */

  var NEXT_APPOINTMENT_RE =
    /\b(agla|agli|agle|next|aage)\b.*\b(appointment|visit|milna|milne)\b|\b(appointment|visit)\b.*\b(kab|when|kaunsi|konsi|time)\b/;
  var TODAY_DOSES_RE =
    /\b(aaj|today)\b.*\b(dawai|dawa|dose|doses|goli|goliyan|medicine|medicines|tablet|tablets|lena|leni|take|khana|khani)\b|\b(dawai|dawa|dose|doses|goli|goliyan|medicine|medicines|tablet|tablets)\b.*\b(aaj|today)\b|\btoday'?s?\s+(doses?|medicines?|tablets?)\b/;
  var BOOKING_RE =
    /\b(appointment|appoint|book|booking|milna|milne|dikhana|dikhaye|dikhaaye|checkup|visit|token|doctor|dr|daktar)\b/;

  function hasAny(set, words) {
    for (var i = 0; i < words.length; i += 1) {
      if (set.has(words[i])) {
        return true;
      }
    }
    return false;
  }

  function isWholeSet(set, words) {
    if (!words.length || words.length > 3) {
      return false;
    }
    for (var i = 0; i < words.length; i += 1) {
      if (!set.has(words[i])) {
        return false;
      }
    }
    return true;
  }

  function detectIntent(tokens) {
    var words = tokens.map(function (token) {
      return token.word;
    });
    var lower = words.join(" ");
    var hasUnit = tokens.some(function (token) {
      return token.tag === "unit";
    });
    var hasTime = tokens.some(function (token) {
      return token.tag === "time";
    });
    var hasCount = tokens.some(function (token) {
      return token.tag === "count";
    });

    if (hasAny(UNDO_WORDS, words)) {
      return "undo";
    }
    if (words.length <= 3 && hasAny(STOP_WORDS, words)) {
      return "stop";
    }
    if (words.length <= 4 && hasAny(HELP_WORDS, words) && !hasUnit) {
      return "help";
    }
    if (words.length <= 3 && hasAny(REPEAT_WORDS, words) && !hasUnit && !hasTime) {
      return "repeat";
    }
    if (isWholeSet(YES_WORDS, words) || lower === "theek hai" || lower === "thik hai" || lower === "sahi hai") {
      return "yes";
    }
    if (isWholeSet(NO_WORDS, words) || lower === "nahi hai" || lower === "nahin hai") {
      return "no";
    }
    if (NEXT_APPOINTMENT_RE.test(lower)) {
      return "next_appointment";
    }
    if (TODAY_DOSES_RE.test(lower)) {
      return "today_doses";
    }
    // "How many tablets are left?" is a stock question, not a new medicine.
    if (/\b(how many|how much|kitni|kitna|kitne)\b/.test(lower) &&
        /\b(left|remaining|stock|bachi|bacha|bache|baaki|baki)\b/.test(lower) &&
        !hasTime) {
      return "unknown";
    }
    if (BOOKING_RE.test(lower) && !hasUnit) {
      return "book_appointment";
    }
    if (hasUnit || (hasTime && hasCount) || (hasTime && words.length <= 6)) {
      return "add_medicine";
    }
    return "unknown";
  }

  /* ------------------------------------------------------------------ *
   * Doctor names.
   * ------------------------------------------------------------------ */

  function extractDoctor(tokens) {
    var words = tokens.map(function (token) {
      return token.word;
    });
    var title = ["doctor", "dr", "daktar", "डॉक्टर", "डॉ"];

    for (var i = 0; i < words.length; i += 1) {
      if (title.indexOf(words[i]) < 0) {
        continue;
      }
      var collected = [];
      for (var k = i + 1; k < words.length && collected.length < 3; k += 1) {
        if (DOCTOR_STOPWORDS.has(words[k])) {
          if (collected.length) {
            break;
          }
          continue;
        }
        collected.push(words[k]);
      }
      if (collected.length) {
        return collected.join(" ");
      }
    }

    var boundary = -1;
    for (var b = 0; b < words.length; b += 1) {
      if (words[b] === "se" || words[b] === "paas" ||
          (words[b] === "ke" && words[b + 1] === "paas")) {
        boundary = b;
        break;
      }
    }
    if (boundary > 0) {
      var before = [];
      for (var p = 0; p < boundary; p += 1) {
        if (DOCTOR_STOPWORDS.has(words[p]) || tokens[p].tag === "filler") {
          continue;
        }
        before.push(words[p]);
      }
      if (before.length) {
        return before.slice(-3).join(" ");
      }
    }

    var leftover = [];
    tokens.forEach(function (token) {
      if (token.tag === "name" && !DOCTOR_STOPWORDS.has(token.word)) {
        leftover.push(token.word);
      }
    });
    return leftover.length ? leftover.join(" ") : null;
  }

  /* ------------------------------------------------------------------ *
   * Result shaping.
   * ------------------------------------------------------------------ */

  function emptySlots() {
    return { name: null, doses: [], stock: null, doctor: null };
  }

  function medicineMissing(slots) {
    var missing = [];
    if (!slots.name) {
      missing.push("name");
    }
    if (!slots.doses.length) {
      missing.push("doses");
    }
    if (slots.stock == null) {
      missing.push("stock");
    }
    return missing;
  }

  function medicineConfidence(slots) {
    var score = 0.4;
    if (slots.name) {
      score += 0.2;
    }
    if (slots.doses.length) {
      score += 0.2;
    }
    if (slots.stock != null) {
      score += 0.1;
    }
    return Math.min(0.95, Math.round(score * 100) / 100);
  }

  function parseMedicine(tokens) {
    var used = tokens.map(function () {
      return false;
    });
    var slots = emptySlots();

    markNoise(tokens, used);
    slots.doses = extractDoses(tokens, used);
    markDoseUnits(tokens, used);
    slots.stock = extractStock(tokens, used);
    slots.name = buildName(tokens, used);
    return slots;
  }

  function makeResult(intent, confidence, slots, raw) {
    return {
      intent: intent,
      slots: slots,
      missing: [],
      confidence: confidence,
      ai: "key not set",
      raw: raw
    };
  }

  function mergeContext(result, ctx) {
    var draft = ctx.draft || {};
    var slots = result.slots;

    if (slots.name == null && draft.name) {
      slots.name = draft.name;
    }
    // Command results (yes/no/unknown) carry no slots, so doses may be absent.
    if ((!slots.doses || !slots.doses.length) && Array.isArray(draft.doses)) {
      slots.doses = draft.doses.slice();
    }
    if (slots.stock == null && draft.stock != null) {
      slots.stock = draft.stock;
    }
    if (slots.doctor == null && draft.doctor) {
      slots.doctor = draft.doctor;
    }

    if (result.intent === "add_medicine") {
      result.missing = medicineMissing(slots);
      result.confidence = medicineConfidence(slots);
    } else if (result.intent === "book_appointment") {
      result.missing = slots.doctor ? [] : ["doctor"];
      result.confidence = slots.doctor ? 0.8 : 0.45;
    }
    return result;
  }

  /* ------------------------------------------------------------------ *
   * Public API.
   * ------------------------------------------------------------------ */

  function parse(input, ctx) {
    var raw = String(input == null ? "" : input);
    var tokens = tagTokens(tokenize(raw));

    if (!tokens.length) {
      return makeResult("unknown", 0.1, {}, raw);
    }

    var intent = detectIntent(tokens);

    // Commands and yes/no are never rewritten by the pending follow-up.
    var keep = { undo: 1, stop: 1, repeat: 1, help: 1, yes: 1, no: 1, next_appointment: 1, today_doses: 1 };
    if (ctx && ctx.pending && intent === "unknown") {
      intent = ctx.pending === "doctor" ? "book_appointment" : "add_medicine";
    }
    if (ctx && ctx.pending === "doctor" && intent !== "book_appointment" && !keep[intent]) {
      intent = "book_appointment";
    }

    var result;

    if (intent === "add_medicine") {
      var slots = parseMedicine(tokens);
      result = makeResult(intent, medicineConfidence(slots), slots, raw);
      result.missing = medicineMissing(slots);
    } else if (intent === "book_appointment") {
      var booking = emptySlots();
      booking.doctor = extractDoctor(tokens);
      result = makeResult(intent, booking.doctor ? 0.8 : 0.45, booking, raw);
      result.missing = booking.doctor ? [] : ["doctor"];
    } else if (intent === "unknown") {
      result = makeResult("unknown", 0.2, {}, raw);
    } else {
      result = makeResult(intent, 0.95, {}, raw);
    }

    if (ctx && ctx.draft) {
      mergeContext(result, ctx);
    }
    return result;
  }

  function parseAsync(input, ctx) {
    return Promise.resolve(parse(input, ctx));
  }

  /* ------------------------------------------------------------------ *
   * Mock clinic reply: { day, time, token }.
   * ------------------------------------------------------------------ */

  var DAY_WORDS = [
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "somvar", "mangalvar", "budhvar", "guruvar", "shukravar", "shanivar", "ravivar",
    "somvaar", "mangalvaar", "budhvaar", "guruvaar", "shukravaar", "shanivaar", "ravaivaar",
    "aaj", "kal", "parso", "today", "tomorrow"
  ];

  function pad2(value) {
    return (value < 10 ? "0" : "") + value;
  }

  function formatClock(hour, minute, suffix) {
    if (suffix === "pm" && hour < 12) {
      hour += 12;
    }
    if (suffix === "am" && hour === 12) {
      hour = 0;
    }
    if (hour > 23) {
      hour = hour % 24;
    }
    if (minute > 59) {
      minute = 0;
    }
    return pad2(hour) + ":" + pad2(minute);
  }

  function guessSuffix(text) {
    if (/\b(pm|shaam|sham|evening|raat|rat|night|dopahar|dupahar|afternoon)\b/.test(text)) {
      return "pm";
    }
    if (/\b(am|subah|subha|savere|morning)\b/.test(text)) {
      return "am";
    }
    return null;
  }

  function parseClock(text) {
    var match = text.match(/\b(\d{1,2})[:.](\d{2})\s*(am|pm)?/);
    if (match) {
      return formatClock(parseInt(match[1], 10), parseInt(match[2], 10),
        match[3] || guessSuffix(text));
    }

    match = text.match(/\b(\d{1,2})\s*(?:baje|baj|o'?\s?clock)\b/);
    if (match) {
      return formatClock(parseInt(match[1], 10), 0, guessSuffix(text));
    }

    match = text.match(/\b(\d{1,2})\s*(am|pm)\b/);
    if (match) {
      return formatClock(parseInt(match[1], 10), 0, match[2]);
    }

    var pieces = text.replace(/([,.!?;:])/g, " ").split(/\s+/);
    for (var i = 0; i < pieces.length - 1; i += 1) {
      if (!/^(baje|baj)$/.test(pieces[i + 1])) {
        continue;
      }
      var value = toNumber(pieces[i]);
      if (value != null && value <= 24) {
        return formatClock(value, 0, guessSuffix(text));
      }
    }
    return null;
  }

  function parseClinicReply(input) {
    var text = normalize(input).trim();
    var day = null;
    var time = null;
    var token = null;

    if (!text) {
      return { day: null, time: null, token: null };
    }

    var dayMatch = text.match(new RegExp("\\b(" + DAY_WORDS.join("|") + ")\\b"));
    if (dayMatch) {
      day = dayMatch[1];
    }

    time = parseClock(text);

    var tokenMatch = text.match(/\btoken\b\s*(?:no\.?|number|num|#)?\s*[:\-]?\s*(\d{1,4})/) ||
      text.match(/\btoken\b[^0-9]{0,8}(\d{1,4})/);
    if (tokenMatch) {
      token = tokenMatch[1];
    }

    return { day: day, time: time, token: token };
  }

  return {
    parse: parse,
    parseAsync: parseAsync,
    parseClinicReply: parseClinicReply,
    detectLanguage: detectLanguage,
    numberWords: NUMBER_WORDS,
    timeWords: TIME_WORDS
  };
});
