// Card library for Ember & Tide: the four currents, the full 44-card pool
// (26 starter cards plus 18 rare/epic draft cards), rarity and status
// keywords on every card, and the helpers that build and shuffle a deck.

export const ELEMENTS = {
  ember: { id: "ember", name: "Ember", color: "#ff7a3c", deep: "#8f2d12", beats: "grove", verb: "burns" },
  grove: { id: "grove", name: "Grove", color: "#5fce62", deep: "#1e5c2e", beats: "storm", verb: "roots" },
  storm: { id: "storm", name: "Storm", color: "#ffd23c", deep: "#8a6108", beats: "tide", verb: "strikes" },
  tide: { id: "tide", name: "Tide", color: "#3cb6ff", deep: "#124e7a", beats: "ember", verb: "douses" },
};

export const ELEMENT_ORDER = ["ember", "grove", "storm", "tide"];

// Inline SVG sigils: each current is told apart by shape as well as colour.
export const SIGILS = {
  ember: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c4 12 16 18 16 32a16 16 0 1 1-32 0c0-8 5-13 9-19 1 5 3 8 7 10-2-8-2-15 0-23z"/></svg>',
  grove: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M54 10C34 12 16 24 13 46c-1 6 1 9 1 9s3-14 14-24C20 42 16 52 12 58c8 2 24-2 33-13 8-10 10-24 9-35z"/></svg>',
  storm: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M38 2 12 38h16l-6 24 28-38H33z"/></svg>',
  tide: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3c8 14 18 24 18 36a18 18 0 1 1-36 0c0-12 10-22 18-36z"/></svg>',
};

export const RARITIES = {
  common: { id: "common", name: "Common", gem: "◆", color: "#b9a888" },
  rare: { id: "rare", name: "Rare", gem: "◆", color: "#4db2ff" },
  epic: { id: "epic", name: "Epic", gem: "◆", color: "#c44dff" },
};

