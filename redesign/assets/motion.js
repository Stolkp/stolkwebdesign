const english=document.documentElement.lang==='en'
const nav=document.querySelector('nav'),menu=document.querySelector('#menu')
const mobile=matchMedia('(max-width:900px)')
const links=[...nav.querySelectorAll('a[href^="#"]')].sort((a,b)=>document.querySelector(a.hash).offsetTop-document.querySelector(b.hash).offsetTop)
function showMenu(open){
 nav.classList.toggle('open',open)
 document.documentElement.classList.toggle('expanded',open)
 menu.textContent=open?(english?'Close':'Sluit'):'Menu'
 menu.setAttribute('aria-expanded',String(open))
 document.querySelectorAll('main,footer').forEach(el=>el.inert=open)
 if(open) nav.querySelector("a").focus({preventScroll:true})
}
menu.onclick=()=>showMenu(!nav.classList.contains('open'))
document.querySelector('header').addEventListener('click',e=>{
 if(e.target.closest('a')&&nav.classList.contains('open'))showMenu(false)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&nav.classList.contains('open')){showMenu(false);menu.focus()}
})
mobile.addEventListener('change',()=>showMenu(false))
window.addEventListener('pageshow',()=>showMenu(false))
function highlight(){
 if(!links.length)return
 let current=links.filter(link=>document.querySelector(link.hash).getBoundingClientRect().top<=112).pop()
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3 && !(location.hash==='#tarieven' && document.querySelector('#tarieven').getBoundingClientRect().top>0))current=links.at(-1)
 for(const link of links){
 if(link===current)link.setAttribute('aria-current','location')
 else link.removeAttribute('aria-current')
 }
}
addEventListener('scroll',highlight,{passive:true})
addEventListener('resize',highlight)
highlight()
if(document.querySelector('.demo')){
const slider=document.querySelector('.demo input'),demo=slider.parentElement
let anim,used=false
function render(v){
 slider.value=Math.round(v)
 slider.setAttribute('aria-valuetext',slider.value+(english?' percent sketch':' procent schets'))
 demo.style.setProperty('--split',v+'%')
}
function stop(){used=true;cancelAnimationFrame(anim)}
function slide(to,duration){
 cancelAnimationFrame(anim)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return render(to)
 let start=performance.now(),from=+slider.value
 function tick(now){let t=Math.min(1,(now-start)/duration);render(from+(to-from)*(.5-.5*Math.cos(Math.PI*t)));if(t<1)anim=requestAnimationFrame(tick)}
 anim=requestAnimationFrame(tick)
}
slider.onpointerdown=slider.onkeydown=stop
slider.oninput=()=>{stop();render(+slider.value)}
document.querySelectorAll('[data-value]').forEach(button=>button.onclick=()=>{stop();slide(+button.dataset.value,500)})
render(32)
new IntersectionObserver(([entry],observer)=>{
 if(entry.isIntersecting&&!used){observer.disconnect();render(94);slide(32,1850)}
},{threshold:.6}).observe(demo)
}

