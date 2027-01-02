function loadScene(l) {
  let a = 0,
    n = 1,
    s = 1,
    chunks,
    solution,
    answer;
  const banks = [
    ["Ducks", "Frogs"],
    ["Jumping", "Waving", "Dancing"],
    ["On", "Under", "Next to"],
  ];
  const pond = `<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#84d8ff"/><stop offset="1" stop-color="#fff4cd"/></linearGradient>
<linearGradient id="lake" x2="0" y2="1"><stop stop-color="#73dedb"/><stop offset="1" stop-color="#239ac2"/></linearGradient>
<g id="duck" stroke="#7b411b" stroke-width="4" stroke-linejoin="round"><path fill="#ffcd39" d="M-18-56Q-48-57-70-74Q-70-5-6-5Q65-4 42-61Z"/><circle cx="22" cy="-82" r="39" fill="#ffdb48"/><path fill="#ff9432" d="M48-82Q68-81 78-74Q70-65 48-68Z"/><circle fill="#232037" stroke="none" cx="32" cy="-91" r="6"/><circle fill="white" stroke="none" cx="34" cy="-93" r="2"/><ellipse cx="15" cy="-76" rx="9" ry="5" fill="#ff9853" stroke="none"/><path d="M-48-45Q-14-60 2-35Q-25-9-48-45" fill="#ffea81" stroke="#ec9f29"/></g>
<g id="frog" stroke="#13524a" stroke-width="4"><ellipse rx="82" ry="13" cy="-5" fill="#298e6d"/><ellipse rx="46" ry="43" cy="-48" fill="#92de65"/><ellipse rx="29" ry="28" cy="-39" fill="#e0ffac" stroke="none"/><rect x="-57" y="-98" width="114" height="62" rx="31" fill="#91e06c"/><path d="M-19-62Q0-44 19-62" fill="none" stroke-linecap="round"/>
<g transform="translate(-31 -94)"><circle r="21" fill="white"/><circle r="10" fill="#152335" stroke="none"/><circle cx="3" cy="-3" r="3" fill="white" stroke="none"/><ellipse cy="76" rx="22" ry="11" fill="#70c95b"/></g><g transform="translate(31 -94)"><circle r="21" fill="white"/><circle r="10" fill="#152335" stroke="none"/><circle cx="3" cy="-3" r="3" fill="white" stroke="none"/><ellipse cy="76" rx="22" ry="11" fill="#70c95b"/></g></g>
<g id="reed"><path d="M0 0Q0-55-16-85M0 0Q22-48 23-64" stroke="#2d8469" stroke-width="7"/><path d="M-16-85l-6-20M23-64l5-22" stroke="#b06539" stroke-width="14" stroke-linecap="round"/></g></defs>
<rect width="760" height="280" fill="url(#sky)"/><circle cx="600" cy="59" r="38" fill="#fff3ac"/><path fill="white" opacity=".85" d="M70 65q0-23 28-19q22-50 60-8q32-2 35 27Z M380 40q4-17 18-13q21-30 43 0q20 0 22 13Z"/>
<path fill="#53b799" d="M0 83Q80 35 210 104Q280 54 410 112Q560 34 670 85Q730 45 760 57V160H0Z"/><path fill="#aada6b" d="M0 95Q140 124 300 112T760 95V180H0Z"/><path fill="url(#lake)" d="M0 136Q380 108 760 136V280H0Z"/><path d="M70 156h60m200-16h48m220 25h70M96 244h100m208 10h71m140-20h68" stroke="#ffffff77" stroke-width="5" stroke-linecap="round"/><use href="#reed" x="22" y="265"/><use href="#reed" x="727" y="276"/>`;
  function robot(color) {
    return `<ellipse rx="52" ry="9" fill="#22134f77"/><g class="${a === 0 ? "jump" : a === 2 ? "dance" : ""}" stroke="#161b48" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
<path d="M-18-32V-6H-31M18-32V-6H31" stroke-width="13" fill="none"/>
<path d="M-29-64L-54 ${a === 2 ? -99 : -38}" stroke-width="14"/><circle cx="-54" cy="${a === 2 ? -99 : -38}" r="12" fill="${color}"/>
<g class="${a === 1 ? "wave" : ""}"><path d="M30-64L54 ${a === 0 ? -38 : -100}" stroke-width="14"/><circle cx="54" cy="${a === 0 ? -38 : -100}" r="12" fill="${color}"/></g>
<rect x="-34" y="-81" width="68" height="56" rx="18" fill="${color}"/><path d="M-11-47H11" stroke="#fff" stroke-width="8"/>
<path d="M0-128V-150"/><circle cy="-152" r="8" fill="#ffe58c"/><rect x="-50" y="-135" width="100" height="68" rx="24" fill="${color}"/><rect x="-40" y="-124" width="80" height="46" rx="17" fill="#142446"/>
<path d="M-19-106v8m38-8v8M-6-94q6 7 12 0" stroke="#9affef" fill="none"/></g>`;
  }
  const club = `<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#342866"/><stop offset="1" stop-color="#9256ce"/></linearGradient></defs><rect width="760" height="280" fill="url(#bg)"/><path d="M0 200H760V280H0" fill="#30255a"/><path d="M0 200H760M0 240H760M160 200L80 280M600 200L680 280M380 200V280" stroke="#785ea9" stroke-width="3"/><path d="M85 0L0 230H350L125 0M655 0L420 230H760L695 0" fill="#ead6ff26"/>${[24, 55, 86, 674, 705, 736].map((x, i) => '<rect x="' + (x - 8) + '" y="' + [92, 54, 115, 115, 54, 92][i] + '" width="16" height="170" rx="8" fill="#81efec" opacity=".35"/>').join("")}<path d="M165 65h30m-15-15v30M560 120h24m-12-12v24M470 35h16m-8-8v16" stroke="#ffe7ab" stroke-width="5" stroke-linecap="round"/>`;
  const room = `<rect width="760" height="280" fill="#ffe4b6"/><rect y="205" width="760" height="75" fill="#de9165"/><path d="M0 201H760" stroke="#efbb86" stroke-width="12"/><rect x="54" y="24" width="142" height="120" rx="10" fill="#92dfe6" stroke="#fff8e8" stroke-width="10"/><circle cx="90" cy="61" r="19" fill="#fff1a7"/><path d="M125 24V144M54 84H196" stroke="#fff9e5" stroke-width="7"/><ellipse cx="404" cy="247" rx="264" ry="27" fill="#e96658"/><ellipse cx="404" cy="247" rx="232" ry="20" stroke="#ffbd85" stroke-width="3" fill="none"/><path d="M683 174Q620 90 630 64Q701 85 683 174Q680 60 725 42Q745 117 683 174" fill="#338a70"/><path d="M649 154H718L710 221H657Z" fill="#327385"/><rect x="642" y="149" width="83" height="18" rx="6" fill="#5ab8b0"/>
<g stroke="#733d37" stroke-width="4" fill="#a85a3d"><path d="M300 133h24v108h-24ZM460 133h24v108h-24Z"/><rect x="272" y="110" width="240" height="28" rx="8" fill="#bc673d"/><rect x="270" y="106" width="244" height="15" rx="7" fill="#faad58"/></g>`;
  const cat = `<ellipse rx="56" ry="6" fill="#60382f40"/><g fill="#fa9444" stroke="#642e2b" stroke-linejoin="round" stroke-width="4"><path d="M18-6Q75 4 54-36" fill="none" stroke-width="14"/><path d="M18-6Q75 4 54-36" fill="none" stroke="#ff9945" stroke-width="7"/><ellipse cy="-29" rx="28" ry="28"/><ellipse cy="-22" rx="15" ry="17" fill="#fff4d3" stroke="none"/><path d="M-33-66L-31-94L-12-80Q0-85 12-80L31-94L33-66Q46-33 0-33Q-46-33-33-66Z"/><path d="M-15-62v4M15-62v4M-6-49Q0-44 6-49" stroke-linecap="round" fill="none"/><path d="M-6-56H6L0-50Z" fill="#602a2a" stroke="none"/><path d="M-27-50L-46-53M27-50L46-53M-27-46L-45-40M27-46L45-40" stroke-width="2"/><ellipse cx="-15" cy="-6" rx="12" ry="6" fill="#fff4d3"/><ellipse cx="15" cy="-6" rx="12" ry="6" fill="#fff4d3"/></g>`;
  let pos = [
      [392, 107],
      [392, 245],
      [574, 245],
      [211, 245],
    ],
    side = 2;
  function draw() {
    let x = l === 0 ? pond : l === 1 ? club : room;
    if (l === 2) {
      let k = a === 2 ? side : a;
      if (s === 1)
        x += pos
          .map(
            ([x, y]) =>
              `<ellipse cx="${x}" cy="${y - 6}" rx="54" ry="10" fill="#fff8" stroke="#20566b" stroke-dasharray="5 4" stroke-width="3"/>`,
          )
          .join("");
      x += '<g id="kitty" transform="translate(' + pos[k].join(" ") + ')">' + cat + "</g>";
    } else
      for (let i = 0; i < n; i++)
        x += `<g transform="translate(${380 + (i - (n - 1) / 2) * 190} ${l ? 244 : 217})">${l ? robot(["#ffbf36", "#6ce7d7", "#ff8b99"][i]) : '<g class="float"><ellipse rx="80" ry="9" fill="#24587a55"/><use href="#' + (a ? "frog" : "duck") + '"/></g>'}</g>`;
    $("canvas").innerHTML = x;
    $("canvas").classList.toggle("drag", l === 2 && s === 1);
  }
  function describe() {
    let one = n === 1,
      verb = one ? "is" : "are",
      animal = a ? "frog" : "duck";
    chunks =
      l === 0
        ? ["There", verb, one ? "a " + animal : (n === 2 ? "two " : "three ") + animal + "s"]
        : l === 1
          ? [one ? "The robot" : "The robots", verb, banks[1][a].toLowerCase()]
          : ["The cat", "is", banks[2][a].toLowerCase(), "the table"];
    answer = chunks.join(" ") + ".";
  }
  let svg = $("canvas"),
    pointer = null;
  function point(e) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  }
  svg.onpointerdown = (e) => {
    if (l !== 2 || s !== 1) return;
    pointer = e.pointerId;
    svg.setPointerCapture(pointer);
  };
  svg.onpointermove = (e) => {
    if (pointer !== e.pointerId) return;
    let p = point(e);
    $("kitty").setAttribute(
      "transform",
      "translate(" +
        Math.max(55, Math.min(700, p.x)) +
        " " +
        Math.max(98, Math.min(269, p.y + 42)) +
        ")",
    );
  };
  svg.onpointerup = (e) => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    let p = point(e);
    let dist = pos.map(([x, y]) => Math.hypot(p.x - x, p.y + 42 - y));
    let k = dist.indexOf(Math.min(...dist));
    a = Math.min(k, 2);
    side = k;
    update();
  };
  svg.onpointercancel = () => {
    pointer = null;
    draw();
  };
  function update() {
    draw();
    describe();
    const key = [l, a, n].join("-");
    $("words").textContent = stage().captions?.[key] || answer;
    const caption = $("scene-caption");
    if (caption && !live) {
      caption.dataset.key = key;
      caption.value = stage().captions?.[key] || "";
      caption.placeholder = answer;
    }
    const panel = $("changes");
    panel.replaceChildren();
    function option(label, active, run) {
      const b = document.createElement("button");
      b.textContent = label;
      b.className = active ? "active" : "";
      b.onclick = () => {
        run();
        update();
      };
      panel.append(b);
    }
    if (l !== 2) [1, 2, 3].forEach((i) => option(i, n === i, () => (n = i)));
    banks[l].forEach((label, i) =>
      option(label, a === i, () => {
        a = i;
        side = 2;
      }),
    );
  }
  update();
}

