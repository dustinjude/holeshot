// The invented people of the bay. Somebody he has not met yet goes by what can be seen from the water: "Yellow ski", "Patrol". The name comes with the first meeting.
// The real crew is not in here: they race, and nothing is ever written for them.
export interface Somebody {
  name: string;                               // as he knows them once they have met
  before: string;                             // until then
  hue: string;                                // the colour of their name on the screen
}
/** What each part of the week is called in the menu. */
export const PARTS: Record<string, string> = {
  start: 'Thursday, the first ride', crew: 'Thursday, the crew', round: 'Thursday, an engine with nobody at it', grey: 'Thursday, the grey boat', home: 'Thursday, home',
  dusk: 'Thursday, the strip', ship: 'Thursday, the ship leaves', nine: 'Thursday, home for the night',
  friday: 'Friday night', white: 'Friday night, the white boat', midnight: 'Friday, midnight', 'moto-1': 'Saturday, moto 1', 'moto-2': 'Saturday, moto 2', blanket: 'Saturday night',
  eggs: 'Sunday morning', sheet: 'Sunday evening', monday: 'Monday, 4:58', done: 'The story stops here for now. The bay is yours.',
};
export const PEOPLE: Record<string, Somebody> = {
  kesia: { name: 'Kesia', before: 'Yellow ski', hue: '#ffd76a' },
  linwood: { name: 'Linwood', before: 'Patrol', hue: '#8fc2ff' },
  philomene: { name: 'Philomène', before: 'Tow boat', hue: '#ffb257' },
  renan: { name: 'Renan', before: 'White boat', hue: '#ff9fc4' },
};
