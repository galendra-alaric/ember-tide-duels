// Ember & Tide — game flow: three modes (the four-Keeper campaign,
// Endless Tides waves, and single duels) sharing one-of-four drafts of
// cards, relics and Forge upgrades, playing cards, status keywords
// ticking at round start, resolving the strike against the Keeper's
// face-up intent, and keyboard + mouse input. No network requests;
// ?seed= replays a run.

import { ELEMENTS, ELEMENT_ORDER, advantageOf, buildDeck, countersIntent, makeRng, shuffle } from "./cards.js";
import { DIFFICULTIES, chooseIntent, intentBlurb, keeperTaunt, nextElement } from "./keeper-ai.js";
import {
  KEEPERS, campaignProgressLabel, describeDraftChoice, hasRelic, isEnraged,
  keeperForStage, newCampaignState, relicBurnTickBonus, relicById,
  relicCounterBonus, relicDrawsOnFullCurrent, relicDuelStartShield,
  relicFullCurrentBonus, relicHarmonyEnergy, relicMendBonus,
  relicRootBonus, relicRoundEnergyBonus, relicRoundStartShield,
  relicRoundWinMend, rollDraftChoices,
} from "./campaign.js";
import {
  applyCardStatus, burnTickDamage, decayBurnAfterTick, decaySoakAfterTick,
  decayStatusesAfterRound, dischargeStatic, emptyStatusState,
  rootIntentReduction, soakRoundStart, staticCounterBonus, statusChipsFor,
} from "./effects.js";
import {
  cardBack, cardFace, el, floater, intentFace, renderCampaignStrip,
  renderEnergy, renderLifeBar, renderRelicStrip, renderStatusChips, startBackdrop,
} from "./render.js";
import { sfx, toggleMute } from "./audio.js";
import { ENDLESS_HEAL, endlessKeeperForWave, endlessProgressLabel, endlessWaveBonus } from "./endless.js";
import { applyForgedUpgrades, forgedCardCount, forgedPreviewCard } from "./forge.js";

const PLAYER_LIFE = 34;
const HAND_TARGET = 5;
const HAND_MAX = 7;
const CAMPAIGN_HEAL = 12;

const $ = (id) => document.getElementById(id);
const ui = {
  campaignProgress: $("campaign-progress"), relicStrip: $("relic-strip"),
  keeperFighter: $("keeper-fighter"), keeperName: $("keeper-name"), keeperTitle: $("keeper-title"),
  keeperLifeFill: $("keeper-life-fill"), keeperLifeText: $("keeper-life-text"),
  playerLifeFill: $("player-life-fill"), playerLifeText: $("player-life-text"),
  keeperStatus: $("keeper-status"), playerStatus: $("player-status"),
  taunt: $("keeper-taunt"), keeperHand: $("keeper-hand"),
  intentSlot: $("intent-slot"), intentBlurb: $("intent-blurb"), cycleLine: $("cycle-line"),
  deckCount: $("deck-count"), discardCount: $("discard-count"), roundCount: $("round-count"),
  comboBanner: $("combo-banner"),
  playedRow: $("played-row"), versus: $("versus-text"), battlefield: $("battlefield"),
  hand: $("hand"), energy: $("energy"), shield: $("player-shield"), score: $("score"),
  endTurn: $("end-turn"), gambit: $("gambit-button"), momentum: $("momentum"),
  floaters: $("floaters"), status: $("status"),
  title: $("title-screen"), help: $("help-screen"), end: $("end-screen"),
  draft: $("draft-screen"), draftKicker: $("draft-kicker"), draftTitle: $("draft-title"),
  draftText: $("draft-text"), draftChoices: $("draft-choices"),
  endRelics: $("end-relics"),
};

let state = null;
let selectedMode = "campaign";
let selectedDifficulty = "standard";
const urlSeed = Number(new URLSearchParams(location.search).get("seed")) || null;

function ownedRelicIds() {
  return state && state.campaign ? state.campaign.relics : [];
}

function ownedRelics() {
  return ownedRelicIds().map(relicById).filter(Boolean);
}

// One duel's state. In campaign mode the campaign object (stage, relics,
// drafted cards) and the player's life/score carry between Keepers.
function makeDuelState({ mode, difficulty, seed, campaign, playerLife, carry }) {
  const rng = makeRng(seed + (campaign ? (mode === "endless" ? campaign.wave : campaign.stage) * 7919 : 0));
  const keeper = mode === "campaign" ? keeperForStage(campaign.stage)
    : mode === "endless" ? endlessKeeperForWave(campaign.wave)
    : null;
  const keeperMaxLife = keeper
    ? Math.round(keeper.life * DIFFICULTIES[difficulty].lifeScale)
    : DIFFICULTIES[difficulty].keeperLife;
  return {
    mode, difficulty, seed, rng, campaign, keeper,
    round: 1, phase: "title",
    playerLife, playerMaxLife: PLAYER_LIFE, shield: 0,
    keeperLife: keeperMaxLife, keeperMaxLife,
    deck: applyForgedUpgrades(
      buildDeck(rng, campaign ? campaign.draftedCards : []),
      campaign ? campaign.forged : {},
    ),
    discard: [], hand: [], played: [],
    energy: 3, maxEnergy: 3, intent: null, surgeBonus: 0, weakened: 0,
    statuses: emptyStatusState(),
    bonusEnergyNext: 0, harmonyEnergyGranted: 0,
    momentum: carry.momentum || 0, gambitActive: false, gambitDebt: 0,
    elementUse: { ember: 0, grove: 0, storm: 0, tide: 0 }, wardedElement: null,
    gambits: carry.gambits || 0,
    bannerText: keeper ? `“${keeper.intro}”` : "",
    draftChoices: [],
    lastStrike: 0,
    score: carry.score, damageDealt: carry.damageDealt,
    bestStrike: carry.bestStrike, harmonies: carry.harmonies,
    fullCurrents: carry.fullCurrents,
  };
}

