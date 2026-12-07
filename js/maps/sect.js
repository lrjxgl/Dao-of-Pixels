import { TILE } from '../data.js';
import { Grid, house } from './common.js';

// 太虚山门（72×44）：南门山道 → 演武场 → 主殿，两翼为居所、膳堂、药圃、藏经阁、丹房、阵法阁、客舍与钟楼
export function buildSect() {
  const g = new Grid(72, 44, '.');
  g.border('X');

  // 中轴山道：南门 → 演武场 → 主殿广场
  g.rect(34, 32, 4, 10, '='); // 山道 x34..37, y32..41
  g.rect(33, 30, 6, 2, '^'); // 山道 → 演武场台阶
  g.rect(20, 20, 32, 10, 's'); // 演武场 x20..51, y20..29
  g.rect(33, 18, 6, 2, '^'); // 演武场 → 广场台阶
  g.rect(26, 10, 20, 8, 's'); // 主殿前广场 x26..45, y10..17
  g.rect(34, 42, 4, 1, '='); // 南门门洞（通往青云村）

  // 建筑：主殿、藏经阁、丹房、阵法阁、弟子居所、膳堂、钟楼、客舍
  house(g, 26, 2, 20, 8, 10); // 太虚殿，门在 (36,9)
  house(g, 52, 6, 12, 7, 5); // 藏经阁，门在 (57,12)
  house(g, 54, 17, 12, 7, 5); // 丹房，门在 (59,23)
  house(g, 54, 26, 12, 5, 5); // 任务堂，门在 (59,30)
  house(g, 6, 4, 12, 6, 5); // 弟子居所，门在 (11,9)
  house(g, 6, 13, 12, 6, 5); // 膳堂，门在 (11,18)
  house(g, 6, 32, 10, 7, 4); // 钟楼，门在 (10,38)
  house(g, 54, 32, 12, 6, 5); // 客舍，门在 (59,37)
  house(g, 18, 31, 10, 5, 4); // 炼丹堂，门在 (22,35)
  house(g, 28, 31, 6, 5, 3); // 阵法阁，门在 (31,35)，不占中央山道
  house(g, 44, 31, 10, 5, 4); // 炼器堂，门在 (48,35)

  // 药圃与左右连廊
  g.rect(10, 23, 10, 6, 'f'); // 药圃 x10..19, y23..28
  g.rect(9, 22, 12, 1, 'x');
  g.rect(9, 29, 12, 1, 'x');
  g.rect(19, 10, 7, 2, '='); // 广场 → 弟子居所
  g.rect(18, 16, 8, 2, '='); // 广场 → 膳堂
  g.rect(46, 12, 11, 2, '='); // 广场 → 藏经阁
  g.rect(52, 24, 7, 2, '='); // 演武场 → 丹房/任务堂
  g.rect(52, 31, 10, 1, '='); // 任务堂门前小径
  g.rect(8, 39, 6, 2, '='); // 钟楼前小径
  g.rect(18, 36, 20, 1, '='); // 炼丹堂、阵法阁门前小径，接山道
  g.rect(38, 36, 14, 1, '='); // 炼器堂门前小径，接山道

  // 西北后山渡劫台：偏僻高地，仅一条石径连通药圃西侧（x3..8, y21..26）
  g.rect(3, 21, 6, 6, 's'); // 渡劫台石台
  g.rect(8, 26, 2, 1, '='); // 连接药圃的小径
  g.rect(2, 20, 8, 1, 'x'); // 北侧护栏
  g.rect(2, 20, 1, 8, 'x'); // 西侧护栏

  // 树影与花丛
  for (const [x, y] of [
    [19, 2], [50, 2], [68, 5], [69, 15], [68, 25], [69, 40],
    [50, 42], [20, 42], [2, 12], [2, 30], [3, 39], [17, 11],
    [48, 5], [50, 15], [48, 17], [66, 20], [67, 29], [2, 20],
    [11, 21], [11, 29], [7, 19],
  ]) {
    if (g.get(x, y) === '.') g.set(x, y, 'T');
  }
  for (const [x, y] of [[22, 13], [24, 16], [48, 10], [47, 18], [16, 31], [52, 28], [21, 33], [45, 33]]) {
    if (g.get(x, y) === '.') g.set(x, y, ',');
  }
  for (const [x, y] of [[28, 37], [38, 36], [25, 16], [46, 16], [19, 12], [52, 15], [17, 33], [52, 33]]) {
    if (g.get(x, y) === '.') g.set(x, y, 'L');
  }

  return {
    id: 'sect',
    w: 72,
    h: 44,
    grid: g,
    spawn: { x: 35.5, y: 40.5 },
    cushion: { x: 12, y: 27 },
    portals: [
      {
        x: 34 * TILE,
        y: 42 * TILE,
        w: 64,
        h: 16,
        target: 'village',
        spawn: { x: 19.5, y: 21.5 },
        label: '青云村',
      },
    ],
    barriers: [
      {
        x: 34,
        y: 38,
        w: 4,
        h: 1,
        flag: 'sect_open',
        msg: '山门紧闭。守门弟子正看着你。',
      },
    ],
    decor: [
      { type: 'gate', x: 34, y: 38, hideFlag: 'sect_open' },
      { type: 'lion', x: 29, y: 10 },
      { type: 'lion', x: 43, y: 10 },
      { type: 'torch', x: 33, y: 10 },
      { type: 'torch', x: 38, y: 10 },
      { type: 'banner', x: 31, y: 37 },
      { type: 'banner', x: 40, y: 37 },
      { type: 'dummy', x: 24, y: 23 },
      { type: 'dummy', x: 47, y: 23 },
      { type: 'rack', x: 22, y: 21 },
      { type: 'rack', x: 49, y: 21 },
      { type: 'sign', x: 37, y: 39, interact: { title: '山门告示', text: '太虚剑宗：外门试炼以剑傀为对手，胜者入外门。\n山门之内，禁私斗。\n——太虚剑宗·外门执事' } },
      { type: 'well', x: 47, y: 14 },
      { type: 'table', x: 11, y: 19 },
      { type: 'table', x: 52, y: 30 },
      { type: 'sign', x: 59, y: 31, interact: { title: '任务堂悬赏榜', script: 'sect_board' } },
      { type: 'sign', x: 22, y: 36, interact: { title: '炼丹堂', script: 'alchemy_hall' } },
      { type: 'sign', x: 29, y: 36, interact: { title: '阵法阁', script: 'formation_hall' } },
      { type: 'sign', x: 48, y: 36, interact: { title: '炼器堂', script: 'forge_hall' } },
      { type: 'herb', x: 13, y: 25 },
      { type: 'herb', x: 16, y: 27 },
      { type: 'cushion', x: 12, y: 27 },
      { type: 'shrine', x: 47, y: 8, interact: { title: '祖师祠', text: '祠中供着历代执剑者的牌位，最旧的一块已看不清名姓。' } },
      { type: 'altar', x: 5, y: 23, interact: { title: '渡劫台', script: 'tribulation_altar' } },
      { type: 'lamp', x: 30, y: 34, story: { id: 'sect_m90', title: '守夜灯', quests: ['M90'], stage: 90 }, interact: { title: '守夜灯', text: '山风穿过灯罩，守夜人的影子始终朝着山外。\n\n剧情挂点：M90' } },
      { type: 'table', x: 10, y: 26, story: { id: 'sect_m91', title: '药圃棋桌', quests: ['M91'], stage: 91 }, interact: { title: '药圃棋桌', text: '棋盘上黑白两子相抵，落子者似乎已离开多年。\n\n剧情挂点：M91' } },
      { type: 'rack', x: 51, y: 9, story: { id: 'sect_m92', title: '甲字旧牌架', quests: ['M92'], stage: 92 }, interact: { title: '甲字旧牌架', text: '空架上仍留着一枚腰牌压出的印痕。\n\n剧情挂点：M92' } },
      { type: 'dummy', x: 46, y: 26, story: { id: 'sect_m93', title: '木剑阵', quests: ['M93'], stage: 93 }, interact: { title: '木剑阵', text: '木剑按方位列阵，剑锋都指向场心。\n\n剧情挂点：M93' } },
      { type: 'lamp', x: 28, y: 15, story: { id: 'sect_m100', title: '放灯夜灯架', quests: ['M100'], stage: 100 }, interact: { title: '放灯夜灯架', text: '灯架空着，却仍能听见河灯落水的轻响。\n\n剧情挂点：M100' } },
      { type: 'table', x: 44, y: 11, story: { id: 'sect_m101', title: '蓝启册页', quests: ['M101'], stage: 101 }, interact: { title: '蓝启册页', text: '册页边角写满小字，墨色比正文更新。\n\n剧情挂点：M101' } },
      { type: 'rack', x: 30, y: 11, story: { id: 'sect_m102', title: '掌门匣', quests: ['M102'], stage: 102 }, interact: { title: '掌门匣', text: '匣中没有剑谱，只有一枚断裂的宗门印。\n\n剧情挂点：M102' } },
      { type: 'dummy', x: 48, y: 22, story: { id: 'sect_m103', title: '群弟子课阵', quests: ['M103'], stage: 103 }, interact: { title: '群弟子课阵', text: '木桩围成课阵，每一处站位都对应一堂旧课。\n\n剧情挂点：M103' } },
    ],
    landmarks: [
      { x: 30, y: 34, title: '守夜灯', quests: ['M90'] },
      { x: 10, y: 26, title: '药圃棋桌', quests: ['M91'] },
      { x: 51, y: 9, title: '甲字旧牌架', quests: ['M92'] },
      { x: 46, y: 26, title: '木剑阵', quests: ['M93'] },
      { x: 28, y: 15, title: '放灯夜灯架', quests: ['M100'] },
      { x: 44, y: 11, title: '蓝启册页', quests: ['M101'] },
      { x: 30, y: 11, title: '掌门匣', quests: ['M102'] },
      { x: 48, y: 22, title: '群弟子课阵', quests: ['M103'] },
      { x: 36, y: 10, title: '太虚殿', quests: [] },
      { x: 57, y: 13, title: '藏经阁', quests: [] },
      { x: 59, y: 24, title: '丹房', quests: [] },
      { x: 59, y: 31, title: '任务堂', quests: [] },
      { x: 11, y: 10, title: '弟子居所', quests: [] },
      { x: 11, y: 19, title: '膳堂', quests: [] },
      { x: 10, y: 39, title: '钟楼', quests: [] },
      { x: 59, y: 38, title: '客舍', quests: [] },
      { x: 22, y: 36, title: '炼丹堂', quests: [] },
      { x: 31, y: 36, title: '阵法阁', quests: [] },
      { x: 48, y: 36, title: '炼器堂', quests: [] },
      { x: 52, y: 38, title: '宗门大比', quests: [] },
    ],
    ambient: 'petals',
    lights: [
      { x: 11.5, y: 9.5, r: 40, color: '#e0a35a' },
      { x: 11.5, y: 18.5, r: 40, color: '#e0a35a' },
      { x: 57.5, y: 12.5, r: 40, color: '#e0a35a' },
      { x: 59.5, y: 23.5, r: 40, color: '#e0a35a' },
      { x: 10.5, y: 38.5, r: 36, color: '#e0a35a' },
      { x: 59.5, y: 37.5, r: 36, color: '#e0a35a' },
      { x: 22.5, y: 35.5, r: 38, color: '#d98a4a' },
      { x: 31.5, y: 35.5, r: 36, color: '#8fc8e8' },
      { x: 48.5, y: 35.5, r: 38, color: '#d98a4a' },
      { x: 31.5, y: 36.5, r: 34, color: '#e0a35a' },
      { x: 38.5, y: 36.5, r: 34, color: '#e0a35a' },
    ],
  };
}
