// ---------- Things to change if you want to rebalance the game ----------

const CLICKS_FOR_FULL_COMBO = 50; // it doesn't matter how fast you click
const MAX_COMBO = 5;              // a full bar makes clicks worth this many cookies
const PAUSE_SECONDS = 5;          // the combo only starts to empty after a pause this long
const COMBO_DRAIN = 0.2;          // how much of the bar then empties every second
const TRIPLE_CLICKS = 30;         // how many clicks a lucky star lasts

// Each level adds something to the cookie. It keeps everything from the levels before.
// The drawings use the cookie's own 500 x 500 space.
const LEVELS = [
    { at: 0, name: "Plain cookie", art: "" },
    { at: 50, name: "Sprinkles", art: '<g stroke-width="11" stroke-linecap="round"><path stroke="#e8394a" d="M150 80l18 12M400 330l-6 20M70 290l16 12"/><path stroke="#2a66dc" d="M290 60l20 6M80 150l-4 20M250 440l20-4"/><path stroke="#19b0a8" d="M425 170l8 18M200 420l-18-8M255 125l14-14"/><path stroke="#fff" d="M395 95l14 14M90 235l-14 12M375 410l-16 10M225 40l-18 4"/></g>' },
    { at: 200, name: "A smile", art: '<g fill="#fff" stroke="#2b1204" stroke-width="7"><circle cx="175" cy="190" r="40"/><circle cx="325" cy="190" r="40"/></g><g fill="#2b1204"><circle cx="182" cy="196" r="18"/><circle cx="318" cy="196" r="18"/></g><path fill="#8c1c2b" stroke="#2b1204" stroke-width="7" stroke-linejoin="round" d="M165 300h170c-6 60-40 84-85 84s-79-24-85-84z"/>' },
    { at: 500, name: "A bow tie", art: '<path fill="#d92b2b" stroke="#2b1204" stroke-width="7" stroke-linejoin="round" d="M250 462l-90-44v88zM250 462l90-44v88z"/><circle cx="250" cy="462" r="20" fill="#ffd35c" stroke="#2b1204" stroke-width="7"/>' },
    { at: 1200, name: "Sunglasses", art: '<path stroke="#17131f" stroke-width="14" stroke-linecap="round" d="M40 168l70 6M460 168l-70 6M220 172q30-14 60 0"/><path fill="#17131f" d="M104 150h126v44a50 50 0 0 1-50 50h-16a60 60 0 0 1-60-60zM270 150h126v34a60 60 0 0 1-60 60h-16a50 50 0 0 1-50-50z"/><path stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".7" d="M126 196l28-28M292 196l28-28"/>' },
    { at: 3000, name: "A moustache", art: '<path fill="#3f2a1d" d="M250 276c-22-22-62-18-76 8-12 20-38 20-52 6 4 36 40 50 74 42 26-6 44-20 54-34 10 14 28 28 54 34 34 8 70-6 74-42-14 14-40 14-52-6-14-26-54-30-76-8z"/>' },
    { at: 7000, name: "A party hat", hat: true, art: '<path fill="#19b0a8" stroke="#2b1204" stroke-width="7" stroke-linejoin="round" d="M165 48L250-80l85 128q-85 26-170 0z"/><g fill="#ffde7a"><circle cx="248" cy="-14" r="11"/><circle cx="212" cy="32" r="11"/><circle cx="284" cy="30" r="11"/></g><circle cx="250" cy="-80" r="18" fill="#e8394a" stroke="#2b1204" stroke-width="7"/>' },
    { at: 15000, name: "A crown", hat: true, art: '<path fill="#ffd35c" stroke="#2b1204" stroke-width="8" stroke-linejoin="round" d="M140 58L120-50l72 46 58-76 58 76 72-46-20 108q-110 32-220 0z"/><g stroke="#2b1204" stroke-width="5"><circle cx="250" cy="36" r="14" fill="#e8394a"/><circle cx="188" cy="28" r="11" fill="#2a66dc"/><circle cx="312" cy="28" r="11" fill="#2a66dc"/></g>' }
];

const CRUMB_COLOURS = ["#71391b", "#f0a552", "#ffc685"];
const PARTY_COLOURS = ["#e8394a", "#2a66dc", "#19b0a8", "#ffd35c", "#fff"];

// ---------- The game ----------

const SAVE_KEY = "kaan-cookieclicker";
const $ = (id) => document.getElementById(id);

let cookies = 0;
let heat = 0;            // how full the combo bar is, from 0 to 1
let sinceClick = 0;      // seconds since the last click
let tripleLeft = 0;      // clicks of triple cookies left
let luckyLeft = 0;       // seconds until the lucky star goes away
let nextLucky = 15;      // seconds of play until the next lucky star
let shownLevel = -1;

const combo = () => Math.min(MAX_COMBO, 1 + Math.floor(heat * MAX_COMBO));
const perClick = () => combo() * (tripleLeft > 0 ? 3 : 1);
const levelIndex = () => LEVELS.findLastIndex((level) => cookies >= level.at);
const format = (number) => number.toLocaleString("en-GB");

function clickCookie(x, y) {
    heat = Math.min(1, heat + 1 / CLICKS_FOR_FULL_COMBO);
    sinceClick = 0;
    const amount = perClick();
    if (tripleLeft > 0) {
        tripleLeft--;
        if (tripleLeft === 0 && $("message").textContent.startsWith("Triple")) setText("message", "");
    }
    cookies += amount;

    const cookie = $("cookie");
    cookie.classList.remove("cookie-clicked");
    // Force the animation to restart when the cookie is clicked repeatedly.
    void cookie.offsetWidth;
    cookie.classList.add("cookie-clicked");

    addPiece("plus", x, y, 800).textContent = "+" + amount;
    throwCrumbs(x, y, 3 + combo(), CRUMB_COLOURS);
    show();
}

