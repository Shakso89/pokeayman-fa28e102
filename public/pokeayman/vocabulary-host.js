// Classic script inside the class iframe. Keep app_records and game identity here.
(() => {
  const parentTypes = new Set(["vocab_list", "vocabulary_list"]);
  const wordTypes = new Set(["vocab_word", "word", "vocab_item", "vocabulary_word"]);
  const idOf = (r) =>
    normalizeVocabId(r.vocab_list_id ?? r.list_id ?? r.vocabulary_list_id ?? r.parent_list_id);
  const lower = (s) =>
    String(s || "")
      .trim()
      .toLowerCase();
  const wordOf = (r) => String(r.vocab_word ?? r.word ?? r.term ?? r.text ?? "").trim();
  const sentenceOf = (r) => r.vocab_sentence ?? r.sentence ?? "";
  const scope = () => JSON.stringify([verifiedTeacherIdentity(), navSchool, navClass]);
  const owner = (id) =>
    allData.find(
      (r) =>
        parentTypes.has(r.type) &&
        normalizeVocabListRecord(r)?.vocab_list_school === navSchool &&
        (idOf(r) || r.__backendId) === id,
    );
  function linked(row, id, parent) {
    if (!wordTypes.has(row.type)) return false;
    const school = row.vocab_list_school || row.school_name;
    const cls = row.vocab_list_class || row.class_name;
    if ((school && school !== parent.vocab_list_school) || (cls && cls !== parent.vocab_list_class))
      return false;
    if (idOf(row)) return idOf(row) === id;
    return (
      row.type === "vocab_word" &&
      lower(row.vocab_list_name) === lower(parent.vocab_list_name) &&
      (row.vocab_list_school || row.school_name) === parent.vocab_list_school &&
      (row.vocab_list_class || row.class_name) === parent.vocab_list_class
    );
  }
  function snapshot() {
    const school = navSchool,
      cls = navClass,
      key = scope();
    const canManage = canManageClass(school, cls);
    const cr = getClasses(school).find((c) => c.class_name === cls);
    const classId = cr?.__backendId || cr?.id || cr?.class_id || "";
    const records = new Map(allData.map((r) => [r.__backendId, r]));
    const lists = getVocabLists(school, cls).filter((l) => vocabListInClass(l, school, cls));
    // Legacy name-only children are included only for their home class.
    const orphans = allData.filter((r) => r.type === "vocab_word" && !idOf(r));
    const cards = lists.map((l) => {
      const id = l.vocab_list_id,
        parent = owner(id);
      const shared = l.vocab_list_class !== cls;
      const editable =
        !shared &&
        !!parent?.__backendId &&
        (canAccessAdmin() || isCurrentTeacherOwnedVocabList(parent) || (!shared && canManage));
      const seen = new Set();
      const words = [
        ...l.words,
        ...orphans.filter((r) => linked(r, id, l)).map((r) => normalizeVocabWordRecord(r, id, r)),
      ].flatMap((r) => {
        if (!r || !wordOf(r) || seen.has(lower(wordOf(r)))) return [];
        seen.add(lower(wordOf(r)));
        const source = records.get(r.__sourceBackendId || r.__backendId);
        const standalone = source && linked(source, id, l) && wordOf(source) === wordOf(r);
        return [
          {
            id: standalone ? source.__backendId : "embedded:" + lower(wordOf(r)),
            word: wordOf(r),
            s: sentenceOf(r),
            img: r.vocab_image || "",
            video: r.vocab_media_type === "video",
            locked: !standalone,
            removable: standalone && source.type === "vocab_word" && !!idOf(source),
          },
        ];
      });
      const ranks = new Map(
        (Array.isArray(parent?.studio_order) ? parent.studio_order : []).map((v, i) => [v, i]),
      );
      words.sort((a, b) => (ranks.get(a.id) ?? Infinity) - (ranks.get(b.id) ?? Infinity));
      return {
        id,
        name: l.vocab_list_name,
        cover: l.vocab_cover_image_url,
        shared,
        editable,
        linked: vocabSharedClasses(l).length > 0,
        game: isVocabListGameActive(l, school, cls, classId),
        words,
      };
    });
    function guard() {
      if (currentRole !== "teacher" || scope() !== key)
        throw Error("Class changed. Reopen Vocabulary.");
    }
    function current(d) {
      guard();
      const card = cards.find((l) => l.id === d.id);
      const p = owner(d.id);
      if (!card || !p || !vocabListInClass(normalizeVocabListRecord(p), school, cls))
        throw Error("List unavailable. Reopen Vocabulary.");
      return card;
    }
    async function write(d, original) {
      guard();
      const before = current(d),
        parent = owner(d.id),
        name = d.name.trim();
      if (!before.editable || !original || original.id !== d.id)
        throw Error("Editing unavailable.");
      const source = normalizeVocabListRecord(parent);
      if (!(
        canAccessAdmin() ||
        isCurrentTeacherOwnedVocabList(parent) ||
        (!before.shared && canManageClass(school, cls))
      ))
        throw Error("Access changed.");
      if (source.vocab_list_name !== original.name)
        throw Error("This list changed. Reopen it before editing.");
      const rename = name !== original.name;
      if (
        rename &&
        (isVocabListGameActive(source, school, cls, classId) ||
          before.game ||
          before.shared ||
          vocabSharedClasses(parent).length)
      )
        throw Error("Keep the name of a shared or game list to preserve its links.");
      if (!name || (rename && cards.some((c) => c.id !== d.id && lower(c.name) === lower(name))))
        throw Error("Choose a unique list name.");
      const old = new Map(original.words.map((w) => [w.id, w]));
      const rows = new Map(
        allData.filter((r) => linked(r, d.id, source)).map((r) => [r.__backendId, r]),
      );
      const names = new Set(),
        changes = new Map();
      for (const w of d.words) {
        const word = w.word.trim(),
          s = (w.s || "").trim(),
          prev = old.get(w.id);
        if (!word || names.has(lower(word))) throw Error("Use a different word in each row.");
        names.add(lower(word));
        if (prev && word === prev.word && s === prev.s && w.img === prev.img) continue;
        const r = rows.get(w.id);
        if (
          prev &&
          (prev.locked ||
            !r ||
            wordOf(r) !== prev.word ||
            sentenceOf(r) !== prev.s ||
            (normalizeVocabWordRecord(r, d.id, r)?.vocab_image || "") !== prev.img)
        )
          throw Error("Word changed or stored inside a legacy list. Reopen or duplicate the list.");
        if (!prev && allData.some((x) => x.__backendId === w.id))
          throw Error("Word already saved. Reopen this list.");
        const row = prev
          ? { ...r }
          : {
              __backendId: w.id,
              type: "vocab_word",
              word_id: w.id,
              vocab_word_id: w.id,
              vocab_list_id: d.id,
              list_id: d.id,
              vocabulary_list_id: d.id,
              vocab_list_name: name,
              school_name: source.vocab_list_school,
              class_name: source.vocab_list_class,
              vocab_list_school: source.vocab_list_school,
              vocab_list_class: source.vocab_list_class,
              created_at: new Date().toISOString(),
              teacher_name: currentTeacher,
              owner: currentTeacher,
            };
        row.vocab_word = word;
        row.vocab_sentence = s;
        if (!prev || prev.img !== w.img) {
          const ref = window.pokeaymanImageCache?.reference(w.img || "") || w.img || "";
          if (ref && !window.validWordImage(ref)) throw Error("Select a valid image or GIF.");
          row.vocab_image = row.image_url = row.image = ref;
          row.vocab_media_type = w.img ? (w.video ? "video" : "image") : "";
          row.vocab_media_policy = "sentence-reviewed-v1";
        }
        changes.set(w.id, row);
      }
      if (rename)
        for (const [k, r] of rows)
          changes.set(k, { ...(changes.get(k) || r), vocab_list_name: name });
      const order = d.words.map((w) => w.id);
      if (rename || order.join("|") !== original.words.map((w) => w.id).join("|"))
        changes.set(parent.__backendId, { ...parent, vocab_list_name: name, studio_order: order });
      if (!changes.size) return;
      // The SDK's batch method upserts by storage UUID in one PostgREST request.
      const result = await window.dataSdk.createMany([...changes.values()], { notify: true });
      if (!result?.isOk) throw Error("Could not save. Your draft is still open.");
      guard();
      renderVocabLists();
      renderTeacherOwnedVocabLists();
      renderGamesList();
    }
    return {
      key,
      lists: cards,
      canManage,
      cls,
      write,
      win: window,
      create: async (name, button) => {
        guard();
        const ok = await createVocabListForClass({
          listName: name,
          school,
          className: cls,
          button,
        });
        guard();
        if (ok)
          return snapshot().lists.find(
            (c) => lower(c.name) === lower(name.replace(/\s+/g, " ")) && !c.shared,
          );
      },
      removeWord: async (d, w) => {
        if (!current(d).editable || !w.removable) return false;
        return deleteVocabWord(w.id, d.id);
      },
      action: (op, d, button) => {
        const c = current(d);
        if (op === "game" && canManage) return handleToggleGameAccess(classId, c.id, c.name);
        if (op === "remove" && canManage)
          return c.shared
            ? unshareVocabListFromClass(c.id, c.name, button)
            : removeVocabListFromClass(c.id, c.name, button);
        if (!c.editable) return;
        if (op === "cover") openVocabCoverPicker(c.id, c.name);
        if (op === "share") openVocabSharePopupFor(c.id, c.name);
        if (op === "merge") openMergeVocabLists(c.id, c.name);
        if (op === "advanced") openVocabListEditor(c.id, c.name);
      },
      async searchMedia(query, type = "photo", page = 1, signal) {
        guard();
        const params = new URLSearchParams({
          query: query.trim().replace(/\s+/g, " "),
          per_page: "20",
          page: String(page),
        });
        if (type !== "all") params.set("image_type", type);
        // Shared picker adapter routes stills to Pixabay first and animated results to GIPHY.
        const response = await window.pexelsFetch("/api/public/pexels?" + params, { signal });
        if (!response.ok) throw Error("Media search unavailable.");
        const data = await response.json();
        guard();
        const items = (data.photos || []).flatMap((p) => {
          const ref = p.ref || p.src?.large || p.src?.original || p.src?.medium;
          if (!ref || !p.src?.medium) return [];
          return [{ ref, preview: p.src.medium, credit: p.photographer || p.alt || query }];
        });
        return { items, more: items.length > 0 && (data.more ?? true) };
      },
      generate: () => {
        guard();
        document.getElementById("generate-vocab-list-btn").click();
      },
      async sentence(word, avoid) {
        guard();
        const r = await fetch("/api/vocabulary-sentence", {
          method: "POST",
          headers: await window.pokeaymanAiHeaders(),
          body: JSON.stringify({ word, avoid }),
        });
        if (!r.ok) throw Error("Sentence unavailable. Try again later.");
        return (await r.json()).sentence;
      },
      speak: (text) => window.readNaturalVocabulary(text),
      stop: () => window.stopNaturalVocabulary?.(),
    };
  }
  window.refreshVocabularyStudio = () => {
    const node = document.getElementById("vocabulary-studio");
    if (
      !node ||
      currentRole !== "teacher" ||
      !navSchool ||
      !navClass ||
      !window.parent.mountClassVocabulary
    )
      return;
    const host = snapshot();
    window.parent.mountClassVocabulary(node, host);
  };
})();
