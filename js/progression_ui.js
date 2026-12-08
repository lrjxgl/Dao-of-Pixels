import { ITEMS, SKILLS, PROFESSIONS, RECIPES, FORMATIONS, WEAPONS } from './data.js';
import { professionLevel, professionRank, PROFESSION_XP, tierMeta, gradeName, weaponStats, weaponSellValue, armorStats, armorSellValue, armorSetBonusStats, armorSetTotalStats, SKILL_RESEARCH, MIJI_OF, EXTRA_ITEMS, ARMORS, ARMOR_SETS, ARMOR_SLOTS, tianjiaoBaigongGoods, MATERIAL_PRICES, weaponKind, weaponUsableByHero, heroWeaponKind, baigongPrice } from './progression.js';
import { FORGE_MATERIALS } from './tier_content.js';

const number = (value) => Math.max(0, Math.floor(Number(value) || 0));
const statLabels = { atk: '攻击', def: '防御', hp: '气血', qi: '灵力', crit: '会心', lifesteal: '物理吸血', skillPower: '技能伤害' };

// 统一格式化属性键值（百分比属性显示为百分比）。
function formatStatEntries(stats) {
  return Object.entries(stats || {})
    .map(([key, value]) => `${statLabels[key] || key} +${['crit', 'lifesteal', 'skillPower'].includes(key) ? `${Math.round(value * 100)}%` : value}`)
    .join(' · ');
}
const recipeSystem = (professionId) => ({ alchemist: 'pill', formation_master: 'formation', artificer: 'weapon' })[professionId];

export class ProgressionUI {
  constructor(ui) {
    this.ui = ui;
  }

  get game() {
    return this.ui.game;
  }

  get p() {
    return this.game.progression;
  }

  // 通用批量交易控件：数量输入 + 最大数量 + 主操作按钮。
  quantityControls({ max = 999, unitPrice = 0, actionLabel = '购买', onSubmit, onMax, priceLabel = '合计', autoRun = true }) {
    const wrap = this.ui.node('div', 'prog-actions quantity-actions');
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.max = String(Math.max(1, Math.floor(max)));
    input.step = '1';
    input.value = '1';
    input.className = 'quantity-input';
    input.title = '输入购买/出售数量';
    const total = this.ui.node('span', 'skill-tag', unitPrice > 0 ? `${priceLabel} ${unitPrice} 灵石` : '');
    const normalize = () => {
      const value = Math.floor(Number(input.value) || 1);
      input.value = String(Math.min(Math.max(1, value), Math.max(1, Math.floor(max))));
      if (unitPrice > 0) total.textContent = `${priceLabel} ${unitPrice * Number(input.value)} 灵石`;
      return Number(input.value);
    };
    input.addEventListener('input', () => {
      const value = Math.max(1, Math.floor(Number(input.value) || 1));
      if (unitPrice > 0) total.textContent = `${priceLabel} ${unitPrice * value} 灵石`;
    });
    input.addEventListener('change', normalize);
    const maxButton = this.ui.node('button', 'chip', '最大');
    maxButton.type = 'button';
    maxButton.disabled = max < 1;
    maxButton.addEventListener('click', () => {
      input.value = String(Math.max(1, Math.floor(max)));
      normalize();
      if (onMax) onMax(Number(input.value));
    });
    const submit = this.ui.node('button', 'primary-btn', actionLabel);
    submit.type = 'button';
    submit.disabled = max < 1;
    submit.addEventListener('click', () => {
      const count = normalize();
      if (autoRun) this.run(() => onSubmit(count));
      else onSubmit(count);
    });
    wrap.append(input, maxButton, total, submit);
    return wrap;
  }

