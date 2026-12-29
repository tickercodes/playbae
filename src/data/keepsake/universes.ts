/** Temperament each choice leans toward. The mix decides the ending. */
export type Temper = 'cozy' | 'bold' | 'sweet' | 'silly';

export interface Choice {
  label: string;
  temper: Temper;
}

export interface Chapter {
  title: string;
  prompt: string;
  choices: readonly [Choice, Choice];
  /** Outcome when both pick the first choice. */
  first: string;
  /** Outcome when both pick the second choice. */
  second: string;
  /** Outcome when the picks differ. */
  mixed: string;
}

export interface Universe {
  id: string;
  title: string;
  place: string;
  premise: string;
  chapters: readonly Chapter[];
}

const c = (label: string, temper: Temper): Choice => ({ label, temper });

export const UNIVERSES: readonly Universe[] = [
  {
    id: 'moon',
    title: 'Moon Gardeners',
    place: 'The Sea of Tranquility',
    premise: 'You two run the only garden on the Moon. The soil is silver, the rent is free, and Earth is a blue marble in the sky.',
    chapters: [
      {
        title: 'First seeds',
        prompt: 'You have one packet of mystery seeds. Where do they go?',
        choices: [c('A tidy little greenhouse', 'cozy'), c('Straight into a crater', 'bold')],
        first: 'The greenhouse fills with glowing tomatoes. You eat them like tiny lanterns.',
        second: 'By morning the crater is a jungle of sunflowers taller than your rocket.',
        mixed: 'One half of the garden is tidy and the other half is a jungle. You call it modern art.',
      },
      {
        title: 'A visitor',
        prompt: 'A small green alien lands and asks for a snack.',
        choices: [c('Invite it in for tea', 'sweet'), c('Hire it as a gardener', 'silly')],
        first: 'The alien stays for tea, then for dinner, then for three years.',
        second: 'The alien waters everything with glitter. The carrots now sparkle.',
        mixed: 'Your new gardener takes a four hour tea break every day. Nobody minds.',
      },
      {
        title: 'Meteor shower',
        prompt: 'Tonight there is a meteor shower over the garden.',
        choices: [c('Watch from a blanket fort', 'cozy'), c('Bounce after the meteors', 'bold')],
        first: 'You fall asleep counting stars and wake up covered in moon daisies.',
        second: 'You bounce so high you briefly become satellites yourselves.',
        mixed: 'One of you bounces while the other keeps score from the fort. Ten out of ten.',
      },
      {
        title: 'Harvest day',
        prompt: 'The harvest is enormous. What do you do with it all?',
        choices: [c('Send a basket to Earth', 'sweet'), c('Throw a moon market', 'silly')],
        first: 'Earth sends back a thank you note and a very confused astronomer.',
        second: 'The market sells out in an hour. Payment is accepted only in hugs.',
        mixed: 'You sell half and mail half. The post office on the Moon is now very busy.',
      },
      {
        title: 'Years later',
        prompt: 'How do you spend your golden years on the Moon?',
        choices: [c('Slow dances in low gravity', 'sweet'), c('A bigger garden on Mars', 'bold')],
        first: 'Every dance lasts an hour because you float between steps.',
        second: 'Mars turns pink with roses. Astronomers still argue about why.',
        mixed: 'You dance your way to Mars, one floating step at a time.',
      },
    ],
  },
  {
    id: 'lighthouse',
    title: 'Lighthouse Keepers',
    place: 'Pebble Point',
    premise: 'You share a striped lighthouse at the edge of the sea. There are 200 stairs, one kettle and a lot of seagulls.',
    chapters: [
      {
        title: 'Moving in',
        prompt: 'The lighthouse has one round room. How do you furnish it?',
        choices: [c('One giant beanbag', 'cozy'), c('A hammock on the balcony', 'bold')],
        first: 'The beanbag is so big you have to climb over it to reach the kettle.',
        second: 'You sleep under the stars and wake up sharing the hammock with a gull.',
        mixed: 'The beanbag goes in the hammock. It is the comfiest mistake ever made.',
      },
      {
        title: 'Message in a bottle',
        prompt: 'A bottle washes up with a map inside.',
        choices: [c('Frame it on the wall', 'sweet'), c('Row out and follow it', 'bold')],
        first: 'Years later you notice the X on the map is your own front door.',
        second: 'The treasure is a chest of rubber ducks. You adopt all forty.',
        mixed: 'You follow the map and bring the frame along, just in case.',
      },
      {
        title: 'Stormy night',
        prompt: 'A storm rolls in and the power goes out.',
        choices: [c('Light every candle', 'cozy'), c('Dance in the rain', 'silly')],
        first: 'The whole lighthouse glows like a birthday cake.',
        second: 'You dance on the rocks until the storm gets embarrassed and leaves.',
        mixed: 'You dance indoors by candlelight and call it a ballroom.',
      },
      {
        title: 'The whale',
        prompt: 'A friendly whale starts visiting every morning.',
        choices: [c('Sing to it from the shore', 'sweet'), c('Give it a silly hat', 'silly')],
        first: 'The whale sings back. Your duet becomes the island’s alarm clock.',
        second: 'The whale wears the hat proudly and brings friends who want hats too.',
        mixed: 'You form a choir of whales in hats. Tickets sell out.',
      },
      {
        title: 'Years later',
        prompt: 'What becomes of your little lighthouse?',
        choices: [c('A cozy bed and breakfast', 'cozy'), c('A lighthouse that sails', 'bold')],
        first: 'Guests come for the view and stay for your pancakes.',
        second: 'You sail the world and light the way for everyone you pass.',
        mixed: 'It becomes a floating bed and breakfast. Breakfast is served at sea.',
      },
    ],
  },
  {
    id: 'bakery',
    title: 'Rival Bakers',
    place: 'Sugar Lane',
    premise: 'You own bakeries on opposite sides of the same street. The whole town is watching.',
    chapters: [
      {
        title: 'Opening day',
        prompt: 'What is your signature bake?',
        choices: [c('Heart shaped cinnamon rolls', 'sweet'), c('A cake taller than you', 'bold')],
        first: 'Both shops sell the same rolls. Customers buy one from each to compare.',
        second: 'Two giant cakes face each other across the street. It is a standoff.',
        mixed: 'The tall cake is decorated with cinnamon rolls. Somehow it works.',
      },
      {
        title: 'Flour shortage',
        prompt: 'There is only one sack of flour left in town.',
        choices: [c('Split it down the middle', 'sweet'), c('Race for it', 'bold')],
        first: 'You split the flour and end up baking in the same kitchen.',
        second: 'You both grab it at once and the street turns white with flour.',
        mixed: 'One of you races, trips, and is caught by the other. Very cinematic.',
      },
      {
        title: 'The bake off',
        prompt: 'The town holds its annual bake off.',
        choices: [c('Enter as a team', 'cozy'), c('Sabotage with sprinkles', 'silly')],
        first: 'Your joint pie wins first prize and the judge cries a little.',
        second: 'Both entries are buried in sprinkles. The judge calls it a tie.',
        mixed: 'You enter as a team and still sprinkle each other.',
      },
      {
        title: 'Late night',
        prompt: 'You both stay late to try a secret recipe.',
        choices: [c('Share it over cocoa', 'cozy'), c('Swap recipes in disguise', 'silly')],
        first: 'The secret recipe turns out to be the same one. You laugh until midnight.',
        second: 'You both wear fake mustaches and fool absolutely no one.',
        mixed: 'One of you drinks cocoa with someone in a very obvious mustache.',
      },
      {
        title: 'Years later',
        prompt: 'What happens to the two bakeries?',
        choices: [c('Build a bridge between them', 'sweet'), c('Open a bakery on wheels', 'bold')],
        first: 'A little bridge joins the shops, and the town calls it the Kissing Bridge.',
        second: 'Your bakery van tours the country, leaving a trail of crumbs.',
        mixed: 'The van lives on the bridge. Nobody knows how it got up there.',
      },
    ],
  },
  {
    id: 'treehouse',
    title: 'Treehouse Kingdom',
    place: 'The Whispering Woods',
    premise: 'You rule a tiny kingdom built in the branches of an ancient oak. Your subjects are mostly squirrels.',
    chapters: [
      {
        title: 'The coronation',
        prompt: 'What crowns do you wear?',
        choices: [c('Crowns of daisies', 'sweet'), c('Crowns of acorns', 'silly')],
        first: 'Butterflies follow you everywhere for the rest of the week.',
        second: 'The squirrels steal your crowns before the ceremony ends.',
        mixed: 'You swap crowns halfway through and decide both look better on the other.',
      },
      {
        title: 'Royal decree',
        prompt: 'What is your first law?',
        choices: [c('Mandatory afternoon naps', 'cozy'), c('Slides instead of stairs', 'silly')],
        first: 'The whole forest naps at three. Even the wind takes a break.',
        second: 'Every staircase becomes a slide. Arrivals are loud and joyful.',
        mixed: 'You nap at the bottom of the slides. It is surprisingly restful.',
      },
      {
        title: 'A dragon',
        prompt: 'A small dragon knocks and asks to stay.',
        choices: [c('Make it a warm bed', 'cozy'), c('Ask for a ride', 'bold')],
        first: 'The dragon curls up by the fire and toasts your marshmallows.',
        second: 'You fly over the forest and see your kingdom from the clouds.',
        mixed: 'The dragon gives rides in the morning and naps with you in the afternoon.',
      },
      {
        title: 'The festival',
        prompt: 'It is time for the lantern festival.',
        choices: [c('Release lanterns together', 'sweet'), c('Start a lantern parade', 'bold')],
        first: 'Your two lanterns drift up side by side and never part.',
        second: 'The parade stretches for miles and includes every owl in the woods.',
        mixed: 'The parade ends with everyone releasing lanterns at once. The sky glows gold.',
      },
      {
        title: 'Years later',
        prompt: 'How does your kingdom grow?',
        choices: [c('Stay small and snug', 'cozy'), c('Build across the whole forest', 'bold')],
        first: 'Your kingdom stays tiny, warm and exactly the right size for two.',
        second: 'Rope bridges connect every tree, and you visit a new one each day.',
        mixed: 'You build one new room each year, and each one is cozier than the last.',
      },
    ],
  },
  {
    id: 'seaside',
    title: 'Under the Sea',
    place: 'Coral Cove',
    premise: 'You live in a bubble house on the ocean floor. The neighbors are octopuses and the mail comes by turtle.',
    chapters: [
      {
        title: 'New neighbors',
        prompt: 'An octopus invites you over for dinner.',
        choices: [c('Bring a homemade pie', 'sweet'), c('Bring a karaoke machine', 'silly')],
        first: 'The octopus hugs you with all eight arms at once.',
        second: 'The octopus holds four microphones and sings every harmony.',
        mixed: 'You eat pie between songs. The octopus wants an encore.',
      },
      {
        title: 'Sunken ship',
        prompt: 'You find an old shipwreck nearby.',
        choices: [c('Turn it into a library', 'cozy'), c('Search it for treasure', 'bold')],
        first: 'Fish line up to borrow books. Returning them is another matter.',
        second: 'You find a chest of pearls and make matching necklaces.',
        mixed: 'The library has a treasure room, and story time gets very exciting.',
      },
      {
        title: 'Getting around',
        prompt: 'How do you travel around the reef?',
        choices: [c('Ride a gentle sea turtle', 'cozy'), c('Race on dolphins', 'bold')],
        first: 'You arrive everywhere late and perfectly happy.',
        second: 'You race every morning and always call it a tie.',
        mixed: 'The turtle wins the race while the dolphins stop to show off.',
      },
      {
        title: 'Glowing night',
        prompt: 'The jellyfish light up the water tonight.',
        choices: [c('A picnic under the glow', 'sweet'), c('Throw a glow party', 'silly')],
        first: 'You share sandwiches while the sea sparkles around you.',
        second: 'The crabs bring drums and the party lasts until sunrise.',
        mixed: 'Your quiet picnic slowly turns into the best party on the reef.',
      },
      {
        title: 'Years later',
        prompt: 'Where does your ocean life lead?',
        choices: [c('Grow a coral garden', 'cozy'), c('Explore the deepest trench', 'bold')],
        first: 'Your garden becomes the brightest reef in the sea.',
        second: 'You discover a glowing city and are welcomed as heroes.',
        mixed: 'You plant a little garden at the bottom of the trench, just for you two.',
      },
    ],
  },
  {
    id: 'snowglobe',
    title: 'Snow Globe Village',
    place: 'Flurry Hollow',
    premise: 'You live inside a snow globe on someone’s shelf. Whenever the world shakes, it snows.',
    chapters: [
      {
        title: 'First snowfall',
        prompt: 'The globe shakes and snow pours down.',
        choices: [c('Build a snowman couple', 'sweet'), c('Start a snowball fight', 'silly')],
        first: 'Your snowmen hold hands all winter and never melt.',
        second: 'The fight ends in a truce and a lot of snow down your collars.',
        mixed: 'The snowmen become shields in the greatest snowball fight ever.',
      },
      {
        title: 'The cabin',
        prompt: 'How do you warm up your cabin?',
        choices: [c('A fireplace and two mugs', 'cozy'), c('Adopt a dozen penguins', 'silly')],
        first: 'You spend the evening by the fire, swapping stories.',
        second: 'The penguins move in and take over the sofa.',
        mixed: 'The penguins gather by the fire and demand their own mugs.',
      },
      {
        title: 'Beyond the glass',
        prompt: 'You spot a giant face looking in through the glass.',
        choices: [c('Wave hello', 'sweet'), c('Put on a show', 'bold')],
        first: 'The giant waves back and leaves a tiny present by the door.',
        second: 'Your show is a hit. The giant claps and it snows again.',
        mixed: 'One of you waves while the other does a backflip. The giant is delighted.',
      },
      {
        title: 'Ice skating',
        prompt: 'The pond has frozen over.',
        choices: [c('Skate hand in hand', 'cozy'), c('Try a triple spin', 'bold')],
        first: 'You glide in slow circles until the stars come out.',
        second: 'You land the spin once and talk about it forever.',
        mixed: 'One spins, the other catches. It becomes your signature move.',
      },
      {
        title: 'Years later',
        prompt: 'What do you wish for your little world?',
        choices: [c('Keep it just like this', 'cozy'), c('See what is outside the globe', 'bold')],
        first: 'Every winter is as warm and wonderful as the first.',
        second: 'You find a door and discover a whole shelf of other worlds.',
        mixed: 'You explore the shelf by day and come home to your globe each night.',
      },
    ],
  },
];

export const TEMPER_ENDINGS: Record<Temper, { title: string; line: string }> = {
  cozy: { title: 'The Cozy Legends', line: 'Wherever you went, it felt like home.' },
  bold: { title: 'The Daring Duo', line: 'No adventure was too big for the two of you.' },
  sweet: { title: 'The Sweethearts', line: 'You made a whole universe a little kinder.' },
  silly: { title: 'The Goofballs', line: 'You laughed your way through an entire lifetime.' },
};
