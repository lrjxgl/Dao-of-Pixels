﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import { ITEMS, MONSTERS, SKILLS, FORMATIONS, COMPANIONS, monsterStats, difficultyOf } from './data.js';
import { getCharacterSprite, drawMonsterPreview } from './sprites.js';

const byId = (id) => document.getElementById(id);

const rand = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const clampRatio = (value) => Math.max(0, Math.min(1, value));
const TURN_AUTO_ATTACK_DELAY = 950;

export class Combat {
  constructor(game) {
    this.game = game;
    this.open = false;
    this.enemy = null;
    this.def = null;
    this.enemies = [];
    this.targetIndex = 0;
    this.enemyHp = 0;
    this.enemyMaxHp = 0;
    this.enemyQi = 0;
    this.enemyMaxQi = 0;
    this.enemyAtk = 0;
    this.enemyDefense = 0;
    this.phase = 0;
    this.turnLock = false;
    this.enemyTurns = 0;
    this.formationStates = [];
    this.runId = 0;

    // 战斗模式：'turn' 回合制（默认）/ 'action' 即时战斗
    this.mode = 'turn';
    this.ending = false;
    this.actCdUntil = 0;
    this.enemyTimer = null;
    this.allyTimer = null;
    this.autoAttackTimer = null;
    this.autoAttackHint = null;
    this.autoAttackToggle = null;

    this.el = {
      root: byId('combat'),
      title: byId('combat-title'),
      sub: byId('combat-sub'),
      playerCanvas: byId('combat-player'),
      enemyCanvas: byId('combat-enemy'),
      enemySide: byId('enemy-side'),
      playerSide: byId('combat-player-side'),
      playerName: byId('combat-player-name'),
      enemyName: byId('combat-enemy-name'),
      php: byId('combat-php'),
      pqi: byId('combat-pqi'),
      phpText: byId('combat-php-text'),
      pqiText: byId('combat-pqi-text'),
      ehp: byId('combat-ehp'),
      eqi: byId('combat-eqi'),
      ehpText: byId('combat-ehp-text'),
      eqiText: byId('combat-eqi-text'),
      log: byId('combat-log'),
      actions: byId('combat-actions'),
      allies: byId('combat-allies'),
      enemyRoster: byId('combat-enemies'),
    };
    this.enemyEls = new Map();
  }

  get isOpen() {
    return this.open;
  }

  // 即时战斗：玩家出手不占回合，招式按冷却连续释放，敌人按自己的节奏进攻
  get realtime() {
    return this.mode === 'action';
  }

  // 是否可以出手：回合制看 turnLock，即时战斗看冷却
  canAct() {
    if (!this.open || this.ending) return false;
    if (!this.realtime) return !this.turnLock;
    return Date.now() >= this.actCdUntil;
  }

  cooldown(ms) {
    this.actCdUntil = Date.now() + ms;
  }

  // 即时战斗的敌人/同伴行动循环
  scheduleRealtime() {
    this.clearRealtime();
    const run = this.runId;
    const alive = () => this.open && run === this.runId && !this.ending;
    const enemyStep = () => {
      this.enemyTimer = null;
      if (!alive()) return;
      this.enemyTurn();
      if (!alive()) return;
      this.enemyTimer = setTimeout(enemyStep, 900);
    };
    const allyStep = () => {
      this.allyTimer = null;
      if (!alive()) return;
      this.applyBondRegen();
      for (const ally of this.aliveAllies().filter((entry) => !entry.isPlayer)) {
        if (!alive()) break;
        this.companionAct(ally);
      }
      if (!alive()) return;
      this.allyTimer = setTimeout(allyStep, 1600);
    };
    this.enemyTimer = setTimeout(enemyStep, 900);
    if (this.aliveAllies().some((entry) => !entry.isPlayer)) this.allyTimer = setTimeout(allyStep, 1600);
  }

  clearRealtime() {
    if (this.enemyTimer) clearTimeout(this.enemyTimer);
    if (this.allyTimer) clearTimeout(this.allyTimer);
    this.enemyTimer = null;
    this.allyTimer = null;
    this.cancelAutoAttack();
  }

  cancelAutoAttack() {
    if (this.autoAttackTimer) clearTimeout(this.autoAttackTimer);
    this.autoAttackTimer = null;
    this.updateAutoAttackHint();
  }

  // 回合制给玩家留下约一秒手动选招时间；即时战斗按普攻冷却自动循环。
  scheduleAutoAttack(delayOverride = null) {
    this.cancelAutoAttack();
    const game = this.game;
    if (!this.open || this.ending || !game.state || game.state.hp <= 0 || !game.autoAttackEnabled) {
      this.updateAutoAttackHint();
      return;
    }
    if (!this.realtime && this.turnLock) {
      this.updateAutoAttackHint();
      return;
    }
    const run = this.runId;
    const delay = delayOverride ?? (this.realtime
      ? Math.max(80, (this.actCdUntil || 0) - Date.now() + 30)
      : TURN_AUTO_ATTACK_DELAY);
    this.autoAttackTimer = setTimeout(() => {
      this.autoAttackTimer = null;
      if (!this.open || run !== this.runId || this.ending || !game.autoAttackEnabled || game.state.hp <= 0) return;
      if (game.dialogue?.isOpen || game.ui?.panelOpen || game.ui?.confirmVisible) {
        this.scheduleAutoAttack(300);
        return;
      }
      if (this.realtime) {
        if (!this.canAct()) {
          this.scheduleAutoAttack();
          return;
        }
        this.playerAttack();
        if (this.open && !this.ending) this.scheduleAutoAttack();
        return;
      }
      if (this.turnLock) return;
      this.playerAttack();
    }, Math.max(30, delay));
    this.updateAutoAttackHint();
  }

  // 外部开关、T 键或设置面板变更后立即校正计时器。
  refreshAutoAttack() {
    const enabled = Boolean(this.game.autoAttackEnabled);
    if (this.autoAttackToggle) {
      this.autoAttackToggle.textContent = `自动普攻 · ${enabled ? '开' : '关'}`;
      this.autoAttackToggle.classList.toggle('active', enabled);
      this.autoAttackToggle.setAttribute('aria-pressed', String(enabled));
    }
    if (!this.open || this.ending) return;
    if (!enabled || (!this.realtime && this.turnLock)) {
      this.cancelAutoAttack();
      return;
    }
    if (!this.autoAttackTimer) this.scheduleAutoAttack();
    else this.updateAutoAttackHint();
  }

