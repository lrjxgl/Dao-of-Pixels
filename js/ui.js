import { ITEMS, MAP_LABELS, REALMS, SKILLS, COMPANIONS, DIFFICULTIES, difficultyOf } from './data.js';
import { HEROES, DEFAULT_HERO } from './heroes.js';
import { ARMORS, MATERIAL_PRICES } from './progression.js';
import { drawPortrait, getItemIcon, getCharacterSprite } from './sprites.js';
import { ProgressionUI } from './progression_ui.js';
import { playBondCeremony } from './ceremony.js';

const byId = (id) => document.getElementById(id);
const FORMATION_STAT_LABELS = { atk: '攻击', def: '防御', hp: '气血上限', qi: '灵力上限', crit: '会心' };

const PANEL_TITLES = {
  character: '角色',
  inventory: '行囊',
  quests: '任务卷轴',
  teleport: '传送石',
  settings: '灵识设置',
  saves: '存档 · 手动存档',
  help: '帮助',
  note: '见闻',
  ending: '卷一 · 灯主伏诛',
  gamecleared: '我是大帝 · 正式通关',
  party: '同伴 · 队伍',
  equipment: '兵器 · 阵法',
  crafting: '百工坊 · 制造与参悟',
  auction: '珍宝阁 · 拍卖行',
  baigong: '临江城 · 百工坊',
  capital_baigong: '皇城 · 百工坊',
  tianjiao_baigong: '天骄城 · 百工坊',
  capital_auction: '皇城 · 拍卖堂',
  bounty: '任务堂 · 悬赏榜',
  alchemy: '太虚山门 · 炼丹堂',
  formation: '太虚山门 · 阵法阁',
  forge: '太虚山门 · 炼器堂',
};

function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return `${h} 时 ${m} 分`;
  return `${Math.max(1, m)} 分`;
}

export class UI {
  constructor(game) {
    this.game = game;
    this.progression = new ProgressionUI(this);
    this.currentPanel = null;
    this.confirmVisible = false;
    this.confirmYes = null;
    this.confirmNo = null;
    this.noteData = null;
    this.endingData = null;
    this.titleRaf = 0;
    this.titleTime = 0;
    this.skillSig = '';
    this.skillEls = [];
    this.pillSig = '';
    this.touch = false;
    try {
      this.touch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    } catch {
      this.touch = false;
    }

    this.el = {
      title: byId('title-screen'),
      titleCanvas: byId('title-canvas'),
      titleAi: byId('title-ai-status'),
      hud: byId('hud'),
      hudName: byId('hud-name'),
      hudRealm: byId('hud-realm'),
      hpFill: byId('hp-fill'),
      hpText: byId('hp-text'),
      qiFill: byId('qi-fill'),
      qiText: byId('qi-text'),
      lingshi: byId('hud-lingshi'),
      autoAttack: byId('hud-auto-attack'),
      time: byId('hud-time'),
      location: byId('hud-location'),
      formation: byId('hud-formation'),
      questTracker: byId('quest-tracker'),
      skillBar: byId('skill-bar'),
      pillBar: byId('pill-bar'),
      qtTitle: byId('qt-title'),
      qtObjective: byId('qt-objective'),
      aiBadge: byId('ai-badge'),
      interactPrompt: byId('interact-prompt'),
      interactText: byId('interact-text'),
      toastLayer: byId('toast-layer'),
      panelLayer: byId('panel-layer'),
      panelTitle: byId('panel-title'),
      panelBody: byId('panel-body'),
      panelClose: byId('panel-close'),
      confirmLayer: byId('confirm-layer'),
      confirmText: byId('confirm-text'),
      confirmYes: byId('confirm-yes'),
      confirmNo: byId('confirm-no'),
      fade: byId('fade-layer'),
      travelBar: byId('travel-bar'),
      travelLabel: byId('travel-label'),
      travelFill: byId('travel-fill'),
      recIndicator: byId('rec-indicator'),
      recBtn: byId('hud-record'),
      mobile: byId('mobile-controls'),
      mobileInteract: byId('mobile-interact'),
      mobileAttack: byId('mobile-attack'),
    };

    this.bind();
    // 顶部菜单的录制按钮：一键开始 / 停止并导出
    this.el.recBtn?.addEventListener('click', () => this.toggleRecording());
    // 点击右下角录制指示也可停止并导出
    this.el.recIndicator?.addEventListener('click', () => {
      this.game.stopRecording();
    });
  }

  toggleRecording() {
    this.game.audio?.click();
    if (this.game.isRecording?.()) {
      this.game.stopRecording();
      this.toast('正在导出录像，请稍候…', 'quest');
      return;
    }
    const result = this.game.startRecording();
    this.toast(
      result?.ok ? '开始录制：画面与音效将一起保存。' : (result?.message || '当前环境不支持录像。'),
      result?.ok ? 'quest' : 'error',
    );
  }

  get panelOpen() {
    return this.currentPanel !== null;
  }

  get confirmOpen() {
    return this.confirmVisible;
  }

  bind() {
    document.querySelectorAll('.hud-btn[data-panel]').forEach((button) => {
      button.addEventListener('click', () => this.openPanel(button.dataset.panel));
    });
    this.el.autoAttack?.addEventListener('click', () => this.game.toggleAutoAttack());
    this.el.panelClose?.addEventListener('click', () => this.closePanel());
    this.el.panelLayer?.addEventListener('click', (event) => {
      if (event.target === this.el.panelLayer) this.closePanel();
    });
    this.el.confirmYes?.addEventListener('click', () => this.resolveConfirm(true));
    this.el.confirmNo?.addEventListener('click', () => this.resolveConfirm(false));

    this.el.mobile?.querySelectorAll('[data-key]').forEach((button) => {
      const key = button.dataset.key;
      const press = (event) => {
        event.preventDefault();
        this.game.setVirtualKey(key, true);
        button.classList.add('active');
      };
      const release = (event) => {
        event.preventDefault();
        this.game.setVirtualKey(key, false);
        button.classList.remove('active');
      };
      button.addEventListener('pointerdown', press);
      button.addEventListener('pointerup', release);
      button.addEventListener('pointerleave', release);
      button.addEventListener('pointercancel', release);
    });
    this.el.mobileInteract?.addEventListener('click', () => {
      this.game.audio?.click();
      this.game.interact();
    });
    this.el.mobileAttack?.addEventListener('click', () => {
      this.game.audio?.click();
      this.game.playerFreeAttack?.();
    });
  }

  node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  // ---------------- 游戏 HUD ----------------
  showGame() {
    this.el.title.classList.add('leaving');
    setTimeout(() => {
      this.el.title.classList.add('hidden');
      this.stopTitleAnimation();
    }, 650);
    this.el.hud.classList.remove('hidden');
    this.el.questTracker.classList.remove('hidden');
    this.el.aiBadge.classList.remove('hidden');
    this.updateHUD(this.game);
    this.updateQuestTracker(this.game);
    this.tickMobileVisibility();
  }

  updateHUD(game = this.game) {
    const s = game.state;
    if (!s) return;
    this.el.hudName.textContent = s.playerName || '林砚';
    this.el.hudRealm.textContent = game.realmName;
    const hpPct = Math.max(0, Math.min(100, (s.hp / game.maxHp) * 100));
    const qiPct = Math.max(0, Math.min(100, (s.qi / game.maxQi) * 100));
    this.el.hpFill.style.width = `${hpPct}%`;
    this.el.qiFill.style.width = `${qiPct}%`;
    this.el.hpText.textContent = `${Math.max(0, Math.ceil(s.hp))}/${game.maxHp}`;
    this.el.qiText.textContent = `${Math.max(0, Math.ceil(s.qi))}/${game.maxQi}`;
    this.el.lingshi.textContent = `灵石 ${s.lingshi || 0}`;
    this.syncAutoAttackToggle(game.autoAttackEnabled);
    this.el.time.textContent = game.getTime().label;
    this.el.location.textContent = MAP_LABELS[s.scene] || '青云村';

    const formation = game.progression?.formationBonuses?.();
    const formationEl = this.el.formation;
    if (formationEl) {
      const count = formation?.count || 0;
      const bonusText = Object.entries(formation?.stats || {})
        .map(([key, value]) => `${FORMATION_STAT_LABELS[key] || key} +${key === 'crit' ? `${Math.round(value * 100)}%` : value}`)
        .join(' · ');
      formationEl.classList.toggle('hidden', count === 0);
      formationEl.textContent = count ? `阵域 ×${count}${bonusText ? ` · ${bonusText}` : ''}` : '';
      const names = new Map();
      for (const zone of formation?.zones || []) names.set(zone.def.name, (names.get(zone.def.name) || 0) + 1);
      formationEl.title = [...names.entries()].map(([name, amount]) => `${name} ×${amount}`).join('\n');
    }

    const enabled = Boolean(game.aiConfig?.aiEnabled);
    this.el.aiBadge.textContent = enabled ? '灵识' : '离线';
    this.el.aiBadge.classList.toggle('offline', !enabled);
    this.updateQuestTracker(game); // 任务追踪器随 HUD 实时刷新（守关波次/烽火台耐久等动态目标）
    this.updateSkillBar(game);
    this.updatePillBar(game);
  }

  syncAutoAttackToggle(enabled = this.game.autoAttackEnabled) {
    const button = this.el.autoAttack;
    if (!button) return;
    const on = Boolean(enabled);
    button.classList.toggle('active', on);
    button.setAttribute('aria-pressed', String(on));
    button.title = `自动普攻：${on ? '已开启' : '已关闭'} (T)`;
  }

