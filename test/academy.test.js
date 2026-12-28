import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ACADEMY_INDEX,
  ACADEMY_STATS,
  LESSONS_BY_FILE,
  PROJECTS_BY_FILE,
  REALM_IDS,
  WORLD_LIST,
  WORLDS,
  locateLesson,
  locateProject,
  worldChain,
} from '../src/data/worlds.js';
import { SCENARIOS, WHAT_IF } from '../src/data/scenarios.js';
import { PRO_WORLD_GUIDE, getProNodeGuide } from '../src/data/proGuide.js';
import { SimEngine } from '../src/sim/engine.js';

test('3-level 14-world hierarchy expands PC Pulse cleanly (Level 0 -> Level 1 -> Level 2)', () => {
  assert.equal(WORLD_LIST.length, 14);
  assert.deepEqual(worldChain('macro').map(w => w.id), ['macro']);
  assert.deepEqual(worldChain('hardware').map(w => w.id), ['macro', 'hardware']);
  assert.deepEqual(worldChain('browser').map(w => w.id), ['macro', 'browser']);
  assert.deepEqual(worldChain('html').map(w => w.id), ['macro', 'browser', 'html']);
  assert.deepEqual(worldChain('css').map(w => w.id), ['macro', 'browser', 'css']);
  assert.deepEqual(worldChain('js').map(w => w.id), ['macro', 'browser', 'js']);
  assert.deepEqual(worldChain('webapp').map(w => w.id), ['macro', 'browser', 'webapp']);
});

test('all 69 Frontend Academy lessons and 7 practice projects remain accessible as supplementary links', () => {
  assert.equal(ACADEMY_STATS.lessons, 69);
  assert.equal(ACADEMY_STATS.projects, 7);
  assert.equal(ACADEMY_STATS.sections, 1111);

  const mappedLessons = new Set();
  const mappedProjects = new Set();
  for (const wid of REALM_IDS) {
    const w = WORLDS[wid];
    assert.ok(w, `missing inner world ${wid}`);
    for (const n of w.nodes) {
      for (const f of n.lessons ?? []) {
        assert.ok(LESSONS_BY_FILE.has(f), `unknown lesson ${f} in ${wid}:${n.id}`);
        mappedLessons.add(f);
      }
      for (const p of n.projects ?? []) {
        assert.ok(PROJECTS_BY_FILE.has(p), `unknown project ${p} in ${wid}:${n.id}`);
        mappedProjects.add(p);
      }
    }
  }

  const missingLessons = ACADEMY_INDEX.lessons.map(l => l.h).filter(f => !mappedLessons.has(f));
  assert.deepEqual(missingLessons, [], `unmapped lessons: ${missingLessons.join(', ')}`);

  const missingProjects = ACADEMY_INDEX.projects.map(p => p.h).filter(p => !mappedProjects.has(p));
  assert.deepEqual(missingProjects, [], `unmapped projects: ${missingProjects.join(', ')}`);

  for (const l of ACADEMY_INDEX.lessons) {
    const loc = locateLesson(l.h);
    assert.ok(REALM_IDS.includes(loc.worldId), l.h);
    assert.ok(WORLDS[loc.worldId].nodes.some(n => n.id === loc.nodeId), l.h);
  }
  assert.equal(locateLesson('async-javascript.html').worldId, 'js');
  assert.deepEqual(locateProject(ACADEMY_INDEX.projects[0].h), {
    worldId: 'code',
    nodeId: 'projects-hub',
    file: ACADEMY_INDEX.projects[0].h,
  });
});