  manualActionCommitted() {
    if (!this.realtime) this.cancelAutoAttack();
  }

  updateAutoAttackHint() {
    const hint = this.autoAttackHint;
    if (!hint || !this.open) return;
    if (!this.game.autoAttackEnabled) hint.textContent = '已关闭 · T 键开启';
    else if (this.ending) hint.textContent = '战斗结算中';
    else if (!this.realtime && this.turnLock) hint.textContent = '等待下一回合';
    else if (this.autoAttackTimer) hint.textContent = this.realtime ? '自动普攻中' : '即将自动普攻';
    else hint.textContent = '手动选择招式';
  }

  // 测试模式：玩家无敌、任何敌人一击必杀
  get testMode() {
    return Boolean(this.game.state?.testMode);
  }

  // 同心锁：与缔结的道侣同心时（须在阵上），玩家与该道侣伤力倍增
  coupleAllyId() {
    const t = this.game.state?.tongxin;
    if (!t || t.broken || !t.companion) return null;
    if (!this.game.state.flags?.includes(`bond_${t.companion}`)) return null;
    return (this.game.state.party?.active || []).includes(t.companion) ? t.companion : null;
  }

  // ---------------- 开始 / 结束 ----------------
  start(monster) {
    if (!monster || this.open) return;
    const monsters = (Array.isArray(monster) ? monster : [monster]).slice(0, 3);
    // 敌人强度按地图设计档位固定，不随玩家境界成长（终局任务怪物带 tierOverride，按大帝段生成）
    const tier = this.game.mapTier ? this.game.mapTier() : 0;
    this.enemies = monsters.map((entry) => {
      const def = MONSTERS[entry.type];
      if (!def) return null;
      const scale = entry.scale || 1;
      // 渡劫雷劫化身：直接使用目标大境的属性，不按地图档位换算
      const stats = entry.tribulationRealm != null && this.game.tribulationStats
        ? this.game.tribulationStats(entry.tribulationRealm)
        : monsterStats(def, entry.tierOverride ?? tier, scale, difficultyOf(this.game.state));
      const maxHp = stats.hp;
      const maxQi = Math.max(20, Math.round(maxHp * 0.65));
      return {
        monster: entry,
        def,
        // NPC 级敌人：实例专属名字与登场介绍（任务 boss 等）
        name: entry.name,
        intro: entry.intro,
        hp: maxHp,
        maxHp,
        qi: maxQi,
        maxQi,
        atk: stats.atk,
        defense: stats.def,
        phase: 0,
      };
    }).filter(Boolean);
    if (!this.enemies.length) return;

    this.runId += 1;
    this.targetIndex = 0;
    this.syncTarget();
    this.enemyTurns = 0;
    this.formationStates = [];
    this.turnLock = false;
    this.open = true;
    this.mode = this.game.state?.combatMode === 'action' ? 'action' : 'turn';
    this.ending = false;
    this.actCdUntil = 0;
    this.clearRealtime();

    if (!this.game.state) return;
    // 离阵当帧遇敌时，先按最新阵域收敛气血/灵力，避免超上限进入战斗
    this.game.syncFormationBuffs?.();
    if (this.game.state.hp <= 0) this.game.state.hp = 1;
    if (this.game.state.qi < 0) this.game.state.qi = 0;

    this.game.pause('combat');
    this.el.root.classList.remove('hidden');
    const names = this.enemies.map((entry) => entry.name || entry.def.name);
    const boss = this.enemies.find((entry) => entry.def.boss);
    this.el.title.textContent = boss ? `决战 · ${boss.name || boss.def.name}` : names.length > 1 ? `遭遇 · ${names.join('、')}` : `遭遇 · ${names[0]}`;
    if (this.realtime) this.el.title.textContent += ' · 即时';
    this.el.sub.textContent = `第${this.game.state.day}日 · ${this.game.getTime().shichen}`;
    this.el.playerName.textContent = this.game.state.playerName || '林砚';
    this.el.enemyName.textContent = this.enemyLabel;

    this.drawPlayer();
    drawMonsterPreview(this.el.enemyCanvas, this.def.sprite || this.enemy.monster.type);
    this.buildAllies();

    this.el.log.innerHTML = '';
    if (names.length > 1) this.log(`${names.join('、')}同时现身，封锁了你的退路。`, 'sys');
    // 敌人登场介绍：只在第一次见到该敌人时出现（存档记录，测试模式重复可见）
    this.game.state.counters = this.game.state.counters || {};
    const met = this.game.state.counters.bossMet || {};
    const firstMeet = (entry) => entry.type && !met[entry.type];
    for (const entry of this.enemies) {
      const kind = entry.monster;
      if (!firstMeet(kind) && !this.game.state.testMode) continue;
      if (kind?.type) {
        this.game.state.counters.bossMet = this.game.state.counters.bossMet || {};
        this.game.state.counters.bossMet[kind.type] = true;
      }
      const isNpc = entry.def.boss || entry.def.human;
      const text = entry.intro || entry.def.intro;
      if (text && (isNpc || this.enemies.length <= 3)) this.log(text, 'sys');
      else if (isNpc) this.log(`${entry.name || entry.def.name}拦在了面前。`, 'sys');
    }
    if (boss) this.log('剑意骤然凝重。此战，必须全力以赴。', 'sys');
    this.updateBars();
    this.renderEnemyRoster();
    this.renderActions();
    this.game.audio?.whoosh();
    if (this.realtime) {
      this.log('即时战斗：招式按冷却连续释放，敌人不会等你出手。', 'sys');
      this.scheduleRealtime();
    }
    this.scheduleAutoAttack();
  }