  // 自由战斗丹药快捷栏：按品阶由高到低，最多四件
  updatePillBar(game = this.game) {
    const bar = this.el.pillBar;
    if (!bar) return;
    const s = game.state;
    const show = Boolean(s && game.running && s.combatMode === 'action' && !s.gameCleared && game.freeCombatActive?.());
    bar.classList.toggle('hidden', !show);
    if (!show) {
      if (this.pillSig) {
        this.pillSig = '';
        bar.innerHTML = '';
      }
      return;
    }
    const ids = game.freePillIds();
    const signature = ids.map((id) => `${id}:${s.items?.[id] || 0}`).join('|');
    if (signature === this.pillSig) return;
    this.pillSig = signature;
    bar.innerHTML = '';
    ids.forEach((id) => {
      const item = ITEMS[id];
      const button = this.node('button', 'pill-slot');
      button.type = 'button';
      button.title = item.desc || item.name;
      button.append(
        this.node('span', 'pill-name', item.name),
        this.node('span', 'pill-count', `×${s.items[id] || 0}`),
      );
      button.addEventListener('click', () => game.playerFreeUsePill?.(id));
      bar.appendChild(button);
    });
  }

  // 自由战斗技能栏：显示装配的前四个主动技能（1~4）
  updateSkillBar(game = this.game) {
    const bar = this.el.skillBar;
    if (!bar) return;
    const s = game.state;
    const show = Boolean(s && s.combatMode === 'action' && game.running && !s.gameCleared && game.freeCombatActive?.());
    bar.classList.toggle('hidden', !show);
    if (!show) return;
    const ids = game.freeSkillIds ? game.freeSkillIds() : [];
    // 境界变化会影响耗灵显示，一并纳入签名
    const signature = `${s.realm}|${ids.join(',')}`;
    if (signature !== this.skillSig) {
      this.skillSig = signature;
      bar.innerHTML = '';
      this.skillEls = [];
      for (let index = 0; index < 4; index += 1) {
        const id = ids[index];
        const skill = id ? SKILLS[id] : null;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `skill-slot${skill ? '' : ' empty'}`;
        const key = this.node('span', 'skill-key', `[${index + 1}]`);
        const name = this.node('span', 'skill-name', skill ? skill.name : '空技能位');
        const qiCost = skill ? game.skillQiCost(skill) : 0;
        const cost = this.node('span', 'skill-cost', skill ? `灵 ${qiCost}` : '在角色面板装配');
        const cd = this.node('span', 'skill-cd', '');
        btn.appendChild(key);
        btn.appendChild(name);
        btn.appendChild(cost);
        btn.appendChild(cd);
        if (skill) btn.addEventListener('click', () => game.playerFreeSkill?.(index));
        bar.appendChild(btn);
        this.skillEls.push({ btn, cd, cost: skill ? qiCost : -1 });
      }
    }
    this.skillEls.forEach((refs, index) => {
      if (refs.cost < 0) {
        refs.btn.disabled = true;
        return;
      }
      const cd = game.freeSkillCd?.[index] || 0;
      refs.btn.classList.toggle('cooling', cd > 0.05);
      refs.btn.disabled = (s.qi || 0) < refs.cost;
      refs.cd.textContent = cd > 0.05 ? cd.toFixed(1) : '';
    });
  }

  updateQuestTracker(game = this.game) {
    if (!game.state) return;
    const info = game.getQuestInfo();
    const titleChanged = this.el.qtTitle.textContent !== info.title;
    if (titleChanged) this.el.qtTitle.textContent = info.title;
    if (this.el.qtObjective.textContent !== info.objective) {
      const scrollTop = titleChanged ? 0 : this.el.qtObjective.scrollTop;
      this.el.qtObjective.textContent = info.objective;
      this.el.qtObjective.scrollTop = scrollTop;
    }
    this.el.questTracker.classList.remove('hidden');
  }

  setInteractPrompt(text) {
    if (text) {
      this.el.interactText.textContent = text;
      this.el.interactPrompt.classList.remove('hidden');
    } else {
      this.el.interactPrompt.classList.add('hidden');
    }
  }

  toast(text, kind = 'info') {
    if (!text) return;
    const toast = this.node('div', `toast ${kind}`, text);
    this.el.toastLayer.appendChild(toast);
    while (this.el.toastLayer.children.length > 6) {
      this.el.toastLayer.firstChild.remove();
    }
    setTimeout(() => {
      toast.classList.add('out');
      setTimeout(() => toast.remove(), 420);
    }, 2700);
  }

  setFade(on) {
    this.el.fade.classList.toggle('show', Boolean(on));
  }

  // 托管跨图进度条
  showTravel(label, progress = 0) {
    if (!this.el.travelBar) return;
    this.el.travelBar.classList.remove('hidden');
    if (this.el.travelLabel) this.el.travelLabel.textContent = label || '前往…';
    if (this.el.travelFill) {
      const pct = Math.max(0, Math.min(1, Number(progress) || 0)) * 100;
      this.el.travelFill.style.width = `${pct.toFixed(1)}%`;
    }
  }

  hideTravel() {
    this.el.travelBar?.classList.add('hidden');
  }

