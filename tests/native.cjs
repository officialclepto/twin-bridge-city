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
// Run with node tests/native.cjs. Browser stubs leave image loading pending.
// Drive the shipping simulation directly, with no audio, saves or network.
const assert = require('node:assert/strict');
const game = ioFS.readFileSync(process.argv[2] || 'android/app/src/main/assets/index.html','utf8');
eval(game.split('<script>')[1].split('</script>')[0] + '\n(' + checks.toString() + ')()');
async function checks(){
  const errors=[];
  for(const side of [0,1]) for(const kind of ['hit','block','zero','locked']){
    mode=1; startMatch('clepto','tp'); scene='fight'; startRound(); phase='fight';
    const a=P[side],d=P[1-side]; d.meter=23;
    if(kind==='block') d.setState('block');
    if(kind==='locked') a.locked=10;
    applyHit(a,d,kind==='zero'?0:10,{});
    if(d.meter!==23 || (kind==='hit'?a.meter<=0:a.meter!==0)) errors.push([side,kind,a.meter,d.meter]);
  }
  console.log('Meter discrepancies',errors);
  lbIdx=BOARDS.length-1;
  if(process.env.LIVE_CREW==='1'){
    await lbLoad(true); console.log(lbCache.crew.err,lbCache.crew.rows.map(r=>[r.crew.id,r.n,r.pts]));
    assert.equal(lbCache.crew.rows.length,CREWS.length);
  }
  const reply=(body,ok=true)=>({ok,status:ok?200:400,json:async()=>body});
  global.fetch=async(url,opts)=>{
    if(url.endsWith(':runAggregationQuery')) return reply([{error:{status:'FAILED_PRECONDITION',message:'The query requires an index.'}}],false);
    assert.ok(url.endsWith(':runQuery'));
    const q=JSON.parse(opts.body).structuredQuery;
    const size=q.startAt?1:q.limit;
    return reply(Array.from({length:size},(_,i)=>({document:{name:'users/'+i,fields:{crewPts:{integerValue:'3'},crew:{stringValue:'northend'}}}})));
  };
  await lbLoad(true);
  assert.equal(lbCache.crew.err,'');
  assert.equal(lbCache.crew.rows[0].pts,303);
  global.fetch=async()=>reply([{result:{aggregateFields:{s:{doubleValue:33},n:{integerValue:'2'}}}}]);
  await lbLoad(true); assert.equal(lbCache.crew.rows[0].pts,33);
  global.fetch=async()=>{throw Error('offline')};
  await lbLoad(true); assert.equal(lbCache.crew.err,FB_MSG.NETWORK);
  assert.deepEqual(errors,[]); console.log('PASS meter and crew standings'); process.exit(0);
}
