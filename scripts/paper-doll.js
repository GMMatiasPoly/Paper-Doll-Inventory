/**
 * PaperDollApp
 * Renders a paper doll equip interface into a given DOM element.
 * Handles drag-drop equipping, unequipping, durability display,
 * and syncs with the dnd5e actor data model.
 */

const MODULE_ID = "paper-doll-inventory";

/** Equipment slot definitions — position is CSS grid-area name */
export const EQUIP_SLOTS = [
  { key: "head",      label: "Head",       icon: "icons/equipment/head/helm-barbute-steel.webp",    gridArea: "head"      },
  { key: "neck",      label: "Neck/Cloak", icon: "icons/equipment/neck/amulet-gold-pendant.webp",   gridArea: "neck"      },
  { key: "chest",     label: "Chest",      icon: "icons/equipment/chest/breastplate-steel-worn.webp", gridArea: "chest"   },
  { key: "shoulders", label: "Shoulders",  icon: "icons/equipment/shoulder/pauldrons-segmented.webp", gridArea: "shoulders"},
  { key: "hands",     label: "Hands",      icon: "icons/equipment/hand/gauntlet-steel.webp",         gridArea: "hands"    },
  { key: "ring1",     label: "Ring",       icon: "icons/equipment/finger/ring-band-steel.webp",      gridArea: "ring1"    },
  { key: "ring2",     label: "Ring",       icon: "icons/equipment/finger/ring-band-gold.webp",       gridArea: "ring2"    },
  { key: "waist",     label: "Waist",      icon: "icons/equipment/waist/belt-leather-studded.webp",  gridArea: "waist"    },
  { key: "legs",      label: "Legs",       icon: "icons/equipment/leg/pants-simple-brown.webp",      gridArea: "legs"     },
  { key: "feet",      label: "Feet",       icon: "icons/equipment/feet/boots-leather-brown.webp",    gridArea: "feet"     },
  { key: "mainhand",  label: "Main Hand",  icon: "icons/weapons/swords/sword-guard-steel.webp",      gridArea: "mainhand" },
  { key: "offhand",   label: "Off Hand",   icon: "icons/equipment/shield/buckler-steel.webp",        gridArea: "offhand"  },
];

/** dnd5e equipment type → slot mapping */
const TYPE_TO_SLOT = {
  "trinket":   ["neck"],
  "headwear":  ["head"],
  "eyewear":   ["head"],
  "cloak":     ["neck"],
  "armor":     ["chest"],
  "light":     ["chest"],
  "medium":    ["chest"],
  "heavy":     ["chest"],
  "natural":   ["chest"],
  "gloves":    ["hands"],
  "ring":      ["ring1", "ring2"],
  "belt":      ["waist"],
  "boots":     ["feet"],
  "footwear":  ["feet"],
  "weapon":    ["mainhand", "offhand"],
  "shield":    ["offhand"],
};

export class PaperDollApp {
  constructor(actor, mountEl) {
    this.actor = actor;
    this.mountEl = mountEl;
  }

  /* ── Public render ── */
  render() {
    this.mountEl.innerHTML = this._buildHTML();
    this._activateListeners();
  }

  /* ── Build HTML string ── */
  _buildHTML() {
    const actor = this.actor;
    const portraitImg = actor.img ?? "icons/svg/mystery-man.svg";
    const slotData = this._getSlotData();
    const unequipped = this._getUnequippedItems();

    const slotsHTML = EQUIP_SLOTS.map(slot => {
      const item = slotData[slot.key];
      return this._slotHTML(slot, item);
    }).join("");

    const unequippedHTML = unequipped.map(item => this._unequippedItemHTML(item)).join("");

    return `
      <div class="paper-doll-container">

        <!-- Character art background + doll grid -->
        <div class="paper-doll-mannequin" style="--portrait-url: url('${portraitImg}')">
          <div class="paper-doll-slots">
            ${slotsHTML}
          </div>
        </div>

        <!-- Unequipped inventory list -->
        <div class="paper-doll-unequipped">
          <h3 class="pd-section-title">Inventory</h3>
          <div class="pd-item-list">
            ${unequippedHTML || '<p class="pd-empty">No items in inventory.</p>'}
          </div>
        </div>

      </div>
    `;
  }

