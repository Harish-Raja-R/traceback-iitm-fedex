const palette={ok:'#69f2ce',failed:'#ff9373',blocked:'#f7cc79',unknown:'#bac5de',conflict:'#ffafe7'};
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const mobile=matchMedia('(max-width:800px)');
const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
let data,selected,timer,key,at,services=new Map(),edgeFrame;
const validTime=x=>Number.isInteger(x)&&x>=0&&x<=1439;
function validate(graph,records){
 const bad=()=>{throw Error('Use a Traceback report with up to 60 services and a single UTC day of readings.')};
 if(!graph||Array.isArray(graph)||typeof graph!=='object')bad();
 const names=Object.keys(graph);
 if(!names.length||names.length>60)bad();
 for(const name of names){
  const deps=graph[name];
  if(!name.trim()||name.length>80||!Array.isArray(deps)||deps.length>20||deps.some(d=>!names.includes(d)))bad()
 }
 const levels=[],done=new Set();
 while(done.size<names.length){
  const level=names.filter(n=>!done.has(n)&&graph[n].every(d=>done.has(d)));
  if(!level.length)throw Error('The graph has a cycle. Import a pipeline with directed, acyclic dependencies.');
  levels.push(level);level.forEach(n=>done.add(n))
 }
 if(!Array.isArray(records)||!records.length||records.length>12000)bad();
 const byNode=new Map(names.map(n=>[n,new Map()])),times=new Set();
 for(const row of records){
  if(!row||!validTime(row.minute)||!byNode.has(row.entity)||typeof row.ref!=='string'||! /^(runs|metrics):\d+$/.test(row.ref))bad();
  if(row.ref.startsWith('runs:')?!['ok','failed','blocked'].includes(row.state):![row.age,row.limit].every(x=>Number.isFinite(x)&&x>=0))bad();
  const map=byNode.get(row.entity);
  if(!map.has(row.minute))map.set(row.minute,[]);
  map.get(row.minute).push(row);times.add(row.minute)
 }
 return {graph,levels,byNode,times:[...times].sort((a,b)=>a-b)}
}
function sample(n){
 const rows=data.byNode.get(n).get(data.times[at])||[];
 const runs=new Set(rows.filter(x=>x.ref.startsWith('runs:')).map(x=>x.state));
 const metrics=rows.filter(x=>x.ref.startsWith('metrics:'));
 const conflict=runs.size>1||new Set(metrics.map(x=>x.age+'/'+x.limit)).size>1;
 const state=conflict?'conflict':[...runs][0]||'unknown';
 return {state,rows,lag:conflict?'Check records':metrics.length?metrics[0].age+' min lag':'No lag sample'}
}
function schedule(){cancelAnimationFrame(edgeFrame);edgeFrame=requestAnimationFrame(draw)}
function draw(){
 const net=$('network'),box=net.getBoundingClientRect(),svg=$('wires');
 const rect=new Map([...services].map(([n,el])=>[n,el.getBoundingClientRect()]));
 const edges=[];
 for(const [n,parents] of Object.entries(data.graph))for(const parent of parents){
  const a=rect.get(parent),b=rect.get(n),vertical=mobile.matches;
  const x=(vertical?a.left+a.width/2:a.right)-box.left+net.scrollLeft,y=(vertical?a.bottom:a.top+a.height/2)-box.top+net.scrollTop;
  const u=(vertical?b.left+b.width/2:b.left)-box.left+net.scrollLeft,v=(vertical?b.top:b.top+b.height/2)-box.top+net.scrollTop;
  const points=vertical?[(y+v)/2,(x+u)/2]:[(x+u)/2,(y+v)/2];
  const path=vertical?`M${x} ${y}V${points[0]}H${u}V${v-3}`:`M${x} ${y}H${points[0]}V${v}H${u-3}`;
  const color=n===selected||parent===selected?'#96ffe2':'#8192bf';
  const tip=vertical?`M${u-4} ${v-7}l4 5 4-5`:`M${u-7} ${v-4}l5 4-5 4`;
  edges.push(`<path fill="none" stroke="${color}" stroke-width="1.7" d="${path} ${tip}"/>`)
 }
 svg.setAttribute('width',$('nodes').offsetWidth+6);svg.setAttribute('height',net.clientHeight);svg.innerHTML=edges.join('')
}
function inspectService(n){
 selected=n;
 for(const [name,el] of services)el.setAttribute('aria-pressed',String(name===n));
 const {state,rows}=sample(n);
 $('entity').textContent=n;$('state').textContent=state;
 $('parents').textContent='Upstream: '+(data.graph[n].join(', ')||'Source service');
 $('readings').replaceChildren();
 for(const x of rows){
  const line=node('div','');line.className='row';
  const label=x.ref.startsWith('runs:')?'Execution '+x.state:x.age+' min lag / '+x.limit+' min target';
  line.append(node('code',x.ref),node('span',label),node('small',clock(x.minute)+' UTC'));
  $('readings').append(line)
 }
 if(!rows.length)$('readings').textContent='No observation at this time. Earlier samples are not carried forward.';
 schedule()
}
function render(i){
 $('contrast').hidden=true;
 at=i;$('scrub').value=i;$('sample').textContent=clock(data.times[i])+' UTC';
 $('scrub').setAttribute('aria-valuetext',$('sample').textContent);
 $('prev').disabled=i===0;$('next').disabled=i===data.times.length-1;
 const counts=new Map();
 for(const [n,el] of services){
  const {state,lag}=sample(n);
  counts.set(state,(counts.get(state)||0)+1);
  el.style.setProperty('--tone',palette[state]);
  el.replaceChildren(node('span',state),node('b',n),node('small',lag))
 }
 $('counts').replaceChildren();
 for(const [state,count] of counts){const el=node('span',count+' '+state);el.style.setProperty('--tone',palette[state]);$('counts').append(el)}
 inspectService(selected)
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='▶ Play'}
function start(next,id,focus){
 stop();$('contrast').hidden=true;$('compare').hidden=!['101','102'].includes(id);
 $('compare').textContent='Compare INC-'+(id==='101'?'102':'101');
 data=next;key=id;$('error').textContent='';
 $('origin').textContent=id?'INC-'+id+' / Synthetic snapshot':'Local report / Retrieved evidence';
 $('coverage').textContent=id?'All bundled run and metric samples appear here, including branches the investigator did not query. Select a service to inspect its records.':'This map uses only the records retrieved by your investigator. Unknown means no run state was available at this time.';
 $('routes').innerHTML=id?'<a class="cta" href="reports/'+id+'.html">Full report ↗</a><a class="outline" href="lab.html?case='+id+'">Test evidence</a>':'';
 $('nodes').replaceChildren();services.clear();
 $('nodes').style.gridTemplateColumns='repeat('+data.levels.length+',minmax(110px,1fr))';
 for(const level of data.levels){
  const col=node('div','');col.className='tier';
  for(const name of level){
   const btn=node('button',name);btn.className='service';btn.onclick=()=>inspectService(name);
   services.set(name,btn);col.append(btn)
  }
  $('nodes').append(col)
 }
 selected=services.has(focus)?focus:services.keys().next().value;
 $('scrub').max=data.times.length-1;$('play').disabled=data.times.length<2;
 $('ticks').replaceChildren(...(data.times.length>5?[data.times[0],data.times.at(-1)]:data.times).map(m=>node('span',clock(m))));
 render(data.times.length-1)
}
function load(id){
 const src=histories[id];
 start(validate(src.graph,src.records),id,snapshots[id].path[0]||snapshots[id].signal.entity)
}
$('incident').innerHTML=options()+'<option value="" disabled>Imported report</option>';
const initial=new URLSearchParams(location.search).get('case');
$('incident').value=keys.includes(initial)?initial:keys[0];
$('incident').onchange=e=>load(e.target.value);
$('scrub').oninput=e=>{stop();render(+e.target.value)};
$('prev').onclick=()=>{stop();render(at-1)};
$('next').onclick=()=>{stop();render(at+1)};
$('play').onclick=()=>{
 if(timer)return stop();
 if(at===data.times.length-1)render(0);
 $('play').textContent='Ⅱ Pause';
 timer=setInterval(()=>{render(at+1);if(at===data.times.length-1)stop()},1800)
};
$('compare').onclick=()=>{
 const previous=key,minute=data.times[at],id=key==='101'?'102':'101';
 const before=new Map([...services.keys()].map(n=>[n,sample(n).state]));
 $('incident').value=id;load(id);
 const position=data.times.indexOf(minute);
 if(position<0)return;
 render(position);
 const diff=[...services.keys()].filter(n=>before.get(n)!==sample(n).state);
 $('contrast').textContent='INC-'+previous+' → INC-'+id+' at '+clock(minute)+' UTC. '+(diff.length?diff.map(n=>n+' ('+before.get(n)+' → '+sample(n).state+')').join(', '):'All execution states match.');
 $('contrast').hidden=false
};
$('upload').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 stop();
 try{
  if(f.size>2000000)throw Error('Select a report smaller than 2 MB.');
  const r=JSON.parse(await f.text());
  if(!r?.evidence||!validTime(r.signal?.minute))throw Error('Expected a Traceback JSON report.');
  const rows=Object.entries(r.evidence).filter(([id])=>/^(runs|metrics):/.test(id)).map(([ref,v])=>({...v.record,ref}));
  if(rows.some(x=>x.minute>r.signal.minute))throw Error('Report contains observations after the alert.');
  start(validate(r.dependencies,rows),null,r.signal.entity);$('incident').value=''
 }catch(err){$('error').textContent=err instanceof SyntaxError||err instanceof TypeError?'Invalid report. Select a Traceback JSON export.':err.message}
 finally{e.target.value=''}
};
load($('incident').value);
new ResizeObserver(schedule).observe($('nodes'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
