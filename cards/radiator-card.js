/*
 * radiator-card — animated oil-filled radiator card for Home Assistant
 * For a "dumb" electric radiator behind a smart relay (Shelly 1 / 1PM, any switch): the relay, a setpoint helper
 * (input_number / number) that your own automation uses, the room temperature, optionally that automation and a
 * power / energy sensor. Same design language as the other cards.
 */
const RD_VERSION = "1.0.0";

// buttons: Auto = your automation regulates; On / Off = manual (the automation is paused so it doesn't switch back)
const RD_MODES = {
  auto: { icon: "mdi:thermostat-auto", color: "#26a69a" },
  on: { icon: "mdi:radiator", color: "#ff7043" },
  off: { icon: "mdi:radiator-off", color: "#78909c" },
};
// accent colour per status
const RD_STATUS = { heating: "#ff7043", thermostat: "#ffb74d", cooling: "#ffa726", at_temp: "#66bb6a", idle: "#26a69a" };
const RTXT = {
  en: {
    dev_name: "Oil radiator", auto: "Auto", on: "On", off: "Off",
    s_heating: "Heating", s_thermostat: "On, not heating", s_cooling: "Cooling down", s_at_temp: "At temperature", s_idle: "Standby",
    s_off: "Off", s_offline: "Offline", s_unknown: "Unknown", sending: "Sending…", manual: "manual",
    on_for: "On for {t}", off_for: "Off for {t}", just_on: "Just switched on", just_off: "Just switched off", residual: "warm for about {r} more",
    thermostat_hint: "Relay on, but the radiator's own thermostat is off",
    room: "Room", target: "Target", power: "Power", energy: "Energy", target_row: "Target temperature",
    a_offline: "Relay offline", a_temp: "No room temperature",
    just_now: "just now", min: "{n} min", hm: "{h} h {m} min", d: "{n} d", dh: "{d} d {h} h",
  },
  nl: {
    dev_name: "Olieradiator", auto: "Auto", on: "Aan", off: "Uit",
    s_heating: "Verwarmt", s_thermostat: "Aan, warmt niet", s_cooling: "Koelt af", s_at_temp: "Op temperatuur", s_idle: "Stand-by",
    s_off: "Uit", s_offline: "Offline", s_unknown: "Onbekend", sending: "Versturen…", manual: "handmatig",
    on_for: "Al {t} aan", off_for: "Al {t} uit", just_on: "Net aangezet", just_off: "Net uitgezet", residual: "nog ±{r} nawarmte",
    thermostat_hint: "Relais aan, maar de thermostaat van de radiator staat uit",
    room: "Kamer", target: "Doel", power: "Vermogen", energy: "Energie", target_row: "Doeltemperatuur",
    a_offline: "Relais offline", a_temp: "Geen kamertemperatuur",
    just_now: "zojuist", min: "{n} min", hm: "{h} u {m} min", d: "{n} d", dh: "{d} d {h} u",
  },
};
const RD_BAD = ["unavailable", "unknown", "none", ""];
const rdEsc = (v) => String(v ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const rdLang = (hass) => String(hass?.locale?.language || hass?.language || "en").slice(0, 2);
const rdIsLight = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return false;
  const v = parseInt(m[1], 16);
  return 0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255) > 170;
};

// six fins, joined top and bottom, on castor feet; control box on the right, cord to a smart plug / relay
const RD_FINS = [0, 1, 2, 3, 4, 5].map((i) => 16 + i * 11.8);
const RD_SVG = `
<defs>
<linearGradient id="ID-fin" x1="0" x2="1"><stop offset="0" stop-color="#f6f7f9"/><stop offset=".45" stop-color="#e3e7eb"/><stop offset="1" stop-color="#aab2bb"/></linearGradient>
<linearGradient id="ID-hot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb74d"/><stop offset=".55" stop-color="#ff7043"/><stop offset="1" stop-color="#e64a19"/></linearGradient>
<radialGradient id="ID-aura"><stop offset="0" stop-color="#ff7043" stop-opacity=".55"/><stop offset="1" stop-color="#ff7043" stop-opacity="0"/></radialGradient>
</defs>
<ellipse class="aura" cx="51" cy="80" rx="50" ry="52" fill="url(#ID-aura)"/>
<ellipse cx="55" cy="128.5" rx="47" ry="3.6" fill="#000" opacity=".16"/>
<g class="waves" fill="none" stroke="#ff9e6e" stroke-width="2" stroke-linecap="round">
  <path class="wave w1" d="M30 34q-3-4.5 0-9t0-9"/><path class="wave w2" d="M51 34q-3-4.5 0-9t0-9"/><path class="wave w3" d="M72 34q-3-4.5 0-9t0-9"/>
</g>
<rect x="18" y="43" width="66" height="5" rx="2" fill="#aab2ba"/><rect x="18" y="107" width="66" height="5" rx="2" fill="#aab2ba"/>
${RD_FINS.map((x) => `<g class="fin"><rect x="${x}" y="38" width="10" height="79" rx="5" fill="url(#ID-fin)" stroke="rgba(60,70,80,.32)" stroke-width=".6"/>
  <rect class="hot" x="${x}" y="38" width="10" height="79" rx="5" fill="url(#ID-hot)"/>
  <rect x="${x + 2.2}" y="44" width="1.4" height="66" rx=".7" fill="#fff" opacity=".55"/></g>`).join("")}
<g fill="#5f666e"><path d="M19 117h12l-1.5 5h-9z"/><path d="M66 117h12l-1.5 5h-9z"/>
  <circle cx="21.5" cy="124.6" r="2.6"/><circle cx="28.5" cy="124.6" r="2.6"/><circle cx="68.5" cy="124.6" r="2.6"/><circle cx="75.5" cy="124.6" r="2.6"/></g>
<rect x="86" y="46" width="10.5" height="52" rx="3" fill="#e4e8ec" stroke="#8f98a2" stroke-width=".7"/>
<circle cx="91.2" cy="57" r="3.3" fill="#9aa3ad"/><path d="M91.2 54.2v2.4" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>
<circle cx="91.2" cy="83" r="3.3" fill="#9aa3ad"/><path d="M89.3 81.4l1.6 1.6" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>
<circle cx="91.2" cy="70" r="1.9" fill="#7b838c"/><circle class="lamp" cx="91.2" cy="70" r="1.9" fill="#ff5722"/>
<circle class="lamp-glow" cx="91.2" cy="70" r="4" fill="#ff7043"/>
<path d="M91.2 98c0 16 2 26 9.5 27.5s8.8-4 8.8-12" fill="none" stroke="#6b7280" stroke-width="1.4" stroke-linecap="round"/>
<rect x="103" y="96" width="13" height="17" rx="2.8" fill="#f5f6f7" stroke="#8f98a2" stroke-width=".7"/>
<circle cx="109.5" cy="106" r="3.4" fill="none" stroke="#c3c9cf" stroke-width=".8"/>
<circle class="led" cx="112.6" cy="99.4" r="1.2"/>`;