  renderEquipment(body, section = 'all') {
    const s = this.game.state;
    const data = this.p.data;
    const showWeapons = section === 'all' || section === 'weapons';
    const showArmors = section === 'all' || section === 'armors';
    const showFormations = section === 'all' || section === 'formations';
    const actions = (label, handler, primary = false) => {
      const button = this.ui.node('button', primary ? 'primary-btn' : 'chip', label);
      button.type = 'button';
      button.addEventListener('click', handler);
      return button;
    };
    body.appendChild(this.ui.node('p', 'mem-empty', `灵石 ${number(s.lingshi)} · 武器属性即时参战；阵法仅在其作用区域内提供增益，多阵重叠可叠加。`));
    const links = this.ui.node('div', 'setting-actions');
    for (const [panel, label] of [['crafting', '百工坊 · 制造与参悟'], ['auction', '珍宝阁 · 拍卖行'], ['character', '角色 · 技能装配']]) {
      const link = this.ui.node('button', 'chip', label);
      link.type = 'button';
      link.addEventListener('click', () => this.ui.openPanel(panel));
      links.appendChild(link);
    }
    body.appendChild(links);

    if (showWeapons) {
    const weaponTitle = this.ui.node('div', 'section-title weapon-section-title');
    weaponTitle.appendChild(this.ui.node('span', '', `兵器谱 ${data.weapons.length} 把`));
    const unsuitableSales = this.p.unsuitableWeaponSales();
    const unsuitableValue = unsuitableSales.reduce((sum, entry) => sum + entry.value, 0);
    const bulkSellButton = actions(
      `一键出售非${heroWeaponKind(s.hero)}兵器${unsuitableSales.length ? `（${unsuitableSales.length} 件 · ${unsuitableValue} 石）` : ''}`,
      () => {
        const preview = this.p.unsuitableWeaponSales();
        if (!preview.length) return;
        const total = preview.reduce((sum, entry) => sum + entry.value, 0);
        this.ui.confirm(
          `出售全部非本系（${heroWeaponKind(s.hero)}）兵器？\n\n将出售 ${preview.length} 件，共获得 ${total} 灵石。\n已装备、拍卖行挂单及未知模板的兵器会保留；阵图、护具、丹药和材料不受影响。`,
          () => this.run(() => this.p.sellUnsuitableWeapons()),
        );
      },
    );
    bulkSellButton.disabled = unsuitableSales.length === 0;
    bulkSellButton.title = `只出售当前英雄无法装备的兵器；适修的${heroWeaponKind(s.hero)}兵器、已装备与挂单物品不会出售`;
    weaponTitle.appendChild(bulkSellButton);
    body.appendChild(weaponTitle);
    const weapons = this.ui.node('div', 'prog-list');
    for (const weapon of data.weapons) {
      const template = WEAPONS[weapon.templateId];
      const meta = tierMeta('weapon', template.tier, template.grade);
      const stats = weaponStats(weapon.templateId, weapon.upgrade);
      const equipped = data.equippedWeaponId === weapon.id;
      const row = this.ui.node('div', `skill-row${equipped ? ' equipped' : ''}`);
      row.style.borderLeftColor = meta.color;
      const info = this.ui.node('div', 'skill-info');
      const name = this.ui.node('div', 'skill-name-row');
      name.appendChild(this.ui.node('span', 's-name', this.p.weaponName(weapon)));
      name.appendChild(this.ui.node('span', 'skill-tag', `${meta.name}·${meta.gradeName}`));
      const usable = weaponUsableByHero(template, s.hero);
      name.appendChild(this.ui.node('span', 'skill-tag', `${weaponKind(template) || template.kind}系 · ${usable ? '适修' : `不适修（仅可用${heroWeaponKind(s.hero)}）`}`));
      info.appendChild(name);
      info.appendChild(this.ui.node('div', 's-desc', template.desc));
      info.appendChild(this.ui.node('div', 's-cost', Object.entries(stats).map(([key, value]) => `${statLabels[key]} +${['crit', 'lifesteal', 'skillPower'].includes(key) ? `${Math.round(value * 100)}%` : value}`).join(' · ')));
      if (!usable) info.appendChild(this.ui.node('div', 's-cost', '当前英雄无法装备此兵器，它不会提供属性；仍可保留、强化、升品、出售或留给其他道途。'));
      const buttons = this.ui.node('div', 'prog-actions');
      const equipButton = actions(equipped ? '卸下' : usable ? '装备' : '不可装备', () => this.run(() => this.p.equipWeapon(equipped ? null : weapon.id)));
      if (!usable && !equipped) equipButton.disabled = true;
      buttons.appendChild(equipButton);
      const upgradeInfo = this.p.weaponUpgradeCost(weapon.id);
      if (upgradeInfo) {
        const owned = this.game.itemCount(upgradeInfo.materialId);
        const enough = owned >= upgradeInfo.materialCount && s.lingshi >= upgradeInfo.cost;
        const label = `强化（${upgradeInfo.materialName} ${owned}/${upgradeInfo.materialCount} · ${upgradeInfo.cost} 石）`;
        const upgradeButton = actions(label, () => this.run(() => this.p.upgradeWeapon(weapon.id)));
        if (!enough) upgradeButton.classList.add('material-short');
        buttons.appendChild(upgradeButton);
      }
      const synthInfo = this.p.weaponSynthesisInfo(weapon.id);
      if (synthInfo.ok) {
        const materialOwned = this.game.itemCount(synthInfo.materialId);
        const gemOwned = this.game.itemCount(synthInfo.gemId);
        const hasWeaponBody = Boolean(synthInfo.material);
        const enough = hasWeaponBody && materialOwned >= synthInfo.materialCount && gemOwned >= synthInfo.gemCount && s.lingshi >= synthInfo.cost;
        const synthButton = actions('合成升品', () => this.run(() => this.p.synthesize(weapon.id)));
        if (!enough) synthButton.classList.add('material-short');
        buttons.appendChild(synthButton);
        const targetMeta = tierMeta('weapon', synthInfo.target.tier, synthInfo.target.grade);
        info.appendChild(this.ui.node('div', 's-cost', `升品目标：${synthInfo.target.name}（${targetMeta.name}·${targetMeta.gradeName}）；需另一把同阶同品级 +5 器胚，另耗 ${synthInfo.materialName} ${materialOwned}/${synthInfo.materialCount}、${synthInfo.gemName} ${gemOwned}/${synthInfo.gemCount}、灵石 ${synthInfo.cost}${hasWeaponBody ? '' : '（缺器胚）'}。`));
      } else {
        buttons.appendChild(actions('合成', () => this.run(() => this.p.synthesize(weapon.id))));
      }
      if (!equipped && !data.auction.listings.some((listing) => listing.weaponId === weapon.id)) {
        buttons.appendChild(actions(`出售（${weaponSellValue(weapon.templateId, weapon.upgrade)} 石）`, () => this.run(() => this.p.sellWeapon(weapon.id))));
      }
      row.append(info, buttons);
      weapons.appendChild(row);
    }
    if (!weapons.children.length) weapons.appendChild(this.ui.node('div', 'mem-empty', '尚无兵器。学会炼器师后可锻造，也可到拍卖行购买。'));
    body.appendChild(weapons);
    body.appendChild(this.ui.node('p', 'mem-empty', '强化与合成均按兵器阶位消耗对应锻材：一阶玄铁、二阶寒铁、三阶灵纹钢、四阶星纹铁、五阶地心熔金、六阶太虚神铁、七阶圣道金晶、八阶准帝神金、九阶帝韵道金。合成规则：两把同阶同品级且强化 +5 的兵器进阶为下一品级，合成后的新兵器强化次数清零；跨阶时按目标阶位消耗锻材与宝石，宝石仍为灵纹石→魂晶石→地心灵晶→天外陨晶→帝韵神晶，九阶帝器合成需帝韵神晶 ×2。高阶锻材可在对应境界的炼器堂、天骄城百工坊获得，也会由同阶强敌掉落。九阶帝器为最高阶。'));
    }

    // 护具：头冠 / 护甲 / 护手 / 战靴 / 腰带，同套触发套装加成
    if (showArmors) {
    const armorTitle = this.ui.node('div', 'section-title');
    armorTitle.appendChild(this.ui.node('span', '', `护具 ${data.armors.length} 件`));
    const staleSales = this.p.staleArmorSales();
    const staleValue = staleSales.reduce((sum, entry) => sum + entry.value, 0);
    const tierLimit = this.game.playerItemTier() - 2;
    const staleSellButton = actions(
      `一键出售过时护具${staleSales.length ? `（${staleSales.length} 件 · ${staleValue} 石）` : ''}`,
      () => {
        const preview = this.p.staleArmorSales();
        if (!preview.length) return;
        const total = preview.reduce((sum, entry) => sum + entry.value, 0);
        this.ui.confirm(
          `出售全部过时护具？\n\n将出售 ${preview.length} 件（等阶不高于 ${tierLimit} 阶），共获得 ${total} 灵石。\n已装备的护具与当前等阶两阶以内的护具会保留；兵器、阵图、丹药和材料不受影响。`,
          () => this.run(() => this.p.sellStaleArmors()),
        );
      },
    );
    staleSellButton.disabled = staleSales.length === 0;
    staleSellButton.title = `只出售等阶比玩家低两阶及以上的护具（当前 ≤ ${tierLimit} 阶）；已装备的护具不会出售`;
    armorTitle.appendChild(staleSellButton);
    body.appendChild(armorTitle);
    // 套装一览：显示套装与配件，集齐可一键换装；另提供各部位最优的自动换装
    const equippedIds = Object.values(data.equippedArmor || {});
    const setToolbar = this.ui.node('div', 'prog-actions');
    setToolbar.appendChild(actions('自动换装（各部位最优）', () => this.run(() => this.p.autoEquipBestArmors())));
    body.appendChild(setToolbar);
    const setList = this.ui.node('div', 'prog-list');
    const setStatus = this.p.armorSetStatus(s, data);
    for (const [setId, set] of Object.entries(ARMOR_SETS)) {
      const status = setStatus.rows.find((row) => row.setId === setId);
      const ownedPieces = set.pieces.filter((templateId) => data.armors.some((armor) => armor.templateId === templateId));
      if (!ownedPieces.length) continue;
      const complete = ownedPieces.length === set.pieces.length;
      const row = this.ui.node('div', `skill-row${status.complete ? ' equipped' : ''}`);
      const info = this.ui.node('div', 'skill-info');
      const nameRow = this.ui.node('div', 'skill-name-row');
      nameRow.appendChild(this.ui.node('span', 's-name', `${set.name}（${ARMORS[set.pieces[0]]?.tier || '?'} 阶）`));
      nameRow.appendChild(this.ui.node('span', 'skill-tag', set.attackType === 'magic' ? '魔法系' : '物理系'));
      nameRow.appendChild(this.ui.node('span', 'skill-tag', `已拥有 ${ownedPieces.length}/${set.pieces.length}`));
      const statusText = status.complete
        ? `已激活 ${status.total}/${status.total}`
        : status.allPiecesEquipped && !status.routeMatch
          ? '道途不符 · 套装效果不激活'
          : `未激活 · 已装备 ${status.count}/${status.total}`;
      nameRow.appendChild(this.ui.node('span', 'skill-tag', statusText));
      info.appendChild(nameRow);
      info.appendChild(
        this.ui.node('div', 's-desc', `配件：${set.pieces.map((templateId) => {
          const owned = data.armors.some((armor) => armor.templateId === templateId);
          const missing = status.missing.includes(templateId);
          return `${ARMORS[templateId]?.name || templateId}${!owned ? '（未获得）' : missing ? '（未装备或已失效）' : '（已装备）'}`;
        }).join(' · ')}`),
      );
      info.appendChild(this.ui.node('div', 's-cost', `全套额外奖励合计（不含配件基础属性；${set.attackType === 'magic' ? '魔法道途' : '物理道途'}穿齐全部 ${set.pieces.length} 件后生效，缺件或道途不符均不激活）：${this.setBonusText(armorSetBonusStats(set))}`));
      info.appendChild(this.ui.node('div', 's-cost', `全套总属性（全部配件基础属性 + 上述额外奖励）：${formatStatEntries(armorSetTotalStats(set))}`));
      row.appendChild(info);
      const setButtons = this.ui.node('div', 'prog-actions');
      if (complete) setButtons.appendChild(actions('一键换装', () => this.run(() => this.p.equipArmorSet(setId))));
      row.appendChild(setButtons);
      setList.appendChild(row);
    }
    if (!setList.children.length) setList.appendChild(this.ui.node('div', 'mem-empty', '尚无成套护具。可到炼器堂购买散件，或击杀强敌、完成任务凑齐套装。'));
    body.appendChild(setList);
    const armorList = this.ui.node('div', 'prog-list');
    // 护具按部位分组显示：头冠 / 护甲 / 护手 / 战靴 / 腰带
    const armorsBySlot = Object.keys(ARMOR_SLOTS)
      .map((slot) => ({ slot, list: data.armors.filter((armor) => ARMORS[armor.templateId]?.slot === slot) }))
      .filter((group) => group.list.length);
    for (const { slot, list } of armorsBySlot) {
      const groupTitle = this.ui.node('div', 'section-title', `${ARMOR_SLOTS[slot]} · ${list.length} 件`);
      groupTitle.style.fontSize = '0.72em';
      groupTitle.style.margin = '0.8em 0 0.35em';
      armorList.appendChild(groupTitle);
      for (const armor of list) {
        const template = ARMORS[armor.templateId];
        if (!template) continue;
        const meta = tierMeta('weapon', template.tier, template.grade);
        const set = ARMOR_SETS[template.set];
        const equipped = data.equippedArmor?.[template.slot] === armor.id;
        const usable = this.p.armorUsable(armor);
        const row = this.ui.node('div', `skill-row${equipped ? ' equipped' : ''}`);
        row.style.borderLeftColor = meta.color;
        const info = this.ui.node('div', 'skill-info');
        const name = this.ui.node('div', 'skill-name-row');
        name.appendChild(this.ui.node('span', 's-name', this.p.armorName(armor)));
        name.appendChild(this.ui.node('span', 'skill-tag', `${ARMOR_SLOTS[template.slot]} · ${meta.name}·${meta.gradeName}`));
        if (set) name.appendChild(this.ui.node('span', 'skill-tag', `${set.name} · ${set.attackType === 'magic' ? '魔法' : '物理'}`));
        if (!usable) name.appendChild(this.ui.node('span', 'skill-tag', `超阶失效 · 需${this.game.itemTierRealmName(Math.max(1, template.tier - 1))}`));
        info.appendChild(name);
        const stats = armorStats(armor.templateId, armor.upgrade);
        info.appendChild(this.ui.node('div', 's-desc', template.desc));
        info.appendChild(
          this.ui.node('div', 's-cost', Object.entries(stats).map(([key, value]) => `${statLabels[key]} +${['crit', 'lifesteal', 'skillPower'].includes(key) ? `${Math.round(value * 100)}%` : value}`).join(' · ')),
        );
        if (set) {
          const active = setStatus.activeIds.has(template.set);
          const setRow = setStatus.rows.find((row) => row.setId === template.set);
          const inactiveText = setRow?.allPiecesEquipped && !setRow.routeMatch
            ? `已穿齐，但此套为${set.attackType === 'magic' ? '魔法系' : '物理系'}，与当前道途不符，套装效果不激活`
            : `需${set.attackType === 'magic' ? '魔法道途' : '物理道途'}穿齐全部 ${set.pieces.length} 件才激活（当前${setRow?.count || 0}/${set.pieces.length}，缺件不生效）`;
          info.appendChild(this.ui.node('div', 's-cost', `${active ? '整套已激活，额外奖励已计入角色属性' : inactiveText}：${this.setBonusText(armorSetBonusStats(set))}`));
          info.appendChild(this.ui.node('div', 's-cost', `全套总属性（配件基础 + 额外奖励）：${formatStatEntries(armorSetTotalStats(set))}`));
        }
        row.appendChild(info);
        const armorButtons = this.ui.node('div', 'prog-actions');
        const equipButton = actions(equipped ? '卸下' : usable ? '装备' : '超阶不可装备', () => this.run(() => this.p.equipArmor(template.slot, equipped ? null : armor.id)));
        if (!usable && !equipped) equipButton.disabled = true;
        armorButtons.appendChild(equipButton);
        if (!equipped) {
          armorButtons.appendChild(actions(`出售（${armorSellValue(armor.templateId, armor.upgrade)} 石）`, () => this.run(() => this.p.sellArmor(armor.id))));
        }
        row.appendChild(armorButtons);
        armorList.appendChild(row);
      }
    }
    if (!armorList.children.length) armorList.appendChild(this.ui.node('div', 'mem-empty', '尚无护具。可到太虚山门·炼器堂购买或打造。'));
    body.appendChild(armorList);
    }

    if (showFormations) {
    body.appendChild(this.ui.node('div', 'section-title', `阵图行囊 ${data.formations.length} 卷`));
    const formations = this.ui.node('div', 'prog-list');
    for (const inst of data.formations) {
      const def = FORMATIONS[inst.id];
      if (!def) continue;
      const meta = tierMeta('formation', def.tier, def.grade);
      const row = this.ui.node('div', 'skill-row');
      row.style.borderLeftColor = meta.color;
      const info = this.ui.node('div', 'skill-info');
      const name = this.ui.node('div', 'skill-name-row');
      name.appendChild(this.ui.node('span', 's-name', def.name));
      name.appendChild(this.ui.node('span', 'skill-tag', `${meta.name}·${meta.gradeName}`));
      if (def.active) name.appendChild(this.ui.node('span', 'skill-tag', '战斗可开启'));
      if (def.tower) name.appendChild(this.ui.node('span', 'skill-tag', '防御塔'));
      info.appendChild(name);
      info.appendChild(this.ui.node('div', 's-desc', def.desc));
      info.appendChild(this.ui.node('div', 's-cost', `作用范围 ${this.p.formationRadiusTiles(def)} 格：仅身处阵域内时获得属性，离开后失效；多座阵域重叠时逐座叠加。`));
      info.appendChild(this.ui.node('div', 's-cost', `一次性消耗：布阵后此卷消失，无法收起或移阵；有效期半天（游戏时间），到期自动散去。`));
      row.appendChild(info);
      row.appendChild(actions('布阵', () => this.run(() => this.p.equipFormation(inst.uid))));
      formations.appendChild(row);
    }
    if (!formations.children.length) formations.appendChild(this.ui.node('div', 'mem-empty', '尚未获得阵图。可向阵法师学习制作。'));
    body.appendChild(formations);
    }
  }

