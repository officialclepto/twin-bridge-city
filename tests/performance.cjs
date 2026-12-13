const ioFS = require('node:fs');
const noop = () => {};
const el = {
  remove:noop, cloneNode:()=>({...el}), style:{},
  classList:{add:noop, remove:noop, toggle:noop},
  addEventListener:noop, appendChild:noop, querySelectorAll:()=>[]
};
const createCanvas = () => ({...el, getContext:()=>({setTransform:noop})});
const c = createCanvas();
Object.assign(global,{
  window:global, location:{search:''}, innerWidth:844, innerHeight:390, ontouchstart:null,
  Image:class {}, addEventListener:noop, requestAnimationFrame:noop,
  document:{
    ...el, body:el, head:el, getElementById:k=>k==='game'?c:el,
    createElement:k=>k==='canvas'?createCanvas():el
  },
  localStorage:{getItem:()=>null,setItem:noop},
  Audio:class { play(){return Promise.resolve()} pause(){} load(){} addEventListener(){} }
});
// Run with node tests/performance.cjs. Browser stubs leave image loading pending.
// Drive the shipping simulation directly, with no audio, saves or network.
const assert = require('node:assert/strict');
const game = ioFS.readFileSync(process.argv[2] || 'android/app/src/main/assets/index.html','utf8');
eval(game.split('<script>')[1].split('</script>')[0] + '\n(' + checks.toString() + ')()');
// Simulate image dimensions and delayed audio loads without retaining megabytes
// of pixels. The regular Canvas benchmark runs separately on actual art.
async function checks() {
  const requested=[];
  global.Image=class {
    set src(path){
      requested.push(path);
      this.complete=true;
      this.width=this.naturalWidth=path.includes('atlas_')?4096:512;
      this.height=this.naturalHeight=path.includes('atlas_')?2048:512;
      if(this.onload) queueMicrotask(()=>this.onload());
    }
  };
  await loadAssets();
  const sheets=()=>Object.keys(IMG_STORE).filter(k=>k.startsWith('atlas_') && IMG_STORE[k]);
  assert.equal(sheets().length,0);
  assert.ok(!requested.some(p=>p.endsWith('_plate.webp') || p.endsWith('_thumb.webp')));
  assert.ok(IMG.logo.width && IMG.menubg.width);
  tourn={cup:0,party:true,n:8,picks:ORDER.slice(0,8)};
  beginTourn();
  assert.equal(sheets().length,0);
  assert.ok(tourn.e.every(f=>IMG_STORE[f.id+'_tile'].width));
  tourn=null;
  for(let i=0;i<ORDER.length*5;i++) {
    const a=ORDER[i%ORDER.length], b=ORDER[(i+1)%ORDER.length];
    stage=STAGES[i%STAGES.length];
    startMatch(a,b,true);
    const original=IMG_STORE['atlas_'+a+'_f'];
    assert.equal(sheets().length,4);
    assert.ok(original.width && IMG_STORE['atlas_'+b+'_l'].width);
    startMatch(a,b,true);
    assert.equal(IMG_STORE['atlas_'+a+'_f'],original);
    lazyTick+=150; lazyEvict();
    assert.ok(IMG_STORE['stage_'+stage.id].width);
    assert.equal(sheets().length,4);
  }
  startMatch('tp','tp',true);
  assert.equal(sheets().length,2);
  let renders=0,steps=0;
  const oldRender=render, oldStep=step;
  render=()=>renders++;step=()=>steps++;
  for(const hz of [60,90,120,144]){
    last=acc=steps=renders=0;
    for(let i=0;i<=hz*10;i++)frame(100+i*1000/hz);
    assert.ok(Math.abs(steps-600)<=1);
    assert.ok(renders<=601 && renders>=595);
  }
  const stats={last:null,gaps:[]};
  for(let i=0;i<=60;i++)updateFrameStats(i*1000/60,stats);
  assert.match(stats.label,/60 FPS.*16.7 ms/);
  updateFrameStats(3000,stats);assert.equal(stats.gaps.length,0);
  render=oldRender;step=oldStep;
  let pending=0,peak=0;
  const paths=[];
  global.fetch=async path=>{
    paths.push(path);pending++;peak=Math.max(peak,pending);
    return {arrayBuffer:async()=>path};
  };
  AC={createGain:()=>({gain:{},connect:noop}),decodeAudioData:(path,ok,no)=>{
    queueMicrotask(()=>{pending--;if(path.includes('vo_round2.'))no();else ok({duration:1});});
  }};
  loadCustomAudio();
  prioritizeClips(['name_tp']);
  await new Promise(r=>setImmediate(r));
  assert.equal(peak,4);assert.equal(audioQueue.length,0);
  assert.equal(new Set(paths).size,paths.length);
  assert.ok(paths.slice(0,5).some(p=>p.includes('vo_name_tp.')));
  assert.ok(CUSTOM.music_title && CUSTOM.vo_ko && !CUSTOM.vo_round2);
  console.log('PASS bracket, 240 pairs and rematches, mirror, cache eviction, 60/90/120/144 Hz, '+paths.length+' audio requests');
  process.exit(0);
}
