'use strict';
const refs=[[41982810, "Patellofemoral imaging review"], [28282674, "Radiograph and MRI comparison"], [15125134, "Interobserver measurement error"], [27798552, "Position and fragment displacement"], [8775124, "Comparison of four patellar height ratios"]],tips=["Mark the inferior pole once. For the tendon, follow the posterior border to its tibial insertion. For the patella, use its longest diagonal.", "Locate the lower edge of the patellar articular surface. Measure to the anterosuperior tibial margin. Use the length of the articular surface itself for the divisor.", "Trace the ossified head across its widest span. Measure the portion lateral to Perkins\u2019 line along the same axis. Keep left and right measurements separate.", "Measure vertical translation and shaft width on the same projection. Record the patient position alongside the percentage when comparing films.", "Extend the tibial plateau line anteriorly. From the inferior articular margin, drop a perpendicular to that line. Divide its length by the length of the articular surface."],groups=["Lateral knee", "Sagittal knee MRI", "AP pelvis", "Clavicle \u00b7 20\u00b0 tilt", "Lateral knee \u00b7 plateau"]
const $=id=>document.getElementById(id)
const picker=[...document.querySelectorAll('.picker a')]
let current, last, demo=false, transfer,active,version=0
const rounds=(n,d=3)=>n===0?'0':Math.abs(n)<.001?Number(n.toPrecision(3)).toString():Number(n.toFixed(d)).toString()
const choices=()=>null
function field([label,min,max,example],i){
 const k='v'+i,opt=choices(current.name,i)
 const unit=label.match(/ \(([^()]+)\)$/)?.[1]||''
 const title=label.replace(/ \([^()]+\)$/,'')
 if(unit==='yes/no')return '<div class="field" role="group" aria-labelledby="label'+i+'"><span id="label'+i+'">'+title+'</span><div class="switch">'+['No','Yes'].map((x,j)=>'<label><input type="radio" name="'+k+'" value="'+j+'">'+x+'</label>').join('')+'</div></div>'
 if(opt)return '<label class="field">'+title+'<span class="control"><select id="'+k+'"><option value="">Choose</option>'+opt.map((x,j)=>'<option value="'+j+'">'+x+'</option>').join('')+'</select></span></label>'
 const integer=unit==='integer'
 return '<label class="field">'+title+'<span class="control"><input id="'+k+'" type="text" autocomplete="off" inputmode="'+(integer?'numeric':min<0?'text':'decimal')+'" placeholder="'+(integer||unit==='fraction'?min+'–'+max:'Enter value')+'" maxlength="18"><span class="unit">'+(integer?'':unit)+'</span></span></label>'
}
function raw(i){return $('v'+i)?.value??document.querySelector('[name=v'+i+']:checked')?.value??''}
function set(i,v){if($('v'+i))$('v'+i).value=v;else document.querySelectorAll('[name=v'+i+']').forEach(e=>e.checked=String(v)===e.value)}
function cross(name,[a,b,c,d,e,f]){
 if(active===5&&(b>.83*a))return "Defect exceeds the estimated intact track."

 if(name==='Reimers migration percentage'&&a>b)return 'Lateral width cannot exceed total width.'
 return ''
}
function calculate(){
 document.getElementById('manualCopy')?.remove();version++;$('fields').inert=demo;if($('quick'))$('quick').inert=demo;$('breakdown').replaceChildren();$('mode').hidden=!demo;$('clear').textContent=demo?'Start blank':'Clear';last=null;transfer=null;$('copy').disabled=true;$('copy').textContent='Copy result';$('pair').hidden=true;$('value').textContent='';$('summary').textContent=''
 const nums=[];let error='',missing=0
 current.fields.forEach(([label,min,max],i)=>{
  const rawValue=raw(i).trim().replace('−','-'),x=Number(rawValue)
  const invalid=rawValue!==''&&(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(rawValue)||!Number.isFinite(x)||x<min||x>max||(label.endsWith('(integer)')&&!Number.isInteger(x)))
  $('v'+i)?.setAttribute('aria-invalid',String(invalid))
  if(invalid&&!error)error=label.replace(' (integer)','')+' requires '+(label.endsWith('(integer)')?'a whole number':'a value')+' from '+min+' to '+max+'.'
  if(rawValue==='')missing++
  nums.push(x)
 })
 if($('interval')){
  const v=$('interval').value.trim()
  const invalid=!!v&&(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)||Number(v)>100)
  $('interval').setAttribute('aria-invalid',String(invalid))
  if(invalid&&!error)error='Enter a Hill–Sachs interval from 0 to 100 mm or leave it blank.'
 }
 if(!missing&&!error)error=cross(current.name,nums)
 $('status').textContent=error?'Check measurements':demo?'Example result':missing?'Measurements':'Result'
 if(error||missing){$('summary').textContent=error||('Complete '+missing+' more '+(missing===1?'field':'fields')+' to calculate.');return}
 const result=functions[active](...nums)
 if(!Number.isFinite(result)){$('summary').textContent='Check the values and units.';return}
 explain(nums,result);last=rounds(result)+' '+current.unit
 $('value').textContent=rounds(result);$('summary').textContent=' '+current.unit
 $('copy').disabled=false
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('value').animate([{opacity:.6,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:180})
 const pair=(id,values,text)=>{transfer={id,values,demo};$('pair').hidden=false;$('pair').textContent=text+' →'}
}
function show(idx,carry){
 active=idx;current=models[idx];
 if(current.second){$('second').href=current.second;$('second').textContent=current.secondName+' ↗';$('steps').textContent=current.method;$('focusLabel').textContent=current.group}
 else {$('second').href='https://pubmed.ncbi.nlm.nih.gov/'+refs[idx][0]+'/';$('second').textContent=refs[idx][1]+' ↗';$('steps').textContent=tips[idx];$('focusLabel').textContent=groups[idx]}demo=carry?.demo??false;const m=current
 picker.forEach((e,i)=>i===idx?e.setAttribute('aria-current','page'):e.removeAttribute('aria-current'))
 document.title=m.name+' · '+specialty
 $('title').textContent=m.name;$('purpose').textContent=m.purpose;$('hint').textContent=m.limit
 $('fields').innerHTML=m.fields.map(field).join('')
 if(m.slug==='glenoid-track') $('fields').insertAdjacentHTML('beforeend','<label class="field">Hill–Sachs interval · optional<span class="control"><input id="interval" type="text" autocomplete="off" inputmode="decimal" maxlength="12" placeholder="If measured"><span class="unit">mm</span></span></label>')
 $('equation').textContent=m.formula
 $('paper').href=m.url;$('paper').textContent=(m.title.length>145?(m.title.slice(0,140).split(' ').slice(0,-1).join(' ')+'…'):m.title)+' ↗';$('paper').title=m.title;$('ref').textContent=m.cite;$('loc').textContent=m.locator
 if(carry?.demo)m.fields.forEach((f,i)=>set(i,f[3]));if(carry)carry.values.forEach((v,i)=>{if(v!==null)set(i,v)})
 calculate()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('work').animate([{opacity:.98,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:240})
}
function route(){
 const id=models.findIndex(m=>location.hash?'#'+m.slug===location.hash:location.pathname.split('/').includes(m.slug));if(id<0)return show(Number(document.body.dataset.tool))
 const carry=transfer?.id===id&&transfer?.selected?transfer:null;show(id,carry)
}
$('pair').onclick=()=>{if(transfer){transfer.selected=true;try{history.pushState(null,'',picker[transfer.id].href);route();$('title').focus()}catch{history.pushState(null,'','#'+models[transfer.id].slug);route()}}}
$('example').onclick=()=>{current.fields.forEach((f,i)=>set(i,f[3]));demo=true;calculate()}
$('clear').onclick=()=>{show(active);$('fields').querySelector('input,select')?.focus({preventScroll:true})}
$('fields').oninput=()=>{calculate()}
$('copy').onclick=async()=>{
 if(last===null)return
 const v=version,text=(demo?'Example · ':'')+current.name+' — '+last+'\n'+current.fields.map(([l],i)=>l+' '+(l.includes('yes/no')?(raw(i)==='1'?'Yes':'No'):$('v'+i)?.selectedOptions?.[0]?.textContent??raw(i))).join(' · ')+(document.querySelector('#breakdown .contextResult')?'\n'+Array.from(document.querySelectorAll('#breakdown .contextResult .fact'),row=>[...row.children].map(el=>el.textContent).join(' ')).join(' · '):'')+'\n'+current.url
 try{await navigator.clipboard.writeText(text);if(v===version)$('copy').textContent='Copied'}catch{if(v===version){const note=$('manualCopy')||document.createElement('textarea')
 note.id='manualCopy';note.readOnly=true;note.setAttribute('aria-label','Complete calculation for manual copy')
 note.value=text;note.style.cssText='display:block;width:100%;min-width:0;box-sizing:border-box;font:16px/1.5 system-ui;height:10rem;color:#132331;background:white;border:1px solid currentColor;border-radius:8px;padding:12px'
 $('copy').after(note);note.focus();note.select();$('copy').textContent='Copy selected text manually'}}
}
addEventListener('popstate',()=>{if(!location.hash)route()});addEventListener('hashchange',()=>{route();$('title').focus({preventScroll:true});if(innerWidth<761)$('work').scrollIntoView({block:'start'})})
addEventListener('pageshow',e=>{if(e.persisted)show(active)})
route()

function explain([a,b,c,d,e,f,g,h],r){
 const box=$('breakdown'),fmt=x=>rounds(x,3)
 const facts=(...pairs)=>pairs.map(([l,v])=>'<div class="fact"><span>'+l+'</span><b>'+v+'</b></div>').join('')
 const segments=(arr,lab)=>'<div class="meter" aria-label="'+lab+'">'+arr.map(x=>'<i style="flex:'+x+'"></i>').join('')+'</div>'
 const split=(values,labels)=>segments(values,'Relative contributions')+facts(...values.map((v,i)=>[labels[i],fmt(v)]))
 const rule=(x,y,xlab,ylab,unit='mm')=>{
  const w=240/Math.max(x,y,1)
  return '<div class="rule">'+[[x,xlab],[y,ylab]].map(([z,l])=>'<div><div>'+l+' <b>'+fmt(z)+' '+unit+'</b></div><svg viewBox="0 0 252 15" aria-hidden="true"><path d="M4 8H248" stroke="currentColor" opacity=".15"/><path d="M4 2V14M4 8H'+(4+z*w)+'m0 -6v12" stroke="currentColor" stroke-width="2.5"/></svg></div>').join('')+'</div>'
 }
 const ring=(n,label)=>{
   const size=226.195
   return '<div class="dial"><svg viewBox="0 0 86 86" aria-hidden="true"><circle cx="43" cy="43" r="36" fill="none" stroke="currentColor" opacity=".12" stroke-width="8"/><circle cx="43" cy="43" r="36" fill="none" stroke="currentColor" transform="rotate(-90 43 43)" stroke-dasharray="'+size+'" stroke-dashoffset="'+(size*(1-n/100))+'" stroke-width="8" class="dialline"/></svg><div><b>'+fmt(n)+'%</b><br>'+label+'</div></div>'
 }
 const marks=n=>'<div class="marks">'+Array.from({length:n},(_,i)=>'<span class="'+(i<r?'on':'')+'">'+(i+1)+'</span>').join('')+'</div>'
 let body=''
 switch(current.name){
 case 'Blackburne–Peel ratio':body=rule(a,b,'Height','Articular surface');break
 case 'Insall–Salvati ratio':body=rule(a,b,'Tendon','Patella');break
 case 'Caton–Deschamps index':body=rule(a,b,'Cartilage to tibia','Articular surface');break
 case 'Reimers migration percentage':body=rule(a,b,'Lateral portion','Total width');break
 case 'Midshaft clavicle displacement':body=rule(a,b,'Translation','Shaft');break
 }
 if(active>=5){
 const v=[a,b,c,d,e,f]
 const details=current.fields.map(([lab],i)=>[lab,fmt(v[i])])
 if(current.slug==='power-vectors')details.unshift(['J45',fmt(-a*Math.sin(b*Math.PI/90)/2)+' D'])
 if(current.slug==='tip-apex')details.unshift(['Corrected AP',fmt(a*e/c)+' mm'],['Corrected lateral',fmt(b*e/d)+' mm'])
 if(current.slug==='iol-error')details.unshift(['Absolute error',fmt(Math.abs(r))+' D'])
 if(current.slug==='mopp')details.unshift(['Mean arterial pressure',fmt((a+2*b)/3)+' mmHg'])
 if(current.slug==='finger-tam')details.unshift(['Active flexion',fmt(a+b+c)+'°'],['Total deficit',fmt(d+e+f)+'°'])
 if(current.slug==='cup-disc')details.unshift(['Larger ratio',a===b?'Equal':a>b?'Right':'Left'])
 if(current.slug==='lip-height')details.unshift(['Repaired − unaffected',fmt(a-b)+' mm'])
 if(current.slug==='octa-scale')details.unshift(['Linear factor',fmt(r/b)+' ×'])
 body=facts(...details)
 }
 if(current.slug==='glenoid-track'){
  const hsi=$('interval').value.trim()
  body=rule(.83*a,b,'Intact track estimate','Defect width')
  if(hsi){
   const margin=r-Number(hsi)
   body+='<div class="contextResult">'+facts(['Hill–Sachs interval',hsi+' mm'],['Track − interval',fmt(Math.abs(margin)<1e-10?0:margin)+' mm'])+'</div>'
  }
 }
 box.innerHTML=body
}

$('motion').onclick=()=>{const stopped=document.body.classList.toggle('paused');$('motion').textContent=stopped?'Resume motion':'Pause motion';$('motion').setAttribute('aria-pressed',String(stopped))}
function reflectInputs(){
 const invalid=Array.from(document.querySelectorAll('#fields [aria-invalid="true"]'))
 document.querySelectorAll('.inlineIssue').forEach(e=>e.remove())
 for(const node of invalid){
  const issue=document.createElement('span')
  issue.className='inlineIssue'
  issue.textContent=$('summary').textContent
  const row=node.closest('.field')
  if(row&&node===invalid[0])row.append(issue)
 }
}
new MutationObserver(reflectInputs).observe($('summary'),{childList:true})
