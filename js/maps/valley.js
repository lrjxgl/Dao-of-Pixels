import { TILE } from '../data.js';
import { Grid, clearAround } from './common.js';

export function buildValley() {
  const g = new Grid(40, 24, '.');
  g.border('T');
  g.set(0, 12, 'p');
  g.set(0, 13, 'p');
  // 溪流
  g.rect(18, 0, 2, 10, '~');
  g.rect(19, 10, 2, 6, '~');
  g.rect(17, 16, 2, 8, '~');
  g.rect(16, 10, 6, 4, '_');
  // 主路
  g.rect(1, 12, 16, 2, 'p');
  g.rect(21, 12, 9, 2, 'p');
  g.rect(29, 4, 2, 10, 'p');
  g.rect(30, 3, 6, 2, 'p');
  g.rect(34, 2, 3, 2, 'p');
  g.rect(22, 9, 2, 4, 'p');
  // 洞穴入口岩壁
  g.rect(33, 0, 6, 3, '#');
  g.rect(35, 2, 2, 1, 'p');
  // 竹林
  g.scatter('B', 54, 21, [
    { x: 0, y: 11, w: 17, h: 4 },
    { x: 17, y: 9, w: 8, h: 5 },
    { x: 21, y: 11, w: 10, h: 4 },
    { x: 28, y: 3, w: 9, h: 12 },
    { x: 32, y: 0, w: 8, h: 4 },
    { x: 4, y: 3, w: 4, h: 4 },
    { x: 22, y: 8, w: 4, h: 5 },
    { x: 5, y: 19, w: 5, h: 4 },
  ]);
  g.scatter('T', 8, 31, [
    { x: 0, y: 11, w: 17, h: 4 },
    { x: 17, y: 9, w: 8, h: 5 },
    { x: 21, y: 11, w: 10, h: 4 },
    { x: 32, y: 0, w: 8, h: 5 },
  ]);
  for (const [x, y] of [
    [8, 16],
    [31, 15],
    [30, 7],
    [13, 20],
    [23, 10],
    [6, 4],
    [4, 20],
    [7, 7],
    [26, 6],
    [31, 18],
    [10, 21],
    [34, 10],
    [35, 2],
    [36, 2],
    [35, 3],
    [36, 3],
  ]) {
    if (g.get(x, y) !== 'p' && g.get(x, y) !== '=') g.set(x, y, '.');
    clearAround(g, x, y, 1);
  }
  g.set(3, 12, 'L');
  g.set(24, 12, 'L');
  return {
    id: 'valley',
    w: 40,
    h: 24,
    grid: g,
    spawn: { x: 1.6, y: 12.5 },
    portals: [
      {
        x: 0,
        y: 12 * TILE,
        w: 10,
        h: 32,
        target: 'village',
        spawn: { x: 38.2, y: 12.5 },
        label: '青云村',
      },
      {
        x: 34 * TILE,
        y: 1 * TILE,
        w: 3 * TILE,
        h: 3 * TILE,
        target: 'cave',
        spawn: { x: 2.5, y: 13.5 },
        label: '后山古洞',
      },
    ],
    barriers: [],
    decor: [
      { type: 'sign', x: 2, y: 14, interact: { title: '路旁木牌', text: '竹溪谷。谷中多竹妖，采药者慎入。\n东北石壁有一古洞，夜半常闻剑鸣。' } },
      { type: 'caveMouth', x: 35, y: 2 },
      { type: 'rack', x: 7, y: 7, story: { id: 'valley_m88', title: '背药歇脚台', quests: ['M88'], stage: 88 }, interact: { title: '背药歇脚台', text: '石台上还留着第一次背药时放下的药篓印。\n\n剧情挂点：M88' } },
    ],
    landmarks: [{ x: 7, y: 7, title: '背药歇脚台', quests: ['M88'] }],
    herbs: [
      { x: 7, y: 7 },
      { x: 26, y: 6 },
      { x: 31, y: 18 },
      { x: 10, y: 21 },
      { x: 34, y: 10 },
    ],
    ambient: 'leaves',
    lights: [{ x: 3.5, y: 12.5, r: 34, color: '#e0a35a' }],
  };
}



