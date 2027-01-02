const $ = (id) => document.getElementById(id),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
const types = [
  [
    "Visual example",
    "Show a picture and reveal a sentence.",
  ],
  [
    "Sentence builder",
    "Add linked sentences. Tap a word to switch.",
  ],
  [
    "Compare",
    "Highlight the difference between two examples.",
  ],
  ["Transform", "Turn a sentence into a question or a negative."],
  ["Practice", "Write a question and choose the right answer."],
  ["Speaking", "Invite an answer before revealing a model."],
  [
    "Explanation",
    "Teach a rule in your own words.",
  ],
  [
    "Verb Builder",
    "Animate endings, verb forms and questions.",
  ],
  [
    "Interactive scene",
    "Animate examples or build your own picture activity.",
  ],
];
const sample = [
  "She is reading.",
  "She is running.",
  "He plays football.",
  "She likes pears.",
  "They ___ jumping.",
  "What can you see?",
  "Use am, is or are with an -ing verb.",
];
const blank = (t) => ({
  t,
  ...(t === 8 ? { scene: 0 } : {}),
  ...(t === 7 ? { verb: { ...verbs[0] }, focus: "ing" } : {}),
  prompt: "",
  note: "",
  rows: Array.from({ length: [1, 2, 2, 2, 1, 1, 1][t] }, () => ({ text: "", media: null })),
  choices: ["", "", ""],
  answer: 0,
  hint: "",
});
let lesson = { name: "", items: [] },
  idx = 0,
  live = false,
  dirty = false,
  variant = 0,
  reveal = false,
  pick = -1,
  timer,
  urls = [],
  db;
const stage = () => lesson.items[idx],
  id = () => crypto.randomUUID();
