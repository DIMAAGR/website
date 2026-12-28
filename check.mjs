import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const data=JSON.parse(fs.readFileSync('dist/data.json','utf8'));
assert.equal(data.apps.filter(a=>a.kind==='Controlled fixture').length,4);
assert.equal(data.apps.filter(a=>a.kind==='Static inspection').length,15);
// The five inspected apps that later ran keep their inspection record.
assert.deepEqual(data.apps.filter(a=>a.inspection).map(a=>a.id).sort(),['de.danoeh.antennapod','me.zhanghai.android.files','org.schabi.newpipe','org.videolan.vlc','org.wikipedia']);
const sessions=data.apps.filter(a=>a.kind==='Application session');
assert.equal(sessions.length,17);
assert.deepEqual(sessions.filter(a=>a.status==='Perfect').map(a=>a.id).sort(),['com.bnyro.clock','com.darkempire78.opencalculator','com.ferrarid.converterpro','com.sadellie.unitto','de.justquitstudios.fluttermcsweepy','net.gsantner.markor','net.youapps.calcyou','org.fossify.calendar','org.fossify.clock','org.fossify.filemanager','org.fossify.gallery','org.fossify.math','org.fossify.notes','org.solovyev.android.calculator','org.videolan.vlc']);
assert.ok(sessions.every(a=>['Perfect','Usable','Partial','Boots','Broken'].includes(a.status)&&/^[0-9a-f]{64}$/.test(a.sha256)));
assert.ok(data.apps.filter(a=>a.kind==='Static inspection').every(a=>a.status==='Untested'&&a.reports===0));
const capabilities=['Installation','Startup','Rendering','Keyboard','Mouse and touch','Audio','Networking','Filesystem','Persistence','Window resizing','Application lifecycle','GPU acceleration'];
for(const a of sessions){
  assert.deepEqual(Object.keys(a.checks),capabilities,a.id);
  for(const [name,c] of Object.entries(a.checks)){
    assert.ok(['Observed','Partial','Failed','Not applicable','Not verified'].includes(c.result),a.id+' '+name);
    assert.ok(c.note&&c.note.length<=200,a.id+' '+name+' needs a short note');
    // A tested result names its session. The others only need the reason in the note.
    assert.ok(['Observed','Partial','Failed'].includes(c.result)?/^activity-[0-9a-f]{32}$/.test(c.evidence):c.evidence===undefined||/^activity-[0-9a-f]{32}$/.test(c.evidence),a.id+' '+name);
  }
}
// M07.5: every target is listed, and only a recorded run gets a rating.
const m075=data.apps.filter(a=>a.milestones?.includes('M07.5')), laboratory=m075.filter(a=>a.kind==='Laboratory run');
assert.deepEqual(m075.map(a=>a.package).sort(),data.googleTargets.map(a=>a.package).sort());
assert.equal(new Set(data.apps.map(a=>a.id)).size,data.apps.length);
assert.deepEqual(data.apps.filter(a=>a.status==='Perfect'&&a.kind!=='Application session'),[]);
assert.equal(laboratory.length,11);
for(const a of laboratory){
  assert.ok(['Usable','Partial','Boots'].includes(a.status)&&a.build&&/^2026-12-\d\d$/.test(a.date),a.id);
  assert.ok(a.reason.includes('laboratory')&&/^(tasks|docs)\/[\w./-]+\.md$/.test(a.source),a.id);
  assert.deepEqual(Object.keys(a.checks),capabilities,a.id);
  assert.ok(Object.values(a.checks).every(c=>['Observed','Partial','Failed','Not verified'].includes(c.result)&&c.note),a.id);
}
for(const a of m075.filter(a=>a.kind==='Planned target'))assert.ok(a.status==='Planned'&&!a.checks&&a.date==='—',a.id);
assert.equal(m075.filter(a=>a.status==='Planned').length,48);
assert.ok(data.apps.every(a=>['Application session','Laboratory run'].includes(a.kind)||!a.checks));
// Every roadmap target has exactly one card, which names all of its milestones.
const targets=new Map();
for(const [id,list] of [...data.cohorts.map(c=>[c.id,c.candidates]),['M07.5',data.googleTargets]])for(const t of list)targets.set(t.package,[...(targets.get(t.package)||[]),id]);
assert.equal(targets.size,152);
for(const [pkg,ids] of targets){const cards=data.apps.filter(a=>a.package===pkg);assert.equal(cards.length,1,pkg);assert.deepEqual([...cards[0].milestones].sort(),ids.sort(),pkg);}
const roadmapCards=data.apps.filter(a=>a.milestones);
assert.equal(roadmapCards.length,152);
assert.equal(data.apps.length,175);
assert.equal(roadmapCards.filter(a=>a.status==='Planned').length,122);
assert.ok(data.apps.filter(a=>a.kind==='Planned target').every(a=>a.status==='Planned'&&!a.checks&&a.date==='—'&&a.milestones));
const nodes=new Map();
const fake=()=>({dataset:{},style:{},setAttribute(){},addEventListener(){},focus(){},classList:{toggle(){},remove(){}},querySelector(){return fake()},querySelectorAll(){return []}});
const context={document:{documentElement:fake(),querySelector(s){if(!nodes.has(s))nodes.set(s,fake());return nodes.get(s)},addEventListener(){},querySelectorAll(){return []}},window:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},location:{hash:''},fetch:()=>new Promise(()=>{}),URLSearchParams,console,clearTimeout,setTimeout};
vm.createContext(context);
vm.runInContext(fs.readFileSync('dist/app.js','utf8'),context);
context.fixtureData=data;
vm.runInContext('DATA=fixtureData',context);
const routes=['articlesPage()','home()','compatibility()','downloads()','development()','performance()','showcase()','community()','report("")','docsPage("architecture")','appDetails("fixture-counter")','appDetails("org.wikipedia")','evidencePage()','notFound()'];
for(const route of routes){const html=vm.runInContext(route,context);assert.ok(html.length>160,route);assert.ok(!html.includes('undefined'),route);for(const m of html.matchAll(/src="assets\/([^"]+)"/g))assert.ok(fs.existsSync('dist/assets/'+m[1]),route+': '+m[1]);}
vm.runInContext('filter.q="Counter";',context);assert.ok(vm.runInContext('filtered().length>=1',context));
vm.runInContext('filter.q="unlikely-unknown";',context);assert.equal(vm.runInContext('filtered().length',context),0);
vm.runInContext('filter.q="";filter.kind="Static inspection";',context);assert.equal(vm.runInContext('filtered().length',context),15);
vm.runInContext('compatibility("milestone=M07.5")',context);assert.equal(vm.runInContext('filtered().length',context),60);
for(const c of data.cohorts){vm.runInContext('compatibility("milestone='+c.id+'")',context);assert.equal(vm.runInContext('filtered().length',context),10,c.id);}
vm.runInContext('compatibility("milestone=All")',context);assert.equal(vm.runInContext('filtered().length',context),data.apps.length);
const sourced=data.apps.filter(a=>a.icon&&a.iconSource);
assert.equal(sourced.length,166);
assert.ok(sessions.every(a=>a.icon&&a.iconSource),'every session app has an icon');
assert.equal(data.apps.filter(a=>a.iconSource==='Original APK launcher resource').length,2);
{const origin=JSON.parse(fs.readFileSync('dist/icon-provenance.json','utf8'));for(const a of sourced)assert.ok(origin.some(o=>o.id===a.id&&o.source===a.iconSource&&(o.path||o.url)===a.icon),a.id)}
assert.equal(data.apps.filter(a=>a.iconSource==='Original AOSP APK launcher resource').length,11);
assert.equal(data.apps.filter(a=>a.iconSource==='F-Droid official app listing').length,94);
assert.equal(data.apps.filter(a=>a.iconSource==='Google Play listing').length,54);
for(const a of sourced){if(a.icon.startsWith('assets/'))assert.ok(fs.existsSync('dist/'+a.icon),a.id);else if(a.iconSource==='Google Play listing'){assert.match(a.icon,/^https:\/\/play-lh\.googleusercontent\.com\/[\w\/-]+=s128$/);assert.equal(a.iconPage,'https://play.google.com/store/apps/details?id='+a.package);}else assert.ok(a.icon.startsWith('https://f-droid.org/repo/'),a.id)}
// Without a sourced icon, a card shows a letter and no image.
for(const a of data.apps.filter(a=>!a.icon)){const html=vm.runInContext('appIcon(DATA.apps.find(a=>a.id==='+JSON.stringify(a.id)+'))',context);assert.ok(html.includes('No icon available')&&!html.includes('<img'),a.id);}
assert.ok(vm.runInContext('appIcon(DATA.apps.find(a=>a.id==="org.wikipedia"))',context).includes('alt="Wikipedia icon" loading="lazy"'));
assert.ok(vm.runInContext('compatibility()',context).includes('not affiliated with them or endorsed by them'));
assert.ok(vm.runInContext('homeProof(DATA.apps.find(a=>a.id==="fixture-counter"))',context).includes('counter-close.png'));
{const home=vm.runInContext('home()',context),shown=sessions.filter(a=>a.images);
assert.equal(shown.length,5);
for(const a of shown){assert.ok(home.includes(`data-home-probe="${a.id}"`),a.id);assert.equal(a.images.length,a.captions.length);for(const i of a.images)assert.ok(fs.existsSync('dist/assets/'+i),i)}
assert.ok(!home.includes('data-home-probe="fixture-'));}
console.log('14 page templates, 15 filter cases, evidence classifications, 175 cards, 166 original/provenance icon records, and home demo switch markup checked.');
const snapshot = {window:{}};
vm.runInNewContext(fs.readFileSync('dist/data.js','utf8'),snapshot);
assert.deepEqual(JSON.parse(JSON.stringify(snapshot.window.AETHER_DATA)),data);
const roadmap = vm.runInContext('development()',context);
for(const label of ['M07','Installation &amp; local navigation','8 / 18','5/5','25/25 criteria','34/34','0/19','Google ecosystem','148 distinct apps and 4 components']) assert.ok(roadmap.includes(label),label);
assert.equal(vm.runInContext('roadmapRows().length',context),18);
assert.ok(!roadmap.includes('milestone-Post-M06') && !('postM06' in data));
assert.ok(roadmap.includes('id="milestone-M07.5" class="milestone current"'));
assert.equal(data.cohorts.length,10);
assert.ok(roadmap.includes('at least 14 distinct apps rated Perfect with aether run on QuickCore'));
for(const a of roadmapCards.filter(a=>['Laboratory run','Planned target'].includes(a.kind))){const page=vm.runInContext('appDetails('+JSON.stringify(a.id)+')',context);
  assert.ok(!page.includes('undefined')&&page.includes(a.reason.split("'")[0]),a.id);
  if(a.kind==='Laboratory run')assert.ok(page.includes('not in the public beta'),a.id);}
for(const a of sessions){const page=vm.runInContext('appDetails('+JSON.stringify(a.id)+')',context);
  for(const [name,c] of Object.entries(a.checks))assert.ok(page.includes('<td>'+name+'</td>')&&(!c.evidence||page.includes(c.evidence.slice(0,17))),a.id+' '+name);
  assert.ok(!page.includes('undefined'),a.id);for(const i of a.images||[])assert.ok(page.includes('assets/'+i),i);}
assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(features)',context)),capabilities);
const planned=new Set(), issues=new Set(), tasks=new Set();
for(const [i,c] of data.cohorts.entries()){
  assert.equal(c.id,'M'+String(i+7).padStart(2,'0'));
  assert.equal(c.candidates.length,10,c.id);
  const selected=vm.runInContext("development('cohort="+c.id+"')",context);
  assert.match(selected,new RegExp('<details id="milestone-'+c.id+'"[^>]+ open>'));
  assert.ok(selected.includes(c.goal),c.id);
  for(const a of c.candidates){
    assert.ok(!planned.has(a.package),a.package);
    planned.add(a.package);
    assert.ok(selected.includes('https://f-droid.org/packages/'+a.package+'/'),a.package);
    assert.ok(selected.includes(a.version),a.version);
  }
}
assert.equal(planned.size,100);
assert.equal(data.googleTargets.length,60);
assert.equal(new Set(data.googleTargets.map(a=>a.package)).size,60);
assert.equal(data.googleTargets.filter(a=>a.type==='Component').length,4);
assert.equal(new Set([...planned,...data.googleTargets.map(a=>a.package)]).size,152);
for(const a of data.googleTargets)assert.ok(a.name && roadmap.includes(a.package),a.package);
vm.runInContext("$('#search-query').value='com.google.android.gm';searchResults()",context);
assert.ok(nodes.get('#search-results').innerHTML.includes('cohort=M07.5'));
const portfolio=data.cohorts.flatMap(c=>c.candidates);
assert.equal(portfolio.filter(a=>a.flutter).length,7);
assert.equal(portfolio.filter(a=>a.abi==='ARM64').length,79);
assert.equal(portfolio[5].package,'org.fossify.notes');
assert.equal(portfolio[30].package,'com.menny.android.anysoftkeyboard');
assert.ok(portfolio[39].flutter);
assert.ok(data.cohorts[0].candidates.some(a=>a.package==='org.fossify.math'));
assert.ok(data.cohorts[1].candidates.some(a=>a.package==='org.fossify.musicplayer'));
for(const [id,,state,issue,file] of data.cohorts.flatMap(c=>c.tasks).concat(data.googleTasks)){
  assert.ok(!tasks.has(id)&&(issue===null||!issues.has(issue)),id);
  tasks.add(id);
  if(issue!==null){issues.add(issue);assert.ok(Number.isSafeInteger(issue)&&issue>0,id);}
  assert.ok(file.startsWith(id.slice(4)+'-'),file);
  assert.ok(roadmap.includes(issue===null?'/tasks/'+file+'"':'/issues/'+issue+'"'),id);
  assert.ok(roadmap.includes(state),state);
}
assert.equal(issues.size,102);
vm.runInContext("$('#search-query').value='org.fossify.math';searchResults()",context);
assert.ok(nodes.get('#search-results').innerHTML.includes('#/development?cohort=M07'));
assert.ok(!vm.runInContext('compatibility()',context).includes('10 candidate apps'));
console.log('18 milestones, 10 cohorts, 148 apps and 4 components, 102 issue links and candidate search checked.');
if(process.argv[5]){
  const {roadmap:build}=await import('./update_roadmap.mjs');
  const root=process.argv[5];
  assert.deepEqual(build(root),{cohorts:data.cohorts,googleTasks:data.googleTasks,googleTargets:data.googleTargets});
  console.log('Matched task counts, issue IDs and candidates to Aether source files.');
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
  const external = data.apps.filter(a=>inventory.packages.some(p=>p.inspected&&p.name===a.id));
  const inspected = inventory.packages.filter(p=>p.inspected);
  assert.equal(external.length,inspected.length);
  assert.equal(new Set(external.map(a=>a.package)).size,external.length);
  for (const pkg of inspected) {
    const card = external.find(a=>a.id===pkg.name);
    assert.ok(card,pkg.name);
    assert.equal(pkg.admission,'blocked AET-062');
    assert.equal(card.package,pkg.package,pkg.name);
    for (const key of ['version','sha256']) assert.equal((card.inspection||card)[key],pkg[key],pkg.name);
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

const story=fs.readFileSync('dist/articles/zephyr/index.html','utf8');
assert.ok(fs.readFileSync('dist/index.html','utf8').includes('href="#/articles"'));
assert.ok(vm.runInContext('articlesPage()',context).includes('href="articles/zephyr/"'));
vm.runInContext("$('#search-query').value='Zephyr';searchResults()",context);
assert.ok(nodes.get('#search-results').innerHTML.includes('href="articles/zephyr/"'));
assert.ok(story.includes('href="../../#/articles"'));
assert.equal(story.match(/<h1>/g).length,1);
assert.equal(story.match(/<table>/g).length,4);
assert.equal(story.match(/href="https:\/\//g).length,8);
assert.ok(story.includes('generated with AI') && fs.existsSync('dist/articles/zephyr/cover.png'));
assert.ok(story.includes(vm.runInContext('articles[0].title',context)));
console.log('Articles navigation, Zephyr listing, search and references checked.');
