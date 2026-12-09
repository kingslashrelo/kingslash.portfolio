(() => {
  const voidReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const voidTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const voidOverlay = document.getElementById("voidOverlay");
  const voidCanvas = document.getElementById("voidCanvas");
  const voidTeaser = document.getElementById("voidTeaser");
  if (voidOverlay && voidCanvas && voidCanvas.getContext) {
    const vctx = voidCanvas.getContext("2d");
    const glyphs = " .,:;i1tfLCG08@#%$&?*+=-~^\"'`";
    let vw = 0;
    let vh = 0;
    let vdpr = 1;
    let vcols = 0;
    let vrows = 0;
    let vcell = 14;
    let vpoints = [];
    let vframe = 0;
    let vlast = 0;
    let voidActive = false;
    let scrollLockY = 0;
    let voidCooldownUntil = 0;
    let lastVoidScrollY = window.scrollY;

    function sizeVoid() {
      const rect = voidOverlay.getBoundingClientRect();
      vdpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = Math.max(1, Math.floor(rect.width || window.innerWidth));
      vh = Math.max(1, Math.floor(rect.height || window.innerHeight));
      voidCanvas.width = Math.floor(vw * vdpr);
      voidCanvas.height = Math.floor(vh * vdpr);
      vcell = vw < 520 ? 12 : vw < 900 ? 13 : 14;
      vcols = Math.ceil(vw / (vcell * 0.62));
      vrows = Math.ceil(vh / vcell);
      vpoints = [];
      const cx = vcols / 2;
      const cy = vrows / 2;
      const maxR = Math.sqrt(cx * cx + cy * cy);
      for (let y = 0; y < vrows; y++) {
        for (let x = 0; x < vcols; x++) {
          const dx = x - cx;
          const dy = (y - cy) * 1.15;
          const r = Math.sqrt(dx * dx + dy * dy);
          const a = Math.atan2(dy, dx);
          vpoints.push({ x: x * vcell * 0.62, y: y * vcell, r: r / maxR, a, n: Math.random() });
        }
      }
      vctx.setTransform(vdpr, 0, 0, vdpr, 0, 0);
      vctx.font = vcell + "px VT323, monospace";
      vctx.textBaseline = "top";
    }

    function drawVoid(time) {
      vctx.clearRect(0, 0, vw, vh);
      vctx.fillStyle = "#09070b";
      vctx.fillRect(0, 0, vw, vh);
      const t = voidReduceMotion ? 0 : time * 0.00035;
      const pulse = voidReduceMotion ? 0 : Math.sin(time * 0.0008) * 0.012;
      for (let i = 0; i < vpoints.length; i++) {
        const p = vpoints[i];
        const r = p.r;
        if (r < 0.1) continue;
        const swallow = Math.max(0, 1 - r * 1.08);
        const angle = p.a + t * (0.35 + (1 - Math.min(r, 1)) * 2.4) + swallow * 1.8;
        const wave = Math.sin(angle * 5 - t * 4.2 + p.n * 6.283) * 0.5 + 0.5;
        const wave2 = Math.sin(angle * 11 + t * 2.4 - r * 18) * 0.5 + 0.5;
        const ring = Math.exp(-Math.pow((r - 0.24 - pulse) * 4.8, 2));
        const disk = Math.exp(-Math.pow((r - 0.42) * 2.6, 2));
        const field = (1 - Math.min(r, 1.2) / 1.2);
        const energy = Math.max(0, disk * (0.35 + wave * 0.75) + ring * (0.75 + wave2 * 0.55) + field * 0.18 * wave);
        if (energy < 0.06) continue;
        const idx = Math.min(glyphs.length - 1, Math.floor(energy * (glyphs.length - 1)));
        const ch = glyphs[idx];
        if (ch === " ") continue;
        const red = 62 + Math.floor(90 * Math.min(1, energy * 1.15));
        const green = Math.floor(18 * (1 - energy) + 8 * wave);
        const blue = Math.floor(12 + 34 * (1 - r));
        const alpha = Math.min(0.95, 0.08 + energy * 0.85);
        if (ring > 0.55 && wave2 > 0.55) {
          vctx.fillStyle = "rgba(216,202,171," + (0.18 + energy * 0.45).toFixed(3) + ")";
        } else {
          vctx.fillStyle = "rgba(" + red + "," + green + "," + blue + "," + alpha.toFixed(3) + ")";
        }
        vctx.fillText(ch, p.x, p.y);
      }
      const cx = vw / 2;
      const cy = vh / 2;
      const radius = Math.min(vw, vh) * (0.145 + pulse * 0.8);
      const glow = vctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 2.8);
      glow.addColorStop(0, "rgba(0,0,0,0)");
      glow.addColorStop(0.22, "rgba(62,0,12,0.18)");
      glow.addColorStop(0.45, "rgba(62,0,12,0.06)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      vctx.fillStyle = glow;
      vctx.fillRect(0, 0, vw, vh);
      vctx.beginPath();
      vctx.arc(cx, cy, radius, 0, Math.PI * 2);
      vctx.fillStyle = "#020102";
      vctx.fill();
      vctx.beginPath();
      vctx.arc(cx, cy, radius * 1.03, -0.2, Math.PI + 0.2);
      vctx.strokeStyle = "rgba(185,163,139,0.2)";
      vctx.lineWidth = 1.2;
      vctx.stroke();
      vctx.beginPath();
      vctx.arc(cx, cy, radius * 0.98, Math.PI - 0.25, Math.PI * 2 + 0.25);
      vctx.strokeStyle = "rgba(62,0,12,0.45)";
      vctx.lineWidth = 1.5;
      vctx.stroke();
    }

    function loopVoid(time) {
      if (!voidActive) return;
      if (!vlast || time - vlast > 32) {
        drawVoid(time);
        vlast = time;
      }
      if (!voidReduceMotion) vframe = requestAnimationFrame(loopVoid);
    }

    function startVoid() {
      cancelAnimationFrame(vframe);
      vlast = 0;
      drawVoid(voidReduceMotion ? 1200 : performance.now());
      if (!voidReduceMotion && voidActive) vframe = requestAnimationFrame(loopVoid);
    }

    function showVoid() {
      if (voidActive) return;
      scrollLockY = window.scrollY;
      voidActive = true;
      document.body.classList.add("is-voiding");
      voidOverlay.setAttribute("aria-hidden", "false");
      updateVoidTeaser();
      sizeVoid();
      startVoid();
    }

    function hideVoid() {
      if (!voidActive) return;
      voidActive = false;
      voidCooldownUntil = performance.now() + 1400;
      cancelAnimationFrame(vframe);
      document.body.classList.remove("is-voiding");
      voidOverlay.setAttribute("aria-hidden", "true");
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.max(0, Math.min(scrollLockY, maxScroll) - 48), behavior: "auto" });
      lastVoidScrollY = window.scrollY;
      updateVoidTeaser();
    }

    function updateVoidTeaser() {
      if (!voidTeaser) return;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const show = !voidActive && maxScroll > 120 && window.scrollY >= maxScroll - 280;
      voidTeaser.classList.toggle("is-visible", show);
      voidTeaser.setAttribute("aria-hidden", String(!show));
    }

    function atBottom() {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      return maxScroll > 120 && window.scrollY >= maxScroll - 8;
    }

    function maybeTriggerVoid() {
      if (voidTouch) return;
      if (!voidActive && performance.now() > voidCooldownUntil && atBottom()) showVoid();
    }

    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (y < lastVoidScrollY - 80) voidCooldownUntil = 0;
      lastVoidScrollY = y;
      updateVoidTeaser();
      maybeTriggerVoid();
    }, { passive: true });

    window.addEventListener("wheel", (event) => {
      if (!voidActive && event.deltaY > 0 && atBottom()) {
        event.preventDefault();
        showVoid();
        return;
      }
      if (voidActive && event.deltaY < -10) {
        event.preventDefault();
        hideVoid();
      }
    }, { passive: false });

    window.addEventListener("touchstart", (event) => {
      if (event.touches[0]) window.__voidTouchY = event.touches[0].clientY;
    }, { passive: true });

    window.addEventListener("touchmove", (event) => {
      const y = event.touches[0] ? event.touches[0].clientY : window.__voidTouchY;
      const dy = y - (window.__voidTouchY || y);
      window.__voidTouchY = y;
      if (!voidActive && dy < -10 && atBottom()) {
        event.preventDefault();
        showVoid();
        return;
      }
      if (voidActive && dy > 10) {
        event.preventDefault();
        hideVoid();
      }
    }, { passive: false });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && voidActive) {
        hideVoid();
        return;
      }
      if (!voidActive && (event.key === "End" || event.key === "ArrowDown" || event.key === "PageDown") && atBottom()) {
        showVoid();
      }
      if (voidActive && (event.key === "ArrowUp" || event.key === "PageUp" || event.key === "Home")) {
        hideVoid();
      }
    });

    voidOverlay.addEventListener("click", hideVoid);
    window.addEventListener("resize", () => {
      sizeVoid();
      updateVoidTeaser();
      if (voidActive) startVoid();
    }, { passive: true });

    sizeVoid();
    updateVoidTeaser();
  }
})();
