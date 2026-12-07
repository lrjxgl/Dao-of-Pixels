import { TILE } from '../data.js';

const rand = (x, y, seed = 0) => {
  let h = x * 374761393 + y * 668265263 + seed * 69069;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
};

class Grid {
  constructor(w, h, fill = '.') {
    this.w = w;
    this.h = h;
    this.rows = Array.from({ length: h }, () => Array(w).fill(fill));
  }
  set(x, y, ch) {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.rows[y][x] = ch;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return ' ';
    return this.rows[y][x];
  }
  rect(x, y, w, h, ch) {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) this.set(xx, yy, ch);
    }
  }
  border(ch) {
    for (let x = 0; x < this.w; x += 1) {
      this.set(x, 0, ch);
      this.set(x, this.h - 1, ch);
    }
    for (let y = 0; y < this.h; y += 1) {
      this.set(0, y, ch);
      this.set(this.w - 1, y, ch);
    }
  }
  scatter(ch, count, seed, avoid = []) {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 80) {
      guard += 1;
      const x = 1 + Math.floor(rand(guard, seed, 11) * (this.w - 2));
      const y = 1 + Math.floor(rand(seed, guard, 17) * (this.h - 2));
      if (this.get(x, y) !== '.') continue;
      if (avoid.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) continue;
      this.set(x, y, ch);
      placed += 1;
    }
  }
}

function house(g, x, y, w, h, doorOffset) {
  const roofH = Math.max(2, h - 2);
  g.rect(x, y, w, roofH, 'R');
  g.rect(x, y + roofH, w, 2, 'H');
  g.set(x + doorOffset, y + h - 1, 'D');
}

function clearAround(g, cx, cy, radius = 1) {
  for (let y = cy - radius; y <= cy + radius; y += 1) {
    for (let x = cx - radius; x <= cx + radius; x += 1) {
      const ch = g.get(x, y);
      if (ch === 'T' || ch === 'B' || ch === '#' || ch === 'x' || ch === 'L' || ch === 'g') {
        g.set(x, y, '.');
      }
    }
  }
}

