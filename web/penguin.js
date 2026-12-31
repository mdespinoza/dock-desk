// Pip the penguin. Pip helps with whatever the app is doing. Click Pip for a trick.
// The movements are in style.css, under "The penguin".

// The things Pip can hold
const PROPS = {
  letter: `<rect x="31" y="27" width="17" height="12" rx="1.5" fill="#f4f5f7"/><path d="M31.5 28l8 6 8-6" fill="none" stroke="#6c7482" stroke-width="1.3"/>`,
  lens: `<path d="M38 34l-3 5" stroke="#ffb84d" stroke-width="2.6" stroke-linecap="round"/><circle cx="41" cy="28" r="6" fill="#6aa5ff40" stroke="#c9d2de" stroke-width="1.8"/>`,
  box: `<rect x="13" y="25" width="22" height="16" rx="1.5" fill="#c98f4e"/><path d="M24 25v16M13 30h22" stroke="#9a6a35" stroke-width="1.4"/>`,
  spy: `<rect x="13.5" y="11.5" width="9" height="8" rx="2.5" fill="#6aa5ff"/><rect x="25.5" y="11.5" width="9" height="8" rx="2.5" fill="#6aa5ff"/><path d="M22 15h4" stroke="#6aa5ff" stroke-width="2.5"/><circle cx="18" cy="15.5" r="2.3" fill="#0a0b0d"/><circle cx="30" cy="15.5" r="2.3" fill="#0a0b0d"/>`,
  clip: `<rect x="32" y="21" width="15" height="19" rx="1.5" fill="#f4f5f7"/><rect x="36" y="19" width="7" height="4" rx="1" fill="#ffb84d"/><path d="M35 28h9M35 32h9M35 36h5" stroke="#6c7482" stroke-width="1.4"/>`,
  book: `<rect x="5" y="-17" width="38" height="17" rx="2" fill="#6aa5ff"/><path d="M8 -4h35v4H8a2 2 0 010-4z" fill="#f4f5f7"/><path d="M12 -12.5h20M12 -8.5h13" stroke="#0a0b0d" stroke-width="1.8" stroke-linecap="round"/>`,
  slip: `<path d="M34 24h13v14H34z" fill="#f4f5f7"/><text x="40.5" y="35" font-size="11" font-weight="700" text-anchor="middle" fill="#0a0b0d">?</text>`,
  fish: `<path class="fish" d="M20 -8c4-4 9-4 12 0-3 4-8 4-12 0l-5 3v-6z" fill="#6aa5ff"/>`,
  crown: `<path d="M15 4l-1.5-9 5.5 4 5-6 5 6 5.5-4L33 4z" fill="#ffb84d"/>`,
};

const PIP = `<svg viewBox="0 0 48 52" aria-hidden="true">
  <g class="body">
    <path class="wing left" d="M11 21C5 25 3.5 32 5 37.5c3-.5 6-3.5 7.5-8z"/>
    <path class="wing right" d="M37 21c6 4 7.5 11 6 16.5-3-.5-6-3.5-7.5-8z"/>
    <path class="coat" d="M24 3C15.5 3 11.5 9 11.5 16c0 4-2 8-2 15.5C9.5 42 15 47.5 24 47.5S38.5 42 38.5 31.5c0-7.5-2-11.5-2-15.5C36.5 9 32.5 3 24 3z"/>
    <path class="front" d="M24 13.5c-1.8-3-9-3.2-9 3 0 4 1.5 5 .5 8.5-1 3-2 5-2 8.5 0 7 4 10.5 10.5 10.5s10.5-3.5 10.5-10.5c0-3.5-1-5.5-2-8.5-1-3.5.5-4.5.5-8.5 0-6.2-7.2-6-9-3z"/>
    <g class="gaze"><g class="eyes"><circle cx="19.5" cy="15.5" r="1.7"/><circle cx="28.5" cy="15.5" r="1.7"/></g></g>
    <path class="beak" d="M20.8 18.5h6.4L24 22.3z"/>
    <g class="prop"></g>
  </g>
  <ellipse class="foot left" cx="18.5" cy="48.5" rx="5" ry="2.3"/><ellipse class="foot right" cx="29.5" cy="48.5" rx="5" ry="2.3"/>
</svg><span class="says" aria-hidden="true"></span>`;

const TRICKS = { dance: "", slide: "Wheee!", jump: "", wave: "Hello!", snack: "Yum" };
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

