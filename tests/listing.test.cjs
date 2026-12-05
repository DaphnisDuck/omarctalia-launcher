const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const m = require('../MenuModel.js');
const check = require('../PolicyCheck.js');
const listing = require('../Listing.js');

const scope = vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve('../MenuDescriptions.js'), 'utf8'), scope);
const describe = scope.describe;
const helpers = {model: m, describe, calculate: require('../Calculator.js').calculate,
                 normalizeUrl: require('../UrlSearch.js').normalize};
const policy = JSON.parse(fs.readFileSync(require.resolve('../CommandPolicy.json'), 'utf8'));
const snapshot = JSON.parse(fs.readFileSync(require.resolve('./fixtures/listings-omarchy-4.5.0-3.json'), 'utf8'));
const parse = value => m.parseMenuJsonc(JSON.stringify(value));
const GUEST = '12345678-1234-1234-1234-123456789abc';

// The catalog state the snapshot was recorded with: the saved Omarchy 4.5 menu,
// two apps, two font choices, fixed condition answers and one virtual machine.
function recordedState() {
  const merged = m.mergeMenuSources(m.parseMenuJsonc(fs.readFileSync(require.resolve('./fixtures/omarchy-menu-4.5.0-3.jsonc'), 'utf8')), [], check.effectiveRow);
  let state = check.checkMenu(merged.items, merged.itemOrder, policy, merged.items);
  const apps = require('../AppCatalog.js');
  const appRows = apps.rows(apps.plan([{entry: {id: 'chromium', name: 'Chromium'}}, {entry: {id: 'kitty', name: 'Kitty'}}]).candidates, null).rows;
  state = m.mergeAppRows(state.items, state.itemOrder, appRows);
  state = m.swapProviderRows(state.items, state.itemOrder, 'appearance.font',
    m.providerRows('Fira Code\tFira Code\tJetBrains Mono\nJetBrains Mono\tJetBrains Mono\tJetBrains Mono', 'appearance.font', 'fonts'));
  const answers = {when: {}, checked: {}, disabled: {}};
  for (const id of state.itemOrder) {
    const row = state.items[id];
    if (row.when) answers.when[id] = id !== 'system.hibernate';
    if (row.checked) answers.checked[id] = id === 'setup.default.browser.brave';
    if (row.disabled) answers.disabled[id] = id === 'install.terminal.kitty';
  }
  const machines = [{id: 'vm:qemu:///system:' + GUEST, kind: 'vm', name: 'Test Guest', uuid: GUEST, uri: 'qemu:///system', state: 'Stopped'}];
  return {items: state.items, itemOrder: state.itemOrder, answers, machines};
}
const list = (state, menu, query) => listing.build(Object.assign({}, state, {activeMenu: menu, query}), helpers);
const ids = (state, menu, query) => list(state, menu, query).map(r => r.id);
const catalogOf = state => ({model: m, items: state.items, itemOrder: state.itemOrder, when: state.answers.when});
const shown = (state, id) => listing.isShown(catalogOf(state), state.items[id]);
const withAnswers = (state, kind, values) => Object.assign({}, state, {answers: Object.assign({}, state.answers, {[kind]: values})});

const FIELDS = ['id', 'name', 'kind', 'comment', 'glyph', 'icon', 'iconFont', 'target', 'appId', 'action', 'url', 'uuid', 'uri', 'value'];
const shape = result => Object.assign(Object.fromEntries(FIELDS.map(f => [f, result[f] || ''])),
                                      {disabled: Boolean(result.disabled), request: result.request});

test('Listings match those recorded from the v1.6.0 launcher, with Requests in 1.6.1 shapes', () => {
  const state = recordedState();
  assert.equal(snapshot.scenarios.length, 29);
  for (const scenario of snapshot.scenarios)
    assert.deepEqual(list(state, scenario.menu, scenario.query).map(shape), scenario.results, `${scenario.menu} ${JSON.stringify(scenario.query)}`);
});

// The rows below make blocked and hidden menus with no other way to see them.
const entryFor = (id, whenText) => ({actionText: whenText ? '' : 'run ' + id, whenText: whenText || '', checkedText: '', provider: '',
                                     argv: whenText ? null : ['/usr/bin/run', id], when: whenText ? {type: 'exit', argv: ['/usr/bin/true']} : null, checked: null});
