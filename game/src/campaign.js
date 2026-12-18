// Campaign mode for Ember & Tide: four Keepers in sequence, one per
// current, a draft of one-of-four rewards (a rare/epic card for the deck,
// a relic, or a Forge upgrade) after every victory, and eleven relics
// whose hooks bend the duel rules in small, visible ways. The same draft
// and run state power Endless Tides (see endless.js).

import { cardById, draftPoolCards, shuffle } from "./cards.js";
import { describeForgeChoice, rollForgeChoice } from "./forge.js";

// Each Keeper owns one current: its intent cycle starts on that element,
// its habits lean on one intent kind, and below half life it enters its
// Second Current — enraged, harder-hitting, and far less patient.
export const KEEPERS = [
  {
    stage: 0, element: "ember", name: "Vesskar", shortName: "Vesskar", title: "Keeper of Embers",
    life: 26, powerBonus: 0, habit: "attack",
    intro: "First flame, little duellist. Do not blink.",
    taunts: {
      attack: "Burn bright or burn out.",
      guard: "Even coals can be a wall.",
      mend: "Ash remembers being fire.",
      surge: "Feel the furnace breathe?",
      enraged: "You dare douse MY flame?!",
      low: "The embers… scatter…",
    },
  },
  {
    stage: 1, element: "grove", name: "Mother Bramble", shortName: "Bramble", title: "Keeper of the Grove",
    life: 32, powerBonus: 1, habit: "guard",
    intro: "The grove has buried better gardeners than you.",
    taunts: {
      attack: "The hedge has teeth, child.",
      guard: "Grow around me. I dare you.",
      mend: "Sap returns. It always returns.",
      surge: "Deep roots, deeper patience.",
      enraged: "The whole forest turns its face to you!",
      low: "My leaves… fall early this year…",
    },
  },
  {
    stage: 2, element: "storm", name: "Kaelith", shortName: "Kaelith", title: "Keeper of Storms",
    life: 38, powerBonus: 2, habit: "surge",
    intro: "Count the seconds between flash and thunder. That is your life.",
    taunts: {
      attack: "Skyfall. No shelter, no mercy.",
      guard: "Catch the wind, if your hands are quick.",
      mend: "A second wind is still a wind.",
      surge: "Gathering… gathering… run.",
      enraged: "THE SKY ITSELF IS ANGRY NOW!",
      low: "The thunder… rolls away…",
    },
  },
  {
    stage: 3, element: "tide", name: "The Drowned Queen", shortName: "Drowned Queen", title: "Keeper of Tides",
    life: 46, powerBonus: 3, habit: "mend",
    intro: "Three currents bowed to you. The fourth is the sea.",
    taunts: {
      attack: "The wave does not negotiate.",
      guard: "Pearl and pressure, little swimmer.",
      mend: "The tide returns what was taken. Always.",
      surge: "Feel the swell beneath your feet?",
      enraged: "THEN DROWN IN THE SECOND CURRENT!",
      low: "The sea… gives you back… this once…",
    },
  },
];

export function keeperForStage(stage) {
  return KEEPERS[Math.max(0, Math.min(KEEPERS.length - 1, stage))];
}

export function isEnraged(keeperLife, keeperMaxLife) {
  return keeperLife > 0 && keeperLife <= keeperMaxLife / 2;
}

export function campaignProgressLabel(stage, finished = false) {
  if (finished) return "Campaign complete — all four Keepers defeated";
  return `Keeper ${stage + 1} of ${KEEPERS.length}: ${keeperForStage(stage).name}, ${keeperForStage(stage).title}`;
}

// Relics: permanent for the rest of the campaign, shown on the table strip.
// Each hook is a tiny pure function below so main.js stays readable.
export const RELICS = [
  { id: "emberheart-charm", name: "Emberheart Charm", shortName: "Emberheart", icon: "▲", element: "ember", text: "Harmony grants +1 energy, once per pair each round." },
  { id: "pearl-bulwark", name: "Pearl Bulwark", icon: "●", element: "tide", text: "Start each duel with 6 shield and gain 1 shield every round." },
  { id: "stormglass-lens", name: "Stormglass Lens", icon: "⚡", element: "storm", text: "Full Current draws a card." },
  { id: "counterweight-sigil", name: "Counterweight Sigil", shortName: "Counterweight", icon: "✦", element: "storm", text: "Countering strikes gain +1 extra power." },
  { id: "tidepool-locket", name: "Tidepool Locket", icon: "●", element: "tide", text: "Mend 2 whenever the Keeper takes damage and you take none." },
  { id: "cinder-bell", name: "Cinder Bell", icon: "▲", element: "ember", text: "Burn ticks for +1 extra damage." },
  { id: "rootbound-ring", name: "Rootbound Ring", icon: "❦", element: "grove", text: "Each Root stack weakens the intent by 1 more." },
  { id: "dawn-compass", name: "Dawn Compass", icon: "✦", element: "grove", text: "+1 energy every round." },
  { id: "groveheart-seed", name: "Groveheart Seed", icon: "❦", element: "grove", text: "Every mend effect restores +2 more life." },
  { id: "fourcurrent-crown", name: "Fourcurrent Crown", shortName: "Fourcurrent", icon: "✦", element: "ember", text: "Full Current strikes for +2 extra." },
  { id: "second-wind-banner", name: "Second Wind Banner", shortName: "Second Wind", icon: "⚡", element: "storm", text: "Once per run, survive a lethal blow at 1 life." },
];

