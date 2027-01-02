import { Plans, Announcements, Analytics, Ledger } from "./Sections.jsx";
import React, { useState, useLayoutEffect, useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  School,
  GraduationCap,
  Users,
  Wallet,
  Layers,
  Store,
  Compass,
  Gamepad2,
  Megaphone,
  ChartNoAxesCombined,
  History,
  Settings,
  ChevronRight,
  Sun,
  Moon,
  Search,
  Plus,
  X,
  TriangleAlert,
  BookOpen,
  Bell,
  Menu,
  ArrowUpRight,
  ArrowLeft,
} from "lucide-react";
const pages = [
  "Overview",
  "Schools & Classes",
  "Teachers",
  "Students",
  "Credits & Budgets",
  "Plans",
  "Pokémon Shop",
  "Adventures",
  "Games",
  "Announcements",
  "Analytics",
  "Activity log",
  "Settings",
  "Classroom",
];
const icons = [
  LayoutDashboard,
  School,
  GraduationCap,
  Users,
  Wallet,
  Layers,
  Store,
  Compass,
  Gamepad2,
  Megaphone,
  ChartNoAxesCombined,
  History,
  Settings,
  BookOpen,
];
import css from "./hub.css?inline";
const fmt = (n) => (n === -1 ? "Unlimited" : Number(n).toLocaleString("en-US"));
const join = (...values) => values.filter(Boolean).join(" · ");
const match = (s, q) => s.toLowerCase().includes(q.trim().toLowerCase());
const sections = { 5: Plans, 9: Announcements, 10: Analytics };
const groups = { 1: "Community", 4: "Economy", 7: "Experience", 10: "System" };
function Row({ icon: Icon = ChevronRight, img, title, detail, click }) {
  return (
    <button className="row" onClick={click}>
      <i>{img ? <img src={img} alt="" /> : <Icon />}</i>
      <div>
        <b>{title}</b>
        <small>{detail}</small>
      </div>
      <ChevronRight />
    </button>
  );
}
function Chart({ api, open, data }) {
  const [period, set] = useState("week"),
    [index, point] = useState(null);
  const rows = useMemo(() => api.timeline(period) || [], [api, period, data]);
  const max = Math.max(4, ...rows.flatMap((t) => [t.teachers, t.students]));
  const x = (i) => (i / Math.max(1, rows.length - 1)) * 100;
  const y = (v) => 100 - (v / max) * 100;
  const t = rows[index ?? rows.length - 1];
  return (
    <section className="chart">
      <header>
        <h3>Learning time</h3>
        <select
          aria-label="Period"
          value={period}
          onChange={(e) => {
            set(e.target.value);
            point(null);
          }}
        >
          <option value="week">7 days</option>
          <option value="month">30 days</option>
          <option value="year">12 months</option>
        </select>
      </header>
      <button className="link" onClick={open}>
        All schools · {t?.label} <ArrowUpRight />
      </button>
      {t && (
        <div className="legend">
          <b style={{ color: "var(--mint)" }}>Students {fmt(t.students)} min</b>
          <b style={{ color: "var(--purple)" }}>Teachers {fmt(t.teachers)} min</b>
        </div>
      )}
      <div className="plot">
        {[0, 25, 50, 75, 100].map((i) => (
          <small key={i} style={{ top: i + "%" }}>
            {Math.round((max * (100 - i)) / 100)}
          </small>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {["teachers", "students"].map((k) => (
            <polyline
              key={k}
              fill="none"
              stroke={k === "teachers" ? "var(--purple)" : "var(--mint)"}
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
              points={rows.map((r, i) => [x(i), y(r[k])].join(",")).join(" ")}
            />
          ))}
        </svg>
        {rows.map((r, i) => (
          <button
            className="point"
            key={i}
            aria-label={r.label}
            onClick={() => point(i)}
            style={{ left: x(i) + "%", width: 90 / rows.length + "%" }}
          >
            {i === (index ?? rows.length - 1) && <u style={{ top: y(r.students) + "%" }} />}
            {i % Math.ceil(rows.length / 6) === 0 && <small>{r.label}</small>}
          </button>
        ))}
      </div>
    </section>
  );
}
function Hub({ api }) {
  const doc = api.host.ownerDocument,
    win = doc.defaultView;
  const [data, update] = useState(() => api.read()),
    [light, theme] = useState(doc.body.classList.contains("ts-bright"));
  const [view, setView] = useState({ page: 0 }),
    { page, tool, cls, prize } = view;
  const [school, scope] = useState(""),
    [query, filter] = useState(""),
    [drawer, show] = useState(null),
    [menu, toggle] = useState(false),
    [limit, more] = useState(36),
    [state, choose] = useState("");
  const [blur, setBlur] = useState(() => {
    try {
      return win.localStorage.getItem("admin-hub-blur") || "5";
    } catch {
      return "5";
    }
  });
  const dialog = useRef(null);
  function go(page, opts = {}, q = "") {
    setView({ page, ...opts });
    filter(q);
    show(null);
    toggle(false);
    choose("");
    more(36);
    api.host.scrollTop = 0;
  }
  function open(kind, item) {
    show({ kind, item });
    toggle(false);
  }
  useEffect(() => {
    const sync = () => {
      if (api.active()) {
        update(api.read());
        theme(doc.body.classList.contains("ts-bright"));
      } else win.closeAdminHub?.();
    };
    const key = (e) => {
      if (e.key === "Escape") {
        show(null);
        toggle(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("Search");
      }
    };
    win.addEventListener("keydown", key);
    win.addEventListener("hub-refresh", sync);
    const o = new win.MutationObserver(() => theme(doc.body.classList.contains("ts-bright")));
    o.observe(doc.body, { attributes: true, attributeFilter: ["class"] });
    return () => {
      win.removeEventListener("keydown", key);
      win.removeEventListener("hub-refresh", sync);
      o.disconnect();
    };
  }, [api]);
  useEffect(() => {
    let current = true;
    if ([0, 6, 7].includes(page))
      Promise.resolve(api.refresh()).then(() => {
        if (current && api.active()) update(api.read());
      });
    return () => {
      current = false;
    };
  }, [api, page]);
  const Section = tool === "ledger" ? Ledger : sections[page];
  const panel = Section ? null : tool || (page === 7 ? "challenges" : null);
  useLayoutEffect(() => {
    api.panel(panel || "", school, cls, prize);
  }, [api, view, school, panel]);
  useLayoutEffect(() => {
    if (drawer && !dialog.current?.open) dialog.current?.showModal();
  }, [drawer]);
  const scoped = [0, 1, 2, 3, 4, 7].includes(page) && !tool;
  const { schools, shop, games, logs } = data;
  const classes = data.classes.filter((c) => !school || c.school === school);
  const teachers = data.teachers.filter((t) => !school || t.schools.includes(school));
  const students = data.students.filter(
    (s) =>
      !school || s.school === school || s.members.some((m) => m.trim().startsWith(school + " / ")),
  );
  const reserved = shop.filter((p) => p.state === "Reserved");
  const credits = (t) => fmt(t.credits) + (t.credits === -1 ? "" : " credits");
  const empty = classes.filter((c) => !c.teachers.length);
  const low = teachers.filter((t) => t.credits >= 0 && t.credits <= data.threshold);
  const entries = [
    ...schools
      .filter((s) => !school || s.name === school)
      .map((s) => ["School", s, classes.filter((c) => c.school === s.name).length + " classes", 1]),
    ...classes.map((c) => ["Class", c, join(c.school, c.teachers.join(", ") || "No teacher"), 1]),
    ...teachers.map((t) => [
      "Teacher",
      t,
      join(t.plan, credits(t), [...new Set(t.schools)].join(", ")),
      2,
    ]),
    ...students.map((s) => [
      "Student",
      s,
      join(fmt(s.coins) + " coins", s.members.join(", ") || s.school),
      3,
    ]),
    ...shop.map((p) => ["Pokémon", p, join(p.state, p.owner, fmt(p.price) + " coins"), 6]),
    ...games.map((g) => [
      "Game",
      g,
      join(
        g.disabled ? "Disabled" : "Enabled",
        g.proOnly ? "Pro" : "Standard",
        g.teacherOnly ? "Teachers only" : "Classroom",
      ),
      8,
    ]),
  ];
  const renderRow = ([kind, item, detail, n]) => (
    <Row
      key={kind + (item.id || item.fn || item.name)}
      title={item.name}
      detail={join(kind, detail)}
      icon={icons[n]}
      img={item.image}
      click={() => open(kind, item)}
    />
  );
  const log = (l, i) => (
    <Row
      key={i}
      icon={History}
      title={l.title}
      detail={join(l.detail, new Date(l.date).toLocaleString())}
      click={() => open("Activity", l)}
    />
  );
  const button = (title, fn) => (
    <button
      onClick={() => {
        show(null);
        fn();
      }}
    >
      {title}
      <ArrowUpRight />
    </button>
  );
  const jump = (title, n, opts) => button(title, () => go(n, opts));
  const historyLink = jump("Transactions", 4, { tool: "ledger" });
  function details({ kind, item: r }) {
    switch (kind) {
      case "Search":
        return <Finder rows={entries} renderRow={renderRow} go={go} />;
      case "Quick actions":
        return (
          <>
            {jump("New challenge", 7)}
            {jump("Set class budget", 4, { tool: "budget" })}
            {jump("Teachers", 2)}
            {jump("Send announcement", 9)}
            {jump("Shop inventory", 6)}
          </>
        );
      case "School":
        return (
          <>
            {button("View school", () => {
              scope(r.name);
              go(1);
            })}
            {button("Edit school", () => api.editSchool(r.id, r.name))}
            {entries.filter(([k, c]) => k === "Class" && c.school === r.name).map(renderRow)}
          </>
        );
      case "Class":
        return (
          <>
            <p>{r.school}</p>
            {button("Assign teachers", () => api.classTeachers(r.school, r.name))}
            {button("Edit class", () => api.editClass(r.id, r.school))}
            {[7, 4].map((n) => (
              <div key={n}>
                {button(pages[n], () => {
                  scope(r.school);
                  go(n, { cls: r.name, tool: n === 4 ? "budget" : null });
                })}
              </div>
            ))}
            {jumpStudents(r)}
          </>
        );
      case "Teacher":
        return (
          <>
            <p>{join(r.plan, credits(r))}</p>
            {button("Manage account & credits", () => api.editTeacher(r.id))}
            {jump("Plans", 5)}
            {!r.admin && button("Delete teacher", () => api.deleteEntry("teacher", r.id))}
            {entries
              .filter(([k, c]) => k === "Class" && c.teachers.includes(r.name))
              .map(renderRow)}
          </>
        );
      case "Student":
        return (
          <>
            <p>{fmt(r.coins)} coins</p>
            {button("Edit student", () => api.editStudent(r.id))}
            <h3>Past 7 days</h3>
            {api.studentFeed(r.id).map((entry, i) => (
              <article key={i}>
                {entry.label} {entry.amount}
                <small>{entry.date}</small>
              </article>
            ))}
            <h3>Classes</h3>
            {r.members.map((m) => (
              <div key={m}>{m}</div>
            ))}
          </>
        );
      case "Pokémon":
        return (
          <>
            <div className="hero">
              <img src={r.image} alt="" />
            </div>
            <p>{join(r.state, r.owner, fmt(r.price) + " coins", r.rarity)}</p>
            {button("Edit price", () => api.editPrice(r.id))}
            {r.state === "Available"
              ? jump("Create challenge", 7, { prize: r.id })
              : r.state === "Reserved"
                ? jump("Manage adventures", 7)
                : null}
          </>
        );
      case "Game":
        return (
          <>
            <img className="cover" src={r.image} alt="" />
            <p>
              {join(
                r.proOnly ? "Pro plan" : "Standard",
                r.teacherOnly
                  ? "Teachers only"
                  : r.studentOnly
                    ? "Students only"
                    : "Teachers & students",
              )}
            </p>
            <GameAccess
              game={r}
              api={api}
              saved={() => {
                update(api.read());
                show(null);
              }}
            />
            {jump("View plans", 5)}
          </>
        );
      case "Activity":
        return (
          <>
            <p>{r.detail}</p>
            <p>{new Date(r.date).toLocaleString()}</p>
            {r.kind === "credit_log"
              ? historyLink
              : jump(r.kind === "pokemon" ? "Shop" : "Announcements", r.kind === "pokemon" ? 6 : 9)}
          </>
        );
    }
  }
  function jumpStudents(c) {
    return button("Class roster", () => {
      scope(c.school);
      go(3, { roster: c.school + " / " + c.name });
    });
  }

  function overview() {
    return (
      <>
        <div className="stats">
          {[
            [1, classes.length, "Classes"],
            [2, teachers.length],
            [3, students.length],
            [7, reserved.length, "Reserved · global"],
          ].map(([n, count, title]) => {
            const Icon = icons[n];
            return (
              <button key={n} onClick={() => go(n)}>
                <i>
                  <Icon />
                </i>
                <div>
                  <small>{title || pages[n]}</small>
                  <strong>{fmt(count)}</strong>
                </div>
                <ArrowUpRight />
              </button>
            );
          })}
        </div>
        <div className="grid">
          <Chart api={api} data={data} open={() => go(10)} />
          <section>
            <header>
              <h3>Needs attention</h3>
              <TriangleAlert />
            </header>
            <Row
              icon={School}
              title="Unassigned classes"
              detail={empty.length + " without a teacher"}
              click={() => go(1, {}, "No teacher")}
            />
            <Row
              icon={Wallet}
              title="Teacher balances"
              detail={low.length + " at or below " + fmt(data.threshold) + " credits"}
              click={() => go(4, { low: true })}
            />
            <Row
              icon={Store}
              title="Shop stock"
              detail={
                shop.some((p) => p.state === "Checking")
                  ? "Stock unverified"
                  : shop.filter((p) => p.state === "Available").length + " available globally"
              }
              click={() => go(6)}
            />
          </section>
          <section>
            <header>
              <h3>Reserved rewards</h3>
              {jump("Adventures", 7)}
            </header>
            {reserved.slice(0, 4).map((p) => renderRow(["Pokémon", p, "Reserved globally", 6]))}
            {!reserved.length && (
              <p>
                {shop.some((p) => p.state === "Checking")
                  ? "Stock unverified"
                  : "No reserved rewards"}
              </p>
            )}
          </section>
          <section>
            <header>
              <h3>Recent activity</h3>
              {jump("View all", 11)}
            </header>
            {logs.slice(0, 4).map(log)}
            {!logs.length && <p>No recorded activity</p>}
          </section>
        </div>
      </>
    );
  }
  function list() {
    if (page === 12)
      return (
        <div className="grid">
          <section>
            <h3>Appearance</h3>
            <Row
              icon={light ? Moon : Sun}
              title="Theme"
              detail={light ? "Bright" : "Dark"}
              click={api.theme}
            />
            <label>
              Dashboard blur · {blur}px
              <input
                type="range"
                min="0"
                max="12"
                step="0.5"
                value={blur}
                onChange={(e) => {
                  setBlur(e.target.value);
                  try {
                    win.localStorage.setItem("admin-hub-blur", e.target.value);
                  } catch {}
                }}
              />
            </label>
          </section>
          <section>
            <h3>Platform defaults</h3>
            <Row
              icon={Wallet}
              title="Welcome credits"
              detail="Manage under Plans"
              click={() => go(5)}
            />
            <Row
              icon={Settings}
              title="Home gallery"
              detail="Choose Pokémon"
              click={() => go(12, { tool: "home-arch" })}
            />
            <Threshold api={api} value={data.threshold} refresh={() => update(api.read())} />
          </section>
        </div>
      );
    const rows = entries.filter(
      ([, r, d, n]) =>
        n === (page === 4 ? 2 : page) &&
        (!view.low || low.includes(r)) &&
        (!view.roster || r.members.includes(view.roster)) &&
        (!state || r.state === state) &&
        match(join(r.name, d), query),
    );
    const events = logs.filter((l) => match(join(l.title, l.detail), query));
    const count = page === 11 ? events.length : rows.length;
    return (
      <>
        <div className="tools">
          <label className="search">
            <Search />
            <input
              aria-label="Filter records"
              placeholder="Search records"
              value={query}
              onChange={(e) => {
                filter(e.target.value);
                more(36);
              }}
            />
          </label>
          {page === 6 && (
            <select aria-label="Stock" onChange={(e) => choose(e.target.value)} value={state}>
              <option value="">All stock</option>
              {["Available", "Owned", "Reserved", "Checking"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          {view.roster && jump(view.roster + " ×", 3)}
          {view.low && jump("Show all", 4)}
          {page === 4 && jump("Class budgets", 4, { tool: "budget" })}
          {(page === 11 || page === 4) && historyLink}
          <small>{fmt(count)} records</small>
        </div>
        {page === 11 && (
          <small>Credit entries, announcements and collection records · All schools</small>
        )}
        {!count ? (
          <section>No matching records</section>
        ) : [6, 8].includes(page) ? (
          <div className="cards">
            {rows.slice(0, limit).map(([kind, r, d]) => (
              <button key={r.id || r.fn} onClick={() => open(kind, r)}>
                <header>
                  <small>
                    {r.state || (r.disabled ? "Disabled" : r.proOnly ? "Pro" : "Standard")}
                  </small>
                  <ChevronRight />
                </header>
                <img src={r.image} alt="" />
                <b>{r.name}</b>
                <small>{page === 6 ? join(fmt(r.price) + " coins", r.owner) : d}</small>
              </button>
            ))}
          </div>
        ) : (
          <section>
            {page === 11 ? events.slice(0, limit).map(log) : rows.slice(0, limit).map(renderRow)}
          </section>
        )}
        {count > limit && <button onClick={() => more(limit + 36)}>Load more</button>}
      </>
    );
  }
  return (
    <div className={"app" + (light ? " light" : "")} style={{ "--blur": blur + "px" }}>
      <div className="bg" />
      {menu && <button className="scrim" aria-label="Close menu" onClick={() => toggle(false)} />}
      <aside className={menu ? "show" : ""}>
        <div className="brand">
          <img src="/pokeayman/assets/pokeayman-logo.png" alt="PokéAyman" />
          <span>Admin Hub</span>
        </div>
        <nav>
          {pages.slice(0, 13).map((label, n) => {
            const Icon = icons[n];
            return (
              <React.Fragment key={label}>
                {groups[n] && <small>{groups[n]}</small>}
                <button className={page === n ? "active" : ""} onClick={() => go(n)}>
                  <Icon />
                  {label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <footer>
          <button onClick={api.back}>
            <ArrowLeft />
            Back to Classroom
          </button>
        </footer>
      </aside>
      <main>
        <div className="bar">
          <button className="mobile" aria-label="Menu" onClick={() => toggle(!menu)}>
            <Menu />
          </button>
          {scoped ? (
            <div className="school">
              <School />
              <select
                aria-label="School"
                value={school}
                onChange={(e) => {
                  scope(e.target.value);
                  go(page);
                }}
              >
                <option value="">All schools</option>
                {schools.map((s) => (
                  <option key={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          ) : (
            <small>{panel === "budget" ? "Class budget" : "All schools"}</small>
          )}
          <button className="find" aria-label="Search" onClick={() => open("Search")}>
            <Search />
            <span>Search anything</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button aria-label="Activity" onClick={() => go(11)}>
            <Bell />
          </button>
          <button aria-label="Switch theme" onClick={api.theme}>
            {light ? <Moon /> : <Sun />}
          </button>
        </div>
        <header className="heading">
          <div>
            <h1>{pages[page]}</h1>
            <small>
              {tool
                ? { ledger: "Transactions", budget: "Class budgets", "home-arch": "Home gallery" }[
                    tool
                  ]
                : scoped
                  ? school || "All schools"
                  : page === 8
                    ? "Game access by plan"
                    : "Admin Hub"}
            </small>
          </div>
          {tool ? (
            <button onClick={() => go(page)}>
              <ArrowLeft />
              Back
            </button>
          ) : (
            <button className="primary" onClick={() => open("Quick actions")}>
              <Plus />
              Quick actions
            </button>
          )}
        </header>
        {Section ? (
          <Section
            api={api}
            data={data}
            refresh={() => {
              if (api.active()) update(api.read());
            }}
          />
        ) : panel ? (
          <slot />
        ) : page === 0 ? (
          overview()
        ) : (
          list()
        )}
      </main>
      {drawer && (
        <dialog
          ref={dialog}
          aria-label={drawer.kind}
          onCancel={() => show(null)}
          onClick={(e) => {
            if (e.target === dialog.current) show(null);
          }}
        >
          <div className="drawer">
            <header>
              <h2>{drawer.item?.name || drawer.item?.title || drawer.kind}</h2>
              <button aria-label="Close" onClick={() => show(null)}>
                <X />
              </button>
            </header>
            {details(drawer)}
          </div>
        </dialog>
      )}
    </div>
  );
}
function Threshold({ api, value, refresh }) {
  const [status, msg] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const v = e.currentTarget.elements.threshold.valueAsNumber;
        msg("Saving");
        try {
          if (await api.saveThreshold(v)) {
            if (api.active()) {
              refresh();
              msg("Saved");
            }
            return;
          }
        } catch {}
        msg("Could not save");
      }}
    >
      <label>
        Low credit alert · All schools
        <input name="threshold" required type="number" min="0" max="1000000" defaultValue={value} />
      </label>
      <button disabled={status === "Saving"}>Save alert</button>
      <small role="status">{status}</small>
    </form>
  );
}
function GameAccess({ game, api, saved }) {
  const [busy, set] = useState(false),
    [error, fail] = useState(false);
  const mode = game.disabled ? "off" : game.proOnly ? "pro" : "default";
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const value = e.currentTarget.elements.access.value;
        set(true);
        try {
          if (await api.saveGame(game.fn, value)) {
            if (api.active()) saved();
            return;
          }
        } catch {}
        fail(true);
        set(false);
      }}
    >
      <label>
        Access across all schools
        <select name="access" defaultValue={mode}>
          {!game.requiredPro && <option value="default">All plans</option>}
          <option value="pro">Pro only</option>
          <option value="off">Disabled</option>
        </select>
      </label>
      {error && <p role="alert">Could not save game access. Please retry.</p>}
      <button className="primary" disabled={busy}>
        Save access
      </button>
    </form>
  );
}
function Finder({ rows, renderRow, go }) {
  const [q, set] = useState("");
  const hits = rows.filter(([, item, d]) => match(join(item.name, d), q)).slice(0, 20);
  return (
    <>
      <label className="search">
        <Search />
        <input
          autoFocus
          placeholder="Search pages & records"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {pages
        .slice(0, 13)
        .map(
          (p, i) => match(p, q) && <Row key={i} icon={icons[i]} title={p} click={() => go(i)} />,
        )}
      {q && hits.map(renderRow)}
    </>
  );
}
export function mount(shadow, api) {
  const root = createRoot(shadow);
  root.render(
    <>
      <style>{css}</style>
      <Hub api={api} />
    </>,
  );
  return () => root.unmount();
}
