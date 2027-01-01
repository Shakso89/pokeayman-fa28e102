import { DatabaseSync } from "node:sqlite";

export function taipeiDay(at = new Date()) {
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(at);
  return {
    date,
    ordinal: Math.floor(Date.parse(date) / 86400000),
    resetAt: Date.parse(date + "T00:00:00+08:00") + 86400000,
  };
}

// One local process, no cloud connection. Each action reads current state inside the write lock.
export function dailyStore(filename = ":memory:", now = () => new Date()) {
  const db = new DatabaseSync(filename);
  db.exec(`CREATE TABLE IF NOT EXISTS settings (scope TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS progress (scope TEXT, student TEXT, data TEXT NOT NULL, PRIMARY KEY(scope,student));
    CREATE TABLE IF NOT EXISTS claims (scope TEXT, student TEXT, date TEXT, PRIMARY KEY(scope,student,date));`);
  const settings = db.prepare("SELECT data FROM settings WHERE scope=?");
  const progress = db.prepare("SELECT data FROM progress WHERE scope=? AND student=?");
  const claim = db.prepare("INSERT OR IGNORE INTO claims VALUES (?,?,?)");
  const valid = (id) => typeof id === "string" && /^[a-f0-9]{64}$/.test(id);
  return function apply({
    scope,
    ids,
    action = "read",
    date,
    stage,
    revision,
    active,
    reward,
    goal,
    group,
    attempts,
  }) {
    if (
      !valid(scope) ||
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 1000 ||
      !ids.every(valid)
    )
      throw Error("invalid");
    db.exec("BEGIN IMMEDIATE");
    try {
      const clock = taipeiDay(now());
      const config = JSON.parse(settings.get(scope)?.data || "null") || {
        active: true,
        reward: 0,
        goal: 3,
        group: -1,
        revision: 0,
      };
      const students = Object.fromEntries(
        ids.map((id) => {
          const st = JSON.parse(progress.get(scope, id)?.data || "null") || {
            pieces: [0, 0, 0],
            unlocked: [],
          };
          if (st.date !== clock.date)
            Object.assign(st, { date: clock.date, today: [], caught: false, scores: [] });
          return [id, st];
        }),
      );
      let ok = action === "read";
      if (date === clock.date && config.revision === revision) {
        if (
          action === "settings" &&
          typeof active === "boolean" &&
          [0, 1, 2].includes(reward) &&
          [1, 3, 5].includes(goal)
        ) {
          Object.assign(config, { active, reward, goal });
          ok = true;
        }
        if (action === "words" && Number.isInteger(group) && group >= -1 && group < 10000) {
          config.group = group;
          ok = true;
        }
        if (ok && action !== "read") {
          config.revision++;
          db.prepare("INSERT OR REPLACE INTO settings VALUES (?,?)").run(
            scope,
            JSON.stringify(config),
          );
        }
        if (ids.length === 1 && config.active && ["step", "claim"].includes(action)) {
          const id = ids[0],
            st = students[id];
          if (
            !st.caught &&
            action === "step" &&
            st.today.length === stage &&
            [0, 1, 2].includes(stage) &&
            Array.isArray(attempts) &&
            attempts.length === 3 &&
            attempts.every((n) => Number.isInteger(n) && n >= 1)
          ) {
            st.today.push(stage);
            st.scores.push(attempts.filter((n) => n === 1).length);
            ok = true;
          }
          if (
            !st.caught &&
            action === "claim" &&
            st.today.length === 3 &&
            claim.run(scope, id, date).changes === 1
          ) {
            st.caught = true;
            ok = true;
            const i = config.reward;
            if (!st.unlocked.includes(i)) {
              st.pieces[i] = Math.min(config.goal, st.pieces[i] + 1);
              if (st.pieces[i] === config.goal) {
                st.unlocked.push(i);
              }
            }
          }
          if (ok)
            db.prepare("INSERT OR REPLACE INTO progress VALUES (?,?,?)").run(
              scope,
              id,
              JSON.stringify(st),
            );
        }
      }
      db.exec("COMMIT");
      return { ...clock, ...config, students, ok, now: now().getTime() };
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  };
}
