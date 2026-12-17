(() => {
'use strict';
const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const { QuietClock, loudness } = window.QuietMonitor;
const messages = {
  en: {
    habitats:'Choose a habitat', tank:'Fish Tank', woods:'Forest', grass:'Grassland', activity:'Class activity',
    settings:'Settings', full:'Full screen', exitFull:'Exit full screen', close:'Close', animals:'Animals', one:'Animal',
    level:'Noise level', next:'Next animal', start:'Start listening', pause:'Pause', resume:'Resume', waiting:'Allow mic', cancel:'Cancel',
    quiet:'Quiet', noisy:'Noisy', off:'Off', paused:'Paused', demo:'Try demo', demoMode:'Demo · 10×', exitDemo:'Exit demo',
    try:'Try a demo without a microphone', retry:'Try again', done:'Done', reset:'Reset class', confirm:'Reset this class?',
    resetInfo:'Stop listening and restart with three animals and a fresh minute. Your settings will stay the same.',
    empty:'One quiet minute brings a friend back!', join:'A new friend has arrived!', leave:'One friend left. Let’s quiet down.',
    language:'Language', limit:'Noise limit', grace:'Time above limit', strict:'Quieter', flexible:'Louder',
    rules:n=>'Each quiet minute brings a new animal. Stay above the limit for '+n+(n===1?' second':' seconds')+' and one leaves. A brief sound only pauses the timer.',
    privacy:'Sound stays on this device. No audio is recorded or uploaded.',
    micTitle:'Microphone unavailable', blocked:'Allow microphone access in your browser’s site settings, then try again. If you are in a preview, open the link directly in your browser.',
    device:'Check that a microphone is connected, unmuted and available. Then try again.',
    secure:'Open the site directly in an HTTPS browser tab to use the microphone, or try the demo.',
    screenHint:'Use your browser’s full screen option or rotate your device.',
    stopped:'Listening paused.', muted:'Mic muted', tuning:'Adjusting',
    animalsList:{
      tank:['Clownfish','Octopus','Angelfish','Sea turtle','Jellyfish','Blue tang','Pufferfish','Crab','Whale'],
      woods:['Fox','Rabbit','Bear','Squirrel','Fawn','Hedgehog','Raccoon','Owl','Boar'],
      grass:['Lion','Giraffe','Elephant','Zebra','Hippo','Meerkat','Cheetah','Rhino','Gazelle']
    }
  },
  zh: {
    habitats:'選擇場景', tank:'魚缸', woods:'森林', grass:'草原', activity:'課堂狀態',
    settings:'設定', full:'全螢幕', exitFull:'離開全螢幕', close:'關閉', animals:'動物數量', one:'動物數量',
    level:'課室音量', next:'下一隻動物', start:'開始收音', pause:'暫停', resume:'繼續', waiting:'請允許收音', cancel:'取消',
    quiet:'安靜', noisy:'太嘈', off:'未啟動', paused:'已暫停', demo:'試用示範', demoMode:'示範 · 10 倍速', exitDemo:'結束示範',
    try:'試用示範（毋須開啟咪高峰）', retry:'再試一次', done:'完成', reset:'重新開始', confirm:'重新開始課堂？',
    resetInfo:'停止收音，動物數量回復至 3 隻，重新倒數一分鐘。音量等設定會保留。',
    empty:'安靜一分鐘，動物就會回來！', join:'有新朋友來了！', leave:'一隻動物離開了，一起安靜下來吧！',
    language:'語言', limit:'音量上限', grace:'持續超標時間', strict:'較安靜', flexible:'較大聲',
    rules:n=>'每安靜一分鐘，就會有一隻新動物加入。音量連續超標 '+n+' 秒，一隻動物便會離開。短暫的聲響只會暫停倒數。',
    privacy:'只在本機分析音量，不會錄音或上傳聲音。',
    micTitle:'未能使用咪高峰', blocked:'請在瀏覽器的網站設定允許使用咪高峰，然後再試。如正在預覽，請直接在瀏覽器開啟網頁。', device:'請確認咪高峰已連接、沒有靜音及可供使用，然後再試。',
    secure:'請在瀏覽器直接開啟 HTTPS 網頁使用咪高峰，或先試用示範。',
    screenHint:'請使用瀏覽器的全螢幕功能，或將裝置橫放。', stopped:'已暫停收音。', muted:'已靜音', tuning:'調校中',
    animalsList:{
      tank:['小丑魚','八爪魚','神仙魚','海龜','水母','藍倒吊','河豚','螃蟹','鯨魚'],
      woods:['狐狸','白兔','小熊','松鼠','小鹿','刺蝟','浣熊','貓頭鷹','野豬'],
      grass:['獅子','長頸鹿','大象','斑馬','河馬','狐獴','獵豹','犀牛','瞪羚']
    }
  }
};
let pref = {lang:'en', threshold:45, grace:3, habitat:'tank'};
try {
  const saved = JSON.parse(localStorage.getItem('quiet-pals.settings.v1'));
  if (saved) {
    if (saved.lang === 'zh') pref.lang = 'zh';
    if (['tank','woods','grass'].includes(saved.habitat)) pref.habitat = saved.habitat;
    if (Number.isInteger(saved.threshold) && saved.threshold >= 5 && saved.threshold <= 95) pref.threshold = saved.threshold;
    if ([1,3,5,10].includes(saved.grace)) pref.grace = saved.grace;
  }
} catch {}
const save = () => { try {localStorage.setItem('quiet-pals.settings.v1', JSON.stringify(pref))} catch {} };
const msg = key => messages[pref.lang][key];
let mode = 'idle', demo = false, simulateNoise = false;
const liveClock = new QuietClock();
let clock = liveClock;
let previousMode = 'idle', level = 0, toastTimer, generation = 0;
let ctx, source, stream, analyser, samples, track, last = 0, audioWarmup = 0;
let wakeLock, visualState = '';
const controls = all('nav button');
const stage = $('animals');
function announce(key) {
  clearTimeout(toastTimer);
  $('toast').hidden = !key;
  if (!key) return;
  $('toast').dataset.type = key;
  $('toast').textContent = msg(key);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2800);
}
function screenUI(){
  const active = !!(document.fullscreenElement || document.webkitFullscreenElement);
  $('fullscreen').querySelector('use').setAttribute('href',active ? '#shrink' : '#expand');
  const label = msg(active ? 'exitFull' : 'full');
  $('fullscreen').title = label;
  $('fullscreen').setAttribute('aria-label',label);
}
function applyText(){
  document.documentElement.lang = pref.lang === 'zh' ? 'zh-HK' : 'en';
  document.title = pref.lang === 'zh' ? 'Quiet Pals · 課室音量管理' : 'Quiet Pals · Classroom noise monitor';
  all('[data-t]').forEach(el => el.textContent = msg(el.dataset.t));
  all('[data-a]').forEach(el => {
    el.setAttribute('aria-label',msg(el.dataset.a));
    if(el.tagName==='BUTTON') el.title=msg(el.dataset.a);
  });
  $('language').value = pref.lang;
  $('threshold').value = pref.threshold;
  $('delay').value = pref.grace;
  all('#delay option').forEach(el => el.textContent=el.value + (pref.lang==='zh'?' 秒':el.value==='1'?' second':' seconds'));
  $('rules').textContent = msg('rules')(pref.grace);
  $('limitValue').textContent = pref.threshold + ' / 100';
  document.body.style.setProperty('--t',pref.threshold + '%');
  screenUI();
  syncControls();
  paintStats();
}

const meters = all('.bars').map(container => Array.from({length:24}, (_, i) => {
  const bar = document.createElement('i');
  container.append(bar);
  return bar;
}));
function paintMeter(value,loud,state){
  const fill = Math.round(24*value/100);
  const key = [fill,state,pref.threshold,pref.lang,Math.round(value)].join('-');
  if (key === visualState) return;
  visualState = key;
  $('meter').setAttribute('aria-valuenow',Math.round(value));
  for (const bars of meters) bars.forEach((bar,i)=>{
    const over = (i+.5)/24*100 > pref.threshold;
    bar.classList.toggle('on',i<fill);
    bar.style.setProperty('--color',over?'#ff755e':(i+1)/24*100>pref.threshold-8?'#ffc858':'#20cc9b');
  });
  $('status').textContent = msg(state);
  document.body.dataset.mood = loud?'noisy':state;
}
function paintStats(){
  $('number').textContent = clock.count;
  $('noun').textContent = msg(clock.count===1?'one':'animals');
  $('empty').hidden = clock.count !== 0;
  paintClock();
}
function paintClock(){
  const s = clock.seconds;
  const label = s===60?'1:00':'0:'+String(s).padStart(2,'0');
  if ($('timeLeft').textContent !== label) $('timeLeft').textContent = label;
  $('elapsed').setAttribute('stroke-dashoffset',60-clock.quiet/1000);
}
function syncControls(){
  const on = mode==='on', waiting = mode==='waiting';
  $('listen').dataset.on = on;
  $('listen').querySelector('use').setAttribute('href',on?'#pause':waiting?'#close':'#mic');
  $('listen').querySelector('span').textContent = msg(on?'pause':waiting?'cancel':mode==='paused'?'resume':'start');
  $('demo').hidden = !demo;
  $('try').textContent = msg(demo?'exitDemo':'try');
  if(!on) paintMeter(0,false,mode==='paused'?'paused':waiting?'waiting':'off');
  $('quiet').setAttribute('aria-pressed',!simulateNoise);
  $('noisy').setAttribute('aria-pressed',simulateNoise);
}

// Place each animal in its own area. Keep ground animals' feet on the grass.
let pals = [];

const { positions,pose }=window.QuietMovement;
let paths=[], epoch=performance.now(), lastFrame=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function layout(){
  const top=document.querySelector('header').getBoundingClientRect().bottom+7;
  const bottom=document.querySelector('.bottom').getBoundingClientRect().top-9;
  paths=positions(pref.habitat,pals.length,innerWidth,innerHeight,top,bottom);
  pals.forEach((p,i)=>{
    const {x,y,size,k}=paths[i];
    p.style.left=x+'px';
    p.style.top=y+'px';
    p.style.width=size+'px';
    p.style.zIndex=Math.round(y+size/2);
    p.setAttribute('aria-label',msg('animalsList')[pref.habitat][k]);
  });
  draw(performance.now());
}
function draw(now){
  const t=reduced.matches?0:(now-epoch)*.001;
  pals.forEach((p,i)=>{
    const slot=paths[i];
    const {dx,dy,dir,tilt,frame}=pose(slot,t);
    const s=p.lastElementChild.lastElementChild;
    p.style.translate=dx.toFixed(2)+'px '+dy.toFixed(2)+'px';
    if(s.dirX!==dir){ s.dirX=dir; s.style.setProperty('--dir',dir) }
    if(slot.wet)s.style.rotate=tilt.toFixed(2)+'deg';
    if(s.step!==frame) {
      s.step=frame;
      s.classList.toggle('walk',frame>=0);
      s.style.backgroundPosition=frame>=0 ?
        (frame*100/3)+'% '+slot.k*12.5+'%' :
        (slot.k%3)*50+'% '+Math.floor(slot.k/3)*50+'%';
    }
  });
}
function animate(now){
  if(now-lastFrame>=(pals.length>30?39:22) && !reduced.matches && !document.hidden){
    draw(now);lastFrame=now;
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
reduced.addEventListener?.('change',layout);
function renderAnimals(event, rebuild=false) {
  if(rebuild){stage.replaceChildren();pals=[];epoch=performance.now()}
  while(pals.length>clock.count) {
    const p = pals.pop();
    p.classList.remove('arrival','welcome');
    p.classList.add('departure');
    setTimeout(()=>p.remove(),540);
  }
  while(pals.length<clock.count){
    const i=pals.length;
    const el=document.createElement('div');
    el.className='animal arrival';
    el.setAttribute('role','img');
    const body=document.createElement('div');
    body.className='motion';
    const sprite=document.createElement('span');
    sprite.className='sprite';
    body.append(sprite); el.append(body);
    const swim=pref.habitat==='tank';
    el.style.setProperty('--dur',((swim?4.75:2.6)+(i*1.72%2.3))+'s');
    el.style.setProperty('--phase',-(i*2.42+.83)+'s');
    if(event==='join') el.classList.add('welcome');
    pals.push(el);stage.append(el);
    setTimeout(()=>el.classList.remove('arrival','welcome'),2200);
  }
  paintStats();layout();
  if(event) announce(event);
}
function changeScene(next) {
  pref.habitat = next;
  if(next!=='tank'){
    const walking=new Image();
    walking.src=next==='woods'?'art/woods-walk.webp':'art/grass-walk.webp';
  }
  document.body.dataset.scene=next;
  controls.forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===next));
  renderAnimals(null,true);
}
controls.forEach(b=>b.onclick=()=>{
  if(pref.habitat===b.dataset.h) return;
  changeScene(b.dataset.h); save();
});
for(let i=0;i<24;i++){
  const bubble = document.createElement('i');
  const duration = 10+(i*3.14%12);
  bubble.style.cssText='left:'+(3+(i*37.7)%94)+'%;--d:'+duration+'s;--s:-'+(i*8.744%duration)+'s;--r:'+(6+(i*5.7)%24)+'px';
  $('air').append(bubble);
}


function halt(target='paused'){
  ++generation;
  mode=target;
  releaseAudio();
  last=0;
  level=0;
  clock.suspend();
  syncControls();
}
function releaseAudio(){
  if(track) track.onended=null;
  if(stream) stream.getTracks().forEach(t=>t.stop());
  if(source) source.disconnect();
  if(ctx) ctx.close().catch(()=>{});
  ctx=source=stream=track=analyser=samples=null;
  if(wakeLock) wakeLock.release().catch(()=>{});
  wakeLock=null;
}
async function holdScreen(ticket){
  if(!navigator.wakeLock) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if(ticket!==generation) await lock.release();
    else wakeLock=lock;
  } catch {}
}
function showError(text){
  halt(liveClock.quiet || liveClock.count!==3 ? 'paused' : 'idle');
  $('errorText').textContent=msg(text);
  if(!document.hidden && !$('error').open) $('error').showModal();
}
async function listen(){
  announce('');
  if(demo) { mode='on'; last=0; syncControls(); return; }
  const Audio = window.AudioContext || window.webkitAudioContext;
  if(!navigator.mediaDevices?.getUserMedia || !Audio || !window.isSecureContext) return showError('secure');
  const ticket = ++generation;
  mode='waiting';
  syncControls();
  try {
    ctx = new Audio();
    const context = ctx;
    const resume = context.resume().catch(()=>{});
    const mic = await navigator.mediaDevices.getUserMedia({video:false,audio:{
      echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1
    }});
    if(generation!==ticket){mic.getTracks().forEach(t=>t.stop());return}
    stream = mic;
    track = mic.getAudioTracks()[0];
    if(!track || track.readyState!=='live') return showError('device');
    track.onended=()=>{ if(generation===ticket) showError('device') };
    await resume;
    if(generation!==ticket)return;
    if(context.state!=='running')return showError('device');
    source = context.createMediaStreamSource(mic);
    analyser = context.createAnalyser();
    analyser.fftSize=4096;
    samples=new Float32Array(analyser.fftSize);
    // No recorder, audio output or network connection. Analyse locally only.
    source.connect(analyser);
    audioWarmup=performance.now()+350;
    mode='on'; last=0; syncControls();holdScreen(ticket);
  } catch(error) {
    if(generation===ticket) showError(['NotAllowedError','SecurityError'].includes(error.name)?'blocked':'device');
  }
}
function chooseNoise(noisy){
  simulateNoise=noisy;
  syncControls();
}
function toggleDemo(){
  if($('prefs').open)$('prefs').close();
  if($('error').open)$('error').close();
  announce('');
  if(demo){
    halt();
    demo=false;
    clock=liveClock;
    mode=previousMode;
  } else {
    previousMode=mode==='idle'?'idle':'paused';
    halt();
    demo=true;
    clock=new QuietClock();
    simulateNoise=false;
    mode='on';
  }
  syncControls();
  renderAnimals(null,true);
}
function sample(){
  if(mode!=='on'||document.hidden) return;
  const now=performance.now();
  if(!demo && (track.muted || ctx.state!=='running' || now<audioWarmup)){
    last=0;
    clock.suspend();
    paintMeter(0,false,now<audioWarmup?'tuning':'muted');
    return;
  }
  const ms=last?now-last:0;
  last=now;
  if(demo) level=simulateNoise?Math.min(100,pref.threshold+22):Math.max(0,pref.threshold*.48+Math.sin(now/145)*2);
  else {
    analyser.getFloatTimeDomainData(samples);
    const raw=loudness(samples);
    level += (raw-level)*(raw>level?.68:.30);
  }
  const noisy=level>pref.threshold;
  const tuning=$('prefs').open||$('confirm').open||$('error').open;
  paintMeter(level,noisy,tuning?'tuning':noisy?'noisy':'quiet');
  if(tuning||ms>500){clock.suspend();return}
  const action=clock.step(ms*(demo?10:1),noisy,pref.grace*1000);
  if(action)renderAnimals(action);
  paintClock();
}
setInterval(sample,50);
$('listen').onclick=()=>mode==='on'||mode==='waiting'?halt():listen();
$('try').onclick=$('demoError').onclick=$('stopDemo').onclick=toggleDemo;
$('quiet').onclick=()=>chooseNoise(false);
$('noisy').onclick=()=>chooseNoise(true);
$('retry').onclick=()=>{$('error').close();listen()};
$('settings').onclick=()=>{
  if(mode==='waiting') halt();
  announce(''); clock.suspend(); last=0;
  $('prefs').showModal();
};
$('reset').onclick=()=>$('confirm').showModal();
$('agree').onclick=()=>{
  $('confirm').close(); $('prefs').close();
  halt('idle');
  clock.reset();
  announce('');
  syncControls(); renderAnimals(null,true);
};
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
all('dialog').forEach(el=>{
  el.addEventListener('click',event=>{
    if(event.target!==el)return;
    const b=el.getBoundingClientRect();
    if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom) el.close();
  });
  el.addEventListener('close',()=>{last=0;layout()});
});
$('threshold').oninput=e=>{
  pref.threshold=Number(e.target.value);
  $('limitValue').textContent=pref.threshold+' / 100';
  document.body.style.setProperty('--t',pref.threshold+'%');
  save();
};
$('delay').onchange=e=>{
  pref.grace=Number(e.target.value);
  $('rules').textContent=msg('rules')(pref.grace);
  save();
};
$('language').onchange=e=>{
  pref.lang=e.target.value;
  save();applyText();layout();
};
$('fullscreen').onclick=async()=>{
  try {
    if(document.fullscreenElement || document.webkitFullscreenElement)
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else {
      const root=document.documentElement;
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    }
  } catch{announce('screenHint')}
};
document.addEventListener('fullscreenchange',screenUI);
document.addEventListener('webkitfullscreenchange',screenUI);
function away(){
  if(mode==='on'||mode==='waiting'){halt();announce('stopped')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
window.addEventListener('pagehide',away);
window.addEventListener('resize',layout);
if(window.ResizeObserver){
  const observer=new ResizeObserver(layout);
  observer.observe(document.querySelector('.bottom'));
  observer.observe(document.querySelector('header'));
}
applyText();
changeScene(pref.habitat);
document.fonts?.ready.then(layout);
})();
