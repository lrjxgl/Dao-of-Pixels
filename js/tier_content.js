export const TIER_COLORS = ['#aeb8c8', '#79c98a', '#69aee8', '#b987e8', '#efb95f', '#f17f9f', '#f0dfb0', '#f39b72', '#ff6f91'];
export const TIER_NAMES = {
  weapon: ['凡器', '法器', '灵器', '宝器', '法宝', '道器', '圣器', '准帝器', '帝器'],
  pill: ['凡丹', '灵丹', '宝丹', '玄丹', '地丹', '天丹', '道丹', '圣丹', '帝丹'],
  formation: ['凡阵', '灵阵', '玄阵', '地阵', '天阵', '道阵', '圣阵', '帝阵'],
};
const CHINESE_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const FEATURES = {
  weapon: [
    '凡铁凡材，粗纹浅刻，仅承基础灵气。',
    '灵材入胚，铭基础器纹，可施展简单术法。',
    '器纹与灵力共鸣，有稳定器枢，可自主锁灵。',
    '器蕴宝光，器魂雏形，可自动护主、锁药锁灵。',
    '器魂初成，可独立交感天地，有独有神通。',
    '器灵悟道，灵与道合，可引天地大势、短暂独立作战。',
    '承载圣人道则，可抗天劫、镇气运。',
    '准帝级法则所铸，至尊可初步发挥真正威力。',
    '大帝极道法则所化，完全复苏可打出大帝级镇压。',
  ],
  pill: [
    '凡草凡材，调理气血、辟谷疗凡伤，药力粗浅。',
    '灵草入丹，有基础丹纹，助筑基、疗伤、回灵。',
    '丹蕴宝光，药力化液，助金丹破境，开始有锁药之能。',
    '丹纹玄妙，可助元婴凝练、化神悟道，高阶有模糊丹灵。',
    '引地脉灵机入丹，丹灵初成，可助炼虚触碰法则。',
    '夺天地造化，丹灵可择主，助合体合道、大乘圆满。',
    '蕴含本源道则，可助渡劫抗天，丹灵通玄。',
    '圣人道果所化，一丹镇气运，可疗圣伤、续圣途。',
    '大帝道果外化，承载极道法则，可助准帝叩帝关。',
  ],
  formation: [
    '凡材刻纹，可聚灵、迷烟、警戒、困兽。',
    '灵石灵材布阵，可攻防困杀，有稳定阵眼。',
    '阵纹玄变，可连环变阵，金丹修士需先破阵眼。',
    '引地脉地势，阵灵雏形，可困元婴、伤化神。',
    '借天地大势，阵灵初成，可自动补阵、独立困杀。',
    '蕴含本源法则，阵灵悟道，可封空间、护道合道。',
    '圣人道则刻录，可抗天劫、封禁一域、镇气运。',
    '大帝极道法则所化，完全复苏可镇压大帝级。',
  ],
};

export function gradeName(system, tier, grade) {
  if (system === 'weapon' && tier === 7) return grade === 1 ? '传世' : '一般';
  if (system === 'pill' && tier === 7) return grade === 1 ? '传世' : '一般';
  if (system === 'formation' && tier === 8) return '极道帝阵';
  if (system === 'weapon' && tier === 9) return '极道帝器';
  if (system === 'pill' && tier === 9) return '极道帝丹';
  return ['下品', '中品', '上品', '极品'][grade] || '下品';
}

export function tierMeta(system, tier, grade = 0) {
  const index = Math.max(0, Number(tier) - 1);
  const tiers = TIER_NAMES[system];
  if (!tiers) return null;
  const name = tiers[index];
  if (!name) return null;
  return {
    tier,
    grade,
    name: `${CHINESE_NUMBERS[index]}阶·${name}`,
    gradeName: gradeName(system, tier, grade),
    color: TIER_COLORS[index],
    feature: FEATURES[system][index],
  };
}

export const PROFESSION_RANKS = {
  alchemist: ['丹徒', '丹士', '丹师', '大丹师', '丹王', '丹皇', '丹宗', '丹尊', '丹圣', '丹帝'],
  formation_master: ['阵徒', '阵士', '阵师', '大阵师', '阵王', '阵皇', '阵宗', '阵尊', '阵圣', '阵帝'],
  artificer: ['器徒', '器士', '器师', '大器师', '器王', '器皇', '器宗', '器尊', '器圣', '器帝'],
};
export const PROFESSION_XP = [0, 40, 100, 200, 340, 540, 820, 1200, 1750, 2500];

export function requiredProfessionLevel(tier, grade = 0) {
  const base = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10][tier] || 1;
  return Math.min(10, base + (tier >= 3 && tier <= 6 ? Math.floor(grade / 2) : 0));
}

