/* tales.js: every word of Disc 2, apart from the words of the song, which are with the
   rules in deep.js. Loaded before lines.js, which collects the letters for the fonts. */
(FM => {
  'use strict';

  // Painted on things.
  FM.BOARDS = {
    neon: ['ホ', 'テ', 'ル', '竜', '宮', '空', '室', '有'],
    party: [['歓迎', '名人様', '亀一匹'], ['歓迎', '本鮪親睦会', '大広間'], ['歓迎', '塩むすび部屋', '松の間'], ['本日', '満潮', '毎日']],
    signs: [
      ['はなれて見よう', 'TEN FEET, PLEASE', '#f7e34a', '#1b1210'], ['人釣り堀', 'MAN FISHING. LIMIT: ONE.', '#1d5fa8', '#ffffff'],
      ['ホテル竜宮この先', 'KEEP SINKING', '#14775a', '#ffffff'], ['料金所 真珠一粒', 'TOLL: ONE PEARL', '#c8281e', '#ffffff'],
    ],
  };

  // White on black, one before each part.
  FM.DEEP_TITLES = {
    change: { no: '月曜日', jp: '亀、喋る', en: ['MONDAY', 'THE TURTLE SPEAKS'] },
    hotel: { no: '海底', jp: 'お一人様、一泊', en: ['SEA BED', 'ONE GUEST, ONE NIGHT'] },
    tsuri: { no: '夕食前', jp: '釣られる、名人', en: ['BEFORE DINNER', 'THE MASTER, FISHED FOR'] },
    home: { no: '三百年後', jp: 'ただいま', en: ['300 YEARS LATER', 'HE IS HOME'] },
  };

  // What it says when he presses the reel instead of changing the disc. The third time, the turtle does it.
  FM.INSERT = Object.assign(['THE DISC IS UNDER THE PICTURE. PRESS IT', 'THIS IS STILL DISC 1.', 'THIS IS STILL DISC 1. THE TURTLE IS LOOKING AT IT.'], { shy: ['YOU HAVE NOT FINISHED DISC 1.', 'WE WILL NOT TELL ANYONE.'] });

  // Who he meets on the way down: Hawaiian name, English name, one thing worth knowing.
  FM.MEET = {
    lau: ['LAUʻĪPALA', 'YELLOW TANG', 'SHE DOES NOT DIM.'], manini: ['MANINI', 'CONVICT TANG', 'HE SERVED HIS TIME. HE KEPT THE SUIT.'],
    humu: ['HUMUHUMUNUKUNUKUĀPUAʻA', 'THE STATE FISH', 'THE NAME IS LONGER THAN THE FISH.'], kihikihi: ['KIHIKIHI', 'MOORISH IDOL', 'HE SIGNS AUTOGRAPHS ON TUESDAYS.'],
    uhu: ['UHU', 'PARROTFISH', 'EATS CORAL. MAKES BEACHES. DO NOT ASK HOW.'], hee: ['HEʻE', 'OCTOPUS', 'EIGHT ARMS. STILL NO CHAIR.'],
    manta: ['HĀHĀLUA', 'MANTA RAY', 'THEY CAME FOR THE LAMP.'], kohola: ['KOHOLĀ', 'HUMPBACK WHALE', 'IT IS AUGUST. NOBODY HAS TOLD HIM.'],
    uu: ['ʻŪʻŪ', 'SOLDIERFISH', 'HE WORKS NIGHTS.'], puhi: ['PUHI', 'MORAY EEL', 'HE RUNS THE TOLL BOOTH. HE ENJOYS IT.'], vend: ['JIDŌHANBAIKI', 'VENDING MACHINE', 'THERE IS ALWAYS ONE.'],
  };

  // Big captions and commentary, added to the ones from Disc 1 by lines.js.
  FM.DEEP_CALLS = {
    row: ['七つ全部!', 'ALL SEVEN!'], zap: ['ビリビリ!', 'THAT ONE WAS ELECTRIC'], lent: ['空気、貸します', 'THE TURTLE LENDS HIM AIR'], bonk: ['ゴン。', 'BONK.'], gates: ['全鳥居、通過!', 'THROUGH EVERY GATE'], arrive: ['到着', 'ARRIVED'],
    card: ['お辞儀対決', 'LOWER THAN HIS'], just: ['絶妙!', 'EXACTLY LOWER'], traded: ['名刺交換、成立!', 'CARDS EXCHANGED'], rude2: ['失礼', 'HE TAKES IT ANYWAY'],
    man: ['ヒト!!', 'MAN ON!'], snapped: ['プツン。', 'HE BROKE THE LINE. HE GOT A NEW ONE.'], pose: ['決まった!', 'WHAT A POSE'], again: ['また、それか', 'THAT ONE AGAIN'], stiff: ['棒立ち', 'HE FORGOT TO POSE'], dinner: ['夕食の時間', 'IT IS NEARLY SEVEN'],
    up: ['返した!', 'HE GOT A SHOULDER UP!'], caught: ['人、一丁!', 'ONE MAN, CAUGHT'], drawn: ['引き分け', 'A DRAW. DINNER IS READY.'],
  };
  FM.DEEP_ANALYSIS = {
    zone0: [['WE ARE FOLLOWING IN A GLASS-BOTTOM BOAT.', 'THESE FISH SHOULD BE ASLEEP. THEY STAYED UP.']],
    zone1: [['WE HAVE LOWERED THE MICROPHONE.', 'I CAN HEAR SINGING. IT IS SLIGHTLY FLAT.']],
    zone2: [['TWENTY-SEVEN GATES. NOBODY KNOWS WHO BUILT THEM.', 'I KNOW. I AM NOT SAYING.']],
    zone3: [['THE STREET LIGHTS ARE ANGLERFISH.', 'THEY ARE PAID BY THE HOUR.']],
    lent: [['HE IS OUT OF AIR! THE TURTLE HAS SOME.', 'IT SMELLS OF SEAWEED. HE DOES NOT COMPLAIN.'], ['MORE TURTLE AIR!', 'IT WILL BE ON THE BILL.']],
    zap: [['A JELLYFISH! DID HE FEEL THAT?', 'HIS HAIR FELT IT.'], ['ANOTHER JELLYFISH!', 'HE IS BEGINNING TO LIKE IT.']],
    bonk: [['HE HIT THE GATE!', 'THE GATE HAS APOLOGIZED.']],
    leap2: [['A MAN, LEAPING! LOOK AT THE SIZE OF HIM!', 'NOTE THE CHAIR. THAT IS HOW YOU TELL.'], ['THERE HE GOES AGAIN!', 'THEY JUMP WHEN THEY ARE THINKING.']],
    rest2: [['HE IS TAKING LINE!', 'MEN DO THIS. THEY ARE THINKING ABOUT WORK.']], wind2: [['THE MARLIN IS REELING!', 'WITH FINS. I DO NOT KNOW HOW. I DO NOT ASK.']],
    snap2: [['HE BROKE THE LINE!', 'RUDE. BUT A MAN IS A WILD ANIMAL.']], bowed2: [['THE MARLIN HAS BOWED TO THE MAN!', 'NOW HE KNOWS HOW IT FEELS.']], dinner: [['HE IS COMING ALONG QUIETLY.', 'IT IS NEARLY SEVEN. HE HAS SMELLED THE RICE.']],
    down2: [['HE IS DOWN! THE TURTLE IS COUNTING!', 'THE TURTLE HAS WAITED A LONG TIME FOR THIS.']],
  };
  // Dry words for how he held out his card.
  FM.MANNERS = { high: 'HIGHER THAN HIS. SLIGHTLY RUDE.', humble: 'TOO HUMBLE. NOW IT IS SUSPICIOUS.', slow: 'HE IS WAITING. SO IS THE CARD.', floor: 'THAT IS THE FLOOR.', deep: 'NOBODY LOST. SOMEBODY WILL ACHE.', rude: 'HE READS IT FOR A VERY LONG TIME.' };
  FM.CARDS = {
    master: ['名人', '', ''], komusubi: ['塩むすび', 'PACIFIC OCEAN CO., LTD.', 'SALES'], ozeki: ['本マグロ', 'PACIFIC TUNA ASSOCIATION', 'HONORARY MEMBER (PENDING)'], yokozuna: ['コナ富士', 'YOKOZUNA', 'NO FAX'],
  };

  // The guest book. Fish write in it, including the ones who were lunch: a review and its stars.
  FM.REVIEWS = {
    yokozuna: ['......', 5], ozeki: ['FROM ONE TUNA TO ANOTHER.', 5], komusubi: ['I AM NOT CRYING. IT IS SALT.', 5], vend: ['IT LEFT EXACT CHANGE.', 5], marlin: ['HE BOWED FIRST. WILL COME AGAIN.', 5],
    mola: ['WHAT? WHEN?', 1], ahi: ['I ALWAYS SAID I WOULD SEE TOKYO.', 4], ulua: ['NO MASTER. THEN, A MASTER. HM.', 3], ono: ['FAST SERVICE. TOO FAST.', 3], mahi: ['I WAS EATEN.', 2],
  };
  FM.NO_REVIEWS = ['NO FISH HAS MET YOU YET.', 'THEY ARE LOOKING FORWARD TO IT.'];

  // What the karaoke machine thinks.
  FM.VERDICTS = [[96, 'THE MACHINE IS FROM 1983. IT CRIED.'], [84, 'A TUNA IN THE THIRD ROW HAD SALT IN HIS EYE.'], [66, 'HE HAS NEVER SPOKEN BEFORE. IT IS A START.'], [36, 'IT WAS SINCERE.'], [8, 'THE MACHINE HAS ASKED FOR A MOMENT.'], [0, 'HE DID NOT SING. IT WAS VERY MOVING.']];

  // Shots with a caption, [Japanese, English], and shots in which somebody talks, [who, what].
  FM.PROLOGUE = {
    monday: ['亀は、困っていた。', 'THE TURTLE WAS HAVING A DIFFICULT MONDAY.'], bob: ['BOB, OHIO', 'ONE MORE. HOLD IT. ONE MORE. THAT IS GREAT. ONE MORE. CAN HE SMILE? ONE MORE.'],
    sits: ['名人が、間に座った。', 'THE MASTER SAT DOWN IN BETWEEN.'], back: ['三メートル、離れましょう。', 'THE RULE IS TEN FEET. THE PIER HAD NINE.'],
    thanks: ['HONU', '...... THANK YOU. I SHOULD PROBABLY MENTION THAT I AM THAT TURTLE.'], story: ['HONU', 'THE ONE IN THE OLD STORY. A FISHERMAN HELPS A TURTLE. THE TURTLE TAKES HIM TO THE DRAGON PALACE. THERE IS A BOX.'],
    geton: ['HONU', 'IT IS CUSTOMARY. GET ON.'], chair: ['HONU', '...... BRING THE CHAIR.'], once: ['昔々、もう一度。', 'ONCE UPON A TIME, AGAIN.'],
  };
  FM.HOTEL = {
    front: ['ホテル竜宮。創業、不明。', 'HOTEL RYŪGŪ. SINCE NOBODY REMEMBERS WHEN.'], party: ['歓迎、名人様。', 'WELCOME, MASTER. PARTY OF ONE, AND TURTLE.'], staff: ['総出で、お出迎え。', 'THE ENTIRE STAFF. IT IS THE LOW SEASON.'],
    slippers: ['スリッパに、履き替える。', 'SLIPPERS. THE TURTLE TAKES FOUR.'], clocks: ['時計が、一つ速い。', 'ONE OF THE CLOCKS IS A LITTLE FAST.'], silence: ['……', '......'],
    hello: ['OTOHIME, MANAGER', 'WELCOME. ALL OUR ROOMS HAVE A SEA VIEW. SO DO THE CORRIDORS.'], dinner: ['OTOHIME, MANAGER', 'DINNER IS AT SEVEN. IT IS NOT FISH. PLEASE STOP LOOKING AT THE BELLBOY.'],
    guest: ['OTOHIME, MANAGER', 'OUR LAST FISHERMAN STAYED THREE DAYS. HE LEFT HIS SHOES. THAT WAS THE FIFTEENTH CENTURY.'], robe: ['OTOHIME, MANAGER', 'THERE IS A ROBE IN YOUR SIZE, SIR. ...... NO. I DID NOT THINK SO.'], book: ['OTOHIME, MANAGER', 'SOME OF OUR GUESTS KNOW YOU. THEY HAVE WRITTEN IN THE BOOK.'],
    cards: ['OTOHIME, MANAGER', 'THREE GENTLEMEN WISH TO EXCHANGE CARDS. THE LOWER CARD IS THE POLITE ONE. NOBODY WILL LET YOU BE THE LOWER ONE.'], song: ['OTOHIME, MANAGER', 'AND NOW OUR GUEST WILL SING. ALL GUESTS SING. IT IS IN THE SMALL PRINT.'],
    fishing: ['OTOHIME, MANAGER', 'BEFORE DINNER THE GUESTS GO FISHING. THE TIDE IS RIGHT AND THE MEN ARE BITING.'], sign: ['人釣り。一人まで。', 'MAN FISHING. BAG LIMIT, ONE. CATCH AND RELEASE.'],
    bait: ['おにぎりが、下りてきた。', 'A RICE BALL CAME DOWN.'], trick: ['罠だ。昼飯でもある。', 'HE KNOWS IT IS A TRICK. IT IS ALSO LUNCH.'],
    bill: ['OTOHIME, MANAGER', 'PAID IN FULL. THIS IS YOUR CHANGE. PLEASE DO NOT OPEN THE BOX. EVERYBODY OPENS THE BOX.'], leave: ['またのお越しを。', 'PLEASE COME AGAIN. ANY CENTURY IS FINE.'],
  };
  FM.HOME = {
    years: ['三百年後。', 'THREE HUNDRED YEARS LATER.'], shrine: ['自販機神社。', 'THE VENDING MACHINE SHRINE. IT STILL TAKES COINS.'], auntie: ['AUNTIE MOMI', 'OH, IT IS YOU. THE SHIRT IS STILL HERE. IT IS STILL $19.98.'], shirt: ['AUNTIE MOMI', 'OH, IT IS YOU. THAT SHIRT HAS HELD UP WELL. I TOLD YOU IT WAS GOOD COTTON.'],
    kenji: ['KENJI THE 12TH, AGE 9', 'ARE YOU THE MASTER? MY FAMILY HAS LOOKED AFTER YOUR PARKING SPACE FOR THREE HUNDRED YEARS.'], bob: ['BOB, OHIO', 'I EXTENDED MY VACATION AGAIN. HEY, IS THAT THE TURTLE? ONE MORE!'],
    box: ['箱が、ある。', 'THERE IS THE BOX.'], sat: ['亀が、箱に座った。', 'THE TURTLE SAT ON IT. IT WAS AN OLD BOX.'], smoke: ['煙。', 'SMOKE.'], time: ['時間だった。三百年分。', 'IT WAS THE TIME. THREE HUNDRED YEARS, NEATLY FOLDED.'],
    monday: ['また、月曜日。', 'IT WAS MONDAY AGAIN.'], beard: ['髭は、残った。', 'THE BEARD STAYED.'], nice: ['AUNTIE MOMI', 'YOU WERE GONE TEN MINUTES. NICE BEARD. ARE YOU GOING TO BUY SOMETHING?'], end: ['終', 'TO BE CONTINUED ON DISC 3.', 'THERE IS NO DISC 3.'],
  };
})(globalThis.FM ??= {});
