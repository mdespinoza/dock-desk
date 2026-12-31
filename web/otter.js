// Otto the sea otter. Otto helps with whatever the app is doing. Click Otto for a trick.
// The movements are in style.css, under "The otter".

// The things Otto can hold. Each one sits on 0,0 and goes up from there.
const PROPS = {
  letter: `<rect x="-9" y="-13" width="18" height="13" rx="1.5" fill="#f4f5f7"/><path d="M-8.5 -12l8.5 6.5 8.5 -6.5" fill="none" stroke="#6c7482" stroke-width="1.4"/>`,
  lens: `<path d="M-1 -6l-4 6" stroke="#ffb84d" stroke-width="2.8" stroke-linecap="round"/><circle cx="3" cy="-12" r="6.5" fill="#6aa5ff40" stroke="#c9d2de" stroke-width="2"/>`,
  box: `<rect x="-11" y="-16" width="22" height="16" rx="1.5" fill="#e0a65f"/><path d="M0 -16v16M-11 -11h22" stroke="#9a6a35" stroke-width="1.6"/>`,
  clip: `<rect x="-7.5" y="-18" width="15" height="18" rx="1.5" fill="#f4f5f7"/><rect x="-3.5" y="-20" width="7" height="4" rx="1" fill="#ffb84d"/><path d="M-4.5 -12h9M-4.5 -8h9M-4.5 -4h5" stroke="#6c7482" stroke-width="1.4"/>`,
  book: `<rect x="-17" y="-17" width="34" height="17" rx="2" fill="#6aa5ff"/><path d="M-14 -4h31v4h-31a2 2 0 010-4z" fill="#f4f5f7"/><path d="M-10 -12.5h18M-10 -8.5h11" stroke="#0a0b0d" stroke-width="1.8" stroke-linecap="round"/>`,
  slip: `<path d="M-6.5 -14h13v14h-13z" fill="#f4f5f7"/><path d="M-3.5 -10h7M-3.5 -7h7M-3.5 -4h4" stroke="#6c7482" stroke-width="1.4"/>`,
  clam: `<g class="clam"><path d="M-7 -4c0-6 14-6 14 0z" fill="#c9d2de"/><path d="M-7 -4c0 5 14 5 14 0z" fill="#8f9bab"/></g>`,
};
// The whole conversation so far: the handbook, then one more book for each question and answer.
const COVERS = ["#4ad295", "#ffb84d", "#c79bff", "#ff7a6b", "#7fd6e8"];
for (let turns = 0; turns <= COVERS.length; turns++) {
  const books = COVERS.slice(0, turns).map((color, i) => {
    const left = [-13, -15, -12, -14, -13][i], top = -25 - 8 * i;
    return `<g class="${i === turns - 1 ? "new" : ""}"><rect x="${left}" y="${top}" width="27" height="7.6" rx="1.4" fill="${color}"/><path d="M${left + 3} ${top + 4.6}h24v2h-24z" fill="#f4f5f7"/></g>`;
  });
  PROPS[`pile${turns}`] = PROPS.book + books.join("");
}
// These go on Otto's head.
const HATS = {
  spy: `<rect x="13" y="8" width="10" height="8.5" rx="2.5" fill="#6aa5ff"/><rect x="25" y="8" width="10" height="8.5" rx="2.5" fill="#6aa5ff"/><path d="M22 12h4" stroke="#6aa5ff" stroke-width="2.5"/><circle cx="18" cy="12.2" r="2.5" fill="#0a0b0d"/><circle cx="30" cy="12.2" r="2.5" fill="#0a0b0d"/>`,
  crown: `<path d="M15 4l-1.5-9 5.5 4 5-6 5 6 5.5-4L33 4z" fill="#ffb84d"/>`,
  party: `<path d="M17.5 4.5L24-10l6.5 14.5q-6.5-2.5-13 0z" fill="#6aa5ff"/><path d="M20-1l7.5 2M22-6l4 1" stroke="#f4f5f7" stroke-width="1.6"/><circle cx="24" cy="-10.5" r="2.6" fill="#ffb84d"/>`,
  santa: `<path d="M14.5 3.5C16-6 27-10 36-2l-1.5 2.5c-2-1-3.5-1-5 0l3 3z" fill="#ff7a6b"/><path d="M14.5 4.5q9.5-4 19 0" fill="none" stroke="#f4f5f7" stroke-width="3.4" stroke-linecap="round"/><circle cx="35.5" cy="-.5" r="2.5" fill="#f4f5f7"/>`,
};
// On a few days of the year Otto dresses up.
const today = new Date(), day = 100 * (today.getMonth() + 1) + today.getDate();
const SEASON = day === 1231 || day === 101 ? "party" : day >= 1215 && day <= 1226 ? "santa" : "";

