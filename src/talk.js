// Tap-to-talk: who says what. People speak in short lines that fit the hour; things get a small note (注).
// Every entry is [中文, English]. The hour index runs 0 寅 … 11 丑.

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// people, by hour; each hour has lines for adults, kids and elders
const PEOPLE = [
  { a: [['扫扫门口，旧年扫走', 'Sweeping the old year out'], ['水要烧滚，今日忙', 'Kettle on, big day today']], k: [['好冷……还想睡', 'So cold… back to bed?']], e: [['灶火旺，来年旺', 'A strong fire, a strong year']] },
  { a: [['春联贴歪没？', 'Is it straight?'], ['福字要倒贴，福到了！', '福 upside down: luck has arrived!']], k: [['我来扶梯子！', "I'll hold the ladder!"]], e: [['浆糊要抹匀', 'Spread the paste evenly']] },
  { a: [['老板，算便宜点啦', 'Boss, a better price?'], ['这对年桔，果多叶绿', 'This pair: lots of fruit, green leaves']], k: [['阿妈，我要风车！', 'Ma, I want a pinwheel!']], e: [['桔，就是吉', '桔 sounds like 吉: luck']] },
  { a: [['抬稳啊，别碰掉果', "Careful, don't drop the fruit"], ['水仙要挑花苞多的', 'Pick the narcissus with most buds']], k: [['我要那个红灯笼', 'I want that red lantern']], e: [['花开富贵，买一盆', 'Flowers for wealth: take a pot']] },
  { a: [['拜老爷要诚心', 'Bow with a sincere heart'], ['三牲摆正了', 'The offerings look right']], k: [['什么时候能吃供品？', 'When can we eat the offerings?']], e: [['保佑全家平安', 'Keep the family safe']] },
  { a: [['锣鼓一响，年就来了', 'Drums roll, the new year is here'], ['龙尾甩过来了！', "Here comes the dragon's tail!"]], k: [['狮子！狮子来啦！', 'The lion! The lion!']], e: [['狮头点头，好运到门口', 'The lion nods, luck comes calling']] },
  { a: [['洗个橘子水，去旧迎新', 'A mandarin bath: out with the old'], ['新衣服好看吗？', 'How do the new clothes look?']], k: [['新衣服！转个圈～', 'New clothes! Twirl~']], e: [['红衣服，红红火火', 'Red clothes, a red-hot year']] },
  { a: [['卤鹅香不香？', 'Smell that braised goose?'], ['回家吃饭咯', 'Home for dinner']], k: [['我先偷吃一个鱼丸', 'Just one fish ball…']], e: [['火候要够', 'Low and slow']] },
  { a: [['这碗鱼丸，年年有余', 'Fish balls: plenty every year'], ['一家人，一个都不能少', 'Everyone home, no one missing']], k: [['恭喜发财，红包拿来！', 'Happy New Year, red envelope please!']], e: [['红包拿好，快高长大', 'Here: grow tall and strong']] },
  { a: [['走，去湖边看莲花灯', "Let's see the lotus lamps"], ['鲤鱼灯真大！', 'What a carp lantern!']], k: [['我的灯笼最亮！', 'My lantern is the brightest!']], e: [['走慢点，别跑丢', "Slow down, don't get lost"]] },
  { a: [['新年快乐！', 'Happy New Year!'], ['新正如意，新年发财！', 'All the best for the new year!']], k: [['捂住耳朵！', 'Cover your ears!']], e: [['又是一年咯', 'Another year gone round']] },
  { a: [['守岁守到天亮', 'Keeping watch till dawn'], ['满地红纸，明天再扫', 'Red paper everywhere: sweep tomorrow']], k: [['好困……再撑一下', 'So sleepy… just a bit longer']], e: [['天亮去拜年', 'Visiting family at first light']] },
];
const ANY = [['食未？', 'Eaten yet?'], ['胶己人，莫客气', "We're family, help yourself"], ['新正如意！', 'All the best!']];

export function personLine(idx, kind) {
  const h = PEOPLE[idx] || PEOPLE[2];
  const own = h[kind === 'kid' ? 'k' : kind === 'elder' ? 'e' : 'a'];
  return Math.random() < 0.15 ? pick(ANY) : pick(own);
}

