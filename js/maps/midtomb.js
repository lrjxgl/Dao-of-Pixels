import { TILE } from '../data.js';
import { Grid, clearAround } from './common.js';

export function buildMidtomb() {
  const g = new Grid(24, 18, 'm');
  g.border('#');
  // 入口（左下）与回廊
  g.rect(1, 14, 6, 3, 'm');
  g.rect(3, 10, 3, 5, '=');
  g.rect(3, 10, 3, 5, 'm');
  g.rect(4, 5, 16, 3, '=');
  g.rect(4, 5, 16, 3, 'm');
  g.rect(11, 2, 2, 4, '=');
  g.rect(11, 2, 2, 4, 'm');
  // 剑林埋名
  g.scatter('g', 20, 71, [
    { x: 1, y: 13, w: 8, h: 4 },
    { x: 6, y: 8, w: 12, h: 2 },
    { x: 2, y: 4, w: 4, h: 5 },
    { x: 17, y: 3, w: 5, h: 5 },
    { x: 14, y: 12, w: 8, h: 4 },
  ]);
  for (const [x, y] of [
    [7, 9],
    [15, 13],
    [5, 6],
    [18, 6],
    [12, 11],
  ]) {
    if (g.get(x, y) === 'm') g.set(x, y, 'g');
  }
  // 保证出生点、Boss 位、灯与遗物周边可通行
  for (const [x, y] of [
    [4, 15],
    [12, 5],
    [12, 8],
    [5, 3],
    [12, 2],
    [19, 10],
    [2, 15],
    [12, 3],
  ]) {
    clearAround(g, x, y, 1);
  }
  return {
    id: 'midtomb',
    w: 24,
    h: 18,
    grid: g,
    spawn: { x: 4.5, y: 15.5 },
    portals: [
      {
        x: 1 * TILE,
        y: 15 * TILE,
        w: 32,
        h: 16,
        target: 'tomb',
        spawn: { x: 13.5, y: 4.2 },
        label: '剑冢·外冢',
      },
      {
        x: 12 * TILE,
        y: 1 * TILE,
        w: 32,
        h: 16,
        target: 'innertomb',
        spawn: { x: 13.5, y: 16.5 },
        condition: 'soul_lamp_found',
        lockedMsg: '灯影尚未现身，内冢石门紧闭。',
        label: '剑冢·内冢',
      },
    ],
    barriers: [],
    decor: [
      { type: 'torch', x: 3, y: 12 },
      { type: 'torch', x: 5, y: 5 },
      { type: 'torch', x: 18, y: 5 },
      { type: 'torch', x: 12, y: 12 },
      // 青色引魂灯（M15）
      { type: 'lamp', x: 12, y: 8, interact: { title: '青色古灯', script: 'soul_lamp' } },
      { type: 'carving', x: 20, y: 12, interact: { title: '无名碑', text: '碑上密密麻麻刻满了名字。\n最后一个是新的：「林澈」。\n墨迹未干，像是不久前才添上的。' } },
      { type: 'lamp', x: 5, y: 3, story: { id: 'midtomb_m97', title: '灯下影语', quests: ['M97'], stage: 97 }, interact: { title: '灯下影语', text: '影子贴着灯壁开口，说的却是你的声音。\n\n剧情挂点：M97' } },
      { type: 'carving', x: 19, y: 10, story: { id: 'midtomb_m99', title: '安魂谣石刻', quests: ['M99'], stage: 99 }, interact: { title: '安魂谣石刻', text: '石刻上的谣曲没有末尾，最后一线刻痕通向内冢。\n\n剧情挂点：M99' } },
    ],
    landmarks: [
      { x: 5, y: 3, title: '灯下影语', quests: ['M97'] },
      { x: 19, y: 10, title: '安魂谣石刻', quests: ['M99'] },
    ],
    ambient: 'fog',
    dark: true,
    lights: [
      { x: 3.5, y: 12.5, r: 38, color: '#e08a3a' },
      { x: 5.5, y: 5.5, r: 38, color: '#e08a3a' },
      { x: 18.5, y: 5.5, r: 38, color: '#e08a3a' },
      { x: 12.5, y: 12.5, r: 38, color: '#e08a3a' },
      { x: 12.5, y: 8.5, r: 46, color: '#7fd0c0' },
      { x: 12.5, y: 4.5, r: 50, color: '#8fa8e8' },
    ],
  };
}


