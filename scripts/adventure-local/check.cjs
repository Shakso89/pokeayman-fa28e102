const { JSDOM } = require("jsdom"),
  fs = require("fs"),
  assert = require("assert");
const w = new JSDOM(fs.readFileSync("adventure.html", "utf8"), {
  url: "http://127.0.0.1:4386",
  runScripts: "outside-only",
  pretendToBeVisual: true,
}).window;
w.scrollTo = () => {};
w.structuredClone = structuredClone;
w.crypto.randomUUID = require("crypto").randomUUID;
const wait = () => new Promise((r) => setTimeout(r, 32)),
  data = () => JSON.parse(w.localStorage.getItem("adventure-demo-v4")),
  get = (s) => w.document.querySelector(s);
const click = async (t) => {
  let node = [...w.document.querySelectorAll("button")].find(
    (n) =>
      n.textContent.trim() === t ||
      n.getAttribute("aria-label") === t ||
      n.querySelector("img")?.alt === t,
  );
  if (!node) node = get(t);
  if (!node || node.disabled) throw Error("missing " + t);
  node.click();
  await wait();
};
async function run(list) {
  for (let [i, a] of list.entries()) {
    await click(a);
    await click(i === 2 ? "Finish" : "Next");
  }
}
w.Audio = class {
  constructor(url) {
    this.url = url;
  }
  pause() {}
  async play() {
    const r = await fetch("http://127.0.0.1:4386/scripts/adventure-local/" + this.url);
    assert.equal(r.status, 200);
    assert.ok((await r.arrayBuffer()).byteLength > 10000);
    this.onended();
  }
};
async function listen() {
  for (const word of ["fox", "tiger", "lion"]) {
    assert.ok(get(".photos button").disabled);
    await click(".hear");
    await click(word);
    await click(word === "lion" ? "Finish" : "Next");
  }
}
async function test() {
  w.eval(await (await fetch("http://127.0.0.1:4386/scripts/adventure-local/entry.jsx")).text());
  await wait();
  for (const t of [
    "Save adventure",
    "Credits",
    "Save budget",
    "Teacher",
    "New assignment",
    "Assign",
    "Student",
    "Let’s go!",
    "tiger",
  ])
    await click(t);
  await run(["fox", "tiger", "lion"]);
  console.log("first run", data().history[0].score, data().students["demo-0"].earned);
  await click("Try assignment again");
  await run(["fox", "tiger", "lion"]);
  await click("Back home");
  await click("Continue");
  await run(["is", "have", "has"]);
  await click("Back home");
  await click("Continue");
  await listen();
  await click("Open reward");
  await click("Back home");
  let d = data();
  assert.equal(d.students["demo-0"].earned, 10);
  assert.equal(d.students["demo-0"].pieces[0], 1);
  assert.equal(d.events.filter((e) => e.kind === "Paid").length, 1);
  for (let t of [
    "Theme",
    "Teacher",
    "Progress",
    "Budget",
    "Activity",
    "Day 1",
    "Start day 2",
    "Admin",
    "Activity",
  ])
    await click(t);
  d = data();
  assert.equal(d.events.filter((e) => e.kind === "Released").length, 1);
  await click("Student");
  for (const day of [2, 3]) {
    await click("Let’s go!");
    await run(["fox", "tiger", "lion"]);
    await click("Back home");
    await click("Continue");
    await run(["is", "have", "has"]);
    await click("Back home");
    await click("Continue");
    await listen();
    await click("Open reward");
    if (day === 2) {
      await click("Back home");
      await click("Day 2");
      await click("Start day 3");
    }
  }
  await click("View collection");
  assert.match(get(".owned-list").textContent, /Vulpix.*Eevee/);
  d = data();
  assert.deepEqual(d.students["demo-0"].unlocked, [0]);
  assert.equal(d.students["demo-0"].earned, 10);
  assert.equal(d.students["demo-1"].pieces[0], 0);
  console.log(
    "ok",
    d.events.map((e) => e.kind),
    d.students["demo-0"],
  );
  await click("Admin");
  get("select[name=reward]").value = "1";
  get("select[name=goal]").value = "1";
  await click("Save adventure");
  await click("Teacher");
  const select = [...w.document.querySelectorAll("select")].find((el) =>
    el.textContent.includes("whale"),
  );
  select.value = "1";
  select.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait();
  await click("Day 3");
  await click("Start day 4");
  await click("Student");
  assert.match(w.document.body.textContent, /Find Pikachu/);
  await click("Let’s go!");
  await run(["fox", "tiger", "lion"]);
  await click("Back home");
  await click("Continue");
  await run(["is", "have", "has"]);
  await click("Back home");
  await click("Continue");
  for (const word of ["deer", "elephant", "whale"]) {
    await click(".hear");
    await click(word);
    await click(word === "whale" ? "Finish" : "Next");
  }
  await click("Open reward");
  await click("View collection");
  assert.match(get(".owned-list").textContent, /Vulpix.*Eevee.*Pikachu/);
  const reload = new JSDOM(fs.readFileSync("adventure.html", "utf8"), {
    url: w.location.href,
    runScripts: "outside-only",
    pretendToBeVisual: true,
  }).window;
  reload.scrollTo = () => {};
  reload.localStorage.setItem("adventure-demo-v4", JSON.stringify(data()));
  reload.eval(
    await (await fetch("http://127.0.0.1:4386/scripts/adventure-local/entry.jsx")).text(),
  );
  await wait();
  for (const role of ["Student", "My Pokémon"]) {
    [...reload.document.querySelectorAll("button")]
      .find((b) => b.textContent.trim() === role)
      .click();
    await wait();
  }
  assert.match(reload.document.querySelector(".owned-list").textContent, /Vulpix.*Eevee.*Pikachu/);
  console.log("Second reward and reload passed");
  reload.close();
  w.close();
}
test().catch((e) => {
  console.log(e.message, w.document.body.textContent.slice(-270));
  process.exit(1);
});
