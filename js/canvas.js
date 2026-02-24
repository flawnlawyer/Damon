// js/canvas.js — Canvas setup & DPI-aware scaling

export const canvas = document.getElementById('game-canvas');
export const ctx    = canvas.getContext('2d');

export let W = 0;
export let H = 0;

export function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();
