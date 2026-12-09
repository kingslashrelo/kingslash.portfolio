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

navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.detail > 0) link.blur();
  });
});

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
        if (entry.target.id === "credentials") showToast("Advancement made: Certifications unlocked.");
        if (entry.target.id === "contact") showToast("Advancement made: Trade offer received.");
      }
    });
  }, { rootMargin: "-38% 0px -52% 0px", threshold: 0 });

  sections.forEach((section) => navObserver.observe(section));
}

function setupInventory(gridId, tooltipId, extraSlots = []) {
  const grid = document.getElementById(gridId);
  const tooltip = document.getElementById(tooltipId);
  if (!grid || !tooltip) return;
  const name = tooltip.querySelector(".inv-tooltip__name");
  const desc = tooltip.querySelector(".inv-tooltip__desc");
  const slots = [...grid.querySelectorAll(".slot--filled"), ...extraSlots];

  function inspect(slot) {
    if (!name || !desc) return;
    name.textContent = slot.dataset.name || "UNKNOWN ITEM";
    desc.textContent = slot.dataset.desc || "No description.";
  }

  slots.forEach((slot) => {
    if (slot.dataset.name) {
      slot.setAttribute("aria-label", `${slot.dataset.name}: ${slot.dataset.desc || "Skill"}`);
    }
    slot.addEventListener("mouseenter", () => inspect(slot));
    slot.addEventListener("focus", () => inspect(slot));
    slot.addEventListener("click", () => inspect(slot));
  });
}

setupInventory("inventoryGrid", "invTooltip");
setupInventory("modalInventoryGrid", "inventoryTooltip", document.querySelectorAll(".inventory-armor .slot--filled, .mc-inv__hotbar .slot--filled"));

const characterButton = document.getElementById("characterButton");
const inventoryModal = document.getElementById("inventoryModal");
const inventoryDialog = inventoryModal ? inventoryModal.querySelector(".inventory-dialog") : null;
const inventoryClose = inventoryModal ? inventoryModal.querySelector(".inventory-close") : null;
const inventoryTooltip = document.getElementById("inventoryTooltip");
let lastFocusedElement = null;
let inventoryOpen = false;

function resetInventoryTooltip() {
  if (!inventoryTooltip) return;
  const name = inventoryTooltip.querySelector(".inv-tooltip__name");
  const desc = inventoryTooltip.querySelector(".inv-tooltip__desc");
  if (name) name.textContent = "SELECT A SLOT";
  if (desc) desc.textContent = "Hover or tap an item to inspect.";
}

function openInventory() {
  if (!inventoryModal || !inventoryDialog) return;
  const active = document.activeElement;
  lastFocusedElement = active instanceof HTMLElement && active !== document.body ? active : characterButton;
  resetInventoryTooltip();
  inventoryModal.hidden = false;
  document.body.classList.add("inventory-open");
  inventoryOpen = true;
  if (characterButton) characterButton.setAttribute("aria-expanded", "true");
  inventoryDialog.scrollTop = 0;
  const focusTarget = inventoryClose || inventoryDialog;
  window.requestAnimationFrame(() => focusTarget.focus());
}

function closeInventory() {
  if (!inventoryModal || !inventoryOpen) return;
  inventoryOpen = false;
  inventoryModal.hidden = true;
  document.body.classList.remove("inventory-open");
  if (characterButton) characterButton.setAttribute("aria-expanded", "false");
  const returnTarget = lastFocusedElement instanceof HTMLElement ? lastFocusedElement : characterButton;
  if (returnTarget) returnTarget.focus();
  lastFocusedElement = null;
}

let suppressInventoryClick = false;
let spinResumeTimer;

function initSkinSpinner() {
  const canvas = document.getElementById("heroSkinCanvas");
  const stack = characterButton ? characterButton.querySelector(".character-stack") : null;
  const holder = canvas ? canvas.closest(".skin-viewer") : null;
  if (!canvas || !stack || !holder || !window.skinview3d) return;

  stack.classList.add("is-3d");
  const width = Math.max(1, Math.round(holder.clientWidth));
  const height = Math.max(1, Math.round(holder.clientHeight));

  try {
    const viewer = new window.skinview3d.SkinViewer({
      canvas,
      skin: "assets/skin.png",
      width,
      height
    });
    viewer.controls.enableZoom = false;
    viewer.controls.enablePan = false;
    viewer.controls.rotateSpeed = 0.75;
    viewer.autoRotate = !reduceMotion;
    viewer.autoRotateSpeed = 0.65;
    viewer.animation = reduceMotion ? null : new window.skinview3d.IdleAnimation();

    const resize = () => {
      const w = Math.max(1, Math.round(holder.clientWidth));
      const h = Math.max(1, Math.round(holder.clientHeight));
      viewer.width = w;
      viewer.height = h;
    };

    if ("ResizeObserver" in window) {
      new ResizeObserver(resize).observe(holder);
    } else {
      window.addEventListener("resize", resize);
    }

    canvas.addEventListener("webglcontextlost", () => {
      stack.classList.remove("is-3d");
    }, { once: true });

    if (characterButton) {
      let dragging = false;
      let moved = false;
      let startX = 0;
      let startY = 0;

      characterButton.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        dragging = true;
        moved = false;
        startX = event.clientX;
        startY = event.clientY;
        viewer.autoRotate = false;
        window.clearTimeout(spinResumeTimer);
      });

      characterButton.addEventListener("pointermove", (event) => {
        if (!dragging) return;
        if (Math.abs(event.clientX - startX) > 5 || Math.abs(event.clientY - startY) > 5) {
          moved = true;
        }
      });

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        if (moved) {
          suppressInventoryClick = true;
          window.setTimeout(() => {
            suppressInventoryClick = false;
          }, 400);
        }
        spinResumeTimer = window.setTimeout(() => {
          viewer.autoRotate = !reduceMotion;
        }, 1600);
      };

      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);
    }
  } catch (error) {
    stack.classList.remove("is-3d");
  }
}

initSkinSpinner();

if (characterButton) {
  characterButton.addEventListener("click", (event) => {
    if (suppressInventoryClick) {
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressInventoryClick = false;
      return;
    }
    openInventory();
  });
}

if (inventoryModal) {
  inventoryModal.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("[data-inventory-close]")) {
      closeInventory();
    }
  });
}

window.addEventListener("keydown", (event) => {
  if (!inventoryOpen) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeInventory();
    return;
  }
  if (event.key !== "Tab" || !inventoryDialog) return;
  const focusable = Array.from(inventoryDialog.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (document.activeElement === inventoryDialog) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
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
  if (inventoryOpen) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  if (target instanceof HTMLElement && target.closest("input, textarea, select")) return;
  const routes = {
    "1": "#home",
    "2": "#about",
    "3": "#skills",
    "4": "#projects",
    "5": "#experience",
    "6": "#credentials",
    "7": "#contact"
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
