import { EPILOGUE_STAGE, LATE_STAGES } from './mainline.js';
import { SPLIT_MAP_LABELS } from './mainline_splits.js';
import { EXTRA_ITEMS, EXTRA_SKILLS } from './progression.js';
import { GEMS, FORGE_MATERIALS } from './tier_content.js';
import { ITEM_TIERS } from './tier_content.js';
import { HERO_SKILLS, HERO_BOOKS } from './heroes.js';

export { FORMATIONS, PROFESSIONS, RECIPES, WEAPONS, WEAPON_QUALITIES, AUCTION_STOCK } from './progression.js';

export const TILE = 16;

export const MAP_LABELS = {
  village: '青云村',
  valley: '竹溪谷',
  sect: '太虚山门',
  beast_forest: '妖兽森林',
  cave: '后山古洞',
  tomb: '剑冢·外冢',
  midtomb: '剑冢·中冢',
  innertomb: '剑冢·内冢',
  linjiang: '临江城',
  stele_forest: '断碑林',
  lake: '云泽湖',
  pass: '落雁关',
  capital: '皇城',
  swordpool: '剑池秘境',
  nanjiang: '南疆十万大山',
  beimo: '北漠须弥道场',
  zhongzhou: '中州天骄城',
  eastsea: '东海归墟',
  diling: '荒古帝陵',
  lingbo: '灵泊古镇',
  yao_he: '妖河谷',
  zhenyao: '镇妖关',
  guifeng: '鬼烽原',
  jiuding: '九州会盟台',
  ladder: '天梯帝路',
  diling_village: '帝陵役夫村',
  lingbo_market: '灵泊灯市',
  lingbo_yamen: '灵泊旧城官署',
  yao_upstream: '妖河上游水寨',
  yao_memory: '妖市记忆坊',
  refugee_camp: '关外难民营',
  joint_court: '九州共审庭',
  bone_market: '鬼烽骨市',
  thunder_platform: '天梯雷云台',
  river_ferry: '天梯界河彼岸',
  ...SPLIT_MAP_LABELS,
};

// 十大境 × 每境九重（共 90 级）：基础属性沿用各大境门槛设计，逐重成长。
// need 为该大境首重突破所需修为——纯修为驱动下按「刷怪收入」锚定（每重约 5~10 杀同档怪物），
// 主线任务不提供修为，玩家必须通过战斗积累修为逐重突破。
const REALM_MAJORS = [
  { name: '炼气', hp: 45, qi: 30, atk: 8, def: 2, need: 8 },
  { name: '筑基', hp: 150, qi: 110, atk: 32, def: 18, need: 260 },
  { name: '金丹', hp: 280, qi: 200, atk: 60, def: 36, need: 600 },
  { name: '元婴', hp: 580, qi: 420, atk: 112, def: 66, need: 1500 },
  { name: '化神', hp: 1120, qi: 800, atk: 200, def: 115, need: 2900 },
  { name: '炼虚', hp: 2200, qi: 1500, atk: 340, def: 198, need: 3800 },
  { name: '合体', hp: 2800, qi: 1850, atk: 405, def: 235, need: 4700 },
  { name: '大乘', hp: 3500, qi: 2300, atk: 480, def: 280, need: 5600 },
  { name: '准帝', hp: 4500, qi: 2900, atk: 570, def: 330, need: 6400 },
  { name: '大帝', hp: 6000, qi: 3800, atk: 680, def: 390, need: 6800 },
];
const REALM_SUBS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const REALM_STAT_GROWTH = 1.08; // 每重属性成长
const REALM_NEED_GROWTH = 1.08; // 每重突破所需修为成长
const KILLS_PER_LEVEL = 8; // 怪物经验锚点：同等级怪物约 8 杀支撑一重突破（地狱难度剧情战可至大帝段，中等/简单需刷怪补足）
// 大境界突破需求曲线：炼气、筑基前期需要更多积累，避免太容易升级；
// 金丹起需求与刷怪收入同步——修为全部来自战斗，刷怪是唯一的修炼途径
const REALM_NEED_CURVE = [2, 1.2, 1.1, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0];

export const REALMS = (() => {
  const list = [];
  let prevTop = null;
  let prevNeedBase = null;
  REALM_MAJORS.forEach((major, majorIndex) => {
    // 保证大境界不回退：基础值至少比上一大境界九重略高
    const base = {
      hp: prevTop ? Math.max(major.hp, Math.round(prevTop.hp * 1.04)) : major.hp,
      qi: prevTop ? Math.max(major.qi, Math.round(prevTop.qi * 1.04)) : major.qi,
      atk: prevTop ? Math.max(major.atk, Math.round(prevTop.atk * 1.04)) : major.atk,
      def: prevTop ? Math.max(major.def, Math.round(prevTop.def * 1.04)) : major.def,
    };
    // 突破修为按大境基础值温和递推（×1.12 保底递增）；允许新大境首重需求
    // 较上一大境九重回落——需求锚定各篇章收入，而非全程单调复利
    const needBase = prevNeedBase !== null
      ? Math.max(major.need, Math.round(prevNeedBase * 1.12))
      : major.need;
    prevNeedBase = needBase;
    let prevNeedShow = 0; // 同一大境内保证需求逐重严格递增
    for (let r = 0; r < 9; r += 1) {
      const needScale = REALM_NEED_CURVE[majorIndex] || 1;
      const rawNeed = needBase * Math.pow(REALM_NEED_GROWTH, r);
      const need = Math.max(Math.round(rawNeed * needScale), Math.ceil(prevNeedShow * 1.02));
      const entry = { name: `${major.name}${REALM_SUBS[r]}重`, need };
      for (const key of ['hp', 'qi', 'atk', 'def']) entry[key] = Math.round(base[key] * Math.pow(REALM_STAT_GROWTH, r));
      list.push(entry);
      prevTop = entry;
      prevNeedShow = need;
    }
  });
  return list;
})();

// 旧版 26 级境界索引 → 新版 90 级（每大境九重）索引映射，用于怪物时代与旧存档迁移
// 旧：炼气0-8 筑基9-11 金丹12-14 元婴15-17 化神18-20 炼虚21 合体22 大乘23 准帝24 大帝25
export const REALM_REMAP = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 54, 63, 72, 81];

const GEM_ITEMS = Object.fromEntries(Object.entries(GEMS).map(([id, gem]) => [id, {
  name: gem.name,
  kind: '材料',
  color: gem.color,
  desc: gem.desc,
  price: gem.price,
}]));

const FORGE_ITEM_DEFS = Object.fromEntries(Object.entries(FORGE_MATERIALS).map(([id, material]) => [id, {
  name: material.name,
  kind: '材料',
  color: material.color,
  desc: material.desc,
  price: material.price,
  tier: material.tier,
}]).filter(([id]) => id !== 'xuantie'));

export const ITEMS = {
  ...HERO_BOOKS,
  ...GEM_ITEMS,
  ...FORGE_ITEM_DEFS,
  ...EXTRA_ITEMS,
  huiqi_dan: {
    name: '回气丹',
    kind: '丹药',
    color: '#6fb8e8',
    desc: '以灵草炼成的丹药，恢复 30 点灵力。',
    use: { qi: 30 },
    price: 30,
    usable: true,
  },
  jinkuang_yao: {
    name: '金疮药',
    kind: '丹药',
    color: '#e07060',
    desc: '山野常见的伤药，恢复 40 点气血。',
    use: { hp: 40 },
    price: 25,
    usable: true,
  },
  peiyuan_dan: {
    name: '培元丹',
    kind: '丹药',
    color: '#e07060',
    desc: '以妖丹为引炼成的上品伤药，恢复 80 点气血。',
    use: { hp: 80 },
    price: 60,
    usable: true,
  },
  ningshen_dan: {
    name: '凝神丹',
    kind: '丹药',
    color: '#6fb8e8',
    desc: '服之心神澄明，灵力奔涌，恢复 60 点灵力。',
    use: { qi: 60 },
    price: 55,
    usable: true,
  },
  dahuan_dan: {
    name: '大还丹',
    kind: '丹药',
    color: '#b07ae0',
    desc: '丹房秘传，气血灵力俱补。恢复 150 点气血、80 点灵力。',
    use: { hp: 150, qi: 80 },
    price: 150,
    usable: true,
  },
  lingcao: {
    name: '凝露灵草',
    kind: '材料',
    color: '#8fd68a',
    desc: '竹溪谷特产，叶尖凝着灵气露珠，可入药。',
    price: 20,
  },
  yaodan: {
    name: '妖丹',
    kind: '材料',
    color: '#d8b06a',
    desc: '妖物内丹，蕴含精纯妖力，铁匠或许用得上。',
    price: 35,
  },
  lingshi: {
    name: '灵石',
    kind: '货币',
    color: '#9fd8e8',
    desc: '修仙界通行的货币，蕴有微弱灵气。',
  },
  taixu_yupai: {
    name: '太虚玉牌',
    kind: '信物',
    color: '#a8e0c8',
    desc: '苏清月所赠的玉牌，温润生凉，可作拜山凭证。',
    quest: true,
  },
  zhiyuan: {
    name: '纸鸢',
    kind: '任务',
    color: '#e8a86a',
    desc: '阿宝落在竹溪谷的纸鸢，竹骨上画着一只歪歪扭扭的燕子。',
    quest: true,
  },
  gujing: {
    name: '故人遗镜',
    kind: '任务',
    color: '#a98bc4',
    desc: '无名剑客留在忆镜铺的遗镜。镜面蒙雾，隐约能照见一个背剑的少年。',
    quest: true,
  },
  tongxin_lock: {
    name: '同心锁',
    kind: '信物',
    color: '#d987aa',
    desc: '狐妖阿绯所赠的一对古铜锁。须与道侣各执一枚，同心者伤力倍增。一生只能缔结一次，解缘后古锁永远失效。',
  },
  xuantie: {
    name: '玄铁',
    kind: '材料',
    color: '#9aa4b8',
    desc: '沉甸甸的黑色铁块，是重铸兵刃的上好材料。',
    price: 60,
  },
  miji_danhuo_jue: {
    name: '《丹火诀》秘笈',
    kind: '秘笈',
    color: '#d8a8e8',
    desc: '记载丹火凝锋之法的秘笈。自行参悟丹火诀时必备，可从丹师处求取，或于任务中获得。',
    price: 300,
  },
  miji_qingmu_huan: {
    name: '《青木还春》秘笈',
    kind: '秘笈',
    color: '#a8e0c8',
    desc: '记载草木还春疗伤之法的秘笈。自行参悟青木还春时必备。',
    price: 300,
  },
  miji_liuyun_shen: {
    name: '《流云身》秘笈',
    kind: '秘笈',
    color: '#a8c8e8',
    desc: '记载轻身步法的秘笈。自行参悟流云身时必备。',
    price: 300,
  },
  miji_zhenwei: {
    name: '《阵威》秘笈',
    kind: '秘笈',
    color: '#b8c8f0',
    desc: '记载阵随心动的秘笈。自行参悟阵威时必备。',
    price: 300,
  },
  miji_zhu_ji_ming: {
    name: '《铸命铭》秘笈',
    kind: '秘笈',
    color: '#e0c8a8',
    desc: '记载人兵共鸣的秘笈。自行参悟铸命铭时必备。',
    price: 300,
  },
  miji_liehuo_lianhuan: {
    name: '《烈火连环》秘笈',
    kind: '秘笈',
    color: '#e8b090',
    desc: '记载连环剑火的秘笈。自行参悟烈火连环时必备。',
    price: 300,
  },
  miji_zhanlei_yi: {
    name: '《斩雷一式》秘笈',
    kind: '秘笈',
    color: '#c8d8ff',
    desc: '记载雷光破空的秘笈。自行参悟斩雷一式时必备。',
    price: 300,
  },
  miji_taiyi_jian: {
    name: '《太乙归元剑》秘笈',
    kind: '秘笈',
    color: '#ffe0dc',
    desc: '记载太乙剑阵归一的残卷，极为罕见。自行参悟太乙归元剑时必备。隐藏任务中更易寻得。',
    price: 300,
  },
  jiu_yaopai: {
    name: '旧腰牌',
    kind: '信物',
    color: '#c9a86a',
    desc: '外门甲字七号的旧腰牌，边缘磨得发亮。牌上刻着「陆青」。',
    quest: true,
  },
  dengsui_canpian: {
    name: '灯穗残片',
    kind: '信物',
    color: '#7fd0c0',
    desc: '从青色古灯上扯下的一截灯穗，触手冰凉，隐隐有余温。',
    quest: true,
  },
  lu_qing_sword: {
    name: '陆青旧剑',
    kind: '任务',
    color: '#a8b8c8',
    desc: '剑冢深处拾得的旧剑，剑柄缠着褪色的红绳。三十年前的制式。',
    quest: true,
  },
  lin_che_sword: {
    name: '林澈断剑',
    kind: '任务',
    color: '#d8b06a',
    desc: '一柄从剑尖处断裂的剑，断口平滑，像是替人挡下过致命一击。',
    quest: true,
  },
  qingyi_letter: {
    name: '未寄出的家书',
    kind: '任务',
    color: '#e8e0d0',
    desc: '信封上写着「清月亲启」，墨迹被水汽洇开了一角。',
    quest: true,
  },
  shanmen_ling: {
    name: '山门令',
    kind: '信物',
    color: '#c9a86a',
    desc: '太虚剑宗宗主亲赐的令牌，持此令可行走东域。',
    quest: true,
  },
  pingan_jie: {
    name: '平安结',
    kind: '信物',
    color: '#d97f86',
    desc: '苏清月临行前所赠的红色平安结。若见到她失踪的姐姐，请把它交给对方。',
    quest: true,
  },
  canji_tuopian: {
    name: '残记拓片',
    kind: '线索',
    color: '#b8c8e8',
    desc: '从不同地域搜集到的剑修失踪案线索，边缘都印着同一个幽冥剑宗徽记。',
    quest: true,
  },
  zhuji_canpage: {
    name: '筑基功法残页',
    kind: '功法',
    color: '#b8c8e8',
    desc: '玄阳真人赐下的筑基残页，边缘有被剑气灼过的痕迹。',
    quest: true,
  },
  di_lu_yin: { name: '帝路印记', kind: '信物', color: '#d8b06a', desc: '完成一段帝路后留下的剑形印记。', quest: true },
  wolf_pact: { name: '狼群盟约', kind: '信物', color: '#9fb78a', desc: '落雁关狼群认可的旧约，边城可凭此平安通行。', quest: true },
  zhenxie_ya_pai: { name: '镇邪司腰牌', kind: '信物', color: '#8fb8c8', desc: '皇城论剑大会魁首所得，可调阅镇邪司密档。', quest: true },
  ran_deng_ming: { name: '燃灯者铭', kind: '称号', color: '#e0a35a', desc: '焚尽万魂剑阵后获得的称号，灯主一脉不会遗忘。', quest: true },
  minghong_sword: { name: '鸣鸿古剑', kind: '兵器', color: '#b8c8e8', desc: '自封剑鞘万年的古剑，剑鸣像在询问持剑人的名字。', quest: true },
  bai_jie: { name: '百解蛊术', kind: '功法', color: '#9fd68a', desc: '巫祭一族所授蛊术，可化解多数南疆蛊毒。', quest: true },
  pingan_jie_complete: { name: '完整平安结', kind: '信物', color: '#d97f86', desc: '苏清漪最后的记忆已归入结中，红线重新连成一线。', quest: true },
  tianjiao_ling: { name: '天骄令', kind: '信物', color: '#e8cf9a', desc: '中州天骄榜认可的身份，可自由参与各域论道。', quest: true },
  guixu_hai_tu: { name: '归墟海图', kind: '图谱', color: '#7fc8d8', desc: '妖王赠予的归墟航路，潮汐与雾眼皆标于图上。', quest: true },
  deng_xin: { name: '残灯芯', kind: '材料', color: '#7fc8bc', desc: '母灯中取出的一截灯芯，仍记得三千盏灯的名字。', quest: true },
  bai_zi_tuo_pian: { name: '败字拓片', kind: '线索', color: '#b8c8e8', desc: '帝陵九念关中留下的拓片，记载历代问剑者的失败。', quest: true },
  di_lu_tu: { name: '帝路图', kind: '图谱', color: '#d8b06a', desc: '六封无落款家书拼成的帝路图，终点指向天梯。', quest: true },
  di_you_key: { name: '长明灯芯', kind: '信物', color: '#e8cf9a', desc: 'M184 点亮的普通灯芯，见证九州共约与最终通关。', quest: true },
  zhaoning_deng: { name: '昭宁旧灯', kind: '信物', color: '#f0d8a8', desc: '从宫墙西角取出的旧灯，灯罩上刻着一个「霜」字。灯芯早已冷透，掌心贴上去却有一点余温。', quest: true },
};

for (const [id, meta] of Object.entries(ITEM_TIERS)) {
  if (ITEMS[id]) Object.assign(ITEMS[id], meta);
}

export const SKILLS = {
  ...HERO_SKILLS,
  ...EXTRA_SKILLS,
  jianshu: {
    name: '基础剑术',
    cost: 0,
    power: 1,
    type: 'attack',
    aoe: 'single',
    desc: '太虚剑宗入门剑术，朴实无华，胜在稳当。',
  },
  liuyun_jianfa: {
    name: '流云剑法',
    cost: 8,
    power: 1.75,
    type: 'attack',
    aoe: 'sector', arc: 110, range: 96,
    desc: '剑走轻灵，如流云拂月。造成约 1.75 倍伤害。',
  },
  qingmu_jue: {
    name: '青木诀',
    cost: 10,
    heal: 36,
    aoe: 'single',
    type: 'heal',
    desc: '引草木生机入体，恢复 36 点气血。',
  },
  taixu_jianyi: {
    name: '太虚剑意',
    cost: 20,
    power: 2.9,
    pierce: 0.6,
    type: 'attack',
    aoe: 'line', range: 132, width: 28,
    desc: '剑意无形，直断心念。造成约 2.9 倍伤害，并无视六成防御。',
  },
  poyun_shi: {
    name: '破云式',
    cost: 12,
    power: 2.2,
    type: 'attack',
    aoe: 'sector', arc: 90, range: 100,
    desc: '剑势如破云见日，一往无前。造成约 2.2 倍伤害。',
  },
  tingjian: {
    name: '听剑',
    cost: 0,
    type: 'passive',
    desc: '剑灵所授的守御心得。战斗中受到的伤害降低约一成。',
  },
  beidi_jiange: {
    name: '北地剑歌',
    cost: 14,
    power: 2.35,
    pierce: 0.25,
    type: 'attack',
    aoe: 'sector', arc: 120, range: 104,
    desc: '戍关剑师所授剑歌，剑势绵长，并削弱部分防御。',
  },
  taixu_guiyi: {
    name: '太虚归一',
    cost: 28,
    power: 3.8,
    pierce: 0.75,
    type: 'attack',
    aoe: 'circle', range: 96,
    desc: '万剑归心，灯焰俱寂。极高伤害并无视多数防御。',
  },
  mingjin_jianyin: {
    name: '鸣金剑音',
    cost: 18,
    power: 2.8,
    pierce: 0.4,
    type: 'attack',
    aoe: 'circle', range: 92,
    desc: '鸣鸿剑鸣直入剑心，造成重创并穿破护体剑意。',
  },
  huimian_liaoyuan: {
    name: '回望·燎原',
    cost: 32,
    power: 4.2,
    pierce: 0.7,
    type: 'attack',
    aoe: 'circle', range: 112,
    desc: '三千灯化作燎原剑火，焚尽灯阵。',
  },
  zhen_taixu_jianyi: {
    name: '真太虚剑意',
    cost: 24,
    power: 3.5,
    pierce: 0.85,
    type: 'attack',
    aoe: 'line', range: 152, width: 34,
    desc: '见得本心后的太虚剑意，近乎无物不斩。',
  },
  yin_lei_jue: {
    name: '引雷诀',
    cost: 26,
    power: 3.6,
    pierce: 0.55,
    type: 'attack',
    aoe: 'circle', range: 100,
    desc: '引天雷入剑，专破凶蛮剑势。',
  },
  huiwang: {
    name: '回望',
    cost: 0,
    type: 'passive',
    desc: '记得故人与旧物，战斗中受到的伤害降低一成半。',
  },
  taixu_guiyi_quanjing: {
    name: '太虚·归一全境',
    cost: 45,
    power: 5.2,
    pierce: 0.9,
    type: 'attack',
    aoe: 'circle', range: 132,
    desc: '帝路证道之剑，万千剑意归一，斩尽心中妄念。',
  },
};