function makePip(size = 36) {
  const pip = document.createElement("button");
  pip.type = "button";
  pip.title = "Pip the penguin";
  pip.setAttribute("aria-label", "Pip the penguin. Press for a trick.");
  pip.innerHTML = PIP;
  pip.style.setProperty("--size", `${size}px`);
  const prop = pip.querySelector(".prop"), bubble = pip.querySelector(".says");
  let mood = "", held = "", timer = 0, quiet = 0, last = "";
  const show = move => { pip.className = `pip ${move}`; };
  show("");

  pip.hold = name => { held = name; prop.innerHTML = PROPS[name] || ""; };
  pip.say = (words, time = 2400) => {
    clearTimeout(quiet);
    bubble.classList.toggle("before", pip.offsetLeft > 160);  // Speak on the side with room
    bubble.textContent = words;
    bubble.classList.toggle("on", Boolean(words));
    if (time) quiet = setTimeout(() => bubble.classList.remove("on"), time);
  };
  // Do something for a while, then go back to what the app is doing.
  pip.act = (move, time = 2400) => {
    clearTimeout(timer);
    show(move);
    timer = setTimeout(() => show(mood), time);
  };
  pip.onclick = () => {
    const names = Object.keys(TRICKS).filter(name => name !== last), before = held;
    last = names[Math.floor(Math.random() * names.length)];
    pip.act(last);
    pip.say(TRICKS[last]);
    if (last === "snack") {
      pip.hold("fish");
      setTimeout(() => { if (held === "fish") pip.hold(before); }, 1500);
    }
  };
  pip.feel = kind => {
    clearTimeout(timer);
    mood = kind === "busy" ? "walk" : kind === "wait" ? "tap" : kind === "sleep" ? "sleep" : "";
    if (kind === "done") pip.act("dance", 5000);
    else if (kind === "bad") pip.act("sad", 4000);
    else show(mood);
  };
  // Place Pip along a line: 0 is the left end and 1 is the right end.
  pip.go = (place, time = 0.6) => {
    pip.style.transitionDuration = `${time}s`;
    pip.style.setProperty("--way", place > 0.5 ? -1 : 1);  // Slide toward the open side
    pip.style.left = `calc((100% - ${size}px) * ${pip.place = place})`;
  };
  // Stop at the spot Pip has reached
  pip.halt = () => pip.go(pip.offsetLeft / Math.max(1, pip.parentNode.clientWidth - size), 0);
  return pip;
}

// ---------- The one that lives in the top bar ----------

const pip = makePip();
let walking = 0, bored = 0;
pip.go(0, 0);
document.getElementById("ice").append(pip);

// Pip naps when nothing happens for a while, and wakes when you come near.
function rest() {
  clearTimeout(bored);
  bored = setTimeout(() => { pip.feel("sleep"); pip.hold(""); pip.say("z z z", 0); }, 25000);
}
function wake() {
  if (!pip.classList.contains("sleep")) return;
  pip.feel("");
  pip.say("I'm up!", 1500);
  rest();
}
pip.onmouseenter = wake;

// The words at the bottom of the page change, and Pip changes too.
function pipFeels(kind) {
  pip.feel(kind);
  clearInterval(walking);
  pip.halt();
  if (kind === "busy") clearTimeout(bored);
  else rest();
  if (kind === "done" || kind === "bad" || !kind) pip.hold("");
  if (kind === "done") pip.say("All done!");
  if (kind === "bad") pip.say("Uh oh");
  if (kind !== "busy" || still) return;
  const stroll = () => pip.go(pip.place > 0.5 ? 0 : 1, 6);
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
function pipDoes(job) {
  const [prop, words] = JOBS[job] || ["", ""];
  pip.hold(prop);
  pip.say(words, 2600);
}

// Pip's eyes follow the mouse.
addEventListener("mousemove", event => {
  for (const one of document.querySelectorAll(".pip")) {
    const box = one.getBoundingClientRect(), x = event.clientX - box.x - box.width / 2, y = event.clientY - box.y - box.height / 3, far = Math.hypot(x, y) || 1;
    one.querySelector(".gaze").style.transform = `translate(${1.3 * x / far}px, ${1.1 * y / far}px)`;
  }
});

// ---------- A race between companies ----------

function pipRace(line, names) {
  const rows = names.map(name => {
    const row = document.createElement("div"), lane = document.createElement("div"), label = document.createElement("span"), time = document.createElement("strong"), racer = makePip(32);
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
