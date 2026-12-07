const CHARACTERS = {
  player: {
    robe: '#3f6f8f',
    trim: '#d8c08a',
    hair: '#1e1a18',
    skin: '#e8c39e',
    sword: true,
    male: true,
  },
  lu_bo: {
    robe: '#8a7a5c',
    trim: '#c9b48a',
    hair: '#cfc8bb',
    skin: '#dcb894',
    beard: '#d8d2c4',
    staff: true,
    old: true,
  },
  su_qingyue: {
    robe: '#5f9e8f',
    trim: '#d7e8df',
    hair: '#1a1a22',
    skin: '#f0d0b0',
    female: true,
    longHair: true,
    basket: true,
  },
  shen_mo: {
    robe: '#5b7898',
    trim: '#e8eef5',
    hair: '#20242c',
    skin: '#e8c39e',
    sword: true,
    topknot: true,
  },
  xuan_chenzi: {
    robe: '#3d3a4e',
    trim: '#8f86a8',
    hair: '#e8e6e0',
    skin: '#cbb8a8',
    beard: '#e8e6e0',
    staff: true,
    old: true,
    longHair: true,
  },
  wang_er: {
    robe: '#7a5a3a',
    trim: '#c9a86a',
    hair: '#2a2018',
    skin: '#dcb894',
    pack: true,
  },
  zhao_tieshan: {
    robe: '#5a4a3a',
    trim: '#8a6a4a',
    hair: '#2a1a12',
    skin: '#c89a70',
    apron: true,
    muscular: true,
  },
  a_bao: {
    robe: '#b06a5a',
    trim: '#e8d0a0',
    hair: '#1e1a18',
    skin: '#e8c39e',
    child: true,
  },
  zhang_shen: {
    robe: '#8a6a6a',
    trim: '#d8c0b0',
    hair: '#4a3a30',
    skin: '#e0b894',
    female: true,
    longHair: true,
  },
  guard: {
    robe: '#4a5260',
    trim: '#8a929e',
    hair: '#2a2a30',
    skin: '#d8b088',
    armor: true,
    helmet: true,
  },
  steward: {
    robe: '#6a5a7a',
    trim: '#c8b6d8',
    hair: '#3a3038',
    skin: '#e0b894',
    hat: true,
  },
  mu_yan: {
    robe: '#8f5a6a',
    trim: '#e8d0d8',
    hair: '#2a2028',
    skin: '#f0d0b0',
    fan: true,
  },
  ku_tong: {
    robe: '#5a5c50',
    trim: '#8a8c7c',
    hair: '#c8c4b8',
    skin: '#c8b0a0',
    old: true,
  },
  xuan_yang: {
    robe: '#e8dfc8',
    trim: '#c9a86a',
    hair: '#f0eee8',
    skin: '#d8c0a8',
    beard: '#f0eee8',
    old: true,
    staff: true,
  },
};

// 本命英雄选择界面使用的像素形象；沿用角色绘制器，无需额外图片资源。
const HERO_PORTRAIT_APPEARANCES = {
  shen_qingya: { robe: '#526f96', trim: '#d8e2f0', sword: true, topknot: true },
  shi_potian: { robe: '#806044', trim: '#d8b07a', skin: '#c89a70', muscular: true, staff: true },
  gu_jinglei: { robe: '#4d568c', trim: '#bcd4ff', staff: true, topknot: true },
  bai_zhi: { robe: '#965648', trim: '#ffd0a0', female: true, longHair: true, staff: true },
  yun_shuying: { robe: '#4f8074', trim: '#d8f0e0', female: true, longHair: true, sword: true },
  su_huaijin: { robe: '#5d8064', trim: '#d8f0c8', female: true, longHair: true, heroWeapon: 'needles' },
  chu_kuangdao: { robe: '#7d4b3e', trim: '#e0b090', topknot: true, heroWeapon: 'blade' },
  hong_luan: { robe: '#8d4350', trim: '#f0c0c0', female: true, longHair: true, heroWeapon: 'blade' },
  ye_wushuang: { robe: '#49465c', trim: '#b8b0d0', heroWeapon: 'dagger' },
  mu_qingluan: { robe: '#4f7080', trim: '#c0e0e8', female: true, longHair: true, heroWeapon: 'spear' },
  zhao_poyun: { robe: '#526a86', trim: '#d0d8e0', armor: true, topknot: true, heroWeapon: 'spear' },
  ji_wuyou: { robe: '#8a7350', trim: '#e0d0a8', female: true, longHair: true, staff: true },
  cang_ming: { robe: '#5d4b72', trim: '#c0a8d8', heroWeapon: 'claw' },
  mei_jiu: { robe: '#874e68', trim: '#f0b8d0', female: true, longHair: true, heroWeapon: 'claw' },
  lie_feng: { robe: '#667348', trim: '#d0d8a0', heroWeapon: 'bow' },
  wan_qing: { robe: '#4f7560', trim: '#c8e8d0', female: true, longHair: true, heroWeapon: 'bow' },
};
Object.assign(CHARACTERS, HERO_PORTRAIT_APPEARANCES);

