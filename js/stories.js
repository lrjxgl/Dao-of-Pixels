import { ITEMS, SKILLS, REALMS, isNight, isDusk } from './data.js';
import { MIJI_SCHOOLS } from './progression.js';

const npc = (text) => ({ who: 'npc', text });
const me = (text) => ({ who: 'player', text });
const sys = (text) => ({ who: 'system', text });

const hasFlag = (game, flag) => game.state.flags.includes(flag);

function grantItem(game, id, count = 1) {
  game.addItem(id, count);
  game.notify(`获得 ${ITEMS[id]?.name || id} ×${count}`, 'item');
}

function grantSkill(game, id) {
  if (game.state.skills.includes(id)) return false;
  game.learnSkill(id);
  game.notify(`习得 ${SKILLS[id]?.name || id}`, 'level');
  return true;
}

// ---------------- 陆伯 ----------------
function luBoIntro(game) {
  return {
    npcId: 'lu_bo',
    lines: [
      sys('老槐树下，陆伯把烟杆在鞋底磕了磕，抬眼打量你。'),
      npc('小友，是来求仙的吧？坐，坐。老朽这双眼睛，看人还算准。'),
      npc('太虚剑宗十年开一次山门。今年山门是开了，可收徒的玉牌，早被山外各家抢光喽。'),
      me('那晚辈……还有机会么？'),
      npc('有。竹溪谷里有个采药的姑娘，叫苏清月，是剑宗内门弟子。她手里有块玉牌。'),
      npc('她近日被谷里的竹妖缠得脱不开身。你若能帮她一把，兴许能求来一个机会。'),
    ],
    options: [
      {
        label: '我这就去竹溪谷',
        primary: true,
        action: (g, dlg) => {
          g.setStage(1);
          dlg.playScript({
            npcId: 'lu_bo',
            lines: [
              npc('出村往东，过了石桥就是竹溪谷。谷里雾重，别走岔了。'),
              sys('任务更新：寻访仙缘。'),
            ],
            options: [
              { label: '多谢陆伯', action: (_g, d) => d.close() },
              { label: '与陆伯再聊聊', action: (_g, d) => d.openAI() },
            ],
          });
        },
      },
      {
        label: '太虚剑宗为何封了剑冢？',
        action: (g, dlg) => {
          dlg.playScript({
            npcId: 'lu_bo',
            lines: [
              npc('唉，三十年前的旧事了。剑冢里埋着历代剑修的佩剑，本来只是祭剑的地方。'),
              npc('后来不知怎的，冢里夜夜剑鸣。进去的弟子，十个里回来三个。宗门便封了。'),
              npc('老朽的儿子……罢了。小友，这些不是你现在该问的。'),
              sys('陆伯别过脸去，烟杆在指间转了两圈。'),
            ],
            options: [
              {
                label: '我记下了，这就去竹溪谷',
                primary: true,
                action: (g, d) => {
                  g.setStage(1);
                  g.notify('任务更新：寻访仙缘', 'quest');
                  d.close();
                },
              },
              { label: '告辞', action: (_g, d) => d.close() },
            ],
          });
        },
      },
      {
        label: '与陆伯多聊聊',
        action: (g, dlg) => {
          g.setStage(1);
          dlg.openAI();
        },
      },
    ],
  };
}

// ---------------- 苏清月 ----------------
function suIntro(game) {
  return {
    npcId: 'su_qingyue',
    lines: [
      sys('溪水边，一名青衣女子俯身采药。听见脚步，她直起身，手按在药篓旁的短剑上。'),
      npc('站住。竹溪谷近来有妖，你一个人进来做什么？'),
      me('是青云村的陆伯让我来的。我想拜入太虚剑宗。'),
      npc('陆伯……他倒会给人找麻烦。'),
      npc('玉牌我可以给你。但谷里的竹妖伤了采药人，我得先把它们清一清。'),
      npc('你若真有胆，帮我做两件事：除去两头竹妖，再采三株凝露灵草。'),
    ],
    options: [
      {
        label: '我来帮你',
        primary: true,
        action: (g, dlg) => {
          g.setStage(2);
          dlg.playScript({
            npcId: 'su_qingyue',
            lines: [
              npc('竹妖怕金铁之声，也怕火。灵草叶尖泛光，辰时前采最好。'),
              npc('别逞强。撑不住就退回村里，没人会笑你。'),
              sys('任务更新：竹溪试炼。'),
            ],
            options: [
              { label: '好', action: (_g, d) => d.close() },
              { label: '与她多聊聊', action: (_g, d) => d.openAI() },
            ],
          });
        },
      },
      {
        label: '先问问缘由',
        action: (_g, dlg) => {
          dlg.playScript({
            npcId: 'su_qingyue',
            lines: [
              npc('竹妖本是谷中竹灵，吸了太多散逸的灵气，才成了妖。它们不主动伤人，除非有人踩进它们的根里。'),
              npc('上个月，一个采药的老伯被拖进竹林，找到时只剩半只鞋。'),
              npc('剑宗不管这些。山门里的人都忙着争那点灵气，谁顾得上山脚？'),
              me('所以你一个人守在这里？'),
              npc('……说不上守。我只是走不开。'),
            ],
            options: [
              {
                label: '我来帮你',
                primary: true,
                action: (g, d) => {
                  g.setStage(2);
                  g.notify('任务更新：竹溪试炼', 'quest');
                  d.close();
                },
              },
              { label: '告辞', action: (_g, d) => d.close() },
            ],
          });
        },
      },
      { label: '告辞', action: (_g, d) => d.close() },
    ],
  };
}

function suDeliver(game) {
  return {
    npcId: 'su_qingyue',
    lines: [
      sys('苏清月看见你，先看你身后的竹林，再看你身上的伤。'),
      npc('回来了。……伤得不轻。'),
      me('竹妖清了两头，灵草也采够了。'),
      npc('嗯。伸左手。'),
      sys('她指尖泛起一层淡青色的灵光，按在你腕上。伤口的灼痛慢慢退了。'),
      npc('玉牌拿去。山门在北面，守门的姓周，脾气臭，你让着点。'),
      sys('获得【太虚玉牌】。苏清月又教了你几句引气口诀。'),
    ],
    options: [
      {
        label: '多谢苏姑娘',
        primary: true,
        action: (g, dlg) => {
          grantItem(g, 'taixu_yupai', 1);
          grantSkill(g, 'qingmu_jue');
          g.setStage(3);
          g.notify('任务更新：拜入山门', 'quest');
          dlg.close();
        },
      },
      {
        label: '还想再请教几句',
        action: (g, dlg) => {
          grantItem(g, 'taixu_yupai', 1);
          grantSkill(g, 'qingmu_jue');
          g.setStage(3);
          dlg.openAI();
        },
      },
    ],
  };
}