  renderCrafting(body, onlyProfession = null) {
    const data = this.p.data;
    body.appendChild(this.ui.node('p', 'mem-empty', '拜师后制造消耗灵石与材料，成功率 100%，并提升职业熟练度；尚未拜师的技艺可点击「委托」，由地图上的匠师代为打造（费用 ×2.5，不计熟练度）。三系各有十级称谓，达到对应等级才能制作高阶器物。'));
    for (const [professionId, profession] of Object.entries(PROFESSIONS).filter(([id]) => !onlyProfession || id === onlyProfession)) {
      const learned = data.professions[professionId];
      const level = learned ? professionLevel(learned.xp) : 0;
      const nextXp = PROFESSION_XP[level];
      body.appendChild(this.ui.node('div', 'section-title', `${profession.name} · ${learned ? `${professionRank(professionId, learned.xp)} ${level} 级（${learned.xp}${nextXp === undefined ? '，满级' : ` / ${nextXp}`}）` : '尚未拜师 · 可委托匠师'} `));
      const recipes = Object.entries(RECIPES).filter(([, recipe]) => recipe.profession === professionId);
      if (!recipes.length) body.appendChild(this.ui.node('p', 'mem-empty', '暂无配方。'));
      const groups = new Map();
      for (const [id, recipe] of recipes) {
        const output = this.outputDefinition(recipe.output);
        const tier = output?.tier || 1;
        if (!groups.has(tier)) groups.set(tier, []);
        groups.get(tier).push([id, recipe, output]);
      }
      for (const [tier, entries] of [...groups].sort(([a], [b]) => a - b)) {
        const details = document.createElement('details');
        details.className = 'recipe-tier';
        const summary = document.createElement('summary');
        const output = entries[0][2];
        summary.textContent = `${tierMeta(recipeSystem(professionId), tier, output?.grade || 0)?.name || `${tier} 阶`} · ${entries.length} 项配方`;
        details.appendChild(summary);
        for (const [id, recipe, output] of entries) {
          const commissioning = !learned;
          const unlocked = commissioning || level >= recipe.level;
          const owned = recipe.output.type === 'formation' && data.formations.some((f) => f.id === recipe.output.id);
          const row = this.ui.node('div', 'skill-row');
          const info = this.ui.node('div', 'skill-info');
          info.appendChild(this.ui.node('div', 'skill-name-row', recipe.name));
          info.appendChild(this.ui.node('div', 's-desc', this.outputName(recipe.output)));
          const cost = commissioning ? Math.round(recipe.cost * 2.5) : recipe.cost;
          const requirement = commissioning
            ? `委托匠师 · 费用 ×2.5`
            : `${PROFESSIONS[professionId].ranks[recipe.level - 1]} ${recipe.level} 级${unlocked ? '' : ' · 未解锁'}`;
          info.appendChild(this.ui.node('div', 's-cost', `${requirement} · 灵石 ${cost} · ${Object.entries(recipe.materials).map(([material, count]) => `${ITEMS[material]?.name || material} ${this.game.itemCount(material)}/${count}`).join(' · ')}${commissioning ? '' : ` · 熟练度 +${recipe.xp}`}`));
          row.appendChild(info);
          const button = this.ui.node('button', 'chip', owned ? '已拥有' : commissioning ? '委托' : unlocked ? '制作' : '未解锁');
          button.type = 'button';
          button.disabled = owned;
          button.addEventListener('click', () => this.run(() => this.p.craft(id, commissioning)));
          row.appendChild(button);
          details.appendChild(row);
        }
        body.appendChild(details);
      }
      const skills = Object.entries(SKILL_RESEARCH).filter(([, research]) => research.profession === professionId);
      if (skills.length) {
        body.appendChild(this.ui.node('div', 'section-title', `${profession.name} · 功法参悟`));
        for (const [id, research] of skills) {
          const known = this.game.state.skills.includes(id);
          const skill = SKILLS[id];
          const mijiId = MIJI_OF[id];
          const mijiCount = this.game.itemCount(mijiId);
          const row = this.ui.node('div', 'skill-row');
          const info = this.ui.node('div', 'skill-info');
          info.appendChild(this.ui.node('div', 'skill-name-row', skill.name));
          info.appendChild(this.ui.node('div', 's-desc', skill.desc));
          info.appendChild(this.ui.node('div', 's-cost', `需要${profession.ranks[research.level - 1]} ${research.level} 级 · ${research.cost} 灵石 · 秘笈 ${ITEMS[mijiId]?.name || '残卷'}（持有 ${mijiCount}）`));
          row.appendChild(info);
          const button = this.ui.node('button', 'chip', known ? '已习得' : mijiCount < 1 ? '缺秘笈' : '参悟');
          button.type = 'button';
          button.disabled = known || !learned || level < research.level || mijiCount < 1;
          button.addEventListener('click', () => this.run(() => this.p.learnGongfa(id)));
          row.appendChild(button);
          body.appendChild(row);
        }
      }
    }
  }

