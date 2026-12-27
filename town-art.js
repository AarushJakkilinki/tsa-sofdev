/*
  town-art.js: draws the town as an SVG picture.

  Colors come from CSS variables such as --roof-red, so the same drawing turns
  into a night scene when the dark theme is on. Every building is drawn with its
  bottom center at 0,0 and is then moved into place by townScene().
*/

// The buildings each kind of town starts with, and the ones that can be bought.
export const STARTING_BUILDINGS = [
  { type: "town-hall", name: "Town Hall", level: 1 },
  { type: "cottage", name: "Coder Cottage", level: 1 }
];
export const DEFENSE_STARTING_BUILDINGS = [
  { type: "defense-core", name: "Village Keep", level: 1 },
  { type: "archer-tower", name: "Archer Tower", level: 1 }
];
export const BUILDING_OPTIONS = [
  { type: "garden", name: "Pixel Garden", description: "A little color for the neighborhood.", cost: 15 },
  { type: "library", name: "Code Library", description: "A cozy place for new ideas.", cost: 20 },
  { type: "cafe", name: "Commit Cafe", description: "Fresh cocoa after every lesson.", cost: 30 },
  { type: "workshop", name: "Maker Workshop", description: "A home for your next big project.", cost: 35 },
  { type: "windmill", name: "Loop Windmill", description: "Goes around, and around, and around.", cost: 50 },
  { type: "observatory", name: "Star Observatory", description: "For learners who look further.", cost: 75 }
];
export const DEFENSE_BUILDING_OPTIONS = [
  { type: "stone-wall", name: "Stone Wall", description: "Bugs need one more step to reach you.", cost: 15 },
  { type: "archer-tower", name: "Archer Tower", description: "Lets the town survive one more hit.", cost: 20 },
  { type: "cannon-tower", name: "Cannon Tower", description: "Your correct answers hit harder.", cost: 35 }
];
export const MAX_LEVEL = 3;

// Where buildings stand: across, down, and size. The first two are the best spots.
export const SPOTS = [
  [600, 468, 1], [395, 474, 1], [805, 474, 1], [498, 368, .74], [704, 368, .74], [205, 470, 1],
  [998, 470, 1], [318, 372, .74], [884, 372, .74], [140, 376, .74], [1064, 376, .74]
];

const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const shape = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
// Light comes from the left, so the right side of every wall is a little darker.
const wall = (w, h, fill) => rect(-w / 2, -h, w, h, fill) + rect(w * .2, -h, w * .3, h, "#0a1a3a", 'opacity=".1"');
const glass = (x, y, w = 14, h = 18, r = 2) => `<rect class="glass" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>${rect(x + w / 2 - .75, y, 1.5, h, "var(--frame)")}`;
const door = (x, w = 18, h = 28, fill = "var(--door)") => `<path d="M${x - w / 2} 0v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V0z" fill="${fill}"/><circle cx="${x + w / 4}" cy="${-h / 2.4}" r="1.6" fill="var(--gold)"/>`;
const gable = (w, y, rise, fill) => shape(`M${-w / 2} ${y}L0 ${y - rise}L${w / 2} ${y}z`, fill) + shape(`M0 ${y - rise}L${w / 2} ${y}H${w * .12}z`, "#0a1a3a", 'opacity=".14"');
const battlements = (w, y, fill) => Array.from({ length: Math.floor(w / 16) }, (_, i) => rect(-w / 2 + i * 16 + 1, y - 9, 10, 10, fill)).join("");
const flag = (x, y, fill) => rect(x, y - 26, 2, 26, "var(--frame)") + `<path class="flag" d="M${x + 2} ${y - 26}q9 -4 18 0v11q-9 4 -18 0z" fill="${fill}"/>`;

