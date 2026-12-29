# Keepsake game art

The keepsake games (Another Us, Gift Market, Hatch Day and Music Box) load their art by file name from `src/assets/3d/keepsake/`. Drop a `.webp` file with one of the names below into that folder and rebuild. No code changes are needed.

Until a file exists, in-game slots render nothing and the game covers fall back to an existing house character.

## Style

Match the existing PlayBae characters in `src/assets/3d/`: glossy 3D vinyl-toy renders with soft studio lighting. When the couple appears, use the red and blue monster pair from `char-xo.png`.

- Cut-outs: transparent background, trimmed close, square canvas. Generate them on a flat chroma-green background, then key the green out. `scripts/cutout-white.py` is only for white-background sources.
- Scenes: opaque 16:10 images. Keep the subject in the vertical middle, because the chapter view crops them to 16:7.

## Covers

720×720 cut-outs. If you change a subject, update its alt text in `src/data/characters.ts`.

| File | Subject |
| --- | --- |
| `cover-another-us.webp` | The pair sitting together on a crescent moon |
| `cover-gift-market.webp` | The pair swapping wrapped gifts |
| `cover-hatch-day.webp` | The pair hugging a hatching egg |
| `cover-music-box.webp` | The pair listening to a music box |

## Another Us

1280×800 scenes showing the pair in each world.

| File | Subject |
| --- | --- |
| `universe-moon.webp` | Moon Gardeners: a silver garden on the Moon with Earth in the sky |
| `universe-lighthouse.webp` | Lighthouse Keepers: a striped lighthouse by the sea |
| `universe-bakery.webp` | Rival Bakers: two bakeries facing each other on Sugar Lane |
| `universe-treehouse.webp` | Treehouse Kingdom: a tiny kingdom in an ancient oak |
| `universe-seaside.webp` | Under the Sea: a bubble house on a coral reef |
| `universe-snowglobe.webp` | Snow Globe Village: a snowy village inside a glass globe |

## Gift Market

Cut-outs. Use 384×384 for gifts, 640×640 for `gift-box` and 128×128 for `heart-coin`.

| File | Subject |
| --- | --- |
| `gift-box.webp` | A wrapped gift box with a ribbon |
| `heart-coin.webp` | A heart-shaped coin |
| `gift-bouquet.webp` | Flower bouquet |
| `gift-teddy.webp` | Teddy bear |
| `gift-chocolate.webp` | Box of chocolates |
| `gift-camera.webp` | Instant camera |
| `gift-tickets.webp` | Concert tickets |
| `gift-cake.webp` | Strawberry cake |
| `gift-plant.webp` | Little houseplant |
| `gift-perfume.webp` | Perfume |
| `gift-console.webp` | Game console |
| `gift-suitcase.webp` | Weekend getaway suitcase |
| `gift-mug.webp` | Matching mugs |
| `gift-letter.webp` | Love letter |

## Hatch Day

Cut-outs. Use 640×640 for eggs and pets and 256×256 for care items. Keep the three egg stages aligned on the same canvas so they swap cleanly.

| File | Subject |
| --- | --- |
| `egg.webp` | A whole, speckled egg |
| `egg-cracked.webp` | The same egg with a few cracks |
| `egg-hatching.webp` | The same egg about to burst open |
| `pet-mochi.webp` | Cloudpuff: a soft, sleepy cloud creature |
| `pet-biscuit.webp` | Honeybun: a cuddly, playful honey-colored rascal |
| `pet-pip.webp` | Acornling: a gentle acorn explorer |
| `pet-zippy.webp` | Sparkfizz: a bouncy, sparkly inventor |
| `pet-luma.webp` | Glimmerwing: a cheerful winged performer |
| `pet-orbit.webp` | Stargazer: a thoughtful star-themed wonderer |
| `care-blanket.webp` | A folded blanket |
| `care-drum.webp` | A small drum |
| `care-sunlamp.webp` | A warm sun lamp |
| `care-cocoa.webp` | A mug of cocoa |
| `care-teddy.webp` | A plush friend |
| `care-maracas.webp` | A rattle |
| `care-magnifier.webp` | A magnifying glass |
| `care-lullaby.webp` | A music note or lullaby chime |
| `care-picnic.webp` | A picnic basket |
| `care-kite.webp` | A kite |
| `care-map.webp` | A treasure map |
| `care-balloon.webp` | A hot-air balloon |
| `care-scarf.webp` | A tiny knitted scarf |
| `care-confetti.webp` | A party popper |
| `care-storybook.webp` | An open storybook |
| `care-nightlight.webp` | A star nightlight |

## Music Box

Cut-outs. Use 256×256 for moods and 640×640 for `music-box`.

| File | Subject |
| --- | --- |
| `music-box.webp` | An open music box |
| `mood-rainy.webp` | Rainy Sunday: a rain cloud or umbrella |
| `mood-first-date.webp` | First Date: two coffee cups |
| `mood-stargazing.webp` | Stargazing: a telescope or crescent moon |
| `mood-road-trip.webp` | Road Trip: a little car |

## Audio

Music Box plays the recordings in `src/assets/audio/music-box/`. They are glockenspiel (`bell-*`) and marimba (`bass-*`) samples from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), released under CC0. The number in each file name is the sample's sounding MIDI note, which the player uses for pitch shifting.
