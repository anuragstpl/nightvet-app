//! Night Shift Vet core: the night's patients (species, owner, what's wrong, what each exam finds),
//! the clinic clock, judging a treatment, the overnight ward and its medicine rounds, regular
//! patients whose stories go on over the nights, upgrades and the player's progress.

mod rng;

use rng::Rng;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

// ---- what can be wrong -------------------------------------------------------------------------

pub const SPECIES: [&str; 6] = ["dog", "cat", "rabbit", "hamster", "tortoise", "parrot"];

/// Exams: id, what it's called, minutes it takes, which species it applies to ("" = all).
pub const EXAMS: [(&str, &str, u32, &str); 10] = [
    ("eyes", "Look at the eyes", 4, ""),
    ("ears", "Look in the ears", 4, "dog cat rabbit hamster"),
    ("mouth", "Look in the mouth", 5, ""),
    ("legs", "Feel the legs and paws", 5, "dog cat rabbit hamster tortoise"),
    ("skin", "Check the fur and skin", 4, "dog cat rabbit hamster"),
    ("wings", "Check the wings", 5, "parrot"),
    ("shell", "Check the shell", 5, "tortoise"),
    ("heart", "Listen to the heart and tummy", 6, ""),
    ("temp", "Take the temperature", 6, ""),
    ("xray", "X-ray", 15, ""),
];

/// A condition: id, name, the treatment that fixes it, whether the pet stays overnight, which
/// species get it, and what each exam finds (exams not listed find nothing wrong).
pub struct Condition {
    pub id: &'static str,
    pub name: &'static str,
    pub treat: &'static str,
    pub stay: bool,
    pub species: &'static str,
    pub signs: &'static [(&'static str, &'static str)],
    pub complaints: &'static [&'static str],
}

pub const CONDITIONS: [Condition; 13] = [
    Condition { id: "ear_mites", name: "Ear mites", treat: "ear_drops", stay: false, species: "dog cat rabbit",
        signs: &[("ears", "Dark, gritty wax. Something tiny is moving in there.")],
        complaints: &["Keeps shaking {their} head.", "Scratching {their} ears all evening.", "{They} won't stop rubbing {their} ear on the sofa."] },
    Condition { id: "thorn", name: "A thorn in the paw", treat: "tweezers", stay: false, species: "dog cat rabbit",
        signs: &[("legs", "A thorn stuck deep in one paw pad.")],
        complaints: &["{They}'re limping and won't let me touch {their} foot.", "Holding one paw up since the walk.", "Limping all of a sudden."] },
    Condition { id: "tummy", name: "An upset tummy", treat: "tummy_meds", stay: false, species: "dog cat rabbit hamster",
        signs: &[("heart", "Loud gurgling from the tummy. The heart is fine."), ("temp", "38.9 °C: a touch warm.")],
        complaints: &["{They} ate something in the park and now {they}'re miserable.", "Off {their} food and very quiet.", "Sick twice tonight."] },
    Condition { id: "infection", name: "An infection", treat: "antibiotics", stay: false, species: "dog cat rabbit hamster parrot tortoise",
        signs: &[("temp", "40.2 °C: a high fever."), ("eyes", "Dull, tired eyes."), ("heart", "A fast heartbeat.")],
        complaints: &["{They}'re hot and sleepy and won't play.", "Not {themself} at all since this morning.", "Shivering and hiding under the bed."] },
    Condition { id: "fracture", name: "A broken leg", treat: "splint", stay: true, species: "dog cat rabbit tortoise",
        signs: &[("legs", "One leg is swollen and very sore to touch."), ("xray", "A clean crack across the bone.")],
        complaints: &["{They} jumped off the wall and landed badly.", "{They} can't put any weight on {their} leg.", "A bicycle bumped {them}. {They} cried and now won't walk."] },
    Condition { id: "eye", name: "An eye infection", treat: "eye_drops", stay: false, species: "dog cat rabbit hamster parrot tortoise",
        signs: &[("eyes", "One eye is red, puffy and gummy.")],
        complaints: &["{Their} eye is half shut and weepy.", "{They} keep pawing at {their} eye.", "A sticky eye since yesterday."] },
    Condition { id: "swallowed", name: "Swallowed something", treat: "surgery", stay: true, species: "dog",
        signs: &[("heart", "No gurgles at all: the tummy is too quiet."), ("mouth", "Bits of fluff caught in the teeth."), ("xray", "A sock, scrunched up in the tummy!")],
        complaints: &["{They} won't eat and keeps trying to be sick.", "{They} were chewing my laundry and now look awful.", "{Their} tummy is sore and {they} won't lie down."] },
    Condition { id: "dehydrated", name: "Dehydration", treat: "fluids", stay: true, species: "hamster tortoise parrot rabbit",
        signs: &[("mouth", "Dry, sticky gums."), ("skin", "A pinch of skin is slow to spring back."), ("eyes", "Slightly sunken eyes.")],
        complaints: &["{Their} water bottle was blocked all day.", "{They}'re very weak and wobbly.", "{They} haven't drunk anything for ages."] },
    Condition { id: "tooth", name: "An overgrown tooth", treat: "tooth_trim", stay: false, species: "rabbit hamster",
        signs: &[("mouth", "One front tooth has grown long and sharp.")],
        complaints: &["{They} drop food and can't chew.", "Drooling and very fussy about food.", "{They} only nibble at {their} dinner now."] },
    Condition { id: "wing", name: "A sprained wing", treat: "wing_wrap", stay: true, species: "parrot",
        signs: &[("wings", "One wing droops and is sore at the joint."), ("xray", "The bones are fine: it's a sprain.")],
        complaints: &["{They} flew into the window.", "{They} can't fly up to {their} perch.", "One wing is hanging low."] },
    Condition { id: "fleas", name: "Fleas", treat: "flea_drops", stay: false, species: "dog cat",
        signs: &[("skin", "Tiny black specks in the fur, and red bites.")],
        complaints: &["{They} scratch all night and keep us awake.", "Itchy, itchy, itchy.", "There are little bites on {their} tummy."] },
    Condition { id: "shell", name: "A cracked shell", treat: "shell_patch", stay: true, species: "tortoise",
        signs: &[("shell", "A small crack along the edge of the shell."), ("xray", "The crack doesn't go deep.")],
        complaints: &["The garden table fell on {them}.", "There's a crack in {their} shell!", "{They} tumbled down the steps."] },
    Condition { id: "healthy", name: "Nothing wrong", treat: "all_well", stay: false, species: "dog cat rabbit hamster tortoise parrot",
        signs: &[],
        complaints: &["{They} sneezed once. Just once. I'm worried.", "{They}'ve been a bit quiet. Is that bad?", "Can you just check {them}? I couldn't sleep."] },
];

