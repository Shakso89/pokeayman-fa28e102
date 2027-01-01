// Exercise the built local preview. Only a loopback demo instance is allowed.
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:4392";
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
w.eval(await (await fetch(origin + "/scripts/adventure-local/entry.jsx")).text());
const wait = () => new Promise((resolve) => setTimeout(resolve, 200));
const doc = () => w.document.querySelector("iframe")?.contentDocument;
const get = (s) => doc().querySelector(s);
async function click(label) {
  const b =
    [...doc().querySelectorAll("button")].find((b) => b.textContent.trim() === label) || get(label);
  assert.ok(b && !b.disabled, label);
  b.click();
  await wait();
}
await wait();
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
await click("Assign");
assert.match(doc().body.textContent, /credits reserved/);
await click("Student");
assert.equal(get(".balance").textContent.trim(), "100");
await click(".job");
for (const [i, a] of ["fox", "tiger", "lion"].entries()) {
  await click(a);
  await click(i === 2 ? "Finish" : "Next");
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