// ---------------- 地面 ----------------
function drawGround(ctx, type, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  const r = rand(tx, ty, 3);
  switch (type) {
    case 'grass': {
      ctx.fillStyle = '#3d6137';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#456b3d';
      ctx.fillRect(x + ((r * 12) | 0), y + ((r * 9) | 0), 3, 2);
      ctx.fillStyle = '#35552f';
      ctx.fillRect(x + 9, y + 11, 2, 3);
      if (r > 0.72) {
        ctx.fillStyle = '#4f7a45';
        ctx.fillRect(x + 3, y + 4, 1, 3);
        ctx.fillRect(x + 4, y + 3, 1, 2);
      }
      break;
    }
    case 'grassFlower': {
      drawGround(ctx, 'grass', tx, ty);
      ctx.fillStyle = r > 0.5 ? '#e8d98a' : '#e8e2d4';
      ctx.fillRect(x + 5, y + 6, 2, 2);
      ctx.fillRect(x + 11, y + 11, 2, 2);
      ctx.fillStyle = '#8fae62';
      ctx.fillRect(x + 6, y + 8, 1, 2);
      break;
    }
    case 'dirt': {
      ctx.fillStyle = '#7a6245';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#8a7252';
      ctx.fillRect(x + 2 + ((r * 6) | 0), y + 3, 4, 2);
      ctx.fillStyle = '#66513a';
      ctx.fillRect(x + 10, y + 12, 3, 2);
      break;
    }
    case 'stone': {
      ctx.fillStyle = '#767a80';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#6a6e74';
      ctx.fillRect(x, y + 14, TILE, 2);
      ctx.fillRect(x + 14, y, 2, TILE);
      ctx.fillStyle = '#878b91';
      ctx.fillRect(x + 2, y + 2, 6, 1);
      break;
    }
    case 'stoneFloor': {
      ctx.fillStyle = '#7d7a70';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#6d6a60';
      ctx.fillRect(x, y + 15, TILE, 1);
      ctx.fillRect(x + 15, y, 1, TILE);
      ctx.fillStyle = '#8a877c';
      ctx.fillRect(x + 2, y + 2, 5, 1);
      break;
    }
    case 'wood': {
      ctx.fillStyle = '#6b4c36';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#5b3f2c';
      ctx.fillRect(x, y + 7, TILE, 1);
      ctx.fillRect(x, y + 15, TILE, 1);
      ctx.fillStyle = '#7d5b40';
      ctx.fillRect(x + 3, y + 2, 7, 1);
      break;
    }
    case 'water': {
      ctx.fillStyle = '#2b4f66';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#356079';
      ctx.fillRect(x + 2, y + 4, 8, 1);
      ctx.fillRect(x + 7, y + 11, 7, 1);
      ctx.fillStyle = '#4b7f96';
      ctx.fillRect(x + 4, y + 5, 3, 1);
      break;
    }
    case 'waterDeep': {
      ctx.fillStyle = '#223f54';
      ctx.fillRect(x, y, TILE, TILE);
      break;
    }
    case 'bridge': {
      ctx.fillStyle = '#6e5138';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#5a402c';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(x + i * 4, y, 1, TILE);
      ctx.fillStyle = '#856445';
      ctx.fillRect(x, y + 2, TILE, 1);
      ctx.fillRect(x, y + 13, TILE, 1);
      break;
    }
    case 'houseBase': {
      ctx.fillStyle = '#4b3a30';
      ctx.fillRect(x, y, TILE, TILE);
      break;
    }
    case 'houseWall': {
      ctx.fillStyle = '#b3a184';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#9b896d';
      ctx.fillRect(x, y + 13, TILE, 3);
      ctx.fillStyle = '#6b5240';
      ctx.fillRect(x, y + 2, 2, 14);
      ctx.fillRect(x + 14, y + 2, 2, 14);
      ctx.fillStyle = '#c4b394';
      ctx.fillRect(x + 4, y + 5, 8, 2);
      break;
    }
    case 'stairs': {
      ctx.fillStyle = '#686b73';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#7a7d85';
      ctx.fillRect(x, y + 1, TILE, 3);
      ctx.fillStyle = '#565961';
      ctx.fillRect(x, y + 8, TILE, 2);
      ctx.fillRect(x, y + 15, TILE, 1);
      break;
    }
    case 'caveFloor': {
      ctx.fillStyle = '#48433c';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#3c3832';
      ctx.fillRect(x + 3 + ((r * 8) | 0), y + 5, 3, 2);
      ctx.fillStyle = '#555047';
      ctx.fillRect(x + 10, y + 11, 2, 1);
      break;
    }
    case 'caveWall': {
      ctx.fillStyle = '#25231f';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#312e28';
      ctx.fillRect(x + 2, y + 2, 6, 4);
      ctx.fillRect(x + 9, y + 9, 5, 4);
      ctx.fillStyle = '#1b1917';
      ctx.fillRect(x + 7, y + 6, 5, 3);
      break;
    }
    case 'tomb': {
      ctx.fillStyle = '#2f3038';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#383a44';
      ctx.fillRect(x + 3, y + 3, 5, 1);
      ctx.fillStyle = '#26272e';
      ctx.fillRect(x + 9, y + 10, 4, 2);
      break;
    }
    case 'sand': {
      ctx.fillStyle = '#b99a62';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#a98b58';
      ctx.fillRect(x + 2, y + 9 + ((r * 4) | 0), 7, 1);
      ctx.fillStyle = '#cdb27c';
      ctx.fillRect(x + 9, y + 4, 4, 1);
      break;
    }
    case 'snow': {
      ctx.fillStyle = '#aebfca';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#c9d7df';
      ctx.fillRect(x + 3, y + 5, 6, 2);
      ctx.fillStyle = '#91a7b7';
      ctx.fillRect(x + 10, y + 12, 4, 1);
      break;
    }
    case 'ash': {
      ctx.fillStyle = '#49434c';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#5a525d';
      ctx.fillRect(x + 4, y + 7, 4, 2);
      break;
    }
    case 'cloud': {
      ctx.fillStyle = '#8c9fb6';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#b7c7d8';
      ctx.fillRect(x, y + 2, TILE, 3);
      ctx.fillRect(x + 2, y + 5, TILE - 4, 2);
      ctx.fillStyle = '#7d90aa';
      ctx.fillRect(x + 1, y + 14, TILE - 2, 2);
      break;
    }
    default: {
      ctx.fillStyle = '#3d6137';
      ctx.fillRect(x, y, TILE, TILE);
    }
  }
}

