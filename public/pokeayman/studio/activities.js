const Activities = (() => {
  const svg = (content, box = "0 0 780 365") =>
    '<svg aria-hidden="true" viewBox="' +
    box +
    '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">' +
    content +
    "</svg>";
  function world(place, table = true, transparent = false) {
    const outdoors = place !== "Classroom",
      night = place === "Moonlight";
    const room = `<path fill="#f5ce97" d="M0 240h780v125H0z"/><path d="M0 250h780M0 300h780M0 350h780M150 245 90 365M630 245 690 365M390 245v120" stroke="#ca845c" stroke-width="3" opacity=".5"/>
 <rect y="222" width="780" height="21" fill="#b97350"/><rect y="221" width="780" height="8" fill="#e7ac73"/>
 <g transform="translate(50 34)"><rect x="-7" y="-7" width="201" height="164" rx="14" fill="#c4825a55"/><rect width="190" height="145" fill="#8fdbef" rx="9"/><circle cx="51" cy="40" r="25" fill="#fff4ae"/><path d="M0 84Q40 52 100 109Q160 52 190 74V145H0" fill="#71c6a3"/><path d="M0 116Q70 68 190 117V145H0" fill="#429d90"/><path d="M0 0H190V145H0ZM95 0V145M0 69H190" fill="none" stroke="#fff8e6" stroke-width="10" stroke-linejoin="round"/><rect x="-16" y="145" width="222" height="14" rx="7" fill="#fef6e9"/></g>
 <g transform="translate(615 66)"><rect width="112" height="92" rx="6" fill="#cf8952"/><rect x="7" y="7" width="98" height="78" fill="#fffbee"/><path d="M23 65a33 33 0 0 1 66 0" fill="none" stroke="#ed7769" stroke-width="12"/><path d="M34 65a22 22 0 0 1 44 0" fill="none" stroke="#ffc64c" stroke-width="10"/><path d="M44 65a12 12 0 0 1 24 0" fill="none" stroke="#56b7a1" stroke-width="9"/></g>
 <g transform="translate(707 258)"><path d="M0-16Q-90-110-48-100Q-16-96 0-16M-2-22Q-20-145 4-121Q26-105-2-22M-1-21Q85-122 47-62Q35-44-1-21" fill="#337962"/><path d="M-32-26h64L22 21H-22z" fill="#388795"/><rect x="-37" y="-33" width="74" height="14" rx="5" fill="#6bc3bb"/></g>
 <ellipse cx="390" cy="305" rx="291" ry="47" fill="#e97966"/><ellipse cx="390" cy="305" rx="266" ry="38" stroke="#ffd59d" stroke-width="5" fill="none"/>`;
    const park = `<circle cx="630" cy="75" r="42" fill="#fff5be"/><circle cx="630" cy="75" r="56" fill="#fff5be40"/>
 <path d="M0 170 93 90 227 185 327 60 474 171 549 109 780 218V365H0" fill="${night ? "#4a679e" : "#77bfc4"}"/>
 <path d="M0 185Q230 104 437 208Q605 133 780 163V365H0" fill="${night ? "#27466f" : "#559f86"}"/>
 <path d="M0 212Q400 150 780 218V365H0" fill="${night ? "#30656e" : "#9dd68c"}"/>
 ${[30, 100, 695, 760].map((x, i) => `<g transform="translate(${x} ${210 + (i % 2) * 30})"><rect x="-9" y="-97" width="18" height="110" rx="6" fill="#955842"/><path d="M0-185 -54-85H-31L-67-31H67L31-85H54Z" fill="${night ? "#194759" : "#267d6d"}"/></g>`).join("")}
 ${Array.from({ length: 27 }, (_, i) => `<circle cx="${(i * 217) % 780}" cy="${night ? (i * 77) % 172 : 245 + ((i * 67) % 122)}" r="${night ? 2 : 3}" fill="#fff1a9"/>`).join("")}`;
    return svg(
      (transparent
        ? ""
        : `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${night ? "#18224c" : outdoors ? "#7dcff9" : "#ffdfa6"}"/><stop offset="1" stop-color="${night ? "#8672c5" : outdoors ? "#fffbd9" : "#fff4d4"}"/></linearGradient></defs><rect width="780" height="365" fill="url(#sky)"/>` +
          (outdoors ? park : room)) +
        (table
          ? `<g stroke="#744032" stroke-width="5"><path d="M279 180h24v126h-24zM477 180h24v126h-24z" fill="#ae6243"/><rect x="260" y="169" rx="8" width="260" height="34" fill="#bc6f44"/><rect x="248" y="153" rx="11" width="284" height="23" fill="#ffb65b"/></g>`
          : ""),
    );
  }
  function character(name) {
    const bunny = name === "Rabbit";
    if (name === "Ball")
      return svg(
        '<circle cx="60" cy="61" r="49" fill="#fe6457" stroke="#6f3441" stroke-width="4"/><path d="M16 39Q71 31 83 105M26 94Q42 42 94 26" stroke="#fff1c2" fill="none" stroke-width="12"/>',
        "0 0 120 120",
      );
    return svg(
      `<g stroke="#61392f" stroke-width="4" stroke-linejoin="round" fill="${bunny ? "#fff7ec" : "#ff9c49"}">
 ${bunny ? '<ellipse cx="40" cy="32" rx="11" ry="29"/><ellipse cx="75" cy="32" rx="11" ry="29"/>' : '<path d="M74 91Q114 109 104 74Q122 76 113 102Q100 118 72 108Z"/>'}
 <ellipse cx="57" cy="88" rx="29" ry="26"/><ellipse cx="57" cy="94" rx="17" ry="16" fill="#fff4dc" stroke="none"/>
 <path d="${bunny ? "M17 62Q17 32 57 32Q97 32 97 62Q97 82 57 82Q17 82 17 62Z" : "M17 60 21 11 42 27Q57 21 72 27L94 11 98 60Q97 82 57 82Q17 82 17 60Z"}"/>
 <path d="M38 51v5m38-5v5M50 64q7 10 14 0" stroke-linecap="round" fill="none"/><path d="M54 58h6l-3 3z"/><path d="M31 63h6m42 0h6" stroke="#ef7674" stroke-linecap="round"/>
 <ellipse cx="39" cy="110" rx="12" ry="6" fill="#fff4dc"/><ellipse cx="75" cy="110" rx="12" ry="6" fill="#fff4dc"/></g>`,
      "0 0 120 120",
    );
  }
  function robots(n, action, color) {
    return svg(
      Array.from(
        { length: n },
        (_, i) =>
          `<g transform="translate(${390 + (i - (n - 1) / 2) * 178} 296)"><ellipse rx="68" ry="12" fill="#13274850"/><g class="${["jump", "wave-body", "dance"][action]}" stroke="#1a3152" stroke-width="6" fill="${color}" stroke-linecap="round"><path d="M-25-39V-8h-12M25-39V-8h12" stroke-width="14"/><path d="M-34-86l-36 ${action === 2 ? -28 : 32}" stroke-width="16"/><g class="${action === 1 ? "wave" : ""}"><path d="M34-86l34 ${action === 0 ? 30 : -35}" stroke-width="16"/><circle cx="68" cy="${action === 0 ? -56 : -121}" r="14"/></g><rect x="-40" y="-99" width="80" height="67" rx="20"/><circle cy="-63" r="12" fill="#fff2a8"/><path d="M0-149v-37"/><circle cy="-186" r="9" fill="#ffe585"/><rect x="-60" y="-163" width="120" height="71" rx="23"/><rect x="-48" y="-151" width="96" height="45" rx="19" fill="#152d48"/><path d="M-23-135v9m46-9v9m-31 2q8 9 16 0" stroke="#a2fff5" fill="none"/></g></g>`,
      ).join(""),
    );
  }
  const titles = sceneTitles.slice(4),
    places = ["Classroom", "Garden", "Moonlight"],
    actors = ["Cat", "Rabbit", "Ball"],
    preps = ["on", "under", "next to"],
    actions = ["jumping", "waving", "dancing"],
    spots = [
      [50, 41],
      [50, 85],
      [24, 84],
      [76, 84],
    ],
    forms = ["Statement", "Question", "Negative"];
  const initial = () => [
    {
      prompt: "Where is the cat?",
      place: 0,
      actor: 0,
      size: 100,
      spot: 2,
      auto: true,
      bg: "",
    },
    {
      prompt: "What are they doing?",
      place: 1,
      n: 2,
      action: 1,
      color: "#ffad52",
      auto: true,
    },
    {
      prompt: "Can you change the sentence?",
      subject: "She",
      rest: "happy",
      form: 0,
      mode: 0,
      auto: false,
    },
  ];
  let page,
    session,
    speechTimer,
    sequence = [],
    selected = -1,
    notice = "",
    placing = -1;
  const state = () => session;
  function clean(i, raw = {}) {
    const s = initial()[i];
    delete s.prompt;
    delete s.bg;
    const bounds = {
      place: [0, 2],
      actor: [0, 2],
      spot: [0, 3],
      size: [45, 110],
      n: [1, 3],
      action: [0, 2],
      form: [0, 2],
      mode: [0, 3],
    };
    for (const k in s) {
      const v = raw?.[k];
      if (typeof v !== typeof s[k]) continue;
      if (bounds[k] && (!Number.isInteger(v) || v < bounds[k][0] || v > bounds[k][1])) continue;
      if (k === "color" && !/^#[a-f0-9]{6}$/i.test(v)) continue;
      s[k] = typeof v === "string" ? v.slice(0, 150) : v;
    }
    for (const key of [["line", "label"], ["verb", "who", "act"], ["version"]][i]) {
      for (let j = 0; j < 4; j++) {
        const v = raw?.[key + j];
        s[key + j] = typeof v === "string" ? v.trim().slice(0, 200) : "";
      }
    }
    if (!i) {
      s.table = raw?.table !== false;
      s.points = spots.map((pt, j) =>
        pt.map((v, k) => {
          const n = raw?.points?.[j]?.[k];
          return Number.isFinite(n) ? Math.max(k ? 32 : 10, Math.min(k ? 96 : 90, n)) : v;
        }),
      );
    }
    if (i === 2) s.manual = raw?.manual === true;
    return s;
  }
  function make(i) {
    const x = blank(8);
    x.scene = i + 4;
    x.activity = clean(i);
    x.prompt = initial()[i].prompt;
    x.rows = Array.from({ length: [2, 4, 0][i] }, (_, k) => sceneRow(k));
    return x;
  }
  function stop() {
    clearTimeout(speechTimer);
    if (session) window.speechSynthesis?.cancel();
    session = null;
    placing = -1;
  }
  function mount(x) {
    stop();
    page = x.scene - 4;
    session = clean(page, x.activity);
    sequence = [];
    selected = -1;
    notice = "";
    $("activity").innerHTML =
      '<div id="scene"></div><div id="task"></div><div id="feedback" role="status"></div><div class="buttons">' +
      btn("▶ Read", "say(true)") +
      btn("Reset", "mount(stage())") +
      "</div>";
    draw();
  }
  function configure(k, v) {
    const x = stage();
    if (
      k === "actor" &&
      x.prompt === "Where is the " + actors[x.activity.actor].toLowerCase() + "?"
    )
      x.prompt = "Where is the " + actors[v].toLowerCase() + "?";
    x.activity[k] = v;
    changed();
    form();
    preview();
  }
  function setProp(k, v) {
    session[k] = v;
    selected = -1;
    sequence = [];
    notice = "";
    draw();
    say();
  }
  const custom = () => session.manual;
  const parts = () =>
    (
      session["version" + session.form] ||
      ["She is happy", "Is she happy", "She is not happy"][session.form]
    )
      .replace(/[.?!]+$/, "")
      .trim()
      .split(/\s+/);
  const actionNames = () => actions.map((a, i) => session["act" + i] || a);
  const positionNames = () =>
    ["On", "Under", "Left", "Right"].map((a, i) => session["label" + i] || a);
  function picture(i) {
    const row = stage().rows[i];
    if (!row) return "";
    return media(row)
      .replace("<video controls", "<video autoplay muted loop")
      .replace("<img ", '<img draggable="false" ');
  }
  function background(s) {
    const bg = picture(0);
    const table = !page && s.table;
    if (!bg) return world(places[s.place], table);
    return '<div class="backdrop">' + bg + "</div>" + (table ? world("Classroom", true, true) : "");
  }
  function aim(i) {
    placing = i;
    $("feedback").textContent = "Tap the picture to position target " + (i + 1);
    $("scene").style.cursor = "crosshair";
  }
  function placeTarget(e, scene) {
    if (live || placing < 0 || e.target.closest("button")) return;
    const r = scene.getBoundingClientRect(),
      x = stage();
    x.activity.points[placing] = [
      ((e.clientX - r.left) * 100) / r.width,
      ((e.clientY - r.top) * 100) / r.height,
    ];
    x.activity = clean(0, x.activity);
    x.activity.spot = placing;
    changed();
    form();
    preview();
  }
  function issue(x) {
    if (x.scene === 6 && x.activity?.manual) {
      for (let j = 0; j < 3; j++)
        if (!/\S+\s+\S+/.test(x.activity["version" + j]?.trim() || ""))
          return "Enter at least two words for each sentence form.";
    }
    return "";
  }
  function editor(x) {
    const i = x.scene - 4,
      s = (x.activity = clean(i, x.activity));
    const input = (k, label, ph = "") =>
      "<label>" +
      esc(label) +
      '</label><input maxlength="150" value="' +
      esc(s[k]) +
      '" placeholder="' +
      esc(ph) +
      '" oninput="stage().activity.' +
      k +
      '=this.value;changed();preview()">';
    const choose = (k, arr, offset = 0) =>
      '<div class="buttons">' +
      arr
        .map((a, j) => btn(a, "configure('" + k + "'," + (j + offset) + ")", s[k] === j + offset))
        .join("") +
      "</div>";
    const toggle = (k, label) =>
      '<label><input type="checkbox" style="width:auto" ' +
      (s[k] ? "checked" : "") +
      " onchange=\"Activities.configure('" +
      k +
      "',this.checked)\"> " +
      label +
      "</label>";
    const visual = (j, title) =>
      '<div class="buttons"><button onclick="openMedia(' +
      j +
      ')">' +
      title +
      "</button>" +
      (x.rows[j]?.url || x.rows[j]?.media
        ? '<button onclick="clearMedia(' + j + ')">Clear</button>'
        : "") +
      "</div>";
    let h =
      '<div class="activity-tools"><label>' +
      titles[i] +
      "</label><small>Preview changes are temporary. Set the starting values here.</small>";
    if (i < 2)
      h += "<label>Background</label>" + choose("place", places) + visual(0, "Custom background");
    if (!i) {
      h +=
        "<label>Object</label>" +
        choose("actor", actors) +
        visual(1, "Custom object") +
        toggle("table", "Show table") +
        '<label>Size</label><input type="range" aria-label="Object size" min="45" max="110" value="' +
        s.size +
        '" oninput="stage().activity.size=+this.value;changed();preview()"><label>Start at target</label>' +
        choose("spot", [1, 2, 3, 4]) +
        "<small>Customize each button and sentence. Use Place to move a target on the picture.</small>";
      ["On", "Under", "Left", "Right"].forEach((name, j) => {
        h +=
          "<details><summary>Target " +
          (j + 1) +
          " · " +
          esc(s["label" + j] || name) +
          "</summary>" +
          input("label" + j, "Button", name) +
          input("line" + j, "Sentence", "Automatic · table position") +
          btn("Place target", "aim(" + j + ")") +
          "</details>";
      });
    }
    if (i === 1) {
      h +=
        "<label>Start with</label>" +
        choose("n", [1, 2, 3], 1) +
        choose(
          "action",
          actions.map((a, j) => s["act" + j] || a),
        ) +
        '<label>Robot color</label><input type="color" style="height:42px" value="' +
        s.color +
        '" oninput="stage().activity.color=this.value;changed();preview()">';
      ["The robot", "Two robots", "Three robots"].forEach((a, j) => {
        h +=
          "<details><summary>Subject " +
          (j + 1) +
          "</summary>" +
          input("who" + (j + 1), "Subject", a) +
          input("verb" + (j + 1), "Verb", j ? "are" : "is") +
          "</details>";
      });
      actions.forEach((a, j) => {
        h +=
          "<details><summary>Action " +
          (j + 1) +
          "</summary>" +
          input("act" + j, "Action", a) +
          visual(j + 1, "Replace robot with image / GIF") +
          "</details>";
      });
    }
    if (i === 2) {
      h += toggle("manual", "Write my own three forms");
      if (s.manual)
        forms.forEach(
          (f, j) =>
            (h += input(
              "version" + j,
              f,
              ["She likes tea.", "Does she like tea?", "She does not like tea."][j],
            )),
        );
      else
        h +=
          input("subject", "Subject", "She") +
          input("rest", "Description", "happy") +
          "<label>Verb agreement</label>" +
          choose("mode", ["Auto", "am", "is", "are"]) +
          "<small>For plural nouns, select are.</small>";
      h += "<label>Starting form</label>" + choose("form", forms);
    }
    return h + toggle("auto", "Read changes aloud") + "</div>";
  }
  function say(force = false) {
    clearTimeout(speechTimer);
    if (!("speechSynthesis" in window)) {
      if (force) msg("Speech unavailable in this browser");
      return;
    }
    speechSynthesis.cancel();
    if (!force && !state().auto) return;
    const text = sentence();
    speechTimer = setTimeout(
      () => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-US";
        u.rate = 0.88;
        speechSynthesis.speak(u);
      },
      force ? 0 : 200,
    );
  }
  function btn(label, fn, on = false) {
    return (
      '<button class="' +
      (on ? "on" : "") +
      '" onclick="' +
      "Activities." +
      fn +
      '">' +
      esc(label) +
      "</button>"
    );
  }
  function words() {
    if (custom()) return Object.fromEntries(parts().map((v, i) => ["unit" + i, v]));
    const s = state(),
      sub = s.subject.trim() || "She",
      q = s.form === 1,
      aux =
        ["", "am", "is", "are"][s.mode] ||
        (/^i$/i.test(sub) ? "am" : /^(you|we|they)$/i.test(sub) ? "are" : "is");
    const cap = (w) => w[0].toUpperCase() + w.slice(1);
    return {
      sub: /^i$/i.test(sub)
        ? "I"
        : q && /^(he|she|it|we|you|they|the |a |an )/i.test(sub)
          ? sub[0].toLowerCase() + sub.slice(1)
          : cap(sub),
      aux: q ? cap(aux) : aux,
      neg: "not",
      rest: s.rest.trim().replace(/[.?!]+$/, "") || "happy",
    };
  }
  const expected = () =>
    custom()
      ? Object.keys(words())
      : [
          ["sub", "aux", "rest"],
          ["aux", "sub", "rest"],
          ["sub", "aux", "neg", "rest"],
        ][state().form].slice();
  function magicParts() {
    const s = state();
    return [
      s["who" + s.n] || ["The robot", "Two robots", "Three robots"][s.n - 1],
      s["verb" + s.n] || (s.n === 1 ? "is" : "are"),
      actionNames()[s.action],
    ];
  }
  function sentence() {
    const s = state();
    if (!page && s["line" + s.spot]) return s["line" + s.spot];
    if (!page)
      return (
        "The " + actors[s.actor].toLowerCase() + " is " + preps[Math.min(2, s.spot)] + " the table."
      );
    if (page === 1) return magicParts().join(" ") + ".";
    return (
      (sequence.length ? sequence : expected()).map((k) => words()[k]).join(" ") +
      (s.form === 1 ? "?" : ".")
    );
  }
  function draw() {
    const s = state(),
      scene = $("scene");

    scene.className = page === 2 ? "plain" : "";
    if (!page) {
      const spots = s.points;
      const [x, y] = spots[s.spot];
      scene.innerHTML =
        background(s) +
          spots
            .map(
              ([a, b], i) =>
                '<span class="target ' +
                (s.spot === i ? "here" : "") +
                '" style="left:' +
                a +
                "%;top:" +
                b +
                '%"></span>',
            )
            .join("") +
          '<button class="actor" aria-label="Move ' +
          actors[s.actor] +
          '" style="width:' +
          s.size * 0.177 +
          "%;left:" +
          x +
          "%;top:" +
          y +
          '%">' +
          picture(1) || character(actors[s.actor]) + "</button>";
      const actor = scene.querySelector(".actor");
      actor.onpointerdown = (e) => {
        e.preventDefault();
        const r = scene.getBoundingClientRect(),
          dx = spots[s.spot][0] - ((e.clientX - r.left) * 100) / r.width,
          dy = spots[s.spot][1] - ((e.clientY - r.top) * 100) / r.height;
        actor.setPointerCapture(e.pointerId);
        actor.classList.add("moving");
        let nearest = s.spot;
        actor.onpointermove = (ev) => {
          const a = ((ev.clientX - r.left) * 100) / r.width + dx,
            b = ((ev.clientY - r.top) * 100) / r.height + dy;
          actor.style.left = Math.max(8, Math.min(92, a)) + "%";
          actor.style.top = Math.max(35, Math.min(98, b)) + "%";
          const d = spots.map(([xx, yy]) => Math.hypot(xx - a, (yy - b) * 0.7));
          nearest = d.indexOf(Math.min(...d));
          scene
            .querySelectorAll(".target")
            .forEach((el, i) => el.classList.toggle("here", i === nearest));
        };
        actor.onpointerup = () => move(nearest);
        actor.onpointercancel = draw;
      };
      actor.onkeydown = (e) => {
        if (["Enter", " ", "ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          move((s.spot + (e.key === "ArrowLeft" ? 3 : 1)) % 4);
        }
      };
      positionSentence();
      scene.onclick = (e) => placeTarget(e, scene);
    } else if (page === 1) {
      const visual = picture(s.action + 1);
      scene.innerHTML =
        background(s) +
        (visual
          ? '<div class="cast">' + visual.repeat(s.n) + "</div>"
          : robots(s.n, s.action, s.color));
      const [who, verb, action] = magicParts();
      $("task").innerHTML =
        '<div class="sentence">' +
        btn(who, "setProp(\'n\'," + ((s.n % 3) + 1) + ")") +
        ' <span class="hl">' +
        esc(verb) +
        "</span> " +
        btn(action, "setProp(\'action\'," + ((s.action + 1) % 3) + ")") +
        '.</div><div class="actions">' +
        actionNames()
          .map((t, i) => btn(t, "setProp('action'," + i + ")", i === s.action))
          .join("") +
        "</div>";
      $("feedback").textContent = "Tap the subject or the action to change the scene.";
    } else transformView();
  }
  function positionSentence() {
    const s = state();
    $("task").innerHTML =
      '<div class="sentence">' +
      esc(sentence()) +
      '</div><div class="actions">' +
      positionNames()
        .map((v, i) => btn(v, "move(" + i + ")", s.spot === i))
        .join("") +
      "</div>";
    $("feedback").textContent = "Drag the object" + " to a dotted space or choose a position.";
  }
  function move(i) {
    const spots = state().points;
    state().spot = i;
    const a = $("scene").querySelector(".actor");
    a.onpointermove = null;
    a.classList.remove("moving");
    a.style.left = spots[i][0] + "%";
    a.style.top = spots[i][1] + "%";
    $("scene")
      .querySelectorAll(".target")
      .forEach((el, k) => el.classList.toggle("here", k === i));
    positionSentence();
    say();
  }
  function transformView() {
    const s = state(),
      w = words(),
      scene = $("scene");
    if (!sequence.length) sequence = expected();
    const old = {};
    scene
      .querySelectorAll("[data-word]")
      .forEach((el) => (old[el.dataset.word] = el.getBoundingClientRect()));
    scene.innerHTML =
      '<span class="tag">' +
      forms[s.form] +
      '</span><div id="tokens">' +
      sequence
        .map(
          (key, i) =>
            '<button class="' +
            key +
            (selected === i ? " ready" : "") +
            '" data-word="' +
            key +
            '" onclick="Activities.swap(' +
            i +
            ')">' +
            esc(w[key]) +
            "</button>",
        )
        .join("") +
      '<b style="font-size:32px">' +
      (s.form === 1 ? "?" : ".") +
      "</b></div><small>Tap two words to swap them, or drag one onto another.</small>";
    scene.querySelectorAll("[data-word]").forEach((el, i) => {
      const before = old[el.dataset.word],
        after = el.getBoundingClientRect();
      if (el.animate && !matchMedia("(prefers-reduced-motion:reduce)").matches)
        el.animate(
          [
            before
              ? {
                  transform:
                    "translate(" +
                    (before.left - after.left) +
                    "px," +
                    (before.top - after.top) +
                    "px)",
                }
              : { transform: "scale(.6)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 440, easing: "cubic-bezier(.17,.75,.18,1)" },
        );
      el.onpointerdown = (e) => {
        const x = e.clientX,
          y = e.clientY;
        el.setPointerCapture(e.pointerId);
        let dragged = false;
        el.onpointermove = (v) => {
          if (Math.hypot(v.clientX - x, v.clientY - y) < 7) return;
          dragged = true;
          el.style.cssText =
            "position:relative;z-index:3;transition:none;transform:translate(" +
            (v.clientX - x) +
            "px," +
            (v.clientY - y) +
            "px)";
        };
        el.onpointercancel = transformView;
        el.onpointerup = (v) => {
          el.onpointermove = null;
          if (!dragged) return;
          el.onclick = null;
          el.style.pointerEvents = "none";
          const target = document.elementFromPoint(v.clientX, v.clientY)?.closest("[data-word]");
          el.style.cssText = "";
          if (target) {
            selected = i;
            swap(sequence.indexOf(target.dataset.word));
          } else transformView();
        };
      };
    });
    $("task").innerHTML =
      '<div class="actions">' +
      forms.map((t, i) => btn(t, "setProp('form'," + i + ")", i === s.form)).join("") +
      '</div><div class="actions">' +
      btn("Shuffle", "shuffle()") +
      btn("Check answer", "check()", true) +
      btn("Show answer", "setProp(\'form\',Activities.state().form)") +
      "</div>";
    $("feedback").textContent = notice || "Choose a form to see how the sentence changes.";
  }
  function swap(i) {
    if (selected === -1) selected = i;
    else {
      [sequence[i], sequence[selected]] = [sequence[selected], sequence[i]];
      selected = -1;
    }
    notice = "";
    transformView();
  }
  function shuffle() {
    selected = -1;
    sequence = expected();
    sequence.push(sequence.shift());
    notice = "Your turn! Put the words in order.";
    transformView();
  }
  function check() {
    const ok =
      sequence.map((k) => words()[k]).join(" ") ===
      expected()
        .map((k) => words()[k])
        .join(" ");
    $("feedback").textContent = ok
      ? "✓ Great work! " + sentence()
      : custom()
        ? "Try again. Check the word order."
        : "Try again. Check the position of “" + words().aux + "”.";
    if (ok) say();
  }

  return {
    mount,
    editor,
    clean,
    make,
    state,
    setProp,
    move,
    swap,
    check,
    shuffle,
    say,
    stop,
    configure,
    aim,
    issue,
  };
})();