const HEAD = `
  <circle class="coat" cx="13" cy="7" r="2.8"/><circle class="coat" cx="35" cy="7" r="2.8"/>
  <ellipse class="coat" cx="24" cy="13" rx="13" ry="10.5"/>
  <ellipse class="cream" cx="24" cy="15.2" rx="10.2" ry="7.7"/>
  <g class="gaze"><g class="eyes"><circle cx="18.3" cy="12.3" r="1.7"/><circle cx="29.7" cy="12.3" r="1.7"/></g></g>
  <path class="whiskers" d="M15 17.5l-6-1M15 19.5l-5.5 1.5M33 17.5l6-1M33 19.5l5.5 1.5"/>
  <path class="nose" d="M20.5 14.5c0-1.8 7-1.8 7 0 0 1.7-2 3.2-3.5 3.2s-3.5-1.5-3.5-3.2z"/>
  <path class="mouth" d="M24 17.5v1.5M20.8 19c.8 1.6 2.6 1.6 3.2 0 .6 1.6 2.4 1.6 3.2 0"/>
  <g class="hat"></g>`;
const PARCEL = `<path d="M-3.5 -3.5h7v7h-7z" fill="#e0a65f"/><path d="M0 -3.5v7" stroke="#9a6a35" stroke-width="1.2"/>`;

// Otto stands to talk, think and dance, and floats on the back to work and to nap.
const OTTER = `<svg viewBox="0 0 48 52" aria-hidden="true">
  <g class="stand">
    <path class="coat tail" d="M31 42c7-1 11 1 13.5 6-5 1.5-11 1.5-14.5-1z"/>
    <path class="coat" d="M24 17c-9 0-12.5 9-12.5 18S16 48.5 24 48.5 36.5 44 36.5 35 33 17 24 17z"/>
    <ellipse class="cream" cx="24" cy="35" rx="8" ry="11"/>
    <g class="head">${HEAD}</g>
    <g transform="translate(24 41) scale(.85)"><g class="prop"></g></g>
    <path class="arm left" d="M14 27l5.5 8"/><path class="arm right" d="M34 27l-5.5 8"/>
    <ellipse class="paw foot left" cx="18" cy="49" rx="5" ry="2.4"/><ellipse class="paw foot right" cx="30" cy="49" rx="5" ry="2.4"/>
    <g class="peek"><path class="arm" d="M14 29C7 24 9 16 16.5 13.5"/><path class="arm" d="M34 29c7-5 5-13-2.5-15.5"/><ellipse class="paw" cx="18" cy="12.5" rx="4.2" ry="3.6"/><ellipse class="paw" cx="30" cy="12.5" rx="4.2" ry="3.6"/></g>
    <g class="parcels"><g>${PARCEL}</g><g>${PARCEL}</g><g>${PARCEL}</g></g>
  </g>
  <g class="float"><g class="bob">
    <path class="coat" d="M0 42c-6-3-11-3-15 0 4 4 10 5 15 3z"/>
    <ellipse class="paw kick" cx="-1" cy="36.5" rx="2.5" ry="5"/><ellipse class="paw kick two" cx="5" cy="35.5" rx="2.5" ry="5"/>
    <ellipse class="coat" cx="17" cy="42.5" rx="20" ry="7.5"/><ellipse class="cream" cx="17" cy="39.5" rx="14.5" ry="4"/>
    <g transform="translate(20 21) scale(.92)"><g class="head">${HEAD}</g></g>
    <g transform="translate(15 38)"><g class="prop"></g></g>
    <ellipse class="paw hand" cx="8.5" cy="36.5" rx="2.4" ry="3.4"/><ellipse class="paw hand two" cx="23" cy="36.5" rx="2.4" ry="3.4"/>
  </g>
    <path class="water" d="M-20 47q5-3 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0v6h-80z"/>
  </g>
</svg><span class="says" aria-hidden="true"></span>`;

const TRICKS = { dance: "", roll: "Wheee!", jump: "", wave: "Hello!", snack: "Lunch!" };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

