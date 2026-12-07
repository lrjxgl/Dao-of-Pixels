import { TILE } from '../data.js';
import { Grid, house, clearAround } from './common.js';

export function buildVillage() {
  const g = new Grid(40, 24, '.');
  g.border('T');
  g.rect(19, 1, 2, 21, 'p');
  g.rect(19, 12, 20, 2, 'p');
  g.set(19, 23, 'p');
  g.set(20, 23, 'p');
  g.rect(15, 9, 10, 6, '=');
  g.set(19, 0, 'p');
  g.set(20, 0, 'p');
  g.rect(38, 12, 2, 2, 'p');
  house(g, 4, 2, 7, 4, 3);
  house(g, 12, 2, 7, 4, 3);
  house(g, 26, 2, 7, 4, 3);
  house(g, 28, 14, 7, 4, 3);
  g.rect(4, 14, 7, 5, '~');
  g.rect(3, 19, 9, 1, '=');
  g.rect(4, 13, 7, 1, '=');
  // 花圃与树
  for (let x = 12; x < 18; x += 2) {
    g.set(x, 8, ',');
    g.set(x + 1, 15, ',');
  }
  g.scatter('T', 16, 7, [
    { x: 18, y: 0, w: 4, h: 23 },
    { x: 18, y: 11, w: 21, h: 4 },
    { x: 14, y: 8, w: 11, h: 8 },
    { x: 3, y: 1, w: 8, h: 7 },
    { x: 11, y: 1, w: 8, h: 7 },
    { x: 25, y: 1, w: 8, h: 7 },
    { x: 27, y: 13, w: 8, h: 6 },
    { x: 3, y: 12, w: 10, h: 8 },
    { x: 9, y: 17, w: 5, h: 5 },
    { x: 33, y: 19, w: 6, h: 4 },
    { x: 19, y: 9, w: 2, h: 2 },
  ]);
  g.scatter('B', 5, 13, [
    { x: 17, y: 0, w: 6, h: 23 },
    { x: 17, y: 10, w: 22, h: 6 },
    { x: 13, y: 7, w: 12, h: 9 },
    { x: 3, y: 12, w: 10, h: 8 },
  ]);
  for (const spot of [
    [20, 10],
    [14, 14],
    [31, 12],
    [11, 19],
    [8, 9],
    [35, 21],
    [24, 12],
    [18, 11],
  ]) {
    clearAround(g, spot[0], spot[1], 1);
  }
  for (const [x, y] of [
    [16, 9],
    [23, 9],
    [16, 14],
    [23, 14],
  ]) {
    g.set(x, y, 'L');
  }
  return {
    id: 'village',
    w: 40,
    h: 24,
    grid: g,
    spawn: { x: 20, y: 12 },
    portals: [
      { x: 19 * TILE, y: 0, w: 32, h: 8, target: 'sect', spawn: { x: 35.5, y: 39.5 }, label: '太虚山门' },
      { x: 19 * TILE, y: 23 * TILE, w: 32, h: 16, target: 'linjiang', spawn: { x: 1.5, y: 12.5 }, label: '临江城' },
      {
        x: 39 * TILE,
        y: 12 * TILE,
        w: 16,
        h: 32,
        target: 'valley',
        spawn: { x: 1.6, y: 12.5 },
        label: '竹溪谷',
      },
    ],
    barriers: [
      { x: 18, y: 11, w: 1, h: 1, msg: '一口老井，井水映着天光。' },
      { x: 18, y: 10, w: 1, h: 1, msg: '井栏挡路。' },
    ],
    decor: [
      { type: 'well', x: 18, y: 10, story: { id: 'village_m86', title: '村中古井', quests: ['M86'], stage: 86 }, interact: { title: '村中古井', text: '井底沉着旧物，井沿刻着青云村最早的年份。\n\n剧情挂点：M86' } },
      { type: 'sign', x: 24, y: 12, interact: { title: '村口木牌', text: '青云村。\n东行二里，竹溪谷；北行上山，太虚剑宗山门。' } },
      { type: 'lamp', x: 9, y: 9, story: { id: 'village_m87', title: '守夜人灯棚', quests: ['M87'], stage: 87 }, interact: { title: '守夜人灯棚', text: '灯棚里的守夜人换了一班又一班。\n\n剧情挂点：M87' } },
      { type: 'table', x: 30, y: 13, story: { id: 'village_m89', title: '拜师礼案', quests: ['M89'], stage: 89 }, interact: { title: '拜师礼案', text: '案上摆着拜师帖与一盏清水。\n\n剧情挂点：M89' } },
      { type: 'lamp', x: 11, y: 20, story: { id: 'village_m98', title: '梦中旧灯', quests: ['M98'], stage: 98 }, interact: { title: '梦中旧灯', text: '灯火里，林澈的背影一闪而过。\n\n剧情挂点：M98' } },
    ],
    landmarks: [
      { x: 18, y: 10, title: '村中古井', quests: ['M86'] },
      { x: 9, y: 9, title: '守夜人灯棚', quests: ['M87'] },
      { x: 30, y: 13, title: '拜师礼案', quests: ['M89'] },
      { x: 11, y: 20, title: '梦中旧灯', quests: ['M98'] },
    ],
    ambient: 'leaves',
    lights: [
      { x: 16.5, y: 9.5, r: 36, color: '#e0a35a' },
      { x: 23.5, y: 9.5, r: 36, color: '#e0a35a' },
      { x: 16.5, y: 14.5, r: 36, color: '#e0a35a' },
      { x: 23.5, y: 14.5, r: 36, color: '#e0a35a' },
    ],
  };
}