// ---------------- 守卫 / 执事 ----------------
function guardGate(game) {
  if (game.itemCount('taixu_yupai') > 0) {
    return {
      npcId: 'guard',
      lines: [
        npc('站住。山门重地，闲人免进。'),
        sys('你将太虚玉牌递过去。周执戟翻来覆去看了两遍，又抬眼看了看你。'),
        npc('……玉牌是真的。苏师妹的面子，我不能不给。'),
        npc('进去吧。执事在大殿前，别乱走。'),
      ],
      options: [
        {
          label: '多谢',
          primary: true,
          action: (g, dlg) => {
            g.addFlag('sect_open');
            g.notify('山门已开', 'quest');
            dlg.close();
          },
        },
      ],
    };
  }
  return {
    npcId: 'guard',
    lines: [
      npc('站住。山门重地，没有玉牌，谁也不许进。'),
      me('玉牌……要到哪里去求？'),
      npc('竹溪谷，苏师妹。她手里有。别怪我没提醒你，谷里不太平。'),
    ],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

function guardFlavor(game) {
  if (game.state.stage === 3 && hasFlag(game, 'sect_open')) {
    return {
      npcId: 'guard',
      lines: [npc('执事在大殿前。进去之后，少说话，多听。')],
      options: [{ label: '知道了', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'guard',
    lines: [npc('山门内不得喧哗。要试剑，去演武场。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

function stewardIntro(game) {
  return {
    npcId: 'steward',
    lines: [
      sys('陈执事捧着名册，眼皮都没抬。'),
      npc('玉牌。……嗯，苏师妹举荐的。'),
      npc('太虚剑宗不养闲人。外门试炼很简单：演武场的剑傀，撑过十息，或者把它拆了。'),
      npc('赢了，你便是外门弟子。输了……山门外的路，你认得。'),
      sys('演武场深处传来机括转动的轻响，一具锈甲剑傀缓缓站起。'),
    ],
    options: [
      {
        label: '我这就去',
        primary: true,
        action: (g, dlg) => {
          g.addFlag('trial_active');
          g.setStage(4);
          g.ensureTrialPuppet();
          g.notify('任务更新：入门试炼', 'quest');
          dlg.close();
        },
      },
      { label: '容我准备一下', action: (_g, d) => d.close() },
    ],
  };
}

function stewardTrial(game) {
  return {
    npcId: 'steward',
    lines: [npc('剑傀还在演武场站着。什么时候把它拆了，什么时候再来找我。')],
    options: [{ label: '知道了', action: (_g, d) => d.close() }],
  };
}

function stewardGardenReport(game) {
  return {
    npcId: 'steward',
    lines: [
      sys('药圃边一片狼藉，只是鼬妖的踪迹已经消失。'),
      npc('回来了？慕言方才还在这里……罢了，他说的也不无道理。'),
      npc('外门弟子守不好药圃，就该认罚；守住了，也少不了你的。'),
      npc('这两瓶回气丹拿去。今晚之后，此事不必再提。'),
    ],
    options: [
      {
        label: '谢执事',
        primary: true,
        action: (g, dlg) => {
          grantItem(g, 'huiqi_dan', 2);
          g.addFlag('garden_reported');
          g.setStage(7);
          dlg.playScript({
            npcId: 'steward',
            lines: [
              npc('夜里若还有空，去藏经阁看看。枯桐虽不近人情，却识得几个好字。'),
              sys('任务更新：藏经阁夜读。'),
            ],
            options: [{ label: '记下了', action: (_g2, d2) => d2.close() }],
          });
        },
      },
    ],
  };
}

function stewardReward(game) {
  return {
    npcId: 'steward',
    lines: [
      npc('剑傀碎了？……倒有几分意思。'),
      npc('这是外门弟子的份例。灵石五十，拿去。'),
      sys('陈执事在名册上添了你的名字。从今日起，你便是太虚剑宗外门弟子。'),
    ],
    options: [
      {
        label: '谢执事',
        primary: true,
        action: (g, dlg) => {
          g.addFlag('steward_reward');
          g.addLingshi(50);
          g.notify('获得 灵石 ×50', 'item');
          dlg.close();
        },
      },
      {
        label: '问问剑冢的事',
        action: (g, dlg) => {
          g.addFlag('steward_reward');
          g.addLingshi(50);
          dlg.playScript({
            npcId: 'steward',
            lines: [
              npc('剑冢？那不是外门弟子该问的。'),
              npc('……不过你既已入门，告诉你也无妨。三十年前封冢之后，只有大师兄沈墨进去过。'),
              npc('问他去。别来问我。'),
            ],
            options: [{ label: '多谢执事', action: (_g, d) => d.close() }],
          });
        },
      },
    ],
  };
}

function stewardFlavor(game) {
  if (game.state.stage >= 6) {
    return {
      npcId: 'steward',
      lines: [npc('后山近来剑鸣不止。你若真要去，记得活着回来。名册上划掉一个名字，很麻烦。')],
      options: [{ label: '知道了', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'steward',
    lines: [npc('外门弟子每月可领一份灵石。别迟了。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// M06 外门的规矩
function stewardDuty(game) {
  return {
    npcId: 'steward',
    lines: [
      sys('陈执事翻出名册，在上面勾了你的名字，又圈了几处。'),
      npc('入了外门，就得守外门的规矩。例课三件：洒扫演武场，为剑傀拭锈，月领取灵石。'),
      npc('剑傀是三十年前铸的。铸它做什么？——不必问。做好你的差事。'),
    ],
    options: [
      {
        label: '领下例课',
        primary: true,
        action: (g, dlg) => {
          g.addFlag('steward_reward');
          g.addFlag('duty_taken');
          g.addLingshi(50);
          g.notify('获得 灵石 ×50', 'item');
          dlg.playScript({
            npcId: 'steward',
            lines: [
              sys('你俯身擦拭剑傀的基座，指尖触到一行旧刻小字。'),
              sys('「甲字七号，陆青。」'),
              me('执事，这剑傀底下刻着个名字——'),
              npc('……旧东西上的名字。别放在心上，擦你的剑。'),
              sys('陈执事的语气忽然冷了下来。你把这两个字记在了心里。'),
            ],
            options: [
              {
                label: '记下了',
                action: (g2, d2) => {
                  g2.setStage(6);
                  d2.close();
                },
              },
            ],
          });
        },
      },
      {
        label: '问问剑冢的事',
        action: (g, dlg) => {
          g.addFlag('steward_reward');
          g.addLingshi(50);
          dlg.playScript({
            npcId: 'steward',
            lines: [
              npc('剑冢？那不是外门弟子该问的。'),
              npc('……不过你既已入门，告诉你也无妨。三十年前封冢之后，只有大师兄沈墨进去过。'),
              npc('问他去。别来问我。'),
            ],
            options: [
              {
                label: '多谢执事',
                action: (g2, d2) => {
                  g2.setStage(6);
                  d2.close();
                },
              },
            ],
          });
        },
      },
    ],
  };
}

// ---------------- 沈墨 ----------------
function shenRumor(game) {
  return {
    npcId: 'shen_mo',
    lines: [
      sys('沈墨正在擦剑。听见"剑冢"两个字，他手上的动作停了一瞬。'),
      npc('哈哈，你倒是会挑地方问。剑冢啊……'),
      npc('三十年前封的。里面埋着历代师祖的佩剑，也埋着不少没来得及出来的弟子。'),
      npc('不过，你真想听，我告诉你一件事：后山古洞里住着个怪老头。宗门名册上没有他，可长老们都不敢惹他。'),
      npc('夜里去。白天他不见人。'),
      me('师兄进去过剑冢？'),
      npc('……进去过。出来的时候，少了个师弟。'),
      npc('行了，别问了。看你这握剑的姿势，我教你一手。'),
      sys('沈墨以剑鞘代剑，演示了一遍流云剑法。你记下了七成。'),
    ],
    options: [
      {
        label: '多谢师兄',
        primary: true,
        action: (g, dlg) => {
          g.addFlag('xuan_rumor');
          g.notify('任务更新：剑冢之秘', 'quest');
          dlg.close();
        },
      },
      {
        label: '再陪师兄聊两句',
        action: (g, dlg) => {
          g.addFlag('xuan_rumor');
          dlg.openAI();
        },
      },
    ],
  };
}

// M09 论剑沈墨（切磋）
function shenSpar(game) {
  return {
    npcId: 'shen_mo',
    lines: [
      sys('沈墨把剑往肩上一扛，上下打量了你几眼。'),
      npc('师弟，你这阵子剑练得勤。光练不碰真家伙，可练不出胆子。'),
      npc('来，陪我走两招。放心，我用剑鞘——真用剑，你接不住。'),
    ],
    options: [
      {
        label: '讨教一场',
        primary: true,
        action: (g, dlg) => {
          dlg.close();
          g.beginSpar();
        },
      },
      {
        label: '容我先准备准备',
        action: (_g, dlg) => dlg.close(),
      },
    ],
  };
}

// ---------------- 玄尘子 ----------------
function xuanTest(game) {
  return {
    npcId: 'xuan_chenzi',
    lines: [
      sys('古洞深处，一盏青灯悬在半空。灯下坐着个白发老者，身形淡得像一层雾。'),
      npc('三百年了，还有活人寻到此地。小友，你为何执剑？'),
      me('晚辈想求一个答案。'),
      npc('答案不在老夫口中，在你剑上。'),
      npc('老夫只问一句——剑，为何物？'),
    ],
    options: [
      {
        label: '剑是杀伐之器。',
        action: (_g, dlg) => {
          dlg.playScript({
            npcId: 'xuan_chenzi',
            lines: [
              npc('嗯，不算错。可只看见杀，便会被杀牵着走。'),
              npc('再想。'),
            ],
            options: [
              { label: '再答一次', action: (_g2, d2) => d2.playScript(xuanTest(_g2)) },
              { label: '暂且告退', action: (_g2, d2) => d2.close() },
            ],
          });
        },
      },
      {
        label: '剑是护人之心。',
        action: (_g, dlg) => {
          dlg.playScript({
            npcId: 'xuan_chenzi',
            lines: [
              npc('接近了。可护人者，终究还在向外看。'),
              npc('再想。你握剑时，最先要面对的是谁？'),
            ],
            options: [
              { label: '再答一次', action: (_g2, d2) => d2.playScript(xuanTest(_g2)) },
              { label: '暂且告退', action: (_g2, d2) => d2.close() },
            ],
          });
        },
      },
      {
        label: '剑是心之锋，能断执念。',
        primary: true,
        action: (g, dlg) => {
          g.addFlag('xuan_test_passed');
          g.addFlag('sword_tomb_open');
          g.addFlag('met_xuan');
          g.setStage(11);
          grantSkill(g, 'taixu_jianyi');
          g.addQuestExp(60);
          dlg.playScript({
            npcId: 'xuan_chenzi',
            lines: [
              npc('……三百年了，终于有人答得出。'),
              npc('老夫守的不是冢，是一句"够了"。冢里那东西，是主人不肯放下的执念。'),
              npc('你既已明白，便去吧。石门已开。'),
              npc('记住：斩它，不必恨它。还有——冢门一开，魂灯教的耗子也会循味而来。'),
              sys('你只觉一股清凉剑意自眉心贯下。习得【太虚剑意】。'),
              sys('任务更新：外冢·万剑埋名。'),
            ],
            options: [
              { label: '晚辈记下了', action: (_g, d) => d.close() },
              { label: '与前辈多聊聊', action: (_g, d) => d.openAI() },
            ],
          });
        },
      },
    ],
  };
}

// ---------------- 王二 / 赵铁山 / 阿宝 / 张婶 ----------------
function wangShop(game) {
  const s = game.state;
  return {
    npcId: 'wang_er',
    lines: [
      npc('客官，看看货？金疮回气是常备，培元、凝神、大还丹也有——就是贵了些。'),
      sys(`你身上有灵石 ${s.lingshi} 枚。`),
    ],
    options: [
      {
        label: '买回气丹（30灵石）',
        disabled: s.lingshi < 30,
        action: (g, dlg) => {
          if (g.state.lingshi < 30) return;
          g.addLingshi(-30);
          g.addItem('huiqi_dan', 1);
          g.notify('购得 回气丹 ×1', 'item');
          dlg.playScript(wangShop(g));
        },
      },
      {
        label: '买金疮药（25灵石）',
        disabled: s.lingshi < 25,
        action: (g, dlg) => {
          if (g.state.lingshi < 25) return;
          g.addLingshi(-25);
          g.addItem('jinkuang_yao', 1);
          g.notify('购得 金疮药 ×1', 'item');
          dlg.playScript(wangShop(g));
        },
      },
      {
        label: '买培元丹（60灵石）',
        disabled: s.lingshi < 60,
        action: (g, dlg) => {
          if (g.state.lingshi < 60) return;
          g.addLingshi(-60);
          g.addItem('peiyuan_dan', 1);
          g.notify('购得 培元丹 ×1', 'item');
          dlg.playScript(wangShop(g));
        },
      },
      {
        label: '买凝神丹（55灵石）',
        disabled: s.lingshi < 55,
        action: (g, dlg) => {
          if (g.state.lingshi < 55) return;
          g.addLingshi(-55);
          g.addItem('ningshen_dan', 1);
          g.notify('购得 凝神丹 ×1', 'item');
          dlg.playScript(wangShop(g));
        },
      },
      {
        label: '买大还丹（150灵石）',
        disabled: s.lingshi < 150,
        action: (g, dlg) => {
          if (g.state.lingshi < 150) return;
          g.addLingshi(-150);
          g.addItem('dahuan_dan', 1);
          g.notify('购得 大还丹 ×1', 'item');
          dlg.playScript(wangShop(g));
        },
      },
      {
        label: `卖凝露灵草（20灵石）${game.itemCount('lingcao') ? ` ×${game.itemCount('lingcao')}` : ''}`,
        disabled: game.itemCount('lingcao') <= 0,
        action: (g, dlg) => {
          if (g.removeItem('lingcao', 1)) {
            g.addLingshi(20);
            g.notify('售出 凝露灵草，获得 20 灵石', 'item');
          }
          dlg.playScript(wangShop(g));
        },
      },
      {
        label: `卖妖丹（35灵石）${game.itemCount('yaodan') ? ` ×${game.itemCount('yaodan')}` : ''}`,
        disabled: game.itemCount('yaodan') <= 0,
        action: (g, dlg) => {
          if (g.removeItem('yaodan', 1)) {
            g.addLingshi(35);
            g.notify('售出 妖丹，获得 35 灵石', 'item');
          }
          dlg.playScript(wangShop(g));
        },
      },
      { label: '随便看看', action: (_g, d) => d.close() },
    ],
  };
}

function tieshanQuest(game) {
  const s = game.state;
  if (s.side.tieshan === 0) {
    if (!game.isSideQuestAvailable('tieshan')) {
      return {
        npcId: 'zhao_tieshan',
        lines: [npc(game.isSideQuestExpired('tieshan') ? '你如今已名动九州，这点旧事不必再劳烦。剑若钝了，送来便是。' : '先忙你的正事。妖丹的事，等准备好了再说。')],
        options: [{ label: '告辞', action: (_g, dlg) => dlg.close() }],
      };
    }
    return {
      npcId: 'zhao_tieshan',
      lines: [
        sys('铁匠铺里火星四溅。赵铁山赤着上身，抡锤的胳膊比你大腿还粗。'),
        npc('要打铁？先拿料来。'),
        npc('你这把剑，钢口太软。若有妖丹做引，再掺些玄铁，我能给你重铸一回。'),
        npc('妖丹两颗。竹溪谷里那些山魈、竹妖身上都有。'),
      ],
      options: [
        {
          label: '我去寻妖丹',
          primary: true,
          action: (g, dlg) => {
            g.state.side.tieshan = 1;
            g.notify('接取支线：铁匠的委托', 'quest');
            dlg.close();
          },
        },
        { label: '再看看', action: (_g, d) => d.close() },
      ],
    };
  }
  if (s.side.tieshan === 1) {
    if (game.itemCount('yaodan') >= 2) {
      return {
        npcId: 'zhao_tieshan',
        lines: [
          npc('妖丹带来了？嗯，成色不错。'),
          sys('赵铁山把两颗妖丹碾碎，混进铁水。锤声一下一下，像敲在骨头里。'),
          npc('好了。拿稳。'),
          sys('你的佩剑重了三分，刃口泛出一线青白。攻击 +4。'),
        ],
        options: [
          {
            label: '多谢赵师傅',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('yaodan', 2)) {
                g.state.side.tieshan = 2;
                g.state.weaponBonus += 4;
                g.addFlag('tieshan_upgraded');
                g.notify('玄铁剑重铸完成，攻击 +4', 'level');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'zhao_tieshan',
      lines: [npc(`妖丹两颗，你才带来${Math.min(game.itemCount('yaodan'), 2)}颗。竹溪谷里多转两圈。`)],
      options: [{ label: '知道了', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'zhao_tieshan',
    lines: [npc('剑用得还顺手么？钝了就来，别自己瞎磨。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

function zongmenDabiScript(game) {
  const s = game.state;
  const p = s.side.zongmen_dabi || 0;
  const counters = s.counters;
  const npcId = 'dabi_elder';
  const close = { label: '告辞', action: (_g, d) => d.close() };

  if (p >= 2) {
    const rank = counters.dabiRank || 0;
    return {
      npcId,
      lines: [
        npc(rank ? `本届大比你位列第 ${rank} 名，赏格已经发清。回去勤修不辍，下一届再来。` : '胜败乃兵家常事。本届你未能进入前三，回去再练练剑，下一届再来。'),
      ],
      options: [close],
    };
  }

  if (p === 1) {
    const round = Math.max(0, Math.min(3, counters.dabiRound || 0));
    const wins = counters.dabiWins || 0;
    const losses = counters.dabiLosses || 0;
    if (round >= 3) {
      const rank = game.dabiRankFromWins(wins);
      const rewardText = rank === 1
        ? '魁首赏灵石一千、二阶灵雨剑一柄，另有二阶丹药。'
        : rank === 2
          ? '第二名赏灵石六百与二阶丹药。'
          : rank === 3
            ? '第三名赏灵石三百与二阶丹药。'
            : '三战皆负，未入前三。宗门不发名次赏，望你来日精进。';
      return {
        npcId,
        lines: [
          npc(`三场结束，你取得 ${wins} 胜 ${losses} 负。${rank ? `按胜场排定，你是本届第 ${rank} 名。` : '本届前三与你无缘。'}`),
          npc(rewardText),
        ],
        options: [
          {
            label: rank ? `领取第 ${rank} 名奖励` : '收下结果',
            primary: true,
            action: (g, dlg) => {
              const result = g.claimDabiReward();
              if (!result.ok) {
                g.notify(result.message || '暂时无法领取奖励。', 'error');
                return;
              }
              if (result.rank) g.notify(`宗门大比第 ${result.rank} 名：${result.rewards.join('、')}`, 'item');
              else g.notify('宗门大比结束：未入前三', 'quest');
              g.ui?.updateQuestTracker?.();
              dlg.playScript({
                npcId,
                lines: [
                  sys(result.rank ? `奖励已收入行囊：${result.rewards.join('、')}。` : '你向岳镇山拱手行礼。胜败已定，修行之路仍长。'),
                  npc('大比已了，剑道未了。去吧。'),
                ],
                options: [{ label: '告辞', primary: true, action: (_g, d) => d.close() }],
              });
            },
          },
          { label: '稍后再来', action: (_g, d) => d.close() },
        ],
      };
    }
    const opponent = ['宋青', '石岩', '楚寒'][round] || '对手';
    return {
      npcId,
      lines: [
        npc(`前 ${round} 场你已取得 ${wins} 胜 ${losses} 负。下一场由 ${opponent} 对你，点到为止。`),
        sys(game.state.combatMode === 'action'
          ? '当前为自由战斗：开始后对手出现在炼器堂前的比武场，靠近后用普攻或技能交手。'
          : '当前为回合制：开始后进入比武界面，双方轮流出招。'),
        npc('三战全胜为第一，两胜为第二，一胜为第三。即便中途落败，也不必急着拼命——调整好了再来。'),
      ],
      options: [
        {
          label: `开始第 ${round + 1} 场`,
          primary: true,
          disabled: Boolean(game.activeEnemy || game.combat?.isOpen),
          action: (g, dlg) => {
            dlg.close();
            if (!g.beginDabiMatch()) g.notify('当前无法开始比试，请稍后再试。', 'error');
          },
        },
        { label: '我再准备一下', action: (_g, d) => d.close() },
      ],
    };
  }

  const realm = s.realm || 0;
  if (realm < 9) {
    return {
      npcId,
      lines: [
        npc('宗门大比设筑基组，筑基期及以上皆可报名。'),
        npc('你尚未筑基，先好好炼气，来日方长。'),
      ],
      options: [close],
    };
  }

  return {
    npcId,
    lines: [
      npc('宗门大比，筑基弟子皆可登台。共战三场，按胜场定前三。'),
      npc('第一一千灵石，另赐二阶灵雨剑与丹药；第二六百灵石、二阶丹药；第三三百灵石、二阶丹药。奖品都不超过筑基境可用的二阶。'),
      me('若三场皆负呢？'),
      npc('那便没有名次赏。同门切磋，不伤性命，也不扣你的灵石。报名后可分三场完成，准备好了就来找我。'),
    ],
    options: [
      {
        label: '报名参加宗门大比',
        primary: true,
        action: (g, dlg) => {
          if (!g.isSideQuestAvailable('zongmen_dabi')) {
            g.notify('你当前不符合筑基组报名条件。', 'error');
            return;
          }
          g.state.side.zongmen_dabi = 1;
          g.state.counters.dabiRound = 0;
          g.state.counters.dabiWins = 0;
          g.state.counters.dabiLosses = 0;
          g.state.counters.dabiRank = 0;
          g.addFlag('zongmen_dabi_registered');
          g.notify('接取支线：宗门大比', 'quest');
          g.ui?.updateQuestTracker?.();
          g.save();
          dlg.playScript(zongmenDabiScript(g));
        },
      },
      { label: '我再想想', action: (_g, d) => d.close() },
    ],
  };
}

function tianDaoScript(game) {
  const s = game.state;
  const p = s.side.tiandao || 0;
  if (p >= 2) {
    return {
      npcId: 'xuanji_laoren',
      lines: [
        npc('道基已凝，此后每破一境，天道都会托你一把。'),
        npc('好生修行。莫要让这五分天助，荒废在安逸里。'),
      ],
      options: [{ label: '多谢前辈', action: (_g, d) => d.close() }],
    };
  }
  if (p === 1 && (s.realm || 0) >= 9) {
    // 兼容旧存档：已筑基但尚未凝道，直接补成天道道基
    return {
      npcId: 'xuanji_laoren',
      lines: [
        npc('筑基了？好。就在门前盘膝坐下。'),
        sys('老人袖袍一拂，山间灵气如百川归海，缓缓汇聚而来。'),
        npc('心无杂念，引气入基。天予不取，反受其咎。'),
        sys('你的气海深处，一枚淡金色的道纹缓缓成型，与天地隐隐相合。'),
        sys('天道道基已成：破境成功率 +5%，气血、灵力、攻击、防御 +5%。'),
      ],
      options: [
        {
          label: '谢前辈护法',
          primary: true,
          action: (g, dlg) => {
            g.state.side.tiandao = 2;
            g.addFlag('tiandao_daoji');
            g.notify('天道道基筑成！破境成功率 +5%，属性 +5%', 'level');
            g.audio?.levelup();
            dlg.close();
          },
        },
      ],
    };
  }
  if (p === 1) {
    const need = REALMS[8]?.need || 0;
    const ready = (s.realm || 0) === 8 && (s.exp || 0) >= need;
    if (ready) {
      return {
        npcId: 'xuanji_laoren',
        lines: [
          npc('修为已至炼气九重圆满。好，就在门前盘膝坐下，老朽为你护法筑基。'),
          sys('老人袖袍一拂，山间灵气如百川归海，缓缓汇聚而来。'),
          npc('寻常筑基要闯天地关口，成败看天分。今日有老朽守着，你只管引气入基。'),
          sys('灵气灌入气海，道基缓缓凝成，一缕天道纹路铭刻其上。'),
          sys('天道筑基成功：破境成功率 +5%，气血、灵力、攻击、防御 +5%。'),
        ],
        options: [
          {
            label: '开始天道筑基',
            primary: true,
            action: (g, dlg) => {
              if (g.completeTiandaoFoundation()) dlg.close();
            },
          },
          { label: '我再准备一下', action: (_g, d) => d.close() },
        ],
      };
    }
    return {
      npcId: 'xuanji_laoren',
      lines: [
        npc('心已应了，身还没到。'),
        npc('你且安心历练，将修为修至炼气九重圆满。届时破境关口会被天道感应锁住，不必自行尝试——回来寻老朽，为你护法筑基。'),
      ],
      options: [{ label: '弟子明白', action: (_g, d) => d.close() }],
    };
  }
  // 已筑基但未接取：天道道基只在筑基之前可求
  if ((s.realm || 0) >= 9) {
    return {
      npcId: 'xuanji_laoren',
      lines: [
        npc('你已筑基，凡基、灵基既定，天道道基便无缘了。'),
        npc('道基一事，只在筑基之前可求。切记，往后修行莫再错过机缘。'),
      ],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'xuanji_laoren',
    lines: [
      npc('（老人没有睁眼，声音却清清楚楚落在你耳边。）'),
      npc('新来的？过来坐。老朽问你——这「筑基」二字，筑的是什么？'),
      npc('筑的是道基。世人以凡基筑之，取其稳；以灵基筑之，取其纯。可这些，都算不得顶。'),
      npc('顶级的道基，叫天道道基。以天地为炉，以己身为薪，基成之日，天道自会认你。'),
      npc('趁筑基之际凝成它，日后每一次破境，成功率都高上五分。气血、灵力、攻防诸般能力，也一并强上五分。'),
      npc('只是一旦自行筑基，道基定型，便再无机会。你若愿意接下这桩机缘，修至炼气九重圆满后便回来，老朽亲自为你护法。'),
    ],
    options: [
      {
        label: '愿求天道道基，请前辈护法',
        primary: true,
        action: (g, dlg) => {
          g.state.side.tiandao = 1;
          g.notify('接取支线：天道道基（炼气九重圆满后回此筑基）', 'quest');
          dlg.close();
        },
      },
      { label: '再想想', action: (_g, d) => d.close() },
    ],
  };
}

function realmCeremonyScript(game, target) {
  const isYuanying = target === 27;
  const isHuashen = target === 36;
  const isLianxu = target === 45;
  // 合体及以后的大境界：由宗主玄阳真人主持授职。
  const elderLines = {
    54: [
      npc('合体归元，道域自成。恭喜执法长老——从今日起，宗门刑律与护山剑阵便交由你执掌。'),
      sys('宗门身份已提升：执法长老。演武场四周的剑意，因你的归来而愈发昂扬。'),
    ],
    63: [
      npc('大乘证道，法力如渊。奉宗主法旨：自今日起，你升任太虚剑宗大长老，与我共掌诸峰。'),
      sys('宗门身份已提升：大长老。长老令入手沉甸甸的，那是替后来者撑起的一片天。'),
    ],
    72: [
      npc('准帝临世，帝道法则已在山门之上显形。自今日起，你便是我宗太上长老。'),
      sys('宗门身份已提升：太上长老。全宗弟子躬身相贺，声浪直上云霄。'),
    ],
    81: [
      npc('以剑证道，登临大帝。自今日起，你便是我宗老祖，亦是太虚剑宗永远的道碑。'),
      sys('宗门身份已提升：老祖。九州剑气朝山门而来，太虚剑意自此与帝道同辉。'),
    ],
  };
  const lines = isYuanying
    ? [
        npc('好小子，真让你把元婴天劫扛下来了！方才雷光冲起时，我们在演武场都替你捏着一把汗。'),
        npc('不过先别光顾着高兴。元婴初成，气海与神识都要重新温养；今日且好好稳固境界，明日再来演武场，我陪你走两招。'),
        sys('宗门身份：元婴真传。师兄弟的祝贺让广场上的紧张气氛散去，只余笑声与剑光。'),
      ]
    : isHuashen
      ? [
          npc('元婴化神，神识出游，法力通玄。我太虚剑宗又多了一位中流砥柱！'),
          npc('奉掌门法旨：自今日起，你名列外门长老，可参外门议事、传功授艺，并享长老月例。'),
          npc('宗门兴衰，不在一人一剑。往后外门弟子的修行与历练，也要多劳你费心了。'),
          sys('宗门身份已提升：外门长老。'),
        ]
      : isLianxu
        ? [
            npc('炼虚合道，举手投足皆能引动天地灵气。恭喜，从今日起你便是我宗内门长老。'),
            npc('不过，境界越高，肩上的因果越重。近日妖兽森林妖气异动，已有不少行商与弟子失踪。'),
            sys('一位身穿月白剑裙的女修越众而出，眉眼清亮，剑穗上系着一枚赤色妖丹。'),
            npc('我是云晚晴，奉宗门之命调查妖兽森林。此次妖兽数量异常，深处还有一头裂天妖王。'),
            npc('我正缺一位能正面压住妖王的剑修同行。你可愿与我走一趟？先清剿六只森林妖兽，再合力诛杀妖王。'),
          ]
        : elderLines[target] || [];
  const options = isLianxu
    ? [
        {
          label: '接受邀请，即刻前往妖兽森林',
          primary: true,
          action: (g, dlg) => {
            g.addFlag('sect_inner_elder');
            if ((g.state.side.beast_hunt || 0) === 0) g.state.side.beast_hunt = 1;
            g.state.counters.beastHuntKills = g.state.counters.beastHuntKills || 0;
            g.state.counters.beastKingSlain = g.state.counters.beastKingSlain || 0;
            dlg.close();
            g.finishRealmCeremony(45);
            g.enterBeastForest();
          },
        },
        {
          label: '我先准备一番，稍后再去找你',
          action: (g, dlg) => {
            g.addFlag('sect_inner_elder');
            g.notify('云晚晴会在宗门广场等你。', 'quest');
            dlg.close();
          },
        },
      ]
    : [{
        label: isYuanying ? '多谢诸位师兄' : isHuashen ? '谨领长老之位' : '谨领职衔',
        primary: true,
        action: (g, dlg) => {
          if (isHuashen) {
            g.addFlag('sect_outer_elder');
            g.notify('你已成为太虚剑宗外门长老。', 'level');
          }
          dlg.close();
        },
      }];
  return {
    npcId: isYuanying ? 'shen_mo' : isHuashen ? 'xuanji_laoren' : isLianxu ? 'yun_wanqing' : 'xuan_yang',
    ceremony: true,
    lines,
    options,
  };
}

function beastHuntScript(game) {
  const s = game.state;
  const p = s.side.beast_hunt || 0;
  if (p === 0) {
    return {
      npcId: 'yun_wanqing',
      lines: [
        npc('妖兽森林分外、中、内三层。外围是元婴级妖狼，中部有化神级魔猿与妖蟒，深处的裂天妖王已有炼虚级修为。'),
        npc('若愿同行，我可以直接以剑阵送你入林。任务只需清剿六只森林妖兽，并诛杀裂天妖王；量力而行，不必硬闯深处。'),
      ],
      options: [
        {
          label: '接受猎杀委托，进入妖兽森林', primary: true,
          action: (g, dlg) => {
            g.state.side.beast_hunt = 1;
            g.state.counters.beastHuntKills = 0;
            g.state.counters.beastKingSlain = 0;
            g.save();
            dlg.close();
            g.enterBeastForest();
          },
        },
        { label: '稍后再去', action: (_g, d) => d.close() },
      ],
    };
  }
  if (p === 1 || p === 2) {
    const kills = Math.min(6, s.counters.beastHuntKills || 0);
    const king = Boolean(s.counters.beastKingSlain);
    const ready = p === 2 || (kills >= 6 && king);
    return {
      npcId: 'yun_wanqing',
      lines: [
        npc(ready ? '妖丹上的气息已经散了。看来你已清剿足够的妖兽，也诛杀了裂天妖王。' : '林中妖气仍重，可是遇到了棘手的家伙？'),
        sys(`当前进度：森林妖兽 ${kills}/6；裂天妖王 ${king ? '已诛杀' : '未诛杀'}。`),
        npc(ready ? '回宗门复命吧。此次你出力最多，宗门的贡献与灵石报酬不会少。' : '若需再次入林，我可以送你过去。从南口也能自行返回山门。'),
      ],
      options: [
        ...(ready ? [{
          label: '交付猎杀任务', primary: true,
          action: (g, dlg) => {
            g.state.side.beast_hunt = 3;
            g.addLingshi(12000);
            g.addItem('dahuan_dan', 3);
            g.addItem('yaodan', 3);
            g.addFlag('beast_hunt_complete');
            g.notify('猎杀完成：灵石 +12000、大还丹 ×3、妖丹 ×3', 'level');
            g.save();
            dlg.close();
          },
        }] : []),
        {
          label: '再次进入妖兽森林',
          action: (g, dlg) => { dlg.close(); g.enterBeastForest(); },
        },
        { label: '我先休整', action: (_g, d) => d.close() },
      ],
    };
  }
  return {
    npcId: 'yun_wanqing',
    lines: [
      npc('裂天妖王已死，森林会安静好一阵子。此次同行，多谢你了。'),
      npc('日后若想再入林历练，随时可以来找我。外围与深林的妖兽仍在，只是不必再为委托所困。'),
    ],
    options: [
      { label: '再入森林历练', action: (g, dlg) => { dlg.close(); g.enterBeastForest(); } },
      { label: '告辞', action: (_g, d) => d.close() },
    ],
  };
}

function chaosGoldenCoreScript(game) {
  const s = game.state;
  const p = s.side.chaos || 0;
  const npcId = 'chaos_daoren';
  if (p >= 2 || s.flags.includes('chaos_golden_core')) {
    return {
      npcId,
      lines: [
        npc('混沌金丹既成，万法便有了归处。'),
        npc('此后你每次调动气血、灵力与攻防，金丹都会添上一分混沌之力。好自修行，莫负这场机缘。'),
        sys('混沌金丹已生效：气血、灵力、攻击、防御 +2%。'),
      ],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  if (p === 1) {
    if (game.chaosCoreReady()) {
      const overLevel = s.realm > 17;
      return {
        npcId,
        lines: [
          npc(overLevel ? '你已先行踏入金丹境，但任务因果尚未了结。也罢，此刻以混沌之力重铸金丹，仍可补上这场机缘。' : '筑基九重已圆满，气息沉稳。很好，就在此地盘膝坐下。'),
          sys('道人并指一点，周遭雾气倒卷，无数细小剑鸣汇入你的气海。'),
          npc('放开神识，守住本心。寻常金丹只凝一道，今日我要你纳万法于一炉，凝成混沌金丹。'),
          sys('灵力激荡之后，一枚缠绕着混沌色光晕的金丹缓缓成型。'),
          sys(s.realm === 17 ? '混沌金丹已成：境界踏入金丹一重，气血、灵力、攻击、防御 +2%。' : '混沌金丹重铸完成：气血、灵力、攻击、防御 +2%。'),
        ],
        options: [
          {
            label: '请前辈护法，凝成混沌金丹',
            primary: true,
            action: (g, dlg) => {
              if (g.completeChaosGoldenCore()) dlg.close();
            },
          },
          { label: '我再准备一下', action: (_g, d) => d.close() },
        ],
      };
    }
    const need = REALMS[17]?.need || 0;
    const progress = s.realm === 17 ? `当前修为 ${Math.min(s.exp || 0, need)} / ${need}` : `当前为 ${REALMS[s.realm]?.name || '筑基期'}，需修至筑基九重圆满`;
    return {
      npcId,
      lines: [
        npc('你已应下这场因果，但金丹尚未凝成。'),
        npc('记住：从现在起，筑基九重圆满后不可自行结丹，天地会将你的修为留在关口。你只需回到这里，我自会为你护法。'),
        sys(progress),
      ],
      options: [{ label: '我记下了', action: (_g, d) => d.close() }],
    };
  }
  const alreadyGoldenCore = (s.realm || 0) >= 18;
  return {
    npcId,
    lines: [
      npc('（一道半透明的人影立于冢中一角，仿佛已在此等候了无数岁月。）'),
      npc('小友，你身上的剑意很杂，却也正好适合走我这条路。'),
      npc('世间金丹多以一道法则为核，虽然纯粹，却也定下了上限。我这一脉所传，名为混沌金丹：纳阴阳、融万法，不拒诸般剑意。'),
      npc(alreadyGoldenCore
        ? '你已自行结丹，不过无妨。接下任务后，我可以混沌之力为你重铸金丹，无需散去现有修为。'
        : '若你愿意接下任务，筑基九重圆满之后便不能自行结丹，须回到剑冢内冢寻我。由我护法，替你凝成混沌金丹。'),
      npc('金丹一成，气血、灵力、攻击、防御皆可获得百分之二的永久增益。'),
    ],
    options: [
      {
        label: alreadyGoldenCore ? '愿求混沌金丹，请前辈为我重铸' : '愿求混沌金丹，请前辈传授',
        primary: true,
        action: (g, dlg) => {
          g.state.side.chaos = 1;
          g.notify('接取支线：混沌金丹（筑基九重圆满后回剑冢内冢凝丹）', 'quest');
          g.ui?.updateQuestTracker?.(g);
          g.save();
          dlg.close();
        },
      },
      { label: '容我再想想', action: (_g, d) => d.close() },
    ],
  };
}

function abaoQuest(game) {
  const s = game.state;
  if (s.side.abao === 0) {
    if (!game.isSideQuestAvailable('abao')) {
      return {
        npcId: 'a_bao',
        lines: [npc(game.isSideQuestExpired('abao') ? '大哥哥如今成了了不起的人啦。阿宝的纸鸢，就不耽误你啦。' : '谷里危险，大哥哥先忙正事吧。')],
        options: [{ label: '安慰阿宝', action: (_g, dlg) => dlg.close() }],
      };
    }
    return {
      npcId: 'a_bao',
      lines: [
        npc('大哥哥，你从竹溪谷来吗？'),
        npc('我的纸鸢挂在谷里了……阿娘不让我一个人进去。'),
        npc('就在谷口西边，一棵歪脖子竹上。你能帮我拿回来吗？'),
      ],
      options: [
        {
          label: '我帮你找',
          primary: true,
          action: (g, dlg) => {
            g.state.side.abao = 1;
            g.notify('接取支线：丢失的纸鸢', 'quest');
            dlg.close();
          },
        },
        { label: '改日再说', action: (_g, d) => d.close() },
      ],
    };
  }
  if (s.side.abao === 1) {
    if (game.itemCount('zhiyuan') > 0) {
      return {
        npcId: 'a_bao',
        lines: [
          npc('我的纸鸢！你真的找到了！'),
          sys('阿宝抱着纸鸢转了两圈，又想起什么，从怀里掏出一把灵石。'),
          npc('这是阿娘给我的，都给你。还有两瓶药，是爹留下的。'),
        ],
        options: [
          {
            label: '收下',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('zhiyuan', 1)) {
                g.state.side.abao = 2;
                g.addFlag('kite_found');
                g.addLingshi(30);
                g.addItem('huiqi_dan', 2);
                g.notify('获得 灵石 ×30、回气丹 ×2', 'item');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'a_bao',
      lines: [npc('纸鸢在谷口西边，一棵歪脖子竹上。大哥哥小心竹妖。')],
      options: [{ label: '我记下了', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'a_bao',
    lines: [npc('大哥哥，你看，纸鸢飞起来了！'), sys('阿宝在村口跑得满头是汗，纸鸢歪歪扭扭地掠过屋檐。')],
    options: [{ label: '小心些', action: (_g, d) => d.close() }],
  };
}

function zhangFlavor(game) {
  if (!hasFlag(game, 'sect_open') && game.state.stage >= 1) {
    return {
      npcId: 'zhang_shen',
      lines: [
        npc('要上山拜师？山路不好走，带点干粮。'),
        npc('竹溪谷那个苏姑娘是个好人，就是性子冷。你多让着些。'),
      ],
      options: [{ label: '多谢婶子', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'zhang_shen',
    lines: [npc('村里好久没这么热闹了。年轻人，慢点走，别摔着。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// ---------------- 慕言 ----------------
function muYanScript(game) {
  const s = game.state;
  if (s.stage === 5) {
    return {
      npcId: 'mu_yan',
      lines: [
        sys('一个锦衣青年摇着折扇站在药圃边，身后的仆从抬着几只药箱。'),
        npc('丹霞谷慕言。家父与贵宗有些往来，我常来走动。'),
        npc('你就是新入门的外门弟子？啧。资质平平的模样。也好，外门嘛，总要有人干活。'),
      ],
      options: [
        { label: '告辞', action: (_g, d) => d.close() },
      ],
    };
  }
  if (s.stage === 6) {
    return {
      npcId: 'mu_yan',
      lines: [
        npc('听闻药圃夜里遭了鼬妖？外门连一片药田都看不住。'),
        npc('我已知会长老，克扣外门本月月例——总要有人为这些损失负责。'),
        npc('你若不服，把鼬妖清干净再来说话。'),
      ],
      options: [{ label: '哼', action: (_g, d) => d.close() }],
    };
  }
  if (s.stage === 7) {
    return {
      npcId: 'mu_yan',
      lines: [
        sys('慕言的折扇停在了半空。'),
        npc('……鼬妖真让你清干净了？哼，算你走运。月例的事，我自会去说。'),
        npc('不过别得意。外门就是外门。'),
      ],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'mu_yan',
    lines: [npc('丹霞谷与贵宗的丹药生意，可不归外门管。让让。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// ---------------- 枯桐 ----------------
function kuTongScript(game) {
  if (game.state.stage === 7) {
    return {
      npcId: 'ku_tong',
      lines: [
        sys('藏经阁的门虚掩着。守阁的老仆立在门槛内，像一截枯木。'),
        npc('……'),
        sys('他看了看你，又看了看门内，侧身让开了半步。'),
        sys('阁中灯下摊着一本《太虚剑宗志》。三十年那一页，被人整页撕去，只剩页脚一行小字：'),
        sys('「冢非冢，剑非剑。」'),
        sys('页边另夹着一页残页，画着一式剑谱，笔锋锐利——「破云式」。'),
      ],
      options: [
        {
          label: '抄录此式',
          primary: true,
          action: (g, dlg) => {
            grantSkill(g, 'poyun_shi');
            g.setStage(8);
            dlg.playScript({
              npcId: 'ku_tong',
              lines: [
                sys('你提笔抄录。老仆忽然抬手，在你的纸上按了一下。'),
                npc('……慢。'),
                sys('他比划了一个收势的动作。你依样改了三处，剑势豁然顺畅。'),
                sys('老人重新阖上书册，目送你出门，掩上了门。'),
              ],
              options: [{ label: '多谢老丈', action: (_g2, d2) => d2.close() }],
            });
          },
        },
        { label: '只是随便看看', action: (_g, d) => d.close() },
      ],
    };
  }
  return {
    npcId: 'ku_tong',
    lines: [sys('守阁的老仆看了你一眼，没有说话。他的眼睛像两口深井。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// ---------------- 玄阳真人 ----------------
function suFarewell(game) {
  return {
    npcId: 'su_qingyue',
    lines: [
      sys('苏清月将药篓背起，见你走来，便知道你已得了宗主授意。'),
      npc('这么快就要走了？山下的路，可没剑冢里那么清净。'),
      me('宗主命我下山游历，追查提灯人的余党。'),
      npc('她果然还在找……'),
      sys('苏清月沉默片刻，从腕上解下一枚红色平安结，塞进你手里。'),
      npc('若见着我姐……把这个给她。告诉她，我还在竹溪谷等她。'),
      npc('别弄丢了。它可比你的命金贵。'),
    ],
    options: [
      // 「奉命下山」阶段独有：此时方可邀苏清月同行
      ...(hasFlag(game, 'companion_su')
        ? []
        : [
            {
              label: '邀清月同行下山',
              primary: true,
              action: (g, dlg) => {
                g.addFlag('companion_su');
                g.joinCompanion('su_qingyue');
                grantItem(g, 'pingan_jie', 1);
                g.addFlag('down_mountain');
                g.addFlag('youli_open');
                g.setStage(22);
                g.notify('苏清月加入了队伍（医师）。她会在战斗中为同伴疗伤。', 'quest');
                g.notify('任务更新：从青云村南门前往临江城', 'quest');
                dlg.close();
              },
            },
          ]),
      {
        label: '收好平安结，告辞',
        primary: hasFlag(game, 'companion_su'),
        action: (g, dlg) => {
          grantItem(g, 'pingan_jie', 1);
          g.addFlag('down_mountain');
          g.addFlag('youli_open');
          g.setStage(22);
          g.notify('任务更新：从青云村南门前往临江城', 'quest');
          dlg.close();
        },
      },
    ],
  };
}

function xuanYangScript(game) {
  if (game.state.stage === 20) {
    return {
      npcId: 'xuan_yang',
      lines: [
        sys('玄阳真人转过身，第一次正眼看你。'),
        npc('提灯人已伏诛，可魂灯教经营多年，山下未必只有一盏引魂灯。'),
        npc('你既烧得第一盏，便替宗门走下去。看看那些灯，究竟还照着谁。'),
        me('晚辈领命。'),
        npc('持山门令下山，先往临江。三十年前失踪的剑修，最后现身便在那里。'),
        npc('临行前，去竹溪谷看看清月吧。那孩子……也有她的牵挂。'),
        sys('获得【山门令】。游历之路已开启。'),
      ],
      options: [
        {
          label: '领命，前去辞行',
          primary: true,
          action: (g, dlg) => {
            grantItem(g, 'shanmen_ling', 1);
            g.addFlag('down_mountain_order');
            g.setStage(21);
            g.notify('任务更新：回竹溪谷向苏清月辞行', 'quest');
            dlg.close();
          },
        },
      ],
    };
  }
  if (game.state.stage === 17) {
    return {
      npcId: 'xuan_yang',
      lines: [
        sys('大殿前的老人负手而立。他没有回头，却先开了口。'),
        npc('剑鸣止息的那一夜，老夫便出来了。三十年不曾看的夜，原来是这样的。'),
        npc('你便是问剑之人。抬起头来——老夫只问你一句：'),
        npc('冢里的那盏青灯，你碰了没有？'),
        me('前辈也知道那盏灯？'),
      ],
      options: [
        {
          label: '回禀宗主',
          primary: true,
          action: (g, dlg) => {
            g.setStage(18);
            dlg.playScript({
              npcId: 'xuan_yang',
              lines: [
                sys('玄阳真人闭了闭眼。'),
                npc('三十年前，幽冥剑宗余孽潜入剑冢，欲夺「太虚」剑意。剑魄暴起，七十二弟子随老夫封冢。'),
                npc('三十九人出来。余孽虽诛，却有一盏「引魂灯」遗落冢中——三十年吸食亡者残魂。'),
                npc('你既见着它，便是它醒了。它背后的教徒，也会循着剑冢的气味来。'),
                npc('老夫失察三十年。这一次，不能再让山下的百姓替剑宗还债。'),
                npc('你既有问剑之缘，这盏灯，便由你去追。'),
              ],
              options: [
                {
                  label: '领命',
                  action: (g2, d2) => {
                    g2.addFlag('lamp_truth');
                    g2.setStage(19);
                    d2.playScript({
                      npcId: 'xuan_yang',
                      lines: [
                        npc('好。入夜之后，多加戒备。'),
                        npc('他们来时，不会敲山门。'),
                        sys('（入夜后，山门前或有变故。可打坐等候夜深。）'),
                      ],
                      options: [{ label: '领命', action: (_g3, d3) => d3.close() }],
                    });
                  },
                },
              ],
            });
          },
        },
      ],
    };
  }
  return {
    npcId: 'xuan_yang',
    lines: [
      npc('山门永远向你敞开。若遇见提灯人的余党，切记先保全自己。'),
      npc('剑冢封了三十年——你以为烧完一盏灯，就再没有人提灯了么？'),
      npc('此事需往山下查。临江城鱼龙混杂，或许能找到第一条线索。'),
    ],
    options: [{ label: '告退', action: (_g, d) => d.close() }],
  };
}

// ---------------- 剑魄 ----------------
function bossIntro(game) {
  return {
    npcId: 'jianpo',
    lines: [
      sys('冢中万剑齐鸣。一道没有形体的剑意悬在半空，剑尖缓缓压下。'),
      npc('……你也是来取剑的？'),
      npc('三百年了。主人说，剑在人在。可他人早没了，剑还在这里。'),
      me('我来断这执念。'),
      npc('好。那就让我看看，你的剑心够不够硬。'),
    ],
    options: [
      {
        label: '拔剑',
        primary: true,
        action: (g, dlg) => {
          dlg.close();
          g.beginBossFight();
        },
      },
      {
        label: '再准备一下',
        action: (_g, dlg) => dlg.close(),
      },
    ],
  };
}

// ---------------- 妖市狐妖 · 同心锁（隐藏支线：镜中故人） ----------------
function foxLockScript(game) {
  const s = game.state;
  if (s.side.foxlock >= 2) {
    return {
      npcId: 'hu_yao_afei',
      lines: [
        npc('镜里的他笑了。三百年了，我头一回看清他的眉眼。'),
        npc('同心锁你们收好。世间的聚散不由人，但同心的人，刀山也拆不散。'),
        npc('若有一日你们也要分离……别学我，把回忆吊在镜子上过日子。'),
      ],
      options: [{ label: '辞别阿绯', action: (_g, d) => d.close() }],
    };
  }
  if (s.side.foxlock === 1) {
    if (game.itemCount('gujing') > 0) {
      return {
        npcId: 'hu_yao_afei',
        lines: [
          npc('这是……他的遗镜。你当真把它赎回来了。'),
          npc('那年界河起大雾，渡船只有一个人的位子。他说妖市凶险，把我推上船，自己回身去挡追兵。'),
          npc('我等了他三百年。记忆坊的账一月一段记忆地扣，扣到九尾只剩一条——镜子就快照不出他了。'),
          sys('阿绯把遗镜贴在眉心。镜光亮起，雾中映出一个背剑的凡人少年，正回头笑着唤她的名字。'),
          npc('原来他一直没走。他留在了雾里，也留在了镜子里。'),
          npc('这一对同心锁，是他当年托人打的，本想等雾散了送我。如今……我替他送出去。'),
          sys('阿绯将一对相扣的古铜锁放进你手中。轻轻一碰，锁身发出清越的鸣响。'),
          npc('去寻那个与你同心的人吧。同心者，伤力倍之——这是他用命教我的道理。'),
        ],
        options: [
          {
            label: '郑重收下',
            primary: true,
            action: (g, dlg) => {
              g.removeItem('gujing', 1);
              g.state.side.foxlock = 2;
              g.addFlag('fox_love_story');
              g.addItem('tongxin_lock', 1);
              g.notify('完成隐藏支线「镜中故人」，获得 同心锁 ×1（一对）', 'item');
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'hu_yao_afei',
      lines: [
        npc('忆镜婆那里锁着他的遗镜。她说，赎一段旧忆，要押一段自己的记忆。'),
        npc('我押了三百年，押到快忘了自己是谁。'),
        npc('若你肯替我赎回它……这对锁，本就该有新的主人。'),
      ],
      options: [{ label: '我这就去', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'hu_yao_afei',
    lines: [
      npc('客人，要买记忆，还是卖记忆？'),
      sys('狐妖的九条尾巴垂在灯影里，八条黯淡如灰，只剩一条还泛着微光。'),
      npc('我不买也不卖。我只是每天来，用一段记忆，换看一眼镜子里的那个人。'),
      npc('他是个人族剑客。界河起雾那晚，渡船只剩一个人的位子，他把我推上船，自己没回来。'),
      npc('妖市的人笑我痴，说凡人如朝露，妖不该为一个朝露荒废三百年。'),
      npc('可若连他都不记得了，这世上就真的没有人记得——曾有人肯为一个妖，死在雾里。'),
    ],
    options: [
      {
        label: '我愿帮你赎回那段记忆',
        primary: true,
        action: (g, dlg) => {
          g.state.side.foxlock = 1;
          g.notify('解锁隐藏支线：镜中故人', 'quest');
          dlg.close();
        },
      },
      { label: '静静听完，悄悄离开', action: (_g, d) => d.close() },
    ],
  };
}

function yiJingPoScript(game) {
  const s = game.state;
  if (s.side.foxlock === 1 && !game.itemCount('gujing')) {
    return {
      npcId: 'yi_jing_po',
      lines: [
        npc('你要替那只狐狸赎人？'),
        npc('她的账押了三百年：一月一段记忆，付到如今，九尾只剩一条。'),
        npc('遗镜可以给你。但记忆坊有规矩——赎一段旧忆，须押一段你自己的。'),
        sys('忆镜婆指向铜镜深处。雾里隐约有渡口、灯火，和一个背剑的少年。'),
        npc('想清楚。押出去的记忆，可赎不回来。'),
      ],
      options: [
        {
          label: '我愿以记忆作押',
          primary: true,
          action: (g, dlg) => {
            g.addItem('gujing', 1);
            g.notify('押上一段旧忆，取得 故人遗镜 ×1', 'item');
            dlg.close();
          },
        },
        { label: '再想想', action: (_g, d) => d.close() },
      ],
    };
  }
  return {
    npcId: 'yi_jing_po',
    lines: [npc('铜镜能看往事，不能替你活。'), npc('有些账，是一段一段记忆押出来的。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// ---------------- 狼王谷白尾狐妖 · 支线「雾夜狐歌」 ----------------
function wanHeScript(game) {
  const s = game.state;
  if (s.side.wanhe >= 2) {
    if (s.party.members.includes('su_wanhe')) {
      return {
        npcId: 'su_wanhe',
        lines: [
          npc('狼谷的雾散了。头一回有人肯为我讨回公道，还肯让我跟在后面。'),
          npc('我会努力跟上你们的脚步——用狐火，用那条还没白的尾巴。'),
        ],
        options: [{ label: '一起走', action: (_g, d) => d.close() }],
      };
    }
    return {
      npcId: 'su_wanhe',
      lines: [
        npc('我要走了。去南边看看——他没能看过的春天。'),
        npc('愿你被人记住，就像你记住了我一样。'),
      ],
      options: [{ label: '道别', action: (_g, d) => d.close() }],
    };
  }
  if (s.side.wanhe === 1) {
    if (s.flags.includes('wanhe_tyrant_slain')) {
      return {
        npcId: 'su_wanhe',
        lines: [
          npc('灰鬃狼霸……死了？'),
          sys('她怔了很久，久到雾都漫过脚踝。'),
          npc('三百年前的雪夜，我把最后一口暖意渡给一只冻僵的白狼崽。'),
          npc('他长大后成了狼主之子。如今，他连我是谁都认不出了。'),
          npc('不……也许他认得。狼低下头的那一瞬，眼睛是在哭的。'),
          npc('恩情救不回狼性，狼性也终究吞不掉恩情。这一段，两清了。'),
          npc('旅人，谢谢你。九尾白了七条，还剩两条——还够我再看一场人间灯火。'),
        ],
        options: [
          {
            label: '请她与你同行',
            primary: true,
            action: (g, dlg) => {
              if (!g.state.party.members.includes('su_wanhe')) g.state.party.members.push('su_wanhe');
              if (!g.state.party.active.includes('su_wanhe')) g.state.party.active.push('su_wanhe');
              g.state.party.levels = g.state.party.levels || {};
              if (!Number.isInteger(g.state.party.levels.su_wanhe)) g.state.party.levels.su_wanhe = g.state.realm || 0;
              g.addFlag('wanhe_joined');
              g.state.side.wanhe = 2;
              g.notify('苏婉禾加入了队伍。', 'quest');
              dlg.close();
            },
          },
          {
            label: '放她自己走',
            primary: true,
            action: (g, dlg) => {
              g.addFlag('wanhe_freed');
              g.state.side.wanhe = 2;
              g.state.lingshi += 600;
              g.notify('苏婉禾赠你 600 灵石，转身走进了雾里。', 'quest');
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'su_wanhe',
      lines: [
        npc('灰鬃狼霸盘踞在狼主巢。每逢月圆，他都要我交出一缕修为。'),
        npc('我救过他一命。可狼记仇不记恩——狼群说，妖的修为，本就该归狼。'),
        npc('若你要动手……不必为他们哀伤。他们早不记得雪夜里那一点暖了。'),
      ],
      options: [
        {
          label: '替她讨回公道',
          primary: true,
          action: (g, dlg) => {
            dlg.close();
            g.beginWanheFight();
          },
        },
        { label: '再等等', action: (_g, d) => d.close() },
      ],
    };
  }
  return {
    npcId: 'su_wanhe',
    lines: [
      npc('……你是人族？狼谷的雾里，很少有活人走到这里。'),
      sys('狐妖只有两条尾巴还泛着光。她抱着膝坐在石头上，像是已经坐了很多年。'),
      npc('三百年前的雪夜，我在山道边救过一只冻僵的白狼崽，把最后一点暖意渡给了他。'),
      npc('后来狼群占了谷。领头的灰鬃狼霸，就是他长大的样子——高高壮壮，眼睛却还是雪夜里那双。'),
      npc('他不认我。狼群说：妖的修为，本就该归狼。每逢月圆，我得交出一缕修为。'),
      npc('我逃出去过。可外面没有雪，也没有人记得那只狼崽曾温过我的手。'),
      npc('旅人，你说可笑吗？我救了狼，狼却在等着我死。'),
    ],
    options: [
      {
        label: '我愿帮你讨回公道',
        primary: true,
        action: (g, dlg) => {
          g.state.side.wanhe = 1;
          g.notify('接取支线任务：雾夜狐歌', 'quest');
          dlg.close();
        },
      },
      { label: '爱莫能助，告辞', action: (_g, d) => d.close() },
    ],
  };
}

// ---------------- 皇城支线：百工坊的炉料 / 拍卖堂的托（鲁九） ----------------
function capLuJiuScript(game) {
  const s = game.state;
  // 拍卖堂的托：替金算盘带话
  if ((s.side.cap_auction || 0) === 1 && !hasFlag(game, 'cap_auction_asked')) {
    return {
      npcId: 'cap_lu_jiu',
      lines: [
        npc('金算盘让你来的？他那张嘴，从来不肯把话说全。'),
        sys('你把金算盘的原话一字不差地转述。鲁九听完，在铁砧上敲了三下。'),
        npc('告诉他：三年前那口旧炉，我早换过了。东西不在我这儿。'),
        npc('他知道我说的是哪一口。'),
      ],
      options: [
        {
          label: '记下了',
          primary: true,
          action: (g, dlg) => {
            g.addFlag('cap_auction_asked');
            g.notify('鲁九的话已记下，回拍卖堂复命', 'quest');
            dlg.close();
          },
        },
      ],
    };
  }
  if ((s.side.cap_forge || 0) === 0) {
    if (!game.isSideQuestAvailable('cap_forge')) {
      return {
        npcId: 'cap_lu_jiu',
        lines: [npc(game.isSideQuestExpired('cap_forge') ? '炉料的事你早已过了要操心的年月。' : '炉子还没到要补料的时候，你先忙正事。')],
        options: [{ label: '告辞', action: (_g, d) => d.close() }],
      };
    }
    return {
      npcId: 'cap_lu_jiu',
      lines: [
        npc('来买还是来打？先说清楚，我这儿不赊账。'),
        sys('百工坊东跨院炉火正旺，丹房、阵阁、剑庐三处分列。'),
        npc('不过你来得巧——剑庐昨夜炸了一炉，炉衬的玄铁缺了三块。'),
        npc('帮我凑三块玄铁，我教你一手淬火的老法子，保你兵器经用。'),
      ],
      options: [
        {
          label: '我去凑料',
          primary: true,
          action: (g, dlg) => {
            g.state.side.cap_forge = 1;
            g.notify('接取支线：百工坊的炉料', 'quest');
            dlg.close();
          },
        },
        { label: '再看看', action: (_g, d) => d.close() },
      ],
    };
  }
  if ((s.side.cap_forge || 0) === 1) {
    if (game.itemCount('xuantie') >= 3) {
      return {
        npcId: 'cap_lu_jiu',
        lines: [
          npc('三块，一块不少。成色也行。'),
          sys('鲁九把玄铁丢进炉膛，火色由红转青。他抓过你的剑，在火里走了三趟。'),
          npc('成了。剑脊硬了一分，刃口反倒更韧。'),
          sys('你的兵器淬火成功，攻击 +2。'),
        ],
        options: [
          {
            label: '多谢坊主',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('xuantie', 3)) {
                g.state.side.cap_forge = 2;
                g.state.weaponBonus += 2;
                g.addLingshi(150);
                g.addQuestExp(120);
                g.notify('淬火完成：攻击 +2，灵石 +150', 'level');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_lu_jiu',
      lines: [npc(`玄铁三块，你才带来 ${Math.min(game.itemCount('xuantie'), 3)} 块。东市有卖，野地里也捡得到。`)],
      options: [{ label: '再去看看', action: (_g, d) => d.close() }],
    };
  }
  return null;
}

// ---------------- 皇城支线：药铺的急单（沈娘子） ----------------
function capShenScript(game) {
  const s = game.state;
  if ((s.side.cap_herb || 0) === 0) {
    if (!game.isSideQuestAvailable('cap_herb')) return null;
    return {
      npcId: 'cap_shen',
      lines: [
        npc('来得正好。南市昨夜塌了一面墙，压伤七个短工。'),
        npc('金疮药够用，缺的是凝露灵草——急火熬伤，非它不可。'),
        npc('四株。你要是肯跑一趟，药钱我照付。'),
      ],
      options: [
        {
          label: '我去采',
          primary: true,
          action: (g, dlg) => {
            g.state.side.cap_herb = 1;
            g.notify('接取支线：药铺的急单', 'quest');
            dlg.close();
          },
        },
        { label: '稍后再说', action: (_g, d) => d.close() },
      ],
    };
  }
  if ((s.side.cap_herb || 0) === 1) {
    if (game.itemCount('lingcao') >= 4) {
      return {
        npcId: 'cap_shen',
        lines: [
          npc('四株，露气还没散。是个会采药的。'),
          sys('沈娘子把灵草捣成泥，混进药汤。药炉上腾起一层白雾。'),
          npc('这炉药下去，七个人今夜就能睡安稳觉。'),
          npc('拿着，两枚培元丹。别推，我从不欠人情。'),
        ],
        options: [
          {
            label: '收下',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('lingcao', 4)) {
                g.state.side.cap_herb = 2;
                g.addLingshi(120);
                g.addItem('peiyuan_dan', 2);
                g.addQuestExp(100);
                g.notify('急单完成：灵石 +120，培元丹 ×2', 'item');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_shen',
      lines: [npc(`凝露灵草四株，你有 ${Math.min(game.itemCount('lingcao'), 4)} 株。竹溪谷、临江药铺都买得到。`)],
      options: [{ label: '这就去', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'cap_shen',
    lines: [npc('那七个短工都下地了。你这人，办事利落。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// ---------------- 皇城支线：更夫的灯油（老柯） ----------------
function capKeScript(game) {
  const s = game.state;
  if ((s.side.cap_oil || 0) === 0) {
    if (!game.isSideQuestAvailable('cap_oil')) return null;
    return {
      npcId: 'cap_lao_ke',
      lines: [
        npc('打更三十年，就靠手里这盏灯。灯一灭，人心就慌。'),
        npc('近来灯油不顶用，风一吹就发绿。老辈说，油里掺些妖丹粉，能压邪气。'),
        npc('三颗妖丹，磨成粉掺进去，我这条街能亮到天亮。'),
      ],
      options: [
        {
          label: '我替你寻',
          primary: true,
          action: (g, dlg) => {
            g.state.side.cap_oil = 1;
            g.notify('接取支线：更夫的灯油', 'quest');
            dlg.close();
          },
        },
        { label: '改日再说', action: (_g, d) => d.close() },
      ],
    };
  }
  if ((s.side.cap_oil || 0) === 1) {
    if (game.itemCount('yaodan') >= 3) {
      return {
        npcId: 'cap_lao_ke',
        lines: [
          npc('三颗，颗颗都沉。好东西。'),
          sys('老柯把妖丹磨成细粉，抖进灯油。灯焰“腾”地立直，绿光褪尽，只剩暖黄。'),
          npc('亮了。这么多年头一回，灯亮得这么定。'),
          npc('这枚凝神丹你拿着，夜里走神的时候用得上。'),
        ],
        options: [
          {
            label: '多谢',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('yaodan', 3)) {
                g.state.side.cap_oil = 2;
                g.addLingshi(180);
                g.addItem('ningshen_dan', 1);
                g.addQuestExp(140);
                g.notify('灯油调好：灵石 +180，凝神丹 ×1', 'item');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_lao_ke',
      lines: [npc(`妖丹三颗，你手头只有 ${Math.min(game.itemCount('yaodan'), 3)} 颗。城外妖物身上都有。`)],
      options: [{ label: '我再去寻', action: (_g, d) => d.close() }],
    };
  }
  return null;
}

// ---------------- 皇城支线：宫墙下的旧甲（雷九） ----------------
function capLeiScript(game) {
  const s = game.state;
  if ((s.side.cap_armor || 0) === 0) {
    if (!game.isSideQuestAvailable('cap_armor')) return null;
    return {
      npcId: 'cap_lei_jiu',
      lines: [
        npc('看什么？这甲旧是旧，可它替我挡过三刀。'),
        sys('他拍了拍胸前的甲片，两块空着的铆孔露出来，风一过就响。'),
        npc('缺两块甲片，配了三年没配上。玄铁两块，妖丹两颗——铁做骨，丹做魂。'),
      ],
      options: [
        {
          label: '我替你配齐',
          primary: true,
          action: (g, dlg) => {
            g.state.side.cap_armor = 1;
            g.notify('接取支线：宫墙下的旧甲', 'quest');
            dlg.close();
          },
        },
        { label: '改日再说', action: (_g, d) => d.close() },
      ],
    };
  }
  if ((s.side.cap_armor || 0) === 1) {
    if (game.itemCount('xuantie') >= 2 && game.itemCount('yaodan') >= 2) {
      return {
        npcId: 'cap_lei_jiu',
        lines: [
          npc('真齐了……行，是个肯把话当话的人。'),
          sys('雷九把玄铁烧红、锤扁，妖丹化汁淬火。两块新甲片扣上去，严丝合缝。'),
          npc('穿上它，走路就不响了。'),
          sys('他解下一根旧甲绦递给你，缠在剑柄上——握剑时手上多一分稳。'),
        ],
        options: [
          {
            label: '收下甲绦',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('xuantie', 2) && g.removeItem('yaodan', 2)) {
                g.state.side.cap_armor = 2;
                g.state.weaponBonus += 3;
                g.addLingshi(220);
                g.addQuestExp(180);
                g.notify('旧甲复原：攻击 +3，灵石 +220', 'level');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_lei_jiu',
      lines: [npc(`玄铁 ${Math.min(game.itemCount('xuantie'), 2)}/2，妖丹 ${Math.min(game.itemCount('yaodan'), 2)}/2。不急，我等了三年了。`)],
      options: [{ label: '我尽快', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'cap_lei_jiu',
    lines: [npc('甲补好了，走路不响，夜里反而听得见更声。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// ---------------- 皇城支线：拍卖堂的托（金算盘） ----------------
function capJinScript(game) {
  const s = game.state;
  if ((s.side.cap_auction || 0) === 0) {
    if (!game.isSideQuestAvailable('cap_auction')) return null;
    return {
      npcId: 'cap_jin',
      lines: [
        npc('客人是来拍东西，还是来卖东西？'),
        sys('金算盘拨了一下算珠，忽然停手。'),
        npc('也罢，先说件私事。百工坊东跨院，三年前烧过一口旧炉，外头传是我拍出去的。'),
        npc('这话我不能亲口去问鲁九，一开口就成了生意。你替我问一句：那口旧炉，还在不在？'),
      ],
      options: [
        {
          label: '我去带话',
          primary: true,
          action: (g, dlg) => {
            g.state.side.cap_auction = 1;
            g.notify('接取支线：拍卖堂的托', 'quest');
            dlg.close();
          },
        },
        { label: '这事与我无关', action: (_g, d) => d.close() },
      ],
    };
  }
  if ((s.side.cap_auction || 0) === 1) {
    if (hasFlag(game, 'cap_auction_asked')) {
      return {
        npcId: 'cap_jin',
        lines: [
          npc('他说换过了……不在他那儿。'),
          sys('金算盘沉默了一会儿，把算珠一颗颗归位。'),
          npc('那就好。那口炉若是还在，我这些年拍出去的账，有一笔就说不清了。'),
          npc('这三百灵石不算谢礼，算我买一个安心。'),
        ],
        options: [
          {
            label: '收下',
            primary: true,
            action: (g, dlg) => {
              g.state.side.cap_auction = 2;
              g.addLingshi(300);
              g.addQuestExp(260);
              g.notify('一句话送到：灵石 +300', 'item');
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_jin',
      lines: [npc('话还没带到？东跨院就在长街尽头，鲁九的火气比炉火还旺。')],
      options: [{ label: '这就去', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'cap_jin',
    lines: [npc('安心这东西，比任何一件奇珍都贵。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

// ---------------- 皇城：退役枪教头霍山河（可邀同行） ----------------
function huoShanheScript(game) {
  const s = game.state;
  if (s.party.members.includes('huo_shanhe')) {
    return {
      npcId: 'huo_shanhe',
      lines: [
        npc('行伍里的规矩：吃饭前先看四周。闯荡江湖也一样。'),
        npc('你背后有人看着，放心往前走。'),
      ],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  if (s.stage < 24) {
    return {
      npcId: 'huo_shanhe',
      lines: [
        npc('小娃娃，脚下功夫没练稳，别往皇城的深水里趟。'),
      ],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'huo_shanhe',
    lines: [
      sys('校场边的老人收枪而立，衣角虽旧，腰背笔直。'),
      npc('我看你走路带风，出手有章法——是行过伍，还是闯过荡？'),
      npc('皇城太平，我这杆枪三十年没喝过血。老骨头闲得发慌。'),
      npc('你要走的路若是刀山，捎上我。金吾卫的枪，还没生锈。'),
    ],
    options: [
      {
        label: '邀他同行',
        primary: true,
        action: (g, dlg) => {
          g.addFlag('companion_huo');
          g.joinCompanion('huo_shanhe');
          dlg.playScript({
            npcId: 'huo_shanhe',
            lines: [
              npc('好！这就当我告老还乡——乡在路上。'),
              sys('霍山河加入了队伍（枪客）。他将持枪为你破开正面之敌。'),
            ],
            options: [{ label: '同行', action: (_gg, d) => d.close() }],
          });
        },
      },
      { label: '再想想', action: (_g, d) => d.close() },
    ],
  };
}

// ---------------- 南疆十万大山：蛊寨猎手岑霄（可邀同行） ----------------
function cenXiaoScript(game) {
  const s = game.state;
  if (s.party.members.includes('cen_xiao')) {
    return {
      npcId: 'cen_xiao',
      lines: [
        npc('进山带一人，出山带两人。这就是同袍。'),
        npc('前面蛊雾重，跟着我的脚印走。'),
      ],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  if (s.stage < 35) {
    return {
      npcId: 'cen_xiao',
      lines: [
        npc('雾还没散。你这时候进山，祖灵也护不住。'),
      ],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'cen_xiao',
    lines: [
      sys('雾林边的高个青年背着一篓竹蛊，正把毒虫一只只分拣进陶罐。'),
      npc('你身上没有血腥气，毒物才没围上来。山里规矩，先记着。'),
      npc('蛊寨的人手不够，我一个人清不了三道雾林的蛊巢。'),
      npc('你要是肯往深处走，我跟你搭伙。你的剑开路，我的蛊殿后。'),
    ],
    options: [
      {
        label: '邀他同行',
        primary: true,
        action: (g, dlg) => {
          g.addFlag('companion_cen');
          g.joinCompanion('cen_xiao');
          dlg.playScript({
            npcId: 'cen_xiao',
            lines: [
              npc('行。祖灵看着呢，说出去的话不能收。'),
              sys('岑霄加入了队伍（蛊师）。他以蛊为兵，毒雾灼敌之余还能为主角回护灵力。'),
            ],
            options: [{ label: '同行', action: (_gg, d) => d.close() }],
          });
        },
      },
      { label: '再想想', action: (_g, d) => d.close() },
    ],
  };
}

// ---------------- 皇城隐藏支线：想闯荡江湖的公主（凌霜） ----------------
function princessScript(game) {
  const s = game.state;
  const p = s.side.princess || 0;
  if (p === 1) {
    return {
      npcId: 'zhao_ning',
      lines: [
        npc('宫墙外原来这么大。我以前只从墙头看，看到的最远也就是灯市。'),
        npc('下次路过皇城，带我去看灯市吧——这回我想站在人群里看。'),
      ],
      options: [{ label: '一定', action: (_g, d) => d.close() }],
    };
  }
  if (p === 2) {
    return {
      npcId: 'zhao_ning',
      lines: [
        npc('你回来了。墙外的路，走得还好么？'),
        npc('我不怨你。宫墙外的路本来也不该有人替我走。'),
        npc('……只是你若哪天路过，记得同我说说外面的事。'),
      ],
      options: [{ label: '我会的', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'zhao_ning',
    lines: [
      sys('一个穿素色衣裙的姑娘从宫墙阴影里快步走来，拦在你面前。'),
      npc('别声张——我不是逃出来玩的。'),
      npc('我叫凌霜。宫里的人从没走出过这道墙，我想去看看外面的江湖。'),
      npc('你会走路，会打怪，会看人。带上我，我不拖后腿。'),
      npc('……当然，你要是不肯，我也不勉强。'),
    ],
    options: [
      {
        label: '带你走',
        primary: true,
        action: (g, dlg) => {
          g.state.side.princess = 1;
          g.joinCompanion('zhao_ning');
          g.notify('凌霜加入了队伍。', 'quest');
          dlg.playScript({
            npcId: 'zhao_ning',
            lines: [
              npc('真的？那我这就走——宫里头的事，等我回来再说。'),
              sys('她把一枚宫牌塞进袖口，跟在你身后半步，像怕被人认出来。'),
              npc('先说好，我不认路。你走哪儿，我跟哪儿。'),
            ],
            options: [{ label: '走吧', action: (_gg, d) => d.close() }],
          });
        },
      },
      {
        label: '我不能带你',
        primary: true,
        action: (g, dlg) => {
          g.state.side.princess = 2;
          g.notify('你婉拒了凌霜。', 'quest');
          dlg.playScript({
            npcId: 'zhao_ning',
            lines: [
              npc('……我明白。'),
              npc('宫墙外的路，本来也不该有人替我走。'),
              sys('她退回墙影里，站得笔直，像一株被风吹不动的花。'),
            ],
            options: [{ label: '告辞', action: (_gg, d) => d.close() }],
          });
        },
      },
      { label: '稍后再说', action: (_g, d) => d.close() },
    ],
  };
}

// ---------------- 皇城支线：宫墙下的旧灯（宫墙守卫韩七） ----------------
function capHanScript(game) {
  const s = game.state;
  const p = s.side.princess || 0;
  if (p < 1) {
    return {
      npcId: 'cap_hanshi',
      lines: [npc('宫墙以内不是闲人走的地方。要逛，往东市去。')],
      options: [{ label: '告辞', action: (_g, d) => d.close() }],
    };
  }
  const q = s.side.pri_letter || 0;
  if (q === 0) {
    if (p === 1) {
      return {
        npcId: 'cap_hanshi',
        lines: [
          npc('你就是带公主出宫的那位？她临走托我带句话。'),
          npc('宫墙西角埋着她母亲留下的一盏旧灯。她如今走不开，想请你替她取回来。'),
          npc('墙根下有块松动的砖，你去了就知道。'),
        ],
        options: [
          {
            label: '我去取灯',
            primary: true,
            action: (g, dlg) => {
              g.state.side.pri_letter = 1;
              g.notify('接取支线：宫墙下的旧灯', 'quest');
              dlg.close();
            },
          },
          { label: '稍后再说', action: (_g, d) => d.close() },
        ],
      };
    }
    return {
      npcId: 'cap_hanshi',
      lines: [
        npc('凌霜公主明日出阁，和亲的车队已经候在宫门外了。'),
        npc('她托我把这个交给你——她说，宫墙下路过的人里，只有你没有骗她。'),
        npc('宫墙西角有她母亲的一盏旧灯。你若有心，替她取回来吧。'),
      ],
      options: [
        {
          label: '我去看看',
          primary: true,
          action: (g, dlg) => {
            g.state.side.pri_letter = 1;
            g.notify('接取支线：宫墙下的旧灯', 'quest');
            dlg.close();
          },
        },
        { label: '不必了', action: (_g, d) => d.close() },
      ],
    };
  }
  if (q === 1) {
    if (hasFlag(game, 'pri_lamp_taken')) {
      return {
        npcId: 'cap_hanshi',
        lines: [
          npc('取回来了？灯罩上有个「霜」字——是了，就是这盏。'),
          sys(p === 1
            ? '韩七把灯放进怀里，郑重抱拳：“我会亲手交到公主手上。”'
            : '韩七沉默片刻：“车队还没走远。我这就送过去。”'),
        ],
        options: [
          {
            label: p === 1 ? '有劳' : '替我送她',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('zhaoning_deng', 1)) {
                g.state.side.pri_letter = 2;
                if (p === 1) {
                  g.addLingshi(400);
                  g.state.weaponBonus += 4;
                  g.addQuestExp(300);
                  g.addItem('ningshen_dan', 2);
                  g.notify('旧灯已交回：攻击 +4，灵石 +400', 'level');
                } else {
                  g.addLingshi(150);
                  g.addQuestExp(100);
                  g.notify('旧灯已送出：灵石 +150', 'item');
                }
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_hanshi',
      lines: [npc('灯在宫墙西角的墙根下，砖是松的。走夜路小心些。')],
      options: [{ label: '这就去', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'cap_hanshi',
    lines: [
      npc(p === 1 ? '公主捎话回来，说她很好，还说灯亮着。' : '车队走了。她没哭，只在车上回头看了一眼宫墙。'),
    ],
    options: [{ label: '知道了', action: (_g, d) => d.close() }],
  };
}

// ---------------- 皇城南城：老宅一带的支线与传闻 ----------------
function capZhouScript(game) {
  return {
    npcId: 'cap_zhou_fuzi',
    lines: [
      npc('皇城有三处地方，读书人该知道。'),
      npc('东城百工坊，兵器丹药都能亲手做；南市长街，消息比货多；北面镇邪司，旧档里压着三十年的案子。'),
      npc(hasFlag(game, 'cap_info_teacher') ? '讲过了，你记着就好。' : '这几句比束脩值钱，拿去。'),
    ],
    options: [
      {
        label: '记下了',
        primary: true,
        action: (g, dlg) => {
          if (!g.state.flags.includes('cap_info_teacher')) {
            g.addFlag('cap_info_teacher');
            g.notify('听夫子讲了一段旧史，若有所悟。', 'level');
          }
          dlg.close();
        },
      },
    ],
  };
}

function capAQiScript(game) {
  const s = game.state;
  const p = s.side.cap_anvil || 0;
  if (p === 0) {
    if (!game.isSideQuestAvailable('cap_anvil')) {
      return {
        npcId: 'cap_aqi',
        lines: [npc('师父在里头，我不敢偷懒。你要打东西，去东城百工坊罢。')],
        options: [{ label: '告辞', action: (_g, d) => d.close() }],
      };
    }
    return {
      npcId: 'cap_aqi',
      lines: [
        npc('你也是来打东西的？我师父不在，炉子是我看的。'),
        npc('我想背着他试打一块甲片——料我都配好了，就差一颗妖丹做引子，和一块玄铁开炉。'),
        npc('你帮我凑来，我打成了分你一半好处。'),
      ],
      options: [
        {
          label: '我帮你凑',
          primary: true,
          action: (g, dlg) => {
            g.state.side.cap_anvil = 1;
            g.notify('接取支线：学徒的第一炉', 'quest');
            dlg.close();
          },
        },
        { label: '你自己想办法', action: (_g, d) => d.close() },
      ],
    };
  }
  if (p === 1) {
    if (game.itemCount('yaodan') >= 1 && game.itemCount('xuantie') >= 1) {
      return {
        npcId: 'cap_aqi',
        lines: [
          npc('来了来了——妖丹、玄铁，都齐了！'),
          sys('阿七把玄铁烧红，妖丹碾碎洒进炉火。第一锤落下时，火苗窜起半尺高。'),
          npc('成了！边缘还糙，可骨口是直的。'),
          npc('这绦子给你，缠剑柄上——我师父说，手稳的人才有资格用。'),
        ],
        options: [
          {
            label: '收下',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('yaodan', 1) && g.removeItem('xuantie', 1)) {
                g.state.side.cap_anvil = 2;
                g.state.weaponBonus += 1;
                g.addLingshi(80);
                g.addQuestExp(60);
                g.notify('第一炉打成：攻击 +1，灵石 +80', 'level');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_aqi',
      lines: [npc(`妖丹 ${Math.min(game.itemCount('yaodan'), 1)}/1，玄铁 ${Math.min(game.itemCount('xuantie'), 1)}/1。差一样，火就起不来。`)],
      options: [{ label: '我再去寻', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'cap_aqi',
    lines: [npc('那块甲片我藏在床底下了。等师父回来，我再拿给他看。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

function capQinScript() {
  return {
    npcId: 'cap_qin',
    lines: [
      npc('这一条巷子从前住的都是守墙的兵，如今只剩几户老人。'),
      npc('宫墙西角常有个姑娘站着，衣裙素净，看灯一看就是半宿。'),
      npc('她问过我墙外有没有会走路的人。我说有，她就笑了。'),
    ],
    options: [{ label: '我去看看', action: (_g, d) => d.close() }],
  };
}

function capXiaomanScript(game) {
  const s = game.state;
  const p = s.side.cap_medicine || 0;
  if (p === 0) {
    if (!game.isSideQuestAvailable('cap_medicine')) {
      return {
        npcId: 'cap_xiaoman',
        lines: [npc('我得赶紧送药去，回头再同你说话。')],
        options: [{ label: '你去忙', action: (_g, d) => d.close() }],
      };
    }
    return {
      npcId: 'cap_xiaoman',
      lines: [
        npc('巷子最里头那家病了半个月，药方子缺一味凝露灵草。'),
        npc('沈掌柜让我来送，可我这两条腿跑不过来——灵草两株，你帮我带过去，药钱算我的。'),
      ],
      options: [
        {
          label: '我顺路',
          primary: true,
          action: (g, dlg) => {
            g.state.side.cap_medicine = 1;
            g.notify('接取支线：药童的顺路单', 'quest');
            dlg.close();
          },
        },
        { label: '改日再说', action: (_g, d) => d.close() },
      ],
    };
  }
  if (p === 1) {
    if (game.itemCount('lingcao') >= 2) {
      return {
        npcId: 'cap_xiaoman',
        lines: [
          npc('两株，叶子还鲜着。够了够了。'),
          sys('小满把灵草放进药箱，又从怀里掏出两包金疮药塞给你。'),
          npc('沈掌柜说，跑腿的也该拿药钱。收着。'),
        ],
        options: [
          {
            label: '收下',
            primary: true,
            action: (g, dlg) => {
              if (g.removeItem('lingcao', 2)) {
                g.state.side.cap_medicine = 2;
                g.addLingshi(60);
                g.addItem('jinkuang_yao', 2);
                g.addQuestExp(40);
                g.notify('顺路单完成：灵石 +60，金疮药 ×2', 'item');
              }
              dlg.close();
            },
          },
        ],
      };
    }
    return {
      npcId: 'cap_xiaoman',
      lines: [npc(`凝露灵草两株，你才带了 ${Math.min(game.itemCount('lingcao'), 2)} 株。城郊湿地、药铺都有。`)],
      options: [{ label: '这就去', action: (_g, d) => d.close() }],
    };
  }
  return {
    npcId: 'cap_xiaoman',
    lines: [npc('那家人今早能下床了。谢谢你，也谢谢沈掌柜。')],
    options: [{ label: '告辞', action: (_g, d) => d.close() }],
  };
}

function capQuScript(game) {
  return {
    npcId: 'cap_qu',
    lines: [
      npc('坐下喝一碗？南城的酒不烈，后劲足。'),
      npc('要听消息我可知道些：东城拍卖堂每日换货，赶早去能捡漏；百工坊的材料比外头便宜三成。'),
      npc(hasFlag(game, 'cap_info_wine') ? '就这些，多的要加钱。' : '这碗算我请——算是谢你肯听我说话。'),
    ],
    options: [
      {
        label: hasFlag(game, 'cap_info_wine') ? '告辞' : '多谢',
        primary: true,
        action: (g, dlg) => {
          if (!g.state.flags.includes('cap_info_wine')) {
            g.addFlag('cap_info_wine');
            g.addItem('huiqi_dan', 1);
            g.notify('曲三请你喝了碗酒：回气丹 ×1', 'item');
          }
          dlg.close();
        },
      },
    ],
  };
}

function capAfuScript() {
  return {
    npcId: 'cap_afu',
    lines: [
      npc('这宅子空了十几年。主人走的时候，只留下一盏灯。'),
      npc('灯没带走，藏在宫墙西角，墙根有块松动的砖。'),
      npc('有个姑娘月月来问。我总说：灯还在，人就还在。'),
    ],
    options: [{ label: '我记下了', action: (_g, d) => d.close() }],
  };
}

function capLaoNieScript() {
  return {
    npcId: 'cap_laonie',
    lines: [
      npc('要灵草？城郊湿地里多的是，雨后最好找。'),
      npc('要玄铁，东城百工坊、南市铁匠铺都有卖，强敌身上也掉。'),
      npc('可别去墙根底下乱挖——那是人家的东西。'),
    ],
    options: [{ label: '谢了', action: (_g, d) => d.close() }],
  };
}

function moYanScript() {
  return {
    npcId: 'mo_yan',
    lines: [
      npc('阵图都在阁内架上，一至三阶的现货都有。境界不够的阵图买去也难以驱动，我不会卖给你。'),
      npc('购得的阵图会进入阵法盘，不会自动布阵。想学时，可去藏经阁找枯桐；只想买现成的，在这里挑便行。'),
    ],
    options: [
      {
        label: '查看低阶阵图',
        primary: true,
        action: (g, dlg) => {
          dlg.close();
          g.ui.openPanel('formation');
        },
      },
      { label: '告辞', action: (_g, dlg) => dlg.close() },
    ],
  };
}

// ---------------- 入口 ----------------
export function storyFor(game, npcDef) {
  const s = game.state;
  switch (npcDef.id) {
    case 'jianpo':
      return bossIntro(game);
    case 'lu_bo':
      return s.stage === 0 ? luBoIntro(game) : null;
    case 'su_qingyue':
      if (s.stage === 21) return suFarewell(game);
      if (s.stage === 1) return suIntro(game);
      if (s.stage === 2 && s.counters.bambooKills >= 2 && s.counters.lingcaoCollected >= 3) {
        return suDeliver(game);
      }
      return null;
    case 'guard':
      return s.stage === 3 && !hasFlag(game, 'sect_open') ? guardGate(game) : guardFlavor(game);
    case 'steward':
      if (s.stage === 3 && hasFlag(game, 'sect_open')) return stewardIntro(game);
      if (s.stage === 4) return stewardTrial(game);
      if (s.stage === 5) return stewardDuty(game);
      if (s.stage === 6 && s.counters.youyaoKills >= 3) return stewardGardenReport(game);
      if (s.stage >= 6 && !hasFlag(game, 'steward_reward')) return stewardReward(game);
      return stewardFlavor(game);
    case 'mu_yan':
      return s.stage >= 5 ? muYanScript(game) : null;
    case 'ku_tong':
      return s.stage >= 7 ? kuTongScript(game) : null;
    case 'xuan_yang':
      if (npcDef.ceremony && [54, 63, 72, 81].includes(game.pendingRealmCeremony)) {
        return realmCeremonyScript(game, game.pendingRealmCeremony);
      }
      return s.stage >= 17 ? xuanYangScript(game) : null;
    case 'shen_mo':
      if (npcDef.ceremony && game.pendingRealmCeremony === 27) return realmCeremonyScript(game, 27);
      if (s.stage === 8) return shenSpar(game);
      if (s.stage === 9 && !hasFlag(game, 'xuan_rumor')) return shenRumor(game);
      return null;
    case 'xuan_chenzi':
      return s.stage === 9 || s.stage === 10 ? xuanTest(game) : null;
    case 'wang_er':
      return wangShop(game);
    case 'zhao_tieshan':
      return tieshanQuest(game);
    case 'xuanji_laoren':
      if (npcDef.ceremony && [36, 45].includes(game.pendingRealmCeremony)) {
        return realmCeremonyScript(game, game.pendingRealmCeremony);
      }
      return tianDaoScript(game);
    case 'yun_wanqing':
      if (npcDef.ceremony && game.pendingRealmCeremony === 45) return realmCeremonyScript(game, 45);
      return beastHuntScript(game);
    case 'chaos_daoren':
      return chaosGoldenCoreScript(game);
    case 'dabi_elder':
      return zongmenDabiScript(game);
    case 'mo_yan':
      return moYanScript();
    case 'a_bao':
      return abaoQuest(game);
    case 'hu_yao_afei':
      return foxLockScript(game);
    case 'su_wanhe':
      return wanHeScript(game);
    case 'yi_jing_po':
      return yiJingPoScript(game);
    case 'zhang_shen':
      return zhangFlavor(game);
    case 'cap_lu_jiu':
      return capLuJiuScript(game);
    case 'cap_shen':
      return capShenScript(game);
    case 'cap_lao_ke':
      return capKeScript(game);
    case 'cap_lei_jiu':
      return capLeiScript(game);
    case 'cap_jin':
      return capJinScript(game);
    case 'zhao_ning':
      return princessScript(game);
    case 'huo_shanhe':
      return huoShanheScript(game);
    case 'cen_xiao':
      return cenXiaoScript(game);
    case 'cap_hanshi':
      return capHanScript(game);
    case 'cap_zhou_fuzi':
      return capZhouScript(game);
    case 'cap_aqi':
      return capAQiScript(game);
    case 'cap_qin':
      return capQinScript(game);
    case 'cap_xiaoman':
      return capXiaomanScript(game);
    case 'cap_qu':
      return capQuScript(game);
    case 'cap_afu':
      return capAfuScript(game);
    case 'cap_laonie':
      return capLaoNieScript(game);
    default:
      return null;
  }
}

export function chipsFor(game, npcDef) {
  const chips = [];
  const s = game.state;
  if (npcDef.id === 'su_qingyue' && s.stage === 2 && s.counters.bambooKills >= 2 && s.counters.lingcaoCollected >= 3) {
    chips.push({
      label: '交付灵草与玉牌',
      primary: true,
      action: (_g, dlg) => dlg.playScript(suDeliver(game)),
    });
  }
  if (npcDef.id === 'su_qingyue' && s.stage === 21) {
    chips.push({
      label: '向清月辞行',
      primary: true,
      action: (_g, dlg) => dlg.playScript(suFarewell(game)),
    });
  }
  if (npcDef.id === 'su_qingyue' && s.stage === 1) {
    chips.push({
      label: '询问玉牌之事',
      primary: true,
      action: (_g, dlg) => dlg.playScript(suIntro(game)),
    });
  }
  if (npcDef.id === 'lu_bo' && s.stage === 0) {
    chips.push({
      label: '打听太虚剑宗',
      primary: true,
      action: (_g, dlg) => dlg.playScript(luBoIntro(game)),
    });
  }
  if (npcDef.id === 'shen_mo' && s.stage === 8) {
    chips.push({
      label: '讨教一场',
      primary: true,
      action: (_g, dlg) => dlg.playScript(shenSpar(game)),
    });
  }
  if (npcDef.id === 'shen_mo' && s.stage === 9 && !hasFlag(game, 'xuan_rumor')) {
    chips.push({
      label: '打听剑冢传闻',
      primary: true,
      action: (_g, dlg) => dlg.playScript(shenRumor(game)),
    });
  }
  // 同伴招募与道侣结缘（苏清月仅在「奉命下山」阶段可招募，避免与辞行剧情冲突）
  if (npcDef.id === 'su_qingyue' && s.stage === 21 && !hasFlag(game, 'companion_su')) {
    chips.push({
      label: '邀她同行',
      primary: true,
      action: (_g, dlg) => {
        dlg.playScript({
          npcId: 'su_qingyue',
          lines: [
            me('清月姑娘，此去前路凶险，若不嫌弃……可愿同行？'),
            sys('苏清月收拾好药篓，眼里的忧虑散了几分。'),
            npc('好啊。你若受了伤，可别硬撑着不说。'),
            sys('苏清月加入了队伍（医师）。她会在战斗中为同伴疗伤。'),
          ],
          options: [{ label: '同行', action: (g2, d2) => { g2.addFlag('companion_su'); g2.joinCompanion('su_qingyue'); d2.close(); } }],
        });
      },
    });
  }
  if (npcDef.id === 'shen_mo' && s.stage >= 9 && !hasFlag(game, 'companion_shen')) {
    chips.push({
      label: '邀师兄同行',
      primary: true,
      action: (_g, dlg) => {
        dlg.playScript({
          npcId: 'shen_mo',
          lines: [
            me('师兄，剑冢之事非同小可，我想请师兄同行护法。'),
            npc('哈哈，就等你这句话。'),
            npc('放心，有你挡在前头的时候，也有我挡在你前头的时候。'),
            sys('沈墨加入了队伍（剑客）。战斗中他将挥剑助阵。'),
          ],
          options: [{ label: '同行', action: (g2, d2) => { g2.addFlag('companion_shen'); g2.joinCompanion('shen_mo'); d2.close(); } }],
        });
      },
    });
  }
  if (npcDef.id === 'mu_yan' && s.stage >= 18 && !hasFlag(game, 'companion_mu')) {
    chips.push({
      label: '化敌为友',
      primary: true,
      action: (_g, dlg) => {
        dlg.playScript({
          npcId: 'mu_yan',
          lines: [
            sys('慕言沉默许久，忽然苦笑一声。'),
            npc('克扣月例的事，是我小家子气了。剑冢之事……我丹霞谷也有责任。'),
            npc('引魂灯既然现世，我岂能置身事外？这趟，算我一份。'),
            sys('慕言加入了队伍（丹师）。丹火灼敌之余，还能为主角回护灵力。'),
          ],
          options: [{ label: '并肩', action: (g2, d2) => { g2.addFlag('companion_mu'); g2.joinCompanion('mu_yan'); d2.close(); } }],
        });
      },
    });
  }
  if (npcDef.id === 'xuan_chenzi' && (s.stage === 9 || s.stage === 10) && isNight(s.minutes)) {
    chips.push({
      label: '请教剑心',
      primary: true,
      action: (_g, dlg) => dlg.playScript(xuanTest(game)),
    });
  }

  // ---------------- 匠师系统：拜师授艺、求取秘笈、委托打造 ----------------
  const teachers = {
    zhao_tieshan: {
      profession: 'artificer',
      intro: [
        sys('炉火映着赵铁山黝黑的脸，锤声不急不缓。'),
        npc('想学打铁？我这门手艺，一锤一火都有讲究。'),
        npc('带上拜师礼，我把火候、淬水、锻打的章法一并传你。'),
      ],
      commissionLine: '把材料放下，什么时候要，写在纸上便是。工钱好说。',
    },
    mu_yan: {
      profession: 'alchemist',
      intro: [
        sys('丹房里药香浮动，慕言正低头看着炉中火色。'),
        npc('炼丹讲究三分方、七分火。你若诚心学，我便倾囊相授。'),
        npc('只是丹房不收毛躁的人——拜师礼备好，火候我一步步教你。'),
      ],
      commissionLine: '把丹方和药材留给我，火候的事交给我便是。',
    },
    ku_tong: {
      profession: 'formation_master',
      intro: [
        sys('枯桐老人缓缓合上手中的书册，抬眼看了看你。'),
        npc('阵者，非蛮力可为。老朽门下的布阵之学，讲究阵眼生灭之理。'),
        npc('你若愿学，奉上拜师礼，老朽便收你入座。'),
      ],
      commissionLine: '阵图留下，老朽刻好了自会知会于你。',
    },
  };
  const teacher = teachers[npcDef.id];
  if (teacher) {
    const learned = Boolean(game.progression?.data?.professions?.[teacher.profession]);
    if (!learned) {
      chips.push({
        label: '拜师学艺',
        primary: true,
        action: (g, dlg) => {
          dlg.playScript({
            npcId: npcDef.id,
            lines: teacher.intro,
            options: [
              {
                label: '奉上拜师礼',
                action: (g2, d2) => {
                  const result = g2.progression.learnProfession(teacher.profession);
                  d2.close();
                  g2.ui.toast(result.message, result.ok ? 'quest' : 'error');
                },
              },
              { label: '再想想', action: (_g2, d2) => d2.close() },
            ],
          });
        },
      });
    }
    const schoolSkills = MIJI_SCHOOLS[teacher.profession] || [];
    if (schoolSkills.length) {
      const mijiFlag = `miji_${npcDef.id}_free`;
      const mijiCost = hasFlag(game, mijiFlag) ? 260 : 0;
      chips.push({
        label: mijiCost ? '求取功法秘笈（260 灵石）' : '求取功法秘笈（初见赠阅）',
        action: (g, dlg) => {
          const pool = schoolSkills.filter((skill) => !g.state.skills.includes(skill));
          const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : schoolSkills[Math.floor(Math.random() * schoolSkills.length)];
          const mijiId = { danhuo_jue: 'miji_danhuo_jue', qingmu_huan: 'miji_qingmu_huan', liuyun_shen: 'miji_liuyun_shen', zhenwei: 'miji_zhenwei', zhu_ji_ming: 'miji_zhu_ji_ming', liehuo_lianhuan: 'miji_liehuo_lianhuan', zhanlei_yi: 'miji_zhanlei_yi', taiyi_jian: 'miji_taiyi_jian' }[pick];
          if (g.state.lingshi < mijiCost) {
            g.ui.toast(`求取秘笈需要灵石 ${mijiCost}。`, 'error');
            return;
          }
          g.state.lingshi -= mijiCost;
          g.addFlag(mijiFlag);
          g.addItem(mijiId, 1);
          g.notify(`获得《${ITEMS[mijiId]?.name || '秘笈'}》×1`, 'item');
          dlg.playScript({
            npcId: npcDef.id,
            lines: [
              me('听闻此门有一卷秘笈传世，可否借我一观？'),
              npc(`（取出${ITEMS[mijiId]?.name || '秘笈'}）此卷便交予你。参悟之法，须自行体会。`),
            ],
            options: [{ label: '收下秘笈', action: (_g2, d2) => d2.close() }],
          });
        },
      });
    }
    chips.push({
      label: '委托打造',
      action: (g, dlg) => {
        dlg.close();
        g.ui.toast(teacher.commissionLine, 'quest');
        g.ui.openPanel('crafting');
      },
    });
  }
  if (npcDef.id === 'zhao_tieshan') {
    chips.push({
      label: '整备兵器与阵法',
      action: (g, dlg) => {
        dlg.close();
        g.ui.openPanel('equipment');
      },
    });
  }

  // ---------------- 行脚货郎：特定时间起拍卖会 ----------------
  if (npcDef.id === 'wang_er') {
    const auctionTime = isDusk(s.minutes) || isNight(s.minutes);
    chips.push({
      label: auctionTime ? '起拍卖会' : '询问拍卖何时开始',
      primary: auctionTime,
      action: (g, dlg) => {
        if (!auctionTime) {
          dlg.playScript({
            npcId: 'wang_er',
            lines: [
              me('王二哥，听说你手上有拍卖的路子？'),
              npc('嘿嘿，那宝贝得黄昏后才能见光。白日里叫价，招贼。'),
              npc('等日头偏西，你再来找我。届时好东西任你出价。'),
            ],
            options: [{ label: '告辞', action: (_g2, d2) => d2.close() }],
          });
          return;
        }
        dlg.close();
        g.ui.toast('王二支起摊子，拍卖会开场！', 'quest');
        g.ui.openPanel('auction');
      },
    });
  }

  chips.push({
    label: '请教修行',
    action: (_g, dlg) => dlg.prefill('请指点我修行。'),
  });
  chips.push({
    label: '打听传闻',
    action: (_g, dlg) => dlg.prefill('最近可有什么值得留意的事？'),
  });
  chips.push({
    label: '查看记忆',
    action: (_g, dlg) => dlg.toggleMemory(true),
  });
  chips.push({
    label: '告别',
    ghost: true,
    action: (_g, dlg) => dlg.close(),
  });
  return chips;
}
