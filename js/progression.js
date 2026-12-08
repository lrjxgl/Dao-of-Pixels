import {
  WEAPON_TIER_CONTENT, PILL_TIER_CONTENT, FORMATION_TIER_CONTENT, ARMOR_TIER_CONTENT, ARMOR_SETS, ARMOR_SLOTS, armorSetBonusStats, ITEM_TIERS,
  PROFESSION_RANKS, PROFESSION_XP, requiredProfessionLevel, GEMS, gemForTier,
  FORGE_MATERIALS, forgeMaterialForTier,
} from './tier_content.js';
import { HEROES, DEFAULT_HERO, HERO_WEAPON_KINDS } from './heroes.js';

export { PROFESSION_RANKS, PROFESSION_XP, requiredProfessionLevel, tierMeta, gradeName, ARMOR_SETS, ARMOR_SLOTS, armorSetBonusStats } from './tier_content.js';

export const WEAPON_QUALITIES = {
  common: { name: '凡品', color: '#aeb8c8', mult: 1, synthCost: 120 },
  fine: { name: '上品', color: '#79c98a', mult: 1.35, synthCost: 260 },
  rare: { name: '珍品', color: '#69aee8', mult: 1.8, synthCost: 520 },
  epic: { name: '极品', color: '#b987e8', mult: 2.4, synthCost: 980 },
  legend: { name: '传世', color: '#efb95f', mult: 3.2, synthCost: 1800 },
  mythic: { name: '仙品', color: '#f17f9f', mult: 4.3, synthCost: 0 },
};

export const WEAPONS = { ...WEAPON_TIER_CONTENT };

// 百工坊成品兵器相对基础图谱价的店铺加价；出售、强化等仍使用原基础价。
export const BAIGONG_WEAPON_PRICE_MULTIPLIER = 5;

export function baigongPrice(kind, def) {
  const base = Number(def?.price) > 0 ? Number(def.price) : kind === 'pill' ? 80 : 100;
  if (kind !== 'weapon') return base;
  const qualityScale = 1 + (Number(def?.grade) || 0) * 0.18;
  return Math.round(base * qualityScale * BAIGONG_WEAPON_PRICE_MULTIPLIER);
}

// 旧品类与八系适修武器的兼容映射。
const WEAPON_KIND_ALIASES = { 匕: '匕首', 匕首: '匕首', 戟: '枪', 枪: '枪', 斧: '刀', 刀: '刀', 鞭: '杖', 杖: '杖', 剑: '剑', 棍: '棍', 爪: '爪', 弓: '弓' };
export function weaponKind(templateOrId) {
  const def = typeof templateOrId === 'string' ? WEAPONS[templateOrId] : templateOrId;
  return WEAPON_KIND_ALIASES[def?.kind] || def?.kind || null;
}
export function heroDefinition(heroId) {
  return HEROES[heroId] || HEROES[DEFAULT_HERO];
}
export function heroWeaponKind(heroId) {
  return heroDefinition(heroId).weapon || '剑';
}
export function heroAttackType(heroId) {
  return heroDefinition(heroId).attackType || 'physical';
}
export function weaponUsableByHero(templateOrId, heroId) {
  const kind = weaponKind(templateOrId);
  return Boolean(kind) && kind === heroWeaponKind(heroId);
}

// 每阶优先低品两档；某系若没有低品图谱，仍至少保留一件可掉落兵器。
export function heroWeaponsOfTier(tier, maxGrade = 1) {
  const value = Math.min(9, Math.max(1, Number(tier) || 1));
  const candidates = Object.values(WEAPONS).filter((def) => def.tier === value);
  return HERO_WEAPON_KINDS.flatMap((kind) => {
    const sameKind = candidates.filter((def) => weaponKind(def) === kind)
      .sort((a, b) => a.grade - b.grade || a.id.localeCompare(b.id));
    const lowGrade = sameKind.filter((def) => def.grade <= maxGrade).slice(0, 2);
    return (lowGrade.length ? lowGrade : sameKind.slice(0, 1)).map((def) => def.id);
  });
}

// 补齐杖、棍、爪各阶图谱。属性沿用同阶兵器基准，分别偏向灵力、气血/防御与会心。
const NEW_WEAPON_SERIES = {
  zhang: {
    name: ['青木门杖', '灵泉杖', '丹霞杖', '紫霄灵杖', '焚天法杖', '太虚道杖', '传世·山河杖', '准帝·镇魔杖', '万象帝杖'],
    kind: '杖',
    extra: (tier) => ({ qi: Math.round((4 + tier * tier * 9) * 1.25), ...(tier >= 4 ? { atk: tier * 8 } : {}) }),
  },
  gun: {
    name: ['铁木棍', '裂石棍', '伏魔棍', '镇岳棍', '盘龙棍', '破军棍', '传世·镇世棍', '准帝·定天棍', '天罡帝棍'],
    kind: '棍',
    extra: (tier) => ({ hp: Math.round(10 * tier ** 2.15), def: Math.round(2 + tier * tier * 1.35) }),
  },
  zhua: {
    name: ['铁爪', '幽魂爪', '裂风爪', '幽冥爪', '血煞爪', '九转魔爪', '传世·碎星爪', '准帝·弑道爪', '修罗帝爪'],
    kind: '爪',
    extra: (tier) => ({ crit: Math.round(Math.min(0.3, 0.04 + tier * 0.025) * 100) / 100 }),
  },
};
const WEAPON_GRADE_COUNT = [4, 4, 4, 4, 4, 4, 2, 4, 2];
const weaponRowsByTierGrade = new Map(Object.values(WEAPONS).map((def) => [`${def.tier}:${def.grade}`, def]));
for (const [series, config] of Object.entries(NEW_WEAPON_SERIES)) {
  for (let tier = 1; tier <= 9; tier += 1) {
    for (let grade = 0; grade < WEAPON_GRADE_COUNT[tier - 1]; grade += 1) {
      const anchor = weaponRowsByTierGrade.get(`${tier}:${grade}`) || weaponRowsByTierGrade.get(`${tier}:0`);
      if (!anchor) continue;
      const id = `${series}_t${tier}g${grade}`;
      const atk = Math.round(anchor.base.atk * (series === 'zhang' ? 0.95 : series === 'gun' ? 0.98 : 1.02));
      const custom = config.extra(tier);
      const gradeExtra = grade > 0 && anchor.base.crit && !custom.crit ? { crit: anchor.base.crit } : {};
      WEAPONS[id] = {
        ...anchor,
        id,
        name: `${config.name[tier - 1]}${grade ? `·${['下品', '中品', '上品', '极品'][grade]}` : ''}`,
        kind: config.kind,
        base: { ...custom, atk: atk + (custom.atk || 0), ...gradeExtra },
      };
    }
  }
}

// 旧武器库中刀、匕的高阶缺阶：补同系基础图谱，保证每条道途都能连续养成至九阶。
const FILL_WEAPONS = [
  ['dao_t1g0', '锈铁刀', '刀', 1, 0, 7, { def: 1 }],
  ['bishou_t1g0', '短匕', '匕首', 1, 0, 7, { crit: 0.03 }],
  ['qiang_t1g0', '白蜡杆枪', '枪', 1, 0, 8, { qi: 2 }],
  ['gong_t1g0', '猎弓', '弓', 1, 0, 7, { crit: 0.04 }],
  ['dao_t7g0', '传世·镇岳刀', '刀', 7, 0, 330, { hp: 480, def: 60 }],
  ['dao_t9g0', '太虚帝刀', '刀', 9, 0, 860, { hp: 1600, def: 150 }],
  ['bishou_t4g0', '暗影灵匕', '匕首', 4, 0, 58, { crit: 0.12 }],
  ['bishou_t5g0', '幽冥刺', '匕首', 5, 0, 98, { crit: 0.16 }],
  ['bishou_t7g0', '传世·无影匕', '匕首', 7, 0, 335, { crit: 0.22 }],
  ['bishou_t9g0', '修罗帝匕', '匕首', 9, 0, 850, { crit: 0.32 }],
];
for (const [id, name, kind, tier, grade, atk, extra] of FILL_WEAPONS) {
  if (WEAPONS[id]) continue;
  const anchor = weaponRowsByTierGrade.get(`${tier}:${grade}`) || weaponRowsByTierGrade.get(`${tier}:0`);
  WEAPONS[id] = { ...anchor, id, name, kind, tier, grade, base: { atk, ...extra } };
}
// 每个类型在每一阶至少有一个基础图谱，供掉落、商店与同系升品使用。
for (const kind of HERO_WEAPON_KINDS) {
  for (let tier = 1; tier <= 9; tier += 1) {
    if (Object.values(WEAPONS).some((def) => def.tier === tier && weaponKind(def) === kind)) continue;
    const anchor = weaponRowsByTierGrade.get(`${tier}:0`);
    if (!anchor) continue;
    const id = `${kind}_t${tier}_base`;
    WEAPONS[id] = { ...anchor, id, name: `${anchor.name.replace(/剑|刀|匕|戟|枪|弓|斧|鞭/g, '')}${kind}`, kind, grade: 0 };
  }
}

export const ARMORS = { ...ARMOR_TIER_CONTENT };

export const FORMATIONS = { ...FORMATION_TIER_CONTENT };

// 阵法时效（游戏内天数）：所有阵图统一为半天，不随类型或品阶变化。
export function formationDurationDays() {
  // 所有阵图（防御塔、主动阵、属性阵）统一有效半个游戏日。
  return 0.5;
}

export const PROFESSIONS = {
  alchemist: { name: '炼丹师', title: '丹霞散人', desc: '炼制恢复与增益丹药。', fee: 180, skill: '炼丹', ranks: PROFESSION_RANKS.alchemist },
  formation_master: { name: '阵法师', title: '布阵先生', desc: '铭刻阵图，获得常驻战斗增益。', fee: 240, skill: '布阵', ranks: PROFESSION_RANKS.formation_master },
  artificer: { name: '炼器师', title: '铸剑宗师', desc: '锻造武器、强化兵器与合成进阶。', fee: 200, skill: '炼器', ranks: PROFESSION_RANKS.artificer },
};