function freshCarry() {
  return { score: 0, damageDealt: 0, bestStrike: 0, harmonies: 0, fullCurrents: 0, momentum: 0, gambits: 0 };
}

function carryFromState() {
  return {
    score: state.score, damageDealt: state.damageDealt,
    bestStrike: state.bestStrike, harmonies: state.harmonies,
    fullCurrents: state.fullCurrents, momentum: state.momentum, gambits: state.gambits,
  };
}

function drawCards(count) {
  for (let i = 0; i < count && state.hand.length < HAND_MAX; i++) {
    if (state.deck.length === 0) {
      state.deck = shuffle(state.discard, state.rng);
      state.discard = [];
    }
    if (state.deck.length) state.hand.push(state.deck.pop());
  }
}

// Round start order matters and is readable on the table: Burn ticks on
// the Keeper, Soak settles on you, energy refills, then the intent flips.
function startRound() {
  const owned = ownedRelicIds();

  const burn = burnTickDamage(state.statuses.keeper.burn, relicBurnTickBonus(owned));
  if (burn > 0) {
    state.keeperLife -= burn;
    state.damageDealt += burn;
    state.score += burn * 10;
    floater(ui.floaters, `▲ Burn −${burn}`, "damage", 26, 20);
    decayBurnAfterTick(state.statuses);
    if (state.keeperLife <= 0) {
      state.phase = "resolving";
      renderAll();
      announce(`Burn finishes ${state.keeper ? state.keeper.name : "the Keeper"}!`);
      setTimeout(() => endDuel(true), 800);
      return;
    }
  }

  const soak = soakRoundStart(state.statuses.player.soak);
  if (soak.shield > 0) {
    floater(ui.floaters, `● Soak ⛨ +${soak.shield} ✚ +${soak.mend}`, "shield", 24, 64);
    decaySoakAfterTick(state.statuses);
  }
  if (soak.mend > 0) {
    state.playerLife = Math.min(state.playerMaxLife, state.playerLife + soak.mend);
  }

  state.shield = relicRoundStartShield(owned)
    + (state.round === 1 ? relicDuelStartShield(owned) : 0)
    + soak.shield;
  const baseEnergy = Math.min(3 + Math.floor((state.round - 1) / 2), 6);
  state.maxEnergy = baseEnergy + relicRoundEnergyBonus(owned) + state.bonusEnergyNext;
  state.energy = state.maxEnergy;
  state.bonusEnergyNext = 0;
  state.played = [];
  state.weakened = 0;
  state.harmonyEnergyGranted = 0;
  drawCards(HAND_TARGET - state.hand.length);
  state.intent = chooseIntent({
    round: state.round, keeperLife: state.keeperLife, keeperMaxLife: state.keeperMaxLife,
    lastStrike: state.lastStrike, surgeBonus: state.surgeBonus,
    difficulty: state.difficulty, keeper: state.keeper,
  }, state.rng);
  state.surgeBonus = 0;
  if (state.gambitDebt > 0) { state.intent.power += state.gambitDebt; state.gambitDebt = 0; }
  state.gambitActive = false;
  state.phase = "play";
  ui.endTurn.disabled = false;
  sfx.deal();
  renderAll();
  announce(`Round ${state.round}. ${state.keeper ? state.keeper.name : "The Keeper"} intends ${state.intent.name}, ${state.intent.kind} ${state.intent.power}${state.intent.enraged ? ", enraged" : ""}.`);
}

function rootReduction() {
  return rootIntentReduction(state.statuses.keeper.root, relicRootBonus(ownedRelicIds()));
}

function effectiveIntentPower() {
  return Math.max(0, state.intent.power - state.weakened - rootReduction());
}

// The live maths behind the versus banner: strike total with element
// counters (and the Counterweight Sigil), Harmony pairs, pierce, Static
// discharge and the Full Current combo, against the visible intent.
// Harmony rewards doubling down on one element; Full Current rewards the
// opposite plan — strikes from at least three different currents.
function strikePreview() {
  const owned = ownedRelicIds();
  const strikes = state.played.filter((c) => c.kind === "strike");
  let total = 0;
  let counteringStrikes = 0;
  for (const card of strikes) {
    let power = card.power + advantageOf(card.element, state.intent.element);
    if (countersIntent(card.element, state.intent.element)) {
      counteringStrikes += 1;
      power += relicCounterBonus(owned);
    }
    if (state.wardedElement === card.element) power -= 2; // Adaptive Ward
    total += Math.max(0, power);
    if (card.effect === "pierce" && state.intent.kind === "guard") total += 3;
  }
  let harmonyPairs = 0;
  for (const element of ELEMENT_ORDER) {
    harmonyPairs += Math.floor(strikes.filter((c) => c.element === element).length / 2);
  }
  const comboScale = state.gambitActive ? 2 : 1; // Current Gambit doubles combos
  total += harmonyPairs * 2 * comboScale;
  const currentsPlayed = new Set(strikes.map((c) => c.element)).size;
  const fullCurrent = currentsPlayed >= 3;
  const fullCurrentValue = 3 + relicFullCurrentBonus(owned);
  if (fullCurrent) total += fullCurrentValue * comboScale;
  const staticBonus = staticCounterBonus(state.statuses.player.static, counteringStrikes);
  total += staticBonus * comboScale;
  return { total, comboScale, harmonyPairs, fullCurrent, fullCurrentValue, currentsPlayed, counteringStrikes, staticBonus };
}

