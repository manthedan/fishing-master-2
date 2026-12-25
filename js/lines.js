/* lines.js: every word the game says. CALLS are the big captions, Japanese over
   English, like a TV variety show. ANALYSIS is the ringside commentator, who
   takes all of this completely seriously. */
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
    seesBoat: ['船だ!', 'HE SAW THE BOAT!'],
    kiai: ['気合!!', 'FIGHTING SPIRIT!'],
    count1: ['ワン!', 'ONE!'], count2: ['ツー!', 'TWO!'], count3: ['スリー!!', 'THREE!!'],
    win: ['カンカンカン!', 'THE MASTER WINS'],
    kick1: ['カウント1!', 'KICKED OUT AT ONE'], kick2: ['カウント2!', 'KICKED OUT AT TWO'], 'kick2.9': ['カウント2.9!', 'KICKED OUT AT TWO POINT NINE!'],
    snap: ['プツン', 'THE LINE BROKE'],
    hook: ['スカッ', 'THE HOOK FELL OUT'],
    spool: ['糸がない', 'THERE IS NO MORE LINE'],
    yokozuna: ['横綱 登場', 'THE YOKOZUNA OF KONA'],
    pau: ['お疲れさま', 'PAU HANA. THE DAY IS DONE'],
  };
  FM.ANALYSIS = {
    troll: ['BIRDS MEAN BAIT. BAIT MEANS FISH.', 'THE MASTER HAS NOT SPOKEN SINCE TUESDAY.', 'HE DID NOT PACK A SHIRT. HE NEVER PACKS A SHIRT.',
      'WATER 79 DEGREES. SKY PERFECT. MASTER UNMOVED.', 'THE SKIPPER SAYS ALOHA. THE MASTER NODS, ONCE.', 'HUALALAI IS OUT TODAY. A GOOD SIGN.',
      'HE HAS PACKED ONE RICE BALL. IT IS FOR LATER.'],
    dolphins: ['DOLPHINS. WE DO NOT FISH FOR THOSE. WE WAVE.'],
    rainbow: ['A RAINBOW. THE MASTER PRETENDS NOT TO LIKE IT.'],
    sunset: ['THE SUN GOES DOWN. ONE FISH REMAINS.'],
    strike: ['HE IS READING THE LURE. DO NOT RUSH HIM.', 'PATIENCE. IT WORKED FOR THE ROCKS.'],
    run: ['LET HIM RUN. DO NOT REEL.', 'DO NOT REEL. HE IS TALKING.', 'LET THE DRAG WORK. THAT IS WHY IT IS THERE.'],
    surge: ['LEAN THE OTHER WAY, AS ON A CROWDED TRAIN.', 'LEAN AWAY FROM HIM. HOLD THAT.'],
    rest: ['HE IS RESTING. REEL!', 'NOW, REEL! PULL UP, WIND DOWN.', 'HE IS CATCHING HIS BREATH. TAKE THE LINE.'],
    dive: ['HE HAS GONE DOWN TO THINK ABOUT IT.'],
    warn: ['WHEN HE JUMPS, BOW AT THE VERY TOP.'],
    bow45: ['TEXTBOOK. LOOK HOW STRAIGHT THE BACK IS.', 'HIS OLD TEACHER WOULD WEEP.'], bow30: ['ACCEPTABLE IN ANY BANK.'], bow15: ['THAT WAS A NOD. NODS ARE FOR NEIGHBORS.'],
    bow0: ['UNFORGIVABLE. HE CAME ALL THIS WAY UP.'], enough: ['THAT IS ENOUGH BOWING. HE IS GETTING SHY.'], returned: ['IN THIRTY YEARS I HAVE NEVER SEEN THAT.'],
    seesBoat: ['HE HAS SEEN THE BOAT. HE DOES NOT CARE FOR IT.'],
    kiai: ['THE EYEBROWS HAVE MOVED. STAND BACK.'],
    count: ['REFEREE: HONU. STRICT BUT FAIR.'], kick: ['HOW DOES HE KEEP GETTING UP?'],
    snap: ['THE LINE WAS TIRED TOO.'], hook: ['A TIGHT LINE IS A HAPPY LINE.'], spool: ['HE IS IN TAHITI NOW.'], gone: ['WE HAVE ALL BEEN THAT FISH.'],
    yokozuna: ['OVER A THOUSAND POUNDS. SHOW RESPECT.'],
  };
  FM.CAUGHT = {
    mahi: 'HE CHANGED COLOR TWICE. NOBODY MENTIONED IT.',
    ono: 'ONO ALSO MEANS DELICIOUS. HE WAS NOT TOLD.',
    ahi: 'IN TOKYO HE WOULD COST MORE THAN THE BOAT.',
    marlin: 'HE GETS A LEI AND SWIMS HOME. EVERYONE IS HAPPY.',
    yokozuna: 'THEY BOWED TO EACH OTHER AND SAID NOTHING.',
  };
  // Asleep, awake, or in a photograph, the Master makes one expression.
  FM.LOST = lb => [`OFFICIAL ESTIMATE  ${lb} LB`, `THE MASTER SAYS  ${Math.ceil(lb * 3.1 / 100) * 100} LB`];
})(globalThis.FM ??= {});
