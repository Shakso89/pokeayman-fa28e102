import { describe, it, expect } from "vitest";
import { normalizeStudioDraft } from "../lib/grammar-studio";
import fs from "node:fs";
import path from "node:path";
import { JSDOM } from "jsdom";
const read = (file: string) =>
  fs.readFileSync(path.resolve(__dirname, "../../public/pokeayman", file), "utf8");
describe("Grammar Studio", () => {
  it("rejects ambiguous checks, unsupported verbs and invalid scenes", () => {
    const draft = normalizeStudioDraft({
      stages: [
        { kind: "practice", prompt: "He ___", choices: ["is", "Is", "are"], answer: "is" },
        { kind: "compare", lines: ["one"] },
        { kind: "scene", scene: "unknown" },
        { kind: "verb", verb: { base: "go" } },
        { kind: "practice", prompt: "He ___", choices: ["is", "am", "are"], answer: "are not" },
        { kind: "practice", prompt: "She ___", choices: ["am", "is", "are"], answer: "is" },
      ],
    });
    expect(draft.items).toHaveLength(1);
    expect(draft.items[0].answer).toBe(1);
  });
  it("opens the twelve stage choices and imports class vocabulary without changing the original", () => {
    const html = read("studio/index.html").replace(/<script[^>]*><\/script>/g, "");
    const dom = new JSDOM(html, {
      url: "http://127.0.0.1/pokeayman/studio/index.html",
      runScripts: "dangerously",
    });
    const w: any = dom.window;
    w.eval(read("giphy.js"));
    w.indexedDB = { open: () => ({}) };
    w.structuredClone = structuredClone;
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    for (const file of ["scenes", "connect", "activities", "media", "studio"]) {
      let script = w.document.createElement("script");
      script.textContent = read("studio/" + file + ".js");
      w.document.body.append(script);
    }
    const original = { list: "Sports", word: "run", sentence: "I run." };
    w.startGrammarStudio({ words: [original], cls: "ESL", canAI: true });
    expect(w.document.querySelectorAll(".types button")).toHaveLength(12);
    w.vocabulary();
    w.toggleWord(0);
    w.fromWords(0);
    expect(w.document.querySelector("#student").textContent).toContain("I run.");
    w.vocabulary();
    w.fromWords(7);
    expect(w.document.querySelector("#vfing").value).toBe("running");
    w.insert(8);
    expect(w.document.querySelector("#words").textContent).toContain("duck");
    for (let i = 1; i <= 6; i++) w.insert(i);
    expect(w.document.querySelectorAll("aside .card")).toHaveLength(9);
    expect(original.sentence).toBe("I run.");
    w.jump(0);
    w.openMedia(0);
    expect(w.document.querySelectorAll("#picker [data-mode]")).toHaveLength(4);
    expect(w.document.querySelector('input[type="file"]')).toBeNull();
    const row = w.eval("stage().rows[0]");
    for (const value of ["data:image/png;base64,abc", "https://pixabay.com/get/temp", "javascript:void(0)"]) {
      expect(w.linkOnly(value)).toBe("");
      row.url = value;
      expect(w.canSaveMedia()).toBe(false);
    }
    row.url = "https://example.org/run.gif";
    expect(w.canSaveMedia()).toBe(true);
    w.PERMANENT_VOCAB_WORDS = { run: row.url };
    expect(w.savedPictures("Run")).toEqual([row.url]);
    dom.window.close();
  });
  it("keeps preview lessons scoped to their teacher and class without calling the SDK", async () => {
    const dom = new JSDOM("<body></body>", { url: "http://127.0.0.1/", runScripts: "dangerously" }),
      w: any = dom.window;
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    Object.assign(w, {
      currentTeacher: "Teacher One",
      navClass: "A",
      navSchool: "S",
      currentRole: "teacher",
      allData: ["A", "B"].map((cls) => ({
        type: "vocab_word",
        school_name: "S",
        class_name: cls,
        vocab_word: cls,
      })),
    });
    w.crypto.randomUUID = () => "studio-test-id";
    w.eval(read("studio/host.js"));
    w.grammarStudio.open();
    const frame = w.document.querySelector("iframe");
    let env: any;
    frame.contentWindow.startGrammarStudio = (data: any) => (env = data);
    frame.dispatchEvent(new w.Event("load"));
    expect(env.words.map((a: any) => a.word)).toEqual(["A"]);
    await env.save({ name: "Test", items: [{ rows: [{ text: "I run." }] }] });
    expect(w.grammarStudio.localDecks()).toHaveLength(1);
    w.currentTeacher = "Teacher Two";
    expect(w.grammarStudio.localDecks()).toEqual([]);
    dom.window.close();
  });
});