/// Treatments: id, name, which upgrade unlocks it (0 = from the start).
pub const TREATMENTS: [(&str, &str); 13] = [
    ("all_well", "All well: a treat and home"),
    ("ear_drops", "Ear drops"),
    ("tweezers", "Pull out the thorn"),
    ("tummy_meds", "Tummy medicine"),
    ("antibiotics", "Antibiotics"),
    ("eye_drops", "Eye drops"),
    ("flea_drops", "Flea drops"),
    ("tooth_trim", "Trim the tooth"),
    ("fluids", "Fluids on a drip (stays)"),
    ("splint", "A splint (stays)"),
    ("wing_wrap", "Wrap the wing (stays)"),
    ("shell_patch", "Patch the shell (stays)"),
    ("surgery", "Surgery (stays)"),
];

pub fn condition(id: &str) -> Option<&'static Condition> {
    CONDITIONS.iter().find(|c| c.id == id)
}

/// What an exam finds for a condition.
pub fn finding(cond: &Condition, exam: &str, species: &str) -> &'static str {
    if let Some((_, s)) = cond.signs.iter().find(|(e, _)| *e == exam) {
        return s;
    }
    match exam {
        "eyes" => "Bright, clear eyes.",
        "ears" => "Clean, pink ears.",
        "mouth" => if species == "parrot" { "A clean beak and a healthy tongue." } else { "Pink gums and good teeth." },
        "legs" => "Legs and paws feel fine.",
        "skin" => "A glossy coat, no bites.",
        "wings" => "Both wings stretch out fine.",
        "shell" => "A smooth, solid shell.",
        "heart" => "A steady heart, a quiet tummy.",
        "temp" => match species { "tortoise" => "Cool, as a tortoise should be.", "parrot" => "41.0 °C: normal for a bird.", _ => "38.4 °C: normal." },
        "xray" => "Nothing odd on the X-ray.",
        _ => "Nothing to see.",
    }
}

// ---- the regulars ------------------------------------------------------------------------------

/// A regular patient: id, name, species, owner, where they live, and their visits (condition, what
/// the owner says) one a night they come by.
pub struct Regular {
    pub id: &'static str,
    pub name: &'static str,
    pub species: &'static str,
    pub owner: &'static str,
    pub home: &'static str,
    pub visits: &'static [(&'static str, &'static str)],
}

