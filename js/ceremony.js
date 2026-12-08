// 道侣结缘庆典：结缘时播放的双人脚本动画。
// 每位道侣有专属的台词与视觉效果（花瓣／剑虹／丹火／狐焰／凤羽）。
import { COMPANIONS } from './data.js';
import { getCharacterSprite } from './sprites.js';

const BOND_SCRIPTS = {
  su_qingyue: {
    accent: 'petal',
    lines: [
      '竹溪的水汽漫上来，她把晒好的药草收进竹篓，抬头看你。',
      '「等这一篓药草晒完，我就……就不走了。」',
      '她将一枚亲手缝的香囊系上你的腰间，药香清苦，像雨后的溪谷。',
      '一根红绳自两人腕间垂落，无声无息，结成同心之结。',
      '天地为证，草木为媒——苏清月与你结为道侣。',
    ],
    perk: '月露润泽 · 战斗中为你缓缓回血，疗伤之效更胜从前',
  },
  shen_mo: {
    accent: 'sword',
    lines: [
      '演武场的剑鸣停了。他收剑入鞘，笑意从眼底漫上来。',
      '「师弟这条命，从今往后，分你一半。」',
      '两柄剑并放在青石台上，剑鞘交叠，如两人并肩。',
      '剑气化虹，绕两人周身三匝，凝成并蒂莲形。',
      '剑心相印，肝胆相照——沈墨与你结为道侣。',
    ],
    perk: '剑意相合 · 你的攻击更添十二分锐气',
  },
  mu_yan: {
    accent: 'ember',
    lines: [
      '丹房炉火正旺。她把最后一炉丹药收进玉瓶，转身看你。',
      '「从今往后，你的丹，我来炼；你的路，我陪着走。」',
      '她点燃一炉合欢香，火光映红了两人的衣角。',
      '丹火腾起，凝成漫天流火，如星雨坠落。',
      '炉火为媒，星雨为证——慕言与你结为道侣。',
    ],
    perk: '丹火温养 · 你的灵力上限更涨十五分，丹火回灵加倍',
  },
  su_wanhe: {
    accent: 'foxfire',
    lines: [
      '月下的狼王谷安静下来。白尾狐妖收了歌声，九条白尾轻轻摇曳。',
      '「人类的心那么短，你却把我放进了里面。」',
      '她摘下一缕尾尖的白绒，编进你的发带。',
      '狐火自她指尖升起，绕着两人转了九圈，暖而不灼。',
      '月色为盟，狐火为誓——苏婉禾与你结为道侣。',
    ],
    perk: '狐火灼目 · 你的锋刃更易寻得破绽（会心提升）',
  },
  zhao_ning: {
    accent: 'phoenix',
    lines: [
      '宫墙的灯火落在她身后，她终于走出了那道门。',
      '「外面的江湖比宫里大，可我的江湖，从遇见你才开始。」',
      '她解下凤仪玉佩，与你各执一半。',
      '金羽自夜空垂落，绕两人盘旋，如凤临枝。',
      '宫墙为界，江湖为约——凌霜与你结为道侣。',
    ],
    perk: '金枝同辉 · 你的气血上限更添十二分',
  },
  huo_shanhe: {
    accent: 'spear',
    lines: [
      '皇城的校场收了兵器架，他把那杆旧枪扛上肩。',
      '「同袍一场，你的背后，从今往后归我守。」',
      '他把缠枪的红缨解下一段，系在你的手腕上。',
      '枪缨与红绳在风里缠成一股，再解不开。',
      '金枪为盟，同袍为誓——霍山河与你结为道侣。',
    ],
    perk: '铁壁同守 · 你的防御更添十五分',
  },
  cen_xiao: {
    accent: 'mist',
    lines: [
      '十万大山的雾散了一线，他从蛊巢边收起竹篓。',
      '「山里的毒物认人。它们不咬你，说明祖灵认了你。」',
      '他把一枚刻着山纹的骨哨挂上你的腰间。',
      '雾气自哨孔里升起，绕着两人久久不散。',
      '蛊雾为证，祖灵为媒——岑霄与你结为道侣。',
    ],
    perk: '蛊雾反哺 · 你伤敌之处，亦能自养',
  },
};

function spriteUrl(sprite, facing) {
  const canvas = getCharacterSprite(sprite, facing, 0);
  try {
    return canvas.toDataURL();
  } catch {
    return '';
  }
}