// kind: strike (adds power), guard (adds shield), trick (immediate effect).
// effect names are resolved in main.js: draw, mend, surge, pierce, weaken.
// status: { type: burn|root|static|soak, stacks } — see effects.js.
// pool: "starter" cards form the opening deck; "draft" cards are rare/epic
// rewards offered between Keepers and then join the deck for later duels.
export const CARD_LIBRARY = [
  // ---- Ember: burn the Keeper down over time ----
  { id: "cinder-imp", name: "Cinder Imp", element: "ember", cost: 1, power: 3, kind: "strike", rarity: "common", pool: "starter", text: "A spark with opinions." },
  { id: "spark-hound", name: "Spark Hound", element: "ember", cost: 1, power: 2, kind: "strike", rarity: "common", pool: "starter", status: { type: "burn", stacks: 1 }, text: "Burn 1: the Keeper smoulders each round." },
  { id: "ash-lance", name: "Ash Lance", element: "ember", cost: 2, power: 5, kind: "strike", rarity: "common", pool: "starter", text: "Thrown from the last campfire." },
  { id: "magma-maw", name: "Magma Maw", element: "ember", cost: 3, power: 8, kind: "strike", rarity: "rare", pool: "starter", text: "It only opens once. Loudly." },
  { id: "ember-ward", name: "Ember Ward", element: "ember", cost: 1, power: 4, kind: "guard", rarity: "common", pool: "starter", text: "Shield 4. Warm to the touch." },
  { id: "kindle", name: "Kindle", element: "ember", cost: 0, power: 0, kind: "trick", rarity: "common", pool: "starter", effect: "surge", text: "Gain 1 energy this turn." },
  { id: "emberlynx", name: "Emberlynx", element: "ember", cost: 2, power: 4, kind: "strike", rarity: "rare", pool: "draft", status: { type: "burn", stacks: 2 }, text: "Burn 2. It hunts by the smell of smoke." },
  { id: "flame-aegis", name: "Flame Aegis", element: "ember", cost: 2, power: 5, kind: "guard", rarity: "rare", pool: "draft", status: { type: "burn", stacks: 1 }, text: "Shield 5 and Burn 1." },
  { id: "ignition-rite", name: "Ignition Rite", element: "ember", cost: 1, power: 0, kind: "trick", rarity: "rare", pool: "draft", effect: "draw1", status: { type: "burn", stacks: 2 }, text: "Burn 2. Draw a card." },
  { id: "solar-flare", name: "Solar Flare", element: "ember", cost: 3, power: 9, kind: "strike", rarity: "epic", pool: "draft", status: { type: "burn", stacks: 2 }, text: "Burn 2. Noon, weaponised." },
  { id: "pyre-matriarch", name: "Pyre Matriarch", element: "ember", cost: 3, power: 7, kind: "strike", rarity: "epic", pool: "draft", status: { type: "burn", stacks: 3 }, text: "Burn 3. The whole grove holds its breath." },

  // ---- Grove: root the intent until it withers ----
  { id: "briar-fist", name: "Briar Fist", element: "grove", cost: 1, power: 3, kind: "strike", rarity: "common", pool: "starter", text: "Five knuckles, all thorns." },
  { id: "rootling", name: "Rootling", element: "grove", cost: 1, power: 2, kind: "strike", rarity: "common", pool: "starter", status: { type: "root", stacks: 1 }, text: "Root 1: the intent weakens by 2." },
  { id: "thorn-volley", name: "Thorn Volley", element: "grove", cost: 2, power: 5, kind: "strike", rarity: "common", pool: "starter", text: "The hedge fights back." },
  { id: "elder-root", name: "Elder Root", element: "grove", cost: 3, power: 7, kind: "strike", rarity: "rare", pool: "starter", effect: "draw1", text: "Draw a card when played." },
  { id: "oak-sentinel", name: "Oak Sentinel", element: "grove", cost: 2, power: 4, kind: "guard", rarity: "common", pool: "starter", effect: "mend2", text: "Shield 4 and mend 2." },
  { id: "mossback-guard", name: "Mossback Guard", element: "grove", cost: 1, power: 3, kind: "guard", rarity: "common", pool: "starter", status: { type: "root", stacks: 1 }, text: "Shield 3 and Root 1." },
  { id: "seed-drift", name: "Seed Drift", element: "grove", cost: 1, power: 0, kind: "trick", rarity: "common", pool: "starter", effect: "draw2", text: "Draw 2 cards." },
  { id: "briar-matron", name: "Briar Matron", element: "grove", cost: 2, power: 4, kind: "strike", rarity: "rare", pool: "draft", status: { type: "root", stacks: 2 }, text: "Root 2. She decides who may move." },
  { id: "entangling-vines", name: "Entangling Vines", element: "grove", cost: 1, power: 0, kind: "trick", rarity: "rare", pool: "draft", effect: "weaken", status: { type: "root", stacks: 1 }, text: "Weaken intent by 3 and Root 1." },
  { id: "ancient-canopy", name: "Ancient Canopy", element: "grove", cost: 2, power: 7, kind: "guard", rarity: "epic", pool: "draft", status: { type: "root", stacks: 2 }, text: "Shield 7 and Root 2. Older than the duel." },
  { id: "worldroot-avatar", name: "Worldroot Avatar", element: "grove", cost: 3, power: 7, kind: "strike", rarity: "epic", pool: "draft", effect: "mend3", status: { type: "root", stacks: 2 }, text: "Root 2. Mend 3 when played." },

  // ---- Storm: charge static, then counter for a burst ----
  { id: "static-sprite", name: "Static Sprite", element: "storm", cost: 1, power: 3, kind: "strike", rarity: "common", pool: "starter", text: "It giggles before it zaps." },
  { id: "volt-pup", name: "Volt Pup", element: "storm", cost: 1, power: 2, kind: "strike", rarity: "common", pool: "starter", status: { type: "static", stacks: 1 }, text: "Static 1: +1 when you counter." },
  { id: "sky-harpoon", name: "Sky Harpoon", element: "storm", cost: 2, power: 5, kind: "strike", rarity: "rare", pool: "starter", effect: "pierce", text: "Pierce: +3 vs a guarding Keeper." },
  { id: "tempest-choir", name: "Tempest Choir", element: "storm", cost: 3, power: 8, kind: "strike", rarity: "rare", pool: "starter", text: "Every voice is thunder." },
  { id: "gale-step", name: "Gale Step", element: "storm", cost: 1, power: 3, kind: "guard", rarity: "common", pool: "starter", effect: "draw1", text: "Shield 3. Draw a card." },
  { id: "static-veil", name: "Static Veil", element: "storm", cost: 1, power: 3, kind: "guard", rarity: "common", pool: "starter", status: { type: "static", stacks: 1 }, text: "Shield 3 and Static 1." },
  { id: "headwind", name: "Headwind", element: "storm", cost: 1, power: 0, kind: "trick", rarity: "common", pool: "starter", effect: "weaken", text: "Weaken the Keeper's intent by 3." },
  { id: "arc-dancer", name: "Arc Dancer", element: "storm", cost: 2, power: 5, kind: "strike", rarity: "rare", pool: "draft", status: { type: "static", stacks: 2 }, text: "Static 2. Every step lands twice." },
  { id: "overcharge", name: "Overcharge", element: "storm", cost: 0, power: 0, kind: "trick", rarity: "rare", pool: "draft", effect: "surge", status: { type: "static", stacks: 1 }, text: "Gain 1 energy and Static 1." },
  { id: "chain-lightning", name: "Chain Lightning", element: "storm", cost: 2, power: 6, kind: "strike", rarity: "epic", pool: "draft", status: { type: "static", stacks: 3 }, text: "Static 3. It visits everyone." },
  { id: "storm-herald", name: "Storm Herald", element: "storm", cost: 3, power: 8, kind: "strike", rarity: "epic", pool: "draft", effect: "draw1", status: { type: "static", stacks: 2 }, text: "Static 2. Draw a card when played." },

  // ---- Tide: soak up shield and mending between rounds ----
  { id: "reef-snapper", name: "Reef Snapper", element: "tide", cost: 1, power: 3, kind: "strike", rarity: "common", pool: "starter", text: "Mind the coral teeth." },
  { id: "foam-sprite", name: "Foam Sprite", element: "tide", cost: 1, power: 2, kind: "strike", rarity: "common", pool: "starter", status: { type: "soak", stacks: 1 }, text: "Soak 1: shield and mend next round." },
  { id: "undertow", name: "Undertow", element: "tide", cost: 2, power: 5, kind: "strike", rarity: "common", pool: "starter", text: "The sea keeps what it grabs." },
  { id: "leviathan-song", name: "Leviathan Song", element: "tide", cost: 3, power: 8, kind: "strike", rarity: "rare", pool: "starter", effect: "mend3", text: "Mend 3 when played." },
  { id: "shell-aegis", name: "Shell Aegis", element: "tide", cost: 2, power: 6, kind: "guard", rarity: "common", pool: "starter", text: "Shield 6. Grown, not forged." },
  { id: "still-water", name: "Still Water", element: "tide", cost: 1, power: 0, kind: "trick", rarity: "common", pool: "starter", effect: "mend4", text: "Mend 4 life." },
  { id: "pearl-duelist", name: "Pearl Duelist", element: "tide", cost: 2, power: 4, kind: "strike", rarity: "rare", pool: "draft", status: { type: "soak", stacks: 2 }, text: "Soak 2. Polite, then the wave arrives." },
  { id: "coral-bastion", name: "Coral Bastion", element: "tide", cost: 2, power: 6, kind: "guard", rarity: "rare", pool: "draft", status: { type: "soak", stacks: 1 }, text: "Shield 6 and Soak 1." },
  { id: "healing-rain", name: "Healing Rain", element: "tide", cost: 1, power: 0, kind: "trick", rarity: "rare", pool: "draft", effect: "mend4", status: { type: "soak", stacks: 1 }, text: "Mend 4 and Soak 1." },
  { id: "moonwell", name: "Moonwell", element: "tide", cost: 1, power: 0, kind: "trick", rarity: "epic", pool: "draft", effect: "mend6", status: { type: "soak", stacks: 2 }, text: "Mend 6 and Soak 2. Drink deep." },
  { id: "abyssal-matriarch", name: "Abyssal Matriarch", element: "tide", cost: 3, power: 7, kind: "strike", rarity: "epic", pool: "draft", effect: "mend3", status: { type: "soak", stacks: 2 }, text: "Soak 2. Mend 3 when played." },
];

