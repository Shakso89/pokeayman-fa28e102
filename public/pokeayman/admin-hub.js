// Keep record access in the application frame. Never pass PINs or auth data to the dashboard.
(() => {
  const host = document.getElementById("tab-admin");
  const active = () => activeMainTab === "admin" && canAccessAdmin() && currentRole === "teacher";
  const guarded =
    (fn) =>
    (...args) =>
      active() && fn(...args);
  let dispose,
    generation = 0,
    stockReady = false;
  const api = {
    active,
    host,
    theme: guarded(() =>
      window.setPokeaymanThemeMode(!document.body.classList.contains("ts-bright")),
    ),
    back: guarded(() => showMainTab("dashboard")),
    classTeachers: guarded((s, c) => openAssignClassTeachersModal(s, c)),
    editTeacher: guarded((id) => openEditTeacherModal(id)),
    editStudent: guarded((id) => window.openAdminStudentFullEditor(id)),
    editSchool: guarded((id, name) => openEditSchoolModal(id, name)),
    editClass: guarded((id, s) => openEditClassModal(id, s)),
    editPrice: guarded((id) => {
      const p = pokemonCatalog.find((p) => p.id === id);
      if (p) openEditPokemonPriceModal(id, p.name, p.price);
    }),
    refresh: guarded(async () => {
      stockReady = await refreshRaceStock();
    }),
    timeline: guarded((period) => window.adminTimeline?.(period) || []),
    panel: guarded((name, school, cls, prize) => {
      if (name === "challenges" || name === "budget") {
        selectControlsSubtab("challenges");
        window.adminAdventure?.(school, cls, name === "budget" ? 1 : 0, prize);
      } else if (name) selectControlsSubtab(name);
      else
        document
          .querySelectorAll("#tab-admin .admin-subtab-content")
          .forEach((el) => el.classList.add("hidden"));
    }),
    report: guarded((...args) => window.adminReport?.(...args)),
    recipients: guarded((group, id) => adminRecipients(group, id).length),
    announce: guarded(async (group, id, title, message, count) => {
      const rows = adminRecipients(group, id);
      if (
        !rows.length ||
        rows.length !== count ||
        !title ||
        !message ||
        title.length > 100 ||
        message.length > 700
      )
        return null;
      return window.sendTeacherNotifications(rows, title, message, "admin");
    }),
    savePricing: guarded(async (index, values, original) => {
      const cfg = publishedConfig || readPublishedConfig();
      const next = { ...cfg };
      if (index === "welcome") {
        if (!Number.isSafeInteger(values.credits) || values.credits < 1 || !values.message)
          return false;
        next.welcome_bonus_credits = values.credits;
        next.welcome_bonus_message = values.message;
      } else {
        const plans = [...(cfg.pricingPlans || [])];
        if (index > plans.length || JSON.stringify(plans[index]) !== JSON.stringify(original))
          return false;
        if (values === null) {
          if (!plans[index] || plans.length <= 1) return false;
          plans.splice(index, 1);
        } else {
          if (
            !values.name ||
            ![values.price, values.credits].every((x) => Number.isSafeInteger(x) && x >= 0)
          )
            return false;
          plans[index] = { ...plans[index], ...values, badge: values.tier_tag || "None" };
        }
        next.pricingPlans = plans;
      }
      const result = await publishAdminConfig(next);
      if (result?.isOk) renderPricingPlansModal();
      return !!result?.isOk;
    }),
    deleteEntry: guarded(async (kind, id) => {
      const record = allData.find((r) => r.type === kind && r.__backendId === id);
      if (
        !record ||
        !["teacher", "credit_log"].includes(kind) ||
        (kind === "teacher" && isTeacherAdminRecord(record))
      )
        return;
      if (
        !await window.appConfirm(
          kind === "teacher" ? "Delete this teacher account?" : "Delete this credit history entry?",
        )
      )
        return;
      if (kind === "teacher") await deleteTeacher(id, record.teacher_name);
      else await deleteCredit(id);
    }),
    studentFeed: guarded((id) => {
      const student = getStudentRecordByStableId(id);
      return student
        ? getStudentWeekFeed(student).map((r) => ({
            label: r.log_action || r.type,
            date: formatActivityDateTime(studentActivityTimestamp(r)),
            amount: r.log_amount,
          }))
        : [];
    }),
    saveGame: guarded(async (fn, mode) => {
      const game = window.gameInventory.find((g) => g.fn === fn);
      if (!game || !["default", "off", "pro"].includes(mode)) return false;
      const cfg = publishedConfig || readPublishedConfig();
      const result = await publishAdminConfig({
        ...cfg,
        gameAccess: { ...cfg.gameAccess, [fn]: mode },
      });
      return !!result?.isOk;
    }),
    saveThreshold: guarded(async (threshold) => {
      if (!Number.isSafeInteger(threshold) || threshold < 0 || threshold > 1000000) return false;
      const result = await publishAdminConfig({
        ...(publishedConfig || readPublishedConfig()),
        lowCreditThreshold: threshold,
      });
      return !!result?.isOk;
    }),
    read: guarded(() => {
      const classes = getAllTeacherClasses().map((c) => ({
        id: c.__backendId,
        name: c.class_name,
        school: c.school_name,
        teachers: getClassTeacherNames(c.school_name, c.class_name),
      }));
      const owners = new Map(getPokemons().map((p) => [Number(p.pokemon_id), p]));
      const students = getAllStudents().map((s) => ({
        id: s.__backendId,
        name: s.student_name,
        school: s.school_name,
        coins: s.coins || 0,
        members: String(s.class_memberships || "")
          .split("||")
          .filter(Boolean),
      }));
      const assignments = allData.filter((x) =>
        ["teacher_class_assignment", "teacher_school_assignment"].includes(x.type),
      );
      return {
        plans: publishedConfig?.pricingPlans || window.pricingPlans || [],
        welcome: {
          credits: publishedConfig?.welcome_bonus_credits ?? 100,
          message:
            publishedConfig?.welcome_bonus_message ||
            "Every teacher receives {credits} free credits to get started!",
        },
        threshold: publishedConfig?.lowCreditThreshold ?? 0,
        schools: getSchools().map((s) => ({ name: s.school_name, id: s.__backendId })),
        classes,
        students,
        teachers: getTeachers().map((t) => ({
          name: t.teacher_name,
          id: t.__backendId,
          admin: isTeacherAdminRecord(t),
          plan: getRoleTierLabel(t),
          credits: isTeacherAdminRecord(t) ? -1 : Number(t.teacher_credits || 0),
          schools: [
            t.school_name,
            ...assignments
              .filter((r) => assignmentMatchesTeacher(r, t.teacher_name))
              .map((r) => r.assigned_school),
            ...classes.filter((c) => c.teachers.includes(t.teacher_name)).map((c) => c.school),
          ].filter(Boolean),
        })),
        shop: pokemonCatalog.map((p) => {
          const owner = owners.get(Number(p.id));
          return {
            id: p.id,
            name: p.name,
            price: p.price,
            power: p.power,
            rarity: p.rarity,
            image: p.artworkUrl,
            owner:
              owner?.student_name ||
              owner?.owner_display_name ||
              owner?.owner_name ||
              owner?.owner ||
              owner?.teacher_name ||
              "",
            state: owner
              ? "Owned"
              : window.liveRaceIds?.has(Number(p.id))
                ? "Reserved"
                : stockReady
                  ? "Available"
                  : "Checking",
          };
        }),
        games: (window.gameInventory || window.GAMES || []).map(
          ({ fn, image, name, proOnly, teacherOnly, studentOnly, requiredPro, disabled }) => ({
            fn,
            image,
            name,
            proOnly,
            teacherOnly,
            studentOnly,
            requiredPro,
            disabled,
          }),
        ),
        logs: allData
          .filter(
            (r) =>
              r.type === "credit_log" ||
              (["teacher_notification", "pokemon"].includes(r.type) && r.created_at),
          )
          .map((r) => ({
            school: r.school_name,
            id: r.__backendId,
            amount: r.log_amount,
            target: r.log_target,
            teacher: r.teacher_name,
            kind: r.type,
            title: r.log_action || r.pokemon_name || r.notification_title || "Teacher notification",
            detail: [r.teacher_name, r.student_name || r.log_target, r.log_amount]
              .filter(Boolean)
              .join(" · "),
            date: r.created_at,
          }))
          .sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
      };
    }),
  };
  window.closeAdminHub = () => {
    generation++;
    host.querySelector("#hub-status")?.remove();
    if (!dispose) return;
    dispose();
    dispose = null;
    document.body.classList.remove("hub-open");
    host.shadowRoot.replaceChildren(document.createElement("slot"));
  };
  window.openAdminHub = async () => {
    if (!active() || dispose) return;
    host.querySelector("#hub-status")?.remove();
    const status = document.createElement("div");
    status.id = "hub-status";
    status.setAttribute("role", "status");
    status.textContent = "Loading Admin Hub…";
    host.prepend(status);
    const version = ++generation;
    try {
      const mount = await window.parent.mountAdminHub();
      if (version !== generation || !active()) return;
      status.remove();
      host.scrollTop = 0;
      document.body.classList.add("hub-open");
      const shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
      shadow.replaceChildren();
      dispose = mount(shadow, api);
    } catch {
      if (version !== generation || !active()) return;
      document.body.classList.remove("hub-open");
      host.shadowRoot?.replaceChildren(document.createElement("slot"));
      status.textContent = "Admin Hub could not load. ";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.textContent = "Retry";
      retry.onclick = window.openAdminHub;
      status.append(retry);
      host.prepend(status);
    }
  };
})();