export const MONSTERS = {
  zhuyiao: {
    name: '竹妖',
    sprite: 'zhuyiao',
    tier: 1,
    era: 0,
    hp: 48,
    atk: 9,
    def: 2,
    exp: 4,
    lingshi: [2, 6],
    drops: [
      { id: 'lingcao', chance: 0.65 },
      { id: 'yaodan', chance: 0.08 },
    ],
    moves: ['藤鞭横扫', '竹刺突袭'],
    intro: '竹叶无风自动，一截青竹缓缓拧成了人形。',
  },
  shanxiao: {
    name: '山魈',
    sprite: 'shanxiao',
    tier: 1,
    era: 1,
    hp: 82,
    atk: 13,
    def: 4,
    exp: 5,
    lingshi: [5, 12],
    drops: [{ id: 'yaodan', chance: 0.6 }],
    moves: ['裂石重拳', '戾啸'],
    intro: '岩后窜出一道赤褐色的影子，獠牙上还挂着草屑。',
  },
  jiankui: {
    name: '剑傀',
    sprite: 'jiankui',
    tier: 2,
    era: 2,
    hp: 125,
    atk: 15,
    def: 7,
    exp: 6,
    lingshi: [20, 30],
    drops: [{ id: 'xuantie', chance: 1 }],
    moves: ['铁剑横扫', '剑气冲撞'],
    intro: '演武场中央的木人忽然裂开，一具锈甲剑傀提剑而立。',
  },
  youyao: {
    name: '鼬妖',
    sprite: 'youyao',
    tier: 1,
    era: 2,
    hp: 42,
    atk: 9,
    def: 2,
    exp: 5,
    lingshi: [2, 5],
    drops: [],
    moves: ['窜咬', '甩尾'],
    intro: '药圃的篱笆被撞开一个缺口，几条细长的影子窜了进来。',
  },
  youhun_denglong: {
    name: '幽魂灯笼',
    sprite: 'youhun_denglong',
    tier: 2,
    era: 4,
    hp: 72,
    atk: 13,
    def: 4,
    exp: 6,
    lingshi: [4, 10],
    drops: [],
    moves: ['鬼火', '引魂'],
    intro: '一盏青色灯笼无风自动，焰心里浮出半张脸。',
  },
  jianling: {
    name: '剑灵',
    sprite: 'jianling',
    tier: 2,
    era: 7,
    hp: 260,
    atk: 22,
    def: 14,
    exp: 7,
    lingshi: [8, 18],
    drops: [],
    moves: ['剑气纵横', '残影三叠'],
    intro: '一道半透明的剑影自剑林中站起，无声地举剑指向你。',
  },
  hunshi: {
    name: '魂灯侍者',
    sprite: 'hunshi',
    tier: 2,
    era: 9,
    hp: 320,
    atk: 30,
    def: 18,
    exp: 130,
    lingshi: [10, 25],
    drops: [],
    moves: ['灯焰噬魂', '锁魂链'],
    intro: '夜色里走出一个提灯人，青焰映着他的半张铜面。',
  },
  shenmo: {
    name: '沈墨（切磋）',
    sprite: 'shenmo',
    era: 8,
    hp: 200,
    atk: 16,
    def: 7,
    exp: 0,
    lingshi: [0, 0],
    drops: [],
    moves: ['流云三式', '试招'],
    intro: '沈墨以剑鞘代剑，笑吟吟地摆开了架势。',
    spar: true,
  },
  jianpo: {
    name: '剑魄',
    sprite: 'jianpo',
    tier: 3,
    era: 10,
    hp: 1600,
    atk: 34,
    def: 28,
    exp: 240,
    lingshi: [100, 150],
    drops: [],
    moves: ['太虚剑鸣', '万剑归心', '夺心'],
    intro: '冢中万剑齐鸣。一道没有形体的剑意悬在半空，剑尖朝你缓缓压下。',
    boss: true,
  },
  human_guard: {
    name: '边城守军', sprite: 'human_guard', human: true, tier: 3, era: 11, hp: 1100, atk: 34, def: 48, exp: 95,
    lingshi: [18, 32], drops: [{ id: 'jinkuang_yao', chance: 0.25 }], moves: ['盾墙压进', '军阵斩'],
    intro: '一名披甲守军横剑拦住去路，目光冷静而戒备。',
  },
  human_swordsman: {
    name: '黑袍剑修', sprite: 'human_swordsman', human: true, tier: 3, era: 11, hp: 900, atk: 38, def: 36, exp: 110,
    lingshi: [20, 38], drops: [{ id: 'huiqi_dan', chance: 0.2 }], moves: ['断水一剑', '三叠剑影'],
    intro: '黑袍剑修按剑而立，剑穗上系着一枚幽冥徽记。',
  },
  human_monk: {
    name: '须弥武僧', sprite: 'human_monk', human: true, tier: 3, era: 12, hp: 1000, atk: 42, def: 44, exp: 120,
    lingshi: [22, 40], drops: [{ id: 'jinkuang_yao', chance: 0.3 }], moves: ['伏魔杖', '金刚撞'],
    intro: '武僧低眉宣号，禅杖却带着破风之声横扫而来。',
  },
  human_assassin: {
    name: '牧魂人', sprite: 'human_assassin', human: true, tier: 3, era: 11, hp: 800, atk: 42, def: 28, exp: 125,
    lingshi: [24, 45], drops: [{ id: 'ningshen_dan', chance: 0.25 }], moves: ['锁魂刺', '灯下断喉'],
    intro: '提灯人从阴影里走出，灯火照出半张青铜面具。',
  },
  wolf: {
    name: '妖狼', sprite: 'wolf', tier: 3, era: 11, hp: 600, atk: 32, def: 24, exp: 85,
    lingshi: [12, 26], drops: [{ id: 'yaodan', chance: 0.35 }], moves: ['裂喉', '狼群围猎'],
    intro: '荒原风声一紧，数双绿眼从尘土后亮起。',
  },
  wolf_lord: {
    name: '狼主', sprite: 'wolf_lord', tier: 4, era: 11, hp: 1800, atk: 72, def: 40, exp: 240,
    lingshi: [70, 110], drops: [{ id: 'peiyuan_dan', chance: 1 }], moves: ['啼血', '万狼啸月'],
    intro: '高大狼王踏碎骸骨，额间一道旧伤在灯下泛红。', boss: true,
  },
  bronze_swordsman: {
    name: '青铜面剑客', sprite: 'bronze_swordsman', human: true, tier: 4, era: 12, hp: 3200, atk: 46, def: 56, exp: 320,
    lingshi: [90, 140], drops: [{ id: 'dahuan_dan', chance: 1 }], moves: ['偏锋太虚', '万魂归剑'],
    intro: '半张青铜面遮住灯九幽的真容，剑路与你同源，却更冷。', boss: true,
  },
  // —— 各地图新增生态：属性沿用 monsterStats 的地图档位缩放 ——
  bamboo_snake: {
    name: '青竹蛇妖', sprite: 'bamboo_snake', tier: 1, era: 0, hp: 46, atk: 10, def: 2, exp: 5,
    lingshi: [3, 8], drops: [{ id: 'yaodan', chance: 0.22 }, { id: 'lingcao', chance: 0.2 }],
    moves: ['毒牙突袭', '盘绞'], intro: '竹叶间响起细碎的摩擦声，一条通体青绿的小蛇昂起头，瞳仁冷得像两点寒星。',
  },
  wild_boar: {
    name: '铁鬃野猪', sprite: 'wild_boar', tier: 1, era: 1, hp: 112, atk: 12, def: 6, exp: 6,
    lingshi: [4, 10], drops: [{ id: 'yaodan', chance: 0.3 }],
    moves: ['獠牙冲撞', '铁鬃横扫'], intro: '灌木丛被猛地撞开，铁鬃野猪刨着泥土，背上的硬毛如同一排短刃。',
  },
  blade_bandit: {
    name: '拦路刀客', sprite: 'blade_bandit', human: true, tier: 3, era: 11, hp: 860, atk: 42, def: 32, exp: 115,
    lingshi: [22, 42], drops: [{ id: 'huiqi_dan', chance: 0.22 }, { id: 'xuantie', chance: 0.12 }],
    moves: ['横刀断路', '迎风三斩'], intro: '刀客从道旁老树后转出，刀柄上缠着褪色的红布，目光在行囊与剑锋之间来回游移。',
  },
  bone_archer: {
    name: '枯骨弓手', sprite: 'bone_archer', human: true, tier: 4, era: 14, hp: 760, atk: 52, def: 26, exp: 130,
    lingshi: [20, 38], drops: [{ id: 'xuantie', chance: 0.22 }, { id: 'ningshen_dan', chance: 0.16 }],
    moves: ['骨箭连珠', '暗影射'], intro: '断碑后传来弓弦轻响，一具披着残破甲片的枯骨缓缓站起，箭簇上萦绕着灰白阴气。',
  },
  blood_bat: {
    name: '赤瞳血蝠', sprite: 'blood_bat', tier: 4, era: 12, hp: 560, atk: 47, def: 20, exp: 105,
    lingshi: [16, 30], drops: [{ id: 'yaodan', chance: 0.35 }],
    moves: ['血影扑击', '尖啸扰神'], intro: '成群血蝠从岩洞顶端惊起，赤红色的眼睛在黑暗中连成一片，翅风里带着腥甜气息。',
  },
  poison_toad: {
    name: '碧瘴毒蟾', sprite: 'poison_toad', tier: 4, era: 12, hp: 1250, atk: 39, def: 52, exp: 120,
    lingshi: [20, 36], drops: [{ id: 'yaodan', chance: 0.45 }, { id: 'lingcao', chance: 0.25 }],
    moves: ['毒雾鼓胀', '长舌卷击'], intro: '沼泽里鼓起一串气泡，碧瘴毒蟾伏在腐木上，皮肤疙瘩间不断渗出墨绿色毒液。',
  },
  stone_golem: {
    name: '荒岩石傀', sprite: 'stone_golem', tier: 5, era: 14, hp: 2600, atk: 36, def: 92, exp: 150,
    lingshi: [28, 52], drops: [{ id: 'xuantie', chance: 0.35 }, { id: 'jinkuang_yao', chance: 0.25 }],
    moves: ['重拳震地', '岩甲反震'], intro: '碎石相互摩擦，一尊由古碑与山岩拼成的石傀缓缓转身，每一步都让地面轻轻震动。',
  },
  frost_wolf: {
    name: '霜脊冰狼', sprite: 'frost_wolf', tier: 6, era: 21, hp: 1750, atk: 96, def: 58, exp: 210,
    lingshi: [45, 80], drops: [{ id: 'yaodan', chance: 0.5 }, { id: 'ningshen_dan', chance: 0.2 }],
    moves: ['霜牙裂咬', '冰原围猎'], intro: '风雪中浮出几道淡蓝色轮廓，霜脊冰狼的呼出的白气瞬间凝成细碎冰晶。',
  },
  thunder_roc: {
    name: '紫电雷禽', sprite: 'thunder_roc', tier: 7, era: 19, hp: 3400, atk: 185, def: 108, exp: 300,
    lingshi: [75, 130], drops: [{ id: 'baoshi_dixin', chance: 0.12 }, { id: 'yaodan', chance: 0.55 }],
    moves: ['雷羽散射', '俯冲裂空'], intro: '云层中响起一声尖锐禽鸣，紫电雷禽展开双翼，无数电弧沿着羽毛跳跃。',
    elite: true,
  },
  blood_cultivator: {
    name: '赤血魔修', sprite: 'blood_cultivator', human: true, tier: 7, era: 21, hp: 2300, atk: 172, def: 96, exp: 280,
    lingshi: [70, 125], drops: [{ id: 'dahuan_dan', chance: 0.22 }, { id: 'yaodan', chance: 0.3 }],
    moves: ['血刃断魂', '燃血遁形'], intro: '魔修掌心托着一团不断搏动的血光，脚下的草木以肉眼可见的速度枯萎。',
  },
  abyss_fish: {
    name: '深渊鳞妖', sprite: 'abyss_fish', tier: 6, era: 16, hp: 3900, atk: 104, def: 88, exp: 250,
    lingshi: [60, 110], drops: [{ id: 'yaodan', chance: 0.55 }, { id: 'guiling_dan', chance: 0.2 }],
    moves: ['水刃横斩', '深渊吞噬'], intro: '海面下掠过巨大的阴影，深渊鳞妖掀开浪墙，满口利齿间缠绕着黑色海藻。',
  },
  soul_priest: {
    name: '摄魂祭师', sprite: 'soul_priest', human: true, tier: 7, era: 19, hp: 2900, atk: 176, def: 92, exp: 310,
    lingshi: [85, 145], drops: [{ id: 'ningshen_dan', chance: 0.28 }, { id: 'dahuan_dan', chance: 0.16 }],
    moves: ['魂印侵蚀', '百鬼夜行'], intro: '祭师摇动手中骨铃，四周亡魂随铃声抬头，一条条灰白魂丝朝他掌心汇聚。',
  },
  void_assassin: {
    name: '虚空夜刃', sprite: 'void_assassin', human: true, tier: 8, era: 24, hp: 4300, atk: 315, def: 138, exp: 380,
    lingshi: [120, 210], drops: [{ id: 'baoshi_dixin', chance: 0.16 }, { id: 'dahuan_dan', chance: 0.25 }],
    moves: ['虚空背刺', '暗影连斩'], intro: '空间像水面一样轻轻褶皱，一道笼罩在黑雾中的身影从刀锋般的裂痕后走出。',
  },
  forest_fox: {
    name: '赤尾灵狐', sprite: 'forest_fox', tier: 9, era: 11, hp: 640, atk: 50, def: 25, exp: 125,
    lingshi: [38, 68], drops: [{ id: 'yaodan', chance: 0.5 }],
    moves: ['狐火突袭', '幻影撕咬'], intro: '赤尾灵狐在树影间留下三四个真假难辨的残影，狐火掠过之处，枯叶无声卷曲。',
  },
  saber_tiger: {
    name: '剑齿猛虎', sprite: 'saber_tiger', tier: 9, era: 14, hp: 1850, atk: 90, def: 56, exp: 190,
    lingshi: [58, 95], drops: [{ id: 'yaodan', chance: 0.55 }],
    moves: ['剑齿裂喉', '猛虎下山'], elite: true,
    intro: '低矮灌木后传来低沉咆哮，剑齿猛虎踱出阴影，两根修长獠牙如短剑般泛着冷光。',
  },
  demon_bear: {
    name: '黑沼魔熊', sprite: 'demon_bear', tier: 9, era: 17, hp: 3100, atk: 132, def: 122, exp: 270,
    lingshi: [88, 145], drops: [{ id: 'yaodan', chance: 0.65 }, { id: 'xuantie', chance: 0.2 }],
    moves: ['熊掌裂地', '狂暴撕打'], elite: true,
    intro: '黑沼魔熊直立而起，黏稠妖气顺着厚重皮毛滴落，一掌拍下，泥沼与断木同时飞溅。',
  },
  shadow_self: {
    name: '问剑残念', sprite: 'shadow_self', human: true, tier: 6, era: 14, hp: 4200, atk: 65, def: 130, exp: 520,
    lingshi: [160, 240], drops: [{ id: 'dahuan_dan', chance: 1 }], moves: ['一念皆敌', '帝路回响'],
    intro: '雾中走出的人影持剑而立，面容模糊，剑路却映照着来者心中的每一次抉择。', boss: true,
  },
  xie_wujiu: {
    name: '谢无咎', sprite: 'shadow_self', human: true, tier: 6, era: 14, hp: 4200, atk: 65, def: 130, exp: 520,
    lingshi: [160, 240], drops: [{ id: 'dahuan_dan', chance: 1 }], moves: ['一念皆敌', '帝路回响'],
    intro: '谢无咎按剑而来，眉眼与你有几分相似，神情却冷得像一柄从未归鞘的剑。', boss: true,
  },
  corpse: {
    name: '行尸灯', sprite: 'corpse', tier: 4, era: 14, hp: 1500, atk: 110, def: 90, exp: 105,
    lingshi: [16, 34], drops: [], moves: ['扑灯', '引魂'],
    intro: '一具枯瘦身躯捧着青灯，灯焰里传来陌生人的呼吸。',
  },
  sea_demon: {
    name: '归墟妖王', sprite: 'sea_demon', tier: 5, era: 16, hp: 6500, atk: 110, def: 120, exp: 280,
    lingshi: [75, 120], drops: [{ id: 'peiyuan_dan', chance: 1 }], moves: ['怒潮', '覆海'],
    intro: '潮水倒立，妖王自归墟深处升起，鳞片映着千盏灯。', boss: true,
  },
  gu_worm: {
    name: '噬魂蛊', sprite: 'gu_worm', tier: 4, era: 12, hp: 600, atk: 34, def: 22, exp: 90,
    lingshi: [14, 28], drops: [{ id: 'yaodan', chance: 0.4 }], moves: ['蛊刺', '蚀心'],
    intro: '白光一闪，拇指大的蛊虫张开细齿，直扑颈侧。',
  },
  thunder_guard: {
    name: '雷劫剑侍', sprite: 'thunder_guard', human: true, tier: 7, era: 19, hp: 11000, atk: 230, def: 300, exp: 210,
    lingshi: [55, 90], drops: [{ id: 'dahuan_dan', chance: 0.4 }], moves: ['雷落', '天刑'],
    intro: '雷光聚成披甲剑侍，长剑所指引动天威。',
  },
  jianmo: {
    name: '万剑剑魔', sprite: 'jianmo', tier: 7, era: 19, hp: 9000, atk: 190, def: 220, exp: 350,
    lingshi: [120, 220], drops: [], moves: ['万剑穿心', '剑域囚杀'],
    intro: '剑冢深处走出的魔影，周身悬浮着数百柄锈剑，剑鸣如泣。',
    elite: true,
  },
  huanggu_wuhun: {
    name: '荒古武魂', sprite: 'huanggu_wuhun', tier: 8, era: 21, hp: 13000, atk: 250, def: 300, exp: 450,
    lingshi: [200, 320], drops: [], moves: ['武魂镇世', '荒古战意'],
    intro: '帝陵前的石像睁开双眼，荒古的战意跨越万载压了下来。',
    elite: true,
  },
  zhundi_jianxiu: {
    name: '准帝剑修', sprite: 'zhundi_jianxiu', human: true, tier: 8, era: 24, hp: 20000, atk: 420, def: 520, exp: 550,
    lingshi: [320, 500], drops: [], moves: ['准帝一剑', '法则领域'],
    intro: '一位白衣剑修踏空而立，周身法则流转：「帝路之上，不留弱者。」',
    elite: true,
  },
  dadi_jianying: {
    name: '大帝剑影', sprite: 'dadi_jianying', tier: 9, era: 25, hp: 22000, atk: 560, def: 700, exp: 700,
    lingshi: [500, 800], drops: [], moves: ['极道一剑', '帝影镇世'],
    intro: '天穹裂开一线，一道背负万剑的帝影自帝路尽头走来，一步一重天。',
    boss: true,
  },
  // —— 常驻首领：数值按所在地图档位设计（约为同档玩家气血 3.2 倍、攻击 1.7 倍），新手可打、梯度平滑 ——
  heiyan_langwang: {
    name: '黑岩狼王', sprite: 'wolf_lord', tier: 3, era: 1, hp: 157, atk: 15, def: 4, exp: 25,
    lingshi: [30, 50], drops: [{ id: 'peiyuan_dan', chance: 0.6 }], moves: ['碎岩咬', '狼王威压'],
    intro: '黑岩狼王自矿道深处踏出，双目如熔岩，低吼震得碎石簌簌而落。',
    boss: true,
  },
  fugu_shijiang: {
    name: '腐骨尸将', sprite: 'corpse', tier: 3, era: 4, hp: 195, atk: 19, def: 6, exp: 30,
    lingshi: [40, 70], drops: [{ id: 'guiling_dan', chance: 0.5 }], moves: ['腐骨爪', '尸潮啸'],
    intro: '腐骨尸将拖着断裂的战旗走出，周身尸气凝成甲胄。',
    boss: true,
  },
  qianmu_gu: {
    name: '千蛊蛊母', sprite: 'gu_worm', tier: 4, era: 7, hp: 246, atk: 24, def: 6, exp: 40,
    lingshi: [50, 85], drops: [{ id: 'guiling_dan', chance: 0.6 }], moves: ['万蛊噬心', '孵蛊'],
    intro: '千蛊蛊母鼓动着庞大的躯体，万千蛊虫如潮水般自它背甲涌出。',
    boss: true,
  },
  baideng_dengying: {
    name: '百灯灯影', sprite: 'human_assassin', tier: 4, era: 8, hp: 266, atk: 26, def: 8, exp: 45,
    lingshi: [60, 95], drops: [{ id: 'dahuan_dan', chance: 0.4 }], moves: ['百灯迷踪', '灯影斩'],
    intro: '百盏灯同时亮起，灯影凝成持剑的人形，每一步都踏灭一盏灯。',
    boss: true,
  },
  xuanming_jianhou: {
    name: '玄冥剑侯', sprite: 'human_swordsman', tier: 5, era: 9, hp: 480, atk: 54, def: 36, exp: 450,
    lingshi: [80, 120], drops: [{ id: 'dahuan_dan', chance: 0.6 }], moves: ['玄冥剑气', '寒渊一式'],
    intro: '玄冥剑侯白衣胜雪，剑未出鞘，周身已结起寒霜。',
    boss: true,
  },
  guixu_chaomu: {
    name: '归墟潮母', sprite: 'sea_demon', tier: 6, era: 12, hp: 605, atk: 68, def: 46, exp: 500,
    lingshi: [110, 170], drops: [{ id: 'dahuan_dan', chance: 0.7 }], moves: ['潮引', '深渊之口'],
    intro: '海面裂开，归墟潮母拖着千百触须升起，每一根都缠着沉船的残骸。',
    boss: true,
  },
  // 设计时代取筑基九重（不被旧境界迁移改写的值）：所在地图档位（金丹）远高于设计时代，
  // 首领强度系数才不会被压到下限，否则会弱于同图剑灵等杂兵。
  tianji_zunzhe: {
    name: '天机尊者', sprite: 'thunder_guard', human: true, tier: 7, era: 9, hp: 822, atk: 94, def: 62, exp: 550,
    lingshi: [150, 230], drops: [{ id: 'baoshi_dixin', chance: 0.3 }], moves: ['天机推演', '雷罚'],
    intro: '天机尊者掐指而立，你的每一步退路都早已被他写进卦象。',
    boss: true,
  },
  mojian_shengzhu: {
    name: '魔剑圣主', sprite: 'bronze_swordsman', human: true, tier: 8, era: 27, hp: 1856, atk: 201, def: 140, exp: 650,
    lingshi: [240, 360], drops: [{ id: 'baoshi_dixin', chance: 0.4 }], moves: ['魔剑归一', '灭魂'],
    intro: '魔剑圣主按剑而立，剑未出，魔气已割裂了半座山门。',
    boss: true,
  },
  youming_jiansheng: {
    name: '幽冥剑圣', sprite: 'shadow_self', human: true, tier: 9, era: 30, hp: 3600, atk: 253, def: 176, exp: 700,
    lingshi: [300, 450], drops: [{ id: 'baoshi_dixin', chance: 0.5 }], moves: ['幽冥九剑', '生死断'],
    intro: '幽冥剑圣自剑冢深处步出，身后万千剑鸣如泣如诉。',
    boss: true,
  },
  wanxiang_mozun: {
    name: '万相魔尊', sprite: 'dadi_jianying', tier: 9, era: 40, hp: 7000, atk: 525, def: 368, exp: 900,
    lingshi: [400, 600], drops: [{ id: 'baoshi_dixin', chance: 0.6 }], moves: ['万相轮回', '魔尊天威'],
    intro: '万相魔尊每换一张面孔，天地法则便随之扭曲一分。',
    boss: true,
  },
  // —— 镇妖关守关战「血色南门」：妖族大军（era 对齐镇妖关剧情段 炼虚） ——
  yao_rider: {
    name: '妖骑', sprite: 'wolf', tier: 9, era: 21, hp: 1300, atk: 520, def: 310, exp: 350,
    lingshi: [180, 320], drops: [{ id: 'yaodan', chance: 0.6 }], moves: ['冲阵突袭', '裂马刀'],
    intro: '妖骑踏着黑烟冲出，蹄下火星四溅，嘶鸣声像铁器刮过骨头。',
  },
  yao_shaman: {
    name: '妖巫', sprite: 'human_assassin', tier: 9, era: 21, hp: 1050, atk: 560, def: 280, exp: 380,
    lingshi: [200, 360], drops: [{ id: 'lingcao', chance: 0.7 }], moves: ['赤雾', '骨矛'],
    intro: '妖巫摇动骨铃，赤雾自袖中涌出，雾里全是低声的咒语。',
  },
  yao_berserker: {
    name: '狂妖', sprite: 'shanxiao', tier: 9, era: 21, hp: 1700, atk: 480, def: 350, exp: 420,
    lingshi: [220, 380], drops: [{ id: 'xuantie', chance: 0.5 }], moves: ['狂化', '碎山拳'],
    intro: '狂妖双眼赤红，肩上断裂的锁链绷得咯咯作响。',
  },
  yao_zhanshuai: {
    name: '赤炎妖帅', sprite: 'wolf_lord', tier: 9, era: 21, hp: 14200, atk: 900, def: 380, exp: 1500,
    lingshi: [600, 900], drops: [{ id: 'baoshi_dixin', chance: 1 }], moves: ['赤月斩', '炎海压境'],
    intro: '赤炎妖帅踏着浮空的赤月而来，身后的妖军像一片烧红的海。',
    boss: true,
  },
  // —— 妖兽森林：外围、深林与妖王巢分别由 tierOverride 固定为元婴/化神/炼虚 ——
  forest_wolf: {
    name: '青林妖狼', sprite: 'wolf', tier: 9, era: 11, hp: 720, atk: 42, def: 30, exp: 120,
    lingshi: [35, 65], drops: [{ id: 'yaodan', chance: 0.45 }], moves: ['扑咬', '群狼围猎'],
    intro: '林间绿影一闪，青林妖狼压低身躯，獠牙上还挂着新鲜血迹。',
  },
  forest_ape: {
    name: '铁臂魔猿', sprite: 'shanxiao', tier: 9, era: 14, hp: 1500, atk: 82, def: 62, exp: 180,
    lingshi: [55, 90], drops: [{ id: 'yaodan', chance: 0.5 }], moves: ['裂石拳', '古树横扫'], elite: true,
    intro: '古树剧烈摇晃，铁臂魔猿捶着胸膛走出，双臂上缠绕着暗红色妖气。',
  },
  forest_python: {
    name: '赤鳞妖蟒', sprite: 'gu_worm', tier: 9, era: 17, hp: 2400, atk: 145, def: 105, exp: 260,
    lingshi: [85, 140], drops: [{ id: 'yaodan', chance: 0.65 }], moves: ['绞杀', '毒雾吞吐'], elite: true,
    intro: '赤色鳞甲摩擦古木，妖蟒盘踞在深潭边，竖瞳冰冷地盯着来客。',
  },
  forest_king: {
    name: '裂天妖王', sprite: 'wolf_lord', tier: 9, era: 20, hp: 7800, atk: 260, def: 180, exp: 900,
    lingshi: [420, 680], drops: [{ id: 'yaodan', chance: 1 }, { id: 'dahuan_dan', chance: 1 }],
    moves: ['裂天爪', '百兽嘶吼', '妖域镇压'],
    intro: '森林深处万兽伏地，裂天妖王自古木王座上起身，妖气令天光都为之晦暗。',
    boss: true,
  },
  // —— 天劫：渡劫台召出的雷劫化身，属性由引擎按目标境界实时生成 ——
  leijie: {
    name: '天劫雷神', sprite: 'thunder_guard', tier: 9, era: 0, hp: 1000, atk: 100, def: 50, exp: 0,
    excludeNpcDamageBoost: true,
    lingshi: [0, 0], moves: ['雷霆灭世', '紫霄神雷', '天劫之威'],
    intro: '雷云翻涌，一道由天雷凝成的人形自雷海中睁开双眼。',
    boss: true,
    human: true,
  },
};

