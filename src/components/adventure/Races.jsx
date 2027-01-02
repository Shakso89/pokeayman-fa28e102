import React, { useState } from "react";

export function Artwork({ item }) {
  return (
    <img
      className="race-art"
      loading="lazy"
      alt=""
      src={
        "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@2.0.0/sprites/pokemon/other/official-artwork/" +
        item.id +
        ".png"
      }
      onError={(e) => {
        if (e.currentTarget.src.includes("jsdelivr"))
          e.currentTarget.src =
            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/" +
            item.id +
            ".png";
      }}
    />
  );
}

export function RaceProgress({ daily, admin = false }) {
  return (
    <section className="box panel">
      <div className="row">
        <h2>{admin ? "Live challenges" : "My pieces"}</h2>
        <strong className="right">{daily.races.length}</strong>
      </div>
      <small>
        {admin
          ? "All classes · First to the target wins. Other students transfer one piece for every two to the next challenge."
          : "Finish all three steps for one random piece a day. If someone wins, every pair becomes one piece for the next challenge."}
      </small>
      <div className="race-list">
        {daily.races.map((r) => {
          const value = admin ? r.lead || 0 : r.pieces;
          return (
            <article key={r.seq}>
              <Artwork item={r} />
              <div>
                <strong>{r.name}</strong>
                <progress aria-label={r.name} value={value} max={r.goal} />
                <small>
                  {admin && (
                    <>
                      {r.roomCount == null
                        ? "All schools"
                        : r.roomCount + (r.roomCount === 1 ? " class" : " classes")}{" "}
                      ·{" "}
                    </>
                  )}
                  {admin ? r.players + " players · Lead " : null}
                  {value} / {r.goal} pieces
                </small>
              </div>
            </article>
          );
        })}
      </div>
      {!daily.races.length && (
        <small>
          {admin ? "Choose a prize from the shop to start." : "No open challenges yet."}
        </small>
      )}
      {daily.carry > 0 && <b>{daily.carry} pieces saved for the next challenge</b>}
    </section>
  );
}

