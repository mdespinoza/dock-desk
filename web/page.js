// What the page does when you press things. All AI work happens in the Python files.
const $ = id => document.getElementById(id);
const make = (tag, text = "", kind = "") => Object.assign(document.createElement(tag), { textContent: text, className: kind });
const wrap = (kind, ...parts) => { const box = make("div", "", kind); box.append(...parts); return box; };
const pause = ms => new Promise(done => setTimeout(done, ms));
const capital = text => text[0].toUpperCase() + text.slice(1);
const plain = name => capital(name.replaceAll("_", " "));
let providers = [], picked = null, mails = [], open = null, used = { in: 0, out: 0 };

async function ask(path, data) {
  let reply;
  try {
    reply = await fetch(path, data && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  } catch { throw new Error("The app is not running. Start it again in the terminal."); }
  const result = await reply.json();
  if (!reply.ok) throw Object.assign(new Error(result.error), { call: result.call });
  return result;
}

// ---------- Which company does the work ----------

const company = () => picked;
const choice = mail => ({ email: mail.name, provider: company().id, key: $("key").value.trim(), model: $("model").value.trim() });

function pickCompany(provider) {
  picked = provider;
  const practice = provider.id === "practice";
  $("company").replaceChildren(...providers.map(p => new Option(p.has_key ? p.name : `${p.name}: no key yet`, p.id, false, p === provider)));
  $("model").hidden = practice;
  $("key").hidden = provider.has_key;
  $("key").value = "";
  $("model").value = provider.model;
  $("about").textContent = practice
    ? "Answers were written ahead of time, not by an AI."
    : provider.has_key ? "Your saved key goes only to this company." : "Press Keys to save a key, or paste one here to use it until you refresh the page.";
}

function setBusy(value) {
  document.querySelectorAll("header button:not(#openUsage, .otter), .who select, .who input, #all, .actions button").forEach(b => b.disabled = value);
}

// ---------- The line at the bottom ----------

function say(words, kind = "") {
  $("status").textContent = words;
  $("dot").className = kind;
  ottoFeels(kind);
}

function count({ tokens_in = 0, tokens_out = 0 }) {
  used.in += tokens_in;
  used.out += tokens_out;
  showUse();
}

function cost() {
  const [priceIn, priceOut] = company().price;
  if ($("model").value.trim() !== company().model) return "cost unknown";
  return `about $${((used.in * priceIn + used.out * priceOut) / 1e6).toFixed(4)}`;
}

function showUse() {
  $("usage").textContent = `${used.in} tokens in, ${used.out} tokens out, ${cost()}`;
}

function begin(words) {
  setBusy(true);
  used = { in: 0, out: 0 };
  showUse();
  say(words, "busy");
}

// ---------- Behind the scenes: what goes to the AI and what comes back ----------

const COLORS = { ai: "var(--blue)", program: "var(--green)", person: "var(--amber)" };

function note(mail, who, title, content) {
  const code = make("pre"), entry = wrap("", make("h3", title), code);
  entry.style.setProperty("--who", COLORS[who]);
  if (typeof content === "string") code.textContent = content;
  else Object.entries(content).forEach(([label, value]) => code.append(make("b", label), `: ${JSON.stringify(value)}\n`));
  mail.log.append(entry);
  if (mail === open) $("console").scrollTop = $("console").scrollHeight;
}

// ---------- The inbox and the open email ----------

function readMail([name, text]) {
  const [top, ...rest] = text.split("\n\n");
  const line = label => (top.split("\n").find(l => l.startsWith(label + ": ")) || "").slice(label.length + 2);
  const from = line("From");
  const mail = { name, from, who: from.split(" <")[0] || name, subject: line("Subject") || "(no subject)", body: from ? rest.join("\n\n") : text,
                 button: make("button"), view: make("div"), log: make("div") };
  mail.view.append(make("p", "Solve step by step shows the AI and the program working together. Sort gives one quick answer. Compare sends the email to several companies at once.", "empty"));
  return mail;
}

function drawRow(mail) {
  mail.button.replaceChildren(make("strong", mail.who), make("span", mail.answer ? capital(mail.answer.category) : "", "topic"), make("span", mail.subject, "subject"));
  if (mail.answer?.urgent) mail.button.append(make("span", "Urgent", "pill"));
}

function openMail(mail) {
  open = mail;
  mails.forEach(m => m.button.setAttribute("aria-current", m === mail));
  $("subject").textContent = mail.subject;
  $("from").textContent = mail.from || mail.name;
  // Emails break lines early. Join them again so the text fills the space.
  $("text").textContent = mail.body.replace(/([^\n]{45,})\n(?=[^\n])/g, "$1 ");
  $("result").replaceChildren(mail.view);
  mail.log.id = "log";
  $("log").replaceWith(mail.log);
  ottoReads(mail.body);
}

function clear(mail, ...parts) {
  mail.view.replaceChildren(...parts);
  mail.log.replaceChildren();
}

function table(pairs) {
  const list = make("dl");
  for (const [label, value] of pairs) {
    const cell = make("dd");
    cell.append(value);
    list.append(make("dt", label), cell);
  }
  return list;
}

function draft(mail, text) {
  const copy = make("button", "Copy");
  copy.onclick = () => navigator.clipboard.writeText(text).then(() => copy.textContent = "Copied");
  return wrap("draft", wrap("", make("span", `Draft reply to ${mail.who}. Nothing is sent.`), copy), make("p", text));
}

// ---------- What each call used: cost, time and tokens ----------

const KINDS = { input: "Input", cache_read: "Read from cache", cache_write: "Saved to cache", thinking: "Thinking", output: "Answer" };
const dollars = cost => cost === null ? "Not known" : cost < 0.0001 ? "Under $0.0001" : `$${cost.toFixed(4)}`;
const seconds = time => `${time.toFixed(1)} s`;
const written = call => (call.tokens.output || 0) + (call.tokens.thinking || 0);
const read = call => Object.values(call.tokens).reduce((a, b) => a + b, 0) - written(call);

function tiles(kind, pairs) {
  return wrap(kind, ...pairs.map(([label, value]) => wrap("", make("span", label), make("strong", value))));
}

// One card for one call. It goes in the panel on the right, and under the answer when an email is sorted.
function callCard(call, title) {
  const card = wrap("call", make("h3", title),
    tiles("tiles", [["Cost", dollars(call.cost)], ["Time", seconds(call.seconds)], ["Tokens per s", call.speed === null ? "Not known" : call.speed.toLocaleString()]]),
    table(Object.entries(call.tokens).map(([kind, number]) => [KINDS[kind], `${number.toLocaleString()} tokens`])),
    table([["Model", call.model], ["Why it stopped", call.stopped]]));
  const full = make("details"), code = make("pre");
  // Draw it only when someone opens it.
  full.ontoggle = () => code.textContent ||= JSON.stringify(call.reply, null, 2);
  full.append(make("summary", "The company's full reply"), code);
  card.append(full, make("p", call.cost === null ? "To see the cost, add this model's prices to stats.py." : "The cost is an estimate from the prices in stats.py."));
  return card;
}

function noteCall(mail, call, number) {
  if (!call) return;
  const card = callCard(call, `Call ${number} used`);
  card.style.setProperty("--who", COLORS.ai);
  mail.log.append(card);
  if (mail === open) $("console").scrollTop = $("console").scrollHeight;
}

// All the calls of one step-by-step job, with a total
function callTable(calls) {
  if (!calls.length) return make("p", "Practice mode made no calls to an AI, so this cost nothing.", "empty after");
  const list = make("table"), sum = pick => calls.reduce((total, call) => total + pick(call), 0);
  const row = (tag, ...cells) => { const line = make("tr"); line.append(...cells.map(cell => make(tag, cell))); list.append(line); };
  row("th", "", "Cost", "Time", "Tokens in", "Tokens out");
  calls.forEach((call, i) => row("td", `Call ${i + 1}`, dollars(call.cost), seconds(call.seconds), read(call).toLocaleString(), written(call).toLocaleString()));
  row("th", "Total", dollars(calls.some(call => call.cost === null) ? null : sum(call => call.cost)), seconds(sum(call => call.seconds)), sum(read).toLocaleString(), sum(written).toLocaleString());
  return wrap("call after", make("h3", "What this job used"), list, make("p", "Time is the wait for the AI only. The cost is an estimate from the prices in stats.py."));
}

// ---------- Job 1: sort an email. One question, one answer. ----------

async function sortMail(mail) {
  mail.cost = 0;
  clear(mail, make("p", "Sorting…", "empty"));
  note(mail, "program", "Program sends", "The instructions, the email and the answer shape");
  try {
    const result = await ask("/api/sort", choice(mail));
    count(result);
    const a = mail.answer = result.answer;
    if (result.call) mail.cost = result.call.cost;
    record(result.call, company().id, "Sort", mail.subject);
    note(mail, "ai", company().id === "practice" ? "Practice answer comes back" : "AI answers", a);
    mail.view.replaceChildren(
      table([["Topic", capital(a.category)], ["Order", a.order_number || "None given"], ["Urgent today", a.urgent ? make("span", "Yes", "pill") : "No"], ["Summary", a.summary]]),
      draft(mail, a.suggested_reply),
      result.call ? callCard(result.call, "What this call used") : callTable([]));
    mail.view.lastChild.classList.add("after");
    drawRow(mail);
    return true;
  } catch (error) {
    mail.view.replaceChildren(make("p", error.message, "error"));
    noteCall(mail, error.call, 1);
    record(error.call, company().id, "Sort", mail.subject);
    if (error.call) mail.cost = error.call.cost;
    return error.call ? false : "stop";  // No reply at all. The next email would fail the same way.
  }
}

// Sort one email, or all of them. "watch" hears about each email as it starts and ends, and can ask to stop.
async function sortMany(chosen, watch = () => true) {
  begin(chosen.length > 1 ? "Sorting the inbox" : "Sorting one email");
  ottoDoes("sort");
  let done = 0;
  let stopped = false, spent = 0;
  for (const mail of chosen) {
    if (!watch(mail, "busy")) break;
    const practice = company().id === "practice", start = performance.now();
    const result = await sortMail(mail);
    if (practice && chosen.length > 1) await pause(600);  // Slow enough to follow in class
    if (result === true) done++;
    spent = mail.cost === null || spent === null ? null : spent + mail.cost;
    watch(mail, result === true ? "done" : "bad", practice ? null : (performance.now() - start) / 1000);
    if (stopped = result === "stop") { openMail(mail); break; }
  }
  say(`Sorted ${done} of ${chosen.length}${stopped && chosen.length > 1 ? ". Stopped at the first problem." : ""}${spent ? `, about ${dollars(spent)}` : ""}`, done === chosen.length ? "done" : "bad");
  setBusy(false);
}

// ---------- The window that shows progress while the whole inbox is sorted ----------

let sorting = false;

async function sortAll() {
  if (sorting) return $("sortDialog").showModal();  // It was hidden. Show it again.
  sorting = true;
  let stop = false, finished = 0, now = null;
  const rider = makeOtto(), lane = wrap("lane", rider), top = make("div");
  $("sortTop").replaceChildren(top, lane, meter(0, "big"), make("p"));
  rider.go(0, 0);
  rider.feel("busy");
  rider.hold("letter");
  mails.forEach(mail => mail.cost = 0);
  const rows = new Map(mails.map(mail => [mail, { state: "wait", row: make("button") }]));

  const drawOne = mail => {
    const { state, row, time } = rows.get(mail), a = state === "done" ? mail.answer : null;
    const words = { wait: "Waiting", busy: "Reading the email and writing an answer…", bad: mail.view.querySelector(".error")?.textContent, skip: "Not sorted" };
    row.className = state;
    row.replaceChildren(make("i"), make("strong", mail.subject), make("span", a ? capital(a.category) : "", "topic"), make("p", a ? a.summary : words[state]));
    if (a?.urgent) row.querySelector(".topic").append(make("b", "Urgent", "pill"));
    if (time && mail.cost !== 0) row.querySelector(".topic").append(make("small", `${seconds(time)}, ${dollars(mail.cost)}`));
  };
  const drawTop = () => {
    const tokens = used.in + used.out;
    const practice = company().id === "practice", ended = mails.filter(m => rows.get(m).state === "done");
    const costs = mails.map(m => m.cost || 0), cost = mails.some(m => m.cost === null) ? null : costs.reduce((a, b) => a + b, 0);
    $("sortTitle").textContent = sorting ? "Sorting the inbox" : finished === mails.length ? "The inbox is sorted" : mails.some(m => rows.get(m).state === "skip") ? "Sorting stopped" : "Sorted, with a problem";
    top.replaceChildren(wrap("budget", make("span", now ? `${practice ? "Practice mode" : company().name} is working on “${now.subject}”` : ended.length ? `${ended.filter(m => m.answer.urgent).length} urgent today. Click an email to open its reply.` : "No emails were sorted."), make("strong", `${finished} of ${mails.length}`)));
    $("sortTop").lastChild.textContent = practice ? "Practice mode uses no tokens and costs nothing." : `${tokens.toLocaleString()} tokens${sorting ? " so far" : ""}${tokens ? `, about ${dollars(cost)}` : ""}`;
  };
  const watch = (mail, state, time) => {
    if (stop && state === "busy") return false;
    Object.assign(rows.get(mail), { state, time });
    now = state === "busy" ? mail : null;
    if (state === "done") finished++;
    drawOne(mail);
    if (state === "busy") { drawTop(); rows.get(mail).row.scrollIntoView({ block: "nearest" }); }
    else {
      $("sortTop").querySelector(".meter i").style.width = `${100 * finished / mails.length}%`;
      rider.go(finished / mails.length);
    }
    return true;
  };

  mails.forEach(mail => {
    drawOne(mail);
    rows.get(mail).row.onclick = () => { openMail(mail); $("sortDialog").close(); };
  });
  $("sortRows").replaceChildren(...mails.map(mail => rows.get(mail).row));
  $("stopSort").hidden = false;
  $("stopSort").disabled = false;
  $("stopSort").textContent = "Stop";
  $("stopSort").onclick = () => { stop = true; $("stopSort").disabled = true; $("stopSort").textContent = "Stopping…"; };
  $("closeSort").textContent = "Hide";
  drawTop();
  $("sortDialog").showModal();

  const work = sortMany(mails, watch);
  $("all").disabled = false;
  $("all").textContent = "Show progress";
  await work;
  sorting = false;
  now = null;
  rider.hold("");
  rider.feel(finished === mails.length ? "done" : "bad");
  for (const [mail, one] of rows) if (one.state === "wait") { one.state = "skip"; drawOne(mail); }
  drawTop();
  $("all").textContent = "Sort all";
  $("stopSort").hidden = true;
  $("closeSort").textContent = "Close";
}

// ---------- Job 2: solve an email step by step. The program runs the tools. ----------

function addStep(list, call) {
  const item = make("li"), title = make("h3", plain(call.tool)), words = Object.values(call.details).join(", ");
  if (words && call.tool !== "book_delivery") title.append(make("code", words));
  const answer = make("p", "Working…");
  item.append(make("i"), title, answer);
  list.append(item);
  item.scrollIntoView({ block: "nearest" });
  return { ...call, item, answer };
}

function finishStep({ item, answer }, words, kind) {
  item.className = kind;
  item.querySelector(".approve")?.remove();
  answer.hidden = false;
  answer.textContent = words;
}

function askPerson({ item, answer, details }) {
  return new Promise(decide => {
    const yes = make("button", "Yes, book it", "go"), no = make("button", "No");
    const choose = value => { yes.disabled = no.disabled = true; decide(value); };
    yes.onclick = () => choose(true);
    no.onclick = () => choose(false);
    item.className = "ask";
    answer.hidden = true;
    item.append(wrap("approve", make("strong", "The program stopped. This step needs your yes."), table(Object.entries(details).map(([k, v]) => [plain(k), String(v)])), yes, no));
    item.scrollIntoView({ block: "nearest" });
    yes.focus({ preventScroll: true });
  });
}

async function solve(mail) {
  begin("Reading the email");
  const list = make("ol"), practice = company().id === "practice", ai = practice ? "Practice script" : "AI", calls = [];
  const waiting = make("p", "Waiting for the AI…", "empty waiting");
  clear(mail, list);
  note(mail, "program", "Program sends", "The instructions, the email and the list of tools");
  try {
    const { job } = await ask("/api/job/start", choice(mail));
    let steps = [], state = "working";
    while (state !== "done") {
      let approved = null;
      if (state === "approval") {
        say("Waiting for a person", "wait");
        ottoDoes(steps[0].tool);
        approved = await askPerson(steps[0]);
        say("Working", "busy");
      }
      if (!steps.length && !practice) mail.view.append(waiting);
      const step = await ask("/api/job/next", { job, approved });
      waiting.remove();
      count(step);
      state = step.state;
      if (step.who === "ai") {
        if (step.call) calls.push(step.call);
        noteCall(mail, step.call, calls.length);
        record(step.call, company().id, "Solve step by step", mail.subject);
        for (const call of step.calls) note(mail, "ai", `${ai} asks for a tool`, { tool: call.tool, ...call.details });
        steps = step.calls.map(call => addStep(list, call));
        if (steps.length) { say(plain(steps[0].tool), "busy"); ottoDoes(steps[0].tool); }
        if (step.reply) {
          note(mail, "ai", `${ai} is finished`, "No more tools. It writes the reply.");
          mail.view.append(draft(mail, step.reply));
          mail.view.lastChild.scrollIntoView({ block: "nearest" });
        }
      } else {
        finishStep(steps.shift(), step.result, approved === false ? "no" : "done");
        if (step.who === "person") note(mail, "person", "Person decides", approved ? "Yes" : "No");
        note(mail, "program", "Program sends back", step.result);
      }
      if (practice && state === "working") await pause(650);  // Slow enough to follow in class
    }
    mail.view.append(callTable(calls));
    say("Reply is ready", "done");
  } catch (error) {
    waiting.remove();
    list.querySelectorAll("li:not(.done):not(.no)").forEach(item => { item.className = "no"; item.querySelector(".approve")?.remove(); });
    mail.view.append(make("p", error.message, "error"));
    if (error.call) calls.push(error.call);
    noteCall(mail, error.call, calls.length);
    record(error.call, company().id, "Solve step by step", mail.subject);
    if (calls.length) mail.view.append(callTable(calls));
    say("Stopped. A person should look at this one.", "bad");
  }
  setBusy(false);
}

// ---------- The three requests, side by side ----------

const LONGEST = 74;  // Cut longer text, so that the shape is easy to see
function layOut(value, gap = "") {
  if (typeof value === "string" && value.length > LONGEST) return JSON.stringify(value.slice(0, LONGEST).trim() + "…");
  const short = JSON.stringify(value);
  if (typeof value !== "object" || short.length < 56) return short;
  if (Array.isArray(value) && value.every(v => typeof v === "string")) return "[" + value.map(v => JSON.stringify(v)).join(", ") + "]";
  const inner = gap + "  ", list = Array.isArray(value);
  const lines = list ? value.map(v => inner + layOut(v, inner)) : Object.entries(value).map(([k, v]) => `${inner}"${k}": ${layOut(v, inner)}`);
  return `${list ? "[" : "{"}\n${lines.join(",\n")}\n${gap}${list ? "]" : "}"}`;
}

let requests = [];
function drawRequests(kind) {
  $("tabSort").setAttribute("aria-pressed", kind === "sort");
  $("tabSteps").setAttribute("aria-pressed", kind === "steps");
  $("tabCaching").setAttribute("aria-pressed", kind === "caching");
  $("three").replaceChildren(...requests.map(item => {
    const [url, headers, body] = item[kind], text = make("pre");
    text.append(`POST ${url}\n\n`);
    for (const [label, value] of Object.entries(headers)) text.append(label === "Content-Type" ? label : make("b", label), `: ${value}\n`);
    text.append("\n{\n");
    Object.entries(body).forEach(([label, value], i, all) => text.append("  ", make("b", `"${label}"`), `: ${layOut(value, "  ")}${i < all.length - 1 ? "," : ""}\n`));
    text.append("}");
    return wrap("", make("h3", item.name), text);
  }));
}

async function showRequests() {
  requests = (await ask("/api/preview", { email: open.name })).companies;
  drawRequests("sort");
  $("dialog").showModal();
}

// ---------- The Keys screen: save, replace or remove a key on this computer ----------

const WHERE = { claude: "https://platform.claude.com", openai: "https://platform.openai.com", gemini: "https://aistudio.google.com" };

function drawKeys({ keys }) {
  $("keyList").replaceChildren(...keys.map(item => {
    const row = make("form"), name = make("label", item.name), box = make("input"), save = make("button", item.ending ? "Replace" : "Save"), remove = make("button", "Remove"), check = make("button", "Check");
    const state = make("span", item.ending ? `Saved, ends in ${item.ending}` : "No key yet", item.ending ? "state on" : "state");
    Object.assign(box, { type: "password", id: `key-${item.id}`, autocomplete: "off", spellcheck: false, placeholder: item.ending ? "Paste a new key to replace it" : "Paste your key" });
    name.htmlFor = box.id;
    box.onfocus = () => { guard.feel("shy"); guard.say("I'm not looking!", 0); };
    box.onblur = () => { guard.feel(""); guard.say(""); };
    remove.type = check.type = "button";
    remove.disabled = check.disabled = !item.ending;
    const tell = (words, kind) => { row.querySelector(".told")?.remove(); row.append(make("p", words, `told ${kind}`)); };
    check.onclick = async () => {
      check.disabled = true;
      tell("Checking…", "");
      try { tell((await ask("/api/keys/check", { provider: item.id })).message, "good"); }
      catch (error) { tell(error.message, "error"); }
      check.disabled = false;
    };
    const change = async key => {
      try {
        const result = await ask("/api/keys", { provider: item.id, key });
        for (const one of result.keys) providers.find(p => p.id === one.id).has_key = Boolean(one.ending);
        pickCompany(company());
        drawKeys(result);
        guard.feel("");
        guard.act(key ? "wave" : "");
        guard.say(key ? "Saved. Git can't see it." : "Gone.", 3500);
      } catch (error) { tell(error.message, "error"); }
    };
    row.onsubmit = event => { event.preventDefault(); if (box.value.trim()) change(box.value); else box.focus(); };
    remove.onclick = () => change("");
    row.append(name, state, box, save, check, remove);
    if (item.locked) {
      state.textContent = `Set outside this app, ends in ${item.ending}`;
      box.disabled = save.disabled = remove.disabled = true;
    } else if (!item.ending) {
      row.append(Object.assign(make("a", "Get a key"), { href: WHERE[item.id], target: "_blank", rel: "noreferrer" }));
    }
    return row;
  }));
}

const guard = makeOtto(52);  // Otto looks away while you type a key
$("keyLane").append(guard);

async function openKeys() {
  guard.go(0, 0);
  guard.feel("");
  drawKeys(await ask("/api/keys"));
  $("keyDialog").showModal();
}

// ---------- Compare: the same email goes to two or three companies at the same time ----------

const NO_VALUE = "Not reported";
const tokenRow = kind => [kind.startsWith("cache") ? KINDS[kind] : `${KINDS[kind]} tokens`, run => run.call && (run.call.tokens[kind]?.toLocaleString() ?? NO_VALUE)];
const ROWS = [
  ["Cost", run => run.call && dollars(run.call.cost), { number: run => run.call?.cost, best: "Cheapest" }],
  ["Time", run => run.call && seconds(run.call.seconds), { number: run => run.call?.seconds, best: "Fastest" }],
  ["Tokens per s", run => run.call && (run.call.speed?.toLocaleString() ?? "Not known")],
  ...Object.keys(KINDS).map(tokenRow),
  ["Model", run => run.call?.model],
  ["Why it stopped", run => run.call?.stopped],
  ["Topic", run => run.answer && capital(run.answer.category), { agree: true }],
  ["Order", run => run.answer && (run.answer.order_number || "None given"), { agree: true }],
  ["Urgent today", run => run.answer && (run.answer.urgent ? "Yes" : "No"), { agree: true }],
  ["Draft reply", run => run.answer?.suggested_reply],
];
const skipped = new Set();  // The companies you unticked
let comparing = false;

function drawPick() {
  const real = providers.filter(p => p.id !== "practice");
  const chosen = real.filter(p => p.has_key && !skipped.has(p.id));
  const run = make("button", comparing ? "Running…" : "Run them together", "go");
  run.id = "run";
  run.disabled = comparing || chosen.length < 2;
  run.onclick = () => compare(open, chosen);
  const boxes = real.map(provider => {
    const label = make("label", "", provider.has_key ? "" : "off"), box = Object.assign(make("input"), { type: "checkbox", checked: chosen.includes(provider), disabled: comparing || !provider.has_key });
    box.onchange = () => { box.checked ? skipped.delete(provider.id) : skipped.add(provider.id); drawPick(); };
    label.append(box, provider.has_key ? provider.name : `${provider.name}: no key yet`);
    return label;
  });
  $("pick").replaceChildren(...boxes);
  if (real.some(p => !p.has_key)) {
    const add = make("button", "Add a key");
    add.disabled = comparing;
    add.onclick = () => openKeys().catch(error => say(error.message, "bad"));
    $("pick").append(add);
  }
  $("pick").append(run);
  if (chosen.length < 2) $("pick").append(make("span", "Pick at least two companies with a saved key."));
}

function drawRuns(runs) {
  const list = make("table"), finished = runs.every(run => run.done), head = make("tr");
  head.append(make("th"), ...runs.map(run => make("th", run.name)));
  list.append(head);
  for (const [label, show, { number, best, agree } = {}] of ROWS) {
    const line = make("tr"), title = make("th", label), numbers = number ? runs.map(run => number(run) ?? null) : [];
    // Only a complete answer can win, and only when every company is done.
    const right = runs.map((run, i) => run.answer ? numbers[i] : null).filter(n => n !== null && n !== undefined);
    const lowest = finished && right.length > 1 ? Math.min(...right) : null, highest = Math.max(...numbers.filter(n => n !== null));
    if (agree && new Set(runs.filter(run => run.answer).map(show)).size > 1) title.append(make("span", "Different", "tag"));
    line.append(title, ...runs.map((run, i) => {
      const cell = make("td", show(run) || (run.done ? "–" : "…"));
      if (number && numbers[i] !== null) {
        if (run.answer && numbers[i] === lowest) cell.append(make("span", best, "tag best"));
        const bar = make("i");
        bar.style.width = `${Math.max(2, highest ? 100 * numbers[i] / highest : 0)}%`;
        cell.append(bar);
      }
      return cell;
    }));
    list.append(line);
  }
  const problems = runs.filter(run => run.error).map(run => make("p", `${run.name}: ${run.error}`, "error"));
  const costs = runs.map(run => run.call?.cost).filter(cost => typeof cost === "number");
  const total = finished && costs.length ? `Together, about ${dollars(costs.reduce((a, b) => a + b, 0))}. ` : "";
  $("compare").replaceChildren(...problems, list, make("p", `${total}Costs are estimates from the prices in stats.py. Times change from run to run, so try it more than once. Each company cuts text into tokens its own way, so compare the cost, not the token counts.`));
}

async function compare(mail, companies) {
  comparing = true;
  drawPick();
  const runs = mail.runs = companies.map(({ id, name }) => ({ id, name, done: false }));
  drawRuns(runs);
  $("race").replaceChildren();
  const race = otterRace($("race"), runs.map(run => run.name));
  await Promise.all(runs.map(async (run, number) => {
    // No key is sent from the page. The program uses the saved one, and the model named in settings.py.
    try { Object.assign(run, await ask("/api/sort", { email: mail.name, provider: run.id })); }
    catch (error) { Object.assign(run, { error: error.message, call: error.call }); }
    record(run.call, run.id, "Compare companies", mail.subject);
    run.done = true;
    race.finish(number, run.answer ? seconds(run.call.seconds) : "Stopped", Boolean(run.answer));
    drawRuns(runs);
  }));
  const times = runs.map(run => run.answer ? run.call.seconds : Infinity), best = Math.min(...times);
  if (best < Infinity) race.win(times.indexOf(best));
  comparing = false;
  drawPick();
}

function openCompare() {
  if (!comparing) {
    $("compareAbout").textContent = `“${open.subject}” from ${open.who} goes to each company you pick at the same moment. Each one is a real call that costs a little.`;
    $("compare").replaceChildren();
    $("race").replaceChildren();
    if (open.runs) drawRuns(open.runs);  // The last comparison of this email stays until you run it again.
    drawPick();
  }
  $("compareDialog").showModal();
}

// ---------- Caching: a conversation about one long handbook ----------

let example = null, shown = null, asked = 0, story = 0, range = 5;  // "asked" is how many questions have been answered so far
const walks = {};  // The two lines that Otto swims: with caching and without
const rowsNow = () => shown.real ? shown.real.rows : shown.rows;
const hasKey = one => Boolean(providers.find(p => p.id === one.id && p.id !== "practice")?.has_key);
const cached = row => (row?.tokens.cache_read || 0) + (row?.tokens.cache_write || 0) > 0;
const addUp = (rows, kind) => rows.some(row => row[kind] === null) ? null : rows.reduce((sum, row) => sum + row[kind], 0);

async function openCaching() {
  example ??= await ask("/api/caching");
  if (!shown) {
    shown = example.companies[0];  // Practice
    for (const [kind, id, title] of [["without", "runWithout", "Without caching"], ["with", "runWith", "With caching"]]) {
      const walker = makeOtto(50), cost = make("strong"), sent = make("small"), shelf = wrap("ai", make("b"), make("small"), make("i"));
      walker.go(0, 0);
      walks[kind] = { walker, cost, sent, shelf };
      $(id).append(wrap("runhead", make("span", title), sent, cost), wrap("road", wrap("lane", walker), shelf));
    }
  }
  $("cachingAbout").textContent = `An AI remembers nothing between calls, so our ${example.words.toLocaleString()}-word handbook and everything said so far go along with every question. With caching, the company keeps all that ready, and Otto only has to carry what is new.`;
  $("cachingDialog").showModal();
  if (!shown.real?.busy) showTab(shown);
  drawCaching();
}

// Nothing runs until you press Ask them. Real answers stay on their tab.
function showTab(one) {
  stopStory();
  shown = one;
  asked = one.real ? one.real.rows.length : 0;
  restWalkers(false);
  drawCaching();
}

function drawCaching() {
  const real = shown.real, rows = rowsNow(), busy = example.companies.some(c => c.real?.busy), practice = shown.id === "practice", name = practice ? "The AI" : shown.name.split(" ")[0], has = hasKey(shown);
  $("cachingTabs").replaceChildren(...example.companies.map(c => {
    const tab = make("button", c.name.split(" ")[0]);
    tab.setAttribute("aria-pressed", c === shown);
    tab.onclick = () => showTab(c);
    return tab;
  }));

  // The result so far, in one big line
  const before = rows.slice(0, asked), without = addUp(before, "without"), paid = addUp(before, "with");
  const change = without ? Math.round(100 * (paid / without - 1)) : 0, questions = asked === 1 ? "1 question" : `${asked} questions`;
  $("cachingResult").textContent = !asked ? "Ready" : paid === null ? "Not known" : change < 0 ? `${-change}% less` : change > 0 ? `${change}% more` : "No savings yet";
  $("cachingResult").className = change < 0 ? "good" : change > 0 ? "more" : "";
  $("cachingWords").textContent = !asked ? `Five questions, one conversation. ${practice ? "Practice is free." : has ? `This makes five real calls to ${name}.` : `Add a key to ask ${name} for real, or see an estimate.`}` : paid === null ? "Add this model's prices to stats.py to see the cost." : `${questions}: ${dollars(paid)} with caching, ${dollars(without)} without.`;
  $("cachingSource").textContent = real ? `Real calls to ${shown.model}. “Without” is the same calls at the normal price.` : has ? `Uses your saved key and ${shown.model}. The price list says about ${dollars(addUp(shown.rows, "with"))}.` : practice ? "Uses Claude's prices and answers written ahead of time. No call is made." : `An estimate from the price list for ${shown.model}. No call is made.`;
  $("cachingKey").hidden = has || practice;
  $("askThem").disabled = has ? busy : Boolean(story);
  $("askThem").textContent = real?.busy || story && !real ? "Asking…" : asked === rows.length || real ? "Ask them again" : "Ask them";
  $("cachingError").hidden = !real?.error;
  $("cachingError").textContent = real?.error || "";

  // The two lines
  for (const [kind, sum] of [["without", without], ["with", paid]]) {
    const { cost, sent, shelf } = walks[kind], full = kind === "with" && asked > 0 && (cached(rows[asked - 1]) || cached(rows[asked]));
    cost.textContent = asked ? dollars(sum) : "$0";
    const read = asked && rows[asked - 1].tokens, fresh = read && read.input + (read.cache_write || 0);
    sent.textContent = !read ? "" : kind === "without" ? `Question ${asked} sends ${(fresh + (read.cache_read || 0)).toLocaleString()} tokens` : `Only ${fresh.toLocaleString()} are new`;
    if (kind === "with" && !(read.cache_read > 0)) sent.textContent = read ? "Sends all of it too" : "";
    shelf.className = `ai ${full ? "full" : ""}`;
    shelf.children[0].textContent = name;
    shelf.children[1].textContent = full ? "All of it kept" : asked ? "Nothing kept" : "";
  }
  const now = rows[asked - 1];
  $("askedNow").replaceChildren(...(now ? [make("b", `Question ${asked} of ${shown.rows.length}: ${now.question}`), ` ${now.answer || ""}`] : [real?.busy ? "Waiting for the first answer…" : "Press Ask them to start."]));
  $("playCaching").hidden = !story && !(asked && asked < rows.length) && !real;
  $("playCaching").textContent = story ? "Pause" : asked && asked < rows.length ? "Continue" : "Play again";
  $("nextCaching").textContent = asked && asked < rows.length ? "Next question" : "One question at a time";
  $("playCaching").disabled = Boolean(real?.busy) || !rows.length;
  $("nextCaching").disabled = Boolean(real?.busy) || !rows.length || has && !real;  // Real answers come first
  drawChart(rows);

  $("cachingFacts").replaceChildren(...Object.entries(shown.facts).map(([label, value]) => wrap("", make("span", label), make("strong", value))));
  const list = make("table"), tokens = (row, kind) => (row.tokens[kind] || 0).toLocaleString();
  const add = (tag, ...cells) => { const tr = make("tr"); tr.append(...cells.map(cell => { const box = make(tag); box.append(cell); return box; })); list.append(tr); };
  add("th", "Question", "Normal price", "Saved to cache", "Read from cache", "Without", "With");
  rows.forEach((row, i) => {
    const question = wrap("", make("strong", `${i + 1}. ${row.question}`));
    if (row.answer) question.append(make("p", row.answer));
    add("td", question, tokens(row, "input"), tokens(row, "cache_write"), tokens(row, "cache_read"), dollars(row.without), dollars(row.with));
    if (row.with > row.without) list.lastChild.lastChild.className = "more";
  });
  $("cachingTable").replaceChildren(list, make("p", "The three middle columns count tokens read. Written tokens cost the same either way, and both prices include them."));
}

// The chart: the total after each question. Five questions follow Otto. Longer ones are an estimate.
function drawChart(rows) {
  $("chartTitle").textContent = range > 5 ? "Total cost, estimated" : "Total cost so far";
  $("chartRange").replaceChildren(...[5, 20, 100].map(number => {
    const tab = make("button", String(number));
    tab.title = `${number} questions`;
    tab.setAttribute("aria-pressed", number === range);
    tab.onclick = () => { range = number; drawCaching(); };
    return tab;
  }));
  const [first, next, third] = shown.rows, long = range > 5, list = long ? Array.from({ length: range }, (_, i) => i ? longer(i) : first) : rows.slice(0, asked);
  // Each question sends a little more than the one before it.
  function longer(i) { return { with: next.with === null ? null : next.with + (i - 1) * (third.with - next.with), without: next.without + (i - 1) * (third.without - next.without) }; }
  if (first.with === null || list.some(row => row.with === null)) return $("costChart").replaceChildren(make("p", "Add this model's prices to stats.py to see the chart.", "empty"));
  const all = long ? list : rows.length === 5 ? rows : [...rows, ...shown.rows.slice(rows.length)];
  const totals = kind => { let sum = 0; return list.map(row => sum += row[kind]); };
  const top = Math.max(addUp(all, "without"), addUp(all, "with")) * 1.08, lines = { without: totals("without"), with: totals("with") };
  const x = n => 14 + 360 * (n - 1) / (range - 1), y = cost => 216 - 196 * cost / top;
  let art = [0, 0.25, 0.5, 0.75, 1].map(part => `<path class="grid" d="M4 ${216 - 196 * part}H384"/>`).join("");
  for (const n of range === 5 ? [1, 2, 3, 4, 5] : range === 20 ? [1, 5, 10, 15, 20] : [1, 25, 50, 75, 100]) art += `<text x="${x(n)}" y="236" text-anchor="middle">${n}</text>`;
  art += `<text x="194" y="256" text-anchor="middle">Questions asked</text>`;
  const even = lines.with.findIndex((cost, i) => cost < lines.without[i]) + 1;
  if (even) art += `<path class="even" d="M${x(even)} 216V18"/><text class="evenword" x="${x(even) + (long ? 8 : -6)}" y="12" text-anchor="start">Cheaper from question ${even}</text>`;
  for (const kind of ["without", "with"]) {
    const points = lines[kind].map((cost, i) => [x(i + 1), y(cost), cost]);
    if (!points.length) continue;
    art += `<path class="${kind}" d="M${points.map(([a, b]) => `${a} ${b}`).join("L")}"/>`;
    if (!long) art += points.map(([a, b, cost], i) => `<circle class="${kind}" cx="${a}" cy="${b}" r="4.5"><title>After question ${i + 1}, ${kind} caching: ${dollars(cost)}</title></circle>`).join("");
  }
  // The names go at the end of each line, moved apart if they would touch.
  if (list.length) {
    let a = y(lines.without.at(-1)), b = y(lines.with.at(-1));
    const gap = 38 - Math.abs(a - b);
    if (gap > 0) { const up = a <= b ? 1 : -1; a -= up * gap / 2; b += up * gap / 2; }
    const low = Math.max(a, b) - 196;
    if (low > 0) { a -= low; b -= low; }
    for (const [kind, place, word] of [["without", a, "Without"], ["with", b, "With"]])
      art += `<text class="${kind}" x="${x(list.length) + 12}" y="${place + 1}">${word}<tspan x="${x(list.length) + 12}" dy="17">${dollars(lines[kind].at(-1))}</tspan></text>`;
  }
  $("costChart").innerHTML = `<svg viewBox="0 0 460 262" role="img" aria-label="The total cost with and without caching after each question">${art}</svg>`;
}

// Without caching, Otto carries everything said so far, and the pile grows with each answer.
// With caching, Otto carries only what is new.
async function tellOne() {
  const mine = story, rows = rowsNow(), row = rows[asked], light = row.tokens.cache_read > 0, both = Object.values(walks).map(run => run.walker);
  const gone = () => mine !== story;
  walks.without.walker.hold(`pile${asked}`);
  walks.with.walker.hold(light ? "slip" : `pile${asked}`);
  for (const walker of both) { walker.feel("busy"); walker.go(1, light && walker === walks.with.walker ? 0.8 : 1.3); }
  await pause(1350);
  if (gone()) return;
  asked++;
  const kept = cached(row) || cached(rows[asked]);
  walks.with.walker.hold(kept ? "" : `pile${asked - 1}`);  // The AI kept it all, so Otto swims back with nothing
  drawCaching();
  if (light) walks.with.shelf.classList.add("used");
  await pause(350);
  if (gone()) return;
  both.forEach(walker => walker.go(0, 0.6));
  await pause(650);
  if (gone()) return;
  // Back on the left, this question and its answer land on the pile as a new book.
  walks.without.walker.hold(`pile${asked}`);
  if (!kept) walks.with.walker.hold(`pile${asked}`);
  await pause(550);
}

function restWalkers(finished) {
  for (const [kind, { walker }] of Object.entries(walks)) { walker.hold(kind === "without" && asked ? `pile${asked}` : ""); walker.go(0, 0); walker.feel(""); }
  if (asked) walks.without.walker.feel("busy");  // Still floating under the pile
  if (finished && addUp(rowsNow(), "with") < addUp(rowsNow(), "without")) {
    walks.with.walker.feel("done");
    walks.without.walker.say("So heavy…", 4000);
  }
}

function stopStory() {
  story = 0;
  if (shown && walks.with) restWalkers(false);
}

let stories = 0;
async function playStory() {
  if (story) { stopStory(); return drawCaching(); }
  const mine = story = ++stories;
  if (asked >= rowsNow().length) asked = 0;
  restWalkers(false);
  drawCaching();
  while (story === mine && asked < rowsNow().length) await tellOne();
  if (story !== mine) return;
  story = 0;
  restWalkers(true);
  drawCaching();
}

async function nextStory() {
  const rows = rowsNow();
  if (story) stopStory();
  if (asked >= rows.length) asked = 0;
  const mine = story = ++stories;
  restWalkers(false);
  drawCaching();
  await tellOne();
  if (story !== mine) return;
  story = 0;
  restWalkers(asked === rows.length);
  drawCaching();
}

async function runCaching(one) {
  stopStory();
  const mine = story = ++stories;
  one.real = { rows: [], busy: true };
  asked = 0;
  drawCaching();
  try {
    // One at a time. Each call sends the answers we already have.
    for (let number = 0; number < one.rows.length; number++) {
      if (story === mine) Object.values(walks).forEach(run => run.walker.feel("wait"));
      const row = await ask("/api/caching", { provider: one.id, earlier: one.real.rows.map(row => row.answer) });
      record({ tokens: row.tokens, cost: row.with }, one.id, "Caching", "The handbook questions");
      one.real.rows.push(row);
      if (story === mine && shown === one) await tellOne();
    }
  } catch (error) {
    record(error.call, one.id, "Caching", "The handbook questions");
    one.real.error = error.message;
  }
  one.real.busy = false;
  if (story === mine) {
    story = 0;
    restWalkers(!one.real.error);
  }
  if (shown === one && !story) asked = one.real.rows.length;
  drawCaching();
}

// ---------- Usage: a token budget, the kinds of tokens, and what is using the most ----------

const total = tokens => Object.values(tokens).reduce((a, b) => a + b, 0);
const recall = (store, name, otherwise) => { try { return JSON.parse(store.getItem(name)) ?? otherwise; } catch { return otherwise; } };
const ledger = recall(sessionStorage, "calls", []);  // Every real call since you opened this tab
let budget = recall(localStorage, "budget", 50000), group = "email", showExample = false;

// Made-up numbers, so a class can read this screen without a key.
const EXAMPLE = [
  ["claude", "Solve step by step", "Where is my water??", { input: 6900, thinking: 640, output: 810 }, 0.0566],
  ["openai", "Compare companies", "Some boxes got wet", { input: 790, thinking: 410, output: 170 }, 0.0295],
  ["claude", "Compare companies", "Some boxes got wet", { input: 830, thinking: 120, output: 190 }, 0.0095],
  ["gemini", "Compare companies", "Some boxes got wet", { input: 760, thinking: 520, output: 160 }, 0.0062],
  ["claude", "Caching", "The handbook questions", { input: 100, cache_write: 3900, cache_read: 15600, output: 300 }, 0.0290],
  ["openai", "Sort", "Bent part and a missing box", { input: 810, thinking: 260, output: 180 }, 0.0241],
].map(([who, job, email, tokens, cost]) => ({ who, job, email, tokens, cost }));

function record(call, who, job, email) {
  if (!call) return;  // Practice mode makes no calls.
  ledger.push({ who, job, email, tokens: call.tokens, cost: call.cost });
  sessionStorage.setItem("calls", JSON.stringify(ledger));
  drawMini();
  if ($("usageDialog").open) drawUsage();
}

const level = share => share >= 1 ? "over" : share >= 0.75 ? "near" : "";
const percent = share => share > 0 && share < 0.01 ? "Under 1%" : `${Math.round(100 * share)}%`;

function meter(share, kind = "") {
  const bar = make("i"), track = make("i", "", `meter ${kind}`);
  bar.style.width = `${share ? Math.min(100, Math.max(1, 100 * share)) : 0}%`;
  track.append(bar);
  return track;
}

function drawMini() {
  const share = ledger.reduce((sum, call) => sum + total(call.tokens), 0) / budget;
  $("miniBar").style.width = `${Math.min(100, 100 * share)}%`;
  $("miniBar").parentNode.className = `meter ${level(share)}`;
  $("miniShare").textContent = percent(share).replace("Under ", "<");
}

function drawUsage() {
  const list = showExample ? EXAMPLE : ledger, all = list.reduce((sum, call) => sum + total(call.tokens), 0), share = all / budget;
  const line = (name, words, bar) => wrap("useline", make("span", name), make("span", words, "soft"), bar);
  $("exampleUsage").textContent = showExample ? "Show my usage" : "Show an example";
  $("clearUsage").disabled = showExample || !ledger.length;

  // The loading bar: how much of your budget is gone
  const box = Object.assign(make("input"), { type: "number", min: 1000, step: 1000, value: budget, id: "budget" });
  box.onchange = () => {
    budget = Math.max(1000, Math.round(Number(box.value)) || 50000);
    localStorage.setItem("budget", budget);
    drawMini();
    drawUsage();
  };
  const label = make("label", "Token budget");
  label.htmlFor = "budget";
  const costs = list.map(call => call.cost), cost = costs.includes(null) ? null : costs.reduce((a, b) => a + b, 0);
  const left = share >= 1 ? `${(all - budget).toLocaleString()} over budget` : `${(budget - all).toLocaleString()} left`;
  const swimmer = makeOtto(44), water = wrap("lane", swimmer);
  swimmer.go(0, 0);
  swimmer.hold(all ? "slip" : "");
  setTimeout(() => {
    swimmer.go(Math.min(1, share), 1.2);
    swimmer.act("walk", all ? 1300 : 0);
    if (!all) return;
    setTimeout(() => {
      swimmer.feel(share >= 1 ? "bad" : "");
      swimmer.say(share >= 1 ? "Over budget!" : share >= 0.75 ? "Getting close…" : "Plenty left", 6000);
    }, 1300);
  }, 60);
  const top = wrap("usepart", wrap("budget", label, box, make("strong", percent(share))), water, meter(share, `big ${level(share)}`),
    make("p", `${all.toLocaleString()} tokens used, ${left}. ${list.length} ${list.length === 1 ? "call" : "calls"}${list.length ? `, about ${dollars(cost)}` : ""}.`));
  const parts = [top];
  if (showExample) parts.unshift(make("p", "These are made-up numbers, to show how this screen reads.", "madeup"));

  if (!all) {
    parts.push(wrap("usepart", make("p", "Nothing used yet. Practice mode makes no calls to an AI, so it uses no tokens. With a key, every call is added here.")));
    return $("usageBody").replaceChildren(...parts);
  }

  parts.push(wrap("usepart", wrap("usehead", make("h3", "Kinds of tokens"), make("span", `share of ${all.toLocaleString()} tokens`)),
    ...Object.entries(KINDS).map(([kind, name]) => {
      const number = list.reduce((sum, call) => sum + (call.tokens[kind] || 0), 0);
      return line(name, `${number.toLocaleString()} · ${percent(number / all)}`, meter(number / all));
    })));

  const tabs = wrap("tabs", ...[["email", "Emails"], ["job", "Jobs"], ["who", "Companies"]].map(([id, name]) => {
    const tab = make("button", name);
    tab.setAttribute("aria-pressed", id === group);
    tab.onclick = () => { group = id; drawUsage(); };
    return tab;
  }));
  const sums = {};
  for (const call of list) sums[call[group]] = (sums[call[group]] || 0) + total(call.tokens);
  const named = name => group === "who" ? providers.find(p => p.id === name)?.name || name : name;
  parts.push(wrap("usepart", wrap("usehead", make("h3", "Using the most"), tabs),
    ...Object.entries(sums).sort((a, b) => b[1] - a[1]).map(([name, number]) => line(named(name), `${number.toLocaleString()} · ${percent(number / all)}`, meter(number / all)))));
  parts.push(make("p", "This counts real calls since you opened this tab. The budget is only a warning and does not stop a call. Costs are estimates from the prices in stats.py.", "usenote"));
  $("usageBody").replaceChildren(...parts);
}

function openUsage() {
  showExample = false;
  drawUsage();
  $("usageDialog").showModal();
}

// ---------- The welcome window: practice mode, or your own keys ----------

let fromWelcome = false;
const withKey = () => providers.filter(p => p.id !== "practice" && p.has_key);

function welcome() {
  if (sessionStorage.getItem("welcomed")) return;  // Once for each tab, so a refresh does not ask again.
  const saved = withKey().map(p => p.name.split(" ")[0]);
  $("startKeysAbout").textContent = saved.length ? `Saved on this computer: ${saved.join(", ")}. Real calls cost a little.` : "Claude, OpenAI or Gemini. Real answers, and each call costs a little.";
  $("startPractice").onclick = () => $("welcome").close();
  $("startTour").onclick = () => { $("welcome").close(); startTour(); };
  $("startKeys").onclick = () => {
    $("welcome").close();
    if (saved.length) return pickCompany(withKey()[0]);
    fromWelcome = true;
    openKeys().catch(error => say(error.message, "bad"));
  };
  const greeter = makeOtto(56);
  $("hello").append(greeter);
  greeter.go(0, 0);
  greeter.act("wave", 3000);
  greeter.say("Hi, I'm Otto!", 5000);
  $("welcome").onclose = () => sessionStorage.setItem("welcomed", "yes");
  $("welcome").showModal();
}

function keysClosed() {
  // After the welcome window, start with the company whose key you just saved.
  if (fromWelcome && withKey().length) pickCompany(withKey()[0]);
  fromWelcome = false;
  drawPick();  // A new key opens more choices in the other windows too.
  if (example) drawCaching();
}

// ---------- Did the code change while the app was running? ----------

async function checkCode() {
  try { $("stale").hidden = !(await ask("/api/restart")).needed; }
  catch { $("stale").hidden = true; }
}

// ---------- Start ----------

async function start() {
  const data = await ask("/api/setup");
  providers = data.providers;
  $("company").onchange = () => pickCompany(providers.find(p => p.id === $("company").value));
  pickCompany(providers[0]);
  mails = Object.entries(data.emails).map(readMail);
  for (const mail of mails) {
    drawRow(mail);
    mail.log.append(make("p", "Each message between the program and the AI shows up here."));
    mail.button.onclick = () => openMail(mail);
    $("list").append(mail.button);
  }
  openMail(mails[0]);
  showUse();
  say(`${mails.length} emails in the inbox`);
  $("all").onclick = sortAll;
  $("closeSort").onclick = () => $("sortDialog").close();
  $("sort").onclick = () => sortMany([open]);
  $("solve").onclick = () => solve(open);
  $("show").onclick = () => showRequests().catch(error => say(error.message, "bad"));
  $("tabSort").onclick = () => drawRequests("sort");
  $("tabSteps").onclick = () => drawRequests("steps");
  $("openKeys").onclick = () => openKeys().catch(error => say(error.message, "bad"));
  window.onfocus = checkCode;  // You may have just come back from the terminal.
  checkCode();
  welcome();
  drawMini();
  $("openTour").onclick = startTour;
  $("openUsage").onclick = openUsage;
  $("closeUsage").onclick = () => $("usageDialog").close();
  $("exampleUsage").onclick = () => { showExample = !showExample; drawUsage(); };
  $("clearUsage").onclick = () => { ledger.length = 0; sessionStorage.removeItem("calls"); drawMini(); drawUsage(); };
  $("tabCaching").onclick = () => drawRequests("caching");
  $("openCaching").onclick = () => openCaching().catch(error => say(error.message, "bad"));
  $("closeCaching").onclick = () => $("cachingDialog").close();
  $("cachingDialog").onclose = stopStory;
  $("playCaching").onclick = playStory;
  $("nextCaching").onclick = nextStory;
  $("askThem").onclick = () => {
    if (hasKey(shown)) return runCaching(shown);
    asked = 0;
    playStory();
  };
  $("cachingKey").onclick = () => openKeys().catch(error => say(error.message, "bad"));
  $("openCompare").onclick = openCompare;
  $("closeCompare").onclick = () => $("compareDialog").close();
  $("keyDialog").onclose = keysClosed;
  $("closeKeys").onclick = () => $("keyDialog").close();
  $("close").onclick = () => $("dialog").close();
}
start().catch(error => say(error.message, "bad"));