  // 录像状态指示（右下角红点 + 时长）
  setRecording(on, seconds = 0) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    const mm = String(Math.floor(total / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    // 顶部菜单按钮：录制中变为「停」并红色呼吸
    const btn = this.el.recBtn;
    if (btn) {
      btn.classList.toggle('recording', Boolean(on));
      btn.textContent = on ? '停' : '录';
      btn.title = on ? `录制中 ${mm}:${ss} · 点击停止` : '录制视频';
    }
    const el = this.el.recIndicator;
    if (!el) return;
    el.classList.toggle('hidden', !on);
    if (!on) return;
    el.textContent = `● 录制中 ${mm}:${ss} · 点击停止`;
  }

  // ---------------- 通用面板 ----------------
  openPanel(name, arg = null) {
    if (this.game.state?.gameCleared && name !== 'gamecleared' && name !== 'saves') return;
    if (!name || this.confirmVisible) return;
    if (name === 'equipment') {
      name = 'inventory';
      arg = 'weapons';
    }
    const requestedInventoryTab = ['weapons', 'armors', 'formations'].includes(arg) ? arg : 'default';
    const sameInventoryTab = name !== 'inventory'
      || this.currentPanel !== 'inventory'
      || this.inventoryTab === requestedInventoryTab;
    if (name === 'inventory') {
      this.inventoryTab = requestedInventoryTab;
      arg = null;
    }
    if (this.currentPanel === name && sameInventoryTab && (this.panelArg || null) === (arg || null) && name !== 'note' && name !== 'ending') {
      this.closePanel();
      return;
    }
    this.currentPanel = name;
    this.panelArg = arg || null;
    if (this.game.running) this.game.pause('panel');
    this.el.panelLayer.classList.remove('hidden');
    this.el.panelTitle.textContent = PANEL_TITLES[name] || '面板';
    this.renderPanel();
    this.game.audio?.click();
  }

  closePanel() {
    if (this.currentPanel === 'gamecleared') return;
    if (!this.currentPanel) return;
    this.currentPanel = null;
    this.panelArg = null;
    this.inventoryTab = 'default';
    this.noteData = null;
    this.el.panelLayer.classList.add('hidden');
    this.el.panelBody.innerHTML = '';
    if (this.game.running) this.game.resume('panel');
    this.game.audio?.click();
  }

  refreshPanel() {
    if (this.currentPanel) this.renderPanel();
  }

  renderPanel() {
    const body = this.el.panelBody;
    body.innerHTML = '';
    switch (this.currentPanel) {
      case 'character':
        this.renderCharacter(body);
        break;
      case 'equipment':
        this.renderInventory(body, 'weapons');
        break;
      case 'crafting':
        this.progression.renderCrafting(body);
        break;
      case 'baigong':
        this.progression.renderBaigongShop(body);
        break;
      case 'capital_baigong':
        this.progression.renderBaigongShop(body);
        break;
      case 'tianjiao_baigong':
        this.progression.renderTianjiaoBaigong(body);
        break;
      case 'capital_auction':
        this.progression.renderAuction(body);
        break;
      case 'alchemy':
        this.progression.renderAlchemyHall(body);
        break;
      case 'formation':
        this.progression.renderFormationHall(body);
        break;
      case 'forge':
        this.progression.renderForgeHall(body);
        break;
      case 'auction':
        this.progression.renderAuction(body);
        break;
      case 'party':
        this.renderParty(body);
        break;
      case 'inventory':
        this.renderInventory(body, this.inventoryTab);
        break;
      case 'quests':
        this.renderQuests(body);
        break;
      case 'teleport':
        this.renderTeleport(body);
        break;
      case 'bounty':
        this.renderBounty(body);
        break;
      case 'settings':
        this.renderSettings(body);
        break;
      case 'saves':
        this.renderSaves(body);
        break;
      case 'help':
        this.renderHelp(body);
        break;
      case 'note':
        this.renderNote(body);
        break;
      case 'ending':
        this.renderEnding(body);
        break;
      case 'gamecleared':
        this.renderGameCleared(body);
        break;
      default:
        break;
    }
    body.scrollTop = 0;
  }

  // ---------------- 角色 ----------------
  renderCharacter(body) {
    const s = this.game.state;
    if (!s) {
      body.appendChild(this.node('p', 'mem-empty', '尚未开始游戏。'));
      return;
    }
    const grid = this.node('div', 'char-grid');
    const left = this.node('div');
    const canvas = document.createElement('canvas');
    canvas.className = 'char-portrait';
    drawPortrait(canvas, 'player');
    left.appendChild(canvas);
    grid.appendChild(left);

    const right = this.node('div');
    const hero = HEROES[s.hero] || HEROES[DEFAULT_HERO];
    const heroLabel = this.node('div', 'char-hero', `${hero.title} · ${hero.gender} · ${hero.name} · ${hero.weapon || '剑'}系 · ${hero.attackType === 'magic' ? '魔法' : '物理'}`);
    heroLabel.style.color = hero.color;
    right.appendChild(this.node('div', 'char-name', s.playerName || '林砚'));
    right.appendChild(heroLabel);
    right.appendChild(this.node('div', 'char-realm', this.game.realmName));
    right.appendChild(this.node('div', 'char-realm', `宗门职衔 · ${this.game.sectPosition || '散修'}`));

    const stats = this.node('div', 'stat-grid');
    const stat = (label, value) => {
      const row = this.node('div', 'stat');
      row.appendChild(this.node('span', '', label));
      row.appendChild(this.node('b', '', value));
      stats.appendChild(row);
    };
    stat('气血', `${Math.ceil(s.hp)} / ${this.game.maxHp}`);
    stat('灵力', `${Math.ceil(s.qi)} / ${this.game.maxQi}`);
    stat('攻击', `${this.game.atk}`);
    stat('防御', `${this.game.def}`);
    stat('吸血', `${Math.round(this.game.heroCombatRules().lifesteal * 100)}%`);
    stat('悟性', `${s.wits}`);
    stat('灵石', `${s.lingshi || 0}`);
    stat('难度', DIFFICULTIES[difficultyOf(s)]?.name || '中等');
    right.appendChild(stats);

    const realm = REALMS[s.realm];
    const need = realm?.need || 0;
    const pct = need > 0 ? Math.min(100, (s.exp / need) * 100) : 100;
    const expWrap = this.node('div', 'exp-wrap');
    const expLabel = this.node('div', 'exp-label');
    const waitingTribulation = Boolean(this.game.expGate?.(s));
    expLabel.appendChild(this.node('span', '', need > 0 ? `修为 ${s.exp} / ${need}` : '修为已至圆满'));
    expLabel.appendChild(this.node('span', '', waitingTribulation ? '待渡劫 · 不再增长' : need > 0 ? `${Math.floor(pct)}%` : '—'));
    const expBar = this.node('div', 'exp-bar');
    const expFill = this.node('div');
    expFill.style.width = `${pct}%`;
    expBar.appendChild(expFill);
    expWrap.append(expLabel, expBar);
    right.appendChild(expWrap);
    if (waitingTribulation) {
      right.appendChild(this.node('p', 'mem-empty', '大境已经圆满：渡劫前刷怪、任务与剧情历练不再增加修为，同行同伴的历练也暂停；灵石、物品、装备、掉落和任务进度等其他奖励照常获得。'));
    }

    if (s.realm < REALMS.length - 1) {
      const actions = this.node('div', 'setting-actions');
      // 天道道基任务：炼气九重的筑基被锁定，必须回玄机老人处护法
      const lockedFoundation = this.game.canTiandaoFoundation?.();
      // 金丹九重起的大境界：必须回渡劫台战胜雷劫化身
      const tribulationGate = this.game.isMajorTribulationRealm?.(s.realm);
      const chance = Math.round(this.game.breakthroughChance() * 100);
      const buttonText = lockedFoundation
        ? '筑基已锁 · 需回太虚山门请玄机老人护法'
        : tribulationGate
          ? (s.exp >= need ? '大境界需渡劫 · 请回太虚山门渡劫台' : '大境界需渡劫 · 修为圆满后前往渡劫台')
          : `尝试突破（约 ${chance}%）`;
      const button = this.node(
        'button',
        lockedFoundation || tribulationGate ? '' : 'primary-btn',
        buttonText,
      );
      button.type = 'button';
      button.disabled = lockedFoundation || tribulationGate || s.exp < need;
      button.addEventListener('click', () => {
        this.game.audio?.click();
        const ok = this.game.breakthrough();
        if (ok) this.game.ui?.updateHUD(this.game);
        this.refreshPanel();
      });
      actions.appendChild(button);
      right.appendChild(actions);
    } else {
      right.appendChild(this.node('p', 'mem-empty', '此界修为已至尽头，且待来日。'));
    }

    grid.appendChild(right);
    body.appendChild(grid);

    const equipped = new Set(this.game.getEquippedSkills());
    body.appendChild(this.node('div', 'section-title', `战斗技能装配 ${equipped.size} / 6`));
    body.appendChild(this.node('p', 'mem-empty', '前四道本命功法随境界解锁，后两道需在任务中寻得传承功法；最多装配六个主动技能，被动功法自动生效。'));
    const rules = this.game.heroCombatRules();
    const passiveDesc = rules.attackType === 'physical'
      ? `本命被动·${rules.passiveName}：每次普通攻击有 ${Math.round(rules.passiveChance * 100)}% 概率追加一次相当于普攻 ${Math.round(rules.passivePower * 100)}% 的追击伤害（低于主动攻击功法）；普攻与追击造成的实际气血伤害可吸血 ${Math.round(rules.lifesteal * 100)}%（含套装加成）。`
      : `本命被动·${rules.passiveName}：普通攻击与攻击功法造成的实际气血伤害可吸血 ${Math.round(rules.lifesteal * 100)}%；治疗功法不触发吸血。`;
    body.appendChild(this.node('p', 'mem-empty', passiveDesc));
    const list = this.node('div', 'skill-list');
    const heroSkillIds = hero.skills.map((entry) => entry.id);
    const pushSkillRow = (id) => {
      const skill = SKILLS[id];
      if (!skill) return;
      const passive = skill.type === 'passive';
      const active = equipped.has(id);
      const row = this.node('div', `skill-row${active ? ' equipped' : ''}${passive ? ' passive' : ''}`);
      const info = this.node('div', 'skill-info');
      const nameRow = this.node('div', 'skill-name-row');
      nameRow.appendChild(this.node('span', 's-name', skill.name));
      if (passive) nameRow.appendChild(this.node('span', 'skill-tag', '被动·自动生效'));
      info.appendChild(nameRow);
      info.appendChild(this.node('div', 's-desc', skill.desc));
      info.appendChild(this.node('div', 's-cost', skill.cost ? `灵力 ${this.game.skillQiCost(skill)}` : '无消耗'));
      const toggle = this.node('button', `chip${active ? ' active' : ' ghost'}`, passive ? '被动' : active ? '关闭' : '开启');
      toggle.type = 'button';
      toggle.disabled = passive;
      toggle.setAttribute('aria-pressed', String(active));
      if (!passive) {
        toggle.addEventListener('click', () => {
          this.game.setSkillEquipped(id, !active);
          this.refreshPanel();
        });
      }
      row.append(info, toggle);
      list.appendChild(row);
    };
    for (const entry of hero.skills) {
      const skill = SKILLS[entry.id];
      if (!skill) continue;
      if (s.skills.includes(entry.id)) {
        pushSkillRow(entry.id);
        continue;
      }
      const lockedText = entry.book
        ? `需传承功法${ITEMS[entry.book] ? `「${ITEMS[entry.book].name.replace(/[《》]/g, '')}」` : ''}`
        : `境界达 ${REALMS[entry.realm]?.name || ''} 解锁`;
      const row = this.node('div', 'skill-row locked');
      const info = this.node('div', 'skill-info');
      const nameRow = this.node('div', 'skill-name-row');
      nameRow.appendChild(this.node('span', 's-name', skill.name));
      nameRow.appendChild(this.node('span', 'skill-tag', lockedText));
      info.append(nameRow, this.node('div', 's-desc', skill.desc));
      row.append(info, this.node('span', 's-lock', '未解锁'));
      list.appendChild(row);
    }
    for (const id of (s.skills || []).filter((skillId) => !heroSkillIds.includes(skillId))) {
      pushSkillRow(id);
    }
    if (!list.children.length) list.appendChild(this.node('div', 'mem-empty', '尚未习得任何功法。'));
    body.appendChild(list);
  }

  // ---------------- 行囊 ----------------
  // ---------------- 队伍 ----------------
  renderParty(body) {
    const s = this.game.state;
    if (!s) {
      body.appendChild(this.node('p', 'mem-empty', '尚未开始游戏。'));
      return;
    }
    body.appendChild(this.node('p', 'mem-empty', `战斗队 ${s.party.active.length + 1} / 3 人：主角与 ${s.party.active.length} 名上阵同伴。与上阵同伴并肩杀敌可增进好感度，好感满百且两情相悦（异性）方可结为道侣；道侣数量不限，各有专属加成。`));
    // 只列出已成功邀请同行的道友
    const joinedIds = Object.keys(COMPANIONS).filter((id) => s.party.members.includes(id));
    if (!joinedIds.length) {
      body.appendChild(this.node('p', 'mem-empty', '尚无道友同行。在旅途中成功邀请同伴后，会列在这里。'));
      return;
    }
    if (this.game.itemCount('tongxin_lock') > 0 && !s.tongxin && !joinedIds.some((mid) => s.flags.includes(`bond_${mid}`))) {
      body.appendChild(this.node('p', 'mem-empty', '同心锁在身——须先与同伴结为道侣，方可缔结同心。'));
    }
    const active = new Set(s.party.active);
    for (const id of joinedIds) {
      const def = COMPANIONS[id];
      const bond = s.flags.includes(`bond_${id}`);
      const st = this.game.companionStats(id);
      const card = this.node('div', 'inv-item party-card');
      const lockBound = s.tongxin && !s.tongxin.broken && s.tongxin.companion === id;
      const icon = document.createElement('canvas');
      icon.className = 'party-avatar';
      const sprite = getCharacterSprite(def.sprite, 'down', 0);
      icon.width = sprite.width;
      icon.height = sprite.height;
      icon.getContext('2d').drawImage(sprite, 0, 0);
      card.appendChild(icon);
      const info = this.node('div', 'inv-info');
      const nameRow = this.node('div', 'i-name');
      nameRow.textContent = def.name + (bond ? ' ♥道侣' : '') + (lockBound ? ' ♥同心' : '');
      info.appendChild(nameRow);
      info.appendChild(this.node('div', 'i-desc', `${def.role} · ${REALMS[st.level]?.name || ''} · 气血 ${st.maxHp} · 攻击 ${st.atk}${this.game.expGate?.(s) ? ' · 玩家待渡，历练暂停' : ''}`));
      // 同伴四式：已解锁的技能逐个列出
      const skillText = (st.skills || [def.skill]).map((skill) => skill.name).join(' · ');
      info.appendChild(this.node('div', 'i-desc', `技能：${skillText}`));
      // 好感度：并肩杀敌提升，满百方可结为道侣
      const affection = this.game.affectionOf(id);
      const affLabel = this.game.affectionLabel(affection);
      const affText = bond ? '情缘已定 · 相守百年' : `好感 ${affection}/100 · ${affLabel}${affection >= 100 ? ' · 可结为道侣' : ''}`;
      info.appendChild(this.node('div', 'i-desc', affText));
      const affBar = this.node('div', 'bond-aff-bar');
      const affFill = this.node('div', 'bond-aff-fill');
      affFill.style.width = `${affection}%`;
      affBar.appendChild(affFill);
      info.appendChild(affBar);
      if (bond) {
        const bondDef = def.bond;
        if (bondDef?.perkName) {
          info.appendChild(this.node('div', 'i-desc bond-perk', `${bondDef.perkName}：${bondDef.perkDesc || ''}${s.party.active.includes(id) ? '' : '（休息中不生效）'}`));
        }
      }
      card.appendChild(info);
      const actions = this.node('div', 'party-actions');
      const toggle = this.node('button', 'chip');
      toggle.textContent = active.has(id) ? '休息' : '上阵';
      toggle.addEventListener('click', () => {
        this.game.setCompanionActive(id, !active.has(id));
        this.refreshPanel();
      });
      actions.appendChild(toggle);
      // 道侣结缘：好感满百且与主角异性方可结缘（男女异性之间才能结为道侣）
      if (!bond) {
        const heroGender = HEROES[s.hero]?.gender || '男';
        const sameGender = !def.gender || def.gender === heroGender;
        if (!sameGender) {
          const bondBtn = this.node('button', 'chip');
          if (affection >= 100) {
            bondBtn.textContent = '结为道侣';
            bondBtn.classList.add('primary');
            bondBtn.addEventListener('click', () => {
              this.confirm(
                `与 ${def.name} 结为道侣？\n\n结缘后你们将获得专属的道侣加成（${def.bond?.perkName || '同心协力'}）。\n道侣数量不限，每人一世只能缔结一次。`,
                () => {
                  playBondCeremony(this.game, id, () => {
                    this.game.addFlag(`bond_${id}`);
                    this.game.notify(`你与${def.name}结为道侣。${def.bond?.perkName ? `此后同行，${def.bond.perkName}生效。` : '此后同行，心意相通。'}`, 'quest');
                    this.game.save();
                    this.refreshPanel();
                  });
                  this.refreshPanel();
                },
              );
            });
          } else {
            bondBtn.textContent = '结为道侣';
            bondBtn.disabled = true;
            bondBtn.title = '好感度满 100 后方可结为道侣。与她并肩杀敌、同行历练可增进情谊。';
          }
          actions.appendChild(bondBtn);
        } else {
          // 同性之间道缘不合，不显示结缘按钮
          info.appendChild(this.node('div', 'i-desc', '道缘不合，不可结为道侣。'));
        }
      }
      // 同心锁：须与道侣缔结（一生一次，解缘即失效）
      if (!s.tongxin && bond && this.game.itemCount('tongxin_lock') > 0) {
        const lockBtn = this.node('button', 'chip');
        lockBtn.textContent = '缔结同心锁';
        lockBtn.addEventListener('click', () => {
          this.confirm(`与 ${def.name} 缔结同心？\n\n同心期间，你与 ${def.name} 的伤力翻倍。\n同心锁一生只能缔结一次，解开后古锁永远失效。`, () => {
            s.tongxin = { companion: id, broken: false };
            this.game.notify(`你与${def.name}各执一枚同心锁，心意相通，伤力倍增。`, 'quest');
            this.game.save();
            this.refreshPanel();
          });
        });
        actions.appendChild(lockBtn);
      }
      if (lockBound) {
        const unbind = this.node('button', 'chip');
        unbind.textContent = '解除同心';
        unbind.addEventListener('click', () => {
          this.confirm(`解除与 ${def.name} 的同心？\n\n同心锁将永远失效，无法再缔结。`, () => {
            s.tongxin = { companion: null, broken: true };
            this.game.notify('同心锁已解开。古锁黯然失色，从此失效。', 'quest');
            this.game.save();
            this.refreshPanel();
          });
        });
        actions.appendChild(unbind);
      }
      card.appendChild(actions);
      body.appendChild(card);
    }
  }

  renderInventory(body, tab = this.inventoryTab) {
    const s = this.game.state;
    if (!s) {
      body.appendChild(this.node('p', 'mem-empty', '尚未开始游戏。'));
      return;
    }
    const tabs = [
      ['default', '默认'],
      ['weapons', '兵器'],
      ['armors', '护具'],
      ['formations', '阵法'],
    ];
    const currentTab = tabs.some(([id]) => id === tab) ? tab : 'default';
    this.inventoryTab = currentTab;
    const tabBar = this.node('div', 'inventory-tabs');
    tabBar.setAttribute('role', 'tablist');
    for (const [id, label] of tabs) {
      const tab = this.node('button', `inventory-tab${currentTab === id ? ' active' : ''}`, label);
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(currentTab === id));
      tab.addEventListener('click', () => {
        if (this.inventoryTab === id) return;
        this.inventoryTab = id;
        this.game.audio?.click();
        this.renderPanel();
      });
      tabBar.appendChild(tab);
    }
    body.appendChild(tabBar);
    this.el.panelTitle.textContent = `行囊 · ${tabs.find(([id]) => id === currentTab)[1]}`;
    if (currentTab !== 'default') {
      this.progression.renderEquipment(body, currentTab);
      return;
    }
    body.appendChild(this.node('p', 'mem-empty', `灵石：${s.lingshi || 0} 枚`));

    const entries = Object.entries(ITEMS).filter(([id]) => this.game.itemCount(id) > 0);
    if (!entries.length) {
      body.appendChild(this.node('p', 'mem-empty', '行囊空空，只有几粒尘土。'));
      return;
    }

    const grid = this.node('div', 'inv-grid');
    const detail = this.node('div', 'inv-detail');
    detail.appendChild(this.node('p', 'mem-empty', '点选物品查看详情。'));

    const select = (id) => {
      const item = ITEMS[id];
      if (!item) return;
      detail.innerHTML = '';
      detail.appendChild(this.node('h4', '', `${item.name} ×${this.game.itemCount(id)}`));
      detail.appendChild(this.node('p', '', `${item.kind || '物品'} · ${item.desc || ''}`));
      if (item.usable) {
        const use = this.node('button', 'primary-btn', '服用');
        use.type = 'button';
        use.addEventListener('click', () => {
          const result = this.game.useItem(id);
          if (!result.ok) this.toast(result.message, 'error');
          else this.toast(result.message, 'item');
          this.game.audio?.click();
          this.refreshPanel();
          this.updateHUD(this.game);
        });
        detail.appendChild(use);
      }
      // 行囊内所有有价的商品（材料、丹药、宝石等）都可直接出售
      const sellPrice = MATERIAL_PRICES[id] || item.price || 0;
      if (sellPrice > 0) {
        const owned = this.game.itemCount(id);
        const sellControls = this.progression.quantityControls({
          max: owned,
          unitPrice: sellPrice,
          actionLabel: '出售',
          priceLabel: '总价',
          autoRun: false,
          onSubmit: (count) => {
            const result = this.game.progression.sellItem(id, count);
            if (!result.ok) {
              this.toast(result.message, 'error');
              return result;
            }
            this.toast(`出售 ${item.name} ×${result.count}，获得 ${result.value} 灵石。`, 'item');
            this.game.audio?.click();
            this.refreshPanel();
            this.updateHUD(this.game);
            // 若物品已卖完，重新渲染行囊列表；否则保留该物品详情。
            if (this.game.itemCount(id) > 0) {
              document.querySelector(`.inv-item[data-item-id="${id}"]`)?.dispatchEvent(new Event('click'));
            }
            return result;
          },
        });
        detail.appendChild(sellControls);
        detail.appendChild(this.node('p', 'mem-empty', `当前持有 ${owned} 个；可输入数量后出售，或点「最大」一次卖出全部。兵器、护具与阵图可在上方对应页签中管理。`));
      } else {
        detail.appendChild(this.node('p', 'mem-empty', '此物为剧情信物，无法出售。'));
      }
    };

    for (const [id, item] of entries) {
      const card = this.node('div', 'inv-item');
      card.dataset.itemId = id;
      if (item.color) card.style.setProperty('--item-color', item.color);
      const icon = document.createElement('canvas');
      icon.width = 16;
      icon.height = 16;
      const ctx = icon.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(getItemIcon(id), 0, 0);
      card.appendChild(icon);
      const info = this.node('div');
      info.appendChild(this.node('div', 'i-name', item.name));
      info.appendChild(this.node('div', 'i-count', `×${this.game.itemCount(id)} · ${item.kind || ''}`));
      card.appendChild(info);
      card.addEventListener('click', () => {
        this.game.audio?.click();
        select(id);
      });
      grid.appendChild(card);
    }

    body.append(grid, detail);
  }