// 敌人随玩家境界动态缩放：power 为玩家战力相对该怪物设计时代的倍率
// 旧存档时代索引迁移：旧 26 级境界 → 新 90 级（每大境九重）
for (const def of Object.values(MONSTERS)) {
  if (Number.isInteger(def.era) && REALM_REMAP[def.era] !== undefined) def.era = REALM_REMAP[def.era];
}
// 敌人强度按地图设计档位固定：tier 为所在地图的设计档位（解锁阶段），
// 不随玩家境界成长——同一张图的敌人强度恒定，高级地图的敌人更强。
export function monsterPower(def, tier = 0) {
  const design = REALMS[Math.min(REALMS.length - 1, Math.max(0, def.era ?? 0))];
  const current = REALMS[Math.min(REALMS.length - 1, Math.max(0, tier))];
  return Math.max(0.4, (current.hp + current.atk * 12) / (design.hp + design.atk * 12));
}

export function monsterStats(def, tier = 0, scale = 1, difficulty = null) {
  const diff = difficulty && DIFFICULTIES[difficulty] ? DIFFICULTIES[difficulty] : DIFFICULTIES.normal;
  const power = monsterPower(def, tier);
  // 经验与等级匹配：怪物效等级 = max(地图档位, 设计时代)，且最多高出地图一个大境界；
  // 同等级同经验（约 KILLS_PER_LEVEL 杀支撑一重突破），首领 ×2、精英 ×1.5，再乘难度倍率
  const era = Math.max(0, Math.min(REALMS.length - 1, Number.isInteger(def.era) ? def.era : 0));
  const baseLevel = Math.max(0, Math.min(REALMS.length - 1, Number.isInteger(tier) ? tier : 0));
  // 怪物等级不超过所在地图一个大境界（九重）：低阶地图不会出现越级怪物
  const level = Math.max(baseLevel, Math.min(REALMS.length - 1, Math.min(era, baseLevel + 9)));
  const roleMult = def.boss ? 2 : def.elite ? 1.5 : 1;
  const baseExp = Math.round((REALMS[level].need || 8) / KILLS_PER_LEVEL);
  // 化神及以上的人形 NPC 伤害小幅提高，避免高阶剑修、魔修与玩家拉开过大的攻防差；
  // 妖兽、低阶修士与雷劫化身不享受此加成，血量/防御/经验均保持原曲线。
  const npcAtkMult = def.human && !def.excludeNpcDamageBoost && level >= 36 ? 1.15 : 1;
  return {
    power,
    level,
    hp: Math.max(1, Math.round(def.hp * power * scale * diff.enemyHp)),
    // 全局攻击加成 +20%：提高战斗压力，与难度倍率、人形加成叠加
    atk: Math.max(1, Math.round(def.atk * Math.pow(power, 0.75) * scale * diff.enemyAtk * 1.2 * npcAtkMult)),
    def: Math.max(1, Math.round(def.def * Math.pow(power, 0.7) * Math.sqrt(scale) * diff.enemyAtk)),
    // 全局修为收益 -15%：所有敌人（含精英/首领）的积分统一下调
    exp: Math.round(baseExp * roleMult * 0.85 * (diff.expReward ?? 1)),
  };
}

// 难度设置：影响敌人血量/攻防与掉落/灵石奖励；expReward 单独控制修为倍率，可在灵识设置中随时切换
export const DIFFICULTIES = {
  easy: { name: '简单', desc: '敌人实力大幅下降，适合专注于剧情与探索。', enemyHp: 0.6, enemyAtk: 0.65, reward: 0.9, expReward: 0.9 },
  normal: { name: '中等', desc: '标准平衡，江湖本来的样子。', enemyHp: 1, enemyAtk: 1, reward: 1, expReward: 1 },
  hard: { name: '困难', desc: '敌人血量与杀伤显著提升，掉落与灵石增加两成五，修为增加一成。', enemyHp: 1.45, enemyAtk: 1.35, reward: 1.25, expReward: 1.1 },
  hell: { name: '地狱', desc: '敌人远超常理，九死一生；掉落与灵石增加六成，修为增加两成。', enemyHp: 2.1, enemyAtk: 1.8, reward: 1.6, expReward: 1.2 },
};

export function difficultyOf(state) {
  return state?.difficulty && DIFFICULTIES[state.difficulty] ? state.difficulty : 'normal';
}

