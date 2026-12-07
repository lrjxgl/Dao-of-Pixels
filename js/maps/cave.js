import { TILE } from '../data.js';
import { Grid, clearAround } from './common.js';

export function buildCave() {
  const g = new Grid(24, 16, 'u');
  g.border('v');
  g.rect(0, 0, 6, 4, 'v');
  g.rect(0, 12, 3, 4, 'u');
  g.set(1, 15, 'u');
  g.set(2, 15, 'u');
  g.rect(19, 0, 5, 3, 'v');
  g.set(20, 2, '^');
  g.set(21, 2, '^');
  g.set(20, 3, 'u');
  g.set(21, 3, 'u');
  g.rect(9, 1, 5, 2, 'v');
  g.rect(4, 8, 2, 5, 'v');
  g.rect(16, 10, 4, 3, 'v');
  for (const [x, y] of [
    [6, 4],
    [18, 4],
    [8, 12],
    [15, 6],
    [5, 6],
    [19, 9],
  ]) {
    clearAround(g, x, y, 0);
  }
  for (let x = 3; x < 21; x += 1) {
    if (x % 5 === 0 && g.get(x, 14) === 'u') g.set(x, 14, ',');
  }
  return {
    id: 'cave',
    w: 24,
    h: 16,
    grid: g,
    spawn: { x: 2.5, y: 13.5 },
    portals: [
      {
        x: 1 * TILE,
        y: 15 * TILE,
        w: 32,
        h: 16,
        target: 'valley',
        spawn: { x: 35.5, y: 4.2 },
        label: '竹溪谷',
      },
      {
        x: 20 * TILE,
        y: 2 * TILE,
        w: 32,
        h: 20,
        target: 'tomb',
        spawn: { x: 3, y: 17.5 },
        label: '剑冢',
        condition: 'sword_tomb_open',
        lockedMsg: '石门纹丝不动。剑痕深处似有低语：剑心未定，不可入。',
      },
    ],
    barriers: [
      {
        x: 20,
        y: 2,
        w: 2,
        h: 1,
        flag: 'sword_tomb_open',
        msg: '石门紧闭，门上剑痕如新。',
      },
      { x: 12, y: 6, w: 1, h: 1, msg: '一张石案，案上落满灰尘。' },
    ],
    decor: [
      { type: 'table', x: 12, y: 6 },
      { type: 'rack', x: 17, y: 8 },
      { type: 'torch', x: 6, y: 4 },
      { type: 'torch', x: 18, y: 4 },
      { type: 'torch', x: 8, y: 12 },
      { type: 'torch', x: 15, y: 6 },
      { type: 'torch', x: 5, y: 6 },
      { type: 'torch', x: 19, y: 9 },
      { type: 'portal', x: 20, y: 2, hideUnless: 'sword_tomb_open' },
      {
        type: 'carving',
        x: 12,
        y: 7,
        when: (game) => !game.npcVisible('xuan_chenzi'),
        interact: {
          title: '石壁剑痕',
          text: (game) =>
            game.state.stage >= 5
              ? '石壁上刻着四字：\n「夜半再来。」\n剑痕深处，一点微光明明灭灭。'
              : '石壁上剑痕纵横，像是有人在此练了一辈子剑。\n你看了许久，只觉心神微动。',
        },
      },
    ],
    ambient: 'dust',
    dark: true,
    lights: [
      { x: 6.5, y: 4.5, r: 42, color: '#e08a3a' },
      { x: 18.5, y: 4.5, r: 42, color: '#e08a3a' },
      { x: 8.5, y: 12.5, r: 36, color: '#e08a3a' },
      { x: 15.5, y: 6.5, r: 36, color: '#e08a3a' },
      { x: 20.5, y: 2.5, r: 44, color: '#8fa8e8' },
    ],
  };
}