pub const REGULARS: [Regular; 6] = [
    Regular { id: "biscuit", name: "Biscuit", species: "dog", owner: "Ravi", home: "lane", visits: &[
        ("swallowed", "Biscuit ate my sock. My LUCKY sock. Exams are tomorrow!"),
        ("thorn", "We went for a walk to calm my nerves. Now he's limping."),
        ("healthy", "I passed! Biscuit seems... normal? I just wanted you to know."),
        ("tummy", "He ate my celebration cake. The whole cake."),
        ("swallowed", "Biscuit ate a rubber duck. My new flatmate's rubber duck."),
        ("healthy", "I got the job in Pune! Biscuit is coming. This is a goodbye check-up."),
    ] },
    Regular { id: "sultan", name: "Sultan", species: "cat", owner: "Meena Aunty", home: "lane", visits: &[
        ("ear_mites", "Sultan is being very dramatic. More than usual."),
        ("fleas", "The neighbour's cat gave Sultan FLEAS. I am furious."),
        ("healthy", "Sultan sat on the wedding dress. Is that a medical problem? No? Fine."),
        ("eye", "His eye is sticky. He's sulking. I'm sulking."),
        ("healthy", "Sultan is going to be an uncle! Well, sort of. Priya's cat had kittens."),
    ] },
    Regular { id: "kiki", name: "Kiki", species: "parrot", owner: "Dolly", home: "station", visits: &[
        ("wing", "Kiki flew into the station window. Kiki says 'ouch' now."),
        ("dehydrated", "Kiki won't drink. Kiki only says 'chai, chai, chai'."),
        ("infection", "Kiki is quiet. Kiki is NEVER quiet."),
        ("healthy", "Kiki learned to read the menu board with me! Just a check-up."),
    ] },
    Regular { id: "shelly", name: "Old Shelly", species: "tortoise", owner: "Boatman Bholu", home: "ghats", visits: &[
        ("shell", "Shelly is ninety years old and fell off a step. Again."),
        ("dehydrated", "Shelly has been sitting in the sun all day."),
        ("eye", "One of Shelly's eyes is stuck shut."),
        ("healthy", "Shelly's birthday! Ninety-one. I just wanted someone to say happy birthday."),
    ] },
    Regular { id: "mochi", name: "Mochi", species: "rabbit", owner: "Noor", home: "market", visits: &[
        ("tooth", "Mochi can't eat her carrots. She's so upset."),
        ("fracture", "Mochi jumped out of my arms at the market."),
        ("ear_mites", "Mochi keeps flapping her ears like a helicopter."),
        ("healthy", "I drew Mochi for my exhibition! Can you check she's healthy for the big day?"),
    ] },
    Regular { id: "bytes", name: "Bytes", species: "hamster", owner: "Anya", home: "office", visits: &[
        ("dehydrated", "Bytes's water bottle jammed while I was on a night shift."),
        ("tooth", "Bytes chewed through a cable. Now he can't chew anything."),
        ("tummy", "Bytes ate a whole sunflower. A WHOLE sunflower."),
        ("healthy", "My app is a hit! Bytes is the logo now. Check-up for the photo shoot?"),
    ] },
];

pub fn regular(id: &str) -> Option<&'static Regular> {
    REGULARS.iter().find(|r| r.id == id)
}

// ---- a night at the clinic ------------------------------------------------------------------------

const PET_NAMES: [&str; 40] = [
    "Bruno", "Coco", "Simba", "Luna", "Tiger", "Moti", "Bella", "Rocky", "Oreo", "Pepper", "Ginger", "Mango", "Chikoo", "Sheru",
    "Kaju", "Laddoo", "Snowy", "Toffee", "Bubbles", "Peanut", "Pixel", "Noodle", "Muffin", "Jelly", "Bean", "Pista", "Rani",
    "Raja", "Tuffy", "Leo", "Daisy", "Nimbu", "Cookie", "Momo", "Ziggy", "Olive", "Sunny", "Fudge", "Gola", "Puchku",
];
const OWNER_NAMES: [&str; 24] = [
    "Mr Sharma", "Mrs Iyer", "Arjun", "Fatima", "Mr D'Souza", "Priya", "Sanjay", "Ms Rao", "Kabir", "Leela", "Mr Bose", "Zoya",
    "Vikram", "Mrs Das", "Rohan", "Ayesha", "Mr Pillai", "Tara", "Imran", "Neha", "Mr Gill", "Sara", "Dev", "Mrs Khan",
];

#[derive(Serialize, Clone, Debug)]
pub struct Patient {
    pub species: String,
    pub name: String,
    /// They / he / she, for the owner's words.
    pub pronoun: String,
    pub owner: String,
    /// Seed of how the owner looks; regulars' owners have their own looks on screen.
    pub owner_look: u32,
    /// Seed of the pet's colours.
    pub coat: u32,
    pub regular: Option<String>,
    /// For a regular: which visit of their story this is (0 = first).
    pub visit: u32,
    pub complaint: String,
    /// Minutes past 21:00 when they come in.
    pub at: u32,
    /// Minutes the owner will wait before they take their pet somewhere else.
    pub patience: u32,
    #[serde(skip)]
    pub cond: &'static str,
}

#[derive(Serialize, Clone, Debug)]
pub struct Night {
    pub n: u32,
    pub patients: Vec<Patient>,
    pub exams: Vec<String>,
    pub treatments: Vec<String>,
    pub kennels: u32,
    /// Minutes the night runs (21:00 to 06:00 = 540).
    pub length: u32,
    /// Real seconds per clinic minute.
    pub pace: f64,
}