export const NPCS = {
  lu_bo: {
    id: 'lu_bo',
    name: '陆伯',
    title: '青云村村长',
    sprite: 'lu_bo',
    ai: true,
    map: 'village',
    x: 20,
    y: 10,
    facing: 'down',
    color: '#d8c08a',
    fallback: {
      first: [
        '哦？面生得很……小友是从山外来的吧？老朽是这青云村的村长，姓陆。',
        '这年头肯往太虚山来的年轻人不多了。你是想求仙，还是路过？',
      ],
      again: [
        '小友又来了。坐，坐。山里露重，别冻着。',
        '老朽瞧你气色比前些日子好了些，是遇上什么机缘了？',
      ],
      idle: [
        '太虚剑宗十年才开一次山门，错过了，就得再等十年喽。',
        '竹溪谷那边最近不太平，竹妖闹得凶，采药的人都绕道走。',
        '唉，仙路好啊，可仙路也吃人。',
      ],
    },
  },
  su_qingyue: {
    id: 'su_qingyue',
    name: '苏清月',
    title: '太虚剑宗 · 内门弟子',
    sprite: 'su_qingyue',
    ai: true,
    map: 'valley',
    x: 23,
    y: 10,
    facing: 'left',
    color: '#8fd6c8',
    fallback: {
      first: [
        '站住。竹溪谷近来有妖，你一个人进来做什么？',
        '……不是剑宗的人。也罢，别往深处去。',
      ],
      again: ['又是你。伤好些了么？', '别踩那片苔，下面有蛇。过来这边。'],
      idle: [
        '凝露灵草要在辰时前采，露水一散，药性就薄了。',
        '竹妖怕火，也怕金铁之声。你若遇上，别慌。',
        '剑冢……不是你现在该去的地方。',
      ],
    },
  },
  shen_mo: {
    id: 'shen_mo',
    name: '沈墨',
    title: '太虚剑宗 · 大师兄',
    sprite: 'shen_mo',
    ai: true,
    map: 'sect',
    x: 44,
    y: 16,
    facing: 'left',
    color: '#a9c7e8',
    fallback: {
      first: [
        '哈哈，新面孔！你是来拜山的？先过演武场那一关再说。',
        '剑宗不养闲人。不过嘛……我看你脚步挺稳，有点意思。',
      ],
      again: ['师弟，来得正好，陪我再走两招？', '哈哈，别苦着脸。修行嘛，先得把气理顺了。'],
      idle: [
        '剑这东西，骗不了人。你偷懒一分，它就钝一分。',
        '演武场的剑傀是死物，可死物最能照出活人的毛病。',
        '剑冢……算了，不提那个地方。',
      ],
    },
  },
  // —— 太虚山门新增人物 ——
  lin_wanqiu: {
    id: 'lin_wanqiu',
    name: '林晚秋',
    title: '太虚剑宗 · 内门师姐',
    sprite: 'su_qingyue',
    ai: true,
    map: 'sect',
    x: 24,
    y: 22,
    facing: 'right',
    color: '#8fd6c8',
    wander: 3,
    fallback: {
      first: [
        '你就是新来的？先别急着拔剑。',
        '演武场上的木剑，比人更懂你的毛病。',
      ],
      again: ['站桩三刻，剑才认主。急什么？', '大师兄又拉着人过招了？别理他。'],
      idle: [
        '剑宗的规矩：剑不离身，心不离剑。',
        '后山古洞……师父不让去，可越不让去越想去。',
        '听说剑冢那边，有剑在夜里自己出鞘。',
      ],
    },
  },
  a_he: {
    id: 'a_he',
    name: '阿禾',
    title: '药圃药童',
    sprite: 'mu_yan',
    ai: false,
    map: 'sect',
    x: 14,
    y: 24,
    facing: 'down',
    color: '#c8e0a8',
    fallback: {
      first: ['药圃里的草别乱碰，有的会咬人。'],
      again: ['今天的药苗浇过了，你别再浇了。'],
      idle: ['师姐说，药和人一样，急不得。', '这株凝露草，天亮前采才灵。'],
    },
  },
  cen_zhibai: {
    id: 'cen_zhibai',
    name: '岑知白',
    title: '藏经阁 · 守经弟子',
    sprite: 'ku_tong',
    ai: true,
    map: 'sect',
    x: 51,
    y: 14,
    facing: 'up',
    color: '#a8b8c8',
    fallback: {
      first: ['藏经阁三层以上，闲人止步。', '……你要找的那本书，找不到才是好事。'],
      again: ['书不会走，人会。', '看完了记得放回原处——书也会认人。'],
      idle: [
        '阁里有一卷册子，字是新的，落款却是三百年前。',
        '夜里阁楼有翻书声，我扫了三遍地，没有人。',
        '有些名字写在书上，有些名字只写在剑上。',
      ],
    },
  },
  liu_shen: {
    id: 'liu_shen',
    name: '柳婶',
    title: '膳堂厨娘',
    sprite: 'zhang_shen',
    ai: false,
    map: 'sect',
    x: 12,
    y: 19,
    facing: 'down',
    color: '#e0b898',
    fallback: {
      first: ['饿了吧？锅里还有半碗面。'],
      again: ['练剑的人，饭要吃饱。'],
      idle: ['山门里的人越来越多，锅却越来越小。', '陈执事又扣了伙房的柴火钱。'],
    },
  },
  lao_zhong: {
    id: 'lao_zhong',
    name: '老钟',
    title: '钟楼哑仆',
    sprite: 'xuan_chenzi',
    ai: true,
    map: 'sect',
    x: 12,
    y: 39,
    facing: 'up',
    color: '#b8b0a0',
    fallback: {
      first: ['（他不说话，只指了指钟楼，又指了指你的剑。）'],
      again: ['（他敲了三下钟，声音很轻，像怕吵醒谁。）'],
      idle: [
        '（钟楼的老仆是个哑巴，可山门里没人比他更懂钟声。）',
        '（他望着山外，眼里有些你读不懂的东西。）',
      ],
    },
  },
  gu_xiaoman: {
    id: 'gu_xiaoman',
    name: '顾小满',
    title: '太虚剑宗 · 外门弟子',
    sprite: 'guard',
    ai: true,
    map: 'sect',
    x: 37,
    y: 36,
    facing: 'up',
    color: '#9aa4b8',
    wander: 2,
    fallback: {
      first: [
        '师兄好！我是顾小满，刚入外门三个月……',
        '守门这活儿冷清，你能陪我聊两句吗？',
      ],
      again: ['今天没妖来，我都快睡着了。', '大师兄说我剑握得太紧，可松了手就挨打啊。'],
      idle: [
        '山门外偶尔有竹妖闯进来，都被沈师兄一剑赶回去了。',
        '听说外门试炼要过木剑阵，我夜里做梦都在听劲。',
        '等我练成了，也想下山去看看。',
      ],
    },
  },
  // —— 太虚山门自由行走的师兄弟 ——
  zhao_li: {
    id: 'zhao_li', name: '赵砺', title: '太虚剑宗 · 外门弟子', sprite: 'guard', ai: true,
    map: 'sect', x: 28, y: 21, facing: 'down', color: '#a8b8a0', wander: 4,
    fallback: {
      first: ['演武场的木剑又断了一根，师父要骂人了。'],
      again: ['你也是来练剑的？一起？'],
      idle: ['我练了三年，还是打不过林师姐。', '一息三剑，我最多一息一剑半。'],
    },
  },
  qian_qi: {
    id: 'qian_qi', name: '钱七', title: '太虚剑宗 · 外门弟子', sprite: 'steward', ai: true,
    map: 'sect', x: 41, y: 24, facing: 'left', color: '#c0b090', wander: 4,
    fallback: {
      first: ['别看我，我今天没偷懒……好吧，偷了半刻。'],
      again: ['你说剑招重要，还是内息重要？'],
      idle: ['顾小满守门天天打瞌睡，也没人管。', '听说任务堂又挂了新榜，赏钱不少。'],
    },
  },
  yun_wanqing: {
    id: 'yun_wanqing', name: '云晚晴', title: '太虚剑宗 · 内门修士', sprite: 'su_qingyue', ai: false,
    map: 'sect', x: 41, y: 14, facing: 'down', color: '#b88fe0',
    fallback: {
      first: ['妖兽森林深处的妖王近来躁动不安，正缺一位得力剑修同行。'],
      again: ['若要再入森林清剿妖王，随时可以找我。'],
      idle: ['林越深，妖气越重。不要在外围恋战，也不要独自闯入妖王巢。'],
    },
  },
  xuanji_laoren: {
    id: 'xuanji_laoren', name: '玄机老人', title: '太虚剑宗 · 隐世长老', sprite: 'xuan_chenzi', ai: true,
    map: 'sect', x: 11, y: 10, facing: 'down', color: '#d8c8a8',
    fallback: {
      first: ['（老人静立于居所门前，周身灵气若隐若现。）'],
      again: ['道基一日不牢，日后便要一日还债。'],
      idle: ['世人只知筑基，不知基有高低。', '天道筑基，筑的是通往大道的路基。'],
    },
  },
  zhou_zhi: {
    id: 'zhou_zhi', name: '周芷', title: '太虚剑宗 · 内门师姐', sprite: 'su_qingyue', ai: true,
    map: 'sect', x: 34, y: 26, facing: 'down', color: '#9fd0c0', wander: 4,
    fallback: {
      first: ['你的剑意有点野。是山下带来的？'],
      again: ['收剑要慢，出剑要快。别弄反了。'],
      idle: ['林师姐剑快，沈师兄剑重，我嘛——剑稳。', '师父说，稳到极处，也是快。'],
    },
  },
  lu_qingsong: {
    id: 'lu_qingsong', name: '陆青松', title: '太虚剑宗 · 内门师兄', sprite: 'shen_mo', ai: true,
    map: 'sect', x: 44, y: 28, facing: 'left', color: '#b0c8e0', wander: 3,
    fallback: {
      first: ['沈师兄让你过招了？他那三剑不好接吧。'],
      again: ['我在想一件事：剑冢里那些剑，到底在等什么。'],
      idle: ['宗门的旧册子我翻过一半，剩下的被人取走了。', '有些事，知道得越多越睡不好。'],
    },
  },
  bai_lu: {
    id: 'bai_lu', name: '白鹭', title: '太虚殿 · 剑侍', sprite: 'mu_yan', ai: true,
    map: 'sect', x: 26, y: 16, facing: 'down', color: '#e0d8c8', wander: 3,
    fallback: {
      first: ['殿前不可喧哗。……你是外门新来的？'],
      again: ['掌门的茶凉了三次，他还没出关。'],
      idle: ['殿里的灯，我一盏盏擦过。有几盏，擦不干净。', '掌门闭关前，最后见的人不是我。'],
    },
  },
  han_xiaoyi: {
    id: 'han_xiaoyi', name: '韩小乙', title: '太虚剑宗 · 杂役弟子', sprite: 'wang_er', ai: true,
    map: 'sect', x: 38, y: 20, facing: 'left', color: '#c8b088', wander: 5,
    fallback: {
      first: ['师兄好！我挑水路过，不耽误你。'],
      again: ['一天八趟水，腿都细了一圈。'],
      idle: ['我才入门半年，连剑都没摸过呢。', '等我把剑拿稳了，也去任务堂接个差事。'],
    },
  },
  wei_shiyi: {
    id: 'wei_shiyi', name: '卫十一', title: '任务堂 · 执事', sprite: 'steward', ai: false,
    map: 'sect', x: 60, y: 31, facing: 'up', color: '#c8b6a0',
    fallback: {
      first: ['悬赏都写在榜上，自己看。接了就去做，别半途而废。'],
      again: ['赏钱是宗门出的，可命是你自己的。'],
      idle: ['任务堂的榜每月一换，换下来的旧账都烧了。', '能领的赏有限，能惹的麻烦无限。'],
    },
  },
  dabi_elder: {
    id: 'dabi_elder', name: '岳镇山', title: '宗门大比 · 执事', sprite: 'shen_mo', ai: false,
    map: 'sect', x: 52, y: 38, facing: 'down', color: '#d8b06a',
    fallback: {
      first: ['宗门大比就在炼器堂前的空地上举行。筑基弟子皆可报名，三场论剑，按胜场定名次。'],
      again: ['大比只设筑基组。点到为止，不必顾虑刀剑无眼。'],
      idle: ['魁首一千灵石，另有二阶兵刃与丹药；次名、第三名依次递减。', '筑基期及以上均可参加筑基组，对手按筑基境界匹配；胜一场便有机会进入前三。'],
    },
  },
  dan_qing: {
    id: 'dan_qing', name: '丹青', title: '炼丹堂 · 丹师', sprite: 'steward', ai: false,
    map: 'sect', x: 24, y: 36, facing: 'up', color: '#d9b46e',
    fallback: {
      first: ['炼丹堂的药香，隔着半座山都闻得见。要买丹药还是开炉自炼？', '药材自己带，火候我来看着。放心，炸不了。'],
      again: ['丹药不是糖豆，别当饭吃。', '炉火温着，随时可以开。'],
      idle: ['同一味药，火候差一分，药性差十分。', '九阶丹药？那得看你有没有那个命去炼。', '炼废的丹别扔，喂药圃的草正好。'],
    },
  },
  mo_yan: {
    id: 'mo_yan', name: '墨衍', title: '阵法阁 · 长老', sprite: 'ku_tong', ai: false,
    map: 'sect', x: 31, y: 36, facing: 'up', color: '#8fc8e8',
    fallback: {
      first: ['阵法阁刚开张，现成的低阶阵图都在架上。买回去可装入阵法盘，也可先收进行囊。', '阵图只售一至三阶，且不能超过你当前的境界阶位。高阶阵图得多走几趟百工坊。'],
      again: ['阵纹不在多，在于首尾相顾。', '阵图有效一日，布阵之前先看清攻防加成。'],
      idle: ['阵基要稳，灵石要足，二者缺一不可。', '别把烈火阵和青木阵叠在同一个阵眼上，会炸。', '宗门护山大阵？那可不是我一个人能乱动的。'],
    },
  },
  tie_shan: {
    id: 'tie_shan', name: '铁山', title: '炼器堂 · 匠师', sprite: 'zhao_tieshan', ai: false,
    map: 'sect', x: 46, y: 36, facing: 'up', color: '#c08050',
    fallback: {
      first: ['兵器护具都有现货，想自己打也行——锤子给你，别砸到脚。', '套装是好东西，可惜散件不齐卖。剩下的，看你有没有本事挣。'],
      again: ['炉火不熄，锤声不停。', '缺哪一件？任务堂和野外的强敌身上都有。'],
      idle: ['一把好剑，三分在铁，七分在人。', '护具能救命，可惜多数人舍不得买。', '九阶帝器？那是传说里才有的东西。'],
    },
  },
  xuan_chenzi: {
    id: 'xuan_chenzi',
    name: '玄尘子',
    title: '古洞守剑人',
    sprite: 'xuan_chenzi',
    ai: true,
    map: 'cave',
    x: 12,
    y: 7,
    facing: 'down',
    color: '#c8b6e8',
    fallback: {
      first: [
        '……三百年了，还有活人寻到此地。小友，你为何执剑？',
        '洞里冷，心却要热。坐吧，让老夫看看你的剑心。',
      ],
      again: ['你又来了。剑可曾荒废？', '小友，答案不在老夫口中，在你剑上。'],
      idle: [
        '剑者，心之锋也。心乱，剑便乱。',
        '冢中那东西，并非妖物。它只是不肯认输。',
        '三百年前我拦不住主人。三百年后……或许该换个人去拦。',
      ],
    },
  },
  wang_er: {
    id: 'wang_er',
    name: '王二',
    title: '行脚货郎',
    sprite: 'wang_er',
    ai: false,
    map: 'village',
    x: 14,
    y: 14,
    facing: 'down',
    color: '#c9a86a',
  },
  zhao_tieshan: {
    id: 'zhao_tieshan',
    name: '赵铁山',
    title: '青云村铁匠',
    sprite: 'zhao_tieshan',
    ai: false,
    map: 'village',
    x: 31,
    y: 12,
    facing: 'down',
    color: '#d0906a',
  },
  a_bao: {
    id: 'a_bao',
    name: '阿宝',
    title: '村中孩童',
    sprite: 'a_bao',
    ai: false,
    map: 'village',
    x: 11,
    y: 19,
    facing: 'down',
    color: '#e8a86a',
  },
  zhang_shen: {
    id: 'zhang_shen',
    name: '张婶',
    title: '青云村村民',
    sprite: 'zhang_shen',
    ai: false,
    map: 'village',
    x: 8,
    y: 9,
    facing: 'right',
    color: '#d8b0a0',
  },
  guard: {
    id: 'guard',
    name: '周执戟',
    title: '太虚山门守卫',
    sprite: 'guard',
    ai: false,
    map: 'sect',
    x: 33,
    y: 39,
    facing: 'down',
    color: '#9aa4b8',
  },
  steward: {
    id: 'steward',
    name: '陈执事',
    title: '太虚剑宗 · 外门执事',
    sprite: 'steward',
    ai: false,
    map: 'sect',
    x: 37,
    y: 13,
    facing: 'down',
    color: '#c8b6d8',
  },
  mu_yan: {
    id: 'mu_yan',
    name: '慕言',
    title: '丹霞谷 · 丹房少主',
    sprite: 'mu_yan',
    ai: false,
    map: 'sect',
    x: 12,
    y: 25,
    facing: 'down',
    color: '#e8c8d8',
  },
  ku_tong: {
    id: 'ku_tong',
    name: '枯桐',
    title: '藏经阁守阁老仆',
    sprite: 'ku_tong',
    ai: false,
    map: 'sect',
    x: 51,
    y: 13,
    facing: 'down',
    color: '#b0b8a8',
  },
  xuan_yang: {
    id: 'xuan_yang',
    name: '玄阳真人',
    title: '太虚剑宗 · 宗主',
    sprite: 'xuan_yang',
    ai: false,
    map: 'sect',
    x: 36,
    y: 10,
    facing: 'down',
    color: '#e8dfc8',
  },
  jianpo: {
    id: 'jianpo',
    name: '剑魄',
    title: '剑冢执念',
    sprite: 'jianpo',
    monster: true,
    ai: false,
    map: 'innertomb',
    x: 13,
    y: 5,
    facing: 'down',
    color: '#8fd6e8',
  },
  chaos_daoren: {
    id: 'chaos_daoren',
    name: '混沌道人',
    title: '上古金丹道影',
    sprite: 'xuan_chenzi',
    ai: false,
    map: 'innertomb',
    x: 22,
    y: 4,
    facing: 'down',
    color: '#b894e8',
    fallback: {
      first: ['寻常金丹承载一道法则，混沌金丹却能容纳万法。', '筑基九重圆满之后，莫要自行结丹，回来寻我。'],
      again: ['混沌金丹一成，气血、灵力、攻击、防御皆会获得增益。'],
      idle: ['金丹者，大道之种也。', '混沌未分，万法可容。'],
    },
  },
  shou_ling_ren: {
    id: 'shou_ling_ren', name: '守陵人', title: '帝陵三百年的清扫者', sprite: 'xuan_yang', ai: false,
    map: 'diling', x: 19, y: 7, facing: 'down', color: '#c8c0a8',
    fallback: { first: ['帝陵不迎帝王，只登记问剑者。'], again: ['扫帚还在，酒却快喝完了。'], idle: ['别碰那块无字碑，下面埋着名字。'] },
  },
  du_ling_weng: {
    id: 'du_ling_weng', name: '渡灵翁', title: '灵泊渡口的老渡工', sprite: 'lu_bo', ai: false,
    map: 'lingbo', x: 9, y: 12, facing: 'down', color: '#9fb7b7',
    fallback: { first: ['活人渡口，比亡魂渡口难掌舵。'], again: ['今日风平，适合归乡。'], idle: ['船不收灵石，只收一个故事。'] },
  },
  shen_wangsun: {
    id: 'shen_wangsun', name: '沈王孙', title: '主动让位的旧王孙', sprite: 'shen_mo', ai: false,
    map: 'lingbo', x: 31, y: 21, facing: 'left', color: '#b8a6c8',
    fallback: { first: ['王位不是遗产，是债。'], again: ['我只求一张归乡船票。'], idle: ['史书骂我，总比百姓哭好。'] },
  },
  bai_yao_wu: {
    id: 'bai_yao_wu', name: '白巫', title: '妖河谷药寨医者', sprite: 'su_qingyue', ai: false,
    map: 'yao_he', x: 8, y: 11, facing: 'down', color: '#9fd8b0',
    fallback: { first: ['草药不分人妖，伤口也一样。'], again: ['把药带给对岸的孩子。'], idle: ['祖树的叶子今年格外绿。'] },
  },
  he_bo: {
    id: 'he_bo', name: '河伯', title: '守着两族水约的老妖', sprite: 'xuan_chenzi', ai: false,
    map: 'yao_he', x: 33, y: 19, facing: 'left', color: '#7fb7c8',
    fallback: { first: ['水往低处流，人不一定。'], again: ['分水图莫再落入私军手中。'], idle: ['两岸都是我的孩子。'] },
  },
  zhen_jiang: {
    id: 'zhen_jiang', name: '镇关将', title: '镇妖关主将', sprite: 'shen_mo', ai: false,
    map: 'zhenyao', x: 31, y: 10, facing: 'down', color: '#b89a72',
    fallback: { first: ['这座关，守的不是种族，是身后的人。'], again: ['军粮不能再扣了。'], idle: ['明日换防，你我一巡。'] },
  },
  han_mu: {
    id: 'han_mu', name: '韩牧', title: '戍关剑师', sprite: 'shen_mo', ai: false,
    map: 'pass', x: 9, y: 12, facing: 'down', color: '#a9b7c8',
    fallback: { first: ['剑路不会骗人。'], again: ['边关的雪，比城里大。'], idle: ['守关先守心。'] },
  },
  jian_mo: {
    id: 'jian_mo', name: '剑魔', title: '鬼烽原三修之一', sprite: 'jianpo', ai: false,
    map: 'guifeng', x: 8, y: 10, facing: 'down', color: '#c87890',
    fallback: { first: ['魔也有不取的命。'], again: ['我的剑，只斩追兵兵刃。'], idle: ['别用一个人的罪，定一群人的命。'] },
  },
  mo_jun: {
    id: 'mo_jun', name: '魔君', title: '鬼烽原共主', sprite: 'xuan_yang', ai: false,
    map: 'guifeng', x: 34, y: 7, facing: 'down', color: '#a379b8',
    fallback: { first: ['会盟若不容魔修，便不是会盟。'], again: ['血焰炉必须永熄。'], idle: ['强者也该有拒绝战争的权利。'] },
  },
  bu_hui: {
    id: 'bu_hui', name: '不悔', title: '须弥寺行脚僧', sprite: 'ku_tong', ai: false,
    map: 'beimo', x: 9, y: 10, facing: 'down', color: '#d8c08a',
    fallback: { first: ['碑上有名，心中才有无名。'], again: ['今日又刻了七个名字。'], idle: ['慈悲不是替人原谅。'] },
  },
  a_yi: {
    id: 'a_yi', name: '阿依', title: '南疆巫祭', sprite: 'su_qingyue', ai: false,
    map: 'nanjiang', x: 9, y: 18, facing: 'down', color: '#b58ad8',
    fallback: { first: ['卦会说谎，人不会。'], again: ['回家的路，要自己走。'], idle: ['祖灵记着每一个名字。'] },
  },
  su_qingyi: {
    id: 'su_qingyi', name: '苏清漪', title: '从旧灯中走出的南疆代表', sprite: 'su_qingyue', ai: false,
    map: 'jiuding', x: 31, y: 12, facing: 'left', color: '#8fd6c8',
    fallback: { first: ['我不再是谁的影子。'], again: ['南疆的路，我自己走。'], idle: ['这一次，灯为自己而亮。'] },
  },
  hua_tiejiang: {
    id: 'hua_tiejiang', name: '华铁匠', title: '九州会盟寒门代表', sprite: 'lu_bo', ai: false,
    map: 'jiuding', x: 28, y: 21, facing: 'down', color: '#c89068',
    fallback: { first: ['我们也会说话，只是从前没人听。'], again: ['赈灾粮的账，该让百姓看。'], idle: ['兵器能铸成犁，人才算赢了。'] },
  },
  cang_lan: {
    id: 'cang_lan', name: '沧澜真人', title: '剑池旧池主', sprite: 'xuan_yang', ai: false,
    map: 'swordpool', x: 19, y: 8, facing: 'down', color: '#8fb8d8',
    fallback: { first: ['剑池记名，也记持剑之人。'], again: ['水下的剑，也会想家。'], idle: ['莫让剑替人做决定。'] },
  },
  lan_ji: {
    id: 'lan_ji', name: '澜姬', title: '东海妖王', sprite: 'su_qingyue', ai: false,
    map: 'eastsea', x: 36, y: 11, facing: 'left', color: '#7fb7d8',
    fallback: { first: ['海妖不求陆地为王。'], again: ['航路可以借，灯不能夺。'], idle: ['潮声会替我记得你。'] },
  },
  qiao_shi_mu: {
    id: 'qiao_shi_mu', name: '乔石木', title: '最后一位帝陵砖匠', sprite: 'lu_bo', ai: false,
    map: 'diling_village', x: 19, y: 13, facing: 'down', color: '#b6a27e',
    fallback: { first: ['砖背刻的是我在家排行，不是名字。'], again: ['名册上有我师父，他终于能回家了。'], idle: ['别小看一块砖，帝陵就是它一块块垒起来的。'] },
  },
  deng_huo_jiang: {
    id: 'deng_huo_jiang', name: '岑灯匠', title: '灵泊花灯铺主人', sprite: 'lu_bo', ai: false,
    map: 'lingbo_market', x: 11, y: 18, facing: 'down', color: '#e0b46c',
    fallback: { first: ['好灯不替人许愿，只陪人回家。'], again: ['赈灾粮不能变成灯油。'], idle: ['今晚给孩子留一盏最亮的。'] },
  },
  lingbo_zhu: {
    id: 'lingbo_zhu', name: '陆主簿', title: '灵泊旧城主簿', sprite: 'shen_mo', ai: false,
    map: 'lingbo_yamen', x: 29, y: 9, facing: 'left', color: '#a9a08b',
    fallback: { first: ['公堂可以为百姓敲响。'], again: ['旧账我一页也没敢烧。'], idle: ['祖训若只护一家之姓，便该改一改。'] },
  },
  shui_zai_zhu: {
    id: 'shui_zai_zhu', name: '涂渠正', title: '两族水寨渠正', sprite: 'xuan_chenzi', ai: false,
    map: 'yao_upstream', x: 26, y: 8, facing: 'down', color: '#79b5a3',
    fallback: { first: ['水先到哪块田，要大家一起定。'], again: ['上游多放一寸，下游就少一场争。'], idle: ['这把尺量的是田，不是血脉。'] },
  },
  yi_jing_po: {
    id: 'yi_jing_po', name: '忆镜婆', title: '妖市记忆坊掌柜', sprite: 'su_qingyue', ai: false,
    map: 'yao_memory', x: 29, y: 10, facing: 'left', color: '#a98bc4',
    fallback: { first: ['铜镜能看往事，不能替你活。'], again: ['这段乡愁，卖主不肯卖。'], idle: ['名字比记忆更贵，千万别当掉。'] },
  },
  hu_yao_afei: {
    id: 'hu_yao_afei', name: '阿绯', title: '妖市记忆坊的九尾狐妖', sprite: 'su_qingyue', ai: false,
    map: 'yao_memory', x: 14, y: 22, facing: 'down', color: '#d987aa',
    fallback: { first: ['镜子里的那个人，已经很久没有笑了。'], again: ['八条尾巴都换了记忆，只剩这一条，还留着等他。'], idle: ['再借我一段黄昏就好。'] },
  },
  su_wanhe: {
    id: 'su_wanhe', name: '苏婉禾', title: '狼王谷的白尾狐妖', sprite: 'su_qingyue', ai: false,
    map: 'pass_wolfcourt', x: 7, y: 24, facing: 'down', color: '#e8d4c0',
    fallback: { first: ['狼谷的雾里，很少有活人走到这里。'], again: ['狼嚎又近了。别为我逗留太久。'], idle: ['雪落下来的时候，就当他还陪着。'] },
  },
  liu_ye: {
    id: 'liu_ye', name: '流叶', title: '关外难民营医者', sprite: 'su_qingyue', ai: false,
    map: 'refugee_camp', x: 21, y: 25, facing: 'up', color: '#91bfa6',
    fallback: { first: ['先包扎，再问你是哪一族。'], again: ['医棚里没有战犯，只有伤者。'], idle: ['孩子们睡了，今夜别吵醒他们。'] },
  },
  gong_shen_guan: {
    id: 'gong_shen_guan', name: '闻昭', title: '九州共审庭审判官', sprite: 'jianpo', ai: false,
    map: 'joint_court', x: 21, y: 15, facing: 'down', color: '#c8b985',
    fallback: { first: ['公审先听受害者说完。'], again: ['强者也不能拒绝作证。'], idle: ['共约若不敢约束我们，便只是一张废纸。'] },
  },
  gui_shi_gu: {
    id: 'gui_shi_gu', name: '枯骨婆', title: '鬼市改行后的义庄主事', sprite: 'ku_tong', ai: false,
    map: 'bone_market', x: 32, y: 19, facing: 'left', color: '#a8969f',
    fallback: { first: ['旧物只认名字，不认买主。'], again: ['笼子空了，人心还没全好。'], idle: ['每个人死后，都该有个名字回家。'] },
  },
  lei_yin_seng: {
    id: 'lei_yin_seng', name: '雷音僧', title: '雷云台护道者', sprite: 'ku_tong', ai: false,
    map: 'thunder_platform', x: 19, y: 24, facing: 'right', color: '#d6c47d',
    fallback: { first: ['雷不认境界，只认你是否独自避劫。'], again: ['把灯递给身边的人。'], idle: ['让开一条路，比站上最高处更难。'] },
  },
  du_chuan_ren: {
    id: 'du_chuan_ren', name: '无渡', title: '界河彼岸摆渡人', sprite: 'lu_bo', ai: false,
    map: 'river_ferry', x: 29, y: 21, facing: 'left', color: '#9ab7c5',
    fallback: { first: ['船钱是一个你肯放下的故事。'], again: ['到彼岸不等于忘记。'], idle: ['粥还热着，坐碗再走吧。'] },
  },
  // —— 皇城 · 百工坊与拍卖堂 ——
  cap_lu_jiu: {
    id: 'cap_lu_jiu', name: '鲁九', title: '皇城百工坊 · 坊主', sprite: 'zhao_tieshan', ai: false,
    map: 'capital', x: 53, y: 12, facing: 'up', color: '#c08a5a',
    fallback: {
      first: ['东跨院如今只设这一处百工坊，丹药、阵图、兵器和锻材都在同一处选购。买现成的、自己开炉，都随你。'],
      again: ['材料齐了就动手，别在炉前打盹。'],
      idle: ['皇城的炉子比山门的大三号，一样怕熄。', '拍卖堂那位算盘精，跟他打交道把账记清。'],
    },
  },
  cap_jin: {
    id: 'cap_jin', name: '金算盘', title: '皇城拍卖堂 · 掌柜', sprite: 'steward', ai: false,
    map: 'capital', x: 72, y: 12, facing: 'up', color: '#d8b46e',
    fallback: {
      first: ['拍卖堂只看两样：东西真不真，价钱实不实。坐。'],
      again: ['奇珍每日换一批，来早了不如来巧了。'],
      idle: ['一把剑的价钱，一半在铁，一半在故事。', '账要清，人情也要清，两笔都记着。'],
    },
  },
  cap_shen: {
    id: 'cap_shen', name: '沈娘子', title: '南市药铺 · 掌柜', sprite: 'su_qingyue', ai: false,
    map: 'capital', x: 44, y: 38, facing: 'down', color: '#a8d8c0',
    fallback: {
      first: ['伤要早治，药要早备。迟一步，价钱翻倍。'],
      again: ['灵草放下就是，别揉，揉坏了药性。'],
      idle: ['南市的病人多是短工，摔伤了也舍不得买药。', '灯油掺妖丹能驱邪，这话是老辈传下来的。'],
    },
  },
  cap_lao_ke: {
    id: 'cap_lao_ke', name: '老柯', title: '皇城更夫', sprite: 'lu_bo', ai: true,
    map: 'capital', x: 16, y: 34, facing: 'down', color: '#b8ad98', wander: 4,
    fallback: {
      first: ['三更天的更声最好听，因为那时没人吵。'],
      again: ['灯油快见底了，走街串巷可不能灭灯。'],
      idle: ['昨儿南市丢了两盏灯，灯罩还在，灯芯没了。', '夜路走多了，人就认得哪盏灯是真亮的。'],
    },
  },
  cap_lei_jiu: {
    id: 'cap_lei_jiu', name: '雷九', title: '宫墙旧甲 · 退役老卒', sprite: 'shen_mo', ai: false,
    map: 'capital', x: 76, y: 32, facing: 'left', color: '#9aa4b8',
    fallback: {
      first: ['这身甲跟了我三十年，补了十七回，卸下来反倒不习惯。'],
      again: ['墙根下凉快，你站会儿也无妨。'],
      idle: ['年轻时守西门，老了守这段墙根。', '甲片缺了两块，走路就响，像有人替我数步子。'],
    },
  },
  cap_zhou: {
    id: 'cap_zhou', name: '周戈', title: '皇城巡城校尉', sprite: 'guard', ai: true,
    map: 'capital', x: 30, y: 15, facing: 'down', color: '#a8b8c8', wander: 5,
    fallback: {
      first: ['长街上不许斗殴，要打去论剑台打。'],
      again: ['东城百工坊、南市都开着，别走错了。'],
      idle: ['巡城三十载，路熟得闭眼也走不丢。', '宫墙里的剑鸣，一年比一年响。'],
    },
  },
  cap_bai: {
    id: 'cap_bai', name: '老白', title: '听雪茶楼 · 说书人', sprite: 'wang_er', ai: true,
    map: 'capital', x: 50, y: 15, facing: 'left', color: '#c8b088', wander: 4,
    fallback: {
      first: ['客官坐，今日说的是三十年前那桩北逃旧案。'],
      again: ['说了半辈子书，最不敢说的是真事。'],
      idle: ['灯市长街的花灯，年年在同一个位置挂。', '茶凉了可以续，故事断了就没人听了。'],
    },
  },
  cap_lu_er: {
    id: 'cap_lu_er', name: '陆二', title: '听雪茶楼 · 茶博士', sprite: 'steward', ai: false,
    map: 'capital', x: 28, y: 24, facing: 'left', color: '#c0b090',
    fallback: {
      first: ['二楼靠窗有位，能看见半条长街。'],
      again: ['茶要趁热，话说轻些。'],
      idle: ['旧书摊那边常有稀罕册子，去晚了就没了。', '说书人一场下来要喝三壶茶，嗓子才不哑。'],
    },
  },
  cap_aho: {
    id: 'cap_aho', name: '阿禾', title: '南市小贩', sprite: 'a_bao', ai: true,
    map: 'capital', x: 10, y: 41, facing: 'down', color: '#e8a86a', wander: 4,
    fallback: {
      first: ['橘子甜不甜？尝一瓣就知，不收钱。'],
      again: ['今儿的秤开了眼，多给你两颗。'],
      idle: ['南市天不亮就开张，我在灯下摆摊。', '皇城的灯多，可买得起灯油的少。'],
    },
  },
  cap_atang: {
    id: 'cap_atang', name: '阿棠', title: '卖花女', sprite: 'su_qingyue', ai: true,
    map: 'capital', x: 25, y: 41, facing: 'down', color: '#e0a0a8', wander: 3,
    fallback: {
      first: ['夜里挑灯的人，多半是想有人等。'],
      again: ['纸灯不贵，心贵。'],
      idle: ['花插在灯旁，一街都香。', '我今天卖了十七盏灯，有一盏是送给守墙的老卒的。'],
    },
  },
  cap_hanshi: {
    id: 'cap_hanshi', name: '韩七', title: '宫墙守卫', sprite: 'guard', ai: false,
    map: 'capital', x: 76, y: 20, facing: 'down', color: '#b0b8c0',
    fallback: {
      first: ['宫墙以内不是闲人走的地方，往东市去罢。'],
      again: ['站好你的，我站好我的。'],
      idle: ['墙里头的钟，从来不准时敲。', '换防听更鼓，三更一到，谁也不能赖。'],
    },
  },
  cap_shiliu: {
    id: 'cap_shiliu', name: '石六', title: '南市挑夫', sprite: 'wang_er', ai: true,
    map: 'capital', x: 14, y: 41, facing: 'right', color: '#b09a7a', wander: 4,
    fallback: {
      first: ['让让，让让——这担子二百斤，压坏了我赔不起。'],
      again: ['南市到东城，一天八趟，腿是租来的。'],
      idle: ['皇城的砖比青云村的磨得平，走着不硌脚。', '等攒够钱，我也开个小铺子。'],
    },
  },
  cap_banxian: {
    id: 'cap_banxian', name: '半仙', title: '长街卦摊 · 算命先生', sprite: 'lu_bo', ai: true,
    map: 'capital', x: 56, y: 15, facing: 'down', color: '#c8b6a0', wander: 3,
    fallback: {
      first: ['客官印堂发亮，是要走远路的相。'],
      again: ['一卦三灵石，不准不要钱——准了也不退。'],
      idle: ['我算得出你哪天来，算不出你来做什么。', '昨日有个戴青铜面的客人来问命，我收了他两倍的价钱。'],
    },
  },
  cap_liushi: {
    id: 'cap_liushi', name: '柳氏', title: '南市绣娘', sprite: 'zhang_shen', ai: true,
    map: 'capital', x: 56, y: 41, facing: 'left', color: '#d8b0a0', wander: 3,
    fallback: {
      first: ['绣花样么？灯市的花灯罩子，大半是我绷的。'],
      again: ['针脚要密，灯才透得匀。'],
      idle: ['同一条街，白天卖布，夜里挂灯，才像过日子。', '我绣过一盏灯，图案是三十年前的旧案子。'],
    },
  },
  // —— 皇城南城老宅一带 ——
  cap_zhou_fuzi: {
    id: 'cap_zhou_fuzi', name: '周夫子', title: '南城私塾 · 教书先生', sprite: 'steward', ai: false,
    map: 'capital', x: 8, y: 50, facing: 'down', color: '#b8b0a0',
    fallback: {
      first: ['学堂在上头那间老宅，今日讲《春秋》，散了课才见客。'],
      again: ['读书人也要吃饭，束脩收得不多。'],
      idle: ['这一条街的孩子，字都是我一笔一笔教的。', '去年有个学生在宫墙下听人说书，回来问我什么是江湖。'],
    },
  },
  cap_aqi: {
    id: 'cap_aqi', name: '阿七', title: '老宅铁匠学徒', sprite: 'wang_er', ai: true,
    map: 'capital', x: 18, y: 50, facing: 'left', color: '#c89068', wander: 3,
    fallback: {
      first: ['师父在打一口钟，我在拉风箱，手上黑得洗不掉。'],
      again: ['拉风箱也有讲究，火要匀。'],
      idle: ['我打过最小的东西是一根针，最难的也是它。', '等我出师，也给街坊打些锄头菜刀。'],
    },
  },
  cap_qin: {
    id: 'cap_qin', name: '秦婆婆', title: '老宅裁缝', sprite: 'zhang_shen', ai: false,
    map: 'capital', x: 34, y: 50, facing: 'down', color: '#c8a8a0',
    fallback: {
      first: ['衣裳破了就拿来，补一补还能穿三年。'],
      again: ['我这儿不接急活，急活都拿去东市了。'],
      idle: ['这条巷子从前住的都是守墙的兵，如今只剩几户老人。', '针脚密的人，日子也过得细。'],
    },
  },
  cap_xiaoman: {
    id: 'cap_xiaoman', name: '小满', title: '老宅药童', sprite: 'a_bao', ai: true,
    map: 'capital', x: 52, y: 50, facing: 'up', color: '#9fd8b0', wander: 3,
    fallback: {
      first: ['沈掌柜让我来南城送药，这家人病了半个月了。'],
      again: ['药得趁热喝，凉了苦味更重。'],
      idle: ['南城的巷子深，送一趟药要绕三条街。', '我记着每户人家的药方，比记自己名字还熟。'],
    },
  },
  cap_qu: {
    id: 'cap_qu', name: '曲三', title: '南城酒肆掌柜', sprite: 'lu_bo', ai: false,
    map: 'capital', x: 64, y: 50, facing: 'down', color: '#c0a070',
    fallback: {
      first: ['酒是自家酿的，不烈，后劲足。'],
      again: ['今日没有下酒菜，只剩半碟花生。'],
      idle: ['南城的酒客话少，喝完就走。', '偶尔有从边关回来的兵，坐一晚上只说一句「回来了」。'],
    },
  },
  cap_afu: {
    id: 'cap_afu', name: '阿福', title: '宫墙旧宅 · 守宅老仆', sprite: 'steward', ai: true,
    map: 'capital', x: 78, y: 50, facing: 'left', color: '#a8a090', wander: 2,
    fallback: {
      first: ['这宅子空了十几年，主人走的时候没带走一盏灯。'],
      again: ['我守着门。守着守着，门就成了指望。'],
      idle: ['墙根下的砖是松的，我每年都要压一次。', '有个姑娘常来问这宅子的事，问完就站在墙下发呆。'],
    },
  },
  cap_laonie: {
    id: 'cap_laonie', name: '老聂', title: '南城菜农', sprite: 'lu_bo', ai: true,
    map: 'capital', x: 8, y: 37, facing: 'right', color: '#9fb78a', wander: 4,
    fallback: {
      first: ['菜是城郊种的，担进城还带着露水。'],
      again: ['南市的菜价，一日三变。'],
      idle: ['皇城的人爱吃嫩菜，可惜地不肥。', '我这一担菜，够换两壶酒。'],
    },
  },
  // —— 隐藏支线：想闯荡江湖的公主 ——
  zhao_ning: {
    id: 'zhao_ning', name: '凌霜', title: '微服出宫的公主', sprite: 'su_qingyue', ai: false,
    map: 'capital', x: 77, y: 28, facing: 'left', color: '#f0d8a8', approach: true,
    fallback: {
      first: ['宫墙外的风，比墙里头暖。'],
      again: ['你要走的时候，记得带上我。'],
      idle: ['我在墙下看了很多年的灯，没一盏是为我点的。'],
    },
  },
  // —— 皇城 · 可结伴同行的退役枪教头（自由行走）——
  huo_shanhe: {
    id: 'huo_shanhe', name: '霍山河', title: '皇城 · 退役金吾卫枪教头', sprite: 'zhao_tieshan', ai: false,
    map: 'capital', x: 36, y: 33, facing: 'down', color: '#d8a86a', wander: 7,
    fallback: {
      first: ['金吾卫的规矩：枪不出鞘，先看脚步。'],
      again: ['皇城的日子太安稳，老骨头都想山道了。'],
      idle: ['枪要立得住，人先站得直。', '这身力气，还能再护人二十年。'],
    },
  },
  // —— 南疆十万大山 · 可结伴同行的蛊寨猎手（自由行走）——
  cen_xiao: {
    id: 'cen_xiao', name: '岑霄', title: '十万大山 · 蛊寨猎手', sprite: 'shen_mo', ai: false,
    map: 'nanjiang', x: 10, y: 15, facing: 'down', color: '#8fb898', wander: 7,
    fallback: {
      first: ['山里的雾认生人。你走得不急，是懂规矩的。'],
      again: ['蛊巢又深了三分，得再清一轮。'],
      idle: ['祖灵看着进山的人，也看着出山的人。', '毒物不咬我，因为我先让它三分。'],
    },
  },
};

