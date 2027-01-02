import shell from "../../../public/pokeayman/teacher-shell.js?raw";
import html from "../../../public/pokeayman/index.html?raw";
import { test, expect, vi } from "vitest";
import { act } from "react";
import { fireEvent } from "@testing-library/react";
import bridge from "../../../public/pokeayman/admin-hub.js?raw";
import { mount } from "./Hub.jsx";

test("admin frame, theme, scopes, tools, inventory, access and teardown", async () => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const w = frame.contentWindow as any;
  const doc = w.document;
  doc.body.innerHTML = '<section id="tab-admin"><div id="tools"></div></section>';
  const host = doc.querySelector("section");
  const parent = w.parent;
  parent.mountAdminHub = async () => mount;
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const publishAdminConfig = vi.fn(async () => ({ isOk: true }));
  Object.assign(w, {
    activeMainTab: "admin",
    currentRole: "teacher",
    canAccessAdmin: () => false,
    getAllTeacherClasses: () => [{ school_name: "East", class_name: "Blue", __backendId: 1 }],
    getClassTeacherNames: () => ["A"],
    getPokemons: () => [{ pokemon_id: 2, owner: "B" }],
    getTeachers: () => [{ teacher_name: "A", __backendId: 1 }],
    isTeacherAdminRecord: () => true,
    getRoleTierLabel: () => "Admin",
    getSchools: () => [
      { school_name: "East", __backendId: 1 },
      { school_name: "West", __backendId: 2 },
    ],
    getAllStudents: () => [{ student_name: "B", class_memberships: "East / Blue", __backendId: 2 }],
    allData: [],
    pokemonCatalog: [
      { id: 1, name: "Free" },
      { id: 2, name: "Taken" },
      { id: 3, name: "Busy" },
    ],
    liveRaceIds: new Set([3]),
    refreshRaceStock: async () => true,
    gameInventory: [{ name: "Game A", fn: "A", requiredPro: true, proOnly: true }],
    publishedConfig: { catalogPrices: { 1: 22 } },
    publishAdminConfig,
    adminAdventure: vi.fn(),
    selectControlsSubtab: vi.fn(),
    selectUsersSubtab: vi.fn(),
    selectAnalyticsSubtab: vi.fn(),
    adminRecipients: (group: string) => (group === "pro" ? [{ __backendId: 3 }] : []),
    sendTeacherNotifications: vi.fn(async () => 1),
    renderPricingPlansModal: vi.fn(),
    adminReport: vi.fn(() => ({
      userDirectory: [],
      timeline: [],
      rankedFeatures: [],
      creditActions: {},
      totalSeconds: 0,
    })),
    setPokeaymanThemeMode: (v: boolean) => doc.body.classList.toggle("ts-bright", v),
    showMainTab: () => w.closeAdminHub(),
  });
  w.eval(bridge);
  await w.openAdminHub();
  expect(host.shadowRoot).toBeNull();
  w.canAccessAdmin = () => true;
  await act(async () => await w.openAdminHub());
  const shadow = host.shadowRoot;
  const buttons = (s: string) => Array.from(shadow.querySelectorAll(s)) as HTMLButtonElement[];
  const click = async (s: string, i = 0) => {
    await act(async () => {
      buttons(s)[i].click();
    });
  };
  expect(buttons("nav button")).toHaveLength(13);
  for (let i = 0; i < 13; i++) {
    await click("nav button", i);
    expect(shadow.querySelector("h1").textContent).toBe(buttons("nav button")[i].textContent);
  }
  expect(w.selectAnalyticsSubtab).not.toHaveBeenCalled();
  expect(w.adminReport).toHaveBeenCalled();
  expect(w.selectUsersSubtab).not.toHaveBeenCalled();
  for (const i of [1, 2, 3, 4, 5, 6, 9, 10, 11]) {
    await click("nav button", i);
    expect(shadow.querySelector("slot")).toBeNull();
    expect(shadow.textContent).not.toContain("Management tools");
  }
  await click("nav button", 4);
  await act(async () =>
    buttons(".tools button")
      .find((b) => b.textContent === "Transactions")!
      .click(),
  );
  expect(shadow.querySelector("slot")).toBeNull();
  expect(shadow.textContent).toContain("No matching credit entries");
  await click("nav button", 5);
  await click(".perk button");
  expect(shadow.querySelector("form p").textContent).toBe(
    "Every teacher receives 100 free credits to get started!",
  );
  await click("section header button");
  await click("main header .primary", 1);
  fireEvent.change(shadow.querySelector("form input"), { target: { value: "Starter" } });
  await act(async () => {
    fireEvent.submit(shadow.querySelector("form"));
  });
  expect(publishAdminConfig).toHaveBeenCalledWith(
    expect.objectContaining({
      pricingPlans: [expect.objectContaining({ name: "Starter" })],
      catalogPrices: { 1: 22 },
    }),
  );
  await click(".perk button");
  expect(shadow.querySelector("form")).toBeTruthy();
  await click("nav button", 9);
  expect(shadow.querySelector("form button").disabled).toBe(true);

  fireEvent.change(shadow.querySelector("form select"), { target: { value: "pro" } });
  fireEvent.change(shadow.querySelector("form input"), { target: { value: "News" } });
  fireEvent.change(shadow.querySelector("form textarea"), { target: { value: "Hello" } });
  expect(shadow.querySelector(".notice").textContent).toContain("Hello");
  expect(w.sendTeacherNotifications).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.submit(shadow.querySelector("form"));
  });
  expect(w.sendTeacherNotifications).toHaveBeenCalledWith(
    [{ __backendId: 3 }],
    "News",
    "Hello",
    "admin",
  );
  await click("nav button", 10);
  await click(".tools button", 1);
  fireEvent.change(shadow.querySelector('[aria-label="Report period"]'), {
    target: { value: "month" },
  });
  expect(w.adminReport).toHaveBeenLastCalledWith("student", "__all__", "month");
  await click('[aria-label="Switch theme"]');
  expect(shadow.querySelector(".app.light")).toBeTruthy();
  await click("nav button", 3);
  fireEvent.change(shadow.querySelector(".school select"), { target: { value: "West" } });
  expect(shadow.querySelector(".row")).toBeNull();
  await click("nav button", 2);
  fireEvent.change(shadow.querySelector(".school select"), { target: { value: "East" } });
  expect(shadow.querySelector(".row").textContent).toContain("Unlimited");
  await click("nav button", 6);
  await click(".cards button", 1);
  expect(shadow.querySelector("dialog").textContent).not.toContain("Create challenge");
  await click('[aria-label="Close"]');
  await click(".cards button");
  await act(async () =>
    buttons("dialog button")
      .find((b) => b.textContent?.includes("Create challenge"))!
      .click(),
  );
  expect(w.adminAdventure).toHaveBeenLastCalledWith("East", undefined, 0, 1);
  expect(shadow.querySelector("slot").assignedElements()[0].id).toBe("tools");
  await click("nav button", 8);
  await click(".cards button");
  expect(shadow.querySelector('option[value="default"]')).toBeNull();
  await act(async () => {
    fireEvent.change(shadow.querySelector("dialog select"), { target: { value: "off" } });
    fireEvent.submit(shadow.querySelector("form"));
  });
  expect(publishAdminConfig).toHaveBeenCalledWith({
    catalogPrices: { 1: 22 },
    gameAccess: { A: "off" },
  });
  await click("footer button");
  expect(doc.body.classList.contains("hub-open")).toBe(false);
  expect(shadow.querySelector("nav")).toBeNull();
  delete parent.mountAdminHub;
  frame.remove();
});

test("Admin Hub has one direct entry without legacy submenus", () => {
  expect(shell).toContain('data-ts="admin"');
  expect(shell).not.toMatch(/ts-admin-content|admin-users|admin-controls|admin-analytics/);
  expect(html).not.toMatch(/class="admin-sub-tab |data-users-subtab=|data-controls-subtab=/);
  expect(html).toContain('id="admin-subtab-challenges"');
  expect(html).toContain('id="admin-subtab-home-arch"');
  expect(bridge).not.toContain("selectUsersSubtab");
});