  /* ── Single slot HTML ── */
  _slotHTML(slot, item) {
    const hasItem = !!item;
    const img = item ? item.img : slot.icon;
    const name = item ? item.name : slot.label;
    const durability = item ? this._getDurability(item) : null;
    const durPct = durability ? Math.max(0, Math.min(100, (durability.current / durability.max) * 100)) : 0;
    const durColor = durPct > 60 ? "#4caf50" : durPct > 30 ? "#ff9800" : "#f44336";

    return `
      <div class="pd-slot ${hasItem ? "has-item" : "empty"}"
           data-slot="${slot.key}"
           data-item-id="${item?.id ?? ""}"
           draggable="${hasItem}"
           title="${name}"
           style="grid-area: ${slot.gridArea}">
        <img src="${img}" alt="${name}" class="pd-slot-img ${hasItem ? "" : "pd-slot-placeholder"}" />
        ${hasItem ? `
          <div class="pd-slot-name">${name}</div>
          ${durability ? `
            <div class="pd-durability-bar-wrap" title="Durability: ${durability.current}/${durability.max}">
              <div class="pd-durability-bar" style="width:${durPct}%; background:${durColor};"></div>
            </div>
          ` : ""}
          <button class="pd-unequip-btn" data-item-id="${item.id}" data-slot="${slot.key}" title="Unequip">✕</button>
        ` : `<div class="pd-slot-label">${slot.label}</div>`}
      </div>
    `;
  }

  /* ── Unequipped item row HTML ── */
  _unequippedItemHTML(item) {
    const durability = this._getDurability(item);
    const durPct = durability ? Math.max(0, Math.min(100, (durability.current / durability.max) * 100)) : null;
    const durColor = durPct !== null ? (durPct > 60 ? "#4caf50" : durPct > 30 ? "#ff9800" : "#f44336") : null;
    const compatSlots = this._getSlotsForItem(item);

    return `
      <div class="pd-inv-item"
           data-item-id="${item.id}"
           draggable="true"
           title="${item.name} — drag to equip slot">
        <img src="${item.img}" alt="${item.name}" class="pd-inv-img" />
        <div class="pd-inv-info">
          <span class="pd-inv-name">${item.name}</span>
          ${compatSlots.length ? `<span class="pd-inv-slots">Slots: ${compatSlots.join(", ")}</span>` : ""}
          ${durability ? `
            <div class="pd-durability-bar-wrap mini" title="Durability: ${durability.current}/${durability.max}">
              <div class="pd-durability-bar" style="width:${durPct}%; background:${durColor};"></div>
            </div>
          ` : ""}
        </div>
        <button class="pd-open-item" data-item-id="${item.id}" title="Open item sheet">📋</button>
      </div>
    `;
  }

