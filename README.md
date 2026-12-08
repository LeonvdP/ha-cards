# HA Animated Appliance Cards

[![hacs](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://hacs.xyz)

Animated, consistent Home Assistant dashboard cards for the appliances in your house, each with a drawn illustration that moves with the real device, a full visual editor, and Dutch + English labels.

| | |
|:---:|:---:|
| **Air conditioner** · [docs](docs/cards/aircon-card.md)<br>![aircon-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/aircon.gif) | **Central heating** (Toon) · [docs](docs/cards/heating-card.md)<br>![heating-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/heating.gif) |
| **Dishwasher** · [docs](docs/cards/dishwasher-card.md)<br>![dishwasher-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/dishwasher.gif) | **Washing machine** · [docs](docs/cards/washer-card.md)<br>![washer-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/washer.gif) |
| **Dryer** · [docs](docs/cards/dryer-card.md)<br>![dryer-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/dryer.gif) | **Extractor hood** · [docs](docs/cards/hood-card.md)<br>![hood-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/hood.gif) |
| **Awning** (zonnescherm) · [docs](docs/cards/awning-card.md)<br>![awning-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/awning.gif) | **Waste collection** (afvalkalender) · [docs](docs/cards/waste-card.md)<br>![waste-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/waste.gif) |
| **Cat flap** (SureFlap) · [docs](docs/cards/petflap-card.md)<br>![petflap-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/petflap.gif) | **Oil radiator** (smart relay) · [docs](docs/cards/radiator-card.md)<br>![radiator-card](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/radiator.gif) |
| **Light theme**<br>![washer-card light](https://raw.githubusercontent.com/LeonvdP/ha-cards/main/docs/images/washer.png) | |

| Card | Works with |
|---|---|
| `custom:aircon-card` | IR scripts (cool / heat / off) or any `climate` entity |
| `custom:heating-card` | Toon (Eneco) or any `climate` entity, plus boiler sensors |
| `custom:dishwasher-card`, `custom:washer-card`, `custom:dryer-card` | Home Connect, Miele, LG, Samsung… (operation-state sensor), or just a smart plug's power sensor |
| `custom:hood-card` | A `fan` entity (stages + intensive), a `select` with stages (Home Connect), an `input_select` with off/low/medium/high, or a switch; light, cooktop and grease-filter sensors |
| `custom:awning-card` | Open / stop / close scripts with an open/closed sensor, or a `cover` |
| `custom:waste-card` | The [Afvalwijzer](https://github.com/xirixiz/homeassistant-afvalwijzer) integration (one date sensor per waste type), or any sensor holding a collection date |
| `custom:petflap-card` | Sure Petcare (SureFlap pet / cat flap): the three lock entities, a presence sensor per pet, battery and connectivity |
| `custom:radiator-card` | An electric / oil-filled radiator behind a smart relay (Shelly 1 / 1PM, smart plug, any `switch`), a setpoint helper (`input_number` / `number`), the room temperature, optionally the automation that regulates it and power / energy sensors |

## Install with HACS (recommended)
1. **HACS → ⋮ → Custom repositories**, add this repository's URL, type **Dashboard**.
2. Search for **HA Animated Appliance Cards**, download, and reload the browser.
3. HACS adds one resource, `/hacsfiles/ha-cards/ha-cards.js`, which contains all the cards.
4. Add a card from the card picker and set it up in the visual editor.

If you previously installed a card by hand (`/local/<name>-card.js`), **remove that resource** first: the same card can't be loaded twice.

## Install by hand
1. Copy `cards/<name>-card.js` to `/config/www/`.
2. **Settings → Dashboards → ⋮ → Resources → Add resource** → `/local/<name>-card.js?v=1`, type *JavaScript module*.
3. Hard-refresh, then add the card from the card picker and set it up in the visual editor.
4. After updating the file, raise the `?v=` number.

## Develop
See [docs/design-system.md](docs/design-system.md) and [docs/testing.md](docs/testing.md).
Open `preview/*.html` in a browser to try the cards without Home Assistant.

The images above are made by `tools/capture.py` from the preview pages; the Screenshots workflow regenerates them whenever a card changes.

Each card is a single plain-JS file in `cards/`. For HACS, `npm run build` concatenates them into `dist/ha-cards.js`. To release, bump `version` in `package.json` and push a matching tag (`git tag v1.0.1 && git push origin v1.0.1`). The Release workflow builds the bundle, creates the GitHub release and attaches `ha-cards.js`.

## License
[MIT](LICENSE). The air-conditioner illustration is adapted from [skyrotter/ha-appliance-electromenager-cards](https://github.com/skyrotter/ha-appliance-electromenager-cards) (MIT); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
