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
// Run with node tests/release.cjs. Browser stubs leave image loading pending.
// Drive the shipping simulation directly, with no audio, saves or network.
const assert = require('node:assert/strict');
const game = ioFS.readFileSync(process.argv[2] || 'android/app/src/main/assets/index.html','utf8');
eval(game.split('<script>')[1].split('</script>')[0] + '\n(' + checks.toString() + ')()');
function checks(){
  const data = new Map(), failures = [];
  global.localStorage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v)};
  netRoomDone = ()=>{};
  const scenes = ['select','select','net','survmenu','select','storymap','trophies','profile','tournmenu','sidemenu'];
  scenes.forEach((s,i)=>{ startMode(i); assert.equal(scene,s); });
  startMode(4); startMatch('clepto','tp'); matchDone(P[0]);
  assert.equal(PROF.xp,0);
  startMode(1); startMatch('clepto','tp');
  const tiers = ACH.map(tierOf);
  PROF.wins=24; assert.ok(!isUnlocked('gthang'));
  matchDone(P[0]); assert.equal(PROF.xp,50); assert.ok(isUnlocked('gthang'));
  PROF.fights=100;
  assert.ok(ACH.some((a,i)=>tierOf(a)>tiers[i]));
  PROF.noCont=1; SAVE.radioPlays=5; secretCheck();
  assert.ok(isUnlocked('bossy') && isUnlocked('bonbeats'));
  arc={diff:'hard'}; for(let i=0;i<3;i++) streakCheck(P[0]);
  assert.ok(isUnlocked('joe'));
  startMode(5); story.cur=0; storyFail(); assert.ok(!canSkip());
  storyFail(); assert.ok(canSkip()); assert.equal(JSON.parse(data.get('tbc_save')).story.fails[0],2);
  startMode(8); tourn={cup:0,party:false,n:1,picks:[]}; beginTourn('clepto');
  assert.equal(new Set(tourn.e.map(x=>x.id)).size,8);
  for(let i=0;i<7;i++){
    const [r,j]=tournFind();
    tournResolve(r,j,tourn.e[tourn.tiers[r][2*j]].h ? 0 : 1);
  }
  assert.equal(tournFind(),null); openCupCer(); scene='bracket'; openCupCer();
  assert.equal(tourn.champ.id,'clepto'); assert.equal(SAVE.cupOpen,1);
  assert.equal(JSON.parse(data.get('tbc_save')).prof.xp,50+CUPS[0].xp);
  netSend=()=>{}; mode=2; NET.on=true;
  for(const role of ['host','guest']){
    NET.role=role; NET.side=Number(role==='guest');
    netRecv({t:'in',b:3}); NET.lastIn=3; NET.q.push({});
    if(role==='host') netStart('clepto','tp');
    else netRecv({t:'start',a:'clepto',b:'tp',stage:stage.id});
    if(NET.rIn || NET.rHeld || NET.lastIn!==-1 || NET.q.length) failures.push(role+' stale rematch input');
    netInput();
    netRecv({t:'in',b:1}); netRecv({t:'in',b:0});
    assert.deepEqual(netInput(),netObj(1)); assert.deepEqual(netInput(),netObj(0));
  }
  netReset(); assert.equal(NET.on,false);
  let reloads=0; location.reload=()=>reloads++; acctRender=()=>{};
  const original=data.get('tbc_save');
  assert.ok(validCloudSave({data:original,xp:PROF.xp}));
  assert.ok(validCloudSave({data:JSON.stringify({prof:{xp:500}}),xp:500}));
  assert.ok(!validCloudSave({data:original,xp:PROF.xp+1}));
  for(const bad of ['{','[]','{}','{"prof":{"xp":"oops"}}','{"prof":{"xp":500,"fw":false}}']){
    data.set('tbc_save',original); reloads=0; loadCloud({data:bad,xp:500});
    if(reloads || data.get('tbc_save')!==original) failures.push('accepted '+bad);
  }
  reloads=0;
  const good={data:JSON.stringify({...SAVE,prof:{...PROF,xp:5000}}),xp:5000};
  const write=localStorage.setItem;
  localStorage.setItem=()=>{throw Error('quota')}; loadCloud(good);
  if(reloads) failures.push('reload on write failure');
  reloads=0; localStorage.setItem=write; loadCloud(good);
  assert.equal(data.get('tbc_save'),good.data); assert.equal(reloads,1);
  assert.deepEqual(failures,[]);
  console.log('Mode entry, progression, bracket, simulated rematches and restore checks passed');
  process.exit(0);
}