// ---------------- 同伴 ----------------
// 战斗数值随玩家境界成长：实际属性 = 基础值 + realm * growth
export const COMPANIONS = {
  su_qingyue: {
    id: 'su_qingyue',
    name: '苏清月',
    gender: '女',
    title: '谷中医女 · 可结为道侣',
    sprite: 'su_qingyue',
    color: '#f0c8c8',
    role: '医师',
    hp: 90,
    atk: 9,
    def: 5,
    growth: { hp: 10, atk: 1.2, def: 0.5 },
    skill: { name: '回春术', kind: 'heal', power: 42, cooldown: 5, desc: '为伤势最重的同伴疗伤，每 5 秒最多施放一次' },
    skills: [
      { name: '回春术', kind: 'heal', power: 42, cooldown: 5, realm: 0, desc: '为伤势最重的同伴疗伤，每 5 秒最多施放一次' },
      { name: '清心咒', kind: 'support', power: 1.1, qi: 22, realm: 9, desc: '静心凝神，为主角回复灵力' },
      { name: '银针渡厄', kind: 'attack', power: 1.4, realm: 18, desc: '银针封穴，点破敌身' },
      { name: '月华针雨', kind: 'attack', power: 1.8, realm: 27, desc: '月华化针，雨落无声' },
    ],
    join: { hint: '完成竹溪试炼后，可与她交谈邀她同行', stage: 3 },
    desc: '青云村出身，识百草、通医理。若结为道侣，疗伤之效更佳。',
    // 道侣专属加成：好感度满百后缔结
    bond: {
      perkName: '月露润泽',
      perkDesc: '战斗中每 5 秒为主角回复 2% 气血；清月疗伤效率更高',
      selfHp: 1.25,
      healRatio: 0.28,
      healBoost: 1.4,
      playerRegenPct: 0.02,
      accent: 'petal',
    },
  },
  shen_mo: {
    id: 'shen_mo',
    name: '沈墨',
    gender: '男',
    title: '太虚剑宗 · 大师兄',
    sprite: 'shen_mo',
    color: '#b8d8f0',
    role: '剑客',
    hp: 130,
    atk: 18,
    def: 8,
    growth: { hp: 14, atk: 1.8, def: 0.8 },
    skill: { name: '流云三式', kind: 'attack', power: 1.6, desc: '剑光如流云，斩敌一击' },
    skills: [
      { name: '流云三式', kind: 'attack', power: 1.6, realm: 0, desc: '剑光如流云，斩敌一击' },
      { name: '断岳剑', kind: 'attack', power: 1.9, realm: 9, desc: '一剑断岳，势大力沉' },
      { name: '剑心通明', kind: 'support', power: 1.2, qi: 24, realm: 18, desc: '剑心澄澈，为主角回复灵力' },
      { name: '太虚一线', kind: 'attack', power: 2.4, realm: 27, desc: '一线剑光，直指命门' },
    ],
    join: { hint: '论剑获胜后，可与师兄交谈邀他同行', stage: 9 },
    desc: '宗门大师兄，剑法冠绝外门。看似疏狂，实则最重情义。',
    // 道侣专属加成：好感度满百后缔结
    bond: {
      perkName: '剑意相合',
      perkDesc: '主角攻击 +12%；沈墨剑势更胜从前',
      selfHp: 1.2,
      selfAtk: 1.3,
      playerAtk: 0.12,
      accent: 'sword',
    },
  },
  mu_yan: {
    id: 'mu_yan',
    name: '慕言',
    gender: '女',
    title: '丹霞谷 · 丹房少主',
    sprite: 'mu_yan',
    color: '#e8c8d8',
    role: '丹师',
    hp: 100,
    atk: 12,
    def: 6,
    growth: { hp: 12, atk: 1.4, def: 0.6 },
    skill: { name: '丹火术', kind: 'support', power: 1.2, qi: 25, desc: '丹火灼敌，并为主角回护灵力' },
    skills: [
      { name: '丹火术', kind: 'support', power: 1.2, qi: 25, realm: 0, desc: '丹火灼敌，并为主角回护灵力' },
      { name: '青囊火', kind: 'attack', power: 1.4, realm: 9, desc: '青囊药火，焚尽邪祟' },
      { name: '药王鼎', kind: 'support', power: 1.1, qi: 30, realm: 18, desc: '药王鼎护，为主角回复灵力' },
      { name: '九转丹霞', kind: 'attack', power: 2.0, realm: 27, desc: '九转丹霞，一炉焚敌' },
    ],
    join: { hint: '知晓旧案真相后，可与慕言交谈化敌为友', stage: 18 },
    desc: '丹霞谷少主，傲而不恶。剑冢真相之后，与你并肩而行。',
    // 道侣专属加成：好感度满百后缔结
    bond: {
      perkName: '丹火温养',
      perkDesc: '主角灵力上限 +15%，丹火回灵加倍；慕言炉火更旺',
      selfHp: 1.2,
      selfAtk: 1.2,
      selfQi: 1.3,
      supportBoost: 2,
      playerQi: 0.15,
      accent: 'ember',
    },
  },
  su_wanhe: {
    id: 'su_wanhe',
    name: '苏婉禾',
    gender: '女',
    title: '狼王谷 · 白尾狐妖',
    sprite: 'su_qingyue',
    color: '#e8d4c0',
    role: '术士',
    hp: 105,
    atk: 14,
    def: 6,
    growth: { hp: 12, atk: 1.5, def: 0.6 },
    skill: { name: '狐火照夜', kind: 'attack', power: 1.5, desc: '狐火如灯，灼敌眉心' },
    skills: [
      { name: '狐火照夜', kind: 'attack', power: 1.5, realm: 0, desc: '狐火如灯，灼敌眉心' },
      { name: '幻月迷踪', kind: 'attack', power: 1.7, realm: 9, desc: '幻月迷踪，敌影难辨' },
      { name: '白尾灵引', kind: 'support', power: 1.1, qi: 26, realm: 18, desc: '白尾引灵，为主角回复灵力' },
      { name: '九尾焚天', kind: 'attack', power: 2.2, realm: 27, desc: '九尾齐燃，焚天灼地' },
    ],
    join: { hint: '替她除掉灰鬃狼霸后，可邀她同行', stage: 20 },
    desc: '曾在雪夜救过狼崽的狐妖。九尾已白了七条，歌声温柔，却总被人负。',
    // 道侣专属加成：好感度满百后缔结
    bond: {
      perkName: '狐火灼目',
      perkDesc: '主角会心一击概率 +8%；婉禾九尾生风，出手更疾',
      selfHp: 1.2,
      selfAtk: 1.3,
      playerCrit: 0.08,
      accent: 'foxfire',
    },
  },
  zhao_ning: {
    id: 'zhao_ning',
    name: '凌霜',
    gender: '女',
    title: '皇城 · 微服出宫的公主',
    sprite: 'su_qingyue',
    color: '#f0d8a8',
    role: '剑客',
    hp: 110,
    atk: 16,
    def: 7,
    growth: { hp: 13, atk: 1.6, def: 0.7 },
    skill: { name: '凤仪剑', kind: 'attack', power: 1.7, desc: '宫墙内学来的剑，第一次用在宫墙外' },
    skills: [
      { name: '凤仪剑', kind: 'attack', power: 1.7, realm: 0, desc: '宫墙内学来的剑，第一次用在宫墙外' },
      { name: '宫墙雪', kind: 'attack', power: 1.9, realm: 9, desc: '一剑如雪落宫墙' },
      { name: '金枝令', kind: 'support', power: 1.1, qi: 28, realm: 18, desc: '金枝玉令，为主角回复灵力' },
      { name: '帝女临朝', kind: 'attack', power: 2.3, realm: 27, desc: '帝女之姿，剑压群雄' },
    ],
    join: { hint: '皇城宫墙下遇见她时，可答应带她出宫', stage: 27 },
    desc: '在宫墙下看了十几年灯火的公主。剑是偷偷学的，江湖是偷偷想的。',
    // 道侣专属加成：好感度满百后缔结
    bond: {
      perkName: '金枝同辉',
      perkDesc: '主角气血上限 +12%；凌霜凤仪剑出，锋芒更盛',
      selfHp: 1.25,
      selfAtk: 1.25,
      playerHp: 0.12,
      accent: 'phoenix',
    },
  },
  huo_shanhe: {
    id: 'huo_shanhe',
    name: '霍山河',
    gender: '男',
    title: '皇城 · 退役金吾卫枪教头',
    sprite: 'zhao_tieshan',
    color: '#d8a86a',
    role: '枪客',
    hp: 120,
    atk: 17,
    def: 9,
    growth: { hp: 13, atk: 1.7, def: 0.8 },
    skill: { name: '枪出如龙', kind: 'attack', power: 1.6, desc: '长枪直刺，一往无前' },
    skills: [
      { name: '枪出如龙', kind: 'attack', power: 1.6, realm: 0, desc: '长枪直刺，一往无前' },
      { name: '破军突', kind: 'attack', power: 1.9, realm: 9, desc: '突步破阵，势不可挡' },
      { name: '金枪不倒', kind: 'support', power: 1.2, qi: 24, realm: 18, desc: '枪意护身，为主角回复灵力' },
      { name: '燎原百裂枪', kind: 'attack', power: 2.3, realm: 27, desc: '百裂枪影，燎原焚野' },
    ],
    join: { hint: '在皇城与他交谈后，可邀这位老教头同行', stage: 24 },
    desc: '金吾卫退役教头，一杆铁枪守过皇城三十年。刀山火海里走过，最重同袍之义。',
    // 道侣专属加成：好感度满百后缔结
    bond: {
      perkName: '铁壁同守',
      perkDesc: '主角防御 +15%；山河枪架更稳',
      selfHp: 1.25,
      selfAtk: 1.2,
      playerDef: 0.15,
      accent: 'spear',
    },
  },
  cen_xiao: {
    id: 'cen_xiao',
    name: '岑霄',
    gender: '男',
    title: '十万大山 · 蛊寨猎手',
    sprite: 'shen_mo',
    color: '#8fb898',
    role: '蛊师',
    hp: 105,
    atk: 14,
    def: 6,
    growth: { hp: 12, atk: 1.5, def: 0.6 },
    skill: { name: '引蛊噬敌', kind: 'attack', power: 1.5, desc: '放蛊噬敌，毒影缠身' },
    skills: [
      { name: '引蛊噬敌', kind: 'attack', power: 1.5, realm: 0, desc: '放蛊噬敌，毒影缠身' },
      { name: '雾隐步', kind: 'attack', power: 1.7, realm: 9, desc: '雾中穿行，蛊随人至' },
      { name: '蛊雾回息', kind: 'support', power: 1.1, qi: 26, realm: 18, desc: '蛊雾化息，为主角回复灵力' },
      { name: '万蛊朝宗', kind: 'attack', power: 2.2, realm: 27, desc: '万蛊齐出，山雾皆兵' },
    ],
    join: { hint: '南疆十万大山蛊寨结识后，可邀他同行', stage: 35 },
    desc: '十万大山蛊寨的青年猎手，懂蛊、懂毒、更懂山里的规矩。话少，认死理，认下的人便不会变。',
    // 道侣专属加成：好感度满百后缔结
    bond: {
      perkName: '蛊雾反哺',
      perkDesc: '主角伤敌时吸血 +6%；岑霄出手更狠',
      selfHp: 1.2,
      selfAtk: 1.25,
      playerLifesteal: 0.06,
      accent: 'mist',
    },
  },
};

