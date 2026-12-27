// The invented people of the bay. Somebody he has not met yet goes by what can be seen from the water: "Yellow ski", "Patrol". The name comes with the first meeting.
// The real crew is not in here: they race, and nothing is ever written for them.
export interface Somebody {
  name: string;                               // as he knows them once they have met
  before: string;                             // until then
  hue: string;                                // the colour of their name on the screen
}
export const PEOPLE: Record<string, Somebody> = {
  kesia: { name: 'Kesia', before: 'Yellow ski', hue: '#ffd76a' },
  linwood: { name: 'Linwood', before: 'Patrol', hue: '#8fc2ff' },
  philomene: { name: 'Philomène', before: 'Tow boat', hue: '#ffb257' },
  renan: { name: 'Renan', before: 'White boat', hue: '#ff9fc4' },
};
