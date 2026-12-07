// 八类适修武器：匕/戟/斧/鞭等旧品类在 weaponKind() 中归一到这些类型。
export const HERO_WEAPON_KINDS = ['剑', '杖', '刀', '匕首', '棍', '枪', '爪', '弓'];
export const HERO_ATTACK_TYPES = { physical: '物理', magic: '魔法' };

// 英雄（本命道途）：开局选定，每人固定六道功法
// 前四道随境界提升解锁（realm 为解锁境界索引），后两道需寻得对应传承功法（book）
export const HERO_SKILLS = {
  // —— 剑修·沈青崖 ——
  sw_1: { name: '青锋式', cost: 6, power: 1.6, aoe: 'single', type: 'attack', desc: '青锋出鞘，一剑穿心。造成 1.6 倍伤害。' },
  sw_2: { name: '流霜斩', cost: 14, power: 2.4, aoe: 'sector', arc: 95, range: 100, type: 'attack', desc: '剑光如霜，横扫身前一片。' },
  sw_3: { name: '断岳剑气', cost: 24, power: 3.3, pierce: 0.2, aoe: 'line', range: 142, width: 30, type: 'attack', desc: '剑气直贯长空，破开一线防御。' },
  sw_4: { name: '千锋归鞘', cost: 34, power: 4.2, aoe: 'circle', range: 102, type: 'attack', desc: '千锋回旋，四周皆是剑影。' },
  sw_adv1: { name: '太虚一剑', cost: 50, power: 5.2, pierce: 0.5, aoe: 'line', range: 176, width: 34, type: 'attack', desc: '太虚正宗绝学，一剑破万法。' },
  sw_adv2: { name: '万剑朝宗', cost: 64, power: 6.4, pierce: 0.3, aoe: 'circle', range: 128, type: 'attack', desc: '万剑归宗，方圆之内尽化剑域。' },

  // —— 体修·石破天 ——
  ts_1: { name: '崩山拳', cost: 5, power: 1.7, aoe: 'single', type: 'attack', desc: '拳出如山崩，只击一人。' },
  ts_2: { name: '碎石掌', cost: 13, power: 2.5, aoe: 'sector', arc: 90, range: 86, type: 'attack', desc: '一掌拍出，碎石横飞一片。' },
  ts_3: { name: '撼地踏', cost: 22, power: 3.4, aoe: 'circle', range: 88, type: 'attack', desc: '一踏震地，四周敌人站立不稳。' },
  ts_4: { name: '铁山靠', cost: 30, power: 4.3, aoe: 'line', range: 112, width: 40, type: 'attack', desc: '以身作山，硬撞出一条血路。' },
  ts_adv1: { name: '金刚怒目', cost: 52, power: 5.2, aoe: 'sector', arc: 120, range: 112, type: 'attack', desc: '金刚怒目，拳风笼罩身前。' },
  ts_adv2: { name: '不动明王', cost: 66, power: 6.6, aoe: 'circle', range: 120, type: 'attack', desc: '明王法相护体，反震四周一切。' },

  // —— 雷修·顾惊雷 ——
  lx_1: { name: '引雷指', cost: 7, power: 1.7, aoe: 'single', type: 'attack', desc: '一点雷光，直取要害。' },
  lx_2: { name: '雷蛇走', cost: 15, power: 2.5, aoe: 'line', range: 132, width: 26, type: 'attack', desc: '雷蛇贴地疾走，贯穿一线。' },
  lx_3: { name: '落雷', cost: 24, power: 3.4, aoe: 'circle', range: 96, type: 'attack', desc: '天雷坠落，波及四周。' },
  lx_4: { name: '万雷天牢', cost: 34, power: 4.3, aoe: 'circle', range: 118, type: 'attack', desc: '万雷织成牢笼，无人可逃。' },
  lx_adv1: { name: '九天雷狱', cost: 54, power: 5.4, pierce: 0.3, aoe: 'line', range: 190, width: 34, type: 'attack', desc: '九霄神雷贯穿长空。' },
  lx_adv2: { name: '神雷灭世', cost: 68, power: 6.8, pierce: 0.2, aoe: 'circle', range: 142, type: 'attack', desc: '神雷洗地，方圆尽焚。' },

  // —— 丹修·白芷 ——
  dz_1: { name: '丹火弹', cost: 6, power: 1.6, aoe: 'single', type: 'attack', desc: '弹指一点丹火，灼向一人。' },
  dz_2: { name: '青囊诀', cost: 14, heal: 62, aoe: 'single', type: 'heal', desc: '引药力入体，恢复 62 点气血。' },
  dz_3: { name: '赤焰环', cost: 22, power: 3.3, aoe: 'circle', range: 98, type: 'attack', desc: '丹焰成环，向四周席卷。' },
  dz_4: { name: '药火焚天', cost: 32, power: 4.2, aoe: 'circle', range: 118, type: 'attack', desc: '药火漫天，焚尽周围妖邪。' },
  dz_adv1: { name: '九转丹火', cost: 52, power: 5.3, pierce: 0.2, aoe: 'circle', range: 132, type: 'attack', desc: '九转丹火，越烧越旺。' },
  dz_adv2: { name: '太上丹炉', cost: 66, power: 6.7, aoe: 'line', range: 164, width: 36, type: 'attack', desc: '丹炉倾倒，炉火化作长河。' },

  // —— 符修·云疏影 ——
  fz_1: { name: '符箭', cost: 6, power: 1.7, aoe: 'single', type: 'attack', desc: '灵符化箭，专射一人。' },
  fz_2: { name: '困字符', cost: 15, power: 2.5, aoe: 'sector', arc: 100, range: 96, type: 'attack', desc: '符光成阵，困住身前敌人。' },
  fz_3: { name: '爆字符', cost: 23, power: 3.4, aoe: 'circle', range: 98, type: 'attack', desc: '符纸爆裂，余波四散。' },
  fz_4: { name: '万符齐发', cost: 32, power: 4.3, aoe: 'line', range: 150, width: 30, type: 'attack', desc: '万符同出，铺成一条符河。' },
  fz_adv1: { name: '天符镇岳', cost: 52, power: 5.4, aoe: 'circle', range: 132, type: 'attack', desc: '天符落地，镇压一方。' },
  fz_adv2: { name: '太一符箓', cost: 66, power: 6.8, pierce: 0.3, aoe: 'line', range: 184, width: 36, type: 'attack', desc: '太一真符，破尽邪祟。' },

  // —— 医修·苏怀瑾 ——
  yz_1: { name: '银针渡穴', cost: 5, power: 1.5, aoe: 'single', type: 'attack', desc: '银针渡气，亦可伤人。' },
  yz_2: { name: '春风诀', cost: 13, heal: 58, aoe: 'single', type: 'heal', desc: '春风化雨，恢复 58 点气血。' },
  yz_3: { name: '药雾针雨', cost: 22, power: 3.2, aoe: 'circle', range: 96, type: 'attack', desc: '药雾弥漫，针雨齐落。' },
  yz_4: { name: '回春大阵', cost: 30, heal: 128, aoe: 'single', type: 'heal', desc: '布下回春小阵，恢复 128 点气血。' },
  yz_adv1: { name: '岐黄圣手', cost: 50, heal: 210, aoe: 'single', type: 'heal', desc: '岐黄圣手，起死回生。' },
  yz_adv2: { name: '生死一针', cost: 64, power: 5.0, aoe: 'line', range: 160, width: 26, type: 'attack', desc: '一针判生死，直贯一线。' },
};

