import { TILE } from '../data.js';
import { REGION_DEFS, buildRegionalMap } from './regions.js';

export function buildInnertomb() {
  const map = buildRegionalMap(REGION_DEFS.innertomb);
  map.spawn = { x: 13.5, y: 16.5 };
  map.grid.rect(13, 15, 2, 5, '=');
  // 右上角为混沌道人留出可站立、可交互的小块空地，不动主路与剑魄战场。
  map.grid.rect(21, 3, 3, 3, 'm');
  map.grid.rect(22, 5, 1, 6, '=');
  map.portals = [{
    x: 12 * TILE,
    y: 19 * TILE,
    w: 2 * TILE,
    h: TILE,
    target: 'midtomb',
    spawn: { x: 4.5, y: 15.5 },
    label: '剑冢·中冢',
  }];
  map.decor = [
    { type: 'torch', x: 3, y: 17 },
    { type: 'torch', x: 22, y: 17 },
    { type: 'torch', x: 3, y: 3 },
    { type: 'torch', x: 22, y: 3 },
    {
      type: 'stele', x: 13, y: 14,
      story: { id: 'innertomb_stele', title: '内冢断碑', quests: ['M15'], stage: 15 },
      interact: { title: '内冢断碑', text: '碑上密刻剑冢旧案。最后一行是：「林澈，第十五次问剑。」\n墨迹未干。\n\n剧情挂点：M15' },
    },
    { type: 'carving', x: 7, y: 10, hideUnless: 'boss_defeated', hideFlag: 'relic_lu', story: { id: 'innertomb_lu', title: '陆青遗物', quests: ['M17'], stage: 17 }, interact: { title: '陆青的旧剑', script: 'relic_lu' } },
    { type: 'carving', x: 19, y: 8, hideUnless: 'boss_defeated', hideFlag: 'relic_lin', story: { id: 'innertomb_lin', title: '林澈断剑', quests: ['M17'], stage: 17 }, interact: { title: '林澈的断剑', script: 'relic_lin' } },
    { type: 'carving', x: 19, y: 10, hideUnless: 'boss_defeated', hideFlag: 'relic_letter', story: { id: 'innertomb_letter', title: '旧案信函', quests: ['M17'], stage: 17 }, interact: { title: '旧案信函', script: 'relic_letter' } },
  ];
  map.landmarks = map.decor.filter((decor) => decor.story).map((decor) => ({ x: decor.x, y: decor.y, title: decor.story.title, quests: decor.story.quests }));
  map.encounters = [{ x: 13, y: 5, id: 'innertomb_boss' }];
  map.herbs = [];
  map.lights = [
    { x: 13.5, y: 14.5, r: 52, color: '#7fd0c0' },
    { x: 13.5, y: 4.5, r: 56, color: '#8fa8e8' },
    { x: 7.5, y: 10.5, r: 38, color: '#6fc8bc' },
    { x: 19.5, y: 8.5, r: 38, color: '#6fc8bc' },
  ];
  return map;
}