fn fill(s: &str, pronoun: &str) -> String {
    let (they, them, their, themself) = match pronoun {
        "he" => ("he", "him", "his", "himself"),
        "she" => ("she", "her", "her", "herself"),
        _ => ("they", "them", "their", "themself"),
    };
    let cap = |w: &str| {
        let mut c = w.chars();
        c.next().map(|f| f.to_uppercase().collect::<String>() + c.as_str()).unwrap_or_default()
    };
    let out = s
        .replace("{They}'re", &if they == "they" { "They're".into() } else { format!("{}'s", cap(they)) })
        .replace("{they}'re", &if they == "they" { "they're".into() } else { format!("{}'s", they) })
        .replace("{They}'ve", &if they == "they" { "They've".into() } else { format!("{}'s", cap(they)) })
        .replace("{They}", &cap(they))
        .replace("{they}", they)
        .replace("{Their}", &cap(their))
        .replace("{their}", their)
        .replace("{them}", them)
        .replace("{themself}", themself);
    // "They keep" vs "He keeps": the stems are written for they; mend the commonest verbs
    if they == "they" {
        out
    } else {
        let mut o = out;
        for (a, b) in [(" keep ", " keeps "), (" scratch ", " scratches "), (" drop ", " drops "), (" won't", " won't"), (" were ", " was "), (" look ", " looks "), (" only nibble", " only nibbles"), (" can't", " can't"), (" haven't", " hasn't"), (" tumbled", " tumbled"), (" flew", " flew")] {
            o = o.replace(&format!("{}{}", cap(they), a), &format!("{}{}", cap(they), b)).replace(&format!(" {}{}", they, a), &format!(" {}{}", they, b));
        }
        o
    }
}

impl Night {
    pub fn make(n: u32, s: &Save, daily: Option<i32>) -> Night {
        let mut r = Rng::new(match daily {
            Some(d) => 0x7E7 ^ (d as u64).wrapping_mul(0x9E3779B97F4A7C15),
            None => 0x7E7 + n as u64 * 1009,
        });
        let up = &s.up;
        let mut exams: Vec<String> = EXAMS.iter().filter(|e| e.0 != "xray" || up.xray > 0).map(|e| e.0.to_string()).collect();
        exams.dedup();
        let treatments: Vec<String> = TREATMENTS.iter().map(|t| t.0.to_string()).collect();
        // the species seen so far grow with the nights: dogs and cats, then rabbits, then the rest
        let kinds: Vec<&str> = match n {
            1 => vec!["dog", "cat"],
            2 => vec!["dog", "cat", "rabbit"],
            3 => vec!["dog", "cat", "rabbit", "hamster"],
            _ => SPECIES.to_vec(),
        };
        let count = (4 + n.min(5) + up.waiting) as usize;
        let mut patients = vec![];
        // regulars whose story isn't over, one or two a night (not on the first)
        let mut regs: Vec<&Regular> = REGULARS.iter().filter(|rg| (s.visits(rg.id) as usize) < rg.visits.len()).filter(|rg| kinds.contains(&rg.species)).collect();
        r.shuffle(&mut regs);
        regs.truncate(if n <= 1 && daily.is_none() { 1 } else { 2 });
        let slots: Vec<usize> = {
            let mut v: Vec<usize> = (0..count).collect();
            r.shuffle(&mut v);
            v.truncate(regs.len());
            v
        };
        let length = 540u32;
        let gap = (length - 120) / count as u32;
        let mut t = 15;
        for i in 0..count {
            let reg = slots.iter().position(|&x| x == i).map(|k| regs[k]);
            let (species, cond, name, owner, complaint, pronoun) = match reg {
                Some(rg) => {
                    let v = s.visits(rg.id) as usize;
                    let (c, line) = rg.visits[v];
                    let pr = if rg.id == "kiki" || rg.id == "mochi" || rg.id == "shelly" { "she" } else { "he" };
                    (rg.species, c, rg.name.to_string(), rg.owner.to_string(), line.to_string(), pr)
                }
                None => {
                    let sp = *r.pick(&kinds);
                    // what can be wrong with this species (X-ray-only problems need the X-ray)
                    let fits: Vec<&Condition> = CONDITIONS
                        .iter()
                        .filter(|c| c.species.split(' ').any(|x| x == sp))
                        .filter(|c| up.xray > 0 || !c.signs.iter().all(|(e, _)| *e == "xray"))
                        .collect();
                    // a worried owner with a healthy pet now and then
                    let c = if r.chance(0.1) { condition("healthy").unwrap() } else { *r.pick(&fits) };
                    let pr = *r.pick(&["he", "she", "he", "she", "they"]);
                    let line = r.pick(c.complaints).to_string();
                    (sp, c.id, r.pick(&PET_NAMES).to_string(), r.pick(&OWNER_NAMES).to_string(), line, pr)
                }
            };
            let complaint = fill(&complaint, pronoun);
            patients.push(Patient {
                species: species.into(),
                name,
                pronoun: pronoun.into(),
                owner,
                owner_look: (r.next_u64() % 1_000_000) as u32 + 1,
                coat: (r.next_u64() % 1_000_000) as u32 + 1,
                regular: reg.map(|rg| rg.id.to_string()),
                visit: reg.map(|rg| s.visits(rg.id)).unwrap_or(0),
                complaint,
                at: t,
                patience: 70 + up.waiting * 15 - n.min(8) * 3,
                cond,
            });
            t += (gap as f64 * (0.65 + r.f() * 0.7)) as u32;
        }
        Night {
            n,
            patients,
            exams,
            treatments,
            kennels: 2 + up.kennels,
            length,
            pace: 0.45 + up.coffee as f64 * 0.12,
        }
    }
}

