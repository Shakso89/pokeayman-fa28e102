import { workspaceDB, id } from "./workspace-db.mjs";
import { classSources } from "../../src/components/adventure/sources.js";
import test from "node:test";
import assert from "node:assert/strict";

test("Whole lists, listening selection, admin class limits and first-try grading", async () => {
  const { db, call } = await workspaceDB();
  let date,
    revision = 0;
  const run = (role, actor, action = "read", data = {}, pin = null) =>
    call({
      p_class: id(1),
      p_role: role,
      p_actor: id(actor),
      p_pin: pin,
      p_fingerprint: role === 2 ? "d".repeat(64) : null,
      p_input: { action, date, revision, requestId: crypto.randomUUID(), ...data },
    });
  try {
    await db.exec("insert into profiles values('" + id(3) + "','Admin',-1)");
    const own = await run(1, 3);
    date = own.date;
    assert.equal(own.workspace.ceiling, 5000);
    assert.equal((await run(1, 3, "limit", { amount: 120 })).workspace.limit, 120);
    assert.equal((await run(1, 3)).workspace.credits, -1);
    assert.ok((await run(1, 4, "limit", { amount: 120 })).denied);
    assert.ok((await run(1, 3, "limit", { amount: 5001 })).denied);
    const shared = await run(1, 4, "words", { group: -1, listIds: ["one", "two"] });
    revision = shared.revision;
    assert.deepEqual((await run(2, 2, "read", {}, "6789")).workspace.listIds, ["one", "two"]);
    const [lists] = classSources(
      [
        ["fern", "oak", "maple", "rose"],
        ["cat", "dog"],
      ].map((words, i) => ({
        vocab_list_name: "List " + i,
        words: words.map((vocab_word) => ({ vocab_word })),
      })),
      [],
      [],
    );
    assert.deepEqual(
      lists.map((x) => x.questions.length),
      [4, 2],
    );
    const questions = lists.flatMap((x) => x.questions);
    const job = crypto.randomUUID();
    const assignment = await run(1, 4, "assign", {
      requestId: job,
      amount: 0,
      targets: [id(2)],
      title: "Both",
      days: 0,
      type: 0,
      pass: 100,
      limit: 2,
      questions,
    });
    assert.equal(assignment.workspace.work[0].questions.length, 6);
    const answer = (index, n, offset = 0, choice = 0) =>
      run(2, 2, "answer", { job, index, run: n, offset, value: questions[index][2][choice] });
    await answer(0, 0, 0, 1);
    await answer(0, 0, 1);
    for (let i = 1; i < 5; i++) await answer(i, 0);
    assert.equal((await run(2, 2)).workspace.work[0].results[id(2)].next, 5);
    const failed = (await answer(5, 0)).workspace;
    assert.equal(failed.history[0].score, 83);
    assert.equal(failed.work[0].results[id(2)].attempts.length, 6);
    for (let i = 0; i < 6; i++) await answer(i, 1);
    assert.equal((await run(2, 2)).workspace.history[0].score, 100);
  } finally {
    await db.close();
  }
});