const charCache = new Map();
const monsterCache = new Map();
const itemCache = new Map();

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawAdult(ctx, opt, dir, frame) {
  const outline = '#191614';
  const hair = opt.hair || '#1e1a18';
  const skin = opt.skin || '#e8c39e';
  const robe = opt.robe || '#4a5f70';
  const trim = opt.trim || '#c9a86a';
  const pants = '#2a2930';
  const boots = '#191614';
  const step = frame === 1 ? 1 : 0;
  const bob = frame === 1 ? 0 : 0;

  // 长发 / 背包 / 背后剑
  if (opt.longHair) {
    rect(ctx, 4, 4, 2, 8, hair);
    rect(ctx, 10, 4, 2, 8, hair);
    rect(ctx, 4, 8, 8, 3, hair);
  }
  if (opt.pack && dir === 'up') {
    rect(ctx, 3, 9, 10, 6, '#5a4028');
    rect(ctx, 4, 10, 8, 4, '#6b4c36');
  }
  if (opt.sword && dir !== 'down') {
    rect(ctx, 2, 7, 2, 9, '#2a2a30');
    rect(ctx, 3, 6, 2, 2, '#c9a86a');
  }

  if (opt.child) {
    // 孩童比例
    rect(ctx, 4, 2, 8, 7, outline);
    rect(ctx, 5, 3, 6, 5, skin);
    rect(ctx, 4, 2, 8, 3, hair);
    rect(ctx, 4, 4, 1, 3, hair);
    rect(ctx, 11, 4, 1, 3, hair);
    if (dir === 'up') {
      rect(ctx, 5, 3, 6, 5, hair);
    } else {
      rect(ctx, 6, 5, 1, 1, '#2a2018');
      rect(ctx, 9, 5, 1, 1, '#2a2018');
    }
    rect(ctx, 4, 9, 8, 8, outline);
    rect(ctx, 5, 10, 6, 6, robe);
    rect(ctx, 7, 10, 2, 5, trim);
    rect(ctx, 3, 10, 2, 4, robe);
    rect(ctx, 11, 10, 2, 4, robe);
    rect(ctx, 3, 14, 2, 1, skin);
    rect(ctx, 11, 14, 2, 1, skin);
    rect(ctx, 4, 16, 8, 1, '#3a2a20');
    rect(ctx, 5, 17, 2, 2, pants);
    rect(ctx, 9, 17, 2, 2, pants);
    rect(ctx, 5, 19, 2, 1, boots);
    rect(ctx, 9, 19, 2, 1, boots);
    return;
  }

  // 身体轮廓
  rect(ctx, 3, 8 + bob, 10, 8, outline);
  rect(ctx, 4, 9 + bob, 8, 6, robe);
  if (opt.female) {
    rect(ctx, 3, 9 + bob, 1, 5, robe);
    rect(ctx, 12, 9 + bob, 1, 5, robe);
  }
  rect(ctx, 3, 9 + bob, 2, 5, robe);
  rect(ctx, 11, 9 + bob, 2, 5, robe);
  rect(ctx, 7, 9 + bob, 2, 6, trim);
  rect(ctx, 4, 14 + bob, 8, 1, '#3a2a20');
  rect(ctx, 4, 15 + bob, 8, 2, robe);
  rect(ctx, 4, 16 + bob, 8, 1, trim);
  if (opt.female) {
    rect(ctx, 3, 16 + bob, 10, 1, robe);
  }
  rect(ctx, 3, 13 + bob, 2, 2, skin);
  rect(ctx, 11, 13 + bob, 2, 2, skin);

  // 腿脚
  const lx = 5 + (step ? -1 : 0);
  const rx = 9 + (step ? 1 : 0);
  rect(ctx, lx, 17, 2, 2, pants);
  rect(ctx, rx, 17, 2, 2, pants);
  rect(ctx, lx, 19, 2, 1, boots);
  rect(ctx, rx, 19, 2, 1, boots);

  // 头
  rect(ctx, 4, 1, 8, 7, outline);
  if (dir === 'up') {
    rect(ctx, 5, 2, 6, 6, hair);
    rect(ctx, 4, 4, 1, 4, hair);
    rect(ctx, 11, 4, 1, 4, hair);
  } else if (dir === 'right') {
    rect(ctx, 5, 2, 7, 5, skin);
    rect(ctx, 4, 1, 8, 3, hair);
    rect(ctx, 4, 4, 2, 4, hair);
    rect(ctx, 11, 4, 1, 2, hair);
    rect(ctx, 10, 5, 1, 1, '#2a2018');
    rect(ctx, 12, 6, 1, 1, skin);
  } else {
    rect(ctx, 5, 3, 6, 5, skin);
    rect(ctx, 4, 1, 8, 3, hair);
    rect(ctx, 4, 4, 1, 3, hair);
    rect(ctx, 11, 4, 1, 3, hair);
    rect(ctx, 6, 5, 1, 1, '#2a2018');
    rect(ctx, 9, 5, 1, 1, '#2a2018');
    rect(ctx, 7, 7, 2, 1, '#c98f6a');
  }
  if (opt.beard && dir !== 'up') {
    rect(ctx, 5, 7, 6, 2, opt.beard);
    rect(ctx, 6, 9, 4, 2, opt.beard);
    rect(ctx, 7, 11, 2, 1, opt.beard);
  }
  if (opt.topknot) {
    rect(ctx, 7, 0, 2, 2, hair);
    rect(ctx, 6, 2, 4, 1, '#8a5a4a');
  }
  if (opt.female && dir !== 'up') {
    rect(ctx, 12, 3, 1, 2, '#c9a86a');
  }

  // 装饰
  if (opt.armor) {
    rect(ctx, 4, 9, 8, 4, '#6a7482');
    rect(ctx, 5, 10, 6, 1, '#9aa4b2');
    rect(ctx, 2, 8, 3, 3, '#7a8492');
    rect(ctx, 11, 8, 3, 3, '#7a8492');
  }
  if (opt.helmet) {
    rect(ctx, 4, 0, 8, 3, '#5a6472');
    rect(ctx, 7, 0, 2, 2, '#c9a86a');
    rect(ctx, 4, 2, 1, 3, '#5a6472');
    rect(ctx, 11, 2, 1, 3, '#5a6472');
  }
  if (opt.hat) {
    rect(ctx, 4, 0, 8, 2, '#2a2a30');
    rect(ctx, 3, 2, 10, 1, '#2a2a30');
    rect(ctx, 7, 1, 2, 1, '#c9a86a');
  }
  if (opt.apron) {
    rect(ctx, 4, 11, 8, 5, '#5a4028');
    rect(ctx, 5, 10, 1, 2, '#3a2a1a');
    rect(ctx, 10, 10, 1, 2, '#3a2a1a');
  }
  if (opt.staff) {
    rect(ctx, 14, 3, 1, 16, '#6b4c36');
    rect(ctx, 13, 1, 3, 3, '#8a6a48');
    rect(ctx, 14, 2, 1, 1, '#c9a86a');
  }
  if (opt.sword && dir === 'down') {
    rect(ctx, 13, 6, 1, 8, '#2a2a30');
    rect(ctx, 12, 5, 3, 1, '#c9a86a');
    rect(ctx, 13, 4, 1, 1, '#8a5a4a');
  }
  if (opt.heroWeapon && dir === 'down') {
    const metal = '#c7d2dc';
    const darkMetal = '#77838f';
    if (opt.heroWeapon === 'blade') {
      rect(ctx, 13, 4, 2, 10, metal);
      rect(ctx, 15, 6, 1, 6, darkMetal);
      rect(ctx, 12, 13, 4, 1, '#c9a86a');
      rect(ctx, 13, 14, 1, 3, '#5a3a28');
    } else if (opt.heroWeapon === 'dagger') {
      rect(ctx, 13, 8, 1, 6, metal);
      rect(ctx, 12, 7, 3, 1, '#c9a86a');
      rect(ctx, 13, 14, 1, 2, '#5a3a28');
    } else if (opt.heroWeapon === 'spear') {
      rect(ctx, 14, 3, 1, 17, '#6b4c36');
      rect(ctx, 13, 1, 3, 4, metal);
      rect(ctx, 14, 0, 1, 2, '#e8eef4');
      rect(ctx, 13, 5, 3, 1, '#c9a86a');
    } else if (opt.heroWeapon === 'claw') {
      rect(ctx, 12, 12, 1, 4, metal);
      rect(ctx, 14, 12, 1, 4, metal);
      rect(ctx, 16, 12, 1, 3, darkMetal);
    } else if (opt.heroWeapon === 'bow') {
      rect(ctx, 14, 4, 1, 13, '#8a6038');
      rect(ctx, 13, 5, 1, 2, '#8a6038');
      rect(ctx, 13, 14, 1, 2, '#8a6038');
      rect(ctx, 15, 5, 1, 11, '#d8d0b0');
      rect(ctx, 10, 10, 6, 1, '#d8d0b0');
    } else if (opt.heroWeapon === 'needles') {
      rect(ctx, 13, 7, 1, 6, metal);
      rect(ctx, 15, 9, 1, 5, metal);
    }
  }
  if (opt.longHair && dir !== 'up') {
    rect(ctx, 4, 4, 1, 7, '#2a2018');
    rect(ctx, 11, 4, 1, 7, '#2a2018');
    rect(ctx, 5, 8, 1, 3, '#2a2018');
    rect(ctx, 10, 8, 1, 3, '#2a2018');
  }
  if (opt.basket) {
    rect(ctx, 12, 12, 3, 4, '#8a6a48');
    rect(ctx, 13, 11, 1, 1, '#5a4028');
    rect(ctx, 12, 13, 3, 1, '#6b4c36');
  }
}

