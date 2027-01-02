let host = null,
  wordList = [],
  chosen = new Set(),
  aiDraft = [],
  aiBusy = false;
const development = ["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
const sceneTitles = ["At the pond", "Robot dance club", "The curious cat", "Custom scene","Build a Scene","Magic Sentence","Transformation"];
const kinds = [
  "example",
  "builder",
  "compare",
  "transform",
  "practice",
  "speaking",
  "explain",
  "verb",
  "scene",
];
function validated(x) {
  if (!Number.isInteger(x?.t) || !types[x.t]) throw Error("Unknown activity");
  const v = blank(x.t);
  const str = (s) => (typeof s === "string" ? s.slice(0, 500) : "");
  for (const k of ["note", "prompt", "hint"]) v[k] = str(x[k]);
  if (x.t === 8) {
    v.scene = [0,1,2,3,4,5,6].includes(x.scene)?x.scene:0;
    v.pins=!!x.pins;v.guess=!!x.guess;
    v.rows=Array.isArray(x.rows)?x.rows.slice(0,9):[];
    if(v.scene>=4){v.activity=Activities.clean(v.scene-4,x.activity);while(v.rows.length<[2,4,0][v.scene-4])v.rows.push({});}
    if(v.scene===3)while(v.rows.length<3)v.rows.push({});
    v.captions={};
    for(const [key,val] of Object.entries(x.captions||{})){
      if(/^[012]-[012]-[123]$/.test(key))v.captions[key]=str(val);
    }
  }
  if (x.t === 7) {
    for (let k of Object.keys(forms)) v.verb[k] = str(x.verb?.[k]);
    v.focus = ["ing", "past", "third", "pp", "negative", "question"].includes(x.focus)
      ? x.focus
      : "ing";
  }
  if (x.t === 4) {
    v.choices = v.choices.map((_, i) => str(x.choices?.[i]));
    v.answer = [0, 1, 2].includes(x.answer) ? x.answer : 0;
  }
  if (x.t === 1 && Array.isArray(x.rows)) while (v.rows.length < x.rows.length) v.rows.push({});
  v.rows = v.rows.map((_, i) => {
    const r = x.rows?.[i];
    return { ...(x.t===8?sceneMeta(r,i):{}), text: str(r?.text), media: null, url: mediaURL(r?.url), video: !!r?.video, credit: str(r?.credit), source: linkOnly(r?.source), keyword: str(r?.keyword) };
  });
  return v;
}
function mediaURL(v) {
  return typeof v === "string" &&
    /^(https:\/\/|\/pokeayman\/|data:(image\/(png|jpeg|gif|webp)|video\/(mp4|webm));base64,)/i.test(
      v,
    )
    ? v
    : "";
}
async function exitStudio() {
  if (!dirty || await window.appConfirm("Leave without saving changes?", "Discard")) host?.close();
}
window.requestStudioClose = () => {
  if(document.querySelector("dialog.pk-confirm")){document.querySelector("dialog.pk-confirm").close();return;}
  if ($("modal").open) $("modal").close();
  else if (live) play();
  else exitStudio();
};
function startGrammarStudio(env) {
  host = env;
  wordList = env.words || [];
  document.body.classList.toggle("bright", !!host.bright);
  $("ai").hidden = !env.canAI;
  $("close").hidden = !env.close;
  $("classSave").hidden = !env.save || !env.cls;
  $("classSave").textContent = (env.local ? "Save locally · " : "Save to ") + (env.cls || "Class");
  $("context").textContent = [env.school, env.cls].filter(Boolean).join(" / ") || "Local studio";
  if (env.lesson) {
    lesson = { name: env.lesson.name, items: env.lesson.items.map(validated) };
  } else lesson.name = env.name || "";
  if (env.practice) {
    live = true;
    document.body.classList.add("playing");
  }
  render();
  if (env.ai) aiDialog(env.topic);
}
async function classSave() {
  if (!canSaveMedia()) return;
  if (!host?.save || !lesson.items.length) return;
  if (!lesson.name.trim()) return msg("Name this lesson first.");
  const invalid = lesson.items.findIndex((x) => issue(x));
  if (invalid >= 0) {
    jump(invalid);
    return msg(issue(stage()));
  }
  const b = $("classSave");
  b.disabled = true;
  try {
    const data = { name: lesson.name.trim(), items: structuredClone(lesson.items) };
    for (const x of data.items) {
      x.label = x.t===8?sceneTitles[x.scene]:types[x.t][0];

    }
    if (new Blob([JSON.stringify(data)]).size > 1800000)
      throw Error("This class lesson is too large. Save a device draft or use smaller media.");
    await host.save(data);
    dirty = false;
    $("status").textContent = host.local ? "Saved locally" : "Class saved";
    msg("Saved · " + host.cls);
  } catch (e) {
    msg(
      e.name === "QuotaExceededError" ? "Local storage is full. Save a device draft." : e.message,
    );
  } finally {
    b.disabled = false;
  }
}
function appendItems(items, title) {
  if (!items.length) return;
  if (!lesson.name.trim() && title) lesson.name = title;
  idx = lesson.items.length;
  lesson.items.push(...items);
  changed();
  $("modal").close();
  render();
}
function vocabulary() {
  let lists = [...new Set(wordList.map((w) => w.list))];
  modal(
    "From Vocabulary",
    "<p>" +
      esc($("context").textContent) +
      "</p>" +
      (lists.length
        ? '<select class=wide id=list onchange="listWords()">' +
          lists.map((n) => "<option>" + esc(n) + "</option>").join("") +
          "</select>"
        : "<p>No available class words. Type one word per line below.</p>") +
      '<div class=wordgrid id=wordgrid></div><label for=extra>Extra words · one per line</label><textarea id=extra placeholder="jump&#10;swim"></textarea><div class=buttons>' +
      btn("Examples", "fromWords(0)", "mint") +
      btn("Verb Builder", "fromWords(7)") +
      btn("Speaking", "fromWords(5)") +
      (host?.canAI ? btn("Use with AI", "aiDialog(lesson.name)", "gold") : "") +
      "</div>",
  );
  $("extra").value = [...chosen]
    .filter((x) => !wordList.includes(x))
    .map((w) => w.word)
    .join("\n");
  listWords();
}
function listWords() {
  if (!$("list")) return;
  $("wordgrid").innerHTML = wordList
    .map((w, i) =>
      w.list !== $("list").value
        ? ""
        : btn(w.word, "toggleWord(" + i + ")", chosen.has(w) ? "active" : ""),
    )
    .join("");
}
function toggleWord(i) {
  const w = wordList[i];
  if (chosen.has(w)) chosen.delete(w);
  else chosen.add(w);
  listWords();
}
function selection() {
  if ($("extra")) {
    chosen = new Set([...chosen].filter((w) => wordList.includes(w)));
    for (const word of $("extra")
      .value.split("\n")
      .map((v) => v.trim())
      .filter(Boolean))
      chosen.add({ word: word.slice(0, 60) });
  }
  return [...chosen];
}
function fromWords(t) {
  const selected = selection();
  if (!selected.length) return msgIn("Select or enter at least one word.");
  const items = selected.map((w) => {
    const x = blank(t);
    if (t === 7) {
      const found = verbs.find((v) =>
        ["base", "third", "past", "pp", "ing"].some((k) => v[k] === w.word.toLowerCase()),
      );
      x.verb = found
        ? { ...found }
        : { base: w.word, third: "", ing: "", past: "", pp: "", end: "" };
      if (!found) x.note = "Add the forms for this verb.";
    } else {
      x.rows[0] = {
        media: null,
        text: w.sentence || (t === 0 ? w.word : ""),
        url: linkOnly(w.image),
        video: w.video,
      };
      x.prompt = t === 5 ? "Make a sentence with “" + w.word + "”." : w.word;
    }
    return x;
  });
  appendItems(items, selected[0].list || "");
}
function msgIn(text) {
  let p = $("error");
  if (!p) {
    p = document.createElement("p");
    p.id = "error";
    p.className = "warn";
    $("body").append(p);
  }
  p.textContent = text;
}
function aiDialog(topic = "") {
  if (!host?.canAI) return;
  const words = selection().slice(0, 12);
  modal(
    "Plan with Gemini",
    '<label for=topic>Grammar goal</label><input id=topic maxlength=120 placeholder="e.g. Describe actions happening now" value="' +
      esc(topic) +
      '"><label for=level>English level</label><select id=level class=wide><option>Pre-A1</option><option selected>A1</option><option>A2</option><option>B1</option></select><p>' +
      esc(words.map((w) => w.word).join(" · ") || "Optional · choose up to 12 class words") +
      "</p><div class=buttons>" +
      btn("Vocabulary", "vocabulary()") +
      btn("Generate draft", "generateDraft()", "gold") +
      "</div><hr><small>Only the goal, level and selected words go to Gemini. Review before adding. No automatic save.</small><div id=review></div>",
  );
}
async function generateDraft() {
  if (aiBusy) return;
  const topic = $("topic").value.trim();
  if (!topic) return msgIn("Enter a goal first.");
  const review = $("review");
  $("error")?.remove();
  aiBusy = true;
  review.textContent = "Preparing activities…";
  try {
    const words = selection().slice(0, 12);
    const token = await host.getToken?.();
    const response = await fetch("/api/generate-vocab-list", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify({
        mode: "grammar-studio",
        topic,
        words: words.map((w) => w.word),
        level: $("level").value,
      }),
      signal: AbortSignal.timeout(95000),
    });
    if (response.status === 403) {
      review.textContent = "Sign in with an administrator account to generate a lesson.";
      return;
    }
    if (!response.ok) throw Error();
    const data = await response.json();
    if (review !== $("review")) return;
    aiDraft = data.items
      .map((entry) => {
        const t = kinds.indexOf(entry.kind),
          x = blank(t);
        x.prompt = entry.prompt;
        x.note = entry.note;
        if (t === 1) x.rows = entry.lines.map(() => ({}));
        x.rows.forEach((r, i) => {
          r.text = entry.lines[i] || "";
          const w = words.find((w) => w.sentence && w.sentence.trim() === r.text);
          if (w) {
            r.url = linkOnly(w.image);
            r.video = w.video;
          }
        });
        if (t === 4)
          Object.assign(x, { choices: entry.choices, answer: entry.answer, hint: entry.hint });
        if (t === 7) Object.assign(x, { verb: entry.verb, focus: entry.focus });
        if (t === 8) x.scene = entry.scene;
        return validated(x);
      })
      .filter((x) => !issue(x));
    if (!aiDraft.length) throw Error();
    review.innerHTML =
      "<h3>" +
      esc(data.name || topic) +
      "</h3>" +
      (!aiDraft.some((x) => x.t === 4)
        ? "<p>No quiz yet. Add a Practice stage after review.</p>"
        : "") +
      aiDraft
        .map(
          (x, i) =>
            '<label class=review><input type=checkbox checked value="' +
            i +
            '"><span><b>' +
            types[x.t][0] +
            "</b><br>" +
            esc(
              [
                x.prompt,
                ...x.rows.map((r) => r.text),
                x.verb?.base,
                sceneTitles[x.scene],
                x.t === 4 ? x.choices.join(" / ") + " · Answer: " + x.choices[x.answer] : "",
              ]
                .filter(Boolean)
                .join(" · "),
            ) +
            "</span></label>",
        )
        .join("") +
      btn("Add selected stages", "acceptDraft()", "gold");
    review.dataset.title = data.name || topic;
    review.scrollIntoView({ block: "nearest" });
  } catch {
    review.textContent = "Could not generate a draft. Retry or continue manually.";
  } finally {
    aiBusy = false;
  }
}
function acceptDraft() {
  let selected = [...$("review").querySelectorAll("input:checked")].map(
    (e) => aiDraft[Number(e.value)],
  );
  if (!selected.length) return msgIn("Select at least one activity.");
  appendItems(selected, $("review").dataset.title);
}