test('every world graph, portal, Pro guide, scenario, and What-If references valid nodes across all 14 worlds', () => {
  for (const w of WORLD_LIST) {
    const ids = new Set(w.nodes.map(n => n.id));
    const pg = PRO_WORLD_GUIDE[w.id];
    assert.ok(pg, `missing Pro guide for ${w.id}`);
    assert.ok((pg.specs ?? []).length >= 3, `expected >=3 Pro specs for ${w.id}`);
    assert.ok((pg.decisions ?? []).length >= 3, `expected >=3 Pro decisions for ${w.id}`);
    assert.ok((pg.incidents?.ka ?? []).length >= 3 && (pg.incidents?.en ?? []).length >= 3, `expected >=3 Pro incidents for ${w.id}`);
    assert.ok((pg.tools ?? []).length >= 3, `expected >=3 Pro tools for ${w.id}`);
    for (const n of w.nodes) {
      assert.ok(n.title.ka && n.title.en, `${w.id}:${n.id} bilingual title`);
      assert.ok(n.mentalModel.ka && n.mentalModel.en, `${w.id}:${n.id} mentalModel`);
      if (n.enterWorld) assert.ok(WORLDS[n.enterWorld], `bad enterWorld ${n.enterWorld}`);
      const ng = getProNodeGuide(w.id, n.id);
      assert.ok(ng, `missing Pro node guide for ${w.id}:${n.id}`);
      assert.ok(ng.internals?.ka && ng.internals?.en, `missing Pro internals for ${w.id}:${n.id}`);
      assert.ok((ng.patterns?.ka ?? []).length >= 3 && (ng.patterns?.en ?? []).length >= 3, `expected >=3 Pro patterns for ${w.id}:${n.id}`);
      assert.ok((ng.failures?.ka ?? []).length >= 2 && (ng.failures?.en ?? []).length >= 2, `expected >=2 Pro failures for ${w.id}:${n.id}`);
    }
    for (const [a, b] of w.links ?? []) {
      assert.ok(ids.has(a) && ids.has(b), `bad link ${a}->${b} in ${w.id}`);
    }
    const wfIds = new Set((WHAT_IF[w.id] ?? []).map(x => x.id));
    assert.ok(wfIds.size >= 3, `expected >=3 What-If experiments in ${w.id}`);
    const scList = SCENARIOS[w.id] ?? [];
    assert.ok(scList.length >= 1, `expected >=1 scenario in ${w.id}`);
    for (const sc of scList) {
      for (const st of sc.steps) {
        if (st.focus) assert.ok(ids.has(st.focus), `bad focus ${st.focus} in ${w.id}/${sc.id}`);
        for (const f of st.flows ?? []) {
          assert.ok(ids.has(f.from) && ids.has(f.to), `bad flow ${f.from}->${f.to} in ${w.id}/${sc.id}`);
        }
        for (const nid of Object.keys(st.activeNodes ?? {})) {
          assert.ok(ids.has(nid), `bad activeNode ${nid} in ${w.id}/${sc.id}`);
        }
        for (const [flag, hook] of Object.entries(st.whatIfHooks ?? {})) {
          assert.ok(wfIds.has(flag), `unknown What-If flag ${flag} in ${w.id}/${sc.id}`);
          for (const f of hook.flows ?? []) {
            assert.ok(ids.has(f.from) && ids.has(f.to), `bad hook flow ${f.from}->${f.to}`);
          }
          for (const nid of [...(hook.blockedNodes ?? []), ...(hook.errorNodes ?? [])]) {
            assert.ok(ids.has(nid), `bad hook node ${nid} in ${w.id}/${sc.id}`);
          }
        }
      }
    }
  }
});

test('SimEngine supports pause/freeze, stepping, speed, Core/Pro depth, and live What-If mutations', () => {
  const sim = new SimEngine();
  assert.equal(sim.worldId, 'macro');
  assert.equal(sim.depth, 'core');

  const f1 = sim.tick(0.5);
  assert.ok(f1.simDt > 0);
  sim.togglePlay();
  const f2 = sim.tick(0.5);
  assert.equal(f2.simDt, 0);
  sim.togglePlay();

  // Toggling offline even from Step 0 immediately jumps to Step 1 where offline manifests
  assert.equal(sim.stepIndex, 0);
  const focusId = sim.toggleWhatIf('offline');
  assert.equal(sim.stepIndex, 1);
  assert.ok(focusId);
  const offEval = sim.evaluate();
  assert.ok(offEval.errorNodes.has('router-net'));
  assert.ok(offEval.blockedNodes.has('cloud'));

  // Pro depth unlocks Pro scenarios in Cloud world
  sim.setWorld('cloud');
  assert.equal(sim.scenarios().some(s => s.id === 'cloud-scale-pro'), false);
  sim.setDepth('pro');
  assert.equal(sim.scenarios().some(s => s.id === 'cloud-scale-pro'), true);

  // What-If CDN in Cloud drops response latency to 12ms
  sim.toggleWhatIf('cdn');
  assert.equal(sim.evaluate().targetMetrics.ms, 12);

  // Level 2 JS Block Main Thread & Level 2 Webapp Context Storm
  sim.setWorld('js');
  sim.toggleWhatIf('blockMain');
  const blocked = sim.evaluate();
  assert.ok(blocked.blockedNodes.has('stack'));
  assert.equal(blocked.targetMetrics.block, 450);

  sim.setWorld('webapp');
  sim.goToStep(1);
  sim.toggleWhatIf('ctxStorm');
  const storm = sim.evaluate();
  assert.equal(storm.targetMetrics.renders, 42);
  assert.ok(storm.errorNodes.has('components'));
});

test('i18n Georgian and English tables have identical structure', async () => {
  const i18n = await import('../src/renderer/i18n.js');
  const shape = (v, at = '') => (typeof v === 'object' && v !== null
    ? Object.entries(v).flatMap(([k, x]) => shape(x, `${at}.${k}`))
    : [`${at}:${typeof v}`]);
  i18n.setLang('ka'); const ka = shape(i18n.T);
  i18n.setLang('en'); const en = shape(i18n.T);
  assert.deepEqual(en, ka);
});
