// ================= SETTINGS =================
const DB_URL = "https://smart-dustbin-system-c2f0a-default-rtdb.asia-southeast1.firebasedatabase.app";

// PUT YOUR WHATSAPP NUMBER HERE (with 91, without +). Example: 919876543210
const ADMIN_NUMBER = "91XXXXXXXXXX";
// ============================================

const isAdmin = location.search.includes("admin=1");

function $(id) { return document.getElementById(id); }

function setPill(id, text, colorClass, extra) {
  const el = $(id);
  el.textContent = text;
  el.className = "pill " + (extra ? extra + " " : "") + colorClass;
}

function waLink(number, text) {
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(text);
}

function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return m + ":" + s;
}

function clock(ms) {
  return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const LEVELS = {
  "EMPTY":     { color: "green",  pct: 15,  msg: "Plenty of space available." },
  "HALF FULL": { color: "yellow", pct: 55,  msg: "The bin is about half full." },
  "FULL":      { color: "red",    pct: 100, msg: "The bin is full. It will be emptied soon." }
};

let endTimeMs = 0;
let lastBin = {};

// ---------- Read everything from Firebase ----------
async function loadStatus() {
  try {
    const response = await fetch(DB_URL + "/.json");
    const data = (await response.json()) || {};
    const bin = data.bin || {};
    const res = data.reservation || null;
    lastBin = bin;

    // Is the dustbin reserved right now?
    let reserved = false;
    if (res && res.active) {
      if (Date.now() >= res.endTime) {
        await fetch(DB_URL + "/reservation.json", {
          method: "PATCH",
          body: JSON.stringify({ active: false })
        });
        res.active = false;
      } else {
        reserved = true;
        endTimeMs = res.endTime;
      }
    }

    const mine = reserved && localStorage.getItem("myStart") === String(res.startTime);

    // Session ended for this user
    if (!mine && localStorage.getItem("myStart")) {
      localStorage.removeItem("myStart");
      $("endedCard").classList.remove("hidden");
    }
    if (mine) $("endedCard").classList.add("hidden");

    updateAvailability(reserved, res);
    updateMySession(mine, res, bin);
    updateForm(reserved, mine);

    if (isAdmin) showAdmin(res, bin);

  } catch (error) {
    setPill("heroAvail", "Offline", "grey");
    setPill("availBadge", "Offline", "grey", "big");
    $("availText").textContent = "Unable to load live status. Please check your internet connection.";
    console.log("Error:", error);
  }
}

// ---------- Public availability ----------
function updateAvailability(reserved, res) {
  if (reserved) {
    setPill("heroAvail", "In Use", "red");
    setPill("availBadge", "RESERVED", "red", "big");
    $("availText").textContent = "The dustbin is currently reserved. Please wait for the timer to finish.";
    $("inUseBox").classList.remove("hidden");
    $("inUseName").textContent = res.name.split(" ")[0];
  } else {
    setPill("heroAvail", "Available", "green");
    setPill("availBadge", "AVAILABLE", "green", "big");
    $("availText").textContent = "The dustbin is free. You can reserve it now.";
    $("inUseBox").classList.add("hidden");
  }
}

// ---------- Section only for the user who reserved ----------
function updateMySession(mine, res, bin) {
  $("mySession").classList.toggle("hidden", !mine);
  if (!mine) return;

  const first = res.name.split(" ")[0];
  $("thankTitle").textContent = "Thank you, " + first + "!";
  $("thankMsg").textContent = "Your dustbin is reserved. Here is your live dustbin status.";

  $("dName").textContent = res.name;
  $("dPhone").textContent = res.whatsapp.replace(/^91/, "+91 ");
  $("dDuration").textContent = res.minutes + " minutes";
  $("dStart").textContent = clock(res.startTime);
  $("dEnd").textContent = clock(res.endTime);

  const text = "Smart Dustbin Reservation\nName: " + res.name +
    "\nNumber: " + res.whatsapp + "\nTime: " + res.minutes + " minutes";
  $("adminWaLink").href = waLink(ADMIN_NUMBER, text);

  // Live status
  const lv = LEVELS[bin.status];
  if (lv) {
    setPill("binStatus", bin.status, lv.color);
    $("binBar").style.width = lv.pct + "%";
    $("binBar").className = "bar-fill " + lv.color;
    $("binMsg").textContent = lv.msg;
  } else {
    setPill("binStatus", "UNKNOWN", "grey");
    $("binBar").style.width = "0";
    $("binMsg").textContent = "Waiting for sensor data.";
  }

  if (bin.lid === "OPEN") setPill("lidStatus", "OPEN", "blue");
  else setPill("lidStatus", "CLOSED", "grey");

  setPill("reserveStatus", "Reserved for you", "red");
}

// ---------- Form ----------
function updateForm(reserved, mine) {
  $("submitBtn").disabled = reserved;
  $("formBusy").classList.toggle("hidden", !reserved || mine);
  if (mine) {
    $("submitBtn").textContent = "You already have a reservation";
  } else {
    $("submitBtn").textContent = reserved ? "Dustbin In Use" : "Reserve Dustbin";
  }
}

// ---------- Timer (every second) ----------
function tickTimer() {
  const t = formatTime(endTimeMs - Date.now());
  $("tPublic").textContent = t;
  $("tMine").textContent = t;
  $("tForm").textContent = t;
}

// ---------- Reserve ----------
$("reserveForm").addEventListener("submit", async function (e) {
  e.preventDefault();
  const msg = $("formMsg");
  msg.textContent = "";

  const name = $("name").value.trim();
  const minutes = Number($("minutes").value);
  const whatsapp = $("whatsapp").value.trim();

  if (name.length < 2) {
    msg.textContent = "Please enter your name.";
    return;
  }
  if (!/^[6-9][0-9]{9}$/.test(whatsapp)) {
    msg.textContent = "Please enter a valid 10 digit WhatsApp number.";
    return;
  }
  if (![10, 20, 30].includes(minutes)) {
    msg.textContent = "Invalid time selected.";
    return;
  }

  $("submitBtn").disabled = true;

  try {
    // Check again that nobody reserved in the meantime
    const check = await fetch(DB_URL + "/reservation.json");
    const old = await check.json();
    if (old && old.active && Date.now() < old.endTime) {
      msg.textContent = "The dustbin was just reserved by someone else. Please try later.";
      return;
    }

    const start = Date.now();
    const reservation = {
      name: name,
      whatsapp: "91" + whatsapp,
      minutes: minutes,
      startTime: start,
      endTime: start + minutes * 60 * 1000,
      active: true
    };

    await fetch(DB_URL + "/reservation.json", {
      method: "PUT",
      body: JSON.stringify(reservation)
    });

    localStorage.setItem("myStart", String(start));
    $("reserveForm").reset();
    await loadStatus();
    $("mySession").scrollIntoView({ behavior: "smooth" });

  } catch (err) {
    msg.textContent = "Something went wrong. Please try again.";
    console.log(err);
  } finally {
    setTimeout(loadStatus, 300);
  }
});

// ---------- Finish Use ----------
$("finishBtn").addEventListener("click", async function () {
  await fetch(DB_URL + "/reservation.json", {
    method: "PATCH",
    body: JSON.stringify({ active: false })
  });
  await loadStatus();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ---------- Admin panel (index.html?admin=1) ----------
function showAdmin(res, bin) {
  $("adminCard").classList.remove("hidden");
  $("adminBin").textContent = "Bin level: " + (bin.status || "-") + "  |  Lid: " + (bin.lid || "-");

  if (!res) {
    $("adminInfo").textContent = "No reservation.";
    $("userConfirmLink").classList.add("hidden");
    $("userExpiredLink").classList.add("hidden");
    return;
  }

  const state = res.active ? "ACTIVE" : "FINISHED";
  $("adminInfo").textContent = "Name: " + res.name + " | Number: " + res.whatsapp +
    " | " + res.minutes + " min | " + state;

  $("userConfirmLink").href = waLink(res.whatsapp,
    "Hello " + res.name + ", your Smart Dustbin reservation for " +
    res.minutes + " minutes is confirmed. Thank you!");
  $("userExpiredLink").href = waLink(res.whatsapp,
    "Hello " + res.name + ", your Smart Dustbin time is over. Thank you for using EcoBin Smart!");

  $("userConfirmLink").classList.remove("hidden");
  $("userExpiredLink").classList.toggle("hidden", res.active);
}

loadStatus();
setInterval(loadStatus, 2000);
setInterval(tickTimer, 1000);