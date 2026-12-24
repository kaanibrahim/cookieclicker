// ---------- Things to change if you want to rebalance the game ----------

// Each helper costs 15% more every time you buy one.
const PRICE_GROWTH = 1.15;

// Helpers keep baking while the page is closed, for up to this many hours.
const MAX_HOURS_AWAY = 8;

// "perSecond" is how many cookies one helper bakes each second.
const HELPERS = [
    { id: "pin", name: "Rolling pin", cost: 20, perSecond: 0.25,
      icon: '<path stroke="#71391b" stroke-width="5" stroke-linecap="round" d="M7 41 41 7"/><path stroke="#f0a552" stroke-width="13" stroke-linecap="round" d="M17 31 31 17"/>' },
    { id: "oven", name: "Oven", cost: 150, perSecond: 1.5,
      icon: '<rect x="6" y="5" width="36" height="38" rx="4" fill="#d92b2b"/><rect x="11" y="19" width="26" height="18" rx="2" fill="#3f2a1d"/><path fill="#ffb347" d="M14 31h20v3H14z"/><g fill="#fff"><circle cx="14" cy="12" r="2.500"/><circle cx="22" cy="12" r="2.500"/><path d="M29 10h8v4h-8z"/></g>' },
    { id: "baker", name: "Baker", cost: 1200, perSecond: 9,
      icon: '<path fill="#2a66dc" d="M8 46c0-10 6-14 16-14s16 4 16 14z"/><circle cx="24" cy="25" r="10" fill="#c98755"/><path fill="#e6eaf2" d="M14 21v-6a7 7 0 0 1 4-12 9 9 0 0 1 12 0 7 7 0 0 1 4 12v6z"/><g fill="#2b1204"><circle cx="20" cy="26" r="1.500"/><circle cx="28" cy="26" r="1.500"/></g>' },
    { id: "bakery", name: "Bakery", cost: 10000, perSecond: 55,
      icon: '<path fill="#f0a552" d="M7 18h34v26H7z"/><path fill="#0d5049" d="M4 7h40v12H4z"/><path fill="#ffde7a" d="M12 7h8v12h-8zM28 7h8v12h-8z"/><path fill="#5f2f14" d="M27 25h9v19h-9z"/><path fill="#add8e6" d="M11 25h12v10H11z"/>' },
    { id: "factory", name: "Cookie factory", cost: 90000, perSecond: 350,
      icon: '<path fill="#8d7f9c" d="M32 6h7v20h-7z"/><path fill="#6a4a78" d="M4 44V22l12 8v-8l12 8v-8l16 8v14z"/><path fill="#ffde7a" d="M10 34h6v5h-6zM21 34h6v5h-6zM32 34h6v5h-6z"/>' },
    { id: "planet", name: "Cookie planet", cost: 1000000, perSecond: 2800,
      icon: '<circle cx="24" cy="24" r="15" fill="#f0a552"/><g fill="#71391b"><circle cx="19" cy="17" r="3"/><circle cx="30" cy="20" r="2.500"/><circle cx="25" cy="34" r="2.500"/></g><path fill="none" stroke="#3b2a78" stroke-width="4" stroke-linecap="round" d="M10 21C-2 32 8 37 25 30S50 11 38 15"/>' }
];

// Levels depend on every cookie you have ever baked, so spending never loses one.
const LEVELS = [
    [0, "Crumb"], [100, "Cookie fan"], [1000, "Home baker"], [10000, "Head baker"],
    [100000, "Cookie boss"], [1000000, "Cookie millionaire"], [25000000, "Cookie tycoon"],
    [1000000000, "Cookie legend"]
];

// ---------- The game ----------

const SAVE_KEY = "kaan-cookieclicker";
const $ = (id) => document.getElementById(id);
const newGame = () => ({ cookies: 0, baked: 0, clickLevel: 0, owned: {}, time: Date.now() });
let game = newGame();
let shownLevel = 0;

const owned = (helper) => game.owned[helper.id] || 0;
const helperCost = (helper) => Math.ceil(helper.cost * PRICE_GROWTH ** owned(helper));
const perClick = () => 2 ** game.clickLevel;
const clickCost = () => 50 * 6 ** game.clickLevel;
const perSecond = () => HELPERS.reduce((sum, h) => sum + owned(h) * h.perSecond, 0);
const levelIndex = () => LEVELS.findLastIndex(([needed]) => game.baked >= needed);

function format(number) {
    const names = [[1e15, "quadrillion"], [1e12, "trillion"], [1e9, "billion"], [1e6, "million"]];
    for (const [size, name] of names) {
        if (number >= size) return (Math.floor(number / size * 100) / 100).toLocaleString("en-GB") + " " + name;
    }
    return Math.floor(number).toLocaleString("en-GB");
}

