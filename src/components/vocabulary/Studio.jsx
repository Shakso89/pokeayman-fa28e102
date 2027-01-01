import React, { useState as use, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Plus,
  Search,
  Gamepad2,
  LayoutGrid,
  List,
  Ellipsis,
  Presentation,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Copy,
  GripVertical,
  ImagePlus,
  Volume2,
  Maximize,
  Shuffle,
  Star,
  X,
  Check,
  ArrowUp,
  ArrowDown,
  Users,
  Play,
  ArrowRight,
  Library,
  Keyboard,
  Pause,
} from "lucide-react";

import { createPortal } from "react-dom";
import styles from "./studio.css?inline";
const uid = () => crypto.randomUUID();
const B = ({ title, children, ...p }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    data-icon-only={React.isValidElement(children) || undefined}
    {...p}
  >
    {children}
  </button>
);
function AiButton(props) {
  return (
    <B className="ai" {...props}>
      <svg
        className="ai-sparkle-icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813A3.75 3.75 0 007.466 7.89l.813-2.846A.75.75 0 019 4.5zM18 1.5a.75.75 0 01.728.568l.258 1.036c.236.94.97 1.674 1.91 1.91l1.036.258a.75.75 0 010 1.456l-1.036.258c-.94.236-1.674.97-1.91 1.91l-.258 1.036a.75.75 0 01-1.456 0l-.258-1.036a2.625 2.625 0 00-1.91-1.91l-1.036-.258a.75.75 0 010-1.456l1.036-.258a2.625 2.625 0 001.91-1.91l.258-1.036A.75.75 0 0118 1.5zM16.5 15a.75.75 0 01.712.513l.394 1.183c.15.447.5.799.948.948l1.183.395a.75.75 0 010 1.422l-1.183.395c-.447.15-.799.5-.948.948l-.395 1.183a.75.75 0 01-1.422 0l-.395-1.183a1.5 1.5 0 00-.948-.948l-1.183-.395a.75.75 0 010-1.422l1.183-.395c.447-.15.799-.5.948-.948l.395-1.183A.75.75 0 0116.5 15z"
        ></path>
      </svg>
      <span className="ai-btn-text">AI</span>
    </B>
  );
}
const Find = ({ q, set, placeholder }) => (
  <div className="find">
    <Search />
    <input
      type="search"
      placeholder={placeholder}
      aria-label={placeholder}
      value={q}
      onChange={(e) => set(e.target.value)}
    />
  </div>
);
// The iframe image observer cannot see inside a shadow root.
function CachedImage({ src }) {
  const image = useRef(null);
  useEffect(() => {
    const el = image.current,
      win = el.ownerDocument.defaultView;
    let live = true,
      url;
    const resolve = win.PokeGiphy?.resolveForDisplay;
    async function display() {
      const result = resolve ? await resolve(src) : src;
      if (!live || !result) return;
      if (typeof result === "string") el.src = result;
      else {
        url = win.URL.createObjectURL(result);
        el.src = url;
      }
    }
    el.removeAttribute("src");
    display().catch(() => {
      if (live) el.alt = "Media unavailable";
    });
    return () => {
      live = false;
      if (url) win.URL.revokeObjectURL(url);
    };
  }, [src]);
  return <img ref={image} alt="" />;
}
function MediaPicker({ host, word, pick }) {
  const [query, setQuery] = use(word.word),
    [kind, setKind] = use("photo"),
    [items, setItems] = use([]),
    [loading, setLoading] = use(false),
    [message, setMessage] = use(""),
    [next, setNext] = use(null);
  const request = useRef();
  useEffect(() => () => request.current?.abort(), []);
  async function search(type, page = 1) {
    request.current?.abort();
    const ctrl = (request.current = new AbortController());
    setKind(type);
    setNext(null);
    setMessage("");
    setLoading(false);
    if (page === 1) setItems([]);
    if (!query.trim()) return setMessage("Enter a search term");
    setLoading(true);
    try {
      const data = await host.searchMedia(query, type, page, ctrl.signal);
      if (ctrl.signal.aborted) return;
      const unique = new Map((page === 1 ? [] : items).map((p) => [p.ref, p]));
      for (const p of data.items) unique.set(p.ref, p);
      const rows = [...unique.values()].slice(0, 100);
      setItems(rows);
      if (!rows.length) setMessage("No matches. Try another word.");
      if (data.more && page < 5 && rows.length < 100) setNext(page + 1);
    } catch {
      if (!ctrl.signal.aborted) setMessage("Search unavailable. Try again.");
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(kind);
        }}
      >
        <input
          aria-label="Search media"
          type="search"
          autoFocus
          maxLength={100}
          value={query}
          onChange={(e) => {
            request.current?.abort();
            setLoading(false);
            setQuery(e.target.value);
            setNext(null);
            setItems([]);
            setMessage("");
          }}
        />
        <button className="accent" disabled={loading}>
          <Search />
          Search
        </button>
      </form>
      <div className="types">
        {Object.entries({
          photo: "Photos",
          illustration: "Clipart",
          all: "All",
          gif: "GIFs",
          sticker: "Stickers",
        }).map(([type, label]) => (
          <B key={type} aria-pressed={kind === type} onClick={() => search(type)}>
            {label}
          </B>
        ))}
      </div>
      <small role="status">
        {loading
          ? "Searching…"
          : message ||
            (items.length
              ? items.length + (items.length === 1 ? " result" : " results")
              : "Search to choose an image")}
      </small>
      {!!items.length && (
        <div className="gallery" data-kind={kind}>
          {items.map((item, index) => (
            <button
              type="button"
              key={item.ref}
              title={item.credit}
              aria-label={query.trim() + " · " + (index + 1)}
              aria-pressed={word.img === item.ref}
              onClick={() => pick(item.ref)}
            >
              <img loading="lazy" alt="" src={item.preview} />
              {word.img === item.ref && (
                <span>
                  <Check />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      {(next || word.img) && (
        <div className="media-footer">
          {word.img && (
            <B onClick={() => pick("")}>
              <Trash2 />
              Remove media
            </B>
          )}
          {next && <B onClick={() => search(kind, next)}>Load more</B>}
        </div>
      )}
    </>
  );
}
function Pic({ src, video }) {
  return src ? (
    video || src.startsWith("data:video") ? (
      <video src={src} muted playsInline autoPlay loop />
    ) : (
      <CachedImage src={src} />
    )
  ) : (
    <div className="blank">
      <BookOpen size={48} />
    </div>
  );
}
function Move({ items, change, i, children, cls }) {
  return (
    <div
      className={cls}
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        let n = e.dataTransfer.getData("text/plain");
        if (!items[n]) return;
        let a = [...items];
        a.splice(i, 0, ...a.splice(+n, 1));
        change(a);
      }}
    >
      {children}
    </div>
  );
}
const modes = ["Learn", "Guess", "Read", "Listen", "Sentence", "Spelling", "Quick review"];

function WordBank({ host, light, overlay }) {
  const [q, query] = use(""),
    [field, setField] = use("all"),
    [present, play] = use(null);
  const { win, schoolMode } = host;
  useEffect(() => {
    if (!present) return;
    const body = win.document.body,
      old = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      body.style.overflow = old;
      host.stop();
    };
  }, [present, win]);
  const shown = host.lists.filter((d) => {
    const fields = {
      list: d.name,
      teacher: d.author,
      word: d.words.map((w) => w.word).join(" "),
      room: d.room,
    };
    return (field === "all" ? Object.values(fields).join(" ") : fields[field])
      .toLocaleLowerCase()
      .includes(q.trim().toLocaleLowerCase());
  });
  return (
    <main className={"app bank " + (light ? "light" : "")}>
      <div className="heading">
        <h1>Word Bank</h1>
        <div className="grow" />
        {!schoolMode && (
          <>
            <B className="accent" onClick={() => host.click("open-create")}>
              <Plus />
              New list
            </B>
            <AiButton
              title="Generate vocabulary list with AI"
              onClick={() => host.click("open-ai")}
            />
          </>
        )}
      </div>
      <div className="toolbar panel">
        <div className="tabs">
          {["Mine", "School"].map((label, i) => (
            <B
              key={label}
              aria-pressed={schoolMode === !!i}
              className={schoolMode === !!i ? "active" : "plain"}
              onClick={() => host.click("mode-" + label.toLowerCase())}
            >
              {label}
            </B>
          ))}
        </div>
        <div className="grow" />
        <select aria-label="Search filter" value={field} onChange={(e) => setField(e.target.value)}>
          {Object.entries({
            all: "All fields",
            list: "List name",
            teacher: "Teacher",
            word: "Word",
            room: "Class or school",
          }).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <Find q={q} set={query} placeholder="Search lists" />
      </div>
      <div className="grid">
        {shown.map((d) => (
          <article key={d.id} className="card panel">
            <B
              className="cover"
              disabled={!d.words.length}
              title={"Present " + d.name}
              onClick={() => play(d)}
            >
              <Pic src={d.cover || d.words.find((w) => !w.video)?.img} />
              <span className="chip">{d.words.length} words</span>
            </B>
            <div className="meta">
              <B className="name" disabled={!d.words.length} onClick={() => play(d)}>
                {d.name}
              </B>
              {d.editable && (
                <B className="plain" title="Change cover" onClick={() => host.action("cover", d)}>
                  <ImagePlus />
                </B>
              )}
            </div>
            <small>
              {schoolMode && (
                <strong>
                  {d.author}
                  <br />
                </strong>
              )}
              {d.room}
            </small>
            <div className="actions">
              <B
                className="launch"
                title="Present"
                disabled={!d.words.length}
                onClick={() => play(d)}
              >
                <Presentation />
              </B>
              <B onClick={() => host.action("assign", d)}>Assign</B>
              {d.editable && (
                <>
                  <B title="Edit list" onClick={() => host.action("edit", d)}>
                    <Pencil />
                  </B>
                  <B
                    title="Delete list"
                    className="remove-bank"
                    onClick={(e) => host.action("delete", d, e.currentTarget)}
                  >
                    <Trash2 />
                  </B>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
      {!shown.length && (
        <div className="panel empty">
          {q ? "No matching lists" : schoolMode ? "No shared lists yet" : "No lists yet"}
        </div>
      )}
      {present && (
        <Overlay target={overlay} light={light}>
          <Stage
            host={host}
            d={present}
            i={0}
            speak={host.speak}
            exit={() => {
              if (win.document.fullscreenElement) win.document.exitFullscreen();
              play(null);
            }}
          />
        </Overlay>
      )}
    </main>
  );
}

function App({ host, light, overlay }) {
  const { win, lists: source, speak } = host;
  const [sort, rank] = use(() => {
    try {
      return JSON.parse(win.localStorage.getItem("vb-order:" + host.key)) || [];
    } catch {
      return [];
    }
  });
  function reorder(cards) {
    const ids = cards.map((c) => c.id);
    rank(ids);
    try {
      win.localStorage.setItem("vb-order:" + host.key, JSON.stringify(ids));
    } catch {
      toast("Order available for this session only");
    }
  }
  const pos = (id) => (sort.includes(id) ? sort.indexOf(id) : Infinity);
  const lists = [...source].sort((a, b) => pos(a.id) - pos(b.id));
  const [busy, setBusy] = use(false),
    [original, remember] = use(null),
    [filter, tab] = use("All lists"),
    [q, query] = use(""),
    [rows, layout] = use(false),
    [popup, show] = use(""),
    [msg, notify] = use(""),
    [sel, select] = use(0),
    [search, find] = use(""),
    [draft, set] = use(null),
    [present, play] = use(null),
    [marked, mark] = use([]),
    [target, choose] = use(null);
  const timer = useRef();
  function toast(t) {
    notify(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 2800);
  }

  async function attempt(fn) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast(e.message || "Please try again");
    } finally {
      setBusy(false);
    }
  }
  function action(op, d) {
    show("");
    attempt(() => host.action(op, d));
  }
  useEffect(() => {
    if (!present && !popup) return;
    const body = win.document.body,
      old = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      body.style.overflow = old;
    };
  }, [present, popup, win]);
  useEffect(() => () => host.stop(), []);
  function edit(d) {
    if (!d.editable) {
      start(d);
      return;
    }
    remember(d);
    set(structuredClone(d));
    select(0);
    find("");
    mark([]);
    show("");
    win.document.getElementById("vocabulary-studio")?.scrollIntoView({ block: "nearest" });
  }
  function start(d, i = 0) {
    if (!d.words.length || d.words.some((w) => !w.word.trim())) return toast("Add a word first");
    play({ d, i });
    show("");
    win.document.getElementById("vocabulary-studio")?.scrollIntoView({ block: "nearest" });
  }
  const words = draft?.words || [],
    w = words[sel],
    patch = (p) => set({ ...draft, ...p }),
    replace = (ws) => patch({ words: ws }),
    change = (p) => replace(words.map((x) => (x === w ? { ...x, ...p } : x)));

  function commit() {
    attempt(async () => {
      await host.write(draft, original);
      set(null);
      query("");
      tab("All lists");
      toast("List saved");
    });
  }
  function back() {
    if (JSON.stringify(draft) !== JSON.stringify(original)) show("Discard changes?");
    else set(null);
  }
  function add(text) {
    let a = text
      .split(/[,\n]/)
      .map((x) => x.trim())
      .filter(Boolean)
      .map((word) => ({
        word,
        id: uid(),
      }));
    if (!a.length) return;
    replace([...words, ...a]);
    select(words.length);
    show("");
    find("");
  }
  function pick(x) {
    select(words.indexOf(x));
  }
  function modal(name, d) {
    choose(d);
    show(name);
  }
  const groups = ["All lists", "In games", "Shared"];
  let shown = lists.filter(
    (d) =>
      (filter === groups[0] || d[filter === "Shared" ? "shared" : "game"]) &&
      [d.name, ...d.words.map((x) => x.word)].some((t) =>
        t.toLowerCase().includes(q.trim().toLowerCase()),
      ),
  );
  return (
    <div className={"app " + (light ? "light" : "")} aria-busy={busy} inert={busy}>
      {present ? (
        <Overlay target={overlay} light={light}>
          <Stage
            host={host}
            {...present}
            speak={speak}
            exit={() => {
              if (win.document.fullscreenElement) win.document.exitFullscreen();

              host.stop();
              play(null);
            }}
          />
        </Overlay>
      ) : !draft ? (
        <main>
          <div className="heading">
            <div>
              <div className="eyebrow">
                <Library /> Class library
              </div>
              <h1>Vocabulary</h1>
            </div>
            <div className="grow" />
            {host.canManage && (
              <>
                {" "}
                <B className="accent" onClick={() => show("New list")}>
                  <Plus />
                  New list
                </B>
                <AiButton
                  title="Generate vocabulary list with AI"
                  onClick={() => host.generate()}
                />
              </>
            )}{" "}
          </div>
          <div className="toolbar panel">
            <Find q={q} set={query} placeholder="Search lists or words" />
            <div className="tabs">
              {groups.map((g) => (
                <B key={g} className={filter === g ? "active" : "plain"} onClick={() => tab(g)}>
                  {g}
                </B>
              ))}
            </div>
            <div className="grow" />
            <B title={rows ? "Grid view" : "List view"} onClick={() => layout(!rows)}>
              {rows ? <LayoutGrid /> : <List />}
            </B>
          </div>
          <div className={"grid " + (rows ? "rows" : "")}>
            {shown.map((d) => (
              <Move key={d.id} cls="card panel" items={lists} i={lists.indexOf(d)} change={reorder}>
                <B className="cover" title={"Present " + d.name} onClick={() => start(d)}>
                  <Pic src={d.cover || d.words.find((x) => !x.video)?.img} />
                  <span className="chip">{d.words.length} words</span>
                  {d.shared && (
                    <span className="share">
                      <Users />
                      Shared
                    </span>
                  )}
                </B>
                <div className="meta">
                  <B className="name" onClick={() => start(d)}>
                    {d.name}
                  </B>
                  <B
                    className="plain"
                    title={"Options for " + d.name}
                    onClick={() => modal("List options", d)}
                  >
                    <Ellipsis />
                  </B>
                </div>
                <div className="actions">
                  <B
                    className="launch"
                    title="Present"
                    disabled={!d.words.length}
                    onClick={() => start(d)}
                  >
                    <Presentation />
                  </B>

                  {d.editable && (
                    <B title="Edit list" onClick={() => edit(d)}>
                      <Pencil />
                    </B>
                  )}
                  <B
                    title={d.game ? "Disable in games" : "Enable in games"}
                    aria-pressed={d.game}
                    className={d.game ? "on" : ""}
                    disabled={!host.canManage}
                    onClick={() => action("game", d)}
                  >
                    <Gamepad2 />
                  </B>
                </div>
              </Move>
            ))}
          </div>
          {!shown.length && (
            <div className="panel empty">
              No matching lists{" "}
              <B
                onClick={() => {
                  query("");
                  tab(groups[0]);
                }}
              >
                Clear filters
              </B>
            </div>
          )}
        </main>
      ) : (
        <main>
          <div className="heading">
            <B title="Back to library" onClick={back}>
              <ChevronLeft />
            </B>
            <input
              className="title"
              value={draft.name}
              readOnly={draft.game || draft.shared || draft.linked}
              title={
                draft.game || draft.shared || draft.linked
                  ? "Name locked while linked to games or shared"
                  : "List name"
              }
              aria-label="List name"
              onChange={(e) => patch({ name: e.target.value })}
            />
            <B className="save" onClick={commit}>
              <Check />
              Save
            </B>
            <B
              className="accent"
              title="Present"
              disabled={!words.length}
              onClick={() => start(draft, sel)}
            >
              <Presentation />
            </B>
          </div>
          <div className="editor">
            <aside className="panel">
              <div className="line">
                <h3>Words · {words.length}</h3>
                <B title="Add words" className="accent" onClick={() => show("Add words")}>
                  <Plus />
                </B>
              </div>
              <Find q={search} set={find} placeholder="Find a word" />
              <section>
                {words.map(
                  (x, i) =>
                    x.word.toLowerCase().includes(search.toLowerCase()) && (
                      <Move
                        cls={"word " + (x === w ? "chosen" : "")}
                        key={x.id}
                        i={i}
                        items={words}
                        change={(a) => {
                          replace(a);
                          select(a.indexOf(w));
                        }}
                      >
                        <GripVertical />
                        <B onClick={() => pick(x)}>
                          <Pic src={x.img} video={x.video} />
                          <span>{x.word || "Untitled"}</span>
                          {(!x.s || !x.img) && <b title="Missing image or sentence">!</b>}
                        </B>
                        <input
                          type="checkbox"
                          aria-label={"Select " + x.word}
                          checked={marked.includes(x.id)}
                          onChange={() =>
                            mark(
                              marked.includes(x.id)
                                ? marked.filter((id) => id !== x.id)
                                : [...marked, x.id],
                            )
                          }
                        />
                      </Move>
                    ),
                )}
              </section>
              {marked.length > 0 ? (
                <B onClick={() => show("Copy words")}>
                  <Copy />
                  Copy {marked.length} selected
                </B>
              ) : (
                <B className="add-words" onClick={() => show("Add words")}>
                  <Plus />
                  Add words
                </B>
              )}
            </aside>
            <article className="panel">
              {w ? (
                <>
                  <div className="line">
                    <div className="eyebrow">Live preview</div>
                    <div className="grow" />
                    {[-1, 1].map((n) => (
                      <B
                        key={n}
                        title={n < 0 ? "Move up" : "Move down"}
                        disabled={!words[sel + n]}
                        onClick={() => {
                          let a = [...words];
                          a.splice(sel + n, 0, ...a.splice(sel, 1));
                          replace(a);
                          select(sel + n);
                        }}
                      >
                        {n < 0 ? <ArrowUp /> : <ArrowDown />}
                      </B>
                    ))}

                    {(!original.words.some((x) => x.id === w.id) || w.removable) && (
                      <B title="Delete word" onClick={() => show("Delete word?")}>
                        <Trash2 />
                      </B>
                    )}
                  </div>
                  <div className="hero">
                    <Pic src={w.img} video={w.video} />
                    <B className="media" disabled={w.locked} onClick={() => show("Choose media")}>
                      <ImagePlus />
                      Media
                    </B>
                  </div>
                  <div className="preview">
                    {w.word}
                    <B title="Hear word" onClick={() => speak(w.word)}>
                      <Volume2 />
                    </B>
                  </div>
                  <div className="example">
                    <Sentence w={w} />
                  </div>
                  <div className="fields">
                    <label>
                      Word
                      <input
                        readOnly={w.locked}
                        value={w.word}
                        onChange={(e) => change({ word: e.target.value })}
                      />
                    </label>
                    <label>
                      Example sentence
                      <input
                        readOnly={w.locked}
                        value={w.s || ""}
                        onChange={(e) => change({ s: e.target.value })}
                      />
                    </label>
                  </div>
                  <div className="line">
                    <B title="Hear sentence" disabled={!w.s} onClick={() => speak(w.s)}>
                      <Volume2 />
                      Sentence
                    </B>

                    {w.locked ? (
                      <small>Legacy word · Duplicate the list to edit</small>
                    ) : (
                      <AiButton
                        title="Generate a sentence with AI"
                        disabled={!w.word.trim()}
                        onClick={() =>
                          attempt(async () => {
                            const s = await host.sentence(w.word, w.s);
                            if (s) change({ s });
                          })
                        }
                      />
                    )}
                  </div>
                </>
              ) : (
                <div className="empty">
                  <B onClick={() => show("Add words")}>Add your first word</B>
                </div>
              )}
            </article>
          </div>
        </main>
      )}

      {popup && (
        <Overlay target={overlay} light={light}>
          <div inert={busy}>
            <div
              className="shade"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) show("");
              }}
            >
              <div
                className={"dialog panel" + (popup === "Choose media" ? " picker" : "")}
                role="dialog"
                aria-label={popup}
                onKeyDown={(e) => {
                  if (e.key === "Escape") show("");
                }}
              >
                <div className="line">
                  <h2>{popup === "List options" ? target.name : popup}</h2>
                  <B title="Close" onClick={() => show("")}>
                    <X />
                  </B>
                </div>
                {popup === "New list" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      let name = e.target.elements.title.value.trim();

                      const button = e.nativeEvent.submitter || e.target.querySelector("button");
                      if (name)
                        attempt(async () => {
                          const created = await host.create(name, button);
                          if (created) edit(created);
                        });
                    }}
                  >
                    <input name="title" placeholder="List name" required autoFocus />
                    <button className="accent">Create list</button>
                  </form>
                )}
                {popup === "Add words" && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      add(e.target.elements.words.value);
                    }}
                  >
                    <textarea
                      name="words"
                      placeholder="One per line or separated by commas"
                      required
                      autoFocus
                    />
                    <button className="accent">Add to list</button>
                  </form>
                )}

                {popup === "List options" && (
                  <>
                    {target.editable && (
                      <>
                        <B onClick={() => edit(target)}>
                          <Pencil />
                          Edit list
                        </B>
                        <B onClick={() => action("cover", target)}>
                          <ImagePlus />
                          Change cover
                        </B>
                        <B onClick={() => action("share", target)}>
                          <Users />
                          Share
                        </B>
                        <B onClick={() => action("merge", target)}>Merge lists</B>
                        <B onClick={() => action("advanced", target)}>Advanced editor</B>
                      </>
                    )}
                    {host.canManage && (
                      <>
                        <B
                          onClick={() =>
                            attempt(async () => {
                              const copy = await host.create(
                                target.name + " · Copy",
                                win.document.createElement("button"),
                              );
                              if (copy) {
                                edit(copy);
                                set({
                                  ...copy,
                                  words: target.words.map((x) => ({
                                    ...x,
                                    id: uid(),
                                    locked: false,
                                    removable: false,
                                  })),
                                });
                              }
                            })
                          }
                        >
                          <Copy />
                          Duplicate
                        </B>
                        <B onClick={() => show("Remove list?")}>
                          <Trash2 />
                          {target.shared ? "Unshare" : "Remove from class"}
                        </B>
                      </>
                    )}
                  </>
                )}
                {popup === "Copy words" && (
                  <>
                    {!lists.some((l) => l.editable && l.id !== draft.id) && (
                      <p>Create another editable list first.</p>
                    )}
                    {lists
                      .filter((d) => d.editable && d.id !== draft.id)
                      .map((d) => (
                        <B
                          key={d.id}
                          onClick={() =>
                            attempt(async () => {
                              const copies = words
                                .filter((x) => marked.includes(x.id))
                                .map((x) => ({ ...x, id: uid(), locked: false, removable: false }));
                              await host.write({ ...d, words: [...d.words, ...copies] }, d);
                              mark([]);
                              show("");
                              toast("Copied to " + d.name);
                            })
                          }
                        >
                          {d.name}
                        </B>
                      ))}
                  </>
                )}
                {popup === "Choose media" && (
                  <MediaPicker
                    host={host}
                    word={w}
                    pick={(img) => {
                      change({ img, video: false });
                      show("");
                    }}
                  />
                )}
                {popup.endsWith("?") && (
                  <>
                    {popup === "Delete word?" && <p>Remove “{w.word}” from this list now?</p>}
                    <B
                      className="accent"
                      onClick={() =>
                        attempt(async () => {
                          if (popup === "Delete word?") {
                            const saved = original.words.some((x) => x.id === w.id);
                            if (saved && !(await host.removeWord(draft, w)))
                              throw Error("Could not delete word.");
                            if (saved)
                              remember({
                                ...original,
                                words: original.words.filter((x) => x.id !== w.id),
                              });
                            replace(words.filter((x) => x !== w));
                            mark(marked.filter((id) => id !== w.id));
                            select(Math.max(0, sel - 1));
                          } else if (popup === "Remove list?") await host.action("remove", target);
                          else set(null);
                          show("");
                        })
                      }
                    >
                      {popup.slice(0, -1)}
                    </B>
                  </>
                )}
              </div>
            </div>
          </div>
        </Overlay>
      )}
      {(msg || busy) && (
        <Overlay target={overlay} light={light}>
          <div className="toast" role="status">
            {busy ? "Working…" : msg}
          </div>
        </Overlay>
      )}
    </div>
  );
}
function Sentence({ w, hide }) {
  let s = w.s || "",
    i = s.toLowerCase().indexOf(w.word.toLowerCase());
  return !w.word || i < 0 ? (
    hide ? (
      "No matching example yet"
    ) : (
      s
    )
  ) : (
    <>
      {s.slice(0, i)}
      <strong>{hide ? "______" : s.slice(i, i + w.word.length)}</strong>
      {s.slice(i + w.word.length)}
    </>
  );
}