const weapon = (id, name, kind, tier, grade, atk, extra = {}, price) => ({
  id, name, kind, tier, grade, quality: 'common', base: { atk, ...extra }, price: price || Math.round(70 * tier ** 1.8 * (1 + grade * 0.45)), desc: FEATURES.weapon[tier - 1],
});
const weaponRows = [
  ['iron_sword', '青云铁剑', '剑', 1, 0, 7], ['green_sword', '青竹剑', '剑', 1, 1, 9, { qi: 4 }], ['heavy_blade', '镇岳刀', '刀', 1, 2, 12, { def: 2 }], ['ghost_blade', '幽篁匕', '匕', 1, 3, 13, { crit: 0.04 }],
  ['liuyun_sword', '流云剑', '剑', 2, 0, 18, { qi: 6 }], ['xuantie_blade', '玄铁重刀', '刀', 2, 1, 23, { def: 4 }], ['luo_shen_sword', '洛神刺', '匕', 2, 2, 22, { crit: 0.06 }], ['lingyu_sword', '灵雨剑', '剑', 2, 3, 27, { qi: 12 }],
  ['beidi_sword', '北戍剑', '剑', 3, 0, 32, { hp: 30 }], ['minghong_sword', '鸣鸿剑', '剑', 3, 1, 38, { crit: 0.08 }], ['henghai_blade', '横海刀', '刀', 3, 2, 43, { def: 7 }], ['qingming_dagger', '清明灵匕', '匕', 3, 3, 46, { crit: 0.1 }],
  ['gui_shuo_blade', '鬼朔刀', '刀', 4, 0, 55, { def: 9 }], ['zi_xiao_sword', '紫霄雷剑', '剑', 4, 1, 62, { qi: 35, crit: 0.08 }], ['zhenyue_halberd', '镇岳方天戟', '戟', 4, 2, 70, { hp: 90 }], ['canlong_bow', '骖龙灵弓', '弓', 4, 3, 78, { crit: 0.14 }],
  ['xuanyuan_blade', '轩辕断魂戟', '戟', 5, 0, 92, { hp: 120 }], ['zhaohun_sword', '召魂古剑', '剑', 5, 1, 108, { qi: 80 }], ['xuanyu_blade', '玄御天刀', '刀', 5, 2, 122, { def: 24 }], ['lihuo_spear', '离火焚天枪', '枪', 5, 3, 138, { crit: 0.16 }],
  ['daowu_sword', '道无常剑', '剑', 6, 0, 165, { qi: 140, crit: 0.1 }], ['jueshi_blade', '绝世皇刀', '刀', 6, 1, 188, { def: 40 }], ['yinlei_dagger', '阴阳雷匕', '匕', 6, 2, 205, { crit: 0.2 }], ['lianxu_halberd', '凌霄御天戟', '戟', 6, 3, 228, { hp: 320, def: 20 }],
  ['chengsheng_sword', '承圣古剑', '剑', 7, 0, 310, { hp: 500, def: 55 }], ['chuanshi_shengjian', '传世·山河剑', '剑', 7, 1, 390, { qi: 420, crit: 0.2 }],
  ['zhundi_sword', '准帝·镇命剑', '剑', 8, 0, 500, { hp: 900, def: 90 }], ['zhundi_blade', '准帝·焚世刀', '刀', 8, 1, 535, { atk: 20, crit: 0.16 }], ['zhundi_halberd', '准帝·问天戟', '戟', 8, 2, 570, { hp: 1300, def: 110 }], ['zhundi_dagger', '准帝·斩道匕', '匕', 8, 3, 610, { crit: 0.26 }],
  ['taixu_sword', '太虚问道剑', '剑', 9, 0, 820, { qi: 900, crit: 0.3 }, 18000],
  ['shanhe_axe', '裂石斧', '斧', 1, 0, 6, { hp: 10 }], ['huoyun_gun', '火云枪', '枪', 1, 1, 10, { qi: 4 }], ['qingfeng_bian', '清风鞭', '鞭', 1, 2, 11, { def: 3 }], ['pojun_gong', '破军木弓', '弓', 1, 3, 12, { crit: 0.05 }],
  ['hanshuang_gun', '寒霜枪', '枪', 2, 0, 17, { def: 3 }], ['lieyan_fu', '烈焰战斧', '斧', 2, 1, 22, { hp: 25 }], ['yinhuo_bian', '阴火鞭', '鞭', 2, 2, 21, { crit: 0.05 }], ['zhuiyun_gong', '追云弓', '弓', 2, 3, 26, { crit: 0.12, qi: 8 }],
  ['hanbing_gun', '玄冰长枪', '枪', 3, 0, 30, { def: 5, hp: 20 }], ['kaishan_fu', '开山灵斧', '斧', 3, 1, 36, { hp: 45 }], ['panshe_bian', '蟠蛇软鞭', '鞭', 3, 2, 42, { qi: 25 }], ['luori_gong', '落日神弓', '弓', 3, 3, 45, { crit: 0.16 }],
  ['pohai_gun', '破海蛟枪', '枪', 4, 0, 53, { def: 8 }], ['tianshi_fu', '天师宝斧', '斧', 4, 1, 61, { hp: 110 }], ['jiaolong_bian', '蛟龙鞭', '鞭', 4, 2, 69, { qi: 45 }], ['guanghan_bow', '广寒冰弓', '弓', 4, 3, 77, { crit: 0.15, qi: 30 }],
  ['tunhai_gun', '吞海神枪', '枪', 5, 0, 90, { def: 20, hp: 100 }], ['mieji_fu', '灭劫战斧', '斧', 5, 1, 106, { hp: 180 }], ['kunlun_bian', '昆仑神鞭', '鞭', 5, 2, 121, { qi: 110, def: 15 }], ['shekong_bow', '射空神弓', '弓', 5, 3, 137, { crit: 0.22 }],
  ['pandi_gun', '判地神枪', '枪', 6, 0, 163, { hp: 300, def: 25 }], ['zhuxie_fu', '诛邪道斧', '斧', 6, 1, 187, { atk: 18, hp: 240 }], ['chanyun_bian', '缠云道鞭', '鞭', 6, 2, 204, { qi: 200, crit: 0.12 }], ['tianji_bow', '天机神弓', '弓', 6, 3, 227, { crit: 0.24, qi: 180 }],
  ['shengwei_gun', '圣威破军枪', '枪', 7, 0, 305, { hp: 520, def: 50 }], ['chuanshi_shengong', '传世·贯日圣弓', '弓', 7, 1, 388, { crit: 0.24, qi: 400 }],
  ['zhundi_gun', '准帝·贯岳枪', '枪', 8, 0, 498, { hp: 950, def: 85 }], ['zhundi_fu', '准帝·裂天斧', '斧', 8, 1, 533, { atk: 22, hp: 1100 }], ['zhundi_bian', '准帝·缚龙鞭', '鞭', 8, 2, 568, { qi: 800, def: 70 }], ['zhundi_bow', '准帝·射日弓', '弓', 8, 3, 608, { crit: 0.28, qi: 600 }],
  ['hongmeng_gun', '鸿蒙一气枪', '枪', 9, 0, 800, { qi: 850, def: 130, crit: 0.2 }, 17500],
  ['panhuang_bow', '盘皇射天弓', '弓', 9, 0, 845, { crit: 0.32, hp: 1500 }, 19000],
];
export const WEAPON_TIER_CONTENT = Object.fromEntries(weaponRows.map((row) => [row[0], weapon(...row)]));

