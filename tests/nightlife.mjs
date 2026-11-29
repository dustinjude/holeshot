import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const source = new URL('../src/city/', import.meta.url);
const read = name => readFileSync(new URL(name, source), 'utf8');
const lines = Object.fromEntries(readdirSync(new URL('lines/', source)).filter(name => name.endsWith('.json'))
  .map(name => [name.slice(0, -5), JSON.parse(read('lines/' + name))]));
const city = read('city.js').split('root.addEventListener("click",')[0]
  .replace(/^\/\/@(\w+)$/gm, (_, name) => read(name + '.js'))
  .replace('/*@cast*/null', () => read('cast.json'))
  .replace('/*@lines*/null', () => JSON.stringify(lines));

function openCity(storage = new Map()) {
  const nodes = new Map();
  const root = {
    appendChild() {}, addEventListener() {},
    getElementById(id) {
      if (!nodes.has(id)) {
        const classes = new Set();
        nodes.set(id, {setAttribute() {}, querySelector() { return null; }, classList: {contains: name => classes.has(name), add: name => classes.add(name), remove: name => classes.delete(name)}});
      }
      return nodes.get(id);
    }
  };
  const window = {addEventListener() {}, HS: {info: () => ({round: 0, total: 9})}};
  runInNewContext(city + `
    window.test = {
      state: () => S, save, visit: (at, day, h) => Object.assign(S, {at, day, h}),
      actions: (prefix = 'The Waterline') => A().filter(a => a.ok && a.n.startsWith(prefix)),
      people: () => present(S.at).join(','), chat: talkTo,
      map: () => { mapView(); return $('map').innerHTML; },
      roomPhoto: () => sceneKeys(S.at, S.h, placeOpts(S.at))[0],
      panelPhoto: () => panelPic(modal.cur[3], S.h),
      heading: () => modal.cur[0], picture: () => $('sheet').innerHTML, choices: () => modal.ch.map(ch => ch[0]).join('|'),
      choose: label => {
        const ch = modal.ch.find(ch => ch[0] === label && !ch[2]);
        if (!ch) throw new Error('No available choice: ' + label);
        $('modal').classList.remove('show');
        if (ch[1]) ch[1]();
      }
    };
  })();`, {
    window,
    document: {addEventListener() {}, documentElement: {dataset: {}}, getElementById: () => ({dataset: {}, attachShadow: () => root, content: {cloneNode() {}}})},
    MutationObserver: class { observe() {} },
    localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)}
  });
  return window.test;
}

const chapter = (game, name, story = 'The Waterline') => {
  const title = story + ' · ' + name;
  const action = game.actions(story).find(action => action.n === title);
  assert.ok(action, `${title} is available`);
  action.fn();
  assert.equal(game.heading(), title);
};

for (const [route, ending, memory] of [
  ['public', 'Stay with her for a while', /read the shelter story/],
  ['private', 'Sit close and ask to take her hand', /taking her hand/],
  ['private', 'Sit with her and label the photographs', /put names to the shelter photographs/]
]) {
  test(`The Waterline: ${route} ending — ${ending}`, () => {
    const storage = new Map([['shc', JSON.stringify({day: 1, h: 22, at: 'club'})]]);
    let game = openCity(storage);
    assert.equal(game.actions().length, 0);
    game.visit('club', 2, 19);
    assert.equal(game.actions().length, 0);
    game.visit('club', 2, 20);
    chapter(game, 'A voice in the rain');
    game.choose('Next');
    assert.equal(game.state().f.waterline_tape, undefined);
    game.choose('Promise to take it straight to Nia');
    game.choose('Go on');
    assert.equal(game.actions().length, 0);
    game.save();

    game = openCity(storage);
    game.visit('bar', 3, 1);
    chapter(game, 'The other roll call');
    game.choose('Skip');
    game.choose('Promise the old tape stays private');
    game.choose('Go on');
    game.visit('club', 3, 21);
    assert.equal(game.actions().length, 0);
    game.visit('club', 3, 22);
    chapter(game, 'An open microphone');
    game.choose('Next');
    game.choose(route === 'public' ? 'Stand with her while she plays her statement' : 'Keep the tapes for the people on them');
    game.choose('Go on');
    assert.equal(game.state().f[`waterline_${route}`], 3);
    assert.equal(game.state().f[`waterline_${route === 'public' ? 'private' : 'public'}`], undefined);
    assert.equal(game.state().rep, route === 'public' ? 4 : 0);
    assert.ok(game.state().pp.sera.t > 50);
    assert.equal(game.actions().length, 0);

    game.visit('bar', 3, 23);
    assert.equal(game.actions().length, 0);
    game.visit(route === 'public' ? 'club' : 'bar', 4, 22);
    assert.equal(game.actions().length, 0);
    game.visit(route === 'public' ? 'bar' : 'club', 4, 22);
    chapter(game, route === 'public' ? 'The morning edition' : 'The empty floor');
    if (route === 'private') {
      game.choose('Next');
      assert.match(game.choices(), /ask to take her hand.*label the photographs/);
    }
    game.choose(ending);
    game.choose('Go on');
    const person = game.state().pp[route === 'public' ? 'nia' : 'sera'];
    assert.match(person.mem[0], memory);
    assert.equal(person.rom, 0);
    game.save();
    assert.equal(openCity(storage).actions().length, 0);
  });
}

