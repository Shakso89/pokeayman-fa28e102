(() => {
  const byId = (id) => document.getElementById(id);
  const path = (d) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    d +
    '"/></svg>';
  const add = byId("campus-add");
  const form = byId("add-school-form");
  function expand(show) {
    form.hidden = !show;
    add.setAttribute("aria-expanded", String(show));
    if (show) byId("new-school-name").focus();
    else add.focus();
  }
  add.onclick = () => expand(form.hidden);
  byId("campus-dismiss").onclick = () => expand(false);
  form.addEventListener("keydown", (e) => {
    if (e.key === "Escape") expand(false);
  });
  window.campusAdded = () => expand(false);

  window.renderSchoolsList = () => {
    const schools = getSchools();
    const list = byId("schools-list");

    list.classList.toggle("multi", schools.length > 1);
    const cards = schools.map((s) => {
      const name = s.school_name;
      const count = getClasses(name).length;
      const slot = document.createElement("article");
      slot.className = "slot";
      const b = document.createElement("button");
      b.type = "button";
      b.className = "school campus-open";
      b.innerHTML =
        '<span class="face"><span class="photo"><span>' +
        count +
        (count === 1 ? " class" : " classes") +
        '</span></span><strong></strong><span class="enter">Open school ' +
        path("M3 12h17m-7-7 7 7-7 7") +
        "</span></span>";
      b.querySelector("strong").textContent = name;
      const img = document.createElement("img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      showImage(img, s.school_cover);
      b.querySelector(".photo").prepend(img);
      b.onclick = () => navigateTo("classes", name);
      slot.append(b);
      if (canManageSchool(name)) {
        const edit = document.createElement("button");
        edit.className = "campus-edit pencil";
        edit.type = "button";
        edit.setAttribute("aria-label", "Edit " + name);
        edit.innerHTML = path("m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4");
        edit.onclick = () => openEditSchoolModal(s.__backendId, name);
        slot.append(edit);
      }
      return slot;
    });
    if (!cards.length) {
      const p = document.createElement("p");
      p.textContent =
        currentTeacher === "Ayman" ? "Add your first school to get started." : "No schools yet.";
      cards.push(p);
    }
    list.replaceChildren(...cards);
  };
  const habitat = "/pokeayman/assets/home-habitat.webp",
    cache = new Map();
  function showImage(img, url) {
    img.onerror = () => {
      img.onerror = null;
      img.src = habitat;
    };
    img.src = /^(https:\/\/|data:image\/webp;base64,)/i.test(url || "") ? url : habitat;
  }
  window.setupSchoolCover = (modal, school) => {
    const button = modal.querySelector("#es-cover"),
      thumb = button.querySelector("img");
    let selected = school.school_cover || habitat,
      mode,
      draft,
      job = 0;
    showImage(thumb, selected);
    const dialog = document.createElement("dialog");
    dialog.id = "school-cover-dialog";
    dialog.setAttribute("aria-labelledby", "sc-title");
    dialog.innerHTML = `<div class="row"><div><h2 id="sc-title">School image</h2><p id="sc-schoolName"></p></div><button id="sc-exit" aria-label="Close">✕</button></div>
<img id="sc-preview" alt="School cover preview" referrerpolicy="no-referrer">
<div class="row" id="sc-sources"><button>Pixabay</button><button>URL</button><button>Upload</button></div>
<form id="sc-lookup" class="row"><input id="sc-query" required aria-label="Search or image URL"><button id="sc-go">Search</button></form>
<input id="sc-upload" hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload school image">
<div id="sc-results"></div><p role="status" id="sc-status"></p>
<div class="row"><button id="sc-reset">Use default</button><button id="sc-cancel">Cancel</button><button id="sc-apply">Use image</button></div>
`;
    const $ = (id) => dialog.querySelector("#sc-" + id);
    function stop() {
      job++;
      $("apply").disabled = false;
    }
    function setMode(m) {
      stop();
      mode = m;
      $("upload").value = "";
      $("query").value = "";
      $("results").replaceChildren();
      [...$("sources").children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === m)));
      $("lookup").hidden = m === 2;
      $("upload").hidden = m !== 2;
      $("go").textContent = m ? "Preview" : "Search";
      $("query").maxLength = m ? 4096 : 100;
      $("query").placeholder = m ? "https://…" : "Search Pixabay photos";
      $("status").textContent = [
        "Try “campus” or “forest”.",
        "Paste a direct HTTPS image link.",
        "JPG, PNG or WebP · up to 15 MB",
      ][m];
    }
    function editCover() {
      if (!canManageSchool(school.school_name)) return;
      draft = selected;
      $("preview").src = draft;
      $("schoolName").textContent = school.school_name;
      setMode(0);
      document.body.append(dialog);
      dialog.showModal();
    }
    [...$("sources").children].forEach((b, i) => (b.onclick = () => setMode(i)));
    $("exit").onclick = $("cancel").onclick = () => dialog.close();
    dialog.onclose = () => {
      stop();
      dialog.remove();
    };
    $("reset").onclick = () => {
      stop();
      draft = habitat;
      $("preview").src = draft;
      $("status").textContent = "Default selected. Save to confirm.";
    };
    async function choose(value) {
      const id = ++job;
      $("apply").disabled = true;
      $("status").textContent = "Loading image…";
      let objectURL;
      try {
        const file = value instanceof File;
        if (file) {
          if (value.size > 15 * 1024 * 1024) throw Error("Choose an image no larger than 15 MB.");
          if (!["image/jpeg", "image/png", "image/webp"].includes(value.type))
            throw Error("Choose a JPG, PNG or WebP image.");
          objectURL = URL.createObjectURL(value);
        } else {
          let u;
          try {
            u = new URL(value);
          } catch {}
          if (!u || u.protocol !== "https:" || u.username || u.password)
            throw Error("Enter a valid HTTPS image URL.");
          value = u.href;
        }
        const img = new Image();
        img.referrerPolicy = "no-referrer";
        img.src = objectURL || value;
        await img.decode().catch(() => {
          throw Error("Image unavailable. Try another image.");
        });
        if (id !== job) return;
        if (file) {
          const canvas = document.createElement("canvas"),
            ratio = Math.min(1, 960 / Math.max(img.naturalWidth, img.naturalHeight));
          canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          value = canvas.toDataURL("image/webp", 0.82);
          if (value.length > 240000) value = canvas.toDataURL("image/webp", 0.55);
          if (value.length > 300000) throw Error("Image too detailed. Try a smaller image.");
        }
        draft = value;
        $("preview").src = draft;
        $("status").textContent = "Ready to use.";
      } catch (e) {
        if (id === job) $("status").textContent = e.message;
      } finally {
        if (objectURL) URL.revokeObjectURL(objectURL);
        if (id === job) $("apply").disabled = false;
      }
    }
    $("upload").onchange = (e) => {
      if (e.target.files[0]) choose(e.target.files[0]);
    };
    $("lookup").onsubmit = async (e) => {
      e.preventDefault();
      const q = $("query").value.trim();
      if (!q) return;
      if (mode === 1) return choose(q);
      stop();
      const id = job;
      $("results").replaceChildren();
      $("status").textContent = "Searching Pixabay…";
      try {
        let hits = cache.get(q);
        if (!hits) {
          const r = await fetch(
            "/api/public/pexels?image_type=photo&per_page=12&query=" + encodeURIComponent(q),
            { credentials: "omit", referrerPolicy: "no-referrer" },
          );
          if (!r.ok) throw Error();
          hits = (await r.json()).photos.filter((p) =>
            p.src.medium.startsWith("https://cdn.pixabay.com/"),
          );
          cache.set(q, hits);
        }
        if (id !== job) return;
        for (const p of hits) {
          const b = document.createElement("button"),
            img = new Image();
          img.alt = p.alt || q;
          img.referrerPolicy = "no-referrer";
          img.src = p.src.medium;
          img.onerror = () => {
            b.remove();
            if (id === job && !$("results").children.length)
              $("status").textContent = "No previews available.";
          };
          b.append(img);
          b.onclick = () => choose(img.src);
          $("results").append(b);
        }
        $("status").textContent = hits.length
          ? "Select a photo to preview it."
          : "No Pixabay photos found.";
      } catch {
        if (id === job) $("status").textContent = "Search unavailable. Please try again.";
      }
    };

    button.onclick = editCover;
    $("apply").onclick = () => {
      selected = draft;
      showImage(thumb, selected);
      dialog.close();
    };
    return () =>
      selected === (school.school_cover || habitat)
        ? {}
        : { school_cover: selected === habitat ? "" : selected };
  };
  window.setupCampusEditor = (modal) => {
    modal.classList.add("campus-editor");
    const form = modal.querySelector("form");
    const panels = [...form.querySelectorAll("[data-pane]")];
    const nav = document.createElement("div");
    nav.className = "campus-tabs";
    nav.setAttribute("role", "tablist");
    panels[0].parentNode.before(nav);
    function select(i) {
      panels.forEach((panel, j) => {
        panel.hidden = i !== j;
        nav.children[j].setAttribute("aria-selected", String(i === j));
        nav.children[j].tabIndex = i === j ? 0 : -1;
      });
      panels[0].parentNode.scrollTop = 0;
    }
    panels.forEach((panel, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = panel.dataset.pane;
      btn.setAttribute("role", "tab");
      btn.id = panel.id + "-tab";
      btn.setAttribute("aria-controls", panel.id);
      panel.setAttribute("aria-labelledby", btn.id);
      panel.setAttribute("role", "tabpanel");
      btn.onclick = () => select(i);
      btn.onkeydown = (e) => {
        if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
        e.preventDefault();
        const next = (i + (e.key === "ArrowLeft" ? -1 : 1) + panels.length) % panels.length;
        select(next);
        nav.children[next].focus();
      };
      nav.append(btn);
    });
    select(0);
    modal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") modal.querySelector("#ec-close-btn,#et-x").click();
    });
    queueMicrotask(() => {
      if (modal.isConnected) nav.firstElementChild.focus({ preventScroll: true });
    });
    form.addEventListener(
      "invalid",
      (e) => {
        const index = panels.indexOf(e.target.closest("[data-pane]"));
        if (index >= 0) select(index);
      },
      true,
    );
  };
})();
