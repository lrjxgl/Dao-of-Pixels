import { NPCS, REALMS } from './data.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// 金丹九重之后的六个大境界门槛，以及大帝一重，均在渡劫成功后返回宗门庆贺。
export const REALM_CEREMONY_TARGETS = Object.freeze([27, 36, 45, 54, 63, 72, 81]);

// 每场庆典的主持（动画结束后接续正式对话）的 NPC。
export const REALM_CEREMONY_HOSTS = Object.freeze({
  27: 'shen_mo',
  36: 'xuanji_laoren',
  45: 'yun_wanqing',
  54: 'xuan_yang',
  63: 'xuan_yang',
  72: 'xuan_yang',
  81: 'xuan_yang',
});

// 大境界庆典分镜：player 为主角，enter 表示嘉宾入场，all 表示全体道贺。
const CEREMONY_SCRIPTS = {
  27: {
    title: '元婴初成',
    lines: [
      { speaker: 'player', action: 'cheer', text: '元婴……我终于突破元婴了！' },
      { speaker: 'player', text: '气海化婴，灵力生生不息。这数年的磨砺，今日总算跨过了这道坎。' },
      { speaker: 'narrator', action: 'enter', text: '喜色沿山道传开，师兄弟们从演武场与各处赶来，将广场围在中央。' },
      { speaker: 'shen_mo', action: 'cheer', text: '好！连天劫都被你扛下来了。这一声元婴，当真给咱们剑宗长脸！' },
      { speaker: 'lin_wanqiu', action: 'cheer', text: '先别急着提剑。元婴初成，经脉仍需温养，气息稳下来才算真正破关。' },
      { speaker: 'zhao_li', action: 'cheer', text: '恭喜师弟突破元婴！往后演武场里，可没人敢随便找你喂招了。' },
      { speaker: 'qian_qi', action: 'cheer', text: '何止不敢，往后还得改口叫一声师叔……哎，沈师兄，别敲我脑袋！' },
      { speaker: 'all', action: 'cheer', text: '恭喜师兄（师弟）元婴大成！我等共贺！' },
    ],
  },
  36: {
    title: '化神通玄',
    lines: [
      { speaker: 'player', action: 'cheer', text: '神识离体，天地如在眼前。化神之境，终于成了。' },
      { speaker: 'narrator', action: 'enter', text: '数道长虹自外门诸峰掠来，长老与师兄弟落在广场之前。' },
      { speaker: 'xuanji_laoren', action: 'cheer', text: '元婴化神，神识出游，法力通玄。我太虚剑宗，又多了一位中流砥柱。' },
      { speaker: 'dabi_elder', action: 'cheer', text: '宗门兴衰，不在一人一剑。往后外门弟子的修行与历练，也要多劳你费心了。' },
      { speaker: 'all', action: 'cheer', text: '恭贺道友化神大成！' },
    ],
  },
  45: {
    title: '炼虚合道',
    lines: [
      { speaker: 'player', action: 'cheer', text: '炼虚合道，举手投足皆能引动天地灵气。这一步，终于踏过来了。' },
      { speaker: 'narrator', action: 'enter', text: '内门长老们踏云而来，剑意冲霄；云晚晴也随众人一同到场。' },
      { speaker: 'xuanji_laoren', action: 'cheer', text: '你的剑意已能与天地相合。从今日起，便是我宗内门长老。' },
      { speaker: 'yun_wanqing', action: 'cheer', text: '恭喜。恰有一事，或许正需要一位能正面压住妖王的剑修同行。' },
      { speaker: 'all', action: 'cheer', text: '恭贺长老炼虚大成！' },
    ],
  },
  54: {
    title: '合体归元',
    lines: [
      { speaker: 'player', action: 'cheer', text: '元神与肉身合一，道域自成。合体之境，我终于也迈进来了！' },
      { speaker: 'narrator', action: 'enter', text: '钟声越过群峰，内门弟子与诸峰长老齐聚演武场，剑光如云。' },
      { speaker: 'xuan_yang', action: 'cheer', text: '合体归元，道心不移。自今日起，你任太虚剑宗执法长老，掌宗门刑律与护山剑阵。' },
      { speaker: 'shen_mo', action: 'cheer', text: '以后弟子们练剑，怕是更不敢偷懒了。不过有你执法，我们这些老家伙也能安心闭关。' },
      { speaker: 'all', action: 'cheer', text: '恭贺执法长老合体大成！太虚长青，剑意长存！' },
    ],
  },
  63: {
    title: '大乘证道',
    lines: [
      { speaker: 'player', action: 'cheer', text: '大道归一，法力如渊。大乘之境，果然又是另一重天地。' },
      { speaker: 'narrator', action: 'enter', text: '山门外群峰共振，长老们分列两侧；玄阳真人捧着宗门长老令，亲自走来。' },
      { speaker: 'xuan_yang', action: 'cheer', text: '你历劫而行，数度救宗门于危难。自今日起，升任大长老，与我共掌太虚诸峰。' },
      { speaker: 'xuanji_laoren', action: 'cheer', text: '境界越高，越要记得为何拔剑。宗门的长老令不是尊荣，是替后来者撑起一片天。' },
      { speaker: 'all', action: 'cheer', text: '恭贺大长老大乘证道！愿我太虚道统，薪火不绝！' },
    ],
  },
  72: {
    title: '准帝临世',
    lines: [
      { speaker: 'player', action: 'cheer', text: '帝道法则已在身前显形。准帝之境，只差最后一步，便能去叩那扇帝门。' },
      { speaker: 'narrator', action: 'enter', text: '天地威压缓缓散开，整座太虚山响起剑鸣。宗主与诸位长老躬身相迎，连隐世的前辈也现身云端。' },
      { speaker: 'xuan_yang', action: 'cheer', text: '自今日起，你便是我宗太上长老。太虚的山门、道统与后世弟子，还请你继续照看。' },
      { speaker: 'xuanji_laoren', action: 'cheer', text: '准帝之力可镇一世，却未必能护人心。帝路将启，愿你此行仍守心中那一点清明。' },
      { speaker: 'all', action: 'cheer', text: '恭贺太上长老登临准帝！我宗之幸，东域之幸！' },
    ],
  },
  81: {
    title: '大帝登位',
    lines: [
      { speaker: 'player', action: 'cheer', text: '帝道已成，万法俯首。我终于走到了这一步——可这条路上的每一个人，我都不会忘记。' },
      { speaker: 'narrator', action: 'enter', text: '九州剑气朝太虚而来，山门内外尽是光华。宗主率全宗弟子俯身行礼，旧日师兄弟皆已热泪盈眶。' },
      { speaker: 'xuan_yang', action: 'cheer', text: '太虚剑宗第十七代弟子，以剑证道，登临大帝。自今日起，你便是我宗老祖，亦是太虚永远的道碑。' },
      { speaker: 'shen_mo', action: 'cheer', text: '好小子……当年演武场上连我三剑都接不稳，如今竟真成了大帝。来，这一碗酒，师兄敬你！' },
      { speaker: 'lin_wanqiu', action: 'cheer', text: '帝君又如何？在我们眼里，你仍是那个会带着伤回来、笑着说没事的师弟。' },
      { speaker: 'all', action: 'cheer', text: '恭贺老祖大帝登位！愿太虚剑意永续，愿九州山河长宁！' },
    ],
  },
};