const pill = (id, name, tier, grade, effect, price) => ({
  id, name, tier, grade, kind: '丹药', color: TIER_COLORS[tier - 1], price, usable: true,
  desc: `${FEATURES.pill[tier - 1]}${effect.desc || ''}`, ...effect,
});
const pillRows = [
  ['jinkuang_yao', '金疮药', 1, 0, { use: { hp: 40 }, desc: '恢复 40 点气血。' }, 25],
  ['huiqi_dan', '回气丹', 1, 1, { use: { qi: 30 }, desc: '恢复 30 点灵力。' }, 30],
  ['peiyuan_dan', '培元丹', 1, 2, { use: { hp: 80 }, desc: '恢复 80 点气血。' }, 60],
  ['ningshen_dan', '凝神丹', 1, 3, { use: { qi: 60 }, desc: '恢复 60 点灵力。' }, 55],
  ['lianqi_dan', '炼气丹', 2, 0, { use: { hp: 180, qi: 90 }, desc: '恢复 180 点气血与 90 点灵力。' }, 100],
  ['guiling_dan', '龟灵丹', 2, 1, { use: { hp: 350 }, buff: { id: 'ironwall', turns: 2, damageReduction: 0.3 }, desc: '恢复 350 点气血，两回合减伤三成。' }, 150],
  ['juqi_dan', '聚气丹', 2, 2, { use: { qi: 160 }, buff: { id: 'focus', turns: 3, skillPower: 0.2 }, desc: '恢复 160 点灵力，三回合技能伤害提高两成。' }, 190],
  ['tieyu_dan', '铁骨丹', 2, 3, { use: { hp: 200 }, buff: { id: 'ironwill', turns: 3, damageReduction: 0.2 }, desc: '恢复 200 点气血，三回合减伤两成。' }, 210],
  ['huanghun_dan', '还魂丹', 3, 0, { use: { hp: 800, qi: 400 }, buff: { id: 'revive', turns: 1, damageReduction: 0.5 }, desc: '恢复 800 点气血与 400 点灵力，一回合减伤五成。' }, 320],
  ['qingxuan_dan', '清玄丹', 3, 1, { use: { qi: 400 }, desc: '恢复 400 点灵力。' }, 380],
  ['longxue_dan', '龙血丹', 3, 2, { use: { hp: 800 }, desc: '恢复 800 点气血。' }, 450],
  ['pojing_dan', '破境丹', 3, 3, { use: { hp: 700, qi: 350 }, desc: '恢复 700 点气血与 350 点灵力。' }, 520],
  ['yuanying_dan', '元婴丹', 4, 0, { use: { hp: 1400, qi: 700 }, desc: '恢复 1400 点气血与 700 点灵力。' }, 800],
  ['huashen_dan', '化神丹', 4, 1, { use: { hp: 1600, qi: 800 }, desc: '恢复 1600 点气血与 800 点灵力。' }, 980],
  ['diling_dan', '地灵丹', 4, 2, { use: { hp: 1200 }, buff: { id: 'earthshield', turns: 3, damageReduction: 0.35 }, desc: '恢复 1200 点气血，三回合减伤三成五。' }, 1150],
  ['xuanpo_dan', '玄魄丹', 4, 3, { use: { qi: 1200 }, buff: { id: 'soulfocus', turns: 3, skillPower: 0.3 }, desc: '恢复 1200 点灵力，三回合技能伤害提高三成。' }, 1300],
  ['lianxu_dan', '炼虚丹', 5, 0, { use: { hp: 3200, qi: 1600 }, desc: '恢复 3200 点气血与 1600 点灵力。' }, 1800],
  ['heti_dan', '合体丹', 5, 1, { use: { hp: 3000, qi: 1500 }, desc: '恢复 3000 点气血与 1500 点灵力。' }, 2200],
  ['tianxin_dan', '天心丹', 5, 2, { use: { hp: 3600, qi: 1800 }, desc: '恢复 3600 点气血与 1800 点灵力。' }, 2600],
  ['daozhong_dan', '道种丹', 5, 3, { use: { hp: 2800, qi: 1400 }, buff: { id: 'daofocus', turns: 4, skillPower: 0.4 }, desc: '恢复 2800 点气血与 1400 点灵力，四回合技能伤害提高四成。' }, 3000],
  ['dacheng_dan', '大乘丹', 6, 0, { use: { hp: 12000, qi: 6000 }, desc: '恢复 12000 点气血与 6000 点灵力。' }, 4200],
  ['tianhuan_dan', '天还丹', 6, 1, { use: { hp: 13000, qi: 6500 }, buff: { id: 'heavenshield', turns: 3, damageReduction: 0.45 }, desc: '恢复 13000 点气血与 6500 点灵力，三回合减伤四成五。' }, 5000],
  ['taixu_dan', '太虚丹', 6, 2, { use: { hp: 15000, qi: 7500 }, buff: { id: 'voidshield', turns: 4, damageReduction: 0.5 }, desc: '恢复 15000 点气血与 7500 点灵力，四回合减伤五成。' }, 5800],
  ['wudao_dan', '悟道丹', 6, 3, { use: { hp: 14000, qi: 7000 }, desc: '恢复 14000 点气血与 7000 点灵力。' }, 6500],
  ['shengyuan_dan', '圣元丹', 7, 0, { use: { hp: 12000, qi: 6000 }, desc: '恢复 12000 点气血与 6000 点灵力。' }, 9000],
  ['chuanshi_dao_dan', '传世·镇运丹', 7, 1, { use: { hp: 16000, qi: 8000 }, buff: { id: 'saintshield', turns: 5, damageReduction: 0.6 }, desc: '恢复 16000 点气血与 8000 点灵力，五回合减伤六成。' }, 13000],
  ['zhundi_dan', '准帝玄丹', 8, 0, { use: { hp: 20000, qi: 10000 }, desc: '恢复 20000 点气血与 10000 点灵力。' }, 18000],
  ['dilu_dan', '帝路登极丹', 8, 1, { use: { hp: 26000, qi: 13000 }, desc: '恢复 26000 点气血与 13000 点灵力。' }, 22000],
  ['zhenyun_dan', '镇运帝丹', 8, 2, { use: { hp: 30000, qi: 15000 }, buff: { id: 'emperorshield', turns: 5, damageReduction: 0.65 }, desc: '恢复 30000 点气血与 15000 点灵力，五回合减伤六成五。' }, 26000],
  ['wenxin_dan', '帝路问心丹', 8, 3, { use: { hp: 26000, qi: 13000 }, buff: { id: 'emperorfocus', turns: 5, skillPower: 0.5 }, desc: '恢复 26000 点气血与 13000 点灵力，五回合技能伤害提高五成。' }, 30000],
  ['taixu_di_dan', '太虚极道帝丹', 9, 3, { use: { hp: 60000, qi: 30000 }, buff: { id: 'taixuemperor', turns: 6, damageReduction: 0.7, skillPower: 0.6 }, desc: '恢复 60000 点气血与 30000 点灵力，六回合减伤七成、技能伤害提高六成。' }, 60000],
  ['yuanqi_san', '元气散', 1, 0, { use: { hp: 25, qi: 15 }, desc: '恢复 25 点气血与 15 点灵力。' }, 28],
  ['qingxin_dan', '清心丹', 1, 1, { use: { qi: 40 }, desc: '恢复 40 点灵力。' }, 42],
  ['zhuifeng_san', '追风散', 1, 2, { use: { hp: 60 }, desc: '恢复 60 点气血。' }, 65],
  ['guben_dan', '固本丹', 1, 3, { use: { hp: 60, qi: 30 }, desc: '恢复 60 点气血与 30 点灵力。' }, 90],
  ['ningxue_dan', '凝血丹', 2, 0, { use: { hp: 260 }, desc: '恢复 260 点气血。' }, 120],
  ['biling_dan', '碧灵丹', 2, 1, { use: { qi: 200 }, desc: '恢复 200 点灵力。' }, 140],
  ['tunling_dan', '吞灵丹', 2, 2, { use: { hp: 200, qi: 160 }, desc: '恢复 200 点气血与 160 点灵力。' }, 170],
  ['huqi_dan', '护气丹', 2, 3, { use: { hp: 240 }, buff: { id: 'ironwill', turns: 3, damageReduction: 0.25 }, desc: '恢复 240 点气血，三回合减伤两成五。' }, 230],
  ['huitian_dan', '回天丹', 3, 0, { use: { hp: 650 }, desc: '恢复 650 点气血。' }, 350],
  ['biye_dan', '碧液丹', 3, 1, { use: { qi: 520 }, desc: '恢复 520 点灵力。' }, 400],
  ['xuanling_dan', '玄灵丹', 3, 2, { use: { hp: 650, qi: 520 }, desc: '恢复 650 点气血与 520 点灵力。' }, 480],
  ['jinya_dan', '金牙丹', 3, 3, { use: { hp: 600 }, buff: { id: 'ironwall', turns: 3, damageReduction: 0.3 }, desc: '恢复 600 点气血，三回合减伤三成。' }, 560],
  ['posha_dan', '破煞丹', 4, 0, { use: { hp: 1800, qi: 1200 }, desc: '恢复 1800 点气血与 1200 点灵力。' }, 880],
  ['yuning_dan', '玉凝丹', 4, 1, { use: { hp: 1800 }, desc: '恢复 1800 点气血。' }, 1020],
  ['xuanyue_dan', '玄月丹', 4, 2, { use: { qi: 1500 }, desc: '恢复 1500 点灵力。' }, 1200],
  ['lingxi_dan', '灵犀丹', 4, 3, { buff: { id: 'soulfocus', turns: 4, skillPower: 0.35 }, desc: '四回合技能伤害提高三成五。' }, 1450],
  ['diling_poyu_dan', '地灵破狱丹', 5, 0, { use: { hp: 3600, qi: 1800 }, desc: '恢复 3600 点气血与 1800 点灵力。' }, 2000],
  ['guiyuan_dan', '归元地丹', 5, 1, { use: { hp: 3600, qi: 1800 }, desc: '恢复 3600 点气血与 1800 点灵力。' }, 2400],
  ['shandi_dan', '山地守心丹', 5, 2, { use: { hp: 3000 }, buff: { id: 'earthshield', turns: 4, damageReduction: 0.4 }, desc: '恢复 3000 点气血，四回合减伤四成。' }, 2900],
  ['wufa_dan', '悟法地丹', 5, 3, { use: { hp: 3000, qi: 1500 }, buff: { id: 'daofocus', turns: 4, skillPower: 0.45 }, desc: '恢复 3000 点气血与 1500 点灵力，四回合技能伤害提高四成五。' }, 3400],
  ['tiansui_dan', '天髓丹', 6, 0, { use: { hp: 13000, qi: 6500 }, desc: '恢复 13000 点气血与 6500 点灵力。' }, 4800],
  ['jiutian_huiqi_dan', '九天回气丹', 6, 1, { use: { qi: 8000 }, desc: '恢复 8000 点灵力。' }, 5600],
  ['tianhu_dan', '天护丹', 6, 2, { use: { hp: 15000 }, buff: { id: 'heavenshield', turns: 4, damageReduction: 0.5 }, desc: '恢复 15000 点气血，四回合减伤五成。' }, 6400],
  ['zaohua_dan', '造化天丹', 6, 3, { use: { hp: 14000, qi: 7000 }, buff: { id: 'voidshield', turns: 4, damageReduction: 0.4, skillPower: 0.3 }, desc: '恢复 14000 点气血与 7000 点灵力，四回合减伤四成、技能伤害提高三成。' }, 7600],
  ['shengxing_dan', '圣行丹', 7, 0, { use: { hp: 16000, qi: 8000 }, desc: '恢复 16000 点气血与 8000 点灵力。' }, 10500],
  ['chuanshi_wen_dan', '传世·问圣丹', 7, 1, { use: { hp: 18000, qi: 9000 }, desc: '恢复 18000 点气血与 9000 点灵力。' }, 15000],
  ['shengshi_dan', '圣世续命丹', 8, 0, { use: { hp: 26000 }, desc: '恢复 26000 点气血。' }, 20000],
  ['zhundi_ling_dan', '准帝灵韵丹', 8, 1, { use: { qi: 15000 }, desc: '恢复 15000 点灵力。' }, 24000],
  ['zhundi_bao_dan', '准帝保命丹', 8, 2, { use: { hp: 30000, qi: 15000 }, buff: { id: 'emperorshield', turns: 4, damageReduction: 0.55 }, desc: '恢复 30000 点气血与 15000 点灵力，四回合减伤五成五。' }, 28000],
  ['wentian_dan', '问天圣丹', 8, 3, { use: { hp: 28000, qi: 14000 }, desc: '恢复 28000 点气血与 14000 点灵力。' }, 34000],
  ['hongmeng_di_dan', '鸿蒙帝丹', 9, 3, { use: { hp: 72000, qi: 36000 }, desc: '恢复 72000 点气血与 36000 点灵力。' }, 72000],
];
export const PILL_TIER_CONTENT = Object.fromEntries(pillRows.map((row) => [row[0], pill(...row)]));
export const ITEM_TIERS = Object.fromEntries(pillRows.map(([id, , tier, grade]) => [id, { tier, grade }]));

