"use client";

import { useEffect, useRef } from "react";
import type { ParticleDirection, ParticleKind, ParticleSetting, ParticleTheme } from "@/lib/layout/types";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  age: number;
  maxAge: number;
  kind: ParticleKind;
  origin: "background" | "mouse";
}

const MAX_BACKGROUND = 60;
const MAX_MOUSE = 50;
const BACKGROUND_SPAWN_MS = 220;
const MOUSE_SPAWN_MS = 35;

const DIRECTION_VECTOR: Record<ParticleDirection, { x: number; y: number }> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** 1~100을 0.2~2.5배로 바꾼다. 50이 원래 기본 세기다. */
function amountScale(amount: number): number {
  return 0.2 + (Math.max(1, Math.min(100, amount)) / 50) * 1.15;
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, opacity: number, color: string) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  switch (p.kind) {
    case "snow": {
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "star": {
      const spikes = 5;
      const outer = p.size / 2;
      const inner = outer / 2.4;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i += 1) {
        const r = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI / spikes) * i;
        const x = Math.sin(angle) * r;
        const y = -Math.cos(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "sparkle": {
      const r = p.size / 2;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.25, r, 0);
      ctx.quadraticCurveTo(r * 0.25, r * 0.25, 0, r);
      ctx.quadraticCurveTo(-r * 0.25, r * 0.25, -r, 0);
      ctx.quadraticCurveTo(-r * 0.25, -r * 0.25, 0, -r);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "crossDot": {
      const r = p.size / 2;
      const w = Math.max(1, p.size / 5);
      ctx.fillRect(-w / 2, -r, w, r * 2);
      ctx.fillRect(-r, -w / 2, r * 2, w);
      break;
    }
  }
  ctx.restore();
}

function ageOpacity(p: Particle): number {
  const t = p.age / p.maxAge;
  if (t < 0.15) return t / 0.15;
  if (t > 0.75) return Math.max(0, 1 - (t - 0.75) / 0.25);
  return 1;
}

function spawnBackground(kind: ParticleKind, direction: ParticleDirection, w: number, h: number): Particle {
  const dir = DIRECTION_VECTOR[direction];
  const speed = 0.4 + Math.random() * 0.5;
  const spread = (Math.random() - 0.5) * 0.3;
  // 진행 방향의 반대쪽 가장자리에서 태어나 화면을 가로질러 사라진다.
  const vertical = direction === "down" || direction === "up";
  const x = vertical ? Math.random() * w : direction === "right" ? -10 : w + 10;
  const y = vertical ? (direction === "down" ? -10 : h + 10) : Math.random() * h;
  const travel = vertical ? h + 40 : w + 40;
  return {
    x,
    y,
    vx: dir.x * speed + (vertical ? spread : 0),
    vy: dir.y * speed + (vertical ? 0 : spread),
    size: 5 + Math.random() * 6,
    rotation: Math.random() * Math.PI * 2,
    age: 0,
    maxAge: travel / speed,
    kind,
    origin: "background",
  };
}

function spawnMouse(kind: ParticleKind, direction: ParticleDirection, x: number, y: number): Particle {
  const dir = DIRECTION_VECTOR[direction];
  const baseAngle = Math.atan2(dir.y, dir.x);
  // 완전히 사방으로 흩어지진 않고, 정한 방향 쪽으로 넓게 퍼진다.
  const angle = baseAngle + (Math.random() - 0.5) * Math.PI * 0.9;
  const speed = 0.3 + Math.random() * 0.6;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size: 4 + Math.random() * 5,
    rotation: Math.random() * Math.PI * 2,
    age: 0,
    maxAge: 45 + Math.random() * 25,
    kind,
    origin: "mouse",
  };
}

const DEFAULT_BG: Required<Pick<ParticleSetting, "direction" | "amount" | "color" | "opacity">> = {
  direction: "down",
  amount: 50,
  color: "#ffffff",
  opacity: 1,
};