function comboText({ harmonyPairs, fullCurrent, fullCurrentValue, staticBonus, comboScale }) {
  const parts = [];
  if (harmonyPairs) parts.push(`Harmony +${harmonyPairs * 2 * comboScale}`);
  if (fullCurrent) parts.push(`Full Current +${fullCurrentValue * comboScale}`);
  if (staticBonus) parts.push(`Static +${staticBonus * comboScale}`);
  return parts.length ? ` · ${parts.join(" · ")}` : "";
}

function previewText() {
  const preview = strikePreview();
  const { total } = preview;
  const intent = state.intent;
  const power = effectiveIntentPower();
  const combo = comboText(preview);
  const rootNote = rootReduction() > 0 ? ` (Root −${rootReduction()})` : "";
  if (intent.kind === "attack") {
    const diff = total - power;
    if (diff > 0) return `Strike <b>${total}</b> vs Keeper <b>${power}</b>${rootNote}${combo} → <span class="good">Keeper takes ${diff}</span>`;
    if (diff < 0) {
      const shieldTotal = state.shield + preview.harmonyPairs * 2 + (preview.fullCurrent ? 2 : 0);
      const through = Math.max(0, -diff - shieldTotal);
      return `Strike <b>${total}</b> vs Keeper <b>${power}</b>${rootNote}${combo} → <span class="bad">you take ${through}</span>${shieldTotal ? ` (shield ${shieldTotal})` : ""}`;
    }
    return `Strike <b>${total}</b> vs Keeper <b>${power}</b>${rootNote}${combo} → <span class="even">blades clash, nobody bleeds</span>`;
  }
  if (intent.kind === "guard") {
    const through = Math.max(0, total - power);
    return `Strike <b>${total}</b> vs shield <b>${power}</b>${rootNote}${combo} → ${through ? `<span class="good">Keeper takes ${through}</span>` : '<span class="even">fully blocked</span>'}`;
  }
  if (intent.kind === "mend") {
    return `Strike <b>${total}</b>${combo} lands in full → <span class="good">Keeper takes ${total}</span>, then mends ${power}`;
  }
  return `No incoming strike${combo} → <span class="good">Keeper takes ${total}</span>, but its next blow gains +4`;
}

function playCard(uid) {
  if (state.phase !== "play") return;
  const index = state.hand.findIndex((c) => c.uid === uid);
  if (index === -1) return;
  const card = state.hand[index];
  if (card.cost > state.energy) {
    sfx.denied();
    announce(`${card.name} costs ${card.cost} energy; you have ${state.energy}.`);
    return;
  }
  state.hand.splice(index, 1);
  state.energy -= card.cost;
  state.bannerText = "";
  const statusNote = applyCardStatus(state.statuses, card);
  if (statusNote) {
    const onKeeper = card.status.type === "burn" || card.status.type === "root";
    floater(ui.floaters, statusNote, "info", onKeeper ? 30 : 24, onKeeper ? 26 : 60);
  }
  if (card.kind === "trick") {
    applyEffect(card);
    state.discard.push(card);
    sfx.play();
  } else {
    state.played.push(card);
    if (card.kind === "guard") {
      state.shield += card.power;
      sfx.guard();
      floater(ui.floaters, `⛨ +${card.power}`, "shield", 24, 62);
    } else sfx.play();
    if (card.effect) applyEffect(card);
  }
  // Emberheart Charm: forming a Harmony pair refunds energy at once.
  const { harmonyPairs } = strikePreview();
  const refund = relicHarmonyEnergy(ownedRelicIds(), harmonyPairs, state.harmonyEnergyGranted);
  if (refund > 0) {
    state.harmonyEnergyGranted += refund;
    state.energy += refund;
    floater(ui.floaters, `▲ Harmony ◆ +${refund}`, "info", 82, 62);
  }
  renderAll();
}

function unplayCard(uid) {
  if (state.phase !== "play") return;
  const index = state.played.findIndex((c) => c.uid === uid);
  if (index === -1) return;
  const card = state.played[index];
  if (card.effect || card.status) {
    // Its effect or status already happened; taking it back would
    // duplicate it, so such cards stay committed once played.
    sfx.denied();
    announce(`${card.name} is committed — its effect already happened.`);
    return;
  }
  state.played.splice(index, 1);
  state.energy += card.cost;
  if (card.kind === "guard") state.shield = Math.max(0, state.shield - card.power);
  state.hand.push(card);
  sfx.unselect();
  renderAll();
}