// 锻兵金属：一至九阶各自对应，避免帝器强化仍消耗凡铁
export const FORGE_MATERIALS = {
  xuantie: { name: '玄铁', tier: 1, color: '#9aa4b8', price: 60, desc: '沉甸甸的黑色铁块，适合锻造一、二阶法器坯胎与基础兵刃。' },
  hantie: { name: '寒铁', tier: 2, color: '#8fc8d8', price: 150, desc: '蕴藏寒气的灵铁，可承载二阶法器的灵纹，是筑基修士炼兵的常用材料。' },
  lingwen_steel: { name: '灵纹钢', tier: 3, color: '#79c98a', price: 360, desc: '锻打时会自然生成灵纹的精钢，适合炼制三阶灵器。' },
  xingwen_iron: { name: '星纹铁', tier: 4, color: '#69aee8', price: 720, desc: '陨星碎片与地火共炼而成，星纹可稳固四阶宝器的器枢。' },
  dixin_molten_gold: { name: '地心熔金', tier: 5, color: '#efb95f', price: 1450, desc: '取自地肺火脉的熔金，须以灵力塑形，是五阶法宝的主锻材。' },
  taixu_divine_iron: { name: '太虚神铁', tier: 6, color: '#b987e8', price: 2800, desc: '虚空中沉淀的神铁，轻若鸿毛却能承载道纹，适合六阶道器。' },
  shengdao_crystal_gold: { name: '圣道金晶', tier: 7, color: '#f0dfb0', price: 5200, desc: '圣道法则浸润出的金晶，铸兵时可令器灵承载圣人道则。' },
  zhundi_divine_gold: { name: '准帝神金', tier: 8, color: '#f39b72', price: 9500, desc: '准帝级神兵的核心锻材，每一缕都蕴含着至尊法则。' },
  diyun_dao_gold: { name: '帝韵道金', tier: 9, color: '#ff6f91', price: 18000, desc: '缠绕极道帝韵的神金，唯有此等材料才能承接九阶帝器的强化与重铸。' },
};

const FORGE_MATERIAL_IDS = Object.keys(FORGE_MATERIALS);

export function forgeMaterialForTier(tier) {
  const value = Math.min(9, Math.max(1, Number(tier) || 1));
  return FORGE_MATERIAL_IDS[value - 1];
}

// 宝石：兵器合成材料，按兵器阶位分档
export const GEMS = {
  baoshi_ling: { name: '灵纹石', tier: 1, color: '#8fd6c8', price: 60, desc: '蕴含微弱灵纹的低阶晶石，是合成一、二阶兵器的材料。' },
  baoshi_hun: { name: '魂晶石', tier: 3, color: '#69aee8', price: 220, desc: '凝聚魂力而成的晶石，是合成三、四阶兵器的材料。' },
  baoshi_dixin: { name: '地心灵晶', tier: 5, color: '#b987e8', price: 850, desc: '地脉深处凝结的宝晶，是合成五、六阶兵器的材料。' },
  baoshi_tianwai: { name: '天外陨晶', tier: 7, color: '#efb95f', price: 2600, desc: '自天外陨铁中萃取的圣晶，是合成七、八阶兵器的材料。' },
  baoshi_diyun: { name: '帝韵神晶', tier: 9, color: '#ff6f91', price: 9000, desc: '承载极道法则的神晶，合成九阶帝器必不可少的钥匙。' },
};

export function gemForTier(tier) {
  const value = Math.min(9, Math.max(1, Number(tier) || 1));
  if (value <= 2) return 'baoshi_ling';
  if (value <= 4) return 'baoshi_hun';
  if (value <= 6) return 'baoshi_dixin';
  if (value <= 8) return 'baoshi_tianwai';
  return 'baoshi_diyun';
}

export function pillsOfTier(tier) {
  const value = Math.min(9, Math.max(1, Number(tier) || 1));
  return Object.keys(PILL_TIER_CONTENT).filter((id) => PILL_TIER_CONTENT[id].tier === value);
}

export function weaponsOfTier(tier) {
  const value = Math.min(9, Math.max(1, Number(tier) || 1));
  return Object.keys(WEAPON_TIER_CONTENT).filter((id) => WEAPON_TIER_CONTENT[id].tier === value && WEAPON_TIER_CONTENT[id].grade <= 1);
}

const formationStatLabels = { atk: '攻击', def: '防御', hp: '气血上限', qi: '灵力上限' };

// 阵图可与多件装备、多座阵域叠加，因此面板属性必须低于同阶单件装备。
// 以同阶最低兵器主攻击、同阶主护甲防御为锚点，只削减超标部分，保留各阵图侧重。
const LOW_TIER_ARMOR_DEF = { 1: 12, 2: 20, 3: 27 };

function balanceFormationStats(tier, stats) {
  // 使用该阶所有武器的最低主攻击，保证阵法不会超过玩家可获得的任意同阶兵器。
  // 读取原始行的主攻击，避免个别 extra.atk 覆盖 base.atk 后干扰平衡基准。
  const rawWeapons = weaponRows.filter((row) => row[3] === tier);
  const weaponAtk = Math.min(...rawWeapons.map((row) => row[5] || 0));
  const tierArmors = Object.values(ARMOR_TIER_CONTENT).filter((def) => def.tier === tier && def.slot === 'armor');
  const armorDef = tierArmors.length
    ? Math.min(...tierArmors.map((def) => def.base.def || 0))
    : LOW_TIER_ARMOR_DEF[tier] || LOW_TIER_ARMOR_DEF[3];
  const caps = {
    atk: Math.max(1, Math.floor(weaponAtk * 0.85)),
    def: Math.max(1, Math.floor(armorDef * 0.85)),
  };
  return Object.fromEntries(Object.entries(stats).map(([key, value]) => {
    if (key === 'atk' || key === 'def') {
      return [key, Math.min(Math.round(value * 0.85), caps[key])];
    }
    if (key === 'hp' || key === 'qi') return [key, Math.round(value * 0.8)];
    return [key, value];
  }));
}

function formationDescription(def) {
  const statText = Object.entries(def.stats).map(([key, value]) => `${formationStatLabels[key] || key} +${value}`).join('，');
  let desc = `${FEATURES.formation[def.tier - 1]}${statText}。`;
  if (def.active) {
    const active = def.active;
    desc += `战斗中可引动此阵：消耗 ${active.qiCost} 点灵力开启，${active.turns} 回合内每回合对入阵之敌造成攻击 ${Math.round(active.ratio * 100)}% 的阵法伤害。`;
  }
  if (def.tower) {
    const tower = def.tower;
    desc += `布阵后化作防御塔：每 ${tower.interval} 息主动攻击 ${tower.range} 格内最近的 ${tower.shot} 名敌人，每击造成攻击 ${Math.round(tower.ratio * 100)}% 的塔击伤害。`;
  }
  return desc;
}