function withDefaults(setting: ParticleSetting | undefined) {
  return {
    enabled: setting?.enabled ?? false,
    kind: setting?.kind ?? "snow",
    direction: setting?.direction ?? DEFAULT_BG.direction,
    amount: setting?.amount ?? DEFAULT_BG.amount,
    color: setting?.color ?? DEFAULT_BG.color,
    opacity: setting?.opacity ?? DEFAULT_BG.opacity,
  };
}

/**
 * 페이지별 꾸미기용 파티클(눈송이·반짝이·별·십자 도트). 배경(화면 전체에 은은하게)과
 * 마우스(커서를 따라다님) 두 종류를 각각 켜고 끌 수 있다. 꾸미기 전용이라 클릭·터치를
 * 절대 가로채면 안 되므로 캔버스 전체에 pointer-events: none을 준다.
 */
export function ParticleEffects({ settings }: { settings?: ParticleTheme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bg = withDefaults(settings?.background);
  const mouse = withDefaults(settings?.mouse);
  const {
    enabled: bgEnabled,
    kind: bgKind,
    direction: bgDirection,
    amount: bgAmount,
    color: bgColor,
    opacity: bgOpacity,
  } = bg;
  const {
    enabled: mouseEnabled,
    kind: mouseKind,
    direction: mouseDirection,
    amount: mouseAmount,
    color: mouseColor,
    opacity: mouseOpacity,
  } = mouse;

  useEffect(() => {
    if (!bgEnabled && !mouseEnabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    function handleResize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = width * dpr;
      canvas!.height = height * dpr;
      ctx!.scale(dpr, dpr);
    }
    window.addEventListener("resize", handleResize);

    let particles: Particle[] = [];
    let lastBgSpawn = 0;
    let lastMouseSpawn = 0;
    let mouseX = -1000;
    let mouseY = -1000;

    function handleMouseMove(e: MouseEvent) {
      mouseX = e.clientX;
      mouseY = e.clientY;
    }
    if (mouseEnabled) window.addEventListener("mousemove", handleMouseMove);

    const bgScale = amountScale(bgAmount);
    const mouseScale = amountScale(mouseAmount);
    const bgMax = Math.round(MAX_BACKGROUND * bgScale);
    const mouseMax = Math.round(MAX_MOUSE * mouseScale);
    const bgInterval = Math.max(30, BACKGROUND_SPAWN_MS / bgScale);
    const mouseInterval = Math.max(10, MOUSE_SPAWN_MS / mouseScale);

    let raf = 0;
    function tick(now: number) {
      const bgCount = particles.filter((p) => p.origin === "background").length;
      const mouseCount = particles.length - bgCount;
      if (bgEnabled && now - lastBgSpawn > bgInterval) {
        lastBgSpawn = now;
        if (bgCount < bgMax) particles.push(spawnBackground(bgKind, bgDirection, width, height));
      }
      if (mouseEnabled && mouseX >= 0 && now - lastMouseSpawn > mouseInterval) {
        lastMouseSpawn = now;
        if (mouseCount < mouseMax) particles.push(spawnMouse(mouseKind, mouseDirection, mouseX, mouseY));
      }

      ctx!.clearRect(0, 0, width, height);
      particles = particles.filter((p) => p.age < p.maxAge);
      for (const p of particles) {
        p.age += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += 0.01;
        const opacity = p.origin === "background" ? bgOpacity : mouseOpacity;
        const color = p.origin === "background" ? bgColor : mouseColor;
        drawParticle(ctx!, p, ageOpacity(p) * opacity, color);
      }

      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", handleResize);
      if (mouseEnabled) window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [
    bgEnabled,
    mouseEnabled,
    bgKind,
    mouseKind,
    bgDirection,
    mouseDirection,
    bgAmount,
    mouseAmount,
    bgColor,
    mouseColor,
    bgOpacity,
    mouseOpacity,
  ]);

  if (!bg.enabled && !mouse.enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pa-particles"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 9999,
      }}
      aria-hidden="true"
    />
  );
}
