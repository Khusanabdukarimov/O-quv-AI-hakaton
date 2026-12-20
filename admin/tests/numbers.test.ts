/** Numbers against their lists, without a browser. Works for any project: it reads src/project only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { project } from '../src/project/config.ts';
import { load } from '../src/project/data.ts';
import { makeEngine, problems, scoped, type Scope } from '../src/lib/engine.ts';
import { addDays, setTimeZone, today } from '../src/lib/format.ts';
import { accentVars, contrast } from '../src/lib/accent.ts';

setTimeZone(project.brand.timeZone);
const { data } = await load();
const engine = makeEngine(project.entities, project.measures);
const scope = (picks: Scope['picks'] = {}, days = 30): Scope => ({ from: addDays(today(), -days), to: today(), picks });

test('the config names only things that exist', () => assert.deepEqual(problems(project), []));

test('a «?» (info) is only for a restyle that keeps the old screen\'s tooltip', () => {
  const first = Object.keys(project.measures)[0];
  const withTip = { ...project, measures: { ...project.measures, [first]: { ...project.measures[first], info: 'Eski ekrandagi izoh' } } };
  assert.ok(problems({ ...withTip, brand: { ...project.brand, restyle: false } }).some(x => x.includes('only for a restyle')));
  assert.deepEqual(problems({ ...withTip, brand: { ...project.brand, restyle: true } }), []);
});

test('every record has an id of its own', () => {
  for (const [name, rows] of Object.entries(data)) assert.equal(new Set(rows.map(r => r.id)).size, rows.length, name);
});

test('every entity in the config has records', () => {
  for (const name of Object.keys(project.entities)) assert.ok(data[name]?.length, name);
});

test('a number is the length, the sum or the mean of its own list', () => {
  const d = scoped(data, project.entities, scope(), {});
  for (const key of Object.keys(project.measures)) {
    const r = engine.result(key, d), m = r.measure;
    assert.equal(r.n, r.list.length, key);
    if (m.missing || r.value == null) continue;
    if (r.kind === 'count') assert.equal(r.value, r.list.length, key);
    if (r.kind === 'ratio') { assert.equal(r.value, r.n / r.den!, key); assert.ok(r.n <= r.den!, `${key}: the part is larger than the whole`); }
    if (m.sum) assert.equal(r.value, r.list.reduce((a, x) => a + Number(x[m.sum!] ?? 0), 0), key);
    if (m.avg) assert.ok(Math.abs(r.value - r.list.reduce((a, x) => a + Number(x[m.avg!]), 0) / r.n) < 1e-9, key);
    if (m.per) { assert.equal(r.n, engine.result(m.per.count, d).n, key); assert.ok(Math.abs(r.value * r.n - engine.result(m.per.sum, d).value!) < 1e-6, key); }
  }
});

test('a two-answer split adds up to its total, «no answer» included', () => {
  const d = scoped(data, project.entities, scope(), {});
  for (const b of project.sections.flatMap(s => s.tabs).flatMap(t => t.blocks)) if (b.kind === 'split') {
    const total = engine.result(b.measure, d).list, of = (v: string) => total.filter(r => String(r[b.by] ?? '') === v).length;
    const rest = total.filter(r => ![b.yes, b.no].includes(String(r[b.by] ?? ''))).length;
    assert.equal(of(b.yes) + of(b.no) + rest, total.length, b.title);
    assert.ok(of(b.yes) && of(b.no), `${b.title}: the demo should show both answers`);
  }
});

test('the rows of every table add up to its total line', () => {
  const d = scoped(data, project.entities, scope(), {});
  for (const t of project.sections.flatMap(s => s.tabs)) for (const b of t.blocks) {
    const cuts = b.kind === 'breakdown' ? b.tabs.map(x => [x.by, b.measures] as const) : b.kind === 'people' ? [[b.by, b.measures] as const] : [];
    for (const [by, keys] of cuts) for (const k of keys) {
      const total = engine.result(k, d), groups = engine.groups(by, d, [total.measure.entity]);
      assert.equal(groups.reduce((a, g) => a + engine.result(k, g.data).n, 0), total.n, `${b.title} · ${by} · ${k}`);
    }
  }
});

test('a filter and «Istisno» cut the records into two parts that add up', () => {
  for (const t of project.sections.flatMap(s => s.tabs)) for (const key of t.filters) {
    const whole = scoped(data, project.entities, scope(), t);
    for (const [name, e] of Object.entries(project.entities)) {
      if (!e.columns.some(c => c.key === key) || !whole[name].length) continue;
      const v = String(whole[name][0][key] ?? '');
      const only = scoped(data, project.entities, scope({ [key]: { v: [v], ex: false } }), t)[name], but = scoped(data, project.entities, scope({ [key]: { v: [v], ex: true } }), t)[name];
      assert.ok(only.length && only.every(r => String(r[key] ?? '') === v), `${name}.${key}`);
      assert.equal(only.length + but.length, whole[name].length, `${name}.${key}`);
    }
  }
});

test('the accent reads on both themes, whatever colour the client has', () => {
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
  for (const c of [project.brand.accent, '#ffd400', '#00c2a8', '#111111', '#ff5a1f', '#f5f5f5']) {
    const v = accentVars(c);
    assert.ok(contrast(rgb(v.light['--accent']), [255, 255, 255]) >= 4.5, `${c} light`);
    assert.ok(contrast(rgb(v.dark['--accent']), [44, 44, 46]) >= 4.5, `${c} dark`);
    assert.ok(contrast([255, 255, 255], rgb(v.light['--accent-fill'])) >= 4.5, `${c} button`);
  }
});
