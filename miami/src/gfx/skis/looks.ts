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
];
/** The place of somebody in LOOKS by name: one of the crew, or, after them, the invented people of the bay. */
export const lookNamed = (name: string) => Math.max(1, LOOKS.findIndex(l => l.name === name));
export const lookOf = (i: number) => (i === 0 ? LOOKS[0] : LOOKS[1 + ((Math.abs(i) - 1) % (LOOKS.length - 1))]);