// ---- judging -----------------------------------------------------------------------------------

#[derive(Serialize, Clone, Debug, Default)]
pub struct Treated {
    pub hearts: u32,
    pub right: bool,
    pub pay: u32,
    pub condition: String,
    pub condition_name: String,
    pub treatment: String,
    pub stay: bool,
}

/// Three hearts for the right treatment found with few exams, two if it took many, none for a
/// wrong one. A healthy pet sent home with a treat after a few checks is right too.
pub fn judge(cond: &Condition, treatment: &str, exams_done: u32, waited: f64) -> Treated {
    let right = cond.treat == treatment;
    let needed = cond.signs.len().max(1) as u32;
    let mut hearts = if !right { 0 } else if exams_done <= needed + 2 { 3 } else { 2 };
    if right && cond.id == "healthy" && exams_done < 2 {
        hearts = 1; // a quick look isn't a check-up
    }
    if right && waited > 0.8 && hearts > 1 {
        hearts -= 1;
    }
    let base = if cond.stay { 60 } else { 35 };
    let pay = if right { base + hearts * 10 } else { 10 };
    Treated { hearts, right, pay, condition: cond.id.into(), condition_name: cond.name.into(), treatment: treatment.into(), stay: right && cond.stay }
}

// ---- progress ----------------------------------------------------------------------------------

const UPGRADES: [(&str, &[u32]); 5] = [
    ("xray", &[300]),
    ("kennels", &[220, 500]),
    ("coffee", &[180, 420]),
    ("waiting", &[150, 380, 700]),
    ("nurse", &[400]),
];

pub fn price(what: &str, have: u32) -> Option<u32> {
    let (_, p) = UPGRADES.iter().find(|(w, _)| *w == what)?;
    p.get(have as usize).copied()
}

#[derive(Serialize, Deserialize, Default, Clone, Copy)]
pub struct Upgrades {
    /// The X-ray machine.
    pub xray: u32,
    /// More kennels in the ward.
    pub kennels: u32,
    /// The coffee machine: the night runs slower.
    pub coffee: u32,
    /// A cosier waiting room: owners wait longer, and more of them come.
    pub waiting: u32,
    /// A night nurse: one ward medicine round a night done for you.
    pub nurse: u32,
}

impl Upgrades {
    fn get(&self, w: &str) -> Option<u32> {
        Some(match w {
            "xray" => self.xray,
            "kennels" => self.kennels,
            "coffee" => self.coffee,
            "waiting" => self.waiting,
            "nurse" => self.nurse,
            _ => return None,
        })
    }
    fn bump(&mut self, w: &str) {
        match w {
            "xray" => self.xray += 1,
            "kennels" => self.kennels += 1,
            "coffee" => self.coffee += 1,
            "waiting" => self.waiting += 1,
            "nurse" => self.nurse += 1,
            _ => {}
        }
    }
}

#[derive(Serialize, Deserialize, Default)]
pub struct Save {
    pub version: u32,
    pub night: u32,
    pub coins: u32,
    pub hearts: u32,
    pub treated: u32,
    pub up: Upgrades,
    pub visits: Vec<(String, u32)>,
    /// Conditions the vet has seen, for the casebook.
    pub seen: Vec<String>,
    pub best_night: u32,
    pub last_pay: u32,
    pub doubled: bool,
    pub daily_last: i32,
    pub daily_streak: u32,
}

impl Save {
    pub fn visits(&self, id: &str) -> u32 {
        self.visits.iter().find(|(x, _)| x == id).map(|(_, n)| *n).unwrap_or(0)
    }
    fn bump_visit(&mut self, id: &str) -> u32 {
        match self.visits.iter_mut().find(|(x, _)| x == id) {
            Some(e) => {
                e.1 += 1;
                e.1
            }
            None => {
                self.visits.push((id.into(), 1));
                1
            }
        }
    }
}

struct Case {
    exams: Vec<String>,
    result: Option<Treated>,
    left: bool,
    /// Ward medicine: how many rounds are due and how many were given.
    rounds: u32,
    given: u32,
}

pub struct Game {
    pub save: Save,
    dirty: bool,
    night: Option<Night>,
    cases: Vec<Case>,
    daily: Option<i32>,
}

impl Game {
    pub fn load(json: Option<&str>) -> Game {
        let mut save: Save = json.and_then(|j| serde_json::from_str(j).ok()).unwrap_or_default();
        save.version = 1;
        if save.night == 0 {
            save.night = 1;
        }
        Game { save, dirty: false, night: None, cases: vec![], daily: None }
    }

    pub fn to_json(&self) -> String {
        serde_json::to_string(&self.save).unwrap()
    }

    pub fn take_dirty(&mut self) -> bool {
        std::mem::take(&mut self.dirty)
    }