// 拜师功法：各匠师只传授自己门下的技艺，无需要诀，只需拜师礼
export const PROFESSION_MANUALS = {
  artificer: { teacher: '铁匠赵铁山' },
  alchemist: { teacher: '丹师慕言' },
  formation_master: { teacher: '藏经阁守阁人枯桐' },
};

// 功法秘笈：自行参悟功法（learnGongfa）必须持有对应秘笈
export const MIJI_OF = {
  danhuo_jue: 'miji_danhuo_jue',
  qingmu_huan: 'miji_qingmu_huan',
  liuyun_shen: 'miji_liuyun_shen',
  zhenwei: 'miji_zhenwei',
  zhu_ji_ming: 'miji_zhu_ji_ming',
  liehuo_lianhuan: 'miji_liehuo_lianhuan',
  zhanlei_yi: 'miji_zhanlei_yi',
  taiyi_jian: 'miji_taiyi_jian',
};

export const MIJI_SCHOOLS = {
  artificer: ['zhu_ji_ming', 'liehuo_lianhuan'],
  alchemist: ['danhuo_jue', 'qingmu_huan'],
  formation_master: ['liuyun_shen', 'zhenwei', 'zhanlei_yi', 'taiyi_jian'],
};

export const MIJI_LIST = Object.keys(MIJI_OF);

// 隐藏探索类主线任务：秘笈掉率更高
export const HIDDEN_TASK_IDS = new Set([10, 12, 13, 95, 96, 97, 102]);

export const RECIPES = {
  huiqi_dan: { name: '回气丹', profession: 'alchemist', output: { type: 'item', id: 'huiqi_dan', count: 2 }, cost: 30, xp: 5, materials: { lingcao: 2 } },
  peiyuan_dan: { name: '培元丹', profession: 'alchemist', output: { type: 'item', id: 'peiyuan_dan' }, cost: 55, xp: 10, materials: { lingcao: 3, yaodan: 1 } },
  lianqi_dan: { name: '炼气丹', profession: 'alchemist', output: { type: 'item', id: 'lianqi_dan' }, cost: 70, xp: 12, materials: { lingcao: 3, yaodan: 2 } },
  ningshen_dan: { name: '凝神丹', profession: 'alchemist', output: { type: 'item', id: 'ningshen_dan' }, cost: 60, xp: 8, materials: { lingcao: 2, deng_xin: 1 } },
  guiling_dan: { name: '龟灵丹', profession: 'alchemist', output: { type: 'item', id: 'guiling_dan' }, cost: 110, xp: 16, materials: { yaodan: 3, deng_xin: 1 } },
  juqi_dan: { name: '聚气丹', profession: 'alchemist', output: { type: 'item', id: 'juqi_dan' }, cost: 140, xp: 20, materials: { lingcao: 4, yaodan: 2, xuantie: 1 } },
  tieyu_dan: { name: '铁骨丹', profession: 'alchemist', output: { type: 'item', id: 'tieyu_dan' }, cost: 160, xp: 22, materials: { xuantie: 2, yaodan: 2 } },
  huanghun_dan: { name: '还魂丹', profession: 'alchemist', output: { type: 'item', id: 'huanghun_dan' }, cost: 240, xp: 30, materials: { deng_xin: 2, yaodan: 4, lingcao: 4 } },
  qingmu_zhen: { name: '青木阵图', profession: 'formation_master', output: { type: 'formation', id: 'qingmu_zhen' }, cost: 100, xp: 12, materials: { lingcao: 3, xuantie: 1 } },
  liuyun_zhen: { name: '流云阵图', profession: 'formation_master', output: { type: 'formation', id: 'liuyun_zhen' }, cost: 150, xp: 18, materials: { yaodan: 2, deng_xin: 1 } },
  tiemian_zhen: { name: '铁面阵图', profession: 'formation_master', output: { type: 'formation', id: 'tiemian_zhen' }, cost: 220, xp: 25, materials: { xuantie: 4, yaodan: 2 } },
  liehuo_zhen: { name: '烈火阵图', profession: 'formation_master', output: { type: 'formation', id: 'liehuo_zhen' }, cost: 320, xp: 35, materials: { yaodan: 4, deng_xin: 2 } },
  zhanlei_zhen: { name: '斩雷阵图', profession: 'formation_master', output: { type: 'formation', id: 'zhanlei_zhen' }, cost: 520, xp: 50, materials: { xuantie: 5, yaodan: 5, deng_xin: 2 } },
  iron_sword: { name: '锻造青云铁剑', profession: 'artificer', output: { type: 'weapon', id: 'iron_sword' }, cost: 50, xp: 8, materials: { xuantie: 2 } },
  green_sword: { name: '锻造青竹剑', profession: 'artificer', output: { type: 'weapon', id: 'green_sword' }, cost: 75, xp: 10, materials: { xuantie: 2, lingcao: 2 } },
  liuyun_sword: { name: '锻造流云剑', profession: 'artificer', output: { type: 'weapon', id: 'liuyun_sword' }, cost: 180, xp: 20, materials: { xuantie: 4, yaodan: 2 } },
  beidi_sword: { name: '锻造北戍剑', profession: 'artificer', output: { type: 'weapon', id: 'beidi_sword' }, cost: 360, xp: 32, materials: { xuantie: 6, yaodan: 3 } },
  minghong_sword: { name: '锻造鸣鸿剑', profession: 'artificer', output: { type: 'weapon', id: 'minghong_sword' }, cost: 520, xp: 42, materials: { xuantie: 8, yaodan: 5, deng_xin: 1 } },
  // 护具打造（头冠 / 护甲 / 护手）
  // 护具打造：仅炼器堂在售部件可打造，任务与掉落部件需自行争取
  ar_qy_helmet: { name: '打造青云束发冠', profession: 'artificer', level: 4, output: { type: 'armor', id: 'ar_qy_helmet' }, cost: 800, xp: 30, materials: { xuantie: 4, yaodan: 2 } },
  ar_qy_armor: { name: '打造青云布甲', profession: 'artificer', level: 4, output: { type: 'armor', id: 'ar_qy_armor' }, cost: 950, xp: 34, materials: { xuantie: 5, yaodan: 2 } },
  ar_cx_helmet: { name: '打造赤霄战盔', profession: 'artificer', level: 5, output: { type: 'armor', id: 'ar_cx_helmet' }, cost: 1600, xp: 40, materials: { xuantie: 7, yaodan: 4, deng_xin: 1 } },
  ar_bs_helmet: { name: '打造北戍铁盔', profession: 'artificer', level: 6, output: { type: 'armor', id: 'ar_bs_helmet' }, cost: 2400, xp: 48, materials: { xuantie: 8, yaodan: 5, deng_xin: 1 } },
  ar_bs_armor: { name: '打造北戍重甲', profession: 'artificer', level: 6, output: { type: 'armor', id: 'ar_bs_armor' }, cost: 2800, xp: 54, materials: { xuantie: 10, yaodan: 6, deng_xin: 1 } },
  ar_zy_armor: { name: '打造镇岳玄甲', profession: 'artificer', level: 7, output: { type: 'armor', id: 'ar_zy_armor' }, cost: 3400, xp: 64, materials: { xuantie: 11, yaodan: 8, deng_xin: 2 } },
  ar_tx_helmet: { name: '打造太虚道冠', profession: 'artificer', level: 8, output: { type: 'armor', id: 'ar_tx_helmet' }, cost: 3600, xp: 88, materials: { xuantie: 12, yaodan: 10, deng_xin: 5 } },
  ar_wx_gloves: { name: '打造万相护手', profession: 'artificer', level: 9, output: { type: 'armor', id: 'ar_wx_gloves' }, cost: 5800, xp: 110, materials: { xuantie: 16, yaodan: 14, deng_xin: 8 } },
  ar_jf_gloves: { name: '打造疾风护手', profession: 'artificer', level: 4, output: { type: 'armor', id: 'ar_jf_gloves' }, cost: 780, xp: 30, materials: { xuantie: 4, yaodan: 2 } },
  ar_xs_helmet: { name: '打造玄霜冠', profession: 'artificer', level: 5, output: { type: 'armor', id: 'ar_xs_helmet' }, cost: 1650, xp: 41, materials: { xuantie: 7, yaodan: 4, deng_xin: 1 } },
  ar_xs_gloves: { name: '打造玄霜护手', profession: 'artificer', level: 5, output: { type: 'armor', id: 'ar_xs_gloves' }, cost: 1500, xp: 38, materials: { xuantie: 7, yaodan: 4 } },
  ar_zy_boots: { name: '打造镇岳战靴', profession: 'artificer', level: 7, output: { type: 'armor', id: 'ar_zy_boots' }, cost: 2900, xp: 58, materials: { xuantie: 10, yaodan: 7, deng_xin: 2 } },
  ar_tg_helmet: { name: '打造天罡冠', profession: 'artificer', level: 9, output: { type: 'armor', id: 'ar_tg_helmet' }, cost: 6600, xp: 116, materials: { xuantie: 17, yaodan: 15, deng_xin: 8 } },
  ar_tg_gloves: { name: '打造天罡护手', profession: 'artificer', level: 9, output: { type: 'armor', id: 'ar_tg_gloves' }, cost: 6000, xp: 112, materials: { xuantie: 16, yaodan: 14, deng_xin: 8 } },
  ar_tg_belt: { name: '打造天罡腰带', profession: 'artificer', level: 9, output: { type: 'armor', id: 'ar_tg_belt' }, cost: 6300, xp: 114, materials: { xuantie: 16, yaodan: 14, deng_xin: 9 } },
  // 高阶丹药
  yuanying_dan: { name: '炼制元婴丹', profession: 'alchemist', level: 5, output: { type: 'item', id: 'yuanying_dan' }, cost: 700, xp: 40, materials: { lingcao: 5, yaodan: 6, deng_xin: 4 } },
  huashen_dan: { name: '炼制化神丹', profession: 'alchemist', level: 6, output: { type: 'item', id: 'huashen_dan' }, cost: 900, xp: 48, materials: { lingcao: 6, yaodan: 8, deng_xin: 6 } },
};