export function cardById(id) {
  return CARD_LIBRARY.find((card) => card.id === id) || null;
}

export function starterCards() {
  return CARD_LIBRARY.filter((card) => card.pool === "starter");
}

export function draftPoolCards() {
  return CARD_LIBRARY.filter((card) => card.pool === "draft");
}

// How many copies of each starter card go into the duelling deck; drafted
// rare/epic cards join as a single copy each, so every draft pick matters.
const COPIES = { strike: 3, guard: 2, trick: 2 };

export function buildDeck(rng, draftedCardIds = []) {
  const deck = [];
  for (const card of starterCards()) {
    const copies = card.cost === 3 ? 1 : COPIES[card.kind];
    for (let i = 0; i < copies; i++) deck.push({ ...card, uid: `${card.id}-${i}` });
  }
  for (const id of draftedCardIds) {
    const card = cardById(id);
    if (card) deck.push({ ...card, uid: `${card.id}-drafted` });
  }
  return shuffle(deck, rng);
}

export function shuffle(cards, rng) {
  const out = [...cards];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Seeded RNG so a campaign can be replayed from ?seed= and tests are stable.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function advantageOf(cardElement, intentElement) {
  if (ELEMENTS[cardElement].beats === intentElement) return 2;
  if (ELEMENTS[intentElement].beats === cardElement) return -1;
  return 0;
}

export function countersIntent(cardElement, intentElement) {
  return ELEMENTS[cardElement].beats === intentElement;
}
