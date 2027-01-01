import { it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
it("renders identical class and bank cards and protects other teachers' decks", async () => {
  const doc = document.implementation.createHTMLDocument();
  doc.body.innerHTML = [
    "grammar-decks-container",
    "teacher-grammar-decks-grid",
    "teacher-grammar-decks-status",
    "teacher-grammar-actions",
  ]
    .map((id) => '<div id="' + id + '"></div>')
    .join("");
  const mine = {
    type: "grammar_deck",
    __backendId: "mine",
    grammar_deck_name: "Let's go",
    teacher_id: "1",
    teacher_name: "T",
    school_name: "School",
    class_name: "Class",
    rules: [{ title: "Rule" }],
    studio_lesson: { items: [] },
  };
  const other = { ...mine, __backendId: "other", teacher_id: "2" };
  const win: any = {
    parent: {},
    addEventListener: vi.fn(),
    isAymanTeacher: () => true,
    canManageClass: () => true,
    toast: vi.fn(),
    dataSdk: { delete: vi.fn() },
    grammarStudio: { open: vi.fn(), localDecks: () => [] },
  };
  new Function(
    "window",
    "document",
    "allData",
    "currentTeacher",
    "currentTeacherRecordId",
    "currentRole",
    "navSchool",
    "navClass",
    readFileSync("public/pokeayman/grammar-decks.js", "utf8"),
  )(win, doc, [mine, other], "T", "1", "teacher", "School", "Class");
  win.renderClassGrammarDecks();
  win.renderTeacherOwnedGrammarDecks();
  const grid = doc.getElementById("teacher-grammar-decks-grid")!;
  expect(grid.children.length).toBe(1);
  expect(grid.firstElementChild!.outerHTML).toBe(
    doc.getElementById("grammar-decks-container")!.firstElementChild!.outerHTML,
  );
  grid.querySelector<HTMLElement>(".grammar-cover-box")!.click();
  expect(win.grammarStudio.open).toHaveBeenCalledWith({ deck: mine, practice: true });
  win.grammarDecksMode = "school";
  win.renderTeacherOwnedGrammarDecks();
  expect(grid.querySelector('[data-grammar-deck-id="other"]')).toBeTruthy();
  expect(grid.querySelector(".cg-edit-btn,.cg-del-btn")).toBeNull();
  expect(grid.querySelector("[data-assign-deck]")).toBeTruthy();
  await win.deleteGrammarDeck("other");
  expect(win.dataSdk.delete).not.toHaveBeenCalled();
});
