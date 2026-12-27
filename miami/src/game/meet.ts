// Saturday's meeting: two motos on one course, points for each, and the second one decides a tie. It only counts; the racing itself is racing.ts.
export const POINTS = [25, 20, 16, 13, 11, 9, 7], PURSE = [1200, 700, 450, 300, 150, 150, 150];

export interface Sum { name: string; places: number[]; points: number }
/** The table after the motos so far. Each moto is the names from first to last; whoever is missing from one gets nothing for it. */
export function overall(motos: string[][]): Sum[] {
  const names = [...new Set(motos.flat())];
  const sums = names.map(name => {
    const places = motos.map(m => m.indexOf(name) + 1);
    return { name, places, points: places.reduce((a, p) => a + (p ? POINTS[p - 1] ?? 0 : 0), 0) };
  });
  const last = (s: Sum) => s.places[s.places.length - 1] || 99;
  return sums.sort((a, b) => b.points - a.points || last(a) - last(b));
}
