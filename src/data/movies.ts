export interface MoviePuzzle {
  title: string;
  hints: [string, string, string, string];
}

/** Well-known films. Hints start vague and get kinder after each miss. */
export const MOVIES: MoviePuzzle[] = [
  { title: 'Titanic', hints: ['A ship crosses the Atlantic.', 'Two strangers meet on board.', 'An iceberg ends the voyage.', 'Jack and Rose.'] },
  { title: 'The Lion King', hints: ['A young heir runs from home.', 'The story is told with animals.', 'A stampede changes everything.', 'Hakuna Matata.'] },
  { title: 'Jurassic Park', hints: ['An island opens to visitors.', 'The attractions are very old.', 'Scientists bring extinct animals back.', 'Dinosaurs.'] },
  { title: 'Frozen', hints: ['Two sisters, one kingdom.', 'A song about letting go.', 'An eternal winter.', 'Let It Go.'] },
  { title: 'Toy Story', hints: ['Toys come alive when people leave.', 'A cowboy and a space ranger.', 'A boy named Andy.', 'To infinity and beyond.'] },
  { title: 'Finding Nemo', hints: ['A parent crosses the ocean.', 'The hero is a small fish.', 'A shark support group.', 'Just keep swimming.'] },
  { title: 'Harry Potter', hints: ['A child discovers a hidden world.', 'A school of magic.', 'A boy with a lightning scar.', 'Hogwarts.'] },
  { title: 'Star Wars', hints: ['A farm boy leaves home.', 'An ancient order of knights.', 'A space opera.', 'May the Force be with you.'] },
  { title: 'The Notebook', hints: ['A love story told from memory.', 'A summer romance.', 'Letters and a porch.', 'If you are a bird, I am a bird.'] },
  { title: 'La La Land', hints: ['Two artists meet in Los Angeles.', 'Jazz and old Hollywood.', 'A musical.', 'City of Stars.'] },
  { title: 'Home Alone', hints: ['A family leaves for a trip.', 'A child is forgotten.', 'Burglars target the house.', 'Kevin McCallister.'] },
  { title: 'The Devil Wears Prada', hints: ['A young assistant starts a tough job.', 'Fashion magazine.', 'A demanding editor.', 'Miranda Priestly.'] },
  { title: 'Inception', hints: ['A thief steals ideas.', 'Dreams inside dreams.', 'A spinning top.', 'Dom Cobb.'] },
  { title: 'The Matrix', hints: ['A hacker senses the world is wrong.', 'A choice between two pills.', 'Simulated reality.', 'Red pill or blue pill.'] },
  { title: 'Avatar', hints: ['A soldier visits another world.', 'Blue skinned people.', 'A forest moon.', 'Pandora.'] },
  { title: 'Shrek', hints: ['An ogre wants his swamp back.', 'A talking donkey.', 'A princess in a tower.', 'Shrek and Fiona.'] },
  { title: 'Up', hints: ['A widower keeps a promise.', 'A house lifts into the sky.', 'Balloons.', 'Adventure is out there.'] },
  { title: 'Coco', hints: ['A boy wants to be a musician.', 'A journey to the land of the dead.', 'Dia de Muertos.', 'Remember me.'] },
  { title: 'Moana', hints: ['A girl sails beyond the reef.', 'The ocean chooses her.', 'A demigod and a chicken.', 'How far I will go.'] },
  { title: 'The Grand Budapest Hotel', hints: ['A concierge and a lobby boy.', 'A stolen painting.', 'Pastel hotel.', 'Wes Anderson.'] },
];
