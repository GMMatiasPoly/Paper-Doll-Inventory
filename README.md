# Paper Doll Inventory

A Foundry VTT module for **D&D 5th Edition** that replaces the standard inventory tab with a visual paper doll equip interface.

## Features

- **Paper doll equip grid** — positional slots (head, shoulders, chest, hands, rings, waist, legs, feet, main hand, off hand, neck/cloak)
- **Character portrait background** — the actor's portrait image fills the mannequin panel
- **Drag & drop equipping** — drag items from the inventory list into the appropriate slot
- **Slot compatibility checks** — items can only be placed in valid slots for their type
- **Durability bars** — a coloured bar under each slot (green → orange → red) when durability data is set
- **Per-actor toggle** — a button on the sheet header lets you turn the paper doll on/off per character without affecting others
- **Tidy5e compatible** — works with both the default `dnd5e` sheet and Tidy5e

## Installation

1. Copy the `paper-doll-inventory/` folder into your Foundry `Data/modules/` directory.
2. In Foundry, go to **Add-on Modules** and enable **Paper Doll Inventory**.
3. Open any D&D 5e character sheet — the toggle button will appear in the header.

## Durability System

Durability is stored as custom flags on each item (not a vanilla dnd5e field).  
To set durability on an item, open the browser console and run:

```js
// Example: set a longsword to 80/100 durability
const item = game.actors.getName("Your Character").items.getName("Longsword");
await item.setFlag("paper-doll-inventory", "durMax", 100);
await item.setFlag("paper-doll-inventory", "durCurrent", 80);
```

Items without durability flags simply show no bar — fully backwards compatible.

You can also reduce durability programmatically (e.g. in a macro on a failed save):

```js
const item = actor.items.getName("Chain Mail");
const cur = item.getFlag("paper-doll-inventory", "durCurrent") ?? 100;
await item.setFlag("paper-doll-inventory", "durCurrent", Math.max(0, cur - 10));
```

## Equip Slot → Item Type Mapping

| Slot        | Accepted item subtypes                     |
|-------------|--------------------------------------------|
| head        | headwear, eyewear                          |
| neck        | trinket, cloak                             |
| chest       | armor, light, medium, heavy, natural       |
| shoulders   | (any equipment)                            |
| hands       | gloves                                     |
| ring1/ring2 | ring                                       |
| waist       | belt                                       |
| legs        | (any equipment)                            |
| feet        | boots, footwear                            |
| mainhand    | weapon                                     |
| offhand     | weapon, shield                             |

Items whose subtype isn't in the table are accepted in any slot.

## Compatibility

| Software        | Version  |
|-----------------|----------|
| Foundry VTT     | v11–v12  |
| dnd5e system    | 3.0+     |
| Tidy5e          | any      |

## License

MIT