function drawCharacter(ctx, opt, dir, frame) {
  drawAdult(ctx, opt, dir, frame);
}

export function getCharacterSprite(key, dir = 'down', frame = 0) {
  const opt = CHARACTERS[key] || CHARACTERS.player;
  const cacheKey = `${key}:${dir}:${frame}`;
  if (charCache.has(cacheKey)) return charCache.get(cacheKey);
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 20;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (dir === 'left') {
    ctx.save();
    ctx.translate(16, 0);
    ctx.scale(-1, 1);
    drawCharacter(ctx, opt, 'right', frame);
    ctx.restore();
  } else {
    drawCharacter(ctx, opt, dir, frame);
  }
  charCache.set(cacheKey, canvas);
  return canvas;
}

export function drawPortrait(canvas, key) {
  const ctx = canvas.getContext('2d');
  canvas.width = 96;
  canvas.height = 112;
  ctx.imageSmoothingEnabled = false;
  const grad = ctx.createLinearGradient(0, 0, 0, 112);
  grad.addColorStop(0, '#232a38');
  grad.addColorStop(0.6, '#151a24');
  grad.addColorStop(1, '#0d1016');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 112);
  ctx.fillStyle = 'rgba(201,168,106,0.10)';
  ctx.beginPath();
  ctx.arc(48, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,168,106,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(48, 44, 34, 0, Math.PI * 2);
  ctx.stroke();
  const sprite = getCharacterSprite(key, 'down', 0);
  ctx.drawImage(sprite, 8, 8, 80, 100);
  const fade = ctx.createLinearGradient(0, 88, 0, 112);
  fade.addColorStop(0, 'rgba(13,16,22,0)');
  fade.addColorStop(1, 'rgba(13,16,22,0.95)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 80, 96, 32);
}

const humanArt = (palette) => ({
  palette,
  rows: [
    '................',
    '.....kkkkkk......',
    '....kbbbbbbk.....',
    '....kbssssbk.....',
    '....kbseesbk.....',
    '....kbbssbbk.....',
    '.....kbbbbk......',
    '...kkkbbbbkkk....',
    '..kbbbbbbbbbbk...',
    '..kbwbbbbbbwbk...',
    '..kbb.bbbb.bbk...',
    '....kbbbbbbk.....',
    '....kbb..bbk.....',
    '....kbb..bbk.....',
    '...kkk....kkk....',
    '................',
  ],
});

const wolfArt = {
  palette: { k: '#1b1d22', b: '#555b66', l: '#87909c', e: '#c8ef8a', r: '#a64b4b' },
  rows: [
    '................',
    '..kk..........kk.',
    '..kbk........kbk.',
    '..kbbkkkkkkkkbbk.',
    '...kbbbbbbbbbbk..',
    '..kbbbbbbbbbbbbk.',
    '..kbblebbblebbbk.',
    '..kbbbbbbbbbbbbk.',
    '...kbbbbbrrbbbk..',
    '....kbbbbbbbbk...',
    '....kbbbbbbbbk...',
    '...kbbkbbbbkbbk..',
    '...kbk.kbbk.kbk..',
    '..kkk..kbbk..kkk.',
    '................',
    '................',
  ],
};

const MONSTER_ART = {
  zhuyiao: {
    palette: { a: '#2f5a2a', b: '#5f8f3f', e: '#e8e07a', k: '#1a2a16' },
    rows: [
      '................',
      '......aa........',
      '.....abba.......',
      '....abbbba......',
      '...ab.bb.ba.....',
      '...abebbe.ba....',
      '...abbbbbbba....',
      '....abbbba......',
      '.....abba.......',
      '....abbbba......',
      '...ab.bb.ba.....',
      '..ab..bb..ba....',
      '..a...bb...a....',
      '......bb........',
      '.....abba.......',
      '................',
    ],
  },
  shanxiao: {
    palette: { k: '#2a1a12', b: '#6a4a32', e: '#e8c060', m: '#8a6a4a' },
    rows: [
      '................',
      '....kkkkkk......',
      '...kbbbbbbk.....',
      '..kbbeebbbbk....',
      '..kbbbbbbbbk....',
      '..kb.bbbb.bk....',
      '...kbbbbbbk.....',
      '..kkbbbbbbkk....',
      '.kbbkbbbbkbbk...',
      '.kbbkbbbbkbbk...',
      '..kkkbbbbkkk....',
      '....kbbbbk......',
      '....kb..bk......',
      '...kkb..bkk.....',
      '..kkk....kkk....',
      '................',
    ],
  },
  jiankui: {
    palette: { k: '#20242c', c: '#6a7484', e: '#e05050', g: '#9aa4b8' },
    rows: [
      '......kkkk......',
      '.....kcccck.....',
      '....kceeeeck....',
      '....kcccccck....',
      '.....kcccck.....',
      '...kkkcccckkk...',
      '..kcccccccccck..',
      '..kc.cccccc.ck..',
      '..kc.cccccc.ck..',
      '...k.cccccc.k...',
      '....kcccccck....',
      '....kc.cc.ck....',
      '....kc.cc.ck....',
      '....kk...kk.....',
      '...kkk...kkk....',
      '................',
    ],
  },
  youyao: {
    palette: { k: '#2a2018', b: '#8a6a3a', e: '#e8d060', m: '#b08848' },
    rows: [
      '................',
      '................',
      '................',
      '................',
      '................',
      '....kk...kk.....',
      '...kbbk.kbbk....',
      '...kbebkbebk....',
      '....kbbbbbbk....',
      '...kmbbbbbbmk...',
      '..kmbbbbbbbbk...',
      '..kb.bb.bb.bk...',
      '...k..bb..k.....',
      '.....kbbk.......',
      '....kb..bk......',
      '................',
    ],
  },
  youhun_denglong: {
    palette: { k: '#1a1a24', c: '#3a3548', f: '#4aa8a0', e: '#a8f4e0', g: '#c9a86a' },
    rows: [
      '......kggk......',
      '.....kg..gk.....',
      '....kccccck.....',
      '...kcffffffck...',
      '..kcfeeffeefck..',
      '..kcfekeefekck..',
      '..kcffffffffffk.',
      '..kcfeeffeefck..',
      '...kcffffffck...',
      '....kcccccck....',
      '.....kc..ck.....',
      '......kgkg......',
      '.....kg..gk.....',
      '....kg....gk....',
      '................',
      '................',
    ],
  },
  jianling: {
    palette: { k: '#2a3448', c: '#8fa8e8', e: '#e0f0ff', s: '#c8d8f0' },
    rows: [
      '.......ks.......',
      '.......ks.......',
      '.......ks.......',
      '......kss.......',
      '....kckck.......',
      '...kccccck......',
      '...kcececck.....',
      '...kcccccck.....',
      '....kcccck......',
      '...kkcccckk.....',
      '..kc.kcck.ck....',
      '..k..kcck..k....',
      '.....kcck.......',
      '.....kc.ck......',
      '....kk...kk.....',
      '................',
    ],
  },
  hunshi: {
    palette: { k: '#14161c', c: '#2a2e3a', m: '#6a5a3a', f: '#4aa8a0', e: '#a8f4e0' },
    rows: [
      '....kkkkkk......',
      '...kccccck......',
      '...kcmemck......',
      '...kccccck......',
      '....kccck.......',
      '...kkccckk......',
      '..kccccccck.....',
      '..kc.ccccc.k....',
      '..kc.ccccc.k....',
      '...k.ccccc.k....',
      '....kcccck......',
      '....kc.cck......',
      '....kc.cck......',
      '....kk..kk......',
      '...kk....kk.....',
      '................',
    ],
  },
  shenmo: {
    palette: { k: '#20242c', b: '#5b7898', e: '#e8eef5', s: '#c9a86a', w: '#e8d8b0' },
    rows: [
      '................',
      '....kkkkkk......',
      '...kbbbbbbk.....',
      '...kbeeeebk.....',
      '...kbbbbbbk.....',
      '....kbbbbk......',
      '...kkbbbbkk.....',
      '..kbbbbbbbsk....',
      '..kb.bbbb.sk....',
      '..kb.bbbb.ssk...',
      '...k.bbbb..k....',
      '....kbbbbk......',
      '....kb..bk......',
      '....kb..bk......',
      '...kk....kk.....',
      '................',
    ],
  },
  human_guard: humanArt({ k: '#171b22', b: '#58677b', s: '#c9a86a', e: '#e8eef5', w: '#d7dde5' }),
  human_swordsman: humanArt({ k: '#14161c', b: '#343846', s: '#c7b08d', e: '#d95f5f', w: '#b8c8e8' }),
  human_monk: humanArt({ k: '#2b2118', b: '#a66d3f', s: '#d2aa78', e: '#f0d9a0', w: '#e0c07a' }),
  human_assassin: humanArt({ k: '#101318', b: '#253c3d', s: '#a88f74', e: '#7fe4cf', w: '#7fe4cf' }),
  bronze_swordsman: humanArt({ k: '#171b1d', b: '#4f7774', s: '#7e9b91', e: '#ffcf6a', w: '#d7e7df' }),
  thunder_guard: humanArt({ k: '#1c2230', b: '#4d6488', s: '#b9c9e8', e: '#e8f4ff', w: '#9fd8ff' }),
  wolf: wolfArt,
  wolf_lord: wolfArt,
  shadow_self: {
    palette: { k: '#10131c', b: '#28364f', e: '#b8e8ff', w: '#d8f4ff' },
    rows: [
      '................',
      '......kkkk......',
      '....kkbbbbkk....',
      '...kbbbbbbbbk...',
      '...kbbeebbeebk..',
      '...kbbbbbbbbk...',
      '....kbbbbbbk....',
      '..kkkbbbbbbkkk..',
      '.kbbbbbbbbbbbbk.',
      '.kbbwbbbbbbwbbk.',
      '.kbbb.bbbb.bbbk.',
      '..k..kbbbbk..k..',
      '.....kbbbbk.....',
      '....kbb..bbk....',
      '...kkk....kkk...',
      '................',
    ],
  },
  corpse: {
    palette: { k: '#1a1d20', b: '#59635b', e: '#7fe4cf', l: '#d8c98a' },
    rows: [
      '................',
      '.......kk.......',
      '......kbbk......',
      '.....kbebk......',
      '.....kbbbk......',
      '......kllk......',
      '...kkkkllkkkk...',
      '..kbbbbkllkbbbk.',
      '..kbkbk.ll.kbkb.',
      '..kbbbk.ll.kbbk.',
      '...kbbk.ll.kbk..',
      '....kbbkllk....',
      '.....kb..bk....',
      '....kk....kk...',
      '................',
      '................',
    ],
  },
  sea_demon: {
    palette: { k: '#142a35', b: '#2f6675', l: '#64b8b0', e: '#e8cf6a', w: '#d8f4ff' },
    rows: [
      '................',
      '..kk........kk..',
      '..kbk......kbk..',
      '...kbbkkkkbbk...',
      '..kbbbbbbbbbbk..',
      '.kblbbbbbbbb lbk.',
      '.kbbeebbbbeebbk.',
      '..kbbbbwwbbbbk..',
      '...kbbbbbbbbk...',
      '..kkkbbbbbbkkk..',
      '.kbbkbbbbbbkbbk.',
      '.kbk.kbbbbk.kbk.',
      '..k..kbbbbk..k..',
      '.....kbbbbk.....',
      '....kk....kk....',
      '................',
    ],
  },
  gu_worm: {
    palette: { k: '#1c2416', b: '#78994c', l: '#b6d979', e: '#f0e68a', w: '#e8e0b0' },
    rows: [
      '................',
      '................',
      '......kkkk......',
      '....kkbbbbkk....',
      '...kbbbbbbbbk...',
      '..kbblebbblebbk.',
      '..kbbbbbbbbbbk..',
      '...kbbwwwwbbk...',
      '....kbbwwbbk....',
      '..kkkbbbbbbkkk..',
      '.kb..kbbbbk..bk.',
      '.k...kbwwbk...k.',
      '....kbbwwbbk....',
      '.....kbbbbk.....',
      '......kkkk......',
      '................',
    ],
  },
  jianmo: {
    palette: { k: '#141821', b: '#3a4358', e: '#e05050', g: '#8fa8e8', s: '#c8d8f0' },
    rows: [
      '..s..........s..',
      '..s...kkkk...s..',
      '..s..kbbbbk..s..',
      '..sg.kbeebk.gs..',
      '..s..kbbbbk..s..',
      '.ksgkkbbbbkkgsk.',
      '..kbbbbbbbbbbk..',
      '..kb.bbbbbg.bk..',
      '..kb.kbbbbk.bk..',
      '...k.kbbbbk.k...',
      '....kkbbbbkk....',
      '.....kbbbbk.....',
      '....kb.bb.bk....',
      '....k..bb..k....',
      '.......bb.......',
      '................',
    ],
  },
  huanggu_wuhun: {
    palette: { k: '#241c10', b: '#6a5a34', l: '#c8a850', e: '#f4e090', g: '#8a7440' },
    rows: [
      '................',
      '....g......g....',
      '....gk.kk.kg....',
      '....kbbbbbbk....',
      '...kblbbbblbk...',
      '...kbeebbeebk...',
      '..kgbbbbbbbbgk..',
      '..kbbbbbbbbbbk..',
      '..kb.bbbbbg.bk..',
      '..kbkbbbbbbkbk..',
      '.kgb.kbbbbk.bgk.',
      '.kb..kbbbbk..bk.',
      '.....kbbbbk.....',
      '....kbb..bbk....',
      '...kb......bk...',
      '................',
    ],
  },
  zhundi_jianxiu: {
    palette: { k: '#1a1e2e', b: '#e8e8f4', l: '#b8c8e8', e: '#69aee8', g: '#c9a86a' },
    rows: [
      '......kggk......',
      '.....kbbbbk.....',
      '....kbbeebbk....',
      '....kbbbbbbk....',
      '.....kbbbbk.....',
      '...kkkbbbbkkk...',
      '..klbbbbbbbblk..',
      '..kl.bbbbbb.lk..',
      '..kl.kbbbbk.lk..',
      '...k.kbbbbk.k...',
      '....kbbbbbbk....',
      '....kb.bb.bk....',
      '....kb.bb.bk....',
      '....k..bb..k....',
      '...kk.......kk..',
      '................',
    ],
  },
  dadi_jianying: {
    palette: { k: '#1c0f16', b: '#3a1f2e', l: '#ff6f91', e: '#ffd0dc', g: '#efb95f' },
    rows: [
      '..g..........g..',
      '..g...kkkk...g..',
      '..g..kllllk..g..',
      '..g.klleeellk.g.',
      '..g..kllllk..g..',
      '.kgkkkllllkkkgk.',
      '..kllllllllllk..',
      '..kl.llllll.lk..',
      '..kl.kllllk.lk..',
      '...k.kllllk.k...',
      '....kkllllkk....',
      '.....kllllk.....',
      '....kl.ll.lk....',
      '....k..ll..k....',
      '..kk........kk..',
      '................',
    ],
  },
};

// 新生态复用已有像素骨架，但以配色区分妖物、亡灵、魔修与高阶刺客。
const MONSTER_SPRITE_VARIANTS = {
  bamboo_snake: ['gu_worm', { k: '#17301c', b: '#4f9a48', l: '#a8d878', e: '#f0e070' }],
  wild_boar: ['shanxiao', { k: '#2a201a', b: '#6a5140', m: '#9a8268', e: '#e0b060' }],
  blade_bandit: ['human_swordsman', { b: '#684536', s: '#c8a078', e: '#e8c070', w: '#d0d8d8' }],
  bone_archer: ['corpse', { k: '#20242a', b: '#9a9a86', l: '#d8d4b8', e: '#b8e8d0' }],
  blood_bat: ['youhun_denglong', { k: '#2a121c', b: '#7d2e42', l: '#c45868', e: '#ff8090' }],
  poison_toad: ['gu_worm', { k: '#1c2a16', b: '#597a38', l: '#9ab85a', e: '#e0f070' }],
  stone_golem: ['huanggu_wuhun', { k: '#24262a', b: '#686e72', l: '#9aa2a4', e: '#d8c080' }],
  frost_wolf: ['wolf', { k: '#1b2838', b: '#6f91a8', l: '#c2e4f2', e: '#9ff4ff' }],
  thunder_roc: ['jianling', { k: '#202038', b: '#5a5a96', l: '#b8b8f0', e: '#f0e8ff' }],
  blood_cultivator: ['human_assassin', { b: '#5c2532', s: '#b89080', e: '#ff7080', w: '#d05060' }],
  abyss_fish: ['sea_demon', { k: '#14242c', b: '#326474', l: '#68a8b0', e: '#a0f0e0' }],
  soul_priest: ['hunshi', { k: '#241c30', b: '#584474', l: '#a088c8', e: '#d8c0ff' }],
  void_assassin: ['shadow_self', { k: '#0b0d14', b: '#29243e', l: '#70608e', e: '#d0a8ff', w: '#9f80d8' }],
  forest_fox: ['youyao', { k: '#302018', b: '#b86838', l: '#f0b068', e: '#ffe080' }],
  saber_tiger: ['shanxiao', { k: '#2a1e16', b: '#a06a34', m: '#e0c080', e: '#ffe090' }],
  demon_bear: ['shanxiao', { k: '#1a1a1e', b: '#4a4038', m: '#7a6a58', e: '#d06050' }],
};
for (const [key, [base, colors]] of Object.entries(MONSTER_SPRITE_VARIANTS)) {
  if (!MONSTER_ART[base]) continue;
  MONSTER_ART[key] = {
    ...MONSTER_ART[base],
    palette: { ...MONSTER_ART[base].palette, ...colors },
  };
}

function drawMonsterArt(ctx, art, scale = 1) {
  const rows = art.rows;
  const width = 16;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    for (let x = 0; x < width; x += 1) {
      const ch = row[x] || '.';
      if (ch === '.') continue;
      const color = art.palette[ch] || '#ffffff';
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

function drawJianpo(ctx, scale = 1) {
  const s = scale;
  const aura = '#2a4a66';
  const glow = '#6fc8e8';
  const core = '#1a2430';
  // 幽光
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = aura;
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect((2 + i * 4) * s, (2 + i * 2) * s, 2 * s, 14 * s);
    ctx.fillRect((12 - i * 3) * s, (4 + i * 2) * s, 2 * s, 10 * s);
  }
  ctx.globalAlpha = 1;
  // 剑身
  ctx.fillStyle = core;
  ctx.fillRect(9 * s, 3 * s, 4 * s, 12 * s);
  ctx.fillStyle = glow;
  ctx.fillRect(10 * s, 3 * s, 2 * s, 9 * s);
  ctx.fillStyle = '#d8f4ff';
  ctx.fillRect(10 * s, 3 * s, 1 * s, 7 * s);
  // 剑格
  ctx.fillStyle = '#8a7a5a';
  ctx.fillRect(7 * s, 14 * s, 8 * s, 2 * s);
  // 剑柄
  ctx.fillStyle = '#3a3038';
  ctx.fillRect(10 * s, 16 * s, 2 * s, 3 * s);
  // 剑眼
  ctx.fillStyle = '#e05050';
  ctx.fillRect(8 * s, 12 * s, 1 * s, 1 * s);
  ctx.fillRect(13 * s, 12 * s, 1 * s, 1 * s);
}

export function getMonsterSprite(key) {
  if (monsterCache.has(key)) return monsterCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 20;
  canvas.height = 20;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (key === 'jianpo') {
    drawJianpo(ctx, 1);
  } else if (MONSTER_ART[key]) {
    ctx.save();
    ctx.translate(2, 2);
    drawMonsterArt(ctx, MONSTER_ART[key], 1);
    ctx.restore();
  } else {
    ctx.fillStyle = '#d05050';
    ctx.fillRect(4, 4, 12, 12);
  }
  monsterCache.set(key, canvas);
  return canvas;
}

export function drawMonsterPreview(canvas, key) {
  const ctx = canvas.getContext('2d');
  canvas.width = 200;
  canvas.height = 200;
  ctx.imageSmoothingEnabled = false;
  const grad = ctx.createRadialGradient(100, 100, 10, 100, 100, 100);
  grad.addColorStop(0, 'rgba(80,50,60,0.5)');
  grad.addColorStop(1, 'rgba(8,10,14,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 200, 200);
  const sprite = getMonsterSprite(key);
  const scale = key === 'jianpo' ? 8 : 9;
  const w = sprite.width * scale;
  const h = sprite.height * scale;
  ctx.drawImage(sprite, (200 - w) / 2, (200 - h) / 2, w, h);
}

export function drawMonsterPortrait(canvas, key) {
  const ctx = canvas.getContext('2d');
  canvas.width = 96;
  canvas.height = 112;
  ctx.imageSmoothingEnabled = false;
  const grad = ctx.createLinearGradient(0, 0, 0, 112);
  grad.addColorStop(0, '#1c2230');
  grad.addColorStop(0.6, '#12161f');
  grad.addColorStop(1, '#0b0d12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 112);
  const glow = ctx.createRadialGradient(48, 48, 4, 48, 48, 44);
  glow.addColorStop(0, 'rgba(111,200,232,0.24)');
  glow.addColorStop(1, 'rgba(111,200,232,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 112);
  const sprite = getMonsterSprite(key);
  const scale = 5;
  const w = sprite.width * scale;
  const h = sprite.height * scale;
  ctx.drawImage(sprite, (96 - w) / 2, (112 - h) / 2, w, h);
  const fade = ctx.createLinearGradient(0, 90, 0, 112);
  fade.addColorStop(0, 'rgba(11,13,18,0)');
  fade.addColorStop(1, 'rgba(11,13,18,0.95)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 84, 96, 28);
}

export function getItemIcon(id) {
  if (itemCache.has(id)) return itemCache.get(id);
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const r = (x, y, w, h, c) => rect(ctx, x, y, w, h, c);
  switch (id) {
    case 'huiqi_dan':
      r(5, 4, 6, 8, '#2a4a7a');
      r(4, 6, 8, 5, '#5a88c8');
      r(6, 5, 3, 2, '#a8ccf4');
      break;
    case 'jinkuang_yao':
      r(5, 6, 6, 7, '#7a3a30');
      r(4, 5, 8, 2, '#b06050');
      r(7, 3, 2, 3, '#d8c08a');
      break;
    case 'peiyuan_dan':
      r(4, 6, 8, 7, '#7a2a2a');
      r(5, 5, 6, 3, '#d86860');
      r(6, 6, 4, 2, '#f4c8a0');
      r(7, 3, 2, 2, '#d8c08a');
      break;
    case 'ningshen_dan':
      r(5, 6, 6, 7, '#2a4a7a');
      r(4, 6, 8, 4, '#5a88c8');
      r(6, 7, 3, 2, '#a8ccf4');
      r(7, 3, 2, 3, '#d8c08a');
      break;
    case 'dahuan_dan':
      r(4, 5, 8, 9, '#4a2a7a');
      r(4, 5, 8, 4, '#8a5ac8');
      r(6, 6, 4, 2, '#d0b0f4');
      r(6, 10, 4, 1, '#a878e0');
      r(7, 2, 2, 3, '#d8c08a');
      break;
    case 'lingcao':
      r(7, 8, 2, 6, '#3f7a3a');
      r(4, 5, 4, 3, '#6fb060');
      r(8, 3, 4, 4, '#8fd68a');
      r(5, 4, 1, 1, '#d8f4c0');
      break;
    case 'yaodan':
      r(4, 5, 8, 7, '#8a5a2a');
      r(5, 4, 6, 8, '#d8b06a');
      r(6, 5, 3, 2, '#f4e0a0');
      break;
    case 'lingshi':
      r(6, 2, 4, 12, '#3a7a8a');
      r(5, 5, 6, 7, '#7fc8d8');
      r(7, 3, 2, 8, '#c8f0f8');
      break;
    case 'taixu_yupai':
      r(4, 3, 8, 11, '#3a6a5a');
      r(5, 4, 6, 9, '#8fd0b8');
      r(7, 6, 2, 5, '#3a6a5a');
      r(6, 12, 4, 2, '#c9a86a');
      break;
    case 'zhiyuan':
      r(6, 3, 4, 5, '#d8a060');
      r(4, 5, 8, 2, '#e8c080');
      r(7, 8, 2, 2, '#b06a4a');
      r(7, 10, 1, 4, '#e8d0a0');
      break;
    case 'xuantie':
    case 'hantie':
    case 'lingwen_steel':
    case 'xingwen_iron':
    case 'dixin_molten_gold':
    case 'taixu_divine_iron':
    case 'shengdao_crystal_gold':
    case 'zhundi_divine_gold':
    case 'diyun_dao_gold': {
      const materialColors = {
        xuantie: ['#3a3e48', '#6a7484', '#9aa4b8'],
        hantie: ['#2f5968', '#5b9cb0', '#c4f0f8'],
        lingwen_steel: ['#355d42', '#6ca87a', '#c4f0c8'],
        xingwen_iron: ['#304b70', '#5d86b8', '#c4dcf8'],
        dixin_molten_gold: ['#6b3a22', '#c47a32', '#ffd88a'],
        taixu_divine_iron: ['#493568', '#8a68b8', '#e0c8ff'],
        shengdao_crystal_gold: ['#706038', '#c4a858', '#fff4c4'],
        zhundi_divine_gold: ['#704030', '#c87850', '#ffd0a8'],
        diyun_dao_gold: ['#702840', '#c84868', '#ffb0c8'],
      };
      const [shadow, base, shine] = materialColors[id] || materialColors.xuantie;
      r(3, 6, 10, 6, shadow);
      r(4, 5, 8, 4, base);
      r(5, 6, 3, 1, shine);
      r(9, 8, 2, 1, shine);
      break;
    }
    case 'lianqi_dan':
    case 'guiling_dan':
    case 'juqi_dan':
    case 'tieyu_dan':
    case 'huanghun_dan':
      r(4, 5, 8, 9, '#3a2a4a');
      r(5, 4, 6, 9, '#9870b8');
      r(6, 6, 4, 3, '#e0b8f0');
      r(7, 2, 2, 3, '#d8c08a');
      break;
    case 'deng_xin':
      r(7, 4, 2, 9, '#4a7a72');
      r(6, 3, 4, 5, '#7fc8bc');
      r(7, 1, 2, 3, '#e8cf9a');
      break;
    default:
      r(4, 4, 8, 8, '#6a6e78');
      r(5, 5, 6, 6, '#9aa0ac');
  }
  itemCache.set(id, canvas);
  return canvas;
}

export function getCharacterOptions(key) {
  return CHARACTERS[key] || CHARACTERS.player;
}
