import React from "react";
import { createRoot } from "react-dom/client";
import { Adventure } from "./Adventure.jsx";
import raceStyles from "./races.css?inline";
import css from "./adventure.css?inline";

async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function mountAdventure(host, context) {
  if (context.sandbox) {
    const mapKey = async (v) =>
      (await digest(v)).slice(0, 32).replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
    const pairs = await Promise.all(
      Object.keys(context.names).map(async (k) => [k, await mapKey(k)]),
    );
    const project = (obj) => Object.fromEntries(pairs.map(([k, id]) => [id, obj[k]]));
    const cls = Object.keys(context.roster)[0];
    context = {
      ...context,
      cloud: true,
      classId: await mapKey(context.key),
      names: project(context.names),
      roster: { [cls]: pairs.map((x) => x[1]) },
      wallets: project(context.wallets),
      collection: project(context.collection),
    };
  }
  const keys = Object.keys(context.names);
  const ids = await Promise.all(keys.map((k) => digest(JSON.stringify([context.key, k]))));
  const scope = await digest(context.key);
  let session;
  const role = context.initialRole;
  const memory = new Map();
  const volatile = { getItem: (k) => memory.get(k), setItem: (k, v) => memory.set(k, v) };
  let daily,
    closed = false,
    busy = false,
    timer;
  async function request(action = "read", fields = {}, refreshed = false) {
    if (context.cloud) {
      const headers = { "Content-Type": "application/json" };
      if (!context.sandbox && role !== 2) {
        const token = await context.getToken(refreshed);
        if (!token) throw Object.assign(Error("Sign in required"), { status: 401 });
        headers.Authorization = "Bearer " + token;
      }
      const response = await fetch(context.sandbox ? "/__adventure" : "/api/adventure", {
        method: "POST",
        headers,
        redirect: "error",
        body: JSON.stringify({
          action,
          role,
          classId: context.classId,
          audience: role === 0 ? context.audience : undefined,
          studentId: role === 2 ? keys[0] : undefined,
          previewRoster: context.sandbox ? context.wallets : undefined,
          pin: !context.sandbox && role === 2 && !session ? context.getPin() : undefined,
          session,
          date: daily?.date,
          revision: daily?.revision,
          teacher: daily?.workspace?.teacher,
          ...fields,
        }),
      });
      if (
        response.status === 401 &&
        role !== 2 &&
        action === "read" &&
        !context.sandbox &&
        !refreshed &&
        !closed
      )
        return request(action, fields, true);
      if (!response.ok) {
        if (daily && action !== "read" && response.status === 403) return { ...daily, ok: false };
        throw Object.assign(Error("Adventure unavailable"), { status: response.status });
      }
      const snapshot = await response.json();
      if (snapshot.races) context.onRaces?.(snapshot.races);
      if (snapshot.session) session = snapshot.session;
      delete snapshot.session;
      if (role === 2 && !snapshot.students[keys[0]]) throw Error("Enrollment missing");
      snapshot.students = Object.fromEntries(
        keys.map((k) => [
          k,
          snapshot.students[k] || {
            today: [],
            scores: [],
            unlocked: [],
            pieces: [0, 0, 0],
            caught: false,
            missing: true,
          },
        ]),
      );
      return snapshot;
    }
    const response = await fetch("/__adventure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope,
        ids,
        action,
        date: daily?.date,
        revision: daily?.revision,
        ...fields,
      }),
    });
    if (!response.ok) throw Error("Daily progress unavailable");
    const snapshot = await response.json();
    snapshot.students = Object.fromEntries(
      ids.map((id, index) => [keys[index], snapshot.students[id]]),
    );
    return snapshot;
  }
  daily = await request();
  const doc = host.document;
  const outlet = context.outlet;
  if (outlet && !outlet.isConnected) return;
  const dialog = doc.createElement("dialog");
  dialog.dataset.learning = "true";
  dialog.style.cssText =
    "width:100vw;height:100dvh;max-width:none;max-height:none;padding:0;border:0;background:#102639";
  const embeddedTeacher = role !== 2 && !!outlet;
  const frame = doc.createElement(embeddedTeacher ? "div" : "iframe");
  frame.title = "Adventure";
  frame.style.cssText = "display:block;border:none;width:100%;height:100%";
  if (embeddedTeacher) {
    frame.className = "class-assignments";
    frame.style.height = "auto";
    frame.removeAttribute("title");
    outlet.replaceChildren(frame);
  } else if (outlet) {
    frame.title = "My learning";
    // Keep the class shell mounted for logout/data refresh, outside the student's scroll area.
    outlet.replaceChildren();
    frame.dataset.studentHome = "";
    frame.style.cssText +=
      ";position:fixed;inset:0;z-index:2147483647;background:#102639;width:100%;height:100%;";
    doc.body.append(frame);
  } else {
    dialog.append(frame);
    doc.body.append(dialog);
    dialog.showModal();
  }
  const view = embeddedTeacher ? doc : frame.contentDocument;
  const container = view.createElement("div");
  const style = view.createElement("style");
  style.textContent = css + raceStyles;
  let themeObserver;
  if (embeddedTeacher) {
    // Share the class scroll and theme, isolating only the component styles.
    const shadow = frame.attachShadow({ mode: "open" });
    shadow.append(style, container);
    const syncTheme = () =>
      container.classList.toggle(
        "class-dark",
        !doc.body.matches(".ts-bright,.light,[data-theme=light]") &&
          !doc.documentElement.matches(".light"),
      );
    themeObserver = new host.MutationObserver(syncTheme);
    for (const node of [doc.body, doc.documentElement])
      themeObserver.observe(node, { attributes: true, attributeFilter: ["class", "data-theme"] });
    syncTheme();
  } else {
    if (role === 2 && outlet) view.documentElement.classList.add("student-view");
    const base = view.createElement("base");
    base.href = "/scripts/adventure-local/";
    view.head.append(base, style);
    view.body.append(container);
  }
  const root = createRoot(container);
  function exit() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    window.removeEventListener("focus", refresh);
    window.speechSynthesis?.cancel();
    themeObserver?.disconnect();
    root.unmount();
    frame.remove();
    dialog.remove();
    if (!context.sandbox) context.refreshBalances?.();
  }
  if (outlet) outlet.addEventListener("dispose", exit, { once: true });
  dialog.addEventListener("close", exit, { once: true });
  if (context.switchRole) dialog.addEventListener("cancel", (e) => e.preventDefault());
  function render() {
    if (closed) return;
    root.render(
      <Adventure
        key={daily.date + "-" + daily.revision}
        context={{
          ...context,
          embeddedTeacher,
          studentHome: role === 2 && !!outlet,
          scrollHome: () => {
            if (!embeddedTeacher) {
              view.documentElement.scrollTop = 0;
              view.body.scrollTop = 0;
            }
          },
          daily,
          send,
          storage: context.cloud ? volatile : localStorage,
          switchRole: context.switchRole
            ? (r, dark) => {
                dialog.close();
                context.switchRole(r, dark);
              }
            : undefined,
          exit: context.switchRole || outlet ? undefined : () => dialog.close(),
        }}
      />,
    );
    clearTimeout(timer);
    timer = setTimeout(
      refresh,
      Math.max(500, Math.min(context.cloud ? 120000 : 15000, daily.resetAt - daily.now + 150)),
    );
  }
  async function send(action, fields) {
    if (closed || busy) return false;
    busy = true;
    try {
      const response = await request(action, fields);
      daily = !response.ok && ["launch", "claim"].includes(action) ? await request() : response;
      return response.ok ? daily : false;
    } catch (error) {
      if (!closed) {
        if (outlet) exit();
        else dialog.close();
        if (context.onFailure) context.onFailure(error?.status);
        else host.alert("Adventure disconnected. Please reopen it and try again.");
      }
      return false;
    } finally {
      busy = false;
      render();
    }
  }
  function refresh() {
    if (!busy) void send("read");
  }
  window.addEventListener("focus", refresh);
  render();
}