    fn state(&self) -> Value {
        let s = &self.save;
        let ups: Vec<Value> = UPGRADES
            .iter()
            .map(|(w, p)| {
                let have = s.up.get(w).unwrap_or(0);
                json!({"what": w, "have": have, "max": p.len(), "price": price(w, have)})
            })
            .collect();
        json!({
            "night": s.night, "coins": s.coins, "hearts": s.hearts, "treated": s.treated, "upgrades": ups,
            "seen": s.seen, "conditions": CONDITIONS.len(), "bestNight": s.best_night, "canDouble": s.last_pay > 0 && !s.doubled,
            "dailyLast": s.daily_last, "dailyStreak": s.daily_streak,
            "regulars": REGULARS.iter().map(|r| json!({"id": r.id, "name": r.name, "species": r.species, "owner": r.owner, "home": r.home, "visit": s.visits(r.id), "visits": r.visits.len()})).collect::<Vec<_>>(),
        })
    }

    fn case(&self, args: &Value) -> Result<(usize, &Patient), String> {
        let n = self.night.as_ref().ok_or("The clinic is closed")?;
        let i = args["i"].as_u64().ok_or("Which patient?")? as usize;
        let p = n.patients.get(i).ok_or("No such patient")?;
        Ok((i, p))
    }

    pub fn dispatch(&mut self, cmd: &str, args: &Value) -> Result<Value, String> {
        match cmd {
            "state" => Ok(self.state()),
            "start" => {
                let daily = args["daily"].as_i64().map(|d| d as i32);
                let n = Night::make(self.save.night, &self.save, daily);
                self.cases = n.patients.iter().map(|_| Case { exams: vec![], result: None, left: false, rounds: 0, given: 0 }).collect();
                self.daily = daily;
                let out = serde_json::to_value(&n).unwrap();
                self.night = Some(n);
                Ok(out)
            }
            "exam" => {
                let (i, p) = self.case(args)?;
                let e = args["exam"].as_str().ok_or("Which exam?")?;
                let n = self.night.as_ref().unwrap();
                if !n.exams.iter().any(|x| x == e) {
                    return Err("You can't do that exam yet".into());
                }
                if EXAMS.iter().find(|x| x.0 == e).map(|x| !x.3.is_empty() && !x.3.split(' ').any(|s| s == p.species)).unwrap_or(true) {
                    return Err("That doesn't apply here".into());
                }
                let cond = condition(p.cond).unwrap();
                let found = finding(cond, e, &p.species);
                let odd = cond.signs.iter().any(|(x, _)| *x == e);
                let mins = EXAMS.iter().find(|x| x.0 == e).unwrap().2;
                let c = &mut self.cases[i];
                if !c.exams.iter().any(|x| x == e) {
                    c.exams.push(e.into());
                }
                Ok(json!({"found": found, "odd": odd, "minutes": mins}))
            }
            "treat" => {
                let (i, p) = self.case(args)?;
                let t = args["treatment"].as_str().ok_or("Which treatment?")?;
                let waited = args["waited"].as_f64().unwrap_or(0.0);
                if self.cases[i].result.is_some() {
                    return Err("Already treated".into());
                }
                let cond = condition(p.cond).unwrap();
                let reg = p.regular.clone();
                let mut j = judge(cond, t, self.cases[i].exams.len() as u32, waited);
                if j.stay && args["noroom"].as_bool() == Some(true) {
                    // the ward is full: the pet goes on to the city hospital
                    j.stay = false;
                    j.hearts = j.hearts.min(1);
                    j.pay = 30;
                }
                if j.stay {
                    self.cases[i].rounds = 1 + (i as u32 % 2);
                }
                self.cases[i].result = Some(j.clone());
                let mut beat = None;
                if j.right {
                    if !self.save.seen.iter().any(|x| x == cond.id) {
                        self.save.seen.push(cond.id.into());
                        self.dirty = true;
                    }
                    if let Some(rid) = reg {
                        let n = self.save.bump_visit(&rid);
                        beat = Some(json!({"id": rid, "n": n, "of": regular(&rid).unwrap().visits.len()}));
                        self.dirty = true;
                    }
                }
                Ok(json!({"treated": j, "beat": beat, "rounds": self.cases[i].rounds}))
            }
            "dose" => {
                // a medicine round in the ward
                let (i, _) = self.case(args)?;
                let c = &mut self.cases[i];
                if c.given >= c.rounds {
                    return Err("Nothing due".into());
                }
                c.given += 1;
                Ok(json!({"given": c.given, "rounds": c.rounds}))
            }
            "left" => {
                let (i, _) = self.case(args)?;
                if self.cases[i].result.is_none() {
                    self.cases[i].left = true;
                }
                Ok(json!(true))
            }
            "close" => {
                self.night.take().ok_or("The clinic is closed")?;
                let nurse = self.save.up.nurse;
                let mut hearts = 0;
                let mut pay = 0;
                let mut right = 0;
                let mut wrong = 0;
                let mut left = 0;
                let mut missed = 0;
                let mut stays = 0;
                let mut spare = nurse;
                for c in self.cases.drain(..) {
                    if c.left {
                        left += 1;
                        continue;
                    }
                    let Some(r) = c.result else {
                        left += 1;
                        continue;
                    };
                    if r.right {
                        right += 1;
                    } else {
                        wrong += 1;
                    }
                    let mut h = r.hearts;
                    if r.stay {
                        stays += 1;
                        let mut miss = c.rounds.saturating_sub(c.given);
                        let cover = miss.min(spare);
                        spare -= cover;
                        miss -= cover;
                        missed += miss;
                        h = h.saturating_sub(miss);
                    }
                    hearts += h;
                    pay += r.pay + if r.stay { 20 * c.given } else { 0 };
                }
                let total = (right + wrong + left) as u32 * 3;
                let s = &mut self.save;
                s.coins += pay;
                s.hearts += hearts;
                s.treated += right;
                s.last_pay = pay;
                s.doubled = false;
                s.best_night = s.best_night.max(pay);
                let mut streak = s.daily_streak;
                if let Some(t) = self.daily.take() {
                    if s.daily_last != t || s.daily_streak == 0 {
                        streak = if s.daily_last == t - 1 { s.daily_streak + 1 } else { 1 };
                        s.daily_streak = streak;
                        s.daily_last = t;
                    }
                } else {
                    s.night += 1;
                }
                self.dirty = true;
                Ok(json!({"pay": pay, "hearts": hearts, "maxHearts": total, "right": right, "wrong": wrong, "left": left, "missed": missed, "stays": stays, "streak": streak, "state": self.state()}))
            }
            "double" => {
                let s = &mut self.save;
                if s.last_pay == 0 || s.doubled {
                    return Err("Nothing to double".into());
                }
                s.coins += s.last_pay;
                s.doubled = true;
                self.dirty = true;
                Ok(self.state())
            }
            "buy" => {
                let w = args["what"].as_str().ok_or("Buy what?")?;
                let have = self.save.up.get(w).ok_or("No such upgrade")?;
                let p = price(w, have).ok_or("Already the best")?;
                if self.save.coins < p {
                    return Err("Not enough coins".into());
                }
                self.save.coins -= p;
                self.save.up.bump(w);
                self.dirty = true;
                Ok(self.state())
            }
            "casebook" => {
                let s = &self.save;
                Ok(json!({
                    "conditions": CONDITIONS.iter().map(|c| {
                        let seen = s.seen.iter().any(|x| x == c.id);
                        json!({"id": c.id, "name": if seen { c.name } else { "???" }, "seen": seen, "species": c.species,
                            "signs": if seen { c.signs.iter().map(|(e, f)| json!({"exam": e, "found": f})).collect::<Vec<_>>() } else { vec![] },
                            "treat": if seen { TREATMENTS.iter().find(|t| t.0 == c.treat).map(|t| t.1).unwrap_or("") } else { "" }})
                    }).collect::<Vec<_>>(),
                    "regulars": REGULARS.iter().map(|r| {
                        let n = s.visits(r.id) as usize;
                        json!({"id": r.id, "name": r.name, "species": r.species, "owner": r.owner, "home": r.home, "of": r.visits.len(),
                            "visits": r.visits.iter().take(n).map(|(c, l)| json!({"condition": condition(c).map(|x| x.name).unwrap_or(""), "said": l})).collect::<Vec<_>>()})
                    }).collect::<Vec<_>>(),
                }))
            }
            "_answer" => {
                // for the test hooks only: the right treatment for patient i
                let i = args["i"].as_u64().ok_or("Which patient?")? as usize;
                Ok(json!(self.answer(i)))
            }
            "reset" => {
                self.save = Save::default();
                self.save.night = 1;
                self.save.version = 1;
                self.night = None;
                self.dirty = true;
                Ok(self.state())
            }
            _ => Err(format!("Unknown command {cmd}")),
        }
    }

