import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { markLogin } from "../lib/login-intent";

const html = readFileSync("public/pokeayman/index.html", "utf8");
const logout = html.slice(
  html.indexOf("async function logoutTeacherSession()"),
  html.indexOf("// Canonical student authentication:"),
);
function harness(signOut: () => Promise<void>) {
  const replace = vi.fn();
  const alert = vi.fn();
  const mockWindow = {
    parent: { pokeaymanAuth: { signOut } },
    top: { location: { replace } },
    history: { replaceState() {} },
    location: {},
    scrollTo() {},
    alert,
  };
  const run = new Function(
    "window",
    "let teacherLogoutEpoch=0, teacherSessionGeneration=0, teacherAsyncGeneration=0, teacherZoneRequestVersion=0, starterScheduleRows=[];" +
      logout +
      ";return logoutTeacherSession;",
  )(mockWindow);
  return { run, replace, alert };
}
it("waits for logout and ignores repeated clicks", async () => {
  let finish!: () => void;
  const signOut = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const { run, replace } = harness(signOut);
  const first = run();
  await run();
  expect(signOut).toHaveBeenCalledTimes(1);
  expect(replace).not.toHaveBeenCalled();
  finish();
  await first;
  expect(replace).toHaveBeenCalledWith("/");
  expect(html).not.toContain("if (b && auth && auth.signOut)");
});
it("does not redirect on failure and allows retry", async () => {
  const { run, replace, alert } = harness(
    vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce(undefined),
  );
  await run();
  expect(alert).toHaveBeenCalledOnce();
  expect(replace).not.toHaveBeenCalled();
  await run();
  expect(replace).toHaveBeenCalledOnce();
});
it("only welcomes a teacher once per explicit login and respects reduced motion", () => {
  new Function(readFileSync("public/pokeayman/login-orbit.js", "utf8"))();
  const welcome = (window as any).pkWelcome;
  const stage = () => document.querySelector<HTMLElement>(".pk-login-arrival");
  markLogin();
  welcome("<trainer>", true);
  expect(stage()?.textContent).toContain("<trainer>");
  expect(stage()?.querySelector("trainer")).toBeNull();
  stage()?.click();
  welcome("Trainer", true);
  expect(stage()).toBeNull();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  try {
    welcome("Student");
    expect(stage()).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps the login card first in the shared fixed popup layout", () => {
  new Function(readFileSync("public/pokeayman/login-orbit.js", "utf8"))();
  const modal = document.createElement("div");
  modal.className = "pk-login-overlay fixed inset-0";
  modal.innerHTML = '<div class="pk-login-card"></div>';
  (window as any).pkOrbit(modal);
  expect(modal.firstElementChild?.className).toBe("pk-login-card");
  expect(modal.lastElementChild?.className).toBe("pk-login-sky");
});
