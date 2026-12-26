
const fs=require('fs');const vm=require('vm');
const html=fs.readFileSync(process.env.BASE+'/index.html','utf8');const js=html.slice(html.indexOf('<script>')+8, html.indexOf('</script>'));
const W=390,H=844;
function El(){return {textContent:'',style:{},classList:{add(){},remove(){}},addEventListener(){}}}
const els={};
const document={getElementById:id=>els[id]||(els[id]=El())};
const window={innerWidth:W,innerHeight:H,devicePixelRatio:1,addEventListener(){}};
const localStorage={getItem:()=>0,setItem(){}};
const ctx2d=new Proxy({},{get:(t,k)=>{
  if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>({addColorStop(){}});
  return ()=>{};
}});
const canvas={getContext:()=>ctx2d,style:{}};
document.getElementById=(id)=> id==='c'?canvas:(els[id]||(els[id]=El()));
const sandbox={window,document,localStorage,performance:{now:()=>0},requestAnimationFrame:()=>{},console,Math};
sandbox.globalThis=sandbox;
vm.createContext(sandbox);
const OLD='reset();\n})();';
const NEW='reset();\nglobalThis.__t={reset,update,start,nearestDoor,doorEdges,get state(){return state},get light(){return light},get doors(){return doors},get roomCount(){return roomsWalked},get speed(){return speed},get why(){return dieReason},setHolding(v){holding=v}};\n})();';
vm.runInContext(js.replace(OLD,NEW),sandbox);
const T=sandbox.__t;

function run(){
  T.start();
  let f=0;
  while(f<40000 && T.state===1){
    const ls=T.light;
    let d=null;
    for(const x of T.doors){ if(x.y > ls.y + 24) continue; if(!d||x.y>d.y) d=x; }
    let hold;
    if(d){
      const e=T.doorEdges(d); const tgt=(e.top+e.bottom)/2;
      const t=Math.max(0,(ls.y-(d.y+16)))/120;
      const need=(tgt-ls.y)/Math.max(0.15,t);
      hold = need<ls.vy;
    } else hold = ls.y>H/2;
    T.setHolding(hold);
    T.update(1/60);
    f++;
  }
  return {f,rooms:T.roomCount,why:T.why};
}
let rs=[]; for(let i=0;i<10;i++) rs.push(run());
rs.forEach((r,i)=>console.log(i,'secs',(r.f/60).toFixed(1),'rooms',r.rooms,r.why));
const s=rs.map(r=>r.f/60).sort((a,b)=>a-b);
console.log('median',s[Math.floor(s.length/2)].toFixed(1),'max',s[s.length-1].toFixed(1));
