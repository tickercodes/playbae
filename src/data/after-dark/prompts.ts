/**
 * Prompts for the After dark games. House rules for new lines: both players are
 * adults, sensual and suggestive but never graphic, nothing that hurts, films or
 * involves anyone else, and everything can be skipped.
 */

export const DICE_ACTIONS = ['Kiss', 'Nibble', 'Stroke', 'Massage', 'Breathe warmly on', 'Trail your lips across'] as const;
export const DICE_PLACES = ['their neck', 'their inner thigh', 'their lower back', 'their earlobe', 'their stomach', 'anywhere they point'] as const;
export const DICE_TIMES = ['for 10 seconds', 'for 20 seconds', 'for 30 seconds', 'painfully slowly', 'with your eyes closed', 'until they say stop'] as const;

export const BOTTLE_THEMES: ReadonlyArray<{ name: string; prompts: readonly string[] }> = [
  { name: 'Kiss', prompts: ['Kiss them like you just got home after a month away.', 'Kiss their neck until they make a sound.', 'Three kisses, each one lower than the last.', 'Kiss them without using your hands. They cannot use theirs either.'] },
  { name: 'Truth', prompts: ['What were you thinking the first time you saw me undressed?', 'Which night of ours do you replay the most?', 'What do I do that turns you on without knowing it?', 'What have you wanted to ask me for but never have?'] },
  { name: 'Touch', prompts: ['Trace one finger from their lips to their navel. Take your time.', 'Give them a slow scalp massage while you hold eye contact.', 'Let them place your hand wherever they want it for 20 seconds.', 'Run your fingertips up their inner thigh and stop just short.'] },
  { name: 'Whisper', prompts: ['Whisper exactly what you want to do later tonight.', 'Whisper the best thing they have ever done to you in bed.', 'Say their name the way you say it when nobody else can hear.', 'Whisper a rule they have to follow for the next ten minutes.'] },
  { name: 'Strip', prompts: ['Take off one thing. Make it a show.', 'Let them remove one thing from you using only their teeth.', 'Undo one button or strap on them, very slowly.', 'Swap one piece of clothing with each other.'] },
  { name: 'Tease', prompts: ['Get as close as you can to their lips for 20 seconds. No kissing.', 'Sit on their lap and do absolutely nothing for 30 seconds.', 'Bite your lip and look them up and down until they blush.', 'Kiss everywhere around their mouth but never on it.'] },
  { name: 'Dare', prompts: ['Give them a 30 second lap dance. Music optional.', 'Let them blindfold you and guess where they kiss next.', 'Send them a text right now that would get you both in trouble.', 'Show them, over your clothes, how you like to be touched.'] },
  { name: 'Wild', prompts: ['Your partner is in charge for two minutes.', 'Pick any theme on the wheel and make up your own.', 'Lights off for the next three turns.', 'Move this game to a different room. Any room.'] },
];

/** Used whenever someone loses a round. */
export const BIG_DARES = [
  'Hands behind your back. Your partner has one minute.',
  'Give a slow massage, wherever they ask, for three minutes.',
  'Undress your partner down to one item of their choice.',
  'Kiss a path from their ankle to their hip.',
  'Describe your favorite memory of the two of you, in detail, into their ear.',
  'Dance for them until the song ends.',
  'Let them blindfold you and surprise you for one minute.',
  'Ask very nicely for the thing you want most tonight.',
  'Trace a word on their bare back with your tongue until they guess it.',
  'You may only answer “yes, gorgeous” for the next ten minutes.',
  'Hold an ice cube in your mouth, then kiss them anywhere.',
  'Your partner picks what you wear for the rest of the night.',
] as const;

export const SMALL_TEASES = [
  'Hold eye contact. No smiling.',
  'Move close enough to feel them breathe.',
  'Rest your hand on their thigh.',
  'One kiss, just below the ear.',
  'Tell them the first thing you noticed tonight.',
  'Slide a finger under their waistband. Stop there.',
  'Bite their lower lip, gently.',
  'Whisper what comes next.',
  'Pull them in by the hips.',
  'Kiss them once, then pull away.',
] as const;

export const SPOTS = ['Lips', 'Neck', 'Ears', 'Collarbone', 'Chest', 'Stomach', 'Lower back', 'Hips', 'Inner thighs'] as const;

export const FANTASIES = [
  'A blindfold and a very patient partner',
  'A full body massage with warm oil',
  'Pretending to be strangers in a hotel bar',
  'Being gently tied with a silk scarf',
  'Ten minutes of just kissing, fully clothed',
  'A shower together with the lights off',
  'One of you gives the orders all night',
  'Dressing up for each other in lingerie or a sharp suit',
  'Doing it somewhere in the house you never have',
  'A slow striptease with a playlist',
  'Ice cubes and warm breath',
  'Dirty talk, whispered',
  'Watching each other, no touching allowed',
  'A whole evening of teasing with no finish until midnight',
  'Trying a new toy together',
  'Waking each other up in the best way',
  'A mirror in the right place',
  'Reading an erotic story out loud',
  'A weekend away where you barely leave the bed',
  'Chocolate or whipped cream, and no spoons',
  'Skinny dipping somewhere private',
  'Sending flirty messages all day before you meet',
  'Swapping who usually takes the lead',
  'A roleplay with costumes',
] as const;