function spawnParticles(layer, accent) {
  const palettes = {
    petal: ['#f6b8c8', '#f8d0dc', '#f0a0b8'],
    sword: ['#9ad0f8', '#c8e4ff', '#7ab8f0'],
    ember: ['#f8a860', '#f8c890', '#f08050'],
    foxfire: ['#a8e8f0', '#e8f8ff', '#88d8e8'],
    phoenix: ['#f8d488', '#f8e8b0', '#f0b860'],
    spear: ['#f8e0a0', '#ffeec8', '#e8b860'],
    mist: ['#a8d8b0', '#d8f0dc', '#88c0a0'],
  };
  const colors = palettes[accent] || palettes.petal;
  const count = 26;
  for (let i = 0; i < count; i += 1) {
    const dot = document.createElement('span');
    dot.className = `bc-dot bc-dot--${accent}`;
    dot.style.left = `${4 + Math.random() * 92}%`;
    dot.style.setProperty('--bc-x', `${(Math.random() - 0.5) * 26}vmin`);
    dot.style.setProperty('--bc-delay', `${(Math.random() * 4).toFixed(2)}s`);
    dot.style.setProperty('--bc-dur', `${(3.6 + Math.random() * 3).toFixed(2)}s`);
    dot.style.setProperty('--bc-size', `${6 + Math.floor(Math.random() * 8)}px`);
    dot.style.setProperty('--bc-color', colors[i % colors.length]);
    dot.style.animationDelay = dot.style.getPropertyValue('--bc-delay');
    dot.style.animationDuration = dot.style.getPropertyValue('--bc-dur');
    layer.appendChild(dot);
  }
}

export function playBondCeremony(game, companionId, onDone) {
  const def = COMPANIONS[companionId];
  const script = BOND_SCRIPTS[companionId] || {
    accent: 'petal',
    lines: ['红绳相系，心意相通。', '天地为证——你们结为道侣。'],
    perk: '道侣同心，一路同行',
  };
  if (!def || !game?.state) {
    onDone?.();
    return null;
  }

  const root = document.createElement('div');
  root.className = `bond-ceremony bc--${script.accent}`;
  const playerName = game.state.playerName || '林砚';
  root.innerHTML = `
    <div class="bc-backdrop"></div>
    <div class="bc-lanterns"><i></i><i></i><i></i><i></i></div>
    <div class="bc-particles"></div>
    <div class="bc-stage">
      <div class="bc-figure bc-left"><img alt="${playerName}" /></div>
      <div class="bc-figure bc-right"><img alt="${def.name}" /></div>
      <div class="bc-knot"><span>♥</span></div>
      <div class="bc-ring"></div>
      <div class="bc-ground"><i></i><i></i></div>
    </div>
    <div class="bc-caption-wrap">
      <div class="bc-caption" id="bc-caption"></div>
      <div class="bc-title hidden">喜 结 道 侣</div>
      <div class="bc-perk hidden"></div>
      <button type="button" class="bc-continue hidden">携手同行</button>
    </div>
    <div class="bc-skip">点击任意处跳过</div>
  `;

  const stage = root.querySelector('.bc-stage');
  const leftImg = root.querySelector('.bc-left img');
  const rightImg = root.querySelector('.bc-right img');
  leftImg.src = spriteUrl('player', 'right');
  rightImg.src = spriteUrl(def.sprite, 'left');
  spawnParticles(root.querySelector('.bc-particles'), script.accent);

  const stageHost = document.getElementById('stage') || document.body;
  stageHost.appendChild(root);
  game.pause('ceremony');

  const finish = (completed) => {
    if (root.dataset.done === '1') return;
    root.dataset.done = '1';
    clearTimeouts();
    root.remove();
    game.resume('ceremony');
    if (completed) game.audio?.levelup?.();
    onDone?.(completed);
  };

  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const clearTimeouts = () => {
    while (timers.length) clearTimeout(timers.pop());
  };

  const caption = root.querySelector('#bc-caption');
  const title = root.querySelector('.bc-title');
  const perkEl = root.querySelector('.bc-perk');
  const continueBtn = root.querySelector('.bc-continue');
  perkEl.textContent = `${def.name} · ${script.perk}`;
  continueBtn.textContent = `与${def.name}携手同行`;

  const showLine = (index) => {
    caption.textContent = script.lines[index] || '';
    caption.classList.remove('show');
    void caption.offsetWidth;
    caption.classList.add('show');
  };

  const finale = () => {
    stage.classList.add('met');
    showLine(script.lines.length - 1);
    later(() => {
      title.classList.remove('hidden');
      perkEl.classList.remove('hidden');
      continueBtn.classList.remove('hidden');
      const chime = [523, 659, 784, 1047];
      chime.forEach((freq, index) => game.audio?.tone?.(freq, 0.5, 'triangle', 0.16, index * 0.16));
    }, 1400);
  };

  // 分镜：两人相向而行（0.4s 起步，2.4s 相遇），台词逐句浮现
  later(() => stage.classList.add('walking'), 400);
  script.lines.slice(0, -1).forEach((_, index) => {
    later(() => showLine(index), 600 + index * 2100);
  });
  later(finale, 600 + (script.lines.length - 1) * 2100);

  continueBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    finish(true);
  });
  root.addEventListener('click', () => finish(true));

  return { root, finish };
}