// Grandma, when you tap her
const GMA = [
  ['门口扫干净，好迎新年', 'Sweep the door clean for the new year'], ['今日要忙一整天咯', 'A busy day ahead'],
  ['春联要贴得正正的', 'Couplets must hang straight'], ['年桔要挑果多的', 'Pick the tree with the most fruit'],
  ['拜完老爷，心里踏实', 'Offerings made, my heart is at ease'], ['狮子来咯，快看！', 'Here comes the lion, look!'],
  ['穿新衫，换新运', 'New clothes, new luck'], ['卤鹅要卤够火候', 'The goose needs its time in the pot'],
  ['阿嬷的红包，人人有份', 'A red envelope for everyone'], ['湖边的灯真好看', 'The lamps on the lake are lovely'],
  ['又长一岁咯', 'One year older!'], ['阿嬷守岁，你们去睡', "I'll keep watch, you go to bed"],
];
export const gmaLine = (idx) => GMA[idx] || GMA[2];

// ambient chatter: tiny lines that pop up on their own, by hour
const AMB = [
  [['早～', 'Morning~'], ['扫地咯', 'Sweeping'], ['好冷', 'Brr']],
  [['贴正点', 'Bit to the left'], ['福到了', 'Luck is here'], ['新年好', 'Happy New Year']],
  [['好热闹！', 'So lively!'], ['看看花', 'Flowers!'], ['买桔咯', 'Mandarins!']],
  [['让一让', 'Coming through'], ['好重', 'Heavy!'], ['大吉大利', 'Great luck!']],
  [['拜拜', 'Bowing'], ['好香', 'Smells good'], ['平安', 'Peace']],
  [['咚咚锵！', 'Dong dong qiang!'], ['狮子！', 'The lion!'], ['好威风', 'So mighty']],
  [['新衫！', 'New clothes!'], ['洗橘子水', 'Mandarin bath'], ['好看吗', 'Look good?']],
  [['回家咯', 'Home time'], ['好香啊', 'Smells great'], ['饿了', 'Hungry']],
  [['干杯！', 'Cheers!'], ['红包！', 'Red envelope!'], ['年年有余', 'Plenty every year']],
  [['好靓的灯', 'Pretty lights'], ['鲤鱼灯！', 'Carp lantern!'], ['慢慢行', 'Take it slow']],
  [['新年快乐！', 'Happy New Year!'], ['恭喜发财', 'Prosperity!'], ['捂耳朵', 'Ears!']],
  [['好困', 'Sleepy'], ['守岁', 'Keeping watch'], ['嘘～', 'Shh~']],
];
export const ambLine = (idx) => pick(AMB[idx] || AMB[2]);
const CALL = {
  mandarin: ['年桔咯', 'Mandarins!'], peach: ['桃花开咯', 'Peach blossom!'], lantern: ['红灯笼', 'Red lanterns!'], kueh: ['热粿热粿', 'Hot rice cakes!'],
  narc: ['水仙花', 'Narcissus!'], couplet: ['春联福字', 'Couplets!'], candy: ['甜糖果', 'Sweets!'], firecracker: ['炮仗', 'Firecrackers!'],
  pinwheel: ['风车转转', 'Pinwheels!'], mum: ['菊花', 'Mums!'], fruit: ['潮州柑', 'Mandarins!'],
};
export const callLine = (kind) => CALL[kind] || ['来看看', 'Take a look'];

// vendors, by what they sell
const VEND = {
  mandarin: [['年桔咯，大吉大利！', 'Mandarins! Great luck!'], ['一对一对，成双成对', 'Sold in pairs, for a pair of luck']],
  peach: [['桃花一开，好运就来', 'Peach blossom brings good luck']], lantern: [['花灯挂起来，日子红起来', 'Hang a lantern, light up the year']],
  kueh: [['红桃粿，刚出锅！', 'Rice cakes, fresh from the steamer!']], narc: [['水仙开，富贵来', 'Narcissus blooms, fortune comes']],
  couplet: [['春联福字，现写现卖', 'Couplets, written while you wait']], candy: [['糖甜甜，日子甜甜', 'Sweet candy, a sweet year']],
  firecracker: [['小孩子别乱点哦', 'Kids, hands off the fuses!']], pinwheel: [['风车一转，好运就转', 'Spin the pinwheel, turn your luck']],
  mum: [['菊花黄，福寿长', 'Golden mums for a long life']], fruit: [['潮州柑，又甜又大吉', 'Chaozhou mandarins: sweet and lucky']],
};
export function vendorLine(kind, open) {
  if (!open) return ['收摊了，明年请早', 'Closed. See you next year'];
  return pick(VEND[kind] || [['来看看啦', 'Come and have a look']]);
}

