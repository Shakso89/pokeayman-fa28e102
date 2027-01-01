import { readFileSync } from "node:fs";
import { it, expect, vi } from "vitest";
const html = readFileSync("public/pokeayman/index.html", "utf8");
const adapter = readFileSync("public/pokeayman/vocabulary-host.js", "utf8");
const normalize = html.slice(
  html.indexOf("function normalizeVocabListRecord("),
  html.indexOf("async function createVocabListForClass("),
);
function setup() {
  const context = { school_name: "School", class_name: "ESL", vocab_list_name: "Wild" };
  const parent = {
    ...context,
    type: "vocab_list",
    vocab_list_id: "vb",
    __backendId: "storage",
    items: [{ word: "cat" }],
    cover: "keep",
  };
  const child = {
    type: "vocab_word",
    vocab_word: "lion",
    vocab_image: "https://example.org/l.jpg",
    vocab_list_id: "vb",
    __backendId: "row",
    word_id: "original",
  };
  const orphan = { ...context, type: "vocab_word", vocab_word: "fox", __backendId: "orphan" };
  const data = [
    parent,
    child,
    orphan,
    { ...orphan, class_name: "Other", vocab_word: "other" },
    {
      ...parent,
      class_name: "Other",
      shared_classes: ["ESL"],
      __backendId: "share",
      vocab_list_id: "share",
    },
  ];
  const mount = vi.fn(),
    createMany = vi.fn().mockResolvedValue({ isOk: true }),
    toggle = vi.fn(),
    identity = vi.fn(() => "teacher");
  const search = vi
    .fn()
    .mockResolvedValue({
      ok: true,
      json: async () => ({ photos: [{ ref: "gif-id", src: { medium: "temporary" } }] }),
    });
  const win = {
    parent: { mountClassVocabulary: mount },
    dataSdk: { createMany },
    pexelsFetch: search,
    validWordImage: () => true,
    pokeaymanImageCache: { reference: vi.fn((s) => s) },
  };
  const env = {
    window: win,
    document: { getElementById: () => ({}) },
    allData: data,
    currentRole: "teacher",
    currentTeacher: "Demo",
    navSchool: "School",
    navClass: "ESL",
    verifiedTeacherIdentity: identity,
    getClasses: () => [{ class_name: "ESL", __backendId: "cls" }],
    canManageClass: () => true,
    canAccessAdmin: () => false,
    isCurrentTeacherOwnedVocabList: () => true,
    isVocabListGameActive: (l: any) => l.vocab_list_id === "vb",
    handleToggleGameAccess: toggle,
    renderVocabLists: vi.fn(),
    renderTeacherOwnedVocabLists: vi.fn(),
    renderGamesList: vi.fn(),
  };
  new Function(
    ...Object.keys(env),
    normalize + "\n" + adapter + "\nwindow.refreshVocabularyStudio()",
  )(...Object.values(env));
  const host = mount.mock.calls[0][1],
    list = host.lists.find((x: any) => x.id === "vb");
  return { host, list, createMany, toggle, identity, parent, child, win, search };
}
it("reads legacy words without migrations and toggles the canonical game list", async () => {
  const { host, list, createMany, toggle } = setup();
  expect(list.words.map((w: any) => w.word).sort()).toEqual(["cat", "fox", "lion"]);
  expect(list.words.find((w: any) => w.word === "cat").locked).toBe(true);
  host.action("game", list);
  expect(toggle).toHaveBeenCalledWith("cls", "vb", "Wild");
  await expect(host.write({ ...list, name: "New" }, list)).rejects.toThrow();
  expect(createMany).not.toHaveBeenCalled();
});
it("preserves storage IDs, cover, media and embedded items on edits and reorder", async () => {
  const { host, list, createMany, parent, child } = setup();
  const draft = structuredClone(list);
  draft.words.find((w: any) => w.id === "row").s = "A lion.";
  draft.words.reverse();
  await host.write(draft, list);
  const [rows] = createMany.mock.calls[0];
  expect(rows).toEqual([
    expect.objectContaining({ ...child, vocab_sentence: "A lion." }),
    expect.objectContaining({ ...parent, studio_order: draft.words.map((w: any) => w.id) }),
  ]);
});
it("blocks writes to shared destinations and stale sessions", async () => {
  const { host, list, createMany, identity } = setup();
  const shared = host.lists.find((x: any) => x.shared);
  await expect(host.write(shared, shared)).rejects.toThrow();
  identity.mockReturnValue("changed");
  await expect(host.write(list, list)).rejects.toThrow();
  expect(createMany).not.toHaveBeenCalled();
});
it("uses existing photo and GIF search and caches references, never preview URLs", async () => {
  const { host, list, search, win, createMany } = setup();
  await host.searchMedia("lion");
  expect(search.mock.calls[0][0]).toContain("image_type=photo");
  const { items } = await host.searchMedia("lion", "gif");
  expect(search.mock.calls[1][0]).toContain("image_type=gif");
  const draft = structuredClone(list);
  draft.words.find((w: any) => w.id === "row").img = items[0].ref;
  await host.write(draft, list);
  expect(win.pokeaymanImageCache.reference).toHaveBeenCalledWith("gif-id");
  expect(createMany.mock.calls[0][0][0].vocab_image).toBe("gif-id");
});
