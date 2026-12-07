import { TILE } from './data.js';
import { TILE_INFO, drawGround, drawTileObject, drawDecor } from './maps/common.js';
import { buildVillage } from './maps/village.js';
import { buildValley } from './maps/valley.js';
import { buildSect } from './maps/sect.js';
import { buildBeastForest } from './maps/beast_forest.js';
import { buildCave } from './maps/cave.js';
import { buildTomb } from './maps/tomb.js';
import { buildMidtomb } from './maps/midtomb.js';
import { buildLinjiang } from './maps/linjiang.js';
import { buildSteleForest } from './maps/stele_forest.js';
import { buildLake } from './maps/lake.js';
import { buildPass } from './maps/pass.js';
import { buildCapital } from './maps/capital.js';
import { buildSwordpool } from './maps/swordpool.js';
import { buildNanjiang } from './maps/nanjiang.js';
import { buildBeimo } from './maps/beimo.js';
import { buildZhongzhou } from './maps/zhongzhou.js';
import { buildEastsea } from './maps/eastsea.js';
import { buildDiling } from './maps/diling.js';
import { buildLadder } from './maps/ladder.js';
import { buildInnertomb } from './maps/innertomb.js';
import {
  buildLingbo, buildYaohe, buildZhenyao, buildGuifeng, buildJiuding,
  buildDilingVillage, buildLingboMarket, buildLingboYamen, buildYaoUpstream,
  buildYaoMemory, buildRefugeeCamp, buildJointCourt, buildBoneMarket,
  buildThunderPlatform, buildRiverFerry,
} from './maps/late_regions.js';
import { SPLIT_REGION_BUILDERS } from './maps/split_regions.js';
import { SPLIT_MAPS } from './mainline_splits.js';

const DEFS = {
  village: buildVillage,
  valley: buildValley,
  sect: buildSect,
  beast_forest: buildBeastForest,
  cave: buildCave,
  tomb: buildTomb,
  midtomb: buildMidtomb,
  linjiang: buildLinjiang,
  stele_forest: buildSteleForest,
  lake: buildLake,
  pass: buildPass,
  capital: buildCapital,
  swordpool: buildSwordpool,
  nanjiang: buildNanjiang,
  beimo: buildBeimo,
  zhongzhou: buildZhongzhou,
  eastsea: buildEastsea,
  diling: buildDiling,
  ladder: buildLadder,
  innertomb: buildInnertomb,
  lingbo: buildLingbo,
  yao_he: buildYaohe,
  zhenyao: buildZhenyao,
  guifeng: buildGuifeng,
  jiuding: buildJiuding,
  diling_village: buildDilingVillage,
  lingbo_market: buildLingboMarket,
  lingbo_yamen: buildLingboYamen,
  yao_upstream: buildYaoUpstream,
  yao_memory: buildYaoMemory,
  refugee_camp: buildRefugeeCamp,
  joint_court: buildJointCourt,
  bone_market: buildBoneMarket,
  thunder_platform: buildThunderPlatform,
  river_ferry: buildRiverFerry,
  ...SPLIT_REGION_BUILDERS,
};

const cache = new Map();

const TELEPORT_STONES = {
  village: { x: 21, y: 11 },
  valley: { x: 22, y: 11 },
  sect: { x: 34, y: 15 },
  beast_forest: { x: 32, y: 42 },
  cave: { x: 7, y: 13 },
  tomb: { x: 9, y: 12 },
  midtomb: { x: 6, y: 6 },
  innertomb: { x: 14, y: 15 },
  linjiang: { x: 21, y: 13 },
  stele_forest: { x: 20, y: 13 },
  lake: { x: 21, y: 13 },
  pass: { x: 21, y: 24 },
  capital: { x: 22, y: 14 },
  swordpool: { x: 21, y: 14 },
  nanjiang: { x: 22, y: 14 },
  beimo: { x: 22, y: 14 },
  zhongzhou: { x: 23, y: 15 },
  eastsea: { x: 23, y: 15 },
  diling: { x: 22, y: 14 },
  ladder: { x: 20, y: 18 },
  lingbo: { x: 10, y: 16 },
  yao_he: { x: 20, y: 14 },
  zhenyao: { x: 20, y: 19 },
  guifeng: { x: 20, y: 17 },
  jiuding: { x: 22, y: 18 },
  diling_village: { x: 21, y: 14 },
  lingbo_market: { x: 21, y: 14 },
  lingbo_yamen: { x: 21, y: 15 },
  yao_upstream: { x: 22, y: 15 },
  yao_memory: { x: 20, y: 13 },
  refugee_camp: { x: 22, y: 15 },
  joint_court: { x: 23, y: 15 },
  bone_market: { x: 21, y: 14 },
  thunder_platform: { x: 21, y: 15 },
  river_ferry: { x: 22, y: 15 },
  ...Object.fromEntries(SPLIT_MAPS.map((split) => [split.id, { x: 20, y: 14 }])),
};