  // 临江城、皇城百工坊：丹药、阵图、兵器与一至四阶锻材
  renderBaigongShop(body) {
    const requested = this.ui.panelArg || 'pill';
    const kind = ['pill', 'formation', 'weapon', 'material'].includes(requested) ? requested : 'pill';
    const maxTier = 4;
    const system = kind === 'pill' ? 'pill' : kind === 'formation' ? 'formation' : kind === 'weapon' ? 'weapon' : 'material';
    const configs = {
      pill: {
        intro: '丹霞散人的丹炉日夜不熄，炉边竹筐里码着常用丹药。此处只售一至四阶的丹药——更高阶的丹药请到宗门丹房委托慕言炼制，或于拍卖行竞价。',
        defs: EXTRA_ITEMS,
      },
      formation: {
        intro: '布阵先生的阵阁里挂满拓印阵图。此处只售一至四阶的阵图——更高阶的阵图请到宗门藏经阁委托枯桐铭刻，或于拍卖行竞价。',
        defs: FORMATIONS,
      },
      weapon: {
        intro: '铸剑宗师的剑庐里兵器成排。此处只售一至四阶的兵器——更高阶的兵器请到青云村铁匠铺委托赵铁山锻造，或于拍卖行竞价。',
        defs: WEAPONS,
      },
      material: {
        intro: '剑庐料场整齐码放着玄铁、寒铁、灵纹钢与星纹铁。此处供应一至四阶锻材，可用于兵器打造、强化、升品与护具锻造；更高阶锻材可前往炼器堂或天骄城百工坊选购。',
        defs: FORGE_MATERIALS,
      },
    };
    const tabs = this.ui.node('div', 'setting-actions');
    for (const [id, label] of [['pill', '丹药'], ['formation', '阵图'], ['weapon', '兵器'], ['material', '锻材']]) {
      const tab = this.ui.node('button', id === kind ? 'primary-btn' : 'chip', label);
      tab.type = 'button';
      tab.addEventListener('click', () => {
        if (id !== kind) this.ui.openPanel(this.ui.currentPanel, id);
      });
      tabs.appendChild(tab);
    }
    body.appendChild(tabs);
    const config = configs[kind];
    body.appendChild(this.ui.node('p', 'mem-empty', config.intro));
    // 限购：只售不高于当前境界阶位的商品
    const playerTier = this.game.playerItemTier();
    body.appendChild(this.ui.node('p', 'mem-empty', `限购：只售不高于当前境界阶位（${playerTier} 阶）的商品。境界越高，可购阶位越高。`));
    const entries = Object.entries(config.defs)
      .map(([id, def]) => ({ id, def, tier: def.tier || 1, price: baigongPrice(kind, def) }))
      .filter((entry) => entry.tier <= maxTier && entry.tier <= playerTier)
      .sort((a, b) => a.tier - b.tier || a.price - b.price);
    if (!entries.length) body.appendChild(this.ui.node('p', 'mem-empty', '暂无货品。'));
    for (const entry of entries) {
      const def = entry.def;
      const meta = tierMeta(system, entry.tier, def.grade || 0);
      const tierLabel = meta
        ? `${meta.name}${meta.gradeName !== '下品' ? ` · ${meta.gradeName}` : ''}`
        : `${entry.tier} 阶锻材`;
      const row = this.ui.node('div', 'skill-row');
      const info = this.ui.node('div', 'skill-info');
      info.appendChild(this.ui.node('div', 'skill-name-row', `${def.name}（${tierLabel}）`));
      info.appendChild(this.ui.node('div', 's-desc', def.desc || ''));
      const ownedMaterial = kind === 'material' ? ` · 已持有 ${this.game.itemCount(entry.id)}` : '';
      info.appendChild(this.ui.node('div', 's-cost', `售价 ${entry.price} 灵石 · 持有灵石 ${this.game.state.lingshi}${ownedMaterial}`));
      row.appendChild(info);
      const maxAffordable = Math.min(999, Math.floor((Number(this.game.state.lingshi) || 0) / entry.price));
      row.appendChild(this.quantityControls({
        max: Math.max(0, maxAffordable),
        unitPrice: entry.price,
        actionLabel: maxAffordable > 0 ? '购买' : '灵石不足',
        onSubmit: (count) => this.p.buyBaigong(kind, entry.id, count),
      }));
      body.appendChild(row);
    }
  }

