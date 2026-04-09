/**
 * Paper Doll Inventory — module.js
 * Hooks into both the default dnd5e ActorSheet5eCharacter and Tidy5e,
 * injecting a toggleable "Paper Doll" inventory tab.
 */

import { PaperDollApp } from "./paper-doll.js";

const MODULE_ID = "paper-doll-inventory";

/* ─────────────────────────────────────────────
   INIT — register settings
───────────────────────────────────────────── */
Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initializing Paper Doll Inventory`);

  // Per-actor flag key: "paperDollEnabled"
  game.settings.register(MODULE_ID, "defaultEnabled", {
    name: "Enable Paper Doll by default",
    hint: "When enabled, new characters will start with the Paper Doll tab active.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });
});

/* ─────────────────────────────────────────────
   HOOK — default dnd5e character sheet
───────────────────────────────────────────── */
Hooks.on("renderActorSheet5eCharacter2", onRenderSheet);
Hooks.on("renderActorSheet5eCharacter", onRenderSheet);

/* ─────────────────────────────────────────────
   HOOK — Tidy5e sheet (v1 & v2 class names)
───────────────────────────────────────────── */
Hooks.on("renderTidy5eCharacterSheet", onRenderSheet);
Hooks.on("renderTidy5eSheet", onRenderSheet);

/* ─────────────────────────────────────────────
   Core render handler
───────────────────────────────────────────── */
async function onRenderSheet(app, html, data) {
  const actor = app.actor;
  if (!actor || actor.type !== "character") return;

  // Read per-actor toggle (falls back to world default)
  const worldDefault = game.settings.get(MODULE_ID, "defaultEnabled");
  const isEnabled = actor.getFlag(MODULE_ID, "paperDollEnabled") ?? worldDefault;

  // ── Inject the toggle button into the sheet header ──
  injectToggleButton(app, html, actor, isEnabled);

  if (!isEnabled) return;

  // ── Find the inventory tab nav item and add our custom one ──
  injectPaperDollTab(app, html, actor);
}

/* ─────────────────────────────────────────────
   Inject a small toggle button near the sheet title
───────────────────────────────────────────── */
function injectToggleButton(app, html, actor, isEnabled) {
  const existing = html.find(".paper-doll-toggle");
  if (existing.length) existing.remove();

  const label = isEnabled ? "🧍 Paper Doll: ON" : "🧍 Paper Doll: OFF";
  const btn = $(`<button class="paper-doll-toggle ${isEnabled ? "active" : ""}" title="Toggle Paper Doll Inventory">${label}</button>`);

  btn.on("click", async (ev) => {
    ev.preventDefault();
    const current = actor.getFlag(MODULE_ID, "paperDollEnabled") ??
      game.settings.get(MODULE_ID, "defaultEnabled");
    await actor.setFlag(MODULE_ID, "paperDollEnabled", !current);
    app.render(false);
  });

  // Try to place the button in the sheet header; fall back to prepending to the form
  const header = html.find(".window-header .window-title, .sheet-header h1, header.sheet-header");
  if (header.length) {
    header.first().after(btn);
  } else {
    html.find("form").prepend(btn);
  }
}

/* ─────────────────────────────────────────────
   Replace the inventory tab content with the paper doll
───────────────────────────────────────────── */
function injectPaperDollTab(app, html, actor) {
  // Mark the sheet so CSS can target it
  html.addClass("paper-doll-active");

  // Find the existing inventory tab panel
  const invPanel = html.find(
    '.tab[data-tab="inventory"], .tab-body[data-tab="inventory"], section[data-tab="inventory"]'
  ).first();

  if (!invPanel.length) {
    console.warn(`${MODULE_ID} | Could not find inventory tab panel for actor ${actor.name}`);
    return;
  }

  // Hide original contents, inject our wrapper
  invPanel.children().hide();

  const existing = invPanel.find(".paper-doll-root");
  if (existing.length) existing.remove();

  const mountPoint = $('<div class="paper-doll-root"></div>');
  invPanel.append(mountPoint);

  // Mount the PaperDollApp into that div
  const paperDoll = new PaperDollApp(actor, mountPoint[0]);
  paperDoll.render();
}