// 新增八系英雄：每系男女各一名。前六式均随境界解锁，不依赖新增任务道具。
const HERO_SKILL_THEMES = {
  zhang: ['杖击', '灵泉涌', '玄光镇', '山河杖影', '天龙护法', '万象归一'],
  dao: ['裂风斩', '横扫千军', '刀岚裂地', '霸王断岳', '血刃封喉', '天刀无情'],
  bishou: ['暗影刺', '流星匕', '封喉一线', '乱刃无影', '修罗隐身', '绝杀无痕'],
  gun: ['扫堂棍', '棍影连环', '力劈华山', '金刚镇地', '降龙伏虎', '一棍定乾坤'],
  qiang: ['苍龙出洞', '毒龙钻', '回马枪', '横扫六合', '百鸟朝凤', '龙骑破天'],
  zhua: ['裂空爪', '腥风爪影', '九幽冥抓', '撕天裂地', '血魔解体', '天魔乱舞'],
  gong: ['穿云箭', '连珠箭', '箭雨梨花', '射日惊天', '追星逐月', '万箭齐发'],
};
for (const [school, names] of Object.entries(HERO_SKILL_THEMES)) {
  const powers = [1.6, 2.4, 3.3, 4.2, 5.2, 6.4];
  const shapes = [
    { aoe: 'single' },
    { aoe: 'sector', arc: 95, range: 96 },
    { aoe: 'line', range: 142, width: 30, pierce: 0.2 },
    { aoe: 'circle', range: 102 },
    { aoe: 'sector', arc: 110, range: 112, pierce: 0.3 },
    { aoe: 'circle', range: 124, pierce: 0.25 },
  ];
  names.forEach((name, index) => {
    HERO_SKILLS[`${school}_${index + 1}`] = {
      name,
      cost: [6, 14, 24, 34, 50, 64][index],
      power: powers[index],
      ...shapes[index],
      type: 'attack',
      desc: `${name}：造成 ${powers[index]} 倍伤害。`,
    };
  });
}

