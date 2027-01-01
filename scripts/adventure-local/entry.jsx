import React from "react";
import { createRoot } from "react-dom/client";
import { Adventure } from "../../src/components/adventure/Adventure.jsx";
import { projectClass, clearLocalBalls } from "../../src/components/adventure/model.js";

const sample = [
  ...["Yumi", "Albee", "Coco"].map((student_name, i) => ({
    type: "student",
    __backendId: "demo-" + i,
    student_name,
    coins: 100 + 10 * i,
    school_name: "Demo",
    class_name: i === 2 ? "P3D" : "ESL",
  })),
  { type: "pokemon", student_id: "demo-0", pokemon_name: "Vulpix" },
  { type: "pokemon", student_id: "demo-1", pokemon_name: "Pichu" },
];
function demo() {
  const a = projectClass(sample, "Demo", "ESL"),
    b = projectClass(sample, "Demo", "P3D");
  return {
    local: true,
    key: "adventure-demo-v4",
    initialRole: 0,
    initialPage: 0,
    teacher: "Ayman",
    credits: 200,
    words: {},
    roster: { ESL: a.ids, P3D: b.ids },
    names: { ...a.names, ...b.names },
    wallets: { ...a.wallets, ...b.wallets },
    collection: { ...a.collection, ...b.collection },
  };
}
if (location.protocol === "file:" || ["127.0.0.1", "localhost"].includes(location.hostname)) {
  if (location.protocol !== "file:") clearLocalBalls(localStorage);
  const context = window.parent === window ? demo() : null;
  if (context)
    createRoot(document.getElementById("root")).render(
      <Adventure context={{ ...context, storage: localStorage }} />,
    );
}