for (const [id, meta] of Object.entries(ITEM_TIERS)) {
  if (PILL_TIER_CONTENT[id]) Object.assign(PILL_TIER_CONTENT[id], meta);
}

export const EXTRA_ITEMS = {
  ...PILL_TIER_CONTENT,
  lianqi_dan: { name: '炼气丹', kind: '丹药', color: '#d6b46e', desc: '恢复 180 点气血与 90 点灵力。', price: 100, usable: true, use: { hp: 180, qi: 90 } },
  guiling_dan: { name: '龟灵丹', kind: '丹药', color: '#79bd91', desc: '恢复 350 点气血，并获得两回合铁壁效果。', price: 150, usable: true, use: { hp: 350 }, buff: { id: 'ironwall', turns: 2, damageReduction: 0.3 } },
  juqi_dan: { name: '聚气丹', kind: '丹药', color: '#879fe0', desc: '恢复 160 点灵力，三回合内技能伤害提高两成。', price: 190, usable: true, use: { qi: 160 }, buff: { id: 'focus', turns: 3, skillPower: 0.2 } },
  tieyu_dan: { name: '铁骨丹', kind: '丹药', color: '#a5aebc', desc: '恢复 200 点气血，三回合内受到的伤害降低两成。', price: 210, usable: true, use: { hp: 200 }, buff: { id: 'ironwill', turns: 3, damageReduction: 0.2 } },
  huanghun_dan: { name: '还魂丹', kind: '丹药', color: '#d987aa', desc: '恢复 800 点气血与 400 点灵力，并在一回合内获得护体罡气。', price: 320, usable: true, use: { hp: 800, qi: 400 }, buff: { id: 'revive', turns: 1, damageReduction: 0.5 } },
};

for (const [id, meta] of Object.entries(ITEM_TIERS)) Object.assign(EXTRA_ITEMS[id], meta);

// 中州天骄城百工坊：只经营五至九阶成品；实际可购阶位仍受玩家境界限制
export const TIANJIAO_BAIGONG_MIN_TIER = 5;
export const TIANJIAO_BAIGONG_MAX_TIER = 9;
const TIANJIAO_SHOPS = {
  pill: { system: 'pill', defs: EXTRA_ITEMS, fallbackPrice: 100 },
  weapon: { system: 'weapon', defs: WEAPONS, fallbackPrice: 100, qualityPrice: true },
  formation: { system: 'formation', defs: FORMATIONS, fallbackPrice: 100 },
  material: {
    system: 'material',
    defs: Object.fromEntries(Object.entries(FORGE_MATERIALS).filter(([id]) => id !== 'xuantie')),
    fallbackPrice: 100,
  },
};

export function tianjiaoBaigongPrice(kind, def) {
  const config = TIANJIAO_SHOPS[kind];
  if (!config) return 0;
  return baigongPrice(kind, { ...def, price: Number(def?.price) > 0 ? Number(def.price) : config.fallbackPrice });
}

export function tianjiaoBaigongGoods(kind) {
  const shopKind = TIANJIAO_SHOPS[kind] ? kind : null;
  if (!shopKind) return [];
  const config = TIANJIAO_SHOPS[shopKind];
  return Object.entries(config.defs)
    .map(([id, def]) => ({
      kind: shopKind,
      id,
      def,
      system: config.system,
      tier: Number(def.tier) || 1,
      price: tianjiaoBaigongPrice(shopKind, def),
    }))
    .filter((entry) => entry.tier >= TIANJIAO_BAIGONG_MIN_TIER && entry.tier <= TIANJIAO_BAIGONG_MAX_TIER)
    .sort((a, b) => a.tier - b.tier || a.price - b.price || a.id.localeCompare(b.id));
}

export function tianjiaoBaigongGood(kind, id) {
  const shopKind = TIANJIAO_SHOPS[kind] ? kind : null;
  if (!shopKind || typeof id !== 'string') return null;
  return tianjiaoBaigongGoods(shopKind).find((entry) => entry.id === id) || null;
}

export const EXTRA_SKILLS = {
  danhuo_jue: { name: '丹火诀', cost: 18, power: 2.5, pierce: 0.2, aoe: 'sector', arc: 100, range: 100, type: 'attack', desc: '以丹火凝于剑锋，造成 2.5 倍伤害并穿透两成防御。' },
  qingmu_huan: { name: '青木还春', cost: 20, heal: 110, aoe: 'single', type: 'heal', desc: '借草木生机恢复 110 点气血。' },
  liuyun_shen: { name: '流云身', cost: 0, type: 'passive', desc: '身法轻灵，战斗中受到的伤害降低一成。' },
  zhenwei: { name: '阵威', cost: 0, type: 'passive', desc: '阵随心动，攻击提高一成五。' },
  zhu_ji_ming: { name: '铸命铭', cost: 0, type: 'passive', desc: '兵器与身体共鸣，受到的伤害降低一成。' },
  liehuo_lianhuan: { name: '烈火连环', cost: 30, power: 3.6, aoe: 'circle', range: 105, type: 'attack', desc: '连环剑火造成 3.6 倍伤害。' },
  zhanlei_yi: { name: '斩雷一式', cost: 38, power: 4.4, pierce: 0.5, aoe: 'line', range: 170, width: 30, type: 'attack', desc: '雷光破空，造成 4.4 倍伤害并无视半数防御。' },
  taiyi_jian: { name: '太乙归元剑', cost: 48, power: 5.5, pierce: 0.75, aoe: 'circle', range: 120, type: 'attack', desc: '太乙剑阵归一，造成 5.5 倍伤害并无视七成五防御。' },
};

export const MATERIAL_PRICES = { lingcao: 20, yaodan: 35, deng_xin: 80, huiqi_dan: 18, jinkuang_yao: 15, peiyuan_dan: 36, ningshen_dan: 33, dahuan_dan: 90, ...Object.fromEntries(MIJI_LIST.map((skill) => [MIJI_OF[skill], 300])), ...Object.fromEntries(Object.entries(GEMS).map(([id, gem]) => [id, gem.price])), ...Object.fromEntries(Object.entries(FORGE_MATERIALS).map(([id, material]) => [id, material.price])) };
export const SKILL_RESEARCH = {
  danhuo_jue: { profession: 'alchemist', level: 2, cost: 300 },
  qingmu_huan: { profession: 'alchemist', level: 1, cost: 120 },
  liuyun_shen: { profession: 'formation_master', level: 2, cost: 300 },
  zhenwei: { profession: 'formation_master', level: 1, cost: 120 },
  zhu_ji_ming: { profession: 'artificer', level: 1, cost: 120 },
  liehuo_lianhuan: { profession: 'artificer', level: 2, cost: 300 },
  zhanlei_yi: { profession: 'formation_master', level: 3, cost: 600 },
  taiyi_jian: { profession: 'formation_master', level: 5, cost: 1200 },
};
export const AUCTION_STOCK = [
  { id: 'green_sword', type: 'weapon', price: 180 },
  { id: 'qingmu_zhen', type: 'formation', price: 160 },
  { id: 'peiyuan_dan', type: 'item', count: 3, price: 75 },
  { id: 'liuyun_sword', type: 'weapon', price: 380 },
  { id: 'guiling_dan', type: 'item', count: 2, price: 210 },
  { id: 'liuyun_zhen', type: 'formation', price: 300 },
  { id: 'baoshi_hun', type: 'item', count: 2, price: 320 },
  { id: 'baoshi_dixin', type: 'item', count: 1, price: 900 },
];

const object = (value) => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const positiveInt = (value) => Math.max(0, Math.floor(Number(value) || 0));
const recipeLevel = (output) => requiredProfessionLevel(output.tier, output.grade);
const recipeXp = (output) => 8 + output.tier * 12 + (output.grade || 0) * 5;
const recipeMaterials = (type, output) => {
  const count = Math.max(1, output.tier + Math.floor((output.grade || 0) / 2));
  if (type === 'weapon') return { [forgeMaterialForTier(output.tier)]: count, yaodan: Math.max(0, output.tier - 2) };
  if (type === 'formation') return { lingcao: count, xuantie: Math.max(1, Math.floor(count / 2)), deng_xin: Math.max(0, output.tier - 3) };
  return { lingcao: count, yaodan: Math.max(1, Math.floor(count / 2)), deng_xin: Math.max(0, output.tier - 2) };
};
for (const [type, definitions, profession] of [
  ['weapon', WEAPONS, 'artificer'], ['formation', FORMATIONS, 'formation_master'], ['item', EXTRA_ITEMS, 'alchemist'],
]) {
  for (const [id, output] of Object.entries(definitions)) {
    const materials = Object.fromEntries(Object.entries(recipeMaterials(type, output)).filter(([, count]) => count > 0));
    const cost = Math.round((output.price || 100) * 0.35);
    RECIPES[`craft_${id}`] = {
      name: `${type === 'weapon' ? '锻造' : type === 'formation' ? '铭刻' : '炼制'}${output.name}`,
      profession, output: { type, id }, cost, xp: recipeXp(output), level: recipeLevel(output), materials,
    };
  }
}
for (const [id, recipe] of Object.entries(RECIPES)) {
  const output = recipe.output.type === 'item' ? EXTRA_ITEMS[recipe.output.id] : recipe.output.type === 'weapon' ? WEAPONS[recipe.output.id] : FORMATIONS[recipe.output.id];
  if (!output) continue;
  recipe.level = recipeLevel(output);
  recipe.xp = Math.max(recipe.xp, recipeXp(output));
  if (recipe.output.type === 'weapon') {
    // 手写旧配方与自动配方共用同一阶位规则，避免高级兵器仍消耗玄铁
    const expectedMaterial = forgeMaterialForTier(output.tier);
    const currentMaterials = Object.keys(recipe.materials || {});
    const oldMetal = currentMaterials.find((materialId) => Object.hasOwn(FORGE_MATERIALS, materialId));
    if (oldMetal !== expectedMaterial) {
      const count = oldMetal ? recipe.materials[oldMetal] : Math.max(1, output.tier + Math.floor((output.grade || 0) / 2));
      for (const materialId of currentMaterials) {
        if (Object.hasOwn(FORGE_MATERIALS, materialId)) delete recipe.materials[materialId];
      }
      recipe.materials[expectedMaterial] = count;
    }
  }
}

