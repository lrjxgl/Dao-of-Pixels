import { buildRegionalMap } from './regions.js';

const L = (x, y, title, desc, quests, type = 'sign') => Object.assign([x, y, title, desc, quests, type], { title });

export const LATE_REGION_DEFS = {
  lingbo: {
    id: 'lingbo', label: '灵泊古镇', w: 42, h: 28, fill: '.', border: 'T', road: 'p', ambient: 'fog',
    houses: [[4, 3, 8, 5, 3], [28, 3, 8, 5, 3], [4, 20, 8, 4, 3], [30, 20, 7, 4, 3]],
    waters: [[1, 10, 4, 14, '~'], [36, 2, 5, 24, '~']],
    exits: [
      { target: 'diling', edge: 'west', offset: 16, label: '荒古帝陵' },
      { target: 'capital', edge: 'east', offset: 13, label: '皇城' },
      { target: 'guifeng', edge: 'south', offset: 30, label: '鬼烽原' },
      { target: 'diling_village', edge: 'north', offset: 10, label: '帝陵役夫村' },
      { target: 'lingbo_market', edge: 'north', offset: 30, label: '灵泊灯市' },
      { target: 'lingbo_yamen', edge: 'east', offset: 22, label: '旧城官署' },
    ],
    landmarks: [
      L(10, 10, '灵泊渡口', '古渡专渡亡魂，也渡活人未了的心愿。', 'M69 M125 M191', 'table'),
      L(30, 8, '旧臣祖祠', '祖祠供奉开国旧臣，也供奉被他们遗忘的百姓。', '', 'shrine'),
      L(12, 19, '不卖灯的市', '市上只卖寻常花灯，魂灯买卖却藏在暗巷。', '', 'lamp'),
      L(32, 19, '临江水牢', '水牢深处没有妖魔，只有不愿再称帝的人。', 'M72', 'gate'),
      L(22, 13, '古城墙', '墙内是权贵，墙外是饥民。', '', 'banner'),
      L(37, 23, '望火楼', '烽火曾点燃战争，也能传递平安。', 'M74 M127', 'banner'),
      L(36, 13, '旧档房', '帝陵役夫名册与三百年旧账藏于此。', '', 'table'),
      L(16, 14, '渡口茶棚', '诸族曾在一壶粗茶前议定灵泊的未来。', 'M128', 'table'),
    ],
  },
  yao_he: {
    id: 'yao_he', label: '妖河谷', w: 44, h: 28, fill: '.', border: 'T', road: 'p', ambient: 'leaves',
    houses: [[4, 3, 8, 5, 3], [30, 3, 8, 5, 3], [5, 20, 8, 4, 3], [29, 20, 8, 4, 3]],
    waters: [[17, 3, 10, 22, '~']],
    exits: [
      { target: 'nanjiang', edge: 'west', offset: 14, label: '南疆' },
      { target: 'zhenyao', edge: 'east', offset: 16, label: '镇妖关' },
      { target: 'yao_upstream', edge: 'north', offset: 11, label: '妖河上游水寨' },
      { target: 'yao_memory', edge: 'south', offset: 32, label: '妖市记忆坊' },
    ],
    landmarks: [
      L(20, 20, '蛇骨桥', '桥以蛇骨为基，如今两族共同修缮。', 'M76', 'gate'),
      L(9, 9, '药寨', '妖族医者与人族医师在此互换药方。', 'M77 M129', 'house'),
      L(30, 9, '万妖祖树', '古树记着妖族与青云村共祭的旧约。', 'M78 M130 M192', 'tree'),
      L(14, 17, '妖市', '记忆、药材与远方消息在此交换。', '', 'table'),
      L(34, 18, '河伯洞', '洞中分水图关系两岸人妖村落。', '', 'gate'),
      L(22, 7, '两族水门', '水门按田亩与族群共同管理。', '', 'gate'),
      L(8, 21, '古寨废墟', '废墟下埋着被军火商点燃的粮仓。', 'M82 M176', 'shrine'),
      L(29, 22, '歃血原', '歃血为盟的旧地，如今种满新稻。', 'M83 M175', 'sign'),
    ],
  },
  zhenyao: {
    id: 'zhenyao', label: '镇妖关', w: 44, h: 30, fill: '.', border: '#', road: '=', ambient: 'leaves',
    houses: [[4, 3, 8, 5, 3], [30, 3, 9, 5, 3], [4, 21, 8, 4, 3], [31, 21, 8, 4, 3]],
    exits: [
      { target: 'yao_he', edge: 'west', offset: 16, label: '妖河谷' },
      { target: 'pass', edge: 'north', offset: 20, label: '落雁关' },
      { target: 'refugee_camp', edge: 'south', offset: 22, label: '关外难民营' },
    ],
    landmarks: [
      L(22, 24, '镇妖关南门', '关门曾为隔族而设，如今为守灯而开。', '', 'gate'),
      L(9, 8, '军械库', '库中兵器曾足以再启一场大战。', 'M132', 'rack'),
      L(32, 8, '中军帐', '主将在这里承认伪造军情。', 'M133', 'banner'),
      L(10, 19, '巡塔', '人妖哨兵共同值守的高塔。', 'M134', 'banner'),
      L(33, 18, '难民营', '帐篷按家庭分配，不按种族分配。', '', 'house'),
      L(22, 13, '演武场', '镇妖关主将在此复制你的剑意。', 'M84', 'dummy'),
      L(35, 23, '黑账仓', '被克扣的军粮与军饷账册藏于此。', 'M136', 'table'),
      L(20, 5, '关墙', '城墙上的镇妖钉曾镇压两族共生。', 'M137 M177 M193', 'banner'),
      L(16, 14, '武神社', '兵刃熔钟之地，从此不再祭战。', 'M138', 'shrine'),
      L(8, 23, '难民营', '关外难民第一处安居之所。', '', 'house'),
    ],
  },
  guifeng: {
    id: 'guifeng', label: '鬼烽原', w: 42, h: 28, fill: 'm', border: '#', road: 'p', ambient: 'fog', dark: true,
    houses: [[4, 3, 8, 5, 3], [30, 3, 8, 5, 3], [4, 20, 8, 4, 3], [29, 20, 8, 4, 3]],
    exits: [{ target: 'lingbo', edge: 'west', offset: 14, label: '灵泊古镇' }, { target: 'bone_market', edge: 'east', offset: 14, label: '鬼烽骨市' }],
    landmarks: [
      L(20, 21, '枯村', '魔修村落收留战场遗民。', 'M87', 'house'),
      L(30, 8, '血焰炉', '以生魂续火的禁炉，终被三派联手捣毁。', 'M88 M139 M194', 'lamp'),
      L(9, 9, '剑魔坛', '剑魔只问剑，不问血脉。', 'M89 M140', 'dummy'),
      L(33, 18, '骨市', '人口、记忆与名字曾被明码标价。', '', 'table'),
      L(10, 18, '秘牢', '牢中囚禁的是维持禁术的匠人与医者。', 'M91', 'gate'),
      L(22, 13, '断桥', '三派联合追杀令的终点。', 'M92', 'gate'),
      L(34, 5, '魔庭', '魔君不赴会，也不允许他人替魔修决定命运。', 'M93 M179', 'shrine'),
      L(8, 23, '旧壁垒', '难民与追兵曾在此一线相隔。', 'M94 M142', 'banner'),
      L(28, 22, '超度香炉', '只烧草药与旧信，不再燃烧生魂。', 'M180', 'lamp'),
    ],
  },
  jiuding: {
    id: 'jiuding', label: '九州会盟台', w: 46, h: 30, fill: '.', border: 'X', road: '=', ambient: 'leaves',
    houses: [[3, 3, 8, 5, 3], [12, 2, 9, 5, 4], [30, 3, 10, 5, 4], [4, 22, 9, 4, 4], [34, 22, 8, 4, 3]],
    waters: [[40, 12, 5, 13, '~']],
    exits: [
      { target: 'capital', edge: 'west', offset: 15, label: '皇城' },
      { target: 'diling', edge: 'east', offset: 17, label: '荒古帝陵' },
      { target: 'ladder', edge: 'north', offset: 22, label: '天梯帝路' },
      { target: 'joint_court', edge: 'west', offset: 23, label: '九州共审庭' },
      { target: 'thunder_platform', edge: 'south', offset: 23, label: '天梯雷云台' },
    ],
    landmarks: [
      L(22, 14, '会盟广场', '诸族第一次在同一张桌前讨论天下。', 'M85 M143 M164 M195', 'banner'),
      L(10, 9, '人族议席', '宗门席位之外，开始出现百姓的声音。', 'M86', 'table'),
      L(34, 9, '妖族议席', '妖族以祖地与族群之名入盟。', 'M166', 'table'),
      L(19, 6, '佛门议席', '佛门不掌权，却愿见证所有承诺。', 'M95 M167', 'shrine'),
      L(29, 19, '寒门议席', '工匠、农夫与说书人的固定座位。', 'M96', 'table'),
      L(9, 19, '会盟市', '各族商队在此交换粮食、药材与消息。', 'M96', 'table'),
      L(35, 18, '会盟档案馆', '共约、伪约与战犯供词皆藏于此。', '', 'table'),
      L(22, 22, '和平碑', '十二条共约刻满石碑，由受害者与强者共同署名。', 'M98 M144 M185', 'stele'),
      L(39, 13, '巡哨台', '会盟边界由诸族共同巡守。', 'M99 M169', 'banner'),
      L(16, 12, '议事茶厅', '一杯粗茶，也能让敌对者暂时放下兵器。', 'M86 M143', 'table'),
      L(28, 12, '共约誓台', '十二条共约在此宣誓生效。', 'M98 M144', 'shrine'),
    ],
  },
  diling_village: {
    id: 'diling_village', label: '帝陵役夫村', w: 42, h: 28, fill: 'm', border: '#', road: '=', ambient: 'fog', dark: true,
    houses: [[4, 3, 8, 5, 3], [30, 3, 8, 5, 3], [4, 20, 8, 4, 3], [30, 20, 8, 4, 3]],
    exits: [
      { target: 'diling', edge: 'north', offset: 21, label: '荒古帝陵' },
      { target: 'lingbo', edge: 'west', offset: 14, label: '灵泊古镇' },
    ],
    landmarks: [
      L(20, 12, '役夫井', '井沿刻满被刮去的名字，井水却仍照着每一个打水的人。', 'M62', 'well'),
      L(10, 9, '无字窑', '烧砖窑的工匠不敢留下姓名，只在砖背刻下家中排行。', 'M63', 'house'),
      L(32, 18, '枯河捞剑人', '捞剑人守着干河床，也守着从河底找回的役夫名册。', 'M65', 'table'),
      L(12, 20, '家书局', '六封无落款家书在这里重新拼成一段活人的历史。', 'M67', 'table'),
      L(32, 7, '灶王祠', '村民供奉的不是帝王，而是让一家人吃饱的灶火。', '', 'shrine'),
      L(20, 22, '断碑巷', '断碑记载帝陵落成，却没有一行写下谁因此没能回家。', '', 'stele'),
    ],
  },
  lingbo_market: {
    id: 'lingbo_market', label: '灵泊灯市', w: 42, h: 28, fill: '.', border: 'T', road: 'p', ambient: 'fog',
    houses: [[4, 3, 8, 5, 3], [29, 3, 8, 5, 3], [4, 20, 8, 4, 3], [30, 20, 7, 4, 3]],
    waters: [[18, 3, 5, 22, '~']],
    exits: [
      { target: 'lingbo', edge: 'south', offset: 21, label: '灵泊古镇' },
      { target: 'lingbo_yamen', edge: 'east', offset: 14, label: '旧城官署' },
    ],
    landmarks: [
      L(12, 19, '不卖灯的市', '花灯照亮普通人的脸，魂灯买卖却躲在灯油账本背后。', 'M71', 'lamp'),
      L(30, 9, '花灯铺', '扎灯匠说，最好的灯不会替主人许愿，只会陪人回家。', '', 'house'),
      L(34, 20, '灯油账房', '赈灾粮款被写成灯油支出，账页上还沾着灾民的指纹。', '', 'table'),
      L(9, 8, '糖画摊', '孩子用糖画拼出守城将士，也拼出没见过的乡下祖屋。', '', 'table'),
      L(30, 15, '放生渠', '河灯顺水而去，不再有谁替亡魂决定来世。', '', 'sign'),
    ],
  },
  lingbo_yamen: {
    id: 'lingbo_yamen', label: '灵泊旧城官署', w: 42, h: 30, fill: '.', border: 'X', road: '=', ambient: 'fog', dark: true,
    houses: [[3, 2, 12, 6, 4], [27, 2, 11, 6, 4], [3, 21, 11, 5, 4], [28, 21, 10, 5, 3]],
    waters: [[34, 15, 6, 11, '~']],
    exits: [
      { target: 'lingbo', edge: 'west', offset: 15, label: '灵泊古镇' },
      { target: 'lingbo_market', edge: 'north', offset: 21, label: '灵泊灯市' },
      { target: 'guifeng', edge: 'south', offset: 31, label: '鬼烽原' },
    ],
    landmarks: [
      L(30, 8, '旧臣祖祠', '祖祠香火鼎盛，族谱却把追随者的名字换成了一家之姓。', 'M70 M173', 'shrine'),
      L(22, 13, '古城墙', '墙内权贵宴饮，墙外百姓等待开仓。', 'M73', 'banner'),
      L(36, 13, '旧档房', '帝陵役夫名册与三百年旧账在这里重见天日。', 'M75 M174', 'table'),
      L(32, 19, '临江水牢', '水牢关着不愿复辟的旧王孙，也关着被灭口的证人。', 'M126', 'gate'),
      L(10, 19, '公堂', '惊堂木第一次为百姓而响，而不是为宗族体面。', '', 'table'),
      L(10, 8, '鸣冤鼓', '鼓面磨得发亮，许多人曾在这里等到天亮。', '', 'table'),
    ],
  },
  yao_upstream: {
    id: 'yao_upstream', label: '妖河上游水寨', w: 44, h: 30, fill: '.', border: 'T', road: 'p', ambient: 'leaves',
    houses: [[3, 3, 8, 5, 3], [31, 3, 9, 5, 3], [4, 21, 8, 4, 3], [31, 21, 8, 4, 3]],
    waters: [[17, 3, 9, 24, '~']],
    exits: [
      { target: 'yao_he', edge: 'south', offset: 22, label: '妖河谷' },
      { target: 'zhenyao', edge: 'east', offset: 16, label: '镇妖关' },
    ],
    landmarks: [
      L(34, 18, '河伯洞', '洞中分水图被私军觊觎，关系两岸所有村落的命脉。', 'M80', 'caveMouth'),
      L(22, 7, '两族水门', '人族水渠与妖族梯田共用一道水门，也共守同一份契约。', 'M81', 'gate'),
      L(10, 9, '梯田水渠', '水流按田亩分配，不再按血脉与姓氏决定先后。', '', 'water'),
      L(32, 21, '水寨议事棚', '寨老、农夫与妖民围坐分水，谁都可以提出异议。', '', 'table'),
      L(9, 20, '沉稻祭场', '过去的祭品是一季新稻，如今只是一次丰收后的感谢。', '', 'shrine'),
    ],
  },
  yao_memory: {
    id: 'yao_memory', label: '妖市记忆坊', w: 40, h: 26, fill: 'm', border: '#', road: 'p', ambient: 'fog', dark: true,
    houses: [[3, 3, 8, 5, 3], [29, 3, 8, 5, 3], [3, 19, 8, 4, 3], [29, 19, 8, 4, 3]],
    exits: [
      { target: 'yao_he', edge: 'north', offset: 20, label: '妖河谷' },
      { target: 'guifeng', edge: 'west', offset: 13, label: '鬼烽原' },
    ],
    landmarks: [
      L(14, 17, '妖市', '记忆被装进青玉瓶，明码标价；你却看见有人宁愿当掉法器也要买回乡愁。', 'M79', 'table'),
      L(30, 9, '忆镜铺', '铜镜能重看往事，却不能替人改变选择。', '', 'table'),
      L(10, 20, '失名摊', '这里出售被遗忘的名字，每一张纸签都写着一段人生。', '', 'chest'),
      L(31, 19, '封忆塔', '痛苦记忆被自愿封存，而不是被强者强行夺走。', '', 'stele'),
      L(20, 7, '说书人台', '说书人用买来的记忆谋生，也把不属于自己的故事还回去。', '', 'table'),
    ],
  },
  refugee_camp: {
    id: 'refugee_camp', label: '关外难民营', w: 44, h: 30, fill: 'm', border: '#', road: '=', ambient: 'fog',
    houses: [[3, 3, 7, 4, 3], [33, 3, 7, 4, 3], [3, 22, 7, 4, 3], [34, 22, 6, 4, 3]],
    exits: [
      { target: 'zhenyao', edge: 'north', offset: 22, label: '镇妖关' },
      { target: 'pass', edge: 'west', offset: 16, label: '落雁关' },
    ],
    landmarks: [
      L(22, 24, '镇妖关南门', '关门第一次为逃难者敞开，守门吏只登记姓名，不查种族。', 'M131', 'gate'),
      L(8, 23, '难民营', '帐篷按家庭分配，人妖孩子在同一口锅边分粥。', 'M135 M178', 'house'),
      L(34, 18, '施粥棚', '第一袋赈灾粮从军仓推出，账册当着百姓的面记录去向。', '', 'table'),
      L(12, 10, '义塾帐篷', '孩子用木炭在木板上学写自己的名字。', '', 'house'),
      L(32, 9, '伤兵医棚', '人族医师与妖族药巫共同救治敌军伤兵。', '', 'table'),
      L(20, 14, '归乡路引处', '愿归者领路引，愿留者分田地，没有人因无用被驱赶。', '', 'sign'),
    ],
  },
  joint_court: {
    id: 'joint_court', label: '九州共审庭', w: 46, h: 30, fill: '.', border: 'X', road: '=', ambient: 'leaves',
    houses: [[3, 2, 12, 6, 4], [31, 2, 11, 6, 4], [3, 22, 12, 5, 4], [32, 22, 10, 5, 4]],
    waters: [[40, 13, 4, 12, '~']],
    exits: [
      { target: 'jiuding', edge: 'east', offset: 15, label: '九州会盟台' },
      { target: 'capital', edge: 'south', offset: 23, label: '皇城' },
    ],
    landmarks: [
      L(35, 18, '会盟档案馆', '三份伪约并排摊开，每一笔墨迹都指向不同的幕后势力。', 'M97', 'table'),
      L(10, 9, '人族议席', '诸宗第一次坐在被告席旁，与受害百姓拥有同样的作证时间。', 'M165', 'table'),
      L(29, 19, '寒门议席', '工匠与农夫要求公开赈灾粮账，第一条法案由此诞生。', 'M168', 'table'),
      L(22, 14, '公审广场', '没有谁能因身份高贵而拒绝受审，也没有谁能因贫贱而失去作证资格。', '', 'stele'),
      L(10, 21, '证人厢房', '证人可以匿名陈述，旧案受害者第一次不必以真名面对追捕。', '', 'house'),
      L(35, 8, '律法藏板', '共约条文刻成木板，送到每一座城与每一个村寨。', '', 'table'),
    ],
  },
  bone_market: {
    id: 'bone_market', label: '鬼烽骨市', w: 42, h: 28, fill: 'm', border: '#', road: 'p', ambient: 'fog', dark: true,
    houses: [[3, 3, 8, 5, 3], [30, 3, 8, 5, 3], [3, 20, 8, 4, 3], [30, 20, 8, 4, 3]],
    exits: [
      { target: 'guifeng', edge: 'west', offset: 14, label: '鬼烽原' },
      { target: 'lingbo', edge: 'south', offset: 29, label: '灵泊古镇' },
    ],
    landmarks: [
      L(33, 18, '骨市', '人口、记忆与名字曾被明码标价；如今摊主必须把货物还给真正的主人。', 'M90 M141', 'table'),
      L(10, 18, '人口棚', '铁笼已经空了，锁链被熔成门牌，刻上获救者的名字。', '', 'rack'),
      L(30, 8, '义庄', '无人认领的遗骸按家乡姓氏安葬，不再按卖价分类。', '', 'shrine'),
      L(9, 8, '忆名铺', '被贩卖者凭自己的名字认领旧物，买主无权决定他们是谁。', '', 'chest'),
      L(21, 22, '赎罪碑', '曾经买卖人口的人在此公开账本，接受受害者与诸族共同审判。', '', 'stele'),
    ],
  },
  thunder_platform: {
    id: 'thunder_platform', label: '天梯雷云台', w: 42, h: 30, fill: 'C', border: 'N', road: '=', ambient: 'clouds',
    exits: [
      { target: 'ladder', edge: 'east', offset: 15, label: '天梯帝路' },
      { target: 'jiuding', edge: 'south', offset: 21, label: '九州会盟台' },
    ],
    landmarks: [
      L(20, 23, '三阶·雷劫', '天雷落下时，诸族以共约相连，没有谁被单独留下。', 'M153', 'lamp'),
      L(20, 5, '九阶·准帝', '准帝不再孤身承受雷劫，所有同行者都能在此留下一盏灯。', 'M160', 'sword'),
      L(20, 1, '三问·己身', '谢无咎站在雷云尽头；你让他看见的，不是帝位，而是万家灯火。', 'M163', 'sword'),
      L(10, 14, '引雷石阵', '石阵只引天雷，不引杀意，曾经的门派禁地变成护道之地。', '', 'stele'),
      L(32, 14, '护道者祠', '祠中没有神像，只有历代护道者的名字与他们让开的路。', '', 'shrine'),
    ],
  },
  river_ferry: {
    id: 'river_ferry', label: '天梯界河彼岸', w: 44, h: 30, fill: 'C', border: 'N', road: '=', ambient: 'clouds',
    waters: [[17, 14, 10, 12, 'W']],
    houses: [[3, 3, 8, 5, 3], [33, 3, 8, 5, 3], [3, 22, 8, 4, 3], [33, 22, 8, 4, 3]],
    exits: [
      { target: 'ladder', edge: 'west', offset: 15, label: '天梯帝路' },
      { target: 'diling', edge: 'south', offset: 22, label: '荒古帝陵' },
    ],
    landmarks: [
      L(20, 27, '故人桥', '故人在桥头告别，不要求承诺，只愿你此后各有归处。', 'M152', 'gate'),
      L(30, 20, '界河', '船夫不收灵石，只收一个愿意放下的故事。', 'M154', 'table'),
      L(7, 28, '旧物阵', '遗物回到真正思念它们的人手中，不再成为渡劫的筹码。', 'M181', 'lamp'),
      L(33, 26, '卦纸指引', '阿依的卦纸指向此岸，也指向每个人都能回家的方向。', 'M182', 'table'),
      L(12, 8, '彼岸粥棚', '热粥不分种族与境界，所有渡河的人都能坐下吃一碗。', '', 'table'),
      L(34, 9, '归舟渡', '舟轻并非因为忘却，而是因为不再被往事拖住。', '', 'sign'),
    ],
  },
};

