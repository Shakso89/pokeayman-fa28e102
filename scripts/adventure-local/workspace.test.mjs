import { workspaceDB, id } from "./workspace-db.mjs";
import assert from "node:assert/strict";
import test from "node:test";
test("Workspace / authorization, reservation, retries, award, close, old data", async () => {
  const { db, call } = await workspaceDB();
  let day,
    login = true;
  async function run(role, action = "read", data = {}) {
    return call({
      p_class: id(1),
      p_role: role,
      p_actor: id([3, 4, 2][role]),
      p_fingerprint: role === 2 ? "a".repeat(64) : null,
      p_pin: role === 2 && login ? "6789" : null,
      p_input: { action, date: day, revision: 0, requestId: crypto.randomUUID(), ...data },
    });
  }
  try {
    day = (await run(0)).date;
    assert.ok((await run(2)).workspace);
    login = false;
    assert.ok((await run(2, "allocate", { amount: 20, ceiling: 30 })).denied);
    assert.ok((await run(1, "allocate", { amount: 20, ceiling: 30 })).denied);
    assert.equal((await run(0, "allocate", { amount: 20, ceiling: 30 })).workspace.credits, 220);
    assert.ok((await run(1, "limit", { amount: 31 })).denied);
    assert.equal((await run(1, "limit", { amount: 25 })).workspace.limit, 25);
    const job = crypto.randomUUID(),
      assign = {
        requestId: job,
        amount: 10,
        targets: [id(2), id(5)],
        title: "Animals",
        days: 0,
        type: 2,
        pass: 80,
        limit: 2,
        questions: Array(3).fill(["", "Choose A", ["A", "B", "C"]]),
      };
    assert.equal((await run(1, "assign", assign)).workspace.credits, 200);
    assert.ok((await run(1, "award", { amount: 10, targets: [id(2)] })).denied);
    assert.ok((await run(2, "close", { job })).denied);
    const ans = (index, value, offset = 0, n = 0) =>
      run(2, "answer", { job, index, value, offset, run: n });
    assert.ok((await ans(1, "A")).denied);
    assert.equal((await ans(0, "B")).workspace.answer.correct, false);
    assert.ok((await ans(0, "A")).denied);
    await ans(0, "A", 1);
    await ans(1, "A");
    assert.equal((await ans(2, "A")).workspace.history[0].score, 67);
    await ans(0, "A", 0, 1);
    await ans(1, "A", 0, 1);
    assert.equal((await ans(2, "A", 0, 1)).workspace.coins, 110);
    assert.ok((await ans(2, "A", 0, 1)).denied);
    assert.equal((await run(1, "close", { job })).workspace.credits, 210);
    assert.equal((await run(1, "close", { job })).workspace.credits, 210);
    assert.equal((await run(1, "award", { amount: 5, targets: [id(2)] })).workspace.spent, 15);
    assert.equal((await run(2)).workspace.coins, 115);
    assert.equal(
      (
        await db.query(
          "select data->>'teacher_credits' as credits from app_records where id='legacy-teacher'",
        )
      ).rows[0].credits,
      "205",
    );
    assert.equal((await run(2)).workspace.work[0].names.length, 1);
    assert.equal((await run(1)).workspace.history.length, 2);
    assert.equal(
      (await db.query("select coins from students where id=$1", [id(5)])).rows[0].coins,
      110,
    );
  } finally {
    await db.close();
  }
});