const formation = (id, name, tier, grade, stats, price) => {
  const def = { id, name, tier, grade, color: TIER_COLORS[tier - 1], stats, price, desc: '' };
  def.desc = formationDescription(def);
  return def;
};
const formationRows = [
  ['qingmu_zhen', '青木阵', 1, 0, { hp: 80, def: 4 }, 220], ['liuyun_zhen', '流云阵', 1, 1, { qi: 40, atk: 6 }, 300], ['tiemian_zhen', '铁面阵', 1, 2, { hp: 120, def: 10 }, 480], ['liehuo_zhen', '烈火阵', 1, 3, { atk: 16, hp: 80 }, 680],
  ['juyuan_zhen', '聚元阵', 2, 0, { qi: 120, hp: 100 }, 800], ['xuanshui_zhen', '玄水阵', 2, 1, { hp: 240, def: 18 }, 950], ['guiling_zhen', '龟灵阵', 2, 2, { hp: 360, def: 22 }, 1100], ['liuyun_lianhuan_zhen', '流云连环阵', 2, 3, { atk: 30, qi: 160 }, 1300],
  ['canhuo_zhen', '残火阵', 3, 0, { atk: 48, hp: 200 }, 1600], ['xuanyi_zhen', '玄阴阵', 3, 1, { def: 42, hp: 400 }, 1900], ['zhenyu_zhen', '震岳阵', 3, 2, { atk: 62, def: 35 }, 2200], ['tianxiang_zhen', '天象阵', 3, 3, { atk: 75, qi: 300, hp: 300 }, 2600],
  ['dilong_zhen', '地龙阵', 4, 0, { hp: 900, def: 65 }, 3200], ['diyun_zhen', '地脉阵', 4, 1, { qi: 650, hp: 700 }, 3700], ['hunyuan_zhen', '浑元阵', 4, 2, { atk: 120, def: 75, hp: 600 }, 4300], ['siyu_zhen', '四象阵', 4, 3, { atk: 150, def: 85, hp: 900, qi: 500 }, 5000],
  ['tianhe_zhen', '天河阵', 5, 0, { qi: 1200, hp: 1100 }, 6500], ['tianlei_zhen', '天雷阵', 5, 1, { atk: 210, qi: 800 }, 7500], ['ziwei_zhen', '紫微阵', 5, 2, { atk: 260, def: 140, hp: 1400 }, 8500], ['jiuxiao_zhen', '九霄阵', 5, 3, { atk: 310, def: 160, hp: 1800, qi: 1000 }, 10000],
  ['taiji_zhen', '太极道阵', 6, 0, { hp: 2600, def: 230, qi: 1400 }, 13000], ['wuji_zhen', '无极道阵', 6, 1, { atk: 430, hp: 2200 }, 15000], ['hundao_zhen', '混天道阵', 6, 2, { atk: 500, def: 260, qi: 1800 }, 18000], ['zhoutian_zhen', '周天道阵', 6, 3, { atk: 580, def: 300, hp: 3200, qi: 2200 }, 21000],
  ['zhengyun_sheng_zhen', '镇运圣阵', 7, 0, { hp: 5000, def: 450, qi: 2600 }, 28000], ['chuanshi_sheng_zhen', '传世·封天圣阵', 7, 1, { atk: 780, def: 500, hp: 6000, qi: 3200 }, 36000],
  ['taixu_di_zhen', '太虚极道帝阵', 8, 3, { atk: 1100, def: 750, hp: 9000, qi: 5000 }, 60000],
  ['nuyan_zhen', '弩箭阵', 1, 0, { atk: 10, def: 4 }, 260], ['miyan_zhen', '迷烟阵', 1, 1, { def: 8, hp: 60 }, 340], ['jingjie_zhen', '警戒阵', 1, 2, { hp: 100, qi: 30 }, 520], ['kunsou_zhen', '困兽阵', 1, 3, { atk: 14, def: 8 }, 700],
  ['huanglei_zhen', '黄雷阵', 2, 0, { atk: 24, def: 12 }, 850], ['bingpo_zhen', '冰魄阵', 2, 1, { hp: 280, qi: 90 }, 1000], ['jinzhong_zhen', '金钟阵', 2, 2, { def: 26, hp: 320 }, 1180], ['fenghuo_zhen', '烽火连环阵', 2, 3, { atk: 34, hp: 200, qi: 120 }, 1400],
  ['tuntian_zhen', '吞天阵', 3, 0, { atk: 52, def: 28 }, 1700], ['douzhuan_zhen', '斗转玄阵', 3, 1, { def: 46, qi: 260 }, 2000], ['xuanwu_zhen', '玄武阵', 3, 2, { hp: 520, def: 40 }, 2350], ['zhuxian_zhen', '诛仙剑阵', 3, 3, { atk: 88, qi: 260, hp: 260 }, 2800],
  ['panlong_zhen', '蟠龙地阵', 4, 0, { atk: 110, hp: 800 }, 3400], ['zhenyue_dizhen', '镇岳地阵', 4, 1, { def: 70, hp: 850 }, 3900], ['huangling_zhen', '皇陵守御阵', 4, 2, { hp: 1100, def: 80, qi: 400 }, 4500], ['baxiang_zhen', '八象地阵', 4, 3, { atk: 160, def: 90, hp: 1000, qi: 600 }, 5300],
  ['xinghe_zhen', '星河天阵', 5, 0, { qi: 1400, hp: 1200 }, 6800], ['tianhuo_zhen', '天火焚空阵', 5, 1, { atk: 230, qi: 900 }, 7900], ['zhouxu_zhen', '周虚守御阵', 5, 2, { def: 160, hp: 2000, qi: 900 }, 9000], ['tianpeng_zhen', '天鹏展翼阵', 5, 3, { atk: 330, def: 170, hp: 1900, qi: 1100 }, 10500],
  ['hunkun_zhen', '混坤道阵', 6, 0, { hp: 2800, def: 240 }, 13500], ['xiandu_zhen', '仙都封禁阵', 6, 1, { atk: 450, qi: 1600 }, 15500], ['yinyang_dao_zhen', '阴阳道阵', 6, 2, { atk: 520, def: 270, hp: 2400 }, 18500], ['hongmeng_dao_zhen', '鸿蒙道阵', 6, 3, { atk: 600, def: 310, hp: 3400, qi: 2400 }, 21500],
  ['shenglei_zhen', '圣雷护道阵', 7, 0, { def: 460, hp: 5200, qi: 2700 }, 29000], ['chuanshi_kunlun_zhen', '传世·昆仑圣阵', 7, 1, { atk: 800, hp: 6200, qi: 3300 }, 37000],
  ['diwei_zhen', '帝威镇狱阵', 8, 0, { hp: 8500, def: 700, qi: 4500 }, 55000], ['dimie_zhen', '帝灭万象阵', 8, 1, { atk: 950, def: 680, hp: 8000 }, 58000],
];
const FORMATION_TIER_CONTENT = Object.fromEntries(formationRows.map((row) => [row[0], formation(...row)]));

// 主动阵法：布阵后可在战斗中消耗灵力引动，持续回合内每回合对入阵之敌造成攻击 × ratio 的阵法伤害
const activeFormationRows = [
  ['huoya_zhen', '火鸦阵', 2, 1, { atk: 22, hp: 180 }, 1050, { qiCost: 25, turns: 3, ratio: 0.45 }],
  ['luolei_zhen', '落雷阵', 3, 2, { atk: 58, def: 32 }, 2300, { qiCost: 40, turns: 4, ratio: 0.6 }],
  ['fenjian_zhen', '焚天剑阵', 4, 3, { atk: 145, qi: 420, hp: 820 }, 5400, { qiCost: 60, turns: 4, ratio: 0.8 }],
  ['xingyun_zhen', '星陨大阵', 6, 2, { atk: 510, def: 255, hp: 2300 }, 19500, { qiCost: 120, turns: 5, ratio: 1.0 }],
  ['dijue_zhen', '帝狱焚世大阵', 8, 2, { atk: 980, def: 700, hp: 8200, qi: 4200 }, 62000, { qiCost: 200, turns: 5, ratio: 1.4 }],
];
for (const [id, name, tier, grade, stats, price, active] of activeFormationRows) {
  const def = formation(id, name, tier, grade, stats, price);
  def.active = active;
  FORMATION_TIER_CONTENT[id] = def;
}

