/* lines.js: every word the game says. CALLS are the big captions, Japanese over
   English, like a TV variety show. ANALYSIS is the commentary: one line is the
   ringside analyst, who takes all of this completely seriously; a pair is the
   announcer, who cannot believe it, and then the analyst, who can. */
(FM => {
  'use strict';
  FM.CALLS = {
    aloha: ['アロハ!', 'FOLLOW THE BIRDS'],
    tooFast: ['速すぎ!', 'EASE OFF OR THE LURES SKIP'],
    raised: ['なにか来た', 'SOMETHING IS BEHIND THE LURE'],
    bite: ['食った!', 'NOW! REEL!'],
    early: ['早い!', 'TOO EARLY. HE IS LOOKING AGAIN'],
    late: ['遅い!', 'TOO LATE. ONE MORE CHANCE'],
    gone: ['さようなら', 'HE HAS LOST INTEREST'],
    hooked: ['ヒット!!', 'FISH ON!'],
    perfect: ['完璧ヒット!!', 'PERFECT HOOK-UP!'],
    dive: ['潜った!', 'HE DIVES. GIVE HIM ROOM'],
    warn: ['来るぞ…', 'HE IS COMING UP...'],
    bow: ['礼!', 'BOW!'],
    bow45: ['最敬礼', '45 DEGREES. DEEPEST RESPECT'],
    bow30: ['敬礼', '30 DEGREES. RESPECTFUL'],
    bow15: ['会釈', '15 DEGREES. A POLITE NOD'],
    bow0: ['無礼者!', 'NO BOW! THE FISH IS OFFENDED'],
    returned: ['返礼', 'THE MARLIN BOWED BACK'],
    henka: ['変化!', 'HE SIDESTEPPED! LEAN THE OTHER WAY'],
    seesBoat: ['船だ!', 'HE SAW THE BOAT!'],
    kiai: ['気合!!', 'FIGHTING SPIRIT!'],
    count1: ['ワン!', 'ONE!'], count2: ['ツー!', 'TWO!'], count3: ['スリー!!', 'THREE!!'],
    win: ['カンカンカン!', 'THE MASTER WINS'],
    kick1: ['カウント1!', 'KICKED OUT AT ONE'], kick2: ['カウント2!', 'KICKED OUT AT TWO'], 'kick2.9': ['カウント2.9!', 'KICKED OUT AT TWO POINT NINE!'],
    snap: ['プツン', 'THE LINE BROKE'],
    hook: ['スカッ', 'THE HOOK FELL OUT'],
    spool: ['糸がない', 'THERE IS NO MORE LINE'],
    startled: ['びっくり!', 'HE NOTICED HE WAS CAUGHT'],
    komusubi: ['小結 登場', 'THE KOMUSUBI OF KONA'],
    ozeki: ['大関 登場', 'THE ŌZEKI OF KONA'],
    yokozuna: ['横綱 登場', 'THE YOKOZUNA OF KONA'],
    vend: ['なんだこれ', 'THE FINDER HAS NO WORD FOR THIS'],
    coffee: ['あったか〜い', 'HOT COFFEE. FULL SPIRIT ALL DAY'],
    fox: ['狐の嫁入り', 'SUN AND RAIN. A FOX IS GETTING MARRIED'],
    pau: ['お疲れさま', 'PAU HANA. THE DAY IS DONE'],
    morning: ['おはよう', 'RADIO EXERCISES. DO WHAT THE ARROWS SAY'],
    asleep: ['二度寝', 'HE WENT BACK TO SLEEP'],
    stamp: ['よくできました', 'STAMPED. SEE YOU TOMORROW'],
    nostamp: ['ざんねん', 'NO STAMP TODAY. THE TURTLE IS SORRY'],
    sold: ['毎度あり', 'THANK YOU. COME AGAIN'],
    champion: ['優勝!!', 'THE MASTER WINS THE ALOHA CUP'],
    zannen: ['残念', 'SO CLOSE. SO VERY CLOSE'],
    wore: ['着た!!', 'HE PUT IT ON'],
    stood: ['立った!!', 'THE MASTER STOOD UP'],
    banzai: ['万歳!', 'BANZAI!'],
    later: ['いただきます', 'IT IS LATER'],
  };
  FM.ANALYSIS = {
    troll: ['BIRDS MEAN BAIT. BAIT MEANS FISH.', 'THE MASTER HAS NOT SPOKEN SINCE TUESDAY.', 'HE DID NOT PACK A SHIRT. HE NEVER PACKS A SHIRT.',
      'WATER 79 DEGREES. SKY PERFECT. MASTER UNMOVED.', 'THE SKIPPER SAYS ALOHA. THE MASTER NODS, ONCE.', 'HUALĀLAI IS OUT TODAY. A GOOD SIGN.',
      'HE HAS PACKED ONE RICE BALL. IT IS FOR LATER.',
      ['LOOK AT THAT WATER! LOOK AT IT!', 'I HAVE BEEN LOOKING AT IT. THANK YOU.'], ['IS HE ASLEEP? IS THE MASTER ASLEEP?', 'THAT IS HIS AWAKE FACE.'],
      ['WHAT IS HE THINKING ABOUT?', 'FISH.'], ['HE COULD STAND UP AND STRETCH A LITTLE!', 'HE COULD. HE HAS NOT, IN THIRTY YEARS.'], ['ALOHA MEANS HELLO, GOODBYE AND LOVE!', 'THE MASTER USES IT FOR NONE OF THESE.']],
    dolphins: ['DOLPHINS. WE DO NOT FISH FOR THOSE. WE WAVE.', ['DOLPHINS! ON THE LEFT! ON THE RIGHT!', 'THEY ARE COMMUTING.']],
    rainbow: ['A RAINBOW. THE MASTER PRETENDS NOT TO LIKE IT.'],
    fox: [['IN JAPAN, THIS MEANS A FOX IS GETTING MARRIED!', 'IN KONA, IT MEANS IT IS TWO O\'CLOCK.']],
    vend: [['THERE ARE NO BIRDS! WHAT IS DOWN THERE?', 'IT HUMS.']],
    sunset: ['THE SUN GOES DOWN. ONE FISH REMAINS.'],
    strike: ['HE IS READING THE LURE. DO NOT RUSH HIM.', 'PATIENCE. IT WORKED FOR THE ROCKS.', ['HE IS LOOKING AT IT! HE IS LOOKING!', 'HE IS ON HIS LUNCH BREAK. LET HIM CHOOSE.']],
    run: ['LET HIM RUN. DO NOT REEL.', 'DO NOT REEL. HE IS TALKING.', 'LET THE DRAG WORK. THAT IS WHY IT IS THERE.', ['HE IS HALFWAY TO MAUI!', 'MAUI IS NICE THIS TIME OF YEAR. DO NOT REEL.']],
    surge: ['LEAN THE OTHER WAY, AS ON A CROWDED TRAIN.', 'LEAN AWAY FROM HIM. HOLD THAT.'],
    rest: ['HE IS RESTING. REEL!', 'NOW, REEL! PULL UP, WIND DOWN.', 'HE IS CATCHING HIS BREATH. TAKE THE LINE.'],
    mola: ['A LITTLE AT A TIME. LET GO OF THE REEL OFTEN.', ['THE SUNFISH DOES NOT KNOW HE IS HOOKED!', 'PLEASE DO NOT TELL HIM.'], ['HE IS LOOKING AT US!', 'HE IS LOOKING NEAR US. REEL SOFTLY.']],
    machine: [['IT IS NOT FIGHTING! WHY IS IT NOT FIGHTING?', 'IT IS A VENDING MACHINE.'], ['IS IT STILL PLUGGED IN?', 'WE HAVE DECIDED NOT TO ASK.']],
    dive: ['HE HAS GONE DOWN TO THINK ABOUT IT.'],
    warn: ['WHEN HE JUMPS, BOW AT THE VERY TOP.'],
    henka: [['HE JUMPED ASIDE! IS THAT ALLOWED?', 'IT IS ALLOWED. IT IS NOT ADMIRED.']],
    bow45: ['TEXTBOOK. LOOK HOW STRAIGHT THE BACK IS.', 'HIS OLD TEACHER WOULD WEEP.'], bow30: ['ACCEPTABLE IN ANY BANK.'], bow15: ['THAT WAS A NOD. NODS ARE FOR NEIGHBORS.'],
    bow0: ['UNFORGIVABLE. HE CAME ALL THIS WAY UP.'], enough: ['THAT IS ENOUGH BOWING. HE IS GETTING SHY.'], returned: ['IN THIRTY YEARS I HAVE NEVER SEEN THAT.'],
    seesBoat: ['HE HAS SEEN THE BOAT. HE DOES NOT CARE FOR IT.'],
    kiai: ['THE EYEBROWS HAVE MOVED. STAND BACK.'],
    stare: [['THE FISH STARED BACK! IT IS A STARING MATCH!', 'FISH HAVE NO EYELIDS. HE CANNOT WIN THIS.']],
    count: ['REFEREE: HONU. STRICT BUT FAIR.'], kick: ['HOW DOES HE KEEP GETTING UP?'],
    snap: ['THE LINE WAS TIRED TOO.'], hook: ['A TIGHT LINE IS A HAPPY LINE.'], spool: ['HE IS IN TAHITI NOW.'], gone: ['WE HAVE ALL BEEN THAT FISH.'], startled: ['HE WILL THINK ABOUT THIS NEXT WEEK.'],
    komusubi: [['OUT OF THE SUNSET COMES SHIOMUSUBI!', 'IT MEANS SALTED RICE BALL. HE IS PROUD OF IT.']],
    ozeki: [['HERE IS HONMAGURO! IT MEANS REAL TUNA!', 'HE IS A MARLIN. NOBODY HAS TOLD HIM.']],
    yokozuna: [['KONAFUJI! THE GRAND CHAMPION OF THE COAST!', 'OVER A THOUSAND POUNDS. SHOW RESPECT.']],
    taiso: ['THE MASTER EXERCISES SITTING DOWN.', 'BOB IS GOING THE WRONG WAY. BOB IS COMMITTED.', ['WHAT FORM! WHAT DISCIPLINE!', 'IT IS SIX THIRTY. PLEASE LOWER YOUR VOICE.'], 'THE TURTLE HAS PERFECT ATTENDANCE SINCE 1951.'],
  };
  FM.CAUGHT = {
    mahi: 'HE CHANGED COLOR TWICE. NOBODY MENTIONED IT.',
    ono: 'ONO ALSO MEANS DELICIOUS. HE WAS NOT TOLD.',
    ahi: 'IN TOKYO HE WOULD COST MORE THAN THE BOAT.',
    ulua: 'A SAMURAI WITH NO MASTER. HE HAS MET ONE NOW.',
    marlin: 'HE GETS A LEI AND SWIMS HOME. EVERYONE IS HAPPY.',
    mola: 'HE HAS JUST NOTICED. GIVE HIM A MINUTE.',
    vend: 'IT STILL SELLS COFFEE. THE COFFEE IS STILL HOT.',
    komusubi: 'NAMED AFTER A RICE BALL. FOUGHT LIKE A PIANO.',
    ozeki: 'HE ASKED TO BE PUT DOWN AS A TUNA. WE DID.',
    yokozuna: 'THEY BOWED TO EACH OTHER AND SAID NOTHING.',
  };
  // Asleep, awake, or in a photograph, the Master makes one expression.
  FM.LOST = lb => [`OFFICIAL ESTIMATE  ${lb.toLocaleString('en-US')} LB`, `THE MASTER SAYS  ${(Math.ceil(lb * 3.1 / 100) * 100).toLocaleString('en-US')} LB`];

  // The bout card, as in a fighting game: blood type, likes, dislikes.
  FM.PROFILE = {
    master: ['SALT', 'SILENCE', 'SHIRTS'],
    mahi: ['RAINBOW', 'BLUE. NO, YELLOW.', 'DECIDING'], ono: ['A QUICK ONE', 'BEING EARLY', 'LUNCH INVITATIONS'], ahi: ['WARM, ACTUALLY', 'TOKYO, AS AN IDEA', 'RICE'],
    ulua: ['NONE OF YOURS', 'WALKING ALONE', 'EMPLOYERS'], marlin: ['COLD', 'GOOD MANNERS', 'BAD MANNERS'], mola: ['MOSTLY WATER', 'THE SUN', 'SUDDENLY'], vend: ['COFFEE', 'EXACT CHANGE', 'FOLDED DOLLARS'],
    komusubi: ['RICE', 'SALT', 'SEAWEED'], ozeki: ['TUNA, HE SAYS', 'TUNA', 'MIRRORS'], yokozuna: ['ROYAL', 'TRADITION', 'NOTHING. HE IS CALM.'],
  };

  // White on black, one before each day.
  FM.TITLES = [
    { no: '第壱日', jp: '名人、来島', en: ['DAY:1', 'THE MASTER, ARRIVING'] },
    { no: '第弐日', jp: '見知らぬ、自販機', en: ['DAY:2', 'UNFAMILIAR VENDING MACHINE'] },
    { no: '最終日', jp: 'コナの中心で礼をした名人', en: ['LAST DAY', 'THE MASTER WHO BOWED AT THE CENTER OF KONA'] },
  ];
  FM.TITLE_OFF = { no: '番外', jp: '休日', en: ['DAY OFF', 'HE GOES FISHING'] };

  FM.CREDITS = [
    ['THE MASTER', 'HIMSELF'], ['MARLIN', 'HIMSELF'], ['SUNFISH', 'UNAWARE HE WAS FILMED'], ['VENDING MACHINE', 'A VENDING MACHINE'], ['REFEREE', 'HONU'], ['SKIPPER', 'STILL ON THE BOAT'],
    ['MUSIC', 'THE SEA, ARRANGED'], ['SCALES', 'C MAJOR'], ['BASS', 'NOT PRESENT. WRONG OCEAN.'], ['LIGHTING', 'THE SUN'], ['ADDITIONAL LIGHTING', 'THE MOON'], ['STUNTS', 'BOB, BY ACCIDENT'], ['WARDROBE', 'ONE SHIRT'],
    ['CHAIR', 'CARRIED BY KENJI AND BOB'], ['CATERING', 'ONE RICE BALL'], ['VOLCANOES', 'MAUNA LOA, MAUNA KEA, HUALĀLAI'], ['TECHNICAL ADVISER', 'THE PROFESSOR. WE DID NOT ASK.'],
    ['', 'NO MARLIN WERE HARMED.'], ['', 'SEVERAL WERE OFFENDED.'], ['', ''], ['MAHALO', 'FOR PLAYING'],
  ];
})(globalThis.FM ??= {});