export const STAGES = [
  {
    title: '山脚来客',
    objective: () => '与村长陆伯交谈',
    hint: '村中广场上那位拄杖的老人，便是青云村村长。',
  },
  {
    title: '谷中采药人',
    objective: () => '前往竹溪谷，寻找采药的苏清月',
    hint: '从村子东口出去，便是竹溪谷。',
  },
  {
    title: '竹溪试炼',
    objective: (s) =>
      `击败竹妖（${Math.min(s.counters.bambooKills, 2)}/2），采集凝露灵草（${Math.min(
        s.counters.lingcaoCollected,
        3,
      )}/3）`,
    hint: '竹妖在谷中游荡；灵草叶尖泛着微光，靠近后按 E 采集。',
  },
  {
    title: '山门与执戟',
    objective: (s) =>
      s.flags.includes('sect_open') ? '入山门，拜见陈执事' : '持太虚玉牌前往太虚山门，通过守卫',
    hint: '太虚山门在青云村北面。',
  },
  {
    title: '演武场试剑',
    objective: () => '在演武场击败剑傀',
    hint: '剑傀就在山门右侧的演武场。若觉吃力，先突破至炼气四层并备好丹药。',
  },
  {
    title: '外门的规矩',
    objective: () => '向陈执事领取外门例课',
    hint: '陈执事在山门大殿前。入门后第一课，是规矩。',
  },
  {
    title: '药圃风波',
    objective: (s) =>
      s.counters.youyaoKills >= 3 ? '药圃已安，回禀陈执事' : `夜里守卫药圃，驱赶鼬妖（${Math.min(s.counters.youyaoKills, 3)}/3）`,
    hint: '药圃在演武场西侧。鼬妖夜里才敢来。',
  },
  {
    title: '藏经阁夜读',
    objective: () => '夜间拜访藏经阁守阁老仆枯桐',
    hint: '藏经阁在大殿东侧。守阁的哑仆，夜里会开门。',
  },
  {
    title: '论剑沈墨',
    objective: () => '与大师兄沈墨切磋一场',
    hint: '沈墨在演武场。胜负不重要，敢出剑才重要。',
  },
  {
    title: '剑冢之秘',
    objective: (s) =>
      s.flags.includes('xuan_rumor')
        ? '夜里前往竹溪谷后山古洞，寻找守剑人'
        : '向大师兄沈墨打听剑冢传闻',
    hint: '沈墨在演武场。古洞在竹溪谷东北角，夜深方有异象。',
  },
  {
    title: '夜访古洞',
    objective: () => '夜入后山古洞，寻找守剑人玄尘子',
    hint: '玄尘子只在夜间现身。可打坐等候夜深，再前往竹溪谷东北的古洞。',
  },
  {
    title: '外冢·万剑埋名',
    objective: () => '击败外冢剑灵，寻回旧物',
    hint: '万剑插地如林，每柄剑下埋着一个名字。剑灵不会退让。',
  },
  {
    title: '外冢·断碑残言',
    objective: () => '研读外冢尽头的断碑',
    hint: '断碑在冢内东侧。碑上刻着三十年前的实录。',
  },
  {
    title: '中冢·剑灵试炼',
    objective: (s) => `连破中冢剑灵（${Math.min(s.counters.midtombJianlingKills, 3)}/3）`,
    hint: '剑灵不语，只以剑问路。三败而不退，亦是答案。',
  },
  {
    title: '中冢·灯影',
    objective: (s) => (s.flags.includes('soul_lamp_found') ? '灯影已见，深入内冢' : '查看回廊深处的青色古灯'),
    hint: '灯焰幽幽，焰心里似乎蜷着一缕白影。',
  },
  {
    title: '内冢·剑魄',
    objective: () => '直面剑魄，断其执念',
    hint: '斩它，不必恨它。备足气血与灵力。',
  },
  {
    title: '冢中余烬',
    objective: (s) => {
      const n = ['relic_lu', 'relic_lin', 'relic_letter'].filter((f) => s.flags.includes(f)).length;
      return n >= 3 ? '三样遗物已寻回，回山门禀报' : `拾起冢中遗物（${n}/3）`;
    },
    hint: '剑魄散去后，内冢深处现出三样遗物。',
  },
  {
    title: '宗主出关',
    objective: () => '回太虚山门，拜见出关的宗主',
    hint: '玄阳真人在大殿前。他等你许久了。',
  },
  {
    title: '旧案真相',
    objective: () => '向宗主问明三十年旧案',
    hint: '冢非冢，剑非剑。有些话，宗主必须亲口说。',
  },
  {
    title: '灯主现踪',
    objective: (s) => (s.stage >= 20 ? '山门已安' : '夜里守卫山门，击退提灯人'),
    hint: '魂灯教的耗子循着剑冢的气味来了。夜里多加小心。',
  },
  {
    title: '灯主伏诛',
    objective: () => '前往太虚大殿，拜见宗主玄阳真人',
    hint: '山门之危已解。宗主还有一事要亲自托付于你。',
  },
  {
    title: '奉命下山',
    objective: () => '回竹溪谷，向苏清月辞行',
    hint: '苏清月在竹溪谷采药。下山前，还有一个人该去道个别。',
  },
  {
    title: '临行平安结',
    objective: () => '离开青云村，从南门前往临江城',
    hint: '沿村中道路向南走，穿过村口即可前往临江城。',
  },
  {
    title: '初入临江',
    objective: (s) => {
      const clues = [
        ['m22_clue_dock', '临江城·码头 (9,9)'],
        ['m22_clue_stele', '断碑林·拓碑人帐篷 (32,9)'],
        ['m22_clue_lake', '云泽湖·夜渔栈桥 (11,22)'],
      ];
      const got = clues.filter(([flag]) => s.flags.includes(flag)).length;
      if (got >= 3) return '三张残记拓片已集齐，前往云泽湖';
      return `打听失踪的剑修，搜集残记拓片（${got}/3）：\n${clues.map(([flag, name]) => `${s.flags.includes(flag) ? '✔' : '·'} ${name}`).join('\n')}`;
    },
    hint: '三处残片位置：临江城码头 (9,9)、断碑林拓碑人帐篷 (32,9)、云泽湖夜渔栈桥 (11,22)。走到坐标附近按 E 调查即可获得拓片；断碑林与云泽湖可从临江城东侧前往。',
  },
  {
    title: '湖心岛·灯下的名字',
    objective: () => '前往云泽湖湖心岛，调查灯巢',
    hint: '三张拓片都指向云泽湖。湖心岛的石龛里，或许藏着失踪者最后的踪迹。',
  },
  {
    title: '边城剑冢疑云',
    objective: () => '前往落雁关，调查妖狼与剑修失踪之事',
    hint: '落雁关已经开放。跟随金色目标箭头到关城点将台，按 E 调查；人类牧魂人与妖狼群会一起围攻，建议备好丹药。',
  },
  ...LATE_STAGES,
  EPILOGUE_STAGE,
];