function msg(t) {
  $("toast").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 3200);
}
function changed() {
  dirty = true;
  $("status").textContent = "Unsaved changes";
}
function modal(title, html) {
  $("heading").textContent = title;
  $("body").innerHTML = html;
  if (!$("modal").open) $("modal").showModal();
}
function cards() {
  const hints = [
    "Drag an object to reveal sentences.",
    "Tap subjects and actions to change the picture.",
    "Switch forms and reorder words.",
  ];
  const options = types.concat(sceneTitles.slice(4).map((title, i) => [title, hints[i]]));
  return '<div class="types">' + options.map(([name, hint], i) =>
    '<button onclick="insert(' + i + ')" aria-description="' + esc(hint) + '">' +
    esc(name) + '</button><small aria-hidden="true">' + esc(hint) + '</small>'
  ).join("") + '</div>';
}
function insert(t) {
  $("modal").close();
  lesson.items.splice(stage() ? ++idx : 0, 0, t>=9?Activities.make(t-9):blank(t));
  changed();
  render();
  $("form").scrollIntoView({ block: "nearest" });
}
async function fresh(obj = { name: "", items: [] }) {
  if (dirty && !await window.appConfirm("Leave this unsaved lesson?", "Discard")) return;
  host?.detach?.();
  chosen.clear();
  lesson = obj;
  idx = 0;
  dirty = false;
  $("status").textContent = "Manual · Local only";
  $("modal").close();
  render();
}
function move(d) {
  let a = lesson.items;
  a.splice(idx + d, 0, a.splice(idx, 1)[0]);
  idx += d;
  changed();
  render();
}
function duplicate() {
  lesson.items.splice(idx + 1, 0, structuredClone(stage()));
  idx++;
  changed();
  render();
}
async function removeStep() {
  if (!await window.appConfirm("Remove this stage from the lesson?", "Remove")) return;
  lesson.items.splice(idx, 1);
  idx = Math.max(0, idx - 1);
  changed();
  render();
}
function reset() {
  stopVerb();
  vMode = stage()?.focus || "ing";
  subject = "She";
  variant = 0;
  reveal = false;
  pick = -1;
}
function jump(i) {
  idx = i;
  reset();
  if (live) {
    preview();
    window.scrollTo(0, 0);
  } else render();
}
function btn(t, f, cls = "", off = false) {
  return (
    '<button class="' +
    cls +
    '" onclick="' +
    f +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    esc(t) +
    "</button>"
  );
}
function render() {
  Activities.stop();
  reset();
  $("name").value = lesson.name;
  let a = lesson.items;
  for (let k of ["save", "template", "present"]) $(k).disabled = !a.length;
  if (!a.length) {
    $("workspace").innerHTML =
      "<section class=empty><div class=tag>Build manually</div><h1>What comes first?</h1><p>Pick a stage to start your lesson. Add more in any order.</p>" +
      cards() +
      "</section>";
    return;
  }
  $("workspace").innerHTML =
    "<div id=grid><aside class=panel><div class=row><span class=tag>Sequence</span>" +
    btn("+ Stage", "modal(\'Add a stage\',cards())", "mint") +
    "</div><hr><div class=stack>" +
    a
      .map(
        (item, i) =>
          `<button class="card ${idx === i ? "active" : ""}" onclick="jump(${i})"><b class=num>${i + 1}</b><span>${item.t===8&&item.scene>=4?sceneTitles[item.scene]:types[item.t][0]}</span></button>`,
      )
      .join("") +
    "</div><hr><div class=buttons>" +
    btn("↑", "move(-1)", "", !idx) +
    btn("↓", "move(1)", "", idx === a.length - 1) +
    btn("Copy", "duplicate()") +
    btn("Remove", "removeStep()", "quiet") +
    "</div></aside><section id=student class=panel></section><section id=form class=panel></section></div>";
  form();
  preview();
}
function field(label, path, value, ph = "", multi = false) {
  let tag = multi ? "textarea" : "input";
  return `<label>${label}</label><${tag} maxlength="500" placeholder="${esc(ph)}" oninput="stage().${path}=this.value;changed();preview()" ${multi ? "" : 'value="' + esc(value) + '"'}>${multi ? esc(value) + "</textarea>" : ""}`;
}
function form() {
  let x = stage(),
    t = x.t;
  let html =
    "<span class=tag>Stage " +
    (idx + 1) +
    "</span><h2>" +
    types[t][0] +
    "</h2>" +
    field(
      t === 4 ? "Question" : t === 5 ? "Speaking prompt" : "Heading · optional",
      "prompt",
      x.prompt,
      t === 4
        ? sample[4]
        : t === 5
          ? sample[5]
          : t === 3
            ? "Make a question"
            : "Add a short instruction",
    );
  if (t === 8) return sceneForm(x,html);
  if (t === 7) return verbForm(x, html);
  if (t === 1)
    html += "<small>Write each complete version. The words that change become buttons.</small>";
  x.rows.forEach((r, i) => {
    let title = [
      "Sentence",
      "Version " + (i + 1),
      i ? "Second example" : "First example",
      i ? "After" : "Before",
      "",
      "Model answer · optional",
      "Explanation",
    ][t];
    html +=
      "<div class=field>" +
      (title
        ? field(
            title,
            "rows[" + i + "].text",
            r.text,
            i
              ? ["", "They are running.", "They play football.", "Does she like pears?"][t]
              : t === 5
                ? "I can see a boat."
                : sample[t],
            t === 6,
          )
        : "") +
      `<div class=buttons>${btn(r.media || r.url ? "Replace media" : "+ Media", "openMedia(" + i + ")", "mint")}${r.media || r.url ? btn("Clear", "clearMedia(" + i + ")", "quiet") : ""}${t === 1 && x.rows.length > 2 ? btn("Remove", "removeRow(" + i + ")", "quiet") : ""}</div></div>`;
  });
  if (t === 1) html += "<div class=buttons>" + btn("+ Version", "addRow()", "mint") + "</div>";
  if (t === 4)
    html +=
      "<label>Options · mark the correct one</label>" +
      x.choices
        .map(
          (v, i) =>
            `<div class=choice><input type=radio aria-label="Correct answer ${i + 1}" name=answer ${x.answer === i ? "checked" : ""} onchange="stage().answer=${i};changed();pick=-1;preview()"><input placeholder="Option ${i + 1}" value="${esc(v)}" oninput="stage().choices[${i}]=this.value;pick=-1;changed();preview()"></div>`,
        )
        .join("") +
      field("Hint after a mistake", "hint", x.hint, "Try counting the people.");
  $("form").innerHTML =
    html +
    "<hr>" +
    field("Teacher note · private", "note", x.note, "What will you ask the class?", true);
}
function addRow() {
  stage().rows.push({ text: "", media: null });
  variant = stage().rows.length - 1;
  changed();
  form();
  preview();
}
function removeRow(i) {
  stage().rows.splice(i, 1);
  variant = 0;
  changed();
  form();
  preview();
}
function clearMedia(i) {
  Object.assign(stage().rows[i], {media:null, video:false, source:"", credit:"", keyword:""});
  stage().rows[i].url = "";
  changed();
  form();
  preview();
}
function media(r) {
  if (!r.media) {
    const u = mediaURL(r.url);
    return !u
      ? ""
      : r.video
        ? '<video controls playsinline src="' + esc(u) + '"></video>'
        : '<img src="' + esc(u) + '" alt="Lesson visual">';
  }
  let url = URL.createObjectURL(r.media);
  urls.push(url);
  return r.media.type.startsWith("video/")
    ? '<video controls playsinline src="' + url + '"></video>'
    : '<img alt="Lesson visual" src="' + url + '">';
}
function tokens(v) {
  return v.trim().split(/\s+/).filter(Boolean);
}
function diff(a, b, aligned = []) {
  let table = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0)),
    m = new Set();
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i][j] =
        a[i] === b[j] ? 1 + table[i + 1][j + 1] : Math.max(table[i + 1][j], table[i][j + 1]);
  let i = 0,
    j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      aligned[i]=j;
      m.add(i++);
      j++;
    } else if (table[i + 1][j] > table[i][j + 1]) i++;
    else j++;
  }
  return a.map((_, k) => !m.has(k));
}
function compare(a, b) {
  // Preserve spacing in the slide, but align punctuation separately from words.
  const parts = text => text.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*|\s+|[^\s]/gu) || [];
  const words = text => parts(text).filter(t=>t.trim());
  const left=words(a), right=words(b);
  const positions=[];
  const changed=diff(left,right,positions);
  // Align remaining equal words as moves. Mark both words wherever their order flipped.
  const used=new Set(positions);
  for(let i=0;i<left.length;i++){
    if(!changed[i])continue;
    const j=right.findIndex((word,k)=>!used.has(k)&&word===left[i]);
    if(j>=0){positions[i]=j;used.add(j)}
  }
  for(let i=0;i<positions.length;i++){
    for(let j=i+1;j<positions.length;j++){
      if(positions[i]>positions[j])changed[i]=changed[j]=true;
    }
  }
  let i=0;
  return parts(a).map(w=>w.trim()&&changed[i++]?"<mark>"+esc(w)+"</mark>":esc(w)).join("");
}
function cycle(i) {
  variant = i;
  preview();
}
function preview() {
  Activities.stop();
  stopVerb();
  let x = stage(),
    t = x.t,
    rows = x.rows;
  urls.forEach((url) => URL.revokeObjectURL(url));
  urls = [];
  let txt = (v) => "<div class=big>" + esc(v) + "</div>",
    toggle = (label) => btn(reveal ? "Hide" : label, "reveal=!reveal;preview()", "mint"),
    content = x.prompt ? "<h2>" + esc(x.prompt) + "</h2>" : "";
  if (t === 7) content += verbHTML(x);
  if (t === 0 || t === 5 || t === 6) {
    let r = rows[0];
    content += media(r);
    if (t === 6) content += txt(r.text);
    else if (r.text) {
      if (t === 0 ? !reveal : reveal) content += txt(r.text);
      content +=
        t === 0
          ? btn(reveal ? "Show sentence" : "Hide sentence", "reveal=!reveal;preview()")
          : toggle("Show example");
    }
  }
  if (t === 1) {
    let r = rows[variant],
      words = tokens(r.text);
    content += media(r);
    let deltas = rows.map((other) => diff(words, tokens(other.text)));
    content +=
      "<div class=buttons>" +
      words
        .map((w, i) => {
          let next = rows
            .map((_, j) => (variant + 1 + j) % rows.length)
            .find((j) => rows[j].text.trim() && deltas[j][i]);
          return next === undefined
            ? "<span class=big>" + esc(w) + "</span>"
            : btn(w, "cycle(" + next + ")", "marked");
        })
        .join("") +
      "</div><div class=buttons>" +
      rows.map((r, i) => btn(i + 1, "cycle(" + i + ")", i === variant ? "active" : "")).join("") +
      "</div>";
  }
  if (t === 2 || t === 3) {
    if (t === 2) {
      for (let i = 0; i < 2; i++)
        content +=
          media(rows[i]) +
          "<div class=big>" +
          (reveal ? compare(rows[i].text, rows[1 - i].text) : esc(rows[i].text)) +
          "</div>";
      content += btn(
        reveal ? "Clear highlights" : "Spot the difference",
        "reveal=!reveal;preview()",
        "mint",
      );
    } else {
      let r = rows[+reveal];
      content +=
        media(r.media || r.url ? r : rows[0]) +
        "<div class=big>" +
        (reveal ? compare(r.text, rows[0].text) : esc(r.text)) +
        "</div>" +
        btn(reveal ? "Back to original" : "Transform", "reveal=!reveal;preview()", "mint");
    }
  }
  if (t === 4) {
    content +=
      media(rows[0]) +
      "<div class=buttons>" +
      x.choices
        .map((v, i) =>
          v.trim()
            ? btn(
                v,
                "pick=" + i + ";preview()",
                i === pick ? (i === x.answer ? "active" : "warn") : "",
              )
            : "",
        )
        .join("") +
      "</div>";
    if (pick !== -1)
      content +=
        "<div role=status class=hint>" +
        (pick === x.answer ? "Correct!" : esc(x.hint || "Try again.")) +
        "</div>";
  }
  if(t===8&&x.scene>=4)content+='<div id="activity"></div>';
  else if (t === 8 && x.scene === 3) content += customScene(x);
  else if (t === 8)
    content +=
      '<div id=interactive><svg id=canvas viewBox="0 0 760 280"></svg><div id=words class=big></div><div id=changes class=buttons></div></div>';
  if (t !== 7 && t !== 8 && !live && !x.prompt && !rows.some((r) => r.text || r.media || r.url))
    content = "<small>Your stage will appear here as you type.</small>";
  $("student").innerHTML =
    "<div class=row><span class=tag>" +
    (live ? esc(lesson.name || "Lesson") : "Live preview") +
    "</span><small>" +
    (idx + 1) +
    " / " +
    lesson.items.length +
    "</small>" +
    (live ? btn("Exit", "play()") : "") +
    "</div><div class=scene>" +
    content +
    "</div><footer>" +
    btn("‹ Back", "jump(idx-1)", "", !idx) +
    (idx + 1 === lesson.items.length
      ? btn(live ? "Finish" : "＋ Stage", live ? "play()" : "modal('Add a stage',cards())", "gold")
      : btn("Next ›", "jump(idx+1)", "gold")) +
    "</footer>";
  if (t === 7) paintVerb(false);
  if(t===8&&x.scene>=4)Activities.mount(x);
  else if (t === 8 && x.scene !== 3) loadScene(x.scene);
}
function issue(x) {
  if (x.t === 8) return sceneIssue(x);
  if (x.t === 7) return verbIssue(x);
  if (x.t === 4)
    return !x.prompt.trim() ||
      !x.choices[x.answer].trim() ||
      x.choices.filter((v) => v.trim()).length < 2 ||
      new Set(x.choices.map((v) => v.trim().toLowerCase()).filter(Boolean)).size !==
        x.choices.filter((v) => v.trim()).length
      ? "Add a question, distinct answers and a correct choice."
      : "";
  if (x.t === 5)
    return x.prompt.trim() || x.rows[0].url || x.rows[0].media
      ? ""
      : "Add a speaking prompt or a visual.";
  if (x.rows.some((r) => !r.text.trim())) return "Fill in the missing text.";
  if (x.t === 1 && new Set(x.rows.map((r) => r.text.trim())).size < 2)
    return "Add two different versions.";
  return "";
}
function play() {
  if (host?.practice) return host.close();
  if (!live) {
    let k = lesson.items.findIndex((x) => issue(x));
    if (k >= 0) {
      jump(k);
      msg("Stage " + (k + 1) + " · " + issue(stage()));
      return;
    }
  }
  if (live && vExamples) {
    vExamples = false;
    history.replaceState(null, "", location.pathname);
  }
  live = !live;
  document.body.classList.toggle("playing", live);
  jump(live ? 0 : idx);
  window.scrollTo(0, 0);
}
document.addEventListener("keydown", (e) => {
  if (live && e.key === "Escape") play();
});
const ready = new Promise((resolve) => {
  const req = indexedDB.open("manual-grammar-studio", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("library", { keyPath: "id" });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => resolve(null);
});
async function save(template) {
  if (!template && !canSaveMedia()) return;
  let name = lesson.name.trim();
  if (template) {
    name = prompt("Template name · keeps stage types and order only", name);
    if (!name?.trim()) return;
  }
  if (!name) {
    $("name").focus();
    msg("Name your lesson first.");
    return;
  }
  let store = await ready;
  if (!store) return msg("Local storage unavailable");
  let record = {
    scope: host?.scope || "device",
    name: name.trim(),
    id: template ? id() : lesson.id || id(),
    template,
    items: template
      ? lesson.items.map((x) => {
          let v = blank(x.t);
          if(x.t===8){v.scene=x.scene;v.pins=x.pins;v.guess=x.guess;}
          v.rows = x.rows.map(() => ({ text: "", media: null }));
          return v;
        })
      : lesson.items,
    updated: Date.now(),
  };
  const tx = store.transaction("library", "readwrite");
  tx.objectStore("library").put(record);
  let original = lesson;
  if (!template) dirty = false;
  tx.oncomplete = () => {
    if (!template && original === lesson) {
      lesson.id = record.id;
      if (!dirty) $("status").textContent = "Saved on this device";
    }
    msg(template ? "Template saved · layout only" : "Lesson saved locally");
  };
  tx.onabort = () => {
    if (original === lesson && !template) changed();
    msg("Could not save. Check storage space.");
  };
}
let results = [];
async function library() {
  let store = await ready;
  if (!store) return msg("Local storage unavailable");
  let req = store.transaction("library").objectStore("library").getAll();
  req.onsuccess = () => {
    results = req.result
      .filter((r) => r.scope === (host?.scope || "device"))
      .sort((a, b) => b.updated - a.updated);
    modal(
      "My library",
      "<p>Saved in this browser on this device.</p>" +
        [true, false]
          .map(
            (kind) =>
              "<hr><h3>" +
              (kind ? "My templates" : "My lessons") +
              "</h3><div class=stack>" +
              (results
                .map((v, i) =>
                  v.template === kind
                    ? '<div class="panel row"><div class=saved><b>' +
                      esc(v.name) +
                      "</b><small> · " +
                      v.items.length +
                      " stages</small></div><div class=buttons>" +
                      btn(kind ? "Use template" : "Open", "loadItem(" + i + ",false)", "mint") +
                      (kind ? "" : btn("Make a copy", "loadItem(" + i + ",true)")) +
                      "</div></div>"
                    : "",
                )
                .join("") || "<small>Nothing saved yet.</small>") +
              "</div>",
          )
          .join(""),
    );
  };
}
function loadItem(i, copy) {
  let obj = structuredClone(results[i]);
  if (obj.template || copy) {
    delete obj.id;
    obj.name = copy ? obj.name + " copy" : "";
  }
  fresh(obj);
}
const verbs = [
  "make makes made made making a cake",
  "run runs ran run running in the park",
  "study studies studied studied studying English",
  "watch watches watched watched watching a film",
  "play plays played played playing football",
  "go goes went gone going to school",
  "eat eats ate eaten eating an apple",
  "write writes wrote written writing a story",
  "read reads read read reading a book",
  "swim swims swam swum swimming in the pool",
  "dance dances danced danced dancing on stage",
  "stop stops stopped stopped stopping at the door",
  "try tries tried tried trying again",
  "fly flies flew flown flying a kite",
  "take takes took taken taking a photo",
  "drink drinks drank drunk drinking water",
  "walk walks walked walked walking home",
  "ride rides rode ridden riding a bike",
  "see sees saw seen seeing a friend",
  "buy buys bought bought buying a ticket",
  "do does did done doing homework",
  "have has had had having lunch",
  "sit sits sat sat sitting on a chair",
  "carry carries carried carried carrying a bag",
  "lie lies lay lain lying on the grass",
].map((line) => {
  const [base, third, past, pp, ing, ...end] = line.split(" ");
  return { base, third, past, pp, ing, end: end.join(" ") };
});
const forms = {
  base: "Base",
  third: "He / She / It",
  past: "Past",
  pp: "Past participle",
  ing: "-ing",
  end: "Complement",
};
let vIndex = 0,
  vTimer,
  vPlaying = false,
  vSpeed = 1,
  vSteps = [],
  vMode = "ing",
  subject = "She",
  vExamples = false;
function stopVerb() {
  clearTimeout(vTimer);
  vPlaying = false;
}
function selectVerb(i) {
  let x = stage();
  x.verb = i < 0 ? { base: "", third: "", past: "", pp: "", ing: "", end: "" } : { ...verbs[i] };
  vMode = x.focus = ["study", "watch", "play", "carry"].includes(x.verb.base)
    ? "third"
    : ["go", "eat", "buy"].includes(x.verb.base)
      ? "past"
      : "ing";
  if (!vExamples) changed();
  form();
  preview();
  if (i >= 0) runVerb();
}
function editVerb(k, value) {
  let x = stage();
  x.verb[k] = value.trim();
  if (k === "base") {
    let found = verbs.find((v) => v.base === value.trim().toLowerCase());
    for (let key of ["third", "past", "pp", "ing"]) {
      x.verb[key] = found?.[key] || "";
      $("vf" + key).value = x.verb[key];
    }
    x.verb.end = found?.end || "";
    $("vfend").value = x.verb.end;
    $("preset").value = found ? verbs.indexOf(found) : -1;
  }
  if (["third", "past", "pp", "ing"].includes(k)) {
    vMode = x.focus = k;
  }
  changed();
  preview();
}
function verbForm(x, html) {
  let v = x.verb;
  $("form").innerHTML =
    html +
    '<label for=preset>Local verb bank</label><select class=wide id=preset onchange="selectVerb(+this.value)"><option value="-1">Write my own</option>' +
    verbs
      .map(
        (o, i) =>
          '<option value="' +
          i +
          '" ' +
          (o.base === v.base ? "selected" : "") +
          ">" +
          o.base +
          "</option>",
      )
      .join("") +
    "</select><div class=vfields>" +
    Object.entries(forms)
      .map(
        ([k, title]) =>
          `<div><label for="vf${k}">${title}</label><input id="vf${k}" maxlength="${k === "end" ? 65 : 24}" value="${esc(v[k])}" oninput="editVerb('${k}',this.value)" placeholder="${k === "end" ? "Optional" : esc(verbs[0][k])}"></div>`,
      )
      .join("") +
    '</div><label for=focus>Start the lesson with</label><select class=wide id=focus onchange="stage().focus=vMode=this.value;changed();preview();runVerb()">' +
    ["third", "ing", "past", "pp", "negative", "question"]
      .map(
        (k) =>
          '<option value="' +
          k +
          '" ' +
          (x.focus === k ? "selected" : "") +
          ">" +
          (forms[k] || k) +
          "</option>",
      )
      .join("") +
    "</select><small>Fill in the forms you need. Blank forms stay hidden.</small>" +
    field("Teacher note · private", "note", x.note, "Ask which letters changed.", true);
}
function verbIssue(x) {
  let v = x.verb;
  if (!v.base) return "Enter a base verb.";
  if (
    ["be", "can", "must", "will", "should", "may", "shall", "might", "would", "could"].includes(
      v.base.toLowerCase(),
    )
  )
    return "Use a main verb such as play. Be and modal verbs need a different pattern.";
  let k = ["negative", "question"].includes(x.focus) ? "third" : x.focus;
  return v[k] ? "" : "Enter the " + forms[k] + " form or choose a different opening.";
}
function planVerb(v, mode, who) {
  const b = v.base,
    plural = ["I", "You", "We", "They"].includes(who),
    regular = plural ? b : v.third,
    aux = plural ? "do" : "does",
    end = v.end ? " " + v.end : "";
  const line = (verb, lead = who) =>
    esc(lead) + " <strong>" + esc(verb) + "</strong>" + esc(end) + ".";
  const frames = [],
    add = (pieces, label, example = "") => frames.push({ pieces, label, example });
  const part = (key, text, color = "") => ({ key, text, color });
  if (mode === "negative" || mode === "question") {
    let subj = part("who", who),
      verb = part("b", b),
      helper = part("aux", aux, "add");
    add([subj, part("b", regular)], "Start with a statement.", line(regular));
    if (mode === "negative")
      add(
        [subj, helper, part("neg", "not", "golden"), verb],
        plural ? "Use do not with the base verb." : "Does carries the ending. Use the base verb.",
        line(aux + " not " + b),
      );
    if (mode === "question") {
      add([subj, helper, verb], plural ? "Add do." : "Use does and the base verb.");
      add(
        [
          part("aux", aux[0].toUpperCase() + aux.slice(1), "add"),
          part("who", who === "I" ? "I" : who.toLowerCase()),
          verb,
          part("q", "?", "add"),
        ],
        "Move the helper to the front.",
        esc(
          aux[0].toUpperCase() +
            aux.slice(1) +
            " " +
            (who === "I" ? "I" : who.toLowerCase()) +
            " " +
            b +
            end +
            "?",
        ),
      );
    }
    return frames;
  }
  let target = mode === "third" ? regular : v[mode],
    result =
      mode === "ing"
        ? line((who === "I" ? "am" : plural ? "are" : "is") + " " + target)
        : mode === "pp"
          ? line((plural ? "have" : "has") + " " + target)
          : line(target);
  let stem = b,
    cut = "",
    extra = "",
    suffix = "",
    rule = "",
    replace = false;
  if (!target) return [];
  if (target === b) {
    add([part("root", b)], "Base form");
    add(
      [part("root", b, "add")],
      mode === "third" ? "Keep the base verb with " + who + "." : "The spelling stays the same.",
      result,
    );
    return frames;
  }
  if (b.endsWith("ie") && target === b.slice(0, -2) + "ying") {
    stem = b.slice(0, -2);
    cut = "ie";
    extra = "y";
    suffix = "ing";
  } else if (
    b.endsWith("y") &&
    ["ies", "ied"].includes(target.slice(b.length - 1)) &&
    target.startsWith(b.slice(0, -1))
  ) {
    stem = b.slice(0, -1);
    cut = "y";
    extra = "i";
    suffix = target.slice(b.length);
  } else if (b.endsWith("e") && target === b.slice(0, -1) + "ing") {
    stem = b.slice(0, -1);
    cut = "e";
    suffix = "ing";
  } else if ([b + b.at(-1) + "ing", b + b.at(-1) + "ed"].includes(target)) {
    extra = b.at(-1);
    suffix = target.slice(b.length + 1);
  } else if (target.startsWith(b) && ["s", "es", "d", "ed", "ing"].includes(target.slice(b.length)))
    suffix = target.slice(b.length);
  else {
    stem = "";
    cut = b;
    extra = target;
    replace = true;
  }
  let root = stem ? [part("root", stem)] : [];
  add([...root, ...(cut ? [part("out", cut)] : [])], "Start with the base verb.");
  if (cut)
    add(
      [...root, part("out", cut, "cut")],
      replace
        ? "This form changes."
        : extra
          ? "Change " + cut + " to " + extra + "."
          : "Drop the " + cut + ".",
    );
  if (cut && !extra) add(root, "Now the ending can join.");
  if (extra) {
    root = [...root, part("extra", extra, "golden")];
    add(
      root,
      replace ? "Use " + target + "." : cut ? "Use " + extra + "." : "Double the " + extra + ".",
      suffix ? "" : result,
    );
  }
  if (suffix) add([...root, part("tail", suffix, "add")], "Add " + suffix + ".", result);
  return frames;
}
function verbHTML(x) {
  let v = x.verb;
  if (!v.base) return "<p>Choose a verb or type your own.</p>";
  if (verbIssue(x)) return "<p>" + esc(verbIssue(x)) + "</p>";
  let modes = {
    third: "Present",
    ing: "-ing",
    past: "Past",
    pp: "Participle",
    negative: "Negative",
    question: "Question",
  };
  let choices = Object.keys(modes).filter(
    (k) => v[["negative", "question"].includes(k) ? "third" : k],
  );
  if (!choices.includes(vMode)) return "<p>Enter the required form to preview this change.</p>";
  vSteps = planVerb(v, vMode, subject);
  vIndex = 0;
  return `<div id="vbox">${
    vExamples
      ? '<div class="buttons bank">' +
        verbs
          .slice(0, 7)
          .map((o, i) => btn(o.base, "selectVerb(" + i + ")", v.base === o.base ? "active" : ""))
          .join("") +
        "</div>"
      : ""
  }
<div class="buttons modes">${choices.map((k) => btn(modes[k], "switchMode('" + k + "')", vMode === k ? "active" : "")).join("")}</div>
<div class="buttons subjects">${["I", "You", "He", "She", "We", "They"].map((w) => btn(w, "switchMode(vMode,'" + w + "')", w === subject ? "chosen" : "quiet")).join("")}</div>
<div id="track" class="${["negative", "question"].includes(vMode) ? "sentence" : ""}"></div>
<div id="instruction" role="status"></div><div id="example"></div>
<div class="buttons" id="dots"></div>
<div class="buttons transport"><button onclick="seek(vIndex-1)" id="prevStep" aria-label="Previous step">‹</button><button class=gold id="replay" onclick="toggleVerb()">▷ Play</button><button onclick="seek(vIndex+1)" id="nextStep" aria-label="Next step">›</button><button onclick="vSpeed=vSpeed===1?1.8:1;this.textContent=vSpeed===1?'1×':'Slow'">${vSpeed === 1 ? "1×" : "Slow"}</button></div></div>`;
}
function switchMode(k, who = subject) {
  vMode = k;
  subject = who;
  preview();
  runVerb();
}
function paintVerb(animate = true) {
  let track = $("track");
  if (!track || !vSteps.length) return;
  let old = new Map(
    [...track.children]
      .filter((e) => !e.classList.contains("ghost"))
      .map((e) => [e.dataset.k, { el: e, r: e.getBoundingClientRect() }]),
  );
  let f = vSteps[vIndex];
  track.replaceChildren();
  let motion = animate && !matchMedia("(prefers-reduced-motion: reduce)").matches,
    duration = 680 * vSpeed;
  for (let p of f.pieces) {
    let span = document.createElement("span");
    span.dataset.k = p.key;
    span.className = p.color;
    span.textContent = p.text;
    track.append(span);
  }
  let area = track.getBoundingClientRect();
  for (let e of [...track.children]) {
    let before = old.get(e.dataset.k),
      r = e.getBoundingClientRect();
    old.delete(e.dataset.k);
    if (!motion) continue;
    if (before) {
      e.animate(
        [
          {
            transform:
              "translate(" + (before.r.left - r.left) + "px," + (before.r.top - r.top) + "px)",
            color: getComputedStyle(document.body).color,
          },
          { transform: "translate(0,0)" },
        ],
        { duration, easing: "cubic-bezier(.2,.8,.28,1)" },
      );
    } else
      e.animate(
        [
          { transform: "translate(25px,-42px) scale(.7)", opacity: 0 },
          { transform: "translate(0,5px) scale(1.06)", opacity: 1, offset: 0.76 },
          { transform: "none" },
        ],
        { duration, easing: "ease-out" },
      );
  }
  if (motion)
    for (let { el, r } of old.values()) {
      el.classList.add("ghost");
      el.style.left = r.left - area.left + "px";
      el.style.top = r.top - area.top + "px";
      track.append(el);
      el.animate(
        [{ opacity: 1 }, { transform: "translateY(34px) rotate(12deg) scale(.65)", opacity: 0 }],
        { duration: duration * 0.7, fill: "forwards" },
      ).onfinish = () => el.remove();
    }
  $("instruction").textContent = f.label;
  $("example").innerHTML = f.example || "";
  $("dots").innerHTML = vSteps
    .map(
      (_, i) =>
        '<button aria-label="Step ' +
        (i + 1) +
        '" class="' +
        (vIndex === i ? "here" : "") +
        '" onclick="seek(' +
        i +
        ')"></button>',
    )
    .join("");
  $("prevStep").disabled = !vIndex;
  $("nextStep").disabled = vIndex === vSteps.length - 1;
  $("replay").textContent = vPlaying
    ? "Ⅱ Pause"
    : vIndex === vSteps.length - 1
      ? "↻ Replay"
      : vIndex
        ? "▷ Resume"
        : "▷ Play";
}
function seek(i) {
  stopVerb();
  vIndex = Math.min(vSteps.length - 1, Math.max(i, 0));
  paintVerb();
}
function tickVerb() {
  if (vIndex === vSteps.length - 1) {
    vPlaying = false;
    $("replay").textContent = "↻ Replay";
    return;
  }
  vTimer = setTimeout(
    () => {
      if (!$("track") || !vPlaying) return;
      vIndex++;
      paintVerb();
      tickVerb();
    },
    (vSteps.length === 2 ? 1700 : 1320) * vSpeed,
  );
}
function runVerb(resume = false) {
  stopVerb();
  if (!$("track")) return;
  if (!resume || vIndex === vSteps.length - 1) vIndex = 0;
  vPlaying = true;
  paintVerb(false);
  tickVerb();
}
function toggleVerb() {
  if (vPlaying) {
    stopVerb();
    $("replay").textContent = "▷ Resume";
  } else runVerb(true);
}
function demoVerb() {
  vExamples = true;
  lesson = { name: "Verb Builder", items: [blank(7)] };
  idx = 0;
  live = true;
  document.body.classList.add("playing");
  render();
  runVerb();
}

window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
if (window === parent) {
  startGrammarStudio({ name: "", words: [], scope: "device", canAI: development, local: true });
  if(development && location.search==="?activities")fresh({name:"Interactive grammar",items:[0,1,2].map(Activities.make)});
  if(development && location.search==="?interactive"){
    const cat={...blank(8),scene:2,prompt:"Where is the cat?"};
    const map={...blank(8),scene:3,pins:true,prompt:"What can you see?",rows:[
      {...sceneRow(0),url:"/pokeayman/assets/home-habitat.webp"},
      {...sceneRow(1,"Sky","The sky is above the trees."),left:48,top:12},
      {...sceneRow(2,"Water","The river runs through the valley."),left:49,top:82}
    ]};
    const cards={...blank(8),scene:3,guess:true,prompt:"What time of day is it?",rows:[
      sceneRow(0),{...sceneRow(1,"Day","It is daytime."),url:"/pokeayman/coastal.jpg"},
      {...sceneRow(2,"Night","It is nighttime."),url:"/pokeayman/coastal-dark.jpg"}
    ]};
    const check={...blank(2),rows:[{text:"what is it ?"},{text:"What it is ?"}]};
    fresh({name:"Interactive examples",items:[cat,cards,map,check]});
  }
  if (development && location.search === "?media=cache") {
    const example = blank(0);
    example.prompt = "What is the ball doing?";
    example.rows[0].text = "The ball is bouncing.";
    example.rows[0].url = "/pokeayman/lesson-media.svg#bounce.gif";
    fresh({ name: "Present continuous", items: [example] });
  }
  if (development && ["?media=demo","?media=giphy"].includes(location.search)) {
    const example = blank(0);
    example.prompt = "running";
    example.rows[0].text = "She is running.";
    fresh({ name: "Present continuous", items: [example] });
    openMedia(0);
    if (location.search === "?media=giphy") $("picker").querySelector('[data-mode=gif]').click();
    if (location.search === "?media=demo" || PokeGiphy.configured("grammar")) $("picker").querySelector("form").requestSubmit();
  }
}
