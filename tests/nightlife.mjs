import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const source = new URL('../src/city/', import.meta.url);
const read = name => readFileSync(new URL(name, source), 'utf8');
const lines = Object.fromEntries(readdirSync(new URL('lines/', source)).filter(name => name.endsWith('.json'))
  .map(name => [name.slice(0, -5), JSON.parse(read('lines/' + name))]));
const city = read('city.js').split('root.addEventListener("click",')[0]
  .replace(/^\/\/@([\w-]+)$/gm, (_, name) => read(name + '.js'))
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
      people: () => present(S.at).join(','), chat: talkTo, face: key => face(key, 'flat', 64),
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

test('every named city character has a bundled portrait, with the drawn mode still available', () => {
  const storage = new Map();
  const game = openCity(storage);
  for (const key of [...Object.keys(JSON.parse(read('cast.json'))), 'vance', 'ia']) {
    const image = readFileSync(new URL(`portraits/${key}.webp`, source));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP', key);
    assert.match(game.face(key), new RegExp(`cast-portraits/${key}\\.webp`));
    storage.set('shc.photo', '0');
    assert.match(game.face(key), /<svg /);
    storage.delete('shc.photo');
  }
});

for (const [key, at, hour, offHour, cashChanges, trustUp] of [
  ['odette', 'vesper', 23, 22, [0, 45], [true, false]],
  ['imani', 'lake', 8, 11, [0, 0], [true, false]],
  ['celeste', 'walk', 16, 14, [0, 0], [true, true]]
]) {
  for (const branch of [0, 1]) test(`${key}: branch ${branch + 1} follows the player to their next visit`, () => {
    const day = 2, storage = new Map([['shc', JSON.stringify({day, h: hour, at})]]);
    let game = openCity(storage);
    game.visit(at, day, offHour);
    assert.ok(!game.people().split(',').includes(key));
    game.visit(at, day, hour);
    assert.ok(game.people().split(',').includes(key));
    game.chat(key);
    assert.equal(game.state().pp[key].met, 1);
    assert.match(game.picture(), new RegExp(`data-cast="${key}"`));
    const [initial, ...followUps] = lines[key].chats;
    const beforeCash = game.state().cash, beforeTrust = game.state().pp[key].t, choiceDay = game.state().day;
    game.choose(initial.ask);
    game.choose(initial.opts[branch].t);
    game.choose('Go on');
    assert.equal(game.state().cash, beforeCash + cashChanges[branch]);
    assert.equal(game.state().pp[key].t > beforeTrust, trustUp[branch]);
    assert.equal(game.state().f[initial.opts[branch].fx.flag], choiceDay);
    game.save();
    game = openCity(storage);
    game.visit(at, choiceDay + 1, hour);
    game.chat(key);
    assert.ok(game.choices().split('|').includes(followUps[branch].ask));
    assert.ok(!game.choices().split('|').includes(followUps[1 - branch].ask));
    assert.ok(!game.choices().split('|').includes(initial.ask));
    game.choose(followUps[branch].ask);
    game.choose(followUps[branch].opts.at(-1).t);
    assert.ok(game.state().pp[key].cs.includes(followUps[branch].id));
  });
}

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

test('Vesper Pier: the rehearsal reference board can browse all three bundled full-body photos', () => {
  const game = openCity();
  const label = 'Rehearse the lights with Jules';
  game.visit('vesper', 2, 21);
  assert.equal(game.actions(label).length, 0);
  game.visit('vesper', 2, 22);
  game.actions(label)[0].fn();
  game.choose('Open cast reference board');
  assert.equal(game.heading(), 'Cast reference board');
  assert.match(game.picture(), /src="\.\/cast-references\/jules-stage\.webp"/);
  game.choose('Pier · Swim look');
  assert.match(game.picture(), /src="\.\/cast-references\/pier-swim\.webp"/);
  game.choose('Boardwalk · Active look');
  assert.match(game.picture(), /src="\.\/cast-references\/boardwalk-active\.webp"/);
  for (const file of ['jules-stage.webp', 'pier-swim.webp', 'boardwalk-active.webp']) {
    assert.equal(readFileSync(new URL('references/' + file, source)).toString('ascii', 8, 12), 'WEBP');
  }
  game.choose('Back to rehearsal');
  game.choose('Leave backstage');
  game.visit('vesper', 3, 4);
  assert.equal(game.actions(label).length, 0);
});