function catchLucky() {
    const star = $("lucky");
    throwCrumbs(star.offsetLeft + 38, star.offsetTop + 38, 24, PARTY_COLOURS);
    if (document.activeElement === star) $("cookie").focus();
    star.hidden = true;
    luckyLeft = 0;
    tripleLeft = TRIPLE_CLICKS;
    $("message").textContent = `Triple cookies for your next ${TRIPLE_CLICKS} clicks!`;
    show();
}

function showLucky() {
    $("lucky").style.left = 10 + Math.random() * 80 + "%";
    $("lucky").style.top = 10 + Math.random() * 80 + "%";
    $("lucky").hidden = false;
    luckyLeft = 10;
    nextLucky = 20 + Math.random() * 20;
}

// ---------- Things that fly off the cookie ----------

function addPiece(className, x, y, time) {
    const piece = document.createElement("span");
    piece.className = className;
    piece.setAttribute("aria-hidden", "true");
    piece.style.left = x + "px";
    piece.style.top = y + "px";
    if ($("cookieArea").children.length < 120) $("cookieArea").append(piece);
    setTimeout(() => piece.remove(), time);
    return piece;
}

function throwCrumbs(x, y, count, colours) {
    for (let i = 0; i < count; i++) {
        const crumb = addPiece("crumb", x, y, 600);
        const angle = Math.random() * Math.PI * 2;
        const distance = 60 + Math.random() * 90;
        crumb.style.background = colours[i % colours.length];
        crumb.style.setProperty("--x", Math.cos(angle) * distance + "px");
        crumb.style.setProperty("--y", Math.sin(angle) * distance + 30 + "px");
    }
}

// ---------- Drawing the page ----------

function dressCookie(level) {
    // Only the newest hat is worn.
    const hat = LEVELS.findLastIndex((l, i) => l.hat && i <= level);
    $("outfit").innerHTML = LEVELS.filter((l, i) => i <= level && (!l.hat || i === hat)).map((l) => l.art).join("");
}

function setText(id, text) {
    if ($(id).textContent !== text) $(id).textContent = text;
}

function show() {
    setText("counter", format(cookies));
    setText("counterWord", cookies === 1 ? "cookie" : "cookies");

    setText("comboText", tripleLeft > 0 ? `Combo ×${combo()} · Triple cookies: ${tripleLeft} left`
        : combo() > 1 ? `Combo ×${combo()}` : "Keep clicking for a combo");
    $("comboBar").style.width = heat * 100 + "%";
    document.body.classList.toggle("triple", tripleLeft > 0);

    const level = levelIndex();
    const next = LEVELS[level + 1];
    setText("levelText", next ? `${next.name} at ${format(next.at)}` : "Your cookie has everything!");
    $("levelBar").style.width = (next ? (cookies - LEVELS[level].at) / (next.at - LEVELS[level].at) * 100 : 100) + "%";

    if (level !== shownLevel) {
        dressCookie(level);
        if (shownLevel >= 0 && level > shownLevel) {
            const middle = $("cookie").offsetWidth / 2;
            throwCrumbs(middle, middle, 40, PARTY_COLOURS);
            setText("message", `New for your cookie: ${LEVELS[level].name.toLowerCase()}!`);
            save();
        }
        shownLevel = level;
    }
}

let lastTime = performance.now();
function tick(now) {
    // After switching tabs, don't count the time away.
    const seconds = Math.min(0.1, Math.max(0, now - lastTime) / 1000);
    lastTime = now;

    if (heat > 0) nextLucky -= seconds; // stars only come while you're playing
    sinceClick += seconds;
    if (sinceClick > PAUSE_SECONDS) heat = Math.max(0, heat - COMBO_DRAIN * seconds);
    if (luckyLeft > 0) {
        luckyLeft -= seconds;
        if (luckyLeft <= 0) $("lucky").hidden = true;
    } else if (nextLucky <= 0 && tripleLeft === 0) showLucky();

    show();
    requestAnimationFrame(tick);
}

// ---------- Saving ----------

function save() {
    // Saving can fail in private browsing. The game still works without it.
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ baked: cookies })); } catch (error) {}
}

function load() {
    try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
        if (saved && Number.isFinite(saved.baked)) cookies = Math.max(0, Math.floor(saved.baked));
    } catch (error) {}
}

// ---------- Start ----------

load();
show();
$("currentYear").textContent = new Date().getFullYear();

const cookie = $("cookie");
// pointerdown counts every finger, so you can tap with two hands.
cookie.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const box = $("cookieArea").getBoundingClientRect();
    clickCookie(event.clientX - box.left, event.clientY - box.top);
});
// Keyboard clicks have no pointer, so they are counted here.
cookie.addEventListener("click", (event) => {
    if (event.detail === 0) clickCookie(cookie.offsetWidth / 2, cookie.offsetHeight / 2);
});
// Holding Enter down shouldn't click over and over.
cookie.addEventListener("keydown", (event) => { if (event.repeat) event.preventDefault(); });
cookie.addEventListener("contextmenu", (event) => event.preventDefault());
$("lucky").addEventListener("click", catchLucky);

$("reset").addEventListener("click", () => { $("resetDialog").returnValue = ""; $("resetDialog").showModal(); });
$("resetDialog").addEventListener("close", () => {
    if ($("resetDialog").returnValue !== "reset") return;
    cookies = heat = tripleLeft = luckyLeft = 0;
    nextLucky = 15;
    $("lucky").hidden = true;
    setText("message", "");
    save();
    show();
});

requestAnimationFrame(tick);
setInterval(save, 5000);
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
