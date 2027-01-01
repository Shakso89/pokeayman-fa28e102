import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyStore, taipeiDay } from "./daily.mjs";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";

const id = "a".repeat(64),
  other = "b".repeat(64),
  scope = "c".repeat(64);
test("Taipei midnight, stale tabs, independent learners and single collection entry", () => {
  let now = new Date("2026-12-31T15:59:59.900Z");
  const call = dailyStore(":memory:", () => now);
  const base = { scope, ids: [id] };
  const snapshot = call(base);
  const day1 = { ...base, date: snapshot.date, revision: snapshot.revision };
  assert.equal(snapshot.date, "2026-12-31");
  assert.equal(snapshot.resetAt - now.getTime(), 100);
  const step = (params, stage) => call({ ...params, action: "step", stage, attempts: [1, 2, 1] });
  const claim = (params) => call({ ...params, action: "claim" });
  assert.equal(step(day1, 2).ok, false);
  assert.equal(claim(day1).ok, false);
  for (let day = 0; day < 4; day++) {
    const current = { ...day1, date: taipeiDay(now).date };
    assert.deepEqual(call(base).students[id].today, []);
    for (const stage of [0, 1, 2]) {
      assert.equal(step(current, stage).ok, true);
      assert.equal(step(current, stage).ok, false);
    }
    const win = claim(current);
    assert.equal(win.ok, true);
    assert.deepEqual(win.students[id].scores, [2, 2, 2]);
    assert.equal(win.students[id].pieces[0], Math.min(day + 1, 3));
    assert.deepEqual(win.students[id].unlocked, day < 2 ? [] : [0]);
    assert.equal(claim(current).ok, false);
    assert.equal(step(current, 0).ok, false);
    assert.equal(call({ ...base, ids: [other] }).students[other].caught, false);
    assert.equal(call({ ...base, scope: other }).students[id].caught, false);
    now = new Date(win.resetAt);
    assert.equal(claim(current).ok, false);
    assert.equal(step(current, 0).ok, false);
  }
});
test("Class controls, pause and outdated settings", () => {
  const call = dailyStore();
  const base = { ids: [id], scope, date: taipeiDay().date, revision: 0 };
  assert.equal(call({ ...base, action: "settings", goal: 1, reward: 2, active: false }).ok, true);
  assert.equal(call({ ...base, action: "words", group: 1 }).ok, false);
  assert.equal(
    call({ ...base, revision: 1, action: "step", stage: 0, attempts: [1, 1, 1] }).ok,
    false,
  );
  assert.equal(call({ ...base, revision: 1, action: "words", group: 1 }).ok, true);
  assert.equal(call(base).group, 1);
});
test("Current class, canonical identity, class photos and existing ownership", () => {
  const w = new JSDOM(
    '<button data-controls-subtab="challenges"></button><div id="adventure-admin"></div><div id="class-subtab-quiz"></div><div id="student-dashboard"></div>',
    { url: "http://127.0.0.1:4387", runScripts: "outside-only" },
  ).window;
  let ctx;
  const student = {
    student_name: "Sample",
    coins: 101,
    school_name: "Other",
    class_name: "Other class",
    __backendId: "alias",
  };
  Object.assign(w, {
    openAdventurePreview: (_, c) => (ctx = c),
    currentRole: "student",
    currentStudentRecordId:"", currentStudentLoading:false, currentStudentClassId:"class1",
    currentStudentSchool: "S",
    currentStudentClass: "C",
    getCurrentStudentRecord: () => student,
    getClasses: () => [{ class_name: "C", __backendId: "class1" }],
    canonicalStudentKey: () => "canonical",
    getOwnedPokemonForStudent: () => [{ pokemon_name: "old" }],
    getVocabLists: () => [
      {
        words: ["one", "two", "three"].map((vocab_word) => ({
          vocab_word,
          vocab_image: "/local.jpg",
        })),
      },
    ],
    isVocabListGameActive: () => true,
  });
  w.eval(readFileSync("public/pokeayman/adventure-preview.js", "utf8"));
  w.document.querySelector("#student-dashboard button").click();
  assert.deepEqual([...ctx.roster.C], ["canonical"]);
  assert.equal(ctx.wallets.canonical, 101);
  assert.deepEqual([...ctx.collection.canonical], ["old"]);
  assert.equal(ctx.words.C.length, 3);
  assert.equal(student.coins, 101);
  assert.ok(ctx.key.includes("class1"));
  w.close();
});
