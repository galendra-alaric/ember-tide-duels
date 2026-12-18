// DOM rendering for Ember & Tide: card faces with rarity gems and status
// keywords, the campaign sigil strip, relic chips, status chips, life bars,
// energy orbs, floating combat numbers and the ember-and-spray backdrop.

import { ELEMENTS, RARITIES, SIGILS } from "./cards.js";
import { STATUS_DEFS } from "./effects.js";
import { KEEPERS } from "./campaign.js";

export function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

// Procedural card art: every card gets its own little painted scene — a
// gradient sky in its current's colours, element terrain (flames, canopy,
// storm peaks, waves) and a creature silhouette whose horns, wings or fins
// vary by card, so the 40-card pool reads as illustrated at thumbnail size.
function hashCode(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash;
}

const TERRAIN = {
  ember: '<path d="M0 64 L14 40 L24 56 L38 34 L50 54 L64 38 L78 56 L92 36 L104 54 L120 42 L120 64 Z" fill="rgba(60,14,4,.55)"/><path d="M8 64 L26 46 L40 60 L58 44 L74 60 L92 46 L108 60 L120 50 L120 64 Z" fill="rgba(30,6,2,.65)"/>',
  grove: '<circle cx="16" cy="52" r="16" fill="rgba(10,50,20,.55)"/><circle cx="46" cy="58" r="20" fill="rgba(8,42,16,.6)"/><circle cx="82" cy="54" r="17" fill="rgba(10,50,20,.55)"/><circle cx="112" cy="60" r="15" fill="rgba(8,42,16,.65)"/><path d="M0 64 L120 64 L120 58 Q60 48 0 58 Z" fill="rgba(6,34,12,.7)"/>',
  storm: '<path d="M0 64 L30 30 L48 52 L72 24 L94 50 L120 34 L120 64 Z" fill="rgba(70,48,4,.5)"/><path d="M0 64 L24 44 L52 60 L84 40 L120 56 L120 64 Z" fill="rgba(40,26,2,.65)"/>',
  tide: '<path d="M0 48 Q15 40 30 48 T60 48 T90 48 T120 48 L120 64 L0 64 Z" fill="rgba(8,44,80,.55)"/><path d="M0 56 Q15 49 30 56 T60 56 T90 56 T120 56 L120 64 L0 64 Z" fill="rgba(4,28,54,.7)"/>',
};

