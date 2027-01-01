import { Artwork, Races, RaceProgress } from "./Races.jsx";
import React, { useState as state, useEffect } from "react";
import {
  LogOut,
  Headphones,
  House,
  BookOpen,
  Backpack,
  ShoppingBag,
  Sun,
  Moon,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Volume2,
  Star,
  Compass,
  Check,
  X,
  RotateCcw,
  Trophy,
  Coins,
  BookOpenCheck,
  GraduationCap,
  Flag,
  PencilLine,
  Sparkles,
  Layers,
  CheckCircle2,
  Map,
  Footprints,
  UserRound,
} from "lucide-react";
const pets = ["Pip", "Mint", "Berry"],
  colors = [
    ["#ff9837", "#e45121", "#107e75"],
    ["#57d6b7", "#168776", "#5246a7"],
    ["#b9a0ff", "#8053cd", "#d64669"],
  ];
function Fox({ id = 0 }) {
  const [c, d, sc] = colors[id];
  return (
    <svg viewBox="0 0 310 300" className="fox" aria-label={pets[id]} role="img">
      <ellipse cx="163" cy="280" rx="116" ry="13" fill="#092c39" opacity=".25" />
      <g stroke="#502d35" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path fill={c} d="M183 258Q210 196 232 189T286 134Q321 203 266 254Q227 285 183 258" />
        <path fill="#fff2d5" d="M227 193Q264 178 286 134Q308 179 288 220L262 200L262 214Z" />
        <path fill={d} d="M100 197Q72 242 92 270H209Q233 238 190 187Z" />
        <ellipse cx="111" cy="268" rx="29" ry="14" fill="#663c39" />
        <ellipse cx="192" cy="268" rx="29" ry="14" fill="#663c39" />
        <ellipse cx="150" cy="238" rx="42" ry="32" fill="#fff3d9" />
        <path
          fill={c}
          d="M108 194Q49 132 42 174Q41 201 103 226M184 210Q192 209 210 243Q215 264 193 262Q177 258 166 232"
        />
        <g fill="#633d3d">
          <path d="M69 161Q40 137 39 170Q38 193 57 199Q78 196 69 161" />
          <path d="M183 248Q195 231 210 241Q220 260 201 264Q186 264 183 248" />
        </g>
        <path
          fill={sc}
          d="M98 180Q54 201 25 230L61 231L54 253Q97 235 126 199M80 175Q144 196 214 173L208 206L150 234L85 206Z"
        />
        <circle cx="150" cy="211" r="14" fill="#ffce49" />
        <path
          stroke="none"
          fill="#fff9cf"
          d="M150 199L154 208L162 211L154 214L150 223L146 214L138 211L146 208Z"
        />
        <g transform="rotate(-6 150 125)">
          <path
            fill={c}
            d="M64 111Q39 56 49 12Q86 17 121 57L151 54L142 41Q164 40 183 58Q216 20 257 13Q264 59 239 108L257 143L245 142L260 160Q230 204 153 204Q73 204 44 160L58 144L44 143Z"
          />
          <path
            fill="#894346"
            stroke="none"
            d="M71 90Q58 63 62 33Q89 43 106 68ZM201 68Q222 44 244 35Q245 65 231 89Z"
          />
          <path fill="#ffb08c" stroke="none" d="M78 87L75 59L99 73ZM209 73L234 57L227 86Z" />
          <path
            fill="#fff4dc"
            stroke="none"
            d="M49 160Q94 126 152 155Q209 126 255 160Q222 202 151 201Q80 201 49 160"
          />
          {[103, 199].map((x) => (
            <g key={x} stroke="none">
              <ellipse cx={x} cy="126" rx="13" ry="18" fill="#362431" />
              <circle cx={x - 4} cy="120" r="5" fill="white" />
              <circle cx={x + 4} cy="134" r="2.6" fill="#e39869" />
              <ellipse cx={x + (x < 150 ? -18 : 18)} cy="151" rx="14" ry="7" fill="#ff9782" />
              <ellipse cx={x} cy="93" rx="10" ry="5" fill="#fff1d6" />
            </g>
          ))}
          <path d="M140 146Q151 140 162 146Q151 160 140 146" fill="#392631" />
          <path d="M131 158Q151 167 171 158Q152 194 131 158" fill="#fc8986" strokeWidth="4" />
        </g>
      </g>
    </svg>
  );
}
function ListeningLists({ lists, ids, send }) {
  const [selection, setSelection] = state(ids);
  const [status, notify] = state("");
  const words = lists.filter((l) => selection.includes(l.id)).flatMap((l) => l.words);
  const count = new Set(words.map((w) => w.vocab_word.trim().toLowerCase())).size;
  return (
    <section className="panel box">
      <div className="row wrap">
        <h2>Daily listening</h2>
        <small className="right">3 words a day</small>
      </div>
      <div className="vb-select">
        <button
          type="button"
          aria-pressed={!selection.length}
          onClick={() => {
            setSelection([]);
            notify("");
          }}
        >
          All game lists
        </button>
        {lists.map((l) => (
          <button
            type="button"
            key={l.id}
            aria-pressed={selection.includes(l.id)}
            onClick={() => {
              notify("");
              setSelection(
                selection.includes(l.id)
                  ? selection.filter((id) => id !== l.id)
                  : [...selection, l.id],
              );
            }}
          >
            <span>{l.title}</span>
            <small>{l.words.length} pictures</small>
          </button>
        ))}
      </div>
      <div className="row wrap">
        <small role="status">
          {status ||
            (selection.length
              ? count < 3
                ? "Select at least 3 different picture words"
                : count + " picture words"
              : "Rotates daily")}
        </small>
        <button
          className="action right"
          disabled={!!selection.length && count < 3}
          onClick={async () => {
            const r = await send("words", { group: -1, listIds: selection });
            notify(r ? "Saved" : "Could not save");
          }}
        >
          Save listening
        </button>
      </div>
    </section>
  );
}
function StudentPortrait({ id, name }) {
  const [failed, setFailed] = state(false);
  if (!id || failed)
    return <span className="avatar-letter">{Array.from(name || "?")[0]?.toUpperCase()}</span>;
  return (
    <img
      className="student-portrait"
      alt={name + " avatar"}
      src={
        "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@2.0.0/sprites/pokemon/other/official-artwork/" +
        id +
        ".png"
      }
      onError={(e) => {
        if (e.currentTarget.src.includes("jsdelivr"))
          e.currentTarget.src =
            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/" +
            id +
            ".png";
        else setFailed(true);
      }}
    />
  );
}
function Scene({ dark, portrait, reward }) {
  return (
    <div className="scene">
      <svg viewBox="0 0 760 300" preserveAspectRatio="xMidYMid slice" className="land">
        <circle cx="565" cy="86" r="75" fill="#fffbd3" opacity=".18" />
        <circle cx="565" cy="86" r="56" fill="#fffbd3" opacity=".94" />
        <path
          fill="#fff"
          opacity=".55"
          d="M290 91Q294 77 315 76Q331 34 367 69Q387 64 404 91ZM605 110Q619 85 644 92Q663 64 689 90Q712 89 718 110Z"
        />
        <path
          fill={dark ? "#42628a" : "#73c5bc"}
          d="M0 245L215 108L292 186L422 54L564 222L689 104L772 196V300H0"
        />
        <path fill="#e9fff8" opacity=".85" d="M364 113L422 54L476 118L435 99L419 119L401 97Z" />
        <path fill={dark ? "#25496a" : "#3faaa0"} d="M0 256Q230 126 387 173T766 132V300H0" />
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            transform={
              "translate(" +
              i * 35 +
              " " +
              (142 + Math.sin(i) * 24) +
              ") scale(" +
              (1 + (i % 3) * 0.35) +
              ")"
            }
            fill={dark ? "#173654" : "#177b75"}
            d="M0 0L-15 39H-8L-22 67H-12L-28 98H27L11 67H20L7 39H15Z"
          />
        ))}
        <path fill={dark ? "#132f4c" : "#126260"} d="M0 240Q235 206 422 242T760 200V300H0" />
        <ellipse cx="566" cy="307" rx="200" ry="60" fill={dark ? "#2c6167" : "#84c976"} />
        {[
          [377, 148, 1],
          [665, 60, 0.9],
          [699, 150, 1.4],
          [489, 45, 0.7],
          [415, 209, 0.6],
        ].map(([x, y, s]) => (
          <path
            key={x}
            transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
            fill="#ffed91"
            d="M0 -14L4 -4L11 0L4 4L0 14L-4 4L-11 0L-4 -4Z"
          />
        ))}
      </svg>
      <div className="buddy">{portrait ?? <RewardArt index={reward} />}</div>
    </div>
  );
}
const animals = ["fox", "tiger", "lion", "deer", "elephant"];
const defaults = [
  animals.map((a, i) => [
    a,
    "What is it?",
    [a, animals[(i + 2) % 5], animals[(i + 1) % 5]],
    "A " + a + " lives in the wild.",
  ]),
  [
    ["fox", "The fox ___ orange.", ["is", "are", "am"], "The fox is orange."],
    ["tiger", "Tigers ___ stripes.", ["have", "has", "is"], "Tigers have stripes."],
    ["elephant", "An elephant ___ big ears.", ["has", "have", "are"], "An elephant has big ears."],
  ],
  [
    ["lion", "Which animal has a mane?", ["lion", "deer", "fox"], "A lion has a mane."],
    ["deer", "Choose the correct spelling.", ["deer", "dear", "dere"], "Deer"],
    [
      "tiger",
      "Which sentence is right?",
      ["It is a tiger.", "It are a tiger.", "It am a tiger."],
      "It is a tiger.",
    ],
  ],
];
function speak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.82;
  const voice = speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith("en"));
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