function applyEffect(card) {
  const mendBonus = relicMendBonus(ownedRelicIds());
  switch (card.effect) {
    case "draw1": drawCards(1); break;
    case "draw2": drawCards(2); floater(ui.floaters, "Draw 2", "info", 50, 66); break;
    case "mend2": mendPlayer(2 + mendBonus); break;
    case "mend3": mendPlayer(3 + mendBonus); break;
    case "mend4": mendPlayer(4 + mendBonus); break;
    case "mend6": mendPlayer(6 + mendBonus); break;
    case "surge": state.energy += 1; floater(ui.floaters, "◆ +1 energy", "info", 84, 66); break;
    case "weaken":
      state.weakened += 3;
      floater(ui.floaters, "Intent −3", "info", 50, 30);
      break;
    default: break; // pierce is counted in strikePreview
  }
}

function mendPlayer(amount) {
  const healed = Math.min(amount, state.playerMaxLife - state.playerLife);
  state.playerLife += healed;
  if (healed > 0) {
    sfx.heal();
    floater(ui.floaters, `✚ +${healed}`, "heal", 20, 66);
  }
}

function resolveTurn() {
  if (state.phase !== "play") return;
  state.phase = "resolving";
  ui.endTurn.disabled = true;
  const owned = ownedRelicIds();
  const preview = strikePreview();
  const { total, harmonyPairs, fullCurrent } = preview;
  const intent = state.intent;
  const power = effectiveIntentPower();
  state.lastStrike = total;
  state.bestStrike = Math.max(state.bestStrike, total);
  state.harmonies += harmonyPairs;
  if (harmonyPairs) {
    state.shield += harmonyPairs * 2;
    floater(ui.floaters, `Harmony! ⛨ +${harmonyPairs * 2}`, "shield", 42, 52);
  }
  if (fullCurrent) {
    state.fullCurrents += 1;
    state.shield += 2;
    floater(ui.floaters, "Full Current! ⛨ +2", "info", 60, 52);
    if (relicDrawsOnFullCurrent(owned)) {
      drawCards(1);
      floater(ui.floaters, "⚡ Stormglass: draw 1", "info", 68, 60);
    }
  }
  if (preview.staticBonus > 0) {
    dischargeStatic(state.statuses);
    floater(ui.floaters, `⚡ Static +${preview.staticBonus}`, "info", 50, 38);
  }
  for (const node of ui.playedRow.children) node.classList.add("lunging");

  setTimeout(() => {
    let keeperDamage = 0;
    let playerDamage = 0;
    if (intent.kind === "attack") {
      const diff = total - power;
      if (diff > 0) keeperDamage = diff;
      else playerDamage = Math.max(0, -diff - state.shield);
    } else if (intent.kind === "guard") {
      keeperDamage = Math.max(0, total - power);
    } else if (intent.kind === "mend") {
      keeperDamage = total;
      state.keeperLife = Math.min(state.keeperMaxLife, state.keeperLife + power);
      floater(ui.floaters, `✚ +${power}`, "heal", 26, 18);
    } else if (intent.kind === "surge") {
      keeperDamage = total;
      state.surgeBonus = 4;
    }

    if (keeperDamage > 0) {
      state.keeperLife -= keeperDamage;
      state.damageDealt += keeperDamage;
      state.score += keeperDamage * 10 + (harmonyPairs ? 25 : 0) + (fullCurrent ? 40 : 0);
      sfx.hit(keeperDamage >= 6);
      floater(ui.floaters, `−${keeperDamage}`, "damage", 26, 24);
      if (keeperDamage >= 6) shake();
    }
    if (playerDamage > 0) {
      state.playerLife -= playerDamage;
      sfx.hurt();
      floater(ui.floaters, `−${playerDamage}`, "damage", 20, 72);
      shake();
    }
    if (keeperDamage === 0 && playerDamage === 0) {
      floater(ui.floaters, "Clash!", "info", 50, 44);
      sfx.guard();
    }
    const roundWinMend = relicRoundWinMend(owned, keeperDamage, playerDamage);
    if (roundWinMend > 0 && state.playerLife > 0) {
      mendPlayer(roundWinMend);
      floater(ui.floaters, "● Tidepool mend", "heal", 30, 66);
    }
    // Second Wind Banner: once per run, death is refused.
    if (state.playerLife <= 0 && state.campaign
      && hasRelic(owned, "second-wind-banner") && !state.campaign.secondWindUsed) {
      state.campaign.secondWindUsed = true;
      state.playerLife = 1;
      floater(ui.floaters, "⚡ SECOND WIND!", "info", 30, 58);
      announce("The Second Wind Banner flares — you survive at 1 life!");
      sfx.win();
    }
    // Momentum: clean hits build it, taking damage shakes it loose.
    if (keeperDamage > 0 && playerDamage === 0) {
      state.momentum = Math.min(5, state.momentum + 1);
      floater(ui.floaters, `Momentum ${state.momentum}/5`, "info", 70, 52);
    } else if (playerDamage > 0) {
      state.momentum = Math.max(0, state.momentum - 2);
    }
    // Adaptive Ward: the Keeper learns your favourite striking element.
    for (const card of state.played) if (card.kind === "strike") state.elementUse[card.element] += 1;
    const favourite = ELEMENT_ORDER.reduce((a, b) => (state.elementUse[b] > state.elementUse[a] ? b : a));
    state.wardedElement = state.elementUse[favourite] >= 3 ? favourite : null;
    decayStatusesAfterRound(state.statuses);
    state.discard.push(...state.played);
    state.played = [];
    renderAll();

    setTimeout(() => {
      if (state.keeperLife <= 0) return endDuel(true);
      if (state.playerLife <= 0) return endDuel(false);
      state.round += 1;
      startRound();
    }, 850);
  }, 480);
}