// notes for things
export const NOTES = {
  lion: [['石狮守门：雄狮踩绣球，雌狮护幼狮', 'Guardian lions: he holds a ball, she guards a cub']],
  hall: [['祠堂：年三十，全族来拜祖', "Ancestral hall: the whole clan bows here on New Year's Eve"]],
  hallOffer: [['供桌：三牲、发粿、潮州柑', 'Altar: meats, rising rice cakes, mandarins']],
  firecracker: [['长鞭炮：噼里啪啦，赶走年兽', 'Firecrackers: bang the old beast away']],
  banyan: [['老榕树：比镇上谁都老', "Old banyan: older than anyone in town"]],
  well: [['老井：初一不挑水，让井歇一天', 'Old well: on New Year’s Day it gets a rest too']],
  painter: [['年画，好年画！门神贴上保平安', 'New Year prints! Door gods keep you safe']],
  drum: [['大鼓：咚咚锵，咚咚锵', 'Big drum: dong dong qiang!']],
  dance: [['舞狮：狮头一点，好运到家', 'Lion dance: one nod, luck comes home'], ['金龙：龙头一抬，风调雨顺', 'Golden dragon: good weather all year']],
  carp: [['鲤鱼灯：年年有余', 'Carp lantern: plenty, year after year']],
  lotus: [['莲花灯：连年有福', 'Lotus lantern: blessings every year']],
  deer: [['鹿灯：鹿就是禄', 'Deer lantern: 鹿 sounds like 禄, prosperity']],
  peach: [['寿桃灯：长命百岁', 'Peach lantern: a long life']],
  tub: [['橘子水：洗去旧年晦气', 'Mandarin bath: wash the old year away']],
  table: [['围炉：一家人一个不能少', 'The reunion dinner: no one missing']],
  houseBare: [['还没贴春联', 'No couplets up yet']],
  houseNight: [['灯一直亮着，守岁', 'The lights stay on: keeping watch']],
};
export const note = (k) => pick(NOTES[k]);

// a house's couplets, read out: [上联, 下联, 横批]
export function coupletLine(cp, en) {
  return en ? `“${cp[0]} / ${cp[1]}” · ${cp[2]}` : `「${cp[0]}，${cp[1]}」横批：${cp[2]}`;
}

// ---- the bubbles: small HTML labels pinned to a point in the scene ----
export function createSays(root) {
  const list = [];
  function say(posFn, text, o = {}) {
    // one bubble per speaker
    if (o.key) list.filter((b) => b.key === o.key).forEach(kill);
    while (list.length > 5) kill(list.find((b) => b.amb) || list[0]);
    const el = document.createElement('div');
    el.className = 'say' + (o.note ? ' note' : '') + (o.amb ? ' amb' : '');
    if (o.who) { const b = document.createElement('b'); b.textContent = o.who; el.appendChild(b); }
    const s = document.createElement('span'); s.textContent = text; el.appendChild(s);
    root.appendChild(el);
    const b = { el, posFn, t: 0, dur: o.dur ?? Math.min(5, 2.2 + text.length * 0.09), key: o.key, amb: !!o.amb };
    list.push(b);
    requestAnimationFrame(() => el.classList.add('in'));
    return b;
  }
  function kill(b) {
    const i = list.indexOf(b); if (i < 0) return;
    list.splice(i, 1); b.el.classList.remove('in'); b.el.classList.add('out');
    setTimeout(() => b.el.remove(), 400);
  }
  function update(dt, camera, rect, hide) {
    for (const b of list.slice()) {
      b.t += dt;
      if (b.t > b.dur) { kill(b); continue; }
      const p = b.posFn().project(camera);
      const off = hide || p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1;
      b.el.style.visibility = off ? 'hidden' : '';
      b.el.style.left = `${(p.x * 0.5 + 0.5) * rect.width + rect.left}px`;
      b.el.style.top = `${(-p.y * 0.5 + 0.5) * rect.height + rect.top}px`;
    }
  }
  const clear = (ambOnly) => list.filter((b) => !ambOnly || b.amb).forEach(kill);
  const ambCount = () => list.filter((b) => b.amb).length;
  return { say, update, clear, ambCount };
}
