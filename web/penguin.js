// Pip the penguin. Pip walks while the AI works, waits when a person must decide, and dances when a job is done.
// Click Pip for a trick. The movements are in style.css, under "The penguin".
const PIP = `<svg viewBox="0 0 48 52" aria-hidden="true">
  <g class="body">
    <path class="wing left" d="M11 21C5 25 3.500 32 5 37.500c3-.5 6-3.500 7.500-8z"/>
    <path class="wing right" d="M37 21c6 4 7.500 11 6 16.500-3-.5-6-3.500-7.500-8z"/>
    <path class="coat" d="M24 3C15.500 3 11.500 9 11.500 16c0 4-2 8-2 15.500C9.500 42 15 47.500 24 47.500S38.500 42 38.500 31.500c0-7.500-2-11.500-2-15.500C36.500 9 32.500 3 24 3z"/>
    <path class="front" d="M24 13.500c-1.800-3-9-3.200-9 3 0 4 1.500 5 .5 8.500-1 3-2 5-2 8.500 0 7 4 10.500 10.500 10.500s10.500-3.500 10.500-10.500c0-3.500-1-5.500-2-8.500-1-3.500.5-4.500.5-8.500 0-6.200-7.200-6-9-3z"/>
    <g class="eyes"><circle cx="19.500" cy="15.500" r="1.700"/><circle cx="28.500" cy="15.500" r="1.700"/></g>
    <path class="beak" d="M20.800 18.500h6.400L24 22.300z"/>
  </g>
  <ellipse class="foot left" cx="18.500" cy="48.500" rx="5" ry="2.300"/><ellipse class="foot right" cx="29.500" cy="48.500" rx="5" ry="2.300"/>
</svg>`;

const TRICKS = ["dance", "slide", "jump", "wave"];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

function makePip() {
  const pip = document.createElement("button");
  pip.className = "pip";
  pip.title = "Pip the penguin";
  pip.setAttribute("aria-label", "Pip the penguin. Press for a trick.");
  pip.innerHTML = PIP;
  let mood = "", timer = 0, last = "";
  const show = move => { pip.className = `pip ${move}`; };

  // Do something for a while, then go back to what the app is doing.
  const act = (move, time) => {
    clearTimeout(timer);
    show(move);
    timer = setTimeout(() => show(mood), time);
  };
  pip.onclick = () => {
    const left = TRICKS.filter(trick => trick !== last);
    act(last = left[Math.floor(Math.random() * left.length)], 2400);
  };
  pip.feel = kind => {
    clearTimeout(timer);
    mood = kind === "busy" ? "walk" : kind === "wait" ? "tap" : "";
    if (kind === "done") act("dance", 5000);
    else if (kind === "bad") act("sad", 4000);
    else show(mood);
  };
  // Place Pip along a line: 0 is the left end and 1 is the right end.
  pip.go = (place, time = 0.6) => {
    pip.style.transitionDuration = `${time}s`;
    pip.style.setProperty("--way", place > 0.5 ? -1 : 1);  // Slide toward the open side
    pip.style.left = `calc((100% - 36px) * ${pip.place = place})`;
  };
  // Stop at the spot Pip has reached
  pip.halt = () => pip.go(pip.offsetLeft / Math.max(1, pip.parentNode.clientWidth - 36), 0);
  return pip;
}

// The one that lives in the top bar
const pip = makePip();
let walking = 0;
pip.go(0, 0);
document.getElementById("ice").append(pip);

function pipFeels(kind) {
  pip.feel(kind);
  clearInterval(walking);
  pip.halt();
  if (kind !== "busy" || still) return;
  const stroll = () => {
    pip.go(pip.place > 0.5 ? 0 : 1, 5);
  };
  stroll();
  walking = setInterval(stroll, 5000);
}
