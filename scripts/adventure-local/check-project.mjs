import { JSDOM } from "jsdom";
import { rolldown } from "rolldown";
import { resolve } from "node:path";
import { dailyStore } from "./daily.mjs";
import assert from "node:assert/strict";

const b = await rolldown({
  input: "src/components/adventure/mount.jsx",
  resolve: { modules: [resolve("node_modules"), "node_modules"] },
  plugins: [
    {
      name: "inline-test",
      resolveId(name) {
        if (name.endsWith(".css?inline")) return "virtual-style";
      },
      load(id) {
        if (id === "virtual-style") return 'export default ""';
      },
    },
  ],
  transform: { define: { "process.env.NODE_ENV": '"production"' } },
});
const {
  output: [js],
} = await b.generate({ format: "iife", name: "preview" });
await b.close();
const w = new JSDOM("<body></body>", {
  url: "http://127.0.0.1:4387",
  runScripts: "outside-only",
  pretendToBeVisual: true,
}).window;
const date = new Date("2027-01-01T04:00:00Z");
const api = dailyStore(":memory:", () => date);
w.structuredClone = structuredClone;
w.TextEncoder = TextEncoder;
Object.defineProperty(w, "crypto", { value: crypto });
w.scrollTo = () => {};
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
w.HTMLDialogElement.prototype.close = function () {
  this.dispatchEvent(new w.Event("close"));
};
w.Audio = class {
  pause() {}
  async play() {
    this.onended();
  }
};
w.fetch = async (url, opts) => {
  assert.equal(url, "/__adventure");
  return Response.json(api(JSON.parse(opts.body)));
};
w.eval(js.code);
const wait = () => new Promise((r) => setTimeout(r, 35));
const context = {
  key: "test",
  roster: { ESL: ["student"] },
  names: { student: "Sample" },
  wallets: { student: 105 },
  collection: { student: ["Old"] },
  credits: 200,
  teacher: "Teacher",
  initialPage: 0,
  words: {
    ESL: ["fox", "tiger", "lion"].map((vocab_word) => ({ vocab_word, vocab_image: "local" })),
  },
};
let doc;
async function open(role) {
  await w.preview.mountAdventure(w, { ...context, initialRole: role });
  await wait();
  doc = w.document.querySelector("iframe").contentDocument;
}
async function click(label) {
  const btn =
    [...doc.querySelectorAll("button")].find(
      (b) => b.textContent.trim() === label || b.querySelector("img")?.alt === label,
    ) || doc.querySelector(label);
  assert.ok(btn && !btn.disabled, label);
  btn.click();
  await wait();
}
await open(0);
doc.querySelector("[name=goal]").value = "1";
await click("Save adventure");
await click("Close");
await open(1);
assert.ok(doc.querySelector(".listen-preview"));
await click("Close");
await open(2);
const words = ["fox", "tiger", "lion"],
  n = Math.floor(date.getTime() / 86400000) % 3;
for (let stage = 0; stage < 3; stage++) {
  await click(stage ? "Continue" : "Let’s go!");
  for (let k = 0; k < 3; k++) {
    if (stage === 2) await click(".hear");
    await click(words[(n + k) % 3]);
    await click(k === 2 ? "Finish" : "Next");
  }
  if (stage !== 2) await click("Back home");
}
await click("Open reward");
await click("View collection");
assert.match(doc.querySelector(".owned-list").textContent, /Old.*Eevee/);
await click("Close");
await open(2);
assert.ok([...doc.querySelectorAll(".path button")].every((b) => b.disabled));
assert.match(doc.body.textContent, /Done today/);
await click("Close");
date.setUTCDate(2);
await open(2);
assert.equal(doc.querySelector(".path button").disabled, false);
assert.match(doc.body.textContent, /0 \/ 3 steps/);
await click("My Pokémon");
assert.match(doc.querySelector(".owned-list").textContent, /Old.*Eevee/);
assert.equal(context.wallets.student, 105);
await click("Close");
for (const role of [1, 2]) {
  const outlet = w.document.createElement("div");
  w.document.body.append(outlet);
  await w.preview.mountAdventure(w, {
    ...context,
    initialRole: role,
    outlet,
    owned: [{ id: 135, name: "Example", types: ["electric"], power: 33 }],
    logout: role === 2 ? () => {} : undefined,
  });
  await wait();
  assert.equal(w.document.querySelector("dialog"), null);
  const frame =
    role === 2
      ? w.document.querySelector("body > iframe[data-student-home]")
      : outlet.querySelector(".class-assignments");
  const content =
    role === 2 ? frame.contentDocument.body.textContent : frame.shadowRoot.textContent;
  if (role === 1) {
    doc = frame.shadowRoot;
    assert.equal(outlet.querySelector("iframe"), null);
    assert.equal(doc.querySelector("aside,header,footer,.dock"), null);
    assert.deepEqual(
      [...doc.querySelectorAll("nav button")].map((b) => b.textContent),
      ["Assignments", "Progress", "Budget", "Activity"],
    );
    await click("Budget");
    assert.ok(doc.querySelector(".limit-hint"));
    assert.equal(doc.querySelectorAll("input").length, 1);
    assert.ok(doc.querySelector(".class-dark"));
    w.document.body.classList.add("ts-bright");
    await wait();
    assert.equal(doc.querySelector(".class-dark"), null);
    await click("Activity");
    await click("Progress");
    await click("Quick award");
    assert.ok(doc.querySelector("dialog[open]"));
    await click('[aria-label="Close"]');
    await click("Assignments");
    await click("New assignment");
    assert.ok(doc.querySelector("dialog[open]"));
    await click('[aria-label="Close"]');
  }
  assert.doesNotMatch(content, /Previous quizzes|More activities/);
  if (role === 2) {
    doc = frame.contentDocument;
    assert.ok(doc.querySelector('[aria-label="Logout"]'));
    assert.equal(doc.querySelectorAll(".dock,aside,header,footer,select").length, 0);
    assert.equal(doc.querySelectorAll(".student-bar nav button").length, 3);

    await click('[aria-label="Theme"]');
    assert.ok(doc.querySelector(".night"));
    await click("My Pok\u00e9mon");
    assert.match(doc.querySelector(".species img").src, /135.png$/);
    assert.match(doc.querySelector(".species").textContent, /electric.*33 PWR/);
  }
  outlet.dispatchEvent(new w.Event("dispose"));
  assert.equal(outlet.childElementCount, 0);
  assert.equal(frame.isConnected, false);
}
const refreshCalls = [];
w.fetch = async () => new Response(null, { status: 401 });
await assert.rejects(
  w.preview.mountAdventure(w, {
    ...context,
    cloud: true,
    initialRole: 1,
    getToken: (r) => {
      refreshCalls.push(r);
      return "fixture";
    },
  }),
  (e) => e.status === 401,
);
assert.deepEqual(refreshCalls, [false, true]);
w.close();
console.log("Mounted project UI: reward, lock, next day and existing ownership passed");
