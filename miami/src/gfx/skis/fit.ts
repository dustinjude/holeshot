// Where a rider and a ski meet, in the ski's own axes: x to the bow, y up, z to the right, metres, the craft's origin at zero.
// The hull is modelled to these numbers (tools/skis/hull.py reads this file) and the rider is posed to them, so the two can never drift apart.
export const FIT = {
  bars: { pivot: [.47, .66, 0], axis: [-.42, .9075, 0], turn: .40 },     // the steering column: a point on it, which way it leans, and how far the bars turn at full lock (radians)
  grip: { at: [.318, .815, .335], out: [-.13, -.03, .991] },              // the middle of the right grip with the bars straight, and the way it points; the left one is its mirror picture
  foot: { floor: .052, ankle: [-.30, .214, .365], toe: .13 },            // the mat, the right ankle at rest on it, and how far the toes turn out (radians)
  seat: { x: -.44, y: .455 },                                             // the hollow of the seat: the lowest spot, where he sits at rest
  nozzle: { pivot: [-1.50, -.165, 0], turn: .42 },                         // where the steering nozzle hinges and how far it swings
};