const RSTYLE = `
:host {
  --rd-off: var(--disabled-text-color, #9aa3ad);
  --rd-alert: var(--error-color, #db4437);
  display: block; height: 100%;
}
:host([paused]) *, :host([paused]) *::before, :host([paused]) *::after { animation-play-state: paused !important; }
ha-card { height: 100%; overflow: hidden; container-type: inline-size; position: relative; }
ha-card::before {
  content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 1s, background 1s;
  background: radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--c) 18%, transparent), transparent 60%);
}
ha-card.on::before { opacity: 1; }
.wrap { --c: var(--rd-off); padding: 14px; display: flex; flex-direction: column; gap: 12px; position: relative; }
.top { display: grid; grid-template-columns: auto minmax(0,1fr); column-gap: 14px; row-gap: 10px; align-items: start; }
.illus {
  width: var(--aircon-illustration-size, 116px); aspect-ratio: 120/140; border-radius: 16px; padding: 4px; box-sizing: content-box; cursor: pointer;
  grid-row: span 2;
  background: radial-gradient(circle at 50% 40%, rgba(127,127,127,.10), rgba(127,127,127,.03) 70%);
  transition: box-shadow .8s;
}
.on .illus { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 25%, transparent); }
svg { width: 100%; height: 100%; display: block; overflow: visible; }
.head { display: flex; flex-direction: column; gap: 3px; min-width: 0; cursor: pointer; }
.name { font-size: 16px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.status { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--secondary-text-color); min-width: 0; }
.status .txt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.on .status { color: var(--primary-text-color); }
.dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: var(--c); transition: background .4s; position: relative; }
.on .dot { box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 25%, transparent); }
.run .dot::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--c); animation: pulse 2s ease-out infinite; }
.sub { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sub:empty { display: none; }
.alert { display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: var(--rd-alert); min-width: 0; }
.alert span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.alert ha-icon { --mdc-icon-size: 15px; flex: none; }
.alert[hidden] { display: none; }
.stats { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 6px; }
.stats:empty { display: none; }
.stats.n1 { grid-template-columns: minmax(0,1fr); }
.tile { display: flex; flex-direction: column; padding: 6px 9px; border-radius: 10px; min-width: 0; background: rgba(127,127,127,.09); cursor: pointer; }
.tile:hover { background: rgba(127,127,127,.16); }
.val { font-size: 14px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
.lbl { display: flex; align-items: center; gap: 3px; font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lbl ha-icon { --mdc-icon-size: 13px; flex: none; }

.modes { display: grid; grid-template-columns: repeat(var(--n, 3), minmax(0,1fr)); gap: 8px; }
.mode {
  --mc: var(--rd-off); --mt: #fff;
  position: relative; overflow: hidden; border: none; border-radius: 12px; padding: 9px 4px 8px; cursor: pointer; font: inherit;
  display: flex; flex-direction: column; align-items: center; gap: 3px;
  color: var(--secondary-text-color); background: rgba(127,127,127,.10);
  transition: background .3s, color .3s, transform .15s, box-shadow .3s;
}
.mode.light { --mt: #2a1d05; }
.mode ha-icon { --mdc-icon-size: 22px; color: var(--mc); transition: color .3s, transform .4s; }
.mode .ml { font-size: 12px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.mode:hover { background: rgba(127,127,127,.17); }
.mode:active { transform: scale(.96); }
.mode:focus-visible { outline: 2px solid var(--mc); outline-offset: 2px; }
.mode.active { color: var(--mt); background: var(--mc); box-shadow: 0 4px 14px -4px color-mix(in srgb, var(--mc) 70%, transparent); }
.mode.active ha-icon { color: var(--mt); }
.mode.busy::after {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent); animation: sweep .9s linear infinite;
}
.mode .ripple { position: absolute; border-radius: 50%; transform: scale(0); background: color-mix(in srgb, var(--mc) 45%, transparent); animation: ripple .6s ease-out forwards; pointer-events: none; }
.modes.ro .mode { cursor: default; }
.modes.ro .mode:not(.active):hover { background: rgba(127,127,127,.10); }
.modes.ro .mode:active { transform: none; }

.controls { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .45s ease, opacity .35s ease, margin .45s ease; }
.controls.closed { grid-template-rows: 0fr; opacity: 0; margin-top: -12px; pointer-events: none; }
.cin { overflow: hidden; min-height: 0; border-radius: 12px; background: rgba(127,127,127,.09); }
.crow { display: flex; align-items: center; gap: 10px; padding: 6px 6px 6px 12px; min-height: 46px; box-sizing: border-box; }
.crow > ha-icon { --mdc-icon-size: 18px; color: var(--c); flex: none; transition: color .4s; }
.tl { flex: 1; min-width: 0; font-size: 13px; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.target .tv { font-size: 16px; font-weight: 600; min-width: 58px; text-align: center; color: var(--primary-text-color); font-variant-numeric: tabular-nums; }
.target button { width: 32px; height: 32px; border-radius: 50%; border: none; cursor: pointer; display: grid; place-items: center; color: var(--primary-text-color); background: rgba(127,127,127,.18); }
.target button:hover { background: color-mix(in srgb, var(--c) 35%, transparent); }
.target button ha-icon { --mdc-icon-size: 18px; }
.target.pending .tv { color: var(--c); }

.wrap.s-heating { --c: ${RD_STATUS.heating}; } .wrap.s-thermostat { --c: ${RD_STATUS.thermostat}; } .wrap.s-cooling { --c: ${RD_STATUS.cooling}; }
.wrap.s-at_temp { --c: ${RD_STATUS.at_temp}; } .wrap.s-idle { --c: ${RD_STATUS.idle}; }

/* ---- illustration: the fins warm up through an orange layer (opacity = --heat), heat rises above them ---- */
.wave, .lamp-glow { transform-box: view-box; }
.hot { opacity: var(--heat, 0); transition: opacity 3s ease; }
.aura { opacity: calc(var(--heat, 0) * .9); transition: opacity 3s ease; }
.hotting .hot { animation: glow 4s ease-in-out infinite; }
.wave { opacity: 0; }
.hotting .wave { animation: rise 2.6s ease-in-out infinite; }
.cooling .wave { animation: rise-soft 4.2s ease-in-out infinite; }
.w2 { animation-delay: -.9s !important; } .w3 { animation-delay: -1.7s !important; }
.lamp { opacity: 0; transition: opacity .4s; }
.relay .lamp { opacity: 1; }
.lamp-glow { opacity: 0; transform-origin: 91.2px 70px; }
.relay .lamp-glow { animation: lamp 2.4s ease-in-out infinite; }
.led { fill: #9aa3ad; transition: fill .4s; }
.relay .led { fill: #4caf50; }
.s-offline .led { fill: #ef5350; animation: blink 1.2s steps(2) infinite; }
.s-offline .fin { opacity: .55; }

@keyframes glow { 0%,100% { opacity: var(--heat, 0); } 50% { opacity: calc(var(--heat, 0) * .78); } }
@keyframes rise { 0% { opacity: 0; transform: translateY(5px); } 35% { opacity: .9; } 100% { opacity: 0; transform: translateY(-8px); } }
@keyframes rise-soft { 0% { opacity: 0; transform: translateY(4px); } 40% { opacity: .35; } 100% { opacity: 0; transform: translateY(-6px); } }
@keyframes lamp { 0%,100% { opacity: .15; transform: scale(.8); } 50% { opacity: .45; transform: scale(1.15); } }
@keyframes blink { 50% { opacity: .2; } }
@keyframes pulse { 0% { transform: scale(1); opacity: .55; } 100% { transform: scale(2.8); opacity: 0; } }
@keyframes sweep { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes ripple { to { transform: scale(2.6); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; } }
@container (max-width: 460px) { .modes .ml { font-size: 11px; } }
@container (max-width: 340px) {
  .illus { width: var(--aircon-illustration-size-small, 84px); grid-row: auto; }
  .stats { grid-column: 1 / -1; }
  .mode .ml { font-size: 11px; }
}
`;

