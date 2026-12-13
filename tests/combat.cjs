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
// Run with node tests/combat.cjs. Browser stubs leave image loading pending.
// Drive the shipping simulation directly, with no audio, saves or network.
const assert = require('node:assert/strict');
const game = ioFS.readFileSync(process.argv[2] || 'android/app/src/main/assets/index.html','utf8');
eval(game.split('<script>')[1].split('</script>')[0] + '\n(' + checks.toString() + ')()');

async function checks() {
  let failures = 0;
  function check(name, value) {
    console.log(value ? 'PASS' : 'FAIL', name);
    if (!value) failures++;
  }
  function reset(distance=190, reverse=false) {
    mode=2; NET.split=true; paused=null;
    startMatch('clepto','clepto'); scene='fight'; startRound(); phase='fight'; hitstop=0;
    P[+reverse].x=500; P[1-Number(reverse)].x=500+distance;
    for (const f of P) { f.dir=f.x===500?1:-1; computePose(f); }
  }
  function advance(n) { while(n-->0) step(); }
  for(const n of [0,2,4,10]) {
    reset(550); hitstop=n; touchLatch.punch=touchLatch2.kick=true;
    advance(n+1);
    check('split taps, freeze '+n, P[0].state==='punch' && P[1].state==='kick');
  }
  reset(); hitstop=4; latch.KeyF=true; latch.KeyS=true; advance(5);
  check('keyboard uppercut', P[0].atk==='upper');
  reset(); hitstop=4; P[0].meter=100; touchLatch.special=true; advance(5);
  check('meter special', P[0].state==='special');
  reset(); touchLatch.punch=true; advance(1);
  for(let i=0;i<16&&!hitstop;i++) step();
  assert.ok(hitstop); touchLatch.kick=true; advance(hitstop+2);
  check('kick link during real hitstop',P[0].chain===1 && P[0].state==='kick');
  reset(550); touchState.punch=true; advance(10); touchState.punch=false; advance(25);
  check('no replay from hold', P[0].state==='idle');
  reset(); P[0].setState('hit'); P[0].stun=8; touchLatch.kick=true; advance(11);
  check('old taps expire',P[0].state==='idle');
  reset(); P[0].setState('hit'); P[0].stun=4; touchLatch.kick=true; advance(5);
  check('late recovery tap',P[0].state==='kick');
  reset(); hitstop=3; touchLatch.kick=true; step(); openPause(); step(); closePause(); advance(5);
  check('pause clears queue',P[0].state==='idle');
  reset(550); hitstop=4; touchLatch.punch=true; step(); touchLatch.kick=true; advance(4);
  check('newest tap wins',P[0].state==='kick');
  reset(); hitstop=3; touchLatch.kick=true; step(); startRound(); phase='fight'; advance(5);
  check('round clears queue',P[0].state==='idle');
  reset(); hitstop=3; touchLatch.special=true; advance(4);
  check('no free special',P[0].state==='idle');
  reset(); touchLatch.block=touchLatch.left=true; step();
  check('back dodge',P[0].state==='dodge');
  reset(); touchLatch.block=true; step();
  check('standing guard',P[0].state==='block');
  reset(); touchLatch.up=true; step();
  check('jump',P[0].state==='jump');
  reset(); touchLatch.down=true; step();
  check('duck',P[0].state==='duck');
  reset(); hitstop=4; touchLatch2.left=touchLatch2.kick=true; advance(5);
  check('player two lunge',P[1].atk==='lunge');
  reset(); hitstop=3; P[0].meter=100; daily={rule:'nospecial'}; touchLatch.special=true; advance(4);
  check('daily ban',P[0].state==='idle'); daily=null;
  let passed=0;
  for(const id of ORDER) {
    startMatch(id,id); scene='fight'; startRound(); phase='fight'; hitstop=10;
    touchLatch.punch=touchLatch2.kick=true; advance(11);
    if(P[0].state==='punch' && P[1].state==='kick') passed++;
  }
  check('roster '+passed+'/'+ORDER.length,passed===ORDER.length);
  for (const reversed of [false,true]) {
    for (const d of [100,130,160,190,220,250]) {
      reset(d,reversed); touchLatch.punch=touchLatch2.punch=true; advance(21);
      assert.ok(P.every(f=>f.whiff && f.hp===f.maxHp && !f.hasHit), 'mutual clash '+d);
    }
    check('six Clepto clashes, reversed='+reversed,true);
    for (const early of [0,1]) {
      reset(190,reversed);
      const pads=[touchLatch,touchLatch2];
      pads[early].punch=true; step(); pads[1-early].punch=true; advance(18);
      check('earlier punch wins, side '+early+' reversed='+reversed,
        P[early].hp===P[early].maxHp && P[1-early].hp<P[1-early].maxHp);
    }
  }
  reset(550); touchLatch.punch=touchLatch2.punch=true; advance(15);
  check('out of range swings do not clash',P.every(f=>!f.whiff && f.hp===f.maxHp));
  let clashes=0;
  for (const id of ORDER) {
    startMatch(id,id); scene='fight';
    for(const move of ['punch','kick']) for(const side of [0,1]) {
      startRound(); phase='fight'; hitstop=0;
      P[side].x=500; P[1-side].x=690;
      for(const f of P) { f.dir=f.x===500?1:-1; computePose(f); }
      touchLatch[move]=touchLatch2[move]=true;
      advance(P[0].A[move].start+P[0].A[move].active+2);
      assert.ok(P.every(f=>f.hp===f.maxHp && f.whiff), id+' '+move+' side '+side);
      clashes++;
    }
  }
  check('mirrored roster clashes '+clashes,clashes===ORDER.length*4);
  reset(); P[0].cloneT=60; applyHit(P[0],P[1],10); const hp=P[1].hp;
  openPause(); advance(30); await new Promise(r=>setTimeout(r,170));
  check('paused clone',P[1].hp===hp);
  closePause(); advance(6); check("echo waits six ticks",P[1].hp===hp); step(); const after=P[1].hp; advance(16);
  check('one echo on resume',after<hp && P[1].hp===after);
  reset(); P[0].cloneT=60; applyHit(P[0],P[1],10); startRound(); phase='fight'; advance(20);
  await new Promise(r=>setTimeout(r,160));
  check('no stale round damage',P[1].hp===P[1].maxHp);
  function counter(defense) {
    reset(); P[0].ctrT=40; touchLatch.punch=true;
    if(defense==='guard') touchState2.block=true;
    if(defense==='evade') { P[1].setState('dodge'); P[1].dkind='back'; }
    for(let i=0;i<16&&!P[0].hasHit;i++) step();
    touchState2.block=false;
    return texts.some(t=>t.txt==='COUNTER!');
  }
  check('clean counter gets eight ticks',counter('none') && hitstop===8);
  check('blocked counter has guard feedback only',!counter('guard') && hitstop===3);
  check('evaded counter has no impact freeze',!counter('evade') && !hitstop && P[1].ctrT>0);
  reset(); camKick=20; advance(4);
  check('camera tracks on simulation ticks',camZ>1 && camZ<1.08);
  const zoom=camZ; openPause(); advance(8);
  check('paused zoom holds',camZ===zoom); closePause();
  startRound();
  check('new round clears camera',camZ===1 && shake===0);
  reset(550); touchState.right=true; advance(6); touchState.right=false;
  const stopX=P[0].x; advance(6);
  check('Clepto plants feet within four units',P[0].vx===0 && P[0].x-stopX<4);
  reset(); const defender=P[1]; defender.setState('block');
  applyHit(P[0],defender,10);
  check('guard chip and recoil',Math.abs(defender.hp-(defender.maxHp-1.2))<1e-6 &&
    defender.vx===4 && particles.some(p=>p.kind==='guardArc'));
  reset(); P[1].setState('dodge'); P[1].dkind='back'; P[1].t=12; P[0].setState('punch');
  applyHit(P[0],P[1],10);
  check('successful dodge cue',P[1].hp===P[1].maxHp && particles.some(p=>p.kind==='slip'));
  let poses=0;
  for(const id of ORDER) for(const dir of [-1,1]){
    const f=new Fighter(id,0,false); f.dir=dir;
    for(const state of ['idle','walk','dodge','hit','block','jump','punch','kick']){
      f.setState(state); f.stun=6; f.vx=-dir*4; f.dkind='back';
      if(state==='kick') f.atk='kick';
      computePose(f);
      const before=JSON.stringify(f.pose), visual=displayPose(f);
      assert.ok([visual.sx,visual.sy,visual.ox,visual.oy,visual.lean].every(Number.isFinite));
      assert.equal(JSON.stringify(f.pose),before);
      poses++;
    }
  }
  check('render offsets leave '+poses+' simulation poses intact',poses===ORDER.length*16);
  reset();
  const roles=new Set();
  for(const id of ORDER) {
    const fighter=new Fighter(id,0,true);
    roles.add(cpuStyle(fighter));
    for(const lvl of [.22,.55,.95,1.4]){
      fighter.lvl=lvl; fighter.ai.t=0;
      const command=cpuInput(fighter,P[1]);
      assert.ok(command && !(command.left && command.right));
    }
  }
  check('six CPU styles across roster',roles.size===6);
  check('signature tactics',cpuStyle(new Fighter('clepto',0,true))==='boxer' &&
    cpuStyle(new Fighter('tp',0,true))==='tank' &&
    cpuStyle(new Fighter('monie',0,true))==='kicker' &&
    cpuStyle(new Fighter('cedrick',0,true))==='counter');
  reset(172);
  const bot=P[0],other=P[1];
  bot.ai.hold=30; bot.setState('hit'); bot.stun=5;
  const interrupted=cpuInput(bot,other);
  check('interrupted charge releases punch',!interrupted.punch && !bot.ai.hold);
  bot.setState('idle'); bot.ai.wait=0;
  other.setState('punch'); other.t=0;
  cpuInput(bot,other);
  check('no instant threat reaction',!bot.ai.considered);
  other.t=14; cpuInput(bot,other);
  other.t=0; cpuInput(bot,other);
  check('repeat tracked on next swing only',bot.ai.repeat===1);
  bot.reset();
  check('AI history reset',!bot.ai.repeat && !bot.ai.hold && !bot.ai.wait);
  bot.setState('punch'); bot.atk='punch'; bot.hasHit=true; bot.t=bot.A.punch.start+3;
  cpuInput(bot,other);
  const retry=cpuInput(bot,other);
  check('no reroll for the same combo link',bot.ai.linkChecked && !retry.punch && !retry.kick);
  function swingTest(position,heavy=false){
    reset(); const tank=P[1]=new Fighter('tp',1,true);
    tank.setState('punch'); tank.atk='punch';
    const a=tank.A.punch;
    tank.t=position==='early'?0:position==='late'?a.start+a.active+1:a.start+1;
    applyHit(P[0],tank,10,{heavy});
    return tank;
  }
  check('tank startup is punishable',swingTest('early').state==='hit');
  check('missed tank swing is punishable',swingTest('late').state==='hit');
  check('heavy attack breaks armor',swingTest('active',true).state==='hit');
  const tank=swingTest('active');
  check('active armor still absorbs a light blow',tank.armorUsed && tank.state==='punch' && tank.hp===tank.maxHp-8);
  applyHit(P[0],tank,10);
  check('second hit interrupts armored swing',tank.state==='hit');
  process.exit(failures?1:0);
}
