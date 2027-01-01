// A local overlay keyed by storage IDs. Never update app_records or read legacy ball inventory.
export function projectClass(records, school, cls) {
  const names = {},
    wallets = {},
    collection = {};
  const ids = [];
  for (const r of records) {
    if (r.type !== "student" || r.school_name !== school || r.class_name !== cls) continue;
    const id = String(r.__backendId || r.student_id || "");
    if (!id || Object.hasOwn(names, id) || ["__proto__", "prototype", "constructor"].includes(id))
      continue;
    ids.push(id);
    names[id] = r.student_name;
    wallets[id] = Number(r.coins) || 0;
    collection[id] = records
      .filter((p) => p.type === "pokemon" && String(p.student_id || p.owner_id || "") === id)
      .map((p) => p.pokemon_name);
  }
  return { names, ids, wallets, collection };
}
export function lessonFromWords(words) {
  const list = [
    ...new Map(
      words
        .filter((w) => w.vocab_image && w.vocab_word && w.vocab_media_type !== "video")
        .map((w) => [w.vocab_word.trim().toLowerCase(), w]),
    ).values(),
  ];
  if (list.length < 3) return null;
  const images = Object.fromEntries(list.map((w) => [w.vocab_word, w.vocab_image]));
  const rounds = list
    .slice(0, 3)
    .map((w, i) => [
      w.vocab_word,
      "What is it?",
      [0, 1, 2].map((n) => list[(i + n) % list.length].vocab_word),
      w.vocab_sentence || w.vocab_word,
    ]);
  return {
    images,
    rounds,
  };
}
export const waiting = (job, n) => !job.closed && !job.results[n]?.finished;
export const reserved = (s, c) =>
  s.work
    .filter((j) => !c || j.cls === c)
    .reduce((v, j) => v + j.names.filter((n) => waiting(j, n)).length * j.pay, 0);
export const spent = (s, c) =>
  s.events.reduce((v, e) => v + ((!c || e.cls === c) && e.kind === "Paid" ? e.amount : 0), 0);
export const balance = (s, c) =>
  Math.min(s.credits - spent(s) - reserved(s), s.limits[c] - spent(s, c) - reserved(s, c));
export const log = (s, kind, label, amount = 0, cls = "", name = "") =>
  s.events.unshift({ day: s.day, kind, label, amount, cls, name });
export const initialStudent = () => ({
  earned: 0,
  pieces: [0, 0, 0],
  unlocked: [],
  today: [],
  caught: false,
  buddy: 0,
});
export function discover(s, id) {
  const student = s.students[id],
    i = s.reward;
  if (!s.active || student.caught || ![0, 1, 2].every((n) => student.today.includes(n)))
    return false;
  if (student.unlocked.includes(i)) return false;
  student.caught = true;
  student.pieces[i] = Math.min(s.goal, student.pieces[i] + 1);
  if (student.pieces[i] === s.goal) student.unlocked.push(i);
  return true;
}
export function submit(s, task, id, cls, questions, title) {
  const j = task.job ? s.work.find((row) => row.id === task.job) : null;
  if (
    task.job &&
    (!j ||
      !waiting(j, id) ||
      !j.names.includes(id) ||
      j.cls !== cls ||
      j.type !== task.t ||
      j.end < s.day)
  )
    return false;
  if (
    !questions.length ||
    questions.length !== task.attempts.length ||
    !questions.every((q, i) => task.attempts[i]?.at(-1) === q[2][0])
  )
    return false;
  const score = Math.round(
    (100 * questions.filter((q, i) => task.attempts[i][0] === q[2][0]).length) / questions.length,
  );
  const result = {
    day: s.day,
    score,
    cls,
    name: id,
    title: j?.title || title,
    t: task.t,
    attempts: task.attempts,
    prompts: questions.map((q) => q[0]),
    paid: 0,
    status: "Practice",
    job: task.job,
  };
  const st = s.students[id],
    stage = [0, 1, 1, 2][task.t];
  if (s.active && !st.today.includes(stage)) st.today.push(stage);
  if (j) {
    const tries = (j.results[id]?.tries || 0) + 1,
      passed = score >= j.pass,
      finished = passed || tries >= j.limit;
    result.status = passed ? "Passed" : finished ? "Review" : "Try again";
    result.tries = tries;
    j.results[id] = { score, tries, finished, passed };
    delete s.drafts[task.id];
    if (passed) {
      st.earned += j.pay;
      result.paid = j.pay;
      log(s, "Paid", j.title, j.pay, cls, id);
    } else if (finished) log(s, "Released", j.title, j.pay, cls, id);
  }
  s.history.unshift(result);
  return true;
}
export function withoutCatchBalls(rows) {
  return rows.map((row) => {
    if (!["student", "listen_catch_progress"].includes(row.type) || !row.listen_catch_data)
      return row;
    const input = row.listen_catch_data;
    let state;
    try {
      state = typeof input === "string" ? JSON.parse(input) : structuredClone(input);
    } catch {
      return row;
    }
    if (!state || typeof state !== "object" || Array.isArray(state)) return row;
    let changed = false;
    for (const k of [
      "balls",
      "ballTiers",
      "dailyBallDate",
      "dailyBallsEarned",
      "catchdexBallConversionVersion",
    ]) {
      if (Object.hasOwn(state, k)) {
        delete state[k];
        changed = true;
      }
    }
    if (!changed) return row;
    return { ...row, listen_catch_data: typeof input === "string" ? JSON.stringify(state) : state };
  });
}

export function clearLocalBalls(storage) {
  const key = "pokeayman-local-preview-v1";
  const rows = JSON.parse(storage.getItem(key) || "[]");
  if (!Array.isArray(rows)) return;
  const clean = withoutCatchBalls(rows);
  if (clean.some((row, i) => row !== rows[i])) storage.setItem(key, JSON.stringify(clean));
}