    /// For tests and the test hooks: what's really wrong with patient i.
    pub fn answer(&self, i: usize) -> Option<&'static str> {
        self.night.as_ref()?.patients.get(i).map(|p| condition(p.cond).unwrap().treat)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_condition_can_be_found_and_treated() {
        for c in CONDITIONS.iter() {
            assert!(TREATMENTS.iter().any(|t| t.0 == c.treat), "{}", c.id);
            for (e, _) in c.signs {
                assert!(EXAMS.iter().any(|x| x.0 == *e), "{} {}", c.id, e);
            }
            for sp in c.species.split(' ') {
                assert!(SPECIES.contains(&sp), "{} {}", c.id, sp);
                // every species that gets it shows at least one sign on an exam it can have (not just the X-ray)
                let shows = c.signs.iter().filter(|(e, _)| *e != "xray").any(|(e, _)| {
                    let ex = EXAMS.iter().find(|x| x.0 == *e).unwrap();
                    ex.3.is_empty() || ex.3.split(' ').any(|s| s == sp)
                });
                assert!(c.signs.is_empty() || shows, "{} {}", c.id, sp);
            }
            for line in c.complaints {
                for pr in ["he", "she", "they"] {
                    let f = fill(line, pr);
                    assert!(!f.contains('{'), "{f}");
                }
            }
        }
        for r in REGULARS.iter() {
            for (c, _) in r.visits {
                let c = condition(c).unwrap();
                assert!(c.species.split(' ').any(|s| s == r.species), "{} {}", r.id, c.id);
            }
        }
    }