  // 中州天骄城百工坊：五至九阶高级成品，按玩家当前境界阶位逐阶解锁
  renderTianjiaoBaigong(body) {
    const requested = this.ui.panelArg || 'pill';
    const kind = ['pill', 'weapon', 'formation', 'material'].includes(requested) ? requested : 'pill';
    const playerTier = this.game.playerItemTier();
    const tabs = this.ui.node('div', 'setting-actions');
    for (const [id, label] of [['pill', '高级丹药'], ['weapon', '高阶兵器'], ['formation', '高阶阵图'], ['material', '锻材']]) {
      const tab = this.ui.node('button', id === kind ? 'primary-btn' : 'chip', label);
      tab.type = 'button';
      tab.addEventListener('click', () => {
        if (id !== kind) this.ui.openPanel('tianjiao_baigong', id);
      });
      tabs.appendChild(tab);
    }
    body.appendChild(tabs);
    body.appendChild(this.ui.node('p', 'mem-empty', `天骄城百工坊只售五至九阶珍品。当前为 ${this.game.realmName}，可购入不高于 ${playerTier} 阶的货物；每一阶需达到对应大境界一重，未解锁商品可查看但不能购买。`));
    body.appendChild(this.ui.node('p', 'mem-empty', `持有灵石 ${number(this.game.state.lingshi)} · 丹药购得后进入行囊，兵器可重复购置，阵图以独立实例进入阵法栏。`));

    const goods = tianjiaoBaigongGoods(kind);
    if (!goods.length) body.appendChild(this.ui.node('div', 'mem-empty', '本页暂无货物。'));
    const list = this.ui.node('div', 'prog-list');
    for (const entry of goods) {
      const unlocked = entry.tier <= playerTier;
      const affordable = this.game.state.lingshi >= entry.price;
      const meta = tierMeta(entry.system, entry.tier, entry.def.grade || 0);
      const row = this.ui.node('div', 'skill-row');
      const info = this.ui.node('div', 'skill-info');
      const name = this.ui.node('div', 'skill-name-row');
      name.appendChild(this.ui.node('span', 's-name', entry.def.name));
      if (meta) name.appendChild(this.ui.node('span', 'skill-tag', `${meta.name}${meta.gradeName !== '下品' ? ` · ${meta.gradeName}` : ''}`));
      if (!unlocked) name.appendChild(this.ui.node('span', 'skill-tag', `需${this.game.itemTierRealmName(entry.tier)}`));
      info.appendChild(name);
      info.appendChild(this.ui.node('div', 's-desc', entry.def.desc || meta?.feature || ''));
      const details = [`售价 ${entry.price} 灵石`];
      if (kind === 'weapon') {
        const stats = weaponStats(entry.id, 0);
        details.push(Object.entries(stats).map(([key, value]) => `${statLabels[key] || key} +${['crit', 'lifesteal', 'skillPower'].includes(key) ? `${Math.round(value * 100)}%` : value}`).join(' · '));
      }
      if (kind === 'formation') details.push(`${entry.def.tower ? '防御塔阵' : entry.def.active ? '主动阵' : '常驻阵'} · 布阵后按时效消散`);
      if (kind === 'material') details.push(`锻材 · 用于${entry.tier}阶兵器强化、打造与跨阶合成`);
      if (!unlocked) details.push(`尚未解锁：${this.game.itemTierRealmName(entry.tier)}`);
      info.appendChild(this.ui.node('div', 's-cost', details.filter(Boolean).join(' · ')));
      row.appendChild(info);
      if (!unlocked) {
        const button = this.ui.node('button', 'chip', `${entry.tier} 阶未解锁`);
        button.type = 'button';
        button.disabled = true;
        button.title = `达到${this.game.itemTierRealmName(entry.tier)}后可购买`;
        row.appendChild(button);
      } else {
        const maxAffordable = Math.min(999, Math.floor((Number(this.game.state.lingshi) || 0) / entry.price));
        row.appendChild(this.quantityControls({
          max: Math.max(0, maxAffordable),
          unitPrice: entry.price,
          actionLabel: maxAffordable > 0 ? '购买' : '灵石不足',
          onSubmit: (count) => this.p.buyTianjiaoBaigong(kind, entry.id, count),
        }));
      }
      list.appendChild(row);
    }
    body.appendChild(list);
  }