export function defaultProgression() {
  return {
    version: 2,
    professions: {},
    formations: [],
    equippedFormationIds: [],
    deployedZones: {},
    weapons: [],
    equippedWeaponId: null,
    armors: [],
    equippedArmor: { helmet: null, armor: null, gloves: null, boots: null, belt: null },
    buffs: [],
    auction: { day: 0, stock: [], listings: [], sold: [] },
    stats: { crafted: 0, synthesized: 0, auctionSales: 0 },
  };
}

export function normalizeProgression(raw, day) {
  const base = defaultProgression();
  const data = { ...base, ...object(raw) };
  data.professions = {};
  for (const [id, value] of Object.entries(object(raw?.professions))) {
    if (PROFESSIONS[id]) data.professions[id] = { xp: positiveInt(value.xp) };
  }
  const seen = new Set();
  data.weapons = (Array.isArray(raw?.weapons) ? raw.weapons : []).filter((weapon) => {
    if (!weapon || !WEAPONS[weapon.templateId] || typeof weapon.id !== 'string' || seen.has(weapon.id)) return false;
    seen.add(weapon.id);
    weapon.upgrade = Math.min(5, positiveInt(weapon.upgrade));
    return true;
  }).map((weapon) => ({ id: weapon.id, templateId: weapon.templateId, upgrade: weapon.upgrade }));
  data.equippedWeaponId = data.weapons.some((weapon) => weapon.id === raw?.equippedWeaponId) ? raw.equippedWeaponId : null;
  // 护具实例：{ id, templateId, upgrade }，按部位装备
  const armorSeen = new Set();
  data.armors = (Array.isArray(raw?.armors) ? raw.armors : []).filter((armor) => {
    if (!armor || !ARMORS[armor.templateId] || typeof armor.id !== 'string' || armorSeen.has(armor.id)) return false;
    armorSeen.add(armor.id);
    armor.upgrade = Math.min(5, positiveInt(armor.upgrade));
    return true;
  }).map((armor) => ({ id: armor.id, templateId: armor.templateId, upgrade: armor.upgrade }));
  data.equippedArmor = Object.fromEntries(Object.keys(ARMOR_SLOTS).map((slot) => [slot, null]));
  for (const slot of Object.keys(data.equippedArmor)) {
    const id = raw?.equippedArmor?.[slot];
    const owned = data.armors.find((armor) => armor.id === id);
    if (owned && ARMORS[owned.templateId].slot === slot) data.equippedArmor[slot] = id;
  }
  // 阵法实例：{ uid, id }，同名阵法可拥有多份；旧存档（id 字符串数组）自动迁移
  const uidSet = new Set();
  data.formations = (Array.isArray(raw?.formations) ? raw.formations : []).map((entry, index) => {
    if (typeof entry === 'string') return FORMATIONS[entry] ? { uid: `f${index}`, id: entry } : null;
    if (entry && typeof entry.uid === 'string' && FORMATIONS[entry.id]) return { uid: entry.uid, id: entry.id };
    return null;
  }).filter((inst) => inst && !uidSet.has(inst.uid) && uidSet.add(inst.uid));
  const equippedList = (Array.isArray(raw?.equippedFormationIds) ? raw.equippedFormationIds : []).filter((uid) => uidSet.has(uid));
  // 旧存档单装备/单阵眼迁移
  if (typeof raw?.equippedFormationId === 'string') {
    const inst = data.formations.find((f) => f.id === raw.equippedFormationId);
    if (inst) equippedList.push(inst.uid);
  }
  const oldEquipped = new Set(equippedList);
  // 新版：阵图是一次性消耗品，equippedFormationIds 不再保存“背包中已装备”的阵图
  data.equippedFormationIds = [];
  data.deployedZones = {};
  const collectZone = (pos, formationId = pos?.formationId) => {
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && FORMATIONS[formationId]) {
      // 保留部署时刻；到期时刻统一按阵法类型重算（旧档可能使用品阶时效）
      const deployedAt = Number.isFinite(pos.deployedAt) ? pos.deployedAt : null;
      // 时效统一为 1 天：不沿用旧存档按 3/7 天计算的 expiresAt。
      return { x: Math.round(pos.x), y: Math.round(pos.y), scene: String(pos.scene || ''), formationId, deployedAt };
    }
    return null;
  };
  // 新版阵眼记录直接带 formationId
  for (const [uid, pos] of Object.entries(object(raw?.deployedZones))) {
    const zone = collectZone(pos);
    if (zone) data.deployedZones[uid] = zone;
  }
  // 旧版阵眼记录按 uid 找回对应阵图 id
  const migratedUids = new Set();
  for (const uid of oldEquipped) {
    if (data.deployedZones[uid]) {
      migratedUids.add(uid);
      continue;
    }
    const inst = data.formations.find((f) => f.uid === uid);
    const zone = collectZone(object(raw?.deployedZones)[uid], inst?.id);
    if (zone) {
      data.deployedZones[`z_legacy_${uid}`] = zone;
      migratedUids.add(uid);
    }
  }
  const legacyInst = data.formations.find((f) => f.id === raw?.equippedFormationId);
  const legacyZone = collectZone(raw?.deployedFormation, legacyInst?.id);
  if (legacyZone && legacyInst) {
    data.deployedZones.z_legacy_single = legacyZone;
    migratedUids.add(legacyInst.uid);
  }
  // 已成功迁移为场上阵眼的旧阵图视为已消耗；找不到阵眼的退回行囊，避免吞物品
  data.formations = data.formations.filter((inst) => !migratedUids.has(inst.uid));
  data.buffs = (Array.isArray(raw?.buffs) ? raw.buffs : []).filter((buff) => buff && typeof buff.id === 'string').map((buff) => ({ ...buff, turns: positiveInt(buff.turns) })).filter((buff) => buff.turns > 0);
  const auction = { ...base.auction, ...object(raw?.auction) };
  auction.day = positiveInt(auction.day);
  auction.stock = (Array.isArray(auction.stock) ? auction.stock : []).filter((entry) => AUCTION_STOCK.some((stock) => stock.id === entry.type && stock.type === entry.type)).slice(0, 6);
  const ids = new Set();
  auction.listings = (Array.isArray(auction.listings) ? auction.listings : []).filter((listing) => {
    if (!listing || typeof listing.id !== 'string' || ids.has(listing.id)) return false;
    if (listing.type === 'item' && (!ITEMS_KEYS.has(listing.templateId) || positiveInt(listing.count) < 1)) return false;
    if (listing.type === 'weapon' && (!WEAPONS[listing.templateId] || typeof listing.weaponId !== 'string')) return false;
    if (listing.type === 'formation' && !FORMATIONS[listing.templateId]) return false;
    if (!['item', 'weapon', 'formation'].includes(listing.type) || !positiveInt(listing.price)) return false;
    ids.add(listing.id);
    return true;
  }).slice(0, 12);
  auction.sold = (Array.isArray(auction.sold) ? auction.sold : []).filter((entry) => entry && typeof entry.id === 'string' && positiveInt(entry.price) > 0).slice(-12);
  data.auction = auction;
  data.stats = { ...base.stats, ...object(raw?.stats) };
  return data;
}

const ITEMS_KEYS = new Set(['huiqi_dan', 'jinkuang_yao', 'peiyuan_dan', 'ningshen_dan', 'dahuan_dan', 'lingcao', 'yaodan', 'deng_xin', ...Object.keys(FORGE_MATERIALS), ...Object.keys(GEMS), ...Object.keys(EXTRA_ITEMS)]);

export function professionLevel(xp) {
  const value = positiveInt(xp);
  let level = 1;
  for (let index = 1; index < PROFESSION_XP.length; index += 1) {
    if (value >= PROFESSION_XP[index]) level = index + 1;
  }
  return level;
}

export function professionRank(professionId, xp) {
  const ranks = PROFESSION_RANKS[professionId];
  return ranks?.[professionLevel(xp) - 1] || '凡人';
}

export function weaponStats(templateId, upgrade = 0) {
  const template = WEAPONS[templateId];
  if (!template) return {};
  const mult = (1 + (template.grade || 0) * 0.18) * (1 + Math.min(5, upgrade) * 0.12);
  return Object.fromEntries(Object.entries(template.base).map(([key, value]) => [
    key,
    key === 'crit' ? Math.round(value * mult * 100) / 100 : Math.round(value * mult),
  ]));
}

export function weaponSellValue(templateId, upgrade = 0) {
  const template = WEAPONS[templateId];
  return template ? Math.round(template.price * (1 + (template.grade || 0) * 0.18) * (1 + upgrade * 0.12) * 0.5) : 0;
}

export function armorSellValue(templateId, upgrade = 0) {
  const template = ARMORS[templateId];
  return template ? Math.round(template.price * (1 + upgrade * 0.12) * 0.5) : 0;
}

export function armorStats(templateId, upgrade = 0) {
  const template = ARMORS[templateId];
  if (!template) return {};
  const mult = 1 + Math.min(5, upgrade) * 0.12;
  return Object.fromEntries(
    Object.entries(template.base).map(([key, value]) => [
      key,
      key === 'crit' ? Math.round(value * mult * 100) / 100 : Math.round(value * mult),
    ]),
  );
}

// 套装总属性 = 全部配件基础属性（未强化时） + 全套额外奖励；用于行囊护具中的套装展示。
export function armorSetTotalStats(set) {
  const total = {};
  for (const templateId of set?.pieces || []) {
    const base = ARMORS[templateId]?.base || {};
    for (const [key, value] of Object.entries(base)) {
      total[key] = (total[key] || 0) + value;
    }
  }
  for (const [key, value] of Object.entries(armorSetBonusStats(set))) {
    total[key] = (total[key] || 0) + value;
  }
  for (const key of ['crit', 'lifesteal', 'skillPower']) {
    if (total[key]) total[key] = Math.round(total[key] * 10000) / 10000;
  }
  return total;
}