export const SIDE_QUESTS = [
  {
    id: 'tieshan',
    title: '铁匠的委托',
    minStage: 0,
    maxStage: 10,
    objective: (s) => {
      if (s.side.tieshan >= 2) return '已完成：玄铁剑已重铸';
      if (s.side.tieshan === 1) return `收集妖丹交给赵铁山（${Math.min(s.items.yaodan || 0, 2)}/2）`;
      return '与青云村铁匠赵铁山交谈';
    },
    hint: '妖丹可从竹溪谷的山魈与竹妖身上获得。',
  },
  {
    id: 'abao',
    title: '丢失的纸鸢',
    minStage: 1,
    maxStage: 10,
    objective: (s) => {
      if (s.side.abao >= 2) return '已完成：纸鸢已还给阿宝';
      if (s.side.abao === 1) return '将纸鸢带回给阿宝';
      return '在竹溪谷寻找阿宝的纸鸢';
    },
    hint: '竹溪谷西侧靠近入口的地方，似乎挂着什么东西。',
  },
  {
    id: 'foxlock',
    title: '镜中故人（隐藏）',
    minStage: 0,
    maxStage: 999,
    objective: (s) => {
      if (s.side.foxlock >= 2) return '已完成：同心锁已有新的主人';
      if (s.side.foxlock === 1) {
        if (s.items.gujing) return '把故人遗镜带回给妖市的阿绯';
        return '向忆镜婆赎回「故人遗镜」（需押上一段自己的记忆）';
      }
      return '妖市记忆坊里，有位狐妖每天用记忆换看一眼故人';
    },
    hint: '狐妖守着一段不肯放手的回忆——同心的人，刀山也拆不散。',
    hidden: true,
  },
  {
    id: 'wanhe',
    title: '雾夜狐歌',
    minStage: 1,
    maxStage: 999,
    objective: (s) => {
      if (s.side.wanhe >= 2) return s.flags.includes('wanhe_joined') ? '已完成：苏婉禾与你同行' : '已完成：苏婉禾重获自由';
      if (s.side.wanhe === 1) {
        if (s.flags.includes('wanhe_tyrant_slain')) return '回到苏婉禾身边，告诉她这个消息';
        return '替苏婉禾讨回公道——除掉盘踞狼王谷的灰鬃狼霸';
      }
      return '狼王谷的雾夜里，有人在低声吟唱';
    },
    hint: '一只被狼群欺压的狐妖，守着一段无人记得的恩情。',
  },
  // —— 皇城支线 ——
  {
    id: 'cap_forge',
    title: '百工坊的炉料',
    minStage: 27,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.cap_forge || 0;
      if (p >= 2) return '已完成：炉料已补齐';
      if (p === 1) return `把玄铁交给百工坊坊主鲁九（${Math.min(s.items.xuantie || 0, 3)}/3）`;
      return '与皇城百工坊的坊主鲁九交谈';
    },
    hint: '玄铁可在百工坊与铁匠处购得，强敌身上也会掉落。',
  },
  {
    id: 'cap_herb',
    title: '药铺的急单',
    minStage: 27,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.cap_herb || 0;
      if (p >= 2) return '已完成：急单的灵草已送到';
      if (p === 1) return `把凝露灵草交给南市药铺的沈娘子（${Math.min(s.items.lingcao || 0, 4)}/4）`;
      return '与皇城南市药铺的沈娘子交谈';
    },
    hint: '凝露灵草可在竹溪谷采集，也可在临江、皇城药铺购得。',
  },
  {
    id: 'cap_oil',
    title: '更夫的灯油',
    minStage: 27,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.cap_oil || 0;
      if (p >= 2) return '已完成：更夫一夜没熄灯';
      if (p === 1) return `把妖丹交给更夫老柯（${Math.min(s.items.yaodan || 0, 3)}/3）`;
      return '与皇城更夫老柯交谈';
    },
    hint: '妖丹可从各地妖物身上取得，药铺与拍卖堂偶有出售。',
  },
  {
    id: 'cap_armor',
    title: '宫墙下的旧甲',
    minStage: 27,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.cap_armor || 0;
      if (p >= 2) return '已完成：旧甲补上了两块甲片';
      if (p === 1) return `替老卒雷九凑料（玄铁 ${Math.min(s.items.xuantie || 0, 2)}/2 · 妖丹 ${Math.min(s.items.yaodan || 0, 2)}/2）`;
      return '与宫墙西角的退役老卒雷九交谈';
    },
    hint: '玄铁与妖丹都不难寻，难的是替一个不愿卸甲的人开这个口。',
  },
  {
    id: 'cap_auction',
    title: '拍卖堂的托',
    minStage: 27,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.cap_auction || 0;
      if (p >= 2) return '已完成：一句话送到了';
      if (p === 1) {
        return s.flags.includes('cap_auction_asked') ? '回拍卖堂把鲁九的话带给金算盘' : '去百工坊把金算盘的话带给坊主鲁九';
      }
      return '与皇城拍卖堂的掌柜金算盘交谈';
    },
    hint: '有些话不能写在纸上，只能由人带过去。',
  },
  {
    id: 'princess',
    title: '想闯荡江湖的公主（隐藏）',
    minStage: 27,
    maxStage: 999,
    hidden: true,
    objective: (s) => {
      const p = s.side.princess || 0;
      if (p >= 2) return '已完成：你婉拒了她，她留在宫中';
      if (p === 1) return '已完成：凌霜随你走出了宫墙';
      return '皇城宫墙下，有位不肯认命的公主';
    },
    hint: '她会在你路过宫墙时自己找上来。带不带她，往后的路会不一样。',
  },
  {
    id: 'pri_letter',
    title: '宫墙下的旧灯',
    minStage: 27,
    maxStage: 999,
    show: (s) => (s.side.princess || 0) >= 1,
    objective: (s) => {
      const q = s.side.pri_letter || 0;
      if (q >= 2) return '已完成：旧灯已交到该交的人手里';
      if (q === 1) {
        return s.flags.includes('pri_lamp_taken') ? '把旧灯带回给宫墙守卫韩七' : '到宫墙西角取回那盏旧灯';
      }
      return (s.side.princess || 0) === 1
        ? '与宫墙守卫韩七交谈，听听公主的托付'
        : '与宫墙守卫韩七交谈，问问公主的消息';
    },
    hint: '宫墙西角的墙根下，有一块松动的砖。',
  },
  {
    id: 'cap_anvil',
    title: '学徒的第一炉',
    minStage: 27,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.cap_anvil || 0;
      if (p >= 2) return '已完成：阿七打出了第一块甲片';
      if (p === 1) return `替阿七凑料（妖丹 ${Math.min(s.items.yaodan || 0, 1)}/1 · 玄铁 ${Math.min(s.items.xuantie || 0, 1)}/1）`;
      return '与南城老宅的铁匠学徒阿七交谈';
    },
    hint: '阿七想背着师父试打第一块甲片，缺一点引子和铁料。',
  },
  {
    id: 'cap_medicine',
    title: '药童的顺路单',
    minStage: 27,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.cap_medicine || 0;
      if (p >= 2) return '已完成：南城的药送到了';
      if (p === 1) return `把凝露灵草交给药童小满（${Math.min(s.items.lingcao || 0, 2)}/2）`;
      return '与南城老宅的药童小满交谈';
    },
    hint: '南城巷子深，小满一个人跑不过来。',
  },
  {
    id: 'zongmen_dabi',
    title: '宗门大比',
    minStage: 0,
    maxStage: 999,
    // 筑基期及以上均可认领；对手与奖励按筑基组配置，后续突破不影响已接任务
    available: (s) => (s.realm || 0) >= 9,
    // 炼气期只是尚未达到报名境界，不算永久错过
    notYetAvailable: (s) => (s.realm || 0) < 9,
    objective: (s) => {
      const p = s.side.zongmen_dabi || 0;
      const round = Math.max(0, Math.min(3, s.counters?.dabiRound || 0));
      const wins = Math.max(0, Math.min(3, s.counters?.dabiWins || 0));
      const losses = Math.max(0, Math.min(3, s.counters?.dabiLosses || 0));
      const rank = s.counters?.dabiRank || 0;
      if (p >= 2) return `已完成：宗门大比第 ${rank || '—'} 名，奖励已领取`;
      if (p === 1) {
        if (round >= 3) return `三场比试已结束（${wins} 胜 ${losses} 负），回太虚山门右下方找岳镇山领取名次奖励`;
        return `宗门大比第 ${round + 1}/3 场：回太虚山门右下方找岳镇山安排比试（当前 ${wins} 胜 ${losses} 负）`;
      }
      if ((s.realm || 0) < 9) return '太虚山门右下方的宗门大比擂台，筑基期及以上弟子可报名';
      return '前往太虚山门右下方，找大比执事岳镇山报名';
    },
    hint: '筑基期及以上可报名，对手按筑基组强度生成。共三场比试：三胜为第一名，两胜为第二名，一胜为第三名，全负不入前三。奖金分别为 1000、600、300 灵石；魁首另赠二阶兵刃，次名与第三名赠二阶丹药。所有奖品均不超过筑基期对应的二阶。',
  },
  {
    id: 'tiandao',
    title: '天道道基',
    minStage: 0,
    maxStage: 999,
    // 仅未筑基（炼气期）可领取；已筑基后此支线永久关闭
    available: (s) => (s.realm || 0) < 9,
    missObjective: '已筑基，与天道道基无缘',
    missHint: '天道道基只在筑基之前可领取；一旦自行筑基，道基定型，无法再更改。',
    objective: (s) => {
      const p = s.side.tiandao || 0;
      if (p >= 2) return '已完成：天道道基已成（破境成功率 +5% · 属性 +5%）';
      if (p === 1) {
        return (s.realm || 0) >= 9
          ? '回到太虚山门西北侧弟子居所门前，请玄机老人为你护法凝道'
          : `修为圆满后回到太虚山门弟子居所门前，请玄机老人护法筑基（当前：${REALMS[s.realm]?.name || '炼气'}期）`;
      }
      if ((s.realm || 0) >= 9) return '已筑基，与天道道基无缘';
      return '太虚山门西北侧弟子居所门前，有一位隐世长老';
    },
    hint: '仅炼气期可接取。接取后需回玄机老人处由他护法筑基；天道筑基是最高级别的筑基：破境成功率 +5%，气血、灵力、攻击、防御 +5%。',
  },
  {
    id: 'beast_hunt',
    title: '妖兽森林·清剿妖王',
    minStage: 0,
    maxStage: 999,
    hidden: true,
    objective: (s) => {
      const p = s.side.beast_hunt || 0;
      const kills = Math.min(6, s.counters.beastHuntKills || 0);
      const king = Boolean(s.counters.beastKingSlain);
      if (p >= 3) return '已完成：裂天妖王伏诛，云晚晴已支付报酬';
      if (p === 2 || (kills >= 6 && king)) return '返回太虚山门广场，向云晚晴交付猎杀任务';
      if (p === 1) return `妖兽 ${kills}/6 · 裂天妖王 ${king ? '已诛杀' : '未诛杀'}（深处妖王巢）`;
      if ((s.realm || 0) >= 45) return '前往太虚山门广场，寻找女修云晚晴';
      return '炼虚渡劫后，可在太虚山门广场寻找云晚晴';
    },
    hint: '接受委托后可直接进入妖兽森林，也可之后找云晚晴传送。外围为元婴级，中部为化神级，深处妖王为炼虚级。从南口传送点可返回太虚山门。',
  },
  {
    id: 'chaos',
    title: '混沌金丹',
    minStage: 0,
    maxStage: 999,
    objective: (s) => {
      const p = s.side.chaos || 0;
      if (p >= 2 || s.flags.includes('chaos_golden_core')) return '已完成：混沌金丹已成（气血、灵力、攻击、防御 +2%）';
      if (p === 1) {
        if ((s.realm || 0) >= 18) return '回到剑冢·内冢右上角，请混沌道人重铸混沌金丹';
        if ((s.realm || 0) === 17 && (s.exp || 0) >= (REALMS[17]?.need || 0)) return '回到剑冢·内冢右上角，请混沌道人护法凝成混沌金丹';
        return `将修为提升至筑基九重圆满，再回剑冢·内冢（当前：${REALMS[s.realm]?.name || '筑基'}）`;
      }
      return '前往剑冢·内冢右上角，寻找混沌道人';
    },
    hint: '接取后，筑基九重圆满不会自动结丹；回剑冢内冢右上角找混沌道人完成凝丹。已经结丹者也可请道人重铸。混沌金丹使气血、灵力、攻击、防御永久 +2%。',
  },
];

// 太虚山门「任务堂」悬赏任务：可领取、完成、领取奖励（击杀类按接取后计数，采集类按行囊数量结算）
export const BOUNTY_QUESTS = [
  {
    id: 'b_zhuyiao',
    rank: '炼气',
    minRealm: 0,
    title: '竹溪清妖',
    kind: 'kill',
    target: ['zhuyiao'],
    count: 5,
    desc: '竹溪谷竹妖成灾，采药人不敢下溪。替药圃清出五只，药路便通了。',
    reward: { exp: 60, lingshi: 40, items: { huiqi_dan: 1 } },
  },
  {
    id: 'b_shanxiao',
    rank: '炼气',
    minRealm: 0,
    title: '山魈告急',
    kind: 'kill',
    target: ['shanxiao'],
    count: 3,
    desc: '山魈屡屡袭扰采药人，见人便扑。斩三只，替山门肃清山道。',
    reward: { exp: 80, lingshi: 55, items: { huiqi_dan: 1 } },
  },
  {
    id: 'b_youyao',
    rank: '炼气',
    minRealm: 0,
    title: '鼬妖夜行',
    kind: 'kill',
    target: ['youyao'],
    count: 3,
    desc: '夜里翻药圃的鼬妖，一只也不许留。',
    reward: { exp: 90, lingshi: 60, items: { huiqi_dan: 2 } },
  },
  {
    id: 'b_wolf',
    rank: '炼气',
    minRealm: 0,
    title: '荒原狼患',
    kind: 'kill',
    target: ['wolf'],
    count: 4,
    desc: '落雁关外妖狼成群，戍卒人手不足。替他们分担四只。',
    reward: { exp: 140, lingshi: 90, items: { huiqi_dan: 2 } },
  },
  {
    id: 'b_yaodan',
    rank: '炼气',
    minRealm: 0,
    title: '收集妖丹',
    kind: 'collect',
    item: 'yaodan',
    count: 2,
    desc: '丹房要炼一炉固本丹，还缺两枚妖丹。交来即可。',
    reward: { exp: 120, lingshi: 100, items: { dahuan_dan: 1 } },
  },
  {
    id: 'b_lingcao',
    rank: '炼气',
    minRealm: 0,
    title: '采集凝露草',
    kind: 'collect',
    item: 'lingcao',
    count: 3,
    desc: '药圃的凝露草不够用了，去溪边采三株回来。',
    reward: { exp: 100, lingshi: 70, items: { huiqi_dan: 2 } },
  },
  // —— 筑基级 ——
  {
    id: 'b_jiankui',
    title: '剑傀清点',
    rank: '筑基',
    minRealm: 9,
    kind: 'kill',
    target: ['jiankui'],
    count: 4,
    desc: '剑冢外冢的剑傀失了约束，见活物便刺。清点四具，替守冢人省一趟路。',
    reward: { exp: 180, lingshi: 120, items: { peiyuan_dan: 1 } },
  },
  {
    id: 'b_youhun',
    title: '幽魂夜巡',
    rank: '筑基',
    minRealm: 9,
    kind: 'kill',
    target: ['youhun_denglong'],
    count: 4,
    desc: '幽魂灯笼夜夜飘在后山，弟子不敢起夜。替他们照看四盏。',
    reward: { exp: 200, lingshi: 130, items: { ningshen_dan: 1 } },
  },
  {
    id: 'b_jianling',
    title: '剑灵试锋',
    rank: '筑基',
    minRealm: 9,
    kind: 'kill',
    target: ['jianling'],
    count: 3,
    desc: '外冢剑灵认剑不认人，正好拿来试锋。斩三具，剑意自见长。',
    reward: { exp: 260, lingshi: 160, items: { juqi_dan: 1 } },
  },
  // —— 金丹级 ——
  {
    id: 'b_muhun',
    title: '牧魂余党',
    rank: '金丹',
    minRealm: 18,
    kind: 'kill',
    target: ['human_assassin'],
    count: 4,
    desc: '落雁关外仍有牧魂人游荡，专挑落单旅人下手。替关城清掉四名。',
    reward: { exp: 420, lingshi: 260, items: { tieyu_dan: 1 }, armor: 'ar_bs_gloves' },
  },
  {
    id: 'b_heipao',
    title: '黑袍剑修',
    rank: '金丹',
    minRealm: 18,
    kind: 'kill',
    target: ['human_swordsman'],
    count: 4,
    desc: '黑袍剑修伏在古道劫掠，剑路阴毒，不似正道。斩四名，还道上一个清明。',
    reward: { exp: 450, lingshi: 280, items: { huanghun_dan: 1 }, armor: 'ar_cx_armor' },
  },
  {
    id: 'b_jianpo',
    title: '剑魄残鸣',
    rank: '金丹',
    minRealm: 18,
    kind: 'kill',
    target: ['jianpo'],
    count: 2,
    desc: '冢中剑魄夜夜自鸣，扰得守冢人不能安睡。镇下两缕残魄。',
    reward: { exp: 560, lingshi: 340, items: { qingxuan_dan: 1 } },
  },
  {
    id: 'b_bianjun',
    title: '边军旧怨',
    rank: '金丹',
    minRealm: 18,
    kind: 'kill',
    target: ['human_guard'],
    count: 4,
    desc: '一支没了主将的边军成了匪，沿路设卡收钱。替商队断了这条路。',
    reward: { exp: 500, lingshi: 300, items: { peiyuan_dan: 2 } },
  },
  // —— 元婴级 ——
  {
    id: 'b_bronze',
    title: '青铜旧面',
    rank: '元婴',
    minRealm: 27,
    kind: 'kill',
    target: ['bronze_swordsman'],
    count: 2,
    desc: '论剑台上那两张青铜面又出现了，剑路与太虚同源而偏。摘下它们，问问来处。',
    reward: { exp: 780, lingshi: 480, items: { yuanying_dan: 1, herobook_ts: 1 }, armor: 'ar_zy_helmet' },
  },
  {
    id: 'b_gu',
    title: '噬魂蛊患',
    rank: '元婴',
    minRealm: 27,
    kind: 'kill',
    target: ['gu_worm'],
    count: 5,
    desc: '南疆蛊虫循血而行，雾林里已有人一夜成空。除掉五只，护住巫祭的村寨。',
    reward: { exp: 720, lingshi: 450, items: { longxue_dan: 1, herobook_lx: 1 } },
  },
  {
    id: 'b_corpse',
    title: '行尸灯影',
    rank: '元婴',
    minRealm: 27,
    kind: 'kill',
    target: ['corpse'],
    count: 3,
    desc: '北漠黑沙暴过后，谷中多了一批提灯行走的尸。灭三具，问一句灯从何来。',
    reward: { exp: 900, lingshi: 560, items: { pojing_dan: 1, herobook_dz: 1 }, armor: 'ar_tx_armor' },
  },
  {
    id: 'b_wolfking',
    title: '荒原狼王',
    rank: '元婴',
    minRealm: 27,
    kind: 'kill',
    target: ['wolf_lord'],
    count: 1,
    desc: '落雁关外的狼群又换了新主，商队不敢夜行。取新狼王的首级挂上关墙，替戍卒与行商了结这桩旧患。',
    reward: { exp: 1200, lingshi: 800, items: { yuanying_dan: 2, herobook_fz: 1 }, armor: 'ar_wx_armor' },
  },
  {
    id: 'b_xuanshuang',
    title: '霜甲遗落',
    rank: '金丹',
    minRealm: 18,
    kind: 'kill',
    target: ['human_assassin'],
    count: 6,
    desc: '落雁关外的牧魂人近来披上了霜色重甲，来历不明。斩六名，带一件甲回来交差。',
    reward: { exp: 680, lingshi: 420, items: { tieyu_dan: 1, herobook_sw: 1 }, armor: 'ar_xs_armor' },
  },
  {
    id: 'b_tiangang',
    title: '天罡遗甲',
    rank: '元婴',
    minRealm: 27,
    kind: 'kill',
    target: ['human_assassin'],
    count: 8,
    desc: '任务堂最高一档：牧魂人首领身上那件天罡玄甲，取回来。斩八名，甲自然现。',
    reward: { exp: 1400, lingshi: 900, items: { yuanying_dan: 1, herobook_yz: 1 }, armor: 'ar_tg_armor' },
  },
];

export const TIME_SHICHEN = [
  ['子时', 23, 1],
  ['丑时', 1, 3],
  ['寅时', 3, 5],
  ['卯时', 5, 7],
  ['辰时', 7, 9],
  ['巳时', 9, 11],
  ['午时', 11, 13],
  ['未时', 13, 15],
  ['申时', 15, 17],
  ['酉时', 17, 19],
  ['戌时', 19, 21],
  ['亥时', 21, 23],
];

export function timeInfo(minutes, day = 1) {
  const total = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  let shichen = '子时';
  for (const [name, start, end] of TIME_SHICHEN) {
    if (start < end) {
      if (total / 60 >= start && total / 60 < end) shichen = name;
    } else if (total / 60 >= start || total / 60 < end) {
      shichen = name;
    }
  }
  return {
    total,
    clock: `${hh}:${mm}`,
    shichen,
    label: `第${day}日 · ${shichen}`,
    short: `${hh}:${mm}`,
  };
}

export function isNight(minutes) {
  const total = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return total >= 19 * 60 || total < 5 * 60;
}

export function isDusk(minutes) {
  const total = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return total >= 17 * 60 && total < 19 * 60;
}

export function isDawn(minutes) {
  const total = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  return total >= 5 * 60 && total < 7 * 60;
}

