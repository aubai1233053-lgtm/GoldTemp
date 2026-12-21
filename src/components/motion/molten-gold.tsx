"use client";

import { useEffect, useRef, type RefObject } from "react";
import { isLoaderGone } from "@/components/site/loader-gate";
import { WARM_UP_EVENT } from "@/components/site/page-ready";
import { cn } from "@/lib/utils";

export type MoltenGoldProps = {
  /** Positioned by the parent; the canvas fills it (absolute inset-0). */
  className?: string;
  /** Overall brightness of the gold, 0–1. Default 0.6. */
  intensity?: number;
  /** Flow speed multiplier. Default 1. */
  speed?: number;
  /** Pointer acts as a lamp moving over the metal. Default true. */
  interactive?: boolean;
  /** "dark": plum ground with gold veins (section backgrounds). "bright": a full gold surface (fills, loader). */
  tone?: "dark" | "bright";
  /** Freeze the animation (keeps the last frame). */
  paused?: boolean;
  /** Called after the first frame is drawn (or once the CSS fallback is in place when WebGL is unavailable). */
  onReady?: () => void;
  /** Fold size: above 1 gives smaller, busier folds; below 1 larger ones. Default 1. */
  scale?: number;
};

/**
 * Painted underneath the canvas: the server-rendered look before hydration, the backdrop while the
 * canvas fades in, and the permanent look when WebGL is unavailable.
 */
const FALLBACK: Record<NonNullable<MoltenGoldProps["tone"]>, string> = {
  dark: [
    "radial-gradient(70% 55% at 72% 34%, rgba(197,160,89,0.16), transparent 70%)",
    "radial-gradient(55% 45% at 22% 82%, rgba(122,95,48,0.18), transparent 70%)",
    "linear-gradient(160deg, #170d14 0%, #0e070c 100%)",
  ].join(","),
  bright: [
    "radial-gradient(60% 45% at 32% 26%, rgba(255,246,220,0.55), transparent 70%)",
    "linear-gradient(118deg, #7a5f30 0%, #c5a059 26%, #f2d597 40%, #fff6dc 45%, #f2d597 51%, #c5a059 68%, #7a5f30 100%)",
  ].join(","),
};

/* ----------------------------------------------------------------------------------------------
 * Shader. GLSL ES 1.00 so the same source runs on WebGL2 and WebGL1.
 *
 * The metal is a height field: domain-warped gradient-noise fBm, stretched along a shallow
 * diagonal so it reads as slow, heavy poured folds. Its normal (central differences) reflects the
 * view ray into a fake studio: one long thin strip light (the crisp highlights on the crests), a
 * dimmer low strip, a wide soft box and a vertical sky gradient for the body of the metal. A point
 * lamp follows the pointer. The resulting luminance is mapped through the brand ramp
 * night → plum → bronze → #7A5F30 → #C5A059 → #F2D597 → #FFF6DC, then dithered.
 * ---------------------------------------------------------------------------------------------- */

const VERTEX_SHADER = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;        // drawing buffer size, px
uniform float uTime;      // flow time
uniform vec2 uLamp;       // lamp position, 0-1 across the canvas (y up)
uniform float uLampOn;    // lamp brightness
uniform float uPress;     // pointer over the canvas: soft bulge under the lamp
uniform float uStir;      // pointer speed: ripples around the lamp
uniform float uIntensity; // 0-1
uniform float uTone;      // 0 dark, 1 bright
uniform float uScale;     // fold frequency multiplier

const float BUMP = 3.0;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Gradient noise with quintic fade, roughly -0.7..0.7.
float gnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash22(i), f);
  float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);

float fbm3(vec2 p) {
  float s = 0.5 * gnoise(p);
  p = ROT * p * 2.03 + vec2(11.7, 5.3);
  s += 0.17 * gnoise(p);
  p = ROT * p * 2.01 + vec2(3.1, 17.9);
  return s + 0.05 * gnoise(p);
}

float fbm2(vec2 p) {
  float s = 0.5 * gnoise(p);
  p = ROT * p * 2.03 + vec2(11.7, 5.3);
  return s + 0.16 * gnoise(p);
}

