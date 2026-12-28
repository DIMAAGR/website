// Adds every roadmap app to the catalogue with the state recorded in the Aether repository.
// Run after update_roadmap.mjs and before refresh_app_icons.py.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const log='docs/progress/engineering-log.md', plan='tasks/187-ecossistema-google.md';
const web='tasks/226-webview-nativa.md', store='tasks/evidencias/205/README.md';
const seen=note=>['Observed',note], some=note=>['Partial',note], open=note=>['Not verified',note];

// Laboratory runs. "Usable" means that the main use worked and the battery is not complete.
const laboratory = {
  'me.zhanghai.android.files':{status:'Usable',version:'1.7.5',origin:'F-Droid',framework:'Android / Native',category:'Files',build:'0.23.56 (build 214)',date:'2026-12-27',source:plan,
    reason:'Manages files, folders and zip archives in the laboratory. The FTP server does not start. Sharing and language still need a check.',
    checks:{Startup:seen('Opens to the file list.'),Rendering:seen('Lists, menus, drawer, settings and dark mode were checked in captures.'),Keyboard:seen('Names typed for new files and folders.'),'Mouse and touch':seen('Menus, selection, moving and sorting work.'),Networking:some('The FTP server cannot listen for connections yet.'),Filesystem:seen('Creates, renames, copies, moves, zips, extracts and deletes files.'),Persistence:seen('Sort order and dark mode are kept after reopening.'),'Window resizing':seen('Resizing was checked.')}},
  'de.danoeh.antennapod':{status:'Partial',version:'3.13.0',origin:'F-Droid',framework:'Android / Native',category:'Media',build:'0.23.66 (build 224)',date:'2026-12-28',source:plan,
    reason:'Subscribes, downloads and plays episodes in the laboratory, without sound. Audio output is planned for M08.',
    checks:{Startup:seen('Opens to its first screen.'),Rendering:seen('Search, episodes, notes, statistics and settings draw.'),Audio:['Failed','The player advances, but there is no sound. Planned for M08.'],Networking:seen('Searches, subscribes and downloads episodes of 70 and 91 MB.'),Filesystem:seen('Downloaded episodes are saved and deleted.'),Persistence:some('The theme is kept.'),'Application lifecycle':open('Background playback was not tested.')}},
  'org.schabi.newpipe':{status:'Partial',version:'0.29.3',origin:'F-Droid',framework:'Android / Native',category:'Media',build:'0.23.66 (build 224)',date:'2026-12-28',source:plan,
    reason:'Searches and opens video pages with comments in the laboratory. Video and sound wait for M08.',
    checks:{Startup:seen('Opens to its first screen.'),Rendering:some('Tabs, video pages, comments and settings draw. The video does not play yet.'),Audio:open('Planned for M08.'),Networking:seen('Search and video pages load from the network.'),Filesystem:open('Downloading a video was not tested.')}},
  'com.ichi2.anki':{status:'Usable',version:'F-Droid build',origin:'F-Droid',framework:'Android / WebView',category:'Education',build:'0.23.68 (build 226)',date:'2026-12-28',source:web,
    reason:'Creates, previews and reviews cards in the laboratory. Import, export, backup, theme and media were not tested.',
    checks:{Startup:seen('Opens and reopens.'),Rendering:seen('Card preview, review, browser, statistics and settings draw.'),Filesystem:open('Import, export and backup were not tested.'),Persistence:seen('Decks and cards are kept after reopening.')}},
  'net.thunderbird.android':{status:'Boots',version:'26.1',origin:'F-Droid',framework:'Android / Native',category:'Communication',build:'0.23.70 (build 228)',date:'2026-12-28',source:plan,
    reason:'Opens up to account setup in the laboratory. No mail account was used, so reading and sending mail were not tested.',
    checks:{Startup:seen('Opens to the welcome screen.'),Rendering:seen('Welcome, account setup and import screens draw.'),Networking:open('Needs a mail account.')}},
  'com.adilhanney.saber':{status:'Usable',version:'1.37.1',origin:'F-Droid',framework:'Flutter',category:'Productivity',build:'0.23.69 (build 227)',date:'2026-12-28',source:log,
    reason:'Creates, draws, saves and reopens a note in the laboratory. Export, import, theme and language were not tested.',
    checks:{Startup:seen('Opens to its first screen.'),Rendering:seen('Drawings appear on the page.'),'Mouse and touch':seen('Draws with the pointer.'),Filesystem:open('Export and import were not tested.'),Persistence:seen('A saved note reopens.')}},
  'org.wikipedia':{status:'Usable',version:'Play Store build',origin:'Google Play',framework:'Android / WebView',category:'Education',build:'0.23.70 (build 228)',date:'2026-12-28',source:log,
    reason:'Articles, search, tabs, languages, settings and saved articles without a network work in the laboratory. Sharing was not tested.',
    checks:{Installation:seen('Installed from three APKs delivered by the original Play Store. The confirmation came from the command line.'),Startup:seen('Opens and continues past the welcome screen.'),Rendering:seen('Articles, pictures, contents and dark theme draw.'),Keyboard:open('A real keyboard with the window in front was not tested.'),'Mouse and touch':some('Links, menus and scrolling work in scripted sessions. A real trackpad was not tested.'),Networking:seen('Loads articles and reports a missing connection.'),Persistence:seen('A saved article opens with pictures and no network.'),'Window resizing':seen('Resizing was checked.')}},
  'org.fdroid.fdroid':{status:'Usable',version:'2.0.3',origin:'F-Droid',framework:'Android / Native',category:'App stores',build:'0.23.66 (build 224)',date:'2026-12-28',source:store,
    reason:'Indexes, searches, downloads and installs an app in the laboratory. Updates, removal, theme and language were not tested.',
    checks:{Startup:seen('Opens and builds its catalogue.'),Rendering:seen('Search, app pages, pictures, repositories and settings draw.'),Networking:seen('Indexed 5,184 apps and downloaded one.'),Filesystem:some('One app was installed. The confirmation came from the command line, not from a click in Aether Installer.')}},
  'com.android.vending':{status:'Partial',version:'29.2.15',origin:'Google original',framework:'Android / Native',category:'App stores',build:'0.23.63 (build 221)',date:'2026-12-28',source:'tasks/evidencias/238/README.md',
    reason:'The original store opens, signs in, downloads and installs a free app, in the laboratory only. Aether does not distribute it.',
    checks:{Startup:seen('Opens to its home page.'),Rendering:seen('Home, search and app pages draw.'),Networking:seen('Signs in through microG, searches and downloads.'),Filesystem:some('Free apps installed in single runs, confirmed from the command line. Updates and removal were not tested.')}},
  'com.google.android.apps.docs':{status:'Boots',version:'Code 212668145',origin:'Google original',framework:'Android / Native',category:'Productivity',build:'Unnumbered laboratory build',date:'2026-12-27',source:'tasks/evidencias/236/README.md',
    reason:'Signs in and lists the files of an account, in the laboratory only. Nothing beyond opening was tested.',
    checks:{Startup:seen('Opened in two runs.'),Rendering:some('The file list was seen. Other screens were not.'),Networking:some('Lists files. Uploads and changes were not tested.')}},
  'com.google.android.gm':{status:'Boots',version:'Code 63090659',origin:'Google original',framework:'Android / Native',category:'Communication',build:'Unnumbered laboratory build',date:'2026-12-27',source:'tasks/evidencias/235/README.md',
    reason:'Opens the inbox of an account, in the laboratory only. Reading and sending mail were not tested.',
    checks:{Startup:seen('Goes from the welcome screen to the inbox in one session.'),Rendering:some('The inbox was seen. Other screens were not.'),Networking:some('The inbox loads. Sending was not tested.')}}
};
const vlc={kind:'Application session',status:'Perfect',date:'2026-12-25',build:'0.23.9 (build 167), not in the public beta',
  reason:'Passed the full battery. Limits: no sound and no video thumbnails until M08.',
  checks:Object.fromEntries(Object.entries({
    Installation:['Observed','Aether checked the APK and installed it.','748287c33fc6080370dda7253f1c925e'],
    Startup:['Observed','Opens and reopens. One measured opening took 5.4 seconds.','57f60d4842c27676447a5f11f3b32187'],
    Rendering:['Observed','Video, controls, menus, settings and black theme draw correctly. Thumbnails of videos are missing.','cf0cb3bb73c392dc31e3d5f1e129395c'],
    Keyboard:['Observed','Types with accents, selects, copies, deletes and pastes.','a43c52e5b557e7dc71e074cdffd44cc7'],
    'Mouse and touch':['Observed','Menus, browsing and scrolling work.','a43c52e5b557e7dc71e074cdffd44cc7'],
    Audio:['Not verified','There is no audio output yet. Planned for M08.'],
    Networking:['Not verified','Network streams were not part of the battery.'],
    Filesystem:['Observed','Plays an MKV file, with seeking, from shared storage.','cf0cb3bb73c392dc31e3d5f1e129395c'],
    Persistence:['Observed','The black theme and the language are kept after reopening.','4a1e53821d125d78f52612fc2775e364'],
    'Window resizing':['Observed','Adapts to a resized window and to full screen.','57f60d4842c27676447a5f11f3b32187'],
    'Application lifecycle':['Observed','Loses focus, closes and reopens normally.','24c7a12c08830f2b5360f5157994461f'],
    'GPU acceleration':['Not applicable',"The interface draws with Android's own renderer. Aether presents it through Metal."]
  }).map(([k,[result,note,id]])=>[k,{result,note,...(id&&{evidence:'activity-'+id})}]))};