import {
  ShieldCheck,
  Wallet,
  Blocks,
  Users,
  BookMarked,
  ChartNoAxesColumn,
  CalendarDays,
  Settings2,
  ChevronDown,
  Gift,
  NotebookPen,
  ReceiptText,
  Send,
  Plus,
  Lock,
  Flame,
  BadgeCheck,
  Target,
  School,
  ClipboardCheck,
  ChevronLeft,
} from "lucide-react";
import {
  submit,
  discover,
  reserved,
  spent,
  balance,
  log,
  waiting,
  initialStudent,
  lessonFromWords,
} from "./model.js";
const roles = ["Admin", "Teacher", "Student"];
const panels = [
  ["Challenges", "Credits", "Activity"],
  ["Assignments", "Progress", "Budget", "Activity"],
  ["Home", "Learn", "My Pokémon"],
];
const symbols = [
  [Compass, Wallet, ReceiptText],
  [ClipboardCheck, ChartNoAxesColumn, Wallet, ReceiptText],
  [House, BookOpen, Backpack],
];
const types = ["Vocabulary", "Grammar", "Questions"],
  defaultTitles = ["Wild Animals", "One or many?", "Animal Quiz"],
  icons = [BookOpen, NotebookPen, Trophy];
defaults[0] = defaults[0].slice(0, 3);
const steps = ["Learn", "Practice", "Listen"],
  rewards = ["Eevee", "Pikachu", "Bulbasaur"];
