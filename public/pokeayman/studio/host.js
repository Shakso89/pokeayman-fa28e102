(() => {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const norm = (v) =>
    String(v || "")
      .trim()
      .toLowerCase();
  const identity = () =>
    String(
      (typeof currentTeacherRecordId !== "undefined" && currentTeacherRecordId) ||
        (typeof currentTeacher !== "undefined" && currentTeacher) ||
        "",
    );
  const storageKey = () => "grammar-preview:" + identity();
  function localDecks() {
    if (!local || !identity() || (typeof currentRole !== "undefined" && currentRole === "student"))
      return [];
    try {
      return JSON.parse(localStorage.getItem(storageKey()) || "[]");
    } catch {
      return [];
    }
  }
  function refresh() {
    window.renderClassGrammarDecks?.();
    window.renderTeacherOwnedGrammarDecks?.();
  }
  async function removeLocal(id) {
    if (!localDecks().some((d) => d.id === id)) return false;
    if (await window.appConfirm("Remove this local lesson?", "Remove")) {
      localStorage.setItem(storageKey(), JSON.stringify(localDecks().filter((d) => d.id !== id)));
      refresh();
    }
    return true;
  }
  function words(school, cls) {
    if (!school || !cls || typeof allData === "undefined" || !Array.isArray(allData)) return [];
    const allowed = typeof getVocabLists === "function" ? getVocabLists(school, cls) || [] : [];
    const visibleIds = new Set(
      allowed.map((x) => x.vocab_list_id || x.__backendId).filter(Boolean),
    );
    const classMatch = (r) => norm(r.class_name || r.vocab_list_class) === norm(cls);
    const ownSchool = (r) => norm(r.school_name || r.vocab_list_school) === norm(school);
    return allData
      .filter(
        (r) =>
          r.type === "vocab_word" &&
          r.vocab_word &&
          ownSchool(r) &&
          (classMatch(r) || visibleIds.has(r.vocab_list_id)),
      )
      .map((r) => ({
        list: r.vocab_list_name || "Class words",
        word: r.vocab_word,
        sentence: r.vocab_sentence || "",
        image: r.vocab_image || "",
        video: r.vocab_media_type === "video",
      }));
  }
  function open({
    deck = null,
    name = "",
    school = "",
    cls = "",
    practice = false,
    ai = false,
    topic = "",
  } = {}) {
    if (document.querySelector("#studio-host")) return;
    const person = identity(),
      teacher = typeof currentTeacher === "string" ? currentTeacher : "";
    school = deck?.school_name || school || (typeof navSchool !== "undefined" ? navSchool : "");
    cls = deck?.class_name || cls || (typeof navClass !== "undefined" ? navClass : "");
    const canWrite = () =>
      person &&
      identity() === person &&
      (!school || !cls || typeof canManageClass !== "function" || canManageClass(school, cls)) &&
      !(typeof currentRole !== "undefined" && currentRole === "student");
    if (!practice && !canWrite()) {
      window.toast?.("Select a class you manage.");
      return;
    }
    const dialog = document.createElement("dialog"),
      frame = document.createElement("iframe");
    dialog.id = "studio-host";
    dialog.style.cssText =
      "border:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;background:#091326;margin:0;";
    frame.title = "Grammar Studio";
    frame.style.cssText = "width:100%;height:100%;display:block;border:none";
    dialog.append(frame);
    const close = () => {
      dialog.close();
      dialog.remove();
    };
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      frame.contentWindow?.requestStudioClose?.();
    });
    const env = {
      detach: () => {
        deck = null;
      },
      school,
      cls,
      practice,
      local,
      name,
      ai,
      topic,
      scope: person,
      bright: document.body.matches('.ts-bright,.light,[data-theme="light"]'),
      canAI: !practice && window.isGrammarAdmin?.(),
      getToken: () => window.parent.pokeaymanAuth?.getToken?.(),
      words: practice ? [] : words(school, cls),
      lesson: deck?.studio_lesson || null,
      close,
    };
    if (!practice)
      env.save = async (lesson) => {
        if (!canWrite() || !school || !cls) throw Error("Select a class you manage before saving.");
        const now = new Date().toISOString(),
          id = deck?.__backendId || deck?.id || "grammar-deck-" + crypto.randomUUID();
        const data = {
          ...(deck || {
            teacher_name: teacher,
            teacher_id: window.parent.pokeaymanAuth?.userId || (typeof verifiedTeacherIdentity === "function" ? verifiedTeacherIdentity() : ""),
            owner: teacher,
            created_by: teacher,
            created_at: now,
          }),
          __backendId: id,
          id,
          grammar_deck_id: id,
          type: "grammar_deck",
          grammar_deck_name: lesson.name,
          deck_name: lesson.name,
          school_name: school,
          class_name: cls,
          updated_at: now,
          studio_lesson: lesson,
          rules: lesson.items.map((x) => ({
            title: x.prompt || x.label,
            sentence: x.rows[0]?.text || x.verb?.base || x.prompt || x.label,
            image: x.rows[0]?.video ? "" : x.rows[0]?.url || "",
          })),
        };
        if (local) {
          data.studio_local = true;
          localStorage.setItem(
            storageKey(),
            JSON.stringify([data, ...localDecks().filter((d) => d.id !== id)]),
          );
        } else {
          const res = await window.saveOrUpdateGrammarDeck(data);
          if (!res?.isOk) throw Error("Save failed. Keep a local draft and try again.");
        }
        deck = data;
        refresh();
      };
    frame.addEventListener("load", () => {
      if (frame.contentWindow?.startGrammarStudio) frame.contentWindow.startGrammarStudio(env);
    });
    frame.src = "/pokeayman/studio/index.html?v=activities-1";
    document.body.append(dialog);
    dialog.showModal();
  }
  window.grammarStudio = { open, localDecks, removeLocal };
})();