const capabilities=Object.keys(vlc.checks);
const groups={A:'Utilities',B:'Productivity',C:'Media',D:'Navigation',E:'Web and AI',F:'Communication',G:'System'};
const planned={
  'org.thoughtcrime.securesms':'Selected for M07.5. Not tested yet.',
  'com.google.android.gms':'Not running. Aether uses microG in the laboratory, and still refuses the original package.',
  'com.google.android.webview':'This package was not run. In the laboratory, Aether answers WebView with the WebKit of macOS.'
};

const root=process.argv[2]||'..', data=JSON.parse(fs.readFileSync('dist/data.json','utf8'));
const group=Object.fromEntries(fs.readFileSync(path.join(root,'tasks/evidencias/187/disponibilidade.tsv'),'utf8').trim().split(/\r?\n/).slice(1).map(l=>{const [g,p]=l.split('\t');return [p,g]}));
const added=[];
for(const target of data.googleTargets){
  const pkg=target.package, run=laboratory[pkg], known=data.apps.find(a=>a.package===pkg);
  const app=known||{id:pkg,name:target.name,package:pkg,framework:'Unknown',version:'—',abi:[],date:'—',reports:0,origin:pkg==='org.thoughtcrime.securesms'?'Official site':'Google Play',category:groups[group[pkg]]||'Communication'};
  // The static inspection of 16 December stays on the entry when a later run replaces it.
  if(app.kind==='Static inspection') app.inspection={version:app.version,sha256:app.sha256,date:app.date};
  if(pkg==='org.videolan.vlc') Object.assign(app,vlc);
  else if(run){
    assert.ok(fs.existsSync(path.join(root,run.source)),run.source);
    const checks=Object.fromEntries(capabilities.map(name=>{
      const [result,note]=run.checks[name]||['Not verified','No recorded result.'];
      return [name,{result,note}];
    }));
    Object.assign(app,{kind:'Laboratory run',...run,checks});
    delete app.sha256;
  } else Object.assign(app,{kind:'Planned target',status:'Planned',reason:planned[pkg]||'Selected for M07.5. Nobody has run it in Aether yet.'});
  added.push(app);
}
// Apps of the ten cohorts. One that already has a card keeps it, with its result.
const themes={
  Media:'vanilla auxio booming vinylmusicplayer voicerecorder timidityae transistor mpv aves jellyfin tuner',
  Files:'amaze diskusage syncthingfork nextcloud documents',
  Reading:'MjPdfReader mupdf koreader foobnix feeder ash.reader',
  Productivity:'ttsutil keepass org.tasks uhabits xournal joplin paint davdroid anysoftkeyboard',
  'App stores':'fdroid.nearby droidify',
  Education:'phyphox bnyro.translate',
  Utilities:'screenshottile fossify.camera barcodescanner CodeScanner opencamera sensorspot gadgetbridge kdeconnect',
  Games:'unciv supertuxkart mindustry shatteredpixel',
  Navigation:'compass organicmaps osmand streetcomplete blau opentracks owntracks runnerup trackbook gpscockpit oeffi',
  Communication:'challegram simplex k9 fossify.phone faircode cheogram conversations vector.app fluffychat fossify.messages tusky',
  'Web and AI':'fennec duckduckgo privacybrowser',
  Development:'intentintercept caniwebview'
};
const cohortApps=[];
for(const cohort of data.cohorts)for(const target of cohort.candidates){
  if(added.some(a=>a.package===target.package)||data.apps.some(a=>a.package===target.package&&a.kind!=='Planned target')) continue;
  const known=data.apps.find(a=>a.package===target.package);
  const category=Object.keys(themes).find(k=>themes[k].split(' ').some(w=>target.package.includes(w)));
  assert.ok(category,target.package);
  cohortApps.push(Object.assign(known||{id:target.package,name:target.name,package:target.package},{category,framework:target.flutter?'Flutter':'Unknown',status:'Planned',kind:'Planned target',version:target.version,abi:target.abi==='ARM64'?['arm64-v8a']:[],date:'—',reports:0,origin:'F-Droid',reason:`Planned for ${cohort.id}. There is no recorded run in Aether.`}));
}
const order=['Perfect','Usable','Partial','Boots','Planned'];
const moved=new Set([...added,...cohortApps]);
const rest=data.apps.filter(a=>!moved.has(a)), at=rest.findLastIndex(a=>a.kind==='Application session')+1;
rest.splice(at,0,...[...moved].sort((a,b)=>order.indexOf(a.status)-order.indexOf(b.status)));
data.apps=rest;
for(const app of data.apps){
  delete app.milestone;delete app.milestones;
  const listed=data.cohorts.filter(c=>c.candidates.some(t=>t.package===app.package)).map(c=>c.id);
  if(data.googleTargets.some(t=>t.package===app.package)) listed.push('M07.5');
  if(listed.length) app.milestones=listed.sort((a,b)=>Number(a.slice(1))-Number(b.slice(1)));
}
// Packages of the three cards outside the roadmap, confirmed by their Google Play listings.
for(const [id,pkg] of [['minecraft','com.mojang.minecraftpe'],['genshin-impact','com.miHoYo.GenshinImpact'],['whatsapp','com.whatsapp']]) data.apps.find(a=>a.id===id).package=pkg;
data.snapshot='2026-12-28';
data.commits=execFileSync('git',['-C',root,'log','-8','--format=%h%x09%ad%x09%s','--date=short','origin/marco/m07.5'],{encoding:'utf8'}).trim().split('\n')
  .map(l=>{const [hash,date,subject]=l.split('\t');return {hash,date,subject};});
const snapshot=JSON.stringify(data,null,2);
fs.writeFileSync('dist/data.json',snapshot+'\n');
fs.writeFileSync('dist/data.js','window.AETHER_DATA = '+snapshot+';\n');