// —— 护具套装：头冠 / 护甲 / 护手 / 战靴 / 腰带，必须穿齐该套全部配件才触发加成 ——
export const ARMOR_SLOTS = { helmet: '头冠', armor: '护甲', gloves: '护手', boots: '战靴', belt: '腰带' };
// 套装奖励保留分档结构，但只有 pieces 中所有具体部件都装备且有效时，
// 才一次性汇总全部档位；缺任意一件都不激活任何套装属性。
export const ARMOR_SETS = {
  qingyun: {
    name: '青云套', attackType: 'physical',
    pieces: ['ar_qy_helmet', 'ar_qy_armor', 'ar_qy_gloves'],
    bonuses: [
      { need: 2, stats: { atk: 40, def: 150, hp: 1100, qi: 150 } },
      { need: 3, stats: { atk: 50, def: 60, hp: 600, qi: 110 } },
    ],
    desc: '四阶三件套。头冠、护甲、护手全部穿齐后激活：剑随步走，气自周天。',
  },
  jifeng: {
    name: '疾风套', attackType: 'magic',
    pieces: ['ar_jf_gloves', 'ar_jf_boots'],
    bonuses: [{ need: 2, stats: { def: 130, hp: 900, qi: 300, skillPower: 0.08 } }],
    desc: '四阶两件套。魔法系：身轻步疾，灵力流转加快；穿齐后技能伤害提高 8%。',
  },
  chixiao: {
    name: '赤霄套', attackType: 'physical',
    pieces: ['ar_cx_helmet', 'ar_cx_armor', 'ar_cx_gloves'],
    bonuses: [
      { need: 2, stats: { atk: 75, def: 170, hp: 1250, qi: 240 } },
      { need: 3, stats: { atk: 115, def: 100, hp: 1050, qi: 160, crit: 0.04 } },
    ],
    desc: '五阶三件套。全部配件穿齐后激活：气血如焚，出手见血。',
  },
  xuanshuang: {
    name: '玄霜套', attackType: 'physical',
    pieces: ['ar_xs_helmet', 'ar_xs_armor', 'ar_xs_gloves', 'ar_xs_boots'],
    bonuses: [
      { need: 2, stats: { atk: 65, def: 150, hp: 1200, qi: 230 } },
      { need: 3, stats: { atk: 65, def: 80, hp: 700, qi: 150 } },
      { need: 4, stats: { atk: 140, def: 150, hp: 1800, qi: 240, crit: 0.03 } },
    ],
    desc: '五阶四件套。头冠、护甲、护手、战靴全部穿齐后激活：霜气护体，剑出不沾血。',
  },
  beishu: {
    name: '北戍套', attackType: 'physical',
    pieces: ['ar_bs_helmet', 'ar_bs_armor', 'ar_bs_gloves'],
    bonuses: [
      { need: 2, stats: { atk: 110, def: 290, hp: 2500, qi: 400 } },
      { need: 3, stats: { atk: 170, def: 210, hp: 2200, qi: 380, crit: 0.03 } },
    ],
    desc: '六阶三件套。全部配件穿齐后激活：风雪不侵，守关不退。',
  },
  zhenyue: {
    name: '镇岳套', attackType: 'physical',
    pieces: ['ar_zy_helmet', 'ar_zy_armor', 'ar_zy_gloves', 'ar_zy_boots'],
    bonuses: [
      { need: 2, stats: { atk: 130, def: 390, hp: 3800, qi: 550 } },
      { need: 3, stats: { atk: 90, def: 130, hp: 1200, qi: 270 } },
      { need: 4, stats: { atk: 200, def: 400, hp: 5300, qi: 800 } },
    ],
    desc: '七阶四件套。全部配件穿齐后激活：如山镇岳，万军难撼。',
  },
  taixu: {
    name: '太虚套', attackType: 'physical',
    pieces: ['ar_tx_helmet', 'ar_tx_armor', 'ar_tx_gloves'],
    bonuses: [
      { need: 2, stats: { atk: 420, def: 800, hp: 8800, qi: 1350 } },
      { need: 3, stats: { atk: 460, def: 560, hp: 6700, qi: 1350, crit: 0.08 } },
    ],
    desc: '八阶三件套。全部配件穿齐后激活：剑意入体，太虚归一。',
  },
  wanxiang: {
    name: '万相套', attackType: 'magic',
    pieces: ['ar_wx_helmet', 'ar_wx_armor', 'ar_wx_gloves'],
    bonuses: [
      { need: 2, stats: { def: 980, hp: 11400, qi: 3600 } },
      { need: 3, stats: { def: 780, hp: 13500, qi: 4800, skillPower: 0.24 } },
    ],
    desc: '九阶三件套。魔法系：万相归一，法界随心；穿齐后技能伤害提高 24%。',
  },
  tiangang: {
    name: '天罡套', attackType: 'physical',
    pieces: ['ar_tg_helmet', 'ar_tg_armor', 'ar_tg_gloves', 'ar_tg_boots', 'ar_tg_belt'],
    bonuses: [
      { need: 2, stats: { atk: 570, def: 1020, hp: 12000, qi: 1950 } },
      { need: 3, stats: { atk: 330, def: 360, hp: 4500, qi: 600 } },
      { need: 4, stats: { atk: 420, def: 480, hp: 7500, qi: 1050 } },
      { need: 5, stats: { atk: 900, def: 780, hp: 13500, qi: 2400, crit: 0.1 } },
    ],
    desc: '九阶五件套。头冠、护甲、护手、战靴、腰带全部穿齐后激活：天罡护体，九州再无敌手。',
  },
  huben: {
    name: '虎贲套', attackType: 'physical',
    pieces: ['ar_hb_helmet', 'ar_hb_armor', 'ar_hb_gloves'],
    bonuses: [
      { need: 2, stats: { atk: 14, def: 32, hp: 240 } },
      { need: 3, stats: { atk: 24, def: 24, hp: 360, lifesteal: 0.02 } },
    ],
    desc: '二阶三件套。物理系：气血与攻击并重，穿齐后额外获得 2% 物理吸血。',
  },
  lingxi: {
    name: '灵汐套', attackType: 'magic',
    pieces: ['ar_lx2_helmet', 'ar_lx2_armor', 'ar_lx2_gloves'],
    bonuses: [
      { need: 2, stats: { def: 28, hp: 180, qi: 85 } },
      { need: 3, stats: { def: 20, hp: 220, qi: 130, skillPower: 0.06 } },
    ],
    desc: '二阶三件套。魔法系：提升灵力上限与攻击功法伤害，穿齐后技能伤害提高 6%。',
  },
  pojun: {
    name: '破军套', attackType: 'physical',
    pieces: ['ar_pj_helmet', 'ar_pj_armor', 'ar_pj_gloves', 'ar_pj_boots'],
    bonuses: [
      { need: 2, stats: { atk: 58, def: 120, hp: 760 } },
      { need: 4, stats: { atk: 105, def: 150, hp: 1250, lifesteal: 0.03 } },
    ],
    desc: '四阶四件套。物理系：破军冲阵，穿齐后额外获得 3% 物理吸血。',
  },
  xuanling: {
    name: '玄灵套', attackType: 'magic',
    pieces: ['ar_xl_helmet', 'ar_xl_armor', 'ar_xl_gloves', 'ar_xl_boots'],
    bonuses: [
      { need: 2, stats: { def: 135, hp: 850, qi: 280 } },
      { need: 4, stats: { def: 160, hp: 1250, qi: 420, skillPower: 0.1 } },
    ],
    desc: '四阶四件套。魔法系：玄灵养脉，穿齐后技能伤害提高 10%。',
  },
  longxiang: {
    name: '龙骧套', attackType: 'physical',
    pieces: ['ar_lx3_helmet', 'ar_lx3_armor', 'ar_lx3_gloves', 'ar_lx3_boots', 'ar_lx3_belt'],
    bonuses: [
      { need: 2, stats: { atk: 150, def: 280, hp: 2300 } },
      { need: 3, stats: { atk: 110, def: 180, hp: 1500 } },
      { need: 5, stats: { atk: 260, def: 340, hp: 3600, lifesteal: 0.04 } },
    ],
    desc: '六阶五件套。物理系：龙骧虎步，穿齐五件后额外获得 4% 物理吸血。',
  },
  xinglan: {
    name: '星澜套', attackType: 'magic',
    pieces: ['ar_xl2_helmet', 'ar_xl2_armor', 'ar_xl2_gloves', 'ar_xl2_boots', 'ar_xl2_belt'],
    bonuses: [
      { need: 2, stats: { def: 300, hp: 2100, qi: 720 } },
      { need: 3, stats: { def: 190, hp: 1450, qi: 520 } },
      { need: 5, stats: { def: 360, hp: 3200, qi: 1100, skillPower: 0.16 } },
    ],
    desc: '六阶五件套。魔法系：星澜汇灵，穿齐五件后技能伤害提高 16%。',
  },
  xuanji: {
    name: '璇玑套', attackType: 'magic',
    pieces: ['ar_xj_helmet', 'ar_xj_armor', 'ar_xj_gloves', 'ar_xj_boots'],
    bonuses: [
      { need: 2, stats: { def: 690, hp: 5600, qi: 1650 } },
      { need: 4, stats: { def: 820, hp: 8200, qi: 2600, skillPower: 0.22 } },
    ],
    desc: '八阶四件套。魔法系：璇玑运斗，穿齐后技能伤害提高 22%。',
  },
  zixiao: {
    name: '紫霄套', attackType: 'magic',
    pieces: ['ar_zx_helmet', 'ar_zx_armor', 'ar_zx_gloves', 'ar_zx_boots', 'ar_zx_belt'],
    bonuses: [
      { need: 2, stats: { def: 1080, hp: 11800, qi: 2300 } },
      { need: 3, stats: { def: 620, hp: 6200, qi: 1400 } },
      { need: 5, stats: { def: 1280, hp: 14500, qi: 3400, skillPower: 0.3 } },
    ],
    desc: '九阶五件套。魔法系：紫霄神雷，穿齐五件后技能伤害提高 30%。',
  },
};

