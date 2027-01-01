import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classSources } from "../../src/components/adventure/sources.js";

test("Studio, legacy and short class sets stay assignable", () => {
  const [, grammar, questions] = classSources(
    [],
    [
      { studio_lesson: { items: [{ prompt: "She ___", choices: ["run", "runs"], answer: 1 }] } },
      { rules: [{ quiz_question: "I ___", quiz_answer: "am", quiz_options: ["are", "is"] }] },
    ],
    [{ quiz_question: "How many?", quiz_answer: "One", quiz_options: "Two,Three" }],
  );
  assert.deepEqual(grammar[0].questions[0][2], ["runs", "run"]);
  assert.deepEqual(grammar[1].questions[0][2], ["am", "are", "is"]);
  assert.deepEqual(questions[0].questions[0][2], ["One", "Two", "Three"]);
});

test("Pro class membership never permits student hosting", () => {
  const html = readFileSync("public/pokeayman/index.html", "utf8");
  const guard = html.slice(
    html.indexOf("function canUseProGames("),
    html.indexOf("window.canUseProGames ="),
  );
  const can = (role, pro) =>
    Function(
      "currentRole",
      "isCurrentTeacherPro",
      "getStudentEnrolledClasses",
      "isClassManagedByPro",
      "currentStudentSchool",
      "currentStudentClass",
      guard + ";return canUseProGames(true)",
    )(
      role,
      () => pro,
      () => [{ school_name: "S", class_name: "C" }],
      () => true,
      "S",
      "C",
    );
  assert.equal(can("student", true), false);
  assert.equal(can("teacher", false), false);
  assert.equal(can("teacher", true), true);
  for (const fn of ["chooseDotsAndBoxes", "chooseFindMeScore"]) {
    assert.ok(html.includes("fn: '" + fn + "', proOnly: true, teacherOnly: true"));
  }
  for (const name of ["Dots and Boxes", "Find Me"])
    assert.ok(html.split("window.requireProGame?.('" + name + "', true)").length >= 3);
});