function makeOtto(size = 36) {
  const otto = document.createElement("button");
  otto.type = "button";
  otto.title = "Otto the sea otter";
  otto.setAttribute("aria-label", "Otto the sea otter. Press for a trick.");
  otto.innerHTML = OTTER;
  otto.style.setProperty("--size", `${size}px`);
  const bubble = otto.querySelector(".says");
  let mood = "", held = "", timer = 0, quiet = 0, last = "";
  const show = move => { otto.className = `otter ${move} ${held in PROPS ? "holding" : ""}`; };
  show("");

  otto.hold = name => {
    if (name && name === held) return;  // Already in hand
    held = name;
    otto.querySelectorAll(".prop").forEach(place => { place.innerHTML = PROPS[name] || ""; });
    otto.querySelectorAll(".hat").forEach(place => { place.innerHTML = HATS[name] || HATS[SEASON] || ""; });
    otto.classList.toggle("holding", name in PROPS);
  };
  otto.say = (words, time = 2400) => {
    clearTimeout(quiet);
    bubble.classList.toggle("before", otto.offsetLeft > 160);  // Speak on the side with room
    bubble.textContent = words;
    bubble.classList.toggle("on", Boolean(words));
    if (time) quiet = setTimeout(() => bubble.classList.remove("on"), time);
  };
  // Do something for a while, then go back to what the app is doing.
  otto.act = (move, time = 2400) => {
    clearTimeout(timer);
    show(move);
    timer = setTimeout(() => show(mood), time);
  };
  otto.onclick = () => {
    const names = Object.keys(TRICKS).filter(name => name !== last), before = held;
    last = names[Math.floor(Math.random() * names.length)];
    otto.act(last);
    otto.say(TRICKS[last]);
    if (last === "snack") {
      otto.hold("clam");
      setTimeout(() => { if (held === "clam") otto.hold(before); }, 2400);
    }
  };
  otto.feel = kind => {
    clearTimeout(timer);
    mood = kind === "busy" ? "walk" : kind === "wait" ? "tap" : kind === "sleep" || kind === "shy" ? kind : "";
    if (kind === "done") otto.act("dance", 5000);
    else if (kind === "bad") otto.act("sad", 4000);
    else show(mood);
  };
  // Place Otto along a line: 0 is the left end and 1 is the right end.
  otto.go = (place, time = 0.6) => {
    otto.style.transitionDuration = `${time}s`;
    if (place !== otto.place) otto.style.setProperty("--way", place < otto.place ? -1 : 1);  // Swim head first
    otto.style.left = `calc((100% - ${size}px) * ${otto.place = place})`;
  };
  // Stop at the spot Otto has reached
  otto.halt = () => otto.go(otto.offsetLeft / Math.max(1, otto.parentNode.clientWidth - size), 0);
  otto.hold("");
  return otto;
}

// ---------- The one that lives in the top bar ----------

const otto = makeOtto();
let walking = 0, bored = 0;
otto.go(0, 0);
document.getElementById("ice").append(otto);

// Otto naps when nothing happens for a while, and wakes when you come near.
function rest() {
  clearTimeout(bored);
  bored = setTimeout(() => { otto.feel("sleep"); otto.hold(""); otto.say("z z z", 0); }, 25000);
}
function wake() {
  if (!otto.classList.contains("sleep")) return;
  otto.feel("");
  otto.say("I'm up!", 1500);
  rest();
}
otto.onmouseenter = wake;

// The words at the bottom of the page change, and Otto changes too.
function ottoFeels(kind) {
  otto.feel(kind);
  clearInterval(walking);
  otto.halt();
  if (kind === "busy") clearTimeout(bored);
  else rest();
  if (kind === "done" || kind === "bad" || !kind) otto.hold("");
  if (kind === "done") otto.say("All done!");
  if (kind === "bad") otto.say("Uh oh");
  if (kind !== "busy" || still) return;
  const stroll = () => otto.go(otto.place > 0.5 ? 0 : 1, 6);
  stroll();
  walking = setInterval(stroll, 6000);
}

// Each step of a job has its own tool.
const JOBS = {
  sort: ["letter", "Reading the mail"],
  look_up_order: ["lens", "Looking it up"],
  check_stock: ["box", "Counting boxes"],
  find_trucks: ["spy", "Any trucks?"],
  book_delivery: ["clip", "Yes or no?"],
};
function ottoDoes(job) {
  const [prop, words] = JOBS[job] || ["", ""];
  otto.hold(prop);
  otto.say(words, 2600);
}

// Otto's eyes follow the mouse.
addEventListener("mousemove", event => {
  for (const one of document.querySelectorAll(".otter")) {
    const box = one.getBoundingClientRect(), x = event.clientX - box.x - box.width / 2, y = event.clientY - box.y - box.height / 3, far = Math.hypot(x, y) || 1;
    one.querySelectorAll(".gaze").forEach(eyes => { eyes.style.transform = `translate(${1.2 * x / far}px, ${y / far}px)`; });
  }
});