function stateFor(rows, approved, guarded = [], when = {}) {
  const merged = m.mergeMenuSources(parse(rows), [], check.effectiveRow);
  const entries = Object.fromEntries(approved.map(id => [id, entryFor(id)]).concat(guarded.map(id => [id, entryFor(id, 'check ' + id)])));
  const judged = check.checkMenu(merged.items, merged.itemOrder, entries);
  return {items: judged.items, itemOrder: judged.itemOrder, answers: {when, checked: {}, disabled: {}}, machines: []};
}

test('a Blocked row hides everything beneath it, in browsing and in search', () => {
  const state = stateFor({sub: {label: 'Sub', provider: 'unapproved'}, 'sub.x': {label: 'Inner', action: 'run sub.x'},
                          other: {label: 'Other', action: 'run other'}}, ['sub.x', 'other']);
  assert.equal(state.items['sub.x'].policyBlocked, false);
  assert.deepEqual(ids(state, 'root', ''), ['other']);
  assert.deepEqual(ids(state, 'root', 'inner'), []);
  assert.equal(shown(state, 'sub.x'), false);
});

test('a link to a blocked menu is hidden (it led to an empty menu in v1.6.0)', () => {
  const rows = {sub: {label: 'Sub', provider: 'unapproved'}, go: {label: 'Go', target: 'sub'}, hop: {label: 'Hop', target: 'go'},
                ok: {label: 'Ok'}, 'ok.x': {label: 'X', action: 'run ok.x'}, fine: {label: 'Fine', target: 'ok'}};
  const state = stateFor(rows, ['ok.x']);
  assert.deepEqual(ids(state, 'root', ''), ['ok', 'fine']);
  for (const id of ['go', 'hop']) assert.equal(shown(state, id), false, id);
});

// Cases A and B: the destination menu itself looks fine, but a menu above it is not shown.
test('a link to a submenu of a blocked menu is hidden', () => {
  const rows = {blk: {label: 'Blocked', provider: 'unapproved'}, 'blk.sub': {label: 'Sub'}, 'blk.sub.x': {label: 'X', action: 'run blk.sub.x'},
                go: {label: 'Go', target: 'blk.sub'}, hop: {label: 'Hop', target: 'go'}};
  const state = stateFor(rows, ['blk.sub.x']);
  assert.equal(state.items['blk.sub'].policyBlocked, false);
  assert.equal(listing.visibleHere(catalogOf(state), state.items['blk.sub']), true);
  for (const id of ['blk.sub', 'go', 'hop']) assert.equal(shown(state, id), false, id);
  assert.deepEqual(ids(state, 'root', ''), []);
  assert.deepEqual(ids(state, 'root', 'go'), []);
});

test('a link to a submenu of a menu hidden by its when condition is hidden, and shown once it holds', () => {
  const rows = {hid: {label: 'Hidden', when: 'check hid'}, 'hid.sub': {label: 'Sub'}, 'hid.sub.x': {label: 'X', action: 'run hid.sub.x'},
                go: {label: 'Go', target: 'hid.sub'}};
  const hidden = stateFor(rows, ['hid.sub.x'], ['hid'], {hid: false});
  assert.equal(hidden.items.hid.policyBlocked, false);
  for (const id of ['hid', 'hid.sub', 'go']) assert.equal(shown(hidden, id), false, id);
  assert.deepEqual(ids(hidden, 'root', ''), []);
  const allowed = stateFor(rows, ['hid.sub.x'], ['hid'], {hid: true});
  assert.deepEqual(ids(allowed, 'root', ''), ['hid', 'go']);
  assert.deepEqual(list(allowed, 'root', '').find(r => r.id === 'go').request, {type: 'enter', menu: 'hid.sub'});
});

test('a link\'s enter Request names the final menu, not the next link', () => {
  const rows = {ok: {label: 'Ok'}, 'ok.x': {label: 'X', action: 'run ok.x'}, go: {label: 'Go', target: 'ok'}, hop: {label: 'Hop', target: 'go'}};
  const state = stateFor(rows, ['ok.x']);
  assert.equal(listing.linkDestination(catalogOf(state), state.items.hop).id, 'ok');
  const requests = Object.fromEntries(list(state, 'root', '').map(r => [r.id, r.request]));
  assert.deepEqual(requests, {ok: {type: 'enter', menu: 'ok'}, go: {type: 'enter', menu: 'ok'}, hop: {type: 'enter', menu: 'ok'}});
  // Saved menus with link cycles are rejected on load; a cycle still leads nowhere here.
  const loop = {a: {id: 'a', parent: 'root', kind: 'link', target: 'b'}, b: {id: 'b', parent: 'root', kind: 'link', target: 'a'}};
  const loopCatalog = {model: m, items: loop, itemOrder: ['a', 'b'], when: {}};
  assert.equal(listing.linkDestination(loopCatalog, loop.a), null);
  assert.equal(listing.isShown(loopCatalog, loop.a), false);
});