function creatureArt(card, element) {
  const variant = hashCode(card.id) % 4;
  const ink = "rgba(12,16,26,.88)";
  const glow = element.color;
  if (card.kind === "guard") {
    return `<path d="M60 10 L84 18 L84 36 Q84 54 60 62 Q36 54 36 36 L36 18 Z" fill="${ink}" stroke="${glow}" stroke-width="2.5"/>`
      + `<path d="M60 18 L76 23 L76 36 Q76 48 60 54 Q44 48 44 36 L44 23 Z" fill="none" stroke="${glow}" stroke-width="1.6" opacity=".8"/>`
      + `<circle cx="60" cy="34" r="5" fill="${glow}"/>`;
  }
  if (card.kind === "trick") {
    return `<circle cx="60" cy="34" r="17" fill="none" stroke="${glow}" stroke-width="2.5"/>`
      + `<circle cx="60" cy="34" r="10" fill="${ink}" stroke="${glow}" stroke-width="1.6"/>`
      + `<circle cx="60" cy="34" r="4" fill="${glow}"/>`
      + `<path d="M30 20 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="${glow}"/>`
      + `<path d="M92 40 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" fill="${glow}" opacity=".85"/>`;
  }
  const extras = [
    // horned beast
    `<path d="M48 22 Q40 8 30 8 Q40 16 42 26 Z" fill="${ink}"/><path d="M72 22 Q80 8 90 8 Q80 16 78 26 Z" fill="${ink}"/>`,
    // winged
    `<path d="M44 34 Q20 18 8 26 Q24 30 26 42 Q36 38 44 42 Z" fill="${ink}"/><path d="M76 34 Q100 18 112 26 Q96 30 94 42 Q84 38 76 42 Z" fill="${ink}"/>`,
    // finned / crested
    `<path d="M60 8 L68 24 L52 24 Z" fill="${ink}"/><path d="M40 40 Q24 40 18 52 Q32 54 42 48 Z" fill="${ink}"/><path d="M80 40 Q96 40 102 52 Q88 54 78 48 Z" fill="${ink}"/>`,
    // antlered
    `<path d="M50 20 Q42 6 34 4 M46 12 L38 10 M72 20 Q80 6 88 4 M76 12 L84 10" stroke="${ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
  ][variant];
  return extras
    + `<ellipse cx="60" cy="46" rx="21" ry="15" fill="${ink}"/>`
    + `<circle cx="60" cy="30" r="13" fill="${ink}"/>`
    + `<circle cx="55" cy="29" r="2.4" fill="${glow}"/><circle cx="65" cy="29" r="2.4" fill="${glow}"/>`
    + `<path d="M54 38 Q60 42 66 38" stroke="${glow}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
}

export function cardArt(card) {
  const element = ELEMENTS[card.element];
  const gid = `art-${card.id}`;
  return `<svg viewBox="0 0 120 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
    + `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${element.color}"/><stop offset="1" stop-color="${element.deep}"/>`
    + `</linearGradient></defs>`
    + `<rect width="120" height="64" fill="url(#${gid})"/>`
    + `<circle cx="${18 + (hashCode(card.id) % 80)}" cy="14" r="7" fill="rgba(255,246,220,.85)"/>`
    + TERRAIN[card.element]
    + creatureArt(card, element)
    + `</svg>`;
}

export function cardFace(card, options = {}) {
  const element = ELEMENTS[card.element];
  const rarity = RARITIES[card.rarity || "common"];
  const node = el("button", `card kind-${card.kind} element-${card.element} rarity-${rarity.id}`);
  node.type = "button";
  node.style.setProperty("--element", element.color);
  node.style.setProperty("--element-deep", element.deep);
  node.style.setProperty("--rarity", rarity.color);
  node.dataset.uid = card.uid || card.id;
  node.dataset.cardId = card.id;
  const pips = "◆".repeat(card.cost) || "◇";
  const powerLabel = card.kind === "guard" ? "SHIELD" : card.kind === "strike" ? "POWER" : "TRICK";
  const advantage = options.advantage || 0;
  const advBadge = advantage > 0
    ? `<span class="adv-badge good">▲ +${advantage} counter</span>`
    : advantage < 0
      ? '<span class="adv-badge bad">▼ −1 resisted</span>'
      : "";
  const statusDef = card.status ? STATUS_DEFS[card.status.type] : null;
  const statusChip = statusDef
    ? `<span class="card-status status-${statusDef.id}" title="${statusDef.blurb}">${statusDef.icon} ${statusDef.name.toUpperCase()} ${card.status.stacks}</span>`
    : "";
  const forgeBadge = card.forged
    ? `<span class="forge-badge" title="Forged upgrade: +${card.forged * 2} power">⚒ FORGED +${card.forged * 2}</span>`
    : "";
  node.innerHTML = `
    <span class="card-cost" title="Energy cost ${card.cost}">${pips}<small>${card.cost}</small></span>
    <span class="rarity-gem" title="${rarity.name}">${rarity.gem}</span>
    <span class="card-art">${cardArt(card)}<span class="card-art-sigil">${SIGILS[card.element]}</span></span>
    <span class="card-name">${card.name}</span>
    <span class="card-element">${element.name} · ${rarity.name}</span>
    <span class="card-power"><strong>${card.kind === "trick" ? "✦" : card.power}</strong><small>${powerLabel}</small></span>
    ${statusChip}
    ${forgeBadge}
    <span class="card-text">${card.text}</span>
    ${advBadge}`;
  node.setAttribute("aria-label",
    `${card.name}${card.forged ? `, forged +${card.forged * 2}` : ""}, ${rarity.name} ${element.name} ${card.kind}, cost ${card.cost}, power ${card.power}. ${card.text}`);
  return node;
}

export function cardBack(label = "Keeper") {
  const node = el("div", "card-back", `<span class="back-sigil">✦</span>`);
  node.title = `${label}'s hand`;
  return node;
}

export function intentFace(intent) {
  const element = ELEMENTS[intent.element];
  const icons = { attack: "⚔", guard: "⛨", mend: "✚", surge: "≋" };
  const node = el("div", `intent-card kind-${intent.kind}${intent.enraged ? " enraged" : ""}`);
  node.style.setProperty("--element", element.color);
  node.style.setProperty("--element-deep", element.deep);
  node.innerHTML = `
    <span class="intent-kind">${icons[intent.kind]} ${intent.kind.toUpperCase()}</span>
    ${intent.enraged ? '<span class="enraged-label">⚠ ENRAGED · SECOND CURRENT</span>' : ""}
    <span class="intent-sigil">${SIGILS[intent.element]}</span>
    <span class="intent-name">${intent.name}</span>
    <span class="intent-power"><strong>${intent.kind === "surge" ? "+4" : intent.power}</strong>
    <small>${intent.kind === "attack" ? "STRIKE" : intent.kind === "guard" ? "SHIELD" : intent.kind === "mend" ? "MEND" : "NEXT BLOW"}</small></span>
    <span class="intent-element">${element.name} current</span>`;
  return node;
}

// The campaign strip: four Keeper sigils, defeated ones lit gold, the
// current one pulsing, the rest dimmed — progress readable at a glance.
export function renderCampaignStrip(node, campaign, mode) {
  node.innerHTML = "";
  if (mode === "duel" || !campaign) {
    node.append(el("span", "strip-label", "⚔ Single duel"));
    node.append(el("span", "strip-note", "44-card pool · Burn / Root / Static / Soak"));
    return;
  }
  const endless = mode === "endless";
  const currentStage = endless ? (campaign.wave - 1) % KEEPERS.length : campaign.stage;
  node.append(el("span", "strip-label", endless
    ? `∞ Endless Tides · Wave ${campaign.wave}`
    : `Campaign · Keeper ${Math.min(campaign.stage + 1, 4)}/4`));
  const sigils = el("span", "campaign-sigils");
  KEEPERS.forEach((keeper, index) => {
    const stateClass = campaign.finished || (!endless && index < campaign.stage)
      ? "defeated"
      : index === currentStage ? "current" : "waiting";
    const chip = el("span", `keeper-sigil element-${keeper.element} ${stateClass}`,
      `<span class="keeper-sigil-icon">${SIGILS[keeper.element]}</span><span class="keeper-sigil-name">${keeper.shortName || keeper.name}</span>${stateClass === "defeated" ? '<span class="keeper-sigil-check">✓</span>' : ""}`);
    chip.title = `${keeper.name}, ${keeper.title}${stateClass === "defeated" ? " — defeated" : stateClass === "current" ? " — current duel" : ""}`;
    chip.style.setProperty("--element", ELEMENTS[keeper.element].color);
    sigils.append(chip);
    if (index < KEEPERS.length - 1) sigils.append(el("span", "sigil-arrow", "→"));
  });
  node.append(sigils);
}

export function renderRelicStrip(node, ownedRelics) {
  node.innerHTML = "";
  if (!ownedRelics.length) {
    node.append(el("span", "relic-empty", "Relics: none yet — win, then draft 1 of 4"));
    return;
  }
  node.append(el("span", "relic-label", "Relics"));
  for (const relic of ownedRelics) {
    const chip = el("span", `relic-chip element-${relic.element}`,
      `<span class="relic-icon">${relic.icon}</span> ${relic.shortName || relic.name}`);
    chip.title = `${relic.name}: ${relic.text}`;
    chip.style.setProperty("--element", ELEMENTS[relic.element].color);
    node.append(chip);
  }
}

export function renderStatusChips(node, chips) {
  node.innerHTML = "";
  for (const chip of chips) {
    const node2 = el("span", `status-chip status-${chip.type}`, chip.label);
    node2.title = chip.title;
    node2.style.setProperty("--status", chip.color);
    node.append(node2);
  }
}

export function renderLifeBar(fillNode, textNode, life, maxLife) {
  const pct = Math.max(0, Math.min(100, (life / maxLife) * 100));
  fillNode.style.width = `${pct}%`;
  fillNode.classList.toggle("low", pct <= 30);
  textNode.textContent = `${Math.max(0, life)} / ${maxLife}`;
}

export function renderEnergy(node, energy, maxEnergy) {
  node.innerHTML = "";
  for (let i = 0; i < maxEnergy; i++) {
    node.append(el("span", `orb${i < energy ? " lit" : ""}`, "◆"));
  }
  node.append(el("span", "energy-text", `${energy} energy`));
}

export function floater(layer, text, className, xPct, yPct) {
  const node = el("div", `floater ${className}`, text);
  node.style.left = `${xPct}%`;
  node.style.top = `${yPct}%`;
  layer.append(node);
  setTimeout(() => node.remove(), 1500);
}

// Slow drifting motes: embers rising on one side, spray sinking on the other.
export function startBackdrop(canvas) {
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  const motes = Array.from({ length: 70 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 1 + Math.random() * 2.6,
    speed: 0.008 + Math.random() * 0.02,
    drift: (Math.random() - 0.5) * 0.01,
    ember: i % 2 === 0,
    phase: Math.random() * Math.PI * 2,
  }));
  function resize() {
    width = canvas.width = canvas.clientWidth;
    height = canvas.height = canvas.clientHeight;
  }
  resize();
  window.addEventListener("resize", resize);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last) / 1000;
    last = now;
    ctx.clearRect(0, 0, width, height);
    for (const mote of motes) {
      mote.y += (mote.ember ? -mote.speed : mote.speed) * dt * 3;
      mote.x += Math.sin(now / 1600 + mote.phase) * mote.drift * dt * 3;
      if (mote.y < -0.02) mote.y = 1.02;
      if (mote.y > 1.02) mote.y = -0.02;
      const glow = 0.35 + 0.3 * Math.sin(now / 700 + mote.phase);
      ctx.beginPath();
      ctx.arc(mote.x * width, mote.y * height, mote.r, 0, Math.PI * 2);
      ctx.fillStyle = mote.ember ? `rgba(255,150,70,${glow})` : `rgba(110,200,255,${glow})`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
