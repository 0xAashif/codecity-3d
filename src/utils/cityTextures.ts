import * as THREE from 'three';

/**
 * Generates a tileable architectural facade window grid CanvasTexture.
 * Uses SRGBColorSpace for crisp color accuracy across dark and clay themes.
 */
export function createWindowFacadeTexture(
  theme: 'dark' | 'light',
  accentHex: string,
  anisotropy: number,
  seed: number,
): THREE.CanvasTexture {
  const width = 128;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new THREE.CanvasTexture(canvas);
    return fallback;
  }

  // Base wall color — rich warm sandstone/clay in light mode so buildings hold crisp form
  ctx.fillStyle = theme === 'dark' ? '#141B27' : '#CFC5B3';
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal slab bands for architectural scale
  const rows = 16;
  const cols = 6;
  const rowH = height / rows;
  const colW = width / cols;

  let s = Math.max(1, seed * 16807);
  const rand = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Floor spandrel line
    ctx.fillStyle = theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(24,24,27,0.16)';
    ctx.fillRect(0, y, width, 2);

    if (r === 0 || r === rows - 1) continue; // Solid parapet & ground plinth band

    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      const padX = 4;
      const padY = 4;
      const litRoll = rand();

      if (theme === 'dark') {
        if (litRoll > 0.62) {
          ctx.fillStyle = litRoll > 0.88 ? accentHex : '#38BDF8';
          ctx.globalAlpha = litRoll > 0.88 ? 0.88 : 0.36;
        } else if (litRoll > 0.38) {
          ctx.fillStyle = '#E2E8F0';
          ctx.globalAlpha = 0.14;
        } else {
          ctx.fillStyle = '#0B0F17';
          ctx.globalAlpha = 0.88;
        }
      } else {
        if (litRoll > 0.82) {
          ctx.fillStyle = accentHex;
          ctx.globalAlpha = 0.85;
        } else if (litRoll > 0.42) {
          ctx.fillStyle = '#334155';
          ctx.globalAlpha = 0.68;
        } else {
          ctx.fillStyle = '#475569';
          ctx.globalAlpha = 0.5;
        }
      }

      ctx.fillRect(x + padX, y + padY, colW - padX * 2, rowH - padY * 2);
      ctx.globalAlpha = 1;
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(4, anisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates an architectural drafting table ground plane texture with concentric rings.
 */
export function createGroundGridTexture(
  theme: 'dark' | 'light',
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = theme === 'dark' ? '#0B0F16' : '#ECE8DF';
  ctx.fillRect(0, 0, size, size);

  const step = size / 32;
  ctx.strokeStyle = theme === 'dark' ? 'rgba(148,163,184,0.08)' : 'rgba(24,24,27,0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const pos = i * step;
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
  }
  ctx.stroke();

  // Concentric blueprint survey rings
  const cx = size / 2;
  const cy = size / 2;
  ctx.strokeStyle = theme === 'dark' ? 'rgba(56,189,248,0.12)' : 'rgba(51,65,85,0.12)';
  ctx.lineWidth = 1.5;
  for (const r of [140, 260, 380, 470]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle cardinal axes
  ctx.strokeStyle = theme === 'dark' ? 'rgba(148,163,184,0.14)' : 'rgba(24,24,27,0.1)';
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, size);
  ctx.moveTo(0, cy);
  ctx.lineTo(size, cy);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(4, anisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a soft radial contact shadow disc texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(0,0,0,0.48)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.18)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a crisp high-DPI floating pill badge sprite for an AI agent citizen.
 */
export function createAgentBadgeSprite(
  roleLabel: string,
  agentName: string,
  colorHex: string,
  theme: 'dark' | 'light',
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 88;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const x = 10;
    const y = 12;
    const w = 300;
    const h = 64;
    const r = 32;

    // Pill backing
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = theme === 'dark' ? 'rgba(9, 11, 16, 0.92)' : 'rgba(255, 253, 248, 0.95)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = colorHex;
    ctx.stroke();

    // Role color indicator square/dot
    ctx.beginPath();
    ctx.arc(44, y + h / 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = colorHex;
    ctx.fill();

    // Role text
    ctx.fillStyle = theme === 'dark' ? '#F8FAFC' : '#0F172A';
    ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(roleLabel, 68, y + h / 2 - 8);

    // Agent name subtitle
    ctx.fillStyle = theme === 'dark' ? '#94A3B8' : '#52525B';
    ctx.font = '500 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(agentName, 68, y + h / 2 + 15);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(3.4, 0.94, 1);
  sprite.renderOrder = 22;
  return sprite;
}

/**
 * Compact color-coded circular marker sprite shown when zoomed out so labels never collide.
 */
export function createAgentDotSprite(
  roleInitial: string,
  colorHex: string,
  theme: 'dark' | 'light',
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    ctx.arc(48, 48, 36, 0, Math.PI * 2);
    ctx.fillStyle = theme === 'dark' ? 'rgba(9, 11, 16, 0.94)' : 'rgba(255, 253, 248, 0.96)';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = colorHex;
    ctx.stroke();

    ctx.fillStyle = colorHex;
    ctx.font = '800 34px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(roleInitial, 48, 50);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.1, 1.1, 1);
  sprite.renderOrder = 21;
  return sprite;
}

/**
 * Creates a crisp rooftop file badge sprite positioned above each building.
 */
export function createFileBadgeSprite(
  fileName: string,
  accentHex: string,
  theme: 'dark' | 'light',
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 40, 8);
    ctx.fillStyle = theme === 'dark' ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 253, 248, 0.92)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme === 'dark' ? 'rgba(148, 163, 184, 0.35)' : 'rgba(24, 24, 27, 0.2)';
    ctx.stroke();

    // Small accent tick inside left edge
    ctx.fillStyle = accentHex;
    ctx.fillRect(16, 18, 4, 20);

    ctx.fillStyle = theme === 'dark' ? '#E2E8F0' : '#18181B';
    ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    const label = fileName.length > 17 ? `${fileName.slice(0, 15)}..` : fileName;
    ctx.fillText(label, 30, 29);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.35, 0.52, 1);
  sprite.renderOrder = 10;
  return sprite;
}

/**
 * Creates a flat horizontal label texture for district pads.
 */
export function createDistrictLabelTexture(
  label: string,
  accentHex: string,
  theme: 'dark' | 'light',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = theme === 'dark' ? 'rgba(9,11,16,0.84)' : 'rgba(250,248,243,0.9)';
    ctx.beginPath();
    ctx.roundRect(6, 8, 244, 48, 8);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = theme === 'dark' ? '#F1F5F9' : '#18181B';
    ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
