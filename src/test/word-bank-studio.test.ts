import { readFileSync } from "node:fs";
import { it, expect, vi } from "vitest";
import { act, fireEvent } from "@testing-library/react";
import { mountClassVocabulary } from "../components/vocabulary/Studio.jsx";

it("uses Studio presentation, keeps search and hides owner actions at school", async () => {
  const tab = document.createElement("div");
  tab.innerHTML = '<div class="bank-toolbar"></div><div id="teacher-vb-lists-grid"></div>';
  document.body.append(tab);
  const node = tab.lastElementChild as HTMLElement;
  const card = {
    id: "1",
    name: "Nature",
    room: "ESL",
    author: "Teacher T",
    editable: true,
    words: [{ id: "a", word: "sun", s: "The sun rises." }],
  };
  const host = {
    win: window,
    key: "word-bank",
    bank: true,
    schoolMode: false,
    lists: [card],
    stop: vi.fn(),
    speak: vi.fn(),
    action: vi.fn(),
  };
  await act(async () => mountClassVocabulary(node, host));
  const root = node.shadowRoot!;
  expect(root.querySelector('[title="Delete list"]')).toBeTruthy();
  fireEvent.click(root.querySelector('[title="Present Nature"]')!);
  const overlay = document.body.lastElementChild!.shadowRoot!;
  expect(overlay.textContent).toContain("Quick review");
  expect(overlay.textContent).toContain("sun");
  fireEvent.keyDown(window, { key: "Escape" });
  await act(async () =>
    mountClassVocabulary(node, {
      ...host,
      schoolMode: true,
      lists: [{ ...card, editable: false }],
    } as typeof host),
  );
  expect(root.querySelector('[title="Delete list"]')).toBeNull();
  expect(root.querySelector('[title="Edit list"]')).toBeNull();
  expect(root.textContent).toContain("Assign");
  fireEvent.change(root.querySelector("input")!, { target: { value: "unknown" } });
  expect(root.textContent).toContain("No matching lists");
  tab.remove();
});
it("rejects nonowners and isolates identically titled lists", async () => {
  const html = readFileSync("public/pokeayman/index.html", "utf8");
  const definition = html.slice(
    html.indexOf("function isCurrentTeacherOwnedVocabList("),
    html.indexOf("function renderTeacherOwnedVocabLists("),
  );
  const deletion =
    html.slice(html.indexOf("async function deleteVocabList(")).split("\n}")[0] + "\n}";
  const parent = {
    type: "vocab_list",
    teacher_id: "one",
    vocab_list_name: "A",
    vocab_list_id: "a",
  };
  const allData = [
    parent,
    { ...parent, teacher_id: "two", vocab_list_id: "b" },
    { type: "vocab_word", vocab_list_name: "A", vocab_list_id: "a" },
    { type: "vocab_word", vocab_list_name: "A", vocab_list_id: "b" },
  ];
  const remove = vi.fn(async () => ({ isOk: true }));
  const del = new Function(
    "allData",
    "window",
    `
 const currentRole="teacher",currentTeacherRecordId="one",verifiedTeacherIdentity=()=>"one",normalizeVocabId=x=>x, handler={},renderVocabLists=()=>{},renderTeacherOwnedVocabLists=()=>{},renderGamesList=()=>{};
 let selectedGameList=[];
 ${definition}
 ${deletion}
 return deleteVocabList;`,
  )(allData, { parent: {}, dataSdk: { delete: remove, init: async () => ({ isOk: true }) } });
  expect(await del("b", "A", { confirmed: true })).toBe(false);
  expect(await del("a", "A", { confirmed: true })).toBe(true);
  expect(remove.mock.calls).toEqual([[parent], [allData[2]]]);
});