/**
 * 在现有地图上播放大境界庆贺分镜。
 * 时间轴使用独立 RAF：游戏因过场暂停后，NPC 仍能入场、跳跃和切换字幕。
 */
export function playRealmCeremony(game, targetRealm, guests = [], onComplete = null) {
  const script = CEREMONY_SCRIPTS[targetRealm];
  if (!game?.state || !script || typeof document === 'undefined') {
    onComplete?.();
    return null;
  }

  const stage = document.getElementById('stage') || document.body;
  stage.classList.add('realm-cinema-active');
  const root = document.createElement('div');
  root.className = 'realm-cinema';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', `${REALMS[targetRealm]?.name || '境界突破'}庆贺剧情`);
  root.innerHTML = `
    <div class="rc-shade"></div>
    <div class="rc-letterbox rc-top"></div>
    <div class="rc-letterbox rc-bottom"></div>
    <div class="rc-chapter"></div>
    <div class="rc-location">太虚山门 · 演武场</div>
    <button type="button" class="rc-skip">跳过剧情</button>
    <div class="rc-dialogue">
      <div class="rc-speaker"></div>
      <div class="rc-text"></div>
      <div class="rc-next">点击继续 · 空格 / Enter</div>
    </div>
  `;
  stage.appendChild(root);

  const chapterEl = root.querySelector('.rc-chapter');
  const speakerEl = root.querySelector('.rc-speaker');
  const textEl = root.querySelector('.rc-text');
  chapterEl.textContent = script.title;

  const player = game.player;
  const actors = new Map(guests.map((npc) => [npc.def?.id, npc]));
  const allActors = [player, ...guests];
  let stepIndex = -1;
  let rafId = 0;
  let autoAt = 0;
  let finished = false;
  let destroyed = false;

  const now = () => performance.now();

  function clearSpeaking() {
    for (const actor of allActors) {
      actor.ceremonySpeaking = false;
      actor.ceremonyCheerUntil = 0;
      actor.ceremonyJump = 0;
    }
  }

  function finalizeEntrance() {
    for (const npc of guests) {
      npc.arriveStart = 0;
      npc.arriveT = 1;
      npc.ceremonyHidden = false;
      npc.moving = false;
      npc.px = npc.targetPx;
      npc.py = npc.targetPy;
      npc.dir = 'down';
    }
  }

  function startEntrance(time) {
    guests.forEach((npc, index) => {
      npc.ceremonyHidden = true;
      npc.arriveT = 0;
      npc.arriveStart = time + 180 + index * 150;
      npc.arriveDuration = 1050;
      npc.moving = true;
    });
  }

  function enterStep(index) {
    stepIndex = index;
    const step = script.lines[index];
    if (!step) {
      finish();
      return;
    }
    const time = now();
    clearSpeaking();
    player.ceremonySpeaking = step.speaker === 'player';

    if (step.speaker === 'narrator') {
      speakerEl.textContent = '旁白';
    } else if (step.speaker === 'player') {
      speakerEl.textContent = game.state.playerName || '林砚';
    } else if (step.speaker === 'all') {
      speakerEl.textContent = '宗门众人';
      for (const npc of guests) {
        npc.ceremonyCheerUntil = time + 800;
        npc.ceremonyCheerDuration = 800;
      }
    } else {
      const npc = actors.get(step.speaker);
      speakerEl.textContent = NPCS[step.speaker]?.name || npc?.def?.name || '同门';
      if (npc) {
        npc.ceremonyHidden = false;
        npc.ceremonySpeaking = true;
        npc.ceremonyCheerUntil = time + 700;
        npc.ceremonyCheerDuration = 700;
        const dx = player.px - npc.px;
        const dy = player.py - npc.py;
        npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }
    }

    if (step.speaker === 'player' || step.action === 'cheer') {
      player.ceremonyCheerUntil = time + 900;
      player.ceremonyCheerDuration = 900;
    }
    if (step.action === 'enter') {
      chapterEl.classList.add('fading');
      startEntrance(time);
    }

    textEl.textContent = step.text;
    textEl.classList.remove('show');
    void textEl.offsetWidth;
    textEl.classList.add('show');
    game.audio?.page?.();

    const readingMs = Math.max(1400, Math.min(3000, 800 + step.text.length * 42));
    const entranceEnd = step.action === 'enter'
      ? Math.max(...guests.map((npc) => (npc.arriveStart || time) + (npc.arriveDuration || 1050)))
      : time;
    autoAt = Math.max(time + readingMs, entranceEnd + 350);
  }

  function updateEntrance(time) {
    for (const npc of guests) {
      if (!npc.arriveStart) continue;
      if (time < npc.arriveStart) {
        npc.ceremonyHidden = true;
        continue;
      }
      npc.ceremonyHidden = false;
      const duration = npc.arriveDuration || 1050;
      const progress = clamp((time - npc.arriveStart) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      npc.arriveT = progress;
      npc.px = npc.startPx + (npc.targetPx - npc.startPx) * eased;
      npc.py = npc.startPy + (npc.targetPy - npc.startPy) * eased;
      npc.moving = progress < 1;
      if (progress < 1) {
        const dx = npc.targetPx - npc.px;
        const dy = npc.targetPy - npc.py;
        npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      } else {
        npc.px = npc.targetPx;
        npc.py = npc.targetPy;
        npc.arriveStart = 0;
        npc.moving = false;
        npc.dir = 'down';
      }
    }
  }

  function updateCheer(actor, time) {
    const until = actor.ceremonyCheerUntil || 0;
    if (time >= until) {
      actor.ceremonyJump = 0;
      return;
    }
    const duration = actor.ceremonyCheerDuration || 700;
    const progress = 1 - (until - time) / duration;
    actor.ceremonyJump = -Math.abs(Math.sin(progress * Math.PI * 2)) * 4;
  }

  function tick(time) {
    if (finished || destroyed) return;
    updateEntrance(time);
    for (const actor of allActors) updateCheer(actor, time);
    if (game.state.autoPlay && time >= autoAt) {
      next();
    }
    if (!finished && !destroyed) rafId = requestAnimationFrame(tick);
  }

  function finish() {
    if (finished || destroyed) return;
    finalizeEntrance();
    clearSpeaking();
    player.ceremonyJump = 0;
    for (const npc of guests) npc.ceremonyJump = 0;
    finished = true;
    cancelAnimationFrame(rafId);
    root.remove();
    stage.classList.remove('realm-cinema-active');
    onComplete?.();
  }

  function next() {
    if (finished || destroyed) return;
    if (script.lines[stepIndex]?.action === 'enter') finalizeEntrance();
    if (stepIndex >= script.lines.length - 1) {
      finish();
      return;
    }
    enterStep(stepIndex + 1);
  }

  function destroy() {
    if (finished || destroyed) return;
    destroyed = true;
    cancelAnimationFrame(rafId);
    root.remove();
    stage.classList.remove('realm-cinema-active');
    clearSpeaking();
    player.ceremonyJump = 0;
    for (const npc of guests) {
      npc.ceremonyJump = 0;
      npc.ceremonyHidden = false;
    }
  }

  root.addEventListener('click', () => next());
  root.querySelector('.rc-skip').addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });

  for (const npc of guests) npc.ceremonyHidden = true;
  enterStep(0);
  rafId = requestAnimationFrame(tick);

  return { next, skip: finish, destroy };
}