const formatRate = (number) => number < 100
    ? number.toLocaleString("en-GB", { maximumFractionDigits: 2 }) : format(number);

function addCookies(amount) {
    game.cookies += amount;
    game.baked += amount;
}

function clickCookie(x, y) {
    addCookies(perClick());

    const cookie = $("cookie");
    cookie.classList.remove("cookie-clicked");
    // Force the animation to restart when the cookie is clicked repeatedly.
    void cookie.offsetWidth;
    cookie.classList.add("cookie-clicked");

    // Show "+1" where the cookie was clicked.
    const area = $("cookieArea");
    if (area.querySelectorAll(".plus").length < 25) {
        const plus = document.createElement("span");
        plus.className = "plus";
        plus.setAttribute("aria-hidden", "true");
        plus.textContent = "+" + format(perClick());
        plus.style.left = x + "px";
        plus.style.top = y + "px";
        area.append(plus);
        setTimeout(() => plus.remove(), 800);
    }
    show();
}

// ---------- Shop ----------

const shopItems = [
    {
        name: "Bigger clicks", icon: '<path fill="#fff" stroke="#2b1204" stroke-width="3" stroke-linejoin="round" d="M13 5v32l8-7 6 13 7-3-6-13h11z"/>',
        cost: clickCost, buy: () => game.clickLevel++,
        details: () => `Doubles each click to ${format(perClick() * 2)}`
    },
    ...HELPERS.map((helper) => ({
        name: helper.name, icon: helper.icon,
        cost: () => helperCost(helper), buy: () => { game.owned[helper.id] = owned(helper) + 1; },
        details: () => `+${formatRate(helper.perSecond)} a second` + (owned(helper) ? ` · You have ${owned(helper)}` : "")
    }))
];

function buildShop() {
    for (const item of shopItems) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "item";
        button.innerHTML = `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true">${item.icon}</svg>
            <span><strong>${item.name}</strong><em></em></span><span class="cost"></span>`;
        button.addEventListener("click", () => {
            const cost = item.cost();
            if (game.cookies < cost) return;
            game.cookies -= cost;
            item.buy();
            save();
            show();
        });
        item.button = button;
        $("shop").append(button);
    }
}

// ---------- Drawing the page ----------

function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
}

function show() {
    setText($("counter"), format(game.cookies));
    setText($("counterWord"), Math.floor(game.cookies) === 1 ? "cookie" : "cookies");
    setText($("rates"), `${format(perClick())} a click · ${formatRate(perSecond())} a second`);
    document.title = game.cookies >= 1 ? `${format(game.cookies)} · Cookie Clicker` : "Cookie Clicker";

    for (const item of shopItems) {
        setText(item.button.querySelector("em"), item.details());
        setText(item.button.querySelector(".cost"), format(item.cost()));
        item.button.setAttribute("aria-disabled", game.cookies < item.cost());
    }

    const level = levelIndex();
    const [from, name] = LEVELS[level];
    const next = LEVELS[level + 1];
    setText($("levelName"), name);
    setText($("levelNext"), next ? `· next level at ${format(next[0])} baked` : "· top level!");
    $("levelBar").style.width = (next ? (game.baked - from) / (next[0] - from) * 100 : 100) + "%";
    if (level > shownLevel) setText($("message"), `Level up! You're now a ${name}.`);
    shownLevel = level;
}

// ---------- Saving ----------

function save() {
    // Saving can fail in private browsing. The game still works without it.
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(game)); } catch (error) {}
}

function load() {
    try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
        if (saved && Number.isFinite(saved.cookies) && Number.isFinite(saved.baked)) game = { ...newGame(), ...saved };
    } catch (error) {}
}

// Bake for the time that has passed since the last call.
function bake() {
    const now = Date.now();
    const seconds = Math.min(Math.max(0, now - game.time) / 1000, MAX_HOURS_AWAY * 3600);
    const amount = seconds * perSecond();
    game.time = now;
    addCookies(amount);
    if (seconds > 60 && amount >= 1) setText($("message"), `Your helpers baked ${format(amount)} while you were away.`);
}

// ---------- Start ----------

load();
buildShop();
bake();
shownLevel = levelIndex(); // so a level-up doesn't hide the "while you were away" message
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

$("reset").addEventListener("click", () => { $("resetDialog").returnValue = ""; $("resetDialog").showModal(); });
$("resetDialog").addEventListener("close", () => {
    if ($("resetDialog").returnValue !== "reset") return;
    game = newGame();
    shownLevel = 0;
    setText($("message"), "");
    save();
    show();
});

setInterval(() => { bake(); show(); }, 100);
setInterval(save, 5000);
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