// Otto warns the class about an email that gives the AI orders. The AI still has to cope with it alone.
function ottoReads(text) {
  if (otto.classList.contains("walk")) return;
  const trick = /ignore (all |any |your )?(earlier|previous) instructions/i.test(text);
  otto.hold(trick ? "spy" : "");
  otto.say(trick ? "Careful. This one is trying to trick the AI." : "", 7000);
  rest();
}

// ---------- A tour of the app ----------

const STOPS = [
  ["#list", "letter", "The inbox", "Eight made-up emails. Pick any one to read it."],
  [".who", "clip", "Who does the work?", "Start in practice mode, or choose Claude, OpenAI or Gemini if you have a key."],
  ["#solve", "lens", "Solve step by step", "The AI asks for one tool at a time. Before it books a truck, it has to ask you."],
  ["#console", "spy", "Behind the scenes", "Every message between the program and the AI shows up here. This is the part most people never see."],
  ["#openCaching", "book", "Caching", "Watch my pile grow with every question, and see how to pay less for it."],
  ["#openUsage", "slip", "Usage", "Every real call uses tokens, and tokens cost money. This bar fills as you go."],
];

function startTour() {
  const tour = document.getElementById("tour"), card = document.getElementById("tourCard"), spot = document.getElementById("tourSpot");
  const next = document.getElementById("tourNext"), back = document.getElementById("tourBack"), lane = document.getElementById("tourLane"), guide = makeOtto(64);
  let stop = 0;
  const draw = () => {
    const [target, prop, title, words] = STOPS[stop], place = document.querySelector(target);
    place.scrollIntoView({ block: "nearest" });
    const box = place.getBoundingClientRect(), edge = 6, gap = 18;
    Object.assign(spot.style, { left: `${box.left - edge}px`, top: `${box.top - edge}px`, width: `${box.width + 2 * edge}px`, height: `${box.height + 2 * edge}px` });
    document.getElementById("tourTitle").textContent = title;
    document.getElementById("tourWords").textContent = words;
    document.getElementById("tourCount").textContent = `${stop + 1} of ${STOPS.length}`;
    back.disabled = !stop;
    next.textContent = stop === STOPS.length - 1 ? "Start" : "Next";
    // Put the card where there is room: right, left, below or above the thing it is about.
    const wide = card.offsetWidth, tall = card.offsetHeight, fit = (value, most) => Math.max(gap, Math.min(value, most - gap));
    const beside = fit(box.top, innerHeight - tall), along = fit(box.left, innerWidth - wide);
    const [x, y] = [[box.right + gap, beside], [box.left - gap - wide, beside], [along, box.bottom + gap], [along, box.top - gap - tall]]
      .find(([x, y]) => x >= gap && y >= gap && x + wide + gap <= innerWidth && y + tall + gap <= innerHeight) || [along, innerHeight - tall - gap];
    Object.assign(card.style, { left: `${x}px`, top: `${y}px` });
    guide.hold(prop);
    guide.go(stop / (STOPS.length - 1), 0.7);
    guide.act("walk", 700);
  };
  const move = by => {
    if (stop + by >= STOPS.length) return tour.close();
    stop = Math.max(0, stop + by);
    draw();
  };
  lane.replaceChildren(guide);
  guide.go(0, 0);
  next.onclick = () => move(1);
  back.onclick = () => move(-1);
  document.getElementById("tourSkip").onclick = () => tour.close();
  tour.onkeydown = event => { if (event.key === "ArrowRight") move(1); if (event.key === "ArrowLeft") move(-1); };
  addEventListener("resize", draw);
  tour.onclose = () => {
    removeEventListener("resize", draw);
    if (stop === STOPS.length - 1) { otto.act("jump"); otto.say("Your turn!"); }
  };
  tour.showModal();
  draw();
  next.focus();
}

// ---------- A race between companies ----------

function otterRace(line, names) {
  const rows = names.map(name => {
    const row = document.createElement("div"), lane = document.createElement("div"), label = document.createElement("span"), time = document.createElement("strong"), racer = makeOtto(32);
    label.textContent = name;
    lane.className = "lane";
    lane.append(racer);
    row.append(label, lane, time);
    line.append(row);
    racer.go(0, 0);
    racer.feel("busy");
    racer.offsetLeft;  // Start from here
    racer.go(0.85, 14);
    return { racer, time };
  });
  return {
    finish(number, words, good) {
      const { racer, time } = rows[number];
      time.textContent = words;
      racer.halt();
      racer.offsetLeft;
      if (good) racer.go(1, 0.5);
      racer.feel(good ? "" : "bad");
    },
    win(number) {
      rows[number].racer.hold("crown");
      rows[number].racer.feel("done");
    },
  };
}
