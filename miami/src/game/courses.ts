// Where the races run. A course is a ring of buoys: the way it turns at each one says which side to pass, so the points are all there is to write down.
// Straight from one buoy to the next there must be open water; test/lap.ts checks that.
export interface Course { key: string; name: string; about: string; laps: number; line: [x: number, z: number][] }

export const COURSES: Course[] = [
  // In the open bay in front of the finance district: three quick bends, a hairpin, and a run back with the towers ahead.
  { key: 'bay', name: 'Bay sprint', about: 'Three tight laps in front of downtown', laps: 3,
    line: [[-905, 640], [-1040, 560], [-1120, 700], [-1010, 800], [-1085, 930], [-930, 985], [-800, 880], [-860, 760], [-735, 690]] },
  // Along the port, out through the cut between the jetties, round in the ocean swell, and home behind the island to the towers.
  { key: 'ocean', name: 'Out to the ocean', about: 'One long lap: past the port, through the cut, round the island', laps: 1,
    line: [[-600, 640], [330, 560], [980, 530], [1500, 765], [1900, 840], [1760, 1240], [1060, 1290], [700, 1090], [380, 800]] },
];
