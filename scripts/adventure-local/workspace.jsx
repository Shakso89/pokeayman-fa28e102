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
async function open(role, dark = false) {
  const kids = role === 2 ? [id(2)] : [id(2), id(5)];
  await mountAdventure(window, {
    cloud: true,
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
    sources: classSources(
      [{ vocab_list_name: "Wild animals", words }],
      [{ title: "To be", rules: grammar }],
      quizzes,
    ),
    getToken: () => String(role),
    getPin: () => "6789",
    switchRole: open,
    preview: true,
  });
}
open(0, new URLSearchParams(location.search).get("theme") === "dark").catch(
  () => (document.body.textContent = "Preview failed. Reload to reconnect."),
);
