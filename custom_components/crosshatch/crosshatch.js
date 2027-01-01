// Crosshatch - the part a Home Assistant theme can't do by itself: hatching, black tiles, black icons, charts.
// Works only while the Crosshatch theme is on; with any other theme it draws nothing.
(() => {
  if (window.crosshatch) return;
  window.crosshatch = true;
  const html = document.documentElement;
  const read = (name) => getComputedStyle(html).getPropertyValue(name).trim();

  // Safari and the Home Assistant apps for iPhone, iPad and Mac. It takes a filter only from the same part of the page
  const SAFARI = CSS.supports("-webkit-hyphens", "none") && !window.chrome && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Android/.test(navigator.userAgent);

  // ---- Patterns -------------------------------------------------------------------------------------------------
  // Drawn pixel by pixel, and sized to whole screen pixels, so that no line is ever smoothed into grey.
  // Each one is a small square: 1 = ink
  const diagonal = (size, width, flip) => Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => +(((flip ? x - y : x + y) % size + size) % size < width)));
  const cross = (size) => diagonal(size, 1).map((row, y) => row.map((v, x) => v | diagonal(size, 1, true)[y][x]));
  const PATTERNS = {
    hatch: diagonal(6, 1), back: diagonal(6, 1, true), cross: cross(8), dense: diagonal(4, 2),
    lines: Array.from({ length: 4 }, (_, y) => Array(4).fill(+(y === 0))),
    bars: Array.from({ length: 4 }, () => [1, 0, 0, 0]),
    dots: [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 1, 0], [0, 0, 0, 0]],
    checker: [[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 1], [0, 0, 1, 1]],
    dither: [[1, 0], [0, 1]],
  };
  // Lines: solid, dashes, round dots, dash-dot, thick, short dashes, thick dashes, dash-dot-dot, wide dots. [pattern, width, round]
  const DASH = [[[], 2], [[9, 5], 2], [[0.1, 5.5], 3.2, true], [[10, 4, 2, 4], 2], [[], 4], [[4, 3], 2], [[10, 5], 4], [[9, 3, 2, 3, 2, 3], 2], [[0.1, 9], 4, true]];
  const dash = (g, n) => {
    const [pattern, width, round] = DASH[Math.max(0, n - 1) % DASH.length];
    g.setLineDash(pattern); g.lineWidth = width; g.lineCap = round ? "round" : "butt"; g.lineJoin = "round";
  };
  const C = CanvasRenderingContext2D.prototype, { fill, stroke, fillRect, fillText, strokeText, strokeRect } = C;
  const SHADES = { 0: "solid", 1: "solid", 2: "hatch", 3: "dots", 4: "back", 5: "cross", 6: "lines", 7: "checker", 8: "bars", 9: "dense", 10: "empty", 11: "dots", 12: "cross" };
  const unit = () => Math.max(1, Math.round(devicePixelRatio));   // screen pixels per pattern pixel
  const tile = (name, ink) => {
    const u = unit(), c = document.createElement("canvas");
    // On a dense screen the slanted lines use every screen pixel, so they are clean strokes and not little steps
    const fine = { hatch: [6, 1, 0], back: [6, 1, 1], cross: [8, 1, 2], dense: [4, 2, 0] }[name], n = fine && fine[0] * u, w = fine && Math.round(fine[1] * u * 1.3);
    const on = (x, y) => (fine[2] !== 1 && (x + y) % n < w) || (fine[2] > 0 && (((x - y) % n) + n) % n < w);
    const p = fine && u > 1 ? Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => +on(x, y))) : PATTERNS[name];
    if (fine && u > 1) { c.width = c.height = n; const g = c.getContext("2d"); g.fillStyle = ink; p.forEach((row, y) => row.forEach((v, x) => v && fillRect.call(g, x, y, 1, 1))); return c; }
    c.width = p[0].length * u; c.height = p.length * u;
    const g = c.getContext("2d"); g.fillStyle = ink;
    p.forEach((row, y) => row.forEach((v, x) => v && g.fillRect(x * u, y * u, u, u)));
    return c;
  };

  // ---- Styles ---------------------------------------------------------------------------------------------------
  // --ch-ink and --ch-paper swap inside a black tile, so everything in it turns around by itself
  const names = ["hatch", "dots", "dither"];   // the other patterns are for charts
  const image = (n, colour) => {
    const one = tile(n, colour), d = devicePixelRatio;
    // Browsers round sizes to 1/64 px. On a screen scale like 1.3 that blurs the pattern, so repeat it until the size fits
    const off = (k) => Math.max(...[one.width, one.height].map((v) => Math.abs((v * k / d) * 64 - Math.round((v * k / d) * 64)) / k));
    let k = 1; for (let i = 2; i <= 32 && off(k) > 1e-6; i++) if (off(i) < off(k)) k = i;
    const c = document.createElement("canvas"); c.width = one.width * k; c.height = one.height * k;
    const g = c.getContext("2d"); g.fillStyle = g.createPattern(one, "repeat"); fillRect.call(g, 0, 0, c.width, c.height);
    return `url(${c.toDataURL()}) 0 0 / ${c.width / d}px ${c.height / d}px`;
  };
  // Filters that turn pictures into ink. A filter can't read our colours, so it draws black on white and the dark theme
  // turns it around at the end
  const same = (f) => ["R", "G", "B"].map((c) => `<feFunc${c} type="discrete" tableValues="${f}"/>`).join("");
  const steps = (test) => same(Array.from({ length: 100 }, (_, i) => +test((i + 0.5) / 100)).join(" "));
  const grey = (row) => `<feColorMatrix in="SourceGraphic" values="${`${row} `.repeat(3)}0 0 0 0 1"`;
  // A repeated square of points [x, y, colour], on paper. Built from plain floods: a picture inside a filter works only in Chromium
  const repeat = (size, points, name) => {
    const s = unit() / devicePixelRatio, at = (x, y, n) => `x="${x * s}" y="${y * s}" width="${n * s}" height="${n * s}"`;
    return `<feFlood ${at(0, 0, size)} flood-color="#fff" result="${name}p"/>${points.map(([x, y, c], i) => `<feFlood ${at(x, y, 1)} flood-color="${c}" result="${name}${i}"/>`).join("")}
      <feMerge ${at(0, 0, size)}><feMergeNode in="${name}p"/>${points.map((_, i) => `<feMergeNode in="${name}${i}"/>`).join("")}</feMerge><feTile result="${name}"/>`;
  };
  const inkOf = (n) => PATTERNS[n].flatMap((row, y) => row.flatMap((v, x) => (v ? [[x, y, "#000"]] : [])));
  const filter = (body, dark) => `${body}${dark ? `<feComponentTransfer>${same("1 0")}</feComponentTransfer>` : ""}`;
  // Home Assistant's map has few colours, told apart by how much blue they have: sea, roads, buildings. Names by brightness
  const mapFilter = (dark) => {
    const seen = `
      ${grey(dark ? "-1 0 1 0 .5" : "1 0 -1 0 .5")} result="tint"/>${grey(".2 .4 .4 0 0")} result="light"/>
      <feComponentTransfer in="tint" result="noSea">${steps(dark ? (v) => v < 0.77 : (v) => v > 0.4)}</feComponentTransfer>
      <feComponentTransfer in="tint" result="noRoad">${steps(dark ? (v) => v < 0.64 || v > 0.76 : (v) => v < 0.73)}</feComponentTransfer>
      <feComponentTransfer in="light" result="noName">${steps(dark ? (v) => v < 0.42 : (v) => v > 0.62)}</feComponentTransfer>`;
    // Safari can't repeat a pattern in a filter: there the sea is a hole, and the hatching behind the map shows through
    if (SAFARI) {
      const flat = (v) => `0 0 0 0 ${v} `.repeat(3), land = dark ? 0 : 1;
      return `${seen}<feColorMatrix in="noSea" values="${flat(land)}1 0 0 0 0" result="land"/>
        <feBlend in="noRoad" in2="noName" mode="multiply" result="lines"/><feColorMatrix in="lines" values="${flat(1 - land)}-1 0 0 0 1" result="drawn"/>
        <feMerge><feMergeNode in="land"/><feMergeNode in="drawn"/></feMerge>`;
    }
    return filter(`${seen}${repeat(6, inkOf("hatch"), "lines")}${repeat(4, inkOf("dots"), "points")}
      <feComponentTransfer in="tint" result="noHouse">${steps((v) => dark || v < 0.62 || v > 0.72)}</feComponentTransfer>
      <feBlend in="noSea" in2="lines" mode="lighten" result="a"/><feBlend in="noHouse" in2="points" mode="lighten" result="b"/>
      <feBlend in="a" in2="b" mode="multiply"/><feBlend in2="noRoad" mode="multiply"/><feBlend in2="noName" mode="multiply"/>`, dark);
  };
  const FILTERS = { map: mapFilter };
  const svgFilter = (name, dark) => `<filter id="crosshatch-${name}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">${FILTERS[name](dark)}</filter>`;
  const useFilter = (name, dark) => SAFARI ? `url(#crosshatch-${name})`
    : `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg">${svgFilter(name, dark)}</svg>`)}#crosshatch-${name}")`;
  const SWAP = `--ch-ink: var(--crosshatch-paper); --ch-paper: var(--crosshatch-ink); ${names.map((n) => `--ch-${n}: var(--ch-not-${n});`).join(" ")}`;
  // Sliders and selectors keep their own paper, also on a black tile: ink always means "this much" and "this one"
  const KEEP = `--ch-ink: var(--crosshatch-ink); --ch-paper: var(--crosshatch-paper); ${names.map((n) => `--ch-${n}: var(--ch-yes-${n});`).join(" ")}
      --primary-text-color: var(--ch-ink); --disabled-color: var(--ch-paper); color: var(--ch-ink);`;
  const ON_INK = `${SWAP} --ch-edge: var(--crosshatch-paper); --primary-text-color: var(--ch-ink); --secondary-text-color: var(--ch-ink); --state-icon-color: var(--ch-ink);
      --primary-color: var(--ch-ink); --disabled-color: var(--ch-paper); --divider-color: var(--ch-ink); --accent-color: var(--ch-ink);`;
  const swatch = (n, bars) => {
    const u = unit(), c = document.createElement("canvas"); c.width = 30 * u; c.height = 14 * u;
    const g = c.getContext("2d"); g.scale(u, u); g.strokeStyle = ink;
    if (bars) {
      const name = SHADES[n]; g.lineWidth = 2;
      if (name !== "empty") { g.fillStyle = name === "solid" ? ink : g.createPattern(tile(name, ink), "repeat"); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); fillRect.call(g, 4 * u, u, 22 * u, 12 * u); g.restore(); }
      strokeRect.call(g, 4, 1, 22, 12);
    } else { dash(g, n); g.beginPath(); g.moveTo(1, 7); g.lineTo(29, 7); stroke.call(g); }
    return `url(${c.toDataURL()})`;
  };
  const icon = (path) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${path}"/></svg>`)}") center / contain no-repeat`;
  // Names of colours by their place on the wheel, from red (0) clockwise
  const WORDS = {
    en: "Red Orange Yellow Green Cyan Blue Violet Pink White Warm Cool Peach Cream", de: "Rot Orange Gelb Grün Cyan Blau Violett Pink Weiß Warm Kühl Pfirsich Creme", fr: "Rouge Orange Jaune Vert Cyan Bleu Violet Rose Blanc Chaud Froid Pêche Crème",
    es: "Rojo Naranja Amarillo Verde Cian Azul Violeta Rosa Blanco Cálido Frío Melocotón Crema", it: "Rosso Arancio Giallo Verde Ciano Blu Viola Rosa Bianco Caldo Freddo Pesca Crema", nl: "Rood Oranje Geel Groen Cyaan Blauw Violet Roze Wit Warm Koel Perzik Crème",
    pt: "Vermelho Laranja Amarelo Verde Ciano Azul Violeta Rosa Branco Quente Frio Pêssego Creme", pl: "Czerwony Pomarańcz Żółty Zielony Cyjan Niebieski Fiolet Różowy Biały Ciepły Zimny Brzoskwinia Kremowy", bg: "Червено Оранжево Жълто Зелено Циан Синьо Виолет Розово Бяло Топло Студено Праскова Кремаво",
  };
  const words = () => (WORDS[html.lang.slice(0, 2)] || WORDS.en).split(" ");
  // Pale warm tints have their own names, or three lamp favourites in a row would all say "Orange"
  const colourName = (h, s) => words()[s < 15 ? 8 : h >= 15 && h < 75 && s < 30 ? 12 : h >= 15 && h < 45 && s < 60 ? 11 : h < 15 || h >= 345 ? 0 : h < 45 ? 1 : h < 75 ? 2 : h < 165 ? 3 : h < 195 ? 4 : h < 255 ? 5 : h < 290 ? 6 : 7];
  const wheel = (ink, paper) => {
    const at = (deg, radius) => [200 + Math.cos(deg * Math.PI / 180) * radius, 200 + Math.sin(deg * Math.PI / 180) * radius].map((v) => v.toFixed(1));
    const ticks = Array.from({ length: 120 }, (_, i) => `M${at(i * 3, 196)}L${at(i * 3, i % 5 ? 184 : 174)}`).join("");
    const names = [[0, 0], [30, 1], [60, 2], [120, 3], [180, 4], [240, 5], [275, 6], [320, 7]].map(([deg, n]) => { const [x, y] = at(deg, 132); return `<text x="${x}" y="${y}">${words()[n]}</text>`; }).join("");
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><circle cx="200" cy="200" r="197.5" fill="${paper}" stroke="${ink}" stroke-width="4"/><path d="${ticks}" stroke="${ink}" stroke-width="2"/><circle cx="200" cy="200" r="34" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="5 5"/><g font-family="Roboto,Helvetica,Arial,sans-serif" font-size="21" font-weight="500" text-anchor="middle" dominant-baseline="central" fill="${ink}">${names}<text x="200" y="200" font-size="17">${words()[8]}</text></g></svg>`)}")`;
  };
  const ruler = (ink) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 320" preserveAspectRatio="none"><path d="${Array.from({ length: 31 }, (_, i) => { const y = 10 + i * 10, w = i % 5 ? 9 : 18; return `M2 ${y}h${w}M128 ${y}h-${w}`; }).join("")}" stroke="${ink}" stroke-width="2"/><g font-family="Roboto,Helvetica,Arial,sans-serif" font-size="17" font-weight="500" text-anchor="middle" fill="${ink}"><text x="65" y="40">${words()[9]}</text><text x="65" y="292">${words()[10]}</text></g></svg>`)}")`;
  const LEGEND = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const css = (ink, paper) => `
    html {
      --ch-ink: var(--crosshatch-ink); --ch-paper: var(--crosshatch-paper); --ch-edge: var(--crosshatch-ink);
      --ch-scrim: ${image("checker", ink)};
      --ch-logo: grayscale(1) brightness(.62) contrast(12)${ink.startsWith("#f") ? " invert(1)" : ""};
      --ch-white-logo: grayscale(1) contrast(12)${ink.startsWith("#f") ? "" : " invert(1)"}; --ch-shape: brightness(0)${ink.startsWith("#f") ? " invert(1)" : ""}; --ch-invert: ${ink.startsWith("#f") ? "invert(1)" : "none"};
      ${names.map((n) => `--ch-yes-${n}: ${image(n, ink)}; --ch-${n}: var(--ch-yes-${n}); --ch-not-${n}: ${image(n, paper)};`).join("")}
    }

    /* Cards. Off = paper with an outline, on = ink, no answer = dashed */
    ha-card, ha-card * { transition: none !important; }
    ha-tile-icon { --tile-icon-opacity: 0; --tile-icon-hover-opacity: 0; }
    :host(hui-toggle-group-card) ha-card {
      background: var(--crosshatch-paper); border: 2px solid var(--crosshatch-ink); box-shadow: var(--ha-card-box-shadow);
    }
    ha-card.active[style*="--tile-color"]:where(:not([style*="--state-sensor-battery"])), ha-card.type-button.active,
    :host(hui-toggle-group-card) ha-card[style*="--tile-color"] {
      ${ON_INK} --tile-color: var(--ch-ink) !important; color: var(--ch-ink);
      background: var(--crosshatch-ink) !important; box-shadow: var(--crosshatch-tile-shadow);
    }
    /* The tile of the page you're on (here-tile-* in the theme) is only known by its paper-coloured text: that adds the line above the shadow */
    :is(:host(hui-button-card), :host(hui-area-card)) ha-card:not(.active) {
      box-shadow: 0 1px 0 0 rgb(from var(--primary-text-color) ${ink.startsWith("#f") ? "0 0 0 / calc(1 - r / 255)" : "255 255 255 / calc(r / 255)"}),
        0 4px 0 -3px var(--crosshatch-ink), 0 5px 0 -3px rgb(from var(--primary-text-color) ${ink.startsWith("#f") ? "255 255 255 / calc(1 - r / 255)" : "0 0 0 / calc(r / 255)"});
    }
    ha-card:has(ha-tile-icon[data-state="unavailable"]) { border-style: dashed !important; box-shadow: none !important; }
    :host(hui-heading-card) ha-card, ha-card.text-only { background: none !important; border: none !important; box-shadow: none !important; }
    ha-badge.active[style*="--badge-color"] {
      ${ON_INK} --badge-color: var(--ch-ink) !important; --ha-card-background: var(--crosshatch-ink); --ha-card-box-shadow: var(--crosshatch-tile-shadow);
    }
    ha-state-icon[style], state-badge { color: var(--ch-ink) !important; filter: none !important; }
    :host(hui-button-card) ha-state-icon[style] { color: var(--primary-text-color) !important; }

    /* Behind popups: every second square is black */
    dialog::backdrop { background: var(--ch-scrim) !important; image-rendering: pixelated; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }

    /* Sidebar and page tabs: the open page is inverted */
    :host(ha-sidebar) ha-list-item-button.selected {
      position: relative; z-index: 0;
      --sidebar-selected-icon-color: var(--crosshatch-paper); --sidebar-selected-text-color: var(--crosshatch-paper);
    }
    :host(ha-sidebar) ha-list-item-button.selected::before { background-color: var(--crosshatch-ink) !important; opacity: 1 !important; z-index: -1; }
    :host(ha-sidebar):host-context(ha-drawer[type="modal"])::after {
      content: ""; position: fixed; inset: 0; left: var(--ha-sidebar-width, 256px); pointer-events: none;
      background: var(--ch-scrim);
    }
    ha-tab-group-tab { opacity: 1 !important; }
    ha-tab-group-tab[active] { background: var(--crosshatch-ink); color: var(--crosshatch-paper) !important; clip-path: inset(6px 4px round 10px); }
    ha-tab-group-tab[active]::part(base) { color: var(--crosshatch-paper) !important; }
    ha-tab-group::part(scroll-button) { background: var(--crosshatch-paper) !important; clip-path: inset(0 0 3px 0); }

    /* Icons, people and logos */
    :host(ha-logo-svg) path { fill: var(--ch-ink) !important; }
    :host(ha-logo-svg) path:nth-of-type(2) { fill: var(--ch-paper) !important; }
    img[src][data-crosshatch="white"] { filter: var(--ch-white-logo) !important; }
    img[src*="/static/icons/ohf"] { filter: var(--ch-shape) !important; }
    :host(ha-select-box) img { filter: ${Array(4).fill(`drop-shadow(0 0 0 ${ink})`).join(" ")}; }
    :host(ha-icon-button-toolbar), :host(ha-icon-button-toolbar) * { outline: none !important; }
    :host(ha-code-editor) .cm-editor { border: 2px solid var(--ch-ink); border-radius: 8px; overflow: hidden; }
    :host(ha-code-editor) .cm-gutters { border-inline-end: 1px solid var(--ch-ink) !important; }
    :host(ha-code-editor) .cm-gutters * { color: var(--ch-ink) !important; }
    .cm-activeLine, .cm-activeLineGutter { background: none !important; }
    html { font-variant-emoji: text; }
    .icon-background, [slot="start"][style*="background-color"][style*="border-radius"] {
      background-color: var(--ch-ink) !important; color: var(--ch-paper) !important;
    }
    ha-app-icon[style*="--app-icon-background-color"] { --app-icon-background-color: var(--ch-ink) !important; }
    img[src*="/api/brands/"], img[src*="/addons/"], state-badge[style*="/api/brands/"], state-badge[style*="/addons/"] { filter: var(--ch-logo) !important; }
    :host(ha-user-badge) .initials { background: var(--ch-paper) !important; color: var(--ch-ink) !important; border: 2px solid var(--ch-ink); }

    :is(ha-control-slider, ha-control-select, ha-control-switch) { ${KEEP} }
    :host(ha-control-slider) .slider, :host(ha-control-select) .container, :host(ha-control-switch) .switch { background: var(--ch-paper); }
    /* No layer of their own: on a screen scale like 1.25 it lands between pixels and blurs the hatching */
    :host(ha-control-slider) .slider, :host(ha-control-select) .container, :host(ha-control-switch) .switch { transform: none !important; position: relative; isolation: isolate; }

    /* Sliders: ink for the value, hatching for the rest, and an outline */
    :host(ha-control-slider) .slider::after { box-shadow: inset 0 0 0 2px var(--ch-edge) !important; z-index: 1; }
    :host(ha-control-slider) .slider .slider-track-background { background: var(--ch-hatch) !important; opacity: 1 !important; image-rendering: pixelated; }
    :host(ha-control-slider) .slider .slider-track-bar { background: var(--ch-ink) !important; transition: none !important; }
    :host(ha-control-slider) .slider .slider-track-bar::after { background: var(--ch-paper) !important; }
    :host(ha-control-slider) .slider .slider-track-cursor::after { background: var(--ch-ink) !important; }
    :host(ha-slider) #track { background: var(--ch-paper) !important; box-shadow: 0 0 0 1px var(--ch-ink); }
    :host(ha-slider) #indicator { background: var(--ch-ink) !important; }

    /* Lamp colours, for screens without colour: names and degrees instead of swatches */
    :host(ha-favorite-color-button) { width: auto !important; min-width: 74px; }
    :host(ha-favorite-color-button) button { background: var(--ch-paper) !important; border: 2px solid var(--ch-ink) !important; padding: 0 12px !important; filter: none !important; }
    :host(ha-favorite-color-button) button::after { content: attr(data-crosshatch); color: var(--ch-ink); font: 500 14px/1 var(--ha-font-family-body); white-space: nowrap; }
    :host(ha-more-info-light-favorite-colors), ha-more-info-light-favorite-colors, :host(ha-more-info-favorites) { --favorite-items-max-width: 360px; }
    .wheel { border-radius: 0 !important; background: var(--ch-ink) !important; filter: none !important; width: 24px !important; height: 24px !important; margin: 2px; }
    .wheel.color { -webkit-mask: ${icon("M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z")}; }
    .wheel.color-temp { -webkit-mask: ${icon("M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 4A1 1 0 0 1 13 5V8H11V5A1 1 0 0 1 12 4Z")}; }
    ha-icon-button-toggle[selected] .wheel { background: var(--ch-paper) !important; }
    :host(ha-hs-color-picker) canvas { opacity: 0; }
    :host(ha-hs-color-picker) .container { background: ${wheel(ink, paper)} center / contain no-repeat; }
    :host(ha-hs-color-picker) circle { fill: none !important; stroke: var(--ch-ink) !important; stroke-width: 5 !important; filter: none !important; }
    :host(light-color-temp-picker) ha-control-slider { --ch-hatch: ${ruler(ink)} center / 100% 100% no-repeat; }
    :host(ha-icon-button-group) .thumb { background: var(--ch-ink) !important; }

    /* Dials: the rest of the ring is fine cut lines, like an engraved gauge */
    :host(ha-control-circular-slider) .background {
      stroke: var(--ch-ink) !important; opacity: 1 !important; stroke-linecap: butt !important; stroke-dasharray: 1.5px 4.5px;
    }
    :host(ha-control-circular-slider) :is(.value, .low, .high) { stroke: var(--ch-ink) !important; }
    :host(ha-control-circular-slider) :is(.arc-clear, .arc-current) { stroke: var(--ch-paper) !important; }
    :host(ha-control-circular-slider) .target { stroke: var(--ch-paper) !important; }
    :host(ha-control-circular-slider) .target-border { stroke: var(--ch-ink) !important; }
    ha-control-circular-slider::after { display: none !important; }
    :host(ha-gauge) .levels-base { stroke: var(--ch-ink) !important; stroke-dasharray: .7 2; }
    :host(ha-gauge) .value { stroke: var(--ch-ink) !important; transition: none !important; }
    :host(ha-gauge) .level { stroke: var(--ch-ink) !important; stroke-dasharray: .7 2; }
    :host(ha-gauge) .level:nth-of-type(3) { stroke-dasharray: 1.3 1.3; }
    :host(ha-gauge) .level:nth-of-type(n + 4) { stroke-dasharray: none; }
    :host(ha-gauge) .needle { fill: var(--ch-ink) !important; stroke: var(--ch-paper) !important; stroke-width: 2.5; }

    /* Buttons and selectors inside cards and popups: an outline instead of a grey field */
    :host(ha-control-button) .button, :host(ha-control-number-buttons) .value, :host(ha-control-select-menu) .select-anchor,
    :host(ha-control-switch) .switch { border: 2px solid currentColor !important; }
    :host(ha-control-button) .button::before, :host(ha-control-number-buttons) .value::before { opacity: 0 !important; }
    :host(ha-control-select-menu) .select-anchor::before { opacity: 0 !important; }
    :host(ha-control-button:is(.colored, .active)) .button { background: var(--ch-ink) !important; color: var(--ch-paper) !important; border-color: var(--ch-ink) !important; }
    :host(hui-button-heading-badge) ha-control-button { --control-button-border-radius: 999px; }
    :host(ha-control-select) .container::before {
      background: none !important; opacity: 1 !important; box-sizing: border-box; border: 2px solid var(--ch-edge);
    }
    :host(ha-control-select) .option::before { background: var(--ch-ink) !important; transition: none !important; }
    :host(ha-control-select) .option:not(.selected):hover::before { opacity: 0 !important; }
    :host(ha-control-select) .option.selected { color: var(--ch-paper) !important; }
    :host(ha-control-switch) .switch .background { background: var(--ch-hatch) !important; opacity: 1 !important; image-rendering: pixelated; }
    :host(ha-control-switch) .switch[checked] .background { background: var(--ch-paper) !important; }
    :host(ha-control-switch) .switch .button { background: var(--ch-ink) !important; color: var(--ch-paper) !important; }
    :host(ha-button[appearance~="filled"]) .button { border: 2px solid currentColor !important; }

    /* What you can't press now: a dashed outline. Bare icons get the fine dots of the first Macs instead of grey */
    :host(ha-button) { opacity: 1 !important; }
    :host(ha-button) .button.disabled { border: var(--ch-off, 2px dashed currentColor) !important; }
    :host(ha-icon-button) { --ch-off: 0; }
    :host(ha-icon-button) button[disabled], :host(ha-control-button) .button:disabled slot,
    :host(ha-icon-button[disabled]) ha-button, .disabled > ha-svg-icon { opacity: 1 !important; -webkit-mask: var(--ch-dither); mask: var(--ch-dither); }

    /* Fields: an outline all around */
    :host(ha-input) wa-input::part(base), :host(ha-picker-field) .field, :host(ha-textarea) wa-textarea::part(base) {
      background: var(--ch-paper) !important; border: 2px solid var(--ch-ink) !important; border-radius: 8px !important; box-sizing: border-box;
    }
    :host(ha-input[appearance="material"]) ::part(base)::after, :host(ha-picker-field) .field::after { display: none !important; }
    :host(ha-input) wa-input::part(input)::placeholder { color: var(--ch-ink) !important; }

    /* Notes: a band at the left says how serious it is */
    :host(ha-alert) .issue-type { border: 2px solid var(--ch-ink); border-radius: 8px; padding-inline-start: 18px !important; }
    :host(ha-alert) .issue-type::after {
      opacity: 1 !important; border-radius: 0 !important; inset: 0 auto 0 0 !important; width: 10px; border-inline-end: 2px solid var(--ch-ink);
      background: var(--ch-dots) !important; image-rendering: pixelated;
    }
    :host(ha-alert) .issue-type.success::after { background: var(--ch-paper) !important; }
    :host(ha-alert) .issue-type.warning::after { background: var(--ch-hatch) !important; }
    :host(ha-alert) .issue-type.error::after { background: var(--ch-ink) !important; }

    /* Small charts: a sharp line over a hatched area */
    :host(hui-graph-base) rect { fill: var(--ch-ink) !important; }
    :host(hui-graph-base) mask:first-of-type + rect { fill: url(#crosshatch-area) !important; }
    :host(hui-graph-base) :is(.line, .fill) { opacity: 1 !important; }

    /* Chart names: instead of a tick, the line or pattern to look for */
    :host(ha-chart-base) .legend-toggle[aria-pressed="true"] ha-svg-icon { width: 30px !important; height: 14px !important; color: transparent !important; }
    ${LEGEND.map((n) => {
      const codes = [`rgb(0, 0, ${n})`, `#00000${n.toString(16)}`, `rgb(255, 255, ${255 - n})`, `#ffff${(255 - n).toString(16)}`];
      const at = `.legend-toggle[aria-pressed="true"] ha-svg-icon:is(${codes.map((c) => `[style*="${c}" i]`).join(", ")})`;
      return `:host(ha-chart-base) ${at} { background: ${swatch(n)} center / 30px 14px no-repeat; } :host(ha-chart-base[data-crosshatch="bars"]) ${at} { background-image: ${swatch(n, true)}; }`;
    }).join(" ")}

    ${LEGEND.map((n) => `:host(ha-chart-tooltip-marker:is([style*="rgb(0, 0, ${n})"], [style*="rgb(255, 255, ${255 - n})"])) { background: ${swatch(n)} center / 30px 14px no-repeat !important; width: 30px !important; height: 14px !important; border-radius: 0 !important; }`).join(" ")}
    :host(hui-entity-card) .info, :host(hui-sensor-card) .info { text-shadow: ${[-2, 0, 2].flatMap((x) => [-2, 0, 2].map((y) => `${x}px ${y}px 0 var(--ch-paper)`)).join(", ")}; }

    /* Weather: a sun with rays, a light cloud in front of a dark one */
    .cloud-front { fill: var(--ch-paper) !important; stroke: var(--ch-ink); stroke-width: 1px; }
    .sun { fill: var(--ch-ink) !important; stroke: var(--ch-ink); stroke-width: 5.6px; stroke-dasharray: 1.05 2.09; paint-order: stroke; transform-box: fill-box; transform-origin: center; transform: scale(.8); }
    svg:has(> .sun), svg:has(.sun) { overflow: visible; }
    .moon, .cloud-back, .rain, .snow { fill: var(--ch-ink) !important; stroke: none !important; }

    /* Map: drawn in ink by drawMap. Only the simple map for old screens, made of pictures, needs the filter */
    :host(ha-map) path[fill-opacity="0.2"] { fill-opacity: 0; }   /* zones on the simple map, for browsers without WebGL */
    :host(ha-map) #map { background: ${SAFARI ? "var(--ch-hatch), " : ""}var(--crosshatch-paper) !important; }
    :host(ha-map) .leaflet-tile-pane { filter: ${useFilter("map", ink.startsWith("#f"))} !important; }
    :host(ha-map) .maplibregl-ctrl-group { background: var(--ch-paper) !important; border: 2px solid var(--ch-ink); box-shadow: none !important; }
    :host(ha-map) ha-icon-button { background: var(--ch-paper); border: 2px solid var(--ch-ink); border-radius: 8px; box-sizing: border-box; }
    :host(ha-map) .maplibregl-ctrl-icon { filter: var(--ch-invert) !important; }
    :host(ha-map) .maplibregl-ctrl-attrib { background: var(--ch-paper) !important; color: var(--ch-ink) !important; }
    :host(ha-map) .maplibregl-marker [style*="background-color"], :host(ha-map) .leaflet-marker-icon [style*="background-color"] { background-color: var(--ch-ink) !important; color: var(--ch-paper) !important; }
    :host(ha-map) .cluster-bubble, .cluster-bubble { border: 2px solid var(--ch-ink); filter: none !important; }
    :host(hui-map-overview) .tabs { border: 2px solid var(--ch-ink); }
    :host(hui-map-overview) .tabs .pill { background: var(--ch-ink) !important; box-shadow: none !important; }
    :host(hui-map-overview) .tabs button[aria-selected="true"] { color: var(--ch-paper) !important; }
    :host(hui-map-overview) .avatar { border: 2px solid var(--ch-ink); }
    :host(ha-entity-marker) .marker { border: 2px solid var(--ch-ink) !important; box-sizing: border-box; }
    :host(ha-entity-marker) :is(.tail, .dot) { background: var(--ch-ink) !important; }

    /* Calendar: every calendar is ink */
    [style*="--icon-primary-color"] { --icon-primary-color: var(--ch-ink) !important; }
    .ha-fc-event { --fc-event-color: var(--ch-ink) !important; --fc-event-contrast-color: var(--ch-paper) !important; }
    .ha-fc-row-event:not(.ha-fc-dot-event) { background: var(--ch-ink) !important; border-color: var(--ch-ink) !important; color: var(--ch-paper) !important; }
    .ha-fc-dot { border-color: var(--ch-ink) !important; background: var(--ch-ink) !important; }

    /* Drawings of blinds, robots and mowers. What covers the window is solid ink, the glass stays paper */
    :host(ha-state-control-cover) .control {
      border-radius: 30px !important;
      background: url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M118 168l44-44M138 170l26-26M112 150l16-16" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/></svg>`)}") center / 100% 100% no-repeat;
    }
    :host(ha-state-control-cover) .frame { fill: none; stroke: var(--ch-ink); stroke-width: 2.5; }
    :host(ha-state-control-cover) .opening-edge { stroke: var(--ch-ink); stroke-width: 2; }
    :host(ha-state-control-cover) rect[fill^="url(#sky"] { fill: none; }
    :host(ha-state-control-cover) .fabric { fill: var(--ch-ink); filter: none; }
    :host(ha-state-control-cover) :is(.lift, .stripe, .cord) { display: none; }
    :host(ha-state-control-cover) :is(.metal, .bottom-bar) { fill: var(--ch-ink); opacity: 1; }
    :host(ha-state-control-cover) :is(.seam, .slot) { fill: var(--ch-paper); opacity: 1; }
    :host(ha-state-control-cover) .slat-line { stroke: var(--ch-paper); }
    :host(ha-state-control-cover) .gauge-rail { fill: var(--ch-paper); stroke: var(--ch-ink); stroke-width: 2; }
    :host(ha-state-control-cover) .gauge-ball { fill: var(--ch-ink); filter: none; }
    :host(ha-state-control-cover) .knob-handle { fill: var(--ch-ink); stroke: var(--ch-paper); stroke-width: 3; filter: none !important; }
    :host(ha-state-control-cover) .knob-chevron { stroke: var(--ch-paper); stroke-width: 2.5; }
    :host(ha-state-control-cover) .chevron { stroke: var(--ch-ink); }
    :host(ha-state-control-cover) .target-line { stroke: var(--ch-ink) !important; stroke-dasharray: 5 4; filter: none !important; }
    .panel-shadow { display: none; }
    :host(:is(ha-state-control-vacuum-status, ha-state-control-lawn_mower-status)) svg :is([opacity^="0.0"], [opacity^="0.1"], [opacity^="0.2"]) { display: none; }
    :host(:is(ha-state-control-vacuum-status, ha-state-control-lawn_mower-status)) svg :is([opacity^="0.3"], [opacity^="0.4"], [opacity^="0.5"], [opacity^="0.6"], [opacity^="0.7"], [opacity^="0.8"]) { opacity: 1; }

    /* Media pages */
    ha-media-browser-thumbnail, .brand-image { filter: var(--ch-logo); }
    .icon-holder ha-svg-icon, .children ha-svg-icon { color: var(--ch-ink) !important; }
    :host(hui-media-control-card) .image, :host(more-info-media_player) .cover-image { filter: grayscale(1) contrast(1.3) !important; }

    /* Music: no colours taken from the cover. The cover itself stays */
    :host(hui-media-control-card) :is(.color-block, .no-img) { background: var(--ch-paper) !important; }
    :host(hui-media-control-card) .color-gradient { display: none !important; }
    :host(hui-media-control-card) .media-info { max-width: 55%; }
    :host(hui-media-control-card) ha-icon-button { background: var(--ch-paper); border-radius: 50%; }
    :host(hui-media-control-card) .image { border-inline-start: 2px solid var(--ch-ink); box-sizing: border-box; }
    :host(hui-media-control-card) .no-image .image { display: none; }
    :host(hui-light-card) .light-button { color: var(--ch-ink) !important; filter: none !important; }
    :host(hui-media-control-card) .player { color: var(--ch-ink) !important; --primary-text-color: var(--ch-ink); }
  `;

  // Home Assistant also writes see-through washes and soft shadows straight into its parts. They are found and
  // replaced part by part, whatever the part is called: a wash behind something goes, faded text becomes full
  const fixes = new Map(), PICKERS = /color-picker|favorite-color|color-temp/;   // these have rules of their own
  const fixesFor = (root) => {
    const name = root.host?.localName;
    if (!name || name.startsWith("wa-") || name.startsWith("card-mod") || PICKERS.test(name)) return null;
    if (!fixes.has(name)) {
      const found = [];
      const look = (rules, wrap) => {
        for (const r of rules) {
          if (r.cssRules && !r.selectorText && r.conditionText !== undefined) look(r.cssRules, `@${r instanceof CSSMediaRule ? "media" : "container"} ${r.conditionText}`);
          if (!r.selectorText) continue;
          const s = r.style, o = +s.opacity, out = [], field = s.getPropertyValue("background-color") || s.getPropertyValue("background");
          const literal = (v) => /^(#|rgba?\(|hsl)/.test(v) && !/gradient|url/.test(v);
          const seeThrough = (v) => { const m = v.match(/^rgba?\(.*[,/ ]\s*(0?\.\d+|0)\s*\)$/); return m && +m[1] < 0.9; };
          const nothing = (v) => /^rgba?\(.*[,/ ]\s*0\s*\)$/.test(v);
          // Rules for dark mode only mean the opposite: there a dark field is paper
          const white = (v) => /^(#fff(fff)?|rgb\(255, 255, 255\)|white)$/i.test(v) !== (/\.dark\b/.test(r.selectorText) && v !== s.color);
          if (s.opacity !== "" && o > 0 && o < 1) {
            const wash = /::(before|after)|ripple|hover/.test(r.selectorText) || /rgb|var|#|[a-z]{3}/.test(field.replace(/none|transparent|inherit|initial|unset|currentcolor/gi, ""));
            out.push(`opacity: ${wash ? 0 : 1} !important`);
          }
          if (literal(field) && !nothing(field)) {
            if (seeThrough(field)) out.push("background: none !important", ...(/hover|active|focus|scrim|::/.test(r.selectorText) ? [] : ["outline: 2px solid var(--ch-ink); outline-offset: -2px"]));
            else out.push(`background-color: var(--ch-${white(field) ? "paper" : "ink"}) !important`);
          }
          if ((literal(s.color) && !nothing(s.color)) || s.color === "white") out.push(`color: var(--ch-${white(s.color) ? "paper" : "ink"}) !important`);
          if (literal(s.borderColor) && !nothing(s.borderColor)) out.push("border-color: var(--ch-ink) !important");
          if (/rgba?\(/.test(s.boxShadow) && !/inset/.test(s.boxShadow)) out.push("box-shadow: var(--crosshatch-menu-shadow) !important");
          if (/drop-shadow/.test(s.filter)) out.push("filter: none !important");
          if (out.length) found.push(wrap ? `${wrap} { ${r.selectorText} { ${out.join(";")} } }` : `${r.selectorText} { ${out.join(";")} }`);
        }
      };
      for (const s of root.adoptedStyleSheets) if (s !== sheet) { try { look(s.cssRules); } catch { /* not ours to read */ } }
      const own = found.length ? new CSSStyleSheet() : null;
      fixes.set(name, { sheet: own, text: found.join("\n") });
      if (own && ink) own.replaceSync(found.join("\n"));
    }
    return fixes.get(name).sheet;
  };

  // ---- Put them in every part of the page -----------------------------------------------------------------------
  const sheet = new CSSStyleSheet();
  let ink = "", paper = "", drawn = "";
  const check = () => {
    const before = ink;
    ink = read("--crosshatch-ink"); paper = read("--crosshatch-paper");
    const now = ink && ink + devicePixelRatio;
    if (now === drawn) return;
    drawn = now; fills.clear();
    sheet.replaceSync(ink ? css(ink, paper) : "");
    for (const [ref, kind] of inside) { const box = ref.deref(); if (box) box.innerHTML = ink ? `<svg width="0" height="0">${drawing(kind)}</svg>` : ""; else inside.delete(ref); }
    for (const ref of maps) { const map = ref.deref(); if (map) drawMap(map); else maps.delete(ref); }
    for (const f of fixes.values()) f.sheet?.replaceSync(ink ? f.text : "");
    if (ink && !before) start();
  };
  const add = (root) => {
    if (root.adoptedStyleSheets.includes(sheet)) return;
    const own = root.host && fixesFor(root);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, ...(own ? [own] : []), sheet];
    root.addEventListener("load", logo, true);
    if (root.host?.localName === "ha-map") watchMap(root);
    if (root.host?.localName === "ha-favorite-color-button") nameFavourite(root);
  };
  // Small charts need their pattern inside them, and Safari its filters too
  const inside = new Map();
  const needs = { "hui-graph-base": "area", "ha-map": "map" };
  const drawing = (kind) => kind === "area"
    ? `<pattern id="crosshatch-area" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" style="stroke: var(--ch-ink); stroke-width: 1; fill: none"/></pattern>`
    : svgFilter(kind, ink.startsWith("#f"));
  const area = (root) => {
    const kind = needs[root.host.localName];
    if (!kind || (kind !== "area" && !SAFARI) || root.querySelector(".crosshatch")) return;
    const box = document.createElement("div"); box.className = "crosshatch"; box.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    if (ink) box.innerHTML = `<svg width="0" height="0">${drawing(kind)}</svg>`;
    inside.set(new WeakRef(box), kind);
    root.append(box);
  };
  // Many brands send a white logo for dark pages. Looked at once when it loads, so that it is turned the right way
  const logo = (event) => {
    const img = event.target;
    if (!ink || img.localName !== "img" || !/\/api\/brands\//.test(img.src)) return;
    try {
      const c = document.createElement("canvas"); c.width = c.height = 24;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 24, 24);
      const d = g.getImageData(0, 0, 24, 24).data; let seen = 0, white = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { seen++; if (d[i] + d[i + 1] + d[i + 2] > 630) white++; }
      if (seen && seen < 520 && white / seen > 0.6) img.dataset.crosshatch = "white"; else delete img.dataset.crosshatch;
    } catch { /* a picture from elsewhere can't be read */ }
  };
  // The map is a drawing with about 250 layers. As on an architect's plan: houses are ink, streets are paper, water is hatched
  const drawn_ = new WeakMap();
  const drawMap = (map) => {
    if (!ink || !map.style) return;
    if (drawn_.get(map)?.style !== map.style || drawn_.get(map).ink !== ink) drawn_.set(map, { style: map.style, ink, done: new Set() });
    const { done } = drawn_.get(map), set = (id, values) => { for (const k in values) try { map.setPaintProperty(id, k, values[k]); } catch { /* not in this layer */ } };
    const hide = (id) => map.setLayoutProperty(id, "visibility", "none");
    const far = (near, away) => ["step", ["zoom"], away, 13.6, near];      // far away the streets are lines, close by they are the space between houses
    const todo = (map.getStyle()?.layers || []).filter((l) => !done.has(l.id));
    if (!todo.length) return;
    if (!map.hasImage("crosshatch")) {
      const c = tile("hatch", ink), w = c.width * 4, big = document.createElement("canvas"); big.width = big.height = w;
      const g = big.getContext("2d"); fillRect.call(Object.assign(g, { fillStyle: paper }), 0, 0, w, w); fillRect.call(Object.assign(g, { fillStyle: g.createPattern(c, "repeat") }), 0, 0, w, w);
      map.addImage("crosshatch", g.getImageData(0, 0, w, w), { pixelRatio: devicePixelRatio });
    }
    // A zone: a bold ring, and the houses in it are only outlined
    const zone = (id, type) => {
      const layers = map.getStyle().layers, here = layers.findIndex((l) => l.id === id), source = layers[here]?.source;
      if (!source) return;
      if (type === "line") {
        if (!map.getLayer(`crosshatch-halo-${id}`)) map.addLayer({ id: `crosshatch-halo-${id}`, type: "line", source, paint: { "line-color": paper, "line-width": 11 } }, id);
        return set(id, { "line-color": ink, "line-opacity": 1, "line-width": 4 });
      }
      set(id, { "fill-color": paper, "fill-opacity": 1 });
      const houses = layers.find((l) => l.id === "building");
      if (houses && !map.getLayer(`crosshatch-houses-${id}`)) map.addLayer({ id: `crosshatch-houses-${id}`, type: "line", source: houses.source, "source-layer": houses["source-layer"], minzoom: 13.6, paint: { "line-color": ink, "line-width": 1.5 } }, layers[here + 1]?.id);
    };
    for (const { id, type } of todo) {
      done.add(id);
      if (/^crosshatch/.test(id)) continue;
      if (id === "background") set(id, { "background-color": paper });
      else if (/^ha-map/.test(id) && (type === "fill" || type === "line")) zone(id, type);
      else if (/^ha-map/.test(id)) set(id, type === "circle" ? { "circle-color": ink, "circle-stroke-color": ink } : {});
      else if (/^water/.test(id) && type === "fill") set(id, { "fill-pattern": "crosshatch", "fill-opacity": 1 });
      else if (/^water-(river|canal)/.test(id)) set(id, { "line-color": ink, "line-opacity": 1, "line-width": 1 });
      else if (id === "building") set(id, { "fill-color": ink, "fill-opacity": 1, "fill-translate": [0, 0] });
      else if (type === "symbol") {
        if (/^(poi|marking|label-address|symbol-transit-bus|label-motorway|label-water-(stream|area-small))/.test(id)) hide(id);
        else set(id, { "text-color": ink, "text-halo-color": paper, "text-halo-width": 2.5, "text-halo-blur": 0, "icon-color": ink, "text-opacity": 1, "icon-opacity": 1 });
      } else if (type === "line" && /street-(motorway|trunk|primary|secondary|tertiary|arterial)/.test(id)) {
        if (/^tunnel/.test(id)) hide(id); else set(id, { "line-color": /:/.test(id) ? ink : far(paper, ink), "line-opacity": 1 });
      } else if (type === "line" && /street-(minor|livingstreet|service|pedestrian|bus|track)/.test(id)) {
        if (/^tunnel|:|track|service|bicycle/.test(id)) hide(id); else set(id, { "line-color": far(paper, ink), "line-opacity": ["step", ["zoom"], 0, 12, 1] });
      } else if (type === "line" && /transport-rail$/.test(id) && !/^tunnel/.test(id)) set(id, { "line-color": ink });
      else if (/^boundary-country$/.test(id)) set(id, { "line-color": ink });
      else if (type !== "background") hide(id);
    }
  };
  const watchMap = (root) => {
    const look = () => {
      const map = root.host._engine?._map;
      if (!map || drawn_.has(map) || !map.on) return;
      drawn_.set(map, {});
      const remove = map.removeLayer;   // what was added to a zone goes away with it
      map.removeLayer = function (id) {
        for (const extra of [`crosshatch-halo-${id}`, `crosshatch-houses-${id}`]) if (map.getLayer(extra)) remove.call(map, extra);
        return remove.call(map, id);
      };
      map.on("styledata", () => drawMap(map)); maps.add(new WeakRef(map)); drawMap(map);
    };
    new MutationObserver(() => requestAnimationFrame(look)).observe(root, { childList: true, subtree: true });
    look();
  };
  const maps = new Set();

  // Lamp favourites: the name goes on the button, because a style can't work it out
  const nameFavourite = (root) => {
    const put = () => {
      const button = root.querySelector("button"), c = root.host.color; if (!button || !c) return;
      let text = "";
      if (c.color_temp_kelvin) text = `${c.color_temp_kelvin} K`;
      else {
        const [x, g, b] = (button.style.backgroundColor.match(/\d+/g) || [255, 255, 255]).map(Number), max = Math.max(x, g, b), d = max - Math.min(x, g, b);
        const h = !d ? 0 : max === x ? ((g - b) / d) * 60 : max === g ? 120 + ((b - x) / d) * 60 : 240 + ((x - g) / d) * 60;
        text = colourName((h + 360) % 360, max ? (d / max) * 100 : 0);
      }
      if (button.dataset.crosshatch !== text) button.dataset.crosshatch = text;
    };
    new MutationObserver(put).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
    put();
  };
  // If Home Assistant changes and something here fails, that part keeps its own look and the page still works
  let told = false;
  const safely = (work, root) => { try { work(root); } catch (error) { if (!told) console.warn("Crosshatch:", error); told = true; } };
  // With another theme, parts of the page are only remembered, so that they can be styled if Crosshatch is chosen later
  const waiting = new Set(); let limit = 2000;
  const take = (root) => {
    if (ink) { safely(area, root); queueMicrotask(() => safely(add, root)); return; }   // a moment later: each part first puts in its own styles
    waiting.add(new WeakRef(root));
    if (waiting.size > limit) { for (const ref of waiting) if (!ref.deref()) waiting.delete(ref); limit = waiting.size * 2 + 2000; }
  };
  const attach = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (options) { const root = attach.call(this, options); take(root); return root; };
  const walk = (node) => { for (const el of node.querySelectorAll("*")) if (el.shadowRoot) { take(el.shadowRoot); walk(el.shadowRoot); } };
  const start = () => {
    safely(add, document);
    for (const ref of waiting) { const root = ref.deref(); if (root) { safely(area, root); safely(add, root); } }
    waiting.clear();
    Object.assign(C, INK);
  };

  // ---- Charts ---------------------------------------------------------------------------------------------------
  // They are painted, not styled, so the paint is changed: areas get a pattern, lines get a dash, text is ink
  const fills = new Map(), charts = new WeakMap();
  const isChart = (ctx) => {
    if (!ink) return false;
    let yes = charts.get(ctx.canvas);
    if (yes === undefined && ctx.canvas.isConnected) {
      const host = ctx.canvas.getRootNode().host;
      charts.set(ctx.canvas, yes = host?.localName === "ha-chart-base");
      if (yes) host.dataset.crosshatch = [host.data].flat().some((d) => d?.type === "bar") ? "bars" : "lines";
    }
    return yes;
  };
  // "#000003" -> number 3 (light), "#fffffc" -> number 3 (dark). Everything else is a helper line or a wash
  let lastBlock = "";
  const look = (style, alpha) => {
    if (typeof style !== "string") return { alpha: 0.5 };
    let [r, g, b, a = 1] = style[0] === "#" ? [1, 3, 5].map((i) => parseInt(style.slice(i, i + 2), 16)) : style.match(/[\d.]+/g).map(Number);
    a *= alpha;
    if (r === g && r < 3 && b - r > 0 && b - r < 13) return { number: b - r, paper: false, alpha: a };
    const dark = ink.startsWith("#f"), number = dark ? 255 - b : r === g && r < 40 && b >= r ? b - r : b, sum = r + g + b;
    return { number: (dark ? r > 250 && g > 250 : r < 40 && r === g) && number < 13 ? number : undefined, paper: (dark ? sum < 15 : sum > 750) && a > 0.5, alpha: a };
  };
  const pattern = (ctx, name) => {
    const key = name + ink;
    if (!fills.has(key)) fills.set(key, tile(name, ink));
    const p = ctx.createPattern(fills.get(key), "repeat");
    p.setTransform(ctx.getTransform().inverse());
    return p;
  };
  const withStyle = (ctx, change, draw) => { ctx.save(); ctx.globalAlpha = 1; ctx.shadowColor = "transparent"; change(); draw(); ctx.restore(); };
  const hatched = (original, outline) => function (...args) {
    if (!isChart(this)) return original.apply(this, args);
    const l = look(this.fillStyle, this.globalAlpha);
    if (l.paper) return original.apply(this, args);
    if (l.alpha < 0.03) return;
    // See-through: the area under a line, always a pattern. Full: a bar or a block, number 0 and 1 are solid
    const name = l.number === undefined ? "dots" : l.alpha < 0.9 && l.number < 2 ? "hatch" : SHADES[l.number];
    withStyle(this, () => { this.fillStyle = paper; }, () => l.alpha >= 0.9 && original.apply(this, args));
    if (l.alpha >= 0.9) lastBlock = name;
    if (name !== "empty") withStyle(this, () => { this.fillStyle = name === "solid" ? ink : pattern(this, name); }, () => original.apply(this, args));
    if (l.alpha >= 0.9 && name !== "solid") withStyle(this, () => { this.strokeStyle = ink; this.lineWidth = 1; this.setLineDash([]); }, () => outline.apply(this, args));
  };
  const INK = { fill: hatched(fill, function (path) { path instanceof Path2D ? stroke.call(this, path) : stroke.call(this); }), fillRect: hatched(fillRect, strokeRect) };
  INK.stroke = function (...args) {
    if (!isChart(this)) return stroke.apply(this, args);
    const l = look(this.strokeStyle, this.globalAlpha), helper = l.number === undefined || (l.number === 0 && this.lineWidth <= 1);
    if (l.paper) return stroke.apply(this, args);
    if (l.alpha < 0.03) return;
    withStyle(this, () => {
      this.strokeStyle = ink;
      if (helper) { this.lineWidth = 1; this.setLineDash([1, 3]); }
      else dash(this, l.number);
    }, () => stroke.apply(this, args));
  };
  INK.fillText = function (text, ...args) {
    if (!isChart(this)) return fillText.call(this, text, ...args);
    const light = look(this.fillStyle, 1).paper && lastBlock === "solid";   // text on a block that is really dark
    withStyle(this, () => {
      this.strokeStyle = light ? ink : paper; this.lineWidth = 4; this.lineJoin = "round"; this.setLineDash([]); this.fillStyle = light ? paper : ink;
    }, () => { strokeText.call(this, text, ...args); fillText.call(this, text, ...args); });
  };

  walk(document);
  new MutationObserver(check).observe(html, { attributes: true, attributeFilter: ["style"] });
  addEventListener("resize", check);
  check();
})();
