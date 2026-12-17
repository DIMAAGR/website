import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const data=JSON.parse(fs.readFileSync('dist/data.json','utf8'));
assert.equal(data.apps.filter(a=>a.kind==='Controlled fixture').length,4);
assert.equal(data.apps.filter(a=>a.kind==='Static inspection').length,27);
assert.ok(data.apps.filter(a=>a.kind==='Static inspection').every(a=>a.status==='Blocked'&&a.reports===0));
const nodes=new Map();
const fake=()=>({dataset:{},style:{},setAttribute(){},addEventListener(){},focus(){},classList:{toggle(){},remove(){}},querySelector(){return fake()},querySelectorAll(){return []}});
const context={document:{documentElement:fake(),querySelector(s){if(!nodes.has(s))nodes.set(s,fake());return nodes.get(s)},addEventListener(){},querySelectorAll(){return []}},window:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},location:{hash:''},fetch:()=>new Promise(()=>{}),URLSearchParams,console,clearTimeout,setTimeout};
vm.createContext(context);
vm.runInContext(fs.readFileSync('dist/app.js','utf8'),context);
context.fixtureData=data;
vm.runInContext('DATA=fixtureData',context);
const routes=['home()','compatibility()','downloads()','development()','performance()','showcase()','community()','report("")','docsPage("architecture")','appDetails("fixture-counter")','appDetails("org.wikipedia")','evidencePage()','notFound()'];
for(const route of routes){const html=vm.runInContext(route,context);assert.ok(html.length>160,route);assert.ok(!html.includes('undefined'),route);for(const m of html.matchAll(/src="assets\/([^"]+)"/g))assert.ok(fs.existsSync('dist/assets/'+m[1]),route+': '+m[1]);}
vm.runInContext('filter.q="Counter";',context);assert.ok(vm.runInContext('filtered().length>=1',context));
vm.runInContext('filter.q="unlikely-unknown";',context);assert.equal(vm.runInContext('filtered().length',context),0);
vm.runInContext('filter.q="";filter.kind="Static inspection";',context);assert.equal(vm.runInContext('filtered().length',context),27);
const sourced=data.apps.filter(a=>a.icon&&a.iconSource);
assert.equal(sourced.length,31);
assert.equal(data.apps.filter(a=>a.iconSource==='Original AOSP APK launcher resource').length,11);
assert.equal(data.apps.filter(a=>a.iconSource==='F-Droid official app listing').length,15);
for(const a of sourced){if(a.icon.startsWith('assets/'))assert.ok(fs.existsSync('dist/'+a.icon),a.id);else assert.ok(a.icon.startsWith('https://f-droid.org/repo/'),a.id)}
assert.equal(vm.runInContext('appIcon(DATA.apps.find(a=>a.id==="minecraft"))',context),'');
assert.ok(vm.runInContext('homeProof(DATA.apps.find(a=>a.id==="fixture-counter"))',context).includes('counter-close.png'));
assert.ok(vm.runInContext('home()',context).includes('data-home-probe="fixture-input"'));
console.log('13 page templates, 3 filter cases, evidence classifications, 31 original/provenance icon records, and home demo switch markup checked.');
const snapshot = {window:{}};
vm.runInNewContext(fs.readFileSync('dist/data.js','utf8'),snapshot);
assert.deepEqual(JSON.parse(JSON.stringify(snapshot.window.AETHER_DATA)),data);
const roadmap = vm.runInContext('development()',context);
for (const label of ['Post-M06','7 / 12','5 / 5','25/25 criteria']) assert.ok(roadmap.includes(label),label);
assert.ok(roadmap.includes('1/19'));
assert.equal(new Set(data.postM06.map(row=>row[3])).size,19);
for (const [id,,state,issue] of data.postM06) {
 assert.ok(roadmap.includes('/issues/'+issue+'"'), id);
 assert.ok(roadmap.includes(state),state);
}
const rows = vm.runInContext('graphicsRows()',context);
assert.equal(data.graphics.samples.length,5);
for (const sample of data.graphics.samples) assert.ok(rows.includes(sample.seconds.toFixed(3)+' s'));
if (process.argv[2]) {
  const source = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  assert.equal(source.batch,data.graphics.batch);
  assert.equal(source.cases.length,43);
  assert.ok(source.cases.every(c=>c.status==='APPROVED'));
  for (const sample of data.graphics.samples) {
    const run = source.visual['v6-'+sample.name.toLowerCase()];
    assert.equal(sample.seconds,Number(run.first_observed_s.toFixed(3)));
    assert.equal(sample.receipts,run.receipts);
    assert.equal(sample.workers,run.metrics.started);
  }
  console.log('Verified M06 batch, observations and receipts.');
}
if (process.argv[3]) {
  const inventory = JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
  const external = data.apps.filter(a=>a.kind==='Static inspection');
  const inspected = inventory.packages.filter(p=>p.inspected);
  assert.equal(external.length,inspected.length);
  assert.equal(new Set(external.map(a=>a.package)).size,external.length);
  for (const pkg of inspected) {
    const card = external.find(a=>a.id===pkg.name);
    assert.ok(card,pkg.name);
    assert.equal(pkg.admission,'blocked AET-062');
    for (const key of ['package','version','sha256']) assert.equal(card[key],pkg[key],pkg.name);
  }
  console.log('Matched external package IDs, versions, digests and admission to AET-118.');
}
import {measurements,counterTrials} from './update_host_metrics.mjs';
const performance = vm.runInContext('performance()',context);
assert.ok(performance.includes('20 paired trials'));
for(const row of data.hostOperations) assert.ok(performance.includes(row.median.toFixed(3)+' ms'));
if(process.argv[4]) assert.deepEqual(data.hostOperations,measurements(process.argv[4]));
if(process.argv[4]) assert.deepEqual(data.counterTrials,counterTrials(process.argv[4]));
assert.equal(new Set(data.counterTrials.map(r=>r.batch)).size,8);
for(const r of data.counterTrials) {
  assert.ok(performance.includes(r.batch));
  assert.ok(!performance.includes("undefined</td>"));
  assert.ok(performance.includes((r.first_ms/1000).toFixed(2)+' s'));
}
