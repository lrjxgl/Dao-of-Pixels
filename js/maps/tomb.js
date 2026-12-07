import { TILE } from '../data.js';
import { Grid, clearAround } from './common.js';

export function buildTomb() {
  const g = new Grid(30, 20, 'm');
  g.border('#');
  g.rect(1, 17, 6, 3, 'm');
  g.set(2, 19, 'm');
  g.rect(2, 14, 2, 5, '=');
  g.rect(4, 12, 9, 2, '=');
  g.rect(13, 8, 2, 6, '=');
  g.rect(8, 7, 14, 3, '=');
  g.rect(12, 3, 2, 5, '=');
  g.scatter('g', 26, 41, [
    { x: 1, y: 16, w: 7, h: 4 },
    { x: 2, y: 13, w: 3, h: 6 },
    { x: 4, y: 11, w: 10, h: 3 },
    { x: 13, y: 7, w: 3, h: 7 },
    { x: 7, y: 6, w: 16, h: 4 },
    { x: 11, y: 2, w: 4, h: 6 },
  ]);
  for (const [x, y] of [
    [6, 16],
    [8, 10],
    [20, 12],
    [24, 6],
    [22, 17],
    [5, 5],
  ]) {
    if (g.get(x, y) === 'm') g.set(x, y, 'g');
  }
  for (const [x, y] of [[8, 10], [22, 17], [20, 12]]) {
    g.set(x, y, '=');
    clearAround(g, x, y, 1);
  }
  return {
    id: 'tomb',
    w: 30,
    h: 20,
    grid: g,
    spawn: { x: 3, y: 17.5 },
    portals: [
      {
        x: 2 * TILE,
        y: 19 * TILE,
        w: 32,
        h: 16,
        target: 'cave',
        spawn: { x: 20.5, y: 4.2 },
        label: '后山古洞',
      },
      {
        x: 12 * TILE,
        y: 1 * TILE,
        w: 2 * TILE,
        h: 2 * TILE,
        target: 'midtomb',
        spawn: { x: 4.5, y: 15.5 },
        label: '剑冢·中冢',
        condition: 'midtomb_open',
        lockedMsg: '石门无声地合着。门缝里透出幽幽的青光。',
      },
    ],
    barriers: [],
    decor: [
      { type: 'torch', x: 2, y: 15 },
      { type: 'torch', x: 27, y: 10 },
      { type: 'torch', x: 15, y: 3 },
      { type: 'rack', x: 24, y: 15 },
      { type: 'carving', x: 25, y: 10, interact: { title: '断碑', script: 'duanbei', text: '碑上只有一行残字：\n「剑在人在，剑亡……人未亡。」' } },
      { type: 'rack', x: 8, y: 10, story: { id: 'tomb_m94', title: '剑冢扫地', quests: ['M94'], stage: 94 }, interact: { title: '剑冢扫地', text: '扫帚靠在碑侧，剑灵脚下的灰尘被扫成一圈。\n\n剧情挂点：M94' } },
      { type: 'rack', x: 22, y: 17, story: { id: 'tomb_m95', title: '陆青的柜子', quests: ['M95'], stage: 95 }, interact: { title: '陆青的柜子', text: '柜门没有上锁，里面只剩一件叠好的旧外衣。\n\n剧情挂点：M95' } },
      { type: 'stele', x: 20, y: 12, story: { id: 'tomb_m96', title: '剑灵辩难处', quests: ['M96'], stage: 96 }, interact: { title: '剑灵辩难处', text: '剑灵不言，只在你的剑意里映出三种回答。\n\n剧情挂点：M96' } },
      // 中冢石门（M13 完成后开启）
      {
        type: 'portal',
        x: 12,
        y: 2,
        hideUnless: 'midtomb_open',
      },
    ],
    landmarks: [
      { x: 8, y: 10, title: '剑冢扫地', quests: ['M94'] },
      { x: 22, y: 17, title: '陆青的柜子', quests: ['M95'] },
      { x: 20, y: 12, title: '剑灵辩难处', quests: ['M96'] },
    ],
    ambient: 'fog',
    dark: true,
    lights: [
      { x: 2.5, y: 15.5, r: 40, color: '#e08a3a' },
      { x: 27.5, y: 10.5, r: 40, color: '#e08a3a' },
      { x: 15.5, y: 3.5, r: 44, color: '#8fa8e8' },
      { x: 13.5, y: 2.5, r: 40, color: '#7fd0c0' },
    ],
  };
}



