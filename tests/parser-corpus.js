// Six-phrase corpus for the slot-filling parser.
// Run with: node tests/parser-corpus.js

"use strict";

var Parser = require("../app/js/parser.js");

var results = [];

function check(label, actual, expected) {
  var ok = JSON.stringify(actual) === JSON.stringify(expected);
  results.push(ok);
  if (!ok) {
    console.log("FAIL " + label);
    console.log("  expected: " + JSON.stringify(expected));
    console.log("  actual:   " + JSON.stringify(actual));
  } else {
    console.log("ok   " + label);
  }
}

function slotsof(result) {
  return result.slots;
}

// 1. Full sentence: free word order, two doses, stock from "tees goli".
var one = Parser.parse("BP ki goli, subah ek, raat ko ek, tees goli");
check("1 intent", one.intent, "add_medicine");
check("1 slots", slotsof(one), {
  name: "bp ki goli",
  doses: [{ time: "morning", count: 1 }, { time: "night", count: 1 }],
  stock: 30,
  doctor: null
});
check("1 missing", one.missing, []);
check("1 ai", one.ai, "key not set");

// 2. Time first, name last: the name is still found.
var two = Parser.parse("subah ek goli BP ki");
check("2 name", slotsof(two).name, "bp ki goli");
check("2 doses", slotsof(two).doses, [{ time: "morning", count: 1 }]);
check("2 missing", two.missing, ["stock"]);

// 3. Stock without a schedule still asks for doses.
var three = Parser.parse("BP ki goli, tees goli");
check("3 stock", slotsof(three).stock, 30);
check("3 missing", three.missing, ["doses"]);

// 4. Follow-up answer merged through ctx.
var four = Parser.parse("subah ek, raat ek", {
  pending: "doses",
  draft: { name: "bp ki goli", stock: 30 }
});
check("4 merge", slotsof(four), {
  name: "bp ki goli",
  doses: [{ time: "morning", count: 1 }, { time: "night", count: 1 }],
  stock: 30,
  doctor: null
});
check("4 missing", four.missing, []);

// 5. Devanagari input.
var five = Parser.parse("सुबह एक गोली बीपी");
check("5 intent", five.intent, "add_medicine");
check("5 doses", slotsof(five).doses, [{ time: "morning", count: 1 }]);
check("5 name has बीपी", /बीपी/.test(slotsof(five).name), true);

// 6. Mock clinic reply.
check("6 clinic", Parser.parseClinicReply("Appointment confirmed: Tuesday 10:30 AM, token 14"),
  { day: "tuesday", time: "10:30", token: "14" });
check("6 clinic hindi", Parser.parseClinicReply("Kal subah 10 baje, token no. 7"),
  { day: "kal", time: "10:00", token: "7" });
check("6 clinic empty", Parser.parseClinicReply("No details"),
  { day: null, time: null, token: null });

var passed = results.filter(Boolean).length;
console.log("\n" + passed + "/" + results.length + " checks passed");

if (passed !== results.length) {
  process.exit(1);
}