// ---------------- 物件 ----------------
function pixelBlob(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy += 2) {
    const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)) / 2) * 2;
    ctx.fillRect(cx - w, cy + dy, w * 2, 2);
  }
}

function drawTree(ctx, tx, ty, overhead) {
  const x = tx * TILE;
  const y = ty * TILE;
  const r = rand(tx, ty, 5);
  if (!overhead) {
    ctx.fillStyle = '#4a3323';
    ctx.fillRect(x + 6, y + 7, 4, 9);
    ctx.fillStyle = '#5f422c';
    ctx.fillRect(x + 7, y + 8, 2, 7);
    ctx.fillStyle = '#3a271b';
    ctx.fillRect(x + 5, y + 14, 6, 2);
    return;
  }
  const cx = x + 8;
  const cy = y + 3 + (r > 0.5 ? 1 : 0);
  pixelBlob(ctx, cx, cy, 11, '#223f26');
  pixelBlob(ctx, cx - 2, cy - 1, 8, '#2f5a35');
  pixelBlob(ctx, cx + 3, cy + 2, 7, '#35643b');
  ctx.fillStyle = '#477a49';
  ctx.fillRect(cx - 7, cy - 5, 4, 2);
  ctx.fillRect(cx + 2, cy - 7, 3, 2);
  ctx.fillRect(cx - 2, cy + 3, 2, 2);
}

function drawBamboo(ctx, tx, ty, overhead) {
  const x = tx * TILE;
  const y = ty * TILE;
  const r = rand(tx, ty, 9);
  if (!overhead) {
    ctx.fillStyle = '#3a5a2e';
    for (let i = 0; i < 3; i += 1) {
      const bx = x + 3 + i * 4 + ((r * 2) | 0);
      ctx.fillRect(bx, y + 2, 2, 14);
      ctx.fillStyle = '#6f9149';
      ctx.fillRect(bx, y + 3, 1, 12);
      ctx.fillStyle = '#3a5a2e';
      ctx.fillRect(bx, y + 7, 2, 1);
      ctx.fillRect(bx, y + 12, 2, 1);
    }
    return;
  }
  const cx = x + 8;
  const cy = y + 2;
  ctx.fillStyle = '#3f6a34';
  ctx.fillRect(cx - 10, cy + 1, 6, 2);
  ctx.fillRect(cx + 4, cy, 7, 2);
  ctx.fillRect(cx - 6, cy - 3, 5, 2);
  ctx.fillRect(cx + 2, cy + 5, 6, 2);
  ctx.fillStyle = '#5a8a45';
  ctx.fillRect(cx - 8, cy - 1, 3, 1);
  ctx.fillRect(cx + 6, cy + 2, 3, 1);
  ctx.fillRect(cx - 4, cy + 4, 3, 1);
}

function drawRock(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#3b3e44';
  ctx.fillRect(x + 2, y + 5, 12, 10);
  ctx.fillStyle = '#555960';
  ctx.fillRect(x + 3, y + 4, 10, 7);
  ctx.fillStyle = '#6b7078';
  ctx.fillRect(x + 5, y + 4, 4, 2);
  ctx.fillStyle = '#45484e';
  ctx.fillRect(x + 4, y + 12, 8, 3);
}

