import { mountAdventure } from "../../src/components/adventure/mount.jsx";
import { classSources } from "../../src/components/adventure/sources.js";
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const words = ["fox", "tiger", "lion", "deer", "elephant", "whale"].map((vocab_word) => ({
  vocab_word,
  vocab_image: "/scripts/adventure-local/img/" + vocab_word + ".jpg",
}));
const grammar = ["He ___ happy.", "They ___ ready.", "I ___ here."].map((quiz_question, i) => ({
  quiz_question,
  quiz_answer: ["is", "are", "am"][i],
  quiz_options: ["is", "are", "am"],
}));
const quizzes = [
  "What color is grass?",
  "How many legs does a cat have?",
  "Which animal can fly?",
].map((quiz_question, i) => ({
  quiz_question,
  quiz_answer: ["Green", "Four", "Bird"][i],
  quiz_options: ["Blue,Red", "Two,Six", "Cat,Fox"][i],
}));
const params = new URLSearchParams(location.search);
const adminPreview = params.has("races");
const classPreview = params.has("class") || adminPreview;
const darkMode = params.get("theme") === "dark";
if (classPreview) {
  const root = document.getElementById("root");
  root.style.cssText =
    "max-width:1200px;margin:auto;padding:clamp(14px,4vw,48px) 3vw;font:650 15px Jak,sans-serif";
  const applyTheme = (dark) => {
    document.body.classList.toggle("light", !dark);
    document.body.style.background = dark
      ? "linear-gradient(#05172999,#05172999),url(/pokeayman/coastal-dark.jpg) center/cover fixed"
      : "linear-gradient(#eefffaaa,#eefffaaa),url(/pokeayman/coastal.jpg) center/cover fixed";
  };
  applyTheme(darkMode);
  const bar = document.createElement("button");
  bar.textContent = adminPreview
    ? "Admin   /   Adventure    ·    Switch theme"
    : "ESL  /  Assignments    \u00b7    Switch theme";
  bar.style.cssText =
    "background:#153644;color:white;padding:12px 18px;border-radius:14px;margin:0 0 18px";
  bar.onclick = () => applyTheme(document.body.classList.contains("light"));

  root.prepend(bar);
  root.append(document.createElement("div"));
}
const lists = [
  { vocab_list_name: "Wild animals", words: words.slice(0, 4) },
  { vocab_list_name: "More animals", words: words.slice(4) },
];
async function open(role, dark = false) {
  const kids = role === 2 ? [id(2)] : [id(2), id(5)];
  await mountAdventure(window, {
    cloud: true,
    avatar: role === 2 ? 37 : undefined,
    catalog: window.previewCatalog.map(({ id, name, power, hp, price, rarity }) => ({
      id,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      power,
      hp,
      price,
      rarity,
      owned: id === 37,
    })),
    dark,
    initialRole: role,
    initialPage: 0,
    key: "preview",
    classId: id(1),
    teacher: "Ayman",
    roster: { ESL: kids },
    names: Object.fromEntries(kids.map((k, i) => [k, i ? "Albee" : "Yumi"])),
    wallets: { [id(2)]: 100 },
    collection: { [id(2)]: ["Vulpix"] },
    words: { ESL: words },
    listName: "Wild animals",
    listeningLists: lists.map((l) => ({
      id: l.vocab_list_name,
      title: l.vocab_list_name,
      words: l.words,
    })),
    sources: classSources(lists, [{ title: "To be", rules: grammar }], quizzes),
    getToken: () => String(role),
    getPin: () => "6789",
    switchRole: classPreview ? undefined : open,
    outlet: classPreview ? document.querySelector("#root > div") : undefined,
    preview: true,
  });
}
open(adminPreview ? 0 : classPreview ? 1 : 0, darkMode).catch(
  () => (document.body.textContent = "Preview failed. Reload to reconnect."),
);