vec2 lampP;

float field(vec2 p, float t) {
  // Stretch along a shallow diagonal: the folds read as poured, not boiled.
  vec2 s = vec2(p.x * 0.7 + p.y * 0.3, p.y * 1.15 - p.x * 0.22);
  vec2 q = vec2(fbm2(s * 0.7 + vec2(0.0, t * 0.09)), fbm2(s * 0.7 + vec2(5.2, 1.3) - vec2(t * 0.07, 0.0)));
  vec2 r = vec2(fbm2(s + 1.7 * q + vec2(1.7, 9.2) + t * 0.05), fbm2(s + 1.7 * q + vec2(8.3, 2.8) - t * 0.04));
  float h = fbm3(s * 0.85 + 1.7 * r + vec2(t * 0.02, -t * 0.015));
  // The lamp presses a soft dome into the metal and stirs rings when it moves fast.
  vec2 dp = p - lampP;
  float d2 = dot(dp, dp);
  h += 0.03 * uPress * exp(-d2 * 26.0);
  h += 0.009 * uStir * sin(sqrt(d2) * 24.0 - t * 14.0) * exp(-d2 * 10.0);
  return h;
}

vec3 ramp(float x) {
  vec3 c = mix(vec3(0.055, 0.027, 0.047), vec3(0.090, 0.051, 0.078), smoothstep(0.0, 0.07, x)); // night -> plum
  c = mix(c, vec3(0.225, 0.135, 0.105), smoothstep(0.07, 0.24, x));  // bronze plum
  c = mix(c, vec3(0.478, 0.373, 0.188), smoothstep(0.24, 0.42, x));  // #7A5F30
  c = mix(c, vec3(0.773, 0.627, 0.349), smoothstep(0.42, 0.62, x));  // #C5A059
  c = mix(c, vec3(0.949, 0.835, 0.592), smoothstep(0.62, 0.84, x));  // #F2D597
  return mix(c, vec3(1.0, 0.965, 0.863), smoothstep(0.84, 1.08, x)); // #FFF6DC
}

// Soft-edged rectangle in reflection space.
float softbox(vec2 r, vec2 c, vec2 halfSize, float soft) {
  vec2 d = abs(r - c) - halfSize;
  return 1.0 - smoothstep(-soft, soft, max(d.x, d.y));
}

// Long strip light: crisp across, fading towards its ends. When the reflection sweeps across it
// faster than a pixel (soft > width) the edge widens and dims instead of aliasing into dots.
float strip(vec2 r, vec2 c, float halfLen, float halfW, float soft) {
  vec2 d = abs(r - c);
  float across = (1.0 - smoothstep(halfW - soft, halfW + soft, d.y)) * clamp(halfW * 2.0 / soft, 0.0, 1.0);
  return across * (1.0 - smoothstep(halfLen * 0.35, halfLen, d.x));
}