export const MONSTER_SPAWNS = {
  valley: [
    { type: 'zhuyiao', x: 8, y: 16, wander: 3 },
    { type: 'zhuyiao', x: 31, y: 15, wander: 3 },
    { type: 'zhuyiao', x: 30, y: 7, wander: 2.5 },
    { type: 'shanxiao', x: 13, y: 20, wander: 2 },
    { type: 'bamboo_snake', x: 10, y: 18, wander: 2.4, groupId: 'valley_snakes' },
    { type: 'bamboo_snake', x: 29, y: 17, wander: 2.4, groupId: 'valley_snakes' },
    { type: 'wild_boar', x: 15, y: 21, wander: 2.2 },
  ],
  sect: [],
  beast_forest: [
    // 外围：元婴级（target 27）
    { type: 'forest_wolf', x: 25, y: 40, wander: 3, tierOverride: 27, groupId: 'forest_outer_a' },
    { type: 'forest_wolf', x: 29, y: 38, wander: 3, tierOverride: 27, groupId: 'forest_outer_a' },
    { type: 'forest_wolf', x: 37, y: 40, wander: 3, tierOverride: 27, groupId: 'forest_outer_b' },
    { type: 'forest_wolf', x: 41, y: 37, wander: 3, tierOverride: 27, groupId: 'forest_outer_b' },
    { type: 'forest_wolf', x: 23, y: 34, wander: 3, tierOverride: 27 },
    { type: 'forest_wolf', x: 39, y: 33, wander: 3, tierOverride: 27 },
    { type: 'forest_fox', x: 27, y: 39, wander: 3, tierOverride: 27 },
    { type: 'forest_fox', x: 38, y: 35, wander: 3, tierOverride: 27 },
    // 深林：化神级（target 36）
    { type: 'forest_ape', x: 25, y: 26, wander: 2.4, tierOverride: 36, groupId: 'forest_mid_a' },
    { type: 'forest_wolf', x: 28, y: 24, wander: 3, tierOverride: 36, groupId: 'forest_mid_a' },
    { type: 'forest_python', x: 39, y: 24, wander: 2, tierOverride: 36, groupId: 'forest_mid_b' },
    { type: 'forest_ape', x: 42, y: 21, wander: 2.4, tierOverride: 36, groupId: 'forest_mid_b' },
    { type: 'forest_python', x: 24, y: 20, wander: 2, tierOverride: 36 },
    { type: 'forest_ape', x: 39, y: 18, wander: 2.4, tierOverride: 36 },
    { type: 'saber_tiger', x: 35, y: 21, wander: 2.4, tierOverride: 36, groupId: 'forest_tiger' },
    { type: 'demon_bear', x: 28, y: 19, wander: 2, tierOverride: 36 },
    // 妖王巢：炼虚级（target 45）
    { type: 'forest_python', x: 27, y: 11, wander: 1.8, tierOverride: 45, groupId: 'forest_king_guard' },
    { type: 'forest_ape', x: 38, y: 11, wander: 1.8, tierOverride: 45, groupId: 'forest_king_guard' },
    { type: 'forest_king', x: 33, y: 7, wander: 0.8, tierOverride: 45, boss: true, groupId: 'forest_king_guard', beastKing: true },
  ],
  // 后山古洞：玄尘子清修之地，仅有少量循阴气潜入的妖物
  cave: [
    { type: 'youyao', x: 10, y: 11, wander: 2.2 },
    { type: 'shanxiao', x: 20, y: 7, wander: 2 },
    { type: 'youhun_denglong', x: 8, y: 9, wander: 1.8, groupId: 'cave_lanterns' },
    { type: 'youhun_denglong', x: 6, y: 11, wander: 1.8, groupId: 'cave_lanterns' },
  ],
  // 剑冢外冢：残剑与失约束的剑傀游荡，剑灵为主要威胁
  tomb: [
    { type: 'jianling', x: 10, y: 5, wander: 1.8, groupId: 'tomb_swords_a' },
    { type: 'jianling', x: 18, y: 8, wander: 1.8, groupId: 'tomb_swords_a' },
    { type: 'jianling', x: 23, y: 12, wander: 1.6 },
    { type: 'jiankui', x: 6, y: 12, wander: 1.6 },
    { type: 'youhun_denglong', x: 16, y: 16, wander: 1.6 },
    { type: 'youhun_denglong', x: 25, y: 7, wander: 1.6 },
  ],
  // 剑冢中冢：剑灵试炼之地，青灯引魂，幽魂徘徊
  midtomb: [
    { type: 'jianling', x: 20, y: 6, wander: 1.8, groupId: 'midtomb_swords_a' },
    { type: 'jianling', x: 19, y: 14, wander: 1.8, groupId: 'midtomb_swords_b' },
    { type: 'jianling', x: 9, y: 9, wander: 1.8, groupId: 'midtomb_swords_b' },
    { type: 'youhun_denglong', x: 6, y: 12, wander: 1.6 },
    { type: 'youhun_denglong', x: 15, y: 11, wander: 1.6 },
  ],
  linjiang: [{ type: 'shanxiao', x: 9, y: 9, wander: 2 }, { type: 'jianling', x: 31, y: 9, wander: 2 }, { type: 'blade_bandit', x: 12, y: 11, wander: 2.2 }],
  stele_forest: [{ type: 'youhun_denglong', x: 12, y: 8, wander: 1.5 }, { type: 'jianling', x: 25, y: 15, wander: 2 }, { type: 'bone_archer', x: 16, y: 10, wander: 1.8, groupId: 'stele_bone' }, { type: 'blood_bat', x: 28, y: 12, wander: 2.4 }],
  lake: [{ type: 'youyao', x: 21, y: 11, wander: 2 }, { type: 'shanxiao', x: 17, y: 18, wander: 1.5 }, { type: 'poison_toad', x: 29, y: 16, wander: 1.5 }],
  pass: [
    // 关外荒原：成群妖狼（同 groupId 的怪物会一起进入战斗）
    { type: 'wolf', x: 13, y: 23, wander: 3, groupId: 'pass_wolves_a' },
    { type: 'wolf', x: 11, y: 25, wander: 3, groupId: 'pass_wolves_a' },
    { type: 'wolf', x: 15, y: 25, wander: 3, groupId: 'pass_wolves_a' },
    // 东侧猎群：牧魂人驱使妖狼围猎
    { type: 'human_assassin', x: 38, y: 21, wander: 2.5, groupId: 'pass_hunters' },
    { type: 'wolf', x: 36, y: 25, wander: 3, groupId: 'pass_hunters' },
    { type: 'wolf', x: 38, y: 24, wander: 3, groupId: 'pass_hunters' },
    // 狼主巢：狼王携两只妖狼守巢
    { type: 'wolf_lord', x: 28, y: 24, wander: 2, groupId: 'pass_den' },
    { type: 'wolf', x: 26, y: 24, wander: 2, groupId: 'pass_den' },
    { type: 'wolf', x: 31, y: 25, wander: 2, groupId: 'pass_den' },
    // 零散游荡敌人
    { type: 'human_assassin', x: 6, y: 17, wander: 2 },
    { type: 'shanxiao', x: 17, y: 20, wander: 2.5 },
    { type: 'jianling', x: 20, y: 24, wander: 2 },
    { type: 'youhun_denglong', x: 35, y: 15, wander: 1.5 },
    { type: 'blade_bandit', x: 15, y: 21, wander: 2.2 },
  ],
  capital: [{ type: 'jianling', x: 21, y: 8, wander: 1.5 }, { type: 'youhun_denglong', x: 21, y: 15, wander: 1.5 }, { type: 'blood_cultivator', x: 24, y: 12, wander: 1.8 }],
  swordpool: [{ type: 'jianling', x: 21, y: 16, wander: 2 }, { type: 'youhun_denglong', x: 9, y: 20, wander: 1.5 }, { type: 'stone_golem', x: 25, y: 18, wander: 1.4 }],
  nanjiang: [{ type: 'youyao', x: 20, y: 7, wander: 2 }, { type: 'shanxiao', x: 25, y: 15, wander: 2 }, { type: 'poison_toad', x: 17, y: 10, wander: 1.6, groupId: 'nanjiang_toads' }, { type: 'gu_worm', x: 18, y: 11, wander: 2.2, groupId: 'nanjiang_toads' }],
  beimo: [{ type: 'shanxiao', x: 32, y: 9, wander: 2.5 }, { type: 'youhun_denglong', x: 20, y: 17, wander: 1.5 }, { type: 'frost_wolf', x: 27, y: 13, wander: 2.6, groupId: 'beimo_wolves' }, { type: 'frost_wolf', x: 29, y: 15, wander: 2.6, groupId: 'beimo_wolves' }],
  zhongzhou: [{ type: 'jianling', x: 33, y: 16, wander: 2 }, { type: 'jiankui', x: 9, y: 17, wander: 1.5 }, { type: 'stone_golem', x: 13, y: 14, wander: 1.4 }, { type: 'void_assassin', x: 30, y: 11, wander: 2 }],
  eastsea: [{ type: 'youhun_denglong', x: 20, y: 20, wander: 1.5 }, { type: 'youyao', x: 21, y: 9, wander: 2 }, { type: 'abyss_fish', x: 26, y: 17, wander: 2 }, { type: 'abyss_fish', x: 30, y: 12, wander: 2 }],
  diling: [{ type: 'jianling', x: 21, y: 11, wander: 2 }, { type: 'youhun_denglong', x: 34, y: 19, wander: 1.5 }, { type: 'soul_priest', x: 28, y: 15, wander: 1.6 }, { type: 'bone_archer', x: 15, y: 18, wander: 1.8 }],
  ladder: [{ type: 'jianling', x: 20, y: 13, wander: 2 }, { type: 'youhun_denglong', x: 11, y: 3, wander: 1.5 }, { type: 'thunder_roc', x: 25, y: 9, wander: 2.2 }, { type: 'void_assassin', x: 16, y: 7, wander: 2 }],
  // 剑冢内冢：剑魄战场之外仍有剑灵与引魂灯徘徊；剑魄任务怪由阶段逻辑单独刷新
  innertomb: [
    { type: 'jianling', x: 10, y: 13, wander: 1.6, groupId: 'innertomb_swords_a' },
    { type: 'jianling', x: 18, y: 13, wander: 1.6, groupId: 'innertomb_swords_a' },
    { type: 'youhun_denglong', x: 19, y: 16, wander: 1.5 },
    { type: 'youhun_denglong', x: 5, y: 17, wander: 1.5 },
  ],
};

export const CHESTS = {
  village: [{ id: 'village_1', x: 35, y: 21, loot: { lingshi: 30 } }],
  valley: [{ id: 'valley_1', x: 6, y: 4, loot: { huiqi_dan: 1, lingcao: 1 } }],
  cave: [{ id: 'cave_1', x: 20, y: 12, loot: { huiqi_dan: 2, lingshi: 20 } }],
  tomb: [{ id: 'tomb_1', x: 26, y: 17, loot: { lingshi: 80, xuantie: 1 } }],
  midtomb: [{ id: 'midtomb_1', x: 12, y: 13, loot: { lingshi: 60, peiyuan_dan: 1 } }],
  linjiang: [{ id: 'linjiang_1', x: 35, y: 6, loot: { lingshi: 50, huiqi_dan: 1 } }],
  stele_forest: [{ id: 'stele_forest_1', x: 32, y: 9, loot: { lingshi: 55, peiyuan_dan: 1 } }],
  lake: [{ id: 'lake_1', x: 35, y: 5, loot: { lingshi: 60, huiqi_dan: 1 } }],
  pass: [{ id: 'pass_1', x: 31, y: 12, loot: { lingshi: 65, jinkuang_yao: 1 } }],
  capital: [{ id: 'capital_1', x: 36, y: 7, loot: { lingshi: 80, peiyuan_dan: 1 } }],
  swordpool: [{ id: 'swordpool_1', x: 34, y: 12, loot: { lingshi: 100, huiqi_dan: 2 } }],
  nanjiang: [{ id: 'nanjiang_1', x: 39, y: 22, loot: { lingshi: 110, peiyuan_dan: 1 } }],
  beimo: [{ id: 'beimo_1', x: 38, y: 5, loot: { lingshi: 120, huiqi_dan: 2 } }],
  zhongzhou: [{ id: 'zhongzhou_1', x: 38, y: 25, loot: { lingshi: 140, peiyuan_dan: 2 } }],
  eastsea: [{ id: 'eastsea_1', x: 38, y: 14, loot: { lingshi: 160, huiqi_dan: 2 } }],
  diling: [{ id: 'diling_1', x: 9, y: 24, loot: { lingshi: 180, peiyuan_dan: 2 } }],
  ladder: [{ id: 'ladder_1', x: 29, y: 8, loot: { lingshi: 220, huiqi_dan: 3 } }],
  innertomb: [{ id: 'innertomb_1', x: 6, y: 15, loot: { lingshi: 90, peiyuan_dan: 1 } }],
};

// 空旷区域的本地讨伐：怪物复用 MONSTERS 与地图档位缩放；safe 区域只挂悬赏牌，不刷敌。
// 未单独配置的后期野外图由 engine 的 ensureRegionalContent 使用默认生态补全。
export const REGIONAL_CONTENT = {
  lingbo: { name: '灵泊古镇', safe: true, board: { x: 20, y: 16 }, target: ['youyao', 'youhun_denglong'], targetName: '城外妖物与幽魂', count: 5 },
  yao_he: { name: '妖河谷', types: ['yao_rider', 'yao_berserker', 'yao_zhanshuai'], count: 8, boss: { type: 'yao_zhanshuai', name: '覆河妖将', scale: 1.8 } },
  zhenyao: { name: '镇妖关', types: ['yao_rider', 'yao_berserker'], count: 6, boss: { type: 'yao_zhanshuai', name: '断后妖帅', scale: 1.8 } },
  guifeng: { name: '鬼烽原', types: ['youhun_denglong', 'human_assassin', 'blood_cultivator', 'soul_priest', 'yao_berserker'], count: 8, boss: { type: 'shadow_self', name: '烽原心魔', scale: 1.7 } },
  jiuding: { name: '九州会盟台', types: ['human_assassin', 'blade_bandit', 'void_assassin', 'jianling'], count: 6, boss: { type: 'human_assassin', name: '劫盟刺客统领', scale: 2.2 } },
  diling_village: { name: '帝陵役夫村', safe: true, board: { x: 20, y: 15 }, target: ['jianling', 'youhun_denglong'], targetName: '陵中剑灵与幽魂', count: 5 },
  lingbo_market: { name: '灵泊灯市', safe: true, board: { x: 20, y: 15 }, target: ['youhun_denglong'], targetName: '作祟幽魂', count: 5 },
  lingbo_yamen: { name: '灵泊旧城官署', safe: true, board: { x: 20, y: 15 }, target: ['human_assassin'], targetName: '城外刺客', count: 5 },
  yao_upstream: { name: '妖河上游水寨', types: ['yao_rider', 'yao_berserker', 'yao_zhanshuai'], count: 7, boss: { type: 'yao_zhanshuai', name: '水寨大当家', scale: 1.8 } },
  yao_memory: { name: '妖市记忆坊', types: ['youyao', 'youhun_denglong'], count: 5, boss: { type: 'youhun_denglong', name: '记忆坊主·魇魂', scale: 2.4 } },
  refugee_camp: { name: '关外难民营', safe: true, board: { x: 20, y: 15 }, target: ['wolf', 'yao_rider'], targetName: '袭营妖物', count: 6 },
  joint_court: { name: '九州共审庭', safe: true, board: { x: 20, y: 15 }, target: ['human_assassin'], targetName: '劫庭刺客', count: 5 },
  bone_market: { name: '鬼烽骨市', types: ['youhun_denglong', 'human_assassin'], count: 6, boss: { type: 'human_assassin', name: '骨市掌柜', scale: 2.2 } },
  thunder_platform: { name: '天梯雷云台', types: ['thunder_guard', 'thunder_roc', 'jianling'], count: 7, boss: { type: 'thunder_guard', name: '雷台守关神将', scale: 1.8 } },
  river_ferry: { name: '天梯界河彼岸', types: ['thunder_guard', 'abyss_fish', 'human_assassin'], count: 7, boss: { type: 'thunder_guard', name: '界河渡厄使', scale: 1.8 } },
  lingbo_undercity: { name: '灵泊·沉城旧巷', types: ['youhun_denglong', 'blood_bat', 'soul_priest', 'human_assassin'], count: 7, boss: { type: 'youhun_denglong', name: '沉城提灯人', scale: 2.4 } },
  yao_deep_valley: { name: '妖河·幽谷水道', types: ['yao_rider', 'yao_berserker', 'poison_toad', 'abyss_fish', 'youyao'], count: 7, boss: { type: 'yao_zhanshuai', name: '幽谷沼主', scale: 1.8 } },
  pass_wolfcourt: { name: '落雁关·狼王谷', types: ['wolf', 'frost_wolf', 'wolf_lord'], count: 6, boss: { type: 'wolf_lord', name: '青丘灰狼祖', scale: 1.8 } },
  capital_archives: { name: '皇城·镇邪司', types: ['youhun_denglong', 'bone_archer', 'blood_cultivator', 'jiankui'], count: 6, boss: { type: 'jiankui', name: '镇邪铜傀', scale: 2 } },
  linjiang_wharf: { name: '临江·漕工码头', types: ['youyao', 'blade_bandit', 'human_assassin'], count: 6, boss: { type: 'human_assassin', name: '漕帮叛首', scale: 2.2 } },
  swordpool_farewell: { name: '剑池·归水门', types: ['jianling', 'stone_golem'], count: 5, boss: { type: 'jianling', name: '守门剑痴', scale: 2.4 } },
  nanjiang_saintess: { name: '南疆·圣女谷', types: ['youyao', 'poison_toad', 'shanxiao'], count: 6, boss: { type: 'youyao', name: '蛊林妖姬', scale: 2.4 } },
  nanjiang_northroad: { name: '南疆·北道古寨', types: ['shanxiao', 'blade_bandit', 'human_assassin'], count: 6, boss: { type: 'human_assassin', name: '古寨寨主', scale: 2.2 } },
  beimo_tablets: { name: '北漠·无相碑林', types: ['youhun_denglong', 'bone_archer', 'frost_wolf', 'shanxiao'], count: 6, boss: { type: 'youhun_denglong', name: '无相碑灵', scale: 2.4 } },
  zhongzhou_puppets: { name: '中州·世家傀坊', types: ['jiankui', 'stone_golem', 'void_assassin', 'jianling'], count: 6, boss: { type: 'jiankui', name: '傀坊主傀', scale: 2 } },
  eastsea_ancestor: { name: '东海·魂灯祖庭', types: ['youhun_denglong', 'abyss_fish', 'soul_priest', 'youyao'], count: 6, boss: { type: 'youhun_denglong', name: '祖庭守灯魂', scale: 2.4 } },
  diling_letters: { name: '帝陵·家书局', types: ['jianling', 'bone_archer', 'soul_priest', 'youhun_denglong'], count: 5, boss: { type: 'youhun_denglong', name: '家书执念', scale: 2.4 } },
  jiuding_commoners: { name: '九州·寒门议盟', types: ['human_assassin'], count: 5, boss: { type: 'human_assassin', name: '议盟刺客统领', scale: 2.2 } },
  guifeng_prison: { name: '鬼烽·断桥秘牢', types: ['youhun_denglong', 'human_assassin'], count: 6, boss: { type: 'human_assassin', name: '秘牢典狱长', scale: 2.2 } },
};

export function itemName(id) {
  return ITEMS[id]?.name || id;
}