  // ---------------- 任务 ----------------
  renderQuests(body) {
    if (!this.game.state) {
      body.appendChild(this.node('p', 'mem-empty', '尚未开始游戏。'));
      return;
    }
    body.appendChild(this.node('div', 'section-title', '主线'));
    const main = this.game.getQuestInfo();
    // M198「血色南门」：主线序列位于「谢无咎」与「拒绝帝位」之间，故显示在当前主线之上；守关进行中时 HUD 已显示，避免重复
    const zaRow = this.game.getZaGateQuestRow ? this.game.getZaGateQuestRow() : null;
    if (zaRow && main.title !== '血色南门') {
      const za = this.node('div', `quest-row${zaRow.done ? ' done' : ''}`);
      za.appendChild(this.node('h3', '', zaRow.title));
      za.appendChild(this.node('div', 'q-obj', zaRow.objective));
      za.appendChild(this.node('div', 'q-hint', zaRow.hint || ''));
      body.appendChild(za);
    }
    const row = this.node('div', 'quest-row');
    row.appendChild(this.node('h3', '', main.title));
    row.appendChild(this.node('div', 'q-obj', main.objective));
    row.appendChild(this.node('div', 'q-hint', main.hint || ''));
    body.appendChild(row);

    body.appendChild(this.node('div', 'section-title', '支线'));
    const side = this.game.getSideQuestInfo();
    const visible = side.filter((quest) => !quest.expired);
    if (!visible.length) {
      body.appendChild(this.node('p', 'mem-empty', '当前没有可接取或进行中的支线。早期支线已随主线推进错过。'));
    }
    for (const quest of visible) {
      const q = this.node('div', `quest-row${quest.locked ? ' locked' : ''}`);
      if (quest.done) q.classList.add('done');
      q.appendChild(this.node('h3', '', quest.title));
      q.appendChild(this.node('div', 'q-obj', quest.objective));
      q.appendChild(this.node('div', 'q-hint', quest.hint || ''));
      body.appendChild(q);
    }
    const expiredCount = side.filter((quest) => quest.expired).length;
    if (expiredCount) {
      body.appendChild(this.node('p', 'mem-empty', `${expiredCount} 个早期支线已错过，不再显示为当前目标。`));
    }

    // 任务重演：早期主线与 M24 之后的主线统一按任务顺序排列（显示时新任务在前）
    const testMode = Boolean(this.game.state.testMode);
    body.appendChild(this.node('div', 'section-title', testMode ? '任务重演（测试模式）' : '已完成任务 · 重演'));
    body.appendChild(
      this.node(
        'p',
        'mem-empty',
        testMode
          ? '测试模式：所有主线任务（含早期章节、未完成与隐藏任务）均可重新开启，此后的任务标记将重置。'
          : '重新开启一个已完成的主线任务：此后的任务标记将重置，需按顺序重新完成。物品与功法不会失去。',
      ),
    );
    const earlyRows = this.game.earlyReplayableTasks().map((chapter) => ({
      key: `early_${chapter.index}`,
      title: `第 ${chapter.chapter} 章 ${chapter.title}`,
      hint: `早期主线${testMode && !chapter.done ? '（未完成）' : ''}`,
      done: chapter.done,
      replay: () => this.game.replayEarlyStage(chapter.index),
      confirmText: `重新开启第 ${chapter.chapter} 章「${chapter.title}」？\n\n早期流程的标记、计数与 M24 之后的主线进度都会重置，需按序重新完成。`,
    }));
    const mainRows = this.game.replayableTasks().map((task) => ({
      key: `main_${task.id}`,
      title: `M${task.id} ${task.title}${testMode && !task.done ? '（未完成）' : ''}`,
      hint: `${task.sceneName} · ${task.location}`,
      done: task.done,
      replay: () => this.game.replayMainline(task.id),
      confirmText: `重新开启「${task.title}」？\n\n此后的所有任务需重新完成，当前任务进度将回退。`,
    }));
    const unified = [...earlyRows, ...mainRows];
    if (!unified.length) {
      body.appendChild(this.node('p', 'mem-empty', '尚无已完成的主线任务。'));
    }
    for (const task of unified.slice().reverse()) {
      const q = this.node('div', `quest-row${task.done ? ' done' : ''}`);
      q.appendChild(this.node('h3', '', task.title));
      q.appendChild(this.node('div', 'q-hint', task.hint));
      const button = this.node('button', 'ghost-btn', '重新开启');
      button.type = 'button';
      button.addEventListener('click', () => {
        this.confirm(task.confirmText, () => {
          const result = task.replay();
          if (result && !result.ok) this.toast(result.message, 'error');
        });
      });
      q.appendChild(button);
      body.appendChild(q);
    }

    // 测试模式：支线重置
    if (testMode) {
      body.appendChild(this.node('div', 'section-title', '支线重置（测试模式）'));
      body.appendChild(this.node('p', 'mem-empty', '把支线重置为未接取状态，即可重新触发（含已错过或已完成的支线）。'));
      for (const quest of this.game.getSideQuestInfo()) {
        const q = this.node('div', `quest-row${quest.done ? ' done' : ''}`);
        q.appendChild(this.node('h3', '', quest.title));
        q.appendChild(this.node('div', 'q-obj', quest.objective));
        const button = this.node('button', 'ghost-btn', '重置支线');
        button.type = 'button';
        button.addEventListener('click', () => {
          this.confirm(`重置支线「${quest.title}」？`, () => {
            const result = this.game.resetSideQuest(quest.id);
            if (!result.ok) this.toast(result.message, 'error');
          });
        });
        q.appendChild(button);
        body.appendChild(q);
      }
    }
  }

