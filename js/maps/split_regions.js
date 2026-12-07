import { SPLIT_MAPS } from '../mainline_splits.js';
import { buildRegionalMap, REGION_DEFS } from './regions.js';
import { LATE_REGION_DEFS } from './late_regions.js';

const THEMES = {
  city: { w: 42, h: 28, fill: '.', border: 'X', road: '=', ambient: 'leaves', houses: [[3, 3, 8, 5, 3], [30, 3, 8, 5, 3], [4, 20, 8, 4, 3], [30, 20, 8, 4, 3]] },
  market: { w: 42, h: 28, fill: '.', border: 'T', road: 'p', ambient: 'fog', houses: [[3, 3, 8, 5, 3], [30, 3, 8, 5, 3], [4, 20, 8, 4, 3], [30, 20, 8, 4, 3]] },
  forest: { w: 42, h: 28, fill: '.', border: 'T', road: 'p', ambient: 'leaves', houses: [[3, 3, 8, 5, 3], [30, 3, 8, 5, 3], [4, 20, 8, 4, 3], [30, 20, 8, 4, 3]] },
  cave: { w: 42, h: 28, fill: 'm', border: '#', road: '=', ambient: 'fog', dark: true, houses: [[3, 3, 8, 5, 3], [30, 3, 8, 5, 3], [4, 20, 8, 4, 3], [30, 20, 8, 4, 3]] },
  desert: { w: 42, h: 28, fill: 'S', border: '#', road: 'p', ambient: 'sand', houses: [[3, 3, 8, 5, 3], [30, 18, 8, 5, 3]] },
  sea: { w: 42, h: 28, fill: '.', border: 'W', road: 'p', ambient: 'fog', dark: true, waters: [[16, 13, 10, 9, '~']], houses: [[3, 3, 8, 5, 3], [31, 3, 7, 5, 3], [3, 21, 8, 4, 3], [31, 21, 7, 4, 3]] },
  water: { w: 42, h: 28, fill: 'u', border: 'v', road: 's', ambient: 'bubbles', dark: true, waters: [[3, 3, 9, 20, 'W'], [30, 3, 9, 20, 'W']] },
  cloud: { w: 42, h: 30, fill: 'C', border: 'N', road: '=', ambient: 'clouds', houses: [[3, 3, 8, 5, 3], [31, 3, 7, 5, 3], [3, 22, 8, 4, 3], [31, 22, 7, 4, 3]] },
};

const L = (x, y, title, desc, quests, type = 'sign') => Object.assign([x, y, title, desc, quests, type], { title });

const parentDefs = { ...REGION_DEFS, ...LATE_REGION_DEFS };
const groups = new Map();
for (const split of SPLIT_MAPS) {
  const list = groups.get(split.parent) || [];
  list.push(split);
  groups.set(split.parent, list);
}

function chooseParentExit(parent, target, label) {
  const existing = parent.exits || [];
  if (existing.some((exit) => exit.target === target)) return;
  const edges = ['north', 'south', 'east', 'west'];
  for (const edge of edges) {
    const limit = edge === 'north' || edge === 'south' ? parent.w - 4 : parent.h - 4;
    for (let offset = 4; offset < limit; offset += 4) {
      if (existing.some((exit) => exit.edge === edge && Math.abs(exit.offset - offset) < 3)) continue;
      existing.push({ target, edge, offset, label });
      return;
    }
  }
  existing.push({ target, edge: 'north', offset: 4, label });
}

export const SPLIT_REGION_DEFS = Object.fromEntries(SPLIT_MAPS.map((split) => {
  const theme = THEMES[split.theme] || THEMES.city;
  const exits = [{ target: split.parent, edge: 'west', offset: 14, label: parentDefs[split.parent]?.label || '返回' }];
  const landmarks = split.sites.map((entry) => L(entry.x, entry.y, entry.title, entry.desc, '', entry.type));
  landmarks.push(
    L(20, 4, '分区旧路标', `${split.story} 旧路标仍指向来时的道路。`, '', 'sign'),
    L(36, 22, '歇脚驿亭', '旅人在此交换消息，也交换不必拔剑解决的问题。', '', 'table'),
  );
  return [split.id, {
    ...theme,
    id: split.id,
    label: split.label,
    exits,
    landmarks,
  }];
}));

for (const [parentId, splits] of groups) {
  const parent = parentDefs[parentId];
  if (!parent) continue;
  for (let index = 0; index < splits.length; index += 1) {
    const current = SPLIT_REGION_DEFS[splits[index].id];
    if (index === 0) chooseParentExit(parent, current.id, current.label);
    else SPLIT_REGION_DEFS[splits[index - 1].id].exits.push({ target: current.id, edge: 'east', offset: 14, label: current.label });
  }
}

export const SPLIT_REGION_BUILDERS = Object.fromEntries(
  SPLIT_MAPS.map((split) => [split.id, () => buildRegionalMap(SPLIT_REGION_DEFS[split.id])]),
);
