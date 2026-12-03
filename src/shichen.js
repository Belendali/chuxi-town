// The twelve shichen of New Year's Eve, in the order the day unfolds (寅 → 丑).
// Each one has its caption, a few spots to fly the camera to, and a setup that tells the townsfolk what to do.
import { V } from './town.js';

const P = (x, z) => V(x, 0, z);

export const SHICHEN = [
  {
    zhi: '寅', py: 'Yin', titleEn: "Stoves Before Dawn", descEn: "Still dark. Grandma is already up, lighting the stove and boiling water. Down the lane, someone sweeps the doorstep clean for the new year.", spotsEn: ["Sweepers", "Kitchen smoke"], start: 3, range: '03:00–05:00', title: '灶火先醒', en: 'Before dawn, the stoves wake first',
    desc: '天还没亮，阿嬷已经起身生火烧水。巷口有人拿着扫帚，把门前扫干净迎新年。',
    spots: [['扫街的人', 0, -5, 1.8], ['灶间炊烟', -22, -14, 1.6]],
    setup(api, inst) {
      api.adults(3).forEach((a) => { a.wander(api.AREAS.fronts, inst); api.broom(a); a.anim = 'sweep'; });
      const e = api.adults(1)[0]; e.goTo(P(-1.2, -3.6), api.town.hall.door, inst, (x) => (x.anim = 'bow'));
    },
  },
  {
    zhi: '卯', py: 'Mao', titleEn: "Couplets & Lanterns", descEn: "Day breaks. Every family pastes fresh couplets beside the door and a \u798f above it, while vendors haul their goods onto the flower street.", spotsEn: ["Couplets", "Ancestral hall", "Stalls setting up"], start: 5, range: '05:00–07:00', title: '贴春联，挂灯笼', en: 'Couplets go up on every door',
    desc: '天色转亮，家家户户在门边贴上新春联、门上贴“福”，花街的摊主开始搬货摆摊。',
    spots: [['贴春联', 21, -6, 2.4], ['祠堂', 0, -6, 1.6], ['花街摆摊', 0, 14, 1.5]],
    setup(api, inst) {
      api.vendorsTo(5, inst);
      api.adults(7).forEach((a) => {
        const d = a.home.door;
        a.goTo(d.clone().add(V(0, 0, -0.6)), d.clone().add(V(0, 0, -4)), true, (x) => (x.anim = 'paste'));
      });
      api.kids(3).forEach((a) => a.wander(api.AREAS.plaza, inst));
    },
  },
  {
    zhi: '辰', py: 'Chen', titleEn: "The Flower Street Opens", descEn: "Mandarin trees, narcissus, peach blossom and chrysanthemums line the street. Early shoppers stroll, picking out the finest pair of mandarin trees.", spotsEn: ["Flower street", "Peach blossom stall"], start: 7, range: '07:00–09:00', title: '花街开市', en: 'The flower street opens',
    desc: '年桔、水仙、桃花、菊花摆满整条街。早到的人慢慢逛，先挑最好看的那一对年桔。',
    spots: [['花街', -10, 13, 1.8], ['桃花摊', 20, 14, 2.4]],
    setup(api, inst) {
      api.vendorsTo(9, inst);
      api.adults(9).forEach((a) => api.shop(a, inst));
      api.adults(4).forEach((a) => a.wander(api.AREAS.street, inst));
      api.adults(2).forEach((a) => a.wander(api.AREAS.fronts, inst));
      api.kids(4).forEach((a) => a.wander(api.AREAS.plaza, inst));
    },
  },
  {
    zhi: '巳', py: 'Si', titleEn: "Mandarin Trees & Flowers", descEn: "The market at its busiest. A pair of mandarin trees is carried home for the doorstep: \u6854 (mandarin) sounds like \u5409, good fortune.", spotsEn: ["The crowd", "Trees by the door"], start: 9, range: '09:00–11:00', title: '买年桔，买花', en: 'Carrying mandarin trees home',
    desc: '花街最热闹的时候。一对年桔抬回家摆在门口，“桔”就是“吉”，大吉大利。',
    spots: [['花街人潮', 0, 13, 1.7], ['门口的年桔', -33, -7, 2.4]],
    setup(api, inst) {
      api.vendorsTo(9, inst);
      api.adults(9).forEach((a) => api.carryTree(a, inst));
      api.adults(9).forEach((a) => api.shop(a, inst));
      api.adults(4).forEach((a) => a.wander(api.AREAS.street, inst));
      api.kids(4).forEach((a) => a.wander(api.AREAS.street, inst));
    },
  },
  {
    zhi: '午', py: 'Wu', titleEn: "Offerings to the Ancestors", descEn: "An altar goes up before the ancestral hall: fruit, red candles, incense. The family bows in turn, then the firecrackers go off.", spotsEn: ["Altar", "Firecrackers"], start: 11, range: '11:00–13:00', title: '拜老爷，敬祖先', en: 'Offerings at the ancestral hall',
    desc: '祠堂前摆上供桌，果品、红烛、清香一炷。一家人依次上香，鞭炮一响，香烟袅袅。',
    spots: [['供桌', 0, -2, 2.6], ['鞭炮', 8, -2, 2.4]],
    setup(api, inst) {
      const c = api.town.hall.offeringPos;
      api.vendorsTo(4, inst);
      const elder = api.adults(1)[0];
      elder.goTo(c.clone().add(V(-0.9, 0, 1.85)), c, inst, (x) => (x.anim = 'bow'));
      api.arc(c, 3.2, 6.5, -1.15, 1.15, 15).forEach((p) => api.adults(1).forEach((a) => a.goTo(p, c, inst, (x) => Math.random() < 0.4 && (x.anim = 'bow'))));
      api.arc(c, 6.5, 8.5, -0.9, 0.9, 4).forEach((p) => api.kids(1).forEach((a) => a.goTo(p, c, inst)));
    },
  },
  {
    zhi: '未', py: 'Wei', titleEn: "Lion & Dragon Dance", descEn: "The drums roll and the lion and golden dragon set off from the hall for a lap of the flower street, kids racing after the lion.", spotsEn: ["Lion", "Drums", "Dragon"], start: 13, range: '13:00–15:00', title: '舞狮舞龙', en: 'Lion and dragon dance',
    desc: '锣鼓一起，醒狮和金龙从祠堂前出发，绕着花街游一圈。孩子们追在狮子后面跑。',
    spots: [['醒狮', 0, 6, 1.8], ['锣鼓', -8.5, 4.5, 2.6], ['金龙', 0, 13, 1.6]],
    setup(api, inst) {
      const { parade } = api;
      const n = 30;
      for (let i = 0; i < n; i++) {
        const a0 = parade.lapStart + 6, a1 = parade.lapEnd - 6; // along the lap, not by the hall steps
        const { p, tan } = parade.at(a0 + (i / n) * (a1 - a0));
        const side = i % 2 ? 1 : -1, off = 2.3 + Math.random() * 0.9;
        const q = V(p.x + tan.z * side * off, 0, p.z - tan.x * side * off);
        const a = api.take(1, (x) => !x.vendor)[0];
        if (!a) break;
        a.goTo(q, p, inst, (x) => Math.random() < 0.35 && (x.anim = 'cheer'));
      }
      // kids wait on the square for the lion to come out, chase it round the lap, and stop when it goes back in
      const WAIT = [[-6.5, 1.8], [-5.5, 0.8], [5.5, 1.8], [6.5, 0.8], [-7.5, 2.6]];
      api.kids(5).forEach((a, i) => {
        a.reset(); a.g.visible = true;
        const wait = P(...WAIT[i]);
        if (inst) a.g.position.copy(wait);
        a.chase = () => {
          const ls = parade.s + 6;
          if (ls < parade.lapStart + 2 || ls > parade.lapEnd - 3) return wait.clone();
          const L = parade.lionPos, r = parade.lion.g.rotation.y;
          return V(L.x - Math.sin(r) * (2.5 + i * 0.8) + (i - 2) * 0.5, 0, L.z - Math.cos(r) * (2.5 + i * 0.8));
        };
      });
    },
  },
  {
    zhi: '申', py: 'Shen', titleEn: "Mandarin Bath, New Clothes", descEn: "A big wooden tub of mandarin leaves and fruit, to wash off the old year. Then everyone changes into new clothes and the street turns red.", spotsEn: ["Mandarin bath", "New clothes"], start: 15, range: '15:00–17:00', title: '洗橘子水，换新衣', en: 'A mandarin bath and new clothes',
    desc: '大木盆里泡上柑橘叶和橘子，洗一洗橘子水，去旧迎新。洗完换上一身新衣裳，满街都红了起来。',
    spots: [['橘子水', 17.2, -6, 2.8], ['新衣裳', 0, 3, 1.8]],
    setup(api, inst) {
      const c = api.town.tub.pos;
      api.arc(c, 1.5, 1.8, Math.PI * 0.2, Math.PI * 1.6, 3).forEach((p) => api.kids(1).forEach((a) => a.goTo(p, c, inst, (x) => (x.anim = 'cheer'))));
      api.arc(c, 2.6, 3.0, -0.6, 0.6, 2).forEach((p) => api.adults(1).forEach((a) => a.goTo(p, c, inst)));
      api.vendorsTo(4, inst);
      api.adults(10).forEach((a) => a.wander(api.AREAS.plaza, inst));
      api.adults(6).forEach((a) => a.wander(api.AREAS.street, inst));
      api.kids(3).forEach((a) => a.wander(api.AREAS.plaza, inst));
    },
  },
  {
    zhi: '酉', py: 'You', titleEn: "Home to Cook", descEn: "The street empties, smoke rises from every kitchen and the lanterns light up one by one. Braised goose, rice cakes and fish balls are on the go.", spotsEn: ["Kitchen smoke", "Heading home"], start: 17, range: '17:00–19:00', title: '回家做饭', en: 'Everyone heads home to cook',
    desc: '街上渐渐空了，家家灶间冒起炊烟，灯笼一盏盏亮起来。厨房里卤鹅、粿、鱼丸都在准备。',
    spots: [['炊烟', -10, -22, 1.4], ['回家的人', 0, 4, 1.7]],
    setup(api, inst) {
      if (inst) api.adults(9).forEach((a) => { a.wander(Math.random() < 0.5 ? api.AREAS.plaza : api.AREAS.street, true); a.goHome(false); });
    },
  },
  {
    zhi: '戌', py: 'Xu', titleEn: "The Reunion Dinner", descEn: "Round tables come out into courtyards and doorways and families gather round the hot pot. Elders hand out red envelopes; the whole lane steams.", spotsEn: ["Courtyard dinner", "Doorstep dinner", "Back-lane table"], start: 19, range: '19:00–21:00', title: '围炉吃年夜饭', en: 'The reunion dinner',
    desc: '家家户户在小院里、门口摆开圆桌，围着火锅坐下。长辈给孩子派压岁钱，整条巷子热气腾腾。',
    spots: [['围炉', -22, -9, 3.0], ['门口围炉', 24, -8, 2.6], ['后巷的饭桌', -16, -21, 2.6]],
    setup(api, inst) {
      const cy = api.town.courtyard;
      const fam = api.take(8, (a) => a.home === api.town.L1);
      fam.filter((a) => !a.kid).forEach((a, i) => {
        if (!a.g.visible) { a.g.visible = true; a.g.position.copy(a.home.door); }
        a.goTo(cy.seats[i * 1 + (i > 2 ? 2 : 0)], cy.center, inst, (x) => { x.sit(true, cy.center); x.anim = 'eat'; });
      });
      fam.filter((a) => a.kid).forEach((a) => {
        if (!a.g.visible) { a.g.visible = true; a.g.position.copy(a.home.door); }
        a.wander(api.AREAS.courtyard, inst); api.redEnvelope(a);
      });
      // every other family eats at its door too; walk round to the stool, then sit
      for (const d of api.town.dinners) {
        api.take(6, (a) => a.home === d.home).forEach((a, i) => {
          const seat = d.seats[i], out = seat.clone().sub(d.center).multiplyScalar(1.7).add(d.center);
          const sit = (x) => { x.sit(true, d.center); x.anim = 'eat'; };
          if (inst) a.goTo(seat, d.center, true, sit);
          else a.goTo(out, d.center, false, (x) => x.goTo(seat, d.center, false, sit));
        });
      }
    },
  },
  {
    zhi: '亥', py: 'Hai', titleEn: "Night on the Flower Street", descEn: "A walk after dinner. Lanterns hang all along the street, a giant carp lantern is paraded through it, lotus lamps float on the lake and kids run about with little lanterns.", spotsEn: ["Carp lantern", "Night market", "Kids with lanterns"], start: 21, range: '21:00–23:00', title: '夜逛花街', en: 'A night stroll on the flower street',
    desc: '吃饱了出门走走。花街挂满彩灯，一条大鲤鱼灯被人举着游街，湖面漂起莲花灯，孩子们提着小灯笼跑来跑去。',
    spots: [['鱼灯', 0, 13.6, 2.0], ['夜花街', 0, 13, 1.5], ['提灯的孩子', 0, 3, 2.0]],
    setup(api, inst) {
      api.vendorsTo(5, inst);
      api.adults(8).forEach((a) => api.shop(a, inst));
      api.adults(6).forEach((a) => a.wander(api.AREAS.street, inst));
      api.kids(6).forEach((a) => { a.wander(api.AREAS.plaza, inst); api.lantern(a); });
    },
  },
  {
    zhi: '子', py: 'Zi', titleEn: "Firecrackers at Midnight", descEn: "At midnight the long string of firecrackers bursts before the hall and fireworks light up the town one after another. The new year is here.", spotsEn: ["Firecrackers", "Fireworks"], start: 23, range: '23:00–01:00', title: '鞭炮齐鸣，迎新年', en: 'Firecrackers at midnight',
    desc: '子时一到，祠堂前的长鞭炮炸响，烟花一朵接一朵照亮整个小镇。新的一年来了。',
    spots: [['鞭炮', 8, -2, 2.4], ['烟花', 0, -20, 0.9]],
    setup(api, inst) {
      const c = V(8, 0, -1.5);
      const crowd = api.take(30, (a) => !a.vendor);
      const pts = api.arc(c, 4.5, 10, -1.5, 1.3, crowd.length);
      crowd.forEach((a, i) => a.goTo(pts[i], c, inst, (x) => (x.kid || Math.random() < 0.3) && (x.anim = 'cheer')));
    },
  },
  {
    zhi: '丑', py: 'Chou', titleEn: "Red Paper, Keeping Watch", descEn: "The crowd is gone and red firecracker paper carpets the square. Lights stay on in homes keeping watch, waiting for dawn to visit family.", spotsEn: ["Red paper", "Lights left on"], start: 1, range: '01:00–03:00', title: '满地红纸，守岁', en: 'Red paper everywhere, keeping watch',
    desc: '人散了，祠堂前铺满红色的鞭炮纸屑。守岁的人家灯还亮着，等着天亮去拜年。',
    spots: [['满地红纸', 7, -1, 2.6], ['守岁的灯', -22, -10, 2.4]],
    setup(api, inst) {
      api.adults(2).forEach((a) => a.wander(api.AREAS.plaza, inst));
    },
  },
];