test('Vesper Pier: cue feedback, practice score, and replay without spending time or cash', () => {
  const game = openCity();
  game.visit('vesper', 2, 23);
  const before = JSON.stringify(game.state());
  game.actions('Rehearse the lights with Jules')[0].fn();
  game.choose('Take the board');
  game.choose('Amber special');
  assert.equal(game.heading(), 'Missed cue');
  assert.match(game.picture(), /cast-amber/);
  game.choose('Next cue');
  assert.match(game.picture(), /Cue 2 \/ 3 · Blue wash/);
  game.choose('Amber special');
  assert.equal(game.heading(), 'Cue called');
  game.choose('Next cue');
  game.choose('Blackout');
  game.choose('See the cue sheet');
  assert.match(game.picture(), /2 \/ 3 cues hit/);
  game.choose('Rehearse again');
  game.choose('Take the board');
  game.choose('Blue wash');
  game.choose('Next cue');
  game.choose('Amber special');
  game.choose('Next cue');
  game.choose('Blackout');
  game.choose('See the cue sheet');
  assert.match(game.picture(), /3 \/ 3 cues hit/);
  assert.equal(JSON.stringify(game.state()), before);
});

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
  assert.equal(game.people(), 'lydia,jules,silas,odette');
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

function houseDeal(game) {
  game.visit('vesper', 2, 22);
  chapter(game, 'A camera at the door', 'The House Cut');
  game.choose('Go hear Jules out');
  game.choose('Go on');
  chapter(game, 'Between sets', 'The House Cut');
  game.choose('Ask if she wants to tell Lydia together');
  game.choose('Go on');
  chapter(game, 'Who gets a say', 'The House Cut');
}

const benefitChoice = 'Front the money for a public benefit · $80';

test('The House Cut: a public benefit costs money and keeps standard shift pay', () => {
  const game = openCity();
  houseDeal(game);
  const cash = game.state().cash;
  game.choose(benefitChoice);
  game.choose('Go on');
  assert.equal(game.state().cash, cash - 80);
  assert.equal(game.state().rep, 4);
  assert.equal(game.state().f.vesper_benefit, 2);
  assert.equal(game.actions('The House Cut').length, 0);
  game.visit('vesper', 3, 22);
  chapter(game, 'Pass the hat', 'The House Cut');
  game.choose('Stay for the curtain call');
  game.choose('Go on');
  assert.match(game.state().pp.jules.mem[0], /pier benefit/);
  game.actions('Work a stage crew shift')[0].fn();
  assert.equal(game.state().cash, cash - 80 + 65);
});

test('The House Cut: the crew can still negotiate when you cannot afford a benefit', () => {
  const game = openCity(new Map([['shc', JSON.stringify({cash: 79})]]));
  houseDeal(game);
  const trust = game.state().pp.jules.t;
  assert.throws(() => game.choose(benefitChoice), /No available choice/);
  game.choose('Open the books and keep it in the crew');
  game.choose('Go on');
  assert.equal(game.state().f.vesper_crew, 2);
  assert.equal(game.state().pp.jules.t, trust - 5);
  assert.equal(game.state().cash, 79);
  game.visit('vesper', 3, 22);
  assert.equal(game.actions('The House Cut').length, 0);
  game.actions('Work a stage crew shift')[0].fn();
  assert.equal(game.state().cash, 154);
});

for (const donate of [true, false]) {
  test(`The House Cut: sponsor deal and ${donate ? 'give up' : 'keep'} the fee after reloading`, () => {
    const storage = new Map();
    let game = openCity(storage);
    houseDeal(game);
    const cash = game.state().cash, trust = game.state().pp.jules.t;
    game.choose('Sell the sign and take the $180 fee');
    game.choose('Go on');
    assert.equal(game.state().cash, cash + 180);
    assert.equal(game.state().pp.jules.t, trust - 18);
    assert.equal(game.state().f.vesper_sponsor, 2);
    assert.equal(game.actions('The House Cut').length, 0);
    game.save();

    game = openCity(storage);
    game.visit('vesper', 3, 22);
    chapter(game, 'The name on the door', 'The House Cut');
    game.choose(donate ? "Put your fee in the crew's emergency fund · $180" : 'Keep the money and tell her why');
    game.choose('Go on');
    assert.equal(game.state().pp.jules.t, trust - (donate ? 10 : 24));
    assert.equal(game.actions('The House Cut').length, 0);
    game.actions('Work a stage crew shift')[0].fn();
    assert.equal(game.state().cash, cash + 90 + (donate ? 0 : 180));
  });
}
