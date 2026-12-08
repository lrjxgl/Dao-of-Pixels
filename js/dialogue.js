import { ITEMS, NPCS, SKILLS, itemName } from './data.js';
import { storyFor, chipsFor } from './stories.js';
import { drawPortrait, drawMonsterPortrait } from './sprites.js';

const byId = (id) => document.getElementById(id);

const RELATION_LABELS = [
  [-100, -40, '仇视'],
  [-40, -10, '戒备'],
  [-10, 5, '陌生'],
  [5, 15, '眼熟'],
  [15, 30, '亲近'],
  [30, 55, '信任'],
  [55, 80, '知己'],
  [80, 101, '生死之交'],
];

function relationshipOf(value) {
  const n = Math.max(-100, Math.min(100, Number(value) || 0));
  for (const [min, max, label] of RELATION_LABELS) {
    if (n >= min && n < max) return label;
  }
  return '陌生';
}

function stripPartialDirectives(raw) {
  let text = String(raw || '').replace(/\[\[\s*(?:授业|赠礼)\s*[:：][^\]]*\]\]/g, '');
  const open = text.lastIndexOf('[[');
  if (open >= 0) text = text.slice(0, open);
  return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export class Dialogue {
  constructor(game) {
    this.game = game;
    this.open = false;
    this.current = null;
    this.aiMode = false;
    this.busy = false;
    this.aiTurns = 0;
    this.session = 0;
    this.abort = null;
    this.affinity = 0;
    this.meetings = 0;
    this.memoryData = null;

    this.el = {
      root: byId('dialogue'),
      portrait: byId('dlg-portrait'),
      name: byId('dlg-name'),
      title: byId('dlg-title'),
      affinity: byId('dlg-affinity'),
      meetings: byId('dlg-meetings'),
      aiBadge: byId('dlg-ai-badge'),
      memoryBtn: byId('dlg-memory-btn'),
      closeBtn: byId('dlg-close'),
      log: byId('dlg-log'),
      actions: byId('dlg-actions'),
      inputRow: byId('dlg-input-row'),
      input: byId('dlg-input'),
      send: byId('dlg-send'),
      hint: byId('dlg-hint'),
      memory: byId('dlg-memory'),
      memoryClose: byId('dlg-memory-close'),
      memoryContent: byId('dlg-memory-content'),
    };

    this.bind();
  }

  get isOpen() {
    return this.open;
  }

  bind() {
    this.el.closeBtn?.addEventListener('click', () => this.close());
    this.el.memoryBtn?.addEventListener('click', () => this.toggleMemory());
    this.el.memoryClose?.addEventListener('click', () => this.hideMemory());
    this.el.send?.addEventListener('click', () => this.sendMessage());
    this.el.input?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        this.sendMessage();
      }
    });
  }

  // ---------------- 打开 / 关闭 ----------------
  openNpc(npcDef) {
    if (!npcDef) return;
    this.session += 1;
    this.open = true;
    this.busy = false;
    this.aiMode = false;
    this.aiTurns = 0;
    this.affinity = 0;
    this.meetings = 0;
    this.memoryData = null;
    this.current = npcDef;

    this.clearLog();
    this.clearActions();
    this.hideMemory();
    this.setInputVisible(false);
    this.setNpcHeader(npcDef);
    this.refreshAffinityBadge();

    this.el.root.classList.remove('hidden');
    this.game.pause('dialogue');
    this.game.audio?.page();
    this.game.bumpNpcMeets(npcDef.id);

    const script = storyFor(this.game, npcDef);
    if (script) {
      this.playScript(script);
    } else if (npcDef.ai) {
      this.openAI({ greeting: true });
    } else {
      this.playScript({
        npcId: npcDef.id,
        lines: [{ who: 'npc', text: '……' }],
        options: [{ label: '告辞', action: (_g, d) => d.close() }],
      });
    }

    this.loadMemoryInfo();
  }

  close() {
    if (!this.open) return;
    const npc = this.current;
    const turns = this.aiTurns;
    this.session += 1;
    if (this.abort) {
      try {
        this.abort.abort();
      } catch {
        // ignore
      }
      this.abort = null;
    }
    this.open = false;
    this.aiMode = false;
    this.busy = false;
    if (this.current?.ceremony && this.game.pendingRealmCeremony) {
      this.game.finishRealmCeremony(this.game.pendingRealmCeremony);
    }
    this.el.root.classList.add('hidden');
    this.hideMemory();
    this.setInputVisible(false);
    this.clearActions();
    this.game.resume('dialogue');
    this.game.save();

    if (npc?.ai && this.game.aiConfig?.aiEnabled) {
      const minTurns = Math.max(1, Number(this.game.aiConfig.summaryMinTurns) || 2);
      if (turns >= minTurns) this.summarize(npc);
    }

    this.current = null;
    this.memoryData = null;
  }

  summarize(npc) {
    const body = {
      npcId: npc.id,
      profileId: this.game.profileId,
      playerName: this.game.state?.playerName || '林砚',
      state: this.game.getAIState(),
      day: this.game.state?.day || 1,
    };
    fetch('/api/dialogue/end', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.summarized) {
          const delta = Number(data.delta) || 0;
          const sign = delta > 0 ? `+${delta}` : `${delta}`;
          this.game.ui?.toast(
            delta ? `${npc.name}对你的记忆沉淀了（好感 ${sign}）` : `${npc.name}记住了这次交谈`,
            'ai',
          );
        }
      })
      .catch(() => {
        // 记忆沉淀失败不打断游戏
      });
  }

  // ---------------- 头部 / 日志 ----------------
  setNpcHeader(def) {
    this.el.name.textContent = def.name;
    this.el.title.textContent = def.title || '';
    this.el.meetings.textContent = '';
    this.el.affinity.textContent = '陌生';
    if (def.monster) {
      drawMonsterPortrait(this.el.portrait, def.sprite || def.id);
    } else {
      drawPortrait(this.el.portrait, def.sprite || 'player');
    }
    const isAi = Boolean(def.ai);
    this.el.aiBadge.classList.toggle('hidden', !isAi);
    this.el.memoryBtn.classList.toggle('hidden', !isAi);
    if (isAi) {
      const enabled = Boolean(this.game.aiConfig?.aiEnabled);
      this.el.aiBadge.textContent = enabled ? '灵识已通' : '离线';
      this.el.aiBadge.classList.toggle('offline', !enabled);
    }
  }

  refreshAffinityBadge() {
    const meetings = Math.max(Number(this.meetings) || 0, this.game.getNpcMeets(this.current?.id) || 0);
    this.el.affinity.textContent = relationshipOf(this.affinity);
    this.el.meetings.textContent = meetings > 0 ? `相见 ${meetings} 次` : '';
  }

  clearLog() {
    this.el.log.innerHTML = '';
  }

  clearActions() {
    this.el.actions.innerHTML = '';
  }

  addLine(who, text, { streaming = false } = {}) {
    const line = document.createElement('div');
    line.className = `dlg-line ${who}`;
    if (streaming) line.classList.add('streaming');
    if (who !== 'system') {
      const tag = document.createElement('span');
      tag.className = 'who';
      if (who === 'player') tag.textContent = this.game.state?.playerName || '你';
      else tag.textContent = this.current?.name || '';
      line.appendChild(tag);
    }
    const body = document.createElement('div');
    body.className = 'text';
    body.textContent = text;
    line.appendChild(body);
    this.el.log.appendChild(line);
    this.scrollLog();
    return { line, text: body };
  }

  scrollLog() {
    this.el.log.scrollTop = this.el.log.scrollHeight;
  }

  setHint(text, warn = false) {
    this.el.hint.textContent = text || '';
    this.el.hint.classList.toggle('warn', Boolean(warn));
  }

  // ---------------- 剧本对白 ----------------
  playScript(scene) {
    if (!scene) return;
    this.aiMode = false;
    this.busy = false;
    this.setInputVisible(false);
    this.clearActions();
    this.clearLog();
    if (scene.npcId && NPCS[scene.npcId] && NPCS[scene.npcId] !== this.current) {
      // 庆典嘉宾是临时定义（带 ceremony 标记）；换用标准 NPC 定义时必须保留该标记，
      // 否则对话关闭时不会触发 finishRealmCeremony，读档后会重播庆典。
      const keepCeremony = Boolean(this.current?.ceremony || scene.ceremony);
      this.current = keepCeremony ? { ...NPCS[scene.npcId], ceremony: true } : NPCS[scene.npcId];
      this.setNpcHeader(this.current);
      this.refreshAffinityBadge();
    }
    this.setHint('');
    for (const line of scene.lines || []) {
      this.addLine(line.who || 'npc', line.text || '');
    }
    this.renderOptions(scene.options);
  }

  renderOptions(options) {
    const list =
      Array.isArray(options) && options.length
        ? options
        : [{ label: '结束交谈', action: (_g, d) => d.close() }];
    this.renderChips(list);
  }

  renderChips(chips) {
    this.clearActions();
    for (const chip of chips || []) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      if (chip.primary) button.classList.add('primary');
      if (chip.ghost) button.classList.add('ghost');
      button.textContent = chip.label;
      button.disabled = Boolean(chip.disabled) || this.busy;
      button.addEventListener('click', () => {
        if (this.busy) return;
        this.game.audio?.click();
        try {
          chip.action?.(this.game, this);
        } catch (error) {
          console.error('[dialogue] 选项执行失败', error);
          this.game.ui?.toast('此事暂且无法进行。', 'error');
        }
      });
      this.el.actions.appendChild(button);
    }
  }

  // ---------------- 灵识对话 ----------------
  openAI({ greeting = false } = {}) {
    if (!this.open || !this.current) return;
    if (!this.current.ai) return;
    this.aiMode = true;
    this.clearActions();
    const enabled = Boolean(this.game.aiConfig?.aiEnabled);
    this.setInputVisible(enabled);
    this.setHint(
      enabled
        ? '与灵识对话。Enter 传音 · 只有你开口时才会唤醒灵识。'
        : '灵识未启：当前为固定对白。在 .env 填入 DEEPSEEK_API_KEY 后重启即可开启。',
      !enabled,
    );
    this.renderChips(chipsFor(this.game, this.current));
    this.refreshAffinityBadge();
    if (!this.el.log.children.length || greeting) {
      if (!this.el.log.children.length) this.greet();
    }
  }

  greet() {
    const npc = this.current;
    if (!npc) return;
    const cached = this.game.getCachedGreeting(npc.id);
    if (cached) {
      this.addLine('npc', cached);
      return;
    }
    if (!this.game.aiConfig?.aiEnabled) {
      const kind = (this.game.getNpcMeets(npc.id) || 0) <= 1 ? 'first' : 'again';
      this.addLine('npc', this.pickFallback(kind));
      return;
    }

    this.busy = true;
    this.setBusy(true);
    const line = this.addLine('npc', '……', { streaming: true });
    this.game.noteAiCall();
    const session = this.session;

    this.streamChat(
      { greeting: true, message: '' },
      {
        onDelta: (raw) => {
          if (session !== this.session) return;
          line.text.textContent = stripPartialDirectives(raw) || '……';
          this.scrollLog();
        },
        onDone: (payload) => {
          if (session !== this.session) return;
          const text = String(payload?.text || '').trim() || '……';
          line.text.textContent = text;
          line.line.classList.remove('streaming');
          this.busy = false;
          this.setBusy(false);
          this.game.setCachedGreeting(npc.id, text);
          this.updateFromPayload(payload);
          this.renderChips(chipsFor(this.game, npc));
          this.setHint('与灵识对话。Enter 传音 · 只有你开口时才会唤醒灵识。');
          this.game.save();
        },
      },
    ).catch((error) => {
      if (session !== this.session) return;
      line.line.remove();
      this.busy = false;
      this.setBusy(false);
      this.addLine('npc', this.pickFallback('first'));
      this.setHint(`灵识未能回应：${error.message || '请稍后再试'}`, true);
      this.renderChips(chipsFor(this.game, npc));
    });
  }

  async sendMessage() {
    if (!this.open || !this.aiMode || this.busy) return;
    const npc = this.current;
    if (!npc) return;
    const text = this.el.input.value.trim();
    if (!text) return;

    this.el.input.value = '';
    this.addLine('player', text);
    this.aiTurns += 1;
    this.setHint('');

    if (!this.game.aiConfig?.aiEnabled) {
      this.offlineReply(text);
      return;
    }

    this.busy = true;
    this.setBusy(true);
    this.renderChips(chipsFor(this.game, npc));
    const line = this.addLine('npc', '……', { streaming: true });
    const session = this.session;
    this.game.noteAiCall();

    try {
      await this.streamChat(
        { greeting: false, message: text },
        {
          onDelta: (raw) => {
            if (session !== this.session) return;
            line.text.textContent = stripPartialDirectives(raw) || '……';
            this.scrollLog();
          },
          onDone: (payload) => {
            if (session !== this.session) return;
            const reply = String(payload?.text || '').trim() || '……';
            line.text.textContent = reply;
            line.line.classList.remove('streaming');
            this.updateFromPayload(payload);
            this.applyGrants(payload?.grants);
            this.setHint('');
            this.game.save();
          },
        },
      );
    } catch (error) {
      if (session !== this.session) return;
      line.line.remove();
      this.addLine('npc', this.pickFallback('again'));
      this.setHint(`灵识紊乱：${error.message || '请稍后再试'}`, true);
    } finally {
      if (session === this.session) {
        this.busy = false;
        this.setBusy(false);
        this.renderChips(chipsFor(this.game, npc));
        this.scrollLog();
      }
    }
  }

  offlineReply(text) {
    this.busy = true;
    this.setBusy(true);
    const reply = this.offlineAnswer(text);
    setTimeout(() => {
      if (!this.open || !this.aiMode) return;
      this.addLine('npc', reply);
      this.busy = false;
      this.setBusy(false);
      this.renderChips(chipsFor(this.game, this.current));
      this.setHint('（离线灵识 · 固定对白）', true);
    }, 260);
  }

  offlineAnswer(text) {
    const npc = this.current;
    if (/剑|剑法|招式|比试/.test(text)) {
      if (npc?.id === 'shen_mo') return '哈哈，剑不是看会的，是练会的。来，先站半个时辰的桩。';
      if (npc?.id === 'xuan_chenzi') return '剑者，心之锋也。你心里若还想着赢，这一剑便先输了三分。';
      return '剑上的道理，说一千遍不如走一遍。先把气血养足，再去竹溪谷试试手。';
    }
    if (/修行|修炼|境界|突破|灵气/.test(text)) {
      if (npc?.id === 'xuan_chenzi') return '修行不是攒气，是认路。路认错了，气越足，离道越远。';
      return '修行急不得。打坐、服药、历练，三样缺一不可。修为到了瓶颈，再去角色面板尝试破境。';
    }
    if (/药|伤|毒|灵草/.test(text)) {
      if (npc?.id === 'su_qingyue') return '凝露灵草辰时前采最好。竹妖的伤带木毒，回气丹压不住，得用金疮药。';
      return '山里的伤，先止血，再理气。身上备些金疮药与回气丹，总没有坏处。';
    }
    if (/剑冢|古洞|玄尘|剑魄/.test(text)) {
      if (npc?.id === 'lu_bo') return '唉，那地方……老朽劝你一句，没到火候，别去。';
      if (npc?.id === 'shen_mo') return '剑冢？……算了，今天不谈这个。你先把演武场那关过了。';
      return '剑冢的事，知道的人都不愿多说。若真要走这一遭，先把命攥在自己手里。';
    }
    return this.pickFallback('idle');
  }

  pickFallback(kind) {
    const fallback = this.current?.fallback || {};
    const list =
      fallback[kind] ||
      fallback.idle ||
      fallback.again ||
      fallback.first ||
      ['……'];
    return list[Math.floor(Math.random() * list.length)] || '……';
  }

  updateFromPayload(payload) {
    if (!payload) return;
    if (payload.affinity !== undefined) this.affinity = Number(payload.affinity) || 0;
    if (payload.meetings !== undefined) this.meetings = Number(payload.meetings) || 0;
    this.refreshAffinityBadge();
    if (this.memoryData) {
      this.memoryData.affinity = this.affinity;
      this.memoryData.relationship = payload.relationship || relationshipOf(this.affinity);
      this.memoryData.meetings = this.meetings;
    }
  }

  applyGrants(grants) {
    if (!Array.isArray(grants) || !grants.length) return;
    for (const grant of grants) {
      if (grant.type === 'skill') {
        if (this.game.learnSkill(grant.id)) {
          const name = grant.name || SKILLS[grant.id]?.name || grant.id;
          this.game.notify(`习得 ${name}`, 'level');
          this.game.audio?.levelup();
        }
      } else if (grant.type === 'item') {
        const amount = Math.max(1, Number(grant.amount) || 1);
        const name = grant.name || itemName(grant.id) || ITEMS[grant.id]?.name || grant.id;
        if (grant.id === 'lingshi') {
          this.game.addLingshi(amount);
        } else {
          this.game.addItem(grant.id, amount);
        }
        this.game.notify(`获得 ${name} ×${amount}`, 'item');
        this.game.audio?.pickup();
      }
    }
  }

  // ---------------- 输入框 ----------------
  setInputVisible(visible) {
    this.el.inputRow.classList.toggle('hidden', !visible);
    if (!visible) {
      this.el.input.value = '';
      this.el.input.blur();
    }
  }

  setBusy(busy) {
    this.el.input.disabled = busy;
    this.el.send.disabled = busy;
    if (!busy) this.el.input.focus({ preventScroll: true });
  }

  prefill(text) {
    if (!this.open) return;
    if (!this.game.aiConfig?.aiEnabled) {
      this.addLine('player', text);
      this.offlineReply(text);
      return;
    }
    this.el.input.value = text;
    this.el.input.focus({ preventScroll: true });
    this.el.input.setSelectionRange(text.length, text.length);
    this.setHint('按 Enter 传音。');
  }

  // ---------------- 记忆面板 ----------------
  toggleMemory(force) {
    if (!this.current?.ai) {
      this.game.ui?.toast('凡人之语，不入灵识。', 'info');
      return;
    }
    const shown = !this.el.memory.classList.contains('hidden');
    if (force === true) {
      this.el.memory.classList.remove('hidden');
    } else if (shown) {
      this.hideMemory();
      return;
    } else {
      this.el.memory.classList.remove('hidden');
    }
    this.el.memoryContent.textContent = '正在读取灵识……';
    this.fetchMemory();
  }

  hideMemory() {
    this.el.memory.classList.add('hidden');
  }

  async fetchMemory() {
    const npc = this.current;
    if (!npc?.ai) return;
    const session = this.session;
    try {
      const res = await fetch(
        `/api/memory/${encodeURIComponent(npc.id)}?profileId=${encodeURIComponent(this.game.profileId)}`,
      );
      if (!res.ok) throw new Error('读取失败');
      const data = await res.json();
      if (session !== this.session) return;
      this.memoryData = data;
      this.affinity = Number(data.affinity) || 0;
      this.meetings = Number(data.meetings) || 0;
      this.refreshAffinityBadge();
      this.renderMemory();
    } catch {
      if (session !== this.session) return;
      this.renderMemoryFallback();
    }
  }

  async loadMemoryInfo() {
    const npc = this.current;
    if (!npc?.ai) return;
    const session = this.session;
    try {
      const res = await fetch(
        `/api/memory/${encodeURIComponent(npc.id)}?profileId=${encodeURIComponent(this.game.profileId)}`,
      );
      if (!res.ok) throw new Error('读取失败');
      const data = await res.json();
      if (session !== this.session) return;
      this.memoryData = data;
      this.affinity = Number(data.affinity) || 0;
      this.meetings = Number(data.meetings) || 0;
      this.refreshAffinityBadge();
      if (!this.el.memory.classList.contains('hidden')) this.renderMemory();
    } catch {
      if (session !== this.session) return;
      this.affinity = 0;
      this.meetings = this.game.getNpcMeets(npc.id) || 0;
      this.refreshAffinityBadge();
    }
  }

  renderMemoryFallback() {
    const wrap = document.createElement('div');
    const note = document.createElement('div');
    note.className = 'mem-empty';
    note.textContent = '灵识记忆暂不可读（服务未连接）。本次交谈仍可正常进行。';
    wrap.appendChild(note);
    this.el.memoryContent.innerHTML = '';
    this.el.memoryContent.appendChild(wrap);
  }

  renderMemory() {
    const data = this.memoryData;
    const content = this.el.memoryContent;
    content.innerHTML = '';
    if (!data) {
      this.renderMemoryFallback();
      return;
    }
    const wrap = document.createElement('div');

    const stat = (label, value) => {
      const row = document.createElement('div');
      row.className = 'mem-stat';
      const name = document.createElement('span');
      name.textContent = label;
      const val = document.createElement('b');
      val.textContent = value;
      row.append(name, val);
      wrap.appendChild(row);
    };

    stat('好感', `${data.affinity ?? 0} · ${data.relationship || relationshipOf(data.affinity)}`);
    stat('相见', `${Math.max(Number(data.meetings) || 0, this.game.getNpcMeets(this.current?.id) || 0)} 次`);
    stat('交谈', `${data.totalTurns ?? 0} 轮`);
    if (data.mood) stat('心境', data.mood);

    const block = (title, items, emptyText) => {
      const box = document.createElement('div');
      box.className = 'mem-block';
      const head = document.createElement('h4');
      head.textContent = title;
      box.appendChild(head);
      if (!items || !items.length) {
        const empty = document.createElement('div');
        empty.className = 'mem-empty';
        empty.textContent = emptyText;
        box.appendChild(empty);
      } else {
        const list = document.createElement('ul');
        for (const item of items) {
          const li = document.createElement('li');
          li.textContent = item;
          list.appendChild(li);
        }
        box.appendChild(list);
      }
      wrap.appendChild(box);
    };

    block('记得的事', data.facts || [], '还没有什么值得记住的。');

    const episodes = (data.episodes || []).map((episode) => {
      const prefix = episode.day ? `第${episode.day}日 · ` : '';
      return `${prefix}${episode.summary || ''}`;
    });
    block('共同经历', episodes, '尚未共同经历什么。');

    const recent = (data.recent || []).map((message) => {
      const who = message.role === 'user' ? this.game.state?.playerName || '你' : this.current?.name || '他';
      return `${who}：${String(message.content || '').slice(0, 60)}`;
    });
    block('最近的话', recent, '还没有说过什么。');

    content.appendChild(wrap);
  }

  // ---------------- SSE 流式 ----------------
  async streamChat(body, handlers = {}) {
    const controller = new AbortController();
    this.abort = controller;
    let response;
    try {
      response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          npcId: this.current?.id,
          profileId: this.game.profileId,
          playerName: this.game.state?.playerName || '林砚',
          greeting: Boolean(body.greeting),
          message: body.message || '',
          state: this.game.getAIState(),
        }),
      });
    } catch (error) {
      this.abort = null;
      if (error?.name === 'AbortError') throw new Error('交谈已中断');
      throw new Error('无法连接灵识');
    }

    if (!response.ok) {
      this.abort = null;
      let message = `灵识请求失败（${response.status}）`;
      try {
        const data = await response.json();
        if (data?.error) message = data.error;
      } catch {
        // ignore
      }
      throw new Error(message);
    }
    if (!response.body) {
      this.abort = null;
      throw new Error('灵识没有回应');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let raw = '';
    let donePayload = null;
    let streamError = null;

    const dispatch = (block) => {
      if (!block.trim()) return;
      let event = 'message';
      const dataLines = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
      }
      if (!dataLines.length) return;
      let payload;
      try {
        payload = JSON.parse(dataLines.join('\n'));
      } catch {
        return;
      }
      if (event === 'delta') {
        raw += String(payload.t || '');
        handlers.onDelta?.(raw, payload.t || '');
      } else if (event === 'meta') {
        handlers.onMeta?.(payload);
      } else if (event === 'done') {
        donePayload = payload;
      } else if (event === 'error') {
        streamError = new Error(payload.message || '灵识紊乱');
      }
    };

    try {
      while (!streamError) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r/g, '');
        let index = buffer.indexOf('\n\n');
        while (index >= 0) {
          dispatch(buffer.slice(0, index));
          buffer = buffer.slice(index + 2);
          index = buffer.indexOf('\n\n');
        }
      }
      if (!streamError && buffer.trim()) dispatch(buffer);
    } finally {
      this.abort = null;
    }

    if (streamError) throw streamError;
    if (donePayload) handlers.onDone?.(donePayload);
    else handlers.onDone?.({ text: stripPartialDirectives(raw) || raw });
  }
}
