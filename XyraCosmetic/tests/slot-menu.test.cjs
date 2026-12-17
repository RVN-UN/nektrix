const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');
const { buildAddon, defaultState, validateProject, SLOTS_PER_CATEGORY, CATEGORIES, b64ToBytes } = require('../script.js');
const JSZip = require('../vendor/jszip.min.js');
require('../templates.js');

const templates = globalThis.XYRA_TEMPLATES;
const assets = Object.fromEntries(Object.entries(globalThis.XYRA_ASSETS).map(([key, base64]) => [key, b64ToBytes(base64)]));
const deps = { templates, assets };
const png = { dataUrl: 'data:image/png;base64,' + globalThis.XYRA_ASSETS['textures/xyra_cosmetic/ui/dim.png'] };
const model = { text: JSON.stringify({
  format_version: '1.12.0',
  'minecraft:geometry': [{
    description: { identifier: 'geometry.test', texture_width: 4, texture_height: 4 },
    bones: [{ name: 'head', cubes: [{ origin: [0, 0, 0], size: [1, 1, 1], uv: [0, 0] }] }]
  }]
}) };

const cosmetic = (category, slot, name = `${category} ${slot}`) => ({
  uid: `${category}-${slot}`, category, slot, name, icon: png, texture: png, model
});
const lastName = "Slot terakhir _x_ _t_boots_ _eye_ _c_ [E] $& $'";
const fullCategory = cat => Array.from({ length: 21 }, (_, index) => cosmetic(cat, index + 1,
  cat === 'head' && index === 20 ? lastName : undefined));
const fullState = { ...defaultState(), cosmetics: CATEGORIES.flatMap(c => fullCategory(c.id)).reverse() };
const addon = buildAddon(fullState, deps);

function file(built, pack, relative) {
  const entry = built.files.find(f => f.path === `${built.packSlug}_${pack}/${relative}`);
  assert.ok(entry, `missing ${pack}/${relative}`);
  return entry.data;
}

