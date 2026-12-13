// node tests/mobile.cjs — run the shipping pointer handlers with simulated DOM rectangles.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = fs.readFileSync('android/app/src/main/assets/index.html','utf8');
const noop = ()=>{};
function target(o={}) {
  const events={}, names=new Set();
  return Object.assign(o,{
    style:{}, classList:{toggle(k,v){if(v)names.add(k);else names.delete(k)},contains:k=>names.has(k),remove:k=>names.delete(k)},
    addEventListener(k,fn){(events[k] ||= []).push(fn)},
    emit(k,id,x,y){for(const fn of events[k]||[])fn({type:k,pointerId:id,clientX:x,clientY:y,preventDefault:noop})}
  });
}
const dom = Object.fromEntries(['pad','pad2','padSafe','padEditor','padSave','padClassic','padArcade','padCancel','padHint'].map(k=>[k,target()]));
const window=target(),document=target({getElementById:k=>dom[k],body:target(),documentElement:{style:{setProperty:noop}}});
const viewScale=390/720, W=1280, viewX=(844-W*viewScale)/2, viewY=0;
const innerHeight=390, innerWidth=844;
dom.padSafe.getBoundingClientRect=()=>({left:0,top:58,right:844,width:844,height:332});
const buttons=[];
for (const pad of [dom.pad,dom.pad2]) {
  const list={}; buttons.push(list);
  pad.querySelectorAll=()=>Object.values(list);
  for(const [k,x,y,w] of [['left',16,246,74],['right',164,246,74],['up',90,176,74],['down',90,304,74],
    ['punch',648,276,84],['kick',742,234,84],['block',564,214,76],['special',706,122,98]]) {
    const b=list[k]=target({dataset:{k},setPointerCapture:noop,removeAttribute(){this.style={}}});
    b.classList.toggle('dir',['left','right','up','down'].includes(k));
    b.getBoundingClientRect=()=>{
      const left=parseFloat(b.style.left) || x, top=parseFloat(b.style.top) || y;
      return {width:w,height:w,left,top,right:left+w};
    };
  }
}
const touchState={},touchState2={},touchLatch={},touchLatch2={},SET={padSize:1,padAlpha:1},NET={split:false};
const isTouch=true, audio=noop,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let scene='fight',paused=false,mode=1,saved;
function saveSet(){saved=JSON.stringify(SET)}
const start=source.indexOf('const pads = [\'pad\',\'pad2\']'),end=source.indexOf('let last = 0',start);
assert.ok(start>0 && end>start);
eval(source.slice(start,end)+'\n('+run.toString()+')()');
function run(){
  padTick();
  const [a,b]=buttons;
  a.left.emit('pointerdown',1);
  a.punch.emit('pointerdown',2);
  window.emit('pointermove',1,201,283);
  assert.ok(touchState.right && !touchState.left && !touchLatch.left && touchState.punch);
  window.emit('pointermove',1,127,283);
  assert.ok(!touchState.right && touchState.punch);
  window.emit('pointermove',1,127,213);
  assert.ok(touchState.up);
  window.emit('pointerup',1);
  assert.ok(touchState.punch && !touchState.up);
  a.punch.emit('pointerdown',3);
  window.emit('pointerup',2);
  assert.ok(touchState.punch);
  window.emit('pointercancel',3);
  assert.ok(!touchState.punch && !touchLatch.punch);
  a.kick.emit('pointerdown',4); window.emit('pointerup',4); window.emit('lostpointercapture',4);
  assert.ok(!touchState.kick && touchLatch.kick);
  mode=2; NET.split=true; padTick();
  a.block.emit('pointerdown',5); b.block.emit('pointerdown',6);
  window.emit('lostpointercapture',5);
  assert.ok(touchState2.block && !touchState.block);
  window.emit('blur');
  assert.ok(!touchState2.block);
  b.special.emit('pointerdown',7); paused=true; padTick();
  assert.ok(!touchState2.special && !touchLatch2.special);
  paused=false; mode=1; NET.split=false; scene='settings'; editPad();
  assert.equal(dom.padSave.disabled,false);
  a.punch.emit('pointerdown',8,690,318);
  window.emit('pointermove',8,784,276);
  assert.equal(dom.padSave.disabled,true);
  window.emit('pointermove',8,422,100);
  assert.equal(dom.padSave.disabled,true);
  window.emit('pointermove',8,420,160); window.emit('pointerup',8);
  assert.equal(dom.padSave.disabled,false);
  dom.padSave.emit('click');
  assert.ok(JSON.parse(saved).padLayoutRight.punch);
  editPad(); dom.padClassic.emit('click'); dom.padCancel.emit('click');
  editPad(); assert.equal(a.punch.style.left,'378px');
  dom.padClassic.emit('click'); dom.padSave.emit('click');
  assert.deepEqual(SET.padLayoutRight,{});
  editPad(); dom.padArcade.emit('click'); assert.equal(dom.padSave.disabled,false);
  assert.equal(a.punch.style.top,a.kick.style.top); assert.equal(a.special.style.left,'730px');
  dom.padSave.emit('click'); assert.equal(JSON.parse(saved).padLayoutRight.preset,'arcade');
  editPad(); dom.padClassic.emit('click'); dom.padCancel.emit('click');
  assert.equal(SET.padLayoutRight.preset,'arcade');
  SET.padLayoutRight={punch:[742/760, (234-58)/248]};
  scene='fight'; padTick();
  assert.equal(a.punch.style.left,'648px');
  assert.ok(SET.padLayoutRight.punch);
  a.left.emit('pointerdown',9); window.emit('resize');
  assert.ok(!touchState.left);
  scene='settings'; padTick();
  SET.lefty=true; editPad(); dom.padSave.emit('click');
  assert.deepEqual(SET.padLayoutLeft,{});
  editPad(); dom.padArcade.emit('click'); assert.equal(a.special.style.left,'16px');
  dom.padCancel.emit('click'); assert.deepEqual(SET.padLayoutLeft,{});
  assert.ok(source.includes("button(176, 16, 242, 52, 'EDIT TOUCH PAD'"));
  console.log('PASS sliding, neutral, multi-touch, capture, cancellation, split isolation, pause, editor, overlap, save, cancel, Classic and handedness');
}
