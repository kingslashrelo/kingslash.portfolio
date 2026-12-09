(() => {
  const canvas = document.getElementById("cardFlameLayer");
  const cards = Array.from(document.querySelectorAll(".panel"));
  if (!canvas || !canvas.getContext || !cards.length) return;

  cards.forEach((card, index) => {
    card.classList.add("is-flame-card");
    card.dataset.flamePhase = (index * 0.73).toFixed(2);
  });

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = new WeakMap();
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false });
  let raf = 0;
  let scheduled = 0;
  let start = performance.now();
  let wine = [0.24, 0, 0.05];
  let sand = [0.73, 0.64, 0.55];

  if (!gl) {
    document.body.classList.add("flame-fallback");
    canvas.remove();
    return;
  }

  const vertexSource = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
      v_uv = a_position * 0.5 + 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision highp float;
    uniform float u_time;
    uniform vec3 u_color;
    uniform vec3 u_highlight;
    uniform vec2 u_pointer;
    uniform float u_phase;
    varying vec2 v_uv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.02;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec2 uv = v_uv;
      vec2 p = uv;
      p.x = (p.x - 0.5) * 2.0;
      p.y = p.y * 1.16 - 0.08;

      float t = (u_time + u_phase) * 0.24;
      p.x += u_pointer.x * 0.06 * p.y;
      p.x += sin(p.y * 3.2 + t * 1.6) * 0.05;
      p.x += sin(p.y * 7.4 - t * 1.1) * 0.022;

      float n = fbm(vec2(p.x * 2.3 + u_pointer.y * 0.08 + u_phase * 0.06, p.y * 1.7 - t * 1.35));
      float body = exp(-pow(abs(p.x) * (2.5 + n * 1.5), 1.35));
      float tongues = smoothstep(0.18, 0.86, n + p.y * 0.32);
      float rise = smoothstep(-0.18, 0.14, p.y);
      float tip = 1.0 - smoothstep(0.78, 1.18, p.y);
      float flame = body * (0.38 + 0.62 * tongues) * rise * tip;
      float core = pow(clamp(flame, 0.0, 1.0), 2.3);
      float glow = pow(clamp(flame, 0.0, 1.0), 0.62);

      vec3 deep = u_color;
      vec3 hot = mix(u_color, u_highlight, 0.68);
      vec3 col = mix(deep * 0.18, hot, core) * clamp(flame, 0.0, 1.0);
      col += deep * glow * 1.55;
      col += u_highlight * pow(core, 3.0) * 0.28;
      col += (hash(gl_FragCoord.xy + u_time) - 0.5) * 0.025;

      float alpha = clamp(flame * 0.92 + glow * 0.38, 0.0, 1.0);
      gl_FragColor = vec4(col, alpha);
    }
  `;

  function compile(type, source) {
    const item = gl.createShader(type);
    gl.shaderSource(item, source);
    gl.compileShader(item);
    if (!gl.getShaderParameter(item, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(item) || "shader failed");
    }
    return item;
  }

  function hexToRgb(value) {
    const hex = String(value || "").trim().replace("#", "");
    if (!/^[0-9a-f]{6}$/i.test(hex)) return [0, 0, 0];
    const int = parseInt(hex, 16);
    return [((int >> 16) & 255) / 255, ((int >> 8) & 255) / 255, (int & 255) / 255];
  }

  function readColors() {
    const style = getComputedStyle(document.body);
    wine = hexToRgb(style.getPropertyValue("--wine") || "#3e000c");
    sand = hexToRgb(style.getPropertyValue("--sand") || "#b9a38b");
  }

  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "link failed");
    }
  } catch (error) {
    document.body.classList.add("flame-fallback");
    canvas.remove();
    return;
  }

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms = {
    time: gl.getUniformLocation(program, "u_time"),
    color: gl.getUniformLocation(program, "u_color"),
    highlight: gl.getUniformLocation(program, "u_highlight"),
    pointer: gl.getUniformLocation(program, "u_pointer"),
    phase: gl.getUniformLocation(program, "u_phase")
  };

  cards.forEach((card) => {
    const state = { x: 0, y: 0 };
    pointer.set(card, state);
    card.addEventListener("pointermove", (event) => {
      if (reduced.matches) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      state.x = x * 2;
      state.y = y * 2;
      if (event.pointerType === "touch") return;
      card.classList.add("is-tilting");
      card.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
      card.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
    });
    const resetTilt = () => {
      state.x = 0;
      state.y = 0;
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    };
    card.addEventListener("pointerleave", resetTilt);
    card.addEventListener("pointercancel", resetTilt);
  });

  function resizeCanvas() {
    const width = Math.max(1, Math.round(document.documentElement.clientWidth));
    const height = Math.max(1, Math.round(document.documentElement.clientHeight));
    const scale = width < 700 ? 0.55 : 0.7;
    const dpr = Math.min(window.devicePixelRatio || 1, 1) * scale;
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    return { width, height, dpr };
  }

  function draw(now) {
    raf = 0;
    const view = resizeCanvas();
    const dpr = view.dpr;
    const time = reduced.matches ? 1.8 : (now - start) / 1000;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (document.body.classList.contains("is-voiding")) return;

    gl.uniform3fv(uniforms.color, wine);
    gl.uniform3fv(uniforms.highlight, sand);

    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;

      const padding = rect.width < 280 ? 28 : 54;
      const left = rect.left - padding;
      const top = rect.top - padding;
      const width = rect.width + padding * 2;
      const height = rect.height + padding * 2;

      if (left > view.width || top > view.height || left + width < 0 || top + height < 0) continue;

      const x = Math.round(left * dpr);
      const y = Math.round((view.height - top - height) * dpr);
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (w < 1 || h < 1) continue;

      const state = pointer.get(card);
      gl.viewport(x, y, w, h);
      gl.uniform1f(uniforms.time, time);
      gl.uniform1f(uniforms.phase, Number(card.dataset.flamePhase) || 0);
      gl.uniform2f(uniforms.pointer, state.x, state.y);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  }

  function frame(now) {
    draw(now);
    if (!reduced.matches && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function redraw() {
    if (scheduled) return;
    scheduled = requestAnimationFrame(() => {
      scheduled = 0;
      draw(performance.now());
    });
  }

  readColors();
  new MutationObserver(readColors).observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });

  reduced.addEventListener("change", () => {
    cancelAnimationFrame(raf);
    if (reduced.matches) {
      cards.forEach((card) => {
        const state = pointer.get(card);
        if (state) {
          state.x = 0;
          state.y = 0;
        }
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
      draw(performance.now());
    } else {
      start = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });

  window.addEventListener("scroll", () => {
    if (reduced.matches) redraw();
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (reduced.matches) redraw();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !reduced.matches && !raf) {
      start = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    cancelAnimationFrame(raf);
    document.body.classList.add("flame-fallback");
  });

  if (reduced.matches) {
    draw(performance.now());
  } else {
    raf = requestAnimationFrame(frame);
  }
})();
