// Ember & Tide — game flow: duel state, playing cards, resolving the strike
// against the Keeper's face-up intent, keyboard and mouse input, and the
// deterministic scenes used for screenshots (?shot=title|table|victory|defeat).

import { ELEMENTS, ELEMENT_ORDER, advantageOf, buildDeck, makeRng, shuffle } from "./cards.js";
import { DIFFICULTIES, chooseIntent, intentBlurb, keeperTaunt, nextElement } from "./keeper-ai.js";
import { cardBack, cardFace, el, floater, intentFace, renderEnergy, renderLifeBar, startBackdrop } from "./render.js";
import { sfx, toggleMute } from "./audio.js";

const PLAYER_LIFE = 32;
const HAND_TARGET = 5;
const HAND_MAX = 7;

const $ = (id) => document.getElementById(id);
const ui = {
  keeperLifeFill: $("keeper-life-fill"), keeperLifeText: $("keeper-life-text"),
  playerLifeFill: $("player-life-fill"), playerLifeText: $("player-life-text"),
  taunt: $("keeper-taunt"), keeperHand: $("keeper-hand"),
  intentSlot: $("intent-slot"), intentBlurb: $("intent-blurb"), cycleLine: $("cycle-line"),
  deckCount: $("deck-count"), discardCount: $("discard-count"), roundCount: $("round-count"),
  playedRow: $("played-row"), versus: $("versus-text"), battlefield: $("battlefield"),
  hand: $("hand"), energy: $("energy"), shield: $("player-shield"), score: $("score"),
  endTurn: $("end-turn"), floaters: $("floaters"), status: $("status"),
  title: $("title-screen"), help: $("help-screen"), end: $("end-screen"),
};

let state = null;

