import { workspaceDB, id } from "./workspace-db.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("Exclusive shop ownership, global daily draw, odd dismantle and queued conversions", async () => {
  const { db, call } = await workspaceDB();
  let date;
  const run = (n, action = "read", extra = {}, pin = null, room = 1) =>
    call({
      p_actor: id(n),
      p_class: id(room),
      p_role: n === 3 ? 0 : n === 4 ? 1 : 2,
      p_fingerprint: room === 6 ? "c".repeat(64) : n === 2 ? "a".repeat(64) : "b".repeat(64),
      p_pin: pin,
      p_input: { action, revision: 0, date, ...extra },
    });
  const launch = (n, goal, actor = 3) =>
    run(actor, "launch", {
      item: { id: n, name: "Species " + n, price: 40, rarity: "common", power: 12, hp: 42 },
      goal,
    });
  const sql = async (q) => (await db.query(q)).rows;
  const shop = (n) =>
    sql(
      "insert into app_records(id,data) values(gen_random_uuid(),jsonb_build_object('type','pokemon','pokemon_id'," +
        n +
        "))",
    );
  try {
    date = (await run(3)).date;
    await run(2, "read", {}, "6789");
    await run(5, "read", {}, "5678");
    assert.ok((await launch(25, 20, 4)).denied);
    await shop(7);
    assert.ok((await launch(7, 20)).denied);
    assert.ok((await launch(25, 0)).denied);
    assert.ok((await launch(25, 20)).ok);
    assert.equal((await sql("select * from adventure_reserved()"))[0].adventure_reserved, 25);
    await assert.rejects(
      sql(
        'insert into app_records(id,data) values(\'p\',\'{"type":"purchase_transaction","purchase_status":"paid","pokemon_id":25}\')',
      ),
      /unavailable/,
    );
    assert.ok((await launch(25, 20)).denied);
    await assert.rejects(shop(25), /unavailable/);
    assert.ok((await run(2, "claim")).denied);
    await db.exec(`insert into adventure_private.pieces values(1,'${id(2)}',19,now()),(1,'${id(5)}',9,now());
 insert into adventure_private.days values('${id(1)}','${id(2)}','${date}',array[3,3,3],false);`);
    const victory = await run(2, "claim");
    assert.equal(victory.draw.won, true);
    assert.equal(victory.history[0].owned, true);
    assert.equal((await run(5)).history.length, 0);
    assert.equal((await run(3)).history[0].winner, id(2));
    assert.equal((await run(5)).carry, 4);
    await assert.rejects(shop(25), /unavailable/);
    const next = await launch(133, 10);
    assert.equal(next.races[0].lead, 4);
    assert.equal((await run(5)).carry, 0);
    assert.ok((await run(2, "claim")).denied);
    await db.exec(
      `insert into adventure_private.days values('${id(1)}','${id(5)}','${date}',array[3,3,3],false);`,
    );
    assert.equal((await run(5, "claim")).draw.pieces, 5);
    assert.equal((await launch(1, 22)).races.length, 2);
    await db.exec(
      `update adventure_private.pieces set amount=10 where race=2; insert into adventure_private.pieces values(2,'${id(2)}',7,now());select adventure_private.settle();`,
    );
    assert.equal((await run(2)).races[0].pieces, 3);
    assert.equal(
      (await sql("select count(*)::int n from app_records where data->>'type'='pokemon'"))[0].n,
      3,
    );
    await db.exec(`insert into classes values('${id(6)}');
      insert into class_students values('${id(2)}','${id(6)}');
      insert into adventure_private.days values('${id(6)}','${id(2)}','${date}',array[3,3,3],false);`);
    assert.equal((await run(2, "read", {}, "6789", 6)).students[id(2)].caught, true);
    assert.ok((await run(2, "claim", {}, null, 6)).denied);
    assert.equal((await sql("select sum(coins)::int n from students"))[0].n, 210);
  } finally {
    await db.close();
  }
});

test("School, single-class and global audiences", async () => {
  const { db, call } = await workspaceDB();
  let date;
  const run = (n, action = "read", extra = {}, pin = null, room = 1) =>
    call({
      p_actor: id(n),
      p_class: id(room),
      p_role: n === 3 ? 0 : n === 4 ? 1 : 2,
      p_fingerprint: room === 6 ? "c".repeat(64) : n === 2 ? "a".repeat(64) : "b".repeat(64),
      p_pin: pin,
      p_input: { action, revision: 0, date, ...extra },
    });

  try {
    await db.exec(
      "update classes set school_name='A'; insert into classes values('" +
        id(6) +
        "','A'),('" +
        id(7) +
        "','B');insert into class_students values('" +
        id(2) +
        "','" +
        id(6) +
        "'),('" +
        id(5) +
        "','" +
        id(7) +
        "')",
    );
    date = (await run(3)).date;
    for (const [i, audience] of ["class", "school", "all"].entries()) {
      const result = await run(3, "launch", {
        audience,
        goal: 10,
        item: { id: 10 + i, name: "Prize", price: 20, rarity: "common", hp: 30, power: 10 },
      });
      assert.ok(result.ok);
    }
    assert.deepEqual(
      (await run(2, "read", {}, "6789", 6)).races.map((r) => r.id),
      [11, 12],
    );
    assert.deepEqual(
      (await run(5, "read", {}, "5678", 7)).races.map((r) => r.id),
      [12],
    );
    assert.ok(
      (await run(3, "settings", { active: false, goal: 3, reward: 0, audience: "school" })).ok,
    );
    assert.equal((await run(3, "read", {}, null, 6)).active, false);
    assert.equal((await run(3, "read", {}, null, 7)).active, true);
  } finally {
    await db.close();
  }
});
