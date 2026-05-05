
/* ── Supabase Config ─────────────────────────────── */
const URL_BASE = "https://yaouewryywfuhmfgdgei.supabase.co/rest/v1/";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlhb3Vld3J5eXdmdWhtZmdkZ2VpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5NjgxNzYsImV4cCI6MjA5MzU0NDE3Nn0.gPXBDSItdIxjeRdsxC4tm2zlnjLZmiRn8_n9juQlG74";

/* ── Send Command ────────────────────────────────── */
function send(cmd) {
  fetch(URL_BASE, {
    method: "PATCH",
    headers: {
      "apikey": KEY,
      "Authorization": "Bearer " + KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ command: cmd })
  });
  moveCarVisual(cmd);
}

/* ── Poll Status Every 1s ────────────────────────── */
async function getStatus() {
  try {
    let res = await fetch(URL_BASE, {
      headers: {
        "apikey": KEY,
        "Authorization": "Bearer " + KEY
      }
    });
    let data = await res.json();
    let soil   = data[0].soil;
    let pump   = data[0].pump;
    let relay2 = data[0].relay2;

    // Soil value + progress bar
    document.getElementById("soil").innerText = soil || "—";
    let pct = Math.min(100, Math.max(0, parseInt(soil) || 0));
    document.getElementById("soilBar").style.width = pct + "%";

    // Pump status pill
    let pumpEl = document.getElementById("pump");
    pumpEl.innerText = pump;
    pumpEl.classList.toggle("active", pump === "ON");

    // Relay 2 status pill
    let r2El = document.getElementById("relay2");
    r2El.innerText = relay2;
    r2El.classList.toggle("active", relay2 === "ON");

  } catch (e) {
    // Silently fail — keeps UI alive if network drops
  }
}

/* ── Route Path Canvas ───────────────────────────── */
const canvas = document.getElementById("map");
const ctx    = canvas.getContext("2d");

let x = 150, y = 75;
const path = [];

const DIRS = { F: [0, -1], B: [0, 1], L: [-1, 0], R: [1, 0] };
const STEP = 8;

const DIR_NAMES = {
  F: "Forward",
  B: "Backward",
  L: "Left",
  R: "Right",
  S: "Stopped"
};

function drawMap() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dark background
  ctx.fillStyle = "#1A1400";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle dot grid
  ctx.fillStyle = "rgba(245,200,66,0.08)";
  for (let gx = 20; gx < canvas.width; gx += 20) {
    for (let gy = 20; gy < canvas.height; gy += 20) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Trail line
  if (path.length > 1) {
    ctx.beginPath();
    ctx.moveTo(path[0][0], path[0][1]);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i][0], path[i][1]);
    }
    ctx.strokeStyle  = "rgba(245,200,66,0.35)";
    ctx.lineWidth    = 2;
    ctx.lineCap      = "round";
    ctx.lineJoin     = "round";
    ctx.stroke();
  }

  // Glow halo around car dot
  let grad = ctx.createRadialGradient(x, y, 0, x, y, 12);
  grad.addColorStop(0, "rgba(245,200,66,0.5)");
  grad.addColorStop(1, "rgba(245,200,66,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();

  // Outer dot (butter yellow)
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#F5C842";
  ctx.fill();

  // Inner dot (white core)
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
}

function moveCarVisual(cmd) {
  if (DIRS[cmd]) {
    let [dx, dy] = DIRS[cmd];
    path.push([x, y]);
    x = Math.max(5, Math.min(canvas.width  - 5, x + dx * STEP));
    y = Math.max(5, Math.min(canvas.height - 5, y + dy * STEP));
  }
  document.getElementById("pos").innerText =
    `X:${Math.round(x)} | Y:${Math.round(y)} | Dir: ${DIR_NAMES[cmd] || cmd}`;
  drawMap();
}

/* ── Keyboard Shortcuts ──────────────────────────── */
document.addEventListener("keydown", e => {
  const keyMap = {
    w: "F", ArrowUp:    "F",
    a: "L", ArrowLeft:  "L",
    s: "B", ArrowDown:  "B",
    d: "R", ArrowRight: "R",
    " ": "S"
  };
  if (keyMap[e.key]) {
    e.preventDefault();
    send(keyMap[e.key]);
  }
});

/* ── Init ────────────────────────────────────────── */
drawMap();
setInterval(getStatus, 1000);