export class Progression {
  constructor(game) {
    this.game = game;
  }

  get data() {
    return this.game.state.progression;
  }

  armorUsable(armor, state = this.game.state) {
    const def = ARMORS[armor?.templateId];
    if (!def) return false;
    const realm = Number(state?.realm) || 0;
    const currentTier = Math.min(9, Math.max(1, 1 + Math.floor(realm / 9)));
    // 任务奖励最多高出一个大境界，因此旧装备也按这一上限判断是否生效
    return def.tier <= currentTier + 1;
  }

  // 返回每套装备的集齐状态。必须穿齐 pieces 中的全部具体部件，
  // 且每件都在正确部位、当前境界有效；缺任意一件都不激活套装属性。
  armorSetStatus(state = this.game.state, data = state?.progression) {
    const equippedArmor = data?.equippedArmor || {};
    const armorInstances = data?.armors || [];
    const rows = Object.entries(ARMOR_SETS).map(([setId, set]) => {
      const matched = [];
      const missing = [];
      for (const templateId of set.pieces || []) {
        const def = ARMORS[templateId];
        const equippedId = def?.slot ? equippedArmor[def.slot] : null;
        const armor = equippedId ? armorInstances.find((entry) => entry.id === equippedId) : null;
        if (armor?.templateId === templateId && this.armorUsable(armor, state)) matched.push(templateId);
        else missing.push(templateId);
      }
      const total = (set.pieces || []).length;
      const routeMatch = !set.attackType || set.attackType === heroAttackType(state?.hero);
      const allPiecesEquipped = total > 0 && matched.length === total;
      return {
        setId,
        set,
        matched,
        missing,
        count: matched.length,
        total,
        routeMatch,
        allPiecesEquipped,
        complete: allPiecesEquipped && routeMatch,
      };
    });
    return {
      rows,
      active: rows.filter((row) => row.complete),
      activeIds: new Set(rows.filter((row) => row.complete).map((row) => row.setId)),
    };
  }

  stats(state = this.game.state) {
    const data = state?.progression;
    if (!data) return {};
    const weapon = data.weapons.find((entry) => entry.id === data.equippedWeaponId);
    const stats = weapon && weaponUsableByHero(weapon.templateId, state.hero)
      ? { ...weaponStats(weapon.templateId, weapon.upgrade) }
      : {};
    // 护具：头冠 / 护甲 / 护手 / 战靴 / 腰带 逐件加成；超阶旧装暂时失效
    const equippedArmor = data.equippedArmor || {};
    for (const id of Object.values(equippedArmor)) {
      const armor = (data.armors || []).find((entry) => entry.id === id);
      const def = armor ? ARMORS[armor.templateId] : null;
      if (!def || !this.armorUsable(armor, state)) continue;
      for (const [key, value] of Object.entries(armorStats(armor.templateId, armor.upgrade))) {
        stats[key] = (stats[key] || 0) + value;
      }
    }
    // 套装加成：只有整套具体配件全部装备且有效时，才一次性加入全套奖励合计。
    for (const row of this.armorSetStatus(state, data).active) {
      for (const [key, value] of Object.entries(armorSetBonusStats(row.set))) {
        stats[key] = (stats[key] || 0) + value;
      }
    }
    // 多阵叠加：只汇总玩家当前实际身处其中的有效阵域；每座阵独立计算
    for (const [key, value] of Object.entries(this.formationBonuses(state, data).stats)) {
      stats[key] = (stats[key] || 0) + value;
    }
    return stats;
  }

  formationRadiusTiles(def) {
    return def?.tower ? def.tower.range : 3 + Math.floor((Number(def?.tier) || 1) / 2);
  }