void main() {
  float norm = sqrt(uRes.x * uRes.y);
  float zoom = 1.05 * uScale;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / norm * zoom;
  lampP = (uLamp * uRes - 0.5 * uRes) / norm * zoom;
  float t = uTime;

  float eps = 0.01;
  float hc = field(p, t);
  float hx1 = field(p + vec2(eps, 0.0), t);
  float hx0 = field(p - vec2(eps, 0.0), t);
  float hy1 = field(p + vec2(0.0, eps), t);
  float hy0 = field(p - vec2(0.0, eps), t);
  vec2 g = vec2(hx1 - hx0, hy1 - hy0) / (2.0 * eps);
  float lap = (hx1 + hx0 + hy1 + hy0 - 4.0 * hc) / (eps * eps);

  // Soft-limit steep creases so reflections stay smooth.
  g /= 1.0 + 0.18 * length(g);
  vec3 n = normalize(vec3(-g * BUMP, 1.0));
  // How far the reflection moves per pixel: the strip lights' anti-aliasing width.
  float curv = max(abs(hx1 + hx0 - 2.0 * hc), abs(hy1 + hy0 - 2.0 * hc)) / (eps * eps);
  float fw = 2.0 * BUMP * curv * zoom / norm;

  vec3 rf = reflect(vec3(0.0, 0.0, -1.0), n);
  vec2 rr = mat2(0.94, 0.34, -0.34, 0.94) * rf.xy; // lights sit on a slight diagonal

  float key = strip(rr, vec2(0.05, 0.50), 0.95, 0.034, max(0.014, fw));
  float rim = strip(rr, vec2(-0.10, -0.52), 0.80, 0.022, max(0.012, fw));
  float wide = softbox(rr, vec2(-0.30, 0.18), vec2(0.30, 0.15), 0.14);
  float sky = smoothstep(-0.9, 0.9, rr.y);
  float occ = smoothstep(-0.30, 0.22, hc);                        // troughs fall into shadow
  float crest = smoothstep(1.0, 9.0, -lap) * smoothstep(0.0, 0.25, hc); // polish on convex ridges
  float fres = pow(1.0 - n.z, 3.0);

  // Lamp: it lights up the metal's own reflections around it (a flashlight over dark metal) and
  // throws a tight glint where a slope faces it.
  float ld = length(lampP - p);
  float reveal = exp(-ld * ld * 3.2) * uLampOn;
  vec3 L = normalize(vec3(lampP - p, 0.28));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float glint = pow(max(dot(n, H), 0.0), 160.0) * exp(-ld * ld * 7.0) * 1.4 * uLampOn;
  glint *= 1.0 - smoothstep(0.03, 0.12, fw); // none on sub-pixel bumps, where it would only sparkle as noise

  float lum;
  if (uTone < 0.5) {
    vec2 uv = gl_FragCoord.xy / uRes;
    float vig = smoothstep(1.2, 0.3, length((uv - 0.5) * vec2(1.05, 1.25)));
    float body = sky * 0.14 * occ;
    float lights = (key * 1.05 + wide * 0.22 + rim * 0.50) * mix(0.35, 1.0, occ);
    lum = (body + lights + crest * 0.12 + fres * 0.10) * (0.35 + uIntensity * 1.1) * mix(0.4, 1.0, vig);
    lum = lum * (1.0 + reveal * 1.4) + reveal * 0.04 + glint;
  } else {
    lum = mix(0.33, 0.45, occ) + sky * 0.30 + key * 0.5 + wide * 0.16 + rim * 0.3 + crest * 0.10 + fres * 0.08;
    lum = lum * (0.85 + uIntensity * 0.25) * (1.0 + reveal * 0.25) + glint * 0.5;
  }

  vec3 col = ramp(lum);
  if (uTone > 0.5) {
    // Warmer, richer mid tones for the all-gold surface.
    float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = clamp(mix(vec3(l), col, 1.2), 0.0, 1.0);
  }
  // Film-grain dither: hides banding in the long dark gradients.
  col += (hash12(gl_FragCoord.xy + fract(t * 7.0) * 97.0) - 0.5) * (2.5 / 255.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Flow time that looks good as the first (and, for reduced motion, the only) frame. */
const SEED_TIME = 20;
/** Flow time units per second at speed 1: slow, heavy metal. */
const FLOW_RATE = 0.26;
/** Device pixel ratio cap, then render below CSS resolution and let the browser upscale (the metal is smooth). */
const MAX_DPR = 1.5;
const RENDER_SCALE = 0.6;
const MIN_RENDER_SCALE = 0.36;
/** What one frame of a large canvas may cost the GPU (ms), so the page above it keeps 60 frames a second. */
const FRAME_BUDGET_MS = 7;
/**
 * The render scale this GPU was timed to keep up with (calibrate), shared by every canvas of the visit.
 * adaptQuality leaves it alone: long frames can also be a busy page or a phone saving power.
 */
let affordableScale = RENDER_SCALE;
/** Small canvases (the loader vessel, a text fill) can afford full resolution: target this many pixels. */
const SMALL_CANVAS_PIXELS = 360_000;
/** Hard cap on drawing-buffer pixels for very large canvases. */
const MAX_PIXELS = 1_200_000;
/** Lamp position for the reduced-motion still frame (0–1, y up). */
const STILL_LAMP = { x: 0.66, y: 0.6 } as const;
/** KHR_parallel_shader_compile */
const COMPLETION_STATUS_KHR = 0x91b1;

type Settings = {
  intensity: number;
  speed: number;
  interactive: boolean;
  tone: "dark" | "bright";
  paused: boolean;
  scale: number;
  onReady?: () => void;
};

type Engine = { sync: (redraw: boolean) => void; dispose: () => void };

const UNIFORMS = ["uRes", "uTime", "uLamp", "uLampOn", "uPress", "uStir", "uIntensity", "uTone", "uScale"] as const;
type UniformName = (typeof UNIFORMS)[number];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Classes of the canvas each engine creates (styled in motion-molten.css, which also positions it). */
const CANVAS_CLASS = "molten-gold__canvas absolute inset-0 block h-full w-full";

/**
 * The WebGL side, outside React: one context and program per canvas, a requestAnimationFrame loop
 * that only runs while the canvas is on screen, the tab visible, not paused and motion allowed.
 * Settings are read from a ref each frame, so prop changes never rebuild the context.
 *
 * Context budget: browsers allow ~16 live WebGL contexts per page (fewer on phones) and then silently
 * drop the oldest. A context is only created once its canvas first comes near the viewport, and every
 * engine frees its context the moment it is disposed (loseContext, not garbage collection) together
 * with its canvas, which is never reused: React can clean effects up and keep the DOM (Next.js keeps
 * visited routes in hidden <Activity> boundaries, Strict Mode, Fast Refresh), and a released context
 * on a kept canvas cannot always be restored, so the next engine simply starts on a fresh canvas.
 * The site mounts at most five (loader, hero, hero fallback, footer wordmark, open mobile menu).
 */
function createEngine(canvas: HTMLCanvasElement, settings: RefObject<Settings>): Engine {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let gl: WebGLRenderingContext | null = null;
  let program: WebGLProgram | null = null;
  let shaders: WebGLShader[] = [];
  let buffer: WebGLBuffer | null = null;
  let uniforms: Partial<Record<UniformName, WebGLUniformLocation | null>> = {};
  let parallelCompile = false;

  let started = false; // context requested (lazily, on first intersection)
  let compiled = false; // program linked and ready to draw
  let failed = false;
  let lost = false;
  let readyFired = false; // onReady called (once per engine)
  let hasFrame = false; // the canvas currently shows a frame (reset when the context is lost)
  let disposed = false;

  let visible = false;
  let loopRaf = 0;
  let stillRaf = 0;
  let pendingRaf = 0;
  let lastNow = 0;

  let time = SEED_TIME;
  let renderScale = affordableScale;
  let sizeDirty = true;
  let frameCount = 0;
  let avgFrameMs = 16;

  // Pointer (client coordinates) and the smoothed lamp that follows it.
  let pointerX = 0;
  let pointerY = 0;
  let hasPointer = false;
  const lamp: { x: number; y: number; on: number; press: number; stir: number } = {
    x: STILL_LAMP.x,
    y: STILL_LAMP.y,
    on: 0.8,
    press: 0,
    stir: 0,
  };

  const fireReady = () => {
    if (readyFired) return;
    readyFired = true;
    canvas.parentElement?.setAttribute("data-molten-ready", ""); // the intro loader waits for it (page-ready.ts)
    settings.current.onReady?.();
  };

  const releaseGL = () => {
    if (!gl) return;
    if (!gl.isContextLost()) {
      if (buffer) gl.deleteBuffer(buffer);
      shaders.forEach((s) => gl!.deleteShader(s));
      if (program) gl.deleteProgram(program);
    }
    buffer = null;
    program = null;
    shaders = [];
    compiled = false;
  };

  /** WebGL missing or broken: hide the canvas, the CSS gradient underneath stays. */
  const fail = () => {
    if (failed) return;
    failed = true;
    stopLoop();
    releaseGL();
    canvas.style.display = "none";
    fireReady();
  };

  /** Compile and link; with KHR_parallel_shader_compile the result is polled on later frames. */
  const buildProgram = () => {
    if (!gl) return;
    const make = (type: number, source: string) => {
      const shader = gl!.createShader(type);
      if (!shader) throw new Error("createShader failed");
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      shaders.push(shader);
      return shader;
    };
    parallelCompile = Boolean(gl.getExtension("KHR_parallel_shader_compile"));
    program = gl.createProgram();
    if (!program) throw new Error("createProgram failed");
    gl.attachShader(program, make(gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(program, make(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.bindAttribLocation(program, 0, "aPos");
    gl.linkProgram(program);
    if (parallelCompile) waitForProgram();
    else finishProgram();
  };

  const waitForProgram = () => {
    if (disposed || failed || lost || !gl || !program) return;
    if (gl.getProgramParameter(program, COMPLETION_STATUS_KHR)) finishProgram();
    else pendingRaf = requestAnimationFrame(waitForProgram);
  };

  const finishProgram = () => {
    if (!gl || !program) return;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      fail();
      return;
    }
    gl.useProgram(program);
    // One triangle that covers the viewport.
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uniforms = {};
    for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
    compiled = true;
    sizeDirty = true;
    calibrate();
    sync(true);
  };

  const start = () => {
    if (started) return;
    started = true;
    try {
      const attrs: WebGLContextAttributes = {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        // A blocklisted GPU falls back to software rendering: show the CSS gradient instead.
        failIfMajorPerformanceCaveat: true,
      };
      gl = (canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs)) as WebGLRenderingContext | null;
      if (!gl) {
        fail();
        return;
      }
      if (gl.isContextLost()) {
        // Born lost (the GPU process is resetting): wait for webglcontextrestored.
        lost = true;
        return;
      }
      buildProgram();
    } catch {
      fail();
    }
  };

  const applySize = () => {
    if (!gl) return;
    sizeDirty = false;
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const area = Math.max(cssW * cssH * dpr * dpr, 1);
    // Big canvases render below CSS resolution; small ones climb back toward full resolution.
    // On a GPU timed as slow (affordableScale lowered) the small ones give up the same share.
    const scale = clamp(Math.sqrt(SMALL_CANVAS_PIXELS / area) * (affordableScale / RENDER_SCALE), renderScale, 1);
    let ratio = dpr * scale;
    if (cssW * cssH * ratio * ratio > MAX_PIXELS) ratio = Math.sqrt(MAX_PIXELS / (cssW * cssH));
    const w = Math.max(1, Math.round(cssW * ratio));
    const h = Math.max(1, Math.round(cssH * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  /** Move the lamp toward the pointer (or along an idle drift) with frame-rate independent easing. */
  const steerLamp = (dt: number) => {
    const s = settings.current;
    let tx = 0.5 + 0.28 * Math.sin(time * 0.37 + 0.6);
    let ty = 0.6 + 0.18 * Math.sin(time * 0.29 + 2.1);
    let press = 0;
    let on = 0.8;
    let pointerMode = false;
    if (s.interactive && hasPointer) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const x = (pointerX - rect.left) / rect.width;
        const y = 1 - (pointerY - rect.top) / rect.height;
        if (x > -0.1 && x < 1.1 && y > -0.1 && y < 1.1) {
          tx = x;
          ty = y;
          press = 1;
          on = 1;
          pointerMode = true;
        }
      }
    }
    const k = 1 - Math.exp(-dt * 3.5);
    const nx = lamp.x + (tx - lamp.x) * k;
    const ny = lamp.y + (ty - lamp.y) * k;
    const velocity = dt > 0 ? Math.hypot(nx - lamp.x, ny - lamp.y) / dt : 0;
    lamp.x = nx;
    lamp.y = ny;
    lamp.on += (on - lamp.on) * k;
    lamp.press += (press - lamp.press) * k;
    const stirTarget = pointerMode ? Math.min(velocity * 1.2, 1) : 0;
    lamp.stir += (stirTarget - lamp.stir) * (1 - Math.exp(-dt * (stirTarget > lamp.stir ? 6 : 1.6)));
  };

  const draw = () => {
    if (!gl || !compiled || failed || lost) return;
    if (sizeDirty) applySize();
    if (canvas.width <= 1 || canvas.height <= 1) return;
    const s = settings.current;
    const u = uniforms;
    gl.uniform2f(u.uRes ?? null, canvas.width, canvas.height);
    gl.uniform1f(u.uTime ?? null, time);
    gl.uniform2f(u.uLamp ?? null, lamp.x, lamp.y);
    gl.uniform1f(u.uLampOn ?? null, lamp.on);
    gl.uniform1f(u.uPress ?? null, lamp.press);
    gl.uniform1f(u.uStir ?? null, lamp.stir);
    gl.uniform1f(u.uIntensity ?? null, clamp(s.intensity, 0, 1));
    gl.uniform1f(u.uTone ?? null, s.tone === "bright" ? 1 : 0);
    gl.uniform1f(u.uScale ?? null, clamp(s.scale, 0.25, 4));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!hasFrame) {
      hasFrame = true;
      canvas.setAttribute("data-ready", "");
      fireReady();
    }
  };

  /**
   * Under the intro loader, time a few real frames (reading a pixel back waits for the GPU) and start at
   * the scale this GPU can afford. Without it a slow GPU ran the first seconds of the visit at a few
   * frames a second while adaptQuality stepped down. Only while covered: the wait would show.
   */
  const calibrate = () => {
    if (!gl || reducedMotion.matches || isLoaderGone() || canvas.closest("[data-page-loader]")) return;
    applySize();
    if (canvas.width * canvas.height < SMALL_CANVAS_PIXELS / 2) return;
    const pixel = new Uint8Array(4);
    let cost = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 4; i++) {
      const before = performance.now();
      draw();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      // The first frame also pays for the driver's own set-up.
      if (i > 0) cost = Math.min(cost, performance.now() - before);
      if (cost > FRAME_BUDGET_MS * 6 && i > 0) break;
    }
    if (cost <= FRAME_BUDGET_MS) return;
    renderScale = Math.max(MIN_RENDER_SCALE, renderScale * Math.sqrt(FRAME_BUDGET_MS / cost));
    affordableScale = Math.min(affordableScale, renderScale);
    sizeDirty = true;
  };

  /** Drop the render scale when frames run long (weak GPU), down to a floor. */
  const adaptQuality = (frameMs: number) => {
    frameCount += 1;
    avgFrameMs += (frameMs - avgFrameMs) * 0.08;
    if (frameCount > 45 && avgFrameMs > 26 && renderScale > MIN_RENDER_SCALE) {
      renderScale = Math.max(MIN_RENDER_SCALE, renderScale * 0.8);
      sizeDirty = true;
      frameCount = 0;
      avgFrameMs = 16;
    }
  };

  const canAnimate = () =>
    compiled && !failed && !lost && visible && !document.hidden && !settings.current.paused && !reducedMotion.matches;

  const loop = (now: number) => {
    loopRaf = 0;
    if (!canAnimate()) return;
    const frameMs = lastNow ? now - lastNow : 16.7;
    lastNow = now;
    const dt = Math.min(frameMs / 1000, 0.1);
    time += dt * settings.current.speed * FLOW_RATE;
    steerLamp(dt);
    draw();
    adaptQuality(frameMs);
    loopRaf = requestAnimationFrame(loop);
  };

  function stopLoop() {
    if (loopRaf) cancelAnimationFrame(loopRaf);
    loopRaf = 0;
    lastNow = 0;
  }

  /** One frame without advancing time: resizes, prop changes while paused, the reduced-motion still. */
  const drawStill = () => {
    if (stillRaf || loopRaf) return;
    stillRaf = requestAnimationFrame(() => {
      stillRaf = 0;
      if (reducedMotion.matches) {
        lamp.x = STILL_LAMP.x;
        lamp.y = STILL_LAMP.y;
        lamp.on = 0.8;
        lamp.press = 0;
        lamp.stir = 0;
      }
      draw();
    });
  };

  function sync(redraw: boolean) {
    if (disposed || failed || lost || !compiled) return;
    if (canAnimate()) {
      if (!loopRaf) loopRaf = requestAnimationFrame(loop);
    } else {
      stopLoop();
      if (redraw || !hasFrame) drawStill();
    }
  }

  // --- observers and listeners -------------------------------------------------------------

  const onPointerMove = (event: PointerEvent) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    hasPointer = true;
  };
  const onVisibility = () => sync(false);
  const onMotionPreference = () => sync(true);
  const onContextLost = (event: Event) => {
    event.preventDefault(); // allows webglcontextrestored
    lost = true;
    compiled = false;
    stopLoop();
    canvas.removeAttribute("data-ready"); // show the gradient, not a blank canvas
    hasFrame = false;
  };
  const onContextRestored = () => {
    lost = false;
    shaders = [];
    program = null;
    buffer = null;
    try {
      buildProgram();
    } catch {
      fail();
    }
  };

  const resizeObserver = new ResizeObserver(() => {
    sizeDirty = true;
    sync(true);
  });
  // The context is created the first time the canvas comes near the viewport: a canvas that is
  // display:none (the loader on return visits) or far down the page costs nothing until then.
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = entries[entries.length - 1]?.isIntersecting ?? false;
      if (visible && !started) start();
      sync(false);
    },
    { rootMargin: "160px" },
  );

  // On a first visit the intro loader has every canvas start (and draw its first frame) under it.
  const onWarmUp = () => {
    if (canvas.clientWidth > 0) start();
  };
  window.addEventListener(WARM_UP_EVENT, onWarmUp);

  resizeObserver.observe(canvas);
  intersectionObserver.observe(canvas);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  reducedMotion.addEventListener("change", onMotionPreference);
  canvas.addEventListener("webglcontextlost", onContextLost);
  canvas.addEventListener("webglcontextrestored", onContextRestored);

  return {
    sync,
    dispose() {
      disposed = true;
      stopLoop();
      if (stillRaf) cancelAnimationFrame(stillRaf);
      if (pendingRaf) cancelAnimationFrame(pendingRaf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener(WARM_UP_EVENT, onWarmUp);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotionPreference);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      releaseGL();
      // Free the context now rather than at garbage collection (see the context budget above); the
      // canvas goes with it.
      if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
      gl = null;
      canvas.remove();
    },
  };
}

