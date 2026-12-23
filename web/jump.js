(()=>{
 const report=!!document.querySelector('.shell');
 const path=report?'../':'';
 const routes=[['Home','index.html'],['Case library','incidents.html'],['Incident replay','replay.html'],['Evidence lab','lab.html'],['Challenge','challenge.html']];
 const items=routes.map(([label,url])=>[label,path+url]);
 if(report){
  for(const btn of document.querySelectorAll('#nav button'))items.push(['View '+btn.textContent,()=>btn.click()]);
  if(/^\d+$/.test(name))items.unshift(['Replay INC-'+name,'../replay.html?case='+name],['Test evidence for INC-'+name,'../lab.html?case='+name]);
  for(const c of cases)items.push(['INC-'+c.name+' '+c.title,c.name+'.html'])
 }else for(const k of keys)items.push(['INC-'+k+' '+title(snapshots[k]),'reports/'+k+'.html']);
 const dialog=document.createElement('dialog');
 dialog.className='jump';dialog.setAttribute('aria-label','Quick navigation');
 dialog.innerHTML='<div class="row"><strong>Jump to</strong><button type="button" aria-label="Close search">Esc</button></div><input type="search" placeholder="Find a page or case…" aria-label="Find a page or case"><div class="results"></div>';
 document.body.append(dialog);
 const input=dialog.querySelector('input'),results=dialog.lastChild;
 const launch=document.createElement('button');launch.className='jump-launch';launch.textContent='Find';launch.title='Search pages and cases (Ctrl or Cmd + K)';launch.setAttribute('aria-keyshortcuts','Control+k Meta+k');
 const anchor=document.querySelector('#motion');anchor.before(launch);
 function populate(){
  results.replaceChildren();
  for(const [label,target] of items){
   if(!label.toLowerCase().includes(input.value.trim().toLowerCase()))continue;
   const button=document.createElement('button');button.textContent=label;
   button.onclick=()=>{dialog.close();if(typeof target==='function')target();else location.href=target};
   results.append(button)
  }
  if(!results.children.length)results.textContent='No matching page or case.'
 }
 input.oninput=populate;
 launch.onclick=()=>{input.value='';populate();dialog.showModal();input.focus()};
 dialog.querySelector('button').onclick=()=>dialog.close();
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
   e.preventDefault();if(dialog.open)dialog.close();else if(!document.querySelector('dialog[open], #intro:not([hidden])'))launch.click()
  }
  if(!dialog.open)return;
  const list=[input,...results.children],i=list.indexOf(document.activeElement);
  if(e.key==='Enter'&&i===0){e.preventDefault();results.firstElementChild?.click()}
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();list[(i+(e.key==='ArrowDown'?1:-1)+list.length)%list.length].focus()}
 })
})();