const layout = JSON.parse(file(addon, 'RP', 'ui/xyra_cosmetic_ui.json'));
const children = control => Object.assign({}, ...control.controls);
const main = children(children(layout.screen).root);
const mirror = children(children(layout.mirror_screen).root);
const host = (panel, name) => panel[`${name}@${layout.namespace}.form_entry`];
const cellHost = n => host(children(main[`slot_${n}`]), 'hit');
const bindingFor = (node, target) => node.bindings.find(b => b.target_property_name === target);
function entryFor(hostNode) {
  const [[ref, entry]] = Object.entries(children(hostNode));
  assert.equal(Object.keys(children(hostNode)).length, 1);
  return { index: entry.collection_index, button: layout[ref.split('.').at(-1)] };
}
const pick = (panel, name) => entryFor(host(panel, name)).index;
function enabledByTitle(control, title) {
  const { source_property_name: expr } = bindingFor(control, '#visible');
  const match = expr.match(/^\(not \(\(#title_text - '([^']+)'\) = #title_text\)\)$/);
  assert.ok(match, expr);
  return title.includes(match[1]);
}

function assertInside(parent, child) {
  assert.ok(child.offset.every((pos, i) => pos >= 0 && (pos + child.size[i]) <= parent.size[i]));
}

test('exported RP has exactly 21 fixed cells and one of each navigation control', () => {
  assert.equal(SLOTS_PER_CATEGORY, 21);
  const root = children(layout.screen).root;
  const cells = Array.from({ length: 21 }, (_, i) => main[`slot_${i + 1}`]);
  const rows = [...new Set(cells.map(c => c.offset[1]))];
  assert.equal(rows.length, 3);
  for (const y of rows) {
    const row = cells.filter(c => c.offset[1] === y);
    assert.equal(row.length, 7);
    assert.deepEqual(row.map(c => c.offset[0]), cells.slice(0, 7).map(c => c.offset[0]));
    for (const [i, cell] of row.entries()) {
      assertInside(root, cell);
      if (i > 0) assert.ok(cell.offset[0] >= row[i - 1].offset[0] + row[i - 1].size[0]);
    }
  }
  assert.ok(rows.every((y, i) => i === 0 || y >= rows[i - 1] + cells[0].size[1]));

  const names = [...CATEGORIES.map(c => `tab_${c.id}`), 'previous_page', 'next_page', 'close', 'preview'];
  const nav = names.map(n => host(main, n));
  nav.forEach(control => assertInside(root, control));
  assert.equal(Object.values(main).filter(c => c.controls?.some(entry => Object.keys(entry)[0].includes('@'))).length, 29);
  const all = [...cells.map((_, i) => cellHost(i + 1)), ...nav].map(entryFor);
  assert.deepEqual(all.map(o => o.index), Array.from({ length: 29 }, (_, i) => i));
  for (const { button } of [...all, entryFor(host(mirror, 'close'))]) {
    assert.equal(button.type, 'button');
    assert.ok(button.bindings.some(b => b.binding_type === 'collection_details' && b.binding_collection_name === 'form_buttons'));
    assert.ok(button.button_mappings.some(b => b.to_button_id === 'button.form_button_click'));
  }
  assert.equal(layout.form_entry.collection_name, 'form_buttons');
  assert.equal(pick(mirror, 'close'), 0);
  assert.doesNotMatch(JSON.stringify(layout), /grid_item_template|maximum_grid_items|"factory"/);
  const registered = JSON.parse(file(addon, 'RP', 'ui/_ui_defs.json')).ui_defs;
  assert.ok(registered.includes('ui/xyra_cosmetic_ui.json'));
  const router = JSON.parse(file(addon, 'RP', 'ui/server_form.json'));
  assert.ok(JSON.stringify(router).includes('xyra_cosmetic:v1'));
  assert.ok(JSON.stringify(router).includes('xyra_cosmetic:mirror'));
});

test('build & ZIP export accept all 84 cosmetics; manifest refresh keeps UUIDs', async () => {
  assert.deepEqual(validateProject(fullState), []);
  assert.equal(addon.ids.length, 84);
  const zip = new JSZip();
  for (const f of addon.files) zip.file(f.path, f.data);
  const reloaded = await JSZip.loadAsync(await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }), { checkCRC32: true });
  const extract = (pack, file, type = 'string') => reloaded.file(`${addon.packSlug}_${pack}/${file}`).async(type);
  const bp = JSON.parse(await extract('BP', 'manifest.json'));
  const rp = JSON.parse(await extract('RP', 'manifest.json'));
  assert.deepEqual(bp.header.version, [1, 0, 1]);
  assert.deepEqual(rp.header.version, [1, 0, 1]);
  assert.equal(bp.header.uuid, fullState.uuids.bpHeader);
  assert.equal(rp.header.uuid, fullState.uuids.rpHeader);
  assert.deepEqual(bp.dependencies[0], { uuid: rp.header.uuid, version: rp.header.version });
  assert.deepEqual(JSON.parse(await extract('RP', 'ui/xyra_cosmetic_ui.json')), layout);
  for (const c of addon.ids) {
    const icon = await extract('RP', `textures/xyra_cosmetic/icon/${c.category}/${c.id}.png`, 'uint8array');
    assert.deepEqual(icon, assets['textures/xyra_cosmetic/ui/dim.png']);
  }
});

test('the website still rejects a 22nd or duplicate slot; saved custom manifest versions stay unchanged', () => {
  const bad = { ...fullState, cosmetics: [...fullState.cosmetics, cosmetic('head', 22), cosmetic('boots', 2, 'Repeat')] };
  const errors = validateProject(bad).filter(i => i.level === 'error').map(i => i.key);
  for (const key of ['val.badSlot', 'val.dupSlot', 'val.catFull']) assert.ok(errors.includes(key));
  const custom = buildAddon({ ...fullState, manifests: { bp: { version: [2, 5, 0] }, rp: { version: [3, 4, 0] } } }, deps);
  assert.deepEqual(JSON.parse(file(custom, 'BP', 'manifest.json')).header.version, [2, 5, 0]);
  assert.deepEqual(JSON.parse(file(custom, 'RP', 'manifest.json')).header.version, [3, 4, 0]);
});

// Execute the actual exported BP scripts with mocked Minecraft modules. This
// tests the form/selection contract, not Minecraft's rendering engine.
async function loadBehavior(t, built, extraRaw = []) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'xyra-pack-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  async function write(relative, text) {
    const filePath = path.join(root, relative);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, text);
  }
  const menuFiles = ['scripts/config.js', 'scripts/data/cosmetics.js', 'scripts/core/ui.js'];
  await Promise.all([
    write('package.json', '{"type":"module"}'),
    ...menuFiles.map(f => write(f, file(built, 'BP', f) + (f.endsWith('/cosmetics.js') && extraRaw.length
      ? `\nCOSMETICS.push(...${JSON.stringify(extraRaw)});\n` : ''))),
    write('node_modules/@minecraft/server/package.json', '{"type":"module","main":"index.js"}'),
    write('node_modules/@minecraft/server/index.js', 'export const system = { waitTicks: async () => {} };'),
    write('node_modules/@minecraft/server-ui/package.json', '{"type":"module","main":"index.js"}'),
    write('node_modules/@minecraft/server-ui/index.js', `
      export const FormCancelationReason = { UserBusy: 'busy' };
      export class ActionFormData {
        heading; description; buttons = [];
        title(value) { this.heading = value; return this; }
        body(value) { this.description = value; return this; }
        button(label, icon) { this.buttons.push({ label, icon }); return this; }
        async show(player) {
          if (!player.responses.length) throw Error('Unexpected extra form: ' + this.heading);
          player.forms.push(this);
          const response = player.responses.shift();
          return typeof response === 'number' ? { selection: response } : response;
        }
      }
    `),
    write('scripts/core/equip.js', `
      export function isEquipped(player, item) { return player.equipped.get(item.category) === item.id; }
      export function toggleCosmetic(player, item) {
        const equipped = isEquipped(player, item);
        player.pressed.push(item);
        if (equipped) player.equipped.delete(item.category);
        else player.equipped.set(item.category, item.id);
        return { action: equipped ? 'unequip' : 'equip' };
      }
      export function reconcile() {}
    `),
    write('scripts/core/sfx.js', 'export function playSfx(p, value) { p.sounds.push(value); }')
  ]);
  const entry = pathToFileURL(path.join(root, 'scripts/core/ui.js'));
  const { openCosmeticUI } = await import(entry);
  return openCosmeticUI;
}