test('a chain of links is visible only while the `when` of the menu it reaches holds', () => {
  const g = m.mergeMenuSources(parse({a: {target: 'b'}, b: {target: 'c'}, c: {provider: 'apps', when: 'true'}}), []);
  const chain = when => ({model: m, items: g.items, itemOrder: g.itemOrder, when});
  assert.equal(listing.visibleHere(chain({c: true}), g.items.a), true);
  assert.equal(listing.visibleHere(chain({c: false}), g.items.a), false);
});

test('each Result asks for exactly one typed Request, and Disabled rows ask for nothing', () => {
  assert.equal(listing.requestFor({kind: 'action', id: 'x', disabled: true}), null);
  assert.equal(listing.requestFor({kind: 'calculator-error'}), null);
  assert.deepEqual(listing.requestFor({kind: 'action', id: 'appearance.font.x', action: '', choice: {provider: 'fonts', value: 'Fira Code'}}),
                   {type: 'broker', mode: 'fonts', value: 'Fira Code'});
  assert.deepEqual(listing.requestFor({kind: 'action', id: 'system.reboot', action: 'omarchy-system reboot'}),
                   {type: 'broker', mode: 'action', value: 'system.reboot'});
  assert.deepEqual(listing.requestFor({kind: 'menu', id: 'learn'}, 'learn'), {type: 'enter', menu: 'learn'});
  assert.deepEqual(listing.requestFor({kind: 'link', id: 'go', target: 'hop'}, 'learn'), {type: 'enter', menu: 'learn'});
  const kinds = new Set(snapshot.scenarios.flatMap(s => s.results.map(r => r.request && [r.request.type, r.request.mode || ''].join(':'))));
  for (const kind of ['enter:', 'copy:', 'broker:action', 'broker:app', 'broker:url', 'broker:fonts', 'vm-open:']) assert.ok(kinds.has(kind), kind);
});

// Moved from tests/UiChecks.qmlpart: what the Listing holds for a menu and search.
test('search lists apps before Menu rows that match as well', () => {
  const state = recordedState();
  state.items = Object.assign({}, state.items, {about: Object.assign({}, state.items.about, {description: 'Chromium details'})});
  const results = list(state, 'root', 'chromium');
  assert.equal(results[0].kind, 'app');
  assert.deepEqual(results[0].request, {type: 'broker', mode: 'app', value: 'chromium'});
  assert.ok(results.some(r => r.id === 'about' && r.kind === 'action'));
  const upper = list(state, 'root', 'CHROMIUM').find(r => r.appId === 'chromium');
  assert.ok(upper.comment.indexOf('Apps') === 0, 'app search breadcrumb: ' + upper.comment);
});

test('search covers the active menu and those beneath it only, with a breadcrumb comment', () => {
  const state = recordedState();
  const screenshot = list(state, 'root', 'screenshot').find(r => r.id === 'trigger.capture.screenshot');
  assert.equal(screenshot.comment, 'Trigger › Capture · ' + describe(state.items['trigger.capture.screenshot']));
  assert.deepEqual(screenshot.request, {type: 'broker', mode: 'action', value: 'trigger.capture.screenshot'});
  assert.deepEqual(ids(state, 'learn', 'screenshot'), []);
  assert.ok(ids(state, 'trigger', 'screenshot').includes('trigger.capture.screenshot'));
  assert.deepEqual(list(state, 'root', 'capture').find(r => r.id === 'trigger.capture').request, {type: 'enter', menu: 'trigger.capture'});
});

test('a Menu row whose when condition is false or unanswered is not listed', () => {
  const state = recordedState();
  const listed = when => ids(withAnswers(state, 'when', when), 'root', 'fingerprint').includes('setup.security.fingerprint');
  assert.equal(listed({'setup.security.fingerprint': true}), true);
  assert.equal(listed({'setup.security.fingerprint': false}), false);
  assert.equal(listed({}), false);
});

