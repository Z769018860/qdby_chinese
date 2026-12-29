(()=>{
  const $=id=>document.getElementById(id);
  const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
  const dateKey=()=>new Date().toLocaleDateString('sv-SE');
  const cacheKey='morimens.daily-fortune.v6';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isEnglish=()=>localStorage.getItem('morimens.language')==='en';
  const wheelKeywordPool=['爆发','连击','暴击','资源','强化','续航','灵知','高压'];
  const tarotPool=['命运之轮','星辰','月影','审判','隐者','力量','战车','节制','世界','女祭司','魔术师','太阳'];
  const signTexts={大吉:'星轨正合，今日所行皆有回响。',上吉:'潮声引路，把握时机便能乘势而上。',中吉:'灯火未熄，稳步前行自有所得。',小吉:'微光在侧，适合完成眼前的小目标。',平:'风浪未定，守成比冒进更为合适。',小凶:'雾色渐浓，宜留余力并谨慎选择。',凶:'暗潮将至，今日更适合整备与等待。'};
  const themedSignTexts={
    大吉:['旧日星门在雾海中开启，唤醒体的灵知与命轮共鸣，今日适合直面深潜者的低语。','克苏鲁的潮汐退去片刻，忘却前夜的残光为你照亮道路，关键一击将得到回响。'],
    上吉:['命轮映出群星裂隙，唤醒体循着微弱灵知前行，融灾中的暗潮会为坚定者让路。','在忘却前夜的钟声再次响起前，收拢力量、顺势出牌，古老梦境将留下馈赠。'],
    中吉:['雾中的低语尚未成形，唤醒体宜以稳健节奏探索，命轮的微光足以守住今日航线。','旧神注视着沉默的牌面，别急于追逐深渊；完成眼前一步，便能从忘却中拾回线索。'],
    小吉:['星尘落在命轮边缘，适合让唤醒体完成一件小事；不要惊动尚在沉睡的克苏鲁梦魇。','忘却前夜仍有微光，谨慎积攒资源与灵知，今日的小幅推进会成为下一次觉醒的引线。'],
    平:['深海低语与命轮回声彼此抵消，唤醒体宜先观察再行动，暂缓把筹码投入未知的门扉。','克苏鲁的阴影掠过牌面，今日没有必须追逐的答案；守住阵线，等待忘却前夜翻页。'],
    小凶:['命轮出现不稳定的裂纹，唤醒体应避免连续冒进；深潜之前先确认退路，别回应陌生低语。','旧神的梦境正在涨潮，今天更适合校准配装、收束灵知，避开高代价的未知仪式。'],
    凶:['克苏鲁的潮声压过了星轨，唤醒体不宜强行叩开深渊之门；保存力量，等待命轮重新转动。','忘却前夜的雾幕尚未散去，今日先守住已有的线索与资源，不要让未知低语替你做决定。']
  };
  const challengePool=['完成一次融灾挑战','使用今日界域完成一场战斗','不借用助战完成一场战斗','使用今日唤醒体完成一场战斗','完成一次高难关卡','尝试一套不同的命轮配置','喂弥萨格校猫猫条','打癫狂列车','相位对弈','幻梦深潜'];
  const recommendPool=['适合挑战高难融灾','适合整理命轮与密契配置','适合推进未完成关卡','适合积累强化资源','适合尝试新的界域队伍','适合完成日常与周常','殴打弥萨格校猫','画同人图','水dc和频道'];
  const almanacMap=[[/出行|移徙|赴任|入宅/,'推进探索或未完成关卡'],[/交易|纳财|开市|立券/,'刷取资源并整理仓库'],[/修造|动土|安床|竖柱/,'强化唤醒体、命轮与密契'],[/祈福|祭祀|求嗣/,'完成签到并尝试一次抽取'],[/会友|嫁娶|纳采|宴会/,'使用好友助战或调整配队'],[/求医|治病/,'补足防御与续航配置'],[/沐浴|扫舍|解除/,'清理日常和低消耗任务'],[/栽种|牧养|纳畜/,'培养角色并积累养成资源'],[/安葬|破土|启钻/,'暂缓高风险重开，优先收尾旧目标']];
  const translateAlmanac=item=>almanacMap.find(([pattern])=>pattern.test(item))?.[1]||'稳步完成日常与融灾任务';
  let almanacToday=null,visitorSalt='',latestDetail=null,latestReportData=null;

  function build(detail){
    const now=new Date(),timeBucket=now.toISOString().slice(0,13)+'-'+String(Math.floor(now.getUTCMinutes()/30)).padStart(2,'0'),visitorContext=visitorSalt+'|'+timeBucket+'|'+Intl.DateTimeFormat().resolvedOptions().timeZone+'|'+now.getTimezoneOffset()+'|'+(navigator.language||'')+'|'+screen.width+'x'+screen.height;
    const seed=hash(dateKey()+'-'+visitorContext+'-'+detail.id+'-'+detail.wheelName),usage=detail.usage||{},rankScore=usage.rank&&usage.total>1?100*(usage.total-usage.rank)/(usage.total-1):50,dailyScore=30+seed%71;
    // 命轮独立抽取后，其稀有度、界域和词条共同参与今日签级。
    const rarityBonus=detail.wheelRarity==='SSR'?14:detail.wheelRarity==='SR'?8:detail.wheelRarity==='R'?4:0;
    const realmBonus=detail.wheelRealm?((hash(detail.wheelRealm)%9)+2):0;
    const keywordBonus=Math.min(6,(detail.wheelKeywords||[]).filter(Boolean).length*2);
    const wheelScore=rarityBonus+realmBonus+keywordBonus;
    const fortuneScore=Math.min(100,Math.round(rankScore*.55+dailyScore*.25+wheelScore*.2)),sign=fortuneScore>=88?'大吉':fortuneScore>=76?'上吉':fortuneScore>=64?'中吉':fortuneScore>=52?'小吉':fortuneScore>=40?'平':fortuneScore>=28?'小凶':'凶',scores={战斗:Math.min(100,Math.round(45+fortuneScore*.45+(seed>>>3)%12)),抽取:Math.min(100,Math.round(35+fortuneScore*.4+(seed>>>7)%18)),探索:Math.min(100,Math.round(42+fortuneScore*.43+(seed>>>11)%15)),强化:Math.min(100,Math.round(40+fortuneScore*.42+(seed>>>15)%16))};
    const wheelKeywords=[wheelKeywordPool[(seed>>>2)%wheelKeywordPool.length],wheelKeywordPool[(seed>>>7)%wheelKeywordPool.length]].filter((x,i,a)=>a.indexOf(x)===i);
    const gameKeywordPool=['唤醒体','守密人','界域','命轮','灵知','融灾','密契','理智','狂气','调查员','启灵','同调率','污染','深潜','弥萨格','黑池','裂隙','卡达斯','旧日星门','深海回声','资源整备','阵线','观测','记忆残响','理性校准','命轮共鸣','界域适应','灵知回路','融蚀','梦境记录'];
    const cthulhuKeywordPool=['旧日','深海','裂隙','不可名状','古神','外神','星辰排列','潮汐','雾海','梦境','低语','黑潮','深潜','理智边界','血肉祭坛','星门','沉睡者','禁忌知识','异界注视','疯狂回声','远古印记','虚空航线','梦魇','深渊','失落海港','未知仪式','暗潮','星尘','古老契约','不可见风暴'];
    const keywords=[gameKeywordPool[(seed>>>7)%gameKeywordPool.length],gameKeywordPool[(seed>>>12)%gameKeywordPool.length],cthulhuKeywordPool[(seed>>>17)%cthulhuKeywordPool.length],cthulhuKeywordPool[(seed>>>22)%cthulhuKeywordPool.length]].filter((x,i,a)=>a.indexOf(x)===i);
    const usageText=usage.rank?`第 ${usage.season||69} 期出场率 ${Number(usage.rate||0).toFixed(1)}% · 第 ${usage.rank}/${usage.total}`:'当期出场率暂无记录';
    const signPool=themedSignTexts[sign]||[signTexts[sign]],themedText=signPool[(seed>>>21)%signPool.length];
    // 每次签词固定抽取一条头像页原文和一条原创克苏鲁签词；角色语音不参与。
    const avatarQuotes=["「无论是奔赴卡达斯星球的背面，还是深入裂隙中心，她都相信你的判断。」","「弥萨格学生间流传着这样一句话：只要有他在，就没有人会受伤。」","「当前课题：如何提高守密人外勤任务安全系数。课题难度：☆ ☆ ☆ ☆ ☆ 」","「啊啊……今天的海面也是如此耀眼……什么，你说那是我发出的光的倒影吗？」","「看到这枚鱼鳍了吗？这就是我体内深海之力奔涌的象征！」","「嗯？需要我出手吗？」","「吧唧吧唧……小蛋糕好吃」","「嘶……好像长蛀牙了？」","「不允许你们靠近守密人半步……！」","「无趣！我要战到血流成河！」","「再转一圈…」","「轮到你来描摹我的容貌了吗？希望能还原雕塑的本色哦。」","「呜……艾继丝，忙不过来了……」","「尊贵的客人，今天是想尝尝小皮鞭还是蜡烛呢？」","「奥瑞塔小火车——噗噗噗出发！」","「咔哒咔哒咔哒咔哒……机械人偶艾瑞卡为您服务，请问需要来点咖啡或小蛋糕吗？」","「嘿嘿，吃饱喝足啦~」","「啊……我不是在发呆……这就是我平常的眼神……」","「晚安，好梦，守密人。愿你梦中的风帆永不垂落。」","「尝尝新出炉的蜥蜴脏器配罗勒根烤松饼吧！」","「要是能……再长大一点就好了……」","「欸——我有没有把锤子放在你这儿？没有吗？真的没有吗？」","「如蒙不弃，我会一直为您歌唱……」","「我的迷宫只对智商超过161的人开放，你是吗？」","「黑色……黑色的影子在追我……」","「人类总是过于怯懦，不敢突破自身的极限，同时他们又常常自大，而过于珍惜粗鄙的肉体。」","「蜡……蜡像的美，是永恒的。」","「今天找点什么乐子呢？」","「呜……呜汪汪！」","「肉身易逝，唯有精神流传。」","「你的味道看起来不错。」","「新闻，新闻，哪里有大新闻？」","「医学的进步必然伴随伤害与牺牲。」","「愿提灯长明。」","「吱，吱吱！」","「一份绝密档案的扉页照片，拍照人在拍照时睡着了。」","「你要买我的鲜花吗？」","「长达36小时的实验室工作令那颗天才大脑的疲惫透过人偶的躯体散发而出，你仿佛看到那无机的面庞上出现了虚幻的黑眼圈。一个保命的常识：在这种时候绝对不要挑战她的理性，绝对。」","「无论何时前往黑池，你看到她的脸上都是那一副诡异的笑容，你常常怀疑是不是融蚀已经毁掉了她大脑的运动皮层，或是杏仁体表达情绪的部分只剩下了这固定的一种。」","「站在世界顶端，独享强大的寂寞。啊，长生种的人生就是这样枯燥而乏味。」","「有人曾看见艾尔瓦为了照顾失去母亲的幼犬，整整一个月默默起夜、不得安眠。身为军人，她的忠诚属于集体，却被曾经的同伴残忍抛弃。最终受伤的兽找到了重新接纳她的族群，如果你有幸被她划归到身后，你会发现那个坚硬的外表下，埋藏着最温柔的心。」","「一份绝密档案的扉页照片，拍照人因羞于直视相机，笑容十分僵硬。」","「一份绝密档案的扉页照片，拍照人坚称冷淡的表情已经是微笑后的样子。」","「搭档……希望你不介意我这个称呼，你还记得我们第一次相遇的时候么？啊……对。我是指……和拉蒙娜相遇的时候。」","「皮鞭，蜡烛以及滚烫的爱！哎呀，不要逃嘛！让我们一起来享受这快乐的疼痛吧~」","「一份绝密档案的扉页照片，拍照人因表情不够严肃而被勒令调整。」","「一份绝密档案的扉页照片，拍照人用巨量雷欧坊贿赂摄影师整整拍摄了一个小时。」","「一份绝密档案的扉页照片，据说在拍照时，相机捕捉到了拍照人身上一瞬间散发的耀眼圣光。」","「珈伦特色烤肉！请取样后进行品尝！」","「主人，莉莉想再听一遍昨天的故事……可以么？」","「奇怪，我来这里做什么……啊！想起来了！是来找传说中的材料的！」","「您愿与我一同前往海边么？」","「弥萨格内部发行的限量邮票，上面印着你那帅气、美丽、理性的搭档。你不计代价地从某人手中搞到了一枚，收藏在了绝对安全的地方。」","「弥萨格内部发行的限量邮票，据说只有在守密人的身边，才能看到这位极其罕见的维度行者。」","「一份绝密档案的扉页照片，拍照的人收取了十个小蛋糕作为拍摄费用。」","「一份绝密档案的扉页照片，不知为何拍照过程中留下了许多面容模糊的相片。」","「一份绝密档案的扉页照片，拍照过程因拍照人不停骚扰摄影师而一度终止。」","「一份绝密档案的扉页照片，拍照人原本拒绝拍照，在看到图鲁唤醒体的参与后，最终同意了拍照。」","「弥萨格内部发行的限量邮票，能从中感受到远超常人的理性和知识。」","「弥萨格内部发行的限量邮票，在神秘的校园传闻中，但凡贴上它寄出的信件，都会不可避免的迎来毁灭。」","「我会帮你解决你的敌人，以作为曾经的回报。」","「我会用这曾束缚我的铁链，撕碎所有妄图给我带上枷锁之人！」","「玫瑰盛开的光景还是如此赏心悦目，来共饮一杯吧，我的朋友。」","「今天孩子们会带回来什么呢？」","「杀！杀！杀！！哈哈哈！鳟鱼鲜血的香气！」","「一份绝密档案的扉页照片，拍照人在拍照后就神秘消失了，令摄影师在惊吓之中检查了十分钟相机。」","「弥萨格内部发行的限量邮票，据说很多人在高价收集它，以求拥有那位侦探一丝一毫的幸运。」","「弥萨格内部发行的限量邮票，等等，这枚邮票是什么时候被发行的？」","「弥萨格内部发行的限量邮票，不知采用了什么技术，每位鉴赏者所描述的画面上的人物均不相同。」","「弥萨格内部发行的限量邮票，已经经过严格的消毒，绝不会危害持有者的健康……大概？」","「弥萨格内部发行的限量邮票，同时也是某个俱乐部的门票之一，可以跟某位女士兑换一次奇妙的服务。」","「夜深了，小树苗。来让我们继续……昨日未尽兴之事吧~」","「纯全无罪的苍白使者啊，愿父神庇佑你将行之路。」","「守密人，昨天我送你的围巾……喜欢么？」","「啊……请赐予我更多的疼痛吧~」","「谢，谢谢您……啊！请不要靠近……会，会伤到您的……」","「雅致的餐品需要时间来雕缀，啊~我期待着，你那刻骨铭心的香味。」","「弥萨格内部发行的限量邮票，上面印刷着……正义！正义！！绝对的正义！」","「弥萨格内部发行的限量邮票，不过千万不要因为邮票上美丽的蛋糕去尝试珈伦的食物，千万不要。」","「弥萨格内部发行的限量邮票，被选中之人将在其上，看到闪烁亿万光辉的真理。」","「弥萨格内部发行的限量邮票，只要看上一眼，就会感觉心灵被治愈了。」","「弥萨格内部发行的限量邮票，在触碰到它的那一刻，耳畔便会响起悠久的剑鸣。」","「弥萨格内部发行的限量邮票，上面印着小骑士的英勇身姿，只是带着就能感受到满满的安全感。」","「抱歉……我不太适应这种……亮闪闪的感觉……」","「这个动作……应该足够帅气了。」","「敬畏余吧。」","「本小姐要休息了，醒来时我要看到奶油霜糖曲奇饼。」","「主君大人，护卫工作就交给我吧！」","「浪费科研时间来演话剧……不，我没说不喜欢。咳咳，剧本上写的是这个表情么？」","「台词什么的不重要，重要的是气势！」","「弥萨格内部发行的限量邮票，票面边缘正不断燃起温暖的白焰。捧起它，感受来自苍白的慈悲。」","「你问蜡烛是不是道具？来亲自试一下不就知道了嘛~」","「莉莉……闪亮亮的，主人喜欢么？」","「弥萨格内部发行的限量邮票，小心那些五彩斑斓的眼睛，除非你想获得一封石制邮件。」","「弥萨格内部发行的限量邮票，票面印有一团ウ粘ホ鬱ヲ爨k稠7厶齉ヘ?エナ(り!……票面上印着一位美丽的绿发少女。」","「丢掉那毫无意义的平庸剧本，让我来教你话剧该怎么演。」","「这次的血脉强化计划……会有效么？」","「赌一把？就赌这幕剧的结局如何？」","「利莫里亚指引之地……就在这束光的尽头。」","「弥萨格内部发行的限量邮票，一经发售便被炒至天价。毕竟，无人能拒绝伦蒂尼恩最耀眼的明珠。」","「让我试试你的力量吧！」","「吾主啊，您会拯救我吗……」","「弥萨格内部发行的限量邮票，请勿转让，请勿遗失，这是为了你的人身安全考量。」","「照着剧本打架，真不够痛快啊。」","「弥萨格内部发行的限量邮票，正散发着隐隐幽光，只有在一些神秘且华丽的宴会请束上可以见到它。」","「哇！大海闪闪发光，而且，有好多好多伙伴！」","「这是迷迭香，代表追忆；还有三色堇，代表思虑……啊，抱歉，我在念台词。这段携花而上的戏，我很喜欢。」","「弥萨格唤醒体管理处提示：不要给莉莉喂太多东西吃 !！就算是守密人也不准再投喂她了！」","「臣服于我，匍匐于我！还是说，你想再尝尝脊柱被抽离的甜苦呢？」","「父神能看见每个人灵魂的辉光……当然也包括你的，守密人。」","「多重疗愈」","「就要……无法呼吸了……」","「欲海翻波」","「来吧，与我诞下子嗣，同享永恒的欢愉……」","「沉渊之祀」","「祂的意志仍在深海之中沉眠……我等亦不能落于其后……」","「与蔷薇书」","「这就是权力的香味吗？我甚感满意。」","「在春天凋零以前」","「清晨剪下的第一支玫瑰，还带着露水的痕迹……送给你。」","「群星正位」","「草莓果酱司康的恶魔，布朗尼公主，弥萨格食堂推车小蛋糕新的毁灭者——已经降临于此 !」","「名侦探手册」","「你就是今天的猎物吗？我的筹码已经饥渴难耐了。」","「无形交响」","「小提琴进慢了0.03秒。重来。」","「雪山消融之时」","「杀……杀……杀！」","「万象门扉」","「噗嘟噗嘟噗嘟…是你将银钥匙丢入黑池中的吗？」","「神王复苏」","「放弃吧，下午四点以后，余将不会阅读任何一份奏章——就算是守密人呈上的，也不看。」","「半步之隔」","「你会亲眼目睹世界毁灭的景象。兴奋吗？这便是我为你准备的终极大礼。」","「雨镇幽影」","「世界上可没有自动解题机器哦，我可爱的小客人。想要解开谜题的话，为什么不先问问你身边的搭档呢？」","「相位逆转」","「埋于记忆之下」","「放松，深呼吸，看着我的眼睛。」","「扫除奇旅」","「毫无疑问，主人是弥萨格最伟大的清理大师！——某不愿意透露姓名的女仆」","「于暴雨中摇曳」","「不畏惧风暴与雷电，便能开拓出一往无前的航线。」","「镜像囚徒」","「总有一天，我们会逃出那囚笼。」","「噬灵之飨」","「死亡的美，静谧而永恒。」","「坠临的万千耀光」","「太阳底下，皆是灰烬！」","「黑阳垂照的永夏」","「说，现在谁才是最厉害的排球冠军？」","「画布的暗面」","「如果只能画出肉眼可见的景象，那与庸俗的凡人有什么两样？」","「极昼的终夜」","「让世间不洁、不净的一切，都在光明的照耀下消散吧。」","「神诞的祭礼」","「噢？这就是你献上的贡品吗？真是简陋，就不担心神母的责罚吗？」","「雾境的燔礼」","「我叫茉夏，这次可要好好记住哟。」","「海城旧闻」","「欢迎、欢迎，东方人一直都是最好客的。」","「默斯克斯的呼唤」","「贝壳~亮闪闪~冒险~一起！」","「用油脂抹匀全身就不用担心蹭上鼻涕了…完了，眼睛以上的地方够不到…！」","「织者自缚」","「啊呀，不要打断我的编织哦，没有什么比这更重要了……」","「颠倒的新生」","「不必在意，我想是时间快到了。」","「永远的厄波扬斯」","「好了，作业交给囚魇们做吧，我最喜欢的小朋友想去哪儿玩？」","「直至鲸天陨落」","「还有谁！！」","「新月与深雪」","「要尝一口我的苹果吗？非常、非常甜哦~」","「我将成为弥萨格的剑与盾。」","「我可是靠大脑生存的非利士人首领！」","「学会了吗？■■就是这么简单！」","「嘻嘻，你的喜悦，我就收下了~」","「辛苦，把文件放在桌……没地方了吗，那就放在沙发上吧。」","「咳，我真没喝多少，你不用叫拉蒙娜。」","「哎呀，有人想尝一尝我新泡的蜘蛛药茶吗？」","「调查员威廉，报道。」","「限时纪行」","「融珠兑换」","「超越星辰·限时预购」","「当群星抵达正确的位置，伟大的降临于世」","「暗潮虫鸣·限时预购」","「在不可名状的嗡鸣共振中，现实正被裹挟进血肉构筑的声网牢笼。」","「颅庭挽歌·限时纪行」","「渊海胎动·限时纪行」","「当胸腔中的荣光洒向世界时，祭坛上的神母流下了，作为人的最后一滴泪。」","「古国杂俎·限时纪行」","「无需再为琐事烦忧。所有的旖念与情热，将永恒地牵系于那扇下不可说的形貌。」","「焚花成诗」","「玫瑰滴落鲜血，于火中化作最后的诗章。优雅、浪漫、以及悄无声息的泪珠。」","「共轭命途·限时纪行」","「寰宇奏鸣」","「以灵魂为乐器，演奏宇宙的共鸣。这混沌、无序、狂乱的音乐，为揭示世界的真相而鸣响。」","「永恒的记忆·限时纪行」","「什么嘛，一直钻研烹饪的我像笨蛋一样。」","「万愿拟造·限时纪行」","「世界仍在行进，则诡计永不暂停。」","「冬渡礼物盒」","「姜饼派对的请柬」","「今夜，我们将馔饮姜饼和枫糖，来共庆这伟大派对！」","「好漂亮的雪花糖啊……哎？谁说我想要！不过不收下你会失望的吧……多谢了。」","「能否请您与我在森林中驻足一小时？我想……再感受一次糖果屋的气息。」","「哼，看好你的钱包。我能得手一次，就能得手第二次。还没人能拦住我伦蒂尼恩东区第一神偷！」","「传奇调查员的存活秘诀：她从不打无准备之仗。」","「他一生也没有怀念过井底的月光。」","「这是她心甘情愿献上的纯贞、爱意与忠诚。」","「短信的发件人标志只代表它发送自哪一部手机。」","「一边在梦中聆听她的声音、追寻她的身影，一边继续等待。」","「你眼里的我，是哪一边的真实呢？」","「性能好，响应快，请选择朵尔教授冠名授权的大型终端！」","「携带超方便，性能不打折，请选择朵尔教授独立研发的便携终端！」","「用户中心-完善资料」","「弥萨格内部发行的限量邮票，上面印着的人有许多名字。不过这里放不下那么多人，所以票面上只印着你自己。」","「喵喵喵，喵喵喵喵。喵喵，喵喵喵。」"],cthulhuSigns=["潮汐正在倒数，先稳住理智，再踏入未知。","雾中的钟声敲响三次，今日宜收束锋芒。","旧日星图出现缺口，谨慎选择下一条航线。","深海的回声并非召唤，可能只是陷阱的余音。","当理智值下降时，最安全的道路往往看起来最慢。","不可名状的阴影掠过牌面，暂缓高代价决策。","星辰排列成陌生的符号，今日适合整理而非冒进。","梦境留下湿冷脚印，记得检查身后的退路。","沉睡者尚未翻身，保持安静便能避开第一道浪。","古老的注视落在肩头，别把秘密交给陌生人。","雾墙正在移动，固定阵线比追逐幻象更重要。","理智与勇气同时燃烧时，才能照亮裂隙边缘。","深潜之前先清点资源，未知不会为准备不足让步。","黑潮漫过旧港，今日宜把握确定的微光。","梦中低语指向错误的门，真正的出口藏在沉默里。","旧神的影子拉得很长，别让恐惧替你决定方向。","潮声忽远忽近，说明危险正在寻找新的容器。","残缺的星盘仍能导航，只要不把缺口当成答案。","在不可见的风暴抵达前，先完成手边最小的目标。","深海不会奖励喧哗，耐心会带来更清晰的回声。","理智是一盏窄灯，足够照见下一步，却不必照亮终点。","当雾气凝成环形，说明某个旧日秘密正在苏醒。","不要回应没有名字的呼唤，沉默本身也是护符。","星尘落入水面，今日的微小选择会改变航向。","未知仪式尚未完成，留出余力应对突然的代价。","暗潮冲击船舷，稳住核心便不会被带离航线。","古老梦境反复出现，可能提示你需要重新审视规则。","阴影没有形状，却会留下痕迹；检查每一个细节。","深渊边缘的风很冷，先确认退路再伸手取火。","潮汐退去后，真正重要的线索会留在沙地上。","理智短暂失焦时，遵循已验证的路径即可。","旧日星门半掩，贸然推开只会放大未知。","梦境中的月亮变红，今日不宜进行无把握的交换。","沉默的守望者没有转身，说明危险仍在远处。","每一次深潜都会留下痕迹，合理分配今日的代价。","黑雾覆盖了答案，却没有覆盖你的判断力。","当所有声音同时消失，先观察，再决定是否前进。","裂隙里传来歌声，越动听的诱惑越需要警惕。","星图边缘泛起银光，适合修整装备与重新布局。","未知并不等于必败，谨慎可以把恐惧变成线索。","海面平静得不自然，今日宜保留一张未翻开的牌。","梦境正在褪色，把握还能记住的每个细节。","旧神的目光移开一瞬，趁机完成最重要的准备。","雾海没有尽头，但每一盏灯都能标记一段安全距离。","当理智与欲望冲突，优先保护仍然清醒的部分。","沉睡的门扉出现裂纹，先加固边界，不要急于探索。","深海回声重复你的名字，保持距离便不会被它带走。","星尘与血色交汇，今日适合低调推进，不宜炫耀成果。","未知正在靠近，最好的预言是提前准备退路。","旧日余烬尚温，守住它，等待下一次真正的觉醒。"];
    const avatarCaption=avatarQuotes[(seed>>>21)%avatarQuotes.length]||'「不允许你们靠近守密人半步……！」';
    const cthulhuSign=cthulhuSigns[(seed>>>13)%cthulhuSigns.length]||themedText;
    const signText=`${avatarCaption} · ${cthulhuSign}`;
    if(isEnglish()){
      const signEn={大吉:'Great Fortune',上吉:'Good Fortune',中吉:'Moderate Fortune',小吉:'Small Fortune',平:'Neutral',小凶:'Minor Misfortune',凶:'Misfortune'};
      const scoreEn={Combat:scores['战斗'],Draws:scores['抽取'],Exploration:scores['探索'],Upgrade:scores['强化']};
      const keywordEn={爆发:'Burst',连击:'Multi-hit',暴击:'Crit',资源:'Resources',强化:'Upgrade',续航:'Sustain',灵知:'Rouse',高压:'High Pressure'};
      const englishWheelKeywords=wheelKeywords.map(x=>keywordEn[x]||x);
      const englishKeywords=[detail.realm,detail.type,detail.wheelName,'D-Zone'].filter((x,i,a)=>x&&a.indexOf(x)===i);
      const englishUsage=usage.rank?`Season ${usage.season||69} appearance rate ${Number(usage.rate||0).toFixed(1)}% · Rank ${usage.rank}/${usage.total}`:'No current-season appearance-rate record';
      const recommendations=['Challenge a high-difficulty D-Zone stage','Review your Wheel and Covenant setup','Clear an unfinished stage','Farm upgrade resources','Try a different Realm team','Finish daily and weekly tasks'];
      const challenges=['Complete one D-Zone challenge','Win a battle with today’s Realm','Win without a borrowed assist','Use today’s Awakener in one battle','Clear one high-difficulty stage','Try a different Wheel setup'];
      const tarotEn=['Wheel of Fortune','The Star','The Moon','Judgement','The Hermit','Strength','The Chariot','Temperance','The World','The High Priestess','The Magician','The Sun'];
      const englishSignText=`${detail.name||'Today’s Awakener'} · ${detail.wheelName||'Today’s Wheel'} · A lighthearted daily omen based on the current D-Zone usage snapshot and today’s seed.`;
      return {...detail,date:dateKey(),scores:scoreEn,wheelKeywords:englishWheelKeywords,keywords:englishKeywords,fortuneScore,sign:signEn[sign]||sign,signText:englishSignText,usageText:englishUsage,tarotName:tarotEn[(seed>>>20)%tarotEn.length],recommend:recommendations[(seed>>>12)%recommendations.length],challenge:challenges[(seed>>>17)%challenges.length]};
    }
    return {...detail,date:dateKey(),scores,wheelKeywords,keywords,fortuneScore,sign,signText,usageText,tarotName:tarotPool[(seed>>>20)%tarotPool.length],recommend:recommendPool[(seed>>>12)%recommendPool.length],challenge:challengePool[(seed>>>17)%challengePool.length]};
  }
  function render(data,{cached=false}={}){
    if(!data)return;latestReportData=data;const en=isEnglish();
    if($('fortuneWheelName'))$('fortuneWheelName').textContent=data.wheelName||(en?'Wheel':'命轮');
    if($('fortuneWheelKeywords'))$('fortuneWheelKeywords').textContent=(data.wheelKeywords||[]).join(' · ');
    if($('fortuneLevel'))$('fortuneLevel').textContent=en?(data.sign||'Neutral'):`${data.sign||'平'}签`;
    if($('fortuneSignText'))$('fortuneSignText').textContent=data.signText||(en?'A quiet day to proceed carefully.':signTexts.平);
    if($('fortuneTarotName'))$('fortuneTarotName').textContent=`${en?'Tarot':'塔罗'} · ${data.tarotName||(en?'Wheel of Fortune':'命运之轮')}`;
    if($('fortuneKeyword'))$('fortuneKeyword').innerHTML=(data.keywords||[]).map(x=>`<span>${esc(x)}</span>`).join('');
    if($('fortuneLuckGrid'))$('fortuneLuckGrid').innerHTML=Object.entries(data.scores||{}).map(([name,value])=>{const stars=Math.max(1,Math.min(5,Math.round(value/20)));return `<div class="fortuneLuckItem"><header><span>${esc(name)}</span><b>+${Math.max(5,Math.round((value-45)/2))}%</b></header><div class="fortuneStars" aria-label="${stars} ${en?'stars':'星'}">${[1,2,3,4,5].map(i=>`<span class="${i<=stars?'isOn':''}">★</span>`).join('')}</div></div>`}).join('');
    const avg=Object.values(data.scores||{}).reduce((a,b)=>a+b,0)/Math.max(1,Object.keys(data.scores||{}).length);
    if($('fortuneStat'))$('fortuneStat').textContent=`${en?'Overall':'综合'} × ${(1+avg/500).toFixed(2)}`;
    if($('fortuneRecommend'))$('fortuneRecommend').textContent=`${data.usageText||''}${data.usageText?(en?'; ':'；'):''}${data.recommend||(en?'Proceed steadily with today’s goals':'适合稳步推进今日目标')}`;
    if($('fortuneChallenge'))$('fortuneChallenge').textContent=data.challenge||(en?'Complete one D-Zone challenge':'完成一次融灾挑战');
    if($('fortuneSync'))$('fortuneSync').textContent=en?(cached?'✓ Daily fortune cache · appearance rate included':'✓ Current-season appearance rate included'):(cached?'✓ 今日签缓存 · 出场率已纳入':'✓ 当期出场率已纳入签级');
    if(almanacToday)renderAlmanac(almanacToday,{cached});
  }

  function renderAlmanac(almanac,{cached=false}={}){
    if(!almanac||almanac.date!==dateKey())return;almanacToday=almanac;
    if(isEnglish()){
      if($('fortuneSync'))$('fortuneSync').textContent=`✓ Daily almanac ${cached?'cache':'synced'} · ${almanac.date}`;
      return;
    }
    const yi=(almanac.yi||[]).filter(Boolean),ji=(almanac.ji||[]).filter(Boolean),offset=hash(dateKey());
    const picks=(rows,key,count=2)=>rows.length?Array.from({length:Math.min(count,rows.length)},(_,i)=>rows[(offset+(key==='ji'?7:0)+i*5)%rows.length]).filter((x,i,a)=>a.indexOf(x)===i):[];
    const pickYi=picks(yi,'yi'),pickJi=picks(ji,'ji');
    const yiText=pickYi.length?pickYi.map(x=>`「${x}」${translateAlmanac(x)}`).join('；'):'稳步完成日常任务';
    const jiText=pickJi.length?pickJi.map(x=>`「${x}」`).join('、'):'高消耗尝试';
    if($('fortuneSync'))$('fortuneSync').textContent=`✓ 每日黄历${cached?'缓存':'已同步'} · ${almanac.lunarDate||almanac.date}${almanac.ganZhi?' · '+almanac.ganZhi:''}`;
  }

  async function loadAlmanac(){
    const key='morimens.daily-almanac.v1';try{const cached=JSON.parse(localStorage.getItem(key)||'null');if(cached?.date===dateKey())renderAlmanac(cached,{cached:true})}catch{}
    try{const response=await fetch(`data/morimens/almanac/today.json?v=${dateKey()}`,{cache:'no-cache'});if(!response.ok)return;const data=await response.json();if(data?.date!==dateKey())return;renderAlmanac(data);try{localStorage.setItem(key,JSON.stringify(data))}catch{}}catch{}
  }
  async function downloadFortuneReport(button){
    if(document.fonts?.ready)await document.fonts.ready;
    const data=latestReportData;if(!data)throw new Error(isEnglish()?'Generate the Daily Fortune first':'请先生成今日签');
    const en=isEnglish(),width=760,pad=34,logicalHeight=2000,scaleFactor=2,canvas=document.createElement('canvas');canvas.width=width*scaleFactor;canvas.height=logicalHeight*scaleFactor;const ctx=canvas.getContext('2d');if(!ctx)throw new Error(en?'This browser does not support image export':'浏览器不支持图片导出');ctx.setTransform(scaleFactor,0,0,scaleFactor,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.textBaseline='alphabetic';if('fontStretch' in ctx)ctx.fontStretch='normal';
    const paper={x:18,y:18,w:width-36};ctx.fillStyle='#273743';ctx.fillRect(0,0,width,logicalHeight);ctx.fillStyle='#f0efe8';ctx.fillRect(paper.x,paper.y,paper.w,logicalHeight-36);ctx.strokeStyle='#a4a69f';ctx.lineWidth=2;ctx.strokeRect(paper.x,paper.y,paper.w,logicalHeight-36);ctx.strokeStyle='rgba(65,70,67,.35)';ctx.lineWidth=1;ctx.strokeRect(paper.x+11,paper.y+11,paper.w-22,logicalHeight-58);
    const wrap=(text,max,fn)=>{let line='';for(const ch of String(text||'—')){if(ctx.measureText(line+ch).width>max){fn(line);line=''}line+=ch}if(line)fn(line)};
    ctx.textAlign='center';ctx.fillStyle='#333b3e';ctx.font='bold 27px Arial,"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';ctx.fillText(en?'Daily Fortune Report':'今日运势报告',width/2,78);ctx.fillStyle='#737a75';ctx.font='12px system-ui,sans-serif';ctx.fillText('DAILY FATE ARCHIVE  ·  '+(data.date||dateKey()),width/2,103);ctx.strokeStyle='rgba(65,70,67,.35)';ctx.beginPath();ctx.moveTo(80,125);ctx.lineTo(width-80,125);ctx.stroke();
    const draw=async(id,x,y,w,h)=>{const img=$(id);if(!img||img.hidden||!img.src)return;try{const loaded=new Image();loaded.crossOrigin='anonymous';loaded.src=img.currentSrc||img.src;await loaded.decode();const scale=Math.min(w/loaded.naturalWidth,h/loaded.naturalHeight),dw=loaded.naturalWidth*scale,dh=loaded.naturalHeight*scale;ctx.drawImage(loaded,x+(w-dw)/2,y+(h-dh)/2,dw,dh)}catch{}};
    await draw('fortunePortrait',90,145,250,300);await draw('fortuneWheelPortrait',420,160,150,265);
    ctx.fillStyle='#343a3b';ctx.font='bold 20px Arial,"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';ctx.fillText($('fortuneName')?.textContent||(en?'Today’s Awakener':'今日唤醒体'),215,472);ctx.font='bold 17px Arial,"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';ctx.fillText($('fortuneWheelName')?.textContent||(en?'Today’s Wheel':'今日命轮'),495,472);ctx.fillStyle='#666c68';ctx.font='13px system-ui,sans-serif';ctx.fillText($('fortuneRealmName')?.textContent||'',215,495);ctx.fillText($('fortuneWheelKeywords')?.textContent||'',495,495);
    let y=530;const block=(title,text)=>{ctx.textAlign='left';ctx.fillStyle='#41433f';ctx.font='bold 15px Arial,"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';ctx.fillText(title,pad+18,y);y+=26;ctx.fillStyle='#555852';ctx.font='15px Arial,"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';wrap(text,width-pad*2-36, line=>{ctx.fillText(line,pad+18,y);y+=25});y+=13;ctx.strokeStyle='rgba(70,72,69,.22)';ctx.beginPath();ctx.moveTo(pad+18,y-7);ctx.lineTo(width-pad-18,y-7);ctx.stroke()};
    block(en?'Daily Omen':'今日签文',(($('fortuneLevel')?.textContent||(en?'Daily Fortune':'今日签'))+' · '+($('fortuneSignText')?.textContent||'—')));block(en?'Tarot':'塔罗', $('fortuneTarotName')?.textContent||'—');block(en?'Today’s Keywords':'今日关键词',$('fortuneKeyword')?.innerText||'—');block(en?'Today’s Lucky Multiplier':'今日幸运乘区',($('fortuneStat')?.textContent||'—')+'  '+([...document.querySelectorAll('#fortuneLuckGrid .fortuneLuckItem')].map(x=>x.innerText.replace(/\n/g,en?': ':'：')).join('  ·  ')||'—'));block(en?'Today’s Recommendation':'今日推荐',$('fortuneRecommend')?.textContent||'—');block(en?'Today’s Challenge':'今日挑战',$('fortuneChallenge')?.textContent||'—');block(en?'Character Quote':'角色语录',$('fortuneQuote')?.innerText||'—');
    const footerY=Math.min(y+22,logicalHeight-92);ctx.textAlign='right';ctx.fillStyle='#777b76';ctx.font='11px system-ui,sans-serif';ctx.fillText('https://qingdengbuyi.top/morimens-tools.html#dtide',width-pad-18,footerY);ctx.fillStyle='#4b514d';ctx.font='bold 13px system-ui,sans-serif';ctx.fillText('copyright@青灯不弈',width-pad-18,footerY+21);
    const finalHeight=Math.min(logicalHeight,Math.max(footerY+45,y+55));const output=document.createElement('canvas');output.width=width*scaleFactor;output.height=finalHeight*scaleFactor;const outputCtx=output.getContext('2d');if(!outputCtx)throw new Error(en?'This browser does not support image export':'浏览器不支持图片导出');outputCtx.imageSmoothingEnabled=true;outputCtx.imageSmoothingQuality='high';outputCtx.drawImage(canvas,0,0,output.width,output.height,0,0,output.width,output.height);const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));if(!blob)throw new Error(en?'Image generation failed':'图片生成失败');const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=(en?'daily-fortune-':'今日运势-')+(data.date||dateKey())+'.png';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  const downloadButton=$('downloadFortuneReportBtn');if(downloadButton){downloadButton.addEventListener('click',async()=>{downloadButton.disabled=true;downloadButton.textContent=isEnglish()?'Generating…':'正在生成…';try{await downloadFortuneReport(downloadButton)}catch(error){console.error('Daily Fortune export failed',error);alert(error.message)}finally{downloadButton.disabled=false;downloadButton.textContent=isEnglish()?'Download Fortune':'下载今日签'}})}
  try{const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');if(cached?.date===dateKey())render(cached,{cached:true})}catch{}
  window.addEventListener('morimens-fortune-render',event=>{latestDetail=event.detail||{};const data=build(latestDetail);render(data);try{localStorage.setItem(cacheKey,JSON.stringify(data))}catch{}});
  window.addEventListener('morimens-language-change',()=>{
    if(!latestDetail)return;
    const data=build(latestDetail);render(data);try{localStorage.setItem(cacheKey,JSON.stringify(data))}catch{}
  });
  /* 访客盐只用本机指纹：原来要先等 api64.ipify.org（海外域名，国内常卡到 2.5s 超时）才能渲染今日签 */
  visitorSalt='local-'+hash((navigator.userAgent||'')+'|'+(navigator.language||'')+'|'+screen.width+'x'+screen.height);
  if(latestDetail){const data=build(latestDetail);render(data);try{localStorage.setItem(cacheKey,JSON.stringify(data))}catch{}}
  loadAlmanac();
})();
