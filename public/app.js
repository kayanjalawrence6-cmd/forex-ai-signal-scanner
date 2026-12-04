
const API = "";

const state = {
  signals: [],
  filter: "ALL",
  sort: "strongest"
};

const $ = (id) => document.getElementById(id);

function setConnection(online) {
  $("connection").textContent = online ? "CONNECTED" : "DISCONNECTED";
  $("connection").style.color = online ? "#35d49a" : "#ff6877";
  document.querySelector(".status i").style.background =
    online ? "#35d49a" : "#ff6877";
}

function getScore(signal) {
  return Number(signal.score ?? signal.strength ?? 0);
}

function getDirection(signal) {
  const direction = String(
    signal.direction ?? signal.signal ?? "WAIT"
  ).toUpperCase();

  if (direction.includes("BUY")) return "BUY";
  if (direction.includes("SELL")) return "SELL";
  return "WAIT";
}

function getSymbol(signal) {
  return String(signal.symbol ?? signal.pair ?? "UNKNOWN");
}

function render() {
  const bullish = state.signals.filter(s => getDirection(s) === "BUY");
  const bearish = state.signals.filter(s => getDirection(s) === "SELL");

  $("bullish").textContent = bullish.length;
  $("bearish").textContent = bearish.length;
  $("active").textContent = bullish.length + bearish.length;

  const sorted = [...state.signals].sort((a, b) =>
    state.sort === "strongest"
      ? getScore(b) - getScore(a)
      : getScore(a) - getScore(b)
  );

  const strongest = [...state.signals].sort(
    (a, b) => getScore(b) - getScore(a)
  )[0];

  $("strongest").textContent = strongest
    ? getSymbol(strongest)
    : "—";

  const filtered = sorted.filter(signal =>
    state.filter === "ALL" ||
    getDirection(signal) === state.filter
  );

  const container = $("signals");
  container.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty";

    const heading = document.createElement("h3");
    heading.textContent = "No signals available";

    const message = document.createElement("p");
    message.textContent =
      "Waiting for real TradingView alerts. Connect your TradingView webhook to receive signals.";

    empty.append(heading, message);
    container.append(empty);
    return;
  }

  filtered.forEach(signal => {
    const direction = getDirection(signal);
    const score = Math.max(0, Math.min(100, getScore(signal)));

    const card = document.createElement("article");
    card.className = "signal-card";

    const top = document.createElement("div");
    top.className = "signal-top";

    const symbol = document.createElement("span");
    symbol.className = "signal-symbol";
    symbol.textContent = getSymbol(signal);

    const action = document.createElement("span");
    action.className = "signal-direction " + direction.toLowerCase();
    action.textContent = direction;

    top.append(symbol, action);

    const details = document.createElement("div");
    details.className = "signal-details";

    const values = [
      ["SCORE", score + "/100"],
      ["PRICE", signal.price ?? "—"],
      ["TIMEFRAME", signal.timeframe ?? "5M"]
    ];

    values.forEach(([label, value]) => {
      const item = document.createElement("div");
      const name = document.createElement("span");
      const data = document.createElement("b");

      name.textContent = label;
      data.textContent = String(value);

      item.append(name, data);
      details.append(item);
    });

    const track = document.createElement("div");
    track.className = "score-track";

    const fill = document.createElement("div");
    fill.className = "score-fill";
    fill.style.width = score + "%";

    track.append(fill);
    card.append(top, details, track);
    container.append(card);
  });
}

async function loadSignals() {
  try {
    const [healthResponse, signalResponse] = await Promise.all([
      fetch(API + "/api/health", { cache: "no-store" }),
      fetch(API + "/api/signals", { cache: "no-store" })
    ]);

    if (!healthResponse.ok || !signalResponse.ok) {
      throw new Error("Server unavailable");
    }

    const data = await signalResponse.json();

    state.signals = Array.isArray(data)
      ? data
      : Array.isArray(data.signals)
        ? data.signals
        : [];

    setConnection(true);

    $("updated").textContent =
      "Last updated: " + new Date().toLocaleTimeString();

    render();
  } catch (error) {
    setConnection(false);
    $("updated").textContent = "Waiting for server connection";
  }
}

$("refresh").addEventListener("click", loadSignals);

$("filter").addEventListener("change", event => {
  state.filter = event.target.value;
  render();
});

document.querySelectorAll(".rank").forEach(button => {
  button.addEventListener("click", () => {
    state.sort = button.dataset.sort;

    document.querySelectorAll(".rank").forEach(item =>
      item.classList.remove("active")
    );

    button.classList.add("active");
    render();
  });
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

loadSignals();
setInterval(loadSignals, 30000);
                              