/**
 * Molten gold: a hand-written WebGL liquid-metal surface (polished champagne gold in slow, heavy
 * folds; the pointer is a lamp moving over it). Fills its positioned parent.
 *
 * Server-rendered as a CSS gradient; the canvas fades in over it after its first frame. Pauses
 * offscreen and in hidden tabs, draws one still frame for reduced motion, and keeps the gradient
 * when WebGL is unavailable or the shader fails.
 */
export function MoltenGold({
  className,
  intensity = 0.6,
  speed = 1,
  interactive = true,
  tone = "dark",
  paused = false,
  onReady,
  scale = 1,
}: MoltenGoldProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const settingsRef = useRef<Settings>({ intensity, speed, interactive, tone, paused, scale, onReady });

  // Latest props for the render loop; a redraw keeps a paused or still frame up to date.
  useEffect(() => {
    settingsRef.current = { intensity, speed, interactive, tone, paused, scale, onReady };
    engineRef.current?.sync(true);
  }, [intensity, speed, interactive, tone, paused, scale, onReady]);

  // Each engine gets its own canvas, created here (not rendered by React) and removed with the engine.
  // It stays transparent until its first frame, so the server-rendered gradient shows until then.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const canvas = document.createElement("canvas");
    canvas.className = CANVAS_CLASS;
    root.appendChild(canvas);
    const engine = createEngine(canvas, settingsRef);
    engineRef.current = engine;
    return () => {
      engineRef.current = null;
      engine.dispose();
      root.removeAttribute("data-molten-ready");
    };
  }, []);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-molten={tone}
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{ background: FALLBACK[tone] }}
    />
  );
}
