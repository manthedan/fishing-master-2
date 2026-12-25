/* cup.js: the rules of the Aloha Cup, with no drawing in them. Three days, five
   rivals, a shop that takes fish money, and a stamp card for the exercises. */
(FM => {
  'use strict';
  // waters: what swims past, and how often. find: the one thing that is not a fish.
  FM.DAYS = [
    { en: 'FRIDAY', jp: '金', date: "'98  7 31", kanji: '平成十年七月三十一日', boss: 'komusubi', waters: { mahi: .36, ono: .25, ahi: .2, ulua: .1, marlin: .09 } },
    { en: 'SATURDAY', jp: '土', date: "'98  8  1", kanji: '平成十年八月一日', boss: 'ozeki', find: 9.2, rain: 13.4, waters: { mahi: .26, ono: .2, ahi: .2, ulua: .12, mola: .1, marlin: .12 } },
    { en: 'SUNDAY', jp: '日', date: "'98  8  2", kanji: '平成十年八月二日', boss: 'yokozuna', waters: { mahi: .22, ono: .18, ahi: .22, ulua: .12, mola: .08, marlin: .18 } },
  ];
  FM.DAY_OFF = { en: 'DAY OFF', jp: '休', date: "'98  8  3", kanji: '平成十年八月三日', boss: 'yokozuna', find: 12, waters: { mahi: .26, ono: .2, ahi: .2, ulua: .12, mola: .08, marlin: .14 } };
  FM.HOUR = 12; // seconds of trolling to an hour of the day
  FM.PER_FISH = .75; // and what one fish takes out of it, with the photograph

  // Dollars, to the cent. A computer thinks that $49.99 and a cent is a little less than $50.
  const cents = FM.cents = v => Math.round(v * 100) / 100;

  // Totals after each day, at full speed. PAR is the Master's total that brings this out in them. The less he has, the less they hurry.
  FM.PAR = [13000, 28500, 46000];
  FM.RIVALS = [
    { name: 'AUNTIE MOMI', at: [13200, 29600, 47500], say: ['AUNTIE SHUTS SHOP AT NOON. SHE FISHES TILL ONE.', 'AUNTIE HAS NOT LOST SINCE 1971.', 'AUNTIE SAYS THE SHOP WAS BUSY.'] },
    { name: 'BOB FROM OHIO', at: [14800, 15600, 16300], say: ['BOB HAS NEVER BEEN IN A BOAT BEFORE.', 'BOB IS SUNBURNED ON ONE SIDE ONLY.', 'BOB IS EXTENDING HIS VACATION.'] },
    { name: 'PROFESSOR KUJIRAI', at: [9500, 21000, 32500], say: ['THE PROFESSOR HAS A FORMULA. THE FISH DO NOT.', 'THE PROFESSOR HAS A NEW FORMULA.', 'THE PROFESSOR BLAMES THE MOON.'] },
    { name: 'KENJI, AGE 9', at: [7600, 17000, 27500], say: ['KENJI USES A BAMBOO POLE. FROM THE PIER.', 'KENJI HAS SUMMER HOMEWORK. HE IS NOT DOING IT.', 'KENJI WROTE HIS HOMEWORK ABOUT THE MASTER.'] },
    { name: 'THE HONEYMOONERS', at: [0, 40, 40], say: ['THE HONEYMOONERS DO NOT KNOW THERE IS A CUP.', 'THE HONEYMOONERS CAUGHT ONE. BY ACCIDENT.', 'THE HONEYMOONERS ARE STILL WATCHING THE SUNSET.'] },
  ];
  FM.BANZUKE = ['横綱', '大関', '関脇', '小結', '前頭', '前頭'];      // the ranks on a sumo ranking sheet, from the top

  // Dollars a pound. Marlin swim home, so they pay in points alone.
  FM.MARKET = { mahi: .5, ono: .5, ahi: .35, ulua: .4 };

  FM.SHOP = [
    { id: 'ice', name: 'SHAVE ICE', price: 4, say: 'RAINBOW FLAVOR. TOMORROW YOU START EVERY FIGHT WITH MORE SPIRIT.', got: 'EAT SLOWLY. HE NEVER EATS SLOWLY.' },
    { id: 'finder', name: 'COLOR FISH FINDER', price: 40, say: 'IT KNOWS EVERYONE DOWN THERE BY NAME.', got: 'IT SAYS HELLO.' },
    { id: 'lure', name: 'ANGRY SQUID LURE', price: 50, say: 'BIG FISH TAKE IT PERSONALLY.', got: 'DO NOT LOOK IT IN THE EYE.' },
    { id: 'line', name: 'EXTRA STRONG LINE', price: 55, say: 'MY SISTER TOWED A TRUCK WITH THIS. NOT HER TRUCK.', got: 'YOU NEVER SAW MY SISTER.' },
    { id: 'geta', name: 'IRON GETA', price: 60, say: 'SANDALS FOR TRAINING THE LEGS. LEANING TIRES THE FISH FASTER.', got: 'DO NOT SWIM IN THEM.' },
    { id: 'reel', name: 'REEL OIL', price: 70, say: 'OLD FAMILY RECIPE. FAST REEL. ALSO GOOD ON NOODLES.', got: 'KEEP IT AWAY FROM THE NOODLES. I LIED.' },
    { id: 'gift', name: 'GIFT CHOCOLATES', price: 24, say: 'MACADAMIA. FOR THE PEOPLE AT YOUR OFFICE. YOU DO HAVE AN OFFICE?', got: 'THE JUDGES LIKE A MAN WHO BRINGS GIFTS.' },
    { id: 'shirt', name: 'ALOHA SHIRT', price: 19.98 },
  ];
  // He never buys it. He never quite puts it down either.
  FM.SHIRT = [
    ['HE LOOKS AT THE SHIRT FOR A LONG TIME. HE PUTS IT BACK.', 'HE TOUCHES ONE SLEEVE. HE PUTS IT BACK.', 'AUNTIE SAYS IT IS HIS COLOR. HE PUTS IT BACK. SLOWLY.'],
    ['IT IS STILL HERE. SO IS HE. HE PUTS IT BACK.', 'AUNTIE TURNS AROUND SO HE CAN LOOK. HE PUTS IT BACK.', 'HE HAS FOLDED IT VERY NICELY. HE PUTS IT BACK.'],
  ];

  FM.Cup = class {
    constructor(saved) { Object.assign(this, { day: 0, days: [], money: 0, items: [], stamps: [], evening: false, tries: 0, machine: false, won: false }, saved && JSON.parse(JSON.stringify(saved))); }
    get today() { return FM.DAYS[this.day]; }
    get last() { return this.day === FM.DAYS.length - 1; }
    get total() { return this.days.reduce((a, b) => a + b, 0) + this.extras().reduce((a, b) => a + b[1], 0); }
    has(id) { return this.items.includes(id); }
    gear() { return { wear: this.has('line') ? .7 : 1, reel: this.has('reel') ? 1.18 : 1, lean: this.has('geta') ? 1.35 : 1, spirit: this.has('ice') ? 60 : this.stamps[this.day] >= 7 ? 40 : 25 }; } // a stamp for the exercises helps a little

    // Added on the last evening only.
    extras() {
      if (!this.last || this.days.length < FM.DAYS.length) return [];
      return [this.stamps.filter(n => n >= 7).length === FM.DAYS.length && ['PERFECT ATTENDANCE', 1000], this.has('gift') && ['GIFT FOR THE OFFICE', 1000]].filter(Boolean);
    }
    endDay(points, money) { this.days[this.day] = points; this.money = cents(this.money + money); this.evening = true; this.items = this.items.filter(id => id !== 'ice'); } // it has melted
    buy(item) {
      if (item.id === 'shirt') return 'shirt';
      if (this.has(item.id)) return 'have';
      if (this.money < item.price) return 'poor';
      this.money = cents(this.money - item.price); this.items.push(item.id); return 'got';
    }
    nextDay() { this.day++; this.evening = false; }
    again() { this.days.length = this.stamps.length = this.day; this.evening = false; this.tries++; } // Auntie winds the clock back, to before the exercises

    // Each day's catch is added at that day's speed, so nobody ever loses points. If Sunday has to be fished again, they take it easier each time.
    table() {
      let sum = 0; const speed = FM.PAR.slice(0, this.day + 1).map((par, d) => (.2 + .8 * Math.min(1, (sum += this.days[d] || 0) / par)) * (d === 2 ? .7 ** this.tries : 1));
      const rows = FM.RIVALS.map(r => ({ name: r.name, points: Math.round(speed.reduce((a, k, d) => a + k * (r.at[d] - (r.at[d - 1] || 0)), 0) / 10) * 10, say: r.say[this.day] }));
      rows.push({ name: 'THE MASTER', points: this.total, me: true });
      return rows.sort((a, b) => b.points - a.points || !!b.me - !!a.me).map((r, i) => ({ ...r, rank: FM.BANZUKE[i] }));
    }
    get champion() { return this.table()[0].me === true; }
  };

  // ---------- Morning exercises: the radio calls a move, he does it on the beat ----------
  FM.Exercises = class {
    constructor(rand = Math.random) {
      Object.assign(this, { t: 0, k: 0, iv: 1.15, lead: 2.42, slop: .27, hits: 0, was: null, moves: [], marks: [], events: [], done: false, bars: 0 });
      const all = ['up', 'down', 'left', 'right'];
      while (this.moves.length < 10) { const m = all[rand() * 4 | 0]; if (m !== this.moves[this.moves.length - 1]) this.moves.push(m); }
    }
    when(k) { return this.lead + this.iv * k; }
    step(dt, input) {
      if (this.done) return;
      this.t += dt;
      while (this.bars < this.moves.length + 2 && this.t >= this.when(this.bars - 2)) this.events.push({ type: 'bar', n: this.bars++ }); // two bars of piano, then a bar to a move
      const dir = input.x < 0 ? 'left' : input.x > 0 ? 'right' : input.y < 0 ? 'up' : input.y > 0 ? 'down' : null, press = dir && dir !== this.was, off = this.t - this.when(this.k);
      this.was = dir;
      if (press && Math.abs(off) <= this.slop) this.next(dir === this.moves[this.k]); else if (off > this.slop) this.next(false);
    }
    next(hit) {
      this.marks.push(hit); if (hit) this.hits++;
      this.events.push({ type: 'move', dir: this.moves[this.k], hit });
      if (++this.k === this.moves.length) { this.done = true; this.events.push({ type: 'over' }); }
    }
  };
})(globalThis.FM ??= {});
