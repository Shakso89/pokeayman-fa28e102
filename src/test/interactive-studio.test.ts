import { it, expect, vi } from "vitest";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
const read = (file: string) => readFileSync("public/pokeayman/" + file, "utf8");
function setup() {
  const dom = new JSDOM(read("studio/index.html").replace(/<script[^>]*><\/script>/g, ""), {
    url: "http://127.0.0.1/pokeayman/studio/index.html?interactive",
    runScripts: "dangerously",
  });
  const w: any = dom.window;
  w.indexedDB = { open: () => ({}) };
  w.structuredClone = structuredClone;
  w.scrollTo = () => {};
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.HTMLElement.prototype.scrollIntoView = () => {};
  for (const file of [
    "app-confirm",
    "giphy",
    "studio/scenes",
    "studio/connect",
    "studio/activities",
    "studio/media",
    "studio/studio",
  ]) {
    const s = w.document.createElement("script");
    s.textContent = read(file + ".js");
    w.document.body.append(s);
  }
  const q = (s: string) => w.document.querySelector(s);
  const click = (s: string) => q(s).click();
  return { w, q, click };
}
it("switches scenes from the editor and keeps action captions after reloading", async () => {
  const { w, q, click } = setup();
  expect(q("#kitty")).toBeTruthy();
  const visual = w.media({
    url: "https://example.com/photo.jpg",
    credit: "Pexels",
    source: "https://pexels.com/",
  });
  expect(visual).toContain("<img");
  expect(visual).not.toContain("Pexels");
  click(".scene-modes button:first-child");
  expect(q("#words").textContent).toContain("duck");
  click(".scene-modes button:nth-child(2)");
  expect(q("#words").textContent).toContain("robot");
  click(".scene-modes button:nth-child(3)");
  click("#changes button:nth-child(2)");
  const input = q("#scene-caption");
  input.value = "It is underneath.";
  input.dispatchEvent(new w.Event("input"));
  const lesson = w.eval("structuredClone(lesson)");
  w.startGrammarStudio({ lesson });
  click("#changes button:nth-child(2)");
  expect(q("#words").textContent).toBe("It is underneath.");
  w.close();
});
it("saves pins, media and labels, and reveals a picture sentence in presentation", async () => {
  const { w, q, click } = setup();
  const save = vi.fn();
  w.startGrammarStudio({ lesson: w.eval("structuredClone(lesson)"), save, cls: "A" });
  await w.classSave();
  expect(save).toHaveBeenCalled();
  w.startGrammarStudio({ lesson: save.mock.calls[0][0], practice: true });
  w.jump(1);
  click(".scene-custom button:nth-child(2)");
  expect(q(".scene-custom .big").textContent).toBe("…");
  click(".scene-custom .gold");
  expect(q(".scene-custom .big").textContent).toBe("It is nighttime.");
  w.jump(2);
  click(".pin:nth-of-type(2)");
  expect(q(".scene-custom .big").textContent).toContain("river");
  expect(q(".scene-map img").src).toContain("home-habitat");
  w.close();
});
it("marks reordered words, preserving case, spacing and punctuation", () => {
  const { w, q, click } = setup();
  w.jump(3);
  click("#student .mint");
  expect([...w.document.querySelectorAll(".big mark")].map((e: any) => e.textContent)).toEqual([
    "what",
    "is",
    "it",
    "What",
    "it",
    "is",
  ]);
  expect(w.compare("She likes cats.", "she likes dogs.")).toBe(
    "<mark>She</mark> likes <mark>cats</mark>.",
  );
  expect(w.compare("I am here", "I am still here")).toBe("I am here");
  expect(w.compare("Go now!", "go now?")).toBe("<mark>Go</mark> now<mark>!</mark>");
  expect(w.compare("It is it", "It it is")).toBe("It <mark>is</mark> <mark>it</mark>");
  w.close();
});
it("does not remove a stage until explicitly confirmed", async () => {
  const { w, q, click } = setup();
  const before = w.eval("lesson.items.length");
  const cancel = w.removeStep();
  click(".pk-confirm button");
  await cancel;
  expect(w.eval("lesson.items.length")).toBe(before);
  const apply = w.removeStep();
  click(".pk-confirm .danger");
  await apply;
  expect(w.eval("lesson.items.length")).toBe(before - 1);
  expect(q(".pk-confirm")).toBeNull();
  w.close();
});

it("adds lesson activities, restores settings and isolates presentation changes", () => {
 const {w,q,click}=setup();
 const run=(s:string)=>w.eval(s);
 w.insert(9);
 expect(q("#activity .actor")).toBeTruthy();
 const edit=(key:string,value:string)=>{
 const el=q('.activity-tools input[oninput*=".'+key+'="]');
 el.value=value;el.dispatchEvent(new w.Event("input"));
 };
 edit("line1","The dog is hiding.");
 click("#task button:nth-child(2)");
 expect(q("#task .sentence").textContent).toBe("The dog is hiding.");
 expect(run("validated(stage()).activity.line1")).toBe("The dog is hiding.");
 w.insert(10);
 edit("who3","Three children");
 edit("act1","playing");
 click("#task button");
 expect(q("#task .sentence").textContent).toContain("Three children are playing");
 expect(run("stage().activity.n")).toBe(2);
 w.insert(11);
 click(".activity-tools input[type=checkbox]");
 ["I play football","Do I play football?","I do not play football."].forEach((s,i)=>edit("version"+i,s));
 run("lesson.items[idx]=validated(stage());render()");
 click("#task button:nth-child(2)");
 expect(q("#tokens button").textContent).toBe("Do");
 click("#task .actions:last-child button");
 click("#task .actions:last-child button:nth-child(2)");
 expect(q("#feedback").textContent).toContain("Try again");
 click("#task .actions:last-child button:last-child");
 click("#task .actions:last-child button:nth-child(2)");
 expect(q("#feedback").textContent).toContain("Great work");
 w.play();w.jump(3);expect(q("#activity")).toBeTruthy();click("#task button:nth-child(3)");w.play();
 expect(run("stage().activity.form")).toBe(0);
 w.close();
});