function newDuel(difficulty, seed) {
  const rng = makeRng(seed);
  const keeperMaxLife = DIFFICULTIES[difficulty].keeperLife;
  return {
    difficulty, rng, seed,
    round: 1, phase: "title",
    playerLife: PLAYER_LIFE, playerMaxLife: PLAYER_LIFE, shield: 0,
    keeperLife: keeperMaxLife, keeperMaxLife,
    deck: buildDeck(rng), discard: [], hand: [], played: [],
    energy: 3, maxEnergy: 3, intent: null, surgeBonus: 0, weakened: 0,
    lastStrike: 0, score: 0, damageDealt: 0, bestStrike: 0, harmonies: 0, fullCurrents: 0,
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

function startRound() {
  state.maxEnergy = Math.min(3 + Math.floor((state.round - 1) / 2), 6);
  state.energy = state.maxEnergy;
  state.shield = 0;
  state.played = [];
  state.weakened = 0;
  drawCards(HAND_TARGET - state.hand.length);
  state.intent = chooseIntent({
    round: state.round, keeperLife: state.keeperLife, keeperMaxLife: state.keeperMaxLife,
    lastStrike: state.lastStrike, surgeBonus: state.surgeBonus, difficulty: state.difficulty,
  }, state.rng);
  state.surgeBonus = 0;
  state.phase = "play";
  sfx.deal();
  renderAll();
  announce(`Round ${state.round}. The Keeper intends ${state.intent.name}, ${state.intent.kind} ${state.intent.power}.`);
}

function effectiveIntentPower() {
  return Math.max(0, state.intent.power - state.weakened);
}

// The live maths behind the versus banner: strike total with element counters,
// Harmony pairs, pierce and the Full Current combo, against the visible intent.
// Harmony rewards doubling down on one element; Full Current rewards the
// opposite plan — strikes from at least three different currents in one turn
// resonate for +3 strike and, on resolution, +2 shield. Holding both plans
// in one hand is the duel's central decision.
function strikePreview() {
  const strikes = state.played.filter((c) => c.kind === "strike");
  let total = 0;
  for (const card of strikes) {
    total += Math.max(0, card.power + advantageOf(card.element, state.intent.element));
    if (card.effect === "pierce" && state.intent.kind === "guard") total += 3;
  }
  let harmonyPairs = 0;
  for (const element of ELEMENT_ORDER) {
    harmonyPairs += Math.floor(strikes.filter((c) => c.element === element).length / 2);
  }
  total += harmonyPairs * 2;
  const currentsPlayed = new Set(strikes.map((c) => c.element)).size;
  const fullCurrent = currentsPlayed >= 3;
  if (fullCurrent) total += 3;
  return { total, harmonyPairs, fullCurrent, currentsPlayed };
}

function comboText({ harmonyPairs, fullCurrent }) {
  const parts = [];
  if (harmonyPairs) parts.push(`Harmony +${harmonyPairs * 2}`);
  if (fullCurrent) parts.push("Full Current +3");
  return parts.length ? ` · ${parts.join(" · ")}` : "";
}

function previewText() {
  const preview = strikePreview();
  const { total } = preview;
  const intent = state.intent;
  const power = effectiveIntentPower();
  const harmony = comboText(preview);
  if (intent.kind === "attack") {
    const diff = total - power;
    if (diff > 0) return `Strike <b>${total}</b> vs Keeper <b>${power}</b>${harmony} → <span class="good">Keeper takes ${diff}</span>`;
    if (diff < 0) {
      const through = Math.max(0, -diff - state.shield);
      return `Strike <b>${total}</b> vs Keeper <b>${power}</b>${harmony} → <span class="bad">you take ${through}</span>${state.shield ? ` (shield ${state.shield})` : ""}`;
    }
    return `Strike <b>${total}</b> vs Keeper <b>${power}</b>${harmony} → <span class="even">blades clash, nobody bleeds</span>`;
  }
  if (intent.kind === "guard") {
    const through = Math.max(0, total - power);
    return `Strike <b>${total}</b> vs shield <b>${power}</b>${harmony} → ${through ? `<span class="good">Keeper takes ${through}</span>` : '<span class="even">fully blocked</span>'}`;
  }
  if (intent.kind === "mend") {
    return `Strike <b>${total}</b>${harmony} lands in full → <span class="good">Keeper takes ${total}</span>, then mends ${power}`;
  }
  return `No incoming strike${harmony} → <span class="good">Keeper takes ${total}</span>, but its next blow gains +4`;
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
  renderAll();
}

function unplayCard(uid) {
  if (state.phase !== "play") return;
  const index = state.played.findIndex((c) => c.uid === uid);
  if (index === -1) return;
  const card = state.played[index];
  if (card.effect) {
    // Its effect already happened (draw, mend, surge…); taking it back would
    // duplicate the effect, so effect cards stay committed once played.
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
  switch (card.effect) {
    case "draw1": drawCards(1); break;
    case "draw2": drawCards(2); floater(ui.floaters, "Draw 2", "info", 50, 66); break;
    case "mend2": mendPlayer(2); break;
    case "mend3": mendPlayer(3); break;
    case "mend4": mendPlayer(4); break;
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
  const { total, harmonyPairs, fullCurrent } = strikePreview();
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
    state.discard.push(...state.played);
    state.played = [];
    renderAll();

    setTimeout(() => {
      ui.endTurn.disabled = false;
      if (state.keeperLife <= 0) return endDuel(true);
      if (state.playerLife <= 0) return endDuel(false);
      state.round += 1;
      startRound();
    }, 850);
  }, 480);
}

function shake() {
  ui.battlefield.classList.remove("shake");
  void ui.battlefield.offsetWidth;
  ui.battlefield.classList.add("shake");
}

function endDuel(won) {
  state.phase = "over";
  if (won) {
    state.score += state.playerLife * 15 + Math.max(0, 400 - state.round * 25);
    sfx.win();
  } else sfx.lose();
  const stars = !won ? "☆☆☆" : state.playerLife >= 20 ? "★★★" : state.playerLife >= 10 ? "★★☆" : "★☆☆";
  const card = ui.end.querySelector(".end-card");
  card.className = `title-card end-card ${won ? "victory" : "defeat"}`;
  $("end-kicker").textContent = won ? "The Keeper bows to the currents" : "The currents close over you";
  $("end-title").textContent = won ? "Victory!" : "Defeat";
  $("end-stars").textContent = stars;
  $("end-text").textContent = won
    ? `In ${state.round} rounds you read every intent and turned the four currents against their Keeper. The duel is yours, ${DIFFICULTIES[state.difficulty].name} and all.`
    : `The Keeper endures into round ${state.round}. Read its intent, counter its element, and pair your strikes for Harmony — the currents favour the patient.`;
  $("end-stats").innerHTML = [
    ["Score", state.score], ["Rounds", state.round],
    ["Damage dealt", state.damageDealt], ["Best strike", state.bestStrike],
  ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
  ui.end.classList.remove("hidden");
  announce(won ? "Victory! The Keeper is defeated." : "Defeat. The Keeper endures.");
  renderAll();
}

function announce(text) { ui.status.textContent = text; }

function renderAll() {
  renderLifeBar(ui.keeperLifeFill, ui.keeperLifeText, state.keeperLife, state.keeperMaxLife);
  renderLifeBar(ui.playerLifeFill, ui.playerLifeText, state.playerLife, state.playerMaxLife);
  ui.taunt.textContent = `“${keeperTaunt(state.intent, state.keeperLife, state.keeperMaxLife)}”`;
  ui.keeperHand.innerHTML = "";
  for (let i = 0; i < 5; i++) ui.keeperHand.append(cardBack());
  ui.intentSlot.innerHTML = "";
  ui.intentSlot.append(intentFace(state.intent));
  ui.intentBlurb.textContent = intentBlurb(state.intent);
  ui.cycleLine.innerHTML = ELEMENT_ORDER.map((id) =>
    `<span class="${id === state.intent.element ? "now" : ""}" style="color:${ELEMENTS[id].color}">${ELEMENTS[id].name}</span>`,
  ).join(" → ") + ` · next: ${ELEMENTS[nextElement(state.round)].name}`;
  ui.deckCount.textContent = state.deck.length;
  ui.discardCount.textContent = state.discard.length;
  ui.roundCount.textContent = state.round;
  ui.shield.textContent = state.shield;
  ui.score.textContent = state.score;
  renderEnergy(ui.energy, state.energy, state.maxEnergy);
  ui.versus.innerHTML = previewText();

  ui.playedRow.innerHTML = "";
  for (const card of state.played) {
    const node = cardFace(card, { advantage: card.kind === "strike" ? advantageOf(card.element, state.intent.element) : 0 });
    node.title = card.effect ? "Committed — its effect already happened" : "Click to take this card back";
    node.addEventListener("click", () => unplayCard(card.uid));
    ui.playedRow.append(node);
  }
  ui.hand.innerHTML = "";
  state.hand.forEach((card, i) => {
    const node = cardFace(card, { advantage: card.kind === "strike" ? advantageOf(card.element, state.intent.element) : 0 });
    if (card.cost > state.energy) node.classList.add("unaffordable");
    node.append(el("span", "key-hint", String(i + 1)));
    node.addEventListener("click", () => playCard(card.uid));
    ui.hand.append(node);
  });
}

function startDuel(difficulty, seed) {
  state = newDuel(difficulty, seed);
  ui.title.classList.add("hidden");
  ui.end.classList.add("hidden");
  startRound();
}

// Deterministic scenes for screenshots: the same states real play reaches,
// arranged so each shot shows one face of the game at its clearest.
function shotScene(name) {
  startDuel("standard", 7);
  if (name === "title") {
    ui.title.classList.remove("hidden");
    return;
  }
  // A mid-duel table: round 7, wounds on both sides, and a four-card combo
  // already played — a Grove Harmony pair plus Storm and Ember strikes for
  // Full Current — against the Keeper's face-up Tide attack.
  state.round = 7;
  state.keeperLife = 21;
  state.playerLife = 24;
  state.score = 340;
  state.damageDealt = 15;
  state.intent = { kind: "attack", element: "tide", power: 8, name: "Crushing Wave", surgeBonus: 0 };
  const pick = (id) => state.deck.find((c) => c.id === id) || state.hand.find((c) => c.id === id);
  state.played = [pick("thorn-volley"), pick("briar-fist"), pick("static-sprite"), pick("cinder-imp")].filter(Boolean);
  state.shield = 4;
  state.energy = 1;
  state.maxEnergy = 6;
  const wanted = ["magma-maw", "sky-harpoon", "seed-drift", "still-water", "ash-lance"];
  state.hand = wanted.map(pick).filter(Boolean);
  if (name === "victory" || name === "defeat") {
    const won = name === "victory";
    state.round = won ? 9 : 11;
    state.keeperLife = won ? 0 : 14;
    state.playerLife = won ? 18 : 0;
    state.damageDealt = 36;
    state.bestStrike = 13;
    state.score = won ? 820 : 410;
    renderAll();
    endDuel(won);
    return;
  }
  renderAll();
}

function bindControls() {
  let difficulty = "standard";
  for (const button of document.querySelectorAll(".difficulty")) {
    button.addEventListener("click", () => {
      difficulty = button.dataset.difficulty;
      document.querySelectorAll(".difficulty").forEach((b) => b.classList.toggle("selected", b === button));
      sfx.select();
    });
  }
  $("start-button").addEventListener("click", () => startDuel(difficulty, Date.now() % 100000));
  $("again-button").addEventListener("click", () => startDuel(state.difficulty, Date.now() % 100000));
  $("restart-button").addEventListener("click", () => startDuel(state.difficulty, Date.now() % 100000));
  ui.endTurn.addEventListener("click", resolveTurn);
  $("help-button").addEventListener("click", () => ui.help.classList.remove("hidden"));
  $("help-close").addEventListener("click", () => ui.help.classList.add("hidden"));
  $("mute-button").addEventListener("click", (event) => {
    event.currentTarget.textContent = toggleMute() ? "♪ Sound off" : "♪ Sound on";
  });
  document.addEventListener("keydown", (event) => {
    if (event.key >= "1" && event.key <= "7") {
      const card = state.hand[Number(event.key) - 1];
      if (card && state.phase === "play") playCard(card.uid);
    } else if (event.key === "Enter" || event.key === " ") {
      if (!ui.title.classList.contains("hidden")) startDuel(difficulty, Date.now() % 100000);
      else if (state.phase === "play") { event.preventDefault(); resolveTurn(); }
    } else if (event.key.toLowerCase() === "h") {
      ui.help.classList.toggle("hidden");
    } else if (event.key.toLowerCase() === "m") {
      $("mute-button").click();
    } else if (event.key.toLowerCase() === "r" && state.phase === "over") {
      startDuel(state.difficulty, Date.now() % 100000);
    }
  });
}

startBackdrop($("backdrop"));
bindControls();
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) shotScene(shot);
else {
  state = newDuel("standard", Number(params.get("seed")) || 7);
  state.intent = chooseIntent({
    round: 1, keeperLife: state.keeperLife, keeperMaxLife: state.keeperMaxLife,
    lastStrike: 0, surgeBonus: 0, difficulty: "standard",
  }, state.rng);
  drawCards(HAND_TARGET);
  renderAll();
}
