// Hooks for the emulator smoke test and store screenshots: play a night by the right answers (some
// patients treated wrong on purpose), give the ward's medicine, stop at any point.
import { core } from "./kit/core";
import { go, wait } from "./kit/ui";
import { casebookScreen, nightScreen, titleScreen, townScreen, upgradesScreen } from "./screens";

type W = Window & Record<string, any>;
async function until(f: () => boolean, ms = 20000) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (f()) return true;
    await wait(80);
  }
  return false;
}
const text = () => (document.querySelector("#app .screen") as HTMLElement | null)?.innerText.slice(0, 400) ?? "";
const click = (sel: string) => (document.querySelector(sel) as HTMLElement | null)?.click();
/** The exams that find something for each treatment (what a careful vet would check). */
const LOOK: Record<string, string[]> = {
  ear_drops: ["ears"], tweezers: ["legs"], tummy_meds: ["heart", "temp"], antibiotics: ["temp", "eyes"], splint: ["legs"], eye_drops: ["eyes"],
  surgery: ["heart", "mouth"], fluids: ["mouth", "eyes"], tooth_trim: ["mouth"], wing_wrap: ["wings"], flea_drops: ["skin"], shell_patch: ["shell"], all_well: ["eyes", "heart"],
};

export function installTestHooks(): void {
  const w = window as W;
  w.__g = {
    core,
    text,
    go: { title: () => go(titleScreen()), upgrades: () => go(upgradesScreen()), town: () => go(townScreen()), casebook: () => go(casebookScreen()) },
    /** Plays a night by the answers; patients in `wrong` get the wrong treatment. Stops when patient `stop` is on the table (-1: to the end). */
    async auto(wrong: number[] = [], stop = -1, pace = 250, daily?: number) {
      go(nightScreen(daily === undefined ? {} : { daily }));
      if (await until(() => !!document.querySelector(".sheet-wrap .btn.primary"), 6000)) {
        await wait(300);
        click(".sheet-wrap .btn.primary");
      }
      if (!(await until(() => !!w.__night?.night, 30000))) return "no night: " + text();
      const N = () => w.__night;
      for (;;) {
        // medicine that's due first
        for (const k of N().due) await N().dose(k);
        if (N().phase === "done") break;
        if (N().phase === "idle") {
          if (N().waiting) N().callNext();
          else if (N().nextAt >= 0) N().skipTo(N().nextAt);
          else N().skipTo(N().clock + 30);
          await wait(120);
          continue;
        }
        if (N().phase === "walking") { await wait(150); continue; }
        if (N().phase === "exam") {
          const i: number = N().current;
          if (i === stop) return "stopped at " + i;
          const ans: string = await core("_answer", { i });
          const sp: string = N().night.patients[i].species;
          for (const e of LOOK[ans] ?? ["eyes"]) {
            if (e === "legs" && sp === "parrot") continue;
            await N().exam(e);
            await wait(pace);
          }
          const t = wrong.includes(i) ? (ans === "ear_drops" ? "eye_drops" : "ear_drops") : ans;
          await N().treat(t);
          await wait(pace + 600);
          N().next();
          await wait(pace);
          continue;
        }
        await wait(100);
      }
      if (!(await until(() => !!document.querySelector(".screen.results"), 60000))) return "no results: " + text();
      await wait(400);
      return text();
    },
  };
}