test('Vesper Pier: map, hours, cast, paid shift and show', () => {
  const storage = new Map([['shc', JSON.stringify({day: 2, h: 20, at: 'vesper'})]]);
  let game = openCity(storage);
  const show = "Catch Jules's stage set", shift = 'Work a stage crew shift';
  assert.match(game.map(), /data-go="vesper"[^>]*aria-label="Go to Vesper Pier, closed"/);
  assert.equal(game.people(), '');
  assert.equal(game.actions(shift).length, 0);
  game.visit('vesper', 2, 21);
  assert.equal(game.people(), 'lydia,silas');
  assert.equal(game.actions(show).length, 0);
  const cash = game.state().cash;
  game.actions(shift)[0].fn();
  assert.equal(game.state().cash, cash + 65);
  assert.equal(game.state().pp.silas.met, 1);
  assert.equal(game.people(), 'lydia,jules,silas');
  assert.equal(game.roomPhoto(), 'vesper-night');
  game.actions(show)[0].fn();
  assert.equal(game.state().cash, cash + 50);
  assert.equal(game.state().pp.jules.rom, 0);
  assert.equal(game.panelPhoto(), 'stage-blue');
  assert.match(game.picture(), /#9ad7df.*Shot 1 \/ 3/);
  game.choose('Next');
  assert.equal(game.panelPhoto(), 'stage-amber');
  assert.match(game.picture(), /#ffc48f.*Shot 2 \/ 3/);
  game.choose('Next');
  assert.equal(game.panelPhoto(), 'stage-bow');
  assert.match(game.picture(), /class="cwho n1".*<b>Jules<\/b>.*Shot 3 \/ 3/);
  game.choose('Back to the floor');
  game.save();

  game = openCity(storage);
  game.visit('vesper', 3, 0);
  assert.equal(game.actions(show).length, 0);
  assert.equal(game.actions(shift).length, 0);
  game.visit('vesper', 3, 4);
  assert.equal(game.people(), '');
  game.visit('walk', 3, 17);
  assert.ok(game.people().split(',').includes('jules'));
  game.chat('jules');
  game.choose('Ask why she counts the brass breaks');
  game.choose('Admit you always clap in the wrong place');
  game.choose('Go on');
  assert.equal(game.state().pp.jules.met, 1);
  assert.ok(game.state().pp.jules.b > 5);
  game.visit('vesper', 3, 22);
  assert.equal(game.actions(show).length, 1);
  assert.equal(game.actions(shift).length, 1);
});

test('Vesper Pier: Jules has a separate, optional first date', () => {
  const game = openCity(new Map([['shc', JSON.stringify({day: 2, h: 22, at: 'vesper', pp: {jules: {met: 1, b: 42, rom: 1}}})]]));
  const date = game.actions('Ask Jules out')[0];
  assert.ok(date);
  date.fn();
  assert.equal(game.heading(), 'A first date');
  assert.match(game.choices(), /Ask if you can kiss her.*Stay a while and split the fries/);
  game.choose('Stay a while and split the fries');
  game.choose('Go on');
  assert.equal(game.state().pp.jules.rom, 2);
});

for (const [choice, flag] of [
  ['Back a benefit show, with no recording', 'vesper_benefit'],
  ['Back a private meeting with the whole crew', 'vesper_crew']
]) {
  test(`The House Cut: ${choice}`, () => {
    const game = openCity();
    game.visit('vesper', 2, 22);
    chapter(game, 'A camera at the door', 'The House Cut');
    game.choose('Go hear Jules out');
    game.choose('Go on');
    chapter(game, 'Between sets', 'The House Cut');
    game.choose('Ask if she wants to tell Lydia together');
    game.choose('Go on');
    chapter(game, 'Who gets a say', 'The House Cut');
    game.choose(choice);
    game.choose('Go on');
    assert.equal(game.state().f[flag], 2);
    assert.equal(game.actions('The House Cut').length, 0);
    game.visit('vesper', 3, 22);
    if (flag === 'vesper_benefit') {
      chapter(game, 'Pass the hat', 'The House Cut');
      game.choose('Stay for the curtain call');
      game.choose('Go on');
      assert.match(game.state().pp.jules.mem[0], /pier benefit/);
    } else {
      assert.equal(game.actions('The House Cut').length, 0);
      const cash = game.state().cash;
      game.actions('Work a stage crew shift')[0].fn();
      assert.equal(game.state().cash, cash + 75);
    }
  });
}