{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const pending=new Map()
 let frame=0
 function reveal(link){
   const item=pending.get(link)
   if(!item)return
   item.copy.remove()
   item.box.classList.remove('scanning')
   for(const name of ['--edge','--zoom','--angle'])item.box.style.removeProperty(name)
   pending.delete(link)
 }
 function update(){
   frame=0
   const h=window.visualViewport?.height||innerHeight
   const narrow=innerWidth<=800
   const positions=Array.from(pending,([link,item])=>[link,item,link.getBoundingClientRect().top])
   for(const [link,item,top] of positions){
     const offset=!narrow && item.index%2 ? .045 : 0
     const visible=top<h*(.72-offset)&&top+item.box.offsetHeight>0
     if(!link.hidden&&visible){
       item.start??=performance.now()+220
       item.goal=1
     }
     const elapsed=item.start===undefined?0:Math.max(0,(performance.now()-item.start)/1050)
     const target=Math.min(item.goal||0,elapsed)
     if(!link.hidden&&target<item.goal)schedule()
     if(link.hidden||target<=item.progress)continue
     item.progress=target
     if(target>=1){reveal(link);continue}
     const edge=(item.index%2?1-target:target)*100
     item.box.style.setProperty('--edge',edge+'%')
     item.box.style.setProperty('--zoom',1+.16*(1-target))
     item.box.style.setProperty('--angle',(item.index%2?-1:1)*12*(1-target)+'deg')
   }
 }
 function schedule(){if(!frame&&pending.size)frame=requestAnimationFrame(update)}
 if(!reduce.matches){
   document.querySelectorAll('#werk .grid > .project').forEach((link,index)=>{
     const sketch=link.querySelector('template.sketch')
     if(!sketch)return
     const box=link.querySelector('.poster'),copy=document.createElement('span')
     copy.append(sketch.content.cloneNode(true))
     copy.setAttribute('aria-hidden','true');copy.className='viewport proof'
     const screen=document.createElement('span');screen.className='screen';screen.append(copy);box.append(screen);box.classList.add('scanning')
     pending.set(link,{index,box,copy:screen,progress:-1})
     link.addEventListener('focusin',()=>reveal(link),{once:true})
     link.addEventListener('click',()=>reveal(link),{once:true})
   })
   update()
   addEventListener('scroll',schedule,{passive:true})
   addEventListener('resize',schedule)
   window.visualViewport?.addEventListener('resize',schedule)
   addEventListener('pageshow',schedule)
   document.fonts.ready.then(schedule);document.addEventListener('filtered',schedule)
   reduce.addEventListener('change',()=>{if(reduce.matches)for(const link of pending.keys())reveal(link)})
 }
}

if(document.querySelector('#aanpak')){
 const section=document.querySelector('#aanpak')
 const buttons=[...section.querySelectorAll('.chapters button')]
 const next=section.querySelector('#nextStep')
 const contact=next.nextElementSibling
 let active=0
 function phase(index){
   active=index
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
   for(const selector of ['.sheet','article'])section.querySelectorAll(selector).forEach((el,i)=>el.hidden=i!==index)
   next.hidden=index===3
   contact.hidden=index!==3
   next.textContent=['Verder naar design','Verder naar bouw','Verder naar live',''][index]
 }
 buttons.forEach((b,i)=>b.onclick=()=>phase(i))
 next.onclick=()=>{
   phase(active+1)
   buttons[active].focus({preventScroll:true})
   if(section.querySelector('.chapters').getBoundingClientRect().top<80)section.scrollIntoView()
 }
}

document.querySelectorAll('.project').forEach(project=>{
 const buttons=project.querySelectorAll('.formats button')
 const viewport=project.querySelector('.viewport')
 const name=project.querySelector('p:not([data-x])')?.textContent || viewport.querySelector('img').alt.split(' op ')[0]
 let version=0
 buttons.forEach((button,index)=>button.onclick=async()=>{
   const request=++version
   if(button.getAttribute('aria-pressed')==='true')return
   project.dispatchEvent(new Event('focusin'))
   const img=new Image()
   img.alt=name+(english?' on ':' op ')+button.textContent.toLowerCase()
   img.src='/design/'+viewport.dataset.key+'-'+[1440,768,390][index]+'.webp'
   try{await img.decode()}catch{return}
   if(request!==version)return
   viewport.replaceChildren(img)
   project.dataset.mode=index
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
     img.animate([{opacity:0},{opacity:0,offset:.3},{opacity:1}],{duration:480})
 })
})

if(document.querySelector('#peter svg')){
 const intro=document.querySelector('#peter')
 const sign= intro.querySelector('svg')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let progress=0,ink=0
 function introduce(){
   const height=window.innerHeight
   progress=reduced.matches?1:Math.max(progress,Math.min(1,(height-intro.getBoundingClientRect().top)/(height*.65)))
   ink=reduced.matches?1:Math.max(ink,Math.min(1,(height-sign.getBoundingClientRect().top)/Math.min(145,height*.2)))
   intro.style.setProperty('--progress',progress)
   sign.style.setProperty('--progress',ink)
   if(ink>=1&&progress>=1){
     window.removeEventListener('scroll',introduce)
     window.removeEventListener('resize',introduce)
   }
 }
 window.addEventListener('scroll',introduce,{passive:true})
 window.addEventListener('resize',introduce)
 reduced.addEventListener('change',introduce)
 introduce()
}