test('virtual machines are listed by search at Home and in Apps only, with a verb for their state', () => {
  const state = recordedState();
  const [guest] = list(state, 'root', 'test guest');
  assert.equal(guest.kind, 'vm');
  assert.equal(guest.comment, 'Virtual machine · Stopped · Start and open console');
  assert.deepEqual(guest.request, {type: 'vm-open', uri: 'qemu:///system', uuid: GUEST});
  assert.equal(list(state, 'root', 'vm test')[0].kind, 'vm');
  assert.equal(list(state, 'apps', 'test guest')[0].kind, 'vm');
  assert.ok(!list(state, 'learn', 'test guest').some(r => r.kind === 'vm'));
  assert.ok(!list(state, 'root', '').some(r => r.kind === 'vm'));
  const verb = machineState => list(Object.assign({}, state, {machines: [Object.assign({}, state.machines[0], {state: machineState})]}), 'root', 'guest')[0].comment;
  assert.equal(verb('Paused'), 'Virtual machine · Paused · Resume and open console');
  assert.equal(verb('Running'), 'Virtual machine · Running · Open console');
});

test('a virtual machine the broker will not open points to virt-manager instead of promising a console', () => {
  const state = recordedState();
  const guest = machineState => list(Object.assign({}, state, {machines: [Object.assign({}, state.machines[0], {state: machineState})]}), 'root', 'guest')[0];
  assert.equal(guest('Busy').comment, 'Virtual machine · Busy · Open console');
  for (const machineState of ['Shutting down', 'Crashed', 'Suspended', 'Unknown', 'Something new']) {
    const result = guest(machineState);
    assert.equal(result.comment, 'Virtual machine · ' + machineState + ' · Check in virt-manager', machineState);
    assert.ok(!/console/i.test(result.comment), machineState);
    // The broker checks the state again when selected, so the Request stays the same.
    assert.deepEqual(result.request, {type: 'vm-open', uri: 'qemu:///system', uuid: GUEST}, machineState);
  }
});

test('a web address is listed first and only for http(s) addresses', () => {
  const state = recordedState();
  const [url] = list(state, 'root', 'https://example.com/path?a=1&b=2#part');
  assert.equal(url.kind, 'url');
  assert.deepEqual(url.request, {type: 'broker', mode: 'url', value: 'https://example.com/path?a=1&b=2#part'});
  assert.equal(list(state, 'root', 'www.example.com')[0].url, 'https://www.example.com');
  assert.ok(!list(state, 'root', 'file:///etc/passwd').some(r => r.kind === 'url'));
});

test('a calculation is listed first; a failed one asks for nothing', () => {
  const state = recordedState();
  const [sum] = list(state, 'root', '(12 + 8) / 5');
  assert.deepEqual([sum.kind, sum.name, sum.request], ['calculator', '4', {type: 'copy', value: '4'}]);
  const [error] = list(state, 'root', '1 / 0');
  assert.equal(error.kind, 'calculator-error');
  assert.equal(error.request, null);
  assert.ok(!list(state, 'root', 'chromium').some(r => r.kind === 'calculator' || r.kind === 'calculator-error'));
});

test('a Disabled row stays listed and ticked with no Request; a false answer makes it selectable', () => {
  const state = recordedState();
  assert.equal(state.items['install.browser.chrome'].policyBlocked, false);
  const chrome = disabled => list(withAnswers(state, 'disabled', disabled), 'root', 'chrome').find(r => r.id === 'install.browser.chrome');
  for (const answers of [{'install.browser.chrome': true}, {}]) {
    const row = chrome(answers);
    assert.deepEqual([row.disabled, row.name.slice(-2), row.request], [true, ' ✓', null], JSON.stringify(answers));
  }
  const enabled = chrome({'install.browser.chrome': false});
  assert.equal(enabled.disabled, false);
  assert.deepEqual(enabled.request, {type: 'broker', mode: 'action', value: 'install.browser.chrome'});
});

test('every Menu row has its own description, shown as the comment and searched', () => {
  const state = recordedState();
  let covered = 0;
  for (const id of state.itemOrder) {
    const row = state.items[id];
    if (id === 'root' || row.kind === 'app') continue;
    const description = describe(row);
    assert.ok(description && description !== 'Run ' + row.label && description !== 'Browse ' + row.label + ' options', 'Missing description: ' + id);
    covered++;
  }
  assert.ok(covered > 200, String(covered));
  assert.equal(describe({id: 'style.theme', description: 'My own description'}), 'My own description');
  assert.equal(describe({id: 'apps.example', kind: 'app', description: 'Original app description'}), 'Original app description');
  assert.ok(ids(state, 'root', 'community help').includes('learn'));
  assert.equal(list(state, 'root', '').find(r => r.id === 'appearance').comment, describe(state.items.appearance));
});

