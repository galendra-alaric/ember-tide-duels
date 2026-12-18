// Card library for Ember & Tide: the four currents, every card in the deck,
// and the small helpers that build and shuffle a fresh deck each duel.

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

// kind: strike (adds power), guard (adds shield), trick (immediate effect).
// effect names are resolved in main.js: draw, mend, surge, pierce, weaken.
export const CARD_LIBRARY = [
  { id: "cinder-imp", name: "Cinder Imp", element: "ember", cost: 1, power: 3, kind: "strike", text: "A spark with opinions." },
  { id: "ash-lance", name: "Ash Lance", element: "ember", cost: 2, power: 5, kind: "strike", text: "Thrown from the last campfire." },
  { id: "magma-maw", name: "Magma Maw", element: "ember", cost: 3, power: 8, kind: "strike", text: "It only opens once. Loudly." },
  { id: "ember-ward", name: "Ember Ward", element: "ember", cost: 1, power: 4, kind: "guard", text: "Shield 4. Warm to the touch." },
  { id: "kindle", name: "Kindle", element: "ember", cost: 0, power: 0, kind: "trick", effect: "surge", text: "Gain 1 energy this turn." },
  { id: "briar-fist", name: "Briar Fist", element: "grove", cost: 1, power: 3, kind: "strike", text: "Five knuckles, all thorns." },
  { id: "oak-sentinel", name: "Oak Sentinel", element: "grove", cost: 2, power: 4, kind: "guard", text: "Shield 4 and mend 2.", effect: "mend2" },
  { id: "thorn-volley", name: "Thorn Volley", element: "grove", cost: 2, power: 5, kind: "strike", text: "The hedge fights back." },
  { id: "elder-root", name: "Elder Root", element: "grove", cost: 3, power: 7, kind: "strike", text: "Draw a card when played.", effect: "draw1" },
  { id: "seed-drift", name: "Seed Drift", element: "grove", cost: 1, power: 0, kind: "trick", effect: "draw2", text: "Draw 2 cards." },
  { id: "static-sprite", name: "Static Sprite", element: "storm", cost: 1, power: 3, kind: "strike", text: "It giggles before it zaps." },
  { id: "sky-harpoon", name: "Sky Harpoon", element: "storm", cost: 2, power: 5, kind: "strike", text: "Pierce: +3 vs a guarding Keeper.", effect: "pierce" },
  { id: "tempest-choir", name: "Tempest Choir", element: "storm", cost: 3, power: 8, kind: "strike", text: "Every voice is thunder." },
  { id: "gale-step", name: "Gale Step", element: "storm", cost: 1, power: 3, kind: "guard", text: "Shield 3. Draw a card.", effect: "draw1" },
  { id: "headwind", name: "Headwind", element: "storm", cost: 1, power: 0, kind: "trick", effect: "weaken", text: "Weaken the Keeper's intent by 3." },
  { id: "reef-snapper", name: "Reef Snapper", element: "tide", cost: 1, power: 3, kind: "strike", text: "Mind the coral teeth." },
  { id: "undertow", name: "Undertow", element: "tide", cost: 2, power: 5, kind: "strike", text: "The sea keeps what it grabs." },
  { id: "leviathan-song", name: "Leviathan Song", element: "tide", cost: 3, power: 8, kind: "strike", text: "Mend 3 when played.", effect: "mend3" },
  { id: "shell-aegis", name: "Shell Aegis", element: "tide", cost: 2, power: 6, kind: "guard", text: "Shield 6. Grown, not forged." },
  { id: "still-water", name: "Still Water", element: "tide", cost: 1, power: 0, kind: "trick", effect: "mend4", text: "Mend 4 life." },
];

// How many copies of each card go into the 40-card duelling deck.
const COPIES = { strike: 3, guard: 2, trick: 2 };

export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_LIBRARY) {
    const copies = card.cost === 3 ? 1 : COPIES[card.kind];
    for (let i = 0; i < copies; i++) deck.push({ ...card, uid: `${card.id}-${i}` });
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

// Seeded RNG so a duel can be replayed from ?seed= and screenshots are stable.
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