  syncTarget() {
    this.enemy = this.enemies[this.targetIndex]?.monster || null;
    this.def = this.enemies[this.targetIndex]?.def || null;
    // 敌人显示名：NPC 级敌人可携带专属名字（如任务 boss「灰鬃狼霸」）
    this.enemyLabel = this.enemies[this.targetIndex]?.name || this.def?.name || '';
    this.enemyHp = this.enemies[this.targetIndex]?.hp || 0;
    this.enemyMaxHp = this.enemies[this.targetIndex]?.maxHp || 0;
    this.enemyQi = this.enemies[this.targetIndex]?.qi || 0;
    this.enemyMaxQi = this.enemies[this.targetIndex]?.maxQi || 0;
    this.enemyAtk = this.enemies[this.targetIndex]?.atk || 0;
    this.enemyDefense = this.enemies[this.targetIndex]?.defense || 0;
    this.phase = this.enemies[this.targetIndex]?.phase || 0;
  }

  selectTarget(index) {
    if (!this.open || this.turnLock || !this.enemies[index] || this.enemies[index].hp <= 0) return;
    this.targetIndex = index;
    this.syncTarget();
    this.el.enemyName.textContent = this.enemyLabel;
    drawMonsterPreview(this.el.enemyCanvas, this.def.sprite || this.enemy.type);
    this.updateBars();
    this.renderEnemyRoster();
  }

  renderEnemyRoster() {
    const box = this.el.enemyRoster;
    if (!box) return;
    if (this.enemyEls.size !== this.enemies.length) {
      box.innerHTML = '';
      this.enemyEls.clear();
      for (const [index, entry] of this.enemies.entries()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'combatant-card enemy-card';
        const heading = document.createElement('div');
        heading.className = 'combatant-card-head';
        const name = document.createElement('span');
        name.className = 'enemy-card-name';
        name.textContent = `${entry.name || entry.def.name}${entry.def.boss ? '·首领' : entry.def.elite ? '·精英' : entry.def.human ? '·人' : ''}`;
        heading.appendChild(name);
        const target = document.createElement('span');
        target.className = 'target-mark';
        target.textContent = '目标';
        heading.appendChild(target);
        const vitals = document.createElement('div');
        vitals.className = 'card-vitals';
        const refs = { button, target };
        for (const [kind, label] of [['hp', '气血'], ['qi', '灵力']]) {
          const row = document.createElement('div');
          row.className = `vital-row ${kind}`;
          const text = document.createElement('span');
          text.textContent = label;
          const number = document.createElement('b');
          const bar = document.createElement('div');
          bar.className = `bar ${kind} enemy`;
          const fill = document.createElement('div');
          bar.appendChild(fill);
          row.append(text, number, bar);
          vitals.appendChild(row);
          refs[`${kind}Fill`] = fill;
          refs[`${kind}Text`] = number;
        }
        button.append(heading, vitals);
        button.addEventListener('click', () => this.selectTarget(index));
        box.appendChild(button);
        this.enemyEls.set(index, refs);
      }
    }
    for (const [index, entry] of this.enemies.entries()) {
      const refs = this.enemyEls.get(index);
      if (!refs) continue;
      refs.button.classList.toggle('target', index === this.targetIndex);
      refs.button.classList.toggle('down', entry.hp <= 0);
      refs.button.disabled = this.turnLock || entry.hp <= 0;
      refs.target.hidden = index !== this.targetIndex;
      this.setVitalBar(refs.hpFill, entry.hp, entry.maxHp, true);
      this.setVitalBar(refs.qiFill, entry.qi, entry.maxQi, true);
      refs.hpText.textContent = `${Math.max(0, Math.ceil(entry.hp))}/${entry.maxHp}`;
      refs.qiText.textContent = `${Math.max(0, Math.ceil(entry.qi))}/${entry.maxQi}`;
    }
  }

  defeatCurrentTarget() {
    if (!this.enemy || !this.def) return true;
    this.log(`${this.enemyLabel}倒了下去。`, 'sys');
    const next = this.enemies.findIndex((entry) => entry.hp > 0);
    if (next < 0) {
      this.victory();
      return true;
    }
    // 战斗间隙不再自动回血：换目标时保持当前气血与灵力
    this.targetIndex = next;
    this.syncTarget();
    this.el.enemyName.textContent = this.enemyLabel;
    drawMonsterPreview(this.el.enemyCanvas, this.def.sprite || this.enemy.type);
    this.updateBars();
    this.renderEnemyRoster();
    return false;
  }

  finish(result) {
    if (!this.open) return;
    this.open = false;
    this.ending = true;
    this.clearRealtime();
    this.turnLock = true;
    this.runId += 1;
    this.el.root.classList.add('hidden');
    this.el.actions.innerHTML = '';
    this.el.enemySide.classList.remove('shake', 'flash');
    this.el.playerSide?.classList.remove('shake', 'flash');
    this.enemyEls.clear();
    this.game.progression.endCombatBuffs();
    this.game.save();
    this.enemy = null;
    this.def = null;
    this.enemies = [];
    this.targetIndex = 0;
    this.formationStates = [];
    this.allies = null;
    this.allyEls = null;
    if (this.el.allies) this.el.allies.innerHTML = '';
    if (this.el.enemyRoster) this.el.enemyRoster.innerHTML = '';

    if (result === 'victory') {
      this.game.afterCombat('victory');
    } else if (result === 'defeat') {
      this.game.afterDefeat();
      this.game.afterCombat('defeat');
    } else {
      this.game.afterCombat(result);
    }
    this.game.save();
  }