const bar=document.querySelector('.reading')
function readProgress(){
 const range=document.documentElement.scrollHeight-innerHeight
 bar.style.transform='scaleX('+(range?Math.min(1,Math.max(0,scrollY/range)):0)+')'
}
addEventListener('scroll',readProgress,{passive:true})
addEventListener('resize',readProgress)
readProgress()
document.querySelectorAll('nav a').forEach(a=>{if(a.pathname===location.pathname&&!a.hash)a.setAttribute('aria-current','page')})
document.querySelectorAll('[data-filter]').forEach(btn=>btn.onclick=()=>{
 document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
 document.querySelectorAll('[data-group]').forEach(c=>c.hidden=btn.dataset.filter!=='0'&&c.dataset.group!==btn.dataset.filter)
 document.dispatchEvent(new Event('filtered'));readProgress()
})
const find=document.querySelector('#find')
if(find)find.oninput=()=>{
 let n=0
 document.querySelectorAll('.post').forEach(a=>{
  a.hidden=!a.innerText.toLowerCase().includes(find.value.toLowerCase().trim())&&!a.textContent.toLowerCase().includes(find.value.toLowerCase().trim())
  if(!a.hidden)n++
 })
 document.querySelector('#hits').textContent=n===0?'Geen artikelen gevonden. Probeer een ander woord.':n===1?'1 artikel':n+' artikelen'
 readProgress()
}
const brief=document.querySelector('#brief')
if(brief){
 const params=new URLSearchParams(location.search)
 const topic=params.get('plan')||params.get('module')
 if(topic)brief.elements.message.value=(english?'I would like to discuss ':'Ik wil graag meer weten over ')+topic.slice(0,60)+'. '
}
function expandModule(){
 const el=document.getElementById(location.hash.slice(1))
 if(el?.matches('details.module'))el.open=true
}
expandModule();addEventListener('hashchange',expandModule)
const copy=document.querySelector('.copyEmail')
copy.onclick=async()=>{
 try{await navigator.clipboard.writeText('info@stolkwebdesign.nl');copy.textContent=english?'Email copied':'E-mailadres gekopieerd';setTimeout(()=>copy.textContent='info@stolkwebdesign.nl',2100)}
 catch{location.href='mailto:info@stolkwebdesign.nl'}
}
copy.title=english?'Copy email address':'Kopieer e-mailadres'
copy.setAttribute('aria-live','polite')
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const seen=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting){e.target.classList.add('visible');seen.unobserve(e.target)}
 }),{threshold:.18})
 document.querySelectorAll('.review,footer').forEach(el=>seen.observe(el))
 const foot=document.querySelector('footer')
 foot.onpointermove=e=>foot.style.setProperty('--pos',(e.clientX/innerWidth)*100+'%')
}
if(location.pathname.startsWith('/werk/'))nav.querySelector('[href="/portfolio"]')?.setAttribute('aria-current','location')
if(location.pathname.startsWith('/blog/'))nav.querySelector('[href="/blog/"]')?.setAttribute('aria-current','location')
const info=document.querySelector('.insight')
if(info){
 const project=info.closest('.project'),view=project.querySelector('.viewport'),toggle=info.querySelector('button'),panel=info.querySelector('.explain')
 info.hidden=false
 function closeNotes(){
  panel.hidden=true
  toggle.textContent='Bekijk ontwerpkeuzes'
  toggle.setAttribute('aria-expanded','false')
  view.querySelectorAll('.pin').forEach(p=>p.remove())
 }
 project.querySelectorAll('.formats button').forEach(b=>b.addEventListener('click',closeNotes))
 new MutationObserver(closeNotes).observe(project,{attributes:true,attributeFilter:['data-mode']})
 toggle.onclick=()=>{
  if(!panel.hidden)return closeNotes()
  panel.hidden=false
  toggle.textContent='Verberg ontwerpkeuzes'
  toggle.setAttribute('aria-expanded','true')
  const rows=[...panel.children]
  function select(index){
   rows.forEach((row,i)=>row.hidden=i!==index)
   view.querySelectorAll('.pin').forEach((p,i)=>p.setAttribute('aria-pressed',String(i===index)))
  }
  if(!project.dataset.mode||project.dataset.mode==='0'){
   panel.setAttribute('aria-live','polite')
   rows.forEach((row,i)=>{
    const pin=document.createElement('button')
    pin.className='pin'
    pin.textContent='0'+(i+1)
    pin.setAttribute('aria-label',row.querySelector('strong').textContent)
    pin.style.left=row.dataset.x+'%'
    pin.style.top=row.dataset.y+'%';pin.style.setProperty('--y',pin.style.top)
    pin.onclick=()=>select(i)
    view.append(pin)
   })
   select(0)
  }else rows.forEach(row=>row.hidden=false)
 }
}
if(brief){
 const host=document.querySelector('#intake'),msg=brief.elements.message
 const tr=(nl,en)=>english?en:nl
 const choices=english?[
 ['My first website','What do you already have?','An idea','Brand assets','Copy and images'],
 ['A redesign','What needs work?','The look','Navigation','Mobile usability'],
 ['More enquiries','What should people do?','Book a call','Request a quote','Make a reservation'],
 ['An online shop','What will you sell?','Physical goods','Digital products','Both'],
 ['I’m exploring','Where can I help?','Structure','Design','Technical options']
 ]:[
 ['Mijn eerste website','Wat heb je al?','Alleen een idee','Een logo en huisstijl','Teksten en foto’s'],
 ['Mijn website vernieuwen','Wat wil je vooral verbeteren?','De uitstraling','De navigatie','Het gebruik op mobiel'],
 ['Meer aanvragen','Wat wil je dat bezoekers doen?','Een gesprek plannen','Een offerte aanvragen','Een reservering maken'],
 ['Een webshop','Wat wil je verkopen?','Fysieke producten','Digitale producten','Allebei'],
 ['Ik twijfel nog','Waar wil je over sparren?','De opbouw','Het ontwerp','De techniek']
 ]
 const q=new URLSearchParams(location.search),ref=q.get('project')
 const projects=new Map(Object.entries(JSON.parse(brief.dataset.projects)))
 const context=projects.has(ref)?tr('Inspiratie · ','Inspiration · ')+projects.get(ref):msg.value.trim()
 msg.value=''
 const fields=[...brief.children].filter(el=>el!==host&&el!==brief.elements.company)
 const back=tr('Terug','Back'),skip=tr('Zelf een bericht schrijven','Write my own message')
 let answers=[]
 function render(step,focus=true){
  host.replaceChildren()
  fields.forEach(el=>el.hidden=step!==2)
  function add(tag,text,cls=''){
   const el=document.createElement(tag);el.className=cls;el.textContent=text;host.append(el);return el
  }
  function btn(label,fn,cls='plain'){
   const el=add('button',label,cls);el.type='button';el.onclick=fn
  }
  if(context)add('div',context,'topic')
  if(step!==2||answers.length)add('div','0'+(step+1)+' / 03','tag')
  const h=add('h2',[tr('Waar kan ik je mee helpen?','How can I help?'),choices[answers[0]]?.[1],tr('Jouw bericht','Your message')][step])
  h.tabIndex=-1
  if(step===0){
   choices.forEach(([label],i)=>btn(label,()=>{answers=[i];render(1)},'choice'))
   btn(skip,()=>{answers=[];render(2)})
  }else if(step===1){
   const list=choices[answers[0]]
   ;[...list.slice(2),tr('Dat weet ik nog niet','I’m not sure yet')].forEach(label=>btn(label,()=>{answers[1]=label;render(2)},'choice'))
   btn(back,()=>render(0))
  }else{
   if(answers.length)add('div',choices[answers[0]][0]+' · '+answers[1],'selection')
   msg.required=!answers.length&&!context
   msg.placeholder=msg.required?tr('Vertel kort over je idee','Tell me about your idea'):tr('Extra toelichting (optioneel)','Additional details (optional)')
   btn(answers.length?back:tr('Help me met de vragen','Guide me through the questions'),()=>render(answers.length?1:0))
  }
  if(focus){h.focus({preventScroll:true});host.scrollIntoView({block:'start'})}
  readProgress()
 }
 render(context?2:0,false)
 const loaded=Date.now()
 const submit=brief.querySelector('button.pill')
 const status=document.createElement('p')
 status.setAttribute('role','status')
 status.tabIndex=-1
 status.hidden=true
 status.className='sendStatus'
 submit.after(status)
 function notify(message){
  status.hidden=false
  status.textContent=message
  status.focus({preventScroll:true})
  status.scrollIntoView({block:'center'})
 }
 brief.onsubmit=async e=>{
  e.preventDefault()
  const item=choices[answers[0]]
  const lines=[context,item?.[0],item&&item[1]+' '+answers[1],msg.value.trim()]
  const elapsed=Date.now()-loaded
  const body={
   naam:brief.elements.person.value.trim(),email:brief.elements.email.value.trim(),
   bericht:lines.filter(Boolean).join('\n\n'),dienst:item?.[0]||'Website',
   bron:window.getAttribution?.()?.string||'direct/onbekend',
   elapsed_ms:elapsed,company:brief.elements.company.value
  }
  if(!body.naam||!body.bericht)return notify(tr('Vul je naam en bericht in.','Please enter your name and message.'))
  if(elapsed<2500)return notify(tr('Probeer het over een paar seconden opnieuw.','Please try again in a few seconds.'))
  if(elapsed>6*60*60*1000)return notify(tr('Je sessie is verlopen. Kopieer je bericht en vernieuw de pagina.','Your session expired. Copy your message and reload the page.'))
  if(submit.disabled)return
  submit.disabled=true
  status.hidden=false
  status.textContent=tr('Versturen…','Sending…')
  try{
   const res=await fetch('/api/lead',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   if(!res.ok)throw Error()
   const result=await res.json()
   if(result.ok!==true||!result.id)throw Error()
   brief.replaceChildren(status)
   notify(tr('Bedankt! Je bericht is verstuurd. Ik neem contact met je op.','Thanks! Your message has been sent. I’ll be in touch.'))
   try{window.fbq?.('track','Lead');window.gtag?.('event','generate_lead',{method:'contact_form'})}catch{}
  }catch{
   notify(tr('Geen bevestiging ontvangen. Je tekst staat er nog. Probeer het opnieuw of mail info@stolkwebdesign.nl.','No confirmation received. Your text is still here. Try again or email info@stolkwebdesign.nl.'))
   submit.disabled=false
  }
 }
}
const dialog=document.querySelector('#waitlist-modal')
if(dialog){
 const form=dialog.querySelector('form')
 function openList(id){
  form.reset()
  dialog.querySelector('#waitlist-success').hidden=true
  dialog.querySelector('#waitlist-form').hidden=false
  dialog.querySelector('#wl-error').hidden=true
  dialog.querySelectorAll('input[type=checkbox]').forEach(x=>x.checked=x.value===id)
  dialog.showModal()
 }
 document.querySelectorAll('[data-list]').forEach(b=>b.onclick=()=>openList(b.dataset.list))
 dialog.querySelector('#waitlist-close').onclick=()=>dialog.close()
 const requested=new URLSearchParams(location.search).get('waitlist')
 if(requested)openList(requested)
 form.noValidate=false
 form.onsubmit=async e=>{
  e.preventDefault()
  const modules=Array.from(form.querySelectorAll('input:checked'),x=>x.value)
  const error=dialog.querySelector('#wl-error')
  const val=id=>form.querySelector('#wl-'+id).value.trim()||null
  const btn=form.querySelector('#wl-submit')
  error.hidden=true
  btn.disabled=true
  try{
   if(!modules.length)throw Error()
   const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY)
   const result=await db.from('stolkwebdesign_module_waitlist').insert({modules,email:val('email'),company:val('company'),notes:val('notes'),name:val('name'),source:'modules-page'})
   if(result.error)throw result.error
   dialog.querySelector('#waitlist-form').hidden=true
   dialog.querySelector('#waitlist-success').hidden=false
   try{window.gtag?.('event','generate_lead',{method:'module_waitlist'})}catch{}
  }catch{
   error.hidden=false
   error.textContent=modules.length?(english?'Please try again.':'Probeer het opnieuw.'):(english?'Select a module.':'Kies een module.')
  }finally{btn.disabled=false}
 }
}