// Current Gambit: spend 3 Momentum to double combo power this round,
// at the price of +3 power on the Keeper's next intent.
function activateGambit() {
  if (state.phase !== "play" || state.gambitActive) return;
  if (state.momentum < 3) {
    sfx.denied();
    announce(`Current Gambit needs 3 Momentum; you have ${state.momentum}. Land clean hits to build it.`);
    return;
  }
  state.momentum -= 3;
  state.gambitActive = true;
  state.gambitDebt = 3;
  state.gambits += 1;
  floater(ui.floaters, "≋ CURRENT GAMBIT — combos doubled!", "info", 50, 46);
  announce("Current Gambit! Combo bonuses double this round; the Keeper's next intent gains +3 power.");
  sfx.win();
  renderAll();
}

function shake() {
  ui.battlefield.classList.remove("shake");
  void ui.battlefield.offsetWidth;
  ui.battlefield.classList.add("shake");
}

// A duel ends one of three ways: draft (campaign Keepers remain, or the
// next Endless wave), campaign victory, or defeat with your progress.
function endDuel(won) {
  state.phase = "over";
  ui.endTurn.disabled = false;
  if (won) {
    state.score += state.playerLife * 10 + Math.max(0, 300 - state.round * 20);
    sfx.win();
  } else sfx.lose();

  const draftNext = won && state.campaign
    && (state.mode === "endless"
      || (state.mode === "campaign" && state.campaign.stage < KEEPERS.length - 1));
  if (draftNext) {
    state.campaign.wins += 1;
    if (state.mode === "endless") state.score += endlessWaveBonus(state.campaign.wave);
    const healCap = state.mode === "endless" ? ENDLESS_HEAL : CAMPAIGN_HEAL;
    const healed = Math.min(healCap, state.playerMaxLife - state.playerLife);
    state.playerLife += healed;
    showDraft(healed);
    renderAll();
    return;
  }
  if (state.campaign) {
    state.campaign.wins += won ? 1 : 0;
    state.campaign.finished = won;
    state.campaign.score = state.score;
  }
  showEndScreen(won);
  renderAll();
}

function showDraft(healed) {
  const campaign = state.campaign;
  const endless = state.mode === "endless";
  const defeated = state.keeper;
  const next = endless
    ? endlessKeeperForWave(campaign.wave + 1)
    : keeperForStage(campaign.stage + 1);
  state.draftChoices = rollDraftChoices(
    state.rng, campaign.relics, campaign.draftedCards, campaign.forged,
  );
  ui.draftKicker.textContent = endless
    ? `Victory — Wave ${campaign.wave} cleared`
    : `Victory — Keeper ${campaign.stage + 1} of 4 defeated`;
  ui.draftTitle.textContent = "Choose your reward";
  ui.draftText.innerHTML = `<strong>${defeated.name}</strong> bows to the currents. `
    + `You mend ${healed} life (${state.playerLife}/${state.playerMaxLife}). `
    + `Next: <strong>${next.name}, ${next.title}</strong> — “${next.intro}” `
    + `Draft 1 of 4: a rare/epic card for your deck, a relic, or a Forge upgrade (+2 power, permanent).`;
  ui.draftChoices.innerHTML = "";
  state.draftChoices.forEach((choice, index) => {
    const tile = el("div", `draft-choice draft-${choice.type}`);
    tile.setAttribute("role", "button");
    tile.tabIndex = 0;
    tile.dataset.choiceIndex = String(index);
    if (choice.type === "card") {
      tile.append(cardFace({ ...choice.card, uid: `draft-${choice.card.id}` }));
      tile.append(el("p", "draft-note", `◆ ${describeDraftChoice(choice)}`));
    } else if (choice.type === "forge") {
      tile.append(cardFace(forgedPreviewCard(choice, campaign.forged)));
      tile.append(el("p", "draft-note forge-note",
        `⚒ FORGE — ${choice.card.name} +${choice.level * 2} power, permanent`));
    } else {
      const relic = choice.relic;
      const tileInner = el("div", `relic-tile element-${relic.element}`,
        `<span class="relic-tile-icon">${relic.icon}</span>`
        + `<span class="relic-tile-name">${relic.name}</span>`
        + `<span class="relic-tile-kind">RELIC</span>`
        + `<span class="relic-tile-text">${relic.text}</span>`);
      tileInner.style.setProperty("--element", ELEMENTS[relic.element].color);
      tileInner.style.setProperty("--element-deep", ELEMENTS[relic.element].deep);
      tile.append(tileInner);
      tile.append(el("p", "draft-note", "✦ Relic — yours for the run"));
    }
    tile.append(el("span", "draft-key", String(index + 1)));
    tile.addEventListener("click", () => chooseDraft(index));
    ui.draftChoices.append(tile);
  });
  ui.draft.classList.remove("hidden");
  announce(`Victory over ${defeated.name}. Choose one of four rewards.`);
}

