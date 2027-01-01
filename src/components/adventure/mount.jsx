import React from "react";
import { createRoot } from "react-dom/client";
import { Adventure } from "./Adventure.jsx";
import css from "./adventure.css?inline";

async function digest(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function mountAdventure(host, context) {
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
  async function request(action = "read", fields = {}) {
    if (context.cloud) {
      const headers = { "Content-Type": "application/json" };
      if (role !== 2) headers.Authorization = "Bearer " + (await context.getToken());
      const response = await fetch("/api/adventure", {
        method: "POST",
        headers,
        redirect: "error",
        body: JSON.stringify({
          action,
          role,
          classId: context.classId,
          studentId: role === 2 ? keys[0] : undefined,
          pin: role === 2 && !session ? context.getPin() : undefined,
          session,
          date: daily?.date,
          revision: daily?.revision,
          ...fields,
        }),
      });
      if (!response.ok) throw Error("Adventure unavailable");
      const snapshot = await response.json();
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
  const dialog = doc.createElement("dialog");
  dialog.style.cssText =
    "width:100vw;height:100dvh;max-width:none;max-height:none;padding:0;border:0;background:#102639";
  const frame = doc.createElement("iframe");
  frame.title = "Adventure";
  frame.style.cssText = "display:block;border:none;width:100%;height:100%";
  dialog.append(frame);
  doc.body.append(dialog);
  dialog.showModal();
  const view = frame.contentDocument;
  const base = view.createElement("base");
  base.href = "/scripts/adventure-local/";
  const style = view.createElement("style");
  style.textContent = css;
  view.head.append(base, style);
  const container = view.createElement("div");
  view.body.append(container);
  const root = createRoot(container);
  function exit() {
    closed = true;
    clearTimeout(timer);
    window.removeEventListener("focus", refresh);
    window.speechSynthesis?.cancel();
    root.unmount();
    dialog.remove();
  }
  dialog.addEventListener("close", exit, { once: true });
  function render() {
    if (closed) return;
    root.render(
      <Adventure
        key={daily.date + "-" + daily.revision}
        context={{
          ...context,
          daily,
          send,
          storage: context.cloud ? volatile : localStorage,
          exit: () => dialog.close(),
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
      daily = await request(action, fields);
      return daily.ok;
    } catch {
      if (!closed) {
        dialog.close();
        host.alert("Adventure disconnected. Please reopen it and try again.");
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