  // 当前玩家正在其中的阵法（同场景、未到期、位于圆形作用区域内）
  activeFormationZones(state = this.game.state, data = state?.progression || this.data) {
    if (!state) return [];
    const currentScene = String(state.scene || '');
    const px = Number(state.x);
    const py = Number(state.y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return [];
    const nowMinutes = (Math.max(1, Number(state.day) || 1) - 1) * 1440 + (Number(state.minutes) || 0);
    const active = [];
    for (const [uid, pos] of Object.entries(data?.deployedZones || {})) {
      if (!pos?.formationId || pos.scene !== currentScene) continue;
      const def = FORMATIONS[pos.formationId];
      if (!def) continue;
      const expiresAt = Number.isFinite(pos.expiresAt)
        ? pos.expiresAt
        : Number.isFinite(pos.deployedAt)
          ? pos.deployedAt + formationDurationDays(def) * 1440
          : null;
      if (expiresAt !== null && nowMinutes >= expiresAt) continue;
      const zoneX = Number(pos.x);
      const zoneY = Number(pos.y);
      if (!Number.isFinite(zoneX) || !Number.isFinite(zoneY)) continue;
      const radiusTiles = this.formationRadiusTiles(def);
      const distance = Math.hypot(px - zoneX, py - zoneY);
      if (distance > radiusTiles) continue;
      active.push({ uid, def, x: zoneX, y: zoneY, radiusTiles, distance });
    }
    return active;
  }

  // 每次从所有生效阵眼重新汇总，不写回角色属性，重复调用不会无限累加
  formationBonuses(state = this.game.state, data = state?.progression || this.data) {
    const zones = this.activeFormationZones(state, data);
    const stats = {};
    for (const zone of zones) {
      for (const [key, value] of Object.entries(zone.def.stats || {})) {
        stats[key] = (stats[key] || 0) + value;
      }
    }
    return { zones, stats, count: zones.length };
  }

  weaponName(weapon) {
    const template = WEAPONS[weapon.templateId];
    return template ? `${template.name}${weapon.upgrade ? ` +${weapon.upgrade}` : ''}` : '未知兵器';
  }

  addWeapon(templateId) {
    if (!WEAPONS[templateId]) return null;
    const id = `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    this.data.weapons.push({ id, templateId, upgrade: 0 });
    return this.data.weapons.at(-1);
  }

  addArmor(templateId) {
    if (!ARMORS[templateId]) return null;
    const id = `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    this.data.armors.push({ id, templateId, upgrade: 0 });
    return this.data.armors.at(-1);
  }

  armorName(armor) {
    const template = ARMORS[armor.templateId];
    return template ? `${template.name}${armor.upgrade ? ` +${armor.upgrade}` : ''}` : '未知护具';
  }

  equipArmor(slot, id) {
    if (!this.data.equippedArmor || !(slot in this.data.equippedArmor)) return false;
    if (id) {
      const armor = this.data.armors.find((entry) => entry.id === id);
      if (!armor || ARMORS[armor.templateId]?.slot !== slot) return false;
      if (!this.armorUsable(armor)) {
        const requiredTier = Math.max(1, ARMORS[armor.templateId].tier - 1);
        this.finish(`这件护具超过当前境界可装备上限，需达到${this.game.itemTierRealmName(requiredTier)}后方可生效。`);
        return false;
      }
    }
    this.data.equippedArmor[slot] = id || null;
    this.finish(id ? '护具已更换。' : '已卸下护具。');
    return true;
  }

  // 兵器评分：自动换装时比较优劣
  weaponScore(weapon) {
    const stats = weaponStats(weapon.templateId, weapon.upgrade);
    return (stats.atk || 0) + (stats.hp || 0) * 0.15 + (stats.qi || 0) * 0.08 + (stats.crit || 0) * 1000;
  }

  // 护具评分：自动换装时比较同部位优劣
  armorScore(armor) {
    const stats = armorStats(armor.templateId, armor.upgrade);
    const magic = heroAttackType(this.game.state.hero) === 'magic';
    const atkWeight = magic ? 1 : 2;
    const qiWeight = magic ? 0.35 : 0.1;
    return (stats.atk || 0) * atkWeight + (stats.def || 0) * 1.5 + (stats.hp || 0) * 0.2 + (stats.qi || 0) * qiWeight + (stats.crit || 0) * 1000;
  }

  // 一键换装整套：把已拥有的套装部件全部穿上
  equipArmorSet(setId) {
    const set = ARMOR_SETS[setId];
    if (!set) return { ok: false, message: '没有这套护具。' };
    const pieces = set.pieces
      .map((templateId) => this.data.armors.find((armor) => armor.templateId === templateId))
      .filter(Boolean);
    if (!pieces.length) return { ok: false, message: '尚未获得这套护具的部件。' };
    this.data.equippedArmor = this.data.equippedArmor || {};
    for (const armor of pieces) {
      const slot = ARMORS[armor.templateId]?.slot;
      if (slot && slot in this.data.equippedArmor && this.armorUsable(armor)) this.data.equippedArmor[slot] = armor.id;
    }
    this.finish(`已换装「${set.name}」（${pieces.length}/${set.pieces.length} 件）。`);
    return { ok: true };
  }

  // 自动换装：每个部位自动穿上评分最高的护具（托管时静默执行）
  autoEquipBestArmors(silent = false) {
    this.data.equippedArmor = this.data.equippedArmor || {};
    let changed = 0;
    for (const slot of Object.keys(ARMOR_SLOTS)) {
      const candidates = this.data.armors.filter((armor) => ARMORS[armor.templateId]?.slot === slot && this.armorUsable(armor));
      if (!candidates.length) {
        // 没有可用替代时，也必须把仍留在槽位里的超阶旧装卸下
        if (this.data.equippedArmor[slot]) {
          this.data.equippedArmor[slot] = null;
          changed += 1;
        }
        continue;
      }
      const best = candidates.reduce((a, b) => (this.armorScore(b) > this.armorScore(a) ? b : a));
      if (this.data.equippedArmor[slot] !== best.id) {
        this.data.equippedArmor[slot] = best.id;
        changed += 1;
      }
    }
    if (!silent) this.finish(changed ? `自动换装完成，调整 ${changed} 件护具。` : '各部位已是当前最优护具。');
    return { ok: true, changed };
  }

  // 托管自动换装：兵器与护具都换成当前最优（静默，返回换装件数）
  autoEquipBestGear() {
    let changed = 0;
    const listings = this.data.auction?.listings || [];
    const weapons = (this.data.weapons || []).filter((weapon) =>
      !listings.some((listing) => listing.weaponId === weapon.id)
      && weaponUsableByHero(weapon.templateId, this.game.state.hero));
    if (weapons.length) {
      const best = weapons.reduce((a, b) => (this.weaponScore(b) > this.weaponScore(a) ? b : a));
      if (this.data.equippedWeaponId !== best.id) {
        this.data.equippedWeaponId = best.id;
        changed += 1;
      }
    } else if (this.data.equippedWeaponId) {
      this.data.equippedWeaponId = null;
      changed += 1;
    }
    changed += this.autoEquipBestArmors(true).changed;
    return changed;
  }

  addFormation(id) {
    if (!FORMATIONS[id]) return false;
    // 阵图入行囊为独立实例：可重复购买，同名不合并，且不自动布阵
    this.data.formations.push({ uid: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, id });
    return true;
  }

  learnProfession(id) {
    const profession = PROFESSIONS[id];
    if (!profession || this.data.professions[id]) return { ok: false, message: '已经拜入此门。' };
    if (this.game.state.lingshi < profession.fee) return { ok: false, message: `拜师需要灵石 ${profession.fee}。` };
    this.game.state.lingshi -= profession.fee;
    this.data.professions[id] = { xp: 0 };
    this.finish(`拜入${profession.name}门下！匠师倾囊相授，可在百工坊研习技艺，也可请匠师委托打造。`);
    return { ok: true, message: `学会${profession.skill}。` };
  }

  craft(recipeId, commission = false) {
    const recipe = RECIPES[recipeId];
    if (!recipe) return { ok: false, message: '配方不存在。' };
    const learned = this.data.professions[recipe.profession];
    const commissioning = !learned;
    if (!learned && !commission) {
      return { ok: false, message: '尚未学会此技艺。可寻地图上的匠师拜师学习，或委托匠师代为打造。' };
    }
    const previousLevel = learned ? professionLevel(learned.xp) : 0;
    if (learned && previousLevel < recipe.level) {
      return { ok: false, message: `需要${PROFESSIONS[recipe.profession].name}职业等级 ${recipe.level}，当前为 ${previousLevel} 级。` };
    }
    const g = this.game;
    const cost = commissioning ? Math.round(recipe.cost * 2.5) : recipe.cost;
    if (g.state.lingshi < cost) return { ok: false, message: `灵石不足（需 ${cost}${commissioning ? '，含委托费' : ''}）。` };
    const missing = Object.entries(recipe.materials).filter(([id, count]) => g.itemCount(id) < count);
    if (missing.length) return { ok: false, message: `材料不足：${missing.map(([id]) => id).join('、')}。` };
    g.state.lingshi -= cost;
    for (const [id, count] of Object.entries(recipe.materials)) g.removeItem(id, count);
    const output = recipe.output;
    if (output.type === 'item') g.addItem(output.id, output.count || 1);
    if (output.type === 'weapon') this.addWeapon(output.id);
    if (output.type === 'armor') this.addArmor(output.id);
    if (output.type === 'formation') this.addFormation(output.id);
    this.data.stats.crafted += 1;
    let rankUp = '';
    if (learned) {
      const profession = this.data.professions[recipe.profession];
      profession.xp += recipe.xp;
      const nextLevel = professionLevel(profession.xp);
      rankUp = nextLevel > previousLevel ? `职业晋升为${nextLevel}级·${professionRank(recipe.profession, profession.xp)}！` : '';
    }
    this.finish(
      commissioning
        ? `匠师受托制成 ${recipe.name}，委托费另计。`
        : `制成 ${recipe.name}${output.type === 'formation' ? '，阵图已收入阵法栏' : ''}。${rankUp}`,
    );
    return { ok: true, message: commissioning ? `匠师制成 ${recipe.name}。` : rankUp || `制成 ${recipe.name}。` };
  }

  learnGongfa(id) {
    const research = SKILL_RESEARCH[id];
    const profession = research && this.data.professions[research.profession];
    if (!research || !profession) return { ok: false, message: '尚未学会对应职业。' };
    if (this.game.state.skills.includes(id)) return { ok: false, message: '已经习得此功法。' };
    const mijiId = MIJI_OF[id];
    const mijiName = EXTRA_SKILLS[id]?.name || id;
    if (this.game.itemCount(mijiId) < 1) {
      return { ok: false, message: `自行参悟《${mijiName}》需要秘笈——可向匠师求取，或于任务（隐藏任务更易）中获得。` };
    }
    if (professionLevel(profession.xp) < research.level || this.game.state.lingshi < research.cost) return { ok: false, message: `需要职业等级 ${research.level}、灵石 ${research.cost}。` };
    this.game.removeItem(mijiId, 1);
    this.game.state.lingshi -= research.cost;
    this.game.learnSkill(id);
    this.finish(`参悟成功，习得 ${EXTRA_SKILLS[id].name}。`);
    return { ok: true };
  }

  equipWeapon(id) {
    if (id) {
      const weapon = this.data.weapons.find((entry) => entry.id === id);
      if (!weapon) return false;
      if (!weaponUsableByHero(weapon.templateId, this.game.state.hero)) {
        const required = heroWeaponKind(this.game.state.hero);
        const actual = weaponKind(weapon.templateId);
        this.finish(`当前英雄只能使用${required}类兵器，不能装备${actual || '此类武器'}。不适修兵器仍可保留、强化、升品或出售。`);
        return false;
      }
    }
    this.data.equippedWeaponId = id || null;
    this.finish(id ? '兵器已更换。' : '已卸下兵器。');
    return true;
  }

  equipFormation(uid) {
    const inst = this.data.formations.find((f) => f.uid === uid);
    if (!inst) return false;
    // 阵图为一次性消耗品：布下后立即从行囊移除，不可收起、不可移阵。
    // 已生效的阵法以 deployedZones 中的独立记录保留，直至离开当前场景。
    const s = this.game.state;
    const pos = { x: Math.round(Number(s?.x) || 0), y: Math.round(Number(s?.y) || 0), scene: String(s?.scene || '') };
    const def = FORMATIONS[inst.id];
    const deployUid = `z${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    this.data.formations = this.data.formations.filter((entry) => entry.uid !== uid);
    this.data.equippedFormationIds = (this.data.equippedFormationIds || []).filter((v) => v !== uid);
    this.data.deployedZones = this.data.deployedZones || {};
    // 以游戏内绝对时间（日 + 分钟）记录到期时刻，避免刷新或跨天后倒计时漂移
    const now = this.game.state;
    const nowMinutes = (Math.max(1, Number(now?.day) || 1) - 1) * 1440 + (Number(now?.minutes) || 0);
    const duration = formationDurationDays(def) * 1440;
    this.data.deployedZones[deployUid] = {
      ...pos,
      formationId: inst.id,
      deployedAt: nowMinutes,
      expiresAt: nowMinutes + duration,
    };
    this.finish(`已布下${def.name}，阵图已消耗。阵法可维持半天（游戏时间），到期自动散去。`);
    return true;
  }

  // 当前游戏内时间（分钟，从第 1 天 0 点起算）
  gameTimeMinutes() {
    const s = this.game?.state;
    return (Math.max(1, Number(s?.day) || 1) - 1) * 1440 + (Number(s?.minutes) || 0);
  }

  // 清理到期阵法；返回散去的阵法名列表
  expireFormations(nowMinutes = this.gameTimeMinutes()) {
    const expired = [];
    for (const [uid, pos] of Object.entries(this.data.deployedZones || {})) {
      if (!pos?.formationId) {
        delete this.data.deployedZones[uid];
        continue;
      }
      // 旧记录无到期时间：按其部署时间（缺失则视为当前）补一个完整时效
      if (!Number.isFinite(pos.expiresAt)) {
        const deployedAt = Number.isFinite(pos.deployedAt) ? pos.deployedAt : nowMinutes;
        pos.deployedAt = deployedAt;
        pos.expiresAt = deployedAt + formationDurationDays(FORMATIONS[pos.formationId]) * 1440;
      }
      if (nowMinutes >= pos.expiresAt) {
        expired.push(FORMATIONS[pos.formationId]?.name || '阵法');
        delete this.data.deployedZones[uid];
      }
    }
    return expired;
  }

  // 当前所有布阵实例（供地图绘制与持续伤害使用）；uid 为阵眼记录 id
  formationZones() {
    const zones = [];
    const nowMinutes = this.gameTimeMinutes();
    for (const [uid, pos] of Object.entries(this.data.deployedZones || {})) {
      if (!pos?.formationId) continue;
      if (Number.isFinite(pos.expiresAt) && nowMinutes >= pos.expiresAt) continue;
      const def = FORMATIONS[pos.formationId];
      if (!def) continue;
      zones.push({
        uid, def, x: pos.x, y: pos.y, scene: pos.scene,
        radiusTiles: this.formationRadiusTiles(def),
        ratio: def.active?.ratio ?? def.tower?.ratio ?? (0.2 + def.tier * 0.05),
        tower: def.tower || null,
      });
    }
    return zones;
  }

  // 已布下的阵法定义（供战斗引阵使用；角色属性加成另按当前阵域实时汇总）
  equippedFormations() {
    const nowMinutes = this.gameTimeMinutes();
    return Object.entries(this.data.deployedZones || {})
      .filter(([, pos]) => pos?.formationId)
      .filter(([, pos]) => !Number.isFinite(pos.expiresAt) || nowMinutes < pos.expiresAt)
      .map(([uid, pos]) => ({ uid, def: FORMATIONS[pos.formationId] }))
      .filter((entry) => entry.def);
  }

  weaponUpgradeCost(id) {
    const weapon = this.data.weapons.find((entry) => entry.id === id);
    if (!weapon) return null;
    const template = WEAPONS[weapon.templateId];
    if (!template || weapon.upgrade >= 5) return null;
    const materialId = forgeMaterialForTier(template.tier);
    return {
      cost: Math.round(template.price * (weapon.upgrade + 1) * 0.45),
      materialId,
      materialName: FORGE_MATERIALS[materialId]?.name || '锻材',
      materialCount: weapon.upgrade + 1,
    };
  }

  weaponSynthesisInfo(id) {
    const weapon = this.data.weapons.find((entry) => entry.id === id);
    if (!weapon) return { ok: false, message: '兵器不存在。' };
    const template = WEAPONS[weapon.templateId];
    if (!template) return { ok: false, message: '兵器图谱不存在。' };
    if (template.tier >= 9) return { ok: false, message: '九阶帝器已是最高等阶，只能继续强化与打磨。' };
    if (weapon.upgrade < 5) return { ok: false, message: '需要将主兵器强化至 +5。' };
    const kind = weaponKind(template);
    // 在同类型图谱中寻找紧随其后的更高品阶；旧库缺阶时自动跳到下一可用阶。
    const target = Object.values(WEAPONS)
      .filter((entry) => weaponKind(entry) === kind
        && (entry.tier > template.tier || (entry.tier === template.tier && entry.grade > template.grade)))
      .sort((a, b) => a.tier - b.tier || a.grade - b.grade || a.id.localeCompare(b.id))[0];
    if (!target) return { ok: false, message: '已达到本类型最高图谱，暂时无法继续升品。' };
    const material = this.data.weapons.find((entry) =>
      entry.id !== weapon.id && entry.upgrade === 5 &&
      WEAPONS[entry.templateId]?.tier === template.tier &&
      WEAPONS[entry.templateId]?.grade === template.grade,
    );
    const targetTier = target.tier;
    const materialId = forgeMaterialForTier(targetTier);
    const gemId = gemForTier(targetTier);
    const gemCount = targetTier >= 9 ? 2 : 1;
    return {
      ok: true,
      weapon,
      template,
      target,
      material,
      targetTier,
      materialId,
      materialName: FORGE_MATERIALS[materialId]?.name || '锻材',
      materialCount: targetTier + 1,
      gemId,
      gemCount,
      gemName: GEMS[gemId]?.name || '宝石',
      cost: Math.round((target.price || template.price) * 0.35),
    };
  }

  upgradeWeapon(id) {
    const info = this.weaponUpgradeCost(id);
    if (!info) return { ok: false, message: '已达强化上限或兵器无效。' };
    const weapon = this.data.weapons.find((entry) => entry.id === id);
    if (this.game.itemCount(info.materialId) < info.materialCount || this.game.state.lingshi < info.cost) {
      return { ok: false, message: `需要${info.materialName} ×${info.materialCount}、灵石 ${info.cost}。` };
    }
    this.game.state.lingshi -= info.cost;
    if (!this.game.removeItem(info.materialId, info.materialCount)) {
      this.game.state.lingshi += info.cost;
      return { ok: false, message: '锻材不足，强化未执行。' };
    }
    weapon.upgrade += 1;
    this.finish(`${this.weaponName(weapon)} 强化成功，属性提升 12%。消耗${info.materialName} ×${info.materialCount}。`);
    return { ok: true, message: '强化成功。' };
  }

  synthesize(id) {
    const info = this.weaponSynthesisInfo(id);
    if (!info.ok) return info;
    const { weapon, template, target, material, targetTier, materialId, materialName, materialCount, gemId, gemCount, gemName, cost } = info;
    if (!material) return { ok: false, message: `需要另一把「${template.name}」且强化 +5 作为器胚。` };
    if (this.game.state.lingshi < cost || this.game.itemCount(materialId) < materialCount || this.game.itemCount(gemId) < gemCount) {
      return { ok: false, message: `合成需要灵石 ${cost}、${materialName} ×${materialCount}、${gemName} ×${gemCount}。` };
    }
    this.game.state.lingshi -= cost;
    if (!this.game.removeItem(materialId, materialCount) || !this.game.removeItem(gemId, gemCount)) {
      // 正常情况下前面的数量检查已拦截；这里防止并发/异常调用造成只扣一项
      this.game.state.lingshi += cost;
      return { ok: false, message: '材料不足，合成未执行。' };
    }
    this.data.weapons = this.data.weapons.filter((entry) => entry.id !== weapon.id && entry.id !== material.id);
    const output = { id: `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`, templateId: target.id, upgrade: 0 };
    this.data.weapons.push(output);
    if (weaponUsableByHero(output.templateId, this.game.state.hero)) this.data.equippedWeaponId = output.id;
    this.data.stats.synthesized += 1;
    this.finish(`双器共鸣，${materialName}与${gemName}融入剑胚！获得 ${this.weaponName(output)}（强化次数已清零）。`);
    return { ok: true, message: '合成成功。' };
  }

  sellItem(id, count = 1) {
    const owned = Math.max(0, Math.floor(Number(this.game.state.items[id]) || 0));
    const value = MATERIAL_PRICES[id] || (EXTRA_ITEMS[id]?.price || 0);
    if (!owned || !value) return { ok: false, message: '此物不可出售。' };
    const rawAmount = Number(count);
    const amount = Math.floor(rawAmount);
    if (!Number.isInteger(rawAmount) || amount < 1) return { ok: false, message: '出售数量必须是大于零的整数。' };
    if (amount > owned) return { ok: false, message: `数量不足，当前仅持有 ${owned} 个。` };
    const total = value * amount;
    if (!this.game.removeItem(id, amount)) return { ok: false, message: '物品扣除失败，请刷新后重试。' };
    this.game.state.lingshi += total;
    this.finish(`出售 ${EXTRA_ITEMS[id]?.name || ITEMS[id]?.name || id} ×${amount}，获得 ${total} 灵石。`);
    return { ok: true, value: total, unitValue: value, count: amount };
  }

  // 行囊内的兵器与护具同样可出售（需先卸下，挂单中的兵器不可卖）
  sellWeapon(weaponId) {
    const weapon = this.data.weapons.find((entry) => entry.id === weaponId);
    if (!weapon) return { ok: false, message: '没有这件兵器。' };
    if (this.data.equippedWeaponId === weaponId) return { ok: false, message: '请先卸下兵器。' };
    if (this.data.auction.listings.some((listing) => listing.weaponId === weaponId)) return { ok: false, message: '此兵器正在拍卖行挂单。' };
    const value = weaponSellValue(weapon.templateId, weapon.upgrade);
    this.data.weapons = this.data.weapons.filter((entry) => entry.id !== weaponId);
    this.game.state.lingshi += value;
    this.finish(`兵器已售予铁匠，获得 ${value} 灵石。`);
    return { ok: true, value };
  }

  // 只出售背包内、非当前英雄适修的兵器；已装备、挂单和未知模板均保留。
  unsuitableWeaponSales() {
    const equippedId = this.data.equippedWeaponId;
    const listedIds = new Set((this.data.auction?.listings || [])
      .filter((listing) => listing.type === 'weapon' || listing.weaponId)
      .map((listing) => listing.weaponId));
    return this.data.weapons
      .filter((weapon) => weapon.id !== equippedId
        && !listedIds.has(weapon.id)
        && WEAPONS[weapon.templateId]
        && !weaponUsableByHero(weapon.templateId, this.game.state.hero))
      .map((weapon) => ({
        weapon,
        value: weaponSellValue(weapon.templateId, weapon.upgrade),
      }));
  }

  sellUnsuitableWeapons() {
    const sales = this.unsuitableWeaponSales();
    if (!sales.length) return { ok: false, message: `没有可出售的非${heroWeaponKind(this.game.state.hero)}系兵器。` };
    const sellIds = new Set(sales.map(({ weapon }) => weapon.id));
    const value = sales.reduce((sum, entry) => sum + entry.value, 0);
    this.data.weapons = this.data.weapons.filter((weapon) => !sellIds.has(weapon.id));
    this.game.state.lingshi += value;
    this.finish(`已出售 ${sales.length} 件非本系兵器，获得 ${value} 灵石。`);
    return { ok: true, count: sales.length, value };
  }

  sellArmor(armorId) {
    const armor = this.data.armors.find((entry) => entry.id === armorId);
    if (!armor) return { ok: false, message: '没有这件护具。' };
    const equippedIds = Object.values(this.data.equippedArmor || {});
    if (equippedIds.includes(armorId)) return { ok: false, message: '请先卸下护具。' };
    const value = armorSellValue(armor.templateId, armor.upgrade);
    this.data.armors = this.data.armors.filter((entry) => entry.id !== armorId);
    this.game.state.lingshi += value;
    this.finish(`护具已售予铁匠，获得 ${value} 灵石。`);
    return { ok: true, value };
  }

  // 过时护具：等阶比玩家当前物品等阶低两阶及以上的背包护具。
  staleArmorSales() {
    const equippedIds = new Set(Object.values(this.data.equippedArmor || {}));
    const tierLimit = this.game.playerItemTier() - 2;
    return this.data.armors
      .filter((armor) => !equippedIds.has(armor.id)
        && ARMORS[armor.templateId]
        && (ARMORS[armor.templateId].tier || 1) <= tierLimit)
      .map((armor) => ({ armor, value: armorSellValue(armor.templateId, armor.upgrade) }));
  }

  // 一键出售全部过时护具；已装备与未知模板保留。
  sellStaleArmors() {
    const sales = this.staleArmorSales();
    if (!sales.length) return { ok: false, message: '没有等阶低于玩家两阶及以上的护具可售。' };
    const sellIds = new Set(sales.map(({ armor }) => armor.id));
    const value = sales.reduce((sum, entry) => sum + entry.value, 0);
    this.data.armors = this.data.armors.filter((armor) => !sellIds.has(armor.id));
    this.game.state.lingshi += value;
    this.finish(`已出售 ${sales.length} 件过时护具，获得 ${value} 灵石。`);
    return { ok: true, count: sales.length, value };
  }

  listWeapon(weaponId, price) {
    const weapon = this.data.weapons.find((entry) => entry.id === weaponId);
    price = positiveInt(price);
    if (!weapon || price < 1 || this.data.auction.listings.length >= 12) return { ok: false, message: '兵器或价格无效，最多挂单十二件。' };
    if (this.data.equippedWeaponId === weaponId) return { ok: false, message: '请先卸下兵器。' };
    this.data.weapons = this.data.weapons.filter((entry) => entry.id !== weaponId);
    this.data.auction.listings.push({ id: `l_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, type: 'weapon', weaponId: weapon.id, templateId: weapon.templateId, upgrade: weapon.upgrade, price, day: this.game.state.day });
    this.finish('兵器已挂到拍卖行，售出后所得进入待领取账目。');
    return { ok: true };
  }

  listItem(templateId, price) {
    price = positiveInt(price);
    if (!ITEMS_KEYS.has(templateId) || !this.game.itemCount(templateId) || price < 1 || this.data.auction.listings.length >= 12) return { ok: false, message: '物品、数量或价格无效。' };
    this.game.removeItem(templateId, 1);
    this.data.auction.listings.push({ id: `l_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, type: 'item', templateId, count: 1, price, day: this.game.state.day });
    this.finish('物品已挂到拍卖行。');
    return { ok: true };
  }

  listFormation(id, price) {
    price = positiveInt(price);
    // 阵图按实例挂单：布阵即消耗，因此行囊中的阵图均可寄售
    const inst = this.data.formations.find((f) => f.id === id);
    if (!inst || price < 1 || this.data.auction.listings.length >= 12) return { ok: false, message: '没有可挂单的阵图，价格需大于零。' };
    this.data.formations = this.data.formations.filter((entry) => entry !== inst);
    this.data.auction.listings.push({ id: `l_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`, type: 'formation', templateId: id, price, day: this.game.state.day });
    this.finish('阵图已挂到拍卖行。');
    return { ok: true };
  }

  cancelListing(id) {
    const listing = this.data.auction.listings.find((entry) => entry.id === id);
    if (!listing) return { ok: false, message: '挂单不存在。' };
    if (listing.type === 'weapon') this.data.weapons.push({ id: listing.weaponId, templateId: listing.templateId, upgrade: listing.upgrade });
    if (listing.type === 'formation') this.addFormation(listing.templateId);
    if (listing.type === 'item') this.game.addItem(listing.templateId, listing.count || 1);
    this.data.auction.listings = this.data.auction.listings.filter((entry) => entry.id !== id);
    this.finish('已撤回挂单。');
    return { ok: true };
  }

  refreshAuction() {
    const auction = this.data.auction;
    if (auction.day === this.game.state.day) return;
    for (const listing of auction.listings) auction.sold.push({ id: listing.id, price: Math.floor(listing.price * 0.8) });
    auction.listings = [];
    auction.day = this.game.state.day;
    auction.stock = AUCTION_STOCK.map((entry) => ({ ...entry }));
  }

  buyForgeMaterial(id, count = 1) {
    const material = FORGE_MATERIALS[id];
    const amount = Math.floor(Number(count) || 1);
    if (!material || amount < 1 || amount > 99) return { ok: false, message: '锻材或购买数量无效。' };
    if (material.tier > this.game.playerItemTier()) {
      return { ok: false, message: `需要 ${this.game.itemTierRealmName(material.tier)} 才能购买${material.name}。` };
    }
    const cost = material.price * amount;
    if (this.game.state.lingshi < cost) return { ok: false, message: `灵石不足，需要 ${cost} 灵石。` };
    this.game.state.lingshi -= cost;
    this.game.addItem(id, amount);
    this.finish(`购得${material.name} ×${amount}，花费 ${cost} 灵石。`);
    return { ok: true, id, count: amount, cost };
  }

  buyBaigong(kind, id, count = 1, maxTier = 4) {
    const allowed = { pill: EXTRA_ITEMS, formation: FORMATIONS, weapon: WEAPONS, material: FORGE_MATERIALS };
    const catalogue = Object.prototype.hasOwnProperty.call(allowed, kind) ? allowed[kind] : null;
    const def = catalogue && Object.prototype.hasOwnProperty.call(catalogue, id) ? catalogue[id] : null;
    if (!def) return { ok: false, message: '这件货物不属于百工坊。' };
    if ((def.tier || 1) > maxTier || (def.tier || 1) > this.game.playerItemTier()) {
      return { ok: false, message: '此货物当前不可购入。' };
    }
    const price = baigongPrice(kind, def);
    const rawAmount = Number(count);
    const amount = Math.floor(rawAmount);
    if (!Number.isInteger(rawAmount) || amount < 1 || amount > 999) return { ok: false, message: '购买数量需为 1～999 的整数。' };
    const cost = price * amount;
    if (this.game.state.lingshi < cost) return { ok: false, message: `灵石不足，购买 ${amount} 份需要 ${cost} 灵石。` };
    this.game.state.lingshi -= cost;
    if (kind === 'pill' || kind === 'material') this.game.addItem(id, amount);
    for (let i = 0; i < amount; i += 1) {
      if (kind === 'formation') this.addFormation(id);
      if (kind === 'weapon') this.addWeapon(id);
    }
    this.finish(`购得「${def.name}」×${amount}，花费 ${cost} 灵石。`);
    return { ok: true, count: amount, cost, price };
  }

  buyTianjiaoBaigong(kind, id, count = 1) {
    const entry = tianjiaoBaigongGood(kind, id);
    if (!entry) return { ok: false, message: '这件货物不属于天骄城百工坊。' };
    const playerTier = this.game.playerItemTier();
    if (entry.tier > playerTier) {
      return { ok: false, message: `需要 ${this.game.itemTierRealmName(entry.tier)} 才能购入。` };
    }
    const rawAmount = Number(count);
    const amount = Math.floor(rawAmount);
    if (!Number.isInteger(rawAmount) || amount < 1 || amount > 999) return { ok: false, message: '购买数量需为 1～999 的整数。' };
    const cost = entry.price * amount;
    if (this.game.state.lingshi < cost) return { ok: false, message: `灵石不足，购买 ${amount} 份需要 ${cost} 灵石。` };
    this.game.state.lingshi -= cost;
    if (entry.kind === 'pill' || entry.kind === 'material') this.game.addItem(entry.id, amount);
    for (let i = 0; i < amount; i += 1) {
      if (entry.kind === 'weapon') this.addWeapon(entry.id);
      if (entry.kind === 'formation') this.addFormation(entry.id);
    }
    this.finish(`购得「${entry.def.name}」×${amount}，花费 ${cost} 灵石。`);
    return { ok: true, entry, count: amount, cost };
  }

  buyStock(type, id) {
    this.refreshAuction();
    const entry = this.data.auction.stock.find((stock) => stock.type === type && stock.id === id);
    if (!entry) return { ok: false, message: '货物已经售出。' };
    if (this.game.state.lingshi < entry.price) return { ok: false, message: '灵石不足。' };
    // 限购：商品阶位不得高于玩家当前境界阶位
    const definition = type === 'weapon' ? WEAPONS[id] : type === 'formation' ? FORMATIONS[id] : EXTRA_ITEMS[id] || GEMS[id];
    if ((definition?.tier || 1) > this.game.playerItemTier()) {
      return { ok: false, message: '此物阶位高于当前境界，尚无资格购入。' };
    }
    if (type === 'weapon' && !WEAPONS[id]) return { ok: false, message: '货物无效。' };
    if (type === 'item' && !this.game.state.items[id] && !EXTRA_ITEMS[id] && !GEMS[id] && !['peiyuan_dan'].includes(id)) return { ok: false, message: '货物无效。' };
    this.game.state.lingshi -= entry.price;
    if (type === 'weapon') this.addWeapon(id);
    if (type === 'formation') this.addFormation(id);
    if (type === 'item') this.game.addItem(id, entry.count || 1);
    this.data.auction.stock = this.data.auction.stock.filter((stock) => stock !== entry);
    this.finish(`拍得 ${entry.id}，花费 ${entry.price} 灵石。`);
    return { ok: true };
  }

  buyListing(id) {
    const listing = this.data.auction.listings.find((entry) => entry.id === id);
    if (!listing) return { ok: false, message: '挂单已不存在。' };
    if (this.game.state.lingshi < listing.price) return { ok: false, message: '灵石不足。' };
    this.game.state.lingshi -= listing.price;
    if (listing.type === 'weapon') this.data.weapons.push({ id: listing.weaponId, templateId: listing.templateId, upgrade: listing.upgrade });
    if (listing.type === 'formation') this.addFormation(listing.templateId);
    if (listing.type === 'item') this.game.addItem(listing.templateId, listing.count || 1);
    this.data.auction.listings = this.data.auction.listings.filter((entry) => entry.id !== id);
    this.finish(`购得挂单货物，支出 ${listing.price} 灵石。`);
    return { ok: true };
  }

  claimProceeds() {
    const total = this.data.auction.sold.reduce((sum, entry) => sum + positiveInt(entry.price), 0);
    if (!total) return { ok: false, message: '暂无可领取的货款。' };
    this.game.state.lingshi += total;
    this.data.auction.sold = [];
    this.data.stats.auctionSales += 1;
    this.finish(`领取货款 ${total} 灵石（已扣除两成佣金）。`);
    return { ok: true };
  }

  endCombatBuffs() {
    this.data.buffs = [];
  }

  damageReduction() {
    return this.data.buffs.reduce((sum, buff) => sum + (buff.damageReduction || 0), 0);
  }

  skillPower() {
    const armorBonus = this.stats().skillPower || 0;
    const buffBonus = this.data.buffs.reduce((sum, buff) => sum + (buff.skillPower || 0), 0);
    return armorBonus + buffBonus;
  }

  finish(message) {
    if (this.game.state) {
      this.game.state.hp = Math.max(1, Math.min(this.game.state.hp, this.game.maxHp));
      this.game.state.qi = Math.max(0, Math.min(this.game.state.qi, this.game.maxQi));
    }
    this.game.save();
    this.game.ui?.updateHUD(this.game);
    this.game.ui?.refreshPanel();
    this.game.notify(message, 'item');
  }
}
