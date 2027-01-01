// Exercise the built local preview. Only a loopback demo instance is allowed.
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
const journey = process.argv.includes("--journey");
const races = journey || process.argv.includes("--races");
const origin = process.argv.includes("--lists")
  ? "http://127.0.0.1:4398"
  : journey
    ? "http://127.0.0.1:4395"
    : races
      ? "http://127.0.0.1:4394"
      : "http://127.0.0.1:4392";
const w = new JSDOM("<body></body>", {
  url: origin,
  runScripts: "outside-only",
  pretendToBeVisual: true,
}).window;
Object.defineProperty(w, "crypto", { value: crypto });
Object.assign(w, {
  TextEncoder,
  structuredClone,
  scrollTo() {},
  alert() {
    throw Error("Unexpected alert");
  },
  fetch: (url, o) => fetch(origin + url, { ...o, headers: { ...o.headers, origin } }),
});
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
w.HTMLDialogElement.prototype.close = function () {
  this.dispatchEvent(new w.Event("close"));
};
let spoken;
w.Audio = class {
  constructor(src) {
    spoken = src.split("/").pop().split(".")[0];
  }
  pause() {}
  async play() {
    this.onended();
  }
};
w.eval(await (await fetch(origin + "/scripts/adventure-local/entry.jsx")).text());
const wait = () => new Promise((resolve) => setTimeout(resolve, journey ? 85 : 200));
const doc = () => w.document.querySelector("iframe")?.contentDocument;
const get = (s) => doc().querySelector(s);
async function click(label) {
  const b =
    [...doc().querySelectorAll("button")].find(
      (b) =>
        b.textContent.trim() === label ||
        (b.querySelector(".shop-cost") && b.querySelector("span")?.textContent === label),
    ) || get(label);
  assert.ok(b && !b.disabled, label);
  b.click();
  await wait();
}
await new Promise((r) => setTimeout(r, 400));
const searchShop = (v) => {
  const el = get("input[type=search]");
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(el, v);
  el.dispatchEvent(new w.Event("input", { bubbles: true }));
};
if (journey) {
  searchShop("Pikachu");
  await wait();
  await click("Pikachu");
  assert.equal(
    get(".race-focus .shop-cost").textContent,
    "Shop price - " + w.previewCatalog.find((c) => c.id === 25).price + " coins",
  );
  Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(
    get(".race-focus input"),
    "1",
  );
  get(".race-focus input").dispatchEvent(new w.Event("input", { bubbles: true }));
  await click("Start challenge");
  await click("Student");
  for (let stage = 0; stage < 3; stage++) {
    await click(stage ? "Continue" : "Let’s go!");
    for (let k = 0; k < 3; k++) {
      if (stage === 2) await click(".hear");
      const word = stage === 2 ? spoken : get(".question").src.split("/").pop().split(".")[0];
      const option = [...doc().querySelectorAll(".options button")].find(
        (b) => (b.querySelector("img")?.alt || b.textContent) === word,
      );
      assert.ok(option && !option.disabled);
      option.click();
      await wait();
      await click(k === 2 ? "Finish" : "Next");
    }
    if (stage !== 2) await click("Back home");
  }
  await click("Open reward");
  assert.match(doc().body.textContent, /You won Pikachu/);
  await click(".shade .action");
  assert.match(get(".owned-list").textContent, /Vulpix.*Pikachu/);
  assert.equal(get(".balance").textContent.trim(), "100");
  console.log("Daily stages, award, existing collection and coins passed");
  w.close();
  process.exit(0);
}
if (races) {
  searchShop("Vulpix");
  await wait();
  assert.ok(get(".race-pick button").disabled && get(".race-focus button").disabled);
  assert.match(get(".race-pick button").textContent, /Owned/);
  searchShop("Pikachu");
  await wait();
  await click("Pikachu");
  assert.equal(
    get(".race-focus .shop-cost").textContent,
    "Shop price - " + w.previewCatalog.find((c) => c.id === 25).price + " coins",
  );
  await click("Start challenge");
  assert.match(get(".race-list").textContent, /Pikachu.*20 pieces/);
  searchShop("Lapras");
  await wait();
  await click("Lapras");
  await click("Start challenge");
  assert.equal(get(".race-list").children.length, 2);
}
await click("Credits");
get("[name=value]").value = 15;
get("[name=cap]").value = 100;
await click("Save budget");
await click("Teacher");
await click("Budget");
get("[name=value]").value = 60;
await click("Save budget");
await click("Assignments");
await click("New assignment");
await click(".shade .vb-select button:nth-child(2)");
await click("Assign");
assert.match(doc().body.textContent, /credits reserved/);
await click("Student");
assert.match(get(".buddy img").src, /37[.]png/);
if (races) assert.equal(get(".race-list").children.length, 2);
assert.equal(get(".balance").textContent.trim(), "100");
await click(".job");
for (const [i, a] of ["fox", "tiger", "lion", "deer", "elephant", "whale"].entries()) {
  await click(a);
  await click(i === 5 ? "Finish" : "Next");
}
assert.match(doc().body.textContent, /\+10 coins/);
assert.equal(get(".balance").textContent.trim(), "110");
await click(".round");
await click("Teacher");
await click("Progress");
assert.match(doc().body.textContent, /100%/);
await click("Activity");
assert.match(doc().body.textContent, /Paid 10/);
w.close();
console.log(
  "Workspace: admin allocation, budget, assignment, student payout, progress and activity passed",
);