  outputDefinition(output) {
    if (output.type === 'item') return ITEMS[output.id];
    if (output.type === 'formation') return FORMATIONS[output.id];
    if (output.type === 'armor') return ARMORS[output.id];
    return WEAPONS[output.id];
  }

  auctionItemName(entry) {
    if (entry.type === 'weapon') return `${WEAPONS[entry.id]?.name}${entry.upgrade ? ` +${entry.upgrade}` : ''}`;
    if (entry.type === 'formation') return FORMATIONS[entry.id]?.name;
    return ITEMS[entry.id]?.name;
  }

  outputName(output) {
    if (output.type === 'item') return `获得 ${ITEMS[output.id]?.name} ×${output.count || 1}`;
    if (output.type === 'formation') return `获得阵图「${FORMATIONS[output.id]?.name}」`;
    if (output.type === 'armor') return `获得护具「${ARMORS[output.id]?.name}」`;
    return `获得兵器「${WEAPONS[output.id]?.name}」`;
  }

  setBonusText(bonus) {
    return Object.entries(bonus || {}).map(([key, value]) => `${statLabels[key]} +${['crit', 'lifesteal', 'skillPower'].includes(key) ? `${Math.round(value * 100)}%` : value}`).join(' · ');
  }

  renderForgeMaterials(body, minTier = 1, maxTier = 4) {
    const playerTier = this.game.playerItemTier();
    body.appendChild(this.ui.node('p', 'mem-empty', `锻材按兵器阶位解锁，当前可购至 ${playerTier} 阶。强化当前阶兵器只消耗本阶锻材；跨阶合成按目标阶位消耗。`));
    const list = this.ui.node('div', 'prog-list');
    const entries = Object.entries(FORGE_MATERIALS)
      .map(([id, def]) => ({ id, ...def }))
      .filter((entry) => entry.tier >= minTier && entry.tier <= maxTier && entry.tier <= 9)
      .sort((a, b) => a.tier - b.tier);
    for (const entry of entries) {
      const unlocked = entry.tier <= playerTier;
      const owned = this.game.itemCount(entry.id);
      const row = this.ui.node('div', 'skill-row');
      const info = this.ui.node('div', 'skill-info');
      const title = this.ui.node('div', 'skill-name-row');
      title.appendChild(this.ui.node('span', 's-name', entry.name));
      title.appendChild(this.ui.node('span', 'skill-tag', `${entry.tier} 阶锻材`));
      if (!unlocked) title.appendChild(this.ui.node('span', 'skill-tag', `需${this.game.itemTierRealmName(entry.tier)}`));
      info.appendChild(title);
      info.appendChild(this.ui.node('div', 's-desc', entry.desc));
      info.appendChild(this.ui.node('div', 's-cost', `持有 ${owned} · 单价 ${entry.price} 灵石`));
      row.appendChild(info);
      const button = this.ui.node('button', 'chip', unlocked ? '购买 ×1' : '未解锁');
      button.type = 'button';
      button.disabled = !unlocked;
      button.addEventListener('click', () => this.run(() => this.p.buyForgeMaterial(entry.id)));
      row.appendChild(button);
      list.appendChild(row);
    }
    body.appendChild(list);
  }

