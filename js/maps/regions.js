import { TILE } from '../data.js';
import { MAINLINE } from '../mainline.js';
import { Grid, house, clearAround, rand } from './common.js';

const L = (x, y, title, desc, quests, type = 'sign') => Object.assign([x, y, title, desc, quests, type], { title });

const QUEST_SCRIPTS = {
  'linjiang:9,9': 'm22_dock',
  'stele_forest:32,9': 'm22_stele',
  'lake:11,22': 'm22_lake',
  'lake:25,9': 'm23_lamp_nest',
  'pass:21,13': 'pass_defense',
  'zhenyao:22,24': 'za_gate',
  'capital:76,34': 'capital_wall_lamp',
};

export const REGION_DEFS = {
  linjiang: {
    id: 'linjiang', label: '临江城', w: 42, h: 26, fill: '.', border: 'T', road: 'p', ambient: 'leaves',
    houses: [[3, 2, 7, 4, 3], [12, 2, 7, 4, 3], [26, 3, 8, 5, 3], [32, 16, 7, 4, 3], [5, 18, 8, 4, 3], [24, 18, 7, 4, 3]],
    waters: [[1, 11, 3, 10, '~'], [37, 1, 4, 20, '~']],
    exits: [{ target: 'village', edge: 'west', offset: 12, label: '青云村' }, { target: 'stele_forest', edge: 'north', offset: 11, label: '断碑林' }, { target: 'lake', edge: 'east', offset: 7, label: '云泽湖' }, { target: 'swordpool', edge: 'east', offset: 18, label: '剑池入口' }, { target: 'pass', edge: 'south', offset: 16, label: '落雁关道' }, { target: 'nanjiang', edge: 'south', offset: 29, label: '南疆山道' }],
    landmarks: [
      L(9, 9, '临江码头', '漕船昼夜不息。船工说，夜里常有无人之船自行北上。', 'M21 M104'),
      L(31, 9, '漕帮总舵', '水路上最亮的灯属于漕帮。新帮主近来很少露面。', 'M30 M115 S16 S35'),
      L(18, 7, '河神庙', '香火很盛，供桌下却藏着灯油浸过的布条。', 'M21 M104'),
      L(30, 20, '灯油坊', '坊中油灯终日不熄，库存与码头失火案隐隐相连。', 'M119'),
      L(15, 15, '剑池驿', '此处设有通往剑池秘境的旧水门。', 'M27 M28 M33'),
      L(35, 12, '临江论剑帖', '焚灯之后，临江剑修都在谈论太虚之名。', 'M26 M27'),
      L(7, 21, '漕工客栈', '南来北往的船工在此交换消息与路引。', 'M104 M115'),
      L(23, 14, '池主行馆', '沧澜真人曾在此等候求见者。', 'M27 M116'),
      L(12, 17, '南行货栈', '马队、蛊虫与草药的气味混在一处。', 'M32 M33 M118'),
      L(35, 6, '临江剑碑', '碑上刻着三十年前幽冥剑宗北逃的悬赏。', 'M21 M110'),
      L(20, 19, '百工坊', '丹房、阵阁与剑庐合为一处综合工坊，丹药、阵图、兵器和锻材均可在此选购。', '', 'rack'),
      L(38, 22, '珍宝阁拍卖行', '每日奇珍上新，可出售兵器与阵图寄售江湖。', '', 'table'),
    ],
  },
  stele_forest: {
    id: 'stele_forest', label: '断碑林', w: 40, h: 26, fill: '.', border: 'T', road: 'p', ambient: 'fog', dark: true,
    houses: [[3, 18, 7, 4, 3], [29, 2, 7, 4, 3]],
    exits: [{"target":"linjiang","edge":"south","offset":11,"label":"临江城"}],
    landmarks: [
      L(12, 8, '无名碑', '顺水而来的河灯停在碑前。碑面浮字：「灯下有话，说来听听。」', 'M106 M22', 'stele'),
      L(25, 15, '守碑人火堆', '守碑人围炉而坐。每个人都没走出自己心里的那场雨。', 'M109', 'torch'),
      L(32, 9, '拓碑人帐篷', '新拓的碑文总在次日消失。', 'M21 M106', 'table'),
      L(8, 18, '剑翁旧居', '屋中无剑，只挂着一柄断穗。', 'M22', 'house'),
      L(20, 19, '无字碑群', '碑上没有字，却能听见剑鸣。', 'M106 M109', 'stele'),
      L(29, 20, '林外驿路', '穿过碑林可返回临江。', 'M21 M22', 'sign'),
      L(17, 4, '河灯搁浅处', '水痕沿着碑脚延伸，像一行未写完的句子。', 'M106', 'lamp'),
    ],
  },
  lake: {
    id: 'lake', label: '云泽湖', w: 42, h: 26, fill: '.', border: 'T', road: 'p', ambient: 'leaves',
    houses: [[3, 3, 7, 4, 3], [5, 19, 8, 4, 3], [30, 18, 7, 4, 3]],
    exits: [{"target":"linjiang","edge":"west","offset":7,"label":"临江城"}],
    waters: [[14, 6, 14, 13, '~'], [3, 10, 8, 9, '~'], [31, 2, 8, 8, '~']],
    landmarks: [
      L(8, 8, '云泽渔村', '渔村的第一网总在午夜收网。老蛟的请帖便夹在渔获里。', 'M108 M105'),
      L(21, 11, '湖心岛', '岛上古樟遮住湖眼，一条石阶通往水下。', 'M23', 'tree'),
      L(25, 9, '灯巢', '数十盏青灯藏于石龛，焰心里映出模糊人影。', 'M23', 'lamp'),
      L(17, 18, '老蛟洞', '湖水拍岸，洞中传来沉重呼吸。', 'M105'),
      L(34, 15, '渔市', '渔民把发光的鳞片当作平安符出售。', 'M108'),
      L(11, 22, '夜渔栈桥', '桥下偶尔浮起无名河灯。', 'M106 M108', 'table'),
      L(35, 5, '湖心旧祠', '祠中供着一条无角白蛟。', 'M105', 'shrine'),
      L(28, 21, '环湖驿道', '驿道西行可回临江。', 'M22 M23', 'sign'),
    ],
  },
  pass: {
    id: 'pass', label: '落雁关', w: 42, h: 28, fill: '.', border: '#', road: 'p', ambient: 'leaves',
    houses: [[4, 3, 8, 5, 3], [29, 3, 8, 5, 3], [4, 19, 8, 4, 3], [29, 20, 8, 4, 3]],
    exits: [{"target":"linjiang","edge":"north","offset":16,"label":"临江城"},{"target":"capital","edge":"east","offset":13,"label":"皇城"}],
    landmarks: [
      L(20, 7, '关城点将台', '城墙上的战旗指向关外。妖狼近来只掳人，不掠食。', 'M24', 'banner'),
      L(10, 10, '韩牧铁铺', '炉火映着旧甲。韩牧能从剑路中认出太虚传承。', 'M24', 'rack'),
      L(31, 12, '关城军册房', '军册记着每一次失踪，也记着三十年前的北逃。', 'M24 M110', 'table'),
      L(17, 20, '关外荒原', '风里有魂灯与狼血的味道。', 'M107 M24', 'sign'),
      L(29, 21, '狼主巢', '洞口堆着人骨与破碎的引魂灯。', 'M107'),
      L(8, 15, '北地剑歌台', '戍关剑师在此演练北地剑歌。', 'M24', 'dummy'),
      L(35, 8, '皇城古道', '穿过关城驿道可前往皇城。', 'M24 M25', 'sign'),
      L(20, 15, '关城驿', '往来军士与江湖客在此歇脚。', 'M107 M24', 'table'),
      L(21, 13, '烽火狼烟台', '关城正中的高台。狼烟骤起——敌军从四面八方大举来犯，守军急报求援。', 'M25A', 'banner'),
    ],
  },
  capital: {
    id: 'capital', label: '皇城', w: 88, h: 56, fill: '.', border: 'X', road: '=', ambient: 'leaves',
    // 保留旧城主路与既有地标坐标（主线任务挂点依赖 44×28 时的位置），向南、向东扩建
    mainX: 22, mainY: 14,
    houses: [
      // 旧城内城
      [3, 3, 8, 5, 3], [12, 2, 9, 5, 4], [29, 3, 10, 4, 4], [4, 19, 9, 5, 4], [36, 19, 7, 5, 4],
      // 东城：百工坊、拍卖堂一带
      [46, 3, 9, 5, 4], [58, 3, 9, 5, 4], [70, 3, 10, 5, 4],
      [48, 18, 9, 5, 4], [57, 18, 9, 5, 4], [68, 18, 7, 5, 4],
      [34, 26, 8, 5, 3], [48, 26, 9, 5, 4], [68, 26, 8, 5, 3],
      // 南城：市井民居
      [4, 32, 9, 5, 4], [48, 32, 8, 4, 3], [68, 32, 7, 4, 3],
      [4, 44, 9, 5, 4], [14, 44, 7, 5, 3], [30, 44, 9, 5, 4],
      [48, 44, 9, 5, 4], [60, 44, 9, 5, 4], [74, 44, 9, 5, 4],
    ],
    extraRoads: [[1, 40, 86, 2]],
    exits: [{"target":"pass","edge":"west","offset":13,"label":"落雁关"}],
    landmarks: [
      L(11, 11, '镇邪司', '司中密档按三十年旧案编目，押运签名与临江旧账同出一手。', 'M25 M110', 'shrine'),
      L(32, 11, '司狱', '牢中关着戴半张青铜面的剑客。', 'M26 M110'),
      L(21, 8, '论剑台', '三年一度的论剑大会在此举行。', 'M25', 'dummy'),
      L(21, 15, '灯市长街', '百盏花灯照见半张青铜面具。', 'M26 M111', 'lamp'),
      L(36, 7, '皇城宫墙', '墙内没有钟声，只有剑鸣。', 'M25 M26', 'banner'),
      L(8, 15, '论剑祭台', '开赛前夜，有人在此为无名人碑献灯。', 'M111', 'lamp'),
      L(16, 21, '问剑者驿馆', '参赛者在此抽签候场。', 'M25 M110', 'table'),
      L(34, 23, '焚灯旧址', '石砖上仍留着一道青色灯痕。', 'M26', 'lamp'),
      // 东城：综合百工坊与拍卖堂
      L(53, 10, '皇城百工坊', '东跨院三铺合一，丹药、阵图、兵器、护具与锻材齐备，也可自备材料开炉。', '', 'rack'),
      L(72, 10, '皇城拍卖堂', '九州商旅的奇珍在此竞价，寄售兵器阵图可待次日成交。', '', 'table'),
      // 南城扩建：市井
      L(16, 36, '皇城南市', '南市卖的是百姓日用：盐、布、灯油与来路不明的旧书。', '', 'table'),
      L(44, 40, '南市长街', '入夜后长街两侧挑出数百盏纸灯，喧闹到三更才散。', '', 'lamp'),
      L(66, 34, '皇城驿馆', '各域车马在此换乘，驿吏记着每一张路引。', '', 'sign'),
      L(76, 34, '宫墙西角', '墙根下蹲着等活计的短工，偶尔也有人等一句旧案的消息。', '', 'banner'),
      L(28, 26, '听雪茶楼', '茶楼二层能俯瞰半条灯市长街，说书人一张嘴能续三段旧事。', '', 'table'),
      L(13, 25, '皇城旧书摊', '旧书摊收来路不明的户籍册与旧账，掌柜从不多问。', '', 'table'),
    ],
  },
  swordpool: {
    id: 'swordpool', label: '剑池秘境', w: 42, h: 28, fill: 'u', border: 'v', road: 's', ambient: 'bubbles', dark: true,
    exits: [{ target: 'linjiang', edge: 'west', offset: 18, label: '临江城' }],
    waters: [[3, 3, 10, 18, 'W'], [30, 3, 9, 19, 'W']],
    landmarks: [
      L(13, 9, '水下剑城', '剑楼自水底生长，街巷以沉剑铺成。', 'M28', 'gate'),
      L(29, 8, '名册殿', '殿中记着每一柄入池之剑与持剑之人。', 'M112', 'table'),
      L(21, 16, '鸣鸿剑台', '一柄古剑悬在台上，剑鸣像在询问名字。', 'M29 M113', 'sword'),
      L(9, 20, '水冢', '断剑与水草缠成一座座无名坟。', 'M114', 'stele'),
      L(31, 20, '池心剑台', '石上刻着历代求突破者留下的「第几次」。', 'M31 M117 M120', 'sword'),
      L(20, 6, '鸣金殿', '沧澜真人以残页讲解鸣金诀。', 'M27 M28', 'shrine'),
      L(16, 23, '归水门', '水门之外便是临江。', 'M27 M33', 'gate'),
      L(34, 12, '剑胚库', '漕帮新帮主曾想盗走此地剑胚。', 'M30 M115', 'rack'),
      L(7, 13, '万剑回廊', '千百柄剑随水声低鸣。', 'M31 M117', 'sword'),
    ],
  },
  nanjiang: {
    id: 'nanjiang', label: '南疆十万大山', w: 44, h: 28, fill: '.', border: 'T', road: 'p', ambient: 'leaves',
    houses: [[4, 3, 8, 5, 3], [12, 18, 8, 4, 3], [30, 18, 8, 5, 3], [33, 3, 7, 4, 3]],
    exits: [{"target":"linjiang","edge":"north","offset":29,"label":"临江城"},{"target":"yao_he","edge":"east","offset":8,"label":"妖河谷"},{"target":"beimo","edge":"east","offset":20,"label":"北漠"}],
    waters: [[19, 8, 9, 8, '~']],
    landmarks: [
      L(10, 9, '巫祭祖寨', '寨门悬满骨铃，外人入山须过蛊、雾、心三关。', 'M34 M118', 'gate'),
      L(20, 7, '百虫谷', '谷底巨灯以蛊养魂，白虫夜里结成旋涡。', 'M35', 'lamp'),
      L(33, 9, '圣女旧居', '屋中摇篮尚在，墙上歌谣却来自南疆。', 'M37 M121', 'house'),
      L(9, 16, '蛊寨集市', '每月集日，山民以蛊虫、药草与消息交易。', 'M122', 'table'),
      L(25, 15, '成年礼祭坛', '巫祭少女在盏盏魂灯前完成成年礼。', 'M123', 'shrine'),
      L(35, 15, '北道山口', '山口半截碑上，有人以剑刻下「不悔」。', 'M128 M129 M40', 'stele'),
      L(17, 21, '烧谷旧址', '焦土中仍有未熄的魂灯。', 'M38 M124', 'torch'),
      L(39, 22, '北行马道', '沿故道可穿过大漠抵达北漠。', 'M40 M41', 'sign'),
      L(7, 22, '阿依家', '门前药囊随风摇晃，屋中留着巫祭之书。', 'M121 M127', 'house'),
      L(28, 11, '清漪问灯处', '灯焰哼着清月熟悉的调子。', 'M37 M39 M125', 'lamp'),
      L(14, 14, '寨老石屋', '寨老以全寨存亡为筹码，与来客谈一场交易。', 'M36', 'house'),
      L(31, 13, '蛊王旧径', '蛊王让开道路后，谷中虫鸣仍迟迟不敢恢复。', 'M126', 'sign'),
    ],
  },
  beimo: {
    id: 'beimo', label: '北漠须弥道场', w: 44, h: 28, fill: 'S', border: '#', road: 'p', ambient: 'sand', dark: false,
    houses: [[5, 3, 8, 5, 3], [31, 18, 8, 5, 3]],
    exits: [{"target":"nanjiang","edge":"west","offset":20,"label":"南疆"},{"target":"zhongzhou","edge":"east","offset":16,"label":"中州"}],
    waters: [[17, 9, 10, 5, 'S']],
    landmarks: [
      L(10, 8, '须弥寺', '晨钟越过沙海，不悔在寺前扫去碑上落沙。', 'M41 M42 M130 M138', 'shrine'),
      L(19, 6, '风蚀剑碑群', '每块碑下都埋着一个未能走出自己的剑修。', 'M41 M44', 'stele'),
      L(32, 9, '沙匪营', '营中账本记着魂灯教买路的每一笔钱。', 'M131', 'table'),
      L(20, 17, '千龛石窟', '第九百九十九龛空着，下一龛已经刻好名字。', 'M132', 'stele'),
      L(36, 21, '中州道', '商队沿古道前往天骄城。', 'M46 M136', 'sign'),
      L(9, 20, '须弥灯市', '沙市中的引魂灯仿品格外逼真。', 'M46 M136', 'lamp'),
      L(28, 4, '论剑庭院', '佛门论剑不论胜负，只问持剑之心。', 'M42 M45', 'dummy'),
      L(15, 22, '不悔禅房', '禅房只设一张硬榻，墙上挂着旧袈裟。', 'M134 M135', 'table'),
      L(38, 5, '沙暴裂谷', '风中藏着魔踪与行尸提灯的低语。', 'M43 M133', 'lamp'),
      L(6, 13, '南疆故道', '旧碑从南疆一路铺到须弥寺。', 'M129 M41', 'stele'),
    ],
  },
  zhongzhou: {
    id: 'zhongzhou', label: '中州天骄城', w: 46, h: 30, fill: '.', border: 'X', road: '=', ambient: 'leaves',
    houses: [[3, 3, 8, 5, 3], [13, 2, 9, 5, 4], [30, 3, 10, 5, 4], [4, 22, 9, 4, 4], [34, 22, 8, 4, 3]],
    exits: [{"target":"beimo","edge":"west","offset":16,"label":"北漠"},{"target":"eastsea","edge":"south","offset":30,"label":"东海归墟"}],
    waters: [[40, 12, 5, 13, '~']],
    landmarks: [
      L(12, 10, '天机阁', '阁中星图与天骄榜同时映出归墟的雾。', 'M48 M53 M140', 'shrine'),
      L(21, 7, '天骄榜', '金榜上的名字随境界与战绩变化。', 'M47 M49 M52', 'banner'),
      L(32, 9, '万坊', '百坊争奇，坊主会决定天骄榜的彩头。', 'M50 M140 M144', 'table'),
      L(20, 15, '论道阁', '夜里仍有论道之声，桌上摊着未写完的世家策。', 'M48 M142', 'table'),
      L(33, 16, '傀儡坊', '纸与木骨构成的人偶在夜里巡行。', 'M51 M141', 'dummy'),
      L(9, 17, '白发剑侯靶场', '木偶身上的剑痕由深到浅，像有人刻意留手。', 'M143', 'dummy'),
      L(27, 22, '天骄海港', '海客的船已候在栈桥，船底刻着归墟航路。', 'M52 M145', 'table'),
      L(40, 8, '中州外城', '初到中州的问剑者在此验牒。', 'M137', 'gate'),
      L(14, 24, '世家别院', '世家以傀儡剑阵维护榜上秩序。', 'M50 M51', 'house'),
      L(38, 25, '东海栈桥', '向海而望，雾线上有一盏孤灯。', 'M53 M145 M54', 'sign'),
      L(27, 12, '岳照野枪台', '台边立着长枪，地上留着第一场争锋的划痕。', 'M139', 'dummy'),
      // 新增服务点置于末尾，保持既有采集点与遭遇点的轮换位置不变
      L(34, 12, '天骄城百工坊', '汇聚九州匠师的高级丹房、剑庐与阵阁，五阶以上的珍品按境界开售。', '', 'rack'),
    ],
  },
  eastsea: {
    id: 'eastsea', label: '东海归墟', w: 46, h: 30, fill: '.', border: 'W', road: 'p', ambient: 'fog', dark: true,
    houses: [[3, 3, 8, 5, 3], [34, 3, 8, 5, 3], [5, 22, 8, 4, 3], [32, 23, 8, 4, 3]],
    exits: [{"target":"zhongzhou","edge":"north","offset":30,"label":"中州"},{"target":"diling","edge":"east","offset":15,"label":"荒古帝陵"}],
    waters: [[14, 3, 17, 23, '~']],
    landmarks: [
      L(8, 9, '归墟雾海', '雾中船影不动，岸边潮水却逆向倒流。', 'M54', 'sign'),
      L(21, 9, '归墟沉城', '昔日渔城沉在海眼，屋脊上长满发光的珊瑚。', 'M54 M55', 'gate'),
      L(35, 9, '海妖王庭', '妖王以潮声为号，庭前挂着历代航海者的灯。', 'M56 M61', 'shrine'),
      L(10, 17, '海妖灯市', '妖市以记忆换航路，以真名换平安。', 'M57 M151', 'lamp'),
      L(32, 17, '魂灯教祖庭', '三千盏魂灯沿黑色石阶排入深海。', 'M58 M59 M60', 'lamp'),
      L(20, 20, '母灯', '所有灯焰都连向母灯，灯中困着万魂。', 'M59 M60', 'lamp'),
      L(7, 25, '北归港口', '妖王赠航，海船在此等候北归。', 'M61', 'table'),
      L(39, 25, '中州航路', '栈桥通往中州海港。', 'M145 M53', 'sign'),
      L(38, 14, '灯夫旧屋', '屋中灯架空空，墙上写满被划去的名字。', 'M151 M169', 'lamp'),
      L(17, 25, '沉城歌台', '石台刻着渔村童谣，与南疆、青云村同源。', 'M54 M55', 'table'),
      L(4, 13, '归墟夜泊处', '船在雾海度过第一夜，远处灯市彻夜不熄。', 'M146', 'table'),
      L(38, 5, '澜姬水府', '妖王设宴，旧盟与海妖之王庭一同被摆上桌面。', 'M147 M150', 'shrine'),
      L(17, 23, '沉城澡堂', '池底刻着渔村童谣，一支歌由此传向三地。', 'M148', 'table'),
      L(7, 19, '灯市暗账房', '账册记着魂灯教收购灯油的每一笔支出。', 'M149', 'table'),
      L(26, 24, '三千灯初坛', '第一盏魂灯亮起时，海面所有雾同时静止。', 'M152', 'lamp'),
      L(20, 16, '灯主背影', '母灯前曾有一道背影，转身却只见空袍。', 'M153', 'lamp'),
      L(39, 24, '海上夜泊', '同行者在甲板上度过海上的一夜。', 'M154', 'table'),
    ],
  },
  diling: {
    id: 'diling', label: '荒古帝陵', w: 44, h: 28, fill: 'm', border: '#', road: '=', ambient: 'fog', dark: true,
    houses: [[4, 3, 8, 5, 3], [32, 3, 8, 5, 3], [4, 20, 8, 4, 3]],
    exits: [{"target":"eastsea","edge":"west","offset":15,"label":"东海归墟"},{"target":"lingbo","edge":"south","offset":18,"label":"灵泊古镇"},{"target":"ladder","edge":"north","offset":19,"label":"天梯帝路"},{"target":"jiuding","edge":"east","offset":17,"label":"九州会盟台"},{"target":"diling_village","edge":"east","offset":24,"label":"帝陵役夫村"}],
    waters: [[18, 14, 8, 9, 'W']],
    landmarks: [
      L(20, 6, '陵城无门', '城门只刻一句：「带剑者进，持剑者出。」', '', 'gate'),
      L(10, 10, '星廊', '廊顶星光挪移，每一块名牌都属于问剑者。', 'M146', 'stele'),
      L(32, 10, '守陵人酒窖', '守陵人封存着历代问剑者的最后一壶酒。', 'M64 M149', 'table'),
      L(11, 19, '枯河捞剑人', '河床干涸，捞剑人却仍守着空舟。', '', 'table'),
      L(34, 19, '九念关', '八盏灯已灭，第九位问剑者尚未落名。', 'M66 M147', 'lamp'),
      L(21, 11, '家书局', '书局只贩家书，从不贩剑谱。', 'M148', 'table'),
      L(31, 23, '帝座', '帝座空悬，座上留着历代剑痕。', 'M68 M150', 'sword'),
      L(9, 24, '帝陵下碑', '碑上列着六封无落款的信。', 'M145', 'stele'),
      L(37, 13, '帝路门', '门后云海翻涌，天梯从云中垂落。', 'M67 M160', 'gate'),
      L(15, 7, '尘世一日', '六封信铺在帝陵石阶上，落款处都是空的。', 'M68', 'table'),
    ],
  },
  ladder: {
    id: 'ladder', label: '天梯帝路', w: 40, h: 36, fill: 'C', border: 'N', road: '=', ambient: 'clouds', dark: false,
    houses: [[4, 26, 7, 4, 3], [29, 28, 7, 4, 3]],
    exits: [{"target":"diling","edge":"south","offset":19,"label":"荒古帝陵"},{"target":"jiuding","edge":"east","offset":17,"label":"九州会盟台"},{"target":"thunder_platform","edge":"west","offset":15,"label":"天梯雷云台"},{"target":"river_ferry","edge":"east","offset":24,"label":"天梯界河彼岸"}],
    landmarks: [
      L(20, 31, '一阶·心魔劫', '云雾重演剑冢、灯下与帝陵三景，每个「如果」都在问你。', 'M151', 'lamp'),
      L(20, 27, '二阶·故人桥', '故人在雾中候你，却不肯先说出自己的结局。', '', 'table'),
      L(20, 23, '三阶·雷劫', '雷光沿剑脊奔流，护道者替你承受第一道天雷。', '', 'lamp'),
      L(30, 20, '界河', '河水隔开此岸与彼岸，船夫从不问渡资。', '', 'table'),
      L(11, 18, '四阶·圣人路', '路边粥棚尚温，许愿者以灯火照路。', 'M155', 'shrine'),
      L(30, 15, '五阶·旧敌关', '旧敌列阵，执灯者带来一本旧账。', 'M156', 'banner'),
      L(20, 13, '六阶·白衣剑侯', '剑侯不用杀意，只以天下剑路相问。', 'M157', 'dummy'),
      L(11, 10, '七阶·众生关', '万千愿望汇成一线天光。', 'M158', 'lamp'),
      L(29, 8, '八阶·封灵台', '台上旧名已被磨去，新的名字尚未刻下。', 'M159', 'stele'),
      L(20, 5, '九阶·准帝', '最后一道门没有守卫，只有你自己的剑影。', '', 'sword'),
      L(11, 3, '一问·执念', '旧案与故人在此重来，茶盏仍保持着旧日温度。', 'M161', 'table'),
      L(29, 3, '二问·天下', '三千灯复燃，熄灯需要所有同伴与势力同行。', 'M162', 'lamp'),
      L(20, 1, '三问·己身', '帝路尽头，谢无咎执剑而立。', 'M184', 'sword'),
      L(29, 18, '四阶·群雄', '诸域天骄列阵，帝路自此不再寂寞。', '', 'banner'),
      L(11, 26, '阿依问卦处', '卦纸落在石上，卦象却指向尚未发生的事。', '', 'table'),
      L(7, 28, '旧物阵', '故人留下的旧物在阵中发出微光。', '', 'lamp'),
      L(33, 26, '卦纸指引', '顺着卦纸所指，云海中显出一条新路。', '', 'table'),
      L(20, 3, '帝座旁第三人', '谢无咎之外，还有一道始终沉默的影子。', '', 'sword'),
      L(11, 1, '三誓之秤', '执念、天下、己身三誓在秤上各有重量。', 'M183', 'stele'),
      L(29, 1, '登帝', '帝位不待人让。执太虚之剑，明本心之意。', 'M196', 'sword'),
    ],
  },
  innertomb: {
    id: 'innertomb', label: '剑冢·内冢', w: 26, h: 20, fill: 'm', border: '#', road: '=', ambient: 'fog', dark: true,
    houses: [],
    landmarks: [
      L(13, 14, '内冢断碑', '碑上密刻名字，最后一个是「林澈」，墨迹未干。', 'M15', 'stele'),
      L(7, 10, '陆青遗物', '旧剑穗下压着半页未寄出的家书。', 'M17', 'carving'),
      L(19, 8, '林澈断剑', '断剑旁留着一枚被剑意削去半边的玉佩。', 'M17', 'carving'),
      L(13, 4, '剑魄帝座', '没有形体的剑意悬在帝座上。', 'M16', 'sword'),
      L(6, 15, '旧案信函', '信函记录着封冢之夜真正的取舍。', 'M17', 'carving'),
      L(20, 15, '内冢归门', '石门通往中冢。', 'M15 M16', 'gate'),
    ],
  },
};