export function Races({ context, cls }) {
  const { daily, send, names, audience, audienceLabel } = context;
  const catalog = context.getShop?.() ?? context.catalog ?? [];
  const [query, search] = useState(context.initialPrize ? String(context.initialPrize) : ""),
    [choice, select] = useState(context.initialPrize ?? null),
    [goal, setGoal] = useState("20"),
    [busy, lock] = useState(false),
    [notice, say] = useState("");
  const ready = Array.isArray(daily?.races) && Array.isArray(daily?.taken);
  const reserved = new Set(ready ? daily.races.map((r) => Number(r.id)) : []);
  const taken = new Set(ready ? daily.taken.map(Number) : []);
  function reason(c) {
    if (reserved.has(+c.id)) return "In challenge";
    if (c.owned) return "Owned";
    if (taken.has(+c.id)) return "Unavailable";
    if (!Number.isSafeInteger(c.price) || c.price < 0) return "Price unavailable";
    return "";
  }
  const stock = catalog.filter((c) => !reason(c));
  const term = query.trim().toLowerCase();
  const list = term
    ? catalog.filter((c) => c.name.toLowerCase().includes(term) || String(c.id) === term)
    : [...stock, ...catalog.filter((c) => reason(c))];
  const [page, changePage] = useState(0);
  const current = Math.min(page, Math.max(0, Math.ceil(list.length / 8) - 1));
  const visible = list.slice(current * 8, current * 8 + 8);
  const prize = ready && visible.find((c) => c.id === choice && !reason(c));
  async function launch(e) {
    e.preventDefault();
    if (!prize || busy) return;
    const latest =
      context.getShop?.().find((c) => c.id === prize.id) ?? (!context.getShop ? prize : null);
    if (!latest || reason(latest) || latest.price !== prize.price) {
      select(null);
      say("Shop stock or price changed. Check the prize again.");
      return;
    }
    lock(true);
    try {
      const next = await send("launch", { audience, item: latest, goal: Number(goal) });
      say(
        next
          ? prize.name + " · Challenge added"
          : "Could not reserve this prize. Check available stock.",
      );
      if (next) {
        search("");
        select(null);
      }
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <form className="panel box race-maker" onSubmit={launch}>
        <div className="row wrap">
          <h2>Shop prizes</h2>
          <strong>{audienceLabel}</strong>
          <small className="right">
            {ready && stock.length + " available / "}
            {catalog.length} in shop
          </small>
        </div>
        {(!ready || !catalog.length) && (
          <div className="row wrap" role="alert">
            <span>
              {!catalog.length
                ? "Could not load the shop."
                : "Could not verify ownership and reservations. Starting a challenge is paused."}
            </span>
            <button type="button" onClick={() => send("read")}>
              Retry
            </button>
          </div>
        )}
        <div className="race-columns">
          <div>
            <input
              type="search"
              placeholder="Search by name or number"
              aria-label="Search shop"
              value={query}
              onChange={(e) => {
                changePage(0);
                search(e.target.value);
                select(null);
              }}
            />
            <div className="race-pick">
              {visible.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  disabled={!ready || !!reason(c)}
                  aria-pressed={prize?.id === c.id}
                  onClick={() => select(c.id)}
                >
                  <Artwork item={c} />
                  <span>{c.name}</span>
                  <small className="shop-cost">
                    {Number.isSafeInteger(c.price)
                      ? c.price.toLocaleString("en-US") + " coins"
                      : ""}
                  </small>
                  {reason(c) && <small>{reason(c)}</small>}
                </button>
              ))}
            </div>
            {list.length > 8 && (
              <div className="row">
                <button
                  type="button"
                  disabled={!current}
                  onClick={() => {
                    select(null);
                    changePage(current - 1);
                  }}
                >
                  Previous
                </button>
                <small>
                  {current + 1} / {Math.ceil(list.length / 8)}
                </small>
                <button
                  type="button"
                  disabled={(current + 1) * 8 >= list.length}
                  onClick={() => {
                    select(null);
                    changePage(current + 1);
                  }}
                >
                  Next
                </button>
              </div>
            )}
            {!!catalog.length && !list.length && <p>No matches</p>}
          </div>
          <div className="race-focus">
            {!prize && <strong>Select an available prize</strong>}
            {prize && (
              <>
                <Artwork item={prize} />
                <h2>{prize.name}</h2>
                <strong className="shop-cost">
                  Shop price - {prize.price.toLocaleString("en-US")} coins
                </strong>
              </>
            )}
            <label>
              Pieces to win
              <input
                required
                type="number"
                min="1"
                max="1000"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </label>
            <button disabled={busy || !prize} className="action" type="submit">
              Start challenge
            </button>
            <small>Reserved in the shop until won</small>
          </div>
        </div>
        <div role="status">{notice}</div>
      </form>
      {ready && (
        <>
          <RaceProgress daily={daily} admin />
          <div className="panel box">
            <div className="row wrap">
              <h2>{audienceLabel || cls} · Daily adventure</h2>
              {audience && audience !== "class" ? (
                <>
                  {daily.audienceStats && (
                    <small role="status">
                      {daily.audienceStats.active} / {daily.audienceStats.total} classes active
                    </small>
                  )}
                  {[true, false].map((active) => (
                    <button
                      key={String(active)}
                      disabled={
                        daily.audienceStats &&
                        daily.audienceStats.active === (active ? daily.audienceStats.total : 0)
                      }
                      onClick={() =>
                        send("settings", {
                          audience,
                          active,
                          reward: daily.reward,
                          goal: daily.goal,
                        })
                      }
                    >
                      {active ? "Enable all" : "Pause all"}
                    </button>
                  ))}
                </>
              ) : (
                <button
                  className="right"
                  onClick={() =>
                    send("settings", {
                      audience,
                      active: !daily.active,
                      reward: daily.reward,
                      goal: daily.goal,
                    })
                  }
                >
                  {daily.active ? "Pause for class" : "Enable for class"}
                </button>
              )}
            </div>
            {audience && audience !== "class" && (
              <small>Select one class for teacher credits and activity.</small>
            )}
          </div>
          {!!daily.history?.length && (
            <div className="panel box">
              <h2>Recent winners</h2>
              {daily.history.map((h) => (
                <div className="record" key={h.finished}>
                  <Artwork item={h} />
                  {h.name}
                  <small>{h.goal} pieces</small>
                  <strong className="right">{names[h.winner] || "Another class"}</strong>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