// Row zero holds the shared picture. Rows 1–8 are independent choices.
function sceneMeta(r, i) {
  const coord = (v, fallback) => (Number.isFinite(v) ? Math.min(96, Math.max(4, v)) : fallback);
  return {
    label: typeof r?.label === "string" ? r.label.slice(0, 48) : "",
    left: coord(r?.left, 20 + ((i - 1) % 4) * 20),
    top: coord(r?.top, i > 4 ? 70 : 35),
  };
}
function sceneRow(i, label = "", text = "") {
  return { ...sceneMeta(null, i), label, text, media: null };
}
function changeScene(i) {
  const x = stage();
  if(i>=4&&!x.activity)x.activity=Activities.clean(i-4);
  x.scene = i;
  if (i === 3 && x.rows.length < 3) x.rows = [sceneRow(0), sceneRow(1), sceneRow(2)];
  reset();
  changed();
  form();
  preview();
}
function editCaption(input) {
  const x = stage();
  x.captions ??= {};
  x.captions[input.dataset.key] = input.value.trim() ? input.value : "";
  $("words").textContent = input.value.trim() || input.placeholder;
  changed();
}
function sceneForm(x, html) {
  if(x.scene>=4){$("form").innerHTML=html+Activities.editor(x)+field("Teacher note · private","note",x.note,"",true);return;}
  html +=
    '<label>Scene</label><div class="scene-modes">' +
    sceneTitles.slice(0,4)
      .map((name, i) => btn(name, "changeScene(" + i + ")", i === x.scene ? "active" : ""))
      .join("") +
    "</div>";
  if (x.scene !== 3) {
    html +=
      '<label for="scene-caption">Sentence for this action</label><textarea id="scene-caption" maxlength="500" oninput="editCaption(this)"></textarea><small>Choose an action in the preview to edit its sentence. Leave blank for the original.</small>';
  } else {
    const i = variant + 1,
      r = x.rows[i];
    const mediaButtons = (k) =>
      btn(x.rows[k].url ? "Replace media" : "+ Media", "openMedia(" + k + ")", "mint") +
      (x.rows[k].url ? btn("Clear", "clearMedia(" + k + ")") : "");
    html +=
      '<label>Interaction</label><div class="buttons">' +
      btn("Picture cards", "sceneSetting('pins',false)", !x.pins ? "active" : "") +
      btn("Hotspots", "sceneSetting('pins',true)", x.pins ? "active" : "") +
      "</div>";
    if (x.pins)
      html +=
        '<label>Shared picture</label><div class="buttons">' +
        mediaButtons(0) +
        "</div><small>Select a number below, then click the picture to position it.</small>";
    html +=
      "<label>Choices · " +
      (x.rows.length - 1) +
      '/8</label><div class="buttons">' +
      x.rows
        .slice(1)
        .map((_, k) => btn(k + 1, "selectChoice(" + k + ")", k === variant ? "active" : ""))
        .join("") +
      btn("+", "addChoice()", "mint", x.rows.length >= 9) +
      "</div>";
    html +=
      '<label for="choice-label">Button ' +
      i +
      '</label><input id="choice-label" maxlength="48" value="' +
      esc(r.label) +
      '" placeholder="e.g. They" oninput="stage().rows[' +
      i +
      '].label=this.value;changed();preview()">';
    html += field("Sentence", "rows[" + i + "].text", r.text, "e.g. They are friends.", true);
    if (!x.pins) html += '<div class="buttons">' + mediaButtons(i) + "</div>";
    html +=
      '<div class="buttons">' +
      btn("←", "orderChoice(-1)", "", i === 1) +
      btn("→", "orderChoice(1)", "", i === x.rows.length - 1) +
      btn("Remove choice", "deleteChoice()", "", x.rows.length <= 3) +
      "</div>";
    html +=
      '<label><input type="checkbox" style="width:auto" onchange="sceneSetting(\'guess\',this.checked)" ' +
      (x.guess ? "checked" : "") +
      "> Hide sentence until reveal</label>";
  }
  $("form").innerHTML = html + field("Teacher note · private", "note", x.note, "", true);
}
function sceneSetting(k, v) {
  stage()[k] = v;
  changed();
  selectChoice(variant);
}
function selectChoice(i) {
  variant = i;
  reveal = false;
  if (!live) form();
  preview();
}
function addChoice() {
  const rows = stage().rows;
  if (rows.length >= 9) return;
  rows.push(sceneRow(rows.length));
  changed();
  selectChoice(rows.length - 2);
}
function orderChoice(d) {
  const rows = stage().rows,
    i = variant + 1;
  if (i + d < 1 || i + d >= rows.length) return;
  [rows[i], rows[i + d]] = [rows[i + d], rows[i]];
  changed();
  selectChoice(variant + d);
}
async function deleteChoice() {
  const x = stage(),
    i = variant;
  if (
    x.rows.length <= 3 ||
    !(await window.appConfirm("Remove this choice and its media?", "Remove")) ||
    stage() !== x
  )
    return;
  x.rows.splice(i + 1, 1);
  changed();
  selectChoice(Math.max(0, i - 1));
}
function placePin(event) {
  if (live || event.target.tagName !== "IMG") return;
  const rect = event.target.getBoundingClientRect(),
    r = stage().rows[variant + 1];
  Object.assign(
    r,
    sceneMeta(
      {
        ...r,
        left: (100 * (event.clientX - rect.left)) / rect.width,
        top: (100 * (event.clientY - rect.top)) / rect.height,
      },
      variant + 1,
    ),
  );
  changed();
  preview();
}
function customScene(x) {
  const choices = x.rows.slice(1),
    current = choices[variant],
    picture = x.pins ? x.rows[0] : current;
  let html = '<div class="scene-custom">';
  if (x.pins && picture.url) {
    html +=
      '<div class="scene-map" onclick="placePin(event)"><img alt="Interactive picture" src="' +
      esc(mediaURL(picture.url)) +
      '">' +
      choices
        .map(
          (r, i) =>
            '<button aria-label="Point ' +
            (i + 1) +
            '" class="pin ' +
            (i === variant ? "active" : "") +
            '" style="left:' +
            r.left +
            "%;top:" +
            r.top +
            '%" onclick="selectChoice(' +
            i +
            ')">' +
            (i + 1) +
            "</button>",
        )
        .join("") +
      "</div>";
  } else html += media(picture);
  const hidden = x.guess && !reveal;
  html +=
    '<div class="big" aria-live="polite">' +
    (hidden ? "…" : esc(current.text || "Write a sentence")) +
    '</div><div class="buttons">';
  html += choices
    .map((r, i) =>
      btn(
        (x.pins ? i + 1 + " · " : "") + (r.label || "Choice " + (i + 1)),
        "selectChoice(" + i + ")",
        i === variant ? "active" : "",
      ),
    )
    .join("");
  if (x.guess) html += btn(hidden ? "Reveal" : "Hide", "reveal=!reveal;preview()", "gold");
  return html + "</div></div>";
}
function sceneIssue(x) {
  if(x.scene>=4)return Activities.issue(x);
  if (x.scene !== 3) return "";
  if (x.pins && (!x.rows[0].url || x.rows[0].video))
    return "Choose a shared image for the hotspots.";
  const rows = x.rows.slice(1);
  if (rows.length < 2 || rows.some((r) => !r.label?.trim() || !r.text.trim()))
    return "Give each choice a button label and a sentence.";
  if (new Set(rows.map((r) => r.label.trim().toLowerCase())).size !== rows.length)
    return "Use different labels for each choice.";
  return "";
}
