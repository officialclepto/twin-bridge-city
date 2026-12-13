// Optional headless profiling: node tests/render-bench.cjs [baseline.html]
// Requires @napi-rs/canvas. This measures synchronous CPU rasterization and
// filesystem image loads, not WebView frame delivery or device memory.
const ioFS=require('node:fs'), path=require('node:path');
const {createCanvas,Image}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../android/app/src/main/assets');
const html=path.resolve(process.argv[2]||path.join(root,'index.html'));
process.chdir(root);
const c=createCanvas(844,390), noop=()=>{};
const el={remove:noop,cloneNode:()=>({...el}),style:{},classList:{add:noop,remove:noop,toggle:noop},
  addEventListener:noop,appendChild:noop,querySelectorAll:()=>[]};
Object.assign(c,el);
Object.assign(global,{
  location:{search:''},window:global,innerWidth:844,innerHeight:390,ontouchstart:null,Image,
  document:{body:el,head:el,getElementById:k=>k==='game'?c:el,createElement:k=>k==='canvas'?createCanvas(1,1):el,
    querySelectorAll:()=>[],addEventListener:noop},
  localStorage:{getItem:()=>null,setItem:noop},addEventListener:noop,
  requestAnimationFrame:()=>global.started=true,
  Audio:class{play(){return Promise.resolve()}pause(){}load(){}addEventListener(){}}
});
global.begin=performance.now();
eval(ioFS.readFileSync(html,'utf8').split('<script>')[1].split('</script>')[0]+'\n('+measure.toString()+')()');
async function measure(){
  async function ready(fn){
    for(let i=0;i<2000;i++){
      if(fn())return;
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    throw Error('Timed out waiting for '+fn);
  }
  function memory(){
    const images=Object.values(IMG_STORE).filter(i=>i&&i.width);
    return {images:images.length,rgbaMB:images.reduce((s,i)=>s+i.width*i.height*4,0)/1e6,rssMB:process.memoryUsage().rss/1e6};
  }
  function draw(){ render(); c.getContext('2d').getImageData(0,0,1,1); }
  await ready(()=>global.started);
  draw();
  console.log('Title',performance.now()-global.begin,memory());
  mode=1; stage=STAGES.find(s=>s.id==='bridge');
  const start=performance.now();
  startMatch('clepto','tp',true);
  await ready(()=>['atlas_clepto_f','atlas_clepto_l','atlas_tp_f','atlas_tp_l','stage_bridge'].every(k=>IMG_STORE[k]?.width));
  console.log('Match prep',performance.now()-start,memory());
  scene='fight';startRound();phase='fight';let seed7=713;
  Math.random=()=>((seed7=(Math.imul(seed7,1664525)+1013904223)>>>0)/4294967296);
  const times=[];
  for(let i=0;i<135;i++){
    const t=performance.now();step();draw();
    if(i>=15)times.push(performance.now()-t);
  }
  times.sort((a,b)=>a-b);
  console.log('Frame ms', {p50:times[59],p95:times[113]},memory());
  process.exit(0);
}
