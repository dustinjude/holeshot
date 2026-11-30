import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import {Script} from 'node:vm';

const source = new URL('../src/city/', import.meta.url);
const read = name => readFileSync(new URL(name, source), 'utf8');
const lines = Object.fromEntries(readdirSync(new URL('lines/', source)).filter(name => name.endsWith('.json'))
  .map(name => [name.slice(0, -5), JSON.parse(read('lines/' + name))]));
const city = read('city.js').split('root.addEventListener("click",')[0]
  .replace(/^\/\/@([\w-]+)$/gm, (_, name) => read(name + '.js'))
  .replace('/*@cast*/null', () => read('cast.json'))
  .replace('/*@lines*/null', () => JSON.stringify(lines));
const script = new Script(city + `
  window.test = {
    state:S, active:()=>roadRun, step:getawayStep, scenario:getawayState,
    move:direction=>{const outcome=getawayStep(roadRun,direction);if(outcome!=="driving"&&outcome!=="blocked"){
      $("modal").classList.remove("show");settleGetaway(outcome)
    }return outcome},
    offer:()=>A().find(action=>action.n==="Behind the Wheel"),
    sheet:() => $("sheet").innerHTML,
    choose:label=>{const choice=modal.ch.find(option=>option[0]===label);$("modal").classList.remove("show");choice[1]?.()}
  };
})();`);

function openCity(overrides = {}) {
  const nodes = new Map();
  const root = {appendChild() {}, addEventListener() {}, getElementById(id) {
    if (!nodes.has(id)) {
      const classes = new Set();
      nodes.set(id, {focus() {}, querySelector() { return null; },
        classList: {add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name)}});
    }
    return nodes.get(id);
  }};
  const window = {addEventListener() {}, HS: {info: () => ({round: 0, total: 9})}};
  const document = {addEventListener() {}, documentElement: {dataset: {}}, getElementById: () => ({dataset: {}, attachShadow: () => root, content: {cloneNode() {}}})};
  const localStorage = {getItem: key => key === 'shc' ? JSON.stringify({at: 'docks', h: 20, ...overrides}) : null};
  script.runInNewContext({window, document, localStorage, MutationObserver: class {observe() {}}});
  return window.test;
}

const start = (game, label) => {
  game.offer().fn();
  game.choose(label);
};
const play = (game, route) => route.split(' ').map(direction => game.move(direction)).at(-1);

test('Street job only opens during dock hours and requires energy, not a truck', () => {
  assert.equal(openCity({h: 19}).offer(), undefined);
  assert.equal(openCity({h: 4}).offer(), undefined);
  assert.equal(openCity({at: 'home'}).offer(), undefined);
  assert.equal(openCity({en: 24}).offer().ok, false);
  const game = openCity();
  assert.equal(game.state.car, 0);
  start(game, 'Drive the quick drop');
  assert.equal(game.state.h, 22);
  assert.equal(game.state.en, 62);
  assert.match(game.sheet(), /Reach the drop.*12 moves left/);
  assert.equal(game.move('west'), 'blocked');
  assert.equal(game.active().turn, 0);
  assert.equal(play(game, 'east east east east south south east east'), 'delivered');
  assert.deepEqual([game.state.cash, game.state.rep, game.state.heat], [380, 2, 6]);
  assert.equal(game.active(), null);
});

test('Double load requires the second box and pays the higher reward', () => {
  const game = openCity({day: 2});
  start(game, 'Take the double load');
  assert.match(game.sheet(), /Pick up the second box/);
  assert.equal(game.active().patrols.length, 2);
  assert.equal(play(game, 'north south east east south east'), 'driving');
  assert.equal(game.active().pickup, null);
  assert.equal(play(game, 'east south east east'), 'delivered');
  assert.deepEqual([game.state.cash, game.state.rep, game.state.heat], [560, 4, 12]);
});

test('Being caught, missing the drop, and abandoning have distinct consequences', () => {
  const caught = openCity({cash: 40});
  start(caught, 'Drive the quick drop');
  assert.equal(play(caught, 'south south east'), 'caught');
  assert.deepEqual([caught.state.cash, caught.state.rep, caught.state.heat], [0, 0, 15]);
  const late = openCity();
  start(late, 'Drive the quick drop');
  assert.equal(play(late, 'north north south north south north south north south north south south'), 'late');
  assert.deepEqual([late.state.cash, late.state.rep, late.state.heat], [200, 0, 8]);
  const quit = openCity();
  start(quit, 'Take the double load');
  quit.choose('Abandon the car');
  assert.equal(quit.active(), null);
  assert.deepEqual([quit.state.cash, quit.state.rep, quit.state.heat], [200, 0, 4]);
});

test('Both shifts stay winnable with reinforcements', () => {
  const game = openCity();
  for (const [day, route, moves] of [
    [1, 'quick', 'east east east east south south east east'],
    [2, 'quick', 'north north south south east east north north east east east east'],
    [1, 'double', 'south north north south east east east north east north east east'],
    [2, 'double', 'north south east east south east east south east east']
  ]) {
    const run = game.scenario(route, day, 60);
    assert.equal(run.patrols.length, 2);
    assert.equal(moves.split(' ').map(direction => game.step(run, direction)).at(-1), 'delivered');
  }
});
