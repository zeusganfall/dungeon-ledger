/**
 * Mathematical and string utility helper functions.
 */

export function rand(min, max) {
  return Math.random() * (max - min) + min;
}

export function randi(min, max) {
  return Math.floor(rand(min, max + 1));
}

export function pick(arr) {
  return arr[randi(0, arr.length - 1)];
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function esc(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}