function drawStoneWall(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#45484f';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#565a62';
  ctx.fillRect(x + 1, y + 1, 6, 6);
  ctx.fillRect(x + 9, y + 1, 6, 6);
  ctx.fillRect(x + 1, y + 9, 6, 6);
  ctx.fillRect(x + 9, y + 9, 6, 6);
  ctx.fillStyle = '#3a3d43';
  ctx.fillRect(x, y + 7, TILE, 1);
  ctx.fillRect(x, y + 15, TILE, 1);
}

function drawRoof(ctx, tx, ty, grid) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#463236';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#553d40';
  for (let i = 0; i < 2; i += 1) {
    ctx.fillRect(x + 1, y + 2 + i * 7, 14, 4);
    ctx.fillStyle = '#6b4b4b';
    ctx.fillRect(x + 2, y + 2 + i * 7, 12, 1);
    ctx.fillStyle = '#553d40';
  }
  const above = grid.get(tx, ty - 1);
  const below = grid.get(tx, ty + 1);
  if (above !== 'R') {
    ctx.fillStyle = '#2e2226';
    ctx.fillRect(x - 2, y - 2, TILE + 4, 4);
    ctx.fillStyle = '#7a5550';
    ctx.fillRect(x, y - 2, TILE, 1);
  }
  if (below !== 'R') {
    ctx.fillStyle = '#2a1f22';
    ctx.fillRect(x - 3, y + 13, TILE + 6, 4);
    ctx.fillStyle = '#8a6258';
    ctx.fillRect(x - 2, y + 13, TILE + 4, 1);
  }
}

function drawDoor(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#3a2a22';
  ctx.fillRect(x + 3, y + 1, 10, 15);
  ctx.fillStyle = '#513a2c';
  ctx.fillRect(x + 4, y + 2, 8, 13);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(x + 10, y + 8, 1, 2);
  ctx.fillStyle = '#2a1e18';
  ctx.fillRect(x + 7, y + 2, 1, 13);
}

function drawFence(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(x + 1, y + 6, 14, 2);
  ctx.fillRect(x + 3, y + 3, 2, 11);
  ctx.fillRect(x + 11, y + 3, 2, 11);
  ctx.fillStyle = '#755636';
  ctx.fillRect(x + 1, y + 6, 14, 1);
}

function drawLantern(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#4a3322';
  ctx.fillRect(x + 7, y + 7, 2, 9);
  ctx.fillStyle = '#2f2017';
  ctx.fillRect(x + 5, y + 15, 6, 1);
  ctx.fillStyle = '#e0a35a';
  ctx.fillRect(x + 5, y + 2, 6, 5);
  ctx.fillStyle = '#f0c878';
  ctx.fillRect(x + 6, y + 3, 4, 3);
  ctx.fillStyle = '#8a4a2a';
  ctx.fillRect(x + 4, y + 1, 8, 1);
  ctx.fillRect(x + 4, y + 7, 8, 1);
}

function drawSwordGrave(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#3a3538';
  ctx.fillRect(x + 3, y + 13, 10, 3);
  ctx.fillStyle = '#9aa4b8';
  ctx.fillRect(x + 7, y + 2, 2, 11);
  ctx.fillStyle = '#c8d4e4';
  ctx.fillRect(x + 7, y + 2, 1, 8);
  ctx.fillStyle = '#7a6a4a';
  ctx.fillRect(x + 5, y + 11, 6, 2);
  ctx.fillStyle = '#5a4a36';
  ctx.fillRect(x + 7, y + 13, 2, 2);
}

function drawCushion(ctx, tx, ty) {
  const x = tx * TILE;
  const y = ty * TILE;
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(x + 3, y + 8, 10, 5);
  ctx.fillStyle = '#8a6a48';
  ctx.fillRect(x + 4, y + 7, 8, 4);
  ctx.fillStyle = '#b08a5a';
  ctx.fillRect(x + 5, y + 8, 6, 1);
}

