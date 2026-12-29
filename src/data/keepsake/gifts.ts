export interface Gift {
  id: string;
  name: string;
  blurb: string;
}

export const GIFTS: readonly Gift[] = [
  { id: 'bouquet', name: 'Flower bouquet', blurb: 'Fresh blooms, wrapped with a bow.' },
  { id: 'teddy', name: 'Teddy bear', blurb: 'Extra soft and ready for hugs.' },
  { id: 'chocolate', name: 'Box of chocolates', blurb: 'The good ones, with the caramel centers.' },
  { id: 'camera', name: 'Instant camera', blurb: 'For photos you can hold right away.' },
  { id: 'tickets', name: 'Concert tickets', blurb: 'Two seats, close to the stage.' },
  { id: 'cake', name: 'Strawberry cake', blurb: 'A whole cake. No occasion needed.' },
  { id: 'plant', name: 'Little houseplant', blurb: 'Low effort and very cheerful.' },
  { id: 'perfume', name: 'Perfume', blurb: 'A scent that reminds them of you.' },
  { id: 'console', name: 'Game console', blurb: 'Comes with a second controller.' },
  { id: 'suitcase', name: 'Weekend getaway', blurb: 'A packed bag and somewhere new.' },
  { id: 'mug', name: 'Matching mugs', blurb: 'One for each of you, every morning.' },
  { id: 'letter', name: 'Love letter', blurb: 'Handwritten and sealed with a heart.' },
];
