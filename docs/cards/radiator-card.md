# radiator-card

![radiator-card](../images/radiator.gif)

Animated card for an electric oil-filled radiator ("olieradiator") that isn't smart itself: a smart relay (Shelly 1 / 1PM, a smart plug, any `switch`) switches it, and your own automation keeps the room at a target temperature from a helper (`input_number` or `number`). Same style as the other cards.

What it shows:
- **Illustration.** The radiator on its castors, with its control box and the cord to the relay.
  - **Heating:** the fins glow orange and heat rises above them. The radiator's power lamp is lit and the relay's LED turns green.
  - **Cooling down:** after the relay switches off, the fins slowly fade for the residual-heat time (default 20 min), because the oil keeps giving off heat.
  - **Off / standby:** grey fins. **Offline:** the relay's LED blinks red.
- **Status line.**
  - "Verwarmt"
  - "Koelt af"
  - "Op temperatuur": the room is within 0.5 °C of the target.
  - "Stand-by": your automation is on but keeps the relay off, for example outside its time window.
  - "Uit"
  - "Offline"

  With manual On, the status line adds "· handmatig".
- **Second line.** How long the relay has been on or off: "Al 1 u 35 min uit", "Net aangezet", or "Al 6 min uit · nog ±14 min nawarmte".
- **Tiles.** Room temperature, target temperature, and with a power meter (Shelly 1PM) the power and energy.
- **Buttons.**
  - **Auto:** your automation regulates the radiator.
  - **Aan / Uit:** manual. These pause the automation, so it doesn't switch the relay back within 5 minutes.
  
  Auto turns the automation back on and runs it once, so it decides straight away. Without an automation there are only Aan and Uit. With `read_only: true` the buttons only show the mode.
- **Target temperature.** − / + under the buttons, in steps of 0.5 °C (adjustable). The card sets the helper after you stop tapping.
- **With a power meter.** When the relay is on but the radiator draws (almost) nothing, its own thermostat or switch is off: "Aan, warmt niet".
- **Warnings.** "Relais offline", and "Geen kamertemperatuur" when the temperature sensor is unavailable.

## Install

With HACS this card is part of **HA Animated Appliance Cards**. By hand: copy `radiator-card.js` to `/config/www/`, add `/local/radiator-card.js?v=1` as a *JavaScript module* resource and hard-refresh. Then **Add card → "Oil radiator card"**.

The card finds most of the setup itself:
- **Setpoint helper:** an `input_number` / `number` with radiator, olie, oil, heater or kachel in its name.
- **Relay:** found by name, or by a word it shares with the helper, such as the room name (`olieradiator_slaapkamer` → `switch.shelly1_slaapkamer_switch`). Shelly / plug / relay names are preferred.
- **Room temperature:** a temperature sensor in the relay's area.
- **Power and energy:** sensors on the relay's own device.
- **Automation:** one with radiator or olie in its name.

## Example

```yaml
type: custom:radiator-card
name: Olieradiator
switch: switch.shelly1_slaapkamer_switch
setpoint: input_number.olieradiator_slaapkamer
temperature: sensor.slaapkamer_temperature
automation: automation.olieradiator_slaapkamer
# after swapping to a Shelly 1PM:
# power: sensor.<shelly>_power
# energy: sensor.<shelly>_energy
```

## Options

| Option | Description |
|---|---|
| `switch` | The relay (`switch`, `input_boolean` or `light`) |
| `setpoint` | Target temperature helper (`input_number` or `number`) that your automation uses |
| `temperature` | Room temperature sensor |
| `automation` | Optional: the automation that regulates the radiator. Adds the Auto button; On / Off pause it |
| `power`, `energy` | Optional power (W) and energy (kWh) sensors, e.g. from a Shelly 1PM |
| `power_threshold` | Below this power (default 10 W) a switched-on relay counts as "on, not heating" |
| `residual_minutes` | How long the fins keep glowing after switching off (default 20, `0` = off) |
| `step` | Step for − / + (default 0.5 °C) |
| `columns`, `show_setpoint`, `hide_buttons`, `read_only` | Layout; `show_setpoint: false` hides the − / + row |
| `tap_action` | Action when tapping the illustration (default: more-info of the relay) |

Everything except `tap_action` can be set in the visual editor.

The residual heat is counted from the relay's last change. After a Home Assistant restart that time resets, so the card can show "Koelt af" for a while even if the radiator was off for longer.