const BUILDINGS = {
  "town-hall": () => `${rect(-92, -6, 184, 6, "var(--stone-dark)")}<g transform="translate(0 -6)">${wall(168, 78, "var(--cream)")}
    ${rect(-20, -146, 40, 60, "var(--cream)")}${rect(6, -146, 14, 60, "#0a1a3a", 'opacity=".1"')}${gable(52, -146, 30, "var(--roof-blue)")}
    <circle cx="0" cy="-124" r="11" fill="#fff" stroke="var(--gold)" stroke-width="3"/><path d="M0 -131v7h5" stroke="#16243d" stroke-width="2" fill="none"/>
    ${flag(-1, -174, "var(--coral)")}${gable(186, -78, 30, "var(--roof-blue)")}
    ${[-66, -40, 28, 54].map(x => rect(x, -70, 12, 70, "#fff", 'opacity=".9"')).join("")}${glass(-86 + 34, -56, 10, 26)}${glass(42, -56, 10, 26)}
    ${door(0, 30, 48, "var(--roof-blue)")}</g>`,
  cottage: () => `${rect(20, -104, 13, 34, "var(--brick)")}<g class="smoke"><circle cx="27" cy="-114" r="6"/><circle cx="33" cy="-126" r="8"/></g>
    ${wall(96, 58, "var(--cream)")}${gable(120, -56, 48, "var(--roof-red)")}${glass(-37, -42, 20, 20)}${glass(18, -42, 20, 20)}<circle class="glass" cx="0" cy="-74" r="8"/>${door(0, 20, 34)}`,
  library: () => `${wall(128, 82, "var(--wall-blue)")}${rect(-70, -92, 140, 12, "var(--cream)")}${gable(112, -91, 24, "var(--cream)")}
    ${shape("M-15 -105q8 -5 15 0q7 -5 15 0v11q-8 -5 -15 0q-7 -5 -15 0z", "var(--roof-red)")}
    ${[-54, -32, 20, 42].map(x => `<path class="glass" d="M${x} -24v-34a7 7 0 0 1 14 0v34z"/>`).join("")}${door(0, 24, 44)}${rect(-24, -5, 48, 5, "var(--cream)")}`,
  workshop: () => `${wall(132, 60, "var(--wall-orange)")}${[-66, -22, 22].map(x => shape(`M${x} -60v-30l44 30z`, "var(--roof-dark)")).join("")}
    <g transform="translate(34 -34)"><g class="gear"><circle r="13" fill="var(--gold)"/>${[0, 45, 90, 135].map(a => `<rect x="-3" y="-17" width="6" height="34" fill="var(--gold)" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="var(--wall-orange)"/></g></g>
    ${rect(-52, -42, 54, 42, "var(--roof-dark)")}${[-34, -26, -18, -10].map(y => rect(-49, y, 48, 2, "#fff", 'opacity=".18"')).join("")}`,
  garden: () => `<ellipse cx="0" cy="-4" rx="70" ry="12" fill="var(--leaf-dark)"/>${rect(-30, -46, 60, 42, "var(--wall-glass)", 'opacity=".9"')}${shape("M-34 -46L0 -72L34 -46z", "var(--wall-glass)")}
    <path d="M-30 -46H30M0 -72V-4M-30 -25H30" stroke="#fff" stroke-width="3" fill="none"/>
    ${[[-58, "var(--coral)"], [-46, "var(--gold)"], [-36, "var(--plum)"], [40, "var(--coral)"], [51, "var(--plum)"], [62, "var(--gold)"]].map(([x, c]) => `${rect(x - 1, -20, 2, 16, "var(--leaf)")}<circle cx="${x}" cy="-22" r="6" fill="${c}"/><circle cx="${x}" cy="-22" r="2" fill="#fff"/>`).join("")}`,
  cafe: () => `${wall(118, 72, "var(--wall-pink)")}${rect(-64, -80, 128, 10, "var(--roof-red)")}${rect(-26, -100, 52, 20, "var(--roof-red)", 'rx="4"')}
    <path d="M-9 -96h14v6a6 6 0 0 1 -6 6h-2a6 6 0 0 1 -6 -6zM5 -94q6 0 0 7" fill="#fff" stroke="#fff"/>
    <rect class="glass" x="-50" y="-38" width="56" height="28" rx="3"/>${[-56, -40, -24, -8, 8, 24, 40].map((x, i) => `<path d="M${x} -58h16v12a8 8 0 0 1 -16 0z" fill="${i % 2 ? "#fff" : "var(--coral)"}"/>`).join("")}${door(32, 22, 40)}`,
  windmill: () => `${shape("M-34 0L-22 -96H22L34 0z", "var(--cream)")}${shape("M8 0L6 -96H22L34 0z", "#0a1a3a", 'opacity=".1"')}<path d="M-24 -95a24 20 0 0 1 48 0z" fill="var(--roof-red)"/>${glass(-7, -66, 14, 18)}${door(0, 20, 32)}
    <g transform="translate(0 -98)"><g class="blades">${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><rect x="-1.5" y="-58" width="3" height="58" fill="var(--frame)"/><rect x="1" y="-56" width="14" height="40" fill="#fff" stroke="var(--frame)"/></g>`).join("")}</g><circle r="5" fill="var(--gold)"/></g>`,
  observatory: () => `${wall(104, 58, "var(--wall-plum)")}${rect(-58, -66, 116, 10, "var(--cream)")}<path d="M-46 -66a46 46 0 0 1 92 0z" fill="var(--stone)"/><path d="M14 -110a46 46 0 0 1 32 44H20z" fill="#0a1a3a" opacity=".12"/>
    <path d="M-8 -112l-12 46h20z" fill="#16243d"/><rect x="-34" y="-118" width="48" height="11" rx="4" fill="var(--gold)" transform="rotate(-38 -10 -100)"/>${glass(-38, -42, 16, 20)}${glass(22, -42, 16, 20)}${door(0, 20, 36)}`,
  "defense-core": () => `${wall(120, 84, "var(--stone)")}${battlements(124, -84, "var(--stone)")}${[-64, 64].map(x => `<g transform="translate(${x} 0)">${wall(36, 112, "var(--stone)")}${gable(46, -112, 32, "var(--roof-red)")}<path class="glass" d="M-5 -72v-10a5 5 0 0 1 10 0v10z"/></g>`).join("")}${flag(-1, -90, "var(--gold)")}${door(0, 36, 52)}`,
  "archer-tower": () => `${wall(46, 96, "var(--stone)")}${rect(-31, -112, 62, 20, "var(--wood)")}${battlements(62, -112, "var(--wood)")}${gable(70, -128, 34, "var(--roof-blue)")}<path class="glass" d="M-4 -56v-16a4 4 0 0 1 8 0v16z"/>${door(0, 18, 28)}`,
  "cannon-tower": () => `${wall(70, 70, "var(--stone-dark)")}${rect(-42, -82, 84, 14, "var(--stone)")}${battlements(84, -82, "var(--stone)")}<g transform="rotate(-16 0 -96)"><rect x="-46" y="-106" width="54" height="18" rx="7" fill="#26344f"/></g><circle cx="4" cy="-92" r="11" fill="var(--wood)"/>${door(0, 22, 32)}`,
  "stone-wall": () => `${rect(-62, -38, 124, 38, "var(--stone)")}${battlements(128, -38, "var(--stone)")}<path d="M-62 -26H62M-62 -13H62M-40 -38v12M0 -38v12M40 -38v12M-20 -26v13M20 -26v13M-40 -13V0M0 -13V0M40 -13V0" stroke="var(--stone-dark)" stroke-width="2"/>`
};

const tree = (x, y, s = 1, round = true) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="22" ry="5" fill="#0a1a3a" opacity=".12"/>${rect(-4, -26, 8, 26, "var(--wood)")}
  ${round ? '<circle cx="0" cy="-46" r="26" fill="var(--leaf)"/><path d="M8 -71a26 26 0 0 1 0 50a34 34 0 0 0 0 -50z" fill="var(--leaf-dark)"/>' : shape("M-22 -20L0 -58L22 -20zM-18 -40L0 -78L18 -40z", "var(--leaf-dark)")}</g>`;
const cloud = (x, y, s, speed) => `<g class="cloud" style="--drift:${speed}s"><path transform="translate(${x} ${y}) scale(${s})" d="M0 0a18 18 0 0 1 6 -35a28 28 0 0 1 52 -8a22 22 0 0 1 34 14a15 15 0 0 1 0 29z" fill="var(--cloud)"/></g>`;

// Draws one building on its own, for the shop and the pop-up cards.
export function buildingArt(type) {
  return `<svg viewBox="-100 -190 200 200" aria-hidden="true">${(BUILDINGS[type] || BUILDINGS.cottage)()}</svg>`;
}

/*
  Draws the whole town.
    buildings    what to draw, in the order the spots are filled
    sky          extra height at the top, which leaves room for a heading
    interactive  makes buildings into buttons
    dropping     the position of a building that has just been bought
*/
export function townScene(buildings, { sky = 0, interactive = false, dropping = -1, label = "Your town" } = {}) {
  const placed = buildings.slice(0, SPOTS.length)
    .map((building, index) => ({ building, index, spot: SPOTS[index] }))
    .sort((a, b) => a.spot[1] - b.spot[1]) // Buildings further back are drawn first.
    .map(({ building, index, spot: [x, y, size] }) => {
      const stars = Array.from({ length: Math.min(building.level, MAX_LEVEL) - 1 }, (_, i) => `<circle cx="${(i - (building.level - 2) / 2) * 16}" cy="13" r="5" fill="var(--gold)" stroke="#fff" stroke-width="2"/>`).join("");
      const button = interactive ? `role="button" tabindex="0" data-building="${index}" aria-label="${building.name}, level ${building.level}"` : "";
      return `<g transform="translate(${x} ${y}) scale(${size * (1 + (building.level - 1) * .07)})"><g class="lot ${index === dropping ? "is-dropping" : ""}" ${button}>
        <ellipse cx="6" cy="0" rx="84" ry="10" fill="#0a1a3a" opacity=".13"/><g class="house">${(BUILDINGS[building.type] || BUILDINGS.cottage)()}</g>${stars}</g></g>`;
    }).join("");
  const stars = [[120, 40], [260, 110], [420, 30], [560, 90], [700, 20], [1010, 120], [1120, 60], [330, -60], [860, -80], [90, -90], [620, -110]];
  return `<svg class="town-scene" viewBox="0 ${-sky} 1200 ${560 + sky}" preserveAspectRatio="xMidYMax slice" ${interactive ? `role="group" aria-label="${label}"` : 'aria-hidden="true"'}>
    <defs><linearGradient id="skyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky-top)"/><stop offset="1" stop-color="var(--sky-low)"/></linearGradient></defs>
    <rect x="-600" y="-600" width="2400" height="1200" fill="url(#skyFill)"/>
    <g class="stars" fill="#fff">${stars.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.8 : 2.8}"/>`).join("")}</g>
    <g transform="translate(1010 ${70 - sky * .5})"><circle r="74" fill="var(--sun)" opacity=".22"/><circle r="46" fill="var(--sun)"/><circle class="moon-bite" cx="18" cy="-10" r="38" fill="var(--sky-top)"/></g>
    ${cloud(110, 130 - sky * .2, 1.1, 90)}${cloud(620, 90 - sky * .4, .8, 120)}${cloud(840, 180, 1.2, 75)}
    <path d="M-600 330Q-200 210 120 270T560 240T1000 260T1800 220V700H-600z" fill="var(--hill-far)"/>
    <path d="M-600 350Q-100 270 240 320T760 300T1240 310T1800 290V700H-600z" fill="var(--hill-mid)"/>
    ${tree(40, 350, .7, false)}${tree(230, 344, .62, false)}${tree(412, 340, .6)}${tree(602, 338, .6, false)}${tree(792, 340, .62)}${tree(975, 346, .66, false)}${tree(1160, 352, .7)}
    <path d="M-600 400Q200 340 600 366T1800 380V700H-600z" fill="var(--grass)"/>
    <path d="M-600 478Q200 452 600 476T1800 470V524Q1000 536 600 528T-600 530z" fill="var(--road)"/>
    <path d="M-600 504Q200 480 600 502T1800 497" stroke="var(--road-line)" stroke-width="4" stroke-dasharray="26 22" fill="none"/>
    ${placed}
    <g class="bus"><g transform="translate(0 512)"><rect x="-44" y="-40" width="88" height="34" rx="8" fill="var(--gold)"/><rect x="-44" y="-18" width="88" height="5" fill="#16243d" opacity=".5"/>${[-37, -17, 3, 23].map(x => `<rect class="glass" x="${x}" y="-34" width="15" height="13" rx="2"/>`).join("")}<circle cx="-24" cy="-5" r="8" fill="#16243d"/><circle cx="24" cy="-5" r="8" fill="#16243d"/><circle cx="-24" cy="-5" r="3" fill="#fff"/><circle cx="24" cy="-5" r="3" fill="#fff"/></g></g>
    <path d="M-600 536Q100 520 600 534T1800 530V800H-600z" fill="var(--grass-front)"/>
    ${tree(66, 548, 1.15)}${tree(1142, 550, 1.2)}${tree(1010, 556, .8, false)}${tree(196, 556, .8, false)}
    <g fill="#fff">${[300, 420, 540, 690, 810, 930].map((x, i) => `<circle cx="${x}" cy="${548 + i % 2 * 5}" r="3.5" fill="${["#fff", "var(--gold)", "var(--coral)"][i % 3]}"/>`).join("")}</g>
  </svg>`;
}
