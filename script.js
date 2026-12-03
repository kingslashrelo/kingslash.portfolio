const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const toast = document.getElementById("toast");
const toastText = document.getElementById("toastText");
let toastTimer;

function showToast(message) {
  if (!toast || !toastText) return;
  toastText.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 4200);
}

function buildTerrain() {
  const terrain = document.getElementById("terrain");
  if (!terrain) return;
  const width = Math.max(document.documentElement.clientWidth, 320);
  const size = Math.min(40, Math.max(22, width * 0.03));
  const count = Math.ceil(width / size) + 2;
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i += 1) {
    const column = document.createElement("div");
    column.className = "column";
    const raw = 2 + Math.round(Math.sin(i * 0.82) + Math.cos(i * 0.37) * 1.1);
    const height = Math.max(1, Math.min(4, raw));

    for (let level = height - 1; level >= 0; level -= 1) {
      const block = document.createElement("div");
      let type = "block--dirt";
      if (level === height - 1) type = "block--grass";
      else if (level === 0 && i % 9 === 0) type = "block--stone";
      block.className = `block ${type}`;
      column.appendChild(block);
    }

    fragment.appendChild(column);
  }

  terrain.replaceChildren(fragment);
}

let lastWidth = window.innerWidth;
let resizeTimer;
window.addEventListener("resize", () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (Math.abs(window.innerWidth - lastWidth) > 60) {
      lastWidth = window.innerWidth;
      buildTerrain();
    }
  }, 180);
});

buildTerrain();

const themeToggle = document.getElementById("themeToggle");
let savedTheme = null;

try {
  savedTheme = localStorage.getItem("portfolio-theme");
} catch (error) {
  savedTheme = null;
}

if (savedTheme === "night") {
  document.body.dataset.theme = "night";
}

function syncThemeButton() {
  if (!themeToggle) return;
  const night = document.body.dataset.theme === "night";
  themeToggle.textContent = night ? "DAY" : "NIGHT";
  themeToggle.setAttribute("aria-label", night ? "Switch to day mode" : "Switch to night mode");
  themeToggle.setAttribute("aria-pressed", String(night));
}

syncThemeButton();

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const next = document.body.dataset.theme === "night" ? "day" : "night";
    document.body.dataset.theme = next;
    try {
      localStorage.setItem("portfolio-theme", next);
    } catch (error) {
      savedTheme = next;
    }
    syncThemeButton();
    showToast(next === "night" ? "Time set to night. The mobs are friendly." : "Time set to day. Good building weather.");
  });
}

const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window && !reduceMotion) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const navLinks = Array.from(document.querySelectorAll(".hot-slot"));
const sections = Array.from(document.querySelectorAll("main section[id]"));
const seenSections = new Set();

function setActiveNav(id) {
  navLinks.forEach((link) => {
    const active = link.dataset.section === id;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

if ("IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      setActiveNav(entry.target.id);

      if (!seenSections.has(entry.target.id)) {
        seenSections.add(entry.target.id);
        if (entry.target.id === "projects") showToast("Advancement made: Quest log unlocked.");
        if (entry.target.id === "contact") showToast("Advancement made: Trade offer received.");
      }
    });
  }, { rootMargin: "-38% 0px -52% 0px", threshold: 0 });

  sections.forEach((section) => navObserver.observe(section));
}

const invTooltip = document.getElementById("invTooltip");
const invName = invTooltip ? invTooltip.querySelector(".inv-tooltip__name") : null;
const invDesc = invTooltip ? invTooltip.querySelector(".inv-tooltip__desc") : null;
const inventorySlots = document.querySelectorAll(".slot--filled");

function inspectSlot(slot) {
  if (!invName || !invDesc) return;
  invName.textContent = slot.dataset.name || "UNKNOWN ITEM";
  invDesc.textContent = slot.dataset.desc || "No description.";
}

inventorySlots.forEach((slot) => {
  if (slot.dataset.name) {
    slot.setAttribute("aria-label", `${slot.dataset.name}: ${slot.dataset.desc || "Skill"}`);
  }
  slot.addEventListener("mouseenter", () => inspectSlot(slot));
  slot.addEventListener("focus", () => inspectSlot(slot));
  slot.addEventListener("click", () => inspectSlot(slot));
});

function copyTextFallback(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const text = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      copyTextFallback(text);
    }
    showToast(`Copied ${text} to the clipboard.`);
  });
});

window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && target.closest("input, textarea, select")) return;
  const routes = {
    "1": "#home",
    "2": "#about",
    "3": "#skills",
    "4": "#projects",
    "5": "#experience",
    "6": "#contact"
  };
  const route = routes[event.key];
  if (!route) return;
  const destination = document.querySelector(route);
  if (!destination) return;
  event.preventDefault();
  destination.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
});

window.addEventListener("load", () => {
  window.setTimeout(() => {
    showToast("Welcome to my world. Start with the quest log.");
  }, 850);
});
