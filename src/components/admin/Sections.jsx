import React, { useState, useMemo } from "react";
import {
  Gift,
  Plus,
  Pencil,
  Send,
  Bell,
  Trash2,
  ArrowLeft,
  Search,
  Clock,
  Wallet,
  Users,
  Activity,
} from "lucide-react";
const num = (n) => Number(n || 0).toLocaleString("en-US");
const time = (s) => Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m";
const when = (d) => (d ? new Date(d).toLocaleString() : "—");
export function Plans({ api, data, refresh }) {
  const [index, edit] = useState(null),
    [message, status] = useState(""),
    [busy, set] = useState(false);
  const { plans, welcome } = data;
  const [draft, change] = useState({});
  function start(i) {
    status("");
    edit(i);
    const record = i === "welcome" ? welcome : plans[i] || { credits: 0, price: 0 };
    change({ ...record, source: plans[i], features: (record.features || []).join("\n") });
  }
  function field(label, key, type = "text", required = true) {
    const Input = type === "textarea" ? "textarea" : "input";
    return (
      <label>
        {label}
        <Input
          type={type}
          required={required}
          min={type === "number" ? (index === "welcome" ? 1 : 0) : undefined}
          value={draft[key] ?? ""}
          onChange={(e) => change({ ...draft, [key]: e.target.value })}
        />
      </label>
    );
  }
  async function save(remove) {
    if (remove && !await api.host.ownerDocument.defaultView.appConfirm("Delete this pricing plan?")) return;
    const v =
      index === "welcome"
        ? { credits: +draft.credits, message: draft.message.trim() }
        : remove
          ? null
          : {
              name: (draft.name || "").trim(),
              subtitle: draft.subtitle?.trim() || "",
              price: +draft.price,
              credits: +draft.credits,
              tier_tag: draft.tier_tag?.trim() || "",
              features: draft.features
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            };
    set(true);
    try {
      if (await api.savePricing(index, v, draft.source)) {
        refresh();
        edit(null);
        status("Changes saved.");
        return;
      }
    } catch {
    } finally {
      set(false);
    }
    status("Could not save. Check your changes and try again.");
  }
  const bonus = index === "welcome";
  const preview = bonus ? draft : welcome;
  return (
    <>
      {message && <section role="status">{message}</section>}
      {index === null ? (
        <>
          <section className="perk">
            <i>
              <Gift />
            </i>
            <div>
              <small>Welcome credits</small>
              <h2>{num(welcome.credits)}</h2>
            </div>
            <p>{welcome.message.replaceAll("{credits}", num(welcome.credits))}</p>
            <button onClick={() => start("welcome")}>
              <Pencil />
              Edit
            </button>
          </section>
          <header>
            <h3>Credit packages</h3>
            <button className="primary" onClick={() => start(plans.length)}>
              <Plus />
              Add plan
            </button>
          </header>
          <div className="packages">
            {plans.map((p, i) => (
              <section key={i}>
                <header>
                  <h3>{p.name}</h3>
                  <button aria-label={"Edit " + p.name} onClick={() => start(i)}>
                    <Pencil />
                  </button>
                </header>
                <small>{p.tier_tag || p.subtitle}</small>
                <h2>NT$ {num(p.price)}</h2>
                <b>{num(p.credits)} credits</b>
                <ul>
                  {p.features?.map((f, j) => (
                    <li key={j}>{f}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      ) : (
        <section>
          <header>
            <h3>{bonus ? "Welcome bonus" : draft.source ? "Edit plan" : "New plan"}</h3>
            <button
              disabled={busy}
              onClick={() => {
                edit(null);
                status("");
              }}
            >
              <ArrowLeft />
              Cancel
            </button>
          </header>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save(false);
            }}
          >
            {bonus ? (
              <>
                {field("Starting credits", "credits", "number")}
                {field("Banner message · Use {credits} for the amount", "message")}
                <p>{preview.message.replaceAll("{credits}", num(preview.credits))}</p>
              </>
            ) : (
              <>
                <div className="fields">
                  {field("Plan name", "name")}
                  {field("Subtitle", "subtitle", "text", false)}
                  {field("Price (NT$)", "price", "number")}
                  {field("Credits", "credits", "number")}
                </div>
                {field("Badge", "tier_tag", "text", false)}
                {field("Features · One per line", "features", "textarea", false)}
              </>
            )}
            <header>
              <button disabled={busy} className="primary">
                Save changes
              </button>
              {!bonus && draft.source && plans.length > 1 && (
                <button type="button" disabled={busy} className="danger" onClick={() => save(true)}>
                  <Trash2 />
                  Delete plan
                </button>
              )}
            </header>
          </form>
        </section>
      )}
    </>
  );
}
export function Announcements({ api, data, refresh }) {
  const [group, set] = useState("specific"),
    [id, pick] = useState(""),
    [title, head] = useState(""),
    [message, write] = useState(""),
    [busy, lock] = useState(false),
    [result, status] = useState("");
  const teachers = data.teachers.filter((t) => !t.admin);
  const count = api.recipients(group, id);
  async function send(e) {
    e.preventDefault();
    lock(true);
    try {
      const sent = await api.announce(group, id, title.trim(), message.trim(), count);
      if (sent == null) throw Error();
      status("Sent to " + sent + " of " + count + " teachers.");
      if (sent === count) {
        head("");
        write("");
      }
      refresh();
    } catch {
      status("Could not confirm delivery. Check recent activity before retrying.");
    } finally {
      lock(false);
    }
  }
  return (
    <div className="grid">
      <section>
        <h3>New announcement</h3>
        <form onSubmit={send}>
          <label>
            Audience
            <select value={group} onChange={(e) => set(e.target.value)}>
              <option value="specific">One teacher</option>
              <option value="managers">Managers</option>
              <option value="pro">Pro teachers</option>
              <option value="all">All teachers</option>
            </select>
          </label>
          {group === "specific" && (
            <label>
              Teacher
              <select required value={id} onChange={(e) => pick(e.target.value)}>
                <option value="">Choose a teacher</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Title
            <input required maxLength={100} value={title} onChange={(e) => head(e.target.value)} />
          </label>
          <label>
            Message
            <textarea
              required
              maxLength={700}
              rows={5}
              value={message}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <header>
            <small>{message.length} / 700</small>
            <button
              className="primary"
              disabled={busy || !count || !title.trim() || !message.trim()}
            >
              <Send />
              Send to {count}
            </button>
          </header>
          <p role="status">{result}</p>
        </form>
      </section>
      <section>
        <header>
          <h3>Preview</h3>
          <Bell />
        </header>
        <article className="notice">
          <b>{title || "Announcement title"}</b>
          <p>{message || "Your message will appear here."}</p>
        </article>
        <h3>Recent notifications</h3>
        {data.logs
          .filter((l) => l.kind === "teacher_notification")
          .slice(0, 4)
          .map((l, i) => (
            <article key={i}>
              {l.title}
              <small>{when(l.date)}</small>
            </article>
          ))}
      </section>
    </div>
  );
}
export function Ledger({ api, data, refresh }) {
  const [q, find] = useState(""),
    [limit, more] = useState(30);
  const logs = data.logs.filter(
    (l) =>
      l.kind === "credit_log" &&
      [l.teacher, l.title, l.target].join(" ").toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <div className="tools">
        <Search />
        <label className="search">
          <input
            placeholder="Teacher, action or recipient"
            value={q}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        <small>{logs.length} transactions</small>
      </div>
      <section>
        {!logs.length && <p>No matching credit entries</p>}
        {logs.slice(0, limit).map((l) => (
          <article key={l.id} className="ledger">
            <div>
              <b>
                {l.title} {l.target && " → " + l.target}
              </b>
              <small>
                {l.teacher} · {when(l.date)}
              </small>
            </div>
            <b className={l.amount < 0 ? "danger" : "gain"}>
              {l.amount > 0 ? "+" : ""}
              {num(l.amount)}
            </b>
            <button
              aria-label="Delete entry"
              onClick={async () => {
                await api.deleteEntry(l.kind, l.id);
                refresh();
              }}
            >
              <Trash2 />
            </button>
          </article>
        ))}
      </section>
      {logs.length > limit && <button onClick={() => more(limit + 30)}>Load more</button>}
    </>
  );
}
export function Analytics({ api, data }) {
  const [period, set] = useState("week"),
    [role, change] = useState("teacher"),
    [key, select] = useState("__all__"),
    [q, filter] = useState(""),
    [point, focus] = useState(null);
  const all = useMemo(() => api.report(role, "__all__", period), [api, role, period, data]);
  const users = all?.userDirectory || [];
  const selected = users.find((u) => u.key === key);
  const report = useMemo(
    () => (selected ? api.report(role, key, period) : all),
    [api, role, key, period, all, selected],
  );
  if (!report) return <section>Usage data unavailable</section>;
  const teacher = role === "teacher";
  const {
    timeline,
    totalSeconds,
    totalCreditsSpent,
    totalCoinsEarned,
    totalCoinsSpent,
    rankedFeatures,
    creditActions,
  } = report;
  const metrics = teacher ? ["creditsSpent"] : ["coinsEarned", "coinsSpent"];
  const last = point ?? timeline.length - 1;
  const active = users.filter((u) => u.seconds || u.creditsSpent || u.coinsEarned || u.coinsSpent);
  const rows = users.filter((u) => u.name.toLowerCase().includes(q.trim().toLowerCase()));
  function graph(keys, title, format) {
    const max = Math.max(1, ...timeline.flatMap((t) => keys.map((k) => t[k])));
    return (
      <section>
        <header>
          <h3>{title}</h3>
          <small>{timeline[last]?.fullLabel}</small>
        </header>
        <h2>{keys.map((k) => format(timeline[last]?.[k] || 0)).join(" / ")}</h2>
        <div className="columns">
          {timeline.map((t, i) => (
            <button
              aria-label={t.fullLabel}
              key={t.key}
              aria-pressed={last === i}
              onClick={() => focus(i)}
            >
              {keys.map((k) => (
                <span key={k} style={{ height: Math.max(1, (t[k] / max) * 100) + "%" }} />
              ))}
            </button>
          ))}
        </div>
        <header>
          <small>{timeline[0]?.label}</small>
          <small>{timeline.at(-1)?.label}</small>
        </header>
      </section>
    );
  }
  return (
    <>
      <div className="tools">
        {["teacher", "student"].map((r) => (
          <button
            key={r}
            aria-pressed={r === role}
            onClick={() => {
              change(r);
              select("__all__");
              filter("");
            }}
          >
            {r === "teacher" ? "Teachers" : "Students"}
          </button>
        ))}
        <label className="search">
          <Search />
          <input placeholder="Find by name" value={q} onChange={(e) => filter(e.target.value)} />
        </label>
        <select
          aria-label="Account"
          value={selected ? key : "__all__"}
          onChange={(e) => select(e.target.value)}
        >
          <option value="__all__">All ({users.length})</option>
          {users
            .filter((u) => rows.includes(u) || u === selected)
            .map((u) => (
              <option key={u.key} value={u.key}>
                {u.name}
              </option>
            ))}
        </select>
        <select
          aria-label="Report period"
          value={period}
          onChange={(e) => {
            set(e.target.value);
            focus(null);
          }}
        >
          <option value="week">7 days</option>
          <option value="month">30 days</option>
          <option value="year">12 months</option>
        </select>
      </div>
      <div className="stats">
        {[
          [Clock, "Active time", time(totalSeconds)],
          [
            Wallet,
            teacher ? "Credits spent" : "Coins earned",
            num(teacher ? totalCreditsSpent : totalCoinsEarned),
          ],
          [
            Activity,
            teacher ? "Top feature" : "Coins spent",
            teacher
              ? rankedFeatures.find((f) => f.seconds || f.visits)?.label || "—"
              : num(totalCoinsSpent),
          ],
          [
            Users,
            selected ? "Active days" : "Active accounts",
            selected ? selected.activeDaysCount : active.length + " / " + users.length,
          ],
        ].map(([Icon, title, value]) => (
          <section key={title}>
            <header>
              <small>{title}</small>
              <Icon />
            </header>
            <h3>{value}</h3>
          </section>
        ))}
      </div>
      <div className="grid">
        {graph(["seconds"], "Active time", time)}
        {graph(metrics, teacher ? "Credits spent" : "Earned / spent", num)}
        <section>
          <h3>Feature use</h3>
          {rankedFeatures.map((f) => (
            <article className="ledger" key={f.key}>
              <div>
                {f.label}
                <small>{f.visits} sessions</small>
              </div>
              <b>{time(f.seconds)}</b>
            </article>
          ))}
        </section>
        <section>
          <h3>{teacher ? "Credit activity" : "Coin activity"}</h3>
          {Object.entries(creditActions).map(([label, n]) => (
            <article key={label} className="ledger">
              <div>{label}</div>
              <b>{num(n)}</b>
            </article>
          ))}
          {!Object.keys(creditActions).length && <p>No transactions</p>}
        </section>
      </div>
      <section>
        <h3>Accounts</h3>
        {rows.map((u) => (
          <button
            className="row"
            key={u.key}
            onClick={() => {
              select(u.key);
              api.host.scrollTop = 0;
            }}
          >
            <div>
              {u.name}
              <small>
                {u.topFeatureLabel} · {u.activeDaysCount} active days
              </small>
            </div>
            {time(u.seconds)}
          </button>
        ))}
      </section>
    </>
  );
}
