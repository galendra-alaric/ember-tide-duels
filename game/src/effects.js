// Status keywords for Ember & Tide: Burn, Root, Static and Soak. Each one
// is a small, readable rule that stacks, shows as a chip on the table, and
// ticks or decays at a fixed moment so both sides can plan around it.

export const STATUS_DEFS = {
  burn: {
    id: "burn", name: "Burn", icon: "▲", side: "keeper", color: "#ff7a3c",
    blurb: "At the start of each round the Keeper takes damage equal to its Burn stacks, then Burn falls by 1.",
  },
  root: {
    id: "root", name: "Root", icon: "❦", side: "keeper", color: "#5fce62",
    blurb: "The Keeper's intent loses 2 power per Root stack. Root falls by 1 after each round.",
  },
  static: {
    id: "static", name: "Static", icon: "⚡", side: "player", color: "#ffd23c",
    blurb: "When at least one of your strikes counters the intent's element, Static adds its stacks to the strike, then discharges.",
  },
  soak: {
    id: "soak", name: "Soak", icon: "●", side: "player", color: "#3cb6ff",
    blurb: "At the start of each round Soak grants 2 shield and mends 1 per stack, then falls by 1.",
  },
};

export function emptyStatusState() {
  return {
    keeper: { burn: 0, root: 0 },
    player: { static: 0, soak: 0 },
  };
}

// Apply a played card's status keyword. Returns a short announcement, or
// null when the card carries no status.
export function applyCardStatus(statuses, card) {
  if (!card.status) return null;
  const def = STATUS_DEFS[card.status.type];
  statuses[def.side][def.id] += card.status.stacks;
  return `${def.name} ${statuses[def.side][def.id]}`;
}

// Burn tick at round start. The Cinder Bell relic adds +1 to every tick.
export function burnTickDamage(stacks, relicBonus = 0) {
  return stacks > 0 ? stacks + relicBonus : 0;
}

// Root weakens the face-up intent before it resolves. The Rootbound Ring
// relic makes every stack bite 1 deeper.
export function rootIntentReduction(stacks, relicBonus = 0) {
  return stacks > 0 ? stacks * (2 + relicBonus) : 0;
}

// Static only discharges into a countering strike: no counter, no bonus,
// and the charge is kept for a later round.
export function staticCounterBonus(stacks, counteringStrikes) {
  return counteringStrikes > 0 ? stacks : 0;
}

// Soak settles at round start, before cards are played.
export function soakRoundStart(stacks) {
  return stacks > 0 ? { shield: stacks * 2, mend: stacks } : { shield: 0, mend: 0 };
}

// End-of-round decay. Burn and Soak decay when they tick at round start;
// Root decays here, after it has weakened one intent.
export function decayStatusesAfterRound(statuses) {
  if (statuses.keeper.root > 0) statuses.keeper.root -= 1;
}

export function decayBurnAfterTick(statuses) {
  if (statuses.keeper.burn > 0) statuses.keeper.burn -= 1;
}

export function decaySoakAfterTick(statuses) {
  if (statuses.player.soak > 0) statuses.player.soak -= 1;
}

export function dischargeStatic(statuses) {
  const spent = statuses.player.static;
  statuses.player.static = 0;
  return spent;
}

export function describeStatus(type, stacks) {
  const def = STATUS_DEFS[type];
  return `${def.icon} ${def.name} ${stacks}`;
}

// Chip data for one side of the table: only statuses actually in play.
export function statusChipsFor(statuses, side) {
  return Object.values(STATUS_DEFS)
    .filter((def) => def.side === side && statuses[side][def.id] > 0)
    .map((def) => ({
      type: def.id,
      label: describeStatus(def.id, statuses[side][def.id]),
      title: def.blurb,
      color: def.color,
    }));
}

export function anyStatusActive(statuses) {
  return Object.values(statuses.keeper).some((n) => n > 0)
    || Object.values(statuses.player).some((n) => n > 0);
}