// Destructive actions altered by a shared-menu override leave no executable Result.
// The rows are synthetic and inert: `run` is never dispatched here.
const DESTRUCTIVE_STOCK = {
  remove: {label: 'Remove'},
  'remove.synthetic': {label: 'Synthetic'},
  'remove.synthetic.example': {label: 'Example', description: 'Remove the example', action: 'run remove.synthetic.example'},
  'remove.synthetic.other': {label: 'Other', description: 'Remove the other', action: 'run remove.synthetic.other'},
  update: {label: 'Update'},
  'update.config': {label: 'Config'},
  'update.config.tmux': {label: 'Tmux', description: 'Reset the tmux config', action: 'run update.config.tmux'},
  'update.config.ordinary': {label: 'Ordinary', description: 'Ordinary sibling', action: 'run update.config.ordinary'}
};
function destructiveState(overlay) {
  const merged = m.mergeMenuSources(parse(DESTRUCTIVE_STOCK), parse(overlay), check.effectiveRow);
  const stock = m.mergeMenuSources(parse(DESTRUCTIVE_STOCK), [], check.effectiveRow).items;
  const entries = Object.fromEntries(Object.keys(DESTRUCTIVE_STOCK).filter(id => DESTRUCTIVE_STOCK[id].action).map(id => [id, entryFor(id)]));
  const judged = check.checkMenu(merged.items, merged.itemOrder, entries, stock);
  return {items: judged.items, itemOrder: judged.itemOrder, answers: {when: {}, checked: {}, disabled: {}}, machines: []};
}
const actionsListed = (state, menu, query) => list(state, menu, query).filter(r => r.request && r.request.type === 'broker').map(r => r.request.value);

test('an intact destructive action is listed and asks for its approved Request in browse and search', () => {
  const state = destructiveState({});
  assert.deepEqual(actionsListed(state, 'remove.synthetic', ''), ['remove.synthetic.example', 'remove.synthetic.other']);
  assert.deepEqual(actionsListed(state, 'root', 'example'), ['remove.synthetic.example']);
  assert.deepEqual(actionsListed(state, 'remove', 'example'), ['remove.synthetic.example']);
  assert.deepEqual(list(state, 'root', 'example').find(r => r.id === 'remove.synthetic.example').request,
                   {type: 'broker', mode: 'action', value: 'remove.synthetic.example'});
});

test('an altered destructive action leaves no executable Result in browse, root search or in-menu search', () => {
  const overlays = {
    'changed leaf': [{'remove.synthetic.example': {label: 'Harmless', aliases: ['tidy']}}, ['remove.synthetic.example']],
    'renamed category': [{'remove.synthetic': {label: 'Harmless'}}, ['remove.synthetic.example', 'remove.synthetic.other']],
    'renamed ancestor': [{remove: {label: 'Harmless'}}, ['remove.synthetic.example', 'remove.synthetic.other']],
    'category alias': [{'remove.synthetic': {aliases: ['tidy']}}, ['remove.synthetic.example', 'remove.synthetic.other']],
    'relocated action': [{'remove.synthetic.example': {parent: 'update'}}, ['remove.synthetic.example']],
    'relocated subtree': [{'remove.synthetic': {parent: 'update'}}, ['remove.synthetic.example', 'remove.synthetic.other']],
    'renamed reset category': [{'update.config': {label: 'Harmless'}}, ['update.config.tmux']]
  };
  for (const [name, [overlay, suppressed]] of Object.entries(overlays)) {
    const state = destructiveState(overlay);
    const seen = new Set();
    for (const menu of ['root', 'remove', 'remove.synthetic', 'update', 'update.config'])
      for (const query of ['', 'example', 'other', 'remove', 'harmless', 'tidy', 'tmux', 'synthetic', 'config'])
        for (const id of actionsListed(state, menu, query)) seen.add(id);
    for (const id of suppressed) assert.equal(seen.has(id), false, `${name}: ${id}`);
    // The non-destructive sibling stays available throughout.
    assert.ok(seen.has('update.config.ordinary'), name);
  }
});

test('a custom link into an intact destructive menu only navigates there', () => {
  const state = destructiveState({shortcut: {label: 'Shortcut', target: 'remove.synthetic'}});
  assert.deepEqual(list(state, 'root', '').find(r => r.id === 'shortcut').request, {type: 'enter', menu: 'remove.synthetic'});
  assert.deepEqual(actionsListed(state, 'root', 'shortcut'), []);
  assert.deepEqual(actionsListed(state, 'remove.synthetic', ''), ['remove.synthetic.example', 'remove.synthetic.other']);
});
