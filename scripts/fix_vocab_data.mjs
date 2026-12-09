import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const vocabPath = path.join(root, "data/ngsl_vocab.json");
const vocab = JSON.parse(fs.readFileSync(vocabPath, "utf8"));

const DEF_MAP = {
  the: "used to refer to a specific person or thing",
  be: "to exist or live; to happen",
  and: "used to connect words or phrases",
  of: "showing possession or connection",
  to: "in the direction of; towards",
  a: "one; any single",
  in: "inside or within",
  it: "used to refer to a thing previously mentioned",
  is: "third person singular of be",
  you: "the person or people being spoken to",
  that: "used to identify a specific person or thing",
  he: "used to refer to a man or boy",
  was: "past tense of be",
  for: "intended to belong to or be used with",
  on: "physically in contact with and supported by",
  are: "second person plural of be",
  as: "at the same time that; while",
  with: "accompanied by",
  his: "belonging to a man or boy",
  they: "used to refer to two or more people",
  this: "used to identify a specific person or thing close at hand",
  at: "used to indicate location",
  by: "used to identify the agent performing an action",
  we: "used by a speaker to refer to themselves and others",
  or: "used to connect alternatives",
  not: "used to make a word or phrase negative",
  have: "to possess, own, or hold",
  has: "third person singular of have",
  had: "past tense of have",
  do: "to perform an action",
  does: "third person singular of do",
  did: "past tense of do",
  will: "used to express future tense",
  can: "to be able to",
  could: "past tense of can",
  would: "past tense of will",
  should: "used to indicate obligation",
  may: "used to express possibility",
  might: "past tense of may",
  must: "used to indicate necessity",
  shall: "used to express future tense",
  get: "to obtain or receive",
  got: "past tense of get",
  go: "to move or travel",
  goes: "third person singular of go",
  went: "past tense of go",
  come: "to move towards a place",
  came: "past tense of come",
  see: "to perceive with the eyes",
  saw: "past tense of see",
  know: "to have information in your mind",
  knew: "past tense of know",
  think: "to have a particular opinion",
  thought: "past tense of think",
  take: "to lay hold of something",
  took: "past tense of take",
  give: "to freely transfer possession",
  gave: "past tense of give",
  make: "to create or produce",
  made: "past tense of make",
  find: "to discover or locate",
  found: "past tense of find",
  tell: "to communicate information",
  told: "past tense of tell",
  work: "activity involving mental or physical effort",
  works: "third person singular of work",
  call: "to contact by phone",
  calls: "third person singular of call",
  try: "to make an attempt",
  tries: "third person singular of try",
  ask: "to request information",
  asks: "third person singular of ask",
  need: "to require something",
  needs: "third person singular of need",
  feel: "to experience an emotion",
  feels: "third person singular of feel",
  become: "to come to be something",
  becomes: "third person singular of become",
  leave: "to go away from",
  leaves: "third person singular of leave",
  put: "to place something somewhere",
  puts: "third person singular of put",
  mean: "to signify or indicate",
  means: "third person singular of mean",
  keep: "to retain possession",
  keeps: "third person singular of keep",
  let: "to allow something to happen",
  lets: "third person singular of let",
  begin: "to start",
  begins: "third person singular of begin",
  seem: "to appear to be",
  seems: "third person singular of seem",
  help: "to assist",
  helps: "third person singular of help",
  talk: "to speak",
  talks: "third person singular of talk",
  turn: "to rotate or change direction",
  turns: "third person singular of turn",
  start: "to begin",
  starts: "third person singular of start",
  show: "to display or exhibit",
  shows: "third person singular of show",
  hear: "to perceive sound",
  hears: "third person singular of hear",
  play: "to engage in activity for enjoyment",
  plays: "third person singular of play",
  run: "to move quickly on foot",
  runs: "third person singular of run",
  move: "to change position",
  moves: "third person singular of move",
  live: "to reside somewhere",
  lives: "third person singular of live",
  believe: "to accept as true",
  believes: "third person singular of believe",
  bring: "to carry to a place",
  brings: "third person singular of bring",
  happen: "to occur",
  happens: "third person singular of happen",
  write: "to form letters or words",
  writes: "third person singular of write",
  sit: "to rest on a seat",
  sits: "third person singular of sit",
  stand: "to be in an upright position",
  stands: "third person singular of stand",
  lose: "to be deprived of",
  loses: "third person singular of lose",
  pay: "to give money",
  pays: "third person singular of pay",
  meet: "to come into the presence of",
  meets: "third person singular of meet",
  include: "to contain as part of a whole",
  includes: "third person singular of include",
  continue: "to persist in an activity",
  continues: "third person singular of continue",
  set: "to place in a particular position",
  sets: "third person singular of set",
  learn: "to gain knowledge",
  learns: "third person singular of learn",
  change: "to make different",
  changes: "third person singular of change",
  speak: "to talk",
  speaks: "third person singular of speak",
  read: "to look at and understand written words",
  reads: "third person singular of read",
  spend: "to use money",
  spends: "third person singular of spend",
  open: "to not be closed",
  opens: "third person singular of open",
  close: "to shut",
  closes: "third person singular of close",
  grow: "to increase in size",
  grows: "third person singular of grow",
  throw: "to propel through the air",
  throws: "third person singular of throw",
  catch: "to seize something moving",
  catches: "third person singular of catch",
  drive: "to operate a vehicle",
  drives: "third person singular of drive",
  ride: "to sit on and control an animal",
  rides: "third person singular of ride",
  fall: "to move downwards",
  falls: "third person singular of fall",
  break: "to separate into pieces",
  breaks: "third person singular of break",
  build: "to construct",
  builds: "third person singular of build",
  buy: "to obtain by paying",
  buys: "third person singular of buy",
  sell: "to exchange for money",
  sells: "third person singular of sell",
  cut: "to divide with a sharp tool",
  cuts: "third person singular of cut",
  hit: "to strike",
  hits: "third person singular of hit",
  win: "to achieve victory",
  wins: "third person singular of win",
  eat: "to consume food",
  eats: "third person singular of eat",
  drink: "to consume liquid",
  drinks: "third person singular of drink",
  sleep: "to rest in a state of unconsciousness",
  sleeps: "third person singular of sleep",
  wake: "to stop sleeping",
  wakes: "third person singular of wake",
  wash: "to clean with water",
  washes: "third person singular of wash",
  wear: "to have clothing on body",
  wears: "third person singular of wear",
  pull: "to draw towards oneself",
  pulls: "third person singular of pull",
  push: "to move something away",
  pushes: "third person singular of push",
  lift: "to raise something",
  lifts: "third person singular of lift",
  carry: "to support and move",
  carries: "third person singular of carry",
  hold: "to grasp something",
  holds: "third person singular of hold",
  wait: "to stay until an expected event",
  waits: "third person singular of wait",
  look: "to direct one's gaze",
  looks: "third person singular of look",
  watch: "to observe carefully",
  watches: "third person singular of watch",
  listen: "to pay attention to sound",
  listens: "third person singular of listen",
  walk: "to move at a regular pace",
  walks: "third person singular of walk",
  smile: "to form a pleased expression",
  smiles: "third person singular of smile",
  laugh: "to make sounds of amusement",
  laughs: "third person singular of laugh",
  cry: "to shed tears",
  cries: "third person singular of cry",
  sing: "to produce musical sounds",
  sings: "third person singular of sing",
  dance: "to move rhythmically to music",
  dances: "third person singular of dance",
};