export function relicById(id) {
  return RELICS.find((relic) => relic.id === id) || null;
}

export function hasRelic(ownedRelicIds, id) {
  return ownedRelicIds.includes(id);
}

export function relicDuelStartShield(owned) {
  return hasRelic(owned, "pearl-bulwark") ? 6 : 0;
}

export function relicRoundStartShield(owned) {
  return hasRelic(owned, "pearl-bulwark") ? 1 : 0;
}

export function relicRoundEnergyBonus(owned) {
  return hasRelic(owned, "dawn-compass") ? 1 : 0;
}

export function relicCounterBonus(owned) {
  return hasRelic(owned, "counterweight-sigil") ? 1 : 0;
}

export function relicFullCurrentBonus(owned) {
  return hasRelic(owned, "fourcurrent-crown") ? 2 : 0;
}

export function relicBurnTickBonus(owned) {
  return hasRelic(owned, "cinder-bell") ? 1 : 0;
}

export function relicRootBonus(owned) {
  return hasRelic(owned, "rootbound-ring") ? 1 : 0;
}

export function relicMendBonus(owned) {
  return hasRelic(owned, "groveheart-seed") ? 2 : 0;
}

export function relicHarmonyEnergy(owned, harmonyPairs, alreadyGranted) {
  if (!hasRelic(owned, "emberheart-charm")) return 0;
  return Math.max(0, harmonyPairs - alreadyGranted);
}

export function relicDrawsOnFullCurrent(owned) {
  return hasRelic(owned, "stormglass-lens");
}

export function relicRoundWinMend(owned, keeperDamage, playerDamage) {
  return hasRelic(owned, "tidepool-locket") && keeperDamage > 0 && playerDamage === 0 ? 2 : 0;
}

// The one-of-four draft after a Keeper falls: always a card, a relic and
// a Forge upgrade on the table, the fourth slot a coin flip, never a
// duplicate of something already owned or drafted.
export function rollDraftChoices(rng, ownedRelicIds, draftedCardIds, forged = {}) {
  const cardPool = shuffle(
    draftPoolCards().filter((card) => !draftedCardIds.includes(card.id)),
    rng,
  );
  const relicPool = shuffle(
    RELICS.filter((relic) => !ownedRelicIds.includes(relic.id)),
    rng,
  );
  const choices = [];
  if (cardPool.length) choices.push({ type: "card", card: cardPool.shift() });
  if (relicPool.length) choices.push({ type: "relic", relic: relicPool.shift() });
  const forgeChoice = rollForgeChoice(rng, forged, draftedCardIds);
  if (forgeChoice) choices.push(forgeChoice);
  const fourthIsCard = rng() < 0.5;
  if (fourthIsCard && cardPool.length) choices.push({ type: "card", card: cardPool.shift() });
  else if (relicPool.length) choices.push({ type: "relic", relic: relicPool.shift() });
  else if (cardPool.length) choices.push({ type: "card", card: cardPool.shift() });
  return shuffle(choices, rng);
}

export function describeDraftChoice(choice) {
  if (choice.type === "forge") return describeForgeChoice(choice);
  if (choice.type === "card") {
    const card = cardById(choice.card.id) || choice.card;
    return `${card.rarity} ${card.element} ${card.kind} for your deck`;
  }
  return `Relic — ${choice.relic.text}`;
}

export function newCampaignState(seed) {
  return {
    seed,
    stage: 0,
    wave: 1,
    relics: [],
    draftedCards: [],
    forged: {},
    wins: 0,
    score: 0,
    secondWindUsed: false,
    finished: false,
  };
}