class RadiatorCard extends HTMLElement {
  static async getConfigElement() {
    if (!customElements.get("ha-form") || !customElements.get("ha-entity-picker")) {
      try {
        const helpers = await window.loadCardHelpers?.();
        const tile = await helpers?.createCardElement({ type: "tile", entity: "sun.sun" });
        await tile?.constructor?.getConfigElement?.();
      } catch (e) { /* ignore */ }
    }
    return document.createElement("radiator-card-editor");
  }

  // finds the setpoint helper by name, the relay by name (or by a word it shares with the helper, e.g. the room name),
  // the room temperature in the relay's area, and power / energy on the relay's own device (Shelly 1PM)
  static getStubConfig(hass) {
    const st = hass?.states || {}, ids = Object.keys(st), ents = hass?.entities || {}, devs = hass?.devices || {};
    const cfg = { name: (RTXT[rdLang(hass)] || RTXT.en).dev_name };
    const RX = /radiator|olie|oil|heater|kachel|verwarm/i;
    const nm = (e) => `${e} ${st[e]?.attributes?.friendly_name || ""}`;
    const sp = ids.find((e) => /^(input_number|number)\./.test(e) && RX.test(nm(e)));
    if (sp) cfg.setpoint = sp;
    const sws = ids.filter((e) => e.startsWith("switch."));
    let sw = sws.find((e) => RX.test(nm(e)));
    if (!sw && sp) {
      const words = sp.split(".")[1].split("_").filter((w) => w.length > 3 && !/radiator|olie|oil|heater|setpoint|temp|target|doel/i.test(w));
      // prefer something that looks like a relay or plug over e.g. a camera's switches with the same room name
      const score = (e) => (/shelly|plug|stekker|socket|outlet|sonoff|tasmota/.test(e) ? 4 : /relay|relais/.test(e) ? 2 : 0) + (/_(switch|relay|relais)(_\d+)?$/.test(e) ? 1 : 0);
      sw = sws.filter((e) => words.some((w) => e.includes(w)) && !/led|detection|sound|notification|privacy/.test(e)).sort((a, b) => score(b) - score(a))[0];
    }
    if (sw) cfg.switch = sw;
    const dev = ents[sw]?.device_id, area = ents[sw]?.area_id || devs[dev]?.area_id;
    const areaOf = (e) => ents[e]?.area_id || devs[ents[e]?.device_id]?.area_id;
    const temp = area && ids.find((e) => e.startsWith("sensor.") && st[e]?.attributes?.device_class === "temperature" && areaOf(e) === area && ents[e]?.device_id !== dev);
    if (temp) cfg.temperature = temp;
    const onDev = (cls) => dev && ids.find((e) => e.startsWith("sensor.") && ents[e]?.device_id === dev && st[e]?.attributes?.device_class === cls);
    if (onDev("power")) cfg.power = onDev("power");
    if (onDev("energy")) cfg.energy = onDev("energy");
    const au = ids.find((e) => e.startsWith("automation.") && RX.test(nm(e)));
    if (au) cfg.automation = au;
    return cfg;
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = { ...config };
    this._built = false;
    this._ids = null;
    this._pend = {};
    this._pendingSet = null;
    if (this._hass) this._render();
  }
  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    // Home Assistant pushes every state change in the house to every card: only redraw when one of ours changed
    if (old && this._built && !this._changed(old, hass)) return;
    this._render();
  }
  _changed(old, hass) {
    if (old.locale?.language !== hass.locale?.language) { this._built = false; return true; }
    if (old.themes !== hass.themes) return true;
    if (!this._ids) {
      const ids = new Set();
      const walk = (v) => {
        if (typeof v === "string") { if (/^[a-z_]+\.[a-z0-9_]+$/.test(v)) ids.add(v); }
        else if (v && typeof v === "object") Object.values(v).forEach(walk);
      };
      walk(this._config);
      this._ids = [...ids];
    }
    return this._ids.some((id) => old.states[id] !== hass.states[id]);
  }
  _observe() {
    if (this._io || typeof IntersectionObserver === "undefined") return;
    this._io = new IntersectionObserver((entries) => this.toggleAttribute("paused", !entries[entries.length - 1].isIntersecting));
    this._io.observe(this);
  }
  connectedCallback() {
    this._observe();
    // "on for 12 min" and the residual heat count down without any state change
    clearInterval(this._tick);
    this._tick = setInterval(() => { if (this._built && !this.hasAttribute("paused")) this._render(); }, 60000);
  }
  disconnectedCallback() { this._io?.disconnect(); this._io = null; clearInterval(this._tick); clearTimeout(this._sTimer); }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  _t(k, vars = {}) {
    const L = RTXT[rdLang(this._hass)] || RTXT.en;
    return Object.entries(vars).reduce((s, [a, b]) => s.replace(`{${a}}`, b), String(L[k] ?? RTXT.en[k] ?? k));
  }
  _st(id) { return typeof id === "string" ? this._hass.states[id] : undefined; }
  _ok(s) { return !!s && !RD_BAD.includes(String(s.state).toLowerCase()); }
  _num(id) { const s = this._st(id); if (!this._ok(s)) return null; const n = Number(s.state); return Number.isFinite(n) ? n : null; }
  _fmt(v, unit = "", dec = 1) {
    const s = Number(v).toLocaleString(this._hass?.locale?.language || "nl", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return unit ? `${s} ${unit}` : s;
  }
  _dur(ms) {
    const m = Math.max(0, Math.floor(ms / 60000));
    if (m < 1) return this._t("just_now");
    if (m < 60) return this._t("min", { n: m });
    const h = Math.floor(m / 60);
    if (h < 24) return this._t("hm", { h, m: m % 60 });
    const d = Math.floor(h / 24);
    return h % 24 ? this._t("dh", { d, h: h % 24 }) : this._t("d", { n: d });
  }
  _modes() { return this._config.automation ? ["auto", "on", "off"] : ["on", "off"]; }
  _residual() { const v = Number(this._config.residual_minutes ?? 20); return Number.isFinite(v) ? Math.max(0, v) : 20; }

  _resolve() {
    const c = this._config;
    const sw = this._st(c.switch), au = this._st(c.automation);
    const r = { offline: !this._ok(sw), relay: sw?.state === "on", status: "unknown", heat: 0 };
    r.since = sw?.last_changed ? Date.parse(sw.last_changed) : NaN;
    r.mode = this._ok(au) ? (au.state === "on" ? "auto" : r.relay ? "on" : "off") : r.relay ? "on" : "off";
    // optimistic: show the pressed mode until HA confirms it (max 6 s)
    const p = this._pend.mode;
    if (p) { if (Date.now() - p.at > 6000 || p.v === r.mode) delete this._pend.mode; else r.mode = p.v; }
    r.temp = this._num(c.temperature);
    r.set = this._pendingSet ?? this._num(c.setpoint);
    r.power = this._num(c.power);
    r.energy = this._num(c.energy);
    const offMin = Number.isFinite(r.since) ? (Date.now() - r.since) / 60000 : Infinity, res = this._residual();
    if (r.offline) r.status = sw ? "offline" : "unknown";
    else if (r.relay) {
      // with a power sensor (Shelly 1PM): relay on but (almost) no power = the radiator's own thermostat is off
      const thr = Number(c.power_threshold ?? 10);
      r.status = c.power && r.power != null && r.power < thr ? "thermostat" : "heating";
      r.heat = r.status === "heating" ? 1 : 0.22;
    } else if (offMin < res) {
      // oil keeps giving off heat for a while after the relay opens
      r.status = "cooling";
      r.left = (res - offMin) * 60000;
      r.heat = 0.12 + 0.6 * (1 - offMin / res);
    } else if (r.mode === "off") r.status = "off";
    else r.status = r.temp != null && r.set != null && r.temp >= r.set - 0.5 ? "at_temp" : "idle";
    return r;
  }

  _build() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    const uid = `rd${Math.random().toString(36).slice(2, 8)}`;
    const modes = this._modes();
    const cols = this._config.columns || modes.length;
    this.shadowRoot.innerHTML = `
      <style>${RSTYLE}</style>
      <ha-card>
        <div class="wrap" id="wrap">
          <div class="top">
            <div class="illus" id="illus"><svg viewBox="0 0 120 140" aria-hidden="true">${RD_SVG.replace(/ID-/g, `${uid}-`)}</svg></div>
            <div class="head" id="head">
              <div class="name" id="name"></div>
              <div class="status"><span class="dot"></span><span class="txt" id="status"></span></div>
              <div class="sub" id="sub"></div>
              <div class="alert" id="alert" hidden><ha-icon icon="mdi:alert-circle"></ha-icon><span id="alert-t"></span></div>
            </div>
            <div class="stats" id="stats"></div>
          </div>
          <div class="modes ${this._config.read_only ? "ro" : ""}" id="modes" style="--n:${cols}">
            ${modes.map((m) => {
              const d = RD_MODES[m];
              return `<button class="mode ${rdIsLight(d.color) ? "light" : ""}" data-m="${m}" style="--mc:${d.color}" title="${rdEsc(this._t(m))}">
                <ha-icon icon="${d.icon}"></ha-icon><span class="ml">${rdEsc(this._t(m))}</span></button>`;
            }).join("")}
          </div>
          <div class="controls closed" id="controls"><div class="cin">
            <div class="crow target" id="target">
              <ha-icon icon="mdi:thermometer"></ha-icon><span class="tl">${this._t("target_row")}</span>
              <button id="minus" aria-label="-"><ha-icon icon="mdi:minus"></ha-icon></button>
              <span class="tv" id="tv"></span>
              <button id="plus" aria-label="+"><ha-icon icon="mdi:plus"></ha-icon></button>
            </div>
          </div></div>
        </div>
      </ha-card>`;
    const $ = (id) => this.shadowRoot.getElementById(id);
    this._el = { wrap: $("wrap"), card: this.shadowRoot.querySelector("ha-card"), name: $("name"), status: $("status"), sub: $("sub"),
      alert: $("alert"), alertT: $("alert-t"), stats: $("stats"), controls: $("controls"), target: $("target"), tv: $("tv"),
      modes: [...this.shadowRoot.querySelectorAll(".mode")] };
    if (this._config.hide_buttons) $("modes").style.display = "none";
    $("modes").addEventListener("click", (ev) => {
      const el = ev.target.closest(".mode");
      if (!el || this._config.read_only) return; // read_only: the buttons only show the mode
      this._ripple(el, ev);
      this._press(el.dataset.m, el);
    });
    const more = () => this._moreInfo(this._config.switch);
    $("illus").addEventListener("click", () => (this._config.tap_action ? this._runAction(this._config.tap_action) : more()));
    $("head").addEventListener("click", more);
    $("stats").addEventListener("click", (ev) => { const t = ev.target.closest("[data-entity]"); if (t) this._moreInfo(t.dataset.entity); });
    $("minus").addEventListener("click", () => this._nudge(-1));
    $("plus").addEventListener("click", () => this._nudge(1));
    this._tilesHtml = null;
    this._built = true;
  }

  _render() {
    if (!this._built) this._build();
    const c = this._config, E = this._el, r = this._resolve();
    const hot = r.status === "heating", cool = r.status === "cooling";
    E.wrap.className = `wrap s-${r.status} m-${r.mode} ${r.relay && !r.offline ? "relay" : ""} ${hot ? "hotting run" : ""} ${cool ? "cooling" : ""} ${hot || cool || r.status === "thermostat" ? "on" : ""}`;
    E.wrap.style.setProperty("--heat", r.heat.toFixed(2));
    E.card.classList.toggle("on", hot || cool);
    E.name.textContent = c.name || this._t("dev_name");

    let status = this._t(`s_${r.status}`);
    if (r.mode === "on" && c.automation && r.relay) status += ` · ${this._t("manual")}`;
    E.status.textContent = this._busyLabel || status;
    let sub = "";
    if (r.status === "thermostat") sub = this._t("thermostat_hint");
    else if (!r.offline && Number.isFinite(r.since)) {
      const ms = Date.now() - r.since;
      sub = ms < 60000 ? this._t(r.relay ? "just_on" : "just_off") : this._t(r.relay ? "on_for" : "off_for", { t: this._dur(ms) });
      if (cool) sub += ` · ${this._t("residual", { r: this._dur(r.left + 59999) })}`;
    }
    E.sub.textContent = sub;

    const alerts = [];
    if (r.offline && this._st(c.switch)) alerts.push(this._t("a_offline"));
    if (c.temperature && r.temp == null) alerts.push(this._t("a_temp"));
    E.alert.hidden = !alerts.length;
    E.alertT.textContent = alerts.join(" · ");

    const tiles = [];
    const unit = (id, d) => this._st(id)?.attributes?.unit_of_measurement || d;
    if (r.temp != null) tiles.push({ e: c.temperature, icon: "mdi:home-thermometer", lbl: this._t("room"), v: this._fmt(r.temp, unit(c.temperature, "°C"), 1) });
    if (r.set != null) tiles.push({ e: c.setpoint, icon: "mdi:thermometer", lbl: this._t("target"), v: this._fmt(r.set, unit(c.setpoint, "°C"), 1) });
    if (r.power != null) tiles.push({ e: c.power, icon: "mdi:flash", lbl: this._t("power"), v: this._fmt(r.power, unit(c.power, "W"), 0) });
    if (r.energy != null) tiles.push({ e: c.energy, icon: "mdi:lightning-bolt", lbl: this._t("energy"), v: this._fmt(r.energy, unit(c.energy, "kWh"), r.energy < 100 ? 2 : 0) });
    const th = tiles.map((t) => `<div class="tile" data-entity="${rdEsc(t.e || "")}"><span class="val">${rdEsc(t.v)}</span><span class="lbl"><ha-icon icon="${t.icon}"></ha-icon>${rdEsc(t.lbl)}</span></div>`).join("");
    if (th !== this._tilesHtml) { E.stats.innerHTML = th; E.stats.className = `stats ${tiles.length === 1 ? "n1" : ""}`; this._tilesHtml = th; }

    // setpoint row: − 20,0 °C +
    const showT = r.set != null && c.show_setpoint !== false && !c.read_only;
    if (showT) {
      E.tv.textContent = this._fmt(r.set, "°C", 1);
      E.target.classList.toggle("pending", this._pendingSet != null);
    }
    E.controls.classList.toggle("closed", !showT);

    E.modes.forEach((el) => el.classList.toggle("active", el.dataset.m === r.mode && !r.offline));
  }

  _ripple(el, ev) {
    const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height);
    const s = document.createElement("span");
    s.className = "ripple";
    s.style.cssText = `width:${d}px;height:${d}px;left:${(ev.clientX || r.left + r.width / 2) - r.left - d / 2}px;top:${(ev.clientY || r.top + r.height / 2) - r.top - d / 2}px`;
    el.appendChild(s);
    setTimeout(() => s.remove(), 650);
  }

  async _press(m, el) {
    const c = this._config;
    if (!this._hass || !RD_MODES[m]) return;
    el.classList.add("busy");
    this._busyLabel = this._t("sending");
    this._pend.mode = { v: m, at: Date.now() };
    this._render();
    const dom = String(c.switch || "").split(".")[0];
    const sdom = ["switch", "input_boolean", "light"].includes(dom) ? dom : "homeassistant";
    try {
      if (m === "auto") {
        // switch the automation back on and let it decide right away (it would otherwise wait for its next trigger)
        await this._hass.callService("automation", "turn_on", { entity_id: c.automation });
        await this._hass.callService("automation", "trigger", { entity_id: c.automation, skip_condition: false });
      } else {
        // manual: pause the automation, or it would switch the relay back
        if (c.automation && this._st(c.automation)?.state === "on") await this._hass.callService("automation", "turn_off", { entity_id: c.automation });
        await this._hass.callService(sdom, m === "on" ? "turn_on" : "turn_off", { entity_id: c.switch });
      }
    } catch (e) {
      console.error("radiator-card:", e);
      delete this._pend.mode;
    } finally {
      setTimeout(() => { el.classList.remove("busy"); this._busyLabel = null; this._render(); }, 600);
      setTimeout(() => this._render(), 6100);
    }
  }

  _nudge(dir) {
    const c = this._config, s = this._st(c.setpoint);
    if (!this._ok(s)) return;
    const a = s.attributes, step = Number(c.step) || 0.5;
    let v = Math.round(((this._pendingSet ?? Number(s.state)) + dir * step) / step) * step;
    v = Number(Math.min(a.max ?? 30, Math.max(a.min ?? 5, v)).toFixed(2));
    this._pendingSet = v;
    this._render();
    clearTimeout(this._sTimer);
    this._sTimer = setTimeout(async () => {
      const dom = c.setpoint.split(".")[0];
      try { await this._hass.callService(dom === "number" ? "number" : "input_number", "set_value", { entity_id: c.setpoint, value: v }); }
      catch (e) { console.error("radiator-card:", e); }
      this._pendingSet = null;
      this._render();
    }, 900);
  }

  async _runAction(a) {
    const type = a.action;
    if (type === "more-info") return this._moreInfo(a.entity || this._config.switch);
    if (type === "navigate") { history.pushState(null, "", a.navigation_path); window.dispatchEvent(new Event("location-changed")); return; }
    if (type === "url") { window.open(a.url_path, "_blank"); return; }
    let svc = a.perform_action || a.service || (type && type !== "perform-action" && type !== "call-service" ? type : null);
    if (!svc) return;
    let data = { ...(a.data || a.service_data || {}) };
    if (/^script\.[^.]+$/.test(svc) && !svc.startsWith("script.turn_")) {
      data = { entity_id: svc, ...(Object.keys(data).length ? { variables: data } : {}) };
      svc = "script.turn_on";
    }
    const [d, s] = svc.split(".");
    return this._hass.callService(d, s, data, a.target);
  }

  _moreInfo(entityId) {
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }
}