function player(responses) {
  return {
    isValid: true, responses, forms: [], pressed: [], equipped: new Map(), sounds: [], animation: [],
    playAnimation(value) { this.animation.push(value); }
  };
}

const last = entryFor(cellHost(21)).index;
const close = pick(main, 'close');

test('full 7×3 menu: slot 21 toggles in all categories; preview and close use their own indices', async t => {
  const open = await loadBehavior(t, addon);
  const clicks = [last, last];
  for (const { id } of CATEGORIES.slice(1)) clicks.push(pick(main, `tab_${id}`), last);
  clicks.push(pick(main, 'preview'), pick(mirror, 'close'), close);
  const p = player(clicks);
  await open(p, 'head');
  assert.deepEqual(p.responses, []);
  assert.deepEqual(p.pressed.map(c => [c.category, c.slot]), [['head', 21], ['head', 21], ['wings', 21], ['tail', 21], ['boots', 21]]);
  assert.equal(p.pressed[0].name, lastName);
  assert.deepEqual(p.animation, ['animation.xyra_cos.preview.spin', 'animation.xyra_cos.preview.reset']);
  assert.deepEqual(p.sounds, ['open', 'open', 'close', 'close']);
  const grids = p.forms.filter(f => f.heading.startsWith('xyra_cosmetic:v1:'));
  assert.equal(grids.length, 10);
  assert.ok(grids.every(f => f.buttons.length === 29 && f.buttons.slice(0, 21).every(b => b.icon)));
  assert.ok(grids.every(f => !enabledByTitle(host(main, 'next_page'), f.heading)));
  for (const category of CATEGORIES) {
    const forms = grids.filter(f => f.heading.includes(`:tab_${category.id}:`));
    assert.ok(forms.length);
    for (const form of forms) {
      const glow = children(layout[`tab_${category.id}`]).glow;
      assert.equal(enabledByTitle(glow, form.heading), true);
      const wornCell = children(main.slot_21).equipped;
      assert.equal(enabledByTitle(wornCell, form.heading), form.heading.includes(':equipped_20:'));
      assert.equal(enabledByTitle(children(main.slot_3).equipped, form.heading), false);
    }
  }
  assert.ok(p.forms.some(f => f.heading === 'xyra_cosmetic:mirror' && f.buttons.length === 1));
  assert.deepEqual(grids[0].buttons[20], { label: lastName, icon: p.pressed[0].icon });
  assert.ok(grids[1].heading.endsWith(':equipped_20:'));
  assert.ok(!grids[2].heading.includes(':equipped_'));
});

test('sparse and empty categories keep all indices, with blank placeholders that cannot equip', async t => {
  const list = [cosmetic('head', 21, '[empty]'), cosmetic('head', 4, 'Slot empat'), ...fullCategory('wings').slice(0, 20)];
  const open = await loadBehavior(t, buildAddon({ ...defaultState(), cosmetics: list }, deps));
  const p = player([19, last, pick(main, 'tab_tail'), 0, pick(main, 'tab_wings'), close]);
  await open(p, 'head');
  assert.deepEqual(p.responses, []);
  assert.deepEqual(p.pressed.map(c => c.slot), [21]);
  assert.equal(p.forms[0].buttons[3].label, 'Slot empat');
  assert.equal(p.forms[0].buttons[20].label, '[empty]');
  const occupied = form => form.buttons.slice(0, 21).filter(button => button.icon).length;
  assert.deepEqual(p.forms.map(occupied), [2, 2, 2, 0, 0, 20]);
  for (const form of p.forms) assert.equal(form.buttons.length, 29);
  assert.ok(p.forms[3].buttons.slice(0, 21).every(b => b.label === ' ' && b.icon === undefined));
  assert.match(bindingFor(layout.slot_button, '#visible').source_property_name, /#form_button_text = ' '/);
});

test('BP pagination still works for entries added by hand beyond generator capacity', async t => {
  const manual = { id: 'extra', category: 'head', name: 'Extra', icon: 'textures/extra', item: 'xyra_cos:extra' };
  const open = await loadBehavior(t, addon, [manual]);
  const p = player([pick(main, 'next_page'), 0, pick(main, 'previous_page'), close]);
  await open(p, 'head');
  assert.deepEqual(p.responses, []);
  assert.deepEqual(p.pressed.map(c => c.id), ['extra']);
  assert.match(p.forms[0].description, /\(1\/2\)/);
  assert.match(p.forms[1].description, /\(2\/2\)/);
  assert.equal(p.forms[1].buttons[0].label, 'Extra');
  assert.match(p.forms[3].description, /\(1\/2\)/);
  for (const form of p.forms) {
    assert.equal(enabledByTitle(host(main, 'previous_page'), form.heading), true);
    assert.equal(enabledByTitle(host(main, 'next_page'), form.heading), true);
  }
});