  drawPlayer() {
    const canvas = this.el.playerCanvas;
    const ctx = canvas.getContext('2d');
    canvas.width = 96;
    canvas.height = 120;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 96, 120);
    const sprite = getCharacterSprite('player', 'down', 0);
    ctx.drawImage(sprite, 0, 0, 96, 120);
  }

  // ---------------- 同伴编队 ----------------
  buildAllies() {
    const state = this.game.state;
    this.allies = [
      {
        key: 'player',
        name: state?.playerName || '林砚',
        isPlayer: true,
        hp: state?.hp || 1,
        maxHp: this.game.maxHp,
        qi: state?.qi || 0,
        maxQi: this.game.maxQi,
        atk: this.game.atk,
        def: this.game.def,
      },
    ];
    for (const id of (state?.party?.active || []).slice(0, 2)) {
      const st = this.game.companionStats(id);
      if (!st) continue;
      // 法系同伴（医师/丹师/术士/蛊师）灵力更充裕，随主角境界同步成长
      const caster = ['医师', '丹师', '术士', '符师', '阵师', '蛊师'].includes(st.role);
      const maxQi = Math.max(30, Math.round(this.game.maxQi * (caster ? 0.6 : 0.35)));
      this.allies.push({
        key: id,
        name: st.name,
        hp: st.maxHp,
        maxHp: st.maxHp,
        qi: maxQi,
        maxQi,
        atk: st.atk,
        def: st.def,
        skill: st.skill,
        skills: st.skills || [st.skill],
        bond: st.bond,
        role: st.role,
        healRatio: st.healRatio,
        healBoost: st.healBoost,
        supportBoost: st.supportBoost,
      });
    }
    this.renderAllies();
  }

  aliveAllies() {
    return this.allies.filter((a) => a.hp > 0);
  }

  renderAllies() {
    const box = this.el.allies;
    if (!box) return;
    box.innerHTML = '';
    this.allyEls = new Map();
    for (const ally of this.allies) {
      const wrap = document.createElement('div');
      wrap.className = `combatant-card ally-card${ally.isPlayer ? ' player' : ''}`;
      wrap.dataset.ally = ally.key;
      const heading = document.createElement('div');
      heading.className = 'combatant-card-head';
      const name = document.createElement('span');
      name.className = 'ally-name';
      name.textContent = ally.isPlayer ? `${ally.name}·你` : ally.name;
      const role = document.createElement('span');
      role.className = 'ally-role';
      role.textContent = ally.isPlayer ? '主角' : ally.role || '道友';
      heading.append(name, role);
      const vitals = document.createElement('div');
      vitals.className = 'card-vitals';
      for (const [kind, label, value, max] of [
        ['hp', '气血', ally.hp, ally.maxHp],
        ['qi', '灵力', ally.qi, ally.maxQi],
      ]) {
        const row = document.createElement('div');
        row.className = `vital-row ${kind}`;
        const text = document.createElement('span');
        text.textContent = label;
        const number = document.createElement('b');
        number.className = `ally-${kind}-text`;
        number.textContent = `${Math.max(0, Math.ceil(value))}/${max}`;
        const bar = document.createElement('div');
        bar.className = `bar ${kind}`;
        const fill = document.createElement('div');
        fill.className = `ally-${kind}-fill`;
        fill.style.width = `${clampRatio(value / max) * 100}%`;
        bar.appendChild(fill);
        row.append(text, number, bar);
        vitals.appendChild(row);
      }
      wrap.append(heading, vitals);
      box.appendChild(wrap);
      this.allyEls.set(ally.key, {
        wrap,
        hpFill: vitals.querySelector('.ally-hp-fill'),
        qiFill: vitals.querySelector('.ally-qi-fill'),
        hpText: vitals.querySelector('.ally-hp-text'),
        qiText: vitals.querySelector('.ally-qi-text'),
      });
    }
    this.updateAllyBars();
  }

  updateAllyBars() {
    const player = this.allies?.find((ally) => ally.isPlayer);
    if (player && this.game.state) {
      player.hp = this.game.state.hp;
      player.qi = this.game.state.qi;
    }
    for (const ally of this.allies || []) {
      const refs = this.allyEls?.get(ally.key);
      if (!refs) continue;
      const hp = Math.max(0, ally.hp);
      const qi = Math.max(0, ally.qi || 0);
      const hpRatio = clampRatio(hp / ally.maxHp);
      const qiRatio = clampRatio(qi / ally.maxQi);
      this.setVitalBar(refs.hpFill, hp, ally.maxHp, true);
      this.setVitalBar(refs.qiFill, qi, ally.maxQi, true);
      refs.hpFill.classList.toggle('down', hpRatio <= 0);
      refs.hpText.textContent = `${Math.ceil(hp)}/${ally.maxHp}`;
      refs.qiText.textContent = `${Math.ceil(qi)}/${ally.maxQi}`;
      refs.wrap.classList.toggle('down', hpRatio <= 0);
    }
  }

  // 月露润泽：与苏清月结为道侣且上阵时，战斗中每 5 秒为主角回复气血。
  applyBondRegen() {
    if (!this.open || this.ending) return;
    const perks = this.game.bondPerks?.();
    if (!perks?.regenPct) return;
    const now = Date.now();
    if (now < (this.bondRegenUntil || 0)) return;
    this.bondRegenUntil = now + 5000;
    const state = this.game.state;
    if (!state || state.hp <= 0 || state.hp >= this.game.maxHp) return;
    const heal = Math.max(1, Math.round(this.game.maxHp * perks.regenPct));
    state.hp = Math.min(this.game.maxHp, state.hp + heal);
    const source = COMPANIONS[perks.regenSource]?.name || '道侣';
    this.log(`${source}气息与你相连（${COMPANIONS[perks.regenSource]?.bond?.perkName || '道侣之力'}），你气血恢复 ${heal} 点。`, 'heal');
    this.updateBars();
  }

  // 同伴依次行动，随后敌方回合
  companionPhase() {
    const queue = this.aliveAllies().filter((a) => !a.isPlayer);
    const run = this.runId;
    const step = (list) => {
      if (!this.open || run !== this.runId) return;
      if (!list.length) {
        this.enemyTurn();
        return;
      }
      const [head, ...rest] = list;
      this.companionAct(head);
      setTimeout(() => step(rest), 560);
    };
    step(queue);
  }

  companionAct(ally) {
    if (!this.open || this.ending || ally.hp <= 0) return;
    const skills = ally.skills?.length ? ally.skills : [ally.skill || { name: '攻击', kind: 'attack', power: 1.2 }];
    const healSkill = skills.find((entry) => entry.kind === 'heal');
    if (healSkill) {
      const now = Date.now();
      const healReady = !ally.healCdUntil || now >= ally.healCdUntil;
      const hurt = healReady && this.allies
        .filter((a) => a.hp > 0 && a.hp < a.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) {
        // 治疗按目标最大气血的比例回复（约 16%；结缘道侣比例与效率更高）
        const heal = Math.max(1, Math.round(hurt.maxHp * (ally.healRatio || 0.16) * (ally.healBoost || 1)));
        hurt.hp = Math.min(hurt.maxHp, hurt.hp + heal);
        if (hurt.isPlayer && this.game.state) this.game.state.hp = hurt.hp;
        this.log(`${ally.name}施展「${healSkill.name}」，${hurt.name}气血恢复 ${heal} 点。`, 'heal');
        ally.healCdUntil = now + (healSkill.cooldown || 8) * 1000;
        this.game.audio?.heal();
        this.updateBars();
        return;
      }
    }
    const supportSkill = skills.find((entry) => entry.kind === 'support');
    if (supportSkill) {
      const state = this.game.state;
      if (state && state.qi < this.game.maxQi) {
        const gain = Math.min(Math.round((supportSkill.qi || 20) * (ally.supportBoost || 1)), this.game.maxQi - state.qi);
        state.qi += gain;
        this.log(`${ally.name}施展「${supportSkill.name}」，你的灵力恢复 ${gain} 点。`, 'heal');
      }
    }
    // 攻击技能：四式之间轮流施放
    const offensive = skills.filter((entry) => entry.kind !== 'heal');
    const skill = offensive.length ? offensive[(ally.skillIndex || 0) % offensive.length] : skills[0];
    if (offensive.length) ally.skillIndex = ((ally.skillIndex || 0) + 1) % offensive.length;
    // 攻击倍率：攻击型技能用其倍率，治疗/辅助型同伴补刀时用普通倍率
    const attackPower = skill.kind === 'attack' ? skill.power || 1.5 : 1.15;
    const crit = Math.random() < 0.1;
    let damage = ally.atk * attackPower * 1.5 - this.enemyDefense * 0.7;
    damage = Math.max(1, Math.round(damage * rand(0.9, 1.12)));
    if (crit) damage = Math.round(damage * 1.6);
    if (ally.key === this.coupleAllyId()) damage *= 2;
    const moveName = skill.kind === 'heal' || skill.kind === 'support' ? '袖箭' : skill.name;
    this.dealDamage(damage, `${ally.name}以${moveName}出击，${this.enemyLabel}受到 ${damage} 点伤害。`, crit);
    if (this.defeatCurrentTarget()) return;
    this.checkSpar();
    this.checkPhase();
  }

  // ---------------- 界面 ----------------
  setVitalBar(element, value, max, flash = false) {
    if (!element) return;
    const width = `${clampRatio(value / max) * 100}%`;
    if (flash && element.style.width && element.style.width !== width && typeof element.animate === 'function') {
      element.animate(
        [{ filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }],
        { duration: 280, easing: 'ease-out' },
      );
    }
    element.style.width = width;
  }

  updateBars() {
    const state = this.game.state;
    if (!state) return;
    this.setVitalBar(this.el.php, state.hp, this.game.maxHp, true);
    this.setVitalBar(this.el.pqi, state.qi, this.game.maxQi, true);
    this.setVitalBar(this.el.ehp, this.enemyHp, this.enemyMaxHp, true);
    this.setVitalBar(this.el.eqi, this.enemyQi, this.enemyMaxQi, true);
    this.el.phpText.textContent = `${Math.max(0, Math.ceil(state.hp))}/${this.game.maxHp}`;
    this.el.pqiText.textContent = `${Math.max(0, Math.ceil(state.qi))}/${this.game.maxQi}`;
    this.el.ehpText.textContent = `${Math.max(0, Math.ceil(this.enemyHp))}/${this.enemyMaxHp}`;
    this.el.eqiText.textContent = `${Math.max(0, Math.ceil(this.enemyQi))}/${this.enemyMaxQi}`;
    if (this.def) {
      this.el.sub.textContent = `${this.enemyLabel} · 气血 ${Math.max(0, Math.ceil(this.enemyHp))}/${this.enemyMaxHp}`;
    }
    this.updateAllyBars();
  }

  log(text, kind = '') {
    const p = document.createElement('p');
    if (kind) p.className = kind;
    p.textContent = text;
    this.el.log.appendChild(p);
    while (this.el.log.children.length > 3) this.el.log.firstChild.remove();
  }

  renderActions() {
    this.el.actions.innerHTML = '';
    this.autoAttackHint = null;
    this.autoAttackToggle = null;
    if (!this.open) return;
    const makeGroup = (label, hint = '') => {
      const group = document.createElement('section');
      group.className = 'combat-action-group';
      group.setAttribute('aria-label', label);
      const head = document.createElement('div');
      head.className = 'combat-action-head';
      head.appendChild(document.createTextNode(label));
      if (hint) {
        const small = document.createElement('small');
        small.textContent = hint;
        head.appendChild(small);
      }
      const buttons = document.createElement('div');
      buttons.className = 'combat-action-buttons';
      group.append(head, buttons);
      buttons.head = head;
      this.el.actions.appendChild(group);
      return buttons;
    };
    const moves = makeGroup('招式', '选择行动');
    const autoHeadHint = document.createElement('small');
    moves.head.appendChild(autoHeadHint);
    this.autoAttackHint = autoHeadHint;
    const items = makeGroup('丹药', '恢复状态');
    const addChip = (label, onClick, { cost = '', disabled = false, ghost = false, kind = 'skill', parent = moves, allowLocked = false } = {}) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `chip combat-chip ${kind}`;
      if (ghost) button.classList.add('ghost');
      const text = document.createElement('span');
      text.className = 'combat-chip-label';
      text.textContent = label;
      button.appendChild(text);
      if (cost) {
        const span = document.createElement('span');
        span.className = 'cost';
        span.textContent = cost;
        button.appendChild(span);
      }
      button.disabled = disabled || (this.turnLock && !allowLocked);
      button.addEventListener('click', () => {
        if (!this.open || (this.turnLock && !allowLocked)) return;
        this.game.audio?.click();
        onClick();
      });
      parent.appendChild(button);
      return button;
    };

    addChip('挥剑攻击', () => this.playerAttack(), { kind: 'attack' });
    const autoButton = addChip(
      `自动普攻 · ${this.game.autoAttackEnabled ? '开' : '关'}`,
      () => this.game.toggleAutoAttack(),
      {
        kind: `auto-attack${this.game.autoAttackEnabled ? ' active' : ''}`,
        allowLocked: true,
      },
    );
    if (autoButton) this.autoAttackToggle = autoButton;

    // 主动阵法：可同时引动多个阵法，每回合持续绞杀入阵之敌
    for (const { uid, def } of this.equippedActiveFormations()) {
      const state = this.formationStates.find((s) => s.uid === uid);
      if (state) {
        addChip(`阵法 · ${def.name}（余 ${state.turns} 回合）`, () => {}, { disabled: true, ghost: true });
      } else {
        addChip(`引阵 · ${def.name}`, () => this.activateFormation(uid), {
          cost: `灵力 ${def.active.qiCost}`,
          disabled: (this.game.state?.qi || 0) < def.active.qiCost,
        });
      }
    }

    const skills = this.game.getEquippedSkills().map((id) => SKILLS[id]).filter(Boolean);
    for (const skill of skills) {
      const id = Object.keys(SKILLS).find((key) => SKILLS[key] === skill);
      if (!id || skill.type === 'passive') continue;
      const qiCost = this.game.skillQiCost(skill);
      addChip(skill.name, () => this.useSkill(id), {
        cost: qiCost ? `灵力 ${qiCost}` : '',
        disabled: (this.game.state?.qi || 0) < qiCost,
      });
    }

    const potions = Object.entries(ITEMS).filter(
      ([id, item]) => item.usable && (this.game.itemCount(id) || 0) > 0,
    );
    for (const [id, item] of potions.slice(0, 8)) {
      const gain = this.game.pillGain(item);
      const gainText = [gain.hp ? `气血 +${gain.hp}` : '', gain.qi ? `灵力 +${gain.qi}` : ''].filter(Boolean).join(' · ');
      addChip(item.name, () => this.useItem(id), {
        cost: gainText,
        kind: 'item',
        parent: items,
      });
    }
    if (!potions.length) {
      const empty = document.createElement('span');
      empty.className = 'combat-action-empty';
      empty.textContent = '暂无可用丹药';
      items.appendChild(empty);
    }
    this.updateAutoAttackHint();
  }

  shakeEnemy() {
    this.el.enemySide.classList.remove('shake', 'flash');
    void this.el.enemySide.offsetWidth;
    this.el.enemySide.classList.add('shake', 'flash');
    setTimeout(() => this.el.enemySide.classList.remove('shake', 'flash'), 340);
  }

  shakePlayer() {
    this.el.playerSide?.classList.remove('shake', 'flash');
    if (!this.el.playerSide) return;
    void this.el.playerSide.offsetWidth;
    this.el.playerSide.classList.add('shake', 'flash');
    setTimeout(() => this.el.playerSide?.classList.remove('shake', 'flash'), 340);
  }

  // ---------------- 玩家行动 ----------------
  playerAttack() {
    if (!this.canAct()) return;
    this.manualActionCommitted();
    if (this.realtime) {
      this.cooldown(360);
      this.renderActions();
    } else {
      this.turnLock = true;
      this.renderActions();
    }
    const crit = Math.random() < 0.12 + (this.game.bondPerks?.().playerCrit || 0);
    const pierce = this.game.state.flags.includes('stele_insight') ? 0.35 : 0;
    let damage = this.game.atk * 1.55 - this.enemyDefense * (1 - pierce) * 0.75;
    damage = Math.max(1, Math.round(damage * rand(0.88, 1.12)));
    if (crit) damage = Math.round(damage * 1.75);
    if (this.coupleAllyId()) damage *= 2;
    if (this.testMode) damage = Math.max(damage, this.enemyHp);
    this.dealDamage(damage, crit ? `会心一剑！你斩中${this.enemyLabel}，造成 ${damage} 点伤害。` : `你挥剑斩向${this.enemyLabel}，造成 ${damage} 点伤害。`, crit, 'basic');
    const target = this.enemies[this.targetIndex];
    if (target?.hp > 0 && this.game.rollPhysicalPassive()) {
      let passiveDamage = this.game.atk * 1.55 * this.game.heroCombatRules().passivePower - this.enemyDefense * (1 - pierce) * 0.75;
      passiveDamage = Math.max(1, Math.round(passiveDamage * rand(0.9, 1.1)));
      if (this.coupleAllyId()) passiveDamage *= 2;
      this.dealDamage(passiveDamage, `破阵追击！你趁势再击${this.enemyLabel}，造成 ${passiveDamage} 点伤害。`, true, 'passive');
    }
    if (this.defeatCurrentTarget()) return;
    if (this.checkSpar()) return;
    this.checkPhase();
    if (!this.realtime) this.afterPlayerAction();
  }

  useSkill(id) {
    if (!this.canAct()) return;
    const skill = SKILLS[id];
    if (!skill) return;
    const cost = this.game.skillQiCost(skill);
    if ((this.game.state.qi || 0) < cost) {
      this.log('灵力不足，无法施展。', 'sys');
      return;
    }
    this.manualActionCommitted();
    if (this.realtime) {
      this.cooldown(560);
      this.renderActions();
    } else {
      this.turnLock = true;
      this.renderActions();
    }
    this.game.state.qi -= cost;

    if (skill.type === 'heal') {
      const heal = skill.heal || 20;
      this.game.state.hp = Math.min(this.game.maxHp, this.game.state.hp + heal);
      this.log(`你运转${skill.name}，气血恢复 ${heal} 点。`, 'heal');
      this.game.audio?.heal();
      this.updateBars();
      if (!this.realtime) this.afterPlayerAction();
      return;
    }

    const crit = Math.random() < 0.16 + (this.game.bondPerks?.().playerCrit || 0);
    const pierce = (skill.pierce || 0) + (this.game.state.flags.includes('stele_insight') ? 0.35 : 0);
    let damage = this.game.atk * (skill.power || 1) * (1.55 + this.game.progression.skillPower()) - this.enemyDefense * (1 - pierce) * 0.75;
    damage = Math.max(1, Math.round(damage * rand(0.9, 1.14)));
    if (crit) damage = Math.round(damage * 1.6);
    if (this.coupleAllyId()) damage *= 2;
    if (this.testMode) damage = Math.max(damage, this.enemyHp);
    const label = id === 'taixu_jianyi' ? '太虚剑意无形无相，直断心念。' : `${skill.name}破空而出。`;
    this.dealDamage(
      damage,
      `${label}${this.enemyLabel}受到 ${damage} 点伤害。`,
      crit || id === 'taixu_jianyi',
      'skill',
    );
    if (this.defeatCurrentTarget()) return;
    if (this.checkSpar()) return;
    this.checkPhase();
    if (!this.realtime) this.afterPlayerAction();
  }

  useItem(id) {
    if (!this.canAct()) return;
    const result = this.game.useItem(id);
    if (!result?.ok) {
      this.log(result?.message || '无法使用此物。', 'sys');
      return;
    }
    this.manualActionCommitted();
    if (this.realtime) {
      this.cooldown(850);
      this.renderActions();
    } else {
      this.turnLock = true;
      this.renderActions();
    }
    this.log(result.message, 'heal');
    this.updateBars();
    if (!this.realtime) this.afterPlayerAction();
  }

  // ---------------- 主动阵法 ----------------
  equippedActiveFormations() {
    return (this.game.progression?.equippedFormations?.() || []).filter((entry) => entry.def?.active);
  }

  // 引动指定阵法：扣灵力、立即造成一轮阵法伤害并持续若干回合（多阵可同时开启）
  activateFormation(uid) {
    if (!this.canAct()) return;
    const entry = this.equippedActiveFormations().find((e) => e.uid === uid);
    if (!entry) return;
    const formation = entry.def;
    const active = formation.active;
    if (this.formationStates.some((s) => s.uid === uid)) return;
    if ((this.game.state.qi || 0) < active.qiCost) {
      this.log('灵力不足，无法引动阵法。', 'sys');
      return;
    }
    this.manualActionCommitted();
    if (this.realtime) {
      this.cooldown(700);
      this.renderActions();
    } else {
      this.turnLock = true;
      this.renderActions();
    }
    this.game.state.qi -= active.qiCost;
    this.formationStates.push({ uid, def: formation, turns: active.turns });
    this.log(`你引动「${formation.name}」，阵纹亮起，罡气笼罩全场。`, 'sys');
    this.game.audio?.whoosh?.();
    this.updateBars();
    if (this.formationStrike(this.formationStates[this.formationStates.length - 1])) return;
    if (this.checkSpar()) return;
    this.checkPhase();
    if (!this.realtime) this.afterPlayerAction();
  }

  // 指定阵法对入阵（场上存活）之敌造成攻击 × ratio 的阵法伤害，返回 true 表示战斗已胜利
  formationStrike(state) {
    const active = state?.def?.active;
    if (!active) return false;
    const targets = this.enemies.filter((entry) => entry.hp > 0);
    if (!targets.length) return false;
    let total = 0;
    for (const entry of targets) {
      let damage = this.game.atk * active.ratio - entry.defense * 0.5;
      damage = Math.max(1, Math.round(damage * rand(0.9, 1.1)));
      entry.hp = Math.max(0, entry.hp - damage);
      total += damage;
    }
    this.log(`「${state.def.name}」阵光涌动，入阵之敌共受到 ${total} 点阵法伤害。`, 'dmg');
    this.game.audio?.hit?.();
    if (this.enemies.every((entry) => entry.hp <= 0)) {
      this.syncTarget();
      this.updateBars();
      this.renderEnemyRoster();
      this.victory();
      return true;
    }
    if (this.enemies[this.targetIndex].hp <= 0) {
      this.targetIndex = this.enemies.findIndex((entry) => entry.hp > 0);
    }
    this.syncTarget();
    this.el.enemyName.textContent = this.enemyLabel;
    drawMonsterPreview(this.el.enemyCanvas, this.def.sprite || this.enemy.type);
    this.updateBars();
    this.renderEnemyRoster();
    return false;
  }

  // 每回合结束：依次结算所有引动中的阵法并递减回合
  formationTick() {
    if (!this.formationStates.length) return false;
    for (const state of [...this.formationStates]) {
      if (!this.formationStates.includes(state)) continue;
      if (this.formationStrike(state)) return true;
    }
    for (const state of this.formationStates) state.turns -= 1;
    this.formationStates = this.formationStates.filter((state) => {
      if (state.turns > 0) return true;
      this.log(`「${state.def.name}」灵光散去，阵法归于沉寂。`, 'sys');
      return false;
    });
    return false;
  }

  tryFlee() {
    if (!this.canAct()) return;
    this.manualActionCommitted();
    const chance = this.enemies.some((entry) => entry.def.boss) ? 0.22 : 0.55;
    if (Math.random() < chance) {
      this.turnLock = true;
      this.ending = true;
      this.clearRealtime();
      this.log('你虚晃一招，抽身退出了战圈。', 'sys');
      this.game.audio?.whoosh();
      const run = this.runId;
      setTimeout(() => {
        if (this.open && run === this.runId) this.finish('flee');
      }, 620);
      return;
    }
    if (this.realtime) {
      this.cooldown(800);
      this.renderActions();
    } else {
      this.turnLock = true;
      this.renderActions();
    }
    this.log(this.enemies.some((entry) => entry.def.boss) ? '剑意锁住了退路，退无可退。' : `${this.enemyLabel}封住了退路。`, 'sys');
    if (!this.realtime) this.afterPlayerAction();
  }

  dealDamage(damage, text, crit = false, source = 'ally') {
    const entry = this.enemies[this.targetIndex];
    if (!entry) return;
    const actualDamage = Math.min(Math.max(0, entry.hp), Math.max(0, damage));
    entry.hp = Math.max(0, entry.hp - damage);
    if (source === 'basic' || source === 'skill' || source === 'passive') {
      this.game.applyHeroLifesteal(actualDamage, source);
    }
    this.enemyHp = entry.hp;
    this.log(text, crit ? 'crit' : 'dmg');
    this.game.audio?.[crit ? 'crit' : 'hit']?.();
    this.shakeEnemy();
    this.updateBars();
    this.renderEnemyRoster();
  }

  // 切磋战：对手剑势将尽时主动收剑
  checkSpar() {
    if (!this.def?.spar || !this.open) return false;
    if (this.enemyHp > this.enemyMaxHp * 0.25) return false;
    this.log('沈墨纵身后撤，剑鞘一横：「到此为止！再打下去，你该得意了。」', 'sys');
    this.log('他拍了拍你肩上的尘土：「流云剑法，你值得。回头细说。」', 'sys');
    this.victory();
    return true;
  }

  checkPhase() {
    const entry = this.enemies[this.targetIndex];
    if (!entry?.def.boss) return;
    const ratio = entry.hp / entry.maxHp;
    if (entry.phase < 1 && ratio <= 0.66) {
      entry.phase = 1;
      entry.atk += Math.max(2, Math.round(entry.atk * 0.12));
      this.phase = entry.phase;
      this.enemyAtk = entry.atk;
      this.log(`${entry.def.name}的剑意陡然暴涨，杀机笼罩四野。`, 'sys');
    } else if (entry.phase < 2 && ratio <= 0.33) {
      entry.phase = 2;
      entry.atk += Math.max(3, Math.round(entry.atk * 0.16));
      this.phase = entry.phase;
      this.enemyAtk = entry.atk;
      this.log(`${entry.def.name}不再留手，锋芒直指你的眉心。`, 'sys');
    }
  }

  afterPlayerAction() {
    const run = this.runId;
    setTimeout(() => {
      if (!this.open || run !== this.runId) return;
      this.companionPhase();
    }, 620);
  }

  // ---------------- 敌方行动 ----------------
  enemyTurn() {
    if (!this.open || !this.enemies.length) return;
    this.enemyTurns += 1;
    const run = this.runId;
    const step = (list) => {
      if (!this.open || run !== this.runId) return;
      if (!list.length) {
        if (this.formationTick()) return;
        this.applyBondRegen();
        this.game.progression.data.buffs.forEach((buff) => { buff.turns -= 1; });
        this.game.progression.data.buffs = this.game.progression.data.buffs.filter((buff) => buff.turns > 0);
        if (this.ending) return;
        this.turnLock = false;
        this.renderEnemyRoster();
        this.renderActions();
        this.scheduleAutoAttack();
        return;
      }
      const [entry, ...rest] = list;
      if (entry.hp > 0) this.enemyAct(entry);
      if (!this.open || this.ending) return;
      setTimeout(() => step(rest), 380);
    };
    step(this.enemies.filter((entry) => entry.hp > 0));
  }

  enemyAct(entry) {
    if (this.ending || !this.open) return;
    const moves = entry.def.moves || ['扑击'];
    let move = moves[(this.enemyTurns - 1) % moves.length];
    if (entry.def.boss && entry.phase >= 2 && this.enemyTurns % 3 === 0) move = '万剑归心';

    let power = 1;
    if (move === '万剑归心') power = 1.4;
    else if (move === '夺心') power = 1.25;
    else if (move === '裂石重拳') power = 1.15;
    else if (move === '万狼啸月') power = 1.3;
    else if (move === '覆海') power = 1.35;
    else if (move === '帝路回响') power = 1.45;

    const crit = Math.random() < 0.08;
    const targets = this.aliveAllies();
    const target = targets[Math.floor(Math.random() * targets.length)] || this.allies[0];
    // 测试模式：玩家无敌，敌人攻击无效
    if (this.testMode) {
      this.log(`测试模式：${entry.def.name}的「${move}」在你面前尽数溃散。`, 'sys');
      return;
    }
    const raw = entry.atk * power;
    let damage = Math.max(raw * 0.08, raw - target.def * 0.8);
    damage = Math.max(1, Math.round(damage * rand(0.88, 1.12)));
    if (crit) damage = Math.round(damage * 1.5);
    if (target.isPlayer && this.game.state?.skills?.includes('tingjian')) {
      damage = Math.max(1, Math.round(damage * 0.88));
    }
    if (target.isPlayer && this.game.state?.skills?.includes('huiwang')) {
      damage = Math.max(1, Math.round(damage * 0.85));
    }
    if (target.isPlayer && this.game.state?.skills?.includes('liuyun_shen')) {
      damage = Math.max(1, Math.round(damage * 0.9));
    }
    if (target.isPlayer && this.game.state?.skills?.includes('zhu_ji_ming')) {
      damage = Math.max(1, Math.round(damage * 0.9));
    }
    if (target.isPlayer) damage = Math.max(1, Math.round(damage * (1 - Math.min(0.75, this.game.progression.damageReduction()))));

    const hurtText = target.isPlayer ? '你' : target.name;
    if (target.isPlayer) {
      this.game.state.hp = Math.max(0, this.game.state.hp - damage);
    } else {
      target.hp = Math.max(0, target.hp - damage);
      if (target.hp <= 0) this.log(`${target.name}力竭倒下，退出了战圈。`, 'sys');
    }
    this.log(
      crit
        ? `${entry.def.name}使出「${move}」，重创了${hurtText}！受到 ${damage} 点伤害。`
        : `${entry.def.name}使出「${move}」，${hurtText}受到 ${damage} 点伤害。`,
      crit ? 'crit' : 'dmg',
    );
    this.game.audio?.hit();
    if (target.isPlayer) this.shakePlayer();
    this.updateBars();

    if (target.isPlayer && this.game.state.hp <= 0) this.defeat();
  }

  // ---------------- 结算 ----------------
  victory() {
    if (!this.open) return;
    this.ending = true;
    this.clearRealtime();
    this.turnLock = true;
    this.renderActions();
    const monsters = this.enemies.map((entry) => entry.monster);
    if (!monsters.length) return;
    if (!this.def?.spar && this.enemyHp > 0) this.log(`${this.enemyLabel}收剑退场。`, 'sys');
    this.game.audio?.levelup();
    const reward = this.game.awardVictory(monsters);
    this.updateBars();

    if (reward?.exp) this.log(`修为 +${reward.exp}`, 'heal');
    if (reward?.lingshi) this.log(`灵石 +${reward.lingshi}`, 'heal');
    for (const drop of reward?.drops || []) this.log(`获得 ${drop.name} ×${drop.amount}`, 'heal');
    if (reward?.questText) this.log(reward.questText, 'sys');
    if (reward?.boss) this.log('强敌已退，战场上的剑鸣渐渐止息。', 'sys');

    const run = this.runId;
    setTimeout(() => {
      if (this.open && run === this.runId) this.finish('victory');
    }, 1100);
  }

  defeat() {
    if (!this.open) return;
    this.ending = true;
    this.clearRealtime();
    this.turnLock = true;
    this.renderActions();
    this.log(this.def?.spar ? '你剑势一乱，沈墨的剑鞘已轻轻点在肩前。' : '眼前一黑，你失去了意识……', 'sys');
    this.game.audio?.error();
    const run = this.runId;
    setTimeout(() => {
      if (this.open && run === this.runId) this.finish('defeat');
    }, 1050);
  }
}
