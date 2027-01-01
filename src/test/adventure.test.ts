import { JSDOM } from "jsdom";
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  clearLocalBalls,
  projectClass,
  initialStudent,
  discover,
  lessonFromWords,
} from "../components/adventure/model.js";

describe("Retire the listening game", () => {
  it("purges local ball fields on reload without converting or overwriting ownership", () => {
    const { localStorage } = new JSDOM("", { url: "http://localhost/" }).window;
    const old = {
      balls: 25,
      ballTiers: { rare: 3 },
      dailyBallDate: "test",
      dailyBallsEarned: 4,
      catchdexBallConversionVersion: 1,
      album: ["old"],
    };
    const records = [
      {
        type: "student",
        __backendId: "s1",
        student_name: "A",
        school_name: "S",
        class_name: "C",
        coins: 155,
        listen_catch_data: JSON.stringify(old),
      },
      { type: "listen_catch_progress", student_id: "s1", listen_catch_data: old },
      { type: "pokemon", student_id: "s1", pokemon_name: "P", source: "catchdex" },
      { type: "quiz", balls: 2 },
    ];
    const key = "pokeayman-local-preview-v1";
    localStorage.setItem(key, JSON.stringify(records));
    clearLocalBalls(localStorage);
    clearLocalBalls(localStorage);
    const saved = JSON.parse(localStorage.getItem(key)!);
    expect(saved).toEqual([
      { ...records[0], listen_catch_data: '{"album":["old"]}' },
      { ...records[1], listen_catch_data: { album: ["old"] } },
      ...records.slice(2),
    ]);
    expect(projectClass(saved, "S", "C")).toEqual({
      names: { s1: "A" },
      wallets: { s1: 155 },
      ids: ["s1"],
      collection: { s1: ["P"] },
    });
    localStorage.removeItem(key);
  });
  it("removes all game entry points from the legacy page and deck", () => {
    for (const file of [
      "public/pokeayman/index.html",
      "public/pokeayman/games-arcade.js",
      "src/components/games/GameDeckCarousel.tsx",
      "src/components/adventure/Adventure.jsx",
    ]) {
      expect(readFileSync(file, "utf8")).not.toMatch(
        /listen.?catch|listen (and|&) catch|catchdex/i,
      );
    }
  });
  it("starts empty, awards a single Pokémon piece and never grants coins", () => {
    const student = initialStudent(),
      s = { students: { s1: student }, active: true, goal: 3, reward: 0 };
    expect(discover(s, "s1")).toBe(false);
    student.today = [0, 1, 2];
    expect(discover(s, "s1")).toBe(true);
    expect(discover(s, "s1")).toBe(false);
    expect(student.pieces).toEqual([1, 0, 0]);
    expect(student.earned).toBe(0);
  });
  it("builds regular practice from existing vocabulary", () => {
    const words = ["fox", "cat", "dog"].map((vocab_word) => ({
      vocab_word,
      vocab_image: "img/" + vocab_word,
    }));
    expect(lessonFromWords(words)?.rounds.map((q) => q[0])).toEqual(["fox", "cat", "dog"]);
  });
});
