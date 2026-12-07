import { TILE, MONSTER_SPAWNS } from '../data.js';
import { Grid } from './common.js';

// 妖兽森林（64×48）：南口外围 → 中部深林 → 北方妖王巢。
// 固定刷怪点的 tierOverride 在 MONSTER_SPAWNS 中配置，不随玩家境界浮动。
export function buildBeastForest() {
  const g = new Grid(64, 48, '.');
  g.border('T');

  // 南北向林道与三片开阔地
  g.rect(30, 31, 5, 16, 'p');
  g.rect(20, 34, 25, 8, 'p');
  g.rect(22, 19, 23, 9, 'p');
  g.rect(25, 5, 15, 11, 's');
  g.rect(30, 12, 5, 22, 'p');
  g.rect(31, 6, 3, 8, 'p');

  // 西侧深潭与东侧谷地，留出完整通道
  g.rect(8, 22, 9, 7, '~');
  g.rect(48, 30, 8, 6, '~');
  g.rect(47, 12, 10, 8, ',');
  g.rect(7, 35, 10, 6, ',');

  // 树林作为天然边界；避开道路、营地和妖王巢。
  g.scatter('T', 520, 41, [
    { x: 20, y: 31, w: 25, h: 16 },
    { x: 22, y: 19, w: 23, h: 12 },
    { x: 25, y: 5, w: 15, h: 13 },
    { x: 7, y: 34, w: 11, h: 8 },
    { x: 46, y: 11, w: 12, h: 10 },
  ]);
  for (const [cx, cy, radius] of [
    [32, 42, 3], [32, 36, 2], [24, 37, 2], [41, 37, 2],
    [32, 25, 3], [25, 23, 2], [40, 23, 2],
    [32, 10, 4], [28, 8, 2], [37, 8, 2],
    [18, 16, 2], [46, 27, 2],
  ]) {
    for (let y = cy - radius; y <= cy + radius; y += 1) {
      for (let x = cx - radius; x <= cx + radius; x += 1) {
        if (g.get(x, y) === 'T') g.set(x, y, '.');
      }
    }
  }

  // 每个固定刷怪点保留两格战斗空地，避免树墙把怪物卡在不可达位置。
  for (const spawn of MONSTER_SPAWNS.beast_forest || []) {
    for (let y = spawn.y - 1; y <= spawn.y + 1; y += 1) {
      for (let x = spawn.x - 1; x <= spawn.x + 1; x += 1) {
        if (g.get(x, y) === 'T') g.set(x, y, '.');
      }
    }
  }

  // 南口与返回太虚山门的传送区域
  g.rect(30, 46, 5, 2, 'p');

  return {
    id: 'beast_forest',
    w: 64,
    h: 48,
    grid: g,
    spawn: { x: 32.5, y: 42.5 },
    portals: [
      {
        x: 30 * TILE,
        y: 45 * TILE,
        w: 5 * TILE,
        h: 3 * TILE,
        target: 'sect',
        spawn: { x: 35.5, y: 17.5 },
        label: '返回太虚山门',
      },
    ],
    decor: [
      { type: 'sign', x: 29, y: 41, interact: { title: '妖兽森林', text: '林道向北：外围多为青林妖狼；中部有魔猿与妖蟒；最深处是裂天妖王的巢穴。\n\n接受云晚晴的委托后，需诛杀 6 只森林妖兽并击败裂天妖王。' } },
      { type: 'banner', x: 27, y: 24, interact: { title: '深林界石', text: '石上爪痕深可见骨。空气中的妖气明显浓重了许多。' } },
      { type: 'rack', x: 28, y: 8, interact: { title: '妖王白骨王座', text: '巨大的白骨嵌在古树之间，四周散落着妖物残骸。裂天妖王便盘踞于此。' } },
      { type: 'herb', x: 19, y: 36 },
      { type: 'herb', x: 43, y: 21 },
      { type: 'herb', x: 46, y: 14 },
    ],
    landmarks: [
      { x: 32, y: 40, title: '森林外围', quests: [] },
      { x: 32, y: 24, title: '深林', quests: [] },
      { x: 32, y: 9, title: '裂天妖王巢', quests: [] },
      { x: 32, y: 46, title: '返回太虚山门', quests: [] },
    ],
    ambient: 'leaves',
    lights: [
      { x: 32.5, y: 41.5, r: 44, color: '#d8b06a' },
      { x: 32.5, y: 24.5, r: 34, color: '#8fbf8a' },
      { x: 32.5, y: 9.5, r: 42, color: '#b06a8f' },
    ],
  };
}