  // 炼丹堂 / 炼器堂：购买货架（丹药 / 兵器 / 护具）
  renderHallShop(body, kind) {
    const s = this.game.state;
    // 限购：只售不高于当前境界阶位的商品
    const playerTier = this.game.playerItemTier();
    const entries = kind === 'pill'
      ? Object.values(EXTRA_ITEMS).filter((item) => item.kind === '丹药' && item.price && (item.tier || 1) <= 6 && (item.tier || 1) <= playerTier)
      : kind === 'armor'
        ? Object.values(ARMORS).filter((armor) => armor.source === 'shop' && (armor.tier || 1) <= playerTier)
        : Object.values(WEAPONS).filter((weapon) => weapon.tier <= 3 && weapon.tier <= playerTier);
    body.appendChild(this.ui.node('p', 'mem-empty', `灵石 ${number(s.lingshi)} · 购得即入库，可在行囊中装备或服用。只售不高于当前境界阶位（${playerTier} 阶）的商品。`));
    const list = this.ui.node('div', 'prog-list');
    for (const entry of entries) {
      const row = this.ui.node('div', 'skill-row');
      const info = this.ui.node('div', 'skill-info');
      const name = this.ui.node('div', 'skill-name-row');
      name.appendChild(this.ui.node('span', 's-name', entry.name));
      const meta = tierMeta(kind === 'pill' ? 'pill' : 'weapon', entry.tier || 1, entry.grade || 0);
      name.appendChild(this.ui.node('span', 'skill-tag', `${meta.name}·${meta.gradeName}`));
      if (entry.slot) name.appendChild(this.ui.node('span', 'skill-tag', ARMOR_SLOTS[entry.slot]));
      if (kind === 'armor') {
        const set = ARMOR_SETS[entry.set];
        name.appendChild(this.ui.node('span', 'skill-tag', `${set?.name || '散件'} · ${set?.attackType === 'magic' ? '魔法系' : '物理系'}`));
      }
      info.appendChild(name);
      info.appendChild(this.ui.node('div', 's-desc', entry.desc));
      const stats = kind === 'armor' ? armorStats(entry.id, 0) : kind === 'weapon' ? weaponStats(entry.id, 0) : null;
      if (stats) {
        info.appendChild(this.ui.node('div', 's-cost', Object.entries(stats).map(([key, value]) => `${statLabels[key]} +${['crit', 'lifesteal', 'skillPower'].includes(key) ? `${Math.round(value * 100)}%` : value}`).join(' · ')));
      }
      row.appendChild(info);
      const button = this.ui.node('button', 'chip', `购入 ${entry.price} 石`);
      button.type = 'button';
      button.addEventListener('click', () => this.run(() => {
        if (s.lingshi < entry.price) return this.p.finish('灵石不足。');
        s.lingshi -= entry.price;
        if (kind === 'pill') this.game.addItem(entry.id, 1);
        if (kind === 'weapon') this.p.addWeapon(entry.id);
        if (kind === 'armor') this.p.addArmor(entry.id);
        this.p.finish(`已购入「${entry.name}」。`);
      }));
      row.appendChild(button);
      list.appendChild(row);
    }
    if (!entries.length) list.appendChild(this.ui.node('div', 'mem-empty', '暂无当前境界可购的货品——境界提升后再来。'));
    body.appendChild(list);
  }

  renderFormationHall(body) {
    const s = this.game.state;
    const playerTier = this.game.playerItemTier();
    const entries = Object.values(FORMATIONS)
      .filter((formation) => (formation.tier || 1) <= 3 && (formation.tier || 1) <= playerTier)
      .sort((a, b) => a.tier - b.tier || a.grade - b.grade || a.price - b.price);
    body.appendChild(this.ui.node('p', 'mem-empty', `阵法阁由墨衍长老执掌，只售一至三阶现成阵图。当前为 ${this.game.realmName}，可购入不高于 ${playerTier} 阶的货物；持有灵石 ${number(s.lingshi)}。`));
    body.appendChild(this.ui.node('p', 'mem-empty', '购买后阵图以独立实例进入「兵器·阵法」，不会自动装备。阵法有效期为半天，可在阵法盘中布阵、激活；高阶阵图请前往临江城或皇城百工坊。'));
    const list = this.ui.node('div', 'prog-list');
    for (const formation of entries) {
      const meta = tierMeta('formation', formation.tier, formation.grade || 0);
      const row = this.ui.node('div', 'skill-row');
      const info = this.ui.node('div', 'skill-info');
      const name = this.ui.node('div', 'skill-name-row');
      name.appendChild(this.ui.node('span', 's-name', formation.name));
      if (meta) name.appendChild(this.ui.node('span', 'skill-tag', `${meta.name}·${meta.gradeName}`));
      info.appendChild(name);
      info.appendChild(this.ui.node('div', 's-desc', formation.desc));
      const stats = Object.entries(formation.stats || {})
        .map(([key, value]) => `${statLabels[key] || key} +${value}`)
        .join(' · ');
      info.appendChild(this.ui.node('div', 's-cost', `${stats} · 售价 ${formation.price} 灵石`));
      row.appendChild(info);
      const maxAffordable = Math.min(999, Math.floor((Number(s.lingshi) || 0) / formation.price));
      row.appendChild(this.quantityControls({
        max: Math.max(0, maxAffordable),
        unitPrice: formation.price,
        actionLabel: maxAffordable > 0 ? '购买阵图' : '灵石不足',
        onSubmit: (count) => this.p.buyBaigong('formation', formation.id, count, 3),
      }));
      list.appendChild(row);
    }
    if (!entries.length) list.appendChild(this.ui.node('div', 'mem-empty', '暂无当前境界可购的阵图——境界提升后再来。'));
    body.appendChild(list);
  }

  renderAlchemyHall(body) {
    body.appendChild(this.ui.node('p', 'mem-empty', '炼丹堂药香终日不散：既可购买现成丹药，也可自备药材开炉炼制。'));
    body.appendChild(this.ui.node('div', 'section-title', '丹药 · 购入'));
    this.renderHallShop(body, 'pill');
    body.appendChild(this.ui.node('div', 'section-title', '丹药 · 炼制'));
    this.renderCrafting(body, 'alchemist');
  }

  renderForgeHall(body) {
    body.appendChild(this.ui.node('p', 'mem-empty', '炼器堂炉火昼夜不熄：兵器护具皆可购买，也可备齐材料自行锻打。同套所有配件穿齐后另有套装加成，缺一件都不生效。'));
    body.appendChild(this.ui.node('div', 'section-title', '兵器 · 购入'));
    this.renderHallShop(body, 'weapon');
    body.appendChild(this.ui.node('div', 'section-title', '护具 · 购入'));
    this.renderHallShop(body, 'armor');
    body.appendChild(this.ui.node('div', 'section-title', '锻材 · 按境界解锁'));
    this.renderForgeMaterials(body, 1, 9);
    const lockedArmors = Object.values(ARMORS).filter((armor) => armor.source !== 'shop');
    if (lockedArmors.length) {
      body.appendChild(this.ui.node('p', 'mem-empty', `套装散件不齐售：${lockedArmors.map((armor) => `${armor.name}（${armor.source === 'quest' ? '悬赏任务获得' : '击败强敌掉落'}）`).join('、')}。一套护具需自行凑齐，非一处可买全。`));
    }
    body.appendChild(this.ui.node('div', 'section-title', '打造 · 兵器与护具'));
    this.renderCrafting(body, 'artificer');
  }