// 传承功法：只能通过任务获得，得到即解锁该英雄的两道绝学
export const HERO_BOOKS = {
  herobook_sw: { name: '《青崖剑典》', kind: '功法', color: '#b8c8e8', desc: '沈青崖一脉的剑道传承，记载太虚一剑与万剑朝宗。', quest: true },
  herobook_ts: { name: '《破天拳经》', kind: '功法', color: '#e0b090', desc: '体修秘传，载有金刚怒目与不动明王。', quest: true },
  herobook_lx: { name: '《惊雷谱》', kind: '功法', color: '#cfdcff', desc: '雷修手札，录九天雷狱与神雷灭世。', quest: true },
  herobook_dz: { name: '《丹火真解》', kind: '功法', color: '#ffb07a', desc: '丹修至宝，藏九转丹火与太上丹炉。', quest: true },
  herobook_fz: { name: '《云篆符章》', kind: '功法', color: '#a8e0c8', desc: '符修秘典，记天符镇岳与太一符箓。', quest: true },
  herobook_yz: { name: '《岐黄心经》', kind: '功法', color: '#8fd68a', desc: '医修传承，载岐黄圣手与生死一针。', quest: true },
};

export const HEROES = {
  shen_qingya: {
    id: 'shen_qingya',
    name: '沈青崖',
    gender: '男',
    title: '剑修',
    weapon: '剑',
    attackType: 'physical',
    color: '#b8c8e8',
    desc: '太虚外门剑修，剑走轻灵，攻守均衡，最是适合初入道途之人。',
    stats: { hp: 1, qi: 1, atk: 1.15, def: 0.95 },
    book: 'herobook_sw',
    skills: [
      { id: 'sw_1', realm: 0 },
      { id: 'sw_2', realm: 9 },
      { id: 'sw_3', realm: 18 },
      { id: 'sw_4', realm: 27 },
      { id: 'sw_adv1', book: 'herobook_sw' },
      { id: 'sw_adv2', book: 'herobook_sw' },
    ],
  },
  shi_potian: {
    id: 'shi_potian',
    name: '石破天',
    gender: '男',
    title: '棍修',
    weapon: '棍',
    attackType: 'physical',
    color: '#e0b090',
    desc: '山门苦修出身的体修，气血深厚、皮糙肉厚，正面硬撼不落下风。',
    stats: { hp: 1.35, qi: 0.8, atk: 0.9, def: 1.2 },
    book: 'herobook_ts',
    skills: [
      { id: 'ts_1', realm: 0 },
      { id: 'ts_2', realm: 9 },
      { id: 'ts_3', realm: 18 },
      { id: 'ts_4', realm: 27 },
      { id: 'ts_adv1', book: 'herobook_ts' },
      { id: 'ts_adv2', book: 'herobook_ts' },
    ],
  },
  gu_jinglei: {
    id: 'gu_jinglei',
    name: '顾惊雷',
    gender: '男',
    title: '雷法杖修',
    weapon: '杖',
    attackType: 'magic',
    color: '#cfdcff',
    desc: '身负雷灵根的异才，出手迅烈，长于贯穿与群伤。',
    stats: { hp: 0.95, qi: 1.1, atk: 1.2, def: 0.9 },
    book: 'herobook_lx',
    skills: [
      { id: 'lx_1', realm: 0 },
      { id: 'lx_2', realm: 9 },
      { id: 'lx_3', realm: 18 },
      { id: 'lx_4', realm: 27 },
      { id: 'lx_adv1', book: 'herobook_lx' },
      { id: 'lx_adv2', book: 'herobook_lx' },
    ],
  },
  bai_zhi: {
    id: 'bai_zhi',
    name: '白芷',
    gender: '女',
    title: '丹火杖修',
    weapon: '杖',
    attackType: 'magic',
    color: '#ffb07a',
    desc: '丹房出身的丹修，以丹火伤人、以药力续命，续航极佳。',
    stats: { hp: 0.95, qi: 1.5, atk: 0.95, def: 0.95 },
    book: 'herobook_dz',
    skills: [
      { id: 'dz_1', realm: 0 },
      { id: 'dz_2', realm: 9 },
      { id: 'dz_3', realm: 18 },
      { id: 'dz_4', realm: 27 },
      { id: 'dz_adv1', book: 'herobook_dz' },
      { id: 'dz_adv2', book: 'herobook_dz' },
    ],
  },
  yun_shuying: {
    id: 'yun_shuying',
    name: '云疏影',
    gender: '女',
    title: '符剑修',
    weapon: '剑',
    attackType: 'magic',
    color: '#a8e0c8',
    desc: '以符入道的女修，符阵可困可爆，攻守转换自如。',
    stats: { hp: 0.95, qi: 1.45, atk: 1.05, def: 0.95 },
    book: 'herobook_fz',
    skills: [
      { id: 'fz_1', realm: 0 },
      { id: 'fz_2', realm: 9 },
      { id: 'fz_3', realm: 18 },
      { id: 'fz_4', realm: 27 },
      { id: 'fz_adv1', book: 'herobook_fz' },
      { id: 'fz_adv2', book: 'herobook_fz' },
    ],
  },
  su_huaijin: {
    id: 'su_huaijin',
    name: '苏怀瑾',
    gender: '女',
    title: '银针匕首修',
    weapon: '匕首',
    attackType: 'magic',
    color: '#8fd68a',
    desc: '悬壶济世的医修，攻击稍弱，却能以针药救人于垂危。',
    stats: { hp: 1.05, qi: 1.4, atk: 0.85, def: 1.05 },
    book: 'herobook_yz',
    skills: [
      { id: 'yz_1', realm: 0 },
      { id: 'yz_2', realm: 9 },
      { id: 'yz_3', realm: 18 },
      { id: 'yz_4', realm: 27 },
      { id: 'yz_adv1', book: 'herobook_yz' },
      { id: 'yz_adv2', book: 'herobook_yz' },
    ],
  },
};