function addTeleportStone(def) {
  const stone = TELEPORT_STONES[def.id];
  def.teleportSpawn = { x: stone.x + 0.5, y: stone.y + 0.5 };
  def.decor = def.decor || [];
  def.decor.push({
    type: 'teleportStone',
    x: stone.x,
    y: stone.y,
    interact: { title: '传送石', teleport: true },
  });
  return def;
}

export class GameMap {
  constructor(def) {
    this.id = def.id;
    this.w = def.w;
    this.h = def.h;
    this.grid = def.grid;
    this.spawn = def.spawn;
    this.teleportSpawn = def.teleportSpawn || def.spawn;
    this.portals = def.portals || [];
    this.barriers = def.barriers || [];
    this.decor = def.decor || [];
    this.herbs = def.herbs || [];
    this.ambient = def.ambient || 'leaves';
    this.dark = Boolean(def.dark);
    this.lights = def.lights || [];
    this.landmarks = def.landmarks || [];
    this.encounters = def.encounters || [];
    this.cushion = def.cushion || null;
    this.pixelW = this.w * TILE;
    this.pixelH = this.h * TILE;
    this.base = document.createElement('canvas');
    this.base.width = this.pixelW;
    this.base.height = this.pixelH;
    this.overhead = document.createElement('canvas');
    this.overhead.width = this.pixelW;
    this.overhead.height = this.pixelH;
    this.prerender();
  }

  prerender() {
    const bctx = this.base.getContext('2d');
    const octx = this.overhead.getContext('2d');
    bctx.imageSmoothingEnabled = false;
    octx.imageSmoothingEnabled = false;
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const ch = this.grid.get(x, y);
        const info = TILE_INFO[ch] || TILE_INFO['.'];
        drawGround(bctx, info.ground, x, y);
        if (info.obj) drawTileObject(bctx, info.obj, x, y, this.grid, false);
        if (ch === 'R') drawTileObject(octx, 'R', x, y, this.grid, true);
        if (ch === 'T' || ch === 'B') drawTileObject(octx, ch, x, y, this.grid, true);
      }
    }
    // 水体边缘
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        if (this.grid.get(x, y) === '~') {
          if (this.grid.get(x, y - 1) !== '~') {
            bctx.fillStyle = '#6b8a78';
            bctx.fillRect(x * TILE, y * TILE, TILE, 2);
          }
        }
      }
    }
  }

  isSolidTile(tx, ty) {
    const ch = this.grid.get(tx, ty);
    if (ch === ' ') return true;
    return Boolean(TILE_INFO[ch]?.solid);
  }

  isBarrierBlocked(tx, ty, game) {
    for (const barrier of this.barriers) {
      if (tx < barrier.x || ty < barrier.y || tx >= barrier.x + barrier.w || ty >= barrier.y + barrier.h) continue;
      if (!barrier.flag) return barrier;
      if (!game.state.flags.includes(barrier.flag)) return barrier;
    }
    return null;
  }

  drawBase(ctx, cam) {
    ctx.drawImage(this.base, cam.x, cam.y, 384, 216, 0, 0, 384, 216);
  }

  drawOverhead(ctx, cam) {
    ctx.drawImage(this.overhead, cam.x, cam.y, 384, 216, 0, 0, 384, 216);
  }
}

export function getMap(id) {
  if (!cache.has(id)) cache.set(id, new GameMap(addTeleportStone(DEFS[id]())));
  return cache.get(id);
}

export function drawDecoration(ctx, decor, game) {
  if (decor.when && !decor.when(game)) return;
  if (decor.hideFlag && game.state.flags.includes(decor.hideFlag)) return;
  if (decor.hideUnless && !game.state.flags.includes(decor.hideUnless)) return;
  drawDecor(ctx, decor, game);
}

export { TILE_INFO };
