// The case files: every word, definition and suspect statement is written here, by hand,
// for this game alone. Each case gives one definition; three suspects each make a statement,
// and only one statement means the same thing as the definition. The other two describe
// themselves — close cousins of the answer, so reading closely matters.
export const CASES = [
  {
    word: 'LIBRARY',
    definition: 'A quiet house where borrowed stories sleep on shelves.',
    suspects: [
      { word: 'LIBRARY', statement: 'A room of borrowed books, returned when read.' },
      { word: 'BOOKSHOP', statement: 'Sells stories by the shelf — never lends one.' },
      { word: 'ARCHIVE', statement: 'Keeps old papers under lock and key.' },
    ],
  },
  {
    word: 'LANTERN',
    definition: 'A little glass cage that carries a flame through the dark.',
    suspects: [
      { word: 'CANDLE', statement: 'A stick of wax that burns where it stands.' },
      { word: 'LANTERN', statement: 'Glass and flame, made to travel at night.' },
      { word: 'TORCH', statement: 'A burning brand, carried open in the hand.' },
    ],
  },
  {
    word: 'BRIDGE',
    definition: 'A road that learned to walk over water.',
    suspects: [
      { word: 'TUNNEL', statement: 'A road that digs under the hill instead.' },
      { word: 'BRIDGE', statement: 'Stone and timber stepping across a river.' },
      { word: 'FERRY', statement: 'A boat that carries the road across.' },
    ],
  },
  {
    word: 'COMPASS',
    definition: 'A needle that always knows where north is hiding.',
    suspects: [
      { word: 'MAP', statement: 'Paper that remembers every road.' },
      { word: 'SEXTANT', statement: 'Measures the stars to find your place.' },
      { word: 'COMPASS', statement: 'A trembling needle that never loses north.' },
    ],
  },
  {
    word: 'HARVEST',
    definition: 'The gathering of everything the fields grew all summer.',
    suspects: [
      { word: 'HARVEST', statement: 'Cutting and carrying the ripe grain home.' },
      { word: 'PLANTING', statement: 'Putting seed in the ground in spring.' },
      { word: 'MARKET', statement: 'Where the gathered grain is sold.' },
    ],
  },
  {
    word: 'WHISPER',
    definition: 'A secret spoken softer than a breath.',
    suspects: [
      { word: 'SHOUT', statement: 'Words thrown loud enough for the whole street.' },
      { word: 'WHISPER', statement: 'Words meant for one ear only.' },
      { word: 'MURMUR', statement: 'A low sound with no words in it at all.' },
    ],
  },
  {
    word: 'MIRROR',
    definition: 'Glass that wears your face when you look into it.',
    suspects: [
      { word: 'WINDOW', statement: 'Glass you look through, not at.' },
      { word: 'MIRROR', statement: 'Polished glass that returns your own face.' },
      { word: 'PORTRAIT', statement: 'A painted face that never changes.' },
    ],
  },
  {
    word: 'THUNDER',
    definition: 'The sky clearing its throat just after the lightning.',
    suspects: [
      { word: 'RAIN', statement: 'Water falling out of a grey sky.' },
      { word: 'STORM', statement: 'Wind and rain and lightning all at once.' },
      { word: 'THUNDER', statement: 'The deep roll that follows a flash.' },
    ],
  },
  {
    word: 'PUZZLE',
    definition: 'A picture broken on purpose, so it can be mended.',
    suspects: [
      { word: 'PUZZLE', statement: 'Many small pieces, one picture to rebuild.' },
      { word: 'RIDDLE', statement: 'A question that hides its answer in words.' },
      { word: 'MAZE', statement: 'Walls and turns with one way out.' },
    ],
  },
  {
    word: 'SAILOR',
    definition: 'One who reads the wind and steers by the stars.',
    suspects: [
      { word: 'FISHER', statement: 'Casts nets, but rarely leaves the shore.' },
      { word: 'PIRATE', statement: 'Takes from ships instead of steering them.' },
      { word: 'SAILOR', statement: 'Lives aboard and knows the sea’s moods.' },
    ],
  },
  {
    word: 'GARDEN',
    definition: 'A fenced patch of earth where green things are kept.',
    suspects: [
      { word: 'GARDEN', statement: 'Beds of flowers and herbs behind a fence.' },
      { word: 'FOREST', statement: 'Wild trees with no fence at all.' },
      { word: 'ORCHARD', statement: 'Rows of fruit trees, nothing else.' },
    ],
  },
  {
    word: 'BAKER',
    definition: 'Dawn’s first worker, with flour on his sleeves.',
    suspects: [
      { word: 'MILLER', statement: 'Grinds the grain, never bakes it.' },
      { word: 'BAKER', statement: 'Rises before the sun to knead the bread.' },
      { word: 'BUTCHER', statement: 'Works with meat, not with dough.' },
    ],
  },
  {
    word: 'CLOCK',
    definition: 'A face with hands that never wave hello.',
    suspects: [
      { word: 'SUNDIAL', statement: 'Tells time by a shadow, useless at night.' },
      { word: 'HOURGLASS', statement: 'Counts time in falling sand.' },
      { word: 'CLOCK', statement: 'Hands that count the hours, never wave.' },
    ],
  },
  {
    word: 'RIVER',
    definition: 'A road of water that never stops walking.',
    suspects: [
      { word: 'LAKE', statement: 'Water that stays where it is.' },
      { word: 'RIVER', statement: 'Flows from the hills down to the sea.' },
      { word: 'CANAL', statement: 'Water dug straight by human hands.' },
    ],
  },
  {
    word: 'ANCHOR',
    definition: 'Iron that holds a ship still when the wind wants to run.',
    suspects: [
      { word: 'ANCHOR', statement: 'Dropped to the seabed to hold fast.' },
      { word: 'SAIL', statement: 'Catches the wind to make the ship run.' },
      { word: 'ROPE', statement: 'Ties things together, but holds no ship.' },
    ],
  },
  {
    word: 'CANDLE',
    definition: 'A stick of wax that eats its own light to shine.',
    suspects: [
      { word: 'LAMP', statement: 'Burns oil behind glass, never wax.' },
      { word: 'CANDLE', statement: 'Wax and wick, burning itself down.' },
      { word: 'MATCH', statement: 'One quick flame, then gone.' },
    ],
  },
  {
    word: 'FIDDLE',
    definition: 'Four strings and a bow that make a room dance.',
    suspects: [
      { word: 'GUITAR', statement: 'Six strings, held across the lap.' },
      { word: 'FIDDLE', statement: 'Played under the chin, bow in hand.' },
      { word: 'DRUM', statement: 'Skin stretched tight, struck with sticks.' },
    ],
  },
  {
    word: 'WINTER',
    definition: 'The season when the world puts on a white coat.',
    suspects: [
      { word: 'AUTUMN', statement: 'Leaves falling, harvest ending.' },
      { word: 'SPRING', statement: 'Buds opening after the cold.' },
      { word: 'WINTER', statement: 'Snow, frost, and long dark nights.' },
    ],
  },
];

/** Letters the rack may use as decoys: common letters, never the answer's own. */
export const DECOY_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
