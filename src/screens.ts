// Screens: the title (the clinic at night), a night shift (the waiting room, the exam, the treatment,
// the ward's medicine rounds), the morning's results, the town at night, the casebook, upgrades and
// settings.
import { afterRound } from "./kit/adplan";
import { core } from "./kit/core";
import { icon } from "./kit/icons";
import { keepAwake, rewardedReady, showRewarded } from "./kit/native";
import { askIfDue, noteGoodMoment } from "./kit/review";
import { settingsScreen } from "./kit/settings";
import { sfx, vibrate } from "./kit/sound";
import { go, h, sheet, toast, wait, type Screen } from "./kit/ui";
import { Loop } from "./kit/loop";
import { randomLook, type Look } from "./cast";
import { Clinic } from "./world";

const PRIVACY = "https://anuragstpl.github.io/nightvet/privacy/";
const S = (d: string, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ic = {
  heart: `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z" fill="#ff7a6b" stroke="#8a2c25" stroke-width="1.3" stroke-linejoin="round"/></svg>`,
  heartBig: `<svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z" fill="currentColor" stroke="#7a2a20" stroke-width="1.1" stroke-linejoin="round"/></svg>`,
  coin: `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#FFC531" stroke="#B8860B" stroke-width="1.6"/><path d="M12 6.5v11M9 9.5h4.5a1.8 1.8 0 0 1 0 3.6H10.5a1.8 1.8 0 0 0 0 3.6H15" stroke="#8a5a00" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`,
  moon: S('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', 20),
  paw: S('<circle cx="7" cy="9" r="1.8"/><circle cx="11" cy="6" r="1.8"/><circle cx="15.5" cy="6.5" r="1.8"/><circle cx="18" cy="10.5" r="1.8"/><path d="M8.5 17.5c0-2.6 1.9-5 4.2-5s4.3 2.4 4.3 5c0 1.6-1.6 2.3-4.3 2.3s-4.2-.7-4.2-2.3z"/>', 20),
  book: S('<path d="M4 4.5h6a2 2 0 0 1 2 2V20a1.5 1.5 0 0 0-1.5-1.5H4zM20 4.5h-6a2 2 0 0 0-2 2V20a1.5 1.5 0 0 1 1.5-1.5H20z"/>', 20),
  map: S('<path d="M9 4.5l-5 2v13l5-2 6 2 5-2v-13l-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>', 20),
  up: S('<path d="M12 19V5M5 12l7-7 7 7"/>', 20),
  bolt: S('<path d="M13 3L5 13.5h6L10 21l8-11h-6z"/>', 20),
  pause: S('<path d="M9 5v14M15 5v14"/>', 20),
  bed: S('<path d="M3 18V8M3 14h18v4M21 14v-2.5A2.5 2.5 0 0 0 18.5 9H11v5"/><circle cx="7" cy="11" r="1.8"/>', 20),
  steth: S('<path d="M6 3v5a4 4 0 0 0 8 0V3"/><path d="M10 12v3a4 4 0 0 0 8 0v-1"/><circle cx="18" cy="12" r="2"/>', 20),
  pill: S('<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-35 12 12)"/><path d="M9.5 8.3l5 6.6"/>', 20),
  back: S('<path d="M15 5l-7 7 7 7"/>', 20),
};

// ---- the core's data ---------------------------------------------------------------------------

interface Up { what: string; have: number; max: number; price: number | null }
interface RegularBrief { id: string; name: string; species: string; owner: string; home: string; visit: number; visits: number }
interface State { night: number; coins: number; hearts: number; treated: number; upgrades: Up[]; seen: string[]; conditions: number; bestNight: number; canDouble: boolean; dailyLast: number; dailyStreak: number; regulars: RegularBrief[] }
export interface Patient { species: string; name: string; pronoun: string; owner: string; owner_look: number; coat: number; regular: string | null; visit: number; complaint: string; at: number; patience: number }
export interface Night { n: number; patients: Patient[]; exams: string[]; treatments: string[]; kennels: number; length: number; pace: number }
interface Treated { hearts: number; right: boolean; pay: number; condition: string; condition_name: string; treatment: string; stay: boolean }
interface TreatRes { treated: Treated; beat: { id: string; n: number; of: number } | null; rounds: number }
interface Close { pay: number; hearts: number; maxHearts: number; right: number; wrong: number; left: number; missed: number; stays: number; streak: number; state: State }

const EXAM: Record<string, [string, number, string]> = {
  eyes: ["Eyes", 4, ""], ears: ["Ears", 4, "dog cat rabbit hamster"], mouth: ["Mouth", 5, ""], legs: ["Legs & paws", 5, "dog cat rabbit hamster tortoise"],
  skin: ["Fur & skin", 4, "dog cat rabbit hamster"], wings: ["Wings", 5, "parrot"], shell: ["Shell", 5, "tortoise"],
  heart: ["Stethoscope", 6, ""], temp: ["Temperature", 6, ""], xray: ["X-ray", 15, ""],
};
const TREAT: Record<string, string> = {
  all_well: "All well: a treat and home", ear_drops: "Ear drops", tweezers: "Pull out the thorn", tummy_meds: "Tummy medicine", antibiotics: "Antibiotics",
  eye_drops: "Eye drops", flea_drops: "Flea drops", tooth_trim: "Trim the tooth", fluids: "Fluids on a drip", splint: "A splint", wing_wrap: "Wrap the wing",
  shell_patch: "Patch the shell", surgery: "Surgery",
};
const STAYS = new Set(["fluids", "splint", "wing_wrap", "shell_patch", "surgery"]);
const SPECIES_NAME: Record<string, string> = { dog: "dog", cat: "cat", rabbit: "rabbit", hamster: "hamster", tortoise: "tortoise", parrot: "parrot" };
const UP_TEXT: Record<string, [string, string[]]> = {
  xray: ["X-ray machine", ["See inside: bones, and things that shouldn't be there"]],
  kennels: ["More kennels", ["A third kennel in the ward", "A fourth kennel"]],
  coffee: ["Coffee machine", ["The night goes a little slower", "And slower still"]],
  waiting: ["Cosy waiting room", ["Owners wait longer, and one more comes", "Longer still, one more", "A fish tank: the longest waits"]],
  nurse: ["Night nurse", ["Gives one missed ward medicine a night for you"]],
};
const OWNER_LOOK: Record<string, Partial<Look>> = {
  Ravi: { hair: "hair_short", hairColor: "#1d1410", top: "top_short", topColor: "#3b7dd8", bottom: "trousers", bottomColor: "#33425b", extras: ["glasses", "backpack"], extraColor: "#e88a3a", skin: "#c58c63" },
  "Meena Aunty": { hair: "hair_bun", hairColor: "#3b2417", top: "robe", topColor: "#d46a9a", bottom: null, extras: ["glasses"], skin: "#dba882", width: 1.08, height: 0.94 },
  Dolly: { hair: "hair_long", hairColor: "#3b2417", top: "robe", topColor: "#e88a3a", bottom: null, extras: [], skin: "#7a4b2f", height: 0.93 },
  "Boatman Bholu": { hair: null, top: "top_short", topColor: "#e2b0a0", bottom: "shorts", bottomColor: "#4b3b2f", extras: ["beard", "sunhat"], extraColor: "#c7b8a1", hairColor: "#e9e4dc", skin: "#7a4b2f" },
  Noor: { hair: "hair_bob", hairColor: "#1d1410", top: "top_short", topColor: "#7fb069", bottom: "trousers", bottomColor: "#33425b", extras: ["backpack"], extraColor: "#9b59b6", skin: "#eec4a6", height: 0.95 },
  Anya: { hair: "hair_bob", hairColor: "#7b2f22", top: "top_long", topColor: "#3a4250", bottom: "trousers", bottomColor: "#2b3240", extras: ["glasses"], skin: "#f6d7c3" },
};
const hashId = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const ownerLook = (p: Patient): Look => (OWNER_LOOK[p.owner] ? randomLook(hashId(p.owner), OWNER_LOOK[p.owner]) : randomLook(p.owner_look));
const clockText = (min: number) => {
  const t = (21 * 60 + Math.floor(min)) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

function webglOk(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function todayIndex(): number {
  const d = new Date();
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 86400000);
}

const coinRow = (n: number) => h("span", { class: "coins" }, h("span", { html: ic.coin }), h("b", { id: "coin-n" }, String(n)));
const heartRow = (n: number) => h("span", { class: "coins" }, h("span", { html: ic.heart }), h("b", {}, String(n)));
const backRow = (title: string, back: () => void, extra?: HTMLElement) =>
  h("div", { class: "row", style: { marginBottom: "14px" } }, h("button", { class: "icon-btn", "aria-label": "Back", html: icon.back, onclick: back }), h("h2", { class: "grow" }, title), extra ?? null);
const upLevels = (st: State) => Object.fromEntries(st.upgrades.map((u) => [u.what, u.have]));

// ---- title -----------------------------------------------------------------------------------

export function titleScreen(): Screen {
  let cl: Clinic | null = null;
  let loop: Loop | null = null;
  return {
    banner: true,
    render() {
      return h("div", { class: "screen title" },
        h("div", { class: "title-stage" }, h("canvas", { id: "stage" })),
        h("div", { class: "title-top" }, h("div", { id: "coins-top", class: "row" }), h("div", { class: "grow" }), h("button", { class: "icon-btn glass", "aria-label": "Settings", html: icon.gear, onclick: () => go(settings()) })),
        h("div", { class: "spacer" }),
        h("div", { class: "title-card" },
          h("div", { class: "logo" }, h("span", { class: "l1" }, "Night Shift"), h("span", { class: "l2" }, "Vet")),
          h("p", { class: "tag" }, "The town's pets get poorly at night. You're the vet on call."),
          h("div", { class: "col", id: "title-buttons" }),
        ),
      );
    },
    async mounted(root) {
      const st = await core<State>("state");
      root.querySelector("#coins-top")!.append(coinRow(st.coins), heartRow(st.hearts));
      const doneToday = st.dailyStreak > 0 && st.dailyLast === todayIndex();
      root.querySelector("#title-buttons")!.append(
        h("button", { class: "btn primary wide big", id: "btn-play", onclick: () => go(nightScreen({})) }, h("span", { html: ic.moon }), ` Start night ${st.night}`),
        h("button", { class: "btn wide daily", id: "btn-daily", disabled: doneToday, onclick: () => go(nightScreen({ daily: todayIndex() })) },
          h("span", { html: ic.bolt }), doneToday ? " Emergency night done" : " Emergency night", st.dailyStreak ? h("small", {}, ` · ${st.dailyStreak} in a row`) : null),
        h("div", { class: "row three" },
          h("button", { class: "btn wide", id: "btn-town", onclick: () => go(townScreen()) }, h("span", { html: ic.map }), h("span", {}, "Town")),
          h("button", { class: "btn wide", id: "btn-casebook", onclick: () => go(casebookScreen()) }, h("span", { html: ic.book }), h("span", {}, "Casebook")),
          h("button", { class: "btn wide", id: "btn-upgrades", onclick: () => go(upgradesScreen()) }, h("span", { html: ic.up }), h("span", {}, "Upgrades")),
        ),
      );
      if (!webglOk()) return;
      cl = new Clinic(root.querySelector<HTMLCanvasElement>("#stage")!);
      cl.idle = true;
      const fit = () => cl && cl.resize(root.clientWidth, root.clientHeight);
      fit();
      window.addEventListener("resize", fit);
      await cl.load();
      if (!cl) return;
      cl.setUpgrades(upLevels(st));
      cl.setClock(150);
      fit();
      const first: Patient = { species: "dog", name: "Biscuit", pronoun: "he", owner: "Ravi", owner_look: 1, coat: 3, regular: "biscuit", visit: 0, complaint: "", at: 0, patience: 0 };
      void cl.admit(ownerLook(first), "dog", first.coat, () => {
        cl?.patient?.show("cone", true);
        cl?.owner?.say(2);
      });
      loop = new Loop((dt) => cl?.step(dt));
      loop.start();
    },
    leave() {
      loop?.stop();
      cl?.dispose();
      cl = null;
    },
  };
}

function settings(): Screen {
  return settingsScreen({
    about: "Night Shift Vet. Run the night shift at a small animal clinic: examine each patient, work out what's wrong, treat them, and look after the ones who stay the night. Made by AIPATH DIGINEXT.",
    privacy: PRIVACY,
    onReset: async () => void (await core("reset")),
    back: () => go(titleScreen()),
    backIcon: icon.back,
  });
}

// ---- a night shift ----------------------------------------------------------------------------

interface Case { p: Patient; i: number; arrived: boolean; done: boolean; called: boolean; findings: Array<{ exam: string; found: string; odd: boolean }>; xray: string | null }
interface Stay { i: number; name: string; kennel: number; due: number[]; given: number; missed: number }

export function nightScreen(opts: { daily?: number }): Screen {
  let cl: Clinic | null = null;
  let loop: Loop | null = null;
  let night: Night | null = null;
  let state: State | null = null;
  let cases: Case[] = [];
  let clock = 0;
  let paused = true;
  let current: Case | null = null;
  let phase: "idle" | "walking" | "exam" | "result" = "idle";
  let busy = false;
  let closing = false;
  let lastMinute = -1;
  let result: TreatRes | null = null;
  const stays: Stay[] = [];
  const beats: Array<{ name: string; n: number; of: number }> = [];
  let bub: { el: HTMLElement; until: number } | null = null;
  let root!: HTMLElement;
  const W = window as unknown as Record<string, unknown>;

  const api = {
    get phase() { return closing ? "done" : phase; },
    get current() { return current ? current.i : -1; },
    get night() { return night; },
    get clock() { return clock; },
    get waiting() { return cases.filter((c) => c.arrived && !c.called && !c.done).length; },
    get nextAt() { const n = cases.find((c) => !c.arrived && !c.done); return n ? n.p.at : -1; },
    get due() { return stays.filter((s) => s.due.some((d, k) => k >= s.given && clock >= d)).map((s) => s.kennel); },
    skipTo(m: number) { clock = Math.max(clock, m); },
    callNext() { callNext(); },
    exam(e: string) { return exam(e); },
    treat(t: string) { return treat(t); },
    next() { next(); },
    dose(k: number) { return dose(k); },
    ward(on: boolean) { setWard(on); },
    get clinic() { return cl; },
  };

  return {
    banner: false,
    render() {
      return h("div", { class: "screen game" },
        h("canvas", { id: "stage" }),
        h("div", { class: "hud" },
          h("button", { class: "icon-btn glass", "aria-label": "Pause", html: ic.pause, onclick: () => void pause() }),
          h("div", { class: "pill clock", id: "hud-clock" }, "21:00"),
          h("div", { class: "grow" }),
          h("button", { class: "pill ward-btn", id: "btn-ward", onclick: () => setWard(cl?.view !== "ward") }, h("span", { html: ic.bed }), h("b", { id: "ward-n" }, "Ward")),
          h("div", { class: "pill", id: "hud-coins" }, h("span", { html: ic.coin }), h("b", { id: "hud-coin-n" }, "0")),
        ),
        h("div", { id: "bubbles" }),
        h("div", { class: "panel case", id: "panel" }, h("p", { class: "muted center" }, "Switching on the lights…")),
      );
    },
    async mounted(r) {
      root = r;
      W.__night = api;
      keepAwake(true);
      try {
        state = await core<State>("state");
        night = await core<Night>("start", opts.daily !== undefined ? { daily: opts.daily } : {});
      } catch (e) {
        toast(String(e));
        go(titleScreen());
        return;
      }
      cases = night.patients.map((p, i) => ({ p, i, arrived: false, done: false, called: false, findings: [], xray: null }));
      root.querySelector("#hud-coin-n")!.textContent = String(state.coins);
      drawPanel();
      if (!webglOk()) {
        root.querySelector("#panel")!.replaceChildren(h("p", {}, "This phone can't draw the 3D clinic."));
        return;
      }
      cl = new Clinic(root.querySelector<HTMLCanvasElement>("#stage")!);
      const fit = () => cl && cl.resize(root.clientWidth, root.clientHeight);
      fit();
      window.addEventListener("resize", fit);
      await cl.load();
      if (!cl) return;
      cl.setUpgrades(upLevels(state));
      fit();
      loop = new Loop(step);
      loop.start();
      if (state.night === 1 && state.treated === 0 && opts.daily === undefined) await howTo();
      paused = false;
    },
    leave() {
      keepAwake(false);
      loop?.stop();
      cl?.dispose();
      cl = null;
      if (W.__night === api) delete W.__night;
    },
    back() {
      void pause();
      return true;
    },
  };

  // ---- the clock ----

  function step(dt: number): void {
    if (!cl || !night) return;
    if (!paused && !closing) {
      // the clinic clock runs while nobody is being examined; exams move it on by their minutes
      clock += dt / night.pace * (phase === "exam" || phase === "result" ? 0.35 : 1);
      for (const c of cases) {
        if (!c.arrived && !c.done && clock >= c.p.at) {
          c.arrived = true;
          sfx.bell();
          if (!current) toast(`${c.p.owner} is here with ${c.p.name}`, 1800);
          drawPanel();
        }
        // owners who wait too long take their pet elsewhere
        if (c.arrived && !c.called && !c.done && clock - c.p.at > c.p.patience) {
          c.done = true;
          void core("left", { i: c.i });
          toast(`${c.p.owner} gave up waiting and took ${c.p.name} home`, 2400);
          sfx.bad();
          drawPanel();
        }
      }
      // medicine rounds that come due, and ones missed
      for (const s of stays) {
        for (let k = s.given + s.missed; k < s.due.length; k++) {
          if (clock > s.due[k] + 70) {
            s.missed++;
            toast(`${s.name} missed a dose of medicine`, 2200);
          }
        }
      }
      const m = Math.floor(clock);
      if (m !== lastMinute) {
        lastMinute = m;
        cl.setClock(m);
        root.querySelector("#hud-clock")!.textContent = clockText(m);
        const due = api.due.length;
        const wb = root.querySelector("#btn-ward")!;
        wb.classList.toggle("alert", due > 0);
        root.querySelector("#ward-n")!.textContent = due ? `Ward · ${due}` : stays.length ? `Ward · ${stays.length}` : "Ward";
        if (cl.view === "ward") drawWard();
        if (phase === "idle") drawPanel();
      }
      const pendingRounds = stays.some((s) => s.given + s.missed < s.due.length);
      if (clock >= night.length || (cases.every((c) => c.done) && !pendingRounds && phase === "idle")) void close();
    }
    cl.step(paused ? 0 : dt);
    placeBubbles();
  }

  // ---- the waiting room and the exam ----

  function waitingList(): Case[] {
    return cases.filter((c) => c.arrived && !c.called && !c.done);
  }

  function callNext(): void {
    if (!cl || current || busy) return;
    const c = waitingList()[0];
    if (!c) return;
    c.called = true;
    current = c;
    phase = "walking";
    setWard(false);
    drawPanel();
    void cl.admit(ownerLook(c.p), c.p.species, c.p.coat, () => {
      phase = "exam";
      cl?.owner?.say(Math.min(3, 1 + c.p.complaint.length / 30));
      bubble(c.p.complaint, c.p.owner);
      drawPanel();
    });
  }

  async function exam(e: string): Promise<void> {
    if (!current || phase !== "exam" || busy || !night) return;
    if (current.findings.some((f) => f.exam === e)) return;
    busy = true;
    try {
      const r = await core<{ found: string; odd: boolean; minutes: number }>("exam", { i: current.i, exam: e });
      clock += r.minutes;
      current.findings.push({ exam: e, found: r.found, odd: r.odd });
      if (e === "xray" && cl) {
        cl.xray({ species: current.p.species, finding: r.found });
        current.xray = cl.xrayPicture();
      }
      if (r.odd) {
        cl?.patient?.react("flinch");
        sfx.soft();
      } else sfx.tap();
    } catch (err) {
      toast(String(err));
    }
    busy = false;
    drawPanel();
  }

  async function treat(t: string): Promise<void> {
    if (!current || phase !== "exam" || busy || !night || !cl) return;
    busy = true;
    const c = current;
    const free = [0, 1, 2, 3].slice(0, night.kennels).find((k) => !cl!.ward[k]);
    const stay = STAYS.has(t);
    let res: TreatRes;
    try {
      res = await core<TreatRes>("treat", { i: c.i, treatment: t, waited: Math.min(1, (clock - c.p.at) / c.p.patience), noroom: stay && free === undefined });
    } catch (err) {
      toast(String(err));
      busy = false;
      return;
    }
    result = res;
    c.done = true;
    const j = res.treated;
    const pet = cl.patient;
    if (j.right) {
      if (t === "splint" || t === "wing_wrap") pet?.show("bandage", true);
      if (t === "surgery" || t === "shell_patch") pet?.show("cone", true);
      pet?.react("happy");
      cl.owner?.setMood("happy");
      cl.owner?.play(j.hearts === 3 ? "happy" : "nod", 0.2, j.hearts === 3);
      bubble(j.hearts === 3 ? thanks(c) : "Thank you, doctor.", c.p.owner);
      j.hearts === 3 ? sfx.great() : sfx.good();
      if (j.stay && free !== undefined) stays.push({ i: c.i, name: c.p.name, kennel: free, due: Array.from({ length: res.rounds }, (_, k) => clock + 80 + k * 90), given: 0, missed: 0 });
      if (res.beat) {
        beats.push({ name: c.p.name, n: res.beat.n, of: res.beat.of });
        setTimeout(() => toast(`${c.p.name}'s story · ${res.beat!.n} of ${res.beat!.of}`, 2200), 1000);
      }
      if (stay && free === undefined) setTimeout(() => toast(`The ward is full: ${c.p.name} goes on to the city hospital`, 2600), 600);
    } else {
      pet?.play("sad");
      cl.owner?.setMood("angry");
      cl.owner?.play("shake", 0.2);
      bubble("That didn't help. We'll try another vet.", c.p.owner);
      sfx.bad();
      vibrate(40);
    }
    if (state) {
      state.coins += j.pay;
      root.querySelector("#hud-coin-n")!.textContent = String(state.coins);
    }
    phase = "result";
    busy = false;
    drawPanel();
  }

  function thanks(c: Case): string {
    const lines = [`Oh, thank you! ${c.p.name} looks better already.`, "You're a lifesaver.", `${c.p.name} says thank you. Well, I do.`, "I can finally sleep tonight!", "Thank you so much, doctor."];
    return lines[(c.i + (night?.n ?? 0)) % lines.length];
  }

  function next(): void {
    if (!cl || phase !== "result" || !current) return;
    const c = current;
    const st = stays.find((s) => s.i === c.i);
    clearBubble();
    cl.discharge(result?.treated.right ? "happy" : "angry", st ? st.kennel : null, () => {
      if (current === c) {
        current = null;
        phase = "idle";
        drawPanel();
      }
    });
    phase = "walking";
    result = null;
    drawPanel();
  }

  // ---- the ward ----

  function setWard(on: boolean): void {
    if (!cl) return;
    if (on && (phase === "exam" || phase === "result")) {
      cl.setView("ward");
      drawWard();
      return;
    }
    cl.setView(on ? "ward" : "exam");
    drawWard();
  }

  async function dose(k: number): Promise<void> {
    const s = stays.find((x) => x.kennel === k);
    if (!s || !cl) return;
    const due = s.due.findIndex((d, n) => n >= s.given + s.missed && clock >= d);
    if (due < 0) return;
    try {
      await core("dose", { i: s.i });
      s.given++;
      cl.dose(k);
      sfx.good();
      clock += 3;
    } catch (e) {
      toast(String(e));
    }
    drawWard();
  }

  function drawWard(): void {
    const box = root?.querySelector("#bubbles");
    if (!box || !cl) return;
    box.querySelectorAll(".kennel-tag").forEach((e) => e.remove());
    if (cl.view !== "ward") return;
    for (const s of stays) {
      const due = s.due.findIndex((d, n) => n >= s.given + s.missed && clock >= d) >= 0;
      const left = s.due.length - s.given - s.missed;
      const nextDue = s.due[s.given + s.missed];
      const tag = h("div", { class: `kennel-tag ${due ? "due" : ""}`, "data-k": String(s.kennel) },
        h("b", {}, s.name),
        due ? h("button", { class: "btn small reward", id: `dose-${s.kennel}`, onclick: () => void dose(s.kennel) }, h("span", { html: ic.pill }), " Medicine")
          : h("small", {}, left > 0 ? `Next dose ${clockText(nextDue)}` : "Sleeping soundly"));
      box.append(tag);
    }
    if (!stays.length) box.append(h("div", { class: "kennel-tag empty", "data-k": "0" }, h("small", {}, "The ward is empty")));
    placeBubbles();
  }

  // ---- the case panel ----

  function drawPanel(): void {
    const panel = root?.querySelector("#panel");
    if (!panel || !night) return;
    if (!current || phase === "idle" || phase === "walking") {
      const wl = waitingList();
      const next = cases.find((c) => !c.arrived && !c.done);
      panel.replaceChildren(h("div", { class: "waiting" },
        h("div", { class: "waitroom" }, wl.length
          ? wl.map((c) => h("div", { class: "wcard" }, h("b", {}, c.p.name), h("small", {}, `${SPECIES_NAME[c.p.species]} · ${c.p.owner}`),
            h("i", { class: "pat", style: { "--p": String(Math.max(0, 1 - (clock - c.p.at) / c.p.patience)) } })))
          : h("p", { class: "quiet" }, next ? `A quiet moment. Next knock at about ${clockText(next.p.at)}.` : stays.length ? "Nobody waiting. Keep an eye on the ward." : "Nobody waiting.")),
        h("div", { class: "row" },
          next && !wl.length ? h("button", { class: "btn", id: "btn-nap", onclick: () => { clock = Math.max(clock, next.p.at); } }, "Put the kettle on") : null,
          h("button", { class: `btn primary big grow ${wl.length ? "throb" : ""}`, id: "btn-call", disabled: !wl.length || phase === "walking", onclick: callNext },
            wl.length ? `Call in ${wl[0].p.name}` : "Waiting room empty")),
      ));
      return;
    }
    const c = current;
    const p = c.p;
    const odd = c.findings.filter((f) => f.odd);
    const header = h("div", { class: "case-head" },
      h("div", { class: "grow" }, h("b", { class: "pname" }, p.name), h("small", {}, `${SPECIES_NAME[p.species]} · brought in by ${p.owner}`)),
      p.regular ? h("span", { class: "tag-reg" }, "Regular") : null);
    if (phase === "result" && result) {
      const j = result.treated;
      panel.replaceChildren(header,
        h("div", { class: `verdict ${j.right ? "good" : "bad"}` },
          h("div", { class: "v-title" }, j.right ? "Well done!" : "Not quite.", h("span", { class: "hearts" }, Array.from({ length: 3 }, (_, k) => h("i", { class: k < j.hearts ? "on" : "", html: ic.heart })))),
          h("p", {}, j.right ? `${j.condition_name}: ${TREAT[j.treatment]}.` : `It was ${j.condition_name.toLowerCase()}.`),
          j.right && j.stay ? h("p", { class: "muted" }, `${p.name} stays in the ward tonight: give the medicine when it's due.`) : null,
          h("p", { class: "pay" }, h("span", { html: ic.coin }), ` +${j.pay}`)),
        h("button", { class: "btn primary big wide", id: "btn-next", onclick: next }, j.right && j.stay ? `Settle ${p.name} in the ward` : "See them out"));
      return;
    }
    const exams = night.exams.filter((e) => !EXAM[e][2] || EXAM[e][2].split(" ").includes(p.species));
    panel.replaceChildren(header,
      h("q", { class: "complaint" }, p.complaint),
      h("div", { class: "exams" }, exams.map((e) => {
        const f = c.findings.find((x) => x.exam === e);
        return h("button", { class: `exam ${f ? (f.odd ? "odd" : "ok") : ""}`, id: `exam-${e}`, disabled: !!f || busy, onclick: () => void exam(e) },
          h("b", {}, EXAM[e][0]), h("small", {}, f ? (f.odd ? "Found something" : "Normal") : `${EXAM[e][1]} min`));
      })),
      h("div", { class: "notes" },
        c.findings.length
          ? c.findings.slice().reverse().map((f) => h("p", { class: f.odd ? "odd" : "" }, h("b", {}, `${EXAM[f.exam][0]}: `), f.found))
          : h("p", { class: "muted" }, "Examine the patient. Each exam takes a few minutes of the night."),
        c.xray ? h("img", { class: "xray-pic", src: c.xray, alt: "The X-ray" }) : null),
      h("button", { class: "btn primary big wide", id: "btn-treat", disabled: busy, onclick: () => void chooseTreatment() }, h("span", { html: ic.pill }), odd.length || c.findings.length >= 2 ? " Treat" : " Treat…"),
    );
  }

  async function chooseTreatment(): Promise<void> {
    if (!night || !current) return;
    const list = h("div", { class: "treat-list" }, night.treatments.map((t) => h("button", { class: `treat ${STAYS.has(t) ? "stay" : ""}`, id: `treat-${t}`, onclick: () => {
      document.querySelector<HTMLElement>(".sheet-wrap")?.click();
      void treat(t);
    } }, TREAT[t], STAYS.has(t) ? h("small", {}, "stays the night") : null)));
    await sheet(h("div", {}, h("h3", {}, `Treat ${current.p.name}`), h("p", { class: "muted" }, "Pick what will help. If you're not sure yet, go back and examine some more."), list),
      [{ label: "Back to the exam", value: "cancel", kind: "ghost" }]);
  }

  // ---- speech bubbles and the ward's tags ----

  function bubble(text: string, who: string): void {
    const box = root.querySelector("#bubbles")!;
    bub?.el.remove();
    const el = h("div", { class: "bubble" }, h("b", {}, who), h("span", {}, text));
    box.append(el);
    bub = { el, until: performance.now() + Math.max(3500, text.length * 70) };
  }
  function clearBubble(): void {
    bub?.el.remove();
    bub = null;
  }
  function placeBubbles(): void {
    if (!cl || !root) return;
    const rr = root.getBoundingClientRect();
    if (bub) {
      if (!cl.owner || performance.now() > bub.until || cl.view === "ward") {
        if (performance.now() > bub.until) clearBubble();
        else bub.el.style.display = "none";
      } else {
        bub.el.style.display = "";
        const at = cl.headOnPage(cl.owner);
        bub.el.style.transform = `translate(${Math.round(at.x - rr.left)}px, ${Math.round(at.y - rr.top)}px) translate(-50%, -100%)`;
      }
    }
    root.querySelectorAll<HTMLElement>(".kennel-tag").forEach((el) => {
      const at = cl!.kennelOnPage(Number(el.dataset.k));
      el.style.transform = `translate(${Math.round(at.x - rr.left)}px, ${Math.round(at.y - rr.top)}px) translate(-50%, -100%)`;
    });
  }

  // ---- morning ----

  async function close(): Promise<void> {
    if (closing) return;
    closing = true;
    // anyone still waiting goes home; the ward's patients are collected in the morning
    for (const c of cases) if (!c.done) void core("left", { i: c.i });
    toast("06:00. The sun's coming up.", 1800);
    await wait(1600);
    let res: Close;
    try {
      res = await core<Close>("close");
    } catch (e) {
      toast(String(e));
      go(titleScreen());
      return;
    }
    cl?.clearWard();
    if (res.hearts >= res.maxHearts * 0.8) noteGoodMoment(2);
    await afterRound();
    go(resultsScreen(res, opts, beats));
  }

  async function howTo(): Promise<void> {
    paused = true;
    await sheet(h("div", { class: "howto" },
      h("h3", {}, "Your first night on call"),
      h("ol", {},
        h("li", {}, "Call in the next patient from the waiting room."),
        h("li", {}, "Listen to the owner, then examine: eyes, ears, stethoscope, temperature… Odd findings show in orange."),
        h("li", {}, "Treat when you're sure. Fewer exams earn more hearts; a wrong guess sends them away."),
        h("li", {}, "Some patients stay the night. Give their medicine in the ward when it's due."),
      ),
    ), [{ label: "Switch on the lights", value: "go", kind: "primary" }]);
    paused = false;
  }

  async function pause(): Promise<void> {
    if (paused) return;
    paused = true;
    const ans = await sheet(h("div", {}, h("h3", {}, "Go home early?"), h("p", {}, "If you leave now, tonight won't count.")), [
      { label: "Leave the clinic", value: "leave", kind: "ghost" },
      { label: "Keep working", value: "stay", kind: "primary" },
    ]);
    if (ans === "leave") go(titleScreen());
    else paused = false;
  }
}

// ---- results ---------------------------------------------------------------------------------

function resultsScreen(res: Close, opts: { daily?: number }, beats: Array<{ name: string; n: number; of: number }>): Screen {
  return {
    banner: true,
    render() {
      const share = res.maxHearts ? res.hearts / res.maxHearts : 0;
      const title = opts.daily !== undefined ? "Emergency night done" : share >= 0.85 ? "A brilliant night" : share >= 0.55 ? "A good night's work" : "A tough night";
      return h("div", { class: "screen results" },
        h("div", { class: "res-card" },
          h("h2", {}, title),
          h("div", { class: "big-hearts" }, h("span", { html: ic.heartBig }), h("b", {}, `${res.hearts}`), h("small", {}, ` / ${res.maxHearts}`)),
          h("div", { class: "res-rows" },
            h("div", {}, h("span", {}, "Patients helped"), h("b", {}, String(res.right))),
            res.wrong ? h("div", {}, h("span", {}, "Sent away"), h("b", {}, String(res.wrong))) : null,
            res.left ? h("div", {}, h("span", {}, "Gave up waiting"), h("b", {}, String(res.left))) : null,
            res.stays ? h("div", {}, h("span", {}, "Stayed the night"), h("b", {}, res.missed ? `${res.stays} (${res.missed} doses missed)` : String(res.stays))) : null,
            opts.daily !== undefined ? h("div", {}, h("span", {}, "Emergency streak"), h("b", {}, `${res.streak} day${res.streak === 1 ? "" : "s"}`)) : null,
            h("div", { class: "pay" }, h("span", {}, "Fees"), h("b", {}, h("span", { html: ic.coin }), ` ${res.pay}`)),
          ),
          beats.length ? h("div", { class: "beats" }, h("small", {}, "Regulars"), beats.map((b) => h("p", {}, h("b", {}, b.name), ` · visit ${b.n} of ${b.of}`))) : null,
          h("div", { class: "col", id: "res-buttons" }),
        ),
      );
    },
    mounted(root) {
      const box = root.querySelector("#res-buttons")!;
      if (res.state.canDouble && rewardedReady()) {
        const b = h("button", { class: "btn reward wide", id: "btn-double", onclick: async () => {
          b.setAttribute("disabled", "");
          if (await showRewarded()) {
            await core("double");
            toast(`Fees doubled: +${res.pay}`);
            b.remove();
          } else b.removeAttribute("disabled");
        } }, h("span", { html: ic.coin }), " Double the fees");
        box.append(b);
      }
      box.append(
        opts.daily !== undefined
          ? h("button", { class: "btn primary wide big", id: "btn-next", onclick: () => go(titleScreen()) }, "Done")
          : h("button", { class: "btn primary wide big", id: "btn-next", onclick: () => go(nightScreen({})) }, `Night ${res.state.night}`),
        h("div", { class: "row" },
          h("button", { class: "btn wide", onclick: () => go(upgradesScreen()) }, h("span", { html: ic.up }), " Upgrades"),
          h("button", { class: "btn wide", onclick: () => go(titleScreen()) }, "Home"),
        ),
      );
      if (res.hearts >= res.maxHearts * 0.9) askIfDue(3);
    },
  };
}

// ---- the town, the casebook, upgrades -----------------------------------------------------------

export function townScreen(): Screen {
  let onMsg: ((e: MessageEvent) => void) | null = null;
  return {
    banner: true,
    render() {
      return h("div", { class: "screen list town" },
        backRow("Town at night", () => go(titleScreen())),
        h("div", { class: "map-wrap" }, h("iframe", { id: "map", title: "Map of the town at night", src: `${import.meta.env.BASE_URL || "/"}town/index.html?night` })),
        h("div", { class: "col", id: "homes" }));
    },
    async mounted(root) {
      const st = await core<State>("state");
      const PLACE: Record<string, string> = { lane: "Neem Tree Lane", college: "College Gate", station: "Railway Station", market: "Old Market", ghats: "River Ghats", office: "Tech Park" };
      root.querySelector("#homes")!.append(
        h("div", { class: "card spot here", id: "home-clinic" }, h("b", {}, "The clinic"), h("p", {}, "Old Market, above the spice shop. Open all night.")),
        ...st.regulars.map((r) => h("div", { class: `card spot ${r.visit ? "" : "unknown"}`, id: `home-${r.id}` },
          h("div", { class: "grow" }, h("b", {}, r.visit ? `${r.name} the ${r.species}` : "A patient you haven't met"), h("p", {}, r.visit ? `Lives at ${PLACE[r.home]} with ${r.owner}.` : `Somewhere near ${PLACE[r.home]}.`)),
          h("small", {}, `${r.visit} of ${r.visits}`))),
      );
      const send = () => root.querySelector<HTMLIFrameElement>("#map")?.contentWindow?.postMessage({ vet: "homes", clinic: "market", homes: st.regulars.filter((r) => r.visit).map((r) => ({ id: r.id, name: r.name, home: r.home })) }, "*");
      root.querySelector<HTMLIFrameElement>("#map")?.addEventListener("load", send);
      onMsg = (e: MessageEvent) => {
        const d = e.data as { vet?: string; place?: string };
        if (d?.vet !== "tap" || !d.place) return;
        const card = root.querySelector<HTMLElement>(`#home-${d.place}`);
        card?.scrollIntoView({ behavior: "smooth", block: "center" });
      };
      window.addEventListener("message", onMsg);
      send();
    },
    leave() {
      if (onMsg) window.removeEventListener("message", onMsg);
    },
  };
}

interface Casebook { conditions: Array<{ id: string; name: string; seen: boolean; species: string; signs: Array<{ exam: string; found: string }>; treat: string }>; regulars: Array<{ id: string; name: string; species: string; owner: string; of: number; visits: Array<{ condition: string; said: string }> }> }

export function casebookScreen(): Screen {
  return {
    banner: true,
    render() {
      return h("div", { class: "screen list" }, backRow("Casebook", () => go(titleScreen())), h("div", { class: "col", id: "cb" }));
    },
    async mounted(root) {
      const cb = await core<Casebook>("casebook");
      const box = root.querySelector("#cb")!;
      const seen = cb.conditions.filter((c) => c.seen).length;
      box.append(h("p", { class: "muted" }, `${seen} of ${cb.conditions.length} cases solved. Each one you treat goes in the book, with what to look for.`));
      box.append(...cb.conditions.map((c) => c.seen
        ? h("div", { class: "card case-card", id: `case-${c.id}` }, h("b", {}, c.name), h("p", { class: "muted" }, c.species.split(" ").map((s) => SPECIES_NAME[s] + "s").join(", ")),
          c.signs.length ? h("ul", {}, c.signs.map((s) => h("li", {}, h("b", {}, `${EXAM[s.exam]?.[0] ?? s.exam}: `), s.found))) : h("p", {}, "Every exam comes back normal."),
          h("p", { class: "treat-line" }, "Treat with: ", h("b", {}, c.treat)))
        : h("div", { class: "card case-card unknown" }, h("b", {}, "Not seen yet"))));
      const met = cb.regulars.filter((r) => r.visits.length);
      if (met.length) {
        box.append(h("h3", { style: { marginTop: "16px" } }, "Regulars"));
        box.append(...met.map((r) => h("div", { class: "card reg" },
          h("div", { class: "row" }, h("b", { class: "grow" }, `${r.name} the ${r.species}`), h("small", {}, `${r.visits.length} of ${r.of}`)),
          h("p", { class: "muted" }, `Brought in by ${r.owner}.`),
          h("div", { class: "beats" }, r.visits.map((v) => h("q", {}, v.said, h("small", {}, ` (${v.condition.toLowerCase()})`)))))));
      }
    },
  };
}

export function upgradesScreen(): Screen {
  return {
    banner: true,
    render() {
      return h("div", { class: "screen list" }, backRow("Upgrades", () => go(titleScreen()), h("div", { id: "coins-up" })), h("div", { class: "col", id: "ups" }));
    },
    async mounted(root) {
      const draw = (st: State) => {
        root.querySelector("#coins-up")!.replaceChildren(coinRow(st.coins));
        root.querySelector("#ups")!.replaceChildren(
          ...st.upgrades.map((u) => {
            const [name, steps] = UP_TEXT[u.what];
            const pips = h("div", { class: "pips" }, Array.from({ length: u.max }, (_, k) => h("i", { class: k < u.have ? "on" : "" })));
            return h("div", { class: "card up" },
              h("div", { class: "grow" }, h("b", {}, name), h("p", {}, u.have < u.max ? steps[u.have] : steps[u.max - 1]), pips),
              u.price === null
                ? h("span", { class: "done" }, "All done")
                : h("button", { class: "btn primary", id: `buy-${u.what}`, disabled: st.coins < u.price, onclick: async () => {
                  try {
                    draw(await core<State>("buy", { what: u.what }));
                    sfx.coin();
                  } catch (e) {
                    toast(String(e));
                  }
                } }, h("span", { html: ic.coin }), ` ${u.price}`));
          }),
        );
      };
      draw(await core<State>("state"));
    },
  };
}