// ======================================================================
// Visual editor
// ======================================================================
const RED_TXT = {
  en: {
    name: "Name", switch: "Relay (switch)", setpoint: "Target temperature (input_number / number)", temperature: "Room temperature sensor",
    automation: "Automation that regulates the radiator (optional)", power: "Power sensor (W, optional)", energy: "Energy sensor (kWh, optional)",
    power_threshold: "Heating from (W)", residual_minutes: "Residual heat after switching off (min)", step: "Step for − / + (°C)",
    columns: "Buttons per row", show_setpoint: "Show target temperature control", hide_buttons: "Hide buttons", read_only: "Buttons only show the mode (nothing happens on click)",
    sec_main: "Radiator", sec_power: "Power measurement", sec_behaviour: "Behaviour", sec_layout: "Layout",
    main_hint: "With an automation the card shows Auto / On / Off. On and Off pause the automation so it doesn't switch the relay back; Auto turns it on again and lets it decide straight away.",
    power_hint: "For a Shelly 1PM or a smart plug: below this power the relay is on but the radiator's own thermostat is off.",
  },
  nl: {
    name: "Naam", switch: "Relais (switch)", setpoint: "Doeltemperatuur (input_number / number)", temperature: "Kamertemperatuur-sensor",
    automation: "Automatisering die de radiator regelt (optioneel)", power: "Vermogenssensor (W, optioneel)", energy: "Energiesensor (kWh, optioneel)",
    power_threshold: "Verwarmt vanaf (W)", residual_minutes: "Nawarmte na uitschakelen (min)", step: "Stap voor − / + (°C)",
    columns: "Knoppen per rij", show_setpoint: "Doeltemperatuur-regeling tonen", hide_buttons: "Knoppen verbergen", read_only: "Knoppen tonen alleen de stand (klikken doet niets)",
    sec_main: "Radiator", sec_power: "Vermogensmeting", sec_behaviour: "Gedrag", sec_layout: "Weergave",
    main_hint: "Met een automatisering toont de kaart Auto / Aan / Uit. Aan en Uit zetten de automatisering op pauze, zodat die het relais niet terugschakelt; Auto zet hem weer aan en laat hem meteen beslissen.",
    power_hint: "Voor een Shelly 1PM of slimme stekker: onder dit vermogen staat het relais aan, maar de eigen thermostaat van de radiator uit.",
  },
};
const RED_STYLE = `
.section { margin-top: 20px; }
.section h3 { margin: 0 0 8px; font-size: 15px; font-weight: 500; color: var(--primary-text-color); }
.hint { font-size: 12px; color: var(--secondary-text-color); margin: 0 0 10px; }
`;
// defaults that are left out of the saved config
const RD_DEFAULTS = { power_threshold: 10, residual_minutes: 20, step: 0.5 };