  // ---------------- 传送 ----------------
  renderTeleport(body) {
    const state = this.game.state;
    if (!state) {
      body.appendChild(this.node('p', 'mem-empty', '尚未开始游戏。'));
      return;
    }
    const explored = state.exploredMaps || [];
    const testMode = Boolean(state.testMode);
    body.appendChild(
      this.node('p', 'mem-empty', testMode ? '测试模式：所有地图均已开放传送。' : '石纹记得你走过的路。选择一处已探查之地，即可瞬息抵达。'),
    );

    const destinations = Object.entries(MAP_LABELS).sort(([a], [b]) => {
      const rank = (id) => (explored.includes(id) || testMode ? 0 : 1);
      return rank(a) - rank(b);
    });
    const grid = this.node('div', 'teleport-grid');
    for (const [id, label] of destinations) {
      const visited = explored.includes(id) || testMode;
      const current = state.scene === id;
      const card = this.node('div', `teleport-card${visited ? '' : ' locked'}`);
      card.appendChild(this.node('h3', '', label));
      card.appendChild(this.node('div', 'teleport-status', current ? '所在之处' : explored.includes(id) ? '已探查' : testMode ? '测试解锁' : '未探查'));
      const button = this.node('button', visited ? 'primary-btn' : 'ghost-btn', current ? '已抵达' : visited ? '传送' : '尚未解锁');
      button.type = 'button';
      button.disabled = !visited || current;
      button.addEventListener('click', () => this.game.teleportTo(id));
      card.appendChild(button);
      grid.appendChild(card);
    }
    body.appendChild(grid);
  }