export const FAVORS = [
  'A ten minute massage, clothes optional',
  'A lap dance',
  'Breakfast in bed and whatever happens after',
  'One minute of kisses anywhere you choose',
  'A slow undressing',
  'Your partner says yes to one request tonight',
  'A shared shower',
  'Neck kisses until you say stop',
  'A private show, your choice of outfit',
  'Two minutes of being completely in charge',
] as const;

export const STRAIGHT_FACE_TACTICS = [
  'Whisper the filthiest compliment you can think of.',
  'Trail your fingertips up their sides.',
  'Read a shopping list in your bedroom voice.',
  'Breathe on their neck and never quite touch.',
  'Describe tonight as if you were a sports commentator.',
  'Slowly undo one button. Yours or theirs.',
  'Kiss everywhere except where they want it.',
  'Give them the look. You know the one.',
  'Moan the names of vegetables.',
  'Nibble their ear and say nothing.',
] as const;

export const RIDDLES: ReadonlyArray<{ clue: string; options: readonly [string, string, string, string]; answer: number }> = [
  { clue: 'You stick it in, you wiggle it around, and when it finally gives, you are let inside.', options: ['A zipper', 'A key', 'A straw', 'A plug'], answer: 1 },
  { clue: 'I start out hard. After a few minutes in your mouth I am soft, sticky and completely gone.', options: ['Chewing gum', 'A carrot', 'A caramel', 'A lollipop stick'], answer: 2 },
  { clue: 'You grab me with both hands, blow as hard as you can, and get louder as you go.', options: ['A trumpet', 'A birthday candle', 'A hair dryer', 'A balloon pump'], answer: 0 },
  { clue: 'The longer you pull on me, the wetter it gets. Two hands work best.', options: ['A tent peg', 'A light cord', 'A drawer', 'A rope at the well'], answer: 3 },
  { clue: 'I go in dry and stiff and come out limp and dripping. You enjoy me hot.', options: ['A biscuit', 'A tea bag', 'Toast', 'A bath bomb'], answer: 1 },
  { clue: 'You spread me, you lie on top of me, and by morning I am a mess.', options: ['A picnic rug', 'Butter', 'A bed sheet', 'A newspaper'], answer: 2 },
  { clue: 'I am long, I have a round head, and I get banged until I am all the way in.', options: ['A nail', 'A golf tee', 'A cork', 'A screw'], answer: 0 },
  { clue: 'Pull my tab, put your lips on me, and I might explode all over your face.', options: ['An envelope', 'A party popper', 'A whistle', 'A shaken can of soda'], answer: 3 },
  { clue: 'You slip me on before the action, I keep things safe, and I come in small, medium and large.', options: ['A raincoat', 'A boxing glove', 'A seat belt', 'A shower cap'], answer: 1 },
  { clue: 'Two people do it better than one. There is a lot of bouncing, some grunting, and someone always yells “out”.', options: ['Trampolining', 'Moving a sofa', 'Tennis', 'Rowing'], answer: 2 },
  { clue: 'I have a stiff shaft, my tip penetrates, and I come with a quiver.', options: ['An arrow', 'A javelin', 'A fountain pen', 'A cactus'], answer: 0 },
  { clue: 'You lick me, you press me down firmly, and then you send me away.', options: ['A lollipop', 'A sticker', 'A spoon', 'A stamp'], answer: 3 },
];

export const SCENE_WHO = ['Strangers at a hotel bar', 'A spy and a double agent', 'An artist and their model', 'A film star and their biggest fan', 'A masseur and a very tense client', 'A jewel thief and a detective', 'A royal and their bodyguard', 'Exes who run into each other'] as const;
export const SCENE_WHERE = ['in a stuck elevator', 'on a night train', 'backstage after the show', 'at a masquerade ball', 'in a cabin during a storm', 'on a private yacht', 'in a locked library', 'at a rooftop pool, after closing'] as const;
export const SCENE_TWIST = ['One of you is hiding a key. Search properly.', 'You must not be overheard. Whisper everything.', 'Neither of you may admit you are interested.', 'Every question has to be answered with a kiss.', 'One of you gives the orders.', 'You have five minutes before someone comes.', 'No hands until someone says please.', 'The first to break character loses an item of clothing.'] as const;

export const COURSES: ReadonlyArray<{ name: string; dishes: readonly string[] }> = [
  { name: 'Starter', dishes: ['Slow kissing, no rushing', 'A massage with warm hands', 'Undressing each other', 'Whispered confessions', 'A shared bath', 'Dancing in the dark'] },
  { name: 'Main', dishes: ['You lead, I follow', 'I lead, you follow', 'Blindfold and surprises', 'Slow, close and face to face', 'Somewhere that is not the bed', 'Whatever I ask for, when I ask'] },
  { name: 'Dessert', dishes: ['Skin to skin and no talking', 'Something sweet, eaten off each other', 'Round two', 'A long shower together', 'Naked pillow talk', 'Falling asleep tangled up'] },
];