class RadiatorCardEditor extends HTMLElement {
  setConfig(config) { this._config = { ...config }; this._render(); }
  set hass(hass) {
    this._hass = hass;
    this.shadowRoot?.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
    if (!this._built) this._render();
  }
  _t(k) { return (RED_TXT[rdLang(this._hass)] || RED_TXT.en)[k] ?? RED_TXT.en[k] ?? k; }
  _schemas() {
    return {
      main: [
        { name: "name", selector: { text: {} } },
        { name: "switch", selector: { entity: { domain: ["switch", "input_boolean", "light"] } } },
        { name: "setpoint", selector: { entity: { domain: ["input_number", "number"] } } },
        { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
        { name: "automation", selector: { entity: { domain: "automation" } } },
      ],
      power: [
        { name: "power", selector: { entity: { domain: "sensor", device_class: "power" } } },
        { name: "energy", selector: { entity: { domain: "sensor", device_class: "energy" } } },
        { name: "power_threshold", selector: { number: { min: 0, max: 500, step: 1, mode: "box", unit_of_measurement: "W" } } },
      ],
      behaviour: [
        { type: "grid", name: "", schema: [
          { name: "residual_minutes", selector: { number: { min: 0, max: 60, step: 1, mode: "box", unit_of_measurement: "min" } } },
          { name: "step", selector: { number: { min: 0.1, max: 2, step: 0.1, mode: "box", unit_of_measurement: "°C" } } },
        ] },
      ],
      layout: [
        { name: "columns", selector: { number: { min: 1, max: 3, step: 1, mode: "slider" } } },
        { type: "grid", name: "", schema: [{ name: "show_setpoint", selector: { boolean: {} } }, { name: "hide_buttons", selector: { boolean: {} } }] },
        { name: "read_only", selector: { boolean: {} } },
      ],
    };
  }
  _render() {
    if (!this._config) return;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    if (!this._built) {
      this._built = true;
      const sch = this._schemas();
      this.shadowRoot.innerHTML = `<style>${RED_STYLE}</style>
        <div class="section" style="margin-top:0"><h3>${this._t("sec_main")}</h3><p class="hint">${this._t("main_hint")}</p><div id="f-main"></div></div>
        <div class="section"><h3>${this._t("sec_power")}</h3><p class="hint">${this._t("power_hint")}</p><div id="f-power"></div></div>
        <div class="section"><h3>${this._t("sec_behaviour")}</h3><div id="f-behaviour"></div></div>
        <div class="section"><h3>${this._t("sec_layout")}</h3><div id="f-layout"></div></div>`;
      const mk = (host, schema, keys) => {
        const f = document.createElement("ha-form");
        f.hass = this._hass; f.schema = schema; f.data = {};
        f.computeLabel = (s) => this._t(s.name);
        f.addEventListener("value-changed", (ev) => { ev.stopPropagation(); this._patch(ev.detail.value, keys); });
        host.appendChild(f);
        return f;
      };
      const $ = (id) => this.shadowRoot.getElementById(id);
      this._forms = {
        main: mk($("f-main"), sch.main, ["name", "switch", "setpoint", "temperature", "automation"]),
        power: mk($("f-power"), sch.power, ["power", "energy", "power_threshold"]),
        behaviour: mk($("f-behaviour"), sch.behaviour, ["residual_minutes", "step"]),
        layout: mk($("f-layout"), sch.layout, ["columns", "show_setpoint", "hide_buttons", "read_only"]),
      };
    }
    const c = this._config;
    this._forms.main.data = { name: c.name, switch: c.switch, setpoint: c.setpoint, temperature: c.temperature, automation: c.automation };
    this._forms.power.data = { power: c.power, energy: c.energy, power_threshold: c.power_threshold ?? RD_DEFAULTS.power_threshold };
    this._forms.behaviour.data = { residual_minutes: c.residual_minutes ?? RD_DEFAULTS.residual_minutes, step: c.step ?? RD_DEFAULTS.step };
    this._forms.layout.data = { columns: c.columns, show_setpoint: c.show_setpoint !== false, hide_buttons: !!c.hide_buttons, read_only: !!c.read_only };
  }
  _patch(v, keys) {
    const c = { ...this._config };
    keys.forEach((k) => {
      let val = v[k];
      if (k === "show_setpoint") val = val === false ? false : undefined;
      if (k === "hide_buttons" || k === "read_only") val = val ? true : undefined;
      if (k in RD_DEFAULTS && val !== "" && val != null && Number(val) === RD_DEFAULTS[k]) val = undefined; // default → omit
      if (val === "" || val == null) delete c[k]; else c[k] = val;
    });
    const { type, ...rest } = c;
    this._config = { type, ...rest };
    this._render();
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
  }
}

customElements.define("radiator-card-editor", RadiatorCardEditor);
customElements.define("radiator-card", RadiatorCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "radiator-card", name: "Oil radiator card", description: "Animated electric / oil-filled radiator behind a smart relay: Auto / On / Off, target temperature, room temperature, optional power", preview: true });
console.info(`%c RADIATOR-CARD %c ${RD_VERSION} `, "color:#fff;background:#ff7043;font-weight:700", "color:#ff7043");
