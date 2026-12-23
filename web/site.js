const $=id=>document.getElementById(id);
const escapeText=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const logo='<svg class="logo" viewBox="0 0 32 32" fill="none" stroke="#69f2ce" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14l9 8-9 8H4M5 16h11"/></svg>';
const keys=Object.keys(snapshots);
const pages={'index':'Overview','replay':'Replay','incidents':'Case library','lab':'Evidence lab','challenge':'Challenge'};
const active=document.body.dataset.page;
$('header').innerHTML='<div class="wrap"><a class="brand" href="index.html">'+logo+'Traceback</a><nav>'+Object.entries(pages).map(([path,title])=>'<a '+(path===active?'aria-current="page"':'')+' href="'+path+'.html">'+title+'</a>').join('')+'<a href="reports/101.html">Workspace ↗</a></nav><button id="motion"></button></div>';
$('footer').innerHTML='<span>Traceback &nbsp; / &nbsp; IITM–FedEx SMART Center Hackathon</span><div class="flex"><a href="Design.pdf">Design</a><a href="Traceback-Project.pptx">Slides</a><a href="Demo.webm">Demo</a><a href="https://github.com/Harish-Raja-R/traceback-iitm-fedex">GitHub ↗</a></div>';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let quiet=false;
try{quiet=localStorage.getItem('tb-quiet')==='yes'}catch{}
function setMotion(){
 document.body.classList.toggle('quiet',quiet);
 $('motion').textContent=quiet||reduced.matches?'▷ Motion off':'Ⅱ  Motion on';
 $('motion').setAttribute('aria-pressed',String(!quiet&&!reduced.matches));
 $('motion').disabled=reduced.matches;
 if(reduced.matches||quiet)closeIntro();
}
$('motion').onclick=()=>{quiet=!quiet;setMotion();try{localStorage.setItem('tb-quiet',quiet?'yes':'no')}catch{}};
reduced.onchange=setMotion;
let introTimer;
function closeIntro(){
 if(!$('intro'))return;
 clearTimeout(introTimer);
 $('intro').hidden=true;
 $('page').inert=false;
}
function intro(){
 if(quiet||reduced.matches)return;
 $('intro').classList.remove('exit');
 $('intro').hidden=false;$('page').inert=true;$('skip').focus({preventScroll:true});
 introTimer=setTimeout(()=>{$('intro').classList.add('exit');introTimer=setTimeout(closeIntro,420)},1850)
}
setMotion();
if(active==='index'){
 $('mark').innerHTML=logo;
 $('skip').onclick=closeIntro;
 $('replay').onclick=()=>{if(!reduced.matches){quiet=false;setMotion();intro()}};
 document.onkeydown=e=>{if(e.key==='Escape')closeIntro()};
 let seen=false;
 try{seen=sessionStorage.getItem('traceback-intro')==='seen';sessionStorage.setItem('traceback-intro','seen')}catch{}
 if(!seen||location.hash==='#intro')intro();
}
function tag(value){return '<span class="tag '+escapeText(value)+'">'+escapeText(value)+'</span>'}
function title(c){return c.cause||({'false alarm':'Healthy watermarks contradict the alert',recovered:'Service freshness recovered'}[c.status]||'Failure mechanism unresolved')}
function options(){return keys.map(k=>'<option value="'+k+'">INC-'+k+' · '+escapeText(snapshots[k].domain||snapshots[k].status)+'</option>').join('')}
