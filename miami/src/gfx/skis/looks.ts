// Who rides what. Colours are as they would look in daylight, written the way a page writes them. The first one is the player.
export interface Look {
  name: string;
  number: number;
  hull: string;
  one: string;
  two: string; // the ski: its body, the broad stripes, the thin ones
  body: 'hero' | 'racer'; // whose body: the player's own, or a racer in a helmet
  kit: [string, string, string]; // the rider's clothes: cloth, first colour, second colour
  skin: number; // how dark the skin is, 0 to 1 (only seen where a racer shows any)
  sleeves: boolean; // long sleeves under the vest, or bare arms
  stout: number; // metres of flesh more or less than the model all over
}
// Names, numbers and the first two colours of the crew are the ones the racing game has always used; the rest is only how they are laid out here.
// They are real people, so all of them are covered from neck to glove and share one build: nothing here says what anybody looks like.
// `skin`, `sleeves` and `stout` are there for people who are made up.
export const LOOKS: Look[] = [
  {
    name: 'You',
    number: 40,
    hull: '#0b0b0d',
    one: '#10d4e8',
    two: '#ff2c9c',
    body: 'hero',
    kit: ['#141519', '#0fc3d6', '#f02a94'],
    skin: 0,
    sleeves: false,
    stout: 0,
  },
  {
    name: 'Vanjae',
    number: 116,
    hull: '#ff7a24',
    one: '#06202a',
    two: '#fcfdfb',
    body: 'racer',
    kit: ['#0c1a20', '#ff7a24', '#fcfdfb'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'Vaylon',
    number: 3,
    hull: '#1fb4ea',
    one: '#fcfdfb',
    two: '#06202a',
    body: 'racer',
    kit: ['#1a2328', '#1fb4ea', '#fcfdfb'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'Deven',
    number: 27,
    hull: '#8ad82a',
    one: '#06202a',
    two: '#fcfdfb',
    body: 'racer',
    kit: ['#101a14', '#8ad82a', '#fcfdfb'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'Garrett',
    number: 114,
    hull: '#8f6ff2',
    one: '#fcfdfb',
    two: '#1b1330',
    body: 'racer',
    kit: ['#17142a', '#8f6ff2', '#fcfdfb'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'Tory',
    number: 88,
    hull: '#ff3d98',
    one: '#fcfdfb',
    two: '#3a0a22',
    body: 'racer',
    kit: ['#1c1418', '#ff3d98', '#fcfdfb'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'Andre',
    number: 31,
    hull: '#1fd0a2',
    one: '#06202a',
    two: '#fcfdfb',
    body: 'racer',
    kit: ['#0d1c1c', '#1fd0a2', '#fcfdfb'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'JJ',
    number: 45,
    hull: '#f2f3f1',
    one: '#e4392c',
    two: '#1b1d20',
    body: 'racer',
    kit: ['#1b1d20', '#e4392c', '#f2f3f1'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'GJ',
    number: 96,
    hull: '#27343b',
    one: '#ffbe1a',
    two: '#e8eaea',
    body: 'racer',
    kit: ['#1d272c', '#ffbe1a', '#e8eaea'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'Chris',
    number: 46,
    hull: '#b8772a',
    one: '#fcfdfb',
    two: '#241606',
    body: 'racer',
    kit: ['#1a1510', '#c98a3e', '#fcfdfb'],
    skin: 0.4,
    sleeves: true,
    stout: 0,
  },
  // Kesia has another hull under her every time: what somebody stopped paying for. `number: 0` is no number at all. Her own clothes and shape come when Dustin has picked her.
  {
    name: 'kesia',
    number: 0,
    hull: '#ffc61a',
    one: '#14161a',
    two: '#fbfaf4',
    body: 'racer',
    kit: ['#20242b', '#3b424d', '#8a929c'],
    skin: 0.7,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'kesia-green',
    number: 0,
    hull: '#1f9e78',
    one: '#f4efe2',
    two: '#0f2a24',
    body: 'racer',
    kit: ['#20242b', '#3b424d', '#8a929c'],
    skin: 0.7,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'kesia-red',
    number: 0,
    hull: '#c8262e',
    one: '#f5f2ea',
    two: '#1a1114',
    body: 'racer',
    kit: ['#20242b', '#3b424d', '#8a929c'],
    skin: 0.7,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'kesia-purple',
    number: 0,
    hull: '#7a3fb8',
    one: '#e9dcff',
    two: '#22123a',
    body: 'racer',
    kit: ['#20242b', '#3b424d', '#8a929c'],
    skin: 0.7,
    sleeves: true,
    stout: 0,
  },
  {
    name: 'kesia-white',
    number: 0,
    hull: '#f1f1ee',
    one: '#c9ccd0',
    two: '#8f959c',
    body: 'racer',
    kit: ['#20242b', '#3b424d', '#8a929c'],
    skin: 0.7,
    sleeves: true,
    stout: 0,
  },
  // Nobody in particular: a grey ski, grey from neck to glove and no number. Always the last one. Any name that is not in this list gets it, so that nobody is ever seen in
  // the colours of one of the crew by mistake. The people of the bay whose looks Dustin has still to pick ride like this until then.
  {
    name: 'plain',
    number: 0,
    hull: '#59626b',
    one: '#262a30',
    two: '#c9ced3',
    body: 'racer',
    kit: ['#262a30', '#4a525d', '#99a1aa'],
    skin: 0.5,
    sleeves: true,
    stout: 0,
  },
];
/** The place of somebody in LOOKS by name. */
export const lookNamed = (name: string) => {
  const i = LOOKS.findIndex((l) => l.name === name);
  return i > 0 ? i : LOOKS.length - 1;
};
export const lookOf = (i: number) => (i === 0 ? LOOKS[0] : LOOKS[1 + ((Math.abs(i) - 1) % (LOOKS.length - 1))]);
/** What somebody wears who sits behind a rider. */
export const passenger = (name: string) => LOOKS[lookNamed(name)];