function drawTileObject(ctx, ch, tx, ty, grid, overhead) {
  switch (ch) {
    case 'T':
      drawTree(ctx, tx, ty, overhead);
      break;
    case 'B':
      drawBamboo(ctx, tx, ty, overhead);
      break;
    case 'R':
      if (overhead) drawRoof(ctx, tx, ty, grid);
      break;
    case 'D':
      if (!overhead) drawDoor(ctx, tx, ty);
      break;
    case 'x':
      if (!overhead) drawFence(ctx, tx, ty);
      break;
    case 'L':
      if (!overhead) drawLantern(ctx, tx, ty);
      break;
    case 'o':
      if (!overhead) drawCushion(ctx, tx, ty);
      break;
    case 'g':
      if (!overhead) drawSwordGrave(ctx, tx, ty);
      break;
    default:
      break;
  }
}

const TILE_INFO = {
  '.': { solid: false, ground: 'grass' },
  ',': { solid: false, ground: 'grassFlower' },
  p: { solid: false, ground: 'dirt' },
  '=': { solid: false, ground: 'stone' },
  '~': { solid: true, ground: 'water' },
  W: { solid: true, ground: 'waterDeep' },
  T: { solid: true, ground: 'grass', obj: 'T' },
  B: { solid: true, ground: 'grass', obj: 'B' },
  '#': { solid: true, ground: 'grass', obj: 'rock' },
  X: { solid: true, ground: 'grass', obj: 'stoneWall' },
  H: { solid: true, ground: 'houseWall' },
  R: { solid: true, ground: 'houseBase', obj: 'R' },
  D: { solid: true, ground: 'houseWall', obj: 'D' },
  x: { solid: true, ground: 'grass', obj: 'x' },
  L: { solid: true, ground: 'stone', obj: 'L' },
  f: { solid: false, ground: 'wood' },
  s: { solid: false, ground: 'stoneFloor' },
  o: { solid: false, ground: 'wood', obj: 'o' },
  g: { solid: true, ground: 'tomb', obj: 'g' },
  v: { solid: true, ground: 'caveWall' },
  u: { solid: false, ground: 'caveFloor' },
  m: { solid: false, ground: 'tomb' },
  '^': { solid: false, ground: 'stairs' },
  _: { solid: false, ground: 'bridge' },
  S: { solid: false, ground: 'sand' },
  N: { solid: false, ground: 'snow' },
  A: { solid: false, ground: 'ash' },
  C: { solid: false, ground: 'cloud' },
};

