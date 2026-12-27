// Good places to be put down on the water: metres east and south of the middle of the map, and a heading in degrees.
export const PLACES: { key: string; name: string; at: [x: number, z: number, heading: number] }[] = [
  { key: 'downtown', name: 'Downtown', at: [-838, 662, 198] },
  { key: 'islands', name: 'Island homes', at: [-215, -640, 270] },
  { key: 'port', name: 'The port', at: [-600, -230, 205] },
  { key: 'marina', name: 'Marina', at: [700, 250, 60] },
  { key: 'cut', name: 'The cut', at: [700, 430, 22] },
  { key: 'ocean', name: 'Open ocean', at: [1900, 300, 60] },
  { key: 'beach', name: 'The beach', at: [1560, -600, 265] },
  { key: 'river', name: 'River mouth', at: [-1330, 250, 190] },
  { key: 'mangroves', name: 'Mangroves', at: [-620, 1500, 45] },
];
