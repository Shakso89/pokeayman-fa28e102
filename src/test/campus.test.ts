import { it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
const read = (file: string) => readFileSync("public/pokeayman/" + file, "utf8");
const html = read("index.html");
function setup(manager = true, admin = false, multi = false) {
  const school = { school_name: "O'Brien", __backendId: "s" };
  const teacher = { teacher_name: "Sam", __backendId: "t" };
  const cls = { class_name: "Blue", __backendId: "c", class_pin: "123456" };
  const page = html
    .split('<div id="view-schools">')[1]
    .split('<script src="/pokeayman/campus.js')[0];
  document.body.innerHTML = page;
  const open = vi.fn(),
    edit = vi.fn();
  const env = {
    classTeacherAvatarFor: () => "",
    currentTeacher: "Sam",
    getSchools: () => (multi ? [school, { school_name: "East", __backendId: "e" }] : [school]),
    getClasses: () => [cls, { class_name: "Restricted" }],
    getStudents: () => [{}],
    canManageSchool: () => manager,
    navigateTo: open,
    openEditSchoolModal: edit,
    allData: [teacher, cls],
    getAllTeacherClasses: () => [cls],
    getAssignedClasses: () => [],
    getAssignedSchools: () => [],
    teacherAvatarSrc: () => "",
    isTeacherAdminRecord: () => admin,
    isSchoolManager: () => false,
    escapeAdminText: String,
    canOpenClass: (_school: string, name: string) => name !== "Restricted",
    getAdminTeacherRecord: () => null,
    getClassTeacherNames: () => ["Sam"],
    getTeachersForSchool: () => [teacher],
    isAymanTeacher: () => false,
  };
  new Function(...Object.keys(env), read("campus.js"))(...Object.values(env));
  (window as any).renderSchoolsList();
  return {open,edit};
}
const el = (s: string) => document.querySelector(s) as HTMLInputElement;
it("opens cards independently of editing, handles apostrophes and hides creation until requested", () => {
  const { open, edit } = setup();
  expect(el("#add-school-form").hidden).toBe(true);
  el("#campus-add").click();
  expect(document.activeElement).toBe(el("#new-school-name"));
  el("#campus-dismiss").click();
  el(".campus-edit").click();
  expect(edit).toHaveBeenCalledWith("s", "O'Brien");
  expect(open).not.toHaveBeenCalled();
  expect(el(".campus-class")).toBeNull();
  el(".campus-open").click();
  expect(open).toHaveBeenCalledWith("classes", "O'Brien");
});
it("hides editing without permission",()=>{setup(false);expect(el(".campus-edit")).toBeNull()});
it("shows multiple schools without exposing class names", () => {
  const { open } = setup(true, false, true);
  expect(el("#schools-list").textContent).not.toContain("Blue");
  el(".slot:last-child .campus-open").click();
  expect(open).toHaveBeenCalledWith("classes", "East");
});

it("stages the cover for school save and rejects oversized files", async () => {
  setup();
  const host = document.createElement("div");
  host.innerHTML = '<button id="es-cover"><img></button>';
  const proto = HTMLDialogElement.prototype;
  proto.showModal = function () {
    this.open = true;
  };
  proto.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  const patch = (window as any).setupSchoolCover(host, {
    school_name: "O'Brien",
    school_cover: "https://example.org/cover.jpg",
  });
  (host.firstChild as HTMLButtonElement).click();
  const input = el("#sc-upload");
  Object.defineProperty(input, "files", {
    value: [new File([new Uint8Array(15 * 1024 * 1024 + 1)], "large.png", { type: "image/png" })],
  });
  input.dispatchEvent(new Event("change"));
  expect(el("#sc-status").textContent).toContain("15 MB");
  el("#sc-reset").click();
  el("#sc-cancel").click();
  expect(patch()).toEqual({});
  (host.firstChild as HTMLButtonElement).click();
  el("#sc-reset").click();
  el("#sc-apply").click();
  expect(patch()).toEqual({ school_cover: "" });
});
