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
// Run with node tests/presentation.cjs. Browser stubs leave image loading pending.
// Drive the shipping simulation directly, with no audio, saves or network.
const assert = require('node:assert/strict');
const game = ioFS.readFileSync(process.argv[2] || 'android/app/src/main/assets/index.html','utf8');
eval(game.split('<script>')[1].split('</script>')[0] + '\n(' + checks.toString() + ')()');
// Verify event order and gain automation. This does not emulate speaker output.
function checks() {
  let impacts=0;
  SFX.heavy=()=>impacts++;
  mode=1;startMatch('clepto','tp');
  for(let i=0;i<40;i++)step();
  assert.equal(impacts,1);
  const sources=[],calls=[];
  const gain=()=>({connect:noop,disconnect:noop,gain:{value:1,
    setTargetAtTime:(...a)=>calls.push(a),cancelScheduledValues:noop,
    linearRampToValueAtTime:noop,setValueAtTime:noop}});
  AC={currentTime:1,createGain:gain,createBufferSource(){
    const s={connect:noop,disconnect:noop,start(t){this.when=t},stop(t){this.stopped=t??true}};
    sources.push(s); return s;
  }};
  document.documentElement={style:{setProperty:noop}};
  MUSBUS=gain(); SFXBUS=gain(); VOBUS=gain(); musicDuck=gain();
  CUSTOM.music_title={duration:60};
  scene='title';playMusic('title'); const opening=customSrc;
  playMusic('select');assert.equal(customSrc,opening);
  CUSTOM.music_stage2={duration:80};playMusic(MUS.want);
  assert.equal(customSrc,opening);
  playMusic('drill');assert.equal(opening.stopped,1.1);
  opening.onended();assert.ok(customSrc && customSrc!==opening);
  const pending=[];
  const timer=global.setTimeout; global.setTimeout=fn=>pending.push(fn);
  vo(['fight']);assert.equal(pending.length,1);
  CUSTOM.vo_ko={duration:1}; CUSTOM.vo_fight={duration:0.75};
  vo(['ko']);const first=voSrcs[0];
  pending.shift()();global.setTimeout=timer;
  assert.equal(voSrcs.length,1); assert.equal(first.buffer,CUSTOM.vo_ko);
  vo(['fight'],{queue:true});const queued=voSrcs[1];
  assert.ok(queued.when>=first.when+first.buffer.duration);
  assert.equal(calls.at(-2)[0],0.52);assert.equal(calls.at(-1)[0],1);
  assert.ok(calls.at(-1)[1]>=queued.when+queued.buffer.duration);
  SET.voice=false; applySettings();
  assert.ok(first.stopped && queued.stopped && voEnd===0 && !voSrcs.length);
  vo(['fight']);assert.equal(voSrcs.length,0);
  SET.voice=true;SET.music=false;applySettings();vo(['ko']);
  assert.equal(voSrcs.length,1);voSrcs[0].onended();assert.equal(voSrcs.length,0);
  global.setTimeout=fn=>pending.push(fn);
  delete CUSTOM.vo_ko; CUSTOM.vo_perfect={duration:0.9};
  vo(['ko']);vo(['perfect'],{queue:true});
  assert.equal(voSrcs.length,0);
  CUSTOM.vo_ko={duration:1};pending.shift()();global.setTimeout=timer;
  assert.equal(voSrcs.length,2);
  assert.equal(voSrcs[0].buffer,CUSTOM.vo_ko);
  assert.ok(voSrcs[1].when>=voSrcs[0].when+1);
  particles=['leaf','rain','snow','bill','coin','petal'].map(kind=>({kind,x:0,y:0,vx:1,vy:1,life:20,rot:0}));
  updateEffects();assert.ok(particles[0].rot>0 && particles[3].vy>1 && particles[4].vy>1);
  console.log('PASS VS impact, shared music, fade, retry cancellation, queue, ducking, mute, cleanup and particle ticks');
  process.exit(0);
}
