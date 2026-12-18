// Endless Tides for Ember & Tide: the four Keepers return in waves that
// never end. Each wave the next Keeper in the cycle comes back with more
// life and, every second wave, +1 intent power; after every victory you
// mend 8 and draft 1 of 4 rewards (card, relic or Forge upgrade), so your
// deck, relics and forged cards must outgrow the tide. The run ends only
// when you fall — the score is the wave you reached.

import { KEEPERS } from "./campaign.js";

export const ENDLESS_HEAL = 8;
export const ENDLESS_LIFE_PER_WAVE = 5;

// The Keeper for a wave: the cycle repeats Ember → Grove → Storm → Tide,
// scaled up by the wave number. Taunts and habits carry over; the title
// and intro announce the returning, stronger Keeper.
export function endlessKeeperForWave(wave) {
  const safeWave = Math.max(1, Math.floor(wave) || 1);
  const base = KEEPERS[(safeWave - 1) % KEEPERS.length];
  const cycle = Math.floor((safeWave - 1) / KEEPERS.length);
  return {
    ...base,
    stage: (safeWave - 1) % KEEPERS.length,
    wave: safeWave,
    title: `${base.title} · Wave ${safeWave}`,
    life: base.life + (safeWave - 1) * ENDLESS_LIFE_PER_WAVE,
    powerBonus: base.powerBonus + Math.floor((safeWave - 1) / 2),
    intro: cycle === 0
      ? base.intro
      : `Wave ${safeWave}. ${base.name} returns with the tide — stronger than before.`,
  };
}

export function endlessProgressLabel(wave) {
  const keeper = endlessKeeperForWave(wave);
  return `Endless Tides · Wave ${keeper.wave}: ${keeper.name}, ${keeper.title}`;
}

// Score for clearing a wave, on top of the usual duel score: later waves
// are worth more, so a deep run always beats a shallow one.
export function endlessWaveBonus(wave) {
  return 100 + Math.max(1, wave) * 50;
}