function Overlay({ target, light, children }) {
  return createPortal(
    <div className={"app floating " + (light ? "light" : "")}>{children}</div>,
    target,
  );
}
function Stage({ host, d, i, speak, exit }) {
  const window = host.win,
    document = window.document;
  const [a, order] = use(d.words),
    [idx, index] = use(i),
    [mode, choose] = use("Learn"),
    [level, step] = use(0),
    [stars, flag] = use([]),
    [auto, run] = use(true),
    [speed, seconds] = use(5),
    [help, tips] = use(false);
  const w = a[idx],
    quick = mode === "Quick review",
    guess = mode === "Guess",
    listen = mode === "Listen",
    read = mode === "Read",
    gap = mode === "Sentence",
    spell = mode === "Spelling",
    full = mode === "Learn" || quick,
    answer = full || level > 0,
    example = full || level === 2 || (level === 1 && gap);
  function go(n) {
    host.stop();
    index((n + a.length) % a.length);
    step(0);
  }
  function reveal() {
    if (example || (answer && !w.s)) go(idx + 1);
    else step(level + 1);
  }
  function screen() {
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()
    )?.catch(() => {});
  }
  useEffect(() => {
    if (listen) speak(w.word);
  }, [listen, w]);
  useEffect(() => {
    if (!quick || !auto || help) return;
    let t = setTimeout(() => go(idx + 1), speed * 1000);
    return () => clearTimeout(t);
  }, [idx, mode, auto, speed, help, w]);
  useEffect(() => {
    function key(e) {
      const element = e.composedPath()[0];
      if (e.key === "Enter" && element.tagName === "BUTTON" && element.matches(":focus-visible"))
        return;
      if (["INPUT", "SELECT"].includes(element.tagName) || e.altKey || e.ctrlKey || e.metaKey)
        return;
      const f = {
        " ": reveal,
        ArrowRight: () => go(idx + 1),
        ArrowLeft: () => go(idx - 1),
        Enter: () => speak(w.word),
        r: () => speak(w.word),
        f: screen,
        Escape: help ? () => tips(false) : exit,
      }[e.key];
      if (f) {
        e.preventDefault();
        f();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main className="stage">
      <div className="line">
        <B title="Exit presentation" onClick={exit}>
          <ChevronLeft />
        </B>
        <h2>{d.name}</h2>
        <div className="grow" />
        <select
          aria-label="Mode"
          value={mode}
          onChange={(e) => {
            choose(e.target.value);
            step(0);
            run(true);
            e.target.blur();
          }}
        >
          {modes.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <B title="Shortcuts" onClick={() => tips(!help)}>
          <Keyboard />
        </B>
        <B title="Fullscreen" onClick={screen}>
          <Maximize />
        </B>
      </div>
      <div className="track">
        {a.map((x, j) => (
          <B
            key={x.id}
            title={"Card " + (j + 1)}
            className={j === idx ? "current" : stars.includes(x.id) ? "starred" : ""}
            onClick={() => go(j)}
          />
        ))}
      </div>
      {help && (
        <div className="line panel keys">
          Space · Reveal / next　 ← → · Navigate　 Enter / R · Listen　 F · Fullscreen　 Esc · Back{" "}
          <B onClick={() => tips(false)}>
            <X />
          </B>
        </div>
      )}
      <section className="slide panel" key={w.id + mode}>
        <div className="line">
          <small>
            {idx + 1} / {a.length}
          </small>
          <div className="grow" />
          {quick && (
            <>
              <select
                aria-label="Seconds per card"
                value={speed}
                onChange={(e) => {
                  seconds(+e.target.value);
                  e.target.blur();
                }}
              >
                {[3, 5, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}s
                  </option>
                ))}
              </select>
              <B onClick={() => run(!auto)}>{auto ? <Pause /> : <Play />}</B>
            </>
          )}
          <B
            title="Mark for review"
            onClick={() =>
              flag(stars.includes(w.id) ? stars.filter((id) => id !== w.id) : [...stars, w.id])
            }
          >
            <Star fill={stars.includes(w.id) ? "#f3bf47" : "none"} />
          </B>
        </div>
        <div className="focus" onClick={reveal}>
          {(answer || guess || spell) && w.img && (
            <div className="visual">
              <Pic src={w.img} video={w.video} />
            </div>
          )}
          {listen && !answer && (
            <B
              className="sound"
              onClick={(e) => {
                e.stopPropagation();
                speak(w.word);
              }}
            >
              <Volume2 />
              Listen
            </B>
          )}
          {gap && !answer ? (
            <h1>
              <Sentence w={w} hide />
            </h1>
          ) : (
            <h1 key={level}>
              {answer || read
                ? w.word
                : spell
                  ? Array.from(w.word)
                      .map((c, j) => (j % 2 ? "_" : c))
                      .join(" ")
                  : guess && !w.img
                    ? "Listen and guess"
                    : guess
                      ? "What is it?"
                      : "What did you hear?"}
            </h1>
          )}
          {example && w.s && (
            <div className="sentence">
              <Sentence w={w} />
              <B
                title="Listen to example"
                onClick={(e) => {
                  e.stopPropagation();
                  speak(w.s);
                }}
              >
                <Volume2 />
              </B>
            </div>
          )}
        </div>
      </section>
      <div className="controls">
        <B title="Previous" onClick={() => go(idx - 1)}>
          <ChevronLeft />
        </B>
        <B
          title="Shuffle"
          onClick={() => {
            let b = [...a];
            for (let j = b.length - 1; j > 0; j--) {
              let k = Math.floor(Math.random() * (j + 1));
              [b[j], b[k]] = [b[k], b[j]];
            }
            order(b);
            go(0);
          }}
        >
          <Shuffle />
        </B>
        <B className="accent" onClick={reveal}>
          {example || (answer && !w.s) ? (
            <>
              <ArrowRight />
              Next
            </>
          ) : answer ? (
            "Example"
          ) : read ? (
            "Picture"
          ) : (
            "Reveal"
          )}
        </B>
        <B title="Hear word" onClick={() => speak(w.word)}>
          <Volume2 />
        </B>
        <B title="Next card" onClick={() => go(idx + 1)}>
          <ChevronRight />
        </B>
      </div>
    </main>
  );
}
const mounted = new WeakMap();
export function mountClassVocabulary(node, host) {
  const doc = node.ownerDocument;
  const tab = node.parentElement;
  if (!node.isConnected) return;
  let state = mounted.get(node);
  if (!state) {
    const overlay = doc.createElement("div");
    doc.body.append(overlay);
    function surface(el) {
      const shadow = el.attachShadow({ mode: "open" });
      const css = doc.createElement("style");
      css.textContent = styles;
      const view = doc.createElement("div");
      shadow.append(css, view);
      return view;
    }
    const target = surface(overlay);
    const fallback = () => {
      if (host.bank) {
        tab.querySelector("#teacher-vb-lists-status").textContent =
          "Word Bank unavailable. Please refresh.";
        return;
      }
      tab.querySelector("#vocabulary-classic").style.display = "contents";
      node.hidden = true;
    };
    const root = createRoot(surface(node), { onUncaughtError: fallback });
    state = { root, target, host };
    mounted.set(node, state);
    const draw = () => {
      const light = doc.body.matches('.ts-bright,.light,[data-theme="light"]');
      const View = state.host.bank ? WordBank : App;
      root.render(<View key={state.host.key} light={light} host={state.host} overlay={target} />);
    };
    state.draw = draw;
    const observer = new host.win.MutationObserver(draw);
    observer.observe(doc.body, { attributes: true, attributeFilter: ["class", "data-theme"] });
    host.win.addEventListener(
      "pagehide",
      (e) => {
        if (!e.persisted) {
          observer.disconnect();
          root.unmount();
          overlay.remove();
        }
      },
      { once: true },
    );
  }
  node.hidden = false;
  state.host = host;
  state.draw();
  if (host.bank) {
    tab.querySelector(".bank-toolbar").style.setProperty("display", "none", "important");
    return;
  }
  tab.querySelector("#vocabulary-classic").style.setProperty("display", "none", "important");
}
