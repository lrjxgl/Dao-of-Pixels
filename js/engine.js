import {
  TILE,
  REALMS,
  REALM_REMAP,
  ITEMS,
  SKILLS,
  NPCS,
  MONSTERS,
  COMPANIONS,
  STAGES,
  SIDE_QUESTS,
  BOUNTY_QUESTS,
  MAP_LABELS,
  CHESTS,
  MONSTER_SPAWNS,
  REGIONAL_CONTENT,
  timeInfo,
  isNight,
  isDusk,
  isDawn,
  itemName,
  DIFFICULTIES,
  monsterStats,
  difficultyOf,
} from './data.js';
import { gemForTier, forgeMaterialForTier, pillsOfTier, armorsOfTier } from './tier_content.js';
import { getMap, drawDecoration } from './maps.js';
import { getCharacterSprite, getMonsterSprite } from './sprites.js';
import { getMainlineTask, MAP_UNLOCK_STAGES, FINAL_MAINLINE_ID, MAINLINE } from './mainline.js';
import { Progression, defaultProgression, normalizeProgression, MIJI_LIST, MIJI_OF, HIDDEN_TASK_IDS, ARMORS, WEAPONS, weaponKind, weaponUsableByHero, heroAttackType, heroWeaponsOfTier } from './progression.js';

// 击杀修为只由敌人自身决定（自身档位、精英/首领身份、难度倍率），与玩家境界无关。
// 主线剧情敌人的积分按此系数重定标：地狱难度只做主线（含渡劫）通关约到准帝五重
// （系数按实测跑图校准：实际推主线时部分任务成员未被击杀即推进，需高于理论值），
// 之后的提升需要去做支线、悬赏、首领战与刷怪等其他内容。
const MAINLINE_EXP_SCALE = 0.75;
// 野怪修为按敌人自身档位分层：低档野怪保持全额，合体境起大幅衰减，
// 大帝段首领保留高收益，作为终局刷怪的主要修为来源。
const WILD_EXP_BANDS = [
  { min: 81, trash: 0.008, elite: 0.03, boss: 0.5 },
  { min: 72, trash: 0.015, elite: 0.04, boss: 0.15 },
  { min: 63, trash: 0.03, elite: 0.06, boss: 0.15 },
  { min: 54, trash: 0.08, elite: 0.12, boss: 0.2 },
];

function wildExpScale(level, def) {
  const band = WILD_EXP_BANDS.find((entry) => level >= entry.min);
  if (!band) return 1;
  if (def?.boss) return band.boss;
  if (def?.elite) return band.elite;
  return band.trash;
}
import { HEROES, DEFAULT_HERO } from './heroes.js';
import { playRealmCeremony, REALM_CEREMONY_TARGETS, REALM_CEREMONY_HOSTS } from './realm_ceremony.js';

const SAVE_KEY = 'taixu.save.v1';
const SAVE_SLOTS = 5;
const SLOT_KEY = (slot) => `taixu.slot.v1.${Math.max(1, Math.min(SAVE_SLOTS, Number(slot) || 1))}`;
const SAVE_VERSION = 2;
const AUTO_ATTACK_PREF_KEY = 'taixu.autoBasicAttack';

// 旧版境界索引 → 新 90 级（每大境九重）：主线任务设计境界迁移（须在两模块皆初始化后执行）
for (const task of Object.values(MAINLINE)) {
  if (Number.isInteger(task.realm) && REALM_REMAP[task.realm] !== undefined) task.realm = REALM_REMAP[task.realm];
}

// 世界首领：每种 boss 固定盘踞一处，被讨伐 5 分钟后重新刷新
// 巢穴按地图档位配对：数值即按所在地图的玩家实力设计（炼气期 → 炼虚期梯度）
const BOSS_SPAWNS = {
  heiyan_langwang: { scene: 'valley', x: 26, y: 3 },
  fugu_shijiang: { scene: 'cave', x: 18, y: 10 },
  qianmu_gu: { scene: 'tomb', x: 12, y: 14 },
  baideng_dengying: { scene: 'midtomb', x: 12, y: 10 },
  xuanming_jianhou: { scene: 'innertomb', x: 20, y: 12 },
  guixu_chaomu: { scene: 'linjiang', x: 30, y: 8 },
  tianji_zunzhe: { scene: 'pass', x: 8, y: 12 },
  mojian_shengzhu: { scene: 'beimo', x: 20, y: 14 },
  youming_jiansheng: { scene: 'zhongzhou', x: 24, y: 10 },
  wanxiang_mozun: { scene: 'diling', x: 18, y: 12 },
};
const WORLD_BOSS_RESPAWN_MS = 5 * 60 * 1000;

// 旧版 9 阶段存档 → 新版 21 阶段映射
function migrateStage(oldStage, flags) {
  const has = (f) => (flags || []).includes(f);
  switch (oldStage) {
    case 5:
      if (has('xuan_test_passed')) return 11;
      if (has('xuan_rumor')) return 10;
      return 9;
    case 6:
    case 7:
      return 15;
    case 8:
      return 20;
    default:
      return oldStage;
  }
}
const SPEED = 78;

const SPAWN_OFFSET_Y = 14;

// 主线任务 → 敌方档位对照表：随任务序号从炼气一路爬升到大帝，
// 主线越靠后，敌人越强，最终衔接到大帝级别（任务 id 与 M 编号差 1，即 id = M + 1）
const MAINLINE_TIER_SEGMENTS = [
  [1, 23, 0, 17],    // 炼气~筑基：青云村/竹溪谷/山门/剑冢
  [24, 34, 18, 26],  // 金丹：落雁关狼祸～守关之战、皇城、剑池秘境
  [35, 41, 27, 35],  // 元婴：南疆篇
  [42, 48, 36, 44],  // 化神：北漠篇
  [49, 62, 45, 53],  // 炼虚：中州/东海篇
  [63, 80, 54, 62],  // 合体：帝陵/灵泊/妖河篇
  [81, 98, 63, 71],  // 大乘：镇妖关/九州会盟/鬼烽篇
  [99, 116, 72, 80], // 准帝：皇城/漕运/南疆北道篇
  [117, 198, 81, 89],// 大帝：北漠/中州/东海/帝陵终局篇（终局任务衔接到大帝九重）
];

function mainlineTaskTier(id) {
  for (const [start, end, from, to] of MAINLINE_TIER_SEGMENTS) {
    if (id >= start && id <= end) {
      return Math.max(from, Math.min(to, Math.round(from + ((id - start) / (end - start)) * (to - from))));
    }
  }
  return id < 1 ? 0 : 89;
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// 境界档位（0~89）→ 物品阶位（1~9）：一大境对应一阶，大帝段封顶九阶
function itemTierForRealm(realmTier) {
  return clamp(1 + Math.floor((Number(realmTier) || 0) / 9), 1, 9);
}

// 宗门大比筑基组：对手始终限制在筑基一至九重；奖励最高 1000 灵石、物品不超过二阶
const DABI_REALM_MIN = 9;
const DABI_REALM_MAX = 17;
const DABI_MAX_TIER = 2;
const DABI_OPPONENTS = [
  { name: '宋青', type: 'human_swordsman', scale: 0.85, title: '外门弟子', intro: '宋青抱剑上台，招式规矩，眼神却紧盯着你的肩头。' },
  { name: '石岩', type: 'human_monk', scale: 1, title: '内门弟子', intro: '石岩双拳一撞，筋骨如弓：“请师兄赐教。”' },
  { name: '楚寒', type: 'human_assassin', scale: 1.12, title: '宗门新秀', intro: '楚寒的身影在台上忽明忽暗，剑未出鞘，寒意已逼近眉睫。' },
];
const DABI_REWARDS = {
  1: { lingshi: 1000, weapon: 'lingyu_sword', items: { tieyu_dan: 2, juqi_dan: 2, guiling_dan: 2 } },
  2: { lingshi: 600, items: { guiling_dan: 2, juqi_dan: 2 } },
  3: { lingshi: 300, items: { lianqi_dan: 2 } },
};

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const randRange = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(randRange(min, max + 1));

export class Game {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.audio = audio;
    this.profileId = '';
    this.state = null;
    this.map = null;
    this.running = false;
    this.pauseFlags = new Set();
    this.transitioning = false;
    this.keys = new Set();
    this.camera = { x: 0, y: 0 };
    this.player = { px: 0, py: 0, dir: 'down', frame: 0, walkT: 0, moving: false };
    this.npcs = [];
    this.monsters = [];
    this.chests = [];
    this.followers = [];
    this.herbs = [];
    this.decor = [];
    this.kite = null;
    this.ambient = [];
    this.fx = [];
    this.interactTarget = null;
    this.lastPrompt = '';
    this.portalCooldown = 0;
    this.encounterCooldown = 0;
    this.freeAttackCd = 0;
    this.autoAttackEnabled = this.loadAutoAttackPreference();
    this.freePillCd = 0;
    this.freeSkillCd = [0, 0, 0, 0];
    this.barrierCooldown = 0;
    this.meditateCooldown = 0;
    this.hudTimer = 0;
    this.activeFormationUids = null;
    this.activeFormationBonuses = { hp: 0, qi: 0 };
    this.saveTimer = 0;
    this.lastTime = 0;
    this.phase = 'day';
    this.pendingQuestComplete = null;
    this.gameClearedShown = false;
    this.realmCinema = null;
    this.realmCinemaOpening = false;
    this.realmCeremonyTimer = null;
    this.activeEnemy = null;
    this.activeMainlineId = null;
    this.dabiFieldPending = false;
    this.lastCompletedMainlineId = null;
    this.aiConfig = { aiEnabled: false, model: '', provider: '' };
    // 托管（开发测试）：寻路与动作节流
    this.autoPath = null;
    this.autoPathKey = '';
    this.autoPathTimer = 0;
    this.autoStuck = 0;
    this.autoBreakCd = 0;
    this.autoActionCd = 0;
    this.autoChaseStuck = 0;
    this.autoAvoid = new Set();
    this.autoAvoidAt = 0;
    this.autoTravel = null;
    // 录像（MediaRecorder）
    this.recorder = null;
    this.recordChunks = [];
    this.recordStream = null;
    this.recordTimer = null;
    this.recordStartedAt = 0;
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 384;
    this.lightCanvas.height = 216;
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.lightCtx.imageSmoothingEnabled = false;
    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
    this.boundBlur = () => this.keys.clear();
    this.ui = null;
    this.dialogue = null;
    this.combat = null;
    this.progression = new Progression(this);
    this.bindInput();
  }

  get paused() {
    return this.pauseFlags.size > 0 || this.transitioning;
  }

  loadAutoAttackPreference() {
    try {
      return localStorage.getItem(AUTO_ATTACK_PREF_KEY) !== '0';
    } catch {
      return true;
    }
  }

  // 自动普攻只代替普通攻击输入；不负责移动、选技能、吃药或跑图。
  setAutoAttackEnabled(on, notify = true) {
    this.autoAttackEnabled = Boolean(on);
    if (!this.autoAttackEnabled) this.combat?.cancelAutoAttack?.('disabled');
    try {
      localStorage.setItem(AUTO_ATTACK_PREF_KEY, this.autoAttackEnabled ? '1' : '0');
    } catch {
      // 隐私模式或存储不可用时，仅在本次会话保留设置。
    }
    this.ui?.syncAutoAttackToggle?.(this.autoAttackEnabled);
    this.ui?.updateHUD?.(this);
    if (this.combat?.isOpen) this.combat.refreshAutoAttack?.();
    if (notify) this.notify(this.autoAttackEnabled ? '自动普攻已开启：靠近敌人后会自行挥剑。' : '自动普攻已关闭。', 'quest');
    return this.autoAttackEnabled;
  }

  toggleAutoAttack() {
    return this.setAutoAttackEnabled(!this.autoAttackEnabled);
  }

  pause(key) {
    this.pauseFlags.add(key);
  }

  resume(key) {
    this.pauseFlags.delete(key);
  }

  setAiConfig(config) {
    this.aiConfig = config || { aiEnabled: false };
  }

  attach(ui, dialogue, combat) {
    this.ui = ui;
    this.dialogue = dialogue;
    this.combat = combat;
  }

  // ---------------- 状态 ----------------
  defaultState(name, heroId) {
    const hero = HEROES[heroId] || HEROES[DEFAULT_HERO];
    const startSkills = hero.skills
      .filter((entry) => !entry.book && (entry.realm || 0) <= 0)
      .map((entry) => entry.id);
    const progression = defaultProgression();
    // 新增道途没有开局主线赠送武器，直接发放一柄本系凡兵。
    const legacyHero = ['shen_qingya', 'shi_potian', 'gu_jinglei', 'bai_zhi', 'yun_shuying', 'su_huaijin'].includes(hero.id);
    const starterWeapon = legacyHero ? null : Object.values(WEAPONS)
      .find((def) => def.tier === 1 && def.grade === 0 && weaponKind(def) === hero.weapon);
    if (starterWeapon) {
      progression.weapons.push({ id: 'w_starter', templateId: starterWeapon.id, upgrade: 0 });
      progression.equippedWeaponId = 'w_starter';
    }
    return {
      version: 1,
      hero: hero.id,
      playerName: name || '林砚',
      scene: 'village',
      x: 20,
      y: 12,
      facing: 'down',
      realm: 0,
      exp: 0,
      hp: 45,
      qi: 30,
      lingshi: 20,
      items: { jinkuang_yao: 2, huiqi_dan: 2 },
      skills: startSkills.length ? startSkills : ['jianshu'],
      equippedSkills: startSkills.length ? [...startSkills] : ['jianshu'],
      flags: [],
      exploredMaps: ['village'],
      stage: 0,
      gameCleared: false,
      side: { tieshan: 0, abao: 0, tiandao: 0, chaos: 0, beast_hunt: 0, zongmen_dabi: 0, cap_forge: 0, cap_herb: 0, cap_oil: 0, cap_armor: 0, cap_auction: 0, princess: 0, pri_letter: 0, cap_anvil: 0, cap_medicine: 0 },
      counters: {
        bambooKills: 0,
        lingcaoCollected: 0,
        youyaoKills: 0,
        outerJianlingKills: 0,
        midtombJianlingKills: 0,
        m23HunshiKills: 0,
        dabiRound: 0,
        dabiWins: 0,
        dabiLosses: 0,
        dabiRank: 0,
        bossSlain: {},
        bossRespawnAt: {},
        regionalContentPoints: {},
        beastHuntKills: 0,
        beastKingSlain: 0,
      },
      party: { members: [], active: [], levels: {}, exp: {}, affection: {} },
      bounty: { active: {}, claimed: [], regionalTiers: {} },
      minutes: 8 * 60 + 30,
      day: 1,
      weaponBonus: 0,
      progression,
      wits: 6,
      chests: {},
      aiCalls: 0,
      aiGreetings: {},
      npcMeets: {},
      playTime: 0,
      startedAt: Date.now(),
      // 新的轮回默认地狱难度 + 自由战斗
      difficulty: 'hell',
      combatMode: 'action',
      autoPlay: false,
    };
  }

  normalizeState(raw, name) {
    const base = this.defaultState(name);
    const state = { ...base, ...raw };
    state.items = { ...base.items, ...(raw?.items || {}) };
    state.side = { ...base.side, ...(raw?.side || {}) };
    state.counters = { ...base.counters, ...(raw?.counters || {}) };
    state.counters.m23HunshiKills = clamp(Number(state.counters.m23HunshiKills) || 0, 0, 2);
    state.counters.dabiRound = clamp(Number(state.counters.dabiRound) || 0, 0, 3);
    state.counters.dabiWins = clamp(Number(state.counters.dabiWins) || 0, 0, 3);
    state.counters.dabiLosses = clamp(Number(state.counters.dabiLosses) || 0, 0, 3);
    state.counters.dabiRank = clamp(Number(state.counters.dabiRank) || 0, 0, 3);
    state.counters.bossSlain = { ...(state.counters.bossSlain || {}) };
    state.counters.bossRespawnAt = { ...(state.counters.bossRespawnAt || {}) };
    state.counters.regionalContentPoints = { ...(state.counters.regionalContentPoints || {}) };
    // 旧档的永久击杀标记转为已到期：更新后首次进入地图即可再次挑战
    for (const type of Object.keys(BOSS_SPAWNS)) {
      if (state.counters.bossSlain[type] && !state.counters.bossRespawnAt[type]) {
        state.counters.bossRespawnAt[type] = Date.now() - 1;
      }
    }
    // 主角与至多两名同伴组成三人战斗队
    const party = { ...base.party, ...(raw?.party || {}) };
    party.members = Array.isArray(party.members)
      ? party.members.filter((id) => COMPANIONS[id])
      : [];
    party.active = Array.isArray(party.active)
      ? party.active.filter((id) => party.members.includes(id) && COMPANIONS[id]).slice(0, 2)
      : [];
    // 同伴独立修为：旧存档默认与玩家同境界
    party.levels = party.levels && typeof party.levels === 'object' ? { ...party.levels } : {};
    party.exp = party.exp && typeof party.exp === 'object' ? { ...party.exp } : {};
    for (const id of party.members) {
      if (!Number.isInteger(party.levels[id])) party.levels[id] = clamp(Number(state.realm) || 0, 0, REALMS.length - 1);
      party.levels[id] = clamp(party.levels[id], 0, REALMS.length - 1);
      if (!Number.isFinite(party.exp[id])) party.exp[id] = 0;
    }
    // 道侣好感度：0~100，旧档缺失时按 0 起步；已结缘的同伴直接记为满好感
    party.affection = party.affection && typeof party.affection === 'object' ? { ...party.affection } : {};
    for (const id of party.members) {
      if (!Number.isFinite(party.affection[id])) party.affection[id] = 0;
      party.affection[id] = clamp(Math.round(party.affection[id]), 0, 100);
      if (Array.isArray(state.flags) && state.flags.includes(`bond_${id}`)) party.affection[id] = 100;
    }
    state.party = party;
    // 任务堂悬赏：接取进度与已领奖励
    const bounty = raw?.bounty && typeof raw.bounty === 'object' ? raw.bounty : {};
    state.bounty = {
      active: bounty.active && typeof bounty.active === 'object' ? { ...bounty.active } : {},
      claimed: Array.isArray(bounty.claimed) ? [...new Set(bounty.claimed)] : [],
      regionalTiers: bounty.regionalTiers && typeof bounty.regionalTiers === 'object' ? { ...bounty.regionalTiers } : {},
    };
    const validSkills = Array.isArray(raw?.skills)
      ? [...new Set(raw.skills.filter((id) => SKILLS[id]))]
      : [];
    if (!validSkills.length) {
      const normalizedHero = HEROES[raw?.hero] ? raw.hero : DEFAULT_HERO;
      const initial = HEROES[normalizedHero].skills
        .filter((entry) => !entry.book && (entry.realm || 0) <= 0 && SKILLS[entry.id])
        .map((entry) => entry.id);
      validSkills.push(...(initial.length ? initial : ['jianshu']));
    }
    state.skills = validSkills;
    const activeSkills = state.skills.filter((id) => SKILLS[id].type !== 'passive');
    state.equippedSkills = Array.isArray(raw?.equippedSkills)
      ? [...new Set(raw.equippedSkills.filter((id) => activeSkills.includes(id)))].slice(0, 6)
      : activeSkills.slice(0, 6);
    state.flags = Array.isArray(raw?.flags) ? [...new Set(raw.flags)] : [];
    // 老存档已越过对应境界时，补齐宗门身份；不自动播放一次性祝贺剧情。
    if ((Number(state.realm) || 0) >= 36) state.flags.push('sect_outer_elder');
    if ((Number(state.realm) || 0) >= 45) state.flags.push('sect_inner_elder');
    state.flags = [...new Set(state.flags)];
    state.gameCleared = Boolean(raw?.gameCleared || state.flags.includes(`mainline_${FINAL_MAINLINE_ID}`));
    state.chests = raw?.chests && typeof raw.chests === 'object' ? { ...raw.chests } : {};
    state.difficulty = DIFFICULTIES[raw?.difficulty] ? raw.difficulty : 'normal';
    state.difficulty = raw?.difficulty && DIFFICULTIES[raw.difficulty] ? raw.difficulty : 'normal';
    state.combatMode = raw?.combatMode === 'action' ? 'action' : 'turn';
    state.autoPlay = Boolean(raw?.autoPlay);
    state.hero = HEROES[raw?.hero] ? raw.hero : DEFAULT_HERO;
    state.aiGreetings = raw?.aiGreetings && typeof raw.aiGreetings === 'object' ? { ...raw.aiGreetings } : {};
    state.npcMeets = raw?.npcMeets && typeof raw.npcMeets === 'object' ? { ...raw.npcMeets } : {};
    state.exploredMaps = Array.isArray(raw?.exploredMaps)
      ? [...new Set(raw.exploredMaps.filter((id) => MAP_LABELS[id]))]
      : [];
    // 存档迁移：旧 26 级境界索引 → 新 90 级（每大境九重）
    if (!state.realmRemappedV4) {
      const legacy = Number(state.realm);
      if (Number.isInteger(legacy) && legacy >= 0 && legacy < REALM_REMAP.length) state.realm = REALM_REMAP[legacy];
      state.realmRemappedV4 = true;
    }
    state.realm = clamp(Number(state.realm) || 0, 0, REALMS.length - 1);
    // 渡劫中断（刷新/读档）：清除 pending，修为保留，可在渡劫台重新挑战
    this.pendingTribulation = null;
    this.syncHeroSkills(state);
    state.stage = clamp(Number(state.stage) || 0, 0, STAGES.length - 1);
    // 存档迁移 v3：新主线任务 M25「守关之战」插入，任务号 ≥25 顺延一位
    if (raw && raw.__migrated_v2 && !raw.__migrated_v3) {
      if (state.stage >= 26) state.stage += 1;
      state.flags = state.flags.map((flag) => {
        const match = /^mainline_(\d+)$/.exec(flag);
        return match && Number(match[1]) >= 25 ? `mainline_${Number(match[1]) + 1}` : flag;
      });
    }
    // 存档迁移：旧版（version 1，9 阶段）阶段号映射到新版 21 阶段
    if (!raw || !raw.__migrated_v2) {
      state.stage = migrateStage(state.stage, state.flags);
      if (state.stage >= 13) {
        state.flags = [...new Set([...(state.flags || []), 'midtomb_open', 'stele_insight'])];
      }
    }
    if (!raw?.exploredMaps) {
      const milestones = [
        [1, 'valley'], [3, 'sect'], [9, 'cave'], [11, 'tomb'],
        [13, 'midtomb'], [15, 'innertomb'], [23, 'linjiang'],
      ];
      for (const [stage, id] of milestones) {
        if (state.stage >= stage) state.exploredMaps.push(id);
      }
    }
    if (MAP_LABELS[state.scene]) state.exploredMaps.push(state.scene);
    state.exploredMaps = [...new Set(['village', ...state.exploredMaps])];
    if (state.stage >= 20) {
      state.items.shanmen_ling = state.items.shanmen_ling || 1;
      state.items.zhuji_canpage = state.items.zhuji_canpage || 1;
    }
    if (raw?.counters && raw.counters.midtombJianlingKills === undefined) {
      const legacyKills = Number(raw.counters.jianlingKills) || 0;
      if (state.stage >= 14) {
        state.counters.outerJianlingKills = 1;
        state.counters.midtombJianlingKills = 3;
      } else if (state.stage === 13) {
        state.counters.outerJianlingKills = 1;
        state.counters.midtombJianlingKills = Math.max(0, legacyKills - 1);
      } else if (state.stage === 12) {
        state.counters.outerJianlingKills = 1;
      } else {
        state.counters.outerJianlingKills = Math.min(legacyKills, 2);
      }
    }
    // 修复旧存档/旧版重演遗留的越界阶段（199 恰为 EPILOGUE 索引）：未通关时回到「拒绝帝位」
    if (state.stage > FINAL_MAINLINE_ID + 1 && !state.gameCleared) state.stage = 87;
    state.minutes = Number(state.minutes) || 0;
    state.day = Math.max(1, Number(state.day) || 1);
    state.progression = normalizeProgression(raw?.progression || state.progression, state.day);
    const equippedWeapon = state.progression.weapons.find((weapon) => weapon.id === state.progression.equippedWeaponId);
    if (equippedWeapon && !weaponUsableByHero(equippedWeapon.templateId, state.hero)) {
      state.progression.equippedWeaponId = null;
    }
    state.hp = clamp(Number(state.hp) || 1, 1, this.maxHpOf(state));
    state.qi = clamp(Number(state.qi) || 0, 0, this.maxQiOf(state));
    state.__migrated_v2 = true;
    state.__migrated_v3 = true;
    return state;
  }

  heroStatsOf(state = this.state) {
    const hero = HEROES[state?.hero] || HEROES[DEFAULT_HERO];
    return hero.stats || { hp: 1, qi: 1, atk: 1, def: 1 };
  }

  // 道基与混沌金丹的最终属性加成按乘法叠加；只在最终属性汇总前计算一次。
  daojiMult(state = this.state) {
    let mult = 1;
    if (state?.flags?.includes('tiandao_daoji')) mult *= 1.05;
    if (state?.flags?.includes('chaos_golden_core')) mult *= 1.02;
    return mult;
  }

  // 玩家当前境界对应的物品阶位（1~9）：商店与拍卖行只售不高于此阶位的商品
  playerItemTier() {
    return itemTierForRealm(this.state?.realm);
  }

  itemTierRealmName(tier) {
    const realm = clamp(Number(tier) - 1, 0, 8) * 9;
    return REALMS[realm]?.name || `${tier} 阶境界`;
  }

  // 刷怪装备严格不超过当前大境界；任务装备最多放宽一个大境界
  rewardTierCap(allowOneAbove = false) {
    return clamp(this.playerItemTier() + (allowOneAbove ? 1 : 0), 1, 9);
  }

  resolveRewardArmor(templateId, capTier, { preserveSet = true } = {}) {
    const original = ARMORS[templateId];
    if (!original) return null;
    if (original.tier <= capTier) return original;
    const candidates = Object.values(ARMORS).filter((def) => def.tier <= capTier && def.slot === original.slot);
    if (!candidates.length) return null;
    const sameSet = preserveSet ? candidates.filter((def) => def.set === original.set) : [];
    const pool = sameSet.length ? sameSet : candidates;
    return [...pool].sort((a, b) => {
      if (b.tier !== a.tier) return b.tier - a.tier;
      const score = (def) => (def.base?.def || 0) * 2 + (def.base?.hp || 0) * 0.2 + (def.base?.atk || 0);
      return score(b) - score(a);
    })[0];
  }

  grantRewardArmor(templateId, capTier, options = {}) {
    const resolved = this.resolveRewardArmor(templateId, capTier, options);
    if (!resolved) return null;
    const armor = this.progression.addArmor(resolved.id);
    return armor ? { armor, template: resolved, substituted: resolved.id !== templateId } : null;
  }

  // 任务物品中的等阶丹药同样不能超出发奖上限；技能书、任务道具等保持原样
  resolveQuestItems(items, capTier) {
    const resolved = {};
    const substitutions = [];
    for (const [id, count] of Object.entries(items || {})) {
      const def = ITEMS[id];
      let rewardId = id;
      if (def && (Number(def.tier) || 1) > capTier && pillsOfTier(capTier).length) {
        const pills = pillsOfTier(capTier);
        rewardId = pills[0];
        substitutions.push({ from: id, to: rewardId });
      }
      resolved[rewardId] = (resolved[rewardId] || 0) + count;
    }
    return { items: resolved, substitutions };
  }

  maxHpOf(state = this.state) {
    const mult = this.heroStatsOf(state).hp;
    const bondHp = 1 + (state === this.state ? this.bondPerks().playerHp : 0);
    return Math.round((REALMS[state.realm].hp + (this.progression.stats(state).hp || 0)) * mult * this.daojiMult(state) * bondHp);
  }

  maxQiOf(state = this.state) {
    const mult = this.heroStatsOf(state).qi;
    const bondQi = 1 + (state === this.state ? this.bondPerks().playerQi : 0);
    return Math.round((REALMS[state.realm].qi + (this.progression.stats(state).qi || 0)) * mult * this.daojiMult(state) * bondQi);
  }

  get maxHp() {
    return this.maxHpOf();
  }

  get maxQi() {
    return this.maxQiOf();
  }

  // 进出阵域或阵法散去后同步当前气血/灵力：
  // 新增上限按增量补到当前值（满血进阵仍满血），离开时只把溢出部分收敛到新上限。
  syncFormationBuffs() {
    if (!this.state || !this.progression) return null;
    const result = this.progression.formationBonuses();
    const signature = result.zones.map((zone) => zone.uid).sort().join('|');
    const firstSync = this.activeFormationUids === null;
    const previousBonuses = this.activeFormationBonuses || { hp: 0, qi: 0 };
    const unchanged = !firstSync && signature === this.activeFormationUids;
    if (unchanged) return result;

    const hero = this.heroStatsOf(this.state);
    const multiplier = this.daojiMult(this.state);
    const hpDelta = firstSync ? 0 : Math.round(Math.max(0, (Number(result.stats.hp) || 0) - (Number(previousBonuses.hp) || 0)) * (hero.hp || 1) * multiplier);
    const qiDelta = firstSync ? 0 : Math.round(Math.max(0, (Number(result.stats.qi) || 0) - (Number(previousBonuses.qi) || 0)) * (hero.qi || 1) * multiplier);
    const previousCount = this.activeFormationUids ? this.activeFormationUids.split('|').filter(Boolean).length : 0;

    if (Number.isFinite(Number(this.state.hp))) {
      this.state.hp = clamp(Number(this.state.hp) + hpDelta, 0, this.maxHpOf(this.state));
    }
    if (Number.isFinite(Number(this.state.qi))) {
      this.state.qi = clamp(Number(this.state.qi) + qiDelta, 0, this.maxQiOf(this.state));
    }
    this.activeFormationUids = signature;
    this.activeFormationBonuses = { hp: Number(result.stats.hp) || 0, qi: Number(result.stats.qi) || 0 };
    if (!firstSync && previousCount !== result.count) {
      this.notify(
        result.count > previousCount
          ? `踏入阵域：当前 ${result.count} 座阵法叠加生效，新增气血与灵力上限已同步到当前值。`
          : `阵法加成变化：当前 ${result.count} 座阵法生效，超出新上限的气血与灵力已收敛。`,
        'item',
      );
    }
    return result;
  }

  // 灵力消耗系数：随灵力上限增长（比上限增长更缓），保证全境界都有施法压力
  qiCostFactor(state = this.state) {
    if (!state) return 1;
    const ratio = Math.max(1, this.maxQiOf(state) / 30);
    return Math.pow(ratio, 0.8);
  }

  // 技能实际耗灵 = 基础耗灵 × 境界系数（高境界灵力不再形同无限）
  skillQiCost(skill, state = this.state) {
    if (!skill) return 0;
    const base = Number(skill.cost) || 0;
    if (!base) return 0;
    return Math.max(1, Math.round(base * this.qiCostFactor(state)));
  }

  // 丹药只返回物品定义中的固定恢复值；实际回复由 useItem 按当前气血/灵力上限截断。
  pillGain(item) {
    const use = item?.use || {};
    return {
      hp: Math.max(0, Math.floor(Number(use.hp) || 0)),
      qi: Math.max(0, Math.floor(Number(use.qi) || 0)),
    };
  }

  pillRestores(item, kind) {
    const use = item?.use || {};
    return (Number(use[kind]) || 0) > 0;
  }

  // 托管用：从整个行囊里挑恢复效果最好的对应丹药（不受快捷栏四格限制）。
  // 双补丹药可在濒危时作为替补。
  bestRestorePill(kind, allowDual = false) {
    const items = this.state?.items || {};
    let best = null;
    let fallback = null;
    for (const [id, item] of Object.entries(ITEMS)) {
      if (!item.usable || !item.use || !this.pillRestores(item, kind)) continue;
      if ((Number(items[id]) || 0) <= 0) continue;
      const tier = Number(item.tier) || 0;
      const gain = this.pillGain(item);
      const isDual = Boolean(item.use.hp && item.use.qi);
      if (isDual && !item.use[kind]) {
        if (!allowDual) continue;
        const score = gain[kind] - tier * 10;
        if (!fallback || score > fallback.score) fallback = { id, score };
        continue;
      }
      const score = tier * 100000 + gain[kind];
      if (!best || score > best.score) best = { id, score };
    }
    return best?.id || fallback?.id || null;
  }

  get atk() {
    const passive = this.state.skills?.includes('zhenwei') ? 1.15 : 1;
    const base = (REALMS[this.state.realm].atk + (this.state.weaponBonus || 0)) * passive;
    const attackType = heroAttackType(this.state.hero);
    // 魔法道途以灵力上限增幅术法；物理道途保持原有攻击公式。
    const spellBonus = attackType === 'magic' ? this.maxQiOf(this.state) * 0.08 : 0;
    const bondAtk = 1 + this.bondPerks().playerAtk;
    return Math.round((base * this.heroStatsOf().atk + (this.progression.stats().atk || 0) + spellBonus) * this.daojiMult() * bondAtk);
  }

  get def() {
    const bondDef = 1 + this.bondPerks().playerDef;
    return Math.round((REALMS[this.state.realm].def + (this.progression.stats().def || 0)) * this.heroStatsOf().def * this.daojiMult() * bondDef);
  }

  // 英雄被动与吸血统一规则：两种战斗模式共用。
  heroCombatRules(heroId = this.state.hero) {
    const attackType = heroAttackType(heroId);
    return {
      attackType,
      passiveName: attackType === 'physical' ? '破阵追击' : '灵脉吸纳',
      passiveChance: attackType === 'physical' ? 0.25 : 0,
      passivePower: 1.2,
      lifesteal: attackType === 'physical'
        ? 0.08 + (this.progression?.stats?.().lifesteal || 0) + (this.bondPerks?.().playerLifesteal || 0)
        : 0.1 + (this.bondPerks?.().playerLifesteal || 0),
      lifestealLabel: attackType === 'physical' ? '普攻/追击吸血' : '普攻/攻击功法吸血',
    };
  }

  get lifesteal() {
    return this.heroCombatRules().lifesteal;
  }

  // 物理：普攻及被动追击；魔法：普攻与攻击功法；治疗均不吸血。
  heroCanLifesteal(kind = 'basic') {
    const rules = this.heroCombatRules();
    if (rules.attackType === 'physical') return kind === 'basic' || kind === 'passive';
    return kind === 'basic' || kind === 'skill';
  }

  applyHeroLifesteal(actualDamage, kind = 'basic') {
    if (!this.state || !(actualDamage > 0) || !this.heroCanLifesteal(kind)) return 0;
    if ((this.state.hp || 0) >= this.maxHp) return 0;
    const heal = Math.max(1, Math.round(actualDamage * this.lifesteal));
    const before = Number(this.state.hp) || 0;
    this.state.hp = Math.min(this.maxHp, before + heal);
    const gained = Math.round(this.state.hp - before);
    if (gained > 0) {
      this.textFx?.(this.player.px, this.player.py - 24, `+${gained} 吸血`, '#8fe0a0');
      this.ui?.updateHUD?.(this);
      if (this.combat?.isOpen) {
        const playerAlly = this.combat.allies?.find((ally) => ally.isPlayer);
        if (playerAlly) playerAlly.hp = this.state.hp;
        this.combat.updateBars();
      }
    }
    return gained;
  }

  // 普攻被动：25% 概率追加一次较低倍率的物理伤害。
  rollPhysicalPassive(random = Math.random) {
    const rules = this.heroCombatRules();
    return rules.attackType === 'physical' && random() < rules.passiveChance;
  }

  get realmName() {
    return REALMS[this.state.realm]?.name || '凡人';
  }

  // 宗门职衔按入门进度与境界实时推导，旧存档无需迁移：
  // 拜入山门后炼气为外门弟子，此后随大境界晋升，直至大帝成为老祖。
  get sectPosition() {
    const s = this.state;
    if (!s) return '';
    if (s.stage < 5) return '尚未入门';
    const realm = s.realm;
    if (realm >= 81) return '老祖';
    if (realm >= 72) return '太上长老';
    if (realm >= 63) return '大长老';
    if (realm >= 54) return '执法长老';
    if (realm >= 45) return '内门长老';
    if (realm >= 36) return '外门长老';
    if (realm >= 27) return '真传弟子';
    if (realm >= 18) return '精英弟子';
    if (realm >= 9) return '内门弟子';
    return '外门弟子';
  }

  hasSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      return Boolean(data?.state?.playerName);
    } catch {
      return false;
    }
  }

  loadSaveState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data?.state) return null;
      return this.normalizeState(data.state, data.state.playerName);
    } catch {
      return null;
    }
  }

  startNew(name, heroId) {
    this.state = this.defaultState(name, heroId);
    this.begin();
  }

  continueGame() {
    const loaded = this.loadSaveState();
    if (!loaded) {
      this.startNew('林砚');
      return;
    }
    this.state = loaded;
    this.begin();
  }

  begin() {
    // 读档后先清理已过期的阵法（离线时间不计，按游戏内天数计时）
    const expired = this.progression?.expireFormations?.() || [];
    this.activeFormationUids = null;
    this.activeFormationBonuses = { hp: 0, qi: 0 };
    this.running = !this.state.gameCleared;
    this.stopRealmCinema();
    if (this.realmCeremonyTimer) clearTimeout(this.realmCeremonyTimer);
    this.realmCeremonyTimer = null;
    this.realmCinemaOpening = false;
    this.pendingRealmCeremony = null;
    this.pauseFlags.clear();
    this.phase = isNight(this.state.minutes) ? 'night' : isDusk(this.state.minutes) ? 'dusk' : 'day';
    this.loadScene(this.state.scene || 'village', { x: this.state.x, y: this.state.y }, true);
    const pendingCeremony = [...REALM_CEREMONY_TARGETS].reverse().find((target) => (
      this.state.flags.includes(`realm_ceremony_pending_${target}`)
      && !this.state.flags.includes(`realm_ceremony_${target}`)
    ));
    if (pendingCeremony) {
      this.realmCeremonyTimer = setTimeout(() => {
        this.realmCeremonyTimer = null;
        if (!this.state || this.state.gameCleared) return;
        this.pendingRealmCeremony = pendingCeremony;
        this.startRealmCeremony(pendingCeremony);
      }, 500);
    }
    this.ui.showGame();
    if (this.state.gameCleared) {
      this.showGameCleared();
      return;
    }
    this.audio.startBgm();
    this.lastTime = performance.now();
    if (!this.loopStarted) {
      this.loopStarted = true;
      requestAnimationFrame((ts) => this.loop(ts));
    }
  }

  // ---------------- 场景 ----------------
  loadScene(sceneId, spawn, initial = false) {
    const target = MAP_LABELS[sceneId] ? sceneId : 'village';
    // 场景重建会丢弃演出 NPC；若在过场中读档/传送，先移除 DOM 并解除暂停。
    if (this.realmCinema) this.stopRealmCinema();
    // 未结束的大比挑战不跨场景保留；本场不计胜负，回来后可从当前场次重新开始
    this.abandonDabiField();
    // 未结束的沈墨切磋同样不跨场景保留，避免残留 activeEnemy 影响后续战败判定
    if (this.activeEnemy?.type === 'shenmo') this.dismissFreeSpar(this.activeEnemy);
    // 场景切换时强制清场：避免战斗/对话状态跨场景残留
    if (this.combat?.isOpen) {
      this.combat.open = false;
      this.combat.el.root.classList.add('hidden');
      this.resume('combat');
    }
    if (this.dialogue?.isOpen) {
      this.dialogue.close();
    }
    this.state.scene = target;
    if (!this.state.exploredMaps.includes(target)) {
      this.state.exploredMaps.push(target);
      if (!initial) this.notify(`已探查 ${MAP_LABELS[target]}，传送石已记录此处`, 'quest');
    }
    this.map = getMap(target);
    let sx = Number.isFinite(spawn?.x) ? spawn.x : this.map.spawn.x;
    let sy = Number.isFinite(spawn?.y) ? spawn.y : this.map.spawn.y;
    const tileX = Math.floor(sx);
    const tileY = Math.floor(sy);
    if (
      tileX < 0 ||
      tileY < 0 ||
      tileX >= this.map.w ||
      tileY >= this.map.h ||
      this.map.isSolidTile(tileX, tileY)
    ) {
      sx = this.map.spawn.x;
      sy = this.map.spawn.y;
    }
    this.state.x = sx;
    this.state.y = sy;
    this.player.px = sx * TILE + TILE / 2;
    this.player.py = sy * TILE + SPAWN_OFFSET_Y;
    this.player.dir = this.state.facing || 'down';
    this.player.frame = 0;
    this.player.walkT = 0;
    this.player.moving = false;
    this.camera.x = clamp(this.player.px - 192, 0, Math.max(0, this.map.pixelW - 384));
    this.camera.y = clamp(this.player.py - 120, 0, Math.max(0, this.map.pixelH - 216));
    this.portalCooldown = 1.2;
    this.encounterCooldown = 1.2;
    this.barrierCooldown = 0;
    this.interactTarget = null;
    this.lastPrompt = '';
    this.fx = [];
    this.monsters = [];
    this.spawnNpcs();
    this.spawnChests();
    this.decor = [...(this.map.decor || [])];
    this.ensureRegionalContent();
    this.spawnMonsters();
    this.respawnM25Assault();
    this.respawnZaAssault();
    this.syncFollowers();
    this.herbs = (this.map.herbs || []).map((herb) => ({
      ...herb,
      px: herb.x * TILE + TILE / 2,
      py: herb.y * TILE + SPAWN_OFFSET_Y,
    }));
    this.kite = this.shouldSpawnKite()
      ? { x: 4, y: 20, px: 4 * TILE + 8, py: 20 * TILE + SPAWN_OFFSET_Y }
      : null;
    this.initAmbient();
    if (target === 'cave' && this.state.stage === 9 && isNight(this.state.minutes)) {
      this.setStage(10);
    }
    if (target === 'sect' && this.state.stage === 4) {
      this.ensureTrialPuppet();
    }
    if (target === 'linjiang' && this.state.stage === 22) {
      this.addFlag('linjiang_arrived');
      this.setStage(23);
    }
    this.syncFormationBuffs();
    this.ui?.updateHUD(this);
    this.ui?.updateQuestTracker(this);
    this.ui?.setInteractPrompt(null);
    this.save();
    if (!initial) this.audio.whoosh();
  }

  spawnNpcs() {
    this.npcs = Object.values(NPCS)
      .filter((def) => !def.monster && def.map === this.state.scene && this.npcVisible(def.id))
      .map((def) => ({
        kind: 'npc',
        def,
        px: def.x * TILE + TILE / 2,
        py: def.y * TILE + SPAWN_OFFSET_Y,
        dir: def.facing || 'down',
        frame: 0,
        seed: Math.random() * 10,
      }));
  }

  syncNpcVisibility() {
    if (!this.state) return;
    const visible = Object.values(NPCS).filter(
      (def) => !def.monster && def.map === this.state.scene && this.npcVisible(def.id),
    );
    if (visible.length !== this.npcs.length) {
      this.spawnNpcs();
    }
  }

  npcVisible(id) {
    if (!this.state) return false;
    // 已上阵同伴不再作为场景 NPC 出现
    if (COMPANIONS[id] && this.isCompanionActive(id)) return false;
    // 公主一旦入队，无论是否上阵都不再站在宫墙下
    if (id === 'zhao_ning' && this.hasCompanion('zhao_ning')) return false;
    if (id === 'xuan_chenzi') {
      return this.state.stage >= 9 && isNight(this.state.minutes);
    }
    if (id === 'yun_wanqing') {
      return this.state.realm >= 45;
    }
    if (id === 'mu_yan') {
      return this.state.stage >= 5;
    }
    if (id === 'ku_tong') {
      return this.state.stage >= 7 && isNight(this.state.minutes);
    }
    if (id === 'xuan_yang') {
      return this.state.stage >= 17;
    }
    return true;
  }

  spawnChests() {
    this.chests = (CHESTS[this.state.scene] || []).map((chest) => ({
      kind: 'chest',
      ...chest,
      px: chest.x * TILE + TILE / 2,
      py: chest.y * TILE + SPAWN_OFFSET_Y,
      opened: Boolean(this.state.chests[chest.id]),
    }));
  }

  regionalContent(scene = this.state?.scene) {
    return REGIONAL_CONTENT[scene] || null;
  }

  isRegionalSafeScene(scene = this.state?.scene) {
    return [
      'village', 'sect', 'cave', 'lingbo', 'lingbo_market', 'lingbo_yamen',
      'diling_village', 'refugee_camp', 'joint_court',
    ].includes(scene) || Boolean(this.regionalContent(scene)?.safe);
  }

  // 空图的悬赏牌与探索宝箱动态补入；坐标只在首次进入时挑选，之后固定，避免昼夜刷新移位。
  ensureRegionalContent() {
    const scene = this.state.scene;
    const region = this.regionalContent(scene);
    if (!region) return;
    const points = this.state.counters.regionalContentPoints;
    if (!this.isRegionalSafeScene(scene)) {
      const chestId = `regional_${scene}_cache`;
      if (!this.chests.some((chest) => chest.id === chestId)) {
        let point = points[chestId];
        if (!point || this.map.isSolidTile(point.x, point.y)) {
          point = this.findRegionalPoint((x, y) => {
            const spawn = this.map.spawn || {};
            return dist(x, y, spawn.x || 20, spawn.y || 14) > 8;
          });
          if (point) points[chestId] = point;
        }
        if (point) {
          const tier = itemTierForRealm(this.mapTier());
          const chest = {
            id: chestId,
            x: point.x,
            y: point.y,
            loot: { lingshi: 80 + this.mapTier() * 8, [pillsOfTier(tier)[0] || 'huiqi_dan']: 2 },
          };
          this.chests.push({
            kind: 'chest', ...chest,
            px: chest.x * TILE + TILE / 2,
            py: chest.y * TILE + SPAWN_OFFSET_Y,
            opened: Boolean(this.state.chests[chestId]),
          });
        }
      }
    }
    const boardId = `regional_bounty_${scene}`;
    const boardOccupied = (x, y) => this.decor.some((entry) => Math.abs(entry.x - x) < 1.2 && Math.abs(entry.y - y) < 1.2)
      || this.npcs.some((npc) => Math.abs(npc.px / TILE - x) < 1.2 && Math.abs(npc.py / TILE - y) < 1.2);
    let board = points[boardId] || region.board;
    if (!board || this.map.isSolidTile(Math.floor(board.x), Math.floor(board.y)) || boardOccupied(board.x, board.y)) {
      const candidate = this.findRegionalPoint((x, y) => {
        const spawn = this.map.spawn || {};
        return dist(x + 0.5, y + 0.5, spawn.x || 20, spawn.y || 14) < 10 && !boardOccupied(x + 0.5, y + 0.5);
      });
      board = candidate ? { x: candidate.x + 0.5, y: candidate.y + 0.5 } : { x: this.map.spawn?.x ?? 20, y: (this.map.spawn?.y ?? 14) + 2 };
      points[boardId] = board;
    }
    if (!this.decor.some((entry) => entry.id === boardId || entry.interact?.regionalBounty)) {
      this.decor.push({
        id: boardId,
        type: 'sign',
        x: board.x,
        y: board.y,
        interact: { title: `${region.name}·本地悬赏`, regionalBounty: scene },
      });
    }
  }

  // 在可行走地块中按网格寻找位置；避开传送点、NPC、主线目标和已用位置。
  findRegionalPoint(extraFilter = null) {
    const blocked = new Set();
    for (const npc of this.npcs || []) blocked.add(`${Math.floor(npc.px / TILE)},${Math.floor(npc.py / TILE)}`);
    for (const portal of this.map?.portals || []) {
      for (let x = Math.floor(portal.x); x <= Math.ceil(portal.x + portal.w); x += 1) {
        for (let y = Math.floor(portal.y); y <= Math.ceil(portal.y + portal.h); y += 1) blocked.add(`${x},${y}`);
      }
    }
    const task = getMainlineTask(this.state.stage);
    if (task && task.scene === this.state.scene && Number.isFinite(task.x) && Number.isFinite(task.y)) {
      for (let x = task.x - 2; x <= task.x + 2; x += 1) {
        for (let y = task.y - 2; y <= task.y + 2; y += 1) blocked.add(`${x},${y}`);
      }
    }
    const used = new Set((this.monsters || []).map((monster) => `${Math.floor(monster.px / TILE)},${Math.floor(monster.py / TILE)}`));
    for (const entry of [...(this.decor || []), ...(this.chests || [])]) {
      used.add(`${Math.floor(entry.x)},${Math.floor(entry.y)}`);
    }
    const scene = this.state.scene;
    for (const [key, point] of Object.entries(this.state?.counters?.regionalContentPoints || {})) {
      const belongsToScene = key === `boss_${scene}`
        || key === `regional_${scene}_cache`
        || key === `regional_bounty_${scene}`
        || key.startsWith(`spawn_${scene}_`);
      if (belongsToScene && Number.isInteger(point?.x) && Number.isInteger(point?.y)) used.add(`${point.x},${point.y}`);
    }
    const candidates = [];
    const step = this.map.w >= 60 ? 4 : 3;
    for (let y = 5; y < this.map.h - 4; y += 2) {
      for (let x = 5 + ((y / 2) % 2) * step; x < this.map.w - 4; x += step) {
        const key = `${x},${y}`;
        if (blocked.has(key) || used.has(key)) continue;
        if (this.map.isSolidTile(x, y) || this.map.isBarrierBlocked?.(x, y, this)) continue;
        const px = x * TILE + 8;
        const py = y * TILE + SPAWN_OFFSET_Y;
        if (!this.canMonsterStand(px, py)) continue;
        if (extraFilter && !extraFilter(x, y)) continue;
        candidates.push({ x, y, score: Math.abs(x - this.map.w / 2) + Math.abs(y - this.map.h / 2) + Math.random() * 8 });
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    return candidates[Math.floor(Math.random() * Math.min(5, candidates.length))] || null;
  }

  // 昼夜交替/托管补刷时，动态遭遇不能随常规怪物列表一起重建，
  // 否则雷劫、主线BOSS、世界首领和守关部队会在提示出现后凭空消失。
  preservedEncounterMonsters({ combatOnly = false } = {}) {
    const activeEnemies = Array.isArray(this.activeEnemy) ? this.activeEnemy : [this.activeEnemy];
    const allActive = new Set(activeEnemies.filter(Boolean));
    for (const monster of this.monsters || []) {
      if (monster?.alive && monster.freeStats) allActive.add(monster);
    }
    // 同队且已经围到身边的队友一并保留；远处未接战的巡逻怪不随战斗残留。
    const activePoints = [...allActive].map((monster) => ({ x: monster.px || 0, y: monster.py || 0 }));
    const nearbyTeammate = (monster) => activePoints.some((point) => (
      Math.hypot((monster.px || 0) - point.x, (monster.py || 0) - point.y) <= TILE * 3.2
    ));
    return (this.monsters || []).filter((monster) => {
      if (!monster?.alive) return false;
      const special = monster.worldBoss
        || monster.regionalBoss
        || monster.tribulationRealm != null
        || monster.dabiMatch
        || monster.m25wave !== undefined
        || monster.zawave !== undefined;
      if (special) return true;
      if (allActive.has(monster)) return true;
      if (combatOnly && nearbyTeammate(monster)) return true;
      // 昼夜交替与托管补刷仍保留所有任务怪；主线阶段推进使用 combatOnly，
      // 只保留交战单位，未接战的旧任务巡逻怪随阶段正常刷新。
      return !combatOnly && monster.mainlineTask != null;
    });
  }

  spawnMonsters({ preserveEncounters = false, combatOnly = false } = {}) {
    const s = this.state;
    const preserved = preserveEncounters ? this.preservedEncounterMonsters({ combatOnly }) : [];
    // M25 守关进行中：不再常规刷怪，场上只保留守关进攻部队（避免敌军在烽火台附近凭空出现）
    if (s.scene === 'pass' && s.stage === 26 && s.flags.includes('m25_assault_started')) {
      this.monsters = preserved;
      return;
    }
    // 镇妖关守关进行中：同理不再常规刷怪
    if (s.scene === 'zhenyao' && s.flags.includes('za_assault_started')) {
      this.monsters = preserved;
      return;
    }
    const spawns = [...(MONSTER_SPAWNS[this.state.scene] || [])];
    const region = this.regionalContent(s.scene);
    const safeScene = this.isRegionalSafeScene(s.scene);
    if (region && !safeScene) {
      const existingTypes = new Set(spawns.map((spawn) => spawn.type));
      if (existingTypes.size < 3) {
        const points = s.counters.regionalContentPoints || {};
        const groupId = `regional_hunt_${s.scene}`;
        for (let index = 0; index < (region.count || 6); index += 1) {
          const pointKey = `spawn_${s.scene}_${index}`;
          let point = points[pointKey];
          if (!point || this.map.isSolidTile(point.x, point.y)) {
            point = this.findRegionalPoint();
            if (point) points[pointKey] = point;
          }
          if (!point) continue;
          const type = region.types[index % region.types.length];
          spawns.push({
            type, x: point.x, y: point.y, wander: 2.2,
            groupId: index % 3 === 0 ? groupId : '',
            scale: 0.9 + Math.min(0.35, (region.count || 6) * 0.02),
            regional: true,
          });
        }
        if (region.boss && !preserved.some((monster) => monster.regionalBoss === s.scene)) {
          const bossKey = `boss_${s.scene}`;
          let point = points[bossKey];
          if (!point || this.map.isSolidTile(point.x, point.y)) {
            point = this.findRegionalPoint();
            if (point) points[bossKey] = point;
          }
          if (point) {
            spawns.push({
              type: region.boss.type, x: point.x, y: point.y, wander: 0.8,
              boss: true, scale: region.boss.scale || 1.8,
              name: region.boss.name, regional: true, regionalBoss: s.scene,
            });
          }
        }
      }
    }
    const task = getMainlineTask(s.stage);
    const themeTypes = s.stage >= 25 && task?.members.length
      ? task.members.filter((type) => !MONSTERS[type]?.boss)
      : [];
    for (const [index, encounter] of (this.map.encounters || []).entries()) {
      if (this.state.scene === 'innertomb' || !Number.isInteger(encounter.x) || !Number.isInteger(encounter.y)) continue;
      const types = themeTypes.length
        ? themeTypes
        : ['jianling', 'youyao', 'shanxiao', 'youhun_denglong'];
      spawns.push({
        type: types[index % types.length],
        x: encounter.x,
        y: encounter.y,
        wander: 1.6,
        groupId: s.stage >= 25 ? `${this.state.scene}_ambient_${Math.floor(index / 2)}` : undefined,
        scale: s.stage >= 25 ? 0.55 + (task?.tier || 1) * 0.12 : 1,
      });
    }
    if (!preserved.some((monster) => monster.mainlineTask === task?.id) && task?.scene === s.scene && task.members.length) {
      const patrolTypes = task.members.filter((type) => !MONSTERS[type]?.boss);
      const scale = 0.55 + task.tier * 0.12;
      const groupId = `mainline_patrol_${s.stage}`;
      for (let i = 0; i < 2; i += 1) {
        spawns.push({
          type: patrolTypes[i % patrolTypes.length] || task.members[0],
          x: clamp(task.x + (i ? 2 : -2), 2, this.map.w - 3),
          y: clamp(task.y + 2, 2, this.map.h - 3),
          wander: 1.4,
          groupId,
          scale,
        });
      }
    }
    const night = isNight(s.minutes);
    // 后期野外场景出现的精英强敌，随主线推进逐步升级（安全区不出现）
    if (s.stage >= 41 && !safeScene) {
      const eliteType = s.stage >= 84 ? 'dadi_jianying' : s.stage >= 69 ? 'zhundi_jianxiu' : s.stage >= 54 ? 'huanggu_wuhun' : 'jianmo';
      spawns.push({
        type: eliteType,
        x: clamp(Math.floor(this.map.w / 2) + 3, 2, Math.max(2, this.map.w - 3)),
        y: clamp(Math.floor(this.map.h / 2), 2, Math.max(2, this.map.h - 3)),
        wander: 2.6,
        scale: 0.55 + Math.min(9, task?.tier || 5) * 0.12,
      });
    }
    if (s.scene === 'sect' && s.stage === 4) {
      spawns.push({ type: 'jiankui', x: 28, y: 17, wander: 1.2, quest: true });
    }
    if (s.scene === 'sect' && s.stage === 6 && night) {
      const remain = Math.max(0, 3 - (s.counters.youyaoKills || 0));
      const spots = [
        [11, 24],
        [14, 26],
        [18, 24],
      ];
      for (let i = 0; i < remain; i += 1) {
        spawns.push({ type: 'youyao', x: spots[i][0], y: spots[i][1], wander: 1.6, quest: true });
      }
    }
    if (s.scene === 'sect' && s.stage === 19 && night && !s.flags.includes('hunshi_repelled')) {
      spawns.push({ type: 'hunshi', x: 36, y: 37, wander: 1.4, quest: true });
    }
    if (s.scene === 'tomb' && s.stage === 11) {
      spawns.push(
        { type: 'jianling', x: 8, y: 10, wander: 1.8, quest: true },
        { type: 'jianling', x: 20, y: 12, wander: 1.8, quest: true },
      );
    }
    if (s.scene === 'midtomb' && s.stage === 13) {
      const remain = Math.max(0, 3 - (s.counters.midtombJianlingKills || 0));
      const spots = [
        [6, 8],
        [12, 10],
        [17, 8],
      ];
      for (let i = 0; i < remain; i += 1) {
        spawns.push({ type: 'jianling', x: spots[i][0], y: spots[i][1], wander: 1.8, quest: true });
      }
    }
    if (s.scene === 'midtomb' && s.stage === 14 && !s.flags.includes('soul_lamp_found')) {
      spawns.push({ type: 'youhun_denglong', x: 8, y: 6, wander: 1.5 });
      spawns.push({ type: 'youhun_denglong', x: 16, y: 6, wander: 1.5 });
    }
    if (s.scene === 'innertomb' && s.stage >= 15 && !s.flags.includes('boss_defeated')) {
      spawns.push({ type: 'jianpo', x: 13, y: 5, wander: 0, boss: true });
    }
    const occupiedSpawnPoints = new Set(preserved.map((monster) => monster.spawnKey).filter(Boolean));
    const availableSpawns = spawns.filter((spawn) => !occupiedSpawnPoints.has(`${spawn.x},${spawn.y}`));
    const regularMonsters = availableSpawns.map((spawn, index) => ({
      kind: 'monster',
      id: `${this.state.scene}_${spawn.type}_${index}_${Math.random().toString(36).slice(2, 6)}`,
      type: spawn.type,
      px: spawn.x * TILE + TILE / 2,
      py: spawn.y * TILE + SPAWN_OFFSET_Y,
      spawnKey: `${spawn.x},${spawn.y}`,
      homeX: spawn.x * TILE + TILE / 2,
      homeY: spawn.y * TILE + SPAWN_OFFSET_Y,
      wander: spawn.wander ?? 2.5,
      boss: Boolean(spawn.boss),
      quest: Boolean(spawn.quest),
      groupId: spawn.groupId || '',
      scale: spawn.scale || 1,
      tierOverride: Number.isInteger(spawn.tierOverride) ? spawn.tierOverride : null,
      beastKing: Boolean(spawn.beastKing),
      name: spawn.name || '',
      regional: Boolean(spawn.regional),
      regionalBoss: spawn.regionalBoss || '',
      targetX: spawn.x * TILE + TILE / 2,
      targetY: spawn.y * TILE + SPAWN_OFFSET_Y,
      wait: Math.random() * 1.5,
      dir: 'down',
      seed: Math.random() * 10,
      alive: true,
    }));
    this.monsters = [...regularMonsters, ...preserved];
    // 世界首领：固定盘踞一处，死亡 5 分钟后按现实时间刷新
    const respawnAt = s.counters?.bossRespawnAt || {};
    for (const [type, spawn] of Object.entries(BOSS_SPAWNS)) {
      if (spawn.scene !== s.scene) continue;
      if (Number(respawnAt[type]) > Date.now()) continue;
      if (this.monsters.some((m) => m.type === type && m.alive)) continue;
      const def = MONSTERS[type];
      if (!def) continue;
      this.monsters.push({
        kind: 'monster',
        id: `worldboss_${type}`,
        type,
        worldBoss: true,
        px: spawn.x * TILE + TILE / 2,
        py: spawn.y * TILE + SPAWN_OFFSET_Y,
        homeX: spawn.x * TILE + TILE / 2,
        homeY: spawn.y * TILE + SPAWN_OFFSET_Y,
        wander: 0,
        boss: true,
        quest: false,
        groupId: '',
        scale: 1,
        targetX: spawn.x * TILE + TILE / 2,
        targetY: spawn.y * TILE + SPAWN_OFFSET_Y,
        wait: 99,
        dir: 'down',
        seed: 1,
        alive: true,
      });
    }
  }

  ensureTrialPuppet() {
    if (this.state.scene !== 'sect' || this.state.stage !== 4) return;
    if (this.monsters.some((monster) => monster.type === 'jiankui' && monster.alive)) return;
    this.monsters.push({
      kind: 'monster',
      id: `sect_jiankui_${Date.now()}`,
      type: 'jiankui',
      px: 28 * TILE + 8,
      py: 17 * TILE + SPAWN_OFFSET_Y,
      homeX: 28 * TILE + 8,
      homeY: 17 * TILE + SPAWN_OFFSET_Y,
      wander: 1.2,
      boss: false,
      quest: true,
      targetX: 28 * TILE + 8,
      targetY: 17 * TILE + SPAWN_OFFSET_Y,
      wait: 0.5,
      dir: 'down',
      seed: Math.random() * 10,
      alive: true,
    });
  }

  shouldSpawnKite() {
    return (
      this.state.scene === 'valley' &&
      this.state.side.abao === 1 &&
      !this.state.flags.includes('kite_found') &&
      this.itemCount('zhiyuan') <= 0
    );
  }

  // ---------------- 同伴队伍 ----------------
  isCompanionActive(id) {
    return Boolean(this.state?.party?.active?.includes(id));
  }

  hasCompanion(id) {
    return Boolean(this.state?.party?.members?.includes(id));
  }

  joinCompanion(id) {
    if (!COMPANIONS[id] || !this.state) return false;
    this.state.party.levels = this.state.party.levels || {};
    this.state.party.exp = this.state.party.exp || {};
    if (!Number.isInteger(this.state.party.levels[id])) this.state.party.levels[id] = clamp(this.state.realm || 0, 0, REALMS.length - 1);
    if (!this.state.party.members.includes(id)) {
      this.state.party.members.push(id);
      this.notify(`${COMPANIONS[id].name} 加入了队伍（${COMPANIONS[id].role}）`, 'quest');
    }
    if (this.state.party.active.length < 2 && !this.state.party.active.includes(id)) {
      this.state.party.active.push(id);
      this.notify(`${COMPANIONS[id].name} 上阵同行`, 'quest');
    }
    this.syncFollowers();
    this.syncNpcVisibility();
    this.save();
    return true;
  }

  setCompanionActive(id, on) {
    if (!COMPANIONS[id] || !this.hasCompanion(id)) return;
    const active = this.state.party.active;
    if (on) {
      if (!active.includes(id) && active.length >= 2) {
        this.notify('战斗队最多三人，请先让一名同伴休息。', 'error');
        return;
      }
      if (!active.includes(id)) active.push(id);
    } else {
      const idx = active.indexOf(id);
      if (idx >= 0) active.splice(idx, 1);
    }
    this.syncFollowers();
    this.syncNpcVisibility();
    this.save();
  }

  // 同伴自身境界：独立升级，未初始化时沿用玩家境界
  companionLevel(id) {
    const level = this.state?.party?.levels?.[id];
    return clamp(Number.isInteger(level) ? level : (this.state?.realm || 0), 0, REALMS.length - 1);
  }

  // 同伴战斗属性：按自身境界成长，技能随境界解锁（每人四式）
  companionStats(id) {
    const def = COMPANIONS[id];
    const level = this.companionLevel(id);
    const base = REALMS[0];
    const cur = REALMS[Math.min(REALMS.length - 1, level)];
    const hpFactor = cur.hp / base.hp;
    const atkFactor = cur.atk / base.atk;
    const bond = this.state.flags.includes(`bond_${id}`);
    const bondDef = bond ? def.bond || {} : {};
    const hpBonus = bond ? (bondDef.selfHp || 1.15) : 1;
    const atkBonus = bond ? (bondDef.selfAtk || 1.15) : 1;
    const qiBonus = bond ? (bondDef.selfQi || 1.15) : 1;
    const allSkills = Array.isArray(def.skills) && def.skills.length ? def.skills : [def.skill];
    const unlocked = allSkills.filter((entry) => level >= (entry.realm || 0));
    const skills = unlocked.length ? unlocked : [allSkills[0]];
    return {
      id,
      name: def.name,
      sprite: def.sprite,
      role: def.role,
      level,
      maxHp: Math.round(def.hp * hpFactor * hpBonus),
      atk: Math.round(def.atk * atkFactor * atkBonus),
      def: Math.round(def.def * atkFactor),
      maxQi: Math.max(40, Math.round(cur.qi * 0.6 * qiBonus)),
      healRatio: bond ? (bondDef.healRatio || 0.2) : 0.16,
      healBoost: bond ? (bondDef.healBoost || 1) : 1,
      supportBoost: bond ? (bondDef.supportBoost || 1) : 1,
      skill: skills[0],
      skills,
      bond,
    };
  }

  // 同伴战斗历练：获得少于玩家的修为，自动升级（不做破境判定）。
  // 玩家大境圆满待渡期间，同伴历练一同暂停；渡劫后恢复。
  addCompanionExp(id, amount) {
    if (!COMPANIONS[id] || !amount) return 0;
    if (this.expGate(this.state)) return 0;
    const party = this.state.party;
    party.levels = party.levels || {};
    party.exp = party.exp || {};
    let level = this.companionLevel(id);
    let exp = (party.exp[id] || 0) + amount;
    let leveled = false;
    while (level < REALMS.length - 1) {
      const need = REALMS[level].need || 0;
      if (need <= 0 || exp < need) break;
      exp -= need;
      level += 1;
      leveled = true;
    }
    party.levels[id] = level;
    party.exp[id] = level >= REALMS.length - 1 ? 0 : exp;
    if (leveled) {
      this.audio?.levelup?.();
      this.notify(`${COMPANIONS[id].name} 修为精进，踏入 ${REALMS[level]?.name || ''}`, 'level');
      this.ui?.updateHUD(this);
    }
    return amount;
  }

  // ---------------- 道侣好感度 ----------------
  // 好感度 0~100：与上阵同伴并肩杀敌提升；满百方可结为道侣，道侣数量不限。
  static AFFECTION_LABELS = [
    [0, '陌路'],
    [15, '相识'],
    [35, '投缘'],
    [55, '情笃'],
    [75, '心许'],
    [95, '倾心'],
  ];

  affectionOf(id) {
    const value = this.state?.party?.affection?.[id];
    return clamp(Number.isFinite(value) ? Math.round(value) : 0, 0, 100);
  }

  affectionLabel(value) {
    const n = clamp(Math.round(value), 0, 100);
    let label = '陌路';
    for (const [min, name] of Game.AFFECTION_LABELS) {
      if (n >= min) label = name;
    }
    return label;
  }

  addAffection(id, amount) {
    if (!COMPANIONS[id] || !this.state || !amount) return this.affectionOf(id);
    const party = this.state.party;
    party.affection = party.affection || {};
    const before = this.affectionOf(id);
    const after = clamp(before + Math.round(amount), 0, 100);
    if (after === before) return after;
    party.affection[id] = after;
    // 好感度静默增长：不再弹提示，玩家可在队伍面板查看
    return after;
  }

  // 是否已结为道侣（一人一缘，可多人结缘，数量不限）
  hasBond(id) {
    return Boolean(this.state?.flags?.includes(`bond_${id}`));
  }

  // 道侣加成（仅对「上阵且已结缘」的同伴生效，多种加成可叠加）：
  // playerAtk/playerQi/playerHp/playerCrit 为玩家侧增益；regenPct 为战斗中回血比例。
  bondPerks() {
    const perks = {
      playerAtk: 0,
      playerDef: 0,
      playerQi: 0,
      playerHp: 0,
      playerCrit: 0,
      playerLifesteal: 0,
      regenPct: 0,
      regenSource: null,
      supportBoost: 1,
    };
    if (!this.state) return perks;
    const active = this.state.party?.active || [];
    for (const id of active) {
      if (!this.hasBond(id)) continue;
      const bond = COMPANIONS[id]?.bond;
      if (!bond) continue;
      perks.playerAtk += bond.playerAtk || 0;
      perks.playerDef += bond.playerDef || 0;
      perks.playerQi += bond.playerQi || 0;
      perks.playerHp += bond.playerHp || 0;
      perks.playerCrit += bond.playerCrit || 0;
      perks.playerLifesteal += bond.playerLifesteal || 0;
      perks.supportBoost = Math.max(perks.supportBoost, bond.supportBoost || 1);
      if (bond.playerRegenPct && !perks.regenSource) {
        perks.regenPct = bond.playerRegenPct;
        perks.regenSource = id;
      }
    }
    return perks;
  }

  companionFormationTarget(index) {
    const dirV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
    const [dx, dy] = dirV[this.player.dir] || [0, 1];
    const sideSign = index % 2 === 0 ? -1 : 1;
    const row = Math.floor(index / 2);
    const back = 27 + row * 23;
    const side = (index < 2 ? 16 : 19) * sideSign;
    return {
      x: this.player.px - dx * back - dy * side,
      y: this.player.py - dy * back + dx * side,
    };
  }

  companionStandPoint(index) {
    const primary = this.companionFormationTarget(index);
    const dirV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
    const [dx, dy] = dirV[this.player.dir] || [0, 1];
    const sideSign = index % 2 === 0 ? -1 : 1;
    const candidates = [primary];
    // 狭窄地形：先收窄左右站位，再沿身后排成小队，避免卡进墙里。
    for (const [back, side] of [[27, 0], [40, sideSign * 20], [43, 0], [56, -sideSign * 18]]) {
      candidates.push({
        x: this.player.px - dx * back - dy * side,
        y: this.player.py - dy * back + dx * side,
      });
    }
    return candidates.find((point) => this.canMonsterStand(point.x, point.y)) || primary;
  }

  separateCompanion(follower, index) {
    const blockers = [this.player, ...this.followers.slice(0, index)];
    for (const blocker of blockers) {
      if (!blocker || blocker === follower) continue;
      const minDistance = blocker === this.player ? 23 : 25;
      let dx = follower.px - blocker.px;
      let dy = follower.py - blocker.py;
      const overlapDistance = Math.hypot(dx, dy);
      let distance = overlapDistance;
      if (distance >= minDistance) continue;
      if (distance < 0.001) {
        const angle = index * Math.PI * 0.8 + (follower.id?.length || 3);
        dx = Math.cos(angle);
        dy = Math.sin(angle);
        distance = 1;
      }
      const push = minDistance - overlapDistance + 0.15;
      const ux = dx / distance;
      const uy = dy / distance;
      const nx = follower.px + ux * push;
      const ny = follower.py + uy * push;
      if (this.canMonsterStand(nx, ny)) {
        follower.px = nx;
        follower.py = ny;
      } else if (this.canMonsterStand(nx, follower.py)) {
        follower.px = nx;
      } else if (this.canMonsterStand(follower.px, ny)) {
        follower.py = ny;
      }
    }
  }

  syncFollowers() {
    if (!this.state || !this.player) return;
    const active = this.state.party.active || [];
    const prev = new Map((this.followers || []).map((f) => [f.id, f]));
    this.followers = active.map((id, index) => {
      const def = COMPANIONS[id];
      const old = prev.get(id);
      const spawn = this.companionStandPoint(index);
      return {
        id,
        def,
        px: old ? old.px : spawn.x,
        py: old ? old.py : spawn.y,
        dir: old ? old.dir : 'down',
        healCd: old?.healCd || 0,
        skillCd: old?.skillCd || 0,
      };
    });
    this.followers.forEach((follower, index) => this.separateCompanion(follower, index));
  }

  updateFollowers(dt) {
    if (!this.followers?.length) return;
    this.followers.forEach((f, index) => {
      // 自由战斗：有目标的同伴主动上前接敌，不再跟随队形
      const engaged = this.state?.combatMode === 'action' && f.targetId
        ? (this.monsters || []).find((monster) => monster.alive && monster.id === f.targetId)
        : null;
      if (engaged) {
        const ex = engaged.px - f.px;
        const ey = engaged.py - f.py;
        const ed = Math.hypot(ex, ey) || 1;
        f.dir = Math.abs(ex) > Math.abs(ey) ? (ex > 0 ? 'right' : 'left') : ey > 0 ? 'down' : 'up';
        if (ed > 40) {
          const nx = f.px + (ex / ed) * 100 * dt;
          const ny = f.py + (ey / ed) * 100 * dt;
          if (this.canMonsterStand(nx, f.py)) f.px = nx;
          if (this.canMonsterStand(f.px, ny)) f.py = ny;
        }
        this.separateCompanion(f, index);
        return;
      }
      // 目标点：玩家身后左右错开，而非所有人叠在同一条直线上。
      const target = this.companionFormationTarget(index);
      const tx = target.x;
      const ty = target.y;
      const dist = Math.hypot(tx - f.px, ty - f.py);
      if (dist > 150) {
        // 掉队太远（被障碍卡住等）：瞬移归队，避免长时间脱节
        const rally = this.companionStandPoint(index);
        f.px = rally.x;
        f.py = rally.y;
        f.dir = this.player.dir;
        this.separateCompanion(f, index);
        return;
      }
      if (dist > 3) {
        const travel = Math.min(92 * dt, dist);
        const nx = f.px + ((tx - f.px) / dist) * travel;
        const ny = f.py + ((ty - f.py) / dist) * travel;
        if (this.canMonsterStand(nx, f.py)) f.px = nx;
        if (this.canMonsterStand(f.px, ny)) f.py = ny;
        if (Math.abs(tx - f.px) > Math.abs(ty - f.py)) {
          f.dir = tx > f.px ? 'right' : 'left';
        } else {
          f.dir = ty > f.py ? 'down' : 'up';
        }
      } else {
        f.dir = this.player.dir;
      }
      this.separateCompanion(f, index);
    });
  }

  drawCompanion(ctx, cam, f) {
    this.drawShadow(ctx, f.px, f.py, 6);
    const sprite = getCharacterSprite(f.def.sprite, f.dir, 0);
    ctx.drawImage(sprite, Math.round(f.px - 8 - cam.x), Math.round(f.py - 20 - cam.y));
    // 道侣标记
    if (this.state.flags.includes(`bond_${f.id}`)) {
      ctx.fillStyle = '#f0a8b8';
      ctx.fillRect(Math.round(f.px - cam.x) - 1, Math.round(f.py - 26 - cam.y), 2, 2);
    }
  }

  // ---------------- 主循环 ----------------
  loop(timestamp) {
    requestAnimationFrame((ts) => this.loop(ts));
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastTime) / 1000));
    this.lastTime = timestamp;
    this.updateVisual(dt);
    if (!this.paused) this.update(dt);
    // 对话/面板暂停时托管仍需运行，才能自动点选剧情选项
    else if (this.state?.autoPlay && this.dialogue?.isOpen) this.updateAutoPlay(dt);
    this.render();
  }

  update(dt) {
    if (!this.state || this.state.gameCleared) return;
    this.state.playTime += dt;
    this.tickTime(dt);
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    this.encounterCooldown = Math.max(0, this.encounterCooldown - dt);
    this.barrierCooldown = Math.max(0, this.barrierCooldown - dt);
    this.meditateCooldown = Math.max(0, this.meditateCooldown - dt);
    this.updatePlayer(dt);
    this.tryAutoBreakthrough(dt);
    this.updateAutoPlay(dt);
    this.updateFollowers(dt);
    this.updateCeremonyGuests(dt);
    this.updateNpcs(dt);
    this.updateMonsters(dt);
    this.updateAutoBasicAttack();
    this.updateCompanionCombat(dt);
    this.updateInteractable();
    this.checkPortals();
    this.updateCamera(dt);
    this.updateHud(dt);
    this.saveTimer += dt;
    if (this.saveTimer > 20) {
      this.saveTimer = 0;
      this.save();
    }
  }

  updateVisual(dt) {
    this.updateAmbient(dt);
    this.updateFx(dt);
    if (this.ui && this.running) this.ui.tickMobileVisibility();
  }

  tickTime(dt) {
    const before = this.state.minutes;
    this.state.minutes += dt * 1.2;
    // 阵法时效按游戏时间推进，到期自动散去
    const expiredFormations = this.progression?.expireFormations?.() || [];
    if (expiredFormations.length) {
      this.notify(`阵法时效已到：${[...new Set(expiredFormations)].join('、')}已散去。`, 'quest');
      this.save();
    }
    if (this.state.minutes >= 1440) {
      const days = Math.floor(this.state.minutes / 1440);
      this.state.minutes -= days * 1440;
      this.state.day += days;
      this.state.aiGreetings = {};
      this.notify(`第${this.state.day}日，天光初开。`, 'quest');
    }
    const night = isNight(this.state.minutes);
    const nextPhase = night ? 'night' : isDusk(this.state.minutes) ? 'dusk' : isDawn(this.state.minutes) ? 'dawn' : 'day';
    if (nextPhase !== this.phase) {
      const prev = this.phase;
      this.phase = nextPhase;
      if (nextPhase === 'night' && prev !== 'night') {
        this.notify('夜幕降临，山中剑鸣隐隐。', 'quest');
        this.syncNpcVisibility();
        this.spawnMonsters({ preserveEncounters: true });
      } else if (nextPhase === 'day' && prev === 'night') {
        this.notify('天光破晓，新的一日。', 'quest');
        this.syncNpcVisibility();
        this.spawnMonsters({ preserveEncounters: true });
      }
    }
    if (before !== this.state.minutes && Math.abs(before - this.state.minutes) > 1) {
      // 时间跨越时同步 NPC（如玄尘子只在夜里出现）
      this.syncNpcVisibility();
    }
  }

  updatePlayer(dt) {
    let dx = 0;
    let dy = 0;
    if (this.keys.has('left') || this.keys.has('a')) dx -= 1;
    if (this.keys.has('right') || this.keys.has('d')) dx += 1;
    if (this.keys.has('up') || this.keys.has('w')) dy -= 1;
    if (this.keys.has('down') || this.keys.has('s')) dy += 1;
    if (dx !== 0 && dy !== 0) {
      const len = Math.SQRT2;
      dx /= len;
      dy /= len;
    }
    this.player.moving = dx !== 0 || dy !== 0;
    if (!this.player.moving) {
      this.player.walkT = 0;
      this.player.frame = 0;
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) this.player.dir = dx > 0 ? 'right' : 'left';
    else this.player.dir = dy > 0 ? 'down' : 'up';
    this.state.facing = this.player.dir;
    this.player.walkT += dt;
    this.player.frame = Math.floor(this.player.walkT * 6) % 2;

    const step = SPEED * dt;
    const nextX = this.player.px + dx * step;
    if (this.canStand(nextX, this.player.py)) {
      this.player.px = nextX;
    } else if (this.blockedMessage && this.barrierCooldown <= 0) {
      this.notify(this.blockedMessage, 'error');
      this.barrierCooldown = 2;
    }
    const nextY = this.player.py + dy * step;
    if (this.canStand(this.player.px, nextY)) {
      this.player.py = nextY;
    } else if (this.blockedMessage && this.barrierCooldown <= 0) {
      this.notify(this.blockedMessage, 'error');
      this.barrierCooldown = 2;
    }
    this.blockedMessage = '';
    this.state.x = (this.player.px - TILE / 2) / TILE;
    this.state.y = (this.player.py - SPAWN_OFFSET_Y) / TILE;
  }

  canStand(px, py) {
    this.blockedMessage = '';
    const points = [
      [px - 4, py - 6],
      [px + 4, py - 6],
      [px - 4, py + 1],
      [px + 4, py + 1],
    ];
    for (const [x, y] of points) {
      if (x < 0 || y < 0 || x >= this.map.pixelW || y >= this.map.pixelH) return false;
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (this.map.isSolidTile(tx, ty)) return false;
      const barrier = this.map.isBarrierBlocked(tx, ty, this);
      if (barrier) {
        this.blockedMessage = barrier.msg || '前路不通。';
        return false;
      }
    }
    for (const npc of this.npcs) {
      if (dist(px, py, npc.px, npc.py) < 10) return false;
    }
    return true;
  }

  canMonsterStand(px, py) {
    if (px < 8 || py < 8 || px >= this.map.pixelW - 8 || py >= this.map.pixelH - 8) return false;
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    if (this.map.isSolidTile(tx, ty)) return false;
    if (this.map.isBarrierBlocked(tx, ty, this)) return false;
    return true;
  }

  // 自由战斗：出战同伴自动对附近妖物施放技能
  updateCompanionCombat(dt) {
    if (this.state.combatMode !== 'action' || !this.followers?.length) return;
    for (const follower of this.followers) {
      follower.skillCd = Math.max(0, (follower.skillCd || 0) - dt);
      follower.healCd = Math.max(0, (follower.healCd || 0) - dt);
      follower.atkCd = Math.max(0, (follower.atkCd || 0) - dt);
      const stats = this.companionStats(follower.id);
      const skills = stats?.skills?.length ? stats.skills : (stats?.skill ? [stats.skill] : []);
      if (!skills.length) continue;
      // 同伴灵力：施法消耗，脱战缓慢回复、战斗中回得更慢
      if (follower.qi === undefined) follower.qi = stats.maxQi;
      const engaged = this.monsters.some((monster) => monster.alive);
      follower.qi = Math.min(stats.maxQi, follower.qi + stats.maxQi * (engaged ? 0.02 : 0.08) * dt);
      // 治疗型技能优先：气血低于七成时施放
      const healSkill = skills.find((entry) => entry.kind === 'heal');
      if (healSkill && follower.healCd <= 0 && this.state.hp < this.maxHp * 0.7) {
        follower.targetId = null;
        const cost = Math.ceil(stats.maxQi * 0.28);
        if (follower.qi < cost) continue;
        const heal = Math.max(1, Math.round(this.maxHp * stats.healRatio));
        follower.qi -= cost;
        this.state.hp = Math.min(this.maxHp, this.state.hp + heal);
        this.castSkillFx(healSkill, 40, follower);
        this.textFx(this.player.px, this.player.py - 6, `+${heal}`, '#a8f0a0');
        this.audio?.heal?.();
        follower.healCd = healSkill.cooldown || 8;
        this.ui?.updateHUD(this);
        continue;
      }
      // 攻击型技能：四式之间轮流施放
      const offensive = skills.filter((entry) => entry.kind !== 'heal');
      if (!offensive.length) continue;
      let target = null;
      let best = 150;
      for (const monster of this.monsters) {
        if (!monster.alive) continue;
        const d = dist(monster.px, monster.py, this.player.px, this.player.py);
        if (d < best) {
          best = d;
          target = monster;
        }
      }
      // 记录目标：同伴会主动脱离队形上前接敌，不需要玩家指挥
      follower.targetId = target ? target.id : null;
      if (!target) continue;
      const reach = dist(follower.px, follower.py, target.px, target.py);
      // 功法就绪且灵力足够时优先施放攻击功法
      const castCost = Math.ceil(stats.maxQi * 0.22);
      if (follower.skillCd <= 0 && reach <= 72 && follower.qi >= castCost) {
        const skill = offensive[(follower.skillIndex || 0) % offensive.length];
        follower.skillIndex = ((follower.skillIndex || 0) + 1) % offensive.length;
        const dx = target.px - follower.px;
        const dy = target.py - follower.py;
        follower.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        follower.qi -= castCost;
        this.companionFreeCast(follower, stats, target, skill);
        follower.skillCd = Math.round((3 + (skill.power || 1) * 0.5) * 10) / 10;
        continue;
      }
      // 功法间隙：主动基础攻击（近身挥剑、远程御气）
      if (follower.atkCd > 0) continue;
      const strikeRange = this.skillFxKind(stats.skill) === 'sword' ? 44 : 96;
      if (reach > strikeRange) continue;
      this.companionFreeStrike(follower, stats, target);
      follower.atkCd = 1.1;
    }
  }

  // 同伴基础攻击：功法冷却间隙的普攻，伤害低于功法
  companionFreeStrike(follower, stats, target) {
    const melee = this.skillFxKind(stats.skill) === 'sword';
    const dx = target.px - follower.px;
    const dy = target.py - follower.py;
    follower.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (melee) this.waveFx(follower.px, follower.py - 8, follower.dir, '#e6ecf5');
    else this.boltFx(follower.px, follower.py - 12, target.px, target.py - 10, '#b9d9e8');
    this.engageFreeCombat(target);
    const defense = target.freeStats?.def || 0;
    const crit = Math.random() < 0.1;
    let damage = stats.atk - defense * 0.7;
    damage = Math.max(1, Math.round(damage * randRange(0.9, 1.1)));
    if (crit) damage = Math.round(damage * 1.5);
    if (this.state.testMode) damage = target.mapHp;
    target.mapHp -= damage;
    this.burst(target.px, target.py - 12, crit ? '#ffd27a' : '#cfe0ef', crit ? 6 : 3);
    this.textFx(target.px, target.py + 2, `-${damage}`, crit ? '#ffd27a' : '#e8f1fa');
    this.audio?.[crit ? 'crit' : 'hit']?.();
    if (target.mapHp > 0) return;
    this.resolveFreeKills([target]);
    this.notify(`${stats.name}击倒了${MONSTERS[target.type]?.name || '妖物'}。`, 'info');
  }

  companionFreeCast(follower, stats, target, castSkill = null) {
    const skill = castSkill || stats.skill;
    const kind = this.skillFxKind(skill);
    const color = this.skillColor(skill);
    this.castSkillFx(skill, 42, follower);
    if (kind === 'sword') this.waveFx(follower.px, follower.py - 8, follower.dir, '#eef2ff');
    else this.boltFx(follower.px, follower.py - 12, target.px, target.py - 10, color);
    this.engageFreeCombat(target);
    const defense = target.freeStats?.def || 0;
    const crit = Math.random() < 0.1;
    let damage = stats.atk * (skill.power || 1) * 1.15 - defense * 0.7;
    damage = Math.max(1, Math.round(damage * randRange(0.9, 1.1)));
    if (crit) damage = Math.round(damage * 1.6);
    if (this.state.testMode) damage = target.mapHp;
    target.mapHp -= damage;
    this.burst(target.px, target.py - 12, crit ? '#ffd27a' : color, crit ? 7 : 4);
    this.textFx(target.px, target.py + 2, `-${damage}`, crit ? '#ffd27a' : '#d8e8ff');
    this.audio?.[crit ? 'crit' : 'hit']?.();
    if (target.mapHp > 0) return;
    this.resolveFreeKills([target]);
    this.notify(`${stats.name}的${skill.name}击倒了${MONSTERS[target.type]?.name || '妖物'}。`, 'info');
  }

  updateNpcs(dt) {
    const busy = this.dialogue?.isOpen || this.combat?.isOpen;
    for (const npc of this.npcs) {
      const d = dist(this.player.px, this.player.py, npc.px, npc.py);
      // 主动来找玩家的 NPC（如想闯荡江湖的公主）：靠近时自己走过来并开口
      if (npc.def.approach && !busy && !this.ui?.panelOpen && !this.state.autoPlay && (this.state.side.princess || 0) === 0 && !npc.approachDone) {
        if (d <= 26) {
          npc.approachDone = true;
          npc.moving = false;
          this.dialogue?.openNpc(npc.def);
          continue;
        }
        if (d < 170) {
          this.approachNpc(npc, dt);
          continue;
        }
      }
      if (d < 64) {
        const dx = this.player.px - npc.px;
        const dy = this.player.py - npc.py;
        if (Math.abs(dx) > Math.abs(dy)) npc.dir = dx > 0 ? 'right' : 'left';
        else npc.dir = dy > 0 ? 'down' : 'up';
        npc.moving = false;
        continue;
      }
      // 自由行走的师兄弟：在出生点附近缓慢踱步
      const radius = Number(npc.def.wander) || 0;
      if (!radius || busy) {
        npc.moving = false;
        continue;
      }
      this.wanderNpc(npc, dt, radius);
    }
  }

  // 主动走向玩家（觐见式接近，不越过障碍）
  approachNpc(npc, dt) {
    const dx = this.player.px - npc.px;
    const dy = this.player.py - npc.py;
    const len = Math.hypot(dx, dy) || 1;
    const speed = 36;
    const nx = npc.px + (dx / len) * speed * dt;
    const ny = npc.py + (dy / len) * speed * dt;
    if (this.canMonsterStand(nx, npc.py)) npc.px = nx;
    if (this.canMonsterStand(npc.px, ny)) npc.py = ny;
    npc.moving = true;
    npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  wanderNpc(npc, dt, radius) {
    if (npc.homePx === undefined) {
      npc.homePx = npc.px;
      npc.homePy = npc.py;
    }
    npc.wanderT = (npc.wanderT || 0) - dt;
    if (npc.wanderT <= 0) {
      // 重新选一个落点并随机停一会儿
      npc.wanderT = 1.8 + Math.random() * 2.6;
      npc.wanderWait = Math.random() < 0.35 ? 0.8 + Math.random() * 1.4 : 0;
      const angle = Math.random() * Math.PI * 2;
      const r = TILE * radius * Math.sqrt(Math.random());
      npc.targetPx = npc.homePx + Math.cos(angle) * r;
      npc.targetPy = npc.homePy + Math.sin(angle) * r;
    }
    if (npc.wanderWait > 0) {
      npc.wanderWait -= dt;
      npc.moving = false;
      return;
    }
    const dx = (npc.targetPx ?? npc.px) - npc.px;
    const dy = (npc.targetPy ?? npc.py) - npc.py;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      npc.wanderT = Math.min(npc.wanderT, 0.4);
      npc.moving = false;
      return;
    }
    const speed = 22;
    const vx = (dx / len) * speed * dt;
    const vy = (dy / len) * speed * dt;
    const oldX = npc.px;
    const oldY = npc.py;
    const nx = npc.px + vx;
    const ny = npc.py + vy;
    if (this.canMonsterStand(nx, npc.py)) npc.px = nx;
    if (this.canMonsterStand(npc.px, ny)) npc.py = ny;
    npc.moving = Math.abs(npc.px - oldX) > 0.01 || Math.abs(npc.py - oldY) > 0.01;
    if (npc.moving) npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  refreshWorldBosses() {
    if (!this.state || !this.monsters) return;
    const now = Date.now();
    const respawnAt = this.state.counters?.bossRespawnAt || {};
    for (const [type, spawn] of Object.entries(BOSS_SPAWNS)) {
      if (spawn.scene !== this.state.scene) continue;
      if (Number(respawnAt[type]) > now) continue;
      if (this.monsters.some((monster) => monster.type === type && monster.alive)) continue;
      if (this.activeEnemy?.type === type) continue;
      const def = MONSTERS[type];
      if (!def) continue;
      this.monsters.push({
        kind: 'monster',
        id: `worldboss_${type}_${now}`,
        type,
        worldBoss: true,
        px: spawn.x * TILE + TILE / 2,
        py: spawn.y * TILE + SPAWN_OFFSET_Y,
        homeX: spawn.x * TILE + TILE / 2,
        homeY: spawn.y * TILE + SPAWN_OFFSET_Y,
        wander: 0,
        boss: true,
        quest: false,
        groupId: '',
        scale: 1,
        targetX: spawn.x * TILE + TILE / 2,
        targetY: spawn.y * TILE + SPAWN_OFFSET_Y,
        wait: 99,
        dir: 'down',
        seed: 1,
        alive: true,
      });
      this.notify(`世界首领「${def.name}」已在${MAP_LABELS[spawn.scene] || spawn.scene}重新现身。`, 'quest');
      this.save();
    }
  }

  updateMonsters(dt) {
    if (this.dialogue?.isOpen || this.combat?.isOpen) return;
    this.refreshWorldBosses();
    // 大比进行中切换为回合制：撤掉未分胜负的地图对手，本场可重新挑战
    if (this.state.combatMode !== 'action' && this.dabiFieldPending) this.abandonDabiField();
    // 沈墨自由切磋中切回回合制：撤掉地图上的沈墨，可重新对话进入回合切磋
    if (this.state.combatMode !== 'action') {
      const fieldSpar = (this.monsters || []).find((monster) => monster.type === 'shenmo' && monster.id?.startsWith('spar_') && monster.alive);
      if (fieldSpar) this.dismissFreeSpar(fieldSpar);
    }
    this.freeAttackCd = Math.max(0, (this.freeAttackCd || 0) - dt);
    this.freePillCd = Math.max(0, (this.freePillCd || 0) - dt);
    for (let i = 0; i < this.freeSkillCd.length; i += 1) {
      this.freeSkillCd[i] = Math.max(0, this.freeSkillCd[i] - dt);
    }
    this.updateFormation(dt);
    // M25 / 镇妖关守关：全场敌军向守关目标行军并攻击
    const m25AssaultActive = this.state.scene === 'pass' && this.state.stage === 26 && this.state.flags.includes('m25_assault_started');
    const zaAssaultActive = this.state.scene === 'zhenyao' && this.state.flags.includes('za_assault_started');
    const assaultActive = m25AssaultActive || zaAssaultActive;
    const beacon = zaAssaultActive ? Game.ZA_GATE : Game.M25_BEACON;
    const zones = (this.progression?.formationZones?.() || []).filter((zone) => zone.scene === this.state.scene);
    for (const monster of this.monsters) {
      if (!monster.alive) continue;
      const d = dist(this.player.px, this.player.py, monster.px, monster.py);
      // 沈墨切磋：血量降至约四分之一时主动收剑，按获胜结算，避免把切磋打成死斗
      if (monster.type === 'shenmo' && monster.id?.startsWith('spar_') && monster.mapMaxHp > 0 && monster.mapHp <= monster.mapMaxHp * 0.25) {
        this.finishFreeSpar(monster);
        return;
      }
      // 世界首领：不需要做任务也会一直守在巢穴。首次靠近（比追击圈更远）弹出登场对白；
      // 之后与普通敌人一样主动追击玩家并进入战斗。
      if (monster.worldBoss && !this.state.counters?.bossMet?.[monster.type]) {
        if (d < TILE * 6) {
          this.state.counters = this.state.counters || {};
          this.state.counters.bossMet = this.state.counters.bossMet || {};
          this.state.counters.bossMet[monster.type] = true;
          const def = MONSTERS[monster.type];
          const bossName = monster.name || def?.name || monster.type;
          this.ui.showNote(bossName, `${monster.intro || def?.intro || ''}\n\n${bossName}察觉到了你的气息——随时会扑上来，准备好再靠近！`);
          this.audio?.whoosh?.();
        }
      }
      const aggro = monster.quest ? 110 : 76;
      if (this.encounterCooldown <= 0 && d < aggro) {
        const dx = this.player.px - monster.px;
        const dy = this.player.py - monster.py;
        const len = Math.hypot(dx, dy) || 1;
        const speed = monster.quest ? 34 : 30;
        if (this.state.combatMode === 'action') {
          // 自由战斗（ARPG）：与玩家保持身位，避免贴脸重叠成一团
          const keep = 24;
          if (d > keep + 1) {
            // 只走到 keep 距离，不越过玩家
            const travel = Math.min(speed * dt, d - keep);
            const nx = monster.px + (dx / len) * travel;
            const ny = monster.py + (dy / len) * travel;
            if (this.canMonsterStand(nx, monster.py)) monster.px = nx;
            if (this.canMonsterStand(monster.px, ny)) monster.py = ny;
          }
          monster.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
          this.engageFreeCombat(monster);
          // 攻击距离略大于身位距离，站定后仍能出手（贴身近战，不做远程）
          if (d < keep + 3) this.attackPlayerInFreeCombat(monster, dt);
          if (this.state.hp <= 0) return;
          continue;
        }
        const nx = monster.px + (dx / len) * speed * dt;
        const ny = monster.py + (dy / len) * speed * dt;
        if (this.canMonsterStand(nx, monster.py)) monster.px = nx;
        if (this.canMonsterStand(monster.px, ny)) monster.py = ny;
        monster.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        if (d < 13) {
          const group = monster.groupId
            ? this.monsters.filter((entry) => entry.alive && entry.groupId === monster.groupId)
            : [monster];
          this.startCombat(group);
          return;
        }
      } else if (assaultActive) {
        const beaconDist = dist(monster.px, monster.py, beacon.x, beacon.y);
        if (beaconDist < TILE * 1.3) {
          // 抵达守关目标：持续攻击其耐久
          monster.beaconTimer = (monster.beaconTimer || 1.6) - dt;
          if (monster.beaconTimer <= 0) {
            monster.beaconTimer = 1.6;
            if (zaAssaultActive) this.damageZaGate(2);
            else this.damageM25Beacon(4);
          }
          continue;
        }
        // 向守关目标行军
        const dx = beacon.x - monster.px;
        const dy = beacon.y - monster.py;
        const len = Math.hypot(dx, dy) || 1;
        const nx = monster.px + (dx / len) * 16 * dt;
        const ny = monster.py + (dy / len) * 16 * dt;
        if (this.canMonsterStand(nx, monster.py)) monster.px = nx;
        if (this.canMonsterStand(monster.px, ny)) monster.py = ny;
        monster.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      } else {
        // 被阵法激怒的敌军走向激怒它的阵眼，踏入阵中持续受创
        const zone = monster.provokedZone && !monster.quest ? zones.find((z) => z.uid === monster.provokedZone) : null;
        if (zone) {
          const dx = zone.x * TILE + TILE / 2 - monster.px;
          const dy = zone.y * TILE + SPAWN_OFFSET_Y - monster.py;
          const len = Math.hypot(dx, dy) || 1;
          if (len > TILE * 0.4) {
            const nx = monster.px + (dx / len) * 18 * dt;
            const ny = monster.py + (dy / len) * 18 * dt;
            if (this.canMonsterStand(nx, monster.py)) monster.px = nx;
            if (this.canMonsterStand(monster.px, ny)) monster.py = ny;
            monster.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
          }
        } else {
          monster.wait -= dt;
          if (monster.wait <= 0) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * monster.wander * TILE;
            monster.targetX = monster.homeX + Math.cos(angle) * radius;
            monster.targetY = monster.homeY + Math.sin(angle) * radius;
            monster.wait = randRange(2, 5);
          }
          const dx = monster.targetX - monster.px;
          const dy = monster.targetY - monster.py;
          const len = Math.hypot(dx, dy);
          if (len > 2) {
            const nx = monster.px + (dx / len) * 14 * dt;
            const ny = monster.py + (dy / len) * 14 * dt;
            if (this.canMonsterStand(nx, monster.py)) monster.px = nx;
            if (this.canMonsterStand(monster.px, ny)) monster.py = ny;
          }
        }
      }
    }
    if (this.state.combatMode === 'action') this.separateMonsters(dt);
  }

  // 自由战斗：怪物之间互相让位、并与玩家保持最小身位，避免多只怪叠在一起
  separateMonsters(dt) {
    const list = this.monsters.filter((monster) => monster.alive);
    if (!list.length) return;
    const gap = 22; // 怪物中心最小间距
    const keepPlayer = 17; // 与玩家的最小间距
    const speed = Math.min(36, 48 * dt); // 每秒最多挪 48 像素
    // 分两轮：先互相让位，再统一与玩家拉开，减少互相推挤导致的挤压
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          const a = list[i];
          const b = list[j];
          const dx = b.px - a.px;
          const dy = b.py - a.py;
          const d = Math.hypot(dx, dy);
          if (d >= gap) continue;
          // 完全重合时按序号散开，避免全部朝同一方向推
          const angle = d > 0.001 ? Math.atan2(dy, dx) : (i * 2.1 + j) % (Math.PI * 2);
          const ux = Math.cos(angle);
          const uy = Math.sin(angle);
          const push = Math.min(speed, (gap - d) * 0.6);
          if (this.canMonsterStand(a.px - ux * push, a.py - uy * push)) {
            a.px -= ux * push;
            a.py -= uy * push;
          }
          if (this.canMonsterStand(b.px + ux * push, b.py + uy * push)) {
            b.px += ux * push;
            b.py += uy * push;
          }
        }
      }
      for (const m of list) {
        const pdx = m.px - this.player.px;
        const pdy = m.py - this.player.py;
        const pd = Math.hypot(pdx, pdy);
        if (pd >= keepPlayer) continue;
        const ux = pd > 0.001 ? pdx / pd : 1;
        const uy = pd > 0.001 ? pdy / pd : 0;
        const push = Math.min(speed, keepPlayer - pd);
        if (this.canMonsterStand(m.px + ux * push, m.py + uy * push)) {
          m.px += ux * push;
          m.py += uy * push;
        }
      }
    }
  }

  // 地图阵法：布阵后每息对入阵之敌持续造成阵法伤害，被击中者被激怒走向阵眼；多阵同时生效
  updateFormation(dt) {
    const zones = (this.progression?.formationZones?.() || []).filter((zone) => zone.scene === this.state.scene);
    if (!zones.length) return;
    this.formationTimers = this.formationTimers || {};
    for (const zone of zones) {
      if (zone.tower) {
        this.updateFormationTower(zone, dt);
        continue;
      }
      const key = zone.uid;
      this.formationTimers[key] = (this.formationTimers[key] ?? 0) - dt;
      if (this.formationTimers[key] > 0) continue;
      this.formationTimers[key] = 1.6;
      const cx = zone.x * TILE + TILE / 2;
      const cy = zone.y * TILE + SPAWN_OFFSET_Y;
      const radius = zone.radiusTiles * TILE;
      const color = zone.def.color || '#8fd6c8';
      const kills = [];
      for (const monster of this.monsters) {
        if (!monster.alive) continue;
        if (dist(monster.px, monster.py, cx, cy) > radius) continue;
        const def = MONSTERS[monster.type];
        const stats = this.monsterCombatStats(monster);
        let damage = Math.max(1, Math.round(this.atk * zone.ratio * randRange(0.85, 1.15)));
        if (stats) damage = Math.max(1, damage - Math.round(stats.def * 0.5));
        if (monster.mapHp === undefined) {
          monster.mapHp = stats ? stats.hp : damage + 1;
          monster.mapMaxHp = stats ? stats.hp : damage + 1;
        }
        monster.mapHp -= damage;
        monster.provokedZone = zone.uid;
        this.burst(monster.px, monster.py - 10, color, 5);
        if (monster.mapHp <= 0) kills.push(monster);
      }
      if (kills.length) {
        this.notify(`「${zone.def.name}」绞杀了 ${kills.length} 名入阵之敌。`, 'quest');
        this.awardVictory(kills);
        this.resolveDabiEnvironmentalKills(kills);
      }
    }
  }

  // 防御塔阵法：每隔 interval 主动攻击范围内最近的 shot 名敌人，弹道飞向目标
  updateFormationTower(zone, dt) {
    const tower = zone.tower;
    this.formationTimers = this.formationTimers || {};
    const key = zone.uid;
    this.formationTimers[key] = (this.formationTimers[key] ?? 0) - dt;
    if (this.formationTimers[key] > 0) return;
    this.formationTimers[key] = tower.interval || 1.2;
    const cx = zone.x * TILE + TILE / 2;
    const cy = zone.y * TILE + SPAWN_OFFSET_Y;
    const radius = zone.radiusTiles * TILE;
    const color = tower.color || zone.def.color || '#c9b98a';
    const targets = this.monsters
      .filter((monster) => monster.alive && dist(monster.px, monster.py, cx, cy) <= radius)
      .sort((a, b) => dist(a.px, a.py, cx, cy) - dist(b.px, b.py, cx, cy))
      .slice(0, tower.shot || 1);
    if (!targets.length) return;
    const kills = [];
    for (const monster of targets) {
      const def = MONSTERS[monster.type];
      const stats = def ? monsterStats(def, monster.tierOverride ?? this.mapTier(), monster.scale || 1, difficultyOf(this.state)) : null;
      let damage = Math.max(1, Math.round(this.atk * tower.ratio * randRange(0.85, 1.15)));
      if (stats) damage = Math.max(1, damage - Math.round(stats.def * 0.5));
      if (monster.mapHp === undefined) monster.mapHp = stats ? stats.hp : damage + 1;
      monster.mapHp -= damage;
      monster.provokedZone = zone.uid;
      // 塔击弹道：从塔顶射向目标，命中处迸发粒子
      const sx = cx;
      const sy = cy - 14;
      const flight = 0.24;
      this.fx.push({
        x: sx, y: sy,
        vx: (monster.px - sx) / flight,
        vy: (monster.py - 10 - sy) / flight,
        life: flight, maxLife: flight, size: 2, color,
      });
      this.burst(monster.px, monster.py - 10, color, 6);
      if (monster.mapHp <= 0) kills.push(monster);
    }
    if (kills.length) {
      this.notify(`「${zone.def.name}」击毁了 ${kills.length} 名来犯之敌。`, 'quest');
      this.awardVictory(kills);
      this.resolveDabiEnvironmentalKills(kills);
    }
  }

  updateCamera(dt) {
    const targetX = clamp(this.player.px - 192, 0, Math.max(0, this.map.pixelW - 384));
    const targetY = clamp(this.player.py - 120, 0, Math.max(0, this.map.pixelH - 216));
    const lerp = 1 - Math.exp(-dt * 9);
    this.camera.x += (targetX - this.camera.x) * lerp;
    this.camera.y += (targetY - this.camera.y) * lerp;
  }

  updateHud(dt) {
    this.hudTimer += dt;
    if (this.hudTimer < 0.2) return;
    this.hudTimer = 0;
    this.syncFormationBuffs();
    this.ui?.updateHUD(this);
    this.checkM25Assault();
    this.checkZaAssault();
    this.checkZaBossReveal();
  }

  // ---------------- 托管（开发测试） ----------------
  // 开关：托管时强制自由战斗，并自动跑图、接主线、战斗、吃药
  setAutoPlay(on) {
    if (!this.state) return;
    this.state.autoPlay = Boolean(on);
    this.keys.clear();
    this.autoActionCd = 0;
    this.autoBreakCd = 0;
    this.autoTribulationCd = 0;
    this.autoChaseStuck = 0;
    this.autoPath = null;
    this.autoPathKey = '';
    this.autoPathTimer = 0;
    this.autoStuck = 0;
    this.autoAvoid.clear();
    this.autoAvoidAt = 0;
    this.autoTravel = null;
    this.ui?.hideTravel?.();
    for (const monster of this.monsters || []) delete monster.autoIgnoreUntil;
    if (on) {
      this.state.combatMode = 'action';
      this.notify('托管已开启：自动推进全部主线（含 M1~M24）、跨图与战斗。', 'quest');
    } else {
      this.notify('托管已关闭。', 'quest');
    }
    this.save();
    this.ui?.updateHUD(this);
  }

  updateAutoPlay(dt) {
    const state = this.state;
    if (!state || !state.autoPlay || state.gameCleared) return;
    // 庆贺过场使用自己的分镜时间轴，不能把背后残留的旧对话自动点掉
    if (this.realmCinema) return;
    // 托管时自动点选对话选项，主线 M1~M24 的剧情对话也能自动走完
    if (this.dialogue?.isOpen) {
      this.autoAdvanceDialogue(dt);
      return;
    }
    if (this.combat?.isOpen) return;
    if (this.ui?.panelOpen || this.ui?.confirmOpen) return;
    if (this.transitioning || this.paused) return;
    // 跨图进度条：走完再切换场景，避免瞬间跳图；赶路期间也能自动服药
    if (this.autoTravel) {
      this.autoUseRestorePills(false);
      this.updateAutoTravel(dt);
      return;
    }
    this.autoActionCd = Math.max(0, (this.autoActionCd || 0) - dt);
    this.autoGearCd = Math.max(0, (this.autoGearCd || 0) - dt);
    this.autoTribulationCd = Math.max(0, (this.autoTribulationCd || 0) - dt);
    // 读档回退或手动切回回合制时，托管内强制自由战斗
    if (state.combatMode !== 'action') state.combatMode = 'action';
    // 大境界圆满：优先自动回渡劫台渡雷劫，避免卡在校验门槛后只刷怪不成长。
    // 已在渡劫中时继续把雷劫化身作为最高优先级目标。
    if (this.pendingTribulation || this.tribulationTarget() !== null) {
      if (this.autoAdvanceTribulation(dt)) return;
    }
    // 托管自动换装：定期穿上当前最优的兵器与护具
    if (this.autoGearCd <= 0) {
      this.autoGearCd = 15;
      const changed = this.progression.autoEquipBestGear();
      if (changed) {
        this.notify(`自动换装：调整 ${changed} 件装备。`, 'item');
        this.ui?.updateHUD(this);
        this.save();
      }
    }
    // 托管自动服药：低血/低灵力时从行囊挑最好的补血、补灵丹药（战斗内外都生效）
    this.autoUseRestorePills(Boolean(this.freeCombatActive?.()));
    // 早期主线（M1~M24）：按阶段目标自动跑图、对话、杀怪与采药
    if (state.stage < 25) {
      this.autoAdvanceEarly(dt);
      return;
    }
    const target = this.autoPlayTarget();
    if (target) {
      this.autoBattle(dt, target);
      return;
    }
    const task = getMainlineTask(state.stage);
    if (task) this.autoAdvanceMainline(task, dt);
  }

  // ---------------- 托管自动渡劫 ----------------
  // 渡劫台位于太虚山门西北（5,23）。到达后直接引劫，不弹确认框。
  autoAdvanceTribulation(dt) {
    if (!this.state) return false;
    // 渡劫已开启：无论身在何处（失败回城前的短暂帧），先处理雷劫化身
    if (this.pendingTribulation) {
      const target = (this.monsters || []).find((monster) => monster.alive && monster.tribulationRealm != null);
      if (target) {
        this.autoBattle(dt, target);
        return true;
      }
      // 化身正在入场/结算，等待即可，不要重复开始渡劫
      return true;
    }
    const targetRealm = this.tribulationTarget();
    if (targetRealm === null) return false;
    // 回城/赶路途中若有贴身敌人，允许先自保；避免被野怪打死在半路
    const threat = this.autoPlayTarget();
    if (threat && this.state.scene !== 'sect') {
      const d = dist(threat.px, threat.py, this.player.px, this.player.py);
      if (d <= 42) {
        this.autoBattle(dt, threat);
        return true;
      }
    }
    // 赶往渡劫台和打坐前也会吃药，避免提前返回漏掉补给
    this.autoUseRestorePills(false);
    // 渡劫失败会重伤回城且不会自动回血；状态不佳时先在宗门蒲团调息，避免反复送死
    const needRest = this.state.hp < this.maxHp * 0.85 || this.state.qi < this.maxQi * 0.7;
    if (needRest) {
      const cushion = this.map?.cushion || { x: 12, y: 27 };
      if (this.state.scene !== 'sect') {
        this.autoTravelTo('sect', cushion.x, cushion.y);
        return true;
      }
      const cushionPx = cushion.x * TILE + 8;
      const cushionPy = cushion.y * TILE + SPAWN_OFFSET_Y;
      if (dist(this.player.px, this.player.py, cushionPx, cushionPy) > 26) {
        this.autoWalkTo(cushionPx, cushionPy, dt);
      } else if (this.meditateCooldown <= 0) {
        this.meditate();
      }
      return true;
    }
    if (this.state.scene !== 'sect') {
      // autoTravelTo 的落点使用地图格坐标，不是像素坐标
      this.autoTravelTo('sect', 7.5, 26.5);
      return true;
    }
    // 沿药圃西侧石径走到渡劫台旁；石台装饰在 (5,23)，角色站在 (7,25) 附近即可交互
    const altarPx = 7.5 * TILE;
    const altarPy = 25.5 * TILE + SPAWN_OFFSET_Y;
    const dAltar = dist(this.player.px, this.player.py, altarPx, altarPy);
    if (dAltar > 30) {
      this.autoWalkTo(altarPx, altarPy, dt);
      return true;
    }
    if (this.autoTribulationCd > 0) return true;
    this.autoTribulationCd = 2;
    const started = this.startTribulation(targetRealm);
    if (started) this.notify('托管：已在渡劫台引动雷劫。', 'quest');
    return true;
  }

  // 索敌：主线任务敌人/守关敌军/早期任务怪优先且不限距离，野外怪物只在近处交火
  autoPlayTarget(types = null) {
    const task = getMainlineTask(this.state.stage);
    const taskId = task ? task.id : -1;
    let best = null;
    let bestD = Infinity;
    const now = Date.now();
    for (const monster of this.monsters || []) {
      if (!monster.alive) continue;
      if (types && !types.includes(monster.type)) continue;
      if (monster.autoIgnoreUntil && monster.autoIgnoreUntil > now) continue;
      const d = dist(monster.px, monster.py, this.player.px, this.player.py);
      const forced = Boolean(types)
        || monster.mainlineTask === taskId || monster.m25wave !== undefined || monster.zawave !== undefined
        || monster.dabiMatch;
      // 主线后期只打任务相关敌军，避免被路边不可达的野怪拖住推进
      const lateStage = this.state.stage >= 25;
      if (!forced && (lateStage || d > 140)) continue;
      if (d < bestD) {
        bestD = d;
        best = monster;
      }
    }
    return best;
  }

  // ---------------- 早期主线（M1~M24）托管 ----------------
  // 阶段目标：目标场景 + 对话 NPC / 剧情挂点 / 需击杀的怪物类型
  earlyGoal() {
    const s = this.state;
    const flag = (name) => s.flags.includes(name);
    switch (s.stage) {
      case 0:
        return { scene: 'village', talk: 'lu_bo' };
      case 1:
        return { scene: 'valley', talk: 'su_qingyue' };
      case 2: {
        const kills = Number(s.counters.bambooKills) || 0;
        const herbs = Number(s.counters.lingcaoCollected) || 0;
        if (kills >= 2 && herbs >= 3) return { scene: 'valley', talk: 'su_qingyue' };
        // 击杀达标后专去采药，避免一直追刷新的竹妖
        if (kills >= 2) return { scene: 'valley', herbs: true };
        return { scene: 'valley', hunt: ['zhuyiao'], herbs: herbs < 3 };
      }
      case 3:
        return { scene: 'sect', talk: flag('sect_open') ? 'steward' : 'guard' };
      case 4:
        return { scene: 'sect', hunt: ['jiankui'], talk: 'steward' };
      case 5:
        return { scene: 'sect', talk: 'steward' };
      case 6:
        return (Number(s.counters.youyaoKills) || 0) >= 3
          ? { scene: 'sect', talk: 'steward' }
          : { scene: 'sect', night: true, hunt: ['youyao'] };
      case 7:
        return { scene: 'sect', night: true, talk: 'ku_tong' };
      case 8:
        return { scene: 'sect', hunt: ['shenmo'], talk: 'shen_mo' };
      case 9:
        return flag('xuan_rumor')
          ? { scene: 'cave', night: true, talk: 'xuan_chenzi' }
          : { scene: 'sect', talk: 'shen_mo' };
      case 10:
        return { scene: 'cave', night: true, talk: 'xuan_chenzi' };
      case 11:
        return { scene: 'tomb', hunt: ['jianling'] };
      case 12:
        return { scene: 'tomb', decor: { x: 25, y: 10 } };
      case 13:
        return { scene: 'midtomb', hunt: ['jianling'] };
      case 14:
        return { scene: 'midtomb', decor: { x: 12, y: 8 } };
      case 15:
        return { scene: 'innertomb', hunt: ['jianpo'] };
      case 16: {
        const relic = [
          { flag: 'relic_lu', x: 7, y: 10 },
          { flag: 'relic_lin', x: 19, y: 8 },
          { flag: 'relic_letter', x: 19, y: 10 },
        ].find((entry) => !flag(entry.flag));
        return { scene: 'innertomb', decor: relic || { x: 19, y: 10 } };
      }
      case 17:
      case 18:
        return { scene: 'sect', talk: 'xuan_yang' };
      case 19:
        return { scene: 'sect', night: true, hunt: ['hunshi'] };
      case 20:
        return { scene: 'sect', talk: 'xuan_yang' };
      case 21:
        return { scene: 'valley', talk: 'su_qingyue' };
      case 22:
        return { scene: 'linjiang' };
      case 23: {
        const clue = [
          { flag: 'm22_clue_dock', scene: 'linjiang', x: 9, y: 9 },
          { flag: 'm22_clue_stele', scene: 'stele_forest', x: 32, y: 9 },
          { flag: 'm22_clue_lake', scene: 'lake', x: 11, y: 22 },
        ].find((entry) => !flag(entry.flag));
        return clue ? { scene: clue.scene, decor: { x: clue.x, y: clue.y } } : null;
      }
      case 24:
        // 灯巢：先清守灯侍者；侍者未刷出则回到灯巢触发下一名
        return { scene: 'lake', hunt: ['hunshi'], decor: { x: 25, y: 9 } };
      default:
        return null;
    }
  }

  autoAdvanceEarly(dt) {
    const goal = this.earlyGoal();
    if (!goal) return;
    this.autoSpawnCd = Math.max(0, (this.autoSpawnCd || 0) - dt);
    this.autoWaitCd = Math.max(0, (this.autoWaitCd || 0) - dt);
    // 夜间任务：白天先原地推移时辰
    if (goal.night && !isNight(this.state.minutes)) {
      if (this.autoWaitCd <= 0) {
        this.autoWaitCd = 0.5;
        this.advanceTime(30);
      }
      return;
    }
    if (goal.scene !== this.state.scene) {
      const spawn = getMap(goal.scene)?.teleportSpawn || { x: 20, y: 12 };
      this.autoTravelTo(goal.scene, goal.decor?.x ?? spawn.x, goal.decor?.y ?? spawn.y);
      return;
    }
    if (goal.hunt?.length) {
      const target = this.autoPlayTarget(goal.hunt);
      if (target) {
        this.autoBattle(dt, target);
        return;
      }
      // 任务怪未刷出时补刷一轮，避免早期杀怪目标卡住；正在交战时不重建怪物列表
      const inCombat = this.activeEnemy || this.monsters.some((monster) => monster.alive && monster.freeStats);
      if (this.autoSpawnCd <= 0 && !inCombat) {
        this.autoSpawnCd = 5;
        this.spawnMonsters({ preserveEncounters: true });
      }
    }
    // 附近有敌人贴身时先应战，避免托管站着挨打
    const threat = this.autoPlayTarget();
    if (threat) {
      this.autoBattle(dt, threat);
      return;
    }
    if (goal.herbs && this.autoCollectHerb(dt)) return;
    if (goal.talk) {
      this.autoTalkTo(goal.talk, dt);
      return;
    }
    if (goal.decor) this.autoUseDecor(goal.decor, dt);
  }

  autoAdvanceDialogue(dt) {
    this.autoDialogueCd = Math.max(0, (this.autoDialogueCd || 0) - dt);
    if (this.autoDialogueCd > 0) return;
    const actions = this.dialogue?.el?.actions;
    if (!actions?.querySelectorAll) return;
    const buttons = [...actions.querySelectorAll('button')].filter((btn) => !btn.disabled);
    if (!buttons.length) return;
    this.autoDialogueCd = 0.4;
    const primary = buttons.find((btn) => btn.classList.contains('primary'));
    (primary || buttons[0]).click();
  }

  autoTalkTo(npcId, dt) {
    const npc = (this.npcs || []).find((entry) => entry.def?.id === npcId);
    if (!npc) return false;
    const d = dist(npc.px, npc.py, this.player.px, this.player.py);
    if (d > 26) {
      this.autoWalkTo(npc.px, npc.py, dt);
      return true;
    }
    if (this.autoActionCd > 0) return true;
    this.autoActionCd = 1.2;
    this.faceNpc(npc);
    this.dialogue.openNpc(npc.def);
    return true;
  }

  autoUseDecor(point, dt) {
    const px = point.x * TILE + TILE / 2;
    const py = point.y * TILE + SPAWN_OFFSET_Y;
    if (dist(px, py, this.player.px, this.player.py) > 22) {
      this.autoWalkTo(px, py, dt);
      return;
    }
    if (this.autoActionCd > 0) return;
    this.autoActionCd = 1.2;
    const decor = (this.decor || []).find((entry) => entry.x === point.x && entry.y === point.y);
    if (decor) this.readDecor(decor);
  }

  autoCollectHerb(dt) {
    const herb = (this.herbs || []).find((entry) => entry.px !== undefined);
    if (!herb) return false;
    if (dist(herb.px, herb.py, this.player.px, this.player.py) > 22) {
      this.autoWalkTo(herb.px, herb.py, dt);
      return true;
    }
    if (this.autoActionCd > 0) return true;
    this.autoActionCd = 0.8;
    this.collectHerb(herb);
    return true;
  }

  // 托管服药：交战时更早补血补灵，脱战时按较低阈值节省丹药
  autoUseRestorePills(engaged = false) {
    const hpRatio = this.state.hp / this.maxHp;
    const qiRatio = this.state.qi / this.maxQi;
    const hpLine = engaged ? 0.7 : 0.55;
    const qiLine = engaged ? 0.5 : 0.35;
    if (hpRatio < hpLine) {
      // 气血濒危时允许动用气血、灵力双补丹药
      const pill = this.bestRestorePill('hp', hpRatio < 0.25);
      if (pill) this.playerFreeUsePill(pill);
    }
    if (qiRatio < qiLine) {
      // 灵力见底时，气血、灵力双补丹药也能拿来补灵力
      const pill = this.bestRestorePill('qi', qiRatio < 0.25);
      if (pill) this.playerFreeUsePill(pill);
    }
  }

  autoBattle(dt, target) {
    // 战斗兜底：即便本次循环未走到外层，也确保低血低灵时服药
    this.autoUseRestorePills(true);
    if (!target || !target.alive) return;
    const dx = target.px - this.player.px;
    const dy = target.py - this.player.py;
    const d = Math.hypot(dx, dy);
    if (Math.abs(dx) > Math.abs(dy)) this.player.dir = dx > 0 ? 'right' : 'left';
    else this.player.dir = dy > 0 ? 'down' : 'up';
    this.state.facing = this.player.dir;
    if (d > 26) {
      const beforeX = this.player.px;
      const beforeY = this.player.py;
      this.autoWalkTo(target.px, target.py, dt);
      // 野怪在墙后无法接近时暂时忽略，避免托管原地顶墙打转
      const forced = target.mainlineTask !== undefined || target.m25wave !== undefined || target.zawave !== undefined;
      if (!forced && dist(this.player.px, this.player.py, beforeX, beforeY) < 0.01) {
        this.autoChaseStuck += dt;
        if (this.autoChaseStuck > 1) {
          target.autoIgnoreUntil = Date.now() + 8000;
          this.autoChaseStuck = 0;
          this.autoPath = null;
          this.autoPathKey = '';
        }
      } else {
        this.autoChaseStuck = 0;
      }
    }
    // 技能：治疗看血量，单体看距离，群体看范围内是否有敌人
    const ids = this.freeSkillIds();
    for (let i = 0; i < ids.length; i += 1) {
      const skill = SKILLS[ids[i]];
      if (!skill) continue;
      if ((this.freeSkillCd[i] || 0) > 0) continue;
      if ((this.state.qi || 0) < this.skillQiCost(skill)) continue;
      if (skill.type === 'heal') {
        if (this.state.hp < this.maxHp * 0.6) {
          this.playerFreeSkill(i);
          break;
        }
        continue;
      }
      if (skill.aoe === 'single') {
        if (d > this.skillRange(skill)) continue;
      } else {
        const range = this.skillRange(skill);
        const has = (this.monsters || []).some(
          (monster) => monster.alive && dist(monster.px, monster.py, this.player.px, this.player.py) <= range,
        );
        if (!has) continue;
      }
      this.playerFreeSkill(i);
      break;
    }
    if (d <= 32 && (this.freeAttackCd || 0) <= 0) this.playerFreeAttack();
  }

  // 主线推进：跨图直达任务点，到达后直接触发（绕过确认框，避免暂停托管）
  autoAdvanceMainline(task, dt) {
    if (!task) return;
    if (task.scene !== this.state.scene) {
      this.autoTravelTo(task.scene, task.x, task.y);
      return;
    }
    const px = task.x * TILE + TILE / 2;
    const py = task.y * TILE + SPAWN_OFFSET_Y;
    if (dist(this.player.px, this.player.py, px, py) <= 26) {
      this.autoTriggerMainline(task);
      return;
    }
    this.autoWalkTo(px, py, dt);
  }

  autoTravelTo(scene, x, y) {
    if (this.autoTravel || !MAP_LABELS[scene] || this.transitioning) return;
    this.autoPath = null;
    this.autoPathKey = '';
    this.autoPathTimer = 0;
    this.autoAvoid.clear();
    this.autoAvoidAt = 0;
    this.autoTravel = { scene, x, y, t: 0, duration: 1.15 };
    this.ui?.showTravel?.(`托管：前往${MAP_LABELS[scene]}`, 0);
  }

  updateAutoTravel(dt) {
    const travel = this.autoTravel;
    if (!travel) return;
    travel.t += dt;
    const progress = Math.min(1, travel.t / travel.duration);
    this.ui?.showTravel?.(`托管：前往${MAP_LABELS[travel.scene]}`, progress);
    if (progress < 1) return;
    this.autoTravel = null;
    this.ui?.hideTravel?.();
    this.loadScene(travel.scene, { x: travel.x, y: travel.y });
    this.notify(`托管：已抵达${MAP_LABELS[travel.scene]}。`, 'quest');
  }

  autoTriggerMainline(task) {
    if (!task || this.autoActionCd > 0) return;
    this.autoActionCd = 0.8;
    if (task.id === 25) {
      this.autoStartM25();
      return;
    }
    if (task.members && task.members.length) {
      this.startMainlineEncounter(task);
      return;
    }
    const done = this.completeMainline(task.id);
    if (done) {
      const next = getMainlineTask(this.state.stage);
      this.notify(
        `托管完成「${done.title}」。${next ? `下一目标：${next.sceneName}·${next.location}。` : ''}`,
        'quest',
      );
    }
  }

  // M25 守关：直接执行确认框里的开启逻辑
  autoStartM25() {
    const s = this.state;
    if (s.flags.includes('m25_assault_started')) return;
    this.addFlag('m25_assault_started');
    s.counters.m25Wave = 1;
    s.counters.m25WaveKills = 0;
    s.counters.m25BeaconHp = Game.M25_BEACON_MAX_HP;
    delete s.counters.m25BeaconWarn;
    this.startM25Wave();
    this.notify('托管：开启守关之战。', 'quest');
  }

  autoWalkTo(px, py, dt) {
    if (!this.map || !this.state) return false;
    // 长时间无法接近目标（死角或被建筑挡住）时，托管直接挪到目标附近
    const approachKey = `${this.state.scene}:${Math.floor(px)},${Math.floor(py)}`;
    const dGoal = dist(this.player.px, this.player.py, px, py);
    if (approachKey !== this.autoApproachKey) {
      this.autoApproachKey = approachKey;
      this.autoApproachBest = dGoal;
      this.autoApproachT = 0;
    } else if (dGoal < this.autoApproachBest - 4) {
      this.autoApproachBest = dGoal;
      this.autoApproachT = 0;
    } else {
      this.autoApproachT = (this.autoApproachT || 0) + dt;
      if (this.autoApproachT > 10) {
        this.autoApproachT = 0;
        this.autoTeleportNear(px, py);
      }
    }
    const key = `${this.state.scene}:${Math.floor(px / TILE)},${Math.floor(py / TILE)}`;
    this.autoPathTimer = Math.max(0, this.autoPathTimer - dt);
    if (!this.autoPath || this.autoPathKey !== key || this.autoPathTimer <= 0) {
      this.autoPath = this.autoPathTo(px, py) || [];
      this.autoPathKey = key;
      this.autoPathTimer = 0.6;
      this.autoStuck = 0;
    }
    let targetPx = px;
    let targetPy = py;
    if (this.autoPath.length) {
      const waypoint = this.autoPath[0];
      targetPx = waypoint.x * TILE + TILE / 2;
      targetPy = waypoint.y * TILE + SPAWN_OFFSET_Y;
      if (dist(this.player.px, this.player.py, targetPx, targetPy) <= 6) {
        this.autoPath.shift();
        return true;
      }
    }
    const dx = targetPx - this.player.px;
    const dy = targetPy - this.player.py;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return true;
    let mx = 0;
    let my = 0;
    if (Math.abs(dx) > 2) mx = dx > 0 ? 1 : -1;
    if (Math.abs(dy) > 2) my = dy > 0 ? 1 : -1;
    if (mx || my) {
      if (Math.abs(dx) > Math.abs(dy)) this.player.dir = mx > 0 ? 'right' : 'left';
      else this.player.dir = my > 0 ? 'down' : 'up';
      this.state.facing = this.player.dir;
    }
    const beforeX = this.player.px;
    const beforeY = this.player.py;
    const step = SPEED * 1.15 * dt;
    if (mx) {
      const nx = this.player.px + mx * step;
      if (this.autoCanStand(nx, this.player.py)) this.player.px = nx;
    }
    if (my) {
      const ny = this.player.py + my * step;
      if (this.autoCanStand(this.player.px, ny)) this.player.py = ny;
    }
    this.player.moving = true;
    this.player.walkT += dt;
    this.player.frame = Math.floor(this.player.walkT * 6) % 2;
    this.state.x = (this.player.px - TILE / 2) / TILE;
    this.state.y = (this.player.py - SPAWN_OFFSET_Y) / TILE;
    // 卡住（被 NPC/障碍挡住）时丢弃路径重算
    if (dist(this.player.px, this.player.py, beforeX, beforeY) < step * 0.2) {
      this.autoStuck += dt;
      if (this.autoStuck > 0.5) {
        // 记录走不通的格子，短时间内绕开（防止同一路径反复撞墙）
        const waypoint = this.autoPath && this.autoPath[0];
        if (waypoint) {
          this.autoAvoid.add(waypoint.y * this.map.w + waypoint.x);
          this.autoAvoidAt = Date.now();
        }
        this.autoPath = [];
        this.autoPathKey = '';
      }
    } else {
      this.autoStuck = 0;
    }
    return true;
  }

  // 托管调试：寻路无解时把玩家挪到目标附近的可行走格
  autoTeleportNear(px, py) {
    if (!this.map) return false;
    for (let radius = 2; radius <= 7; radius += 1) {
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
          const nx = px + dx * TILE;
          const ny = py + dy * TILE;
          if (!this.autoCanStand(nx, ny)) continue;
          this.player.px = nx;
          this.player.py = ny;
          this.state.x = (nx - TILE / 2) / TILE;
          this.state.y = (ny - SPAWN_OFFSET_Y) / TILE;
          this.autoStuck = 0;
          this.autoPath = null;
          this.autoPathKey = '';
          this.autoApproachT = 0;
          this.autoApproachBest = 0;
          this.notify('托管：寻路受阻，已自动靠近目标。', 'quest');
          return true;
        }
      }
    }
    return false;
  }

  // 托管行走判定：只看地图障碍与结界，不与 NPC 碰撞（避免被站桩 NPC 卡死）
  autoCanStand(px, py) {
    if (!this.map) return false;
    const points = [
      [px - 4, py - 6],
      [px + 4, py - 6],
      [px - 4, py + 1],
      [px + 4, py + 1],
    ];
    for (const [x, y] of points) {
      if (x < 0 || y < 0 || x >= this.map.pixelW || y >= this.map.pixelH) return false;
      const tx = Math.floor(x / TILE);
      const ty = Math.floor(y / TILE);
      if (this.map.isSolidTile(tx, ty)) return false;
      if (this.map.isBarrierBlocked(tx, ty, this)) return false;
    }
    return true;
  }

  // 以地图格子做 4 邻域 BFS（按实心格/结界判障，动态单位靠卡住重算兜底）
  autoPathTo(px, py) {
    const map = this.map;
    if (!map || !map.w || !map.h) return [];
    const tileX = (value) => Math.max(0, Math.min(map.w - 1, Math.floor(value / TILE)));
    const tileY = (value) => Math.max(0, Math.min(map.h - 1, Math.floor(value / TILE)));
    const goalX = tileX(px);
    const goalY = tileY(py);
    const startX = tileX(this.player.px);
    const startY = tileY(this.player.py - SPAWN_OFFSET_Y);
    if (this.autoAvoid.size && Date.now() - (this.autoAvoidAt || 0) > 4000) this.autoAvoid.clear();
    const solid = (x, y) => map.isSolidTile(x, y)
      || Boolean(map.isBarrierBlocked?.(x, y, this))
      || this.autoAvoid.has(y * map.w + x);
    let goal = null;
    if (!solid(goalX, goalY)) {
      goal = { x: goalX, y: goalY };
    } else {
      let best = Infinity;
      for (let oy = -2; oy <= 2; oy += 1) {
        for (let ox = -2; ox <= 2; ox += 1) {
          const nx = goalX + ox;
          const ny = goalY + oy;
          if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h || solid(nx, ny)) continue;
          const d = Math.abs(ox) + Math.abs(oy);
          if (d < best) {
            best = d;
            goal = { x: nx, y: ny };
          }
        }
      }
    }
    if (!goal) return [];
    if (startX === goal.x && startY === goal.y) return [];
    const width = map.w;
    const total = width * map.h;
    const startIdx = startY * width + startX;
    const goalIdx = goal.y * width + goal.x;
    if (startIdx < 0 || startIdx >= total) return [];
    const prev = new Int32Array(total).fill(-1);
    prev[startIdx] = startIdx;
    const queue = [startIdx];
    let head = 0;
    let found = false;
    let guard = 0;
    while (head < queue.length && guard < 20000) {
      guard += 1;
      const idx = queue[head];
      head += 1;
      if (idx === goalIdx) {
        found = true;
        break;
      }
      const x = idx % width;
      const y = (idx - x) / width;
      const neighbors = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
      for (const [nx, ny] of neighbors) {
        if (nx < 0 || ny < 0 || nx >= width || ny >= map.h) continue;
        if (solid(nx, ny)) continue;
        const nextIdx = ny * width + nx;
        if (prev[nextIdx] !== -1) continue;
        prev[nextIdx] = idx;
        queue.push(nextIdx);
      }
    }
    if (!found) return [];
    const path = [];
    let cur = goalIdx;
    while (cur !== startIdx) {
      const x = cur % width;
      const y = (cur - x) / width;
      path.push({ x, y });
      cur = prev[cur];
      if (cur < 0) return [];
    }
    path.reverse();
    return path;
  }

  // ---------------- 录像（导出游戏视频） ----------------
  isRecording() {
    return Boolean(this.recorder && this.recorder.state !== 'inactive');
  }

  startRecording() {
    if (this.isRecording()) return { ok: false, message: '已在录制中。' };
    if (!this.canvas?.captureStream) return { ok: false, message: '当前浏览器不支持画布录制。' };
    if (typeof MediaRecorder === 'undefined') return { ok: false, message: '当前浏览器不支持 MediaRecorder。' };
    let stream = null;
    try {
      stream = this.canvas.captureStream(30);
    } catch (error) {
      return { ok: false, message: '无法捕获游戏画面。' };
    }
    // 混入音效与乐声（音轨失败不影响画面录制）
    try {
      const audioStream = this.audio?.captureStream?.();
      if (audioStream) {
        for (const track of audioStream.getAudioTracks()) stream.addTrack(track);
      }
    } catch (error) {
      // 忽略音轨错误
    }
    // 优先 MP4（H.264 + AAC），不支持时回退 WebM
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1.4D401E,mp4a.40.2',
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    let recorder = null;
    let mimeType = '';
    for (const type of candidates) {
      if (MediaRecorder.isTypeSupported && !MediaRecorder.isTypeSupported(type)) continue;
      try {
        recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4_000_000 });
        mimeType = type;
        break;
      } catch (error) {
        recorder = null;
      }
    }
    if (!recorder) {
      try {
        recorder = new MediaRecorder(stream);
      } catch (error) {
        return { ok: false, message: '无法启动录制。' };
      }
    }
    this.recordChunks = [];
    this.recordStream = stream;
    this.recordStartedAt = Date.now();
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size) this.recordChunks.push(event.data);
    };
    recorder.onstop = () => this.finishRecording();
    try {
      recorder.start(1000);
    } catch (error) {
      return { ok: false, message: '录制启动失败。' };
    }
    this.recorder = recorder;
    this.ui?.setRecording?.(true, 0);
    if (this.recordTimer) clearInterval(this.recordTimer);
    this.recordTimer = setInterval(() => {
      if (!this.isRecording()) return;
      this.ui?.setRecording?.(true, Math.floor((Date.now() - this.recordStartedAt) / 1000));
    }, 1000);
    this.notify('开始录制：点击右下角红点或设置里的「停止并导出」即可保存视频。', 'quest');
    return { ok: true, mimeType: mimeType || 'default' };
  }

  stopRecording() {
    if (!this.isRecording()) return { ok: false, message: '当前没有在录制。' };
    try {
      this.recorder.stop();
    } catch (error) {
      return { ok: false, message: '停止录制失败。' };
    }
    return { ok: true };
  }

  finishRecording() {
    if (this.recordTimer) {
      clearInterval(this.recordTimer);
      this.recordTimer = null;
    }
    this.ui?.setRecording?.(false);
    const chunks = this.recordChunks || [];
    this.recordChunks = [];
    // 只停画面轨道，音轨来自常驻的 MediaStreamDestination，保留给后续录制
    if (this.recordStream) {
      for (const track of this.recordStream.getTracks()) {
        if (track.kind !== 'video') continue;
        try {
          track.stop();
        } catch (error) {
          // 忽略
        }
      }
      this.recordStream = null;
    }
    const type = this.recorder?.mimeType || chunks[0]?.type || 'video/webm';
    this.recorder = null;
    if (!chunks.length) {
      this.notify('录像为空，未生成文件。', 'error');
      return;
    }
    const blob = new Blob(chunks, { type });
    const ext = type.includes('mp4') ? 'mp4' : 'webm';
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const name = `taixu_${stamp}.${ext}`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    this.notify(`录像已导出：${name}`, 'item');
    this.ui?.refreshPanel?.();
  }

  updateInteractable() {
    if (!this.state || this.dialogue?.isOpen || this.combat?.isOpen || this.ui?.panelOpen) {
      this.setPrompt(null);
      return;
    }
    const candidates = [];
    for (const npc of this.npcs) {
      const d = dist(this.player.px, this.player.py, npc.px, npc.py);
      if (d < 36) {
        candidates.push({
          type: 'npc',
          npc,
          px: npc.px,
          py: npc.py,
          label: `与 ${npc.def.name} 交谈`,
          d,
        });
      }
    }
    for (const chest of this.chests) {
      if (chest.opened) continue;
      const d = dist(this.player.px, this.player.py, chest.px, chest.py);
      if (d < 30) candidates.push({ type: 'chest', chest, px: chest.px, py: chest.py, label: '打开木箱', d });
    }
    for (const herb of this.herbs) {
      const d = dist(this.player.px, this.player.py, herb.px, herb.py);
      if (d < 28) candidates.push({ type: 'herb', herb, px: herb.px, py: herb.py, label: '采集 凝露灵草', d });
    }
    if (this.kite) {
      const d = dist(this.player.px, this.player.py, this.kite.px, this.kite.py);
      if (d < 30) candidates.push({ type: 'kite', px: this.kite.px, py: this.kite.py, label: '拾取 纸鸢', d });
    }
    const cushion = this.map?.cushion || { x: 6, y: 16 };
    if (this.state.scene === 'sect') {
      const cx = cushion.x * TILE + 8;
      const cy = cushion.y * TILE + SPAWN_OFFSET_Y;
      const d = dist(this.player.px, this.player.py, cx, cy);
      if (d < 30) candidates.push({ type: 'cushion', px: cx, py: cy, label: '在蒲团上打坐', d });
    }
    for (const decor of this.decor) {
      if (!decor.interact) continue;
      if (decor.when && !decor.when(this)) continue;
      if (decor.hideFlag && this.state.flags.includes(decor.hideFlag)) continue;
      if (decor.hideUnless && !this.state.flags.includes(decor.hideUnless)) continue;
      const px = decor.x * TILE + TILE / 2;
      const py = decor.y * TILE + SPAWN_OFFSET_Y;
      const d = dist(this.player.px, this.player.py, px, py);
      if (d < 32) {
        candidates.push({ type: 'decor', decor, px, py, label: `查看 ${decor.interact.title || '此处'}`, d });
      }
    }
    if (this.state.scene === 'innertomb' && !this.state.flags.includes('boss_defeated')) {
      const boss = this.monsters.find((monster) => monster.type === 'jianpo' && monster.alive);
      if (boss) {
        const d = dist(this.player.px, this.player.py, boss.px, boss.py);
        if (d < 46) candidates.push({ type: 'boss', boss, px: boss.px, py: boss.py, label: '直面 剑魄', d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    const target = candidates[0] || null;
    this.interactTarget = target;
    this.setPrompt(target ? target.label : null);
  }

  setPrompt(text) {
    if (text === this.lastPrompt) return;
    this.lastPrompt = text;
    this.ui?.setInteractPrompt(text);
  }

  checkPortals() {
    if (this.portalCooldown > 0 || this.transitioning) return;
    const px = this.player.px;
    const py = this.player.py;
    const matches = (this.map.portals || []).filter(
      (portal) => px >= portal.x && py >= portal.y && px <= portal.x + portal.w && py <= portal.y + portal.h,
    );
    if (!matches.length) return;
    const available = matches.find(
      (portal) => (!portal.condition || this.state.flags.includes(portal.condition)) && this.canEnterMap(portal.target),
    );
    if (available) {
      this.changeScene(available.target, available.spawn);
      return;
    }
    const sealed = matches.find((portal) => portal.condition && !this.state.flags.includes(portal.condition));
    if (sealed) {
      if (this.barrierCooldown <= 0) {
        this.notify(sealed.lockedMsg || '前路被封住了。', 'error');
        this.barrierCooldown = 2.5;
      }
      return;
    }
    this.changeScene(matches[0].target, matches[0].spawn);
  }

  canEnterMap(id) {
    if (!MAP_LABELS[id]) return false;
    // 测试模式：所有地图直接开放
    if (this.state.testMode) return true;
    const unlockStage = MAP_UNLOCK_STAGES[id] || 0;
    return this.state.stage >= unlockStage || this.state.exploredMaps.includes(id);
  }

  changeScene(target, spawn) {
    if (this.state.gameCleared || this.transitioning || !MAP_LABELS[target]) return;
    if (!this.canEnterMap(target)) {
      this.notify(`${MAP_LABELS[target]}尚未开放。先完成当前主线，或从已探查的传送石返回。`, 'error');
      return;
    }
    this.transitioning = true;
    this.pause('transition');
    this.ui?.setFade(true);
    this.audio.whoosh();
    setTimeout(() => {
      this.loadScene(target, spawn);
      this.ui?.setFade(false);
      this.resume('transition');
      this.transitioning = false;
    }, 280);
  }

  teleportTo(id) {
    if (!this.state || this.state.gameCleared || !MAP_LABELS[id] || (!this.state.exploredMaps.includes(id) && !this.state.testMode)) return false;
    if (id === this.state.scene) {
      this.ui?.closePanel();
      return true;
    }
    this.ui?.closePanel();
    this.changeScene(id, getMap(id).teleportSpawn);
    return true;
  }

  // ---------------- 交互 ----------------
  interact() {
    if (this.state.gameCleared || !this.running || this.paused || !this.interactTarget) return;
    const target = this.interactTarget;
    this.audio.click();
    if (target.type === 'npc') {
      this.faceNpc(target.npc);
      this.dialogue.openNpc(target.npc.def);
    } else if (target.type === 'chest') {
      this.openChest(target.chest);
    } else if (target.type === 'herb') {
      this.collectHerb(target.herb);
    } else if (target.type === 'kite') {
      this.pickKite();
    } else if (target.type === 'cushion') {
      this.meditate();
    } else if (target.type === 'decor') {
      this.readDecor(target.decor);
    } else if (target.type === 'boss') {
      this.faceNpc({ px: target.boss.px, py: target.boss.py });
      this.dialogue.openNpc(NPCS.jianpo);
    }
  }

  faceNpc(npc) {
    const dx = npc.px - this.player.px;
    const dy = npc.py - this.player.py;
    if (Math.abs(dx) > Math.abs(dy)) this.player.dir = dx > 0 ? 'right' : 'left';
    else this.player.dir = dy > 0 ? 'down' : 'up';
    this.state.facing = this.player.dir;
  }

  openChest(chest) {
    if (chest.opened) return;
    chest.opened = true;
    this.state.chests[chest.id] = true;
    const loot = chest.loot || {};
    for (const [id, amount] of Object.entries(loot)) {
      if (id === 'lingshi') {
        this.addLingshi(amount);
        this.notify(`获得 灵石 ×${amount}`, 'item');
      } else {
        this.addItem(id, amount);
        this.notify(`获得 ${itemName(id)} ×${amount}`, 'item');
      }
    }
    this.burst(chest.px, chest.py - 8, '#e8cf9a', 14);
    this.audio.pickup();
    this.save();
  }

  collectHerb(herb) {
    this.herbs = this.herbs.filter((item) => item !== herb);
    this.addItem('lingcao', 1);
    this.state.counters.lingcaoCollected += 1;
    this.notify('采集 凝露灵草 ×1', 'item');
    this.burst(herb.px, herb.py - 8, '#8fd68a', 10);
    this.audio.pickup();
    if (this.state.stage === 2) {
      const kills = Math.min(this.state.counters.bambooKills, 2);
      const herbs = Math.min(this.state.counters.lingcaoCollected, 3);
      this.notify(`竹溪试炼：竹妖 ${kills}/2，灵草 ${herbs}/3`, 'quest');
      if (kills >= 2 && herbs >= 3) {
        this.notify('试炼已成，回竹溪谷找苏清月交付。', 'quest');
      }
    }
    this.save();
  }

  pickKite() {
    this.kite = null;
    this.addItem('zhiyuan', 1);
    this.notify('拾取 纸鸢', 'item');
    this.burst(this.player.px, this.player.py - 16, '#e8a86a', 10);
    this.audio.pickup();
    this.save();
  }

  meditate() {
    if (this.meditateCooldown > 0) return;
    this.ui.confirm(
      '在此打坐两个时辰？\n\n时间会推进，恢复气血与灵力。',
      () => {
        this.meditateCooldown = 1;
        this.advanceTime(120);
        this.notify('打坐完毕，气血灵力已恢复', 'item');
        this.heal(Math.round(this.maxHp * 0.3), Math.round(this.maxQi * 0.3));
        this.audio.heal();
        this.burst(this.player.px, this.player.py - 12, '#8fc8e8', 18);
        this.save();
      },
    );
  }

  readDecor(decor) {
    if (decor.interact.teleport) {
      this.ui.openPanel('teleport');
      return;
    }
    if (this.handleMainlineDecor(decor)) return;
    if (decor.interact.panel) {
      const [panel, arg] = String(decor.interact.panel).split(':');
      this.ui.openPanel(panel, arg);
      return;
    }
    if (decor.interact.regionalBounty) {
      this.ui.openPanel('bounty', `regional:${decor.interact.regionalBounty}`);
      return;
    }
    // 带 script 的 decor（遗物、灯、断碑等剧情交互物）
    if (decor.interact.script) {
      const result = this.decorScript(decor.interact.script, decor.interact.title);
      if (result === undefined) {
        const text =
          typeof decor.interact.text === 'function' ? decor.interact.text(this) : decor.interact.text;
        this.ui.showNote(decor.interact.title || '此处', text || '……此处并无异样。');
      }
      return;
    }
    const text = typeof decor.interact.text === 'function' ? decor.interact.text(this) : decor.interact.text;
    this.ui.showNote(decor.interact.title || '此处', text);
  }

  handleMainlineDecor(decor) {
    if (this.state.gameCleared) return false;
    const task = getMainlineTask(this.state.stage);
    if (!task || task.scene !== this.state.scene || task.x !== decor.x || task.y !== decor.y) return false;
    // M25「守关之战」：多阶段守关流程（先锋 → 主力 → 敌军大举进攻）
    if (task.id === 25) {
      this.runM25DefenseFlow();
      return true;
    }
    const opponents = task.members.map((type) => MONSTERS[type]?.name).filter(Boolean);
    // 主线交互不再弹确认框：战斗类直接放敌开打，探索类直接完成结算（均为轻提示）
    if (task.members.length) {
      if (opponents.length) {
        this.notify(`「${task.title}」：${opponents.join('、')}${task.boss ? '（含首领）' : ''}拦路，靠近与之交战。`, 'quest');
      }
      this.startMainlineEncounter(task);
    } else {
      this.completeMainline(task.id);
      this.lastCompletedMainlineId = null;
      this.showMainlineCompletion(task);
    }
    return true;
  }

  startMainlineEncounter(task) {
    if (!task?.members.length || this.combat?.isOpen || this.transitioning) return;
    // 任务敌人直接落到地图上（可见、有名字牌），玩家靠近后交战，不凭空弹出战斗
    if (this.monsters.some((m) => m.alive && m.mainlineTask === task.id)) {
      this.notify('任务敌人就在附近，靠近与之交战。', 'quest');
      return;
    }
    const scale = 0.55 + task.tier * 0.12;
    // 主线任务敌人按任务所在篇章档位生成：任务越靠后敌人越强
    const tierOverride = mainlineTaskTier(task.id);
    // 任务 BOSS 定位：优先取成员中最后一名「首领型」敌人（如狼主），否则取队伍末位。
    // 避免出现首领型怪站在前排、末位杂兵反被当作 BOSS 的情况。
    let bossIndex = -1;
    if (task.boss) {
      bossIndex = task.members.length - 1;
      for (let i = task.members.length - 1; i >= 0; i -= 1) {
        if (MONSTERS[task.members[i]]?.boss) {
          bossIndex = i;
          break;
        }
      }
    }
    const statsOf = (type) => {
      const def = MONSTERS[type];
      return def ? monsterStats(def, tierOverride, scale, difficultyOf(this.state)) : null;
    };
    // 同队普通成员的强度上限：首领不得弱于自己带的小兵
    const normalStats = task.members
      .map((type, index) => (index === bossIndex ? null : statsOf(type)))
      .filter(Boolean);
    const capHp = Math.max(1, ...normalStats.map((st) => st.hp));
    const capAtk = Math.max(1, ...normalStats.map((st) => st.atk));
    task.members.forEach((type, index) => {
      const isBoss = index === bossIndex;
      let memberScale = scale;
      if (isBoss) {
        const st = statsOf(type);
        if (st) {
          // 首领至少拥有同队小兵 1.3 倍气血、1.1 倍攻击（最多放大 4 倍，避免数值失控）
          const ratio = Math.max(1, (capHp * 1.3) / Math.max(1, st.hp), (capAtk * 1.1) / Math.max(1, st.atk));
          memberScale = scale * Math.min(4, ratio);
        }
      }
      this.monsters.push({
        kind: 'monster',
        id: `mainline_${task.id}_${index}`,
        type,
        mainlineTask: task.id,
        tierOverride,
        px: this.player.px + 26 + (index % 3) * 16,
        py: this.player.py - 12 + Math.floor(index / 3) * 16,
        homeX: this.player.px + 26 + (index % 3) * 16,
        homeY: this.player.py - 12 + Math.floor(index / 3) * 16,
        alive: true,
        wander: 0,
        scale: memberScale,
        boss: isBoss,
        seed: index + 1,
      });
    });
    this.notify('任务敌人现身，靠近与之交战！', 'quest');
  }

  // M25「守关之战」流程：先锋妖狼群 → 牧魂人主力 → 敌军从四面八方涌向烽火台
  runM25DefenseFlow() {
    const s = this.state;
    if (!s.flags.includes('m25_assault_started')) {
      this.ui.confirm(
        '狼烟冲天，号角呜咽。守关副将疾步而来，甲上带血：\n\n"壮士！敌军趁夜大举来犯，将分三波从北、南、东、西四面压向烽火狼烟台！守军折损过半，恳请留下助战！"\n\n【守关规则】烽火台耐久 200——敌军抵达后会持续攻击；若烽火台被摧毁或你力竭倒下，守关即告失败。击退全部三波敌军，落雁关便守住了！\n\n要开启守关吗？建议先补满气血与灵力。',
        () => {
          this.addFlag('m25_assault_started');
          s.counters.m25Wave = 1;
          s.counters.m25WaveKills = 0;
          s.counters.m25BeaconHp = Game.M25_BEACON_MAX_HP;
          delete s.counters.m25BeaconWarn;
          this.startM25Wave();
        },
      );
      return;
    }
    // 守关进行中：显示战况
    const wave = s.counters.m25Wave || 1;
    const remaining = (s.counters.m25WaveTotal || 0) - (s.counters.m25WaveKills || 0);
    const hp = s.counters.m25BeaconHp ?? Game.M25_BEACON_MAX_HP;
    this.ui.showNote('守关之战', remaining > 0
      ? `第 ${wave}/3 波守关战进行中——本波尚有 ${remaining} 名敌军。烽火台耐久 ${hp}/${Game.M25_BEACON_MAX_HP}，截杀逼近烽火台的敌军！`
      : '守军正在清点战果，请稍候。');
  }

  // 放出当前波次的敌军（从地图四缘入场，主动向烽火台行军并攻击）
  startM25Wave() {
    this.m25WavePending = false;
    const s = this.state;
    if (this.state.scene !== 'pass') return; // 玩家已离开落雁关：回场后由监视器/重刷逻辑接管
    const wave = s.counters.m25Wave || 1;
    const types = Game.M25_WAVES[wave - 1] || [];
    const spawns = Game.M25_ASSAULT_SPAWNS;
    let total = types.length;
    // 第一波：地图上现有的敌军（妖狼群、牧魂人、狼王等）全部加入进攻
    if (wave === 1) {
      for (const monster of this.monsters) {
        if (!monster.alive || monster.m25wave !== undefined) continue;
        monster.m25wave = 1;
        monster.homeX = Game.M25_BEACON.x;
        monster.homeY = Game.M25_BEACON.y;
        monster.wander = 0;
        monster.targetX = Game.M25_BEACON.x;
        monster.targetY = Game.M25_BEACON.y;
        monster.wait = Math.random() * 1.5;
        total += 1;
      }
    }
    s.counters.m25WaveTotal = total;
    types.forEach((type, index) => {
      const spawn = spawns[index % spawns.length];
      const monster = this.makeM25AssaultMonster({ type, x: spawn.x, y: spawn.y }, index, `_w${wave}`);
      monster.m25wave = wave;
      monster.groupId = `m25_wave_${wave}_${Math.floor(index / 3)}`;
      this.monsters.push(monster);
    });
    this.activeMainlineId = null;
    this.notify(`第 ${wave}/3 波敌军（共 ${total} 名）从四面八方压向烽火台！`, 'error');
    this.audio?.error?.();
  }

  damageM25Beacon(amount) {
    const s = this.state;
    if (!s.flags.includes('m25_assault_started')) return;
    const maxHp = Game.M25_BEACON_MAX_HP;
    s.counters.m25BeaconHp = Math.max(0, (s.counters.m25BeaconHp ?? maxHp) - amount);
    const hp = s.counters.m25BeaconHp;
    if (hp <= 0) {
      this.failM25Assault('烽火狼烟台被敌军焚毁，落雁关失守……');
      return;
    }
    const level = hp > maxHp * 0.75 ? 0 : hp > maxHp * 0.5 ? 1 : hp > maxHp * 0.25 ? 2 : 3;
    if ((s.counters.m25BeaconWarn ?? 0) < level) {
      s.counters.m25BeaconWarn = level;
      this.notify(`烽火台受损！剩余耐久 ${hp}/${maxHp}`, 'error');
      this.audio?.error?.();
    }
  }

  // 守关失败：烽火台被毁或玩家力竭——清场重来
  failM25Assault(reason) {
    if (!this.state.flags.includes('m25_assault_started')) return;
    this.monsters = this.monsters.filter((monster) => monster.m25wave === undefined && !String(monster.id || '').startsWith('m25_assault_'));
    this.state.flags = this.state.flags.filter((flag) => flag !== 'm25_assault_started');
    delete this.state.counters.m25Wave;
    delete this.state.counters.m25WaveKills;
    delete this.state.counters.m25WaveTotal;
    delete this.state.counters.m25BeaconHp;
    delete this.state.counters.m25BeaconWarn;
    if (this.m25WaveTimer) clearTimeout(this.m25WaveTimer);
    this.m25WavePending = false;
    this.spawnMonsters(); // 恢复常规野外敌军
    this.player.px = 21.5 * TILE;
    this.player.py = 15.5 * TILE;
    this.state.hp = this.maxHp;
    this.state.qi = this.maxQi;
    this.notify(`守关失败：${reason}守军重新集结。回到烽火狼烟台（按 E）可再次迎战。`, 'error');
    this.audio?.error?.();
    this.save();
  }

  // 中途离场/读档后：守关进行中则重刷当前波次剩余敌军（全部从地图四缘入场）
  respawnM25Assault() {
    const s = this.state;
    if (this.state.scene !== 'pass' || s.stage !== 26 || !s.flags.includes('m25_assault_started')) return;
    const wave = s.counters.m25Wave || 1;
    const remaining = (s.counters.m25WaveTotal || 0) - (s.counters.m25WaveKills || 0);
    if (remaining <= 0) return;
    const spawns = Game.M25_ASSAULT_SPAWNS;
    for (let i = 0; i < remaining; i++) {
      const spawn = spawns[Math.floor(Math.random() * spawns.length)];
      const monster = this.makeM25AssaultMonster(spawn, i, `_r${Date.now() % 1000}`);
      monster.m25wave = wave;
      this.monsters.push(monster);
    }
  }

  // 以场上存活敌军为准判定当前波是否清空（防止计数漂移导致波次卡死）
  checkM25WaveClear() {
    const s = this.state;
    if (s.stage !== 26 || !s.flags.includes('m25_assault_started') || this.m25WavePending) return;
    const wave = s.counters.m25Wave || 1;
    const alive = this.monsters.filter((monster) => monster.alive && monster.m25wave === wave).length;
    if (alive > 0) return;
    if (wave >= Game.M25_WAVES.length) {
      const task = MAINLINE[25];
      this.completeMainline(25);
      this.lastCompletedMainlineId = null;
      this.showMainlineCompletion(task);
      return;
    }
    s.counters.m25Wave = wave + 1;
    s.counters.m25WaveKills = 0;
    s.counters.m25WaveTotal = 0;
    this.m25WavePending = true; // 4 秒间歇期，防止监视器重复推进
    this.notify(`第 ${wave} 波敌军被击退！号角再起——`, 'quest');
    const token = (this.m25WaveToken = (this.m25WaveToken || 0) + 1);
    this.m25WaveTimer = setTimeout(() => {
      if (this.state?.flags.includes('m25_assault_started') && this.state.counters.m25Wave === wave + 1 && token === this.m25WaveToken) {
        this.startM25Wave();
      }
    }, 4000);
  }

  // 守关自愈监视器：敌军意外消失时补刷当前波剩余敌军；当前波已清则兜底推进波次
  checkM25Assault() {
    const s = this.state;
    if (this.state.scene !== 'pass' || s.stage !== 26 || !s.flags.includes('m25_assault_started')) return;
    if (this.m25WavePending || this.combat?.isOpen) return;
    const wave = s.counters.m25Wave || 1;
    const alive = this.monsters.filter((monster) => monster.alive && monster.m25wave === wave).length;
    if (alive > 0) return;
    const remaining = (s.counters.m25WaveTotal || 0) - (s.counters.m25WaveKills || 0);
    if (remaining > 0) {
      const spawns = Game.M25_ASSAULT_SPAWNS;
      for (let i = 0; i < remaining; i++) {
        const spawn = spawns[Math.floor(Math.random() * spawns.length)];
        const monster = this.makeM25AssaultMonster(spawn, i, `_x${Date.now() % 1000}`);
        monster.m25wave = wave;
        this.monsters.push(monster);
      }
      s.counters.m25WaveKills = 0;
      s.counters.m25WaveTotal = remaining;
      this.notify('号角再起——敌军援兵重新压向烽火台！', 'error');
      this.audio?.error?.();
    } else {
      this.checkM25WaveClear();
    }
  }

  // ---------------- 镇妖关守关「血色南门」（M198） ----------------
  runZaGateFlow() {
    const s = this.state;
    // 守关已完成：通关后阶段（stage 199+）顺链补结算，否则展示安魂文案
    if (s.flags.includes('mainline_198')) {
      this.ui.showNote('血色南门 · 已守住', '赤月沉入界河。南门砖上封着的百年残魂一一显形，朝你抱拳，随后散作满城灯火。\n跛脚阿翁跪坐门下，把酒洒在地上："百年了，南门头一回没破。"\n\n守关之战已完成。');
      return;
    }
    if (s.stage < 87) {
      this.ui.showNote('镇妖关南门', '门卒按刀而立："关墙重地，未奉军令不得靠近。"\n（血色南门将在击败谢无咎之后开启）');
      return;
    }
    if (this.state.flags.includes('za_assault_started')) {
      // 守关进行中：显示战况
      const remaining = (s.counters.zaWaveTotal || 0) - (s.counters.zaWaveKills || 0);
      const hp = s.counters.zaGateHp ?? Game.ZA_GATE_MAX_HP;
      this.ui.showNote('血色南门', remaining > 0
        ? `妖潮正在强攻南门——尚有 ${remaining} 名妖族，赤炎妖帅压阵。南门耐久 ${hp}/${Game.ZA_GATE_MAX_HP}，截杀逼近南门的妖军！`
        : '南门守卒正在清点战果，妖潮暂歇，请稍候。');
      return;
    }
    this.ui.confirm(
      '赤月悬在界河对岸，像一只不肯闭上的眼。守了南门四十年的跛脚阿翁拄刀而立，刀鞘上缠着褪色的红布：\n\n"赤月潮，百年一回。赤炎妖帅要踏着赤月过河——关里的人换了三代，南门砖里封着的残魂还在换，可南门没破过一次。今夜，劳你与我并肩。"\n\n【守关规则】南门耐久 260——赤炎妖帅亲率妖军自北、南、东、西四面压向南门，抵达后会持续攻门；若南门被凿穿或你力竭倒下，守关即告失败。斩妖帅、尽退妖军，镇妖关便守住了！\n\n要开启守关吗？建议先补满气血与灵力。',
      () => {
        this.addFlag('za_assault_started');
        s.counters.zaWave = 1;
        s.counters.zaWaveKills = 0;
        s.counters.zaGateHp = Game.ZA_GATE_MAX_HP;
        delete s.counters.zaGateWarn;
        this.notify('赤月东升——跛脚阿翁拔刀出鞘："妖潮来了！守住南门！"', 'error');
        this.startZaWave();
      },
    );
  }

  // 放出妖军（从地图四缘入场，主动向南门行军并攻门）
  startZaWave() {
    this.zaWavePending = false;
    const s = this.state;
    if (this.state.scene !== 'zhenyao') return; // 玩家已离场：回场后由监视器接管
    const types = Game.ZA_WAVES[0] || [];
    const spawns = Game.ZA_ASSAULT_SPAWNS;
    s.counters.zaWaveTotal = types.length;
    types.forEach((type, index) => {
      const spawn = spawns[index % spawns.length];
      const monster = this.makeZaAssaultMonster({ type, x: spawn.x, y: spawn.y }, index, `_w1`);
      monster.zawave = 1;
      monster.groupId = `za_wave_1_${Math.floor(index / 3)}`;
      this.monsters.push(monster);
    });
    this.notify('赤炎妖帅亲率妖军压境——赤月之下，南门存亡在此一战！', 'error');
    this.audio?.error?.();
  }

  damageZaGate(amount) {
    const s = this.state;
    if (!s.flags.includes('za_assault_started')) return;
    const maxHp = Game.ZA_GATE_MAX_HP;
    s.counters.zaGateHp = Math.max(0, (s.counters.zaGateHp ?? maxHp) - amount);
    const hp = s.counters.zaGateHp;
    if (hp <= 0) {
      this.failZaAssault('南门被妖军凿穿，赤月照进了关内……');
      return;
    }
    const level = hp > maxHp * 0.75 ? 0 : hp > maxHp * 0.5 ? 1 : hp > maxHp * 0.25 ? 2 : 3;
    if ((s.counters.zaGateWarn ?? 0) < level) {
      s.counters.zaGateWarn = level;
      this.notify(`南门受损！剩余耐久 ${hp}/${maxHp}${level >= 3 ? '——阿翁嘶吼："砖里的魂在撑着！快拦住它们！"' : ''}`, 'error');
      this.audio?.error?.();
    }
  }

  // 守关失败：南门被毁或玩家力竭——清场重来
  failZaAssault(reason) {
    if (!this.state.flags.includes('za_assault_started')) return;
    this.monsters = this.monsters.filter((monster) => monster.zawave === undefined && !String(monster.id || '').startsWith('za_assault_'));
    this.state.flags = this.state.flags.filter((flag) => flag !== 'za_assault_started');
    delete this.state.counters.zaWave;
    delete this.state.counters.zaWaveKills;
    delete this.state.counters.zaWaveTotal;
    delete this.state.counters.zaGateHp;
    delete this.state.counters.zaGateWarn;
    delete this.state.counters.zaBossBriefed;
    if (this.zaWaveTimer) clearTimeout(this.zaWaveTimer);
    this.zaWavePending = false;
    this.spawnMonsters(); // 恢复常规野外敌军
    this.player.px = 22.5 * TILE;
    this.player.py = 21.5 * TILE;
    this.state.hp = this.maxHp;
    this.state.qi = this.maxQi;
    this.notify(`守关失败：${reason}守军重新集结。回到镇妖关南门（按 E）可再次迎战。`, 'error');
    this.audio?.error?.();
    this.save();
  }

  // 中途离场/读档后：守关进行中则重刷当前波次剩余妖军（全部从地图四缘入场）
  respawnZaAssault() {
    const s = this.state;
    if (this.state.scene !== 'zhenyao' || !s.flags.includes('za_assault_started')) return;
    const wave = s.counters.zaWave || 1;
    const remaining = (s.counters.zaWaveTotal || 0) - (s.counters.zaWaveKills || 0);
    if (remaining <= 0) return;
    const spawns = Game.ZA_ASSAULT_SPAWNS;
    for (let i = 0; i < remaining; i++) {
      const spawn = spawns[Math.floor(Math.random() * spawns.length)];
      const monster = this.makeZaAssaultMonster(spawn, i, `_r${Date.now() % 1000}`);
      monster.zawave = wave;
      this.monsters.push(monster);
    }
  }

  // 以场上存活妖军为准判定当前波是否清空（防止计数漂移导致波次卡死）
  checkZaWaveClear() {
    const s = this.state;
    if (!s.flags.includes('za_assault_started') || this.zaWavePending) return;
    const wave = s.counters.zaWave || 1;
    const alive = this.monsters.filter((monster) => monster.alive && monster.zawave === wave).length;
    if (alive > 0) return;
    // 单波守关：妖军与妖帅尽退即守住南门
    {
      // 守关成功：标记完成并发放奖励（独立于主线 stage 链，不跳关）
      this.addFlag('mainline_198');
      this.addFlag('za_gate_defended');
      // 血色南门位于任务 85 之后：完成即把主线推进到「拒绝帝位」（stage 87），
      // 修复重演/旧存档遗留的越界 stage（如 199），确保能继续做下一条主线
      if (!this.state.flags.includes('mainline_86')) this.state.stage = 87;
      this.addLingshi(MAINLINE[198]?.lingshi || 1450);
      this.addItem('dahuan_dan', 2);
      this.heal(Math.round(this.maxHp * 0.5), Math.round(this.maxQi * 0.5));
      // 清理守关状态：恢复野怪刷新、解除攻门行军与战败分支（M198 无 stage 变化，需显式收尾）
      this.state.flags = this.state.flags.filter((flag) => flag !== 'za_assault_started');
      delete s.counters.zaWave;
      delete s.counters.zaWaveKills;
      delete s.counters.zaWaveTotal;
      delete s.counters.zaGateHp;
      delete s.counters.zaGateWarn;
      delete s.counters.zaBossBriefed;
      if (this.zaWaveTimer) clearTimeout(this.zaWaveTimer);
      this.zaWavePending = false;
      this.spawnMonsters();
      this.notify('赤月沉入界河——南门守住了！阿翁把酒洒在砖缝里："百年了，南门头一回没破。"\n奖励：修为 +3200、灵石 +1450、大还丹 ×2', 'quest');
      // 守关结算弹窗：提示下一条主线（正常流程即「拒绝帝位」）
      const nextTask = this.nextMainlineTask(85);
      const nextText = nextTask
        ? `\n\n下一目标：前往${nextTask.sceneName}·${nextTask.location}，完成「${nextTask.title}」。`
        : '';
      setTimeout(() => {
        this.notify(
          `血色南门·已守住：赤月沉入界河，百年残魂朝你抱拳后散作灯火。奖励：修为 +3200、灵石 +1450、大还丹 ×2${nextText}`,
          'quest',
        );
      }, 260);
      this.audio?.levelup?.();
      this.save();
      return;
    }
  }

  // 守关自愈监视器：妖军意外消失时补刷当前波剩余妖军；当前波已清则兜底推进波次
  checkZaAssault() {
    const s = this.state;
    if (this.state.scene !== 'zhenyao' || !s.flags.includes('za_assault_started')) return;
    if (this.zaWavePending || this.combat?.isOpen) return;
    const wave = s.counters.zaWave || 1;
    const alive = this.monsters.filter((monster) => monster.alive && monster.zawave === wave).length;
    if (alive > 0) return;
    const remaining = (s.counters.zaWaveTotal || 0) - (s.counters.zaWaveKills || 0);
    if (remaining > 0) {
      const spawns = Game.ZA_ASSAULT_SPAWNS;
      for (let i = 0; i < remaining; i++) {
        const spawn = spawns[Math.floor(Math.random() * spawns.length)];
        const monster = this.makeZaAssaultMonster(spawn, i, `_x${Date.now() % 1000}`);
        monster.zawave = wave;
        this.monsters.push(monster);
      }
      s.counters.zaWaveKills = 0;
      s.counters.zaWaveTotal = remaining;
      this.notify('骨铃声再起——妖潮援兵重新压向南门！', 'error');
      this.audio?.error?.();
    } else {
      this.checkZaWaveClear();
    }
  }

  // 妖帅入视野才登场：赤炎妖帅首次进入玩家视野时弹出嚣张对白（之后才开战）
  checkZaBossReveal() {
    const s = this.state;
    if (this.state.scene !== 'zhenyao' || !s.flags.includes('za_assault_started')) return;
    if (s.counters.zaBossBriefed) return;
    if (this.combat?.isOpen || this.dialogue?.isOpen || this.ui?.panelOpen) return;
    const boss = this.monsters.find((monster) => monster.alive && monster.zawave === 1 && MONSTERS[monster.type]?.boss);
    if (!boss) return;
    const margin = TILE * 2; // 视野外留一档余量，走入画面边缘即触发
    if (
      boss.px < this.camera.x - margin ||
      boss.px > this.camera.x + 384 + margin ||
      boss.py < this.camera.y - margin ||
      boss.py > this.camera.y + 216 + margin
    ) return;
    s.counters.zaBossBriefed = true;
    this.ui.showNote(
      '赤炎妖帅 · 临关',
      '赤色身影踏着赤月而来，甲胄上还淌着未干的血。赤炎妖帅俯视着南门，笑意像刀：\n\n'
        + '"守了四十年的老瘸子，这回又找了个送死的？\n'
        + '南门砖里那点残魂，我一根指头就能捏碎。\n'
        + '今夜我要的不是破关——是把你们的灯，一盏一盏，掐灭在你们眼前。"',
    );
    this.audio?.error?.();
  }

  // 主线任务的额外奖励：宝石必给，偶数任务送丹药，首领任务送兵器
  // 任务奖励最多高于任务所在地图一个阶位（如四阶地图任务有概率出五阶兵器）
  // 约三分之一的任务额外赠一件同阶套装护具（结果确定，展示与实际一致）
  mainlineBonus(task) {
    const taskTier = Math.min(9, itemTierForRealm(mainlineTaskTier(task.id)) + 1);
    // 实际发奖不超过玩家当前大境界 +1，避免低境界提前拿到高阶套装
    const tier = Math.min(taskTier, this.rewardTierCap(true));
    const pills = pillsOfTier(tier);
    const weapons = heroWeaponsOfTier(tier);
    const armors = armorsOfTier(tier);
    const requestedArmorId = task.id % 3 === 0 && armors.length ? armors[task.id % armors.length] : null;
    const armor = requestedArmorId ? this.resolveRewardArmor(requestedArmorId, tier) : null;
    return {
      tier,
      gemId: gemForTier(tier),
      gemCount: task.boss ? 3 : 1,
      pillId: pills.length ? pills[task.id % pills.length] : null,
      pillCount: 2,
      weaponId: weapons.length ? weapons[task.id % weapons.length] : null,
      armorId: armor?.id || null,
    };
  }

  completeMainline(id) {
    const task = getMainlineTask(this.state.stage);
    if (!task || task.id !== id) return null;
    this.addFlag(task.flag);
    if (task.item) this.addItem(task.item, 1);
    if (task.skill && this.learnSkill(task.skill)) this.notify(`习得 ${SKILLS[task.skill].name}`, 'level');
    this.addLingshi(task.lingshi);
    const bonus = this.mainlineBonus(task);
    if (bonus.gemId) this.addItem(bonus.gemId, bonus.gemCount);
    if (task.id % 2 === 0 && bonus.pillId) this.addItem(bonus.pillId, bonus.pillCount);
    if (task.boss && bonus.weaponId) this.progression.addWeapon(bonus.weaponId);
    if (bonus.armorId) this.progression.addArmor(bonus.armorId);
    // 功法秘笈：普通任务两成、首领任务四成五、隐藏探索类任务七成概率获得
    const mijiChance = task.boss ? 0.45 : HIDDEN_TASK_IDS.has(task.id) ? 0.7 : 0.2;
    if (MIJI_LIST.length && Math.random() < mijiChance) {
      const owned = new Set(Object.keys(MIJI_OF).filter((skill) => this.state.skills.includes(skill)));
      const pool = MIJI_LIST.filter((skill) => !owned.has(skill));
      const pick = (pool.length ? pool : MIJI_LIST)[Math.floor(Math.random() * (pool.length || MIJI_LIST.length))];
      const mijiId = MIJI_OF[pick];
      this.addItem(mijiId, 1);
      this.notify(`获得功法秘笈「${itemName(mijiId)}」×1`, 'item');
    }
    // 纯修为驱动：主线任务不再直接提升境界，境界由玩家积攒修为后突破获得
    this.heal(Math.round(this.maxHp * 0.35), Math.round(this.maxQi * 0.35));
    const clearedNow = id === FINAL_MAINLINE_ID;
    if (clearedNow) this.state.gameCleared = true;
    this.setStage(this.state.stage + 1);
    this.activeMainlineId = null;
    this.lastCompletedMainlineId = id;
    this.save();
    // 通关瞬间即弹出通关画面（托管下同样生效）；延迟到战斗结算与存档之后
    if (clearedNow) setTimeout(() => this.showGameCleared(), 700);
    return task;
  }

  showMainlineCompletion(task) {
    if (task.final || this.state.gameCleared) {
      this.showGameCleared();
      return;
    }
    const next = getMainlineTask(this.state.stage);
    const bonus = this.mainlineBonus(task);
    const reward = [
      `灵石 +${task.lingshi}`,
      task.item ? `${itemName(task.item)} ×1` : '',
      task.skill ? `习得 ${SKILLS[task.skill]?.name || task.skill}` : '',
      bonus.gemId ? `${itemName(bonus.gemId)} ×${bonus.gemCount}` : '',
      task.id % 2 === 0 && bonus.pillId ? `${itemName(bonus.pillId)} ×${bonus.pillCount}` : '',
      task.boss && bonus.weaponId ? `兵器「${WEAPONS[bonus.weaponId]?.name || bonus.weaponId}」×1` : '',
      bonus.armorId ? `护具「${ARMORS[bonus.armorId]?.name || bonus.armorId}」×1` : '',
    ].filter(Boolean).join(' · ');
    const nextText = next
      ? ` 下一目标：前往${next.sceneName}·${next.location}，完成「${next.title}」。`
      : ' 恭喜你已通关。';
    // 任务完成只走轻提示，不再弹确认面板打断节奏
    this.notify(`${task.tag}·${task.title} 完成！奖励：${reward}。${nextText}`, 'quest');
  }

  // 剧情交互物的副作用；返回 undefined 时回退到普通文本展示
  decorScript(key, title) {
    const s = this.state;
    const text = (body) => this.ui.showNote(title || '此处', body);
    if (key === 'sect_board') {
      this.ui.openPanel('bounty');
      return true;
    }
    if (key === 'alchemy_hall') {
      this.ui.openPanel('alchemy');
      return true;
    }
    if (key === 'formation_hall') {
      this.ui.openPanel('formation');
      return true;
    }
    if (key === 'forge_hall') {
      this.ui.openPanel('forge');
      return true;
    }
    if (key === 'tribulation_altar') {
      this.openTribulationAltar();
      return true;
    }
    if (key === 'capital_wall_lamp') {
      // 皇城支线「宫墙下的旧灯」：取灯
      if ((s.side.pri_letter || 0) !== 1) return undefined;
      if (s.flags.includes('pri_lamp_taken')) {
        text('墙根下只剩一圈浅浅的灯油印。');
        return true;
      }
      this.addFlag('pri_lamp_taken');
      this.addItem('zhaoning_deng', 1);
      text('你撬开墙根那块松动的砖，里面裹着一盏小小的旧灯。\n灯罩上刻着一个「霜」字，灯芯早已冷透，掌心贴上去却有一点余温。\n\n把灯带回给宫墙守卫韩七吧。');
      return true;
    }
    if (key === 'm22_dock') {
      if (s.stage !== 23 || s.flags.includes('m22_clue_dock')) return undefined;
      this.collectM22Clue('m22_clue_dock');
      text('船工压低声音：昨夜那艘货船没有船工，却自己升起了帆。\n你在舱底摸到半张烧焦的拓片，上面印着幽冥剑宗的徽记。');
      return true;
    }
    if (key === 'm22_stele') {
      if (s.stage !== 23 || s.flags.includes('m22_clue_stele')) return undefined;
      this.collectM22Clue('m22_clue_stele');
      text('拓碑人掀开头巾，鬓角已是一片霜白。\n“碑上的字，一夜之间全变成了剑修的名字。”他递来一张新拓的残片。');
      return true;
    }
    if (key === 'm22_lake') {
      if (s.stage !== 23 || s.flags.includes('m22_clue_lake')) return undefined;
      this.collectM22Clue('m22_clue_lake');
      text('栈桥下浮起一盏无人河灯，灯底压着第三张残记拓片。\n三处线索的徽记完全相同——所有失踪者，都在追查同一件事。');
      return true;
    }
    if (key === 'pass_defense') {
      // M25「守关之战」剧情交互物：任务进行时由 handleMainlineDecor 接管
      if (s.flags.includes('mainline_25')) {
        text('烽火台安静下来，焦黑的旗杆旁堆着敌军遗甲。\n守关副将朝你抱拳："那一夜若非壮士驰援，落雁关早已破了。"\n\n守关之战已完成。');
        return true;
      }
      if (s.stage < 26) {
        text('烽火台上守卒按刀而立："小兄弟，这是军务重地，闲人免进。"\n（守关之战将在「边城剑冢疑云」之后开启）');
        return true;
      }
      return undefined;
    }
    if (key === 'za_gate') {
      // M198「血色南门」：守关流程各状态（未开启/进行中/已完成/未解锁）由 runZaGateFlow 接管
      this.runZaGateFlow();
      return true;
    }
    if (key === 'm23_lamp_nest') {
      if (s.stage === 24 && !s.flags.includes('lamp_nest_found')) {
        const remaining = Math.max(0, 2 - (s.counters.m23HunshiKills || 0));
        if (!s.flags.includes('m23_fight_started')) {
          this.ui.confirm(
            '石龛后藏着数十盏青灯，两名魂灯侍者正把新采的魂推入灯阵。\n\n要闯入灯巢吗？此地阴气沉重，建议先补满气血与灵力。',
            () => {
              this.addFlag('m23_fight_started');
              this.startM23Encounter();
            },
          );
        } else {
          this.startM23Encounter(remaining);
        }
        return true;
      }
      if (s.flags.includes('lamp_nest_found')) {
        text('灯巢已经熄灭。石龛上留下两道剑痕，失踪的少年剑修孟迟已经获救。\n苏清漪的残魂仍在一盏青灯中哼着那支调子。下一步是前往落雁关。');
        return true;
      }
      return undefined;
    }
    if (key === 'duanbei') {
      if (s.stage === 12) {
        this.addFlag('midtomb_open');
        this.addFlag('stele_insight');
        this.setStage(13);
        text(
          '碑上刻着三十年前的封冢实录：\n「七十二人入，三十九人出。」\n碑尾有人以新剑痕补了四个字：\n「非其所愿。」\n碑后，一道石门无声地开了。',
        );
        return true;
      }
      return undefined;
    }
    if (key === 'soul_lamp') {
      if (s.stage === 14 && !s.flags.includes('soul_lamp_found')) {
        this.addFlag('soul_lamp_found');
        this.addItem('dengsui_canpian', 1);
        this.notify('获得 灯穗残片 ×1', 'item');
        this.setStage(15);
        text(
          '青灯焰心，蜷着一缕微弱的白影。\n你靠近时，耳边响起极轻的哼唱——\n与苏清月哼的调子，一模一样。\n灯身刻着幽冥剑宗的徽记。\n你扯下一截灯穗，记下了这盏灯。',
        );
        return true;
      }
      if (s.flags.includes('soul_lamp_found')) {
        text('青灯依旧。焰心那缕白影，安静得像睡着了。\n（或许有办法把她带出去。）');
        return true;
      }
      return undefined;
    }
    if (key === 'relic_lu') {
      if (s.stage === 16 && !s.flags.includes('relic_lu')) {
        this.addFlag('relic_lu');
        this.addItem('lu_qing_sword', 1);
        this.notify('获得 陆青旧剑 ×1', 'item');
        this.checkRelics();
        text('旧剑的剑柄缠着褪色的红绳，靠近剑镡处有一道新斩出的缺口。\n三十年前，陆青便是握着这柄剑走进剑冢。');
        return true;
      }
      return undefined;
    }
    if (key === 'relic_lin') {
      if (s.stage === 16 && !s.flags.includes('relic_lin')) {
        this.addFlag('relic_lin');
        this.addItem('lin_che_sword', 1);
        this.notify('获得 林澈断剑 ×1', 'item');
        this.checkRelics();
        text('断剑的断口平整，剑脊上却留着三道交错剑痕。\n它不是被敌人斩断的，而是替人挡下了最后一击。');
        return true;
      }
      return undefined;
    }
    if (key === 'relic_letter') {
      if (s.stage === 16 && !s.flags.includes('relic_letter')) {
        this.addFlag('relic_letter');
        this.addItem('qingyi_letter', 1);
        this.notify('获得 未寄出的家书 ×1', 'item');
        this.checkRelics();
        text('信封上写着「清月亲启」，墨迹被水汽洇开了一角。\n信里只有一句：「若我没有回来，别替我恨那座山。」');
        return true;
      }
      return undefined;
    }
    return undefined;
  }

  collectM22Clue(flag) {
    if (this.state.stage !== 23 || this.state.flags.includes(flag)) return;
    this.addFlag(flag);
    this.addItem('canji_tuopian', 1);
    this.notify('获得 残记拓片 ×1', 'item');
    const clues = ['m22_clue_dock', 'm22_clue_stele', 'm22_clue_lake'];
    const count = clues.filter((id) => this.state.flags.includes(id)).length;
    if (count >= 3) {
      this.addFlag('m22_complete');
      this.setStage(24);
    } else {
      this.notify(`失踪案线索：${count}/3`, 'quest');
    }
    this.ui?.updateQuestTracker(this);
    this.save();
  }

  checkRelics() {
    const need = ['relic_lu', 'relic_lin', 'relic_letter'];
    if (need.every((f) => this.state.flags.includes(f))) {
      this.setStage(17);
    }
  }

  // ---------------- 时间 / 成长 ----------------
  advanceTime(minutes) {
    this.state.minutes += minutes;
    while (this.state.minutes >= 1440) {
      this.state.minutes -= 1440;
      this.state.day += 1;
      this.state.aiGreetings = {};
    }
    this.syncNpcVisibility();
    if (this.state.scene === 'cave' && this.state.stage === 9 && isNight(this.state.minutes)) {
      this.setStage(10);
    }
    this.ui?.updateHUD(this);
  }

  // 大境界圆满后必须先渡劫，或混沌金丹任务已接取：修为停在当前门槛，不再溢出。
  // 其它非渡劫的小境界仍允许保留溢出修为，供连续自动破境使用。
  expGate(state = this.state) {
    if (!state) return null;
    const need = REALMS[state.realm]?.need || 0;
    if (need <= 0 || (Number(state.exp) || 0) < need) return null;
    if (this.isMajorTribulationRealm(state.realm) || (state.realm === 17 && state.side?.chaos === 1)) {
      return { need, targetRealm: state.realm + 1 };
    }
    return null;
  }

  addExp(amount, silent = false) {
    if (!this.state || !amount) return 0;
    const before = Number(this.state.exp) || 0;
    const gate = this.expGate(this.state);
    if (gate) {
      this.ui?.updateHUD(this);
      return 0;
    }
    const need = REALMS[this.state.realm].need;
    let gain = amount;
    // 一次性奖励跨过渡劫或混沌金丹门槛时，只保留到圆满所需的部分，避免溢出后连续跳级。
    const breakthroughGate = this.isMajorTribulationRealm(this.state.realm)
      || (this.state.realm === 17 && this.state.side?.chaos === 1);
    if (breakthroughGate && need > 0 && before < need) {
      gain = Math.max(0, Math.min(amount, need - before));
    }
    if (gain <= 0) return 0;
    this.state.exp = before + gain;
    if (!silent) this.notify(`修为 +${gain}`, 'level');
    if (need > 0 && before < need && this.state.exp >= need) {
      const tribulationGate = this.isMajorTribulationRealm(this.state.realm);
      const tip = tribulationGate
        ? '修为已至大境圆满，请回太虚山门西北渡劫台渡雷劫；渡劫前修为不再增长，同伴历练也会暂停。'
        : this.canTiandaoFoundation?.()
          ? '修为已至圆满，请回太虚山门请玄机老人护法筑基。'
          : this.canChaosGoldenCore?.()
            ? '修为已至筑基九重圆满，请回剑冢·内冢右上角找混沌道人凝成混沌金丹。'
            : '修为已至瓶颈，即将自动破境。';
      this.notify(tip, 'quest');
    }
    this.ui?.updateHUD(this);
    return gain;
  }

  gainExp(amount, silent = false) {
    return this.addExp(amount, silent);
  }

  // 任务奖励不再提供修为：主线、悬赏、支线与剧情奖励只发灵石/物品/功法，
  // 修为只能通过战斗（刷怪、首领战）与打坐等途径积累。保留此入口以兼容
  // 既有剧情脚本的调用，一律不增长修为。
  addQuestExp() {
    return 0;
  }

  addItem(id, count = 1) {
    if (!this.state || !ITEMS[id] || !Number.isInteger(count) || count <= 0) return;
    this.state.items[id] = (this.state.items[id] || 0) + count;
    if (this.state.items[id] <= 0) delete this.state.items[id];
    // 传承功法入手，立即参悟本命绝学
    for (const skillId of this.syncHeroSkills()) {
      this.notify(`研读传承功法，习得绝学「${SKILLS[skillId].name}」！`, 'level');
    }
    this.ui?.updateHUD(this);
  }

  removeItem(id, count = 1) {
    if (!this.state || !ITEMS[id] || !Number.isInteger(count) || count <= 0) return false;
    if ((this.state.items[id] || 0) < count) return false;
    this.state.items[id] -= count;
    if (this.state.items[id] <= 0) delete this.state.items[id];
    this.ui?.updateHUD(this);
    return true;
  }

  itemCount(id) {
    return this.state?.items?.[id] || 0;
  }

  addLingshi(amount) {
    this.state.lingshi = Math.max(0, this.state.lingshi + amount);
    this.ui?.updateHUD(this);
  }

  notify(text, kind = 'info') {
    this.ui?.toast(text, kind);
  }

  heal(hp, qi) {
    this.state.hp = clamp(this.state.hp + hp, 0, this.maxHp);
    this.state.qi = clamp(this.state.qi + qi, 0, this.maxQi);
    this.ui?.updateHUD(this);
  }

  useItem(id) {
    const item = ITEMS[id];
    if (!item || !item.usable) return { ok: false, message: '此物无法直接使用。' };
    if (this.itemCount(id) <= 0) return { ok: false, message: '身上没有这件物品。' };
    const restoresHp = this.pillRestores(item, 'hp');
    const restoresQi = this.pillRestores(item, 'qi');
    const hpFull = !restoresHp || this.state.hp >= this.maxHp;
    const qiFull = !restoresQi || this.state.qi >= this.maxQi;
    if (hpFull && qiFull && !item.buff) return { ok: false, message: '气血与灵力皆满，不必浪费丹药。' };
    this.removeItem(id, 1);
    const gain = this.pillGain(item);
    const hpBefore = this.state.hp;
    const qiBefore = this.state.qi;
    if (gain.hp) this.state.hp = clamp(this.state.hp + gain.hp, 0, this.maxHp);
    if (gain.qi) this.state.qi = clamp(this.state.qi + gain.qi, 0, this.maxQi);
    const hpGain = Math.round(this.state.hp - hpBefore);
    const qiGain = Math.round(this.state.qi - qiBefore);
    if (item.buff) {
      this.state.progression.buffs = this.state.progression.buffs.filter((buff) => buff.id !== item.buff.id);
      this.state.progression.buffs.push({ ...item.buff });
    }
    this.audio.heal();
    this.notify(`服下 ${item.name}`, 'item');
    this.ui?.updateHUD(this);
    this.save();
    const restored = [hpGain > 0 ? `气血 +${hpGain}` : '', qiGain > 0 ? `灵力 +${qiGain}` : ''].filter(Boolean).join('，');
    return { ok: true, message: `服下 ${item.name}${restored ? `，${restored}` : ''}。`, hpGain, qiGain };
  }

  // 本命功法：前四道按境界解锁，后两道需持有传承功法
  syncHeroSkills(state = this.state) {
    if (!state) return [];
    const hero = HEROES[state.hero] || HEROES[DEFAULT_HERO];
    const unlocked = [];
    for (const entry of hero.skills) {
      const skill = SKILLS[entry.id];
      if (!skill) continue;
      const available = entry.book
        ? (Number(state.items?.[entry.book]) || 0) > 0 || (state.flags || []).includes(`skill_${entry.id}`)
        : state.realm >= (entry.realm || 0);
      if (!available || state.skills.includes(entry.id)) continue;
      state.skills.push(entry.id);
      unlocked.push(entry.id);
      if (skill.type !== 'passive' && !state.equippedSkills.includes(entry.id) && state.equippedSkills.length < 6) {
        state.equippedSkills.push(entry.id);
      }
    }
    return unlocked;
  }

  learnSkill(id) {
    if (!SKILLS[id]) return false;
    if (this.state.skills.includes(id)) return false;
    this.state.skills.push(id);
    if (SKILLS[id].type !== 'passive' && this.getEquippedSkills().length < 6) {
      this.state.equippedSkills.push(id);
    }
    this.save();
    return true;
  }

  getEquippedSkills() {
    return (this.state?.equippedSkills || [])
      .filter((id) => this.state.skills.includes(id) && SKILLS[id]?.type !== 'passive')
      .slice(0, 6);
  }

  setSkillEquipped(id, on) {
    const skill = SKILLS[id];
    if (!skill || !this.state?.skills.includes(id) || skill.type === 'passive') return false;
    const equipped = this.getEquippedSkills();
    if (on && !equipped.includes(id) && equipped.length >= 6) {
      this.notify('最多装配六个战斗技能，请先卸下一个。', 'error');
      return false;
    }
    this.state.equippedSkills = on
      ? [...equipped, id]
      : equipped.filter((skillId) => skillId !== id);
    this.save();
    return true;
  }

  addFlag(flag) {
    if (!flag) return;
    if (!this.state.flags.includes(flag)) {
      this.state.flags.push(flag);
      this.syncNpcVisibility();
      this.ui?.updateQuestTracker(this);
      this.save();
    }
  }

  hasFlag(flag) {
    return this.state.flags.includes(flag);
  }

  setStage(stage) {
    if (!this.state) return;
    if (stage <= this.state.stage) return;
    this.state.stage = stage;
    const info = STAGES[stage];
    if (info) this.notify(`任务更新：${info.title}`, 'quest');
    if (stage >= 5) {
      this.monsters = this.monsters.filter((monster) => monster.type !== 'jiankui');
    }
    this.syncNpcVisibility();
    this.spawnMonsters({ preserveEncounters: true, combatOnly: true });
    // 重建时仍可按旧队伍关系保留同伴；完成后再解除旧任务标记，
    // 避免这些残留单位被重复当作当前任务目标结算。
    for (const monster of this.monsters || []) {
      if (monster.mainlineTask != null && monster.mainlineTask < stage) {
        monster.mainlineTask = null;
        monster.quest = false;
      }
    }
    this.ui?.updateQuestTracker(this);
    this.ui?.updateHUD(this);
    this.save();
  }

  // 修为足够时自动破境：任何模式下都无需玩家手动操作（留冷却避免连续失败）
  tryAutoBreakthrough(dt) {
    this.autoBreakCd = Math.max(0, (this.autoBreakCd || 0) - dt);
    if (!this.state || this.state.gameCleared) return;
    const realm = REALMS[this.state.realm];
    if (!realm || realm.need <= 0 || this.state.exp < realm.need) return;
    if (this.state.hp <= this.maxHp * 0.4) return;
    if (this.autoBreakCd > 0) return;
    // 大境界关卡（金丹九重起）只能回渡劫台战胜雷劫化身，不自动破境
    if (this.isMajorTribulationRealm(this.state.realm)) return;
    // 已接取天道道基的玩家，筑基必须回玄机老人处由其护法完成，不自动破境
    if (this.canTiandaoFoundation()) return;
    // 已接取混沌金丹的玩家，金丹必须回剑冢内冢由混沌道人护法凝成
    if (this.canChaosGoldenCore()) return;
    this.autoBreakCd = 3;
    this.breakthrough();
  }

  // 天道道基任务进行中且当前为炼气九重圆满：筑基被锁定，需找玄机老人护法
  canTiandaoFoundation() {
    if (!this.state || this.state.realm !== 8) return false;
    return (this.state.side?.tiandao || 0) === 1;
  }

  // 混沌金丹：只锁定筑基九重 → 金丹一重；未接取或已完成均按普通突破处理。
  canChaosGoldenCore() {
    if (!this.state || this.state.realm !== 17) return false;
    return (this.state.side?.chaos || 0) === 1;
  }

  chaosCoreReady() {
    if (!this.state || (this.state.side?.chaos || 0) !== 1) return false;
    if (this.state.realm < 17) return false;
    return this.state.realm > 17 || (Number(this.state.exp) || 0) >= (REALMS[17]?.need || 0);
  }

  // 混沌道人护法凝丹：允许在金丹一重的旧异常状态下补做，不重复扣境界或修为。
  completeChaosGoldenCore() {
    const s = this.state;
    if (!s || (s.side?.chaos || 0) !== 1 || !this.chaosCoreReady()) return false;
    const need = REALMS[17]?.need || 0;
    if (s.realm === 17) {
      s.exp = Math.max(0, (Number(s.exp) || 0) - need);
      s.realm = 18;
    }
    s.side.chaos = 2;
    this.addFlag('chaos_golden_core');
    const newSkills = this.syncHeroSkills();
    s.hp = this.maxHp;
    s.qi = this.maxQi;
    this.notify('混沌金丹凝成！气血、灵力、攻击、防御 +2%', 'level');
    for (const id of newSkills) this.notify(`境界精进，悟得「${SKILLS[id].name}」！`, 'level');
    this.audio?.levelup();
    this.burst(this.player.px, this.player.py - 14, '#b894e8', 36);
    this.ui?.updateHUD(this);
    this.ui?.updateQuestTracker?.(this);
    this.save();
    return true;
  }

  // 玄机老人护法筑基：不做成功率判定，直接踏入筑基一重并凝成天道道基
  completeTiandaoFoundation() {
    if (!this.canTiandaoFoundation()) return false;
    const need = REALMS[8].need;
    if (this.state.exp < need) {
      this.notify(`修为尚未圆满（${this.state.exp} / ${need}），无法筑基。`, 'error');
      return false;
    }
    this.state.exp -= need;
    this.state.realm = 9;
    this.state.side.tiandao = 2;
    this.addFlag('tiandao_daoji');
    const newSkills = this.syncHeroSkills();
    this.state.hp = this.maxHp;
    this.state.qi = this.maxQi;
    this.notify('天道筑基成功！破境成功率 +5%，气血、灵力、攻击、防御 +5%', 'level');
    for (const id of newSkills) this.notify(`境界精进，悟得「${SKILLS[id].name}」！`, 'level');
    this.audio?.levelup();
    this.burst(this.player.px, this.player.py - 14, '#e8cf9a', 30);
    this.ui?.updateHUD(this);
    this.ui?.updateQuestTracker?.(this);
    this.save();
    return true;
  }

  // 破境成功率：悟性为基础，天道道基额外 +5%（可至上限 100%）
  breakthroughChance() {
    if (!this.state) return 0;
    let chance = clamp(0.72 + (this.state.wits - 5) * 0.04, 0.45, 0.95);
    if (this.state.flags?.includes('tiandao_daoji')) chance = Math.min(1, chance + 0.05);
    return chance;
  }

  // 大境界关卡：当前为某一大境九重（realm % 9 === 8）且下一大境从元婴起（realm >= 26）。
  // 金丹九重（26）→ 元婴一重（27）是第一场雷劫；此后化神、炼虚……大帝皆需渡劫。
  isMajorTribulationRealm(realm = this.state?.realm) {
    return Number.isInteger(realm) && realm >= 26 && realm < REALMS.length - 1 && realm % 9 === 8;
  }

  // 当前等待渡雷劫的目标境界（如 26 → 元婴一重 27）；非大境界关卡返回 null
  tribulationTarget() {
    if (!this.state) return null;
    if (!this.isMajorTribulationRealm(this.state.realm)) return null;
    const need = REALMS[this.state.realm].need;
    if ((this.state.exp || 0) < need) return null;
    return this.state.realm + 1;
  }

  // 渡劫台交互：查看可渡境界并开始挑战
  openTribulationAltar() {
    const s = this.state;
    if (!s) return;
    if (s.scene !== 'sect') {
      this.notify('只有太虚山门的渡劫台能引动天劫。', 'error');
      return;
    }
    const target = this.tribulationTarget();
    if (this.pendingTribulation) {
      this.notify('雷云已聚，渡劫不可半途而废。', 'quest');
      return;
    }
    if (target === null) {
      const atGate = this.isMajorTribulationRealm(s.realm);
      const need = REALMS[s.realm]?.need || 0;
      this.ui?.showNote?.(
        '渡劫台',
        atGate
          ? `你需先将修为攒至圆满（${Math.floor(s.exp || 0)} / ${need}），方可引动${REALMS[s.realm + 1]?.name || '下一大境'}雷劫。\n\n雷劫化身拥有该大境九重巅峰的修为（例如元婴雷劫即元婴九重、化神雷劫即化神九重），唯有战胜它才能晋升。渡劫失败不会损失修为，但会重伤退场。`
          : '渡劫台位于太虚山门西北后山，专为跨过生死大关而设。\n\n金丹九重圆满之后，元婴、化神、炼虚、合体、大乘、准帝、大帝每一次大境界突破，都必须在此引动雷劫并战胜雷劫化身。大境界无法自行突破。',
      );
      return;
    }
    const targetName = REALMS[target]?.name || '新境界';
    const prevName = REALMS[s.realm]?.name || '';
    this.ui?.confirm?.(
      `${prevName}圆满，可引动「${targetName}雷劫」。\n雷劫化身将以${REALMS[this.tribulationPeakRealm(target)].name}（该大境巅峰）的修为现身，战胜它即可踏入${targetName}。\n\n渡劫失败不扣修为，但会重伤并被送回青云村；可准备好丹药、装备、阵法与同伴后再来。是否现在开始？`,
      () => this.startTribulation(target),
      () => {},
    );
  }

  // 开始渡劫：在渡劫台召出目标境界的雷劫化身（临时敌人，不进入普通刷怪列表）
  startTribulation(targetRealm) {
    if (!this.state || this.pendingTribulation) return false;
    const expected = this.tribulationTarget();
    if (expected === null || targetRealm !== expected) {
      this.notify('修为尚未圆满，雷劫不会降临。', 'error');
      return false;
    }
    if (this.state.scene !== 'sect') {
      this.notify('需回到太虚山门渡劫台方可引动天劫。', 'error');
      return false;
    }
    const targetName = REALMS[targetRealm].name;
    this.pendingTribulation = { targetRealm, startedAt: Date.now() };
    this.save();
    this.notify(`天劫降临！${targetName}雷劫化身自雷海中现身。`, 'error');
    this.audio?.whoosh?.();
    const px = this.player.px + 26;
    const py = this.player.py - 8;
    const tribMonster = {
      kind: 'monster',
      id: `tribulation_${targetRealm}`,
      type: 'leijie',
      name: `${targetName}雷劫化身`,
      intro: `雷云撕裂，${targetName}雷劫化身踏着电光落下。它的修为已达${REALMS[this.tribulationPeakRealm(targetRealm)].name}（该大境巅峰）——此战，只能胜，不能败。`,
      px,
      py,
      homeX: px,
      homeY: py,
      alive: true,
      wander: 0,
      seed: 99,
      // 雷劫化身：按该大境九重巅峰生成
      tribulationRealm: targetRealm,
      tierOverride: this.tribulationPeakRealm(targetRealm),
      scale: 1,
      boss: true,
    };
    if (this.state.combatMode === 'action') {
      // 自由战斗：雷劫化身直接出现在渡劫台上，用即时战斗结算，不弹回合对战界面
      const stats = this.tribulationStats(targetRealm);
      tribMonster.freeStats = stats;
      tribMonster.mapHp = stats.hp;
      tribMonster.mapMaxHp = stats.hp;
      tribMonster.atkTimer = 1.2;
      this.monsters.push(tribMonster);
      this.activeEnemy = tribMonster;
      this.encounterCooldown = 0;
      this.ui?.updateHUD?.(this);
      this.notify('雷劫化身已落下，近身迎战！', 'error');
    } else {
      this.startCombat(tribMonster);
    }
    return true;
  }

  // 雷劫化身的实时属性：按目标大境界的最高等级（九重巅峰）生成。
  // 元婴保持原强度；化神开始增强，炼虚起再叠加一层后期雷劫成长。
  tribulationPeakRealm(targetRealm) {
    const target = Number.isInteger(targetRealm) ? targetRealm : (this.pendingTribulation?.targetRealm ?? (this.state?.realm || 0) + 1);
    return clamp(Math.floor(target / 9) * 9 + 8, 0, REALMS.length - 1);
  }

  tribulationStats(realm = this.pendingTribulation?.targetRealm) {
    const target = Number.isInteger(realm) ? realm : (this.state?.realm || 0) + 1;
    const peak = this.tribulationPeakRealm(target);
    const base = monsterStats(MONSTERS.leijie, peak, 1, difficultyOf(this.state));
    // 地狱难度的大境界渡劫适当容错：雷劫化身气血、防御各降低一成，攻击不变。
    // 只作用于渡劫化身；普通怪物仍使用完整的地狱难度倍率。
    const hellMercy = difficultyOf(this.state) === 'hell' ? 0.9 : 1;
    // target 27=元婴，36=化神；化神为第 1 档，大帝 target 81 为第 6 档。
    const tribulationTier = target >= 36 ? Math.floor((target - 36) / 9) + 1 : 0;
    const attackScale = target >= 36 ? 1.15 + (tribulationTier - 1) * 0.05 : 1;
    const hpScale = target >= 36 ? 1.25 + (tribulationTier - 1) * 0.05 : 1;
    const defScale = target >= 36 ? 1.1 : 1;
    // 炼虚（target 45）起额外累进，每一大境都比上一劫更凶险；化神仍沿用原曲线。
    const lateTier = target >= 45 ? Math.floor((target - 45) / 9) + 1 : 0;
    const lateAttackScale = attackScale * (lateTier ? 1.18 + (lateTier - 1) * 0.06 : 1);
    const lateHpScale = hpScale * (lateTier ? 1.25 + (lateTier - 1) * 0.08 : 1);
    const lateDefScale = defScale * (lateTier ? 1.15 + (lateTier - 1) * 0.04 : 1);
    return {
      ...base,
      atk: Math.max(1, Math.round(base.atk * lateAttackScale)),
      hp: Math.max(1, Math.round(base.hp * lateHpScale * hellMercy)),
      def: Math.max(1, Math.round(base.def * lateDefScale * hellMercy)),
      level: peak,
      exp: 0,
      power: 1,
    };
  }

  // 怪物战斗属性的统一入口：雷劫化身使用巅峰境界属性，其余按地图档位生成
  monsterCombatStats(monster) {
    const def = MONSTERS[monster?.type];
    if (!def) return null;
    if (monster.tribulationRealm != null) return this.tribulationStats(monster.tribulationRealm);
    return monsterStats(def, monster.tierOverride ?? this.mapTier(), monster.scale || 1, difficultyOf(this.state));
  }

  // 渡劫胜利：扣除圆满修为，直接晋升目标大境
  completeTribulation() {
    const pending = this.pendingTribulation;
    if (!pending || !this.state) return false;
    const target = pending.targetRealm;
    const need = REALMS[this.state.realm].need;
    this.state.exp = Math.max(0, this.state.exp - need);
    this.state.realm = target;
    this.pendingTribulation = null;
    const newSkills = this.syncHeroSkills();
    this.state.hp = this.maxHp;
    this.state.qi = this.maxQi;
    this.state.flags = this.state.flags || [];
    const flag = `tribulation_${target}`;
    if (!this.state.flags.includes(flag)) this.state.flags.push(flag);
    this.notify(`雷劫已破！踏入 ${this.realmName}`, 'level');
    for (const id of newSkills) this.notify(`境界精进，悟得「${SKILLS[id].name}」！`, 'level');
    this.audio?.levelup?.();
    this.burst(this.player.px, this.player.py - 14, '#bfe8ff', 40);
    this.ui?.updateHUD?.(this);
    this.ui?.updateQuestTracker?.(this);
    this.save();
    if (REALM_CEREMONY_TARGETS.includes(target)) {
      this.pendingRealmCeremony = target;
      this.addFlag(`realm_ceremony_pending_${target}`);
      this.save();
      if (this.realmCeremonyTimer) clearTimeout(this.realmCeremonyTimer);
      this.realmCeremonyTimer = setTimeout(() => {
        this.realmCeremonyTimer = null;
        if (this.pendingRealmCeremony === target) this.startRealmCeremony(target);
      }, 420);
    }
    return true;
  }

  // 金丹九重之后的大境界渡劫成功，均回宗门庆贺。演出 NPC 仅存在于当前场景，不写入存档。
  startRealmCeremony(target = this.pendingRealmCeremony) {
    if (!REALM_CEREMONY_TARGETS.includes(target) || !this.state) return false;
    if (this.state.flags.includes(`realm_ceremony_${target}`)) {
      this.pendingRealmCeremony = null;
      return false;
    }
    this.pendingRealmCeremony = target;
    if (this.combat?.isOpen) {
      if (this.realmCeremonyTimer) clearTimeout(this.realmCeremonyTimer);
      this.realmCeremonyTimer = setTimeout(() => {
        this.realmCeremonyTimer = null;
        if (this.pendingRealmCeremony === target) this.startRealmCeremony(target);
      }, 350);
      return true;
    }
    if (this.realmCinema || this.realmCinemaOpening) return true;
    this.realmCinemaOpening = true;
    this.keys.clear();
    this.autoTravel = null;
    this.ui?.hideTravel?.();
    this.autoPath = null;
    this.autoPathKey = '';
    if (this.dialogue?.isOpen) this.dialogue.close();
    if (this.state.scene !== 'sect') {
      this.loadScene('sect', { x: 35.5, y: 17.5 });
    }
    // 渡劫台在西北隅；庆典统一到演武场北侧，避免嘉宾从地图外穿过建筑入场。
    this.player.px = 35.5 * TILE + TILE / 2;
    this.player.py = 18.5 * TILE + SPAWN_OFFSET_Y;
    this.player.dir = 'down';
    this.player.moving = false;
    this.state.x = (this.player.px - TILE / 2) / TILE;
    this.state.y = (this.player.py - SPAWN_OFFSET_Y) / TILE;
    this.camera.x = clamp(this.player.px - 192, 0, Math.max(0, this.map.pixelW - 384));
    this.camera.y = clamp(this.player.py - 98, 0, Math.max(0, this.map.pixelH - 216));
    this.spawnCeremonyGuests(target);
    this.pause('realmCinema');
    let cinema = null;
    cinema = playRealmCeremony(this, target, this.npcs.filter((npc) => npc.ceremony), () => {
      if (cinema && this.realmCinema !== cinema) return;
      this.realmCinema = null;
      this.realmCinemaOpening = false;
      this.resume('realmCinema');
      const npcId = REALM_CEREMONY_HOSTS[target] || 'xuan_yang';
      const guest = this.npcs.find((npc) => npc.ceremony && npc.def.id === npcId);
      if (guest && this.state?.scene === 'sect' && !this.state.gameCleared) {
        this.faceNpc(guest);
        this.dialogue?.openNpc(guest.def || NPCS[npcId]);
      }
    });
    this.realmCinema = cinema;
    if (!cinema) {
      this.realmCinemaOpening = false;
      this.resume('realmCinema');
    }
    return true;
  }

  stopRealmCinema() {
    const cinema = this.realmCinema;
    this.realmCinema = null;
    this.realmCinemaOpening = false;
    cinema?.destroy?.();
    this.resume('realmCinema');
    const stage = document.getElementById('stage');
    stage?.classList.remove('realm-cinema-active');
  }

  spawnCeremonyGuests(target) {
    const GUEST_SETS = {
      27: [
        { id: 'shen_mo', x: 33, y: 15 }, { id: 'lin_wanqiu', x: 38, y: 15 },
        { id: 'zhao_li', x: 29, y: 17 }, { id: 'qian_qi', x: 42, y: 17 },
        { id: 'zhou_zhi', x: 31, y: 19 }, { id: 'lu_qingsong', x: 40, y: 19 },
      ],
      36: [
        { id: 'xuanji_laoren', x: 33, y: 14, titleOverride: '太虚剑宗 · 太上长老' },
        { id: 'dabi_elder', x: 38, y: 14, titleOverride: '太虚剑宗 · 外门长老' },
        { id: 'shen_mo', x: 30, y: 17 }, { id: 'lin_wanqiu', x: 41, y: 17 },
        { id: 'zhou_zhi', x: 34, y: 19 }, { id: 'lu_qingsong', x: 39, y: 19 },
      ],
      45: [
        { id: 'xuanji_laoren', x: 32, y: 14, titleOverride: '太虚剑宗 · 太上长老' },
        { id: 'dabi_elder', x: 37, y: 14, titleOverride: '太虚剑宗 · 内门长老' },
        { id: 'yun_wanqing', x: 41, y: 15 },
        { id: 'shen_mo', x: 29, y: 17 }, { id: 'lin_wanqiu', x: 43, y: 17 },
      ],
      54: [
        { id: 'xuan_yang', x: 34, y: 14 },
        { id: 'xuanji_laoren', x: 39, y: 14, titleOverride: '太虚剑宗 · 长老' },
        { id: 'yun_wanqing', x: 42, y: 15 },
        { id: 'shen_mo', x: 30, y: 17 }, { id: 'lin_wanqiu', x: 43, y: 17 },
      ],
      63: [
        { id: 'xuan_yang', x: 34, y: 14 },
        { id: 'xuanji_laoren', x: 39, y: 14, titleOverride: '太虚剑宗 · 长老' },
        { id: 'dabi_elder', x: 42, y: 15, titleOverride: '太虚剑宗 · 内门长老' },
        { id: 'shen_mo', x: 30, y: 17 }, { id: 'lin_wanqiu', x: 43, y: 17 },
      ],
      72: [
        { id: 'xuan_yang', x: 34, y: 14 },
        { id: 'xuanji_laoren', x: 39, y: 14, titleOverride: '太虚剑宗 · 长老' },
        { id: 'yun_wanqing', x: 42, y: 15 },
        { id: 'shen_mo', x: 30, y: 17 }, { id: 'lin_wanqiu', x: 43, y: 17 },
      ],
      81: [
        { id: 'xuan_yang', x: 35, y: 14 },
        { id: 'xuanji_laoren', x: 38, y: 14 },
        { id: 'yun_wanqing', x: 41, y: 15 },
        { id: 'shen_mo', x: 30, y: 17 }, { id: 'lin_wanqiu', x: 43, y: 17 },
      ],
    };
    const guests = GUEST_SETS[target] || GUEST_SETS[81];
    const incoming = guests.map((guest, index) => {
      const base = NPCS[guest.id];
      const def = {
        ...base,
        title: guest.titleOverride || base.title,
        ceremony: true,
        ai: false,
      };
      const px = guest.x * TILE + TILE / 2;
      const py = guest.y * TILE + SPAWN_OFFSET_Y;
      return {
        kind: 'npc', def, px, py,
        targetPx: px, targetPy: py,
        dir: 'down', frame: 0, seed: index,
        ceremony: true,
        arriveT: 0,
        startPx: (index % 2 === 0 ? 24.5 : 46.5) * TILE + TILE / 2,
        startPy: (19 + (index % 2)) * TILE + SPAWN_OFFSET_Y,
      };
    });
    const guestIds = new Set(guests.map((guest) => guest.id));
    this.npcs = [
      ...(this.npcs || []).filter((npc) => !npc.ceremony && !guestIds.has(npc.def?.id)),
      ...incoming,
    ];
    this.ceremonyActive = true;
    this.burst(this.player.px, this.player.py - 16, '#e8cf9a', 34);
  }

  updateCeremonyGuests(dt) {
    if (!this.ceremonyActive) return;
    for (const npc of this.npcs || []) {
      if (!npc.ceremony || npc.arriveT >= 1) continue;
      npc.arriveT = Math.min(1, npc.arriveT + dt * 1.7);
      const t = 1 - Math.pow(1 - npc.arriveT, 3);
      npc.px = npc.startPx + (npc.targetPx - npc.startPx) * t;
      npc.py = npc.startPy + (npc.targetPy - npc.startPy) * t;
      npc.dir = 'down';
    }
  }

  finishRealmCeremony(target) {
    if (!REALM_CEREMONY_TARGETS.includes(target)) return;
    if (target === 36) this.addFlag('sect_outer_elder');
    if (target === 45) this.addFlag('sect_inner_elder');
    if (target === 54) this.addFlag('sect_law_elder');
    if (target === 63) this.addFlag('sect_grand_elder');
    if (target === 72) this.addFlag('sect_taishang_elder');
    if (target === 81) this.addFlag('sect_patriarch');
    this.addFlag(`realm_ceremony_${target}`);
    this.state.flags = this.state.flags.filter((flag) => flag !== `realm_ceremony_pending_${target}`);
    this.pendingRealmCeremony = null;
    this.ceremonyActive = false;
    this.npcs = (this.npcs || []).filter((npc) => !npc.ceremony);
    this.spawnNpcs();
    this.ui?.updateQuestTracker?.(this);
    this.save();
  }

  enterBeastForest() {
    if (!this.state) return false;
    this.loadScene('beast_forest', { x: 32.5, y: 42.5 });
    this.portalCooldown = 1.2;
    this.notify('妖兽森林：外围妖狼为元婴级，深入后妖物实力会继续增强。', 'quest');
    this.save();
    return true;
  }

  // 渡劫失败：不扣修为（圆满修为保留），重伤回城，可再次挑战
  failTribulation() {
    if (!this.pendingTribulation) return;
    this.pendingTribulation = null;
    this.activeEnemy = null;
    this.state.hp = Math.max(1, Math.round(this.maxHp * 0.35));
    this.state.qi = Math.round(this.maxQi * 0.5);
    this.notify('雷劫化身散去，你重伤倒下。修为未损，整顿后可回渡劫台再战。', 'error');
    this.loadScene('village', { x: 20, y: 12 });
    this.save();
  }

  breakthrough() {
    if (this.state.realm >= REALMS.length - 1) {
      this.notify('已至当前版本最高境界。', 'error');
      return false;
    }
    const need = REALMS[this.state.realm].need;
    if (need <= 0) {
      this.notify('修为尚未凝聚，先历练积累修为再尝试突破。', 'error');
      return false;
    }
    if (this.state.exp < need) {
      this.notify(`修为不足：${this.state.exp} / ${need}`, 'error');
      return false;
    }
    // 大境界（金丹九重→元婴起）必须回太虚山门渡劫台战胜雷劫化身
    if (this.isMajorTribulationRealm(this.state.realm)) {
      const targetName = REALMS[this.state.realm + 1]?.name || '下一大境';
      this.notify(`${targetName}雷劫将至，无法自行突破。请回太虚山门西北的渡劫台渡劫。`, 'quest');
      return false;
    }
    // 天道道基任务：炼气九重的筑基只能由玄机老人护法完成
    if (this.canTiandaoFoundation()) {
      this.notify('你已接取「天道道基」，请回太虚山门请玄机老人护法筑基。', 'quest');
      return false;
    }
    // 混沌金丹任务：筑基九重的金丹只能回剑冢内冢找混沌道人凝成
    if (this.canChaosGoldenCore()) {
      this.notify('你已接取「混沌金丹」，请回剑冢·内冢右上角找混沌道人凝丹。', 'quest');
      return false;
    }
    const chance = this.breakthroughChance();
    if (Math.random() < chance) {
      this.state.exp -= need;
      this.state.realm += 1;
      const newSkills = this.syncHeroSkills();
      this.state.hp = this.maxHp;
      this.state.qi = this.maxQi;
      this.notify(`破境成功！踏入 ${this.realmName}`, 'level');
      for (const id of newSkills) this.notify(`境界精进，悟得「${SKILLS[id].name}」！`, 'level');
      this.audio.levelup();
      this.burst(this.player.px, this.player.py - 14, '#e8cf9a', 30);
      this.ui?.updateHUD(this);
      this.save();
      return true;
    }
    this.state.exp = Math.floor(this.state.exp * 0.75);
    this.state.hp = Math.max(1, this.state.hp - Math.round(this.maxHp * 0.2));
    this.notify('气息紊乱，破境失败。修为略有折损。', 'error');
    this.audio.error();
    this.ui?.updateHUD(this);
    this.save();
    return false;
  }

  // ---------------- 战斗 ----------------
  // ---------------- 自由战斗（ARPG） ----------------
  // 把场景怪物转成可实时掉血的目标（阵法/防御塔也用同一套 mapHp）
  engageFreeCombat(monster) {
    if (!monster) return;
    // 已完整进入战斗的目标无需重复计算（updateMonsters 每帧都会调用）
    if (monster.freeStats && monster.mapHp !== undefined && monster.mapMaxHp !== undefined) return;
    const def = MONSTERS[monster.type];
    if (!def) return;
    const stats = this.monsterCombatStats(monster);
    if (!stats) return;
    // 阵法/防御塔可能已先造成伤害：此时 mapHp 已存在但缺少 freeStats / mapMaxHp，必须补齐，
    // 否则玩家普攻与技能会因读不到防御力而失效，血条也会因分母缺失一直显示满格。
    if (!monster.freeStats) monster.freeStats = stats;
    if (monster.mapHp === undefined) {
      monster.mapHp = stats.hp;
      monster.mapMaxHp = stats.hp;
      monster.atkTimer = 0.9;
    } else if (monster.mapMaxHp === undefined) {
      monster.mapMaxHp = stats.hp;
    }
  }

  // 贴身怪物持续攻击玩家（自由战斗模式下没有回合）
  attackPlayerInFreeCombat(monster, dt) {
    if (this.state.testMode) return;
    monster.atkTimer = (monster.atkTimer ?? 0.9) - dt;
    if (monster.atkTimer > 0) return;
    monster.atkTimer = 0.95;
    const stats = monster.freeStats || this.monsterCombatStats(monster);
    if (!stats) return;
    let damage = Math.max(1, Math.round(stats.atk * randRange(0.85, 1.1) - this.def * 0.8));
    damage = Math.max(1, Math.round(damage * (1 - Math.min(0.75, this.progression.damageReduction()))));
    this.state.hp = Math.max(0, this.state.hp - damage);
    this.burst(this.player.px, this.player.py - 14, '#e07060', 4);
    this.audio?.hit();
    this.ui?.updateHUD(this);
    if (this.state.hp <= 0) this.freeCombatDefeat(monster);
  }

  // 自动普攻：只处理已经近身的敌人，不自动移动或追击；托管时由 autoBattle 统一决策。
  updateAutoBasicAttack() {
    if (!this.autoAttackEnabled || !this.state || this.state.autoPlay) return false;
    if (this.state.combatMode !== 'action' || this.state.hp <= 0 || this.freeAttackCd > 0) return false;
    if (!this.running || this.paused || this.combat?.isOpen || this.dialogue?.isOpen || this.ui?.panelOpen) return false;
    let target = null;
    let best = Infinity;
    for (const monster of this.monsters || []) {
      if (!monster.alive) continue;
      const distance = dist(this.player.px, this.player.py, monster.px, monster.py);
      if (distance > 34 || distance >= best) continue;
      best = distance;
      target = monster;
    }
    if (!target) return false;
    const dx = target.px - this.player.px;
    const dy = target.py - this.player.py;
    this.player.dir = Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? 'right' : 'left')
      : (dy > 0 ? 'down' : 'up');
    this.state.facing = this.player.dir;
    this.playerFreeAttack();
    return true;
  }

  // 玩家挥剑：按键 J，只命中身前最近的单个敌人
  playerFreeAttack() {
    if (!this.running || this.paused || !this.state || this.combat?.isOpen) return;
    if (this.dialogue?.isOpen || this.ui?.panelOpen) return;
    if (this.state.combatMode !== 'action') return;
    if (this.freeAttackCd > 0) return;
    this.freeAttackCd = 0.36;
    const vx = this.player.dir === 'left' ? -1 : this.player.dir === 'right' ? 1 : 0;
    const vy = this.player.dir === 'up' ? -1 : this.player.dir === 'down' ? 1 : 0;
    this.audio?.whoosh?.();
    this.slashFx(this.player.px, this.player.py, this.player.dir, '#dfe8ff', 36, 0.2);
    this.burst(this.player.px + vx * 18, this.player.py - 10 + vy * 12, '#e8e0cf', 4);
    let target = null;
    let best = Infinity;
    for (const monster of this.monsters) {
      if (!monster.alive) continue;
      const dx = monster.px - this.player.px;
      const dy = monster.py - this.player.py;
      const d = Math.hypot(dx, dy);
      if (d > 34) continue;
      const dot = d < 20 ? 1 : (dx * vx + dy * vy) / (d || 1);
      if (dot < 0.2) continue;
      if (d < best) {
        best = d;
        target = monster;
      }
    }
    if (!target) return;
    this.engageFreeCombat(target);
    const stats = target.freeStats;
    const crit = Math.random() < 0.12;
    let damage = this.atk * 1.55 - stats.def * 0.75;
    damage = Math.max(1, Math.round(damage * randRange(0.88, 1.12)));
    if (crit) damage = Math.round(damage * 1.75);
    if (this.state.testMode) damage = target.mapHp;
    const hpBefore = target.mapHp;
    target.mapHp -= damage;
    this.applyHeroLifesteal(Math.min(damage, hpBefore), 'basic');
    this.burst(target.px, target.py - 12, crit ? '#ffd27a' : '#d95f5f', crit ? 8 : 5);
    this.textFx(target.px, target.py + 2, `-${damage}`, crit ? '#ffd27a' : '#f0f4ff');
    this.audio?.[crit ? 'crit' : 'hit']?.();
    if (target.mapHp <= 0) {
      this.resolveFreeKills([target]);
      return;
    }
    if (!this.rollPhysicalPassive()) return;
    let passiveDamage = Math.max(1, Math.round(this.atk * 1.55 * this.heroCombatRules().passivePower - stats.def * 0.75));
    passiveDamage = Math.max(1, Math.round(passiveDamage * randRange(0.9, 1.1)));
    const passiveHpBefore = target.mapHp;
    target.mapHp -= passiveDamage;
    this.applyHeroLifesteal(Math.min(passiveDamage, passiveHpBefore), 'passive');
    this.slashFx(target.px, target.py, this.player.dir, '#ffd27a', 42, 0.22);
    this.textFx(target.px, target.py - 10, `破阵追击 -${passiveDamage}`, '#ffd27a');
    if (target.mapHp <= 0) this.resolveFreeKills([target]);
  }

  // 技能范围：由技能数据属性决定（single / circle / line / sector）
  skillRange(skill) {
    return skill?.range || (58 + Math.min(4, skill?.power || 1) * 8);
  }

  skillTargets(skill) {
    const shape = skill?.aoe || 'single';
    const range = this.skillRange(skill);
    const vx = this.player.dir === 'left' ? -1 : this.player.dir === 'right' ? 1 : 0;
    const vy = this.player.dir === 'up' ? -1 : this.player.dir === 'down' ? 1 : 0;
    const halfArc = ((skill?.arc || 100) * Math.PI / 180) / 2;
    const halfWidth = Math.max(8, (skill?.width || 28) / 2);
    const picked = [];
    for (const monster of this.monsters) {
      if (!monster.alive) continue;
      const dx = monster.px - this.player.px;
      const dy = monster.py - this.player.py;
      const d = Math.hypot(dx, dy);
      if (d > range) continue;
      if (shape === 'line') {
        const along = dx * vx + dy * vy;
        const perp = Math.abs(dx * vy - dy * vx);
        if (along < 6 || perp > halfWidth) continue;
      } else if (shape === 'sector') {
        const dot = (dx * vx + dy * vy) / (d || 1);
        if (Math.acos(clamp(dot, -1, 1)) > halfArc) continue;
      }
      picked.push({ monster, d });
    }
    if (shape === 'single') {
      picked.sort((a, b) => a.d - b.d);
      return picked.length ? [picked[0].monster] : [];
    }
    return picked.map((entry) => entry.monster);
  }

  // 自由战斗可用的四个主动技能（与角色面板装配一致）
  freeSkillIds() {
    return this.getEquippedSkills()
      .filter((id) => SKILLS[id] && SKILLS[id].type !== 'passive')
      .slice(0, 4);
  }

  // 自由战斗：附近有敌人或已交上手，才显示技能与丹药快捷栏
  freeCombatActive() {
    if (!this.state || this.state.combatMode !== 'action') return false;
    for (const monster of this.monsters || []) {
      if (!monster.alive) continue;
      if (monster.mapHp !== undefined) return true;
      if (dist(monster.px, monster.py, this.player.px, this.player.py) <= 180) return true;
    }
    return false;
  }

  // 自由战斗丹药栏：只列补血/补灵丹药，按品阶由高到低取最多四个
  freePillIds() {
    if (!this.state) return [];
    const list = [];
    for (const [id, item] of Object.entries(ITEMS)) {
      if (!item.usable || !item.use || (!this.pillRestores(item, 'hp') && !this.pillRestores(item, 'qi'))) continue;
      if ((Number(this.state.items?.[id]) || 0) <= 0) continue;
      const gain = this.pillGain(item);
      const power = gain.hp + gain.qi;
      list.push({ id, tier: Number(item.tier) || 0, power });
    }
    list.sort((a, b) => b.tier - a.tier || b.power - a.power);
    return list.slice(0, 4).map((entry) => entry.id);
  }

  playerFreeUsePill(id) {
    if (!this.running || this.paused || !this.state || this.combat?.isOpen) return false;
    if (this.dialogue?.isOpen || this.ui?.panelOpen) return false;
    if (this.state.combatMode !== 'action') return false;
    if ((this.freePillCd || 0) > 0) return false;
    const item = ITEMS[id];
    if (!item) return false;
    const result = this.useItem(id);
    if (!result.ok) {
      this.notify(result.message, 'error');
      return false;
    }
    this.freePillCd = 0.9;
    const gain = this.pillGain(item);
    const healHp = gain.hp;
    const healQi = gain.qi;
    if (healHp) {
      this.textFx(this.player.px, this.player.py - 6, `+${healHp}`, '#a8f0a0');
      this.burst(this.player.px, this.player.py - 10, '#8fd68a', 6);
    }
    if (healQi) {
      this.textFx(this.player.px + 6, this.player.py - 18, `+${healQi}`, '#8fd0ff');
      this.burst(this.player.px, this.player.py - 10, '#6fb8e8', 6);
    }
    return true;
  }

  // 自由战斗技能冷却：招式越重、耗灵越多，回复越慢
  freeSkillCooldown(skill) {
    if (!skill) return 1;
    const power = skill.power || 1;
    const cost = skill.cost || 0;
    if (skill.type === 'heal') return Math.round((2.6 + (skill.heal || 20) * 0.02 + cost * 0.012) * 10) / 10;
    return Math.round(Math.min(9, 1.2 + power * 1.15 + cost * 0.018) * 10) / 10;
  }

  // 自由战斗释放技能：按键 1~4 / 点技能栏
  playerFreeSkill(index) {
    if (!this.running || this.paused || !this.state || this.combat?.isOpen) return;
    if (this.dialogue?.isOpen || this.ui?.panelOpen) return;
    if (this.state.combatMode !== 'action') return;
    const id = this.freeSkillIds()[index];
    const skill = SKILLS[id];
    if (!skill) return;
    if ((this.freeSkillCd[index] || 0) > 0) return;
    const cost = this.skillQiCost(skill);
    if ((this.state.qi || 0) < cost) {
      this.notify('灵力不足，无法施展。', 'error');
      return;
    }
    this.freeSkillCd[index] = this.freeSkillCooldown(skill);
    this.state.qi -= cost;
    if (skill.type === 'heal') {
      const heal = skill.heal || 20;
      this.state.hp = Math.min(this.maxHp, this.state.hp + heal);
      this.audio?.heal?.();
      this.castSkillFx(skill, 52);
      this.textFx(this.player.px, this.player.py - 6, `+${heal}`, '#a8f0a0');
      this.notify(`${skill.name}：气血 +${heal}`, 'item');
      this.ui?.updateHUD(this);
      return;
    }
    // 攻击型技能：范围由技能属性决定（单体 / 圆形 / 直线 / 扇形）
    const radius = this.skillRange(skill);
    const pierce = skill.pierce || 0;
    const color = this.skillColor(skill);
    this.audio?.whoosh?.();
    this.castSkillFx(skill, radius);
    const aoe = (skill.aoe || 'single') !== 'single';
    const targets = this.skillTargets(skill);
    const kills = [];
    let totalActualDamage = 0;
    for (const monster of targets) {
      this.engageFreeCombat(monster);
      const stats = monster.freeStats;
      const crit = Math.random() < 0.16;
      let damage = this.atk * (skill.power || 1) * (1.55 + this.progression.skillPower()) - stats.def * (1 - pierce) * 0.75;
      damage = Math.max(1, Math.round(damage * randRange(0.9, 1.14)));
      if (crit) damage = Math.round(damage * 1.6);
      if (this.state.testMode) damage = monster.mapHp;
      const hpBefore = monster.mapHp;
      monster.mapHp -= damage;
      totalActualDamage += Math.min(damage, hpBefore);
      this.burst(monster.px, monster.py - 12, crit ? '#ffd27a' : color, crit ? 8 : 5);
      this.textFx(monster.px, monster.py + 2, `-${damage}`, crit ? '#ffd27a' : '#cfe6f2');
      this.audio?.[crit ? 'crit' : 'hit']?.();
      if (monster.mapHp <= 0) kills.push(monster);
    }
    this.applyHeroLifesteal(totalActualDamage, 'skill');
    this.notify(`${skill.name}${aoe ? '横扫一片' : '破空而出'}。`, 'info');
    if (kills.length) this.resolveFreeKills(kills);
    else this.ui?.updateHUD(this);
  }

  // 阵法/塔击杀大比对手时，补上与普攻、同伴一致的场次结算
  resolveDabiEnvironmentalKills(kills) {
    for (const monster of kills) {
      if (!monster?.dabiMatch) continue;
      this.settleDabiMatch(monster, 'victory');
      this.removeDabiFieldMonster(monster);
    }
    if (kills.some((monster) => monster?.dabiMatch)) {
      this.activeEnemy = null;
      this.encounterCooldown = Math.max(this.encounterCooldown, 0.4);
      this.ui?.updateHUD?.(this);
    }
  }

  // 自由战斗击杀结算（挥剑与技能共用）
  resolveFreeKills(kills) {
    for (const monster of kills) monster.alive = false;
    const tribKill = kills.find((monster) => monster?.tribulationRealm != null);
    this.activeMainlineId = kills.find((monster) => monster.mainlineTask)?.mainlineTask || null;
    const reward = this.awardVictory(kills);
    const dabiKills = kills.filter((monster) => monster?.dabiMatch);
    for (const monster of dabiKills) {
      this.settleDabiMatch(monster, 'victory');
      this.removeDabiFieldMonster(monster);
    }
    this.activeMainlineId = null;
    this.activeEnemy = null;
    this.encounterCooldown = Math.max(this.encounterCooldown, 0.4);
    const names = kills.map((monster) => monster.name || MONSTERS[monster.type]?.name || monster.type).join('、');
    const parts = [];
    if (reward?.exp) parts.push(`修为 +${reward.exp}`);
    if (reward?.lingshi) parts.push(`灵石 +${reward.lingshi}`);
    for (const drop of reward?.drops || []) parts.push(`${drop.name}×${drop.amount}`);
    this.notify(`击败${names}${parts.length ? `：${parts.join('，')}` : ''}`, tribKill ? 'level' : 'quest');
    if (tribKill) {
      // 渡劫胜利：awardVictory 内已完成晋升，这里补充表现并确保敌人从场景移除
      this.burst(this.player.px, this.player.py - 14, '#bfe8ff', 36);
      this.save();
    }
    if (reward?.boss) this.notify('强敌已退。', 'quest');
    this.handleVictoryFollowups(kills);
    this.ui?.updateHUD(this);
    // 主线首领：自由战斗击杀后补上任务完成结算（避免残留到后续战斗）
    const completedId = this.lastCompletedMainlineId;
    this.lastCompletedMainlineId = null;
    if (completedId) {
      const completed = getMainlineTask(completedId);
      if (completed && this.ui) this.showMainlineCompletion(completed);
    }
  }

  // 自由战斗阵亡：沿用回合制战败的惩罚与回城；source 为本次击倒玩家的怪物，
  // 只有确为沈墨切磋时才按切磋认输处理，避免残留 activeEnemy 误触发剧情。
  freeCombatDefeat(source = null) {
    if (this.activeEnemy?.dabiMatch) {
      const match = this.activeEnemy;
      this.state.hp = Math.max(1, Math.round(this.maxHp * 0.35));
      this.state.qi = Math.round(this.maxQi * 0.35);
      this.settleDabiMatch(match, 'defeat');
      this.removeDabiFieldMonster(match);
      this.encounterCooldown = 1.6;
      this.ui?.updateHUD?.(this);
      this.save();
      return;
    }
    if (this.pendingTribulation) {
      this.failTribulation();
      return;
    }
    if (this.state.stage === 26 && this.state.flags.includes('m25_assault_started')) {
      this.failM25Assault('你力竭倒下，烽火台无人可守。');
      return;
    }
    if (this.state.scene === 'zhenyao' && this.state.flags.includes('za_assault_started')) {
      this.failZaAssault('你力竭倒下，南门无人可守。');
      return;
    }
    if (source?.type === 'shenmo' && source?.id?.startsWith('spar_') && this.state.stage === 8) {
      this.activeEnemy = source;
      this.state.hp = Math.max(1, Math.round(this.maxHp * 0.5));
      this.state.qi = Math.round(this.maxQi * 0.5);
      this.addFlag('spar_guidance');
      this.learnSkill('liuyun_jianfa');
      this.setStage(9);
      this.dismissFreeSpar(source);
      this.notify('沈墨收剑，点出你方才的破绽。你领悟了流云剑法。', 'quest');
      this.ui?.updateHUD?.(this);
      this.save();
      return;
    }
    const lost = Math.floor(this.state.lingshi * 0.1);
    this.state.lingshi = Math.max(0, this.state.lingshi - lost);
    this.state.hp = Math.max(1, Math.round(this.maxHp * 0.5));
    this.state.qi = Math.round(this.maxQi * 0.5);
    this.activeEnemy = null;
    this.activeMainlineId = null;
    this.notify(`你被围殴倒下，在青云村醒来。遗失灵石 ${lost} 枚。`, 'error');
    this.loadScene('village', { x: 20, y: 12 });
    this.save();
  }

  // 自由战斗：为剧情/任务敌人寻找玩家附近可行走、不与其他怪物重叠的落点
  findFreeCombatSpawnPoint(index = 0) {
    const offsets = [
      [26, 0], [-26, 0], [0, 24], [0, -24],
      [26, 24], [-26, 24], [26, -24], [-26, -24],
      [42, 0], [-42, 0], [0, 40], [0, -40],
    ];
    const ordered = offsets.map((_, i) => offsets[(i + index * 2) % offsets.length]);
    const occupied = (x, y) => (this.monsters || []).some((monster) => (
      monster.alive && Math.hypot(monster.px - x, monster.py - y) < 18
    ));
    for (const [dx, dy] of ordered) {
      const x = this.player.px + dx;
      const y = this.player.py + dy;
      if (this.canMonsterStand(x, y) && !occupied(x, y)) return { x, y };
    }
    for (const [dx, dy] of ordered) {
      const x = this.player.px + dx;
      const y = this.player.py + dy;
      if (this.canMonsterStand(x, y)) return { x, y };
    }
    // 玩家脚下必然可行走；极端地形下宁可重叠，也不要把任务怪放到墙里导致无法交战
    return { x: this.player.px, y: this.player.py };
  }

  startCombat(monster) {
    if (this.state.gameCleared || !monster || this.combat?.isOpen || this.transitioning) return false;
    // 回合/即时战斗面板打开后主循环暂停 HUD 同步，开战前先结算脚下阵域的新增上限。
    this.syncFormationBuffs();
    // 任务敌人开战时锁定对应主线任务，胜利后推进任务；非任务战斗不影响任务状态
    const group = Array.isArray(monster) ? monster : [monster];
    const taskMonster = group.find((entry) => entry?.mainlineTask);
    if (taskMonster) this.activeMainlineId = taskMonster.mainlineTask;
    this.activeEnemy = monster;
    // 自由战斗（含托管）：所有战斗统一放到地图上即时结算，绝不弹回合面板。
    // 守关波次、渡劫与宗门大比在自由模式下本就由各自的地图流程处理，这里只做统一兜底。
    const fieldFight = this.state.combatMode === 'action' || this.state.autoPlay;
    if (fieldFight) {
      const fieldGroup = [];
      let index = 0;
      for (const entry of group) {
        if (!entry) continue;
        let mapMonster = entry;
        if (!this.monsters.includes(entry)) {
          const spot = this.findFreeCombatSpawnPoint(index);
          index += 1;
          mapMonster = {
            ...entry,
            kind: 'monster',
            alive: true,
            px: entry.px ?? spot.x,
            py: entry.py ?? spot.y,
            homeX: entry.homeX ?? entry.px ?? spot.x,
            homeY: entry.homeY ?? entry.py ?? spot.y,
            wander: entry.wander ?? 0,
            seed: entry.seed ?? 1,
          };
          // 若调用方给了固定坐标但不可站立，改用玩家附近的可行走落点
          if (!this.canMonsterStand(mapMonster.px, mapMonster.py)) {
            mapMonster.px = spot.x;
            mapMonster.py = spot.y;
            mapMonster.homeX = mapMonster.px;
            mapMonster.homeY = mapMonster.py;
          }
          this.monsters.push(mapMonster);
        }
        // 立即初始化实时血量，避免玩家在首帧 updateMonsters 之前挥剑读到空属性
        this.engageFreeCombat(mapMonster);
        fieldGroup.push(mapMonster);
      }
      this.activeEnemy = Array.isArray(monster) ? fieldGroup : (fieldGroup[0] || null);
      this.encounterCooldown = 0;
      this.ui?.updateHUD?.(this);
      return true;
    }
    this.audio.whoosh();
    this.combat.start(monster);
    return true;
  }

  beginSpar() {
    if (this.combat?.isOpen || this.transitioning) return false;
    // 已有一场未结束的切磋时不重复生成沈墨，避免多个切磋目标同时结算
    const existing = (this.monsters || []).find((monster) => monster.type === 'shenmo' && monster.id?.startsWith('spar_') && monster.alive);
    if (existing && this.state.combatMode === 'action') {
      this.activeEnemy = existing;
      this.notify('沈墨持剑而立：「别急，先来接我这几招。」', 'quest');
      return true;
    }
    if (existing) this.dismissFreeSpar(existing);
    // 切磋战：临时敌人，不进入场景怪物列表
    const spar = {
      kind: 'monster',
      id: `spar_${Date.now()}`,
      type: 'shenmo',
      px: this.player.px + 20,
      py: this.player.py,
      homeX: this.player.px + 20,
      homeY: this.player.py,
      wander: 0,
      alive: true,
      seed: 1,
      quest: true,
    };
    if (this.state.combatMode === 'action') {
      // 自由战斗：与宗门大比一致，直接在演武场生成沈墨，由玩家移动、普攻与技能结算
      const stats = this.monsterCombatStats(spar);
      if (!stats) return false;
      const spots = [
        [this.player.px + 24, this.player.py],
        [this.player.px - 24, this.player.py],
        [this.player.px, this.player.py + 22],
        [this.player.px, this.player.py - 22],
      ];
      const spot = spots.find(([px, py]) => this.canMonsterStand(px, py));
      if (!spot) {
        this.notify('这里空间太窄，换一处再向沈墨讨教。', 'error');
        return false;
      }
      [spar.px, spar.py] = spot;
      spar.homeX = spar.px;
      spar.homeY = spar.py;
      spar.freeStats = stats;
      spar.mapHp = stats.hp;
      spar.mapMaxHp = stats.hp;
      spar.atkTimer = 1.1;
      this.monsters.push(spar);
      this.activeEnemy = spar;
      this.encounterCooldown = 0;
      this.ui?.updateHUD?.(this);
      this.notify('沈墨拔剑相邀：「来，近身过两招！」', 'quest');
      return true;
    }
    return this.startCombat(spar);
  }

  // 自由战斗中的切磋收尾：沈墨在血量降至约四分之一时主动收剑，按获胜结算
  finishFreeSpar(spar) {
    if (!spar?.alive) return;
    this.notify('沈墨纵身后撤，剑鞘一横：「到此为止！再打下去，你该得意了。」', 'quest');
    spar.mapHp = 0;
    this.resolveFreeKills([spar]);
  }

  // 移除自由战斗中的切磋对手（战败、离场等不发放击杀奖励的场景）
  dismissFreeSpar(spar) {
    if (!spar) return;
    spar.alive = false;
    this.monsters = (this.monsters || []).filter((monster) => monster !== spar);
    if (this.activeEnemy === spar) this.activeEnemy = null;
  }

  // 宗门大比：报名、三场比试与领奖共用同一份存档进度，防止刷新或重复点击重赛/重领
  dabiRankFromWins(wins) {
    const value = clamp(Number(wins) || 0, 0, 3);
    return value === 3 ? 1 : value === 2 ? 2 : value === 1 ? 3 : 0;
  }

  beginDabiMatch() {
    const counters = this.state.counters;
    const progress = this.state.side.zongmen_dabi || 0;
    const round = clamp(Number(counters.dabiRound) || 0, 0, 3);
    if (progress !== 1 || round >= 3 || this.activeEnemy || this.combat?.isOpen) return false;
    const opponent = DABI_OPPONENTS[round];
    if (!opponent) return false;
    const realm = clamp(Number(this.state.realm) || DABI_REALM_MIN, DABI_REALM_MIN, DABI_REALM_MAX);
    const monster = {
      kind: 'monster',
      id: `dabi_${round}_${Date.now()}`,
      type: opponent.type,
      name: `${opponent.name}（大比第${round + 1}场）`,
      intro: opponent.intro,
      title: opponent.title,
      tierOverride: realm,
      scale: opponent.scale,
      dabiMatch: true,
      dabiRound: round,
      px: this.player.px + 22,
      py: this.player.py,
      homeX: this.player.px + 22,
      homeY: this.player.py,
      wander: 0,
      alive: true,
      seed: round + 1,
      // 同门切磋不计野外击杀、不掉落物品；名次奖励统一在三局结束后发放
      spar: true,
      exp: 0,
      lingshi: [0, 0],
      drops: [],
    };
    if (this.state.combatMode === 'action') {
      // 自由战斗：与普通野外遇敌一致，直接在山门地图生成对手，由玩家移动、普攻和技能结算
      const stats = this.monsterCombatStats(monster);
      if (!stats) return false;
      monster.freeStats = stats;
      monster.mapHp = stats.hp;
      monster.mapMaxHp = stats.hp;
      monster.atkTimer = 1.1;
      monster.quest = true;
      monster.dabiField = true;
      monster.px = this.player.px + 24;
      monster.py = this.player.py;
      monster.homeX = monster.px;
      monster.homeY = monster.py;
      if (!this.canMonsterStand(monster.px, monster.py)) {
        monster.px = this.player.px - 24;
        monster.homeX = monster.px;
      }
      this.monsters.push(monster);
      this.activeEnemy = monster;
      this.dabiFieldPending = true;
      this.encounterCooldown = 0;
      this.ui?.updateHUD?.(this);
      this.notify(`大比第 ${round + 1} 场开始：${opponent.name} 已登台，近身迎战！`, 'quest');
      this.save();
      return true;
    }
    this.activeEnemy = monster;
    this.dabiFieldPending = false;
    this.save();
    const started = this.startCombat(monster);
    if (!started && this.activeEnemy === monster) this.activeEnemy = null;
    return Boolean(started);
  }

  // 即时大比结束/离开场景时移除临时对手，避免残留追击、重复结算或阻塞下一场
  removeDabiFieldMonster(monster = this.activeEnemy) {
    if (!monster?.dabiMatch) return;
    monster.alive = false;
    this.monsters = (this.monsters || []).filter((entry) => entry !== monster);
    if (this.activeEnemy === monster) this.activeEnemy = null;
    this.dabiFieldPending = false;
  }

  abandonDabiField() {
    if (!this.dabiFieldPending && !this.activeEnemy?.dabiField) return;
    const monster = this.activeEnemy?.dabiField
      ? this.activeEnemy
      : (this.monsters || []).find((entry) => entry?.dabiField && entry.alive);
    if (monster) this.removeDabiFieldMonster(monster);
    else this.dabiFieldPending = false;
  }

  settleDabiMatch(monster, result) {
    if (!monster?.dabiMatch) return false;
    const counters = this.state.counters;
    if ((this.state.side.zongmen_dabi || 0) !== 1) return true;
    const round = Number(monster.dabiRound);
    // 回合制与自由战斗可能各触发一次：只结算当前那场，重复信号直接忽略
    if (!Number.isInteger(round) || round !== Number(counters.dabiRound) || round < 0 || round > 2) return true;
    counters.dabiRound = round + 1;
    if (result === 'victory') counters.dabiWins = clamp((Number(counters.dabiWins) || 0) + 1, 0, 3);
    else counters.dabiLosses = clamp((Number(counters.dabiLosses) || 0) + 1, 0, 3);
    if (counters.dabiRound >= 3) {
      counters.dabiRank = this.dabiRankFromWins(counters.dabiWins);
      const rankText = counters.dabiRank ? `第 ${counters.dabiRank} 名` : '未入前三';
      this.notify(`宗门大比结束：${counters.dabiWins} 胜 ${counters.dabiLosses} 负，${rankText}。请回岳镇山处领奖。`, 'quest');
    } else {
      this.notify(`大比第 ${round + 1} 场${result === 'victory' ? '获胜' : '落败'}，当前 ${counters.dabiWins} 胜 ${counters.dabiLosses} 负。`, 'quest');
    }
    // 胜负之间恢复一些状态；回合制/即时战败已在各自失败分支恢复，避免重复回血
    if (result !== 'defeat') this.heal(Math.round(this.maxHp * 0.35), Math.round(this.maxQi * 0.35));
    this.ui?.updateQuestTracker?.();
    this.save();
    return true;
  }

  claimDabiReward() {
    const counters = this.state.counters;
    if ((this.state.side.zongmen_dabi || 0) !== 1 || Number(counters.dabiRound) !== 3) {
      return { ok: false, message: '三场比试尚未结束。' };
    }
    const rank = this.dabiRankFromWins(counters.dabiWins);
    counters.dabiRank = rank;
    if (!rank) {
      this.state.side.zongmen_dabi = 2;
      this.addFlag('zongmen_dabi_participated');
      this.save();
      return { ok: true, rank: 0, lingshi: 0, rewards: [] };
    }
    const reward = DABI_REWARDS[rank];
    if (!reward || reward.lingshi > 1000) return { ok: false, message: '奖励配置有误。' };
    const weapon = reward.weapon ? WEAPONS[reward.weapon] : null;
    if (reward.weapon && (!weapon || weapon.tier > DABI_MAX_TIER)) return { ok: false, message: '兵刃品阶超过筑基组上限。' };
    for (const [id, count] of Object.entries(reward.items || {})) {
      const item = ITEMS[id];
      if (!item || (Number(item.tier) || 1) > DABI_MAX_TIER) return { ok: false, message: '丹药品阶超过筑基组上限。' };
      if (!Number.isInteger(count) || count <= 0) return { ok: false, message: '奖励数量配置有误。' };
    }
    // 先落完成状态再发奖，任何异常都不能导致重复领取
    this.state.side.zongmen_dabi = 2;
    this.addFlag(`zongmen_dabi_rank_${rank}`);
    this.addFlag('zongmen_dabi_rewarded');
    this.addLingshi(reward.lingshi);
    const rewards = [`灵石 ×${reward.lingshi}`];
    if (weapon) {
      const granted = this.progression.addWeapon(weapon.id);
      if (granted) rewards.push(`${weapon.name} ×1`);
    }
    for (const [id, count] of Object.entries(reward.items || {})) {
      this.addItem(id, count);
      rewards.push(`${ITEMS[id].name} ×${count}`);
    }
    this.save();
    return { ok: true, rank, lingshi: reward.lingshi, rewards };
  }

  beginBossFight() {
    let boss = this.monsters.find((monster) => monster.type === 'jianpo' && monster.alive);
    if (!boss) {
      boss = {
        kind: 'monster',
        id: `boss_${Date.now()}`,
        type: 'jianpo',
        px: 12 * TILE + 8,
        py: 5 * TILE + SPAWN_OFFSET_Y,
        homeX: 12 * TILE + 8,
        homeY: 5 * TILE + SPAWN_OFFSET_Y,
        boss: true,
        alive: true,
        seed: 1,
      };
      this.monsters.push(boss);
    }
    this.startCombat(boss);
  }

  // 狼王谷支线「雾夜狐歌」：讨伐欺压苏婉禾的灰鬃狼霸与狼群
  beginWanheFight() {
    if (this.state.flags.includes('wanhe_tyrant_slain')) return;
    const pack = ['wolf_lord', 'wolf', 'wolf'];
    const monsters = pack.map((type, index) => ({
      type,
      // NPC 级敌人：专属名字与登场介绍
      name: index === 0 ? '灰鬃狼霸' : undefined,
      intro: index === 0 ? '灰鬃狼霸俯视着你，额间一道旧疤泛着雪夜的寒光——三百年前那只被救的白狼崽，如今眼里只剩贪婪。' : undefined,
      px: this.player.px + (index + 1) * 30,
      py: this.player.py - (index % 2) * 22,
      homeX: this.player.px + (index + 1) * 30,
      homeY: this.player.py,
      wander: 0,
      alive: true,
      scale: index === 0 ? 2.2 : 1.4,
      boss: index === 0,
      groupId: 'wanhe_pack',
      seed: index + 1,
    }));
    this.startCombat(monsters);
  }

  showM23Aftermath() {
    const memory = this.itemCount('pingan_jie') > 0
      ? '平安结传来一声“阿月”。'
      : '你将“阿月”这个名字牢牢记住。';
    this.notify(
      `灯巢已破：孟迟获救回临江养伤。最后一盏青灯仍不肯熄，${memory}苏清漪的残魂就在灯巢深处。任务更新：前往落雁关，调查妖狼与剑修失踪之事。`,
      'quest',
    );
  }

  startM23Encounter(remaining = Math.max(0, 2 - (this.state.counters.m23HunshiKills || 0))) {
    if (this.state.stage !== 24 || remaining <= 0 || this.combat?.isOpen) return;
    const index = this.state.counters.m23HunshiKills || 0;
    const monster = {
      kind: 'monster',
      id: `m23_hunshi_${index}`,
      type: 'hunshi',
      px: this.player.px + 24,
      py: this.player.py,
      homeX: this.player.px + 24,
      homeY: this.player.py,
      alive: true,
      seed: index + 1,
    };
    this.startCombat(monster);
  }

  completeM23() {
    this.addFlag('lamp_nest_found');
    this.addFlag('meng_chi_rescued');
    this.setStage(25);
  }

  // 地图敌人设计档位：由地图解锁阶段换算为境界档位，强度固定不随玩家境界成长
  mapTier() {
    // 地图档位 = 该图解锁时主线进度对应的篇章档位（任务 id = 解锁阶段 - 1），
    // 后期解锁的地图杂兵也更强，与主线任务档位同一条曲线衔接到大帝级
    return clamp(mainlineTaskTier((MAP_UNLOCK_STAGES[this.state.scene] || 1) - 1), 0, REALMS.length - 1);
  }

  awardVictory(monsterOrGroup) {
    const monsters = Array.isArray(monsterOrGroup) ? monsterOrGroup : [monsterOrGroup];
    // 世界首领讨伐：记录现实时间重生点，5 分钟后再次出现
    for (const monster of monsters) {
      if (monster?.worldBoss && BOSS_SPAWNS[monster.type]) {
        this.state.counters = this.state.counters || {};
        this.state.counters.bossSlain = this.state.counters.bossSlain || {};
        this.state.counters.bossSlain[monster.type] = true;
        this.state.counters.bossRespawnAt = this.state.counters.bossRespawnAt || {};
        this.state.counters.bossRespawnAt[monster.type] = Date.now() + WORLD_BOSS_RESPAWN_MS;
        this.notify(`世界首领「${MONSTERS[monster.type]?.name || monster.type}」已被讨伐，5 分钟后将重新盘踞于此。`, 'quest');
      }
    }
    // 狼王谷支线「雾夜狐歌」：只有真正击杀灰鬃狼霸（狼群首领）才算讨伐成功。
    // 自由战斗逐只结算，不能因杀掉一只普通狼就提前标记。
    if (monsters.some((monster) => monster.groupId === 'wanhe_pack' && (monster.type === 'wolf_lord' || monster.boss))) {
      this.addFlag('wanhe_tyrant_slain');
    }
    // M25「守关之战」：按波次结算击杀（波次推进统一由 checkM25WaveClear 依据场上存活敌军判定）
    const waveKills = monsters.filter((monster) => monster.m25wave !== undefined).length;
    if (waveKills > 0 && this.state.stage === 26 && this.state.flags.includes('m25_assault_started')) {
      this.state.counters.m25WaveKills = (this.state.counters.m25WaveKills || 0) + waveKills;
    }
    // 镇妖关「血色南门」：按波次结算妖军击杀
    const zaKills = monsters.filter((monster) => monster.zawave !== undefined).length;
    if (zaKills > 0 && this.state.scene === 'zhenyao' && this.state.flags.includes('za_assault_started')) {
      this.state.counters.zaWaveKills = (this.state.counters.zaWaveKills || 0) + zaKills;
      this.checkZaWaveClear();
    }
    let exp = 0;
    let companionExp = 0;
    let lingshi = 0;
    let boss = false;
    const drops = [];
    const questTexts = [];
    for (const monster of monsters) {
      const def = MONSTERS[monster.type];
      if (!def) continue;
      // 宗门大比是同门比试：不产生普通经验、灵石、掉落和击杀计数，名次奖另行领取
      if (monster.dabiMatch) {
        monster.alive = false;
        continue;
      }
      // 渡劫化身不给经验/灵石/掉落，只承担渡劫挑战
      if (monster.tribulationRealm != null) continue;
      const stats = monsterStats(def, monster.tierOverride ?? this.mapTier(), monster.scale || 1, difficultyOf(this.state));
      const diff = DIFFICULTIES[difficultyOf(this.state)] || DIFFICULTIES.normal;
      const dropBoost = (base) => Math.min(1, base * diff.reward);
      // 击杀修为只由敌人自身决定，与玩家境界无关；手动、托管、测试模式同一套数值。
      // 主线剧情敌人按 MAINLINE_EXP_SCALE 重定标；野怪按敌人自身档位分层衰减。
      const isMainlineFoe = monster.mainlineTask != null;
      const foeExp = Math.round(stats.exp * (isMainlineFoe ? MAINLINE_EXP_SCALE : wildExpScale(stats.level ?? 0, def)));
      exp += foeExp;
      // 同伴随战历练：获得的修为少于玩家（六成）
      companionExp += Math.round(foeExp * 0.6);
      lingshi += Math.round(randInt(def.lingshi?.[0] ?? 0, def.lingshi?.[1] ?? 0) * Math.max(1, Math.pow(stats.power, 1.15)) * diff.reward);
      boss ||= Boolean(def.boss);
      const addDrop = (id, amount, name) => {
        this.addItem(id, amount);
        const existing = drops.find((entry) => entry.id === id);
        if (existing) existing.amount += amount;
        else drops.push({ id, name: name || itemName(id), amount });
      };
      for (const drop of def.drops || []) {
        if (Math.random() >= drop.chance) continue;
        addDrop(drop.id, 1);
      }
      // 通用掉落：物品阶位跟随所在地图等级（任务敌人按任务篇章档位），
      // 击杀不会掉落高于地图等级的物品（首领与精英只是提高概率与数量）
      const tier = itemTierForRealm(monster.tierOverride ?? this.mapTier());
      const gemId = gemForTier(tier);
      if (gemId && Math.random() < dropBoost(def.boss ? 1 : def.elite ? 0.75 : 0.3)) addDrop(gemId, def.boss ? 2 : 1);
      // 锻材与敌人/地图品阶一致：高阶地图不会只掉玄铁
      const forgeId = forgeMaterialForTier(tier);
      if (forgeId && Math.random() < dropBoost(def.boss ? 1 : def.elite ? 0.65 : 0.24)) {
        addDrop(forgeId, def.boss ? 3 : def.elite ? 2 : 1);
      }
      const pills = pillsOfTier(tier);
      if (pills.length && Math.random() < dropBoost(def.boss ? 1 : def.elite ? 0.6 : 0.22)) {
        addDrop(pills[Math.floor(Math.random() * pills.length)], def.boss ? 2 : 1);
      }
      const weaponIds = heroWeaponsOfTier(tier);
      if (weaponIds.length && Math.random() < dropBoost(def.boss ? 0.5 : def.elite ? 0.3 : 0.05)) {
        const weaponId = weaponIds[Math.floor(Math.random() * weaponIds.length)];
        this.progression.addWeapon(weaponId);
        const weaponName = WEAPONS[weaponId]?.name || weaponId;
        addDrop(`weapon_${weaponId}`, 1, weaponName);
      }
      // 套装护具：击杀掉落不得超过玩家当前大境界，避免低境界获得高阶神装
      const armorCap = this.rewardTierCap(false);
      const armorIds = armorsOfTier(armorCap);
      if (armorIds.length && Math.random() < dropBoost(def.boss ? 0.45 : def.elite ? 0.25 : 0.05)) {
        const armorId = armorIds[Math.floor(Math.random() * armorIds.length)];
        this.progression.addArmor(armorId);
        const armorName = `${ARMORS[armorId]?.name || armorId}（套装部件）`;
        const dropId = `armor_${armorId}`;
        const existing = drops.find((entry) => entry.id === dropId);
        if (existing) existing.amount += 1;
        else drops.push({ id: dropId, name: armorName, amount: 1 });
      }
      // 套装部件掉落：世界BOSS仅首次击杀必掉；后续刷新按概率掉落，避免五分钟刷满套装
      const firstWorldBossKill = Boolean(monster.worldBoss && !this.state.counters?.bossSlain?.[monster.type]);
      for (const entry of Game.ARMOR_DROP_TABLE[monster.type] || []) {
        if (Math.random() >= (monster.worldBoss && firstWorldBossKill ? 1 : dropBoost(entry.chance))) continue;
        const armorDef = this.resolveRewardArmor(entry.id, this.rewardTierCap(false), { preserveSet: false });
        if (!armorDef) continue;
        this.progression.addArmor(armorDef.id);
        const dropId = `armor_${armorDef.id}`;
        const name = `${armorDef.name}（套装部件）`;
        const existing = drops.find((item) => item.id === dropId);
        if (existing) existing.amount += 1;
        else drops.push({ id: dropId, name, amount: 1 });
      }
      monster.alive = false;
      this.trackBountyKill(monster.type);
      if (this.state.scene === 'beast_forest' && (this.state.side?.beast_hunt || 0) === 1) {
        if (monster.beastKing || monster.type === 'forest_king') {
          this.state.counters.beastKingSlain = 1;
          questTexts.push('裂天妖王已伏诛，回太虚山门向云晚晴复命。');
        } else if (['forest_wolf', 'forest_ape', 'forest_python', 'forest_fox', 'saber_tiger', 'demon_bear'].includes(monster.type)) {
          this.state.counters.beastHuntKills = Math.min(6, (this.state.counters.beastHuntKills || 0) + 1);
          this.notify(`妖兽清剿：${this.state.counters.beastHuntKills}/6`, 'quest');
        }
        if ((this.state.counters.beastHuntKills || 0) >= 6 && this.state.counters.beastKingSlain) {
          this.state.side.beast_hunt = 2;
          this.notify('猎杀任务已完成，回太虚山门找云晚晴领取报酬。', 'level');
        }
        this.ui?.updateQuestTracker?.(this);
      }
      if (monster.type === 'zhuyiao') {
        this.state.counters.bambooKills += 1;
        if (this.state.stage === 2) {
          const kills = Math.min(this.state.counters.bambooKills, 2);
          const herbs = Math.min(this.state.counters.lingcaoCollected, 3);
          this.notify(`竹溪试炼：竹妖 ${kills}/2，灵草 ${herbs}/3`, 'quest');
        }
      }
      if (monster.type === 'youyao') {
        this.state.counters.youyaoKills += 1;
        const kills = Math.min(this.state.counters.youyaoKills, 3);
        if (this.state.stage === 6) {
          this.notify(`药圃风波：鼬妖 ${kills}/3`, 'quest');
          if (kills >= 3) questTexts.push('药圃已安。陈执事鬓角的白发，似乎少了几根。');
        }
      }
      if (monster.type === 'jianling') {
        if (this.state.stage === 11) {
          this.state.counters.outerJianlingKills += 1;
          const kills = Math.min(this.state.counters.outerJianlingKills, 2);
          this.notify(`万剑埋名：剑灵 ${kills}/2`, 'quest');
          if (kills >= 2) {
            this.addItem('jiu_yaopai', 1);
            this.notify('获得 旧腰牌 ×1', 'item');
            this.setStage(12);
            questTexts.push('剑灵散去，剑林间露出半块磨亮的腰牌——「甲字七号·陆青」。');
          }
        } else if (this.state.stage === 13) {
          this.state.counters.midtombJianlingKills += 1;
          const kills = Math.min(this.state.counters.midtombJianlingKills, 3);
          this.notify(`剑灵试炼：${kills}/3`, 'quest');
          if (kills >= 3) {
            this.learnSkill('tingjian');
            this.notify('习得 听剑', 'level');
            this.setStage(14);
            questTexts.push('剑灵齐声一叹：「又来一个。」回廊尽头，灯火明明灭灭。');
          }
        }
      }
      if (monster.type === 'shenmo' && this.state.stage === 8) {
        this.learnSkill('liuyun_jianfa');
        this.notify('习得 流云剑法', 'level');
        this.setStage(9);
        questTexts.push('沈墨收剑入鞘，大笑三声：「好！改日再与你论剑冢的事。」');
      }
      if (monster.type === 'hunshi') {
        if (this.state.stage === 19) {
          this.addFlag('hunshi_repelled');
          this.addItem('shanmen_ling', 1);
          this.addItem('zhuji_canpage', 1);
          this.notify('获得 山门令 ×1、筑基功法残页 ×1', 'item');
          this.setStage(20);
          questTexts.push('提灯人化作一缕青烟散去。夜风里，仿佛有人在笑。');
          this.pendingQuestComplete = 'm19_lantern';
        } else if (
          this.state.stage === 24
          && this.state.flags.includes('m23_fight_started')
          && monster.id?.startsWith('m23_hunshi_')
        ) {
          this.state.counters.m23HunshiKills = (this.state.counters.m23HunshiKills || 0) + 1;
          const kills = this.state.counters.m23HunshiKills;
          if (kills >= 2) {
            this.completeM23();
            questTexts.push('两名守灯侍者先后倒下。灯阵骤暗，一条锁魂链从石龛后断裂。');
          } else {
            questTexts.push(`灯巢侍者已击退 ${kills}/2。另一名侍者正将少年剑修推向灯阵。`);
            this.notify(`灯巢战斗：侍者 ${kills}/2`, 'quest');
          }
        }
      }
      if (monster.type === 'jiankui' && this.state.stage === 4) {
        this.addFlag('disciple');
        this.setStage(5);
        this.addLingshi(20);
        questTexts.push('通过入门试炼，成为太虚剑宗外门弟子。');
        this.notify('你成为了太虚剑宗外门弟子。', 'quest');
      }
      if (monster.type === 'jianpo') {
        this.addFlag('boss_defeated');
        this.setStage(16);
        questTexts.push('剑魄已斩，三百年执念就此散去。内冢深处，似有微光。');
        this.notify('剑鸣渐止。剑冢安静了下来。', 'quest');
      }
      this.burst(monster.px, monster.py - 12, '#e8cf9a', 18);
    }
    this.monsters = this.monsters.filter((monster) => !monsters.includes(monster));
    if (waveKills > 0 && this.state.stage === 26 && this.state.flags.includes('m25_assault_started')) {
      this.checkM25WaveClear();
    }
    const gainedExp = this.addExp(exp, true);
    // 同伴独立升级：随战获得少量修为；玩家圆满待渡时实际入账为 0
    const companionGain = companionExp;
    let companionGained = 0;
    if (companionGain > 0) {
      for (const id of this.state.party?.active || []) {
        companionGained += this.addCompanionExp(id, companionGain);
      }
    }
    this.addLingshi(lingshi);
    if (this.activeMainlineId) this.completeMainline(this.activeMainlineId);
    this.grantBondAffection(monsters, boss);
    // 自由战斗/托管击杀雷劫化身：同样触发渡劫晋升（回合制走 afterCombat，此处幂等）
    if (this.pendingTribulation && monsters.some((monster) => monster?.tribulationRealm != null)) {
      this.completeTribulation();
      // 渡劫成功后新境界的经验门槛变化，避免上方按旧境界计算的经验封顶影响后续
      this.activeEnemy = null;
    }
    this.save();
    return { exp: gainedExp, requestedExp: exp, companionExp: companionGained, lingshi, drops, questText: questTexts.join('\n'), boss };
  }

  // 并肩杀敌增进情谊：上阵同伴每场胜仗都会增加好感度（道侣亦然，但结缘后不再重复提示）。
  // 普通胜仗 +2，每多一名敌人 +1，精英 +4，首领 +8，单场至多 +10。
  grantBondAffection(monsters, boss) {
    if (!this.state) return;
    const active = this.state.party?.active || [];
    if (!active.length) return;
    // 同门比试与渡劫化身不算并肩杀敌
    const valid = monsters.filter((monster) => {
      const def = MONSTERS[monster.type];
      return def && !monster.dabiMatch && monster.tribulationRealm == null;
    });
    if (!valid.length) return;
    if (this.combat?.open && this.combat.def?.spar) return;
    let gain = boss ? 8 : 2 + Math.max(0, valid.length - 1);
    if (!boss && valid.some((monster) => MONSTERS[monster.type]?.elite)) gain = Math.max(gain, 4);
    gain = Math.min(10, gain);
    for (const id of active) {
      this.addAffection(id, gain);
    }
  }

  afterDefeat() {
    // 宗门大比：落败只计本场负场，不扣灵石、不传送回城，恢复部分状态后可继续
    if (this.activeEnemy?.dabiMatch) {
      const match = this.activeEnemy;
      this.state.hp = Math.max(1, Math.round(this.maxHp * 0.35));
      this.state.qi = Math.round(this.maxQi * 0.35);
      this.settleDabiMatch(match, 'defeat');
      return { dabi: true, lost: 0 };
    }
    // 渡劫失败：修为保留、重伤回城，可回渡劫台再战
    if (this.pendingTribulation) {
      this.failTribulation();
      return { lost: 0 };
    }
    // M25 守关：玩家力竭倒下即守关失败
    if (this.state.stage === 26 && this.state.flags.includes('m25_assault_started')) {
      this.failM25Assault('你力竭倒下，烽火台无人可守。');
      return { lost: 0 };
    }
    // 镇妖关守关：玩家力竭倒下即守关失败
    if (this.state.scene === 'zhenyao' && this.state.flags.includes('za_assault_started')) {
      this.failZaAssault('你力竭倒下，南门无人可守。');
      return { lost: 0 };
    }
    if (this.activeEnemy?.type === 'shenmo' && this.state.stage === 8) {
      this.state.hp = Math.max(1, Math.round(this.maxHp * 0.5));
      this.state.qi = Math.round(this.maxQi * 0.5);
      this.addFlag('spar_guidance');
      this.learnSkill('liuyun_jianfa');
      this.setStage(9);
      this.notify('沈墨收剑，点出你方才的破绽。你领悟了流云剑法。', 'quest');
      this.save();
      return { spar: true };
    }
    const lost = Math.floor(this.state.lingshi * 0.1);
    this.state.lingshi = Math.max(0, this.state.lingshi - lost);
    this.state.hp = Math.max(1, Math.round(this.maxHp * 0.5));
    this.state.qi = Math.round(this.maxQi * 0.5);
    this.loadScene('village', { x: 20, y: 12 });
    this.notify(`你在青云村醒来。遗失灵石 ${lost} 枚。`, 'error');
    this.save();
    return { lost };
  }

  // 剧情战斗胜利后的连锁演出：回合面板结算与自由战斗逐只击杀共用，
  // 避免自由战斗下 M23 第二名侍者不刷新、通关结局不弹出。
  handleVictoryFollowups(monsters) {
    const list = (Array.isArray(monsters) ? monsters : [monsters]).filter(Boolean);
    if (!list.length) return;
    const m23 = list.find((monster) => monster.id?.startsWith('m23_hunshi_'));
    if (m23) {
      const kills = this.state.counters.m23HunshiKills || 0;
      if (this.state.stage === 24 && m23.id === 'm23_hunshi_0' && kills < 2) {
        this.heal(Math.round(this.maxHp * 0.25), Math.round(this.maxQi * 0.25));
        this.notify('灯阵暂缓。你调息片刻，第二名侍者已挡住去路。', 'quest');
        setTimeout(() => {
          if (this.state.stage === 24 && !this.combat?.isOpen) this.startM23Encounter();
        }, 500);
      } else if (m23.id === 'm23_hunshi_1' && this.state.flags.includes('lamp_nest_found')) {
        this.showM23Aftermath();
      }
    }
    if (this.pendingQuestComplete) {
      const questId = this.pendingQuestComplete;
      this.pendingQuestComplete = null;
      setTimeout(() => {
        if (questId === 'm19_lantern' && this.state.stage === 20) this.showM19QuestComplete();
      }, 220);
    }
  }

  afterCombat(result) {
    const defeated = this.activeEnemy;
    const mainlineId = this.activeMainlineId || this.lastCompletedMainlineId;
    this.lastCompletedMainlineId = null;
    this.resume('combat');
    this.encounterCooldown = 1.6;
    this.activeEnemy = null;
    this.activeMainlineId = null;
    this.ui?.updateHUD(this);
    if (result === 'victory' && mainlineId) {
      const completed = getMainlineTask(mainlineId + 1);
      // 仅在任务首次完成时补结算：残留的任务号（如通关后守关战斗）不得重弹旧结算/通关画面
      if (completed?.id === mainlineId && !this.state.flags.includes(completed.flag)) {
        this.showMainlineCompletion(completed);
      }
    } else if (mainlineId) {
      this.notify('战斗未完成。调整装备与丹药后，可回到金色任务信标重试。', 'quest');
    }
    // 宗门大比：胜利/失败/逃跑都只结算当前一场；逃跑按落败计入，避免卡局
    if (defeated?.dabiMatch) {
      this.settleDabiMatch(defeated, result === 'victory' ? 'victory' : 'defeat');
      this.save();
      return;
    }
    // 渡劫：战胜雷劫化身后方可晋升（必须在 activeEnemy 清空之前判定）
    if (result === 'victory' && defeated?.tribulationRealm != null && this.pendingTribulation) {
      this.completeTribulation();
    } else if (result !== 'victory' && this.pendingTribulation) {
      this.failTribulation();
    }
    if (result === 'victory') this.handleVictoryFollowups(defeated);
    this.save();
  }

  // M19 击退提灯人：只发普通任务完成提示，不弹卷一结局/轮回结算
  showM19QuestComplete() {
    const next = STAGES[this.state.stage];
    const nextText = next
      ? ` 下一目标：${next.title}——${typeof next.objective === 'function' ? next.objective(this.state) : next.objective}。`
      : '';
    this.notify(
      '任务完成·灯主现踪：提灯人已伏诛，化作一缕青烟散去。奖励：山门令 ×1、筑基功法残页 ×1。'
        + nextText,
      'quest',
    );
  }

  showGameCleared() {
    // 幂等：通关瞬发与读档/结算补弹只显示一次
    if (this.gameClearedShown) return;
    this.gameClearedShown = true;
    this.running = false;
    this.keys.clear();
    this.pauseFlags.clear();
    this.ui?.showGameCleared(this);
  }

  // ---------------- 存档 ----------------
  save() {
    if (!this.state) return;
    this.state.x = (this.player.px - TILE / 2) / TILE;
    this.state.y = (this.player.py - SPAWN_OFFSET_Y) / TILE;
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: Date.now(),
          state: this.state,
        }),
      );
    } catch (error) {
      console.warn('存档失败', error);
    }
  }

  resetSave() {
    // 先丢弃内存状态，避免 beforeunload 又把旧存档写回去
    this.stopRealmCinema();
    if (this.realmCeremonyTimer) clearTimeout(this.realmCeremonyTimer);
    this.realmCeremonyTimer = null;
    this.pendingRealmCeremony = null;
    this.realmCinemaOpening = false;
    this.state = null;
    this.running = false;
    this.keys.clear();
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // localStorage 不可用时忽略
    }
  }

  // ---------------- 手动存档（5 个槽位，独立于自动存档） ----------------
  slotInfo(slot) {
    try {
      const raw = localStorage.getItem(SLOT_KEY(slot));
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data?.state) return null;
      const state = data.state;
      return {
        savedAt: data.savedAt || 0,
        playerName: state.playerName || '林砚',
        realm: state.realm || 0,
        scene: state.scene || 'village',
        stage: state.stage || 0,
        difficulty: state.difficulty || 'normal',
        lingshi: state.lingshi || 0,
        gameCleared: Boolean(state.gameCleared),
      };
    } catch {
      return null;
    }
  }

  saveToSlot(slot) {
    if (!this.state) return null;
    // 同步玩家坐标后冻结一份快照，避免后续游玩改动已保存的数据
    this.state.x = (this.player.px - TILE / 2) / TILE;
    this.state.y = (this.player.py - SPAWN_OFFSET_Y) / TILE;
    const snapshot = JSON.parse(JSON.stringify(this.state));
    const payload = {
      version: SAVE_VERSION,
      savedAt: Date.now(),
      state: snapshot,
    };
    try {
      localStorage.setItem(SLOT_KEY(slot), JSON.stringify(payload));
    } catch (error) {
      console.warn('手动存档失败', error);
      return null;
    }
    return this.slotInfo(slot);
  }

  loadSlot(slot) {
    let loaded = null;
    try {
      const raw = localStorage.getItem(SLOT_KEY(slot));
      if (raw) {
        const data = JSON.parse(raw);
        if (data?.state) loaded = this.normalizeState(data.state, data.state.playerName);
      }
    } catch {
      loaded = null;
    }
    if (!loaded) return false;
    this.state = loaded;
    this.begin();
    return true;
  }

  deleteSlot(slot) {
    try {
      localStorage.removeItem(SLOT_KEY(slot));
    } catch {
      // 忽略
    }
  }

  // ---------------- AI 辅助 ----------------
  getAIState() {
    const time = timeInfo(this.state.minutes, this.state.day);
    const inventory = Object.entries(this.state.items)
      .filter(([, count]) => count > 0)
      .slice(0, 8)
      .map(([id, count]) => ({ name: itemName(id), count }));
    return {
      location: MAP_LABELS[this.state.scene] || '青云村',
      timeLabel: time.label,
      realm: this.realmName,
      stage: this.state.stage,
      flags: [...this.state.flags],
      inventory,
    };
  }

  getNpcMeets(id) {
    return this.state?.npcMeets?.[id] || 0;
  }

  bumpNpcMeets(id) {
    if (!this.state) return;
    this.state.npcMeets[id] = (this.state.npcMeets[id] || 0) + 1;
  }

  getCachedGreeting(id) {
    const cache = this.state?.aiGreetings?.[id];
    if (!cache) return null;
    if (cache.day !== this.state.day) return null;
    return cache.text;
  }

  setCachedGreeting(id, text) {
    if (!this.state) return;
    this.state.aiGreetings[id] = { day: this.state.day, text };
  }

  noteAiCall() {
    if (this.state) this.state.aiCalls += 1;
  }

  // ---------------- 粒子 / 渲染 ----------------
  initAmbient() {
    const type = this.map?.ambient || 'leaves';
    const count = type === 'fog' ? 9 : type === 'dust' ? 30 : 34;
    this.ambient = Array.from({ length: count }, () => this.makeAmbientParticle(type, true));
    this.fireflies = isNight(this.state.minutes) || this.map?.dark
      ? Array.from({ length: 16 }, () => ({
          x: Math.random() * 384,
          y: Math.random() * 216,
          phase: Math.random() * Math.PI * 2,
          speed: 0.3 + Math.random() * 0.6,
        }))
      : [];
  }

  makeAmbientParticle(type, initial = false) {
    const base = {
      type,
      x: Math.random() * 384,
      y: initial ? Math.random() * 216 : -10,
      phase: Math.random() * Math.PI * 2,
    };
    if (type === 'leaves') {
      return { ...base, vx: 8 + Math.random() * 16, vy: 10 + Math.random() * 16, size: 2, color: Math.random() > 0.5 ? '#6f9a52' : '#9a8a4a' };
    }
    if (type === 'petals') {
      return { ...base, vx: 10 + Math.random() * 18, vy: 8 + Math.random() * 12, size: 2, color: Math.random() > 0.5 ? '#d8a0b0' : '#e8c8d0' };
    }
    if (type === 'dust') {
      return { ...base, vx: -4 + Math.random() * 8, vy: -4 + Math.random() * 8, size: 1, color: '#a89a78' };
    }
    return { ...base, vx: 3 + Math.random() * 6, vy: -2 + Math.random() * 3, size: 30 + Math.random() * 50, color: '#7a8498' };
  }

  updateAmbient(dt) {
    if (!this.map) return;
    for (const particle of this.ambient) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.phase += dt * 2;
      if (particle.type === 'leaves' || particle.type === 'petals') {
        particle.x += Math.sin(particle.phase) * 12 * dt;
        if (particle.y > 220 || particle.x > 390) Object.assign(particle, this.makeAmbientParticle(particle.type));
      } else if (particle.type === 'dust') {
        if (particle.x < -4) particle.x = 388;
        if (particle.x > 388) particle.x = -4;
        if (particle.y < -4) particle.y = 220;
        if (particle.y > 220) particle.y = -4;
      } else {
        particle.x += Math.sin(particle.phase * 0.4) * 4 * dt;
        if (particle.x > 420) particle.x = -60;
      }
    }
    if (this.fireflies) {
      for (const fly of this.fireflies) {
        fly.phase += dt * fly.speed;
      }
    }
    if (this.map.ambient === 'dust' && Math.random() < dt * 0.5) {
      this.ambient.push(this.makeAmbientParticle('dust'));
      if (this.ambient.length > 40) this.ambient.shift();
    }
  }

  burst(px, py, color, count = 12) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 20 + Math.random() * 55;
      this.fx.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0.5 + Math.random() * 0.5,
        maxLife: 1,
        color,
        size: Math.random() > 0.6 ? 2 : 1,
      });
    }
  }

  // 技能特效：剑弧 / 伤害飘字
  slashFx(px, py, dir, color, radius = 44, life = 0.24) {
    const base = dir === 'left' ? Math.PI : dir === 'right' ? 0 : dir === 'up' ? -Math.PI / 2 : Math.PI / 2;
    this.fx.push({
      type: 'slash', x: px, y: py - 8, radius, color, life, maxLife: life,
      start: base - Math.PI * 0.42, arc: Math.PI * 0.84,
    });
  }

  textFx(px, py, text, color = '#ffe0a0') {
    this.fx.push({ type: 'text', x: px, y: py - 18, vy: -24, text, color, life: 0.75, maxLife: 0.75 });
  }

  skillColor(skill) {
    const name = skill?.name || '';
    if (/火|焰|焚/.test(name)) return '#ff9a5a';
    if (/雷/.test(name)) return '#c8d8ff';
    if (/霜|冰|寒/.test(name)) return '#9fe8ff';
    if (/木|春|青|愈|生/.test(name)) return '#8fd68a';
    if (/剑|锋|斩/.test(name)) return '#dfe8ff';
    return '#ffd27a';
  }

  skillFxKind(skill) {
    const name = skill?.name || '';
    if (/火|焰|焚|炎/.test(name)) return 'fire';
    if (/雷/.test(name)) return 'thunder';
    if (/霜|冰|寒/.test(name)) return 'ice';
    if (/木|春|青|愈|生/.test(name)) return 'wood';
    if (/剑|锋|斩/.test(name)) return 'sword';
    return 'gold';
  }

  // 通用粒子（可选形状：dot / line / petal）
  sprayFx(px, py, opts = {}) {
    const {
      color = '#fff', count = 10, shape = 'dot', size = 2,
      speedMin = 20, speedMax = 60, lifeMin = 0.35, lifeMax = 0.7,
      angle = 0, spread = Math.PI * 2, gravity = 40, spin = 0,
    } = opts;
    for (let i = 0; i < count; i += 1) {
      const a = angle + (Math.random() - 0.5) * spread;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.fx.push({
        type: 'spark', x: px, y: py,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        life, maxLife: life, color, size, shape, gravity,
        rot: Math.random() * Math.PI * 2, spin,
      });
    }
  }

  // 雷光：折线闪电
  boltFx(x1, y1, x2, y2, color = '#dfe8ff') {
    const points = [[x1, y1]];
    const segments = 6;
    for (let i = 1; i < segments; i += 1) {
      const t = i / segments;
      points.push([
        x1 + (x2 - x1) * t + (Math.random() - 0.5) * 12,
        y1 + (y2 - y1) * t + (Math.random() - 0.5) * 12,
      ]);
    }
    points.push([x2, y2]);
    this.fx.push({ type: 'bolt', points, color, life: 0.2, maxLife: 0.2 });
  }

  // 剑气：向前推进的月牙波
  waveFx(px, py, dir, color = '#eef2ff') {
    const vx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    const vy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
    this.fx.push({
      type: 'wave', x: px + vx * 14, y: py + vy * 10, vx: vx * 190, vy: vy * 160,
      angle: Math.atan2(vy, vx), radius: 14, color, life: 0.34, maxLife: 0.34,
    });
  }

  flashFx(color, alpha = 0.2) {
    this.fx.push({ type: 'flash', color, alpha, life: 0.2, maxLife: 0.2 });
  }

  // 技能起手特效：不同流派不同表现（origin 可指定施法者，默认玩家）
  castSkillFx(skill, radius = 64, origin = null) {
    const kind = this.skillFxKind(skill);
    const px = origin?.px ?? this.player.px;
    const py = (origin?.py ?? this.player.py) - 8;
    const dir = origin?.dir || this.player.dir;
    // 按技能范围形态补足视觉：直线出剑气、扇形出剑弧
    const shape = skill?.aoe || 'single';
    if (shape === 'line' && kind !== 'sword') this.waveFx(px, py, dir, this.skillColor(skill));
    if (shape === 'sector') this.slashFx(px, py, dir, this.skillColor(skill), radius * 0.85, 0.26);
    if (kind === 'fire') {
      this.sprayFx(px, py + 4, {
        color: '#ff9a5a', count: 18, speedMin: 10, speedMax: 44,
        angle: -Math.PI / 2, spread: Math.PI * 1.1, gravity: -30, lifeMin: 0.45, lifeMax: 0.9,
      });
      this.sprayFx(px, py, { color: '#ffd27a', count: 8, size: 1, speedMin: 40, speedMax: 92 });
      this.slashFx(px, py, dir, '#ffb15a', radius * 0.85, 0.28);
    } else if (kind === 'thunder') {
      for (let i = 0; i < 4; i += 1) {
        const a = -Math.PI / 2 + (i - 1.5) * 0.6;
        this.boltFx(px, py - 10, px + Math.cos(a) * radius, py + Math.sin(a) * radius, '#dfe8ff');
      }
      this.sprayFx(px, py, { color: '#ffffff', count: 14, size: 1, speedMin: 60, speedMax: 150, lifeMin: 0.2, lifeMax: 0.42, gravity: 0 });
      this.flashFx('#cfdcff', 0.16);
    } else if (kind === 'ice') {
      this.sprayFx(px, py, { color: '#9fe8ff', count: 16, shape: 'line', size: 4, speedMin: 70, speedMax: 160, lifeMin: 0.25, lifeMax: 0.5, gravity: 0 });
      this.sprayFx(px, py, { color: '#e0fbff', count: 10, size: 1, speedMin: 20, speedMax: 60, lifeMin: 0.3, lifeMax: 0.6 });
      this.slashFx(px, py, dir, '#bff0ff', radius * 0.8, 0.3);
    } else if (kind === 'wood') {
      this.sprayFx(px, py + 6, {
        color: '#a8e8a0', count: 16, shape: 'petal', size: 3,
        speedMin: 8, speedMax: 30, angle: -Math.PI / 2, spread: Math.PI * 0.9,
        gravity: -24, lifeMin: 0.5, lifeMax: 1, spin: 2.4,
      });
      this.sprayFx(px, py, { color: '#d8f8c0', count: 8, size: 1, speedMin: 20, speedMax: 50, gravity: -12 });
    } else if (kind === 'sword') {
      this.waveFx(px, py, dir, '#eef2ff');
      const extra = ['up', 'down'];
      for (let i = 0; i < extra.length; i += 1) {
        this.slashFx(px, py, extra[i], '#c8d8ff', radius * (0.8 - i * 0.16), 0.26 + i * 0.06);
      }
      this.sprayFx(px, py, { color: '#ffffff', count: 12, shape: 'line', size: 3, speedMin: 80, speedMax: 170, lifeMin: 0.18, lifeMax: 0.36, gravity: 0 });
    } else {
      this.sprayFx(px, py, { color: '#ffd27a', count: 14, size: 1, speedMin: 40, speedMax: 105 });
      this.slashFx(px, py, dir, '#ffe0a0', radius * 0.85, 0.26);
    }
  }

  updateFx(dt) {
    for (const particle of this.fx) {
      particle.life -= dt;
      if (particle.type === 'ring') {
        const t = 1 - Math.max(0, particle.life) / particle.maxLife;
        particle.radius = particle.maxRadius * (1 - Math.pow(1 - t, 2));
        continue;
      }
      if (particle.type === 'slash' || particle.type === 'bolt' || particle.type === 'flash') continue;
      if (particle.type === 'text') {
        particle.y += (particle.vy || -24) * dt;
        continue;
      }
      if (particle.type === 'wave') {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.radius = 14 + (1 - particle.life / particle.maxLife) * 30;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += (particle.gravity ?? 40) * dt;
      particle.rot = (particle.rot || 0) + (particle.spin || 0) * dt;
    }
    this.fx = this.fx.filter((particle) => particle.life > 0);
  }

  render() {
    if (!this.map || !this.state) return;
    const ctx = this.ctx;
    const cam = { x: Math.round(this.camera.x), y: Math.round(this.camera.y) };
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#07090c';
    ctx.fillRect(0, 0, 384, 216);
    this.map.drawBase(ctx, cam);
    this.drawFormation(ctx, cam);

    const drawables = [];
    for (const decor of this.decor) {
      if (decor.when && !decor.when(this)) continue;
      if (decor.hideFlag && this.state.flags.includes(decor.hideFlag)) continue;
      if (decor.hideUnless && !this.state.flags.includes(decor.hideUnless)) continue;
      drawables.push({
        y: decor.y * TILE + SPAWN_OFFSET_Y,
        draw: () => drawDecoration(ctx, decor, this),
      });
    }
    for (const chest of this.chests) {
      drawables.push({
        y: chest.py,
        draw: () => {
          drawDecoration(ctx, { type: 'chest', x: chest.x, y: chest.y, opened: chest.opened }, this);
        },
      });
    }
    for (const herb of this.herbs) {
      drawables.push({
        y: herb.py,
        draw: () => {
          const bob = Math.sin(performance.now() / 420 + herb.x) * 1;
          drawDecoration(ctx, { type: 'herb', x: herb.x, y: herb.y + bob / TILE }, this);
          ctx.fillStyle = 'rgba(200,255,200,0.7)';
          ctx.fillRect(herb.px + 2, herb.py - 14 + bob, 1, 1);
        },
      });
    }
    if (this.kite) {
      drawables.push({
        y: this.kite.py,
        draw: () => {
          const bob = Math.sin(performance.now() / 500) * 2;
          drawDecoration(ctx, { type: 'kite', x: this.kite.x, y: this.kite.y + bob / TILE }, this);
        },
      });
    }
    for (const npc of this.npcs) {
      drawables.push({
        y: npc.py,
        draw: () => this.drawNpc(ctx, cam, npc),
      });
    }
    // 防御塔阵法：塔楼参与实体排序绘制（多座塔同时绘制）
    for (const zone of this.progression?.formationZones?.() || []) {
      if (!zone.tower || zone.scene !== this.state.scene) continue;
      const towerZone = zone;
      drawables.push({
        y: towerZone.y * TILE + SPAWN_OFFSET_Y + 6,
        draw: () => this.drawFormationTower(ctx, cam, towerZone),
      });
    }
    for (const f of this.followers || []) {
      drawables.push({
        y: f.py,
        draw: () => this.drawCompanion(ctx, cam, f),
      });
    }
    for (const monster of this.monsters) {
      if (!monster.alive) continue;
      drawables.push({
        y: monster.py,
        draw: () => this.drawMonster(ctx, cam, monster),
      });
    }
    drawables.push({
      y: this.player.py,
      draw: () => this.drawPlayer(ctx, cam),
    });
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    this.map.drawOverhead(ctx, cam);
    this.drawAmbient(ctx);
    this.drawFx(ctx, cam);
    this.drawLighting(ctx, cam);
    this.drawMapMarkers(ctx, cam);
    this.drawInteractMarker(ctx, cam);
  }

  // 绘制地图上的阵法：光环范围 + 旋转符纹 + 阵眼（多阵同时绘制）
  drawFormation(ctx, cam) {
    for (const zone of this.progression?.formationZones?.() || []) {
      if (zone.scene !== this.state.scene) continue;
      const cx = Math.round(zone.x * TILE + TILE / 2 - cam.x);
      const cy = Math.round(zone.y * TILE + SPAWN_OFFSET_Y - cam.y);
      const r = zone.radiusTiles * TILE;
      const t = performance.now() / 1000;
      const color = zone.def.color || '#8fd6c8';
      ctx.save();
      ctx.globalAlpha = 0.14 + Math.sin(t * 2.4) * 0.05;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.4;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * (0.33 + i * 0.33), 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 8; i += 1) {
        const angle = t * 0.8 + (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * r * 0.33, cy + Math.sin(angle) * r * 0.33);
        ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = color;
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
      ctx.font = "7px 'Microsoft YaHei', sans-serif";
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(8,10,14,0.86)';
      ctx.fillRect(cx - 22, cy - r - 11, 44, 10);
      ctx.fillStyle = color;
      ctx.fillText(zone.def.name, cx - 19, cy - r - 10);
      ctx.restore();
    }
  }

  // 防御塔楼造型：塔基 + 塔身 + 灵光塔顶
  drawFormationTower(ctx, cam, zone) {
    const tower = zone.tower;
    const color = tower.color || zone.def.color || '#c9b98a';
    const x = Math.round(zone.x * TILE + TILE / 2 - cam.x);
    const y = Math.round(zone.y * TILE + SPAWN_OFFSET_Y - cam.y);
    const pulse = 0.45 + Math.sin(performance.now() / 300) * 0.3;
    ctx.save();
    ctx.fillStyle = '#33291e';
    ctx.fillRect(x - 6, y - 2, 12, 6);
    ctx.fillStyle = '#5a4a36';
    ctx.fillRect(x - 4, y - 9, 8, 8);
    ctx.fillStyle = '#7a6850';
    ctx.fillRect(x - 5, y - 11, 10, 3);
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.fillStyle = color;
    ctx.fillRect(x - 3, y - 17, 6, 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f5efe0';
    ctx.fillRect(x - 1, y - 15, 2, 2);
    ctx.restore();
  }

  drawMapMarkers(ctx, cam) {
    const pulse = Math.sin(performance.now() / 350);
    const task = getMainlineTask(this.state.stage);
    const tag = (x, y, text, color) => {
      ctx.font = "7px 'Microsoft YaHei', sans-serif";
      const width = Math.ceil(ctx.measureText(text).width) + 6;
      const left = clamp(Math.round(x - width / 2), 2, 382 - width);
      ctx.fillStyle = 'rgba(8,10,14,0.86)';
      ctx.fillRect(left, Math.round(y) - 7, width, 10);
      ctx.fillStyle = color;
      ctx.fillRect(left, Math.round(y) - 7, 1, 10);
      ctx.fillRect(left + width - 1, Math.round(y) - 7, 1, 10);
      ctx.textBaseline = 'top';
      ctx.fillText(text, left + 3, Math.round(y) - 6);
    };

    for (const portal of this.map.portals || []) {
      const x = Math.round(portal.x + portal.w / 2 - cam.x);
      const y = Math.round(portal.y + portal.h / 2 - cam.y);
      if (x < -20 || x > 404 || y < -20 || y > 236) continue;
      const open = this.canEnterMap(portal.target);
      const color = open ? '#9bd9c7' : '#b76b66';
      ctx.fillStyle = color;
      ctx.fillRect(x - 2, y - 5, 4, 10);
      ctx.fillStyle = 'rgba(8,10,14,0.9)';
      ctx.fillRect(x - 1, y - 4, 2, 8);
      tag(x, y - 12, `${portal.label}${open ? '' : ' · 未开放'}`, color);
    }

    for (const decor of this.decor) {
      if (decor.when && !decor.when(this)) continue;
      if (decor.hideFlag && this.state.flags.includes(decor.hideFlag)) continue;
      if (decor.hideUnless && !this.state.flags.includes(decor.hideUnless)) continue;
      const x = Math.round(decor.x * TILE + TILE / 2 - cam.x);
      const y = Math.round(decor.y * TILE + SPAWN_OFFSET_Y - cam.y);
      if (x < -30 || x > 414 || y < -30 || y > 246) continue;

      if (decor.interact?.teleport) {
        ctx.strokeStyle = `rgba(127,208,192,${0.45 + pulse * 0.2})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(x, y + 1, 10 + pulse * 2, 4 + pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#a8f4e0';
        ctx.fillRect(x - 1, y - 20 + pulse, 3, 3);
        tag(x, y - 30 + pulse, '传送石', '#a8f4e0');
      } else if (decor.story) {
        const markerY = y - 18 + Math.round(pulse);
        ctx.fillStyle = '#eed9a8';
        ctx.beginPath();
        ctx.moveTo(x, markerY - 3);
        ctx.lineTo(x + 3, markerY);
        ctx.lineTo(x, markerY + 3);
        ctx.lineTo(x - 3, markerY);
        ctx.closePath();
        ctx.fill();
        tag(x, markerY - 11, decor.interact?.title || decor.story.title, '#eed9a8');
      }
    }

    if (task?.scene === this.state.scene) {
      const tx = task.x * TILE + TILE / 2 - cam.x;
      const ty = task.y * TILE + SPAWN_OFFSET_Y - cam.y;
      const onScreen = tx >= 12 && tx <= 372 && ty >= 20 && ty <= 204;
      if (onScreen) {
        ctx.fillStyle = `rgba(238,217,168,${0.08 + (pulse + 1) * 0.04})`;
        ctx.fillRect(Math.round(tx) - 5, Math.round(ty) - 34, 10, 34);
        ctx.strokeStyle = '#f2cf79';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(tx, ty + 1, 12 + pulse * 2, 5 + pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fff0b0';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 25 + pulse);
        ctx.lineTo(tx + 5, ty - 20 + pulse);
        ctx.lineTo(tx, ty - 15 + pulse);
        ctx.lineTo(tx - 5, ty - 20 + pulse);
        ctx.closePath();
        ctx.fill();
        tag(tx, ty - 38 + pulse, `当前目标·${task.location}`, '#f2cf79');
      } else {
        const dx = tx - 192;
        const dy = ty - 108;
        const len = Math.hypot(dx, dy) || 1;
        const ax = clamp(192 + (dx / len) * 116, 22, 362);
        const ay = clamp(108 + (dy / len) * 72, 24, 192);
        const angle = Math.atan2(dy, dx);
        ctx.save();
        ctx.translate(Math.round(ax), Math.round(ay));
        ctx.rotate(angle);
        ctx.fillStyle = '#f2cf79';
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(-4, -4);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        const steps = Math.round(dist(this.player.px, this.player.py, task.x * TILE + 8, task.y * TILE + SPAWN_OFFSET_Y) / TILE);
        tag(ax, ay - 14, `${task.location} ${steps}格`, '#f2cf79');
      }
    }

    for (const chest of this.chests) {
      if (chest.opened) continue;
      const x = Math.round(chest.px - cam.x);
      const y = Math.round(chest.py - cam.y - 11 + pulse);
      ctx.fillStyle = '#f3d18b';
      ctx.fillRect(x - 1, y - 2, 2, 5);
      ctx.fillRect(x - 2, y - 1, 4, 2);
    }

    for (const herb of this.herbs) {
      const x = Math.round(herb.px - cam.x);
      const y = Math.round(herb.py - cam.y - 12 + pulse);
      ctx.fillStyle = '#b6ef9c';
      ctx.fillRect(x - 1, y - 1, 2, 2);
      if (pulse > 0.55) {
        ctx.fillRect(x - 3, y, 1, 1);
        ctx.fillRect(x + 2, y, 1, 1);
        ctx.fillRect(x, y - 3, 1, 1);
        ctx.fillRect(x, y + 2, 1, 1);
      }
    }
  }

  drawShadow(ctx, px, py, width = 6) {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(px - this.camera.x, py - 1 - this.camera.y, width, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer(ctx, cam) {
    const sprite = getCharacterSprite('player', this.player.dir, this.player.frame);
    const jump = Math.round(this.player.ceremonyJump || 0);
    this.drawShadow(ctx, this.player.px, this.player.py, 6);
    if (this.realmCinema) {
      const t = performance.now() / 420;
      const x = Math.round(this.player.px - cam.x);
      const y = Math.round(this.player.py - cam.y);
      ctx.save();
      ctx.globalAlpha = 0.45 + Math.sin(t) * 0.18;
      ctx.strokeStyle = '#f2cf79';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, 12 + Math.sin(t) * 2, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = '#fff0b0';
      for (let i = 0; i < 4; i += 1) {
        const angle = t + i * Math.PI / 2;
        ctx.fillRect(Math.round(x + Math.cos(angle) * 15), Math.round(y - 12 + Math.sin(angle) * 8), 1, 2);
      }
      ctx.restore();
    }
    ctx.drawImage(sprite, Math.round(this.player.px - 8 - cam.x), Math.round(this.player.py - 20 - cam.y + jump));
  }

  drawNpc(ctx, cam, npc) {
    if (npc.ceremonyHidden) return;
    const jump = Math.round(npc.ceremonyJump || 0);
    this.drawShadow(ctx, npc.px, npc.py, 6);
    const frame = npc.moving ? Math.floor(performance.now() / 180) % 2 : 0;
    const sprite = getCharacterSprite(npc.def.sprite, npc.dir, frame);
    const sx = Math.round(npc.px - 8 - cam.x);
    const sy = Math.round(npc.py - 20 - cam.y + jump);
    ctx.drawImage(sprite, sx, sy);
    if (npc.ceremonySpeaking && this.realmCinema) {
      const x = Math.round(npc.px - cam.x);
      const y = Math.round(npc.py - cam.y - 34 + jump);
      ctx.font = "7px 'Microsoft YaHei', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const width = Math.ceil(ctx.measureText(npc.def.name).width) + 8;
      ctx.fillStyle = 'rgba(8,10,14,0.86)';
      ctx.fillRect(x - width / 2, y, width, 11);
      ctx.fillStyle = '#f2cf79';
      ctx.fillText(npc.def.name, x, y + 2);
      ctx.textAlign = 'left';
    }
    if (npc.def.ai && this.aiConfig?.aiEnabled) {
      const t = performance.now() / 700 + npc.seed;
      ctx.fillStyle = `rgba(127,212,184,${0.35 + Math.sin(t) * 0.2})`;
      ctx.fillRect(Math.round(npc.px - cam.x) - 1, Math.round(npc.py - 25 - cam.y + jump), 2, 2);
    }
  }

  drawMonster(ctx, cam, monster) {
    const float = monster.boss ? Math.sin(performance.now() / 500) * 3 : 0;
    this.drawShadow(ctx, monster.px, monster.py, monster.boss ? 9 : 6);
    if (monster.boss) {
      const glow = ctx.createRadialGradient(
        monster.px - cam.x,
        monster.py - 12 - cam.y,
        2,
        monster.px - cam.x,
        monster.py - 12 - cam.y,
        26,
      );
      glow.addColorStop(0, 'rgba(111,200,232,0.25)');
      glow.addColorStop(1, 'rgba(111,200,232,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(monster.px - cam.x - 28, monster.py - cam.y - 40, 56, 56);
    }
    // 妖族等自定义怪无专属精灵图：按 MONSTERS.sprite 解析到复用形象，避免红色占位方块
    const sprite = getMonsterSprite(MONSTERS[monster.type]?.sprite || monster.type);
    ctx.drawImage(
      sprite,
      Math.round(monster.px - 10 - cam.x),
      Math.round(monster.py - 20 - cam.y + float),
    );
    // 自由战斗：怪物头顶显示实时血条
    if (monster.mapHp !== undefined) {
      const ratio = Math.max(0, Math.min(1, monster.mapHp / (monster.mapMaxHp || 1)));
      const barWidth = monster.boss ? 22 : 16;
      const bx = Math.round(monster.px - cam.x - barWidth / 2);
      const by = Math.round(monster.py - cam.y - (monster.boss ? 42 : 25) + float);
      ctx.fillStyle = 'rgba(8,10,14,0.78)';
      ctx.fillRect(bx - 1, by - 1, barWidth + 2, 5);
      ctx.fillStyle = ratio > 0.3 ? '#d95f5f' : '#e8b05f';
      ctx.fillRect(bx, by, Math.round(barWidth * ratio), 3);
    }
    // 首领头顶名牌：任务首领与世界首领在地图上清晰可辨
    if (monster.boss && monster.alive) {
      const label = monster.name || MONSTERS[monster.type]?.name || monster.type;
      ctx.font = "7px 'Microsoft YaHei', sans-serif";
      ctx.textBaseline = 'top';
      const width = ctx.measureText(label).width + 6;
      const bx = Math.round(monster.px - cam.x - width / 2);
      const by = Math.round(monster.py - cam.y - 30 + float);
      ctx.fillStyle = 'rgba(8,10,14,0.82)';
      ctx.fillRect(bx, by, width, 10);
      ctx.strokeStyle = 'rgba(239,185,95,0.9)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, width - 1, 9);
      ctx.fillStyle = '#efb95f';
      ctx.fillText(label, bx + 3, by + 2);
    }
  }

  drawAmbient(ctx) {
    for (const particle of this.ambient) {
      if (particle.type === 'fog') {
        ctx.fillStyle = `rgba(120,130,150,${0.035 + Math.sin(particle.phase) * 0.012})`;
        ctx.beginPath();
        ctx.ellipse(particle.x, particle.y, particle.size, particle.size * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (particle.type === 'leaves' || particle.type === 'petals') {
        ctx.fillStyle = particle.color;
        const wobble = Math.sin(particle.phase) * 1.5;
        ctx.fillRect(Math.round(particle.x + wobble), Math.round(particle.y), particle.size, 1);
      } else {
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = 0.35 + Math.sin(particle.phase) * 0.2;
        ctx.fillRect(Math.round(particle.x), Math.round(particle.y), 1, 1);
        ctx.globalAlpha = 1;
      }
    }
    if (this.fireflies) {
      for (const fly of this.fireflies) {
        const alpha = 0.25 + Math.sin(fly.phase) * 0.25;
        const x = fly.x + Math.sin(fly.phase * 0.7) * 14;
        const y = fly.y + Math.cos(fly.phase * 0.5) * 8;
        ctx.fillStyle = `rgba(210,240,150,${Math.max(0, alpha)})`;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
        if (alpha > 0.4) {
          ctx.fillStyle = `rgba(210,240,150,${alpha * 0.2})`;
          ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        }
      }
    }
  }

  drawFx(ctx, cam) {
    for (const particle of this.fx) {
      const x = Math.round(particle.x - cam.x);
      const y = Math.round(particle.y - cam.y);
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      if (particle.type === 'ring') {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = particle.width;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, particle.radius), 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }
      if (particle.type === 'slash') {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, particle.radius, particle.start, particle.start + particle.arc);
        ctx.stroke();
        continue;
      }
      if (particle.type === 'text') {
        ctx.fillStyle = particle.color;
        ctx.font = 'bold 9px "Noto Sans SC", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(particle.text, x, y);
        ctx.textAlign = 'left';
        continue;
      }
      if (particle.type === 'flash') {
        const width = ctx.canvas?.width || 384;
        const height = ctx.canvas?.height || 216;
        ctx.globalAlpha = alpha * (particle.alpha || 0.2);
        ctx.fillStyle = particle.color;
        ctx.fillRect(0, 0, width, height);
        continue;
      }
      if (particle.type === 'bolt' && particle.points?.length) {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(particle.points[0][0] - cam.x, particle.points[0][1] - cam.y);
        for (let i = 1; i < particle.points.length; i += 1) {
          ctx.lineTo(particle.points[i][0] - cam.x, particle.points[i][1] - cam.y);
        }
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.8;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
        continue;
      }
      if (particle.type === 'wave') {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(particle.angle || 0);
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, particle.radius, -1.05, 1.05);
        ctx.stroke();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, particle.radius + 3, -0.9, 0.9);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      if (particle.shape === 'line') {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = particle.size >= 4 ? 1.5 : 1;
        const len = particle.size >= 4 ? 7 : 4;
        const cos = Math.cos(particle.rot || 0);
        const sin = Math.sin(particle.rot || 0);
        ctx.beginPath();
        ctx.moveTo(x - cos * len, y - sin * len);
        ctx.lineTo(x + cos * len, y + sin * len);
        ctx.stroke();
        continue;
      }
      if (particle.shape === 'petal') {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(particle.rot || 0);
        ctx.fillStyle = particle.color;
        ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
        ctx.restore();
        continue;
      }
      ctx.fillStyle = particle.color;
      ctx.fillRect(x, y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  drawLighting(ctx, cam) {
    if (!this.map) return;
    const night = isNight(this.state.minutes);
    const dark = this.map.dark;
    let alpha = 0;
    let color = 'rgba(5,8,18,1)';
    if (dark) {
      alpha = 0.72;
      color = 'rgba(4,5,10,1)';
    } else if (night) {
      alpha = 0.55;
      color = 'rgba(6,10,26,1)';
    } else if (isDusk(this.state.minutes)) {
      alpha = 0.24;
      color = 'rgba(28,16,24,1)';
    } else if (isDawn(this.state.minutes)) {
      alpha = 0.12;
      color = 'rgba(40,30,22,1)';
    }
    if (alpha <= 0) return;
    const lc = this.lightCtx;
    lc.clearRect(0, 0, 384, 216);
    lc.globalCompositeOperation = 'source-over';
    lc.fillStyle = color;
    lc.globalAlpha = alpha;
    lc.fillRect(0, 0, 384, 216);
    lc.globalAlpha = 1;
    lc.globalCompositeOperation = 'destination-out';
    const px = this.player.px - cam.x;
    const py = this.player.py - 12 - cam.y;
    const playerRadius = dark ? 74 : night ? 62 : 50;
    const gradient = lc.createRadialGradient(px, py, 4, px, py, playerRadius);
    gradient.addColorStop(0, 'rgba(0,0,0,0.95)');
    gradient.addColorStop(0.55, 'rgba(0,0,0,0.65)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = gradient;
    lc.beginPath();
    lc.arc(px, py, playerRadius, 0, Math.PI * 2);
    lc.fill();
    for (const light of this.map.lights || []) {
      const lx = light.x * TILE - cam.x;
      const ly = light.y * TILE - cam.y;
      const g = lc.createRadialGradient(lx, ly, 2, lx, ly, light.r);
      g.addColorStop(0, 'rgba(0,0,0,0.9)');
      g.addColorStop(0.6, 'rgba(0,0,0,0.45)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = g;
      lc.beginPath();
      lc.arc(lx, ly, light.r, 0, Math.PI * 2);
      lc.fill();
    }
    lc.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.lightCanvas, 0, 0);
    // 暖色灯光
    ctx.globalCompositeOperation = 'lighter';
    for (const light of this.map.lights || []) {
      const lx = light.x * TILE - cam.x;
      const ly = light.y * TILE - cam.y;
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, light.r * 0.7);
      g.addColorStop(0, `${light.color}22`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, light.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  drawInteractMarker(ctx, cam) {
    if (!this.interactTarget) return;
    const target = this.interactTarget;
    const t = performance.now() / 380;
    const y = target.py - 27 + Math.sin(t) * 2;
    const x = target.px;
    ctx.fillStyle = '#eed9a8';
    ctx.beginPath();
    ctx.moveTo(Math.round(x - cam.x), Math.round(y - 3 - cam.y));
    ctx.lineTo(Math.round(x + 3 - cam.x), Math.round(y - cam.y));
    ctx.lineTo(Math.round(x - cam.x), Math.round(y + 3 - cam.y));
    ctx.lineTo(Math.round(x - 3 - cam.x), Math.round(y - cam.y));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(238,217,168,0.25)';
    ctx.fillRect(Math.round(x - 4 - cam.x), Math.round(y - 5 - cam.y), 9, 9);
  }

  // ---------------- 输入 ----------------
  bindInput() {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  onKeyDown(event) {
    const tag = event.target?.tagName?.toLowerCase();
    const typing = tag === 'input' || tag === 'textarea';
    if (typing) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.dialogue?.close();
      }
      return;
    }
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd'].includes(key)) {
      event.preventDefault();
    }
    if (this.realmCinema) {
      if (!event.repeat && [' ', 'enter', 'e'].includes(key)) {
        event.preventDefault();
        this.realmCinema.next();
      } else if (key === 'escape') {
        event.preventDefault();
        this.realmCinema.skip();
      }
      return;
    }
    if (key === 'escape') {
      if (this.ui?.confirmOpen) return;
      if (this.dialogue?.isOpen) {
        this.dialogue.close();
        return;
      }
      if (this.ui?.panelOpen) {
        this.ui.closePanel();
        return;
      }
      if (this.combat?.isOpen) return;
      this.ui?.openPanel('settings');
      return;
    }
    if (!this.running || !this.state) return;
    if (key === 't' && !event.repeat && !this.ui?.panelOpen && !this.ui?.confirmOpen && !this.dialogue?.isOpen) {
      this.toggleAutoAttack();
      return;
    }
    if (this.paused) return;
    if (key === 'e' || key === ' ' || key === 'enter') {
      this.interact();
      return;
    }
    if (key === 'i') {
      this.ui?.openPanel('inventory');
      return;
    }
    if (key === 'j') {
      this.playerFreeAttack();
      return;
    }
    if (['1', '2', '3', '4'].includes(key)) {
      this.playerFreeSkill(Number(key) - 1);
      return;
    }
    if (key === 'q') {
      this.ui?.openPanel('quests');
      return;
    }
    if (key === 'c') {
      this.ui?.openPanel('character');
      return;
    }
    if (key === 'p') {
      this.ui?.openPanel('party');
      return;
    }
    if (key === 'h') {
      this.ui?.openPanel('help');
      return;
    }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      this.keys.add(key);
    }
  }

  onKeyUp(event) {
    const key = event.key.toLowerCase();
    this.keys.delete(key);
  }

  setVirtualKey(key, pressed) {
    if (pressed) this.keys.add(key);
    else this.keys.delete(key);
  }

  // ---------------- 调试/UI 辅助 ----------------
  // 按剧情顺序返回下一条未完成的主线（M198 血色南门位于任务 85 与 86 之间）
  nextMainlineTask(fromId = 0) {
    const flags = this.state.flags || [];
    return (
      Object.values(MAINLINE)
        .filter((task) => task.id !== 198 && task.id > fromId && !flags.includes(task.flag))
        .sort((a, b) => a.id - b.id)[0] || null
    );
  }

  getQuestInfo() {
    const s = this.state;
    // M198「血色南门」独立于阶段链：击败谢无咎后置顶显示守关状态
    if (s.stage >= 87 && !s.flags.includes('mainline_198')) {
      if (s.flags.includes('za_assault_started')) {
        const remaining = (s.counters.zaWaveTotal || 0) - (s.counters.zaWaveKills || 0);
        const hp = s.counters.zaGateHp ?? Game.ZA_GATE_MAX_HP;
        return {
          title: '血色南门',
          objective: `守住镇妖关南门：尚有 ${remaining} 名妖族，赤炎妖帅压阵\n南门耐久 ${hp}/${Game.ZA_GATE_MAX_HP}${hp <= 65 ? '——危急！' : ''}`,
          hint: '妖军自四面八方攻向南门，优先截杀逼近南门的敌人；南门被凿穿或你力竭倒下即失败。',
          stage: s.stage,
        };
      }
      if (s.scene === 'zhenyao') {
        return {
          title: '血色南门',
          objective: '前往镇妖关南门 (22,24)，与跛脚阿翁并肩守关（靠近后按 E 开启守关）',
          hint: '赤炎妖帅将亲率妖军自北、南、东、西四面压向南门；开启前建议补满气血与灵力。',
          stage: s.stage,
        };
      }
    }
    // 重演/守关阶段（stage 199）恰为 EPILOGUE_STAGE 索引：非通关态应继续指向下一条未完成的主线
    if (s.stage >= FINAL_MAINLINE_ID + 1 && !s.gameCleared) {
      // 血色南门位于任务 85 之后，故从其后续主线继续（正常即「拒绝帝位」）
      const nextTask = this.nextMainlineTask(85);
      if (nextTask) {
        return {
          title: nextTask.title,
          objective: `前往${nextTask.sceneName}·${nextTask.location}，完成「${nextTask.title}」`,
          hint: `当前目标位于${nextTask.sceneName} ${nextTask.x},${nextTask.y}。靠近金色任务信标后按 E。`,
          stage: s.stage,
        };
      }
      return {
        title: '九州长明 · 自由探索',
        objective: '主线已收官。可自由探索九州，或前往镇妖关南门重温守关。',
        hint: '任务重演、地图传送可在任务卷轴与设置中使用。',
        stage: s.stage,
      };
    }
    const stage = STAGES[s.stage] || STAGES[0];
    return {
      title: stage.title,
      objective: stage.objective(s),
      hint: typeof stage.hint === 'function' ? stage.hint(s) : stage.hint,
      stage: s.stage,
    };
  }

  // M198「血色南门」任务卷轴条目：击败谢无咎后解锁，显示于当前主线之后
  getZaGateQuestRow() {
    const s = this.state;
    if (s.stage < 87) return null;
    if (s.flags.includes('mainline_198')) {
      return {
        done: true,
        title: '血色南门 · 已守住',
        objective: '赤月沉入界河，南门砖上封着的百年残魂一一显形，朝你抱拳后散作满城灯火。',
        hint: '镇妖关南门 · 跛脚阿翁仍在门下把酒',
      };
    }
    if (s.flags.includes('za_assault_started')) {
      const remaining = (s.counters.zaWaveTotal || 0) - (s.counters.zaWaveKills || 0);
      const hp = s.counters.zaGateHp ?? Game.ZA_GATE_MAX_HP;
      return {
        done: false,
        title: '血色南门 · 妖潮强攻中',
        objective: `尚有 ${remaining} 名妖族，赤炎妖帅压阵；南门耐久 ${hp}/${Game.ZA_GATE_MAX_HP}${hp <= 65 ? '——危急！' : ''}`,
        hint: '妖军自四面八方攻门，优先截杀逼近南门的敌人；南门被凿穿或你力竭倒下即失败。',
      };
    }
    return {
      done: false,
      title: '血色南门（可开启）',
      objective: '前往镇妖关南门 (22,24)，与跛脚阿翁并肩守关（靠近后按 E 开启）',
      hint: '赤炎妖帅将亲率妖军自北、南、东、西四面压向南门；开启前建议补满气血与灵力。',
    };
  }

  // 任务重演：列出已完成的主线任务，可重新开启
  replayableTasks() {
    const all = Object.values(MAINLINE);
    // 按剧情顺序排列：血色南门（198）位于「谢无咎」（85）与「拒绝帝位」（86）之间
    //（对象整数键按数值升序，198 会被排到末尾，须显式排序）
    all.sort((a, b) => (a.id === 198 ? 85.5 : a.id) - (b.id === 198 ? 85.5 : b.id));
    // 测试模式：全部任务（含未完成、隐藏任务）均可重演
    if (this.state.testMode) {
      return all.map((task) => ({
        id: task.id, title: task.title, scene: task.scene, sceneName: task.sceneName, location: task.location,
        done: this.state.flags.includes(task.flag),
      }));
    }
    return all
      .filter((task) => this.state.flags.includes(task.flag))
      .map((task) => ({ id: task.id, title: task.title, scene: task.scene, sceneName: task.sceneName, location: task.location, done: true }));
  }

  // 重演任务时需一并重置的流程标记与计数器（否则重做时会被旧进度跳过）
  static REPLAY_CLEANUP = {
    22: { flags: ['m22_clue_dock', 'm22_clue_stele', 'm22_clue_lake'] },
    23: { flags: ['m23_fight_started', 'lamp_nest_found', 'm25_wave1_won', 'm25_wave2_won'], counters: ['m23HunshiKills'] },
    25: { flags: ['m25_assault_started', 'm25_wave1_won', 'm25_wave2_won'], counters: ['m25Wave', 'm25WaveKills', 'm25WaveTotal', 'm25BeaconHp', 'm25BeaconWarn', 'm25Kills', 'm25ForceTotal'] },
    198: { flags: ['za_assault_started', 'za_gate_defended'], counters: ['zaWave', 'zaWaveKills', 'zaWaveTotal', 'zaGateHp', 'zaGateWarn', 'zaBossBriefed'] },
  };

  // M25 守关：三波敌军（每波从四面八方压向烽火台）与烽火台参数
  static M25_BEACON_MAX_HP = 200;
  static M25_WAVES = [
    // 第一波：先锋妖狼群
    ['wolf', 'wolf', 'human_assassin', 'wolf', 'human_assassin', 'jianling'],
    // 第二波：牧魂人主力
    ['wolf', 'human_assassin', 'human_swordsman', 'wolf', 'human_assassin', 'human_swordsman', 'wolf', 'jianling'],
    // 第三波：全军压上（妖狼王压阵）
    ['human_assassin', 'human_swordsman', 'wolf', 'human_assassin', 'human_swordsman', 'wolf', 'human_assassin', 'wolf', 'human_swordsman', 'wolf_lord'],
  ];
  // 烽火狼烟台（地图中心 21,13）实体坐标（像素）
  static M25_BEACON = { x: 21 * TILE + TILE / 2, y: 13 * TILE + SPAWN_OFFSET_Y };
  static M25_ASSAULT_SPAWNS = [
    // 北面（关城方向）
    { type: 'wolf', x: 20, y: 2 }, { type: 'human_assassin', x: 26, y: 2 }, { type: 'wolf', x: 27, y: 3 },
    // 南面（荒原方向）
    { type: 'human_assassin', x: 12, y: 25 }, { type: 'wolf', x: 22, y: 25 }, { type: 'jianling', x: 28, y: 25 },
    // 西面（临江城方向）
    { type: 'human_swordsman', x: 2, y: 17 }, { type: 'wolf', x: 2, y: 21 },
    // 东面（皇城古道方向）
    { type: 'human_assassin', x: 39, y: 9 }, { type: 'human_assassin', x: 39, y: 13 },
  ];

  makeM25AssaultMonster(spawn, index, idSuffix = '') {
    const scale = 0.55 + 4 * 0.12;
    return {
      kind: 'monster',
      id: `m25_assault_${index}${idSuffix}`,
      type: spawn.type,
      px: spawn.x * TILE + TILE / 2,
      py: spawn.y * TILE + SPAWN_OFFSET_Y,
      homeX: Game.M25_BEACON.x,
      homeY: Game.M25_BEACON.y,
      wander: 0,
      alive: true,
      groupId: '',
      targetX: Game.M25_BEACON.x,
      targetY: Game.M25_BEACON.y,
      wait: Math.random() * 1.5,
      dir: 'down',
      seed: index + 1,
      scale,
    };
  }

  // 镇妖关「血色南门」守关：赤炎妖帅亲率一波妖军四面压向南门，南门耐久被凿穿或玩家力竭即失败
  // 套装部件掉落表：非售卖部件只能通过这些敌人获得（worldBoss 首杀必掉）
  static ARMOR_DROP_TABLE = {
    jianling: [{ id: 'ar_qy_gloves', chance: 0.12 }],
    youhun_denglong: [{ id: 'ar_jf_boots', chance: 0.12 }],
    human_assassin: [
      { id: 'ar_cx_gloves', chance: 0.1 },
      { id: 'ar_tx_gloves', chance: 0.06 },
      { id: 'ar_xs_boots', chance: 0.08 },
    ],
    wolf_lord: [{ id: 'ar_zy_gloves', chance: 0.1 }],
    wanxiang_mozun: [{ id: 'ar_wx_helmet', chance: 1 }, { id: 'ar_tg_boots', chance: 1 }],
  };

  static ZA_GATE_MAX_HP = 260;
  static ZA_WAVES = [
    // 合为一波，总兵力与原先三波相同（24 名）：妖帅压阵 + 妖骑先锋 6 + 妖巫/狂妖主力 8 + 总攻杂兵 9
    // 妖帅排在首位 → 从北面关城方向（远端）入场，需行军才会进入玩家视野
    [
      'yao_zhanshuai',
      'yao_rider', 'yao_rider', 'yao_rider', 'yao_rider', 'yao_rider', 'yao_rider',
      'yao_shaman', 'yao_berserker', 'yao_shaman', 'yao_berserker', 'yao_shaman', 'yao_berserker', 'yao_shaman', 'yao_berserker',
      'yao_berserker', 'yao_rider', 'yao_shaman', 'yao_berserker', 'yao_rider', 'yao_shaman', 'yao_berserker', 'yao_rider', 'yao_berserker',
    ],
  ];
  // 镇妖关南门（22,24）实体坐标（像素）
  static ZA_GATE = { x: 22 * TILE + TILE / 2, y: 24 * TILE + SPAWN_OFFSET_Y };
  static ZA_ASSAULT_SPAWNS = [
    // 北面（关城方向）
    { x: 18, y: 2 }, { x: 24, y: 2 }, { x: 28, y: 3 },
    // 南面（关外方向）
    { x: 12, y: 27 }, { x: 22, y: 27 }, { x: 30, y: 27 },
    // 西面（妖河谷方向）
    { x: 2, y: 12 }, { x: 2, y: 20 },
    // 东面（武神社方向）
    { x: 41, y: 10 }, { x: 41, y: 18 },
  ];

  makeZaAssaultMonster(spawn, index, idSuffix = '') {
    const scale = 0.55 + 8 * 0.12;
    return {
      kind: 'monster',
      id: `za_assault_${index}${idSuffix}`,
      type: spawn.type,
      px: spawn.x * TILE + TILE / 2,
      py: spawn.y * TILE + SPAWN_OFFSET_Y,
      homeX: Game.ZA_GATE.x,
      homeY: Game.ZA_GATE.y,
      wander: 0,
      alive: true,
      groupId: '',
      targetX: Game.ZA_GATE.x,
      targetY: Game.ZA_GATE.y,
      wait: Math.random() * 1.5,
      dir: 'down',
      seed: index + 1,
      scale,
      // 血色南门（任务 198）属终局九任务：妖军按大帝段档位生成，赤炎妖帅为满级大帝
      tierOverride: MONSTERS[spawn.type]?.boss ? 89 : 81,
      // 赤炎妖帅为 BOSS 级：地图上显示首领光环与头顶名牌
      boss: Boolean(MONSTERS[spawn.type]?.boss),
    };
  }

  replayMainline(id) {
    const task = MAINLINE[id];
    if (!task) return { ok: false, message: '任务不存在。' };
    if (!this.state.flags.includes(task.flag) && !this.state.testMode) return { ok: false, message: '该任务尚未完成，无法重演。' };
    // 重置该任务及之后所有任务的标记：这些任务需按序重新完成
    for (const t of Object.values(MAINLINE)) {
      if (t.id >= id && this.state.flags.includes(t.flag)) {
        this.state.flags = this.state.flags.filter((flag) => flag !== t.flag);
      }
    }
    for (let taskId = id; taskId <= Math.max(FINAL_MAINLINE_ID, id); taskId++) {
      const cleanup = Game.REPLAY_CLEANUP[taskId];
      if (cleanup) {
        this.state.flags = this.state.flags.filter((flag) => !cleanup.flags.includes(flag));
        for (const key of cleanup.counters || []) delete this.state.counters[key];
      }
    }
    if (this.state.gameCleared && id <= FINAL_MAINLINE_ID) this.state.gameCleared = false;
    // 血色南门（198）不在阶段链上：其剧情位置在任务 85 之后，重演时回到 stage 87（当前主线＝拒绝帝位），
    // 避免沿用 id+1=199 命中 EPILOGUE（"恭喜你已通关"）
    this.state.stage = id === 198 ? 87 : id + 1;
    this.stopRealmCinema();
    if (this.realmCeremonyTimer) clearTimeout(this.realmCeremonyTimer);
    this.realmCeremonyTimer = null;
    this.realmCinemaOpening = false;
    this.pendingRealmCeremony = null;
    // 先断开旧战斗上下文，再关闭面板，避免 finish('flee') 走旧任务/大比结算
    this.activeMainlineId = null;
    this.lastCompletedMainlineId = null;
    this.activeEnemy = null;
    this.combat?.finish?.('flee');
    this.resume('combat');
    this.pendingQuestComplete = null;
    this.pendingTribulation = null;
    this.monsters = [];
    this.encounterCooldown = 0;
    this.loadScene(task.scene, { x: task.x, y: task.y });
    this.save();
    this.ui.closePanel();
    this.ui.toast(`任务重演已开启：「${task.title}」。此后的任务需重新完成。`, 'quest');
    return { ok: true, message: `重新开启「${task.title}」。` };
  }

  // 早期主线（M24 之前，STAGES[0..24]）重演：清理早期流程标记与后续主线标记，方便开发测试
  static EARLY_REPLAY_FLAGS = [
    'sect_open', 'xuan_rumor', 'xuan_test_passed', 'soul_lamp_found', 'relic_lu', 'relic_lin', 'relic_letter',
    'lamp_nest_found', 'm22_clue_dock', 'm22_clue_stele', 'm22_clue_lake', 'm23_fight_started',
    'midtomb_open', 'stele_insight', 'm25_assault_started', 'm25_wave1_won', 'm25_wave2_won',
    'za_assault_started', 'za_gate_defended',
    // 早期 Boss / 剧情战斗标记：不清掉会导致重演时 Boss 不再刷新、击杀也不推进
    'boss_defeated', 'hunshi_repelled', 'disciple', 'spar_guidance',
    'garden_reported', 'steward_reward', 'duty_taken', 'trial_active',
    'beast_hunt_complete', 'wanhe_tyrant_slain', 'wanhe_freed',
  ];
  static EARLY_REPLAY_COUNTERS = [
    'bambooKills', 'lingcaoCollected', 'youyaoKills', 'outerJianlingKills', 'midtombJianlingKills', 'm23HunshiKills',
    'm25Wave', 'm25WaveKills', 'm25WaveTotal', 'm25BeaconHp', 'm25BeaconWarn', 'm25Kills', 'm25ForceTotal',
    'zaWave', 'zaWaveKills', 'zaWaveTotal', 'zaGateHp', 'zaGateWarn', 'zaBossBriefed',
  ];

  // 早期主线章节列表（测试模式含未完成章节）
  earlyReplayableTasks() {
    const list = [];
    for (let i = 0; i <= 24; i += 1) {
      const done = this.state.stage > i;
      if (!done && !this.state.testMode) continue;
      list.push({ index: i, chapter: i + 1, title: STAGES[i]?.title || `第 ${i + 1} 章`, done });
    }
    return list;
  }

  replayEarlyStage(index) {
    const i = Number(index);
    if (!Number.isInteger(i) || i < 0 || i > 24 || !STAGES[i]) return { ok: false, message: '早期任务不存在。' };
    if (this.state.stage <= i && !this.state.testMode) return { ok: false, message: '该章节尚未完成，无法重演。' };
    this.stopRealmCinema();
    if (this.realmCeremonyTimer) clearTimeout(this.realmCeremonyTimer);
    this.realmCeremonyTimer = null;
    this.realmCinemaOpening = false;
    this.pendingRealmCeremony = null;
    // 早期章节的推进依赖这些标记与计数器，重演时一并清空；后续主线标记也重置，需按序重新完成
    this.state.flags = this.state.flags.filter(
      (flag) => !Game.EARLY_REPLAY_FLAGS.includes(flag) && !/^mainline_\d+$/.test(flag),
    );
    for (const key of Game.EARLY_REPLAY_COUNTERS) delete this.state.counters[key];
    // 清掉上一轮遗留的战斗引用与地图实体，避免旧 Boss（已死亡/旧阶段）被当作当前目标，
    // 或旧的回合面板/结算继续生效，表现为“Boss 打不动 / 无法再次触发”。
    this.activeEnemy = null;
    this.activeMainlineId = null;
    this.lastCompletedMainlineId = null;
    this.combat?.finish?.('flee');
    // finish 仅在面板打开时生效；无论是否打开都要解除可能残留的战斗暂停，
    // 否则重演后角色无法移动、怪物不行动，看起来像 Boss/战斗卡住。
    this.resume('combat');
    this.pendingQuestComplete = null;
    this.pendingTribulation = null;
    this.monsters = [];
    this.encounterCooldown = 0;
    this.state.gameCleared = false;
    this.state.stage = i;
    if (this.map) {
      this.spawnMonsters();
      this.syncNpcVisibility();
    }
    this.save();
    this.ui.closePanel();
    this.ui.toast(`已回到第 ${i + 1} 章「${STAGES[i].title}」。此后的主线需重新完成。`, 'quest');
    return { ok: true };
  }

  // 测试模式：把支线重置为未接取，可重新触发（含已错过支线）
  resetSideQuest(id) {
    const quest = SIDE_QUESTS.find((entry) => entry.id === id);
    if (!quest) return { ok: false, message: '支线不存在。' };
    if (!this.state.testMode) return { ok: false, message: '仅测试模式可重置支线。' };
    this.state.side[id] = 0;
    this.save();
    this.ui.refreshPanel();
    this.notify(`支线「${quest.title}」已重置，可重新接取。`, 'quest');
    return { ok: true };
  }

  isSideQuestAvailable(id) {
    const quest = SIDE_QUESTS.find((entry) => entry.id === id);
    if (!quest || !this.state) return false;
    const progress = this.state.side[id] || 0;
    if (progress !== 0) return false;
    if (quest.available && !quest.available(this.state)) return false;
    return this.state.stage >= quest.minStage && this.state.stage <= quest.maxStage;
  }

  isSideQuestExpired(id) {
    const quest = SIDE_QUESTS.find((entry) => entry.id === id);
    if (!quest || !this.state) return false;
    const progress = this.state.side[id] || 0;
    if (progress !== 0) return false;
    // 条件关闭（如天道道基必须在筑基前领取）视为错过；
    // 仅暂未达到境界要求（如炼气期尚不能参加筑基组）不算错过
    if (quest.notYetAvailable?.(this.state)) return false;
    if (quest.available && !quest.available(this.state)) return true;
    return this.state.stage > quest.maxStage;
  }

  getSideQuestInfo() {
    return SIDE_QUESTS.map((quest) => {
      const progress = this.state.side[quest.id] || 0;
      // 条件支线（如后续支线需先完成前置）：不满足时不显示
      if (quest.show && !quest.show(this.state)) return null;
      // 隐藏支线：未解锁时不出现在任务卷轴（测试模式全部可见）
      if (quest.hidden && !progress && !this.state.testMode) return null;
      const done = progress >= 2;
      const started = progress >= 1;
      const notYet = !started && quest.notYetAvailable?.(this.state);
      const unavailable = !started && !notYet && quest.available && !quest.available(this.state);
      const expired = !started && (unavailable || this.state.stage > quest.maxStage);
      const locked = !started && !notYet && !unavailable && this.state.stage < quest.minStage;
      return {
        id: quest.id,
        title: quest.title,
        objective: expired
          ? (unavailable && quest.missObjective) || '已错过：此支线仅在前期开放'
          : locked
            ? '尚未开放：继续推进主线后开启'
            : quest.objective(this.state),
        hint: expired
          ? (unavailable && quest.missHint) || '主线推进后不再推荐此支线；已接取的支线不受影响。'
          : locked
            ? '先完成当前主线，再回来处理旧日因缘。'
            : quest.hint,
        done,
        started,
        expired,
        locked,
      };
    }).filter(Boolean);
  }

  // ---------------- 任务堂与区域悬赏 ----------------
  regionalBountyId(scene) {
    return `regional_${scene}`;
  }

  regionalBountyQuest(scene) {
    const region = this.regionalContent(scene);
    if (!region) return null;
    const id = this.regionalBountyId(scene);
    const tier = clamp(this.mapTierForScene(scene), 0, REALMS.length - 1);
    const realmName = REALMS[tier]?.name || '当地';
    const count = region.bountyCount || (this.isRegionalSafeScene(scene) ? 5 : region.count) || 6;
    return {
      id,
      regional: true,
      scene,
      rank: realmName.replace(/[一二三四五六七八九十]+重$/, ''),
      title: `${region.name}·清剿令`,
      kind: 'kill',
      target: region.types || region.target,
      targetName: region.targetName || '为害此地的妖物',
      count,
      desc: this.isRegionalSafeScene(scene)
        ? `安全区域不宜动刀兵。请前往${this.regionalHuntingGround(scene)}，诛杀${region.targetName || region.types?.join('、') || '为害此地的妖物'} ${count} 只，以安民心。`
        : `在${region.name}境内诛杀${region.targetName || (region.types || []).map((type) => MONSTERS[type]?.name || type).join('、') || '指定妖物'} ${count} 只。必须在本地击杀，离开地图后不计入进度。`,
      reward: this.regionalBountyReward(tier),
    };
  }

  mapTierForScene(scene) {
    return clamp(mainlineTaskTier((MAP_UNLOCK_STAGES[scene] || 1) - 1), 0, REALMS.length - 1);
  }

  regionalHuntingGround(scene) {
    const links = {
      jiuding: '九州会盟台外的主线战场', diling_village: '帝陵与剑冢一带',
      lingbo: '灵泊·沉城旧巷', lingbo_market: '灵泊·沉城旧巷', lingbo_yamen: '灵泊·沉城旧巷',
      yao_memory: '妖河·幽谷水道', refugee_camp: '落雁关或镇妖关',
      joint_court: '九州会盟台外的主线战场', bone_market: '鬼烽原或鬼烽·断桥秘牢',
      diling_letters: '帝陵与剑冢一带', jiuding_commoners: '九州会盟台外的主线战场',
    };
    return links[scene] || '附近野外';
  }

  regionalBountyReward(tier) {
    const itemTier = itemTierForRealm(tier);
    const pills = pillsOfTier(itemTier);
    return {
      lingshi: Math.round(160 + tier * 12),
      items: pills.length ? { [pills[0]]: 2 } : { huiqi_dan: 2 },
    };
  }

  getRegionalBountyInfo(scene) {
    const quest = this.regionalBountyQuest(scene);
    if (!quest) return [];
    const bounty = this.state?.bounty || { active: {}, claimed: [] };
    const active = Object.prototype.hasOwnProperty.call(bounty.active, quest.id);
    const claimed = bounty.claimed.includes(quest.id);
    const progress = Math.min(quest.count, Number(bounty.active[quest.id]) || 0);
    const acceptedTier = Number(bounty.regionalTiers?.[quest.id]);
    const reward = this.regionalBountyReward(Number.isFinite(acceptedTier) ? acceptedTier : this.mapTierForScene(scene));
    return [{ ...quest, reward, active, claimed, progress, complete: active && progress >= quest.count, locked: false }];
  }

  getBountyInfo() {
    const bounty = this.state?.bounty || { active: {}, claimed: [] };
    return BOUNTY_QUESTS.map((quest) => {
      const active = Object.prototype.hasOwnProperty.call(bounty.active, quest.id);
      const claimed = bounty.claimed.includes(quest.id);
      const raw = active
        ? quest.kind === 'collect'
          ? Number(this.state.items[quest.item]) || 0
          : Number(bounty.active[quest.id]) || 0
        : 0;
      const progress = Math.min(quest.count, raw);
      const locked = Number(this.state.realm) < (quest.minRealm || 0);
      const reward = this.bountyReward(quest);
      return { ...quest, reward, active, claimed, progress, complete: active && progress >= quest.count, locked };
    });
  }

  bountyReward(quest) {
    const capTier = this.rewardTierCap(true);
    const resolvedItems = this.resolveQuestItems(quest.reward?.items, capTier);
    const armor = quest.reward?.armor ? this.resolveRewardArmor(quest.reward.armor, capTier) : null;
    return {
      ...quest.reward,
      exp: 0,
      items: resolvedItems.items,
      armor: armor?.id || null,
      originalArmor: quest.reward?.armor || null,
      armorSubstituted: Boolean(armor && armor.id !== quest.reward?.armor),
      substitutions: resolvedItems.substitutions,
      capTier,
    };
  }

  findBountyQuest(id) {
    if (String(id).startsWith('regional_')) {
      const scene = String(id).slice('regional_'.length);
      return this.regionalBountyQuest(scene);
    }
    return BOUNTY_QUESTS.find((entry) => entry.id === id) || null;
  }

  acceptBounty(id) {
    const quest = this.findBountyQuest(id);
    if (!quest) return { ok: false, message: '悬赏不存在。' };
    const bounty = this.state.bounty;
    if (bounty.claimed.includes(id)) return { ok: false, message: '此悬赏已完成。' };
    if (Object.prototype.hasOwnProperty.call(bounty.active, id)) return { ok: false, message: '已经接取过了。' };
    if (Number(this.state.realm) < (quest.minRealm || 0)) {
      return { ok: false, message: `境界不足：需先达到${quest.rank || ''}期修为。` };
    }
    bounty.active[id] = 0;
    if (quest.regional) {
      bounty.regionalTiers[id] = this.mapTierForScene(quest.scene);
    }
    this.save();
    this.ui.refreshPanel();
    this.notify(`已接取悬赏「${quest.title}」`, 'quest');
    return { ok: true };
  }

  claimBounty(id) {
    const quest = this.findBountyQuest(id);
    if (!quest) return { ok: false, message: '悬赏不存在。' };
    const bounty = this.state.bounty;
    if (!Object.prototype.hasOwnProperty.call(bounty.active, id)) return { ok: false, message: '尚未接取。' };
    if (quest.kind === 'collect') {
      const have = Number(this.state.items[quest.item]) || 0;
      if (have < quest.count) return { ok: false, message: `还差 ${quest.count - have} 份。` };
      this.state.items[quest.item] = have - quest.count;
    } else {
      const killed = Number(bounty.active[id]) || 0;
      if (killed < quest.count) return { ok: false, message: `还差 ${quest.count - killed} 只。` };
    }
    delete bounty.active[id];
    bounty.claimed.push(id);
    const reward = quest.regional
      ? { exp: 0, ...quest.reward, ...this.regionalBountyReward(Number(bounty.regionalTiers[id]) || this.mapTierForScene(quest.scene)) }
      : this.bountyReward(quest);
    // 任务奖励不再提供修为，只发灵石/物品/护具
    this.addLingshi(reward.lingshi || 0);
    for (const [item, count] of Object.entries(reward.items || {})) this.addItem(item, count);
    // 区域清剿令不发放套装；原任务堂悬赏护具仍按领奖时境界封顶。
    if (reward.armor && ARMORS[reward.armor]) {
      this.progression.addArmor(reward.armor);
      const suffix = reward.armorSubstituted ? '（原定高阶护具已按当前境界替换为同部位部件）' : '';
      this.notify(`获得套装部件「${ARMORS[reward.armor].name}」${suffix}。`, 'quest');
    }
    this.save();
    this.ui.refreshPanel();
    this.notify(`悬赏「${quest.title}」已结清，奖励已入行囊。`, 'quest');
    return { ok: true };
  }

  trackBountyKill(type) {
    const bounty = this.state?.bounty;
    if (!bounty) return;
    const quests = [...BOUNTY_QUESTS];
    for (const id of Object.keys(bounty.active)) {
      if (!id.startsWith('regional_')) continue;
      const quest = this.findBountyQuest(id);
      if (quest) quests.push(quest);
    }
    for (const quest of quests) {
      if (quest.kind !== 'kill' || !quest.target.includes(type)) continue;
      if (!Object.prototype.hasOwnProperty.call(bounty.active, quest.id)) continue;
      // 野外清剿令必须在指定地图击杀；安全区委托只校验目标类型。
      if (quest.regional && !this.isRegionalSafeScene(quest.scene) && this.state.scene !== quest.scene) continue;
      const before = Number(bounty.active[quest.id]) || 0;
      const next = Math.min(quest.count, before + 1);
      bounty.active[quest.id] = next;
      if (next !== before && next === quest.count) {
        this.notify(`悬赏「${quest.title}」已完成，回${quest.regional ? '当地悬赏榜' : '任务堂'}领赏。`, 'quest');
      }
    }
  }

  getTime() {
    return timeInfo(this.state.minutes, this.state.day);
  }

  isNightNow() {
    return isNight(this.state.minutes);
  }
}