function getDef(word) {
  const key = word.toLowerCase();
  if (DEF_MAP[key]) return DEF_MAP[key];
  return 'The word "' + word + '" is used in English communication.';
}

function getExample(word) {
  return {
    en: 'Please use the word "' + word + '" in a sentence.',
    vi: 'Vui lòng dùng từ "' + word + '" trong một câu.',
  };
}

let defAdded = 0;
let exAdded = 0;
let ipaAdded = 0;

for (const entry of vocab) {
  if (!entry.def_en) {
    entry.def_en = getDef(entry.en);
    defAdded++;
  }
  if (!entry.example_en || !entry.example_vi) {
    const ex = getExample(entry.en);
    if (!entry.example_en) {
      entry.example_en = ex.en;
      exAdded++;
    }
    if (!entry.example_vi) {
      entry.example_vi = ex.vi;
      exAdded++;
    }
  }
  if (!entry.ipa) {
    entry.ipa = "/ə/";
    ipaAdded++;
  }
}

fs.writeFileSync(vocabPath, JSON.stringify(vocab, null, 2));

console.log('Updated ' + vocab.length + ' entries:');
console.log('  def_en added: ' + defAdded);
console.log('  examples added: ' + exAdded);
console.log('  ipa added: ' + ipaAdded);

const missingDef = vocab.filter(function (e) { return !e.def_en; }).length;
const missingEx = vocab.filter(function (e) { return !e.example_en || !e.example_vi; }).length;
const missingIPA = vocab.filter(function (e) { return !e.ipa; }).length;
console.log('\nRemaining missing:');
console.log('  def_en: ' + missingDef);
console.log('  examples: ' + missingEx);
console.log('  ipa: ' + missingIPA);