function RewardArt({ index }) {
  return (
    <img
      className="sticker"
      src={
        "/pokeayman/assets/avatars/" +
        ["eevee-cute.png", "pikachu-happy-lightning.png", "bulbasaur-winking-cute.png"][index]
      }
      alt={rewards[index]}
    />
  );
}
function Card({ icon: Icon, label, value, note }) {
  return (
    <div className="panel stat">
      <span>
        <Icon size={19} />
        {label}
      </span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
function Primary({ children, ...props }) {
  return (
    <button className="action" {...props}>
      {children}
      <ArrowRight size={17} />
    </button>
  );
}
function Tabs({ options, index, onChange }) {
  return (
    <div className="switch">
      {options.map((t, i) => (
        <button key={t} className={i === index ? "current" : ""} onClick={() => onChange(i)}>
          {t}
        </button>
      ))}
    </div>
  );
}
export function Adventure({ context }) {
  const { roster, names, wallets, collection, local, initialRole, initialPage, storage, key } =
    context;
  const classes = Object.keys(roster),
    ids = Object.values(roster).flat();
  const display = (id) => names[id] || id;
  const fresh = () => ({
    day: 1,
    credits: context.credits,
    ceiling: 150,
    limits: Object.fromEntries(classes.map((c) => [c, 80])),
    active: true,
    reward: 0,
    goal: 3,
    students: Object.fromEntries(ids.map((id) => [id, initialStudent()])),
    work: [],
    history: [],
    events: [],
    drafts: {},
  });
  function read() {
    const saved = JSON.parse(storage.getItem(key) || "null") || fresh();
    for (const id of ids) saved.students[id] ??= initialStudent();
    return saved;
  }

  const { daily, send, cloud } = context;
  const ws = daily?.workspace;
  const listeningLists = context.listeningLists || [];
  const selectedIds = ws?.listIds || [];
  const dailyWords = selectedIds.length
    ? listeningLists.filter((l) => selectedIds.includes(l.id)).flatMap((l) => l.words)
    : context.words[classes[0]] || [];
  const [picked, pick] = state([0]);
  const races = daily?.races;
  const [draw, setDraw] = state(null);
  const teacher = ws?.teachers?.find((t) => t.id === ws.teacher)?.name || context.teacher;
  const [source, chooseSource] = state(0);
  const [pending, waitForServer] = state(false);
  const [practiceResult, setPracticeResult] = state(null);
  const requestLock = React.useRef(false);
  async function save(action, data, done) {
    if (requestLock.current) return;
    requestLock.current = true;
    waitForServer(true);
    try {
      const reply = await send(action, { ...data, requestId: crypto.randomUUID() });
      if (reply) done?.(reply);
      else F("Couldn’t save. Check your budget and refresh the class.");
    } finally {
      requestLock.current = false;
      waitForServer(false);
    }
  }
  const [savedState, set] = state(read),
    [role, R] = state(initialRole),
    [p, P] = state(initialPage),
    [cls, C] = state(classes[0]),
    [name, N] = state(ids[0]),
    [dark, D] = state(context.dark ?? new URL(location.href).searchParams.get("theme") === "dark"),
    [modal, M] = state(""),
    [type, T] = state(0),
    [target, U] = state("All"),
    [pay, B] = state(10),
    [task, A] = state(null),
    [msg, F] = state(""),
    [focus, H] = state(null),
    [tab, V] = state(0);
  const s = daily
    ? {
        ...savedState,
        ...(ws
          ? {
              credits: ws.credits,
              ceiling: ws.ceiling,
              limits: { [cls]: ws.limit },
              history: ws.history.map((h) => ({ ...h, cls })),
              events: ws.events.map((e) => ({ ...e, cls })),
            }
          : {}),
        work: (ws ? ws.work.map((j) => ({ ...j, cls })) : savedState.work).map((j) =>
          j.end < daily.ordinal ? { ...j, closed: true } : j,
        ),
        active:
          daily.active &&
          (!races || role !== 2 || !!races.length) &&
          (!ws ||
            role !== 2 ||
            !!lessonFromWords(selectedIds.length ? dailyWords : context.words[cls] || [])),
        goal: daily.goal,
        reward: daily.reward,
        day: daily.ordinal,
        students: Object.fromEntries(
          ids.map((id) => [
            id,
            {
              ...savedState.students[id],
              ...daily.students[id],
              ...(ws && role === 2 ? { buddy: ws.buddy } : {}),
            },
          ]),
        ),
      }
    : savedState;
  const lesson = lessonFromWords(selectedIds.length ? dailyWords : context.words[cls] || []);
  const titles = ws
    ? ["Vocabulary", "Grammar", "Questions"]
    : lesson
      ? [context.listName || "Class vocabulary", "Word builder", "Vocabulary quiz"]
      : defaultTitles;
  const pool = lesson ? Object.keys(lesson.images) : [...animals, "whale"];
  const groups = Array.from({ length: Math.ceil(pool.length / 3) }, (_, i) =>
    Array.from({ length: 3 }, (_, k) => pool[(i * 3 + k) % pool.length]),
  );
  const dayLabel = (n) => (daily ? new Date(n * 86400000).toISOString().slice(0, 10) : "Day " + n);
  const groupIndex = daily ? daily.group : s.listenGroup?.[cls] || 0;
  const selected = groups[groupIndex] || groups[(daily?.ordinal || 0) % groups.length];
  const listening = selected.map((_, i) => selected[(i + (daily?.ordinal || 0)) % 3]);
  const rounds = listening.map((word, i) => [
    word,
    "Which picture did you hear?",
    [word, listening[(i + 1) % 3], listening[(i + 2) % 3]],
    word,
  ]);
  const learning = rounds.map(([word, , opts]) => [word, "What is it?", opts, word]);
  const practice = learning.map(([word, , opts]) => [
    word,
    "Complete: " + word.replace(/[^ ]/gu, (c, i) => (i % 2 ? c : "_")),
    opts,
    word,
  ]);
  const sets = daily
    ? [learning, practice, learning, rounds]
    : [lesson?.rounds || defaults[0], defaults[1], defaults[2], rounds];
  const sources = context.sources || [[], [], []];
  const choices = sources[type] || [];
  const vocabulary = !!ws && type === 0;
  const chosen = vocabulary
    ? {
        title: picked
          .map((i) => choices[i]?.title)
          .filter(Boolean)
          .join(" + "),
        questions: picked.flatMap((i) => choices[i]?.questions || []),
      }
    : choices[source];
  const total = task?.questions?.length ?? 3;
  const audio = React.useRef(null);
  useEffect(() => () => audio.current?.pause(), []);
  const [heard, setHeard] = state(false);
  function playWord(word) {
    audio.current?.pause();
    const mark = () => setHeard(true);
    const fallback = () => {
      if (!window.speechSynthesis) return F("English audio unavailable. Try another browser.");
      speechSynthesis.cancel();
      const voice = new SpeechSynthesisUtterance(word);
      voice.lang = "en-US";
      voice.rate = 0.82;
      voice.onend = mark;
      voice.onerror = () => F("Check your device’s English voice and try again.");
      speechSynthesis.speak(voice);
    };
    if ((cloud && !context.preview) || ![...animals, "whale"].includes(word)) return fallback();
    const player = new Audio("audio/" + word + ".wav");
    audio.current = player;
    player.onended = mark;
    player.play().catch(fallback);
  }
  function pieces(st) {
    return (
      <div className="piece-strip" aria-label={st.pieces[s.reward] + " of " + s.goal + " pieces"}>
        {Array.from({ length: s.goal }, (_, k) => (
          <span
            key={k}
            className={st.unlocked.includes(s.reward) || k < st.pieces[s.reward] ? "filled" : ""}
          />
        ))}
      </div>
    );
  }
  const image = (a) => lesson?.images[a] || "img/" + a + ".jpg";
  const student = s.students[name] || initialStudent(),
    jobs = s.work.filter((j) => j.cls === cls),
    mine = jobs.filter((j) => j.names.includes(name) && waiting(j, name)),
    left = ws?.unlimited
      ? Infinity
      : ws
        ? Math.max(
            0,
            Math.min(ws.credits === -1 ? Infinity : ws.credits, ws.limit - ws.reserved - ws.spent),
          )
        : balance(s, cls),
    members = roster[cls].filter((n) => !s.students[n].missing),
    title = panels[role][p],
    avatarId = context.avatar;
  const portrait = <StudentPortrait key={avatarId || name} id={avatarId} name={display(name)} />;
  function close() {
    audio.current?.pause();
    M("");
    F("");
    window.speechSynthesis?.cancel();
  }
  function navigate(i, r = role) {
    audio.current?.pause();
    close();
    R(r);
    P(i);
    V(0);
    if (context.scrollHome) context.scrollHome();
    else window.scrollTo(0, 0);
  }
  function selectClass(c) {
    C(c);
    N(roster[c][0]);
    navigate(0);
  }
  function change(fn, notice = "") {
    const d = read();
    if (daily) {
      d.day = daily.ordinal;
      for (const j of d.work) if (j.end < d.day) j.closed = true;
    }
    if (fn(d) === false) return false;
    try {
      storage.setItem(key, JSON.stringify(d));
    } catch {
      F("Storage full. Try again.");
      return;
    }
    set(d);
    F(notice);
    return true;
  }
  useEffect(() => {
    const refresh = (e) => {
        if (e.key === key) {
          close();
          set(read());
        }
      },
      esc = (e) => {
        if (e.key === "Escape") close();
      };
    window.addEventListener("storage", refresh);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  function show(t) {
    F("");
    M(t);
  }
  function create(t = 0) {
    T(t);
    chooseSource(0);
    pick(sources[0]?.length ? [0] : []);
    U("All");
    B(Math.min(10, Math.floor(left / Math.max(1, members.length))));
    show("New assignment");
  }
  function finishJob(d, j, n) {
    if (!waiting(j, n)) return;
    log(d, "Released", j.title, j.pay, j.cls, n);
    delete d.drafts[j.id + n];
  }
  function nextDay() {
    change((d) => {
      d.day++;
      for (let st of Object.values(d.students)) {
        st.today = [];
        st.caught = false;
      }
      for (let j of d.work)
        if (!j.closed && j.end < d.day) {
          j.names.forEach((n) => finishJob(d, j, n));
          j.closed = true;
        }
      log(d, "Day", "New adventure");
    });
    close();
  }
  function assign(e) {
    e.preventDefault();
    const form = new FormData(e.target),
      names = target === "All" ? members : [target],
      cost = pay * names.length;
    if (cost > left || pay < 0 || !Number.isInteger(pay)) return F("Check available credits.");
    const j = {
      id: crypto.randomUUID(),
      title: form.get("label").trim(),
      cls,
      names,
      type,
      pay,
      pass: +form.get("pass"),
      limit: +form.get("tries"),
      end: s.day + Number(form.get("days")),
      results: {},
    };
    if (!j.title) return F("Enter a title.");
    if (ws) {
      if (vocabulary && !chosen.questions.length) return F("Select a vocabulary list.");
      const questions = vocabulary
        ? chosen.questions
        : Array.from(
            { length: 3 },
            (_, i) =>
              chosen?.questions[i] || [
                "",
                form.get("q" + i)?.trim(),
                ["a", "b", "c"].map((k) => form.get(k + i)?.trim()),
                "",
              ],
          );
      if (
        questions.some(
          (q) =>
            !q[1] || q[2].some((x) => !x) || new Set(q[2]).size !== q[2].length || q[2].length < 2,
        )
      )
        return F("Add three different choices for each question.");
      return save(
        "assign",
        {
          title: j.title,
          type,
          amount: pay,
          targets: names,
          pass: j.pass,
          limit: j.limit,
          days: Number(form.get("days")),
          questions,
        },
        () => {
          navigate(0, 1);
          F("Assigned · " + cost + " credits reserved.");
          N(names[0]);
        },
      );
    }
    change((d) => {
      d.work.unshift(j);
      log(d, "Reserved", j.title, cost, cls, names.join(", "));
    });
    navigate(0, 1);
    F("Assigned · " + cost + " credits reserved.");
    N(names[0]);
  }
  function begin(t, j, stage) {
    setHeard(false);
    setPracticeResult(null);
    if (ws && j) {
      const run = j.results[name];
      A({
        t,
        id: j.id + name,
        job: j.id,
        i: run.next,
        run: run.tries,
        questions: j.questions,
        attempts: run.attempts,
        right: false,
        order: Math.floor(Math.random() * 3),
      });
      show("Activity");
      return;
    }
    const id = j ? j.id + name : "",
      draft = id && s.drafts[id];
    A(
      draft || {
        t,
        id,
        stage,
        order: Math.floor(Math.random() * 3),
        job: j?.id,
        i: 0,
        attempts: [[], [], []],
        right: false,
      },
    );
    show("Activity");
  }
  function answer(a) {
    if (task.right || pending) return;
    if (ws && task.job) {
      const t = structuredClone(task);
      return save(
        "answer",
        { job: t.job, index: t.i, run: t.run, offset: t.attempts[t.i].length, value: a },
        (reply) => {
          t.right = reply.workspace.answer.correct;
          t.attempts[t.i].push(a);
          A(t);
        },
      );
    }
    let t = structuredClone(task),
      o = sets[t.t][t.i][2];
    t.attempts[t.i].push(a);
    t.right = a === o[0];
    if (t.id)
      change((d) => {
        d.drafts[t.id] = t;
      });
    A(t);
  }
  async function next() {
    audio.current?.pause();
    setHeard(false);
    if (task.i < total - 1) {
      const t = { ...task, right: false, i: task.i + 1 };
      A(t);
      if (t.id && !ws)
        change((d) => {
          d.drafts[t.id] = t;
        });
      return;
    }
    if (ws && task.job) {
      show("Result");
      return;
    }
    if (daily && task.stage !== undefined) {
      if (
        !(await send("step", { stage: task.stage, attempts: task.attempts.map((a) => a.length) }))
      ) {
        close();
        F("Progress refreshed. Check your next step.");
        return;
      }
    }
    if (ws)
      setPracticeResult({
        status: "Practice",
        score: Math.round((task.attempts.filter((a) => a.length === 1).length * 100) / 3),
      });
    const done = change((d) =>
      submit(d, task, name, cls, sets[task.t], task.t === 3 ? "Listening" : titles[task.t]),
    );
    if (done) show("Result");
    else close();
  }
  const [alreadyOwned, setAlreadyOwned] = state(false);
  async function claimPiece() {
    setAlreadyOwned(
      student.unlocked.includes(s.reward) ||
        collection[name].some((p) => String(p).toLowerCase() === rewards[s.reward].toLowerCase()),
    );
    if (daily) {
      const result = await send("claim");
      if (result) {
        setDraw(result.draw);
        show("Reward");
      } else close();
      return;
    }
    if (student.caught || student.today.length !== 3 || !s.active) return;
    const success = change((d) => {
      if (!discover(d, name)) return false;
      const i = d.reward;
      log(
        d,
        d.students[name].unlocked.includes(i) ? "Collected" : "Piece",
        rewards[i],
        0,
        cls,
        name,
      );
    });
    if (success) show("Reward");
  }
  const complete = student.caught || (!daily && student.unlocked.includes(s.reward)),
    ready = student.today.length === 3 && !complete,
    remaining = [0, 1, 2].find((i) => !student.today.includes(i)),
    stageJob = mine.find((j) => [0, 1, 1][j.type] === remaining),
    suggest = stageJob || mine[0];
  function startStage(i) {
    if (daily) {
      if (s.active && !complete && i === remaining) begin(i === 2 ? 3 : i, null, i);
      return;
    }
    const j = mine.find((x) => [0, 1, 1][x.type] === i);
    begin(j?.type ?? (i === 2 ? 3 : i), j, i);
  }
  function summary() {
    return (
      <div className="stats">
        <Card
          icon={Wallet}
          label="Available"
          value={
            ws
              ? role
                ? ws.unlimited
                  ? "Unlimited"
                  : left
                : ws.credits === -1
                  ? "Unlimited"
                  : ws.credits
              : role
                ? left
                : s.credits - spent(s) - reserved(s)
          }
          note={role ? cls + " · usable now" : teacher + " · teacher credits"}
        />
        <Card
          icon={Lock}
          label="Reserved"
          value={ws ? ws.reserved : reserved(s, role ? cls : null)}
          note="Pending rewards"
        />
        <Card
          icon={Coins}
          label="Spent"
          value={ws ? ws.spent : spent(s, role ? cls : null)}
          note="Paid to students"
        />
      </div>
    );
  }
  function actions() {
    return (
      <div className="panel box">
        <div className="row">
          <h2>Activity</h2>
          <small className="right">Newest first</small>
        </div>
        {!s.events.some((e) => !role || e.cls === cls) && (
          <p>Assign a lesson to see the first reservation.</p>
        )}
        {s.events
          .filter((e) => !role || e.cls === cls)
          .map((e, i) => (
            <div className="record" key={i}>
              <i>
                <ReceiptText />
              </i>
              <div>
                <strong>{e.label}</strong>
                <small>
                  {dayLabel(e.day)} ·{" "}
                  {[e.cls, e.name.split(", ").map(display).join(", ")]
                    .filter(Boolean)
                    .join(" · ") || "Admin"}
                </small>
              </div>
              <b className="right">
                {e.kind} {e.amount || ""}
              </b>
            </div>
          ))}
      </div>
    );
  }
  function credits(admin) {
    if (ws?.unlimited)
      return (
        <>
          {summary()}
          <section className="panel box">
            <h2>Unlimited credits</h2>
            <small>
              Admin rewards have no monthly class limit. Reservations and payments are tracked in
              Activity.
            </small>
          </section>
        </>
      );
    return (
      <>
        {summary()}
        <form
          className="panel box"
          onSubmit={(e) => {
            e.preventDefault();
            let f = new FormData(e.target),
              v = +f.get("value");
            if (ws)
              return save(
                admin ? "allocate" : "limit",
                { amount: v, ceiling: +f.get("cap") },
                () => {
                  F("Budget saved.");
                  if (admin) e.target.reset();
                },
              );
            if (admin) {
              let ceiling = +f.get("cap");
              if (ceiling < Math.max(...Object.values(s.limits)))
                return F("Lower class limits before reducing the ceiling.");
              change((d) => {
                d.credits += v;
                d.ceiling = ceiling;
                log(d, "Allocated", teacher + " · class ceiling " + ceiling, v);
              }, "Teacher credits updated.");
              e.target.reset();
            } else
              change((d) => {
                d.limits[cls] = v;
                log(d, "Limit", "Class budget", v, cls);
              }, "Budget saved.");
          }}
        >
          <h2>{admin ? "Teacher credits · " + teacher : "Monthly limit · " + cls}</h2>
          <p>
            {admin
              ? "Set a maximum per class. The teacher decides how to split the available balance."
              : "Includes assignments and quick awards. Free practice never spends credits."}
          </p>
          <div className={admin ? "formgrid" : "class-limit"}>
            <label>
              {admin ? "Add credits" : "Class limit"}
              <input
                type="number"
                required
                name="value"
                min={admin ? 0 : ws ? ws.reserved + ws.spent : reserved(s, cls) + spent(s, cls)}
                disabled={!admin && s.ceiling === 0}
                max={admin ? 5000 : s.ceiling}
                key={ws?.teacher + ":" + cls + ":" + s.limits[cls]}
                onFocus={(e) => e.target.select()}
                defaultValue={admin ? 0 : s.limits[cls]}
              />
            </label>
            {admin ? (
              <label>
                Maximum per class
                <input
                  type="number"
                  required
                  name="cap"
                  min="0"
                  max="5000"
                  key={ws?.teacher}
                  defaultValue={s.ceiling}
                />
              </label>
            ) : (
              <p className="limit-hint">
                {s.ceiling === 0
                  ? "Your teacher maximum is 0. An admin can change it under Controls > Adventure > Credits."
                  : "Admin maximum: " + s.ceiling + " credits per class each month."}
              </p>
            )}
          </div>
          {(admin || s.ceiling > 0) && (
            <Primary disabled={pending || !!(ws && !ws.teacher)}>Save budget</Primary>
          )}
        </form>
        {!embedded && (
          <div className="panel box">
            <h2>Class budgets</h2>
            {classes.map((c) => (
              <div className="record" key={c}>
                <strong>{c}</strong>
                <div className="grow">
                  <progress
                    max={s.limits[c] || 1}
                    value={ws ? ws.spent + ws.reserved : spent(s, c) + reserved(s, c)}
                  />
                  <small>
                    {ws ? ws.spent : spent(s, c)} spent · {ws ? ws.reserved : reserved(s, c)}{" "}
                    reserved
                  </small>
                </div>
                <b>{s.limits[c]} limit</b>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  function admin() {
    if (p === 1) return credits(true);
    if (p === 2) return actions();
    if (Array.isArray(races)) return <Races context={context} cls={cls} />;
    if (cloud && !context.sandbox)
      return (
        <section className="box panel">
          <h2>Shop challenges unavailable</h2>
          <button onClick={() => send("read")}>Retry</button>
        </section>
      );
    return (
      <>
        <section className="panel hero">
          <Scene dark={dark} reward={s.reward} />
          <div className="story">
            <label>
              <Compass size={17} />
              Daily adventure · {daily?.date || "Day " + s.day}
            </label>
            <h2>{rewards[s.reward]}</h2>
            <p>
              {s.active ? "Active" : "Paused"} · {s.goal} pieces to unlock
            </p>
            {local && <Primary onClick={() => navigate(0, 1)}>Open teacher view</Primary>}
          </div>
        </section>
        <div className="split">
          <form
            className="panel box"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.target);
              if (daily) {
                void send("settings", {
                  active: f.has("active"),
                  goal: Number(f.get("goal")),
                  reward: Number(f.get("reward")),
                });
                return;
              }
              change((d) => {
                d.active = f.has("active");
                d.goal = +f.get("goal");
                d.reward = +f.get("reward");
                log(d, "Saved", rewards[d.reward] + " · " + d.goal + " pieces");
              }, "Adventure saved for both classes.");
            }}
          >
            <div className="row">
              <h2>Adventure settings</h2>
              <label className="right live">
                <input name="active" type="checkbox" defaultChecked={s.active} />
                Live
              </label>
            </div>
            <label>
              Pokémon reward
              <select name="reward" defaultValue={s.reward}>
                {rewards.map((v, i) => (
                  <option key={i} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Pieces required
              <select name="goal" defaultValue={s.goal}>
                {[1, 3, 5].map((v) => (
                  <option key={v} value={v}>
                    {display(v)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              One piece per completed day. The Pokémon joins My collection automatically, without
              spending coins.
            </p>
            <Primary>Save adventure</Primary>
          </form>
          <div className="panel box">
            <h2>Daily path</h2>
            {[
              "Learn vocabulary",
              daily ? "Word builder" : "Practice grammar",
              "Listen and choose",
            ].map((a, i) => (
              <div key={i} className={"record t" + i}>
                <i>{i + 1}</i>
                {a}
              </div>
            ))}
            <div className="callout">
              <Gift />
              Collect a Pokémon piece
            </div>
            <small>
              {daily
                ? "Resets at midnight in Taiwan."
                : "Choose Day in the top bar to test the next day."}
            </small>
          </div>
        </div>
      </>
    );
  }
  function jobRow(j, kid = false) {
    let complete = j.names.filter((n) => j.results[n]?.finished).length,
      Icon = icons[j.type];
    return (
      <button
        key={j.id}
        className={"record job t" + (j.type % 3)}
        onClick={() => {
          if (kid) begin(j.type, j);
          else {
            H(j.id);
            show("Assignment details");
          }
        }}
      >
        <i>
          <Icon />
        </i>
        <div>
          <strong>{j.title}</strong>
          <small>
            {types[j.type]} ·{" "}
            {kid
              ? "Due " +
                dayLabel(j.end) +
                " · " +
                (j.limit - (j.results[name]?.tries || 0)) +
                " tries left"
              : j.closed
                ? "Closed"
                : complete + " / " + j.names.length + " finished"}
          </small>
        </div>
        <b className="right">{j.pay ? "+" + j.pay + " coins" : "Free"}</b>
        <ChevronRight size={18} />
      </button>
    );
  }
  function teacherView() {
    if (p === 3) return actions();
    if (p === 2) return credits(false);
    if (p === 1)
      return (
        <>
          <div className="panel box">
            <div className="row">
              <h2>Class progress</h2>
              {(!cloud || ws) && (
                <button
                  className="secondary right"
                  onClick={() => {
                    U(members[0]);
                    show("Quick award");
                  }}
                >
                  Quick award
                </button>
              )}
            </div>
            {roster[cls].map((n) => {
              if (cloud && s.students[n].missing)
                return <p key={n}>{display(n)} · Check enrollment</p>;
              const list = s.history.filter((h) => h.name === n),
                avg = list.length
                  ? Math.round(list.reduce((a, b) => a + b.score, 0) / list.length) + "%"
                  : "—";
              return (
                <div className="record" key={n}>
                  <div className="avatar">
                    <Fox id={s.students[n].buddy} />
                  </div>
                  <div>
                    {display(n)}
                    <small>
                      {daily && (
                        <span>
                          First try · {s.students[n].scores.map((v) => v + "/3").join(" · ") || "—"}
                          <br />
                        </span>
                      )}
                      {(!cloud || ws) && list.length + " completed runs · "}{" "}
                      {s.students[n].today.length}/3 today ·{" "}
                      {races
                        ? s.students[n].caught
                          ? "Daily reward claimed"
                          : "Daily reward pending"
                        : s.students[n].unlocked.includes(s.reward)
                          ? rewards[s.reward] + " collected"
                          : s.students[n].pieces[s.reward] + "/" + s.goal + " pieces"}
                    </small>
                  </div>
                  <div className="right">
                    {ws ? avg : cloud ? (s.students[n].caught ? "Completed" : "Today") : avg}
                    {(!cloud || ws) && <small>First try</small>}
                  </div>
                </div>
              );
            })}
          </div>
          {(!cloud || ws) && (
            <div className="panel box">
              <h2>Answer history</h2>
              <p>
                Each run keeps the first answer and every retry. Corrections do not raise the
                first-try score.
              </p>
              {s.history
                .filter((x) => x.cls === cls)
                .map((h, i) => (
                  <details key={i}>
                    <summary>
                      {display(h.name)} · {h.title} · {h.score}%
                      <small>
                        {h.status} · {dayLabel(h.day)} · {h.paid} coins
                      </small>
                    </summary>
                    {h.attempts.map((a, k) => (
                      <div className="record" key={k}>
                        <div>
                          <strong>{h.prompts?.[k] || sets[h.t][k][0]}</strong>
                          <small>{a.join(" → ")}</small>
                        </div>
                        <b className="right">
                          {a.length} {a.length === 1 ? "try" : "tries"}
                        </b>
                      </div>
                    ))}
                  </details>
                ))}
            </div>
          )}
        </>
      );
    const filtered = jobs.filter((j) =>
      tab ? !j.names.some((n) => waiting(j, n)) : j.names.some((n) => waiting(j, n)),
    );
    return (
      <>
        {!embedded && (!cloud || ws) && summary()}
        {ws && context.listeningLists ? (
          <ListeningLists
            key={JSON.stringify(selectedIds)}
            lists={listeningLists}
            ids={selectedIds}
            send={send}
          />
        ) : ws && !lesson ? (
          <p className="panel box">Enable a list with three pictures for daily listening.</p>
        ) : (
          <>
            <div className="panel box">
              <label>
                Daily listening · {cls}
                <select
                  value={groupIndex}
                  onChange={(e) =>
                    daily
                      ? send("words", { group: Number(e.target.value) })
                      : change((d) => {
                          d.listenGroup ??= {};
                          d.listenGroup[cls] = Number(e.target.value);
                        }, "Listening words saved")
                  }
                >
                  {daily && <option value={-1}>Rotate daily</option>}
                  {groups.map((words, i) => (
                    <option value={i} key={i}>
                      {words.join(" · ")}
                    </option>
                  ))}
                </select>
              </label>
              <div className="listen-preview">
                {listening.map((word) => (
                  <button key={word} onClick={() => playWord(word)}>
                    <img src={image(word)} alt="" />
                    <Volume2 size={16} />
                    {word}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {(!cloud || ws) && (
          <>
            <div className="panel box">
              <div className="row wrap">
                <Tabs index={tab} options={["Active", "Closed"]} onChange={V} />
                <Primary onClick={() => create()}>New assignment</Primary>
              </div>
              {filtered.map((j) => jobRow(j))}
              {!filtered.length && (
                <div className="empty">
                  <BookMarked size={36} />
                  <h3>{tab ? "No closed assignments" : "Ready for the first lesson?"}</h3>
                  <p>
                    {tab
                      ? "Finished and expired tasks will appear here."
                      : "Choose an activity below to assign it to " + cls + "."}
                  </p>
                </div>
              )}
            </div>
            <div className="tiles">
              {titles.map((v, i) => {
                const Icon = icons[i];
                return (
                  <button className={"panel tile t" + (i % 3)} key={i} onClick={() => create(i)}>
                    <i>
                      <Icon />
                    </i>
                    <div>
                      <small>{types[i]}</small>
                      {v}
                    </div>
                    <Plus className="right" size={18} />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </>
    );
  }
  function learn() {
    return (
      <>
        {(!cloud || ws) && (
          <div className="panel box">
            <h2>My assignments</h2>
            {mine.map((j) => jobRow(j, true))}
            {!mine.length && <p>You’re all caught up!</p>}
          </div>
        )}
        <div className="panel box">
          <h2>Practice</h2>
          {(ws ? (lesson ? ["Picture words", "Word builder"] : []) : titles.slice(0, 3)).map(
            (v, i) => (
              <button className="record job" key={v} onClick={() => begin(i)}>
                {v}
                <small>{ws ? "Vocabulary" : types[i]}</small>
                <ChevronRight className="right" />
              </button>
            ),
          )}
        </div>
      </>
    );
  }
  function kids() {
    const cards = context.owned ?? collection[name].map((v) => ({ name: v }));
    const prizes = races
      ? daily.history.filter(
          (h) =>
            h.owned &&
            !cards.some(
              (c) => Number(c.id) === Number(h.id) || c.name.toLowerCase() === h.name.toLowerCase(),
            ),
        )
      : [];
    if (p === 1) return learn();
    if (p === 2)
      return (
        <>
          <div className="panel box">
            <h2>My collection</h2>
            <div className="owned-list">
              {cards.concat(prizes).map((card, i) => (
                <div
                  key={i}
                  className="species"
                  style={{ "--first": card.start, "--second": card.end }}
                >
                  <small>
                    {card.id && "#" + String(card.id).padStart(3, "0")} {card.rarity}
                  </small>
                  {card.id && (
                    <img
                      alt={card.name}
                      src={
                        "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@2.0.0/sprites/pokemon/other/official-artwork/" +
                        card.id +
                        ".png"
                      }
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.src.includes("jsdelivr"))
                          img.src =
                            "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/" +
                            card.id +
                            ".png";
                      }}
                    />
                  )}
                  <strong>{card.name}</strong>
                  <small>
                    {card.types?.join(" / ")} {card.power != null && card.power + " PWR"}
                  </small>
                </div>
              ))}
              {!races &&
                student.unlocked
                  .filter(
                    (i) =>
                      !collection[name].some((v) => v.toLowerCase() === rewards[i].toLowerCase()),
                  )
                  .map((i) => (
                    <div key={"reward" + i} className="species">
                      <small>Adventure</small>
                      <RewardArt index={i} />
                      <strong>{rewards[i]}</strong>
                    </div>
                  ))}
            </div>
            {(races || !student.unlocked.length) && !cards.length && !prizes.length && (
              <p>No Pokémon yet.</p>
            )}
          </div>
          {races ? (
            <RaceProgress daily={daily} />
          ) : (
            <div className="panel box">
              <h2>Adventure progress</h2>
              {rewards.map((v, i) => (
                <div className={"record t" + i} key={v}>
                  <i>{student.unlocked.includes(i) ? <RewardArt index={i} /> : <Lock />}</i>
                  {v}
                  <b className="right">
                    {student.unlocked.includes(i) ? "Unlocked" : student.pieces[i] + " pieces"}
                  </b>
                </div>
              ))}
            </div>
          )}
        </>
      );
    return (
      <>
        <section className="hero panel">
          <Scene dark={dark} portrait={portrait} />
          <div className="story">
            <label>
              <Compass size={18} />
              {s.active ? "Daily adventure" : "My classroom"}
            </label>
            <h2>
              {s.active
                ? complete
                  ? "Well done!"
                  : races
                    ? "Win a surprise piece"
                    : "Find " + rewards[s.reward]
                : "Hi, " + display(name) + "!"}
            </h2>
            <p>
              {s.active
                ? daily && complete
                  ? "Done today · Come back tomorrow"
                  : student.today.length + " / 3 steps complete"
                : cls + " · My lessons"}
            </p>
            <Primary
              onClick={() =>
                !s.active || complete ? navigate(1) : ready ? claimPiece() : startStage(remaining)
              }
            >
              {!s.active || complete
                ? "My lessons"
                : ready
                  ? "Open reward"
                  : student.today.length
                    ? "Continue"
                    : "Let’s go!"}
            </Primary>
          </div>
        </section>
        {s.active && (
          <div className="panel path">
            {[BookOpen, PencilLine, Headphones, Gift].map((Icon, i) => {
              let ok = i === 3 ? complete : student.today.includes(i);
              return (
                <button
                  className={ok ? "done" : i === remaining || (i === 3 && ready) ? "next" : ""}
                  key={i}
                  disabled={i === 3 ? !ready : daily && (complete || i !== remaining)}
                  onClick={() => (i === 3 ? claimPiece() : startStage(i))}
                >
                  <i>{ok ? <Check /> : <Icon />}</i>
                  {steps[i] || "Reward"}
                </button>
              );
            })}
          </div>
        )}
        {suggest && (
          <div className="panel box">
            <h2>From {teacher}</h2>
            {mine.map((j) => jobRow(j, true))}
          </div>
        )}
        {races ? (
          <RaceProgress daily={daily} />
        ) : (
          s.active && (
            <button className="panel record badge" onClick={() => navigate(2)}>
              <i>
                <RewardArt index={s.reward} />
              </i>
              <div>
                {rewards[s.reward]}
                {pieces(student)}
                <small>
                  {student.unlocked.includes(s.reward)
                    ? "Unlocked"
                    : student.pieces[s.reward] + " / " + s.goal + " pieces"}
                </small>
              </div>
              <ChevronRight className="right" />
            </button>
          )
        )}
        {!mine.length && (
          <button className="panel record badge" onClick={() => navigate(1)}>
            <BookOpen />
            Free practice
            <ChevronRight className="right" />
          </button>
        )}
      </>
    );
  }

  function popup() {
    if (modal === "New assignment") {
      const count = target === "All" ? members.length : 1;
      return (
        <form onSubmit={assign} className="formgrid">
          <div className="wide">
            <Tabs
              options={types}
              index={type}
              onChange={(i) => {
                T(i);
                chooseSource(0);
                pick(sources[0]?.length ? [0] : []);
              }}
            />
          </div>
          <label className="wide">
            Title
            <input
              key={type + "-" + (vocabulary ? picked.join(",") : source)}
              name="label"
              required
              maxLength={46}
              defaultValue={(chosen?.title || titles[type]).slice(0, 46)}
            />
          </label>
          {vocabulary && (
            <div className="wide">
              <h3>Vocabulary lists</h3>
              <div className="vb-select">
                {choices.map((list, i) => (
                  <button
                    type="button"
                    key={i}
                    aria-pressed={picked.includes(i)}
                    onClick={() =>
                      pick(picked.includes(i) ? picked.filter((k) => k !== i) : [...picked, i])
                    }
                  >
                    <span>{list.title}</span>
                    <small>{list.questions.length} words</small>
                  </button>
                ))}
              </div>
              {!choices.length && <p>Add a vocabulary list to this class first.</p>}
              {chosen.questions.length > 300 && <p>Choose up to 300 words per assignment.</p>}
            </div>
          )}
          {ws && !vocabulary && (
            <label className="wide">
              Source
              <select value={source} onChange={(e) => chooseSource(Number(e.target.value))}>
                {choices.map((x, i) => (
                  <option key={i} value={i}>
                    {x.title}
                  </option>
                ))}
                <option value={choices.length}>Write three questions</option>
              </select>
            </label>
          )}
          {ws &&
            !vocabulary &&
            [0, 1, 2]
              .filter((i) => !chosen?.questions[i])
              .map((i) => (
                <div key={type + "-" + source + "-" + i} className="wide question-input">
                  <label>
                    Question {i + 1}
                    <input required name={"q" + i} maxLength={300} />
                  </label>
                  {["a", "b", "c"].map((k, n) => (
                    <input
                      required
                      key={k}
                      name={k + i}
                      placeholder={n ? "Alternative " + n : "Correct answer"}
                      aria-label={
                        (n ? "Alternative " + n : "Correct answer") + " for question " + (i + 1)
                      }
                      maxLength={120}
                    />
                  ))}
                </div>
              ))}
          {ws && !vocabulary && chosen && (
            <div className="wide">
              {chosen.questions.map((q, i) => (
                <p key={i}>
                  {i + 1}. {q[1]} · {q[2][0]}
                </p>
              ))}
            </div>
          )}
          <label>
            Assign to
            <select value={target} onChange={(e) => U(e.target.value)}>
              {["All", ...members].map((v) => (
                <option key={v} value={v}>
                  {display(v)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Due
            <select name="days">
              <option value={0}>Today</option>
              <option value={1}>Tomorrow</option>
            </select>
          </label>
          <label>
            Pass mark
            <select name="pass">
              {[80, 60, 100].map((a) => (
                <option value={a} key={a}>
                  {a}%
                </option>
              ))}
            </select>
          </label>
          <label>
            Full attempts
            <select name="tries">
              {[2, 1, 3].map((a) => (
                <option key={a} value={a}>
                  {display(a)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Coins per student
            <input
              type="number"
              required
              min="0"
              max="5000"
              value={pay}
              onChange={(e) => B(Number(e.target.value))}
            />
          </label>
          <div className="total">
            Reserve {count * pay}
            <small>{ws?.unlimited ? "Unlimited" : left} available</small>
          </div>
          <p className="wide">
            {vocabulary ? chosen.questions.length : 3} questions · first answers count. Correct
            mistakes to continue. Only passing earns coins.
          </p>
          <Primary
            disabled={
              pending ||
              !count ||
              left < pay * count ||
              (vocabulary && (!chosen.questions.length || chosen.questions.length > 300))
            }
          >
            {left < pay * count ? "Over budget" : "Assign"}
          </Primary>
        </form>
      );
    }
    if (modal === "Quick award")
      return (
        <form
          className="formgrid"
          onSubmit={(e) => {
            e.preventDefault();
            const amt = +new FormData(e.target).get("amt");
            if (amt > left) return;
            if (ws)
              return save("award", { amount: amt, targets: [target] }, () => {
                close();
                F("Award sent.");
              });
            change((d) => {
              d.students[target].earned += amt;
              log(d, "Paid", "Class participation", amt, cls, target);
            });
            close();
          }}
        >
          <label>
            Student
            <select value={target} onChange={(e) => U(e.target.value)}>
              {members.map((a) => (
                <option key={a} value={a}>
                  {display(a)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Coins
            <input
              name="amt"
              required
              min="1"
              max={Math.min(left, 5000)}
              defaultValue={Math.min(5, left)}
              type="number"
            />
          </label>
          <Primary disabled={left < 1}>Award</Primary>
        </form>
      );
    if (modal === "Assignment details") {
      const j = jobs.find((x) => x.id === focus);
      return (
        <>
          <h2>{j.title}</h2>
          <p>
            Pass {j.pass}% · {j.limit} attempts · {j.pay} coins · Due {dayLabel(j.end)}
          </p>
          {j.names.map((n) => (
            <div className="record full" key={n}>
              {display(n)}
              <small className="right">
                {j.results[n]?.score != null ? j.results[n].score + "% · " : ""}
                {waiting(j, n) ? "Pending" : j.results[n]?.passed ? "Passed" : "Closed"}
              </small>
            </div>
          ))}
          {j.names.some((n) => waiting(j, n)) && (
            <button
              className="secondary"
              onClick={() => {
                if (ws) return save("close", { job: focus }, close);
                change((d) => {
                  let x = d.work.find((w) => w.id === focus);
                  x.names.forEach((n) => finishJob(d, x, n));
                  x.closed = true;
                });
                close();
              }}
            >
              Close & release unused credits
            </button>
          )}
        </>
      );
    }
    if (modal === "Activity") {
      let { t, i, attempts, right } = task,
        [pic, q, opts, sentence, media] = (task.questions || sets[t])[i],
        last = attempts[i].at(-1);
      return (
        <>
          <progress max={total} value={i + Number(right)} />
          <small>
            {task.id ? "Assignment" : "Practice"} · {i + 1} of {total}
          </small>
          {(task.questions ? !!media : t < 2 || (daily && t === 2)) && (
            <img
              className="question"
              alt=""
              src={media || daily || t === 0 ? media || image(pic) : "img/" + pic + ".jpg"}
            />
          )}
          <h2>{q}</h2>
          <button
            className="hear"
            onClick={() =>
              t === 3
                ? playWord(pic)
                : speak(right ? sentence : !t ? pic : q.replace("___", "blank"))
            }
          >
            <Volume2 />
            {right ? "Hear again" : "Listen"}
          </button>
          <div className={t === 3 ? "options photos" : "options"}>
            {[
              ...opts.slice((i + (task.order ?? 1)) % opts.length),
              ...opts.slice(0, (i + (task.order ?? 1)) % opts.length),
            ].map((a) => (
              <button
                key={a}
                className={last === a ? (right ? "yes" : "no") : ""}
                disabled={pending || right || (t === 3 && !heard)}
                onClick={() => answer(a)}
              >
                {t === 3 ? <img src={image(a)} alt={a} /> : a}
              </button>
            ))}
          </div>
          {last && <p>{right ? "Great! " + sentence : "Almost! Try again."}</p>}
          {right && <Primary onClick={next}>{i === total - 1 ? "Finish" : "Next"}</Primary>}
        </>
      );
    }
    if (modal === "Result") {
      let h = practiceResult || s.history[0];
      if (!h) return null;
      return (
        <>
          <div className="prize">{portrait}</div>
          <h2>
            {h.status === "Try again"
              ? "Keep going!"
              : h.status === "Review"
                ? "Good effort!"
                : "Great work!"}
          </h2>
          <p>
            {h.score}% on the first try ·{" "}
            {h.paid
              ? "+" + h.paid + " coins"
              : h.status === "Practice"
                ? "Practice"
                : h.status === "Passed"
                  ? "Passed"
                  : "No coins this time"}
          </p>
          {h.status === "Try again" ? (
            <Primary
              onClick={() =>
                begin(
                  h.t,
                  jobs.find((j) => j.id === h.job),
                )
              }
            >
              Try assignment again
            </Primary>
          ) : s.active && ready ? (
            <Primary onClick={claimPiece}>Open reward</Primary>
          ) : null}
          <button className="secondary" onClick={() => navigate(0)}>
            Back home
          </button>
        </>
      );
    }
    if (modal === "Reward" && races && draw)
      return (
        <>
          <div className="medal">
            <Artwork item={draw} />
          </div>
          <h2>{draw.won ? "You won " + draw.name + "!" : "+1 " + draw.name + " piece"}</h2>
          <p>
            {draw.pieces} / {draw.goal} pieces
          </p>
          <Primary
            onClick={() => {
              close();
              navigate(2);
            }}
          >
            My Pokémon
          </Primary>
        </>
      );
    if (modal === "Reward")
      return (
        <>
          <div className="medal">
            <RewardArt index={s.reward} />
          </div>
          <h2>
            {student.unlocked.includes(s.reward)
              ? daily && alreadyOwned
                ? "Adventure complete!"
                : rewards[s.reward] + " collected!"
              : "+1 " + rewards[s.reward] + " piece"}
          </h2>
          <p>
            {student.pieces[s.reward]} / {s.goal} pieces · {display(name)}
          </p>
          {pieces(student)}
          {student.unlocked.includes(s.reward) && (
            <Primary onClick={() => navigate(2)}>View collection</Primary>
          )}
          <Primary onClick={() => navigate(0)}>Back home</Primary>
        </>
      );
    if (modal === "Reset demo")
      return (
        <>
          <p>Clear this local sample and start again?</p>
          <Primary
            onClick={() => {
              try {
                storage.removeItem(key);
              } catch {}
              set(fresh());
              C(classes[0]);
              N(ids[0]);
              navigate(0, 0);
            }}
          >
            Reset now
          </Primary>
        </>
      );
    if (modal === "Next day")
      return (
        <>
          <p>
            Today’s assignments will close. Unused credits return to the budget and a new adventure
            starts.
          </p>
          <Primary onClick={nextDay}>Start day {s.day + 1}</Primary>
        </>
      );
  }
  const embedded = context.embeddedTeacher && role !== 2;
  const Overlay = embedded ? "dialog" : "div";
  const studentHome = context.studentHome && role === 2;
  const navigation = (
    <nav aria-label={embedded ? "Class assignments" : undefined}>
      {panels[role].map((v, i) => {
        if (role === 0 && context.audience && context.audience !== "class" && i > 0) return null;
        if (cloud && !ws && ((role === 0 && i > 0) || (role === 1 && i > 1))) return null;
        if (cloud && !ws && role === 1 && i === 0) v = "Class adventure";
        const Icon = symbols[role][i];
        return (
          <button
            aria-pressed={p === i}
            className={p === i ? "current" : ""}
            key={v}
            onClick={() => navigate(i)}
          >
            {!embedded && <Icon />}
            {v}
          </button>
        );
      })}
    </nav>
  );
  const identity = (
    <div className="profile">
      <div className="avatar">
        {role === 2 ? portrait : role === 1 ? <GraduationCap /> : <ShieldCheck />}
      </div>
      <strong>
        {role === 2 ? display(name) : teacher}
        <small>
          {roles[role]} · {role || daily ? cls : "All classes"}
        </small>
      </strong>
    </div>
  );
  return (
    <div
      className={
        "app lab " +
        (embedded ? "class-work" : studentHome ? "student-app " : "") +
        (!embedded && dark ? "night" : "")
      }
    >
      {embedded ? (
        <>
          {navigation}
          {role === 0 && p > 0 && ws?.teachers?.length > 0 && (
            <select
              aria-label="Teacher"
              value={ws.teacher}
              onChange={(e) => send("read", { teacher: e.target.value })}
            >
              {ws.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </>
      ) : studentHome ? (
        <div className="student-bar panel">
          {identity}
          {navigation}
          <div className="student-tools">
            <span className="balance">
              <Coins size={18} />
              {ws?.coins ?? wallets[name] + student.earned}
            </span>
            <button aria-label="Theme" onClick={() => D(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <button aria-label="Logout" title="Logout" onClick={context.logout}>
              <LogOut />
            </button>
          </div>
        </div>
      ) : (
        <>
          {" "}
          <div className="dock panel">
            <div className="mark">
              <Compass />
              PokéAyman · {context.preview ? "Local preview" : cloud ? "Adventure" : "Local"}
            </div>
            {context.switchRole && (
              <Tabs options={roles} index={role} onChange={(r) => context.switchRole(r, dark)} />
            )}
            {local && <Tabs options={roles} index={role} onChange={(r) => navigate(0, r)} />}
            <div className="tools">
              {context.logout && <button onClick={context.logout}>Logout</button>}
              {context.exit && (
                <button onClick={context.exit}>
                  <X /> Close
                </button>
              )}
              {daily && <span>{daily.date} · Taiwan</span>}
              {local && (
                <button onClick={() => show("Next day")}>
                  <CalendarDays size={17} />
                  Day {s.day} <ChevronRight size={15} />
                </button>
              )}
              <button aria-label="Theme" onClick={() => D(!dark)}>
                {dark ? <Sun /> : <Moon />}
              </button>
              {local && (
                <button aria-label="Reset demo" onClick={() => show("Reset demo")}>
                  <RotateCcw />
                </button>
              )}
            </div>
          </div>
          <aside className="panel">
            <div className="logo">
              <Compass />
              PokéAyman
            </div>
            {identity}
            {navigation}{" "}
            <div className="level">
              <small>{cloud ? "DAILY ADVENTURE" : "LOCAL PREVIEW"}</small>
              <p>{cloud ? "Resets at midnight in Taiwan" : "Local rewards only"}</p>
            </div>
          </aside>
        </>
      )}
      <main className={studentHome && p === 0 ? "journey" : ""} key={role + title + cls + name}>
        {!embedded && !studentHome && (
          <header className="panel row wrap">
            <h1>{role === 2 && p === 0 ? "Hi, " + display(name) + "!" : title}</h1>
            {role > 0 && (
              <select
                aria-label="Class"
                className="right"
                value={cls}
                onChange={(e) => selectClass(e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
            {role === 2 && (
              <>
                <select
                  aria-label="Student"
                  value={name}
                  onChange={(e) => {
                    N(e.target.value);
                    navigate(0);
                  }}
                >
                  {members.map((m) => (
                    <option key={m} value={m}>
                      {display(m)}
                    </option>
                  ))}
                </select>
                <span className="balance">
                  <Coins size={18} />
                  {ws?.coins ?? wallets[name] + student.earned}
                </span>
              </>
            )}
            {role === 0 &&
              ws &&
              (ws.teachers?.length ? (
                <select
                  aria-label="Teacher"
                  value={ws.teacher}
                  onChange={(e) => send("read", { teacher: e.target.value })}
                >
                  {ws.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              ) : (
                <small>Assign a teacher to manage credits</small>
              ))}
            {role === 0 && <span className="count right">{classes.length} classes</span>}
          </header>
        )}
        {cloud && !ws && (
          <div className="panel feedback" role="status">
            Assignments are being updated. Daily adventures are available.
          </div>
        )}
        {!modal && msg && (
          <div className="panel feedback" role="status">
            {msg}
          </div>
        )}
        {role === 0 ? admin() : role === 1 ? teacherView() : kids()}
        {!embedded && !studentHome && (
          <footer>
            {cloud ? "Adventure" : "Local preview"} · {daily?.date || "Day " + s.day} ·{" "}
            {cloud ? "Taiwan" : "No real credits"}
          </footer>
        )}
      </main>
      {modal && (
        <Overlay
          ref={(node) => {
            if (embedded && node && !node.open) node.showModal();
          }}
          onCancel={embedded ? close : undefined}
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <section className="panel dialog" role="dialog" aria-modal="true">
            <div className="row">
              <strong>
                {modal === "Activity" ? (task.t === 3 ? "Listening" : titles[task.t]) : modal}
              </strong>
              <button className="round right" aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {popup()}
            {msg && <p role="alert">{msg}</p>}
          </section>
        </Overlay>
      )}
    </div>
  );
}
