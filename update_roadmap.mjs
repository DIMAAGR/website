import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const groups = [
  ['Installation & local navigation', 'Install a package, open Calculator, follow nested screens and return with the calculation intact. Edit and reopen a note in Notes. Track startup and gesture latency. Closing M07 also requires at least 14 distinct apps rated Perfect with aether run on QuickCore.'],
  ['Audio & playback', 'Play, pause, seek and recover audio focus. Interrupt speech synthesis. Confirm that playback stops and resources are released.'],
  ['Files & documents', 'Open, edit and reopen documents. Inspect test intents and revoke URI access during a read.'],
  ['Editing & productivity', 'Preserve selections, edits and local state across restarts. Test keyboard and autofill providers with synthetic data.'],
  ['Connectivity & catalogues', 'Browse a catalogue, discover a local peer, cancel transfers and handle network loss without leaking data between sessions.'],
  ['Graphics, video & Flutter', 'Present a Flutter release build, compare frame pacing and verify video playback during resize. Revoke test surface capture.'],
  ['Capture & sensors', 'Grant, deny and revoke access to cameras, microphones, sensors and simulated BLE peripherals. Verify that observers stop.'],
  ['Maps & location', 'Follow synthetic routes with location available, unavailable and revoked. Check GNSS callbacks and measure update costs.'],
  ['Communication & background work', 'Check notifications, cancellation and recovery after suspension. Exercise simulated calls and measure idle memory and energy.'],
  ['Web & final integration', 'Distinguish external links, custom tabs and embedded content with a dedicated WebView diagnostic. Replay earlier workflows across all three regimes, the CLI and Studio.']
];
const states = [
  ['Concluída. Encerrada sem ganho','Closed without improvement'],
  ['Concluída','Completed'],['Em andamento','In progress'],['Em investigação','Investigating'],
  ['Planejada','Planned'],['Condicional','Conditional'],['Adiada','Deferred'],['Bloqueada','Blocked']
];

const extraTitles = {
  'AET-205':'Support installation by third-party apps',
  'AET-225':'Zephyr 0.1: first version used alongside M07.5',
  'AET-227':'GApps: read and inventory distributions',
  'AET-228':'GApps: find the original of a repackaged APK',
  'AET-229':'GApps: install, update and roll back as a group',
  'AET-230':'GApps: system components without privileges',
  'AET-231':'Original Play services as an unprivileged provider',
  'AET-232':'GApps in the CLI and Aether Settings',
  'AET-233':'GApps: MindTheGapps, NikGapps and BiTGApps',
  'AET-234':'On-demand provider: the right process, one verification',
  'AET-235':'Generic sharedUserId and signature rotation',
  'AET-236':'4 KiB libraries in apps that do not extract them'
};

export function roadmap(root){
  const read=p=>fs.readFileSync(path.join(root,p),'utf8');
  const links=JSON.parse(read('.github/roadmap/issue-links.json'));
  const titles=Object.fromEntries(read('.github/roadmap/titles.tsv').trim().split(/\r?\n/).map(line=>{
    const [number,title]=line.split('\t');
    return ['AET-'+number,title];
  }));
  // English titles for tasks without a line in titles.tsv yet.
  for(const [key,title] of Object.entries(extraTitles)) titles[key] ??= title;
  const tracker=read('MARCOS.md');
  const source=read('docs/roadmap/coortes-pos-m06.md');
  const packages=new Set(), issues=new Set();
  function tasks(id){
    const section=tracker.split('## '+id+' · ')[1]?.split('\n## ')[0];
    assert.ok(section,id);
    const items=[...section.matchAll(/^\| \[(AET-\d+)\]\(tasks\/([^)]+)\) · .*? \| ([^|]+)/gm)].map(([,key,file,status])=>{
      const issue=links[key]??null, state=states.find(([start])=>status.startsWith(start))?.[1];
      // A task without a published issue links to its file.
      assert.ok(titles[key] && state && (issue===null || Number.isSafeInteger(issue) && issue>0),key);
      assert.ok(issue===null || !issues.has(issue),key);
      if(issue!==null) issues.add(issue);
      return [key,titles[key],state,issue,file];
    });
    const totals=tracker.split('\n').find(l=>l.startsWith('| '+id+' · ')||l.startsWith('| **'+id+' · '))?.match(/(\d+) de (\d+) \|$/);
    assert.equal(items.length,Number(totals?.[2]),id);
    assert.equal(items.filter(t=>t[2]==='Completed'||t[2]==='Closed without improvement').length,Number(totals[1]),id);
    return items;
  }
  const cohorts=groups.map(([title,goal],i)=>{
    const id='M'+String(i+7).padStart(2,'0');
    const section=source.split('## '+id+' · ')[1]?.split('\n## ')[0];
    assert.ok(section,id);
    const candidates=section.split('\n').filter(l=>/^\| \d+ \|/.test(l)).map(line=>{
      const [,number,label,key,version,abi]=line.split('|').map(x=>x.trim());
      const pkg=key.slice(1,-1);
      assert.equal(Number(number),packages.size+1);
      assert.match(pkg,/^[\w.]+$/);
      assert.ok(!packages.has(pkg),pkg);
      packages.add(pkg);
      const name=label.match(/^\[([^\]]+)\]/)?.[1];
      assert.ok(name && label.includes('](https://f-droid.org/packages/'+pkg+'/)') && version,pkg);
      assert.ok(['ARM64','Sem indicação'].includes(abi));
      return {name,package:pkg,version,abi:abi==='ARM64'?abi:'Unspecified',flutter:label.includes('[Flutter]')};
    });
    assert.equal(candidates.length,10,id);
    return {id,title,goal,tasks:tasks(id),candidates};
  });
  const excluded=new Set(['com.google.android.street','com.google.android.apps.walletnfcrel']);
  const services=new Set(['com.google.android.gms','com.android.vending','com.google.android.gsf','com.google.android.webview']);
  const labels={'com.android.vending':'Google Play Store','com.google.android.gsf':'Google Services Framework',
    'com.google.android.calculator':'Google Calculator','com.google.android.deskclock':'Google Clock','com.google.android.contacts':'Google Contacts'};
  const google=read('tasks/evidencias/187/disponibilidade.tsv').trim().split(/\r?\n/).slice(1)
    .map(row=>row.split('\t')).filter(([,pkg])=>!excluded.has(pkg))
    .map(([,pkg,,name])=>({package:pkg,name:labels[pkg]||name,type:services.has(pkg)?'Component':'Google ecosystem'}));
  const selection=read('tasks/187-ecossistema-google.md').split('**Dez apps de fora do Google')[1].split('\n\n')[1];
  const extras=selection.split('\n').slice(2).map(row=>{
    const [,name,pkg]=row.split('|').map(x=>x.trim());
    return {name,package:pkg,type:'Third-party app'};
  });
  assert.equal(extras.length,10);
  return {cohorts,googleTasks:tasks('M07.5'),googleTargets:[...google,...extras]};
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const root=process.argv[2]||'..';
  const data=JSON.parse(fs.readFileSync('dist/data.json','utf8'));
  delete data.postM06;
  Object.assign(data,roadmap(root));
  const snapshot=JSON.stringify(data,null,2);
  fs.writeFileSync('dist/data.json',snapshot+'\n');
  fs.writeFileSync('dist/data.js','window.AETHER_DATA = '+snapshot+';\n');
}