export function portalForExit(mapDef, exit, index) {
  const { w, h } = mapDef;
  const px = exit.offset * TILE;
  const py = exit.offset * TILE;
  return {
    x: exit.edge === 'west' ? 0 : exit.edge === 'east' ? (w - 1) * TILE : px,
    y: exit.edge === 'north' ? 0 : exit.edge === 'south' ? (h - 1) * TILE : py,
    w: exit.edge === 'west' || exit.edge === 'east' ? TILE : TILE * 2,
    h: exit.edge === 'north' || exit.edge === 'south' ? TILE : TILE * 2,
    target: exit.target,
    spawn: exit.target === 'innertomb' ? { x: 13.5, y: 15.5 } : undefined,
    label: exit.label,
    id: `${mapDef.id}_${index}`,
  };
}

export function buildRegionalMap(def) {
  const g = new Grid(def.w, def.h, def.fill);
  g.border(def.border);
  // mainX / mainY 可覆盖：追加扩建地图时保留原主路位置，避免旧任务挂点错位
  const mainY = def.mainY ?? Math.floor(def.h / 2);
  const mainX = def.mainX ?? Math.floor(def.w / 2);
  const exits = def.exits || [];
  for (const water of def.waters || []) g.rect(water[0], water[1], water[2], water[3], water[4]);
  for (const [x, y, w, h] of def.houses || []) house(g, x, y, w, h, 3);
  const carveRoads = () => {
    g.rect(1, mainY, def.w - 2, 2, def.road);
    g.rect(mainX, 1, 2, def.h - 2, def.road);
    for (const [x, y, w, h] of def.extraRoads || []) g.rect(x, y, w, h, def.road);
    for (const exit of exits) {
      if (exit.edge === 'north') g.rect(exit.offset, 1, 2, mainY, def.road);
      if (exit.edge === 'south') g.rect(exit.offset, mainY, 2, def.h - 1 - mainY, def.road);
      if (exit.edge === 'west') g.rect(1, exit.offset, mainX, 2, def.road);
      if (exit.edge === 'east') g.rect(mainX, exit.offset, def.w - 1 - mainX, 2, def.road);
      const x = exit.edge === 'west' ? 0 : exit.edge === 'east' ? def.w - 1 : exit.offset;
      const y = exit.edge === 'north' ? 0 : exit.edge === 'south' ? def.h - 1 : exit.offset;
      g.set(x, y, def.road);
      if (exit.edge === 'west' || exit.edge === 'east') g.set(x, y + 1, def.road);
      else g.set(x + 1, y, def.road);
    }
    for (const [x, y] of def.landmarks) {
      g.rect(Math.min(x, mainX), Math.min(mainY, Math.max(1, y)), Math.abs(mainX - x) + 1, 1, def.road);
      if (x !== mainX) g.rect(x, Math.min(mainY, y), 1, Math.abs(mainY - y) + 1, def.road);
      g.set(x, y, def.road);
    }
  };
  carveRoads();
  for (const water of def.waters || []) {
    if (water[4] === '~' || water[4] === 'W') g.rect(water[0], water[1], water[2], 1, 'x');
  }
  const reserved = [
    { x: 0, y: 0, w: def.w, h: 2 },
    { x: 0, y: def.h - 2, w: def.w, h: 2 },
    { x: 0, y: 0, w: 2, h: def.h },
    { x: def.w - 2, y: 0, w: 2, h: def.h },
    { x: mainX - 1, y: 0, w: 4, h: def.h },
    { x: 0, y: mainY - 1, w: def.w, h: 4 },
    ...def.landmarks.map(([x, y]) => ({ x: x - 1, y: y - 1, w: 3, h: 3 })),
    ...(def.houses || []).map(([x, y, w, h]) => ({ x: x - 1, y: y - 1, w: w + 2, h: h + 2 })),
    ...(def.waters || []).map(([x, y, w, h]) => ({ x, y, w, h })),
  ];
  let placed = 0;
  for (let i = 0; placed < 36 && i < 2000; i += 1) {
    const x = 2 + Math.floor(rand(i, def.w, 7) * (def.w - 4));
    const y = 2 + Math.floor(rand(def.h, i, 13) * (def.h - 4));
    if (g.get(x, y) !== def.fill) continue;
    if (reserved.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)) continue;
    g.set(x, y, def.fill === 'S' ? '#' : 'T');
    placed += 1;
  }
  carveRoads();
  for (const [x, y] of def.landmarks) clearAround(g, x, y, 1);
  for (const [x, y] of def.landmarks) {
    g.set(x + 1, y, def.road);
    g.set(x + 1, y + 1, def.road);
    g.set(x, y + 1, def.road);
  }
  const spawn = exits.find((exit) => exit.edge === 'west') || exits[0];
  const spawnPoint = spawn ? spawn.edge === 'west' ? { x: 1.5, y: spawn.offset + 0.5 } : spawn.edge === 'east' ? { x: def.w - 1.5, y: spawn.offset + 0.5 } : spawn.edge === 'north' ? { x: spawn.offset + 0.5, y: 1.5 } : { x: spawn.offset + 0.5, y: def.h - 1.5 } : { x: mainX + 0.5, y: mainY + 0.5 };
  const portals = exits.map((exit, index) => {
    const portal = portalForExit(def, exit, index);
    if (exit.target === 'village') portal.spawn = { x: 1.5, y: 12.5 };
    const targetDef = REGION_DEFS[exit.target];
    if (targetDef) {
      const back = (targetDef.exits || []).find((candidate) => candidate.target === def.id);
      if (back) portal.spawn = back.edge === 'west' ? { x: 1.5, y: back.offset + 0.5 } : back.edge === 'east' ? { x: targetDef.w - 1.5, y: back.offset + 0.5 } : back.edge === 'north' ? { x: back.offset + 0.5, y: 1.5 } : { x: back.offset + 0.5, y: targetDef.h - 1.5 };
    }
    return portal;
  });
  const taskByTag = new Map(Object.values(MAINLINE).map((task) => [task.tag, task]));
  const questsAt = (id, x, y, declared) => {
    const tags = Object.values(MAINLINE)
      .filter((task) => task.scene === id && task.x === x && task.y === y)
      .map((task) => task.tag);
    const declaredTags = declared.split(' ').filter((tag) => {
      const task = taskByTag.get(tag);
      return !task || (task.scene === id && task.x === x && task.y === y);
    });
    return [...new Set([...declaredTags, ...tags])].filter(Boolean);
  };
  const servicePanels = {
    '百工坊': 'baigong:pill',
    '百工坊 · 丹房': 'baigong:pill', '百工坊 · 阵阁': 'baigong:formation', '百工坊 · 剑庐': 'baigong:weapon',
    '珍宝阁拍卖行': 'auction',
    '皇城百工坊': 'capital_baigong:pill',
    '皇城百工坊 · 丹房': 'capital_baigong:pill',
    '皇城百工坊 · 阵阁': 'capital_baigong:formation',
    '皇城百工坊 · 剑庐': 'capital_baigong:weapon',
    '皇城拍卖堂': 'capital_auction',
    '天骄城百工坊': 'tianjiao_baigong:pill',
  };
  const decor = def.landmarks.map(([x, y, title, desc, quests, type]) => {
    const linked = questsAt(def.id, x, y, quests);
    return {
      type,
      x,
      y,
      story: { id: `${def.id}_${x}_${y}`, title, quests: linked, stage: Number((linked[0]?.match(/M(\d+)/) || [0, 0])[1]) },
      interact: {
        title,
        text: `${desc}\n\n剧情挂点：${linked.join('、')}`,
        panel: servicePanels[title],
        script: QUEST_SCRIPTS[`${def.id}:${x},${y}`],
      },
    };
  });
  const lights = def.landmarks.filter(([, , , , , type]) => ['lamp', 'torch', 'shrine'].includes(type)).slice(0, 12).map(([x, y]) => ({ x: x + 0.5, y: y + 0.5, r: 42, color: def.dark ? '#6fc8bc' : '#e0a35a' }));
  return {
    id: def.id, w: def.w, h: def.h, grid: g, spawn: spawnPoint,
    portals, barriers: [], decor, ambient: def.ambient, dark: Boolean(def.dark), lights,
    landmarks: def.landmarks.map(([x, y, title, , quests]) => ({ x, y, title, quests: questsAt(def.id, x, y, quests) })),
    herbs: def.landmarks.filter((_, i) => i % 3 === 1).map(([x, y], i) => ({ x: x + 1, y, id: `${def.id}_herb_${i}` })),
    encounters: def.landmarks.filter((_, i) => i % 3 === 2).map(([x, y], i) => ({ x: x + 1, y: y + 1, id: `${def.id}_encounter_${i}` })),
  };
}