    #[test]
    fn nights_are_fair() {
        let mut s = Save::default();
        for n in 1..12 {
            for xr in 0..2 {
                s.up.xray = xr;
                let night = Night::make(n, &s, None);
                assert!(night.patients.len() >= 5);
                assert!(night.patients.windows(2).all(|w| w[0].at < w[1].at));
                assert!(night.patients.last().unwrap().at < night.length - 60);
                for p in &night.patients {
                    let c = condition(p.cond).unwrap();
                    assert!(c.species.split(' ').any(|x| x == p.species));
                    // without the X-ray every problem shows on some other exam
                    if xr == 0 && p.regular.is_none() {
                        assert!(c.signs.is_empty() || c.signs.iter().any(|(e, _)| *e != "xray"), "{}", c.id);
                    }
                    assert!(p.patience >= 40);
                }
                if n == 1 {
                    assert!(night.patients.iter().all(|p| p.species == "dog" || p.species == "cat"));
                }
            }
        }
    }

    #[test]
    fn a_night_of_good_care() {
        let mut g = Game::load(None);
        let n = g.dispatch("start", &json!({})).unwrap();
        let k = n["patients"].as_array().unwrap().len();
        let mut stays = vec![];
        for i in 0..k {
            let sp = n["patients"][i]["species"].as_str().unwrap().to_string();
            let cond = condition(g.night.as_ref().unwrap().patients[i].cond).unwrap();
            for (e, _) in cond.signs {
                if *e == "xray" {
                    continue;
                }
                let r = g.dispatch("exam", &json!({"i": i, "exam": e})).unwrap();
                assert_eq!(r["odd"], true);
            }
            if cond.signs.is_empty() {
                g.dispatch("exam", &json!({"i": i, "exam": "eyes"})).unwrap();
                g.dispatch("exam", &json!({"i": i, "exam": "heart"})).unwrap();
            }
            let _ = sp;
            let t = g.answer(i).unwrap();
            let r = g.dispatch("treat", &json!({"i": i, "treatment": t, "waited": 0.2})).unwrap();
            assert_eq!(r["treated"]["right"], true);
            assert!(r["treated"]["hearts"].as_u64().unwrap() >= 2);
            if r["treated"]["stay"] == true {
                stays.push((i, r["rounds"].as_u64().unwrap()));
            }
        }
        for (i, rounds) in stays {
            for _ in 0..rounds {
                g.dispatch("dose", &json!({"i": i})).unwrap();
            }
            assert!(g.dispatch("dose", &json!({"i": i})).is_err());
        }
        let c = g.dispatch("close", &json!({})).unwrap();
        assert_eq!(c["wrong"], 0);
        assert_eq!(c["missed"], 0);
        assert!(c["pay"].as_u64().unwrap() > 150);
        assert_eq!(g.save.night, 2);
        assert_eq!(g.save.visits.len(), 1, "the first night brings one regular");
    }

    #[test]
    fn wrong_treatments_and_missed_rounds_cost_hearts() {
        let c = condition("fracture").unwrap();
        assert_eq!(judge(c, "ear_drops", 1, 0.1).hearts, 0);
        assert_eq!(judge(c, "splint", 2, 0.1).hearts, 3);
        assert_eq!(judge(c, "splint", 9, 0.1).hearts, 2);
        assert!(judge(c, "splint", 2, 0.1).stay);
        let h = condition("healthy").unwrap();
        assert_eq!(judge(h, "all_well", 0, 0.1).hearts, 1);
        assert_eq!(judge(h, "all_well", 3, 0.1).hearts, 3);
        assert_eq!(fill("{They}'re limping and won't let me touch {their} foot.", "she"), "She's limping and won't let me touch her foot.");
        assert_eq!(fill("{They} keep pawing at {their} eye.", "he"), "He keeps pawing at his eye.");
    }

    #[test]
    fn upgrades_and_daily() {
        let mut g = Game::load(None);
        assert!(g.dispatch("buy", &json!({"what": "xray"})).is_err());
        g.save.coins = 1000;
        g.dispatch("buy", &json!({"what": "xray"})).unwrap();
        let n = g.dispatch("start", &json!({"daily": 0})).unwrap();
        assert!(n["exams"].as_array().unwrap().iter().any(|e| e == "xray"));
        g.dispatch("left", &json!({"i": 0})).unwrap();
        let c = g.dispatch("close", &json!({})).unwrap();
        assert_eq!(c["streak"], 1);
        assert_eq!(g.save.night, 1);
        let j = g.to_json();
        assert_eq!(Game::load(Some(&j)).save.up.xray, 1);
    }
}
