// Existing class identity and vocabulary, projected into the isolated Adventure view.
(() => {
  if (!window.parent.openAdventurePreview) return;
  const local = location.origin === "http://127.0.0.1:4387";
  const adminTab = document.querySelector('[data-controls-subtab="challenges"]');
  adminTab.hidden = false;
  const picker = document.createElement("select");
  picker.setAttribute("aria-label", "Adventure class");
  function fillPicker() {
    const previous = picker.value;
    picker.replaceChildren();
    for (const { school_name: school } of getSchools()) {
      const rows = getClasses(school);
      if (!rows.length) continue;
      const option = (label, audience, cls = rows[0].class_name) =>
        new Option(label, JSON.stringify([school, cls, audience]));
      if (!picker.options.length) picker.add(option("All schools · All classes", "all"));
      const group = document.createElement("optgroup");
      group.label = school;
      group.append(option(school + " · All classes", "school"));
      for (const row of rows)
        group.append(option(school + " · " + row.class_name, "class", row.class_name));
      picker.append(group);
    }
    if (!previous && picker.options.length > 2) picker.selectedIndex = 2;
    if ([...picker.options].some((o) => o.value === previous)) picker.value = previous;
  }
  adminTab.addEventListener("click", fillPicker);

  const style = document.createElement("style");
  style.textContent =
    "html:has(body>iframe[data-student-home]),body:has(>iframe[data-student-home]){overflow:hidden!important;overscroll-behavior:none}body:has(>iframe[data-student-home])>:not(iframe[data-student-home]){visibility:hidden!important}#class-subtab-quiz[data-learning-active] > :not(.learning-outlet),#student-dashboard[data-learning-active] > :not(.learning-outlet){display:none!important}.learning-outlet{width:100%;min-width:0;grid-column:1/-1}.learning-outlet>div:not(.class-assignments){padding:24px;text-align:center}.learning-outlet button{margin:8px;padding:10px 18px;border-radius:12px}";
  document.head.append(style);
  const panels = [
    document.getElementById("adventure-admin"),
    document.getElementById("class-subtab-quiz"),
    document.getElementById("student-dashboard"),
  ];
  function dispose(panel) {
    const old = panel.querySelector(".learning-outlet");
    old?.dispatchEvent(new Event("dispose"));
    old?.remove();
    panel.removeAttribute("data-learning-active");
  }
  const uuid = (v) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
  async function launch(role, page = 0, initialPrize) {
    if (document.querySelector("dialog[data-learning]")) return;
    if (role === 0 && !canAccessAdmin()) return;
    if (role === 1 && !canManageClass(navSchool, navClass)) return;
    const me = role === 2 && currentRole === "student" && getCurrentStudentRecord();
    if (role === 2 && !me) return;

    const login =
      me &&
      typeof learningLogin !== "undefined" &&
      learningLogin?.profile === currentStudentRecordId
        ? learningLogin
        : null;
    const panel = panels[role];
    const outlet = panel && document.createElement("div");
    const logout = me ? () => document.getElementById("student-logout-btn")?.click() : undefined;
    const onFailure = (status) => {
      const message =
        typeof status === "string"
          ? status
          : {
              400: "Class unavailable. Select your class again.",
              401: "Your session expired. Please sign in again.",
              403: me
                ? "We couldn't verify this class. Sign in again or ask your teacher to check your enrollment."
                : "Check your teacher access to this class.",
              503: "The learning service is unavailable. Please retry shortly.",
            }[status] || "Could not load your workspace. Please retry.";
      if (!outlet) return alert(message);
      if (!outlet.isConnected) return;
      const box = document.createElement("div");
      box.setAttribute("role", "alert");
      box.textContent = message;
      box.append(document.createElement("br"));
      for (const [label, action] of [
        ["Retry", () => launch(role, page)],
        ["Teacher sign in", status === 401 ? () => window.learningSignIn() : undefined],
        ["Logout", logout],
      ]) {
        if (!action) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn-primary";
        button.textContent = label;
        button.onclick = action;
        box.append(button);
      }
      outlet.replaceChildren(box);
    };
    if (panel) {
      dispose(panel);
      panel.dataset.learningActive = "";
      outlet.className = "learning-outlet";
      const loading = document.createElement("div");
      loading.setAttribute("role", "status");
      loading.textContent =
        role === 0
          ? "Loading challenges..."
          : me
            ? "Loading your adventure..."
            : "Loading assignments...";
      outlet.append(loading);
      panel.prepend(outlet);
    }
    try {
      const [school, cls, audience] =
        role === 0
          ? JSON.parse(picker.value || "[]")
          : me
            ? [
                login?.school || currentStudentSchool || me.school_name,
                login?.cls || currentStudentClass || me.class_name,
              ]
            : [navSchool, navClass];
      if (!school || !cls) return onFailure("Choose a class first.");
      const clsRecord = getClasses(school).find((item) => item.class_name === cls);
      const candidates = [
        clsRecord?.class_id,
        clsRecord?.id,
        login?.classId,
        me && typeof currentStudentClassId !== "undefined" && currentStudentClassId,
        clsRecord?.__backendId,
      ];
      let classId = candidates.find(uuid) || candidates.find(Boolean);
      const db = window.parent.supabaseClient;
      if (!local && db?.from) {
        const result = await db
          .from("classes")
          .select("id")
          .eq("school_name", school)
          .eq("name", cls)
          .limit(2);
        if (outlet && !outlet.isConnected) return;
        if (result.data?.length === 1) classId = result.data[0].id;
        else if (result.data?.length > 1 && !result.data.some((row) => row.id === classId))
          return onFailure(400);
      }
      const roster = me ? [me] : getStudents(school, cls);
      const owned = me
        ? getOwnedPokemonForStudent(me).map((p) => {
            const id = Number(p.pokemon_id);
            const species = window.pokeaymanShopSpecies?.[id];
            const types = typeof getPokemonTypes === "function" ? getPokemonTypes(p) : [];
            const colors =
              typeof pokemonTypeCardPalette === "undefined" ? {} : pokemonTypeCardPalette;
            return {
              id: Number.isSafeInteger(id) && id > 0 ? id : null,
              name: species?.name || p.pokemon_name || "Unknown",
              types: types.filter((t) => t !== "unknown"),
              start: colors[types[0]]?.[0],
              end: colors[types[1] || types[0]]?.[0],
              power: p.pokemon_power,
              rarity: typeof getSafePokemonRarity === "function" ? getSafePokemonRarity(p) : null,
            };
          })
        : [];
      const names = Object.create(null),
        wallets = Object.create(null),
        collection = Object.create(null);
      for (const row of roster) {
        const keys = [
          login?.studentId,
          row.student_id,
          canonicalStudentKey(row),
          me && currentStudentRecordId,
          row.__backendId,
        ];
        const id = keys.find(uuid) || keys.find(Boolean);
        if (!id) continue;
        names[id] = row.student_name;
        wallets[id] = Number(row.coins) || 0;
        collection[id] = owned.map((p) => p.name);
      }
      const ids = Object.keys(names);
      if (!ids.length && role !== 0) return onFailure("Add a student first.");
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
              (q) =>
                q.quiz_class === cls && q.school_name === school && !isQuickAnswerAwardRecord(q),
            );
      const decks = role === 1 ? window.getAllGrammarDecks?.(school, cls) || [] : [];
      await window.parent.openAdventurePreview(window, {
        outlet,
        getShop:
          role === 0
            ? () => {
                const ownedIds = new Set(getPokemons().map((p) => Number(p.pokemon_id)));
                return pokemonCatalog.map(({ id, name, power, price, hp, rarity }) => ({
                  id,
                  name,
                  power,
                  price,
                  hp,
                  rarity,
                  owned: ownedIds.has(Number(id)),
                }));
              }
            : undefined,
        onRaces: (rows) => {
          window.liveRaceIds = new Set(rows.map((r) => Number(r.id)));
        },
        logout,
        onFailure,
        classId,
        audience,
        audienceLabel: role === 0 ? picker.selectedOptions[0]?.text : undefined,
        sandbox: local,
        getPin: () =>
          role === 2 && currentRole === "student"
            ? String(login?.pin ?? currentStudentPin ?? "")
            : null,
        getToken: async (refresh = false) => {
          const auth = window.parent.pokeaymanAuth;
          if (!refresh)
            return (
              (await auth?.getToken?.()) ||
              (await db?.auth?.getSession?.())?.data?.session?.access_token
            );
          const session = (await db?.auth?.refreshSession?.())?.data?.session;
          if (auth?.userId && auth.userId !== session?.user?.id) return null;
          return session?.access_token;
        },
        key: "adventure-class-v5:" + JSON.stringify(classId ? [classId] : [school, cls]),
        roster: { [cls]: ids },
        initialRole: role,
        initialPage: page,
        initialPrize,
        owned,
        avatar: owned.find((p) => p.id && p.id === Number(me?.avatar_pokemon_id))?.id,
        lists: role === 1 ? classLists : [],
        listeningLists: classLists
          .map((l) => ({
            id: String(l.vocab_list_id || l.vocab_list_name),
            title: l.vocab_list_name,
            words: (l.words || []).filter(
              (w) => w.vocab_word?.trim() && w.vocab_image && w.vocab_media_type !== "video",
            ),
          }))
          .filter((l) => l.words.length),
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
    } catch {
      onFailure();
    }
  }
  picker.className = "adventure-class-picker";
  panels[0].before(picker);
  const adminPanel = document.getElementById("admin-subtab-challenges");
  if (adminPanel)
    new MutationObserver(() => {
      if (adminPanel.classList.contains("hidden")) dispose(panels[0]);
    }).observe(adminPanel, { attributes: true, attributeFilter: ["class"] });
  let shown = "";
  window.resetLearningHome = () => {
    shown = "";
    if (panels[2]) dispose(panels[2]);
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
  if (panels[1]) {
    const syncClass = () => {
      if (panels[1].classList.contains("hidden")) dispose(panels[1]);
      else if (
        !panels[1].hasAttribute("data-learning-active") &&
        typeof navClass !== "undefined" &&
        navClass
      )
        launch(1);
    };
    new MutationObserver(syncClass).observe(panels[1], {
      attributes: true,
      attributeFilter: ["class"],
    });
    syncClass();
  }
  adminTab.addEventListener("click", () => {
    if (picker.options.length) launch(0);
    else panels[0].textContent = "Create a class to start.";
  });
  let hubPage = 0;
  window.adminAdventure = (school,cls,page,prize)=>{
    if(!canAccessAdmin())return;
    fillPicker();
    if(!picker.options.length){panels[0].textContent="Create a class to start.";return}
    const options = [...picker.options];
    const target = options.find(o=>{
      const [s,c,a]=JSON.parse(o.value);
      if(page || cls)return a==='class' && (!school || s===school) && (!cls || c===cls);
      return school ? a==='school' && s===school : a==='all';
    });
    if(!target){dispose(panels[0]);panels[0].textContent="Choose a school with a class.";return;}
    picker.value=target.value;
    hubPage=page;
    launch(0,page,prize);
  };
  picker.addEventListener("change", () => launch(0,JSON.parse(picker.value)[2]==='class'?hubPage:0));
  const dashboard = document.getElementById("student-dashboard");
  if (dashboard) {
    new MutationObserver(() => {
      if (dashboard.classList.contains("hidden")) window.resetLearningHome();
      else window.openLearningHome();
    }).observe(dashboard, { attributes: true, attributeFilter: ["class"] });
    window.openLearningHome();
  }
})();