// ---------------- 装饰绘制 ----------------
function drawDecor(ctx, decor, game) {
  const x = decor.x * TILE - Math.round(game.camera.x);
  const y = decor.y * TILE - Math.round(game.camera.y);
  switch (decor.type) {
    case 'well': {
      ctx.fillStyle = '#3d3f45';
      ctx.fillRect(x - 2, y + 4, 20, 11);
      ctx.fillStyle = '#6b6e75';
      ctx.fillRect(x - 1, y + 3, 18, 9);
      ctx.fillStyle = '#2b4f66';
      ctx.fillRect(x + 2, y + 5, 12, 5);
      ctx.fillStyle = '#4a3322';
      ctx.fillRect(x + 1, y - 6, 2, 12);
      ctx.fillRect(x + 13, y - 6, 2, 12);
      ctx.fillRect(x - 1, y - 7, 18, 3);
      ctx.fillStyle = '#6b4c36';
      ctx.fillRect(x - 2, y - 8, 20, 2);
      break;
    }
    case 'sign': {
      ctx.fillStyle = '#4a3322';
      ctx.fillRect(x + 7, y + 7, 2, 9);
      ctx.fillStyle = '#8a6a48';
      ctx.fillRect(x + 1, y + 1, 14, 8);
      ctx.fillStyle = '#6b4c36';
      ctx.fillRect(x + 2, y + 2, 12, 6);
      ctx.fillStyle = '#d8c08a';
      ctx.fillRect(x + 4, y + 3, 8, 1);
      ctx.fillRect(x + 4, y + 5, 6, 1);
      break;
    }
    case 'dummy': {
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(x + 7, y + 4, 2, 12);
      ctx.fillRect(x + 2, y + 7, 12, 2);
      ctx.fillStyle = '#b89a62';
      ctx.fillRect(x + 4, y + 2, 8, 5);
      ctx.fillStyle = '#8a7040';
      ctx.fillRect(x + 5, y + 3, 6, 3);
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(x + 6, y + 4, 1, 1);
      ctx.fillRect(x + 9, y + 4, 1, 1);
      break;
    }
    case 'lion': {
      ctx.fillStyle = '#5b5e64';
      ctx.fillRect(x + 2, y + 8, 12, 7);
      ctx.fillStyle = '#7b7f86';
      ctx.fillRect(x + 3, y + 4, 10, 7);
      ctx.fillStyle = '#8f939a';
      ctx.fillRect(x + 5, y + 2, 6, 4);
      ctx.fillStyle = '#3a3d43';
      ctx.fillRect(x + 5, y + 5, 2, 1);
      ctx.fillRect(x + 9, y + 5, 2, 1);
      break;
    }
    case 'gate': {
      ctx.fillStyle = '#3a2724';
      ctx.fillRect(x - 4, y - 14, 6, 30);
      ctx.fillRect(x + 14, y - 14, 6, 30);
      ctx.fillStyle = '#5a3a34';
      ctx.fillRect(x - 3, y - 13, 4, 28);
      ctx.fillRect(x + 15, y - 13, 4, 28);
      ctx.fillStyle = '#2a1c1a';
      ctx.fillRect(x - 6, y - 16, 30, 6);
      ctx.fillStyle = '#8a5a4a';
      ctx.fillRect(x - 4, y - 15, 26, 2);
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(x + 5, y - 11, 8, 3);
      break;
    }
    case 'cushion': {
      // 打坐蒲团：草编圆垫
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 12, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5c3e';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 10, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b8935f';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 9, 5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'table': {
      ctx.fillStyle = '#55585e';
      ctx.fillRect(x - 2, y + 6, 20, 4);
      ctx.fillStyle = '#6d7077';
      ctx.fillRect(x - 1, y + 5, 18, 2);
      ctx.fillStyle = '#3f4248';
      ctx.fillRect(x + 1, y + 10, 3, 5);
      ctx.fillRect(x + 12, y + 10, 3, 5);
      break;
    }
    case 'torch': {
      ctx.fillStyle = '#4a3322';
      ctx.fillRect(x + 7, y + 7, 2, 9);
      ctx.fillStyle = '#e08a3a';
      ctx.fillRect(x + 5, y + 2, 6, 6);
      ctx.fillStyle = '#f0c060';
      ctx.fillRect(x + 6, y + 3, 4, 4);
      ctx.fillStyle = '#fff0b0';
      ctx.fillRect(x + 7, y + 4, 2, 2);
      break;
    }
    case 'rack': {
      ctx.fillStyle = '#4a3322';
      ctx.fillRect(x + 1, y + 6, 14, 2);
      ctx.fillRect(x + 2, y + 8, 2, 7);
      ctx.fillRect(x + 12, y + 8, 2, 7);
      ctx.fillStyle = '#9aa4b8';
      ctx.fillRect(x + 4, y + 1, 1, 6);
      ctx.fillRect(x + 10, y + 2, 1, 5);
      ctx.fillStyle = '#7a6a4a';
      ctx.fillRect(x + 3, y + 6, 3, 1);
      ctx.fillRect(x + 9, y + 7, 3, 1);
      break;
    }
    case 'lamp': {
      // 青色引魂灯：悬在半空的古灯
      ctx.fillStyle = '#3a3548';
      ctx.fillRect(x + 5, y + 1, 6, 2);
      ctx.fillStyle = '#2a6a68';
      ctx.fillRect(x + 4, y + 3, 8, 9);
      ctx.fillStyle = '#4aa8a0';
      ctx.fillRect(x + 5, y + 4, 6, 7);
      ctx.fillStyle = '#a8f4e0';
      ctx.fillRect(x + 6, y + 5, 4, 5);
      ctx.fillStyle = '#eafff8';
      ctx.fillRect(x + 7, y + 6, 2, 3);
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(x + 6, y + 12, 1, 3);
      ctx.fillRect(x + 9, y + 12, 1, 3);
      break;
    }
    case 'caveMouth': {
      ctx.fillStyle = '#2a2724';
      ctx.fillRect(x - 18, y - 26, 52, 46);
      ctx.fillStyle = '#121110';
      ctx.fillRect(x - 12, y - 20, 40, 36);
      ctx.fillStyle = '#1e1c1a';
      ctx.fillRect(x - 6, y - 12, 28, 28);
      ctx.fillStyle = '#3a3732';
      ctx.fillRect(x - 20, y - 28, 10, 48);
      ctx.fillRect(x + 26, y - 28, 10, 48);
      ctx.fillRect(x - 16, y - 32, 48, 8);
      ctx.fillStyle = '#4a4640';
      ctx.fillRect(x - 18, y - 30, 6, 4);
      ctx.fillRect(x + 26, y - 24, 6, 4);
      break;
    }
    case 'portal': {
      ctx.fillStyle = '#1c1b22';
      ctx.fillRect(x - 4, y - 12, 24, 28);
      ctx.fillStyle = '#3a3548';
      ctx.fillRect(x - 2, y - 10, 20, 26);
      ctx.fillStyle = '#6f5f8a';
      ctx.fillRect(x + 2, y - 6, 12, 22);
      ctx.fillStyle = '#a8c8e8';
      ctx.fillRect(x + 6, y - 2, 4, 2);
      ctx.fillRect(x + 5, y + 5, 6, 1);
      ctx.fillRect(x + 7, y + 11, 2, 4);
      break;
    }
    case 'carving': {
      ctx.fillStyle = '#3a352c';
      ctx.fillRect(x + 1, y + 1, 14, 14);
      ctx.fillStyle = '#5a5244';
      ctx.fillRect(x + 3, y + 3, 10, 10);
      ctx.fillStyle = '#8a7a5a';
      ctx.fillRect(x + 5, y + 5, 6, 1);
      ctx.fillRect(x + 5, y + 7, 4, 1);
      ctx.fillRect(x + 5, y + 9, 5, 1);
      break;
    }
    case 'herb': {
      ctx.fillStyle = '#4f8a4a';
      ctx.fillRect(x + 7, y + 8, 1, 6);
      ctx.fillRect(x + 5, y + 6, 4, 2);
      ctx.fillRect(x + 8, y + 5, 4, 2);
      ctx.fillStyle = '#8fd68a';
      ctx.fillRect(x + 6, y + 5, 1, 1);
      ctx.fillRect(x + 10, y + 4, 1, 1);
      break;
    }
    case 'kite': {
      ctx.fillStyle = '#d8a060';
      ctx.fillRect(x + 6, y + 5, 4, 4);
      ctx.fillRect(x + 7, y + 3, 2, 2);
      ctx.fillRect(x + 7, y + 9, 2, 2);
      ctx.fillStyle = '#b06a4a';
      ctx.fillRect(x + 7, y + 6, 2, 2);
      ctx.fillStyle = '#e8d0a0';
      ctx.fillRect(x + 7, y + 11, 1, 3);
      break;
    }
    case 'chest': {
      const opened = decor.opened;
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(x + 2, y + 6, 12, 9);
      ctx.fillStyle = opened ? '#5a4028' : '#7a5636';
      ctx.fillRect(x + 3, y + 7, 10, 7);
      if (!opened) {
        ctx.fillStyle = '#8a6440';
        ctx.fillRect(x + 3, y + 6, 10, 3);
        ctx.fillStyle = '#c9a86a';
        ctx.fillRect(x + 7, y + 8, 2, 4);
      } else {
        ctx.fillStyle = '#2a1e14';
        ctx.fillRect(x + 4, y + 5, 8, 4);
      }
      break;
    }
    case 'teleportStone': {
      ctx.fillStyle = '#3d414b';
      ctx.fillRect(x + 2, y + 10, 13, 5);
      ctx.fillStyle = '#737b89';
      ctx.fillRect(x + 3, y - 7, 11, 19);
      ctx.fillStyle = '#4b5261';
      ctx.fillRect(x + 4, y - 9, 9, 18);
      ctx.fillStyle = '#7fd0c0';
      ctx.fillRect(x + 7, y - 5, 3, 7);
      ctx.fillRect(x + 5, y - 2, 7, 2);
      ctx.fillStyle = '#c8fff1';
      ctx.fillRect(x + 8, y - 4, 1, 4);
      ctx.fillStyle = '#6fc8bc';
      ctx.fillRect(x + 1, y + 3, 3, 1);
      ctx.fillRect(x + 13, y + 5, 3, 1);
      break;
    }
    case 'stele': {
      ctx.fillStyle = '#41434b';
      ctx.fillRect(x + 3, y - 7, 11, 22);
      ctx.fillStyle = '#72717a';
      ctx.fillRect(x + 4, y - 8, 9, 20);
      ctx.fillStyle = '#b7b0a0';
      ctx.fillRect(x + 6, y - 4, 5, 1);
      ctx.fillRect(x + 6, y - 1, 4, 1);
      ctx.fillRect(x + 6, y + 2, 5, 1);
      break;
    }
    case 'sword': {
      ctx.fillStyle = '#555a67';
      ctx.fillRect(x + 7, y - 12, 3, 24);
      ctx.fillStyle = '#c4d8e8';
      ctx.fillRect(x + 8, y - 12, 1, 23);
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(x + 3, y + 9, 11, 2);
      ctx.fillStyle = '#6b4c36';
      ctx.fillRect(x + 7, y + 11, 3, 5);
      break;
    }
    case 'banner': {
      ctx.fillStyle = '#4a3322';
      ctx.fillRect(x + 6, y - 14, 2, 30);
      ctx.fillStyle = '#8a3f3f';
      ctx.fillRect(x + 8, y - 13, 9, 13);
      ctx.fillStyle = '#d8b06a';
      ctx.fillRect(x + 11, y - 9, 3, 5);
      break;
    }
    case 'shrine': {
      ctx.fillStyle = '#6b6255';
      ctx.fillRect(x - 3, y + 8, 22, 6);
      ctx.fillStyle = '#8c7e67';
      ctx.fillRect(x, y + 2, 16, 7);
      ctx.fillStyle = '#443c34';
      ctx.fillRect(x + 5, y + 3, 6, 6);
      ctx.fillStyle = '#c9a86a';
      ctx.fillRect(x + 7, y + 4, 2, 4);
      break;
    }
    case 'altar': {
      // 渡劫台：青石圆台 + 雷纹石柱，石台边缘有焦黑雷击痕迹
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 13, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4b5058';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 10, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b727c';
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 8, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8fd0e8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x + 8, y + 8, 7, 2.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 四角雷纹柱
      ctx.fillStyle = '#3a3f47';
      for (const [px, py] of [[x - 5, y + 2], [x + 19, y + 2], [x - 2, y + 8], [x + 16, y + 8]]) {
        ctx.fillRect(px, py - 6, 3, 9);
        ctx.fillStyle = '#9fe0f4';
        ctx.fillRect(px + 1, py - 7, 1, 2);
        ctx.fillStyle = '#3a3f47';
      }
      break;
    }
    case 'tree': {
      ctx.fillStyle = '#4a3323';
      ctx.fillRect(x + 6, y + 5, 4, 11);
      ctx.fillStyle = '#35552f';
      ctx.fillRect(x - 2, y - 8, 20, 16);
      ctx.fillStyle = '#4f7a45';
      ctx.fillRect(x + 2, y - 12, 12, 8);
      break;
    }
    case 'house': {
      ctx.fillStyle = '#b3a184';
      ctx.fillRect(x + 1, y, 14, 15);
      ctx.fillStyle = '#5a3a34';
      ctx.fillRect(x - 2, y - 6, 20, 7);
      ctx.fillStyle = '#4a3322';
      ctx.fillRect(x + 6, y + 7, 5, 8);
      break;
    }
    default:
      break;
  }
}


export { rand, Grid, house, clearAround, drawGround, drawTileObject, TILE_INFO, drawDecor };
