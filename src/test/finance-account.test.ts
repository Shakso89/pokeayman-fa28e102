import { it, expect } from "vitest";
import html from "../../public/pokeayman/index.html?raw";

function finance(hours = 0) {
  const extract = (name: string) => {
    const start = html.lastIndexOf("function " + name + "(");
    return html.slice(start, html.indexOf("\n}", start) + 2);
  };
  document.body.innerHTML =
    '<input id="financial-hourly-rate" value="800"><b id="finance-v40-wheel-regular">NT64,800</b><strong id="financial-overview-net">NT64,800</strong><div id="financial-school-breakdown"></div>';
  const frames: FrameRequestCallback[] = [];
  const api = new Function(
    "hours",
    "document",
    "window",
    "requestAnimationFrame",
    `
 const unpaidDatesForSchool=()=>[],financialHoursForMonth=()=>({recurring:hours,oneTime:0});
 const teacherSchedule={entries:hours?[{school:"Sample"}]:[]},subHours=[],financialInsuranceDeductions=[];
 const financialMonth=()=>"2027-01",unpaidDateSet=()=>[],normalizedUnpaidEntries=()=>[],financialUnpaidDailyBreakdown=()=>[];
 const currentTeacherZoneOwnerScope=()=>scope;
 let scope="first",teacherZoneOwnerScope=scope;
 ${extract("formatCurrency")}
 ${extract("animateFinanceV40Metrics")}
 ${extract("renderFinancialExtras")}
 return {animateFinanceV40Metrics,renderFinancialExtras,switchAccount(){scope=teacherZoneOwnerScope="second"}}
 `,
  )(hours, document, { matchMedia: () => ({ matches: false }) }, (fn: FrameRequestCallback) =>
    frames.push(fn),
  );
  return {
    ...api,
    finish: () => frames.splice(0).forEach((fn) => fn(performance.now() + 1000)),
    amounts: () =>
      Array.from(
        document.querySelectorAll("#finance-v40-wheel-regular,#financial-overview-net"),
        (el) => el.textContent,
      ),
  };
}
it("keeps the empty schedule at zero after a previous salary animation completes", () => {
  const f = finance();
  f.animateFinanceV40Metrics();
  f.renderFinancialExtras();
  expect(f.amounts()).toEqual(["NT0", "NT0"]);
  f.finish();
  expect(f.amounts()).toEqual(["NT0", "NT0"]);
});
it("does not repaint a previous account after switching teacher", () => {
  const f = finance();
  f.animateFinanceV40Metrics();
  f.switchAccount();
  document
    .querySelectorAll("#finance-v40-wheel-regular,#financial-overview-net")
    .forEach((el) => (el.textContent = "NT0"));
  f.finish();
  expect(f.amounts()).toEqual(["NT0", "NT0"]);
});

it("still shows current paid hours when the animation finishes", () => {
  const f = finance(4);
  f.renderFinancialExtras();
  f.animateFinanceV40Metrics();
  f.finish();
  expect(f.amounts()).toEqual(["NT3,200", "NT3,200"]);
});