  // ---------------- 任务堂悬赏 ----------------
  renderBounty(body) {
    const state = this.game.state;
    if (!state) {
      body.appendChild(this.node('p', 'mem-empty', '尚未开始游戏。'));
      return;
    }
    const regionalScene = String(this.panelArg || '').startsWith('regional:') ? String(this.panelArg).slice(9) : null;
    const quests = regionalScene
      ? this.game.getRegionalBountyInfo(regionalScene)
      : this.game.getBountyInfo();
    if (regionalScene) {
      const region = this.game.regionalContent(regionalScene);
      this.el.panelTitle.textContent = `${region?.name || '当地'} · 悬赏榜`;
    }
    body.appendChild(
      this.node(
        'p',
        'mem-empty',
        regionalScene
          ? '本地清剿令：接取后按条件计数，完成后回到此榜领赏。野外清剿必须在本地击杀；奖励在接取时按当地境界锁定，每个地图只能完成一次。'
          : '任务堂悬赏榜：接取后完成条件，回堂领赏。击杀类自接取后开始计数，采集类按行囊中的数量结算。',
      ),
    );
    const grid = this.node('div', 'teleport-grid');
    for (const quest of quests) {
      const card = this.node('div', `teleport-card${quest.claimed ? ' locked' : ''}`);
      card.appendChild(this.node('h3', '', `${quest.title}（${quest.rank}级）`));
      card.appendChild(
        this.node(
          'div',
          'teleport-status',
          quest.claimed
            ? '已结清'
            : quest.locked
              ? `需${quest.rank}期修为`
              : quest.active
                ? `进行中 ${quest.progress}/${quest.count}`
                : `悬赏 ${quest.count} ${quest.kind === 'collect' ? '份' : '只'}`,
        ),
      );
      card.appendChild(this.node('p', '', quest.desc));
      const items = Object.entries(quest.reward.items || {})
        .map(([id, count]) => `${ITEMS[id]?.name || id}×${count}`)
        .join(' · ');
      const armorName = quest.reward.armor ? ARMORS[quest.reward.armor]?.name : '';
      const armorNote = armorName
        ? ` · 套装部件「${armorName}」${quest.reward.armorSubstituted ? '（已按当前境界替换）' : ''}`
        : quest.reward.originalArmor ? ' · 原定护具当前境界无可替代部位，不予发放' : '';
      card.appendChild(this.node('div', 'teleport-status', `奖励：灵石 ${quest.reward.lingshi}${items ? ` · ${items}` : ''}${armorNote}`));
      const button = this.node(
        'button',
        quest.complete || (!quest.active && !quest.claimed) ? 'primary-btn' : 'ghost-btn',
        quest.claimed
          ? '已结清'
          : quest.locked
            ? '境界不足'
            : quest.complete
              ? '领取奖励'
              : quest.active
                ? `进行中（${quest.progress}/${quest.count}）`
                : '接取',
      );
      button.type = 'button';
      button.disabled = quest.claimed || quest.locked || (quest.active && !quest.complete);
      button.addEventListener('click', () => {
        const result = quest.complete ? this.game.claimBounty(quest.id) : quest.active ? { ok: false, message: '尚未完成清剿目标。' } : this.game.acceptBounty(quest.id);
        if (result && !result.ok && result.message) this.toast(result.message, 'error');
      });
      card.appendChild(button);
      grid.appendChild(card);
    }
    body.appendChild(grid);
  }

  // ---------------- 设置 ----------------
  renderSettings(body) {
    const config = this.game.aiConfig || {};
    const state = this.game.state;

    const row = (label, desc, control) => {
      const wrap = this.node('div', 'setting-row');
      const text = this.node('div');
      text.appendChild(this.node('div', 'set-label', label));
      if (desc) text.appendChild(this.node('div', 'set-desc', desc));
      wrap.append(text, control);
      body.appendChild(wrap);
    };

    const toggle = (on, onChange) => {
      const sw = this.node('div', `switch${on ? ' on' : ''}`);
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', String(on));
      sw.addEventListener('click', () => {
        const next = !sw.classList.contains('on');
        sw.classList.toggle('on', next);
        sw.setAttribute('aria-checked', String(next));
        this.game.audio?.click();
        onChange(next);
      });
      return sw;
    };

    row('音效', '剑鸣、脚步与丹火之声', toggle(this.game.audio.sfxOn, (on) => this.game.audio.setSfx(on)));
    row('乐声', '山间清音，低音量循环', toggle(this.game.audio.bgmOn, (on) => this.game.audio.setBgm(on)));

    // 难度设置：随时切换，即时影响后续战斗与奖励
    if (state) {
      body.appendChild(this.node('div', 'section-title', '难度'));
      const diffKey = difficultyOf(state);
      const diffRow = this.node('div', 'setting-actions');
      for (const [key, cfg] of Object.entries(DIFFICULTIES)) {
        const active = key === diffKey;
        const btn = this.node('button', `chip${active ? ' active' : ' ghost'}`, cfg.name);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(active));
        btn.addEventListener('click', () => {
          if (key === diffKey) return;
          this.game.audio?.click();
          this.game.state.difficulty = key;
          this.game.save();
          this.toast(key === 'hell' ? '难度已切换为「地狱」……前方珍重。' : `难度已切换为「${cfg.name}」`, 'quest');
          this.refreshPanel();
        });
        diffRow.appendChild(btn);
      }
      body.appendChild(diffRow);
      body.appendChild(this.node('p', 'mem-empty', DIFFICULTIES[diffKey].desc));

      // 战斗模式：回合制 / 即时战斗（随时切换，下一场战斗生效）
      body.appendChild(this.node('div', 'section-title', '战斗模式'));
      const modeRow = this.node('div', 'setting-actions');
      const modes = [
        ['turn', '回合制', '双方轮流出手，可以从容挑选招式。'],
        ['action', '自由战斗', '直接在地图上挥剑（J 键 / 手机 J 键），怪物会追着你打，气血实时结算。'],
      ];
      const currentMode = state.combatMode === 'action' ? 'action' : 'turn';
      for (const [key, label, desc] of modes) {
        const active = key === currentMode;
        const btn = this.node('button', `chip${active ? ' active' : ' ghost'}`, label);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(active));
        btn.addEventListener('click', () => {
          if (key === currentMode) return;
          this.game.audio?.click();
          this.game.state.combatMode = key;
          this.game.save();
          this.toast(key === 'action' ? '已切换为「自由战斗」：走到怪物身边按 J 挥剑。' : '已切换为「回合制」：从容出招。', 'quest');
          this.refreshPanel();
        });
        modeRow.appendChild(btn);
      }
      body.appendChild(modeRow);
      body.appendChild(this.node('p', 'mem-empty', modes.find(([key]) => key === currentMode)[2]));
      row(
        '自动普攻',
        '自由战斗中自动攻击近身敌人；回合制每回合留出约一秒手动选招时间。不会自动移动、放技能、吃药或跑图。',
        toggle(Boolean(game.autoAttackEnabled), (on) => this.game.setAutoAttackEnabled(on)),
      );

      body.appendChild(this.node('div', 'section-title', '测试'));
      row(
        '测试模式',
        '开发用：解锁全部地图传送，所有主线（含隐藏任务）可重演，支线可重置',
        toggle(Boolean(state.testMode), (on) => {
          state.testMode = on;
          this.game.save();
          this.toast(on ? '测试模式已开启：全地图传送与任务重做已解锁。' : '测试模式已关闭。', 'quest');
          this.refreshPanel();
        }),
      );

      body.appendChild(this.node('div', 'section-title', '托管（开发测试）'));
      row(
        '自动托管',
        '自动前往主线任务点、跨地图移动、自由战斗与吃药（M24 起的主线；开启后强制自由战斗模式）',
        toggle(Boolean(state.autoPlay), (on) => {
          this.game.setAutoPlay(on);
          this.toast(on ? '托管已开启：可以放手看它自己跑图打怪了。' : '托管已关闭。', 'quest');
          this.refreshPanel();
        }),
      );

