import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

export function measurements(file) {
  const rows=fs.readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line));
  return ['inode-cli','inode-native','ready-poll','ready-kqueue'].map(mode=>{
    const samples=rows.filter(s=>s.mode===mode && s.ok===true);
    const values=samples.map(s=>s.wall_ms).sort((a,b)=>a-b);
    assert.deepEqual(samples.map(s=>s.pair),Array.from({length:20},(_,i)=>i));
    assert.ok(values.every(v=>Number.isFinite(v) && v>=0));
    const median=Number(((values[9]+values[10])/2).toFixed(3));
    const p95=Number(values[18].toFixed(3));
    const summary=rows.find(s=>s.mode===mode && s.metric==='wall_ms');
    assert.equal(summary.failed,0);
    assert.equal(summary.median,median);
    assert.equal(Number(summary.p95.toFixed(3)),p95);
    return {mode,median,p95};
  });
}

export function counterTrials(file) {
  const variants = ['before-cache','directory-cache','apfs','renderer','preflight','storage-dispatch','focus'];
  return variants.flatMap(variant=>{
    const source='public-'+variant+'.jsonl';
    const lines=fs.readFileSync(path.join(path.dirname(file),source),'utf8').trim().split('\n');
    return lines.map(line=>{
      const {batch,resources:r,cached,system_count,scan_ms,ms}=JSON.parse(line);
      assert.match(batch,/^[a-f0-9]{10}$/);
      assert.ok(r.revoked && r.withdrawn && r.started===r.reaped && !r.forced && !r.unmatched);
      assert.ok(r.presentations>0 && ms['session.prepare']===0 && ms['metal.presented']>ms['activity.spawn']);
      assert.ok(Number.isInteger(cached) && cached<=system_count && scan_ms>0);
      return {source,variant,batch,cached,system_count,scan_ms,first_ms:ms['metal.presented'],drops:r.drops};
    });
  });
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const data=JSON.parse(fs.readFileSync('dist/data.json','utf8'));
  data.hostOperations=measurements(process.argv[2]);
  data.counterTrials=counterTrials(process.argv[2]);
  const snapshot=JSON.stringify(data,null,2);
  fs.writeFileSync('dist/data.json',snapshot+'\n');
  fs.writeFileSync('dist/data.js','window.AETHER_DATA = '+snapshot+';\n');
}