// 新增英雄配置：男女成对，定位与武器一一对应。
const NEW_HEROES = [
  { id: 'chu_kuangdao', name: '楚狂刀', gender: '男', title: '刀修', weapon: '刀', attackType: 'physical', color: '#d99a78', desc: '快意恩仇的刀客，刀势沉猛，擅长正面破阵。', stats: { hp: 1.2, qi: 0.9, atk: 1.12, def: 1.05 }, school: 'dao' },
  { id: 'hong_luan', name: '红鸾', gender: '女', title: '刀修', weapon: '刀', attackType: 'physical', color: '#ef8f86', desc: '以快刀闻名的女刀客，招式凌厉，攻守兼备。', stats: { hp: 1.1, qi: 1, atk: 1.16, def: 0.98 }, school: 'dao' },
  { id: 'ye_wushuang', name: '夜无双', gender: '男', title: '匕首修', weapon: '匕首', attackType: 'physical', color: '#a9a0c8', desc: '行走暗影的刺客，出手极快，擅长会心一击。', stats: { hp: 0.92, qi: 1.05, atk: 1.24, def: 0.86 }, school: 'bishou' },
  { id: 'mu_qingluan', name: '沐青鸾', gender: '女', title: '枪修', weapon: '枪', attackType: 'physical', color: '#8fc8d8', desc: '将门之后，枪法如龙，长于直线贯穿与远距突刺。', stats: { hp: 1.08, qi: 1, atk: 1.18, def: 1 }, school: 'qiang' },
  { id: 'zhao_poyun', name: '赵破云', gender: '男', title: '枪修', weapon: '枪', attackType: 'physical', color: '#9fb9d8', desc: '镇守边关的枪修，一枪既出，有进无退。', stats: { hp: 1.15, qi: 0.92, atk: 1.16, def: 1.06 }, school: 'qiang' },
  { id: 'ji_wuyou', name: '姬无忧', gender: '女', title: '棍修', weapon: '棍', attackType: 'physical', color: '#d4b98c', desc: '笑游江湖的女棍僧，棍影严密，韧性十足。', stats: { hp: 1.24, qi: 0.95, atk: 1.04, def: 1.14 }, school: 'gun' },
  { id: 'cang_ming', name: '沧溟', gender: '男', title: '爪修', weapon: '爪', attackType: 'physical', color: '#9b86b8', desc: '幽海中走出的爪客，招式狠辣，擅长撕裂防线。', stats: { hp: 1, qi: 1, atk: 1.22, def: 0.92 }, school: 'zhua' },
  { id: 'mei_jiu', name: '梅九', gender: '女', title: '爪修', weapon: '爪', attackType: 'physical', color: '#d98fa8', desc: '身法诡谲的女爪修，爪影如雨，近身压迫极强。', stats: { hp: 0.98, qi: 1.04, atk: 1.2, def: 0.94 }, school: 'zhua' },
  { id: 'lie_feng', name: '烈风', gender: '男', title: '弓修', weapon: '弓', attackType: 'physical', color: '#b7c98f', desc: '荒原上的神射手，箭无虚发，能在远处制敌。', stats: { hp: 0.96, qi: 1.05, atk: 1.22, def: 0.9 }, school: 'gong' },
  { id: 'wan_qing', name: '晚晴', gender: '女', title: '弓修', weapon: '弓', attackType: 'physical', color: '#a8d2b5', desc: '山林间长大的女弓手，箭术灵动，擅长范围箭雨。', stats: { hp: 0.94, qi: 1.12, atk: 1.2, def: 0.9 }, school: 'gong' },
];

for (const hero of NEW_HEROES) {
  HEROES[hero.id] = {
    ...hero,
    skills: Array.from({ length: 6 }, (_, index) => ({
      id: `${hero.school}_${index + 1}`,
      realm: index * 9,
    })),
  };
  delete HEROES[hero.id].school;
}

export const DEFAULT_HERO = 'shen_qingya';
