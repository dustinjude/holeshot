// Where a rider and a ski meet, in the ski's own axes: x to the bow, y up, z to the right, metres, the craft's origin at zero.
// The hull is modelled to these numbers (tools/skis/hull.py reads this file) and the rider is posed to them, so the two can never drift apart.
export const FIT = {
  bars: { pivot: [0.47, 0.66, 0], axis: [-0.42, 0.9075, 0], turn: 0.4 }, // the steering column: a point on it, which way it leans, and how far the bars turn at full lock (radians)
  grip: { at: [0.318, 0.815, 0.335], out: [-0.13, -0.03, 0.991] }, // the middle of the right grip with the bars straight, and the way it points; the left one is its mirror picture
  foot: { floor: 0.052, ankle: [-0.3, 0.214, 0.365], toe: 0.13 }, // the mat, the right ankle at rest on it, and how far the toes turn out (radians)
  seat: { x: -0.44, y: 0.455 }, // the hollow of the seat: the lowest spot, where he sits at rest
  nozzle: { pivot: [-1.5, -0.165, 0], turn: 0.42 }, // where the steering nozzle hinges and how far it swings
};
