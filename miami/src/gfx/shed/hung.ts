// Which parts hang on the wall of the shed. The shop says so whenever something is bought or put on, and gfx/shed.ts shows it. No page and no picture is needed to say it.
export const HUNG = { keys: ['wheel-1', 'wheel0', 'plate-1', 'plate1'] as string[], turn: 0 };
export function hang(keys: string[]) { if (keys.join() === HUNG.keys.join()) return; HUNG.keys = keys; HUNG.turn++; }
