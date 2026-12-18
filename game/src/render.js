// DOM rendering for Ember & Tide: card faces, life bars, energy orbs,
// floating combat numbers and the drifting ember-and-spray backdrop.

import { ELEMENTS, SIGILS } from "./cards.js";

export function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function cardFace(card, options = {}) {
  const element = ELEMENTS[card.element];
  const node = el("button", `card kind-${card.kind} element-${card.element}`);
  node.type = "button";
  node.style.setProperty("--element", element.color);
  node.style.setProperty("--element-deep", element.deep);
  node.dataset.uid = card.uid;
  const pips = "◆".repeat(card.cost) || "◇";
  const powerLabel = card.kind === "guard" ? "SHIELD" : card.kind === "strike" ? "POWER" : "TRICK";
  const advantage = options.advantage || 0;
  const advBadge = advantage > 0
    ? '<span class="adv-badge good">▲ +2 counter</span>'
    : advantage < 0
      ? '<span class="adv-badge bad">▼ −1 resisted</span>'
      : "";
  node.innerHTML = `
    <span class="card-cost" title="Energy cost ${card.cost}">${pips}<small>${card.cost}</small></span>
    <span class="card-sigil">${SIGILS[card.element]}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-element">${element.name} · ${card.kind}</span>
    <span class="card-power"><strong>${card.kind === "trick" ? "✦" : card.power}</strong><small>${powerLabel}</small></span>
    <span class="card-text">${card.text}</span>
    ${advBadge}`;
  node.setAttribute("aria-label", `${card.name}, ${element.name} ${card.kind}, cost ${card.cost}, power ${card.power}. ${card.text}`);
  return node;
}

export function cardBack(label = "Keeper") {
  const node = el("div", "card-back", `<span class="back-sigil">✦</span><small>${label}</small>`);
  return node;
}

export function intentFace(intent) {
  const element = ELEMENTS[intent.element];
  const icons = { attack: "⚔", guard: "⛨", mend: "✚", surge: "≋" };
  const node = el("div", `intent-card kind-${intent.kind}`);
  node.style.setProperty("--element", element.color);
  node.style.setProperty("--element-deep", element.deep);
  node.innerHTML = `
    <span class="intent-kind">${icons[intent.kind]} ${intent.kind.toUpperCase()}</span>
    <span class="intent-sigil">${SIGILS[intent.element]}</span>
    <span class="intent-name">${intent.name}</span>
    <span class="intent-power"><strong>${intent.kind === "surge" ? "+4" : intent.power}</strong>
    <small>${intent.kind === "attack" ? "STRIKE" : intent.kind === "guard" ? "SHIELD" : intent.kind === "mend" ? "MEND" : "NEXT BLOW"}</small></span>
    <span class="intent-element">${element.name} current</span>`;
  return node;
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