  /* ── Activate DOM listeners ── */
  _activateListeners() {
    const root = this.mountEl;

    // Unequip button
    root.querySelectorAll(".pd-unequip-btn").forEach(btn => {
      btn.addEventListener("click", ev => {
        ev.stopPropagation();
        const itemId = btn.dataset.itemId;
        this._unequipItem(itemId);
      });
    });

    // Open item sheet
    root.querySelectorAll(".pd-open-item").forEach(btn => {
      btn.addEventListener("click", ev => {
        ev.stopPropagation();
        const item = this.actor.items.get(btn.dataset.itemId);
        if (item) item.sheet.render(true);
      });
    });

    // Drag from inventory list
    root.querySelectorAll(".pd-inv-item[draggable]").forEach(el => {
      el.addEventListener("dragstart", ev => {
        ev.dataTransfer.setData("text/plain", JSON.stringify({ itemId: el.dataset.itemId, source: "inventory" }));
      });
    });

    // Drag from an equipped slot (to swap/move)
    root.querySelectorAll(".pd-slot.has-item[draggable]").forEach(el => {
      el.addEventListener("dragstart", ev => {
        ev.dataTransfer.setData("text/plain", JSON.stringify({ itemId: el.dataset.itemId, source: "slot", slot: el.dataset.slot }));
      });
    });

    // Drop onto a slot
    root.querySelectorAll(".pd-slot").forEach(el => {
      el.addEventListener("dragover", ev => { ev.preventDefault(); el.classList.add("drag-over"); });
      el.addEventListener("dragleave", () => el.classList.remove("drag-over"));
      el.addEventListener("drop", ev => {
        ev.preventDefault();
        el.classList.remove("drag-over");
        const data = JSON.parse(ev.dataTransfer.getData("text/plain") || "{}");
        if (data.itemId) this._equipItem(data.itemId, el.dataset.slot, data.source === "slot" ? data.slot : null);
      });
    });

    // Double-click a slot item to open sheet
    root.querySelectorAll(".pd-slot.has-item").forEach(el => {
      el.addEventListener("dblclick", () => {
        const item = this.actor.items.get(el.dataset.itemId);
        if (item) item.sheet.render(true);
      });
    });
  }

  /* ── Equip an item into a slot ── */
  async _equipItem(itemId, targetSlot, previousSlot) {
    const item = this.actor.items.get(itemId);
    if (!item) return;

    // Verify compatibility
    const validSlots = this._getSlotsForItem(item);
    if (validSlots.length && !validSlots.includes(targetSlot)) {
      ui.notifications.warn(`${item.name} cannot be equipped in the ${targetSlot} slot.`);
      return;
    }

    // If something is already in the target slot, unequip it first
    const currentSlotData = this._getSlotData();
    if (currentSlotData[targetSlot]) {
      await this._unequipItem(currentSlotData[targetSlot].id, false);
    }

    // Mark the item as equipped + store which slot it's in
    await item.update({
      "system.equipped": true,
      [`flags.${MODULE_ID}.equippedSlot`]: targetSlot,
    });

    this.render();
  }

  /* ── Unequip an item ── */
  async _unequipItem(itemId, rerender = true) {
    const item = this.actor.items.get(itemId);
    if (!item) return;
    await item.update({
      "system.equipped": false,
      [`flags.${MODULE_ID}.equippedSlot`]: null,
    });
    if (rerender) this.render();
  }

  /* ── Build a map of slot → item for equipped items ── */
  _getSlotData() {
    const map = {};
    for (const item of this.actor.items) {
      if (item.system?.equipped) {
        const slot = item.getFlag(MODULE_ID, "equippedSlot");
        if (slot) map[slot] = item;
      }
    }
    return map;
  }

  /* ── Items that are not equipped ── */
  _getUnequippedItems() {
    return this.actor.items.filter(i =>
      ["weapon", "equipment", "loot", "tool", "consumable"].includes(i.type) &&
      !i.system?.equipped
    );
  }

  /* ── Get durability flag values (custom, not vanilla dnd5e) ── */
  _getDurability(item) {
    const current = item.getFlag(MODULE_ID, "durCurrent");
    const max     = item.getFlag(MODULE_ID, "durMax");
    if (current == null || max == null) return null;
    return { current: Number(current), max: Number(max) };
  }

  /* ── Which paper doll slots can this item go into? ── */
  _getSlotsForItem(item) {
    const subtype = item.system?.type?.value ?? item.system?.armor?.type ?? "";
    const itype   = item.type ?? "";

    // Check by armor/equipment subtype first
    if (TYPE_TO_SLOT[subtype]) return TYPE_TO_SLOT[subtype];
    // Fall back to item type
    if (TYPE_TO_SLOT[itype])   return TYPE_TO_SLOT[itype];
    // Generic fallback — allow in any slot
    return EQUIP_SLOTS.map(s => s.key);
  }
}