      body.appendChild(this.node('div', 'section-title', '录像'));
      const recording = Boolean(this.game.isRecording?.());
      const recRow = this.node('div', 'setting-actions');
      const recBtn = this.node('button', recording ? 'primary-btn' : 'ghost-btn', recording ? '停止并导出录像' : '开始录制');
      recBtn.type = 'button';
      recBtn.addEventListener('click', () => {
        this.toggleRecording();
        this.refreshPanel();
      });
      recRow.appendChild(recBtn);
      body.appendChild(recRow);
      body.appendChild(this.node(
        'p',
        'mem-empty',
        '录制游戏画面与音效，停止后浏览器会自动下载视频（优先 MP4，不支持时回退 WebM；需浏览器支持画布录制）。',
      ));
    }

    const aiStatus = this.node(
      'div',
      'set-desc',
      config.aiEnabled
        ? `已连接 ${config.provider || 'DeepSeek'} · ${config.model || 'deepseek-chat'}`
        : '未启用：NPC 使用固定对白，剧情仍可通关',
    );
    const aiLabel = this.node('div');
    aiLabel.appendChild(this.node('div', 'set-label', 'NPC 灵识'));
    aiLabel.appendChild(aiStatus);
    const aiRow = this.node('div', 'setting-row');
    const badge = this.node('span', `badge ai${config.aiEnabled ? '' : ' offline'}`, config.aiEnabled ? '在线' : '离线');
    aiRow.append(aiLabel, badge);
    body.appendChild(aiRow);

    const memoryLine = this.node('div', 'set-desc', '正在读取灵识记忆…');
    const memLabel = this.node('div');
    memLabel.appendChild(this.node('div', 'set-label', '灵识记忆'));
    memLabel.appendChild(memoryLine);
    const memRow = this.node('div', 'setting-row');
    const memCount = this.node('span', 'badge', '—');
    memRow.append(memLabel, memCount);
    body.appendChild(memRow);

    fetch(`/api/memory?profileId=${encodeURIComponent(this.game.profileId || '')}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || this.currentPanel !== 'settings') return;
        memoryLine.textContent = 'NPC 会记住你做过的事、说过的话与彼此的承诺。';
        memCount.textContent = `已记住 ${data.remembered || 0} 位 · ${data.facts || 0} 条`;
      })
      .catch(() => {
        if (this.currentPanel !== 'settings') return;
        memoryLine.textContent = '记忆服务未连接。';
      });

    if (state) {
      row('灵识唤醒次数', '只有你主动交谈时才会消耗模型调用', this.node('b', '', `${state.aiCalls || 0} 次`));
    }

    body.appendChild(this.node('div', 'section-title', '数据'));
    const actions = this.node('div', 'setting-actions');

    const savesBtn = this.node('button', 'primary-btn', '存档管理');
    savesBtn.type = 'button';
    savesBtn.addEventListener('click', () => {
      this.game.audio?.click();
      this.openPanel('saves');
    });
    actions.appendChild(savesBtn);

    const resetMemory = this.node('button', 'ghost-btn', '清除灵识记忆');
    resetMemory.type = 'button';
    resetMemory.addEventListener('click', () => {
      this.confirm('清除所有 NPC 对你的灵识记忆？\n\n记忆一旦抹去，故人将不再记得你。', () => {
        fetch('/api/memory/reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId: this.game.profileId }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.ok) this.toast(`已清除 ${data.cleared || 0} 位 NPC 的记忆`, 'ai');
            else this.toast('清除失败。', 'error');
          })
          .catch(() => this.toast('记忆服务未连接。', 'error'));
      });
    });
    actions.appendChild(resetMemory);

    if (state) {
      const title = this.node('button', 'ghost-btn', '回到标题');
      title.type = 'button';
      title.addEventListener('click', () => {
        this.confirm('回到标题？当前进度会自动保存。', () => {
          this.game.save();
          location.reload();
        });
      });
      actions.appendChild(title);

      const restart = this.node('button', 'ghost-btn', '新的轮回');
      restart.type = 'button';
      restart.addEventListener('click', () => {
        this.confirm('开始新的轮回？\n\n当前自动存档与修为将清空，且无法恢复；NPC 的灵识记忆会保留。\n如需保留进度，请先在「存档」面板保存到手动存档槽。', () => {
          this.game.resetSave();
          location.reload();
        });
      });
      actions.appendChild(restart);
    }

    body.appendChild(actions);
    body.appendChild(
      this.node(
        'p',
        'mem-empty',
        '成本提示：打招呼每个游戏日只调用一次；每句对话一次；一段交谈结束后才可能额外调用一次记忆总结。',
      ),
    );
  }

  // ---------------- 手动存档 ----------------
  renderSaves(body) {
    const state = this.game.state;
    body.appendChild(
      this.node(
        'p',
        'mem-empty',
        '手动存档与自动存档相互独立，最多 5 份。自动存档随进度自动覆盖；手动存档只在你点击保存时更新，重启轮回前建议先存一份。',
      ),
    );
    const fmt = (ts) =>
      ts
        ? new Date(ts).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        : '';
    for (let i = 1; i <= 5; i++) {
      const info = this.game.slotInfo(i);
      const wrap = this.node('div', 'setting-row');
      const text = this.node('div');
      text.appendChild(this.node('div', 'set-label', `存档 ${i}`));
      if (info) {
        const meta = [
          info.playerName || '林砚',
          REALMS[info.realm]?.name || `境界${info.realm}`,
          MAP_LABELS[info.scene] || info.scene,
          DIFFICULTIES[info.difficulty]?.name || '中等',
          fmt(info.savedAt),
          info.gameCleared ? '已通关' : '',
        ].filter(Boolean).join(' · ');
        text.appendChild(this.node('div', 'set-desc', meta));
      } else {
        text.appendChild(this.node('div', 'set-desc', '空'));
      }
      const actions = this.node('div', 'setting-actions');
      const saveBtn = this.node('button', 'primary-btn', info ? '覆盖保存' : '保存');
      saveBtn.type = 'button';
      saveBtn.disabled = !state;
      saveBtn.addEventListener('click', () => {
        const write = () => {
          const result = this.game.saveToSlot(i);
          if (result) {
            this.toast(`已保存到存档 ${i}`, 'quest');
            this.refreshPanel();
          } else this.toast('保存失败。', 'error');
        };
        if (info) this.confirm(`存档 ${i} 已有进度（${info.playerName || '林砚'}），覆盖保存？`, write);
        else write();
      });
      const loadBtn = this.node('button', 'ghost-btn', '载入');
      loadBtn.type = 'button';
      loadBtn.disabled = !info;
      loadBtn.addEventListener('click', () => {
        this.confirm(`载入存档 ${i}？\n\n当前自动存档中的进度将被替换。`, () => {
          const ok = this.game.loadSlot(i);
          if (ok) {
            this.closePanel();
            this.toast(`已载入存档 ${i}`, 'quest');
          } else this.toast('载入失败。', 'error');
        });
      });
      const delBtn = this.node('button', 'ghost-btn', '删除');
      delBtn.type = 'button';
      delBtn.disabled = !info;
      delBtn.addEventListener('click', () => {
        this.confirm(`删除存档 ${i}？此操作无法恢复。`, () => {
          this.game.deleteSlot(i);
          this.toast(`存档 ${i} 已删除`, 'quest');
          this.refreshPanel();
        });
      });
      actions.append(saveBtn, loadBtn, delBtn);
      wrap.append(text, actions);
      body.appendChild(wrap);
    }
  }

  // ---------------- 帮助 ----------------
  renderHelp(body) {
    const list = this.node('ul', 'help-list');
    const items = [
      '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / 方向键：移动',
      '<kbd>E</kbd> / 空格：交谈、采集、开箱、查看',
      '<kbd>J</kbd>：自由战斗模式下挥剑（设置中可切换战斗模式）',
      '<kbd>T</kbd>：开关自动普攻；回合制与自由战斗均生效',
      '<kbd>I</kbd> 行囊 · <kbd>Q</kbd> 任务 · <kbd>C</kbd> 角色 · <kbd>H</kbd> 帮助',
      '<kbd>Esc</kbd>：关闭当前界面 / 打开设置',
      '在蒲团上打坐可恢复气血灵力并增长修为；修为满后会自动破境，无需手动操作。',
      '战斗敌我双方各最多三人。角色面板可开关主动技能，最多装配六个；被动技能自动生效。',
      '按 T 或点击顶部「自」可开关自动普攻；它只代替普通攻击，不会自动移动、释放技能或使用丹药。',
      '兵器、炼丹、阵法是三门技艺：先向匠师讨教获得功法要诀，再拜师学习；未拜师也可委托匠师打造（费用更高）。',
      '黄昏与夜晚，可找青云村的行脚货郎王二起拍卖会，竞拍珍宝。',
      '竹妖怕金铁之声；打不过时可以先退回青云村。',
      '只有部分 NPC 拥有灵识。他们记得你，但只有你主动交谈时才会被唤醒。',
      '灵识记忆保存在服务端，新开轮回也不会丢失；可在设置中清除。',
    ];
    for (const html of items) {
      const li = document.createElement('li');
      li.innerHTML = html;
      list.appendChild(li);
    }
    body.appendChild(list);
    body.appendChild(
      this.node(
        'p',
        'mem-empty',
        '主线剧情不依赖灵识，即使没有配置 API Key 也可以完整通关。',
      ),
    );
  }

  // ---------------- 见闻 / 结局 ----------------
  showNote(title, text) {
    // 托管时不弹会暂停游戏的见闻面板，只留一条轻提示
    if (this.game.state?.autoPlay) {
      const brief = String(text || '').split('\n').filter((line) => line.trim())[0] || title || '见闻';
      this.toast(brief, 'quest');
      return;
    }
    this.noteData = { title: title || '见闻', text: text || '' };
    this.openPanel('note');
    if (this.currentPanel === 'note') this.el.panelTitle.textContent = this.noteData.title;
  }

  renderNote(body) {
    const data = this.noteData || { title: '见闻', text: '' };
    this.el.panelTitle.textContent = data.title;
    const lines = String(data.text).split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;
      body.appendChild(this.node('p', '', line));
    }
  }

  showEnding(game = this.game) {
    this.endingData = {
      name: game.state?.playerName || '林砚',
      realm: game.realmName,
      day: game.state?.day || 1,
      playTime: game.state?.playTime || 0,
      lingshi: game.state?.lingshi || 0,
      aiCalls: game.state?.aiCalls || 0,
    };
    this.openPanel('ending');
    if (this.currentPanel === 'ending') this.el.panelTitle.textContent = PANEL_TITLES.ending;
  }

  renderEnding(body) {
    const data = this.endingData || {};
    this.el.panelTitle.textContent = PANEL_TITLES.ending;
    body.appendChild(
      this.node(
        'p',
        '',
        '剑冢的剑鸣停了。三百年的执念散作漫天微光，落在你肩头，像一场迟来的雪。',
      ),
    );
    body.appendChild(
      this.node(
        'p',
        '',
        '你走出古洞时，天正破晓。青云村的炊烟、竹溪谷的露水、山门前的石阶，都还是旧时模样。只是你握剑的手，比来时稳了些。',
      ),
    );
    body.appendChild(
      this.node(
        'p',
        '',
        '仙路未尽。你还可以继续游历，也可以从头再来。那些记得你的人，会把这一程留在灵识深处。',
      ),
    );

    const stats = this.node('div', 'stat-grid');
    const stat = (label, value) => {
      const row = this.node('div', 'stat');
      row.appendChild(this.node('span', '', label));
      row.appendChild(this.node('b', '', value));
      stats.appendChild(row);
    };
    stat('道号', data.name || '林砚');
    stat('境界', data.realm || '炼气一重');
    stat('历时', `第 ${data.day || 1} 日`);
    stat('游历', formatDuration(data.playTime));
    stat('灵石', `${data.lingshi || 0}`);
    stat('灵识交谈', `${data.aiCalls || 0} 次`);
    body.appendChild(stats);

    const actions = this.node('div', 'setting-actions');
    const again = this.node('button', 'primary-btn', '继续游历');
    again.type = 'button';
    again.addEventListener('click', () => this.closePanel());
    actions.appendChild(again);

    const restart = this.node('button', 'ghost-btn', '新的轮回');
    restart.type = 'button';
    restart.addEventListener('click', () => {
      this.confirm('开始新的轮回？\n\n当前自动存档与修为将清空，且无法恢复；NPC 的灵识记忆会保留。\n如需保留进度，请先在「存档」面板保存到手动存档槽。', () => {
        this.game.resetSave();
        location.reload();
      });
    });
    actions.appendChild(restart);
    body.appendChild(actions);
  }

  showGameCleared(game = this.game) {
    this.endingData = {
      name: game.state?.playerName || '林砚',
      realm: game.realmName,
      day: game.state?.day || 1,
      playTime: game.state?.playTime || 0,
    };
    this.el.panelClose.style.display = 'none';
    this.openPanel('gamecleared');
  }

  renderGameCleared(body) {
    this.el.panelTitle.textContent = PANEL_TITLES.gamecleared;
    body.appendChild(this.node('h2', 'ending-title', '恭喜你已通关'));
    body.appendChild(this.node('p', 'ending-subtitle', '万灯归尘，九州长明'));
    body.appendChild(this.node('p', '', '寂灯已碎，帝陵开门，人族、妖族与魔修共同写下山海共约。你没有坐上帝位，却让天下从此不再需要一位大帝。'));
    body.appendChild(this.node('p', '', '那些曾被抹去名字的人重新回到史书，那些普通的花灯也终于不必再向谁借光。你的旅途到此结束，故事留在每一个点亮灯火的人手中。'));

    const data = this.endingData || {};
    const stats = this.node('div', 'stat-grid');
    const stat = (label, value) => {
      const row = this.node('div', 'stat');
      row.appendChild(this.node('span', '', label));
      row.appendChild(this.node('b', '', value));
      stats.appendChild(row);
    };
    stat('道号', data.name || '林砚');
    stat('境界', data.realm || '大帝九重');
    stat('历时', `第 ${data.day || 1} 日`);
    stat('游历', formatDuration(data.playTime));
    body.appendChild(stats);

    const actions = this.node('div', 'setting-actions');
    const restart = this.node('button', 'primary-btn', '开始新的轮回');
    restart.type = 'button';
    restart.addEventListener('click', () => {
      this.confirm('开始新的轮回？\n\n当前通关存档与修为将清空，且无法恢复；NPC 的灵识记忆会保留。\n如需保留这份通关进度，请先在「存档」面板保存到手动存档槽。', () => {
        this.game.resetSave();
        location.reload();
      });
    });
    actions.appendChild(restart);
    body.appendChild(actions);
    body.appendChild(this.node('p', 'mem-empty', '通关状态已保存。刷新页面后仍会显示本画面，游戏不会继续推进。'));
  }

  // ---------------- 确认框 ----------------
  confirm(text, onYes, onNo) {
    // 托管时直接执行确认回调，避免暂停卡住自动流程
    if (this.game.state?.autoPlay) {
      if (typeof onYes === 'function') {
        try {
          onYes();
        } catch (error) {
          console.error('[ui] 托管确认失败', error);
        }
      }
      return;
    }
    if (this.confirmVisible) this.resolveConfirm(false);
    this.confirmYes = onYes || null;
    this.confirmNo = onNo || null;
    this.el.confirmText.textContent = text || '';
    this.el.confirmLayer.classList.remove('hidden');
    this.confirmVisible = true;
    if (this.game.running) this.game.pause('confirm');
    this.game.audio?.click();
  }

  resolveConfirm(ok) {
    if (!this.confirmVisible) return;
    this.confirmVisible = false;
    this.el.confirmLayer.classList.add('hidden');
    if (this.game.running) this.game.resume('confirm');
    const callback = ok ? this.confirmYes : this.confirmNo;
    this.confirmYes = null;
    this.confirmNo = null;
    this.game.audio?.click();
    if (typeof callback === 'function') {
      try {
        callback();
      } catch (error) {
        console.error('[ui] 确认操作失败', error);
      }
    }
  }

  // ---------------- 移动端 ----------------
  tickMobileVisibility() {
    const show =
      this.game.running &&
      !this.game.dialogue?.isOpen &&
      !this.game.combat?.isOpen &&
      !this.panelOpen &&
      !this.confirmVisible &&
      !this.game.transitioning;
    this.el.mobile.classList.toggle('hidden', !show);
    // 电脑端（非触屏且窗口足够宽）只显示 J/E 两键，隐藏方向键
    document.body.classList.toggle(
      'desktop-hud',
      Boolean(show) && !this.touch && window.innerWidth >= 820,
    );
  }

  // ---------------- 标题 ----------------
  setTitleStatus(config = {}) {
    const status = this.el.titleAi;
    status.innerHTML = '';
    const label = document.createElement('span');
    label.textContent = config.aiEnabled ? '灵识已连接 · ' : '灵识未启 · ';
    const value = document.createElement('b');
    value.textContent = config.aiEnabled
      ? `${config.provider || 'DeepSeek'} ${config.model || ''}`
      : '离线模式';
    status.append(label, value);
    if (!config.aiEnabled) {
      const hint = document.createElement('span');
      hint.textContent = '（在 .env 填入 DEEPSEEK_API_KEY 后重启）';
      status.appendChild(hint);
    }
  }

  startTitleAnimation() {
    const canvas = this.el.titleCanvas;
    if (!canvas || this.titleRaf) return;
    const ctx = canvas.getContext('2d');
    canvas.width = 384;
    canvas.height = 216;
    ctx.imageSmoothingEnabled = false;

    const petals = Array.from({ length: 26 }, (_, index) => ({
      x: (index * 71) % 384,
      y: (index * 43) % 216,
      speed: 4 + ((index * 13) % 9),
      phase: index * 0.7,
      size: index % 4 === 0 ? 2 : 1,
    }));

    const mountain = (offset, base, height, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-20, 216);
      for (let x = -20; x <= 404; x += 8) {
        const y =
          base -
          Math.abs(Math.sin((x + offset) * 0.018)) * height -
          Math.sin((x + offset) * 0.047) * height * 0.22;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(404, 216);
      ctx.closePath();
      ctx.fill();
    };

    const draw = (now) => {
      const t = now / 1000;
      const sky = ctx.createLinearGradient(0, 0, 0, 216);
      sky.addColorStop(0, '#0a1020');
      sky.addColorStop(0.55, '#16202f');
      sky.addColorStop(1, '#090b10');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 384, 216);

      for (let i = 0; i < 34; i += 1) {
        const x = (i * 97 + 13) % 384;
        const y = (i * 53 + 17) % 140;
        const alpha = 0.18 + Math.abs(Math.sin(t * 0.7 + i)) * 0.45;
        ctx.fillStyle = `rgba(220,230,240,${alpha})`;
        ctx.fillRect(x, y, 1, 1);
      }

      const moonX = 292;
      const moonY = 52;
      const glow = ctx.createRadialGradient(moonX, moonY, 2, moonX, moonY, 48);
      glow.addColorStop(0, 'rgba(240,232,200,0.45)');
      glow.addColorStop(0.35, 'rgba(220,210,180,0.14)');
      glow.addColorStop(1, 'rgba(220,210,180,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(moonX - 50, moonY - 50, 100, 100);
      ctx.fillStyle = '#efe6c8';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,170,150,0.18)';
      ctx.beginPath();
      ctx.arc(moonX - 4, moonY - 3, 4, 0, Math.PI * 2);
      ctx.arc(moonX + 5, moonY + 5, 3, 0, Math.PI * 2);
      ctx.fill();

      mountain(0, 168, 62, '#111a28');
      mountain(120, 186, 44, '#0c1420');
      mountain(240, 204, 30, '#080d14');

      ctx.fillStyle = '#05070a';
      ctx.fillRect(0, 196, 384, 20);

      // 松影
      const pine = (x, h) => {
        ctx.fillStyle = '#060a0f';
        ctx.fillRect(x - 1, 216 - h, 2, h);
        for (let i = 0; i < 4; i += 1) {
          const y = 216 - h + i * (h / 5);
          const w = (h - i * 5) * 0.28;
          ctx.beginPath();
          ctx.moveTo(x, y - 4);
          ctx.lineTo(x - w, y + 6);
          ctx.lineTo(x + w, y + 6);
          ctx.closePath();
          ctx.fill();
        }
      };
      pine(36, 58);
      pine(66, 40);
      pine(344, 46);

      // 远剑
      ctx.save();
      ctx.translate(246, 150);
      ctx.rotate(-0.12);
      ctx.fillStyle = 'rgba(200,220,235,0.22)';
      ctx.fillRect(-1, -34, 2, 64);
      ctx.fillStyle = 'rgba(201,168,106,0.35)';
      ctx.fillRect(-5, 28, 10, 2);
      ctx.restore();

      for (const petal of petals) {
        petal.y += petal.speed * 0.016;
        petal.x += Math.sin(t * 0.8 + petal.phase) * 0.12;
        if (petal.y > 220) {
          petal.y = -4;
          petal.x = (petal.x + 97) % 384;
        }
        ctx.fillStyle = petal.size === 2 ? 'rgba(232,168,106,0.5)' : 'rgba(216,160,176,0.38)';
        ctx.fillRect(Math.round(petal.x), Math.round(petal.y), petal.size, 1);
      }

      this.titleRaf = requestAnimationFrame(draw);
    };
    this.titleRaf = requestAnimationFrame(draw);
  }

  stopTitleAnimation() {
    if (this.titleRaf) cancelAnimationFrame(this.titleRaf);
    this.titleRaf = 0;
  }
}
