// The Forge for Ember & Tide: after a victory the draft always offers one
// Forge upgrade — pick it and a strike or guard already in your deck is
// permanently reforged at +2 power (twice at most per card, +4 total).
// Forged cards carry a ⚒ badge on the table so the upgrade is visible in
// every later duel, campaign or Endless Tides alike.

import { cardById, shuffle, starterCards } from "./cards.js";

export const FORGE_POWER_PER_LEVEL = 2;
export const FORGE_MAX_LEVEL = 2;

// Cards the Forge can work on: strikes and guards the player actually owns
// (the starter pool plus any drafted rare/epic), not yet reforged twice.
export function forgeableCards(forged = {}, draftedCardIds = []) {
  const owned = [...starterCards()];
  for (const id of draftedCardIds) {
    const card = cardById(id);
    if (card) owned.push(card);
  }
  return owned.filter(
    (card) => (card.kind === "strike" || card.kind === "guard")
      && (forged[card.id] || 0) < FORGE_MAX_LEVEL,
  );
}

// One Forge offer for the draft: a random forgeable card and the level it
// would reach. Returns null only when every owned card is already +4.
export function rollForgeChoice(rng, forged = {}, draftedCardIds = []) {
  const pool = shuffle(forgeableCards(forged, draftedCardIds), rng);
  if (!pool.length) return null;
  const card = pool[0];
  return { type: "forge", card, level: (forged[card.id] || 0) + 1 };
}

export function forgeBonusFor(forged, cardId) {
  return (forged?.[cardId] || 0) * FORGE_POWER_PER_LEVEL;
}

// Apply every Forge upgrade to a freshly built deck: power rises, the card
// is stamped with its forge level for the ⚒ badge, and its text says so.
export function applyForgedUpgrades(deck, forged = {}) {
  return deck.map((card) => {
    const level = forged[card.id] || 0;
    if (!level) return card;
    const bonus = level * FORGE_POWER_PER_LEVEL;
    return {
      ...card,
      power: card.power + bonus,
      forged: level,
      text: `${card.text} Forged +${bonus}.`,
    };
  });
}

// The preview card shown on the draft tile: the card as it will look after
// this upgrade, badge and all.
export function forgedPreviewCard(choice, forged = {}) {
  const next = { ...(forged || {}), [choice.card.id]: choice.level };
  return applyForgedUpgrades([{ ...choice.card, uid: `forge-${choice.card.id}` }], next)[0];
}

export function describeForgeChoice(choice) {
  const bonus = choice.level * FORGE_POWER_PER_LEVEL;
  return `Forge — ${choice.card.name} reforged to +${bonus} power for the rest of the run`;
}

export function forgedCardCount(forged = {}) {
  return Object.values(forged).filter((level) => level > 0).length;
}
