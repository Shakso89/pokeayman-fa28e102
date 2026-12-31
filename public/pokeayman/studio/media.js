function linkOnly(value) {
  if (
    typeof value !== "string" ||
    !/^https:\/\/|^\/pokeayman\//i.test(value) ||
    value.length > 4096
  )
    return "";
  try {
    const u = new URL(value, location.origin);
    if (
      u.username ||
      u.password ||
      (/(^|\.)pixabay\.com$/i.test(u.hostname) && /^\/get\//i.test(u.pathname))
    )
      return "";
    return value.startsWith("/") ? value : u.href;
  } catch {
    return "";
  }
}
function needsReplacement(r) {
  return !!r.media || (!!r.url && !linkOnly(r.url));
}
function canSaveMedia() {
  if (!lesson.items.some((x) => x.rows.some(needsReplacement))) return true;
  msg("Replace embedded or temporary media first. Use Check media.");
  return false;
}
async function probeMedia(url, video) {
  if (PokeGiphy.idFor(url)) {
    try {
      url = await PokeGiphy.resolveForDisplay(url);
      if (url instanceof Blob) return true;
    } catch {
      return false;
    }
  }
  return new Promise((resolve) => {
    const el = document.createElement(video ? "video" : "img");
    const finish = (ok) => {
      clearTimeout(timeout);
      el.onload = el.onloadedmetadata = el.onerror = null;
      resolve(ok);
    };
    const timeout = setTimeout(() => finish(false), 12000);
    el.onerror = () => finish(false);
    el[video ? "onloadedmetadata" : "onload"] = () => finish(true);
    if (video) el.preload = "metadata";
    el.src = url;
  });
}
async function checkMedia() {
  const jobs = lesson.items
    .flatMap((x, i) => x.rows.map((r, j) => ({ r, i, j })))
    .filter(({ r }) => r.url || r.media);
  if (!jobs.length) return msg("No media to check.");
  modal("Check media", '<div id="audit" role="status"></div>');
  const report = $("audit"),
    queue = jobs.slice(),
    issues = [];
  let done = 0;
  report.textContent = "Checking links…";
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (queue.length && report.isConnected && $("modal").open) {
        const job = queue.shift(),
          r = job.r;
        if (needsReplacement(r)) issues.push({ ...job, reason: "Embedded or temporary" });
        else if (!(await probeMedia(r.url, r.video)))
          issues.push({ ...job, reason: "Could not load" });
        report.textContent = ++done + " / " + jobs.length + " checked";
      }
    }),
  );
  if (!issues.length) {
    report.textContent += " · All links loaded.";
    return;
  }
  issues
    .sort((a, b) => a.i - b.i || a.j - b.j)
    .forEach(({ i, j, reason }) => {
      const b = document.createElement("button");
      b.textContent = "Stage " + (i + 1) + " · " + (j + 1) + " — " + reason + " · Replace";
      b.onclick = () => {
        jump(i);
        openMedia(j, true);
      };
      report.append(b);
    });
}
function savedPictures(query) {
  const key = query.trim().toLowerCase();
  const links = wordList
    .filter((w) => w.word?.toLowerCase() === key && !w.video)
    .map((w) => w.image);
  try {
    links.unshift(parent.PERMANENT_VOCAB_WORDS?.[key], parent._healedQueryCache?.["w:" + key]);
  } catch {
    /* A standalone cross-origin preview has no shared dictionary. */
  }
  return [...new Set(links.map(linkOnly).filter(Boolean))];
}
function openMedia(index, repair = false) {
  const row = stage().rows[index];
  const query = row.keyword || stage().prompt || row.text || "";
  modal(
    "Choose media",
    `<section id="picker">
    <div class="tabs"><button data-mode="all">Images</button><button data-mode="gif">GIFs</button><button data-mode="sticker">Stickers</button><button data-mode="url">URL</button></div>
    <div class="gp" hidden>${PokeGiphy.mark} G-rated · ${PokeGiphy.setup}</div><form><input maxlength="100" aria-label="Media search"><button class="mint">Search</button></form>
    <small role="status"></small><div class="hits"></div><div class="choice"></div>
    <div class="buttons"><button id="prevPage">Previous</button><button id="nextPage">Next</button></div>
  </section>`,
  );
  const root = $("picker"),
    formEl = root.querySelector("form"),
    input = formEl.querySelector("input"),
    hits = root.querySelector(".hits"),
    note = root.querySelector("small"),
    choice = root.querySelector(".choice"),
    next = $("nextPage"),
    prev = $("prevPage");
  let mode,
    page = 1,
    term = query.slice(0, 100),
    version = 0;
  function clear() {
    version++;
    hits.replaceChildren();
    choice.replaceChildren();
    note.textContent = "";
    next.hidden = prev.hidden = true;
  }
  function choose(
    url,
    credit = "",
    source = "",
    keyword = "",
    ref = "",
    video = /\.(mp4|webm)(?:[?#]|$)/i.test(url),
  ) {
    const localName = window.pokeaymanImageCache?.filename(url);
    if (localName) {
      ref = window.pokeaymanImageCache.reference(url);
      url = "/pokeayman/lesson-media/" + localName;
    }
    url = linkOnly(url);
    if (!url) {
      note.textContent =
        "Use a direct HTTPS link. Embedded files and temporary Pixabay links cannot be saved.";
      return;
    }
    const current = ++version;
    choice.replaceChildren();
    note.textContent = "Loading preview…";
    const previewEl = document.createElement(video ? "video" : "img");
    if (video) previewEl.controls = true;
    const use = document.createElement("button");
    use.className = "gold";
    use.textContent = "Use media";
    use.disabled = true;
    const info = document.createElement(linkOnly(source) ? "a" : "span");
    if (linkOnly(source)) {
      info.href = source;
      info.target = "_blank";
      info.rel = "noopener noreferrer";
    }
    info.textContent = credit || new URL(url, location.origin).hostname;
    use.onclick = () => {
      if (version !== current || use.disabled) return;
      Object.assign(row, { url: ref || url, credit, source, keyword, video, media: null });
      $("modal").close();
      changed();
      form();
      preview();
    };
    choice.append(previewEl, info, use);
    previewEl[video ? "onloadedmetadata" : "onload"] = () => {
      if (version !== current) return;
      use.disabled = false;
      note.textContent = "Review before adding to class.";
    };
    previewEl.onerror = () => {
      if (version === current) {
        use.disabled = true;
        note.textContent = "Could not load this link. Try another.";
      }
    };
    previewEl.src = url;
  }
  async function search(p) {
    clear();
    const q = input.value.trim();
    if (mode === "url") return choose(q);
    if (!q) return;
    term = q;
    page = p;
    const current = version;
    note.textContent = "Searching…";
    function addHit(photo) {
      const url = linkOnly(photo.src.medium);
      if (!url) return;
      const b = document.createElement("button"),
        img = new Image();
      img.alt = photo.alt || q;
      img.onerror = () => {
        if (photo.ref) return;
        b.remove();
        if (!hits.children.length) note.textContent = "No previews loaded. Try another search.";
      };
      img.src = linkOnly(photo.src.tiny) || url;
      b.append(img);
      b.onclick = () => {
        hits.querySelectorAll("button").forEach((el) => el.classList.toggle("picked", el === b));
        choose(url, photo.photographer, linkOnly(photo.url), q, photo.ref);
      };
      hits.append(b);
    }
    const local = p === 1 && mode === "all" ? savedPictures(q) : [];
    for (const url of local) addHit({ src: { medium: url }, photographer: "Vocabulary", alt: q });
    try {
      const animated = mode === "gif" || mode === "sticker";
      let results;
      if (animated) results = await PokeGiphy.search(q, mode, p);
      else {
        const res = await fetch(
          "/api/public/pexels?" +
            new URLSearchParams({ query: q, image_type: mode, page: p, per_page: 8 }),
          { signal: AbortSignal.timeout(15000) },
        );
        if (!res.ok) throw Error();
        results = await res.json();
      }
      const { photos } = results;
      if (current !== version || !root.isConnected) return;
      for (const photo of photos) if (!local.includes(photo.src.medium)) addHit(photo);
      note.textContent = hits.children.length
        ? animated
          ? "Select a result to preview"
          : "Select an image to preview"
        : "No results. Try a different word.";
      prev.hidden = p === 1;
      next.hidden = animated ? !results.more : !photos.length || p >= 20;
    } catch (err) {
      if (current === version) {
        note.textContent =
          mode === "gif" || mode === "sticker"
            ? err.message
            : "Search unavailable. Retry or paste a direct link.";
        prev.hidden = p === 1;
      }
    }
  }
  formEl.onsubmit = (e) => {
    e.preventDefault();
    search(1);
  };
  prev.onclick = () => search(page - 1);
  next.onclick = () => search(page + 1);
  const tabs = root.querySelectorAll("[data-mode]");
  tabs.forEach(
    (tab) =>
      (tab.onclick = () => {
        if (mode && mode !== "url") term = input.value;
        mode = tab.dataset.mode;
        clear();
        tabs.forEach((b) => b.setAttribute("aria-pressed", String(b === tab)));
        const direct = mode === "url";
        const animated = mode === "gif" || mode === "sticker";
        root.querySelector(".gp").hidden = !animated;
        if (animated && PokeGiphy.local && !PokeGiphy.configured("grammar"))
          note.textContent = "Connect your Grammar key via Local keys to search.";
        input.maxLength = direct ? 4096 : 100;
        input.placeholder = direct ? "HTTPS image, GIF, MP4 or WebM link" : "Search by word";
        input.value = direct ? (PokeGiphy.idFor(row.url) ? "" : linkOnly(row.url)) : term;
        formEl.querySelector("button").textContent = direct ? "Preview" : "Search";
        input.focus();
        input.select();
      }),
  );
  input.oninput = clear;
  tabs[repair && (PokeGiphy.idFor(row.url) || /\.gif/i.test(row.url)) ? 1 : 0].click();
  if (repair) search(1);
}