// 全套激活时的额外奖励合计；不包含护具配件自身的基础属性。
export function armorSetBonusStats(set) {
  const total = {};
  for (const tier of set?.bonuses || []) {
    for (const [key, value] of Object.entries(tier.stats || {})) {
      total[key] = (total[key] || 0) + value;
    }
  }
  for (const key of ['crit', 'lifesteal', 'skillPower']) {
    if (total[key]) total[key] = Math.round(total[key] * 10000) / 10000;
  }
  return total;
}

// source: shop 炼器堂有售 / quest 悬赏任务获得 / drop 强敌掉落（不可购买）
const armor = (id, name, slot, set, tier, grade, base, price, source = 'shop') => ({
  id,
  name,
  slot,
  set,
  tier,
  grade,
  quality: 'common',
  base,
  price,
  source,
  desc: `${FEATURES.weapon[tier - 1]}${Object.entries(base).map(([key, value]) => `${{ atk: '攻击', def: '防御', hp: '气血', qi: '灵力', crit: '会心', lifesteal: '吸血', skillPower: '技能伤害' }[key] || key} +${['crit', 'lifesteal', 'skillPower'].includes(key) ? `${Math.round(value * 100)}%` : value}`).join('，')}。${source === 'shop' ? '（炼器堂有售）' : source === 'quest' ? '（由悬赏任务获得）' : '（击败强敌掉落）'}`,
});

