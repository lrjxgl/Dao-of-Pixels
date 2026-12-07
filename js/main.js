import { Game } from './engine.js';
import { UI } from './ui.js';
import { Dialogue } from './dialogue.js';
import { Combat } from './combat.js';
import { AudioEngine } from './audio.js';
import { HEROES, HERO_SKILLS, DEFAULT_HERO } from './heroes.js';
import { drawPortrait } from './sprites.js';

const PROFILE_KEY = 'taixu.profile.v1';
const NAME_KEY = 'taixu.name.v1';
const DEFAULT_CONFIG = {
  aiEnabled: false,
  aiSwitch: true,
  model: 'deepseek-chat',
  provider: 'DeepSeek',
  summaryMinTurns: 2,
};

const byId = (id) => document.getElementById(id);

function makeProfileId() {
  try {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return `p_${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return `p_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`.slice(0, 32);
  }
}

function ensureProfileId() {
  let id = '';
  try {
    id = localStorage.getItem(PROFILE_KEY) || '';
  } catch {
    id = '';
  }
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) {
    id = makeProfileId();
    try {
      localStorage.setItem(PROFILE_KEY, id);
    } catch {
      // localStorage 不可用时仍使用内存中的档案
    }
  }
  return id;
}

function fitStage() {
  const stage = byId('stage');
  if (!stage) return;
  const width = Math.max(320, window.innerWidth);
  const height = Math.max(240, window.innerHeight);
  const scale = Math.min(width / 384, height / 216);
  stage.style.width = `${Math.max(320, Math.floor(384 * scale))}px`;
  stage.style.height = `${Math.max(180, Math.floor(216 * scale))}px`;
}

async function loadConfig() {
  try {
    const res = await fetch('/api/config', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { ...DEFAULT_CONFIG, ...data };
  } catch (error) {
    console.warn('[taixu] 无法读取服务端配置，使用离线模式。', error);
    return { ...DEFAULT_CONFIG };
  }
}

async function boot() {
  fitStage();
  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', () => setTimeout(fitStage, 120));

  const canvas = byId('game');
  const audio = new AudioEngine();
  const game = new Game(canvas, audio);
  const ui = new UI(game);
  const dialogue = new Dialogue(game);
  const combat = new Combat(game);
  game.attach(ui, dialogue, combat);

  game.profileId = ensureProfileId();
  const config = await loadConfig();
  game.setAiConfig(config);
  ui.setTitleStatus(config);
  ui.startTitleAnimation();

  const nameInput = byId('name-input');
  const continueBtn = byId('btn-continue');
  const newBtn = byId('btn-new');
  const settingsBtn = byId('btn-title-settings');
  const heroLayer = byId('hero-select');
  const heroList = byId('hero-list');
  const heroConfirm = byId('hero-confirm');
  const heroCancel = byId('hero-cancel');
  let chosenHero = DEFAULT_HERO;

  try {
    nameInput.value = localStorage.getItem(NAME_KEY) || '林砚';
  } catch {
    nameInput.value = '林砚';
  }

  if (game.hasSave()) {
    continueBtn.classList.remove('hidden');
  } else {
    continueBtn.classList.add('hidden');
  }

  const renderHeroCards = () => {
    if (!heroList) return;
    heroList.innerHTML = '';
    Object.values(HEROES).forEach((hero) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `hero-card${hero.id === chosenHero ? ' active' : ''}`;
      card.style.setProperty('--hero-color', hero.color);
      const portrait = document.createElement('canvas');
      portrait.className = 'hero-card-portrait';
      portrait.width = 96;
      portrait.height = 112;
      portrait.setAttribute('aria-label', `${hero.name}头像`);
      portrait.setAttribute('role', 'img');
      try {
        drawPortrait(portrait, hero.id);
      } catch {
        // 头像绘制失败不应阻塞选择英雄；保留空白画布和文字信息。
      }
      const body = document.createElement('div');
      body.className = 'hero-card-body';
      const head = document.createElement('div');
      head.className = 'hero-card-head';
      const heroName = document.createElement('span');
      heroName.className = 'hero-card-name';
      heroName.textContent = hero.name;
      const tag = document.createElement('span');
      tag.className = 'hero-card-tag';
      tag.textContent = `${hero.gender} · ${hero.title} · ${hero.weapon || '剑'} · ${hero.attackType === 'magic' ? '魔法' : '物理'}`;
      head.append(heroName, tag);
      const desc = document.createElement('p');
      desc.className = 'hero-card-desc';
      desc.textContent = hero.desc;
      const skills = document.createElement('div');
      skills.className = 'hero-card-skills';
      for (const entry of hero.skills) {
        const chip = document.createElement('span');
        chip.className = `hero-skill${entry.book ? ' advanced' : ''}`;
        chip.textContent = HERO_SKILLS[entry.id]?.name || entry.id;
        chip.title = entry.book ? '需传承功法解锁' : '随境界解锁';
        skills.appendChild(chip);
      }
      body.append(head, desc, skills);
      card.append(portrait, body);
      card.addEventListener('click', () => {
        chosenHero = hero.id;
        renderHeroCards();
      });
      heroList.appendChild(card);
    });
  };

  const launchGame = () => {
    const name = String(nameInput.value || '林砚').trim().slice(0, 8) || '林砚';
    nameInput.value = name;
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {
      // ignore
    }
    audio.ensure();
    game.keys.clear();
    game.startNew(name, chosenHero);
  };

  const openHeroSelect = () => {
    if (!heroLayer) {
      launchGame();
      return;
    }
    chosenHero = DEFAULT_HERO;
    renderHeroCards();
    heroLayer.classList.remove('hidden');
  };

  const startNew = () => {
    // 有存档时必须确认，避免误碰覆盖进度
    if (game.hasSave()) {
      ui.confirm(
        '检测到已有存档！\n\n开始新的轮回将清空当前自动存档，且无法恢复。\n如需保留进度，请先在「存档」面板保存到手动存档槽。\n\n确定要重新开始吗？',
        openHeroSelect,
      );
      return;
    }
    openHeroSelect();
  };

  const continueGame = () => {
    audio.ensure();
    game.keys.clear();
    game.continueGame();
  };

  newBtn?.addEventListener('click', startNew);
  heroConfirm?.addEventListener('click', () => {
    if (!chosenHero) return;
    heroLayer?.classList.add('hidden');
    launchGame();
  });
  heroCancel?.addEventListener('click', () => heroLayer?.classList.add('hidden'));
  continueBtn?.addEventListener('click', continueGame);
  settingsBtn?.addEventListener('click', () => {
    audio.ensure();
    ui.openPanel('settings');
  });
  nameInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      startNew();
    }
  });

  window.addEventListener('beforeunload', () => {
    if (game.state) game.save();
  });

  // 便于调试，也方便在控制台查看灵识记忆状态
  window.__TAIXU__ = { game, ui, dialogue, combat, audio, config };
}

boot().catch((error) => {
  console.error('[taixu] 启动失败', error);
  const status = byId('title-ai-status');
  if (status) status.textContent = `启动失败：${error.message || error}`;
});
