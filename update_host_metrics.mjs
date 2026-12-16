import fs from 'node:fs';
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

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const data=JSON.parse(fs.readFileSync('dist/data.json','utf8'));
  data.hostOperations=measurements(process.argv[2]);
  const snapshot=JSON.stringify(data,null,2);
  fs.writeFileSync('dist/data.json',snapshot+'\n');
  fs.writeFileSync('dist/data.js','window.AETHER_DATA = '+snapshot+';\n');
}