function chooseDraft(index) {
  if (ui.draft.classList.contains("hidden")) return;
  const choice = state.draftChoices[index];
  if (!choice) return;
  const campaign = state.campaign;
  if (choice.type === "card") {
    campaign.draftedCards.push(choice.card.id);
    announce(`${choice.card.name} joins your deck.`);
  } else if (choice.type === "forge") {
    campaign.forged[choice.card.id] = choice.level;
    announce(`The Forge reforges ${choice.card.name}: +${choice.level * 2} power, permanently.`);
  } else {
    campaign.relics.push(choice.relic.id);
    announce(`${choice.relic.name} is yours: ${choice.relic.text}`);
  }
  sfx.select();
  ui.draft.classList.add("hidden");
  if (state.mode === "endless") campaign.wave += 1;
  else campaign.stage += 1;
  const carry = carryFromState();
  const playerLife = state.playerLife;
  state = makeDuelState({
    mode: state.mode, difficulty: state.difficulty, seed: state.seed,
    campaign, playerLife, carry,
  });
  startRound();
}

function showEndScreen(won) {
  const campaign = state.campaign;
  const stars = !won ? "☆☆☆" : state.playerLife >= 20 ? "★★★" : state.playerLife >= 10 ? "★★☆" : "★☆☆";
  const card = ui.end.querySelector(".end-card");
  card.className = `title-card end-card ${won ? "victory" : "defeat"}`;
  if (state.mode === "campaign" && won) {
    ui.end.querySelector("#end-kicker").textContent = "Campaign complete — all four currents bow";
    $("end-title").textContent = "Campaign Victory!";
    $("end-text").textContent = `Vesskar, Mother Bramble, Kaelith and the Drowned Queen all bow to you. `
      + `You finish at ${state.playerLife} life with ${campaign.relics.length} relic${campaign.relics.length === 1 ? "" : "s"} `
      + `and ${campaign.draftedCards.length} drafted card${campaign.draftedCards.length === 1 ? "" : "s"} in your deck. The four currents are yours, duellist.`;
  } else if (state.mode === "endless") {
    const keeper = state.keeper;
    ui.end.querySelector("#end-kicker").textContent = endlessProgressLabel(campaign.wave);
    $("end-title").textContent = "The Tide Claims You";
    $("end-text").textContent = `You cleared ${campaign.wins} wave${campaign.wins === 1 ? "" : "s"} of Endless Tides `
      + `and fell on wave ${campaign.wave} to ${keeper.name}, ${keeper.title}, `
      + `with ${campaign.relics.length} relic${campaign.relics.length === 1 ? "" : "s"}, `
      + `${campaign.draftedCards.length} drafted card${campaign.draftedCards.length === 1 ? "" : "s"} `
      + `and ${forgedCardCount(campaign.forged)} forged card${forgedCardCount(campaign.forged) === 1 ? "" : "s"}. `
      + `The Keepers return stronger every wave — forge early, draft for the next current.`;
  } else if (state.mode === "campaign") {
    const keeper = state.keeper;
    ui.end.querySelector("#end-kicker").textContent = campaignProgressLabel(campaign.stage);
    $("end-title").textContent = "Defeat";
    $("end-text").textContent = `You fell to ${keeper.name}, ${keeper.title} — Keeper ${campaign.stage + 1} of 4, `
      + `after defeating ${campaign.wins} Keeper${campaign.wins === 1 ? "" : "s"}. `
      + `Read the intent, counter its element, draft for the next current — the campaign favours the prepared.`;
  } else {
    ui.end.querySelector("#end-kicker").textContent = won ? "The Keeper bows to the currents" : "The currents close over you";
    $("end-title").textContent = won ? "Victory!" : "Defeat";
    $("end-text").textContent = won
      ? `In ${state.round} rounds you read every intent and turned the four currents against their Keeper. The duel is yours, ${DIFFICULTIES[state.difficulty].name} and all.`
      : `The Keeper endures into round ${state.round}. Read its intent, counter its element, and pair your strikes for Harmony — the currents favour the patient.`;
  }
  $("end-stars").textContent = stars;
  ui.endRelics.innerHTML = "";
  if (campaign && (campaign.relics.length || campaign.draftedCards.length
    || forgedCardCount(campaign.forged))) {
    const row = el("div", "end-relic-row");
    for (const relic of ownedRelics()) {
      const chip = el("span", "relic-chip", `<span class="relic-icon">${relic.icon}</span> ${relic.name}`);
      chip.title = relic.text;
      chip.style.setProperty("--element", ELEMENTS[relic.element].color);
      row.append(chip);
    }
    for (const id of campaign.draftedCards) {
      const drafted = state.deck.concat(state.discard, state.hand).find((c) => c.id === id);
      row.append(el("span", "relic-chip drafted-chip", `◆ ${drafted ? drafted.name : id}`));
    }
    for (const [id, level] of Object.entries(campaign.forged)) {
      if (!level) continue;
      const forgedCard = state.deck.concat(state.discard, state.hand).find((c) => c.id === id);
      row.append(el("span", "relic-chip forged-chip",
        `⚒ ${forgedCard ? forgedCard.name : id} +${level * 2}`));
    }
    ui.endRelics.append(row);
  }
  $("end-stats").innerHTML = [
    ["Score", state.score],
    [state.mode === "campaign" ? "Keepers beaten"
      : state.mode === "endless" ? "Waves cleared" : "Rounds",
      state.mode === "campaign" ? `${campaign.wins} / 4`
        : state.mode === "endless" ? `${campaign.wins} (fell on ${campaign.wave})`
        : state.round],
    ["Damage dealt", state.damageDealt], ["Best strike", state.bestStrike],
    ["Harmonies", state.harmonies], ["Full Currents", state.fullCurrents],
    ["Current Gambits", state.gambits],
  ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
  $("again-button").textContent = state.mode === "campaign" ? "New campaign ↺"
    : state.mode === "endless" ? "Ride the tide again ↺" : "Duel again ↺";
  ui.end.classList.remove("hidden");
  announce(won ? "Victory!" : "Defeat.");
}

function announce(text) { ui.status.textContent = text; }

function advantageBadgeValue(card) {
  if (card.kind !== "strike") return 0;
  const base = advantageOf(card.element, state.intent.element);
  return base > 0 ? base + relicCounterBonus(ownedRelicIds()) : base;
}

function renderComboBanner() {
  const preview = strikePreview();
  const chips = [];
  if (preview.harmonyPairs) chips.push(`<span class="combo-chip harmony-chip">✦ HARMONY ×${preview.harmonyPairs} · +${preview.harmonyPairs * 2 * preview.comboScale} strike · +${preview.harmonyPairs * 2} shield</span>`);
  if (preview.fullCurrent) chips.push(`<span class="combo-chip full-chip">≋ FULL CURRENT · +${preview.fullCurrentValue * preview.comboScale} strike · +2 shield</span>`);
  if (preview.staticBonus) chips.push(`<span class="combo-chip static-chip">⚡ STATIC +${preview.staticBonus * preview.comboScale}</span>`);
  if (state.gambitActive) chips.push('<span class="combo-chip gambit-chip">≋ CURRENT GAMBIT · combo power ×2 · next intent +3</span>');
  if (state.wardedElement) chips.push(`<span class="combo-chip ward-chip">⛨ ADAPTIVE WARD · ${ELEMENTS[state.wardedElement].name} strikes −2</span>`);
  if (preview.counteringStrikes) chips.push(`<span class="combo-chip counter-chip">▲ COUNTER ×${preview.counteringStrikes}</span>`);
  if (chips.length) {
    ui.comboBanner.innerHTML = chips.join("");
    ui.comboBanner.classList.add("active");
  } else if (state.bannerText) {
    ui.comboBanner.innerHTML = `<span class="banner-intro">${state.bannerText}</span>`;
    ui.comboBanner.classList.remove("active");
  } else {
    ui.comboBanner.innerHTML = '<span class="banner-hint">Clean hits build Momentum for a Current Gambit (G) · Keepers ward your favourite element — rotate currents</span>';
    ui.comboBanner.classList.remove("active");
  }
}

function renderAll() {
  renderCampaignStrip(ui.campaignProgress, state.campaign, state.mode);
  renderRelicStrip(ui.relicStrip, ownedRelics());
  const keeper = state.keeper;
  ui.keeperName.textContent = keeper ? keeper.name : "The Keeper";
  ui.keeperTitle.textContent = keeper ? keeper.title : "of the Four Currents";
  const enraged = isEnraged(state.keeperLife, state.keeperMaxLife);
  ui.keeperFighter.classList.toggle("enraged", enraged);
  ui.keeperFighter.style.setProperty("--keeper-color",
    keeper ? ELEMENTS[keeper.element].color : "#c9a24d");
  ui.keeperFighter.className = `fighter keeper-element-${keeper ? keeper.element : "ember"}${enraged ? " enraged" : ""}`;
  renderLifeBar(ui.keeperLifeFill, ui.keeperLifeText, state.keeperLife, state.keeperMaxLife);
  renderLifeBar(ui.playerLifeFill, ui.playerLifeText, state.playerLife, state.playerMaxLife);
  renderStatusChips(ui.keeperStatus, statusChipsFor(state.statuses, "keeper"));
  renderStatusChips(ui.playerStatus, statusChipsFor(state.statuses, "player"));
  ui.taunt.textContent = `“${keeperTaunt(state.intent, state.keeperLife, state.keeperMaxLife, keeper)}”`;
  ui.keeperHand.innerHTML = "";
  for (let i = 0; i < 4; i++) ui.keeperHand.append(cardBack(keeper ? keeper.name.split(" ").pop() : "Keeper"));
  ui.intentSlot.innerHTML = "";
  ui.intentSlot.append(intentFace(state.intent));
  ui.intentBlurb.textContent = intentBlurb(state.intent);
  const keeperElement = keeper ? keeper.element : "ember";
  ui.cycleLine.innerHTML = ELEMENT_ORDER.map((id) =>
    `<span class="${id === state.intent.element ? "now" : ""}" style="color:${ELEMENTS[id].color}">${ELEMENTS[id].name}</span>`,
  ).join(" → ") + ` · next: ${ELEMENTS[nextElement(state.round, keeperElement)].name}`;
  ui.deckCount.textContent = state.deck.length;
  ui.discardCount.textContent = state.discard.length;
  ui.roundCount.textContent = state.round;
  ui.shield.textContent = state.shield;
  ui.score.textContent = state.score;
  ui.momentum.textContent = "◆".repeat(state.momentum) + "◇".repeat(Math.max(0, 3 - state.momentum));
  ui.gambit.disabled = state.phase !== "play" || state.momentum < 3 || state.gambitActive;
  ui.gambit.innerHTML = state.gambitActive
    ? "≋ Gambit active — combos doubled"
    : `≋ Current Gambit <small>G · ${state.momentum}/3 Momentum</small>`;
  renderEnergy(ui.energy, state.energy, Math.max(state.maxEnergy, state.energy));
  ui.versus.innerHTML = previewText();
  renderComboBanner();

  ui.playedRow.innerHTML = "";
  for (const card of state.played) {
    const node = cardFace(card, { advantage: advantageBadgeValue(card) });
    node.title = (card.effect || card.status) ? "Committed — its effect already happened" : "Click to take this card back";
    node.addEventListener("click", () => unplayCard(card.uid));
    ui.playedRow.append(node);
  }
  ui.hand.innerHTML = "";
  state.hand.forEach((card, i) => {
    const node = cardFace(card, { advantage: advantageBadgeValue(card) });
    if (card.cost > state.energy) node.classList.add("unaffordable");
    node.append(el("span", "key-hint", String(i + 1)));
    node.addEventListener("click", () => playCard(card.uid));
    ui.hand.append(node);
  });
}

function startGame(mode, difficulty, seed) {
  const campaign = mode === "duel" ? null : newCampaignState(seed);
  state = makeDuelState({
    mode, difficulty, seed, campaign,
    playerLife: PLAYER_LIFE, carry: freshCarry(),
  });
  ui.title.classList.add("hidden");
  ui.end.classList.add("hidden");
  ui.draft.classList.add("hidden");
  startRound();
}

function restartGame() {
  const seed = urlSeed !== null ? urlSeed : Date.now() % 1000000;
  startGame(state.mode, state.difficulty, seed);
}

function bindControls() {
  for (const button of document.querySelectorAll(".difficulty")) {
    button.addEventListener("click", () => {
      selectedDifficulty = button.dataset.difficulty;
      document.querySelectorAll(".difficulty").forEach((b) => b.classList.toggle("selected", b === button));
      sfx.select();
    });
  }
  for (const button of document.querySelectorAll(".mode")) {
    button.addEventListener("click", () => {
      selectedMode = button.dataset.mode;
      document.querySelectorAll(".mode").forEach((b) => b.classList.toggle("selected", b === button));
      $("start-button").textContent = selectedMode === "campaign" ? "Begin the campaign ⚔"
        : selectedMode === "endless" ? "Enter Endless Tides ∞" : "Begin the duel ⚔";
      sfx.select();
    });
  }
  const startSeed = () => (urlSeed !== null ? urlSeed : Date.now() % 1000000);
  $("start-button").addEventListener("click", () => startGame(selectedMode, selectedDifficulty, startSeed()));
  $("again-button").addEventListener("click", restartGame);
  $("restart-button").addEventListener("click", restartGame);
  ui.endTurn.addEventListener("click", resolveTurn);
  ui.gambit.addEventListener("click", activateGambit);
  $("help-button").addEventListener("click", () => ui.help.classList.remove("hidden"));
  $("help-close").addEventListener("click", () => ui.help.classList.add("hidden"));
  $("mute-button").addEventListener("click", (event) => {
    event.currentTarget.textContent = toggleMute() ? "♪ Sound off" : "♪ Sound on";
  });
  document.addEventListener("keydown", (event) => {
    const draftOpen = !ui.draft.classList.contains("hidden");
    if (draftOpen && event.key >= "1" && event.key <= "4") {
      chooseDraft(Number(event.key) - 1);
    } else if (event.key >= "1" && event.key <= "7") {
      const card = state.hand[Number(event.key) - 1];
      if (card && state.phase === "play") playCard(card.uid);
    } else if (event.key === "Enter" || event.key === " ") {
      if (!ui.title.classList.contains("hidden")) startGame(selectedMode, selectedDifficulty, startSeed());
      else if (state.phase === "play" && !draftOpen) { event.preventDefault(); resolveTurn(); }
    } else if (event.key.toLowerCase() === "g") {
      activateGambit();
    } else if (event.key.toLowerCase() === "h") {
      ui.help.classList.toggle("hidden");
    } else if (event.key.toLowerCase() === "m") {
      $("mute-button").click();
    } else if (event.key.toLowerCase() === "r" && state.phase === "over" && !draftOpen) {
      restartGame();
    }
  });
}

startBackdrop($("backdrop"));
bindControls();
// A living table behind the title: campaign stage 1, seeded for replays.
{
  const seed = urlSeed !== null ? urlSeed : 7;
  state = makeDuelState({
    mode: "campaign", difficulty: "standard", seed,
    campaign: newCampaignState(seed), playerLife: PLAYER_LIFE, carry: freshCarry(),
  });
  state.intent = chooseIntent({
    round: 1, keeperLife: state.keeperLife, keeperMaxLife: state.keeperMaxLife,
    lastStrike: 0, surgeBonus: 0, difficulty: "standard", keeper: state.keeper,
  }, state.rng);
  state.energy = 3;
  state.maxEnergy = 3;
  drawCards(HAND_TARGET);
  renderAll();
}
