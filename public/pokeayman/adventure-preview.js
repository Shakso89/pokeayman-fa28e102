// Existing class identity and vocabulary, projected into the isolated Adventure view.
(() => {
  if (!window.parent.openAdventurePreview) return;
  const local = location.origin === "http://127.0.0.1:4387";
  const adminTab = document.querySelector('[data-controls-subtab="challenges"]');
  adminTab.hidden = false;
  const picker = document.createElement("select");
  picker.setAttribute("aria-label", "Adventure class");
  adminTab.addEventListener("click", () => {
    picker.replaceChildren();
    for (const school of getSchools())
      for (const cls of getClasses(school.school_name)) {
        picker.add(
          new Option(
            school.school_name + " · " + cls.class_name,
            JSON.stringify([school.school_name, cls.class_name]),
          ),
        );
      }
  });
  function launch(role, page = 0) {
    if (document.querySelector("dialog[data-learning]")) return;
    if (role === 0 && !canAccessAdmin()) return;
    if (role === 1 && !canManageClass(navSchool, navClass)) return;
    const me = role === 2 && currentRole === "student" && getCurrentStudentRecord();
    if (role === 2 && !me) return;
    const [school, cls] =
      role === 0
        ? JSON.parse(picker.value || "[]")
        : me
          ? [currentStudentSchool || me.school_name, currentStudentClass || me.class_name]
          : [navSchool, navClass];
    if (!school || !cls) return alert("Choose a class first.");
    const clsRecord = getClasses(school).find((item) => item.class_name === cls);
    const classId =
      (me && typeof currentStudentClassId !== "undefined" && currentStudentClassId) ||
      clsRecord?.class_id ||
      clsRecord?.__backendId ||
      clsRecord?.id;
    const roster = me ? [me] : getStudents(school, cls);
    const names = Object.create(null),
      wallets = Object.create(null),
      collection = Object.create(null);
    for (const row of roster) {
      const id =
        (me && typeof currentStudentRecordId !== "undefined" && currentStudentRecordId) ||
        canonicalStudentKey(row);
      if (!id) continue;
      names[id] = row.student_name;
      wallets[id] = Number(row.coins) || 0;
      collection[id] = me ? getOwnedPokemonForStudent(row).map((p) => p.pokemon_name) : [];
    }
    const ids = Object.keys(names);
    if (!ids.length) return alert("Add a student first.");
    const classLists = getVocabLists(school, cls);
    const lists = classLists
      .filter((l) => isVocabListGameActive(l, school, cls, classId))
      .sort((a, b) => String(a.vocab_list_id).localeCompare(String(b.vocab_list_id)));
    const unique = new Map();
    for (const list of lists)
      for (const row of list.words || []) {
        const word = String(row.vocab_word || "").trim();
        if (!word || !row.vocab_image || row.vocab_media_type === "video") continue;
        unique.set(word.toLowerCase(), {
          vocab_word: word,
          vocab_image: row.vocab_image,
          vocab_sentence: row.vocab_sentence,
        });
      }
    const words = [...unique.values()].sort((a, b) =>
      a.vocab_word.localeCompare(b.vocab_word, "en"),
    );
    const quizzes =
      role !== 1
        ? []
        : getQuizzes().filter(
            (q) => q.quiz_class === cls && q.school_name === school && !isQuickAnswerAwardRecord(q),
          );
    const decks = role === 1 ? window.getAllGrammarDecks?.(school, cls) || [] : [];
    const legacy = () => {
      if (role === 1) document.querySelector('.quiz-sub-tab[data-subtab="quizzes"]')?.click();
      else if (role === 2) {
        document
          .querySelectorAll(".student-dashboard-content")
          .forEach((el) => el.classList.toggle("hidden", el.id !== "student-tab-quizzes"));
        renderQuizzes();
      }
    };
    window.parent.openAdventurePreview(window, {
      classId,
      sandbox: local,
      getPin: () => (role === 2 && currentRole === "student" ? currentStudentPin : null),
      getToken: () => window.parent.pokeaymanAuth?.getToken?.(),
      key: "adventure-class-v5:" + JSON.stringify(classId ? [classId] : [school, cls]),
      roster: { [cls]: ids },
      initialRole: role,
      initialPage: page,
      legacy: role ? legacy : undefined,
      lists: role === 1 ? classLists : [],
      decks,
      quizzes,
      refreshBalances: () => {
        void window.dataSdk?.refresh?.();
      },
      credits: 200,
      teacher: role === 1 ? currentTeacher : "Class teacher",
      names,
      wallets,
      collection,
      words: { [cls]: words },
      listName: lists.length === 1 ? lists[0].vocab_list_name : "Class vocabulary",
      dark: !document.body.matches(".ts-bright,.light"),
    });
  }
  ["adventure-admin", "class-subtab-quiz", "student-dashboard"].forEach((id, role) => {
    const container = document.getElementById(id);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn-primary";
    button.style.cssText =
      "display:flex;align-items:center;border-radius:14px;margin:12px auto;padding:12px 22px;font-weight:800;background:#8ae6cd;color:#103a37;position:relative;z-index:2";
    picker.style.cssText =
      "display:block;max-width:90%;margin:14px auto;padding:12px;border-radius:12px";
    button.textContent =
      ["Adventure settings", "Assignments", "Home · Adventure"][role] + (local ? " · Local" : "");
    button.onclick = () => launch(role);
    container.prepend(button);
    if (!role) container.prepend(picker);
  });
  let shown = "";
  window.resetLearningHome = () => {
    shown = "";
  };
  window.openLearningHome = () => {
    if (
      typeof currentRole === "undefined" ||
      currentRole !== "student" ||
      currentStudentLoading ||
      !currentStudentRecordId ||
      !getCurrentStudentRecord()
    )
      return;
    if (document.getElementById("student-dashboard")?.classList.contains("hidden")) return;
    const identity = currentStudentRecordId + "|" + currentStudentClassId;
    if (identity === shown) return;
    shown = identity;
    launch(2);
  };
  window.openLearningAssignments = () => launch(2, 1);
  document.querySelector('[data-classtab="quiz"]')?.addEventListener("click", () => launch(1));
  adminTab.addEventListener("click", () => {
    if (picker.options.length === 1) launch(0);
  });
  picker.addEventListener("change", () => launch(0));
  const dashboard = document.getElementById("student-dashboard");
  if (dashboard) {
    new MutationObserver(() => {
      if (dashboard.classList.contains("hidden")) window.resetLearningHome();
      else window.openLearningHome();
    }).observe(dashboard, { attributes: true, attributeFilter: ["class"] });
    window.openLearningHome();
  }
})();