export const buildLingbo = () => buildRegionalMap(LATE_REGION_DEFS.lingbo);
export const buildYaohe = () => buildRegionalMap(LATE_REGION_DEFS.yao_he);
export const buildZhenyao = () => buildRegionalMap(LATE_REGION_DEFS.zhenyao);
export const buildGuifeng = () => buildRegionalMap(LATE_REGION_DEFS.guifeng);
export const buildJiuding = () => buildRegionalMap(LATE_REGION_DEFS.jiuding);
export const buildDilingVillage = () => buildRegionalMap(LATE_REGION_DEFS.diling_village);
export const buildLingboMarket = () => buildRegionalMap(LATE_REGION_DEFS.lingbo_market);
export const buildLingboYamen = () => buildRegionalMap(LATE_REGION_DEFS.lingbo_yamen);
export const buildYaoUpstream = () => buildRegionalMap(LATE_REGION_DEFS.yao_upstream);
export const buildYaoMemory = () => buildRegionalMap(LATE_REGION_DEFS.yao_memory);
export const buildRefugeeCamp = () => buildRegionalMap(LATE_REGION_DEFS.refugee_camp);
export const buildJointCourt = () => buildRegionalMap(LATE_REGION_DEFS.joint_court);
export const buildBoneMarket = () => buildRegionalMap(LATE_REGION_DEFS.bone_market);
export const buildThunderPlatform = () => buildRegionalMap(LATE_REGION_DEFS.thunder_platform);
export const buildRiverFerry = () => buildRegionalMap(LATE_REGION_DEFS.river_ferry);
