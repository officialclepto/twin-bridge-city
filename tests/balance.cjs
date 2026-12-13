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
// Run with node tests/balance.cjs. Browser stubs leave image loading pending.
// Drive the shipping simulation directly, with no audio, saves or network.
const assert = require('node:assert/strict');
const game = ioFS.readFileSync(process.argv[2] || 'android/app/src/main/assets/index.html','utf8');
eval(game.split('<script>')[1].split('</script>')[0] + '\n(' + checks.toString() + ')()');
// JSON lines: fighter IDs, CPU levels, P1 win (+1), loss (-1) or draw (0),
// elapsed round clock ticks and the two move counters. Set FOCUS to one roster
// ID, MIRRORS_ONLY=1 for difficulty tests, or SEED_OFFSET for another run.
// Paired one-round CPU tests. Each matchup plays both sides with the same seed.
// Exclude hazards, perks, story scaling and difficulty HP bonuses.
function checks(){
  mode=1; SET.hazards=false; SET.diff='normal'; stage=STAGES[0];
  readInput=()=>cpuInput(P[0],P[1]);
  let seed;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function roundTest(a,b,l,r,s){
    seed=s+Number(process.env.SEED_OFFSET || 0); tick=0;
    startMatch(a,b,true); scene='fight';
    P.forEach((f,i)=>{f.cpu=true; f.lvl=i?r:l; f.perk='none'});
    startRound(); phase='fight'; P.forEach(computePose);
    const moves=[{},{}];
    while(phase==='fight' && tick<6000){
      tick++; updateFight(); updateEffects();
      for(const f of P) if(!hitstop && f.t===0){
        const k=f.state==='punch'||f.state==='kick'?f.atk:f.state;
        moves[f.side][k]=(moves[f.side][k]||0)+1;
      }
    }
    assert.ok(phase!=='fight' && P.every(f=>Number.isFinite(f.hp+f.x+f.y)));
    console.log(JSON.stringify([a,b,l,r,P[0].wins-P[1].wins,3600-roundTimer,...moves]));
  }
  for(let i=0;i<ORDER.length;i++){
    const a=ORDER[i];
    const focus=process.env.FOCUS;
    if (!focus || a===focus) {
      for(const [l,r] of [[.22,.55],[.55,.95]]) for(const flip of [0,1])
        roundTest(a,a,flip?r:l,flip?l:r,701+i*3571);
    }
    if(process.env.MIRRORS_ONLY) continue;
    for(let j=i+1;j<ORDER.length;j++){
      if(focus && a!==focus && ORDER[j]!==focus) continue;
      if(process.env.SAMPLE && ![1,5,11,17,31,37,43,47].includes(j-i)) continue;
      const b=ORDER[j],s=1709+i*8191+j*997;
      roundTest(a,b,.55,.55,s); roundTest(b,a,.55,.55,s);
    }
  }
  process.stdout.write("",()=>process.exit(0));
}