  renderAuction(body) {
    const s = this.game.state;
    const auction = this.p.data.auction;
    this.p.refreshAuction();
    body.appendChild(this.ui.node('p', 'mem-empty', `灵石 ${number(s.lingshi)} · 第 ${s.day} 日新货。玩家挂单在次日自动成交，收取两成佣金；货款需手动领取。`));
    const claim = this.ui.node('button', 'primary-btn', `领取货款 ${auction.sold.reduce((sum, entry) => sum + entry.price, 0)} 灵石`);
    claim.type = 'button';
    claim.addEventListener('click', () => this.run(() => this.p.claimProceeds()));
    body.appendChild(claim);
    body.appendChild(this.ui.node('div', 'section-title', '今日奇珍'));
    // 限购：只展示不高于当前境界阶位的商品
    const playerTier = this.game.playerItemTier();
    const stock = this.ui.node('div', 'prog-list');
    for (const entry of auction.stock) {
      const definition = entry.type === 'weapon' ? WEAPONS[entry.id] : entry.type === 'formation' ? FORMATIONS[entry.id] : ITEMS[entry.id];
      if (definition && (definition.tier || 1) > playerTier) continue;
      const row = this.ui.node('div', 'skill-row');
      const info = this.ui.node('div', 'skill-info');
      const name = this.ui.node('div', 'skill-name-row');
      name.appendChild(this.ui.node('span', '', this.auctionItemName(entry)));
      if (definition) {
        // 物品在拍卖行按丹药阶位显示（ITEMS 不含 weapon/formation 阶位表）
        const system = entry.type === 'weapon' ? 'weapon' : entry.type === 'formation' ? 'formation' : 'pill';
        const meta = tierMeta(system, definition.tier || 1, definition.grade || 0);
        if (meta) name.appendChild(this.ui.node('span', 'skill-tag', `${meta.name}·${meta.gradeName}`));
      }
      info.appendChild(name);
      info.appendChild(this.ui.node('div', 's-desc', entry.type === 'weapon' ? WEAPONS[entry.id]?.desc : entry.type === 'formation' ? FORMATIONS[entry.id]?.desc : ITEMS[entry.id]?.desc));
      info.appendChild(this.ui.node('div', 's-cost', `售价 ${entry.price} 灵石${entry.count ? ` · ${entry.count} 份` : ''}`));
      row.appendChild(info);
      const button = this.ui.node('button', 'chip', '拍下');
      button.type = 'button';
      button.addEventListener('click', () => this.run(() => this.p.buyStock(entry.type, entry.id)));
      row.appendChild(button);
      stock.appendChild(row);
    }
    if (!stock.children.length) stock.appendChild(this.ui.node('div', 'mem-empty', '今日货物已售罄，次日补货。'));
    body.appendChild(stock);

    body.appendChild(this.ui.node('div', 'section-title', '寄售 · 物品、兵器与阵图'));
    const listingButtons = this.ui.node('div', 'prog-actions');
    for (const weapon of this.p.data.weapons) {
      if (weapon.id === this.p.data.equippedWeaponId) continue;
      const wrap = this.ui.node('label', 'listing-field');
      wrap.appendChild(this.ui.node('span', '', this.p.weaponName(weapon)));
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '1';
      input.max = '999999';
      input.value = String(Math.max(1, weaponSellValue(weapon.templateId, weapon.upgrade) * 2));
      wrap.appendChild(input);
      const button = this.ui.node('button', 'chip', '挂单');
      button.type = 'button';
      button.addEventListener('click', () => this.run(() => this.p.listWeapon(weapon.id, number(input.value))));
      wrap.appendChild(button);
      listingButtons.appendChild(wrap);
    }
    for (const inst of this.p.data.formations) {
      const def = FORMATIONS[inst.id];
      if (!def) continue;
      const wrap = this.ui.node('label', 'listing-field');
      wrap.appendChild(this.ui.node('span', '', `${def.name}·${inst.uid.slice(-4)}`));
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '1';
      input.max = '999999';
      input.value = String(def.price);
      wrap.appendChild(input);
      const button = this.ui.node('button', 'chip', '挂单');
      button.type = 'button';
      button.addEventListener('click', () => this.run(() => this.p.listFormation(inst.id, number(input.value))));
      wrap.appendChild(button);
      listingButtons.appendChild(wrap);
    }
    for (const [id, item] of Object.entries(ITEMS)) {
      if (item.quest || item.kind === '货币' || !item.price || this.game.itemCount(id) <= 0) continue;
      const wrap = this.ui.node('label', 'listing-field');
      wrap.appendChild(this.ui.node('span', '', `${item.name} ×${this.game.itemCount(id)}`));
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '1';
      input.max = '999999';
      input.value = String(Math.max(1, item.price));
      wrap.appendChild(input);
      const button = this.ui.node('button', 'chip', '挂单');
      button.type = 'button';
      button.addEventListener('click', () => this.run(() => this.p.listItem(id, number(input.value))));
      wrap.appendChild(button);
      listingButtons.appendChild(wrap);
    }
    if (!listingButtons.children.length) listingButtons.appendChild(this.ui.node('span', 'mem-empty', '暂无可寄售的物品、兵器或阵图。'));
    body.appendChild(listingButtons);

    body.appendChild(this.ui.node('div', 'section-title', '江湖寄售'));
    const listings = this.ui.node('div', 'prog-list');
    for (const listing of auction.listings) {
      const row = this.ui.node('div', 'skill-row');
      const info = this.ui.node('div', 'skill-info');
      const name = this.ui.node('div', 'skill-name-row');
      const label = listing.type === 'weapon'
        ? `${WEAPONS[listing.templateId]?.name} +${listing.upgrade}`
        : listing.type === 'formation' ? FORMATIONS[listing.templateId]?.name : ITEMS[listing.templateId]?.name;
      name.appendChild(this.ui.node('span', '', label));
      const definition = listing.type === 'weapon' ? WEAPONS[listing.templateId] : listing.type === 'formation' ? FORMATIONS[listing.templateId] : ITEMS[listing.templateId];
      if (definition) {
        const meta = tierMeta(listing.type, definition.tier, definition.grade);
        name.appendChild(this.ui.node('span', 'skill-tag', `${meta.name}·${meta.gradeName}`));
      }
      info.appendChild(name);
      info.appendChild(this.ui.node('div', 's-cost', `标价 ${listing.price} 灵石`));
      row.appendChild(info);
      const buy = this.ui.node('button', 'chip', '购入');
      buy.type = 'button';
      buy.addEventListener('click', () => this.run(() => this.p.buyListing(listing.id)));
      const cancel = this.ui.node('button', 'ghost-btn', '撤回');
      cancel.type = 'button';
      cancel.addEventListener('click', () => this.run(() => this.p.cancelListing(listing.id)));
      row.append(buy, cancel);
      listings.appendChild(row);
    }
    if (!listings.children.length) listings.appendChild(this.ui.node('div', 'mem-empty', '暂无寄售货物。'));
    body.appendChild(listings);
  }

  run(operation) {
    this.game.audio?.click();
    const result = operation();
    if (!result?.ok && result?.message) this.game.notify(result.message, 'error');
    this.game.ui.updateHUD(this.game);
    this.ui.refreshPanel();
  }
}