const armorRows = [
  ['ar_qy_helmet', '青云束发冠', 'helmet', 'qingyun', 4, 0, { def: 20, hp: 90, qi: 25 }, 780, 'shop'],
  ['ar_qy_armor', '青云布甲', 'armor', 'qingyun', 4, 1, { def: 34, hp: 180, qi: 35 }, 920, 'shop'],
  ['ar_qy_gloves', '青云护手', 'gloves', 'qingyun', 4, 2, { def: 12, atk: 16, hp: 70, qi: 20 }, 700, 'drop'],
  ['ar_jf_gloves', '疾风护手', 'gloves', 'jifeng', 4, 2, { def: 14, atk: 20, hp: 80, qi: 20 }, 760, 'shop'],
  ['ar_jf_boots', '疾风战靴', 'boots', 'jifeng', 4, 1, { def: 10, atk: 8, hp: 60, qi: 20 }, 700, 'drop'],
  ['ar_cx_helmet', '赤霄战盔', 'helmet', 'chixiao', 5, 0, { def: 38, hp: 260, qi: 40 }, 1500, 'shop'],
  ['ar_cx_armor', '赤霄血甲', 'armor', 'chixiao', 5, 1, { def: 58, hp: 520, qi: 60 }, 1700, 'quest'],
  ['ar_cx_gloves', '赤霄护手', 'gloves', 'chixiao', 5, 2, { def: 24, atk: 30, hp: 180, qi: 40 }, 1400, 'drop'],
  ['ar_xs_helmet', '玄霜冠', 'helmet', 'xuanshuang', 5, 0, { def: 40, hp: 280, qi: 50 }, 1550, 'shop'],
  ['ar_xs_armor', '玄霜玄甲', 'armor', 'xuanshuang', 5, 1, { def: 62, hp: 560, qi: 70 }, 1750, 'quest'],
  ['ar_xs_gloves', '玄霜护手', 'gloves', 'xuanshuang', 5, 2, { def: 26, atk: 32, hp: 200 }, 1450, 'shop'],
  ['ar_xs_boots', '玄霜战靴', 'boots', 'xuanshuang', 5, 2, { def: 20, atk: 12, hp: 150, qi: 40 }, 1400, 'drop'],
  ['ar_bs_helmet', '北戍铁盔', 'helmet', 'beishu', 6, 0, { def: 62, hp: 460, qi: 90 }, 2300, 'shop'],
  ['ar_bs_armor', '北戍重甲', 'armor', 'beishu', 6, 1, { def: 96, hp: 900, qi: 120 }, 2700, 'shop'],
  ['ar_bs_gloves', '北戍护手', 'gloves', 'beishu', 6, 2, { def: 40, atk: 55, hp: 320, qi: 80 }, 2100, 'quest'],
  ['ar_zy_helmet', '镇岳兜鍪', 'helmet', 'zhenyue', 7, 0, { def: 120, hp: 1000, qi: 180 }, 2900, 'quest'],
  ['ar_zy_armor', '镇岳玄甲', 'armor', 'zhenyue', 7, 1, { def: 180, hp: 1900, qi: 240 }, 3300, 'shop'],
  ['ar_zy_gloves', '镇岳重护手', 'gloves', 'zhenyue', 7, 2, { def: 76, atk: 90, hp: 650, qi: 160 }, 2600, 'drop'],
  ['ar_zy_boots', '镇岳战靴', 'boots', 'zhenyue', 7, 2, { def: 70, atk: 40, hp: 600, qi: 140 }, 2800, 'shop'],
  ['ar_tx_helmet', '太虚道冠', 'helmet', 'taixu', 8, 0, { def: 170, hp: 1600, qi: 300 }, 3400, 'shop'],
  ['ar_tx_armor', '太虚道袍', 'armor', 'taixu', 8, 1, { def: 250, hp: 3000, qi: 360 }, 4000, 'quest'],
  ['ar_tx_gloves', '太虚剑手套', 'gloves', 'taixu', 8, 2, { def: 105, atk: 150, hp: 1000, qi: 260 }, 3100, 'drop'],
  ['ar_wx_helmet', '万相帝冠', 'helmet', 'wanxiang', 9, 0, { def: 320, hp: 3200, qi: 600 }, 6000, 'drop'],
  ['ar_wx_armor', '万相玄甲', 'armor', 'wanxiang', 9, 1, { def: 460, hp: 5600, qi: 760 }, 7200, 'quest'],
  ['ar_wx_gloves', '万相护手', 'gloves', 'wanxiang', 9, 2, { def: 210, atk: 320, hp: 2000, qi: 520 }, 5600, 'shop'],
  ['ar_tg_helmet', '天罡冠', 'helmet', 'tiangang', 9, 0, { def: 330, hp: 3400, qi: 650 }, 6500, 'shop'],
  ['ar_tg_armor', '天罡玄甲', 'armor', 'tiangang', 9, 1, { def: 470, hp: 5800, qi: 800 }, 7600, 'quest'],
  ['ar_tg_gloves', '天罡护手', 'gloves', 'tiangang', 9, 2, { def: 220, atk: 340, hp: 2100, qi: 560 }, 5900, 'shop'],
  ['ar_tg_boots', '天罡战靴', 'boots', 'tiangang', 9, 2, { def: 150, atk: 120, hp: 1600, qi: 400 }, 6000, 'drop'],
  ['ar_tg_belt', '天罡腰带', 'belt', 'tiangang', 9, 1, { def: 190, hp: 2400, qi: 450 }, 6200, 'shop'],

  // 虎贲：二阶物理套装，前期可在炼器堂凑齐
  ['ar_hb_helmet', '虎贲盔', 'helmet', 'huben', 2, 0, { def: 9, hp: 55 }, 260, 'shop'],
  ['ar_hb_armor', '虎贲甲', 'armor', 'huben', 2, 1, { def: 15, hp: 110 }, 320, 'shop'],
  ['ar_hb_gloves', '虎贲腕甲', 'gloves', 'huben', 2, 2, { def: 6, atk: 8, hp: 40 }, 240, 'shop'],
  // 灵汐：二阶魔法套装，强化灵力与功法续航
  ['ar_lx2_helmet', '灵汐冠', 'helmet', 'lingxi', 2, 0, { def: 8, hp: 40, qi: 28 }, 260, 'shop'],
  ['ar_lx2_armor', '灵汐法袍', 'armor', 'lingxi', 2, 1, { def: 13, hp: 80, qi: 45 }, 320, 'shop'],
  ['ar_lx2_gloves', '灵汐护手', 'gloves', 'lingxi', 2, 2, { def: 5, atk: 3, hp: 30, qi: 22 }, 240, 'shop'],
  // 破军：四阶物理四件套
  ['ar_pj_helmet', '破军战盔', 'helmet', 'pojun', 4, 0, { def: 23, hp: 170, qi: 20 }, 800, 'shop'],
  ['ar_pj_armor', '破军玄甲', 'armor', 'pojun', 4, 1, { def: 36, hp: 340, qi: 30 }, 960, 'shop'],
  ['ar_pj_gloves', '破军护手', 'gloves', 'pojun', 4, 2, { def: 13, atk: 26, hp: 110 }, 740, 'quest'],
  ['ar_pj_boots', '破军战靴', 'boots', 'pojun', 4, 1, { def: 10, atk: 11, hp: 85 }, 700, 'drop'],
  // 玄灵：四阶魔法四件套
  ['ar_xl_helmet', '玄灵道冠', 'helmet', 'xuanling', 4, 0, { def: 21, hp: 140, qi: 75 }, 800, 'shop'],
  ['ar_xl_armor', '玄灵法衣', 'armor', 'xuanling', 4, 1, { def: 33, hp: 280, qi: 120 }, 960, 'shop'],
  ['ar_xl_gloves', '玄灵手印', 'gloves', 'xuanling', 4, 2, { def: 12, atk: 10, hp: 100, qi: 60 }, 740, 'quest'],
  ['ar_xl_boots', '玄灵云履', 'boots', 'xuanling', 4, 1, { def: 9, hp: 80, qi: 65 }, 700, 'drop'],
  // 龙骧：六阶物理五件套
  ['ar_lx3_helmet', '龙骧兜鍪', 'helmet', 'longxiang', 6, 0, { def: 68, hp: 560, qi: 80 }, 2400, 'shop'],
  ['ar_lx3_armor', '龙骧重甲', 'armor', 'longxiang', 6, 1, { def: 104, hp: 1100, qi: 110 }, 2800, 'shop'],
  ['ar_lx3_gloves', '龙骧护腕', 'gloves', 'longxiang', 6, 2, { def: 44, atk: 62, hp: 380 }, 2200, 'quest'],
  ['ar_lx3_boots', '龙骧战靴', 'boots', 'longxiang', 6, 2, { def: 36, atk: 28, hp: 320, qi: 70 }, 2250, 'drop'],
  ['ar_lx3_belt', '龙骧腰带', 'belt', 'longxiang', 6, 1, { def: 40, hp: 430, qi: 100 }, 2100, 'drop'],
  // 星澜：六阶魔法五件套
  ['ar_xl2_helmet', '星澜道冠', 'helmet', 'xinglan', 6, 0, { def: 60, hp: 440, qi: 220 }, 2400, 'shop'],
  ['ar_xl2_armor', '星澜法袍', 'armor', 'xinglan', 6, 1, { def: 92, hp: 850, qi: 340 }, 2800, 'shop'],
  ['ar_xl2_gloves', '星澜法印', 'gloves', 'xinglan', 6, 2, { def: 38, atk: 30, hp: 300, qi: 180 }, 2200, 'quest'],
  ['ar_xl2_boots', '星澜云履', 'boots', 'xinglan', 6, 2, { def: 32, hp: 260, qi: 200 }, 2250, 'drop'],
  ['ar_xl2_belt', '星澜丝绦', 'belt', 'xinglan', 6, 1, { def: 36, hp: 360, qi: 240 }, 2100, 'drop'],
  // 璇玑：八阶魔法四件套
  ['ar_xj_helmet', '璇玑星冠', 'helmet', 'xuanji', 8, 0, { def: 160, hp: 1300, qi: 420 }, 3500, 'shop'],
  ['ar_xj_armor', '璇玑法袍', 'armor', 'xuanji', 8, 1, { def: 240, hp: 2500, qi: 620 }, 4100, 'quest'],
  ['ar_xj_gloves', '璇玑法印', 'gloves', 'xuanji', 8, 2, { def: 100, atk: 80, hp: 900, qi: 360 }, 3200, 'drop'],
  ['ar_xj_boots', '璇玑云履', 'boots', 'xuanji', 8, 2, { def: 88, hp: 800, qi: 400 }, 3100, 'drop'],
  // 紫霄：九阶魔法五件套
  ['ar_zx_helmet', '紫霄帝冠', 'helmet', 'zixiao', 9, 0, { def: 310, hp: 2800, qi: 800 }, 6100, 'drop'],
  ['ar_zx_armor', '紫霄法衣', 'armor', 'zixiao', 9, 1, { def: 450, hp: 5200, qi: 1200 }, 7300, 'quest'],
  ['ar_zx_gloves', '紫霄雷印', 'gloves', 'zixiao', 9, 2, { def: 200, atk: 160, hp: 1800, qi: 700 }, 5700, 'shop'],
  ['ar_zx_boots', '紫霄云靴', 'boots', 'zixiao', 9, 2, { def: 150, hp: 1500, qi: 650 }, 6000, 'drop'],
  ['ar_zx_belt', '紫霄腰带', 'belt', 'zixiao', 9, 1, { def: 185, hp: 2200, qi: 750 }, 6200, 'shop'],
];
export const ARMOR_TIER_CONTENT = Object.fromEntries(armorRows.map((row) => [row[0], armor(...row)]));

// 该阶位可掉落的套装护具部件（含商店、悬赏与强敌专属件）
export function armorsOfTier(tier) {
  const value = Math.min(9, Math.max(1, Number(tier) || 1));
  return Object.keys(ARMOR_TIER_CONTENT).filter((id) => ARMOR_TIER_CONTENT[id].tier === value);
}

// 防御塔阵法：布阵后化作塔楼，主动攻击范围内的敌人（shot 为每次齐射目标数）
const towerRows = [
  ['nujian_ta', '连弩箭塔', 2, 2, { atk: 26, def: 14 }, 1250, { ratio: 0.5, interval: 1.2, range: 5, shot: 1, color: '#c9b98a' }],
  ['xuanbing_ta', '玄冰霜塔', 3, 1, { def: 40, hp: 420 }, 2100, { ratio: 0.7, interval: 1.4, range: 6, shot: 2, color: '#8fc6e8' }],
  ['xuanlei_ta', '玄雷天塔', 4, 2, { atk: 130, qi: 380 }, 4800, { ratio: 1.0, interval: 1.3, range: 7, shot: 2, color: '#b9a7e8' }],
  ['fenyan_ta', '焚焰天塔', 5, 1, { atk: 220, hp: 1500 }, 8200, { ratio: 1.4, interval: 1.2, range: 8, shot: 3, color: '#e89a6a' }],
  ['diling_shengta', '帝灵圣塔', 7, 1, { atk: 760, def: 480, hp: 5800 }, 34000, { ratio: 2.2, interval: 1.0, range: 9, shot: 4, color: '#efb95f' }],
];
for (const [id, name, tier, grade, stats, price, tower] of towerRows) {
  const def = formation(id, name, tier, grade, stats, price);
  def.tower = tower;
  FORMATION_TIER_CONTENT[id] = def;
}
// 装备表均已初始化后再统一收敛，确保普通阵、主动阵和防御塔使用同一套最终属性。
for (const def of Object.values(FORMATION_TIER_CONTENT)) {
  def.stats = balanceFormationStats(def.tier, def.stats);
  def.desc = formationDescription(def);
}

export { FORMATION_TIER_CONTENT };
