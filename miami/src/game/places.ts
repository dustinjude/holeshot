// Good places to be put down on the water: metres east and south of the middle of the map, and a heading in degrees.
export const PLACES: { key: string; name: string; at: [x: number, z: number, heading: number] }[] = [
  { key: 'downtown', name: 'Downtown', at: [-838, 662, 198] },
  { key: 'islands', name: 'Island homes', at: [-225, -672, 270] },
  { key: 'port', name: 'The port', at: [-605, -214, 197] },
  { key: 'marina', name: 'Marina', at: [620, 120, 40] },
  { key: 'cut', name: 'The cut', at: [700, 430, 22] },
  { key: 'ocean', name: 'Open ocean', at: [1922, 300, 60] },
  { key: 'beach', name: 'The beach', at: [1560, -600, 265] },
  { key: 'river', name: 'River mouth', at: [-1330, 250, 190] },
  { key: 'mangroves', name: 'Mangroves', at: [-620, 1500, 45] },
];
/** The first ride of all: toward the evening sun, under two bridges, round the end of the port and along the towers to where the crew rides. The marker leads from one to the next.
 *  `r` is how near counts as reached: small between the posts of a bridge, where turning off early would mean hitting one. */
export const FIRST: { x: number; z: number; r: number; word: string }[] = [
  { x: -893, z: -303, r: 25, word: 'Under the bridge' },
  { x: -1194, z: -412, r: 45, word: 'Round the port' },
  { x: -1285, z: -245, r: 12, word: 'Under the next one' },
  { x: -1272, z: -150, r: 45, word: 'Past downtown' },
  { x: -1190, z: 90, r: 45, word: 'Past downtown' },
  { x: -960, z: 430, r: 45, word: 'To the crew' },
];
