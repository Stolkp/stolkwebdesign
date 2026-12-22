import {optimise} from './optimise.mjs'
import {wireframe} from './wireframes.mjs'
// Final rendering pass. Never overwrite CMS inputs or the upstream generators.
import {load} from 'cheerio'
import {readFileSync as read, writeFileSync as write,existsSync as exists,rmSync,cpSync,readdirSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
const get=p=>read(p,'utf8')
const origin='https://www.stolkwebdesign.nl'
const preview=process.env.VERCEL_ENV!=='production'
const file=p=>'redesign/pages/'+p+'.html'
const old=p=>'site/'+p+'.html'
const campaign='website-laten-maken'
const pages=readdirSync('redesign/pages',{recursive:true}).filter(x=>x.endsWith('.html')).map(x=>x.slice(0,-5))
const home=load(get(old('index')))
const prices=Object.fromEntries(JSON.parse(get('content/prijzen.json')).rijen.map(x=>[x.sleutel,x.bedrag]))
const euro=n=>'€ '+n.toLocaleString('nl-NL')
const money=k=>euro(prices[k])
const clean=p=>p.replace(/^\/index\.html/,'/').replace(/^\/blog\.html/,'/blog/').replace(/\.html(?=[?#]|$)/,'')
const route=p=>p==='index'?'/':p==='en/index'?'/en':p==='blog/index'?'/blog/':'/'+p
const output=p=>'dist/'+p+'.html'
rmSync('dist',{recursive:true,force:true})
cpSync('site','dist',{recursive:true})
cpSync('redesign/assets','dist/design',{recursive:true})
write('dist/design/style.css',['base','nav','portfolio','process','peter','site'].map(name=>get('redesign/assets/'+name+'.css')).join('\n'))
function template(path){
 return get(path).replace(/<!--partial:([a-z-]+)-->/g,(_,name)=>get('redesign/shared/'+name+'.html'))
}
const blog=exists(old('blog/index'))?load(get(old('blog/index'))):null
const posts=blog?blog('.post-card').map((i,x)=>({path:blog(x).attr('href').slice(1),title:blog(x).find('h2').text(),date:blog(x).find('.post-card-date').text()})).get():[]
if(!blog&&process.env.VERCEL)throw Error('Missing published blog output. Check preview Supabase settings.')
if(!blog)console.warn('No blog source locally. Run build-blog.js with the public Supabase configuration.')
pages.push(campaign,'en/privacy','en/terms',...posts.map(x=>x.path))
const legal={'en/privacy':'Privacy policy','en/terms':'Terms and conditions',privacybeleid:'Privacybeleid','algemene-voorwaarden':'Algemene voorwaarden'}
const portfolio=load(get(old('portfolio')))
const projects=portfolio('.port-card').map((i,x)=>{
 const a=portfolio(x),href=a.attr('href')
 return {slug:href.split(/=|\//).pop(),name:a.find('.port-name').text(),href}
}).get()
function setPrices($,en){
 const per=prices['hosting.maand']+prices['onderhoud.maand']
 const fee=prices['pakket.onderneem.prijs']
 $('.plan').each((i,x)=>{
  const k='pakket.'+['start','onderneem','groei'][i]
  const n=prices[k+'.paginas']
  $(x).find('strong').text(money(k+'.prijs'))
  $(x).find('.tag').text(n===1?(en?'1 page':'1 pagina'):(en?'Up to '+n+' pages':'Tot '+n+' pagina’s'))
 })
 $('main p').each((i,x)=>$(x).contents().filter((i,n)=>n.type==='text').each((i,n)=>{
  let t=n.data
  if(/extra pagina|additional page|extra page/i.test(t))t=t.replace(/€ ?200/,money('pakket.extra_pagina'))
  if(t.includes('Hosting vanaf'))t=t.replace('€ 25',money('hosting.maand')).replace('voor € 25','voor '+money('onderhoud.maand'))
  else if(/€ ?25(?!\d)/.test(t))t=t.replace(/€ ?25(?!\d)/,money(/hosting|SSL|monitoring/i.test(t)?'hosting.maand':'onderhoud.maand'))
  if(t.includes('€ 2.850'))t=t.replace('€ 2.850',euro(fee+12*per)).replace('€ 2.250',euro(fee)).replace('€ 50',euro(per))
  n.data=t.replace('€ 350 ',money('abonnement.maand')+' ').replace('€ 4.200',euro(prices['abonnement.maand']*12))
 }))
}
function modules($,src,en){
 $('details.module').each((i,x)=>{
  const key=x.attribs.id,k='module.'+key
  if(prices[k+'.maand']!=null)$(x).find('p').last().text(money(k+'.maand')+(en?' per month + ':' per maand + ')+money(k+'.setup')+(en?' once':' eenmalig'))
  $(x).append('<button type="button" class="link join" data-list="'+key+'">'+(en?'Join waitlist':'Op de wachtlijst')+'</button>')
 })
 $('main').append('<dialog aria-labelledby="waitlist-title" id="waitlist-modal">'+src('#waitlist-modal').html()+'</dialog>')
 $('#wl-error,#waitlist-success').removeAttr('style').attr('hidden','')
 $('#wl-submit').addClass('pill').text(en?'Join waitlist':'Op de wachtlijst')
}
function contact($,en){
 $('#brief').attr('data-projects',JSON.stringify(Object.fromEntries(projects.map(x=>[x.slug,x.name]))))
 $('#brief input[name=person]').parent().after('<label>'+(en?'Email address':'E-mailadres')+'<input type="email" name="email" required autocomplete="email" maxlength="254"></label>')
 $('#brief').append('<input hidden tabindex="-1" aria-hidden="true" name="company" autocomplete="off">')
 $('#brief button').text(en?'Send message':'Verstuur bericht')
 $('#brief .note').empty().append('<a class="link" href="'+(en?'/en/privacy':'/privacybeleid')+'">'+(en?'Privacy policy':'Privacybeleid')+'</a>')
 $('.contactGrid a[href*="stolkwebdesign.nl/"]').remove()
}
function articles($,p,src){
 if(p==='blog/index'){
  $('.post').remove()
  for(const post of posts){
   const el=$('<a class="post"><span class="tag"></span><h2></h2><span>Lees artikel</span></a>').attr('href','/'+post.path)
   el.find('.tag').text(post.date); el.find('h2').text(post.title); $('main').append(el)
  }
 }else{
  $('.opening .tag').text(src('.article-meta .m').toArray().map(x=>src(x).text()).join(' / '))
  $('h1').text(src('.article-title').text())
  $('.opening p').text(src('.article-intro').text())
  $('.story').html(src('.article-body').html()).nextAll().remove()
  const next=posts[(posts.findIndex(x=>x.path===p)+1)%posts.length]
  if(posts.length>1)$('main').append($('<a class="link">').attr('href','/'+next.path).text('Lees verder · '+next.title))
 }
}
for(const p of pages){
 // Keep the existing ad landing page, including its distinct mockup funnel,
 // attribution, qualification and optional lead-enrichment step. Production
 // receives the generated source unchanged; preview never loads ad trackers.
 if(p===campaign){
  if(preview){
   const landing=load(get(old(p)))
   landing('script[data-category],meta[name=robots]').remove()
   landing('head').append('<meta name="robots" content="noindex,nofollow">')
   write(output(p),landing.html())
  }
  continue
 }
 const en=p.startsWith('en/'),isPost=p.startsWith('blog/')&&p!=='blog/index'
 const src=exists(old(p))?load(get(old(p))):null
 const $=load(template(isPost?'redesign/post.html':file(exists(file(p))?p:'en/over')))
 const url=origin+route(p)
 const other=$('link[hreflang="'+(en?'nl':'en')+'"]').attr('href')
 $('nav a.extra').last().attr('href',other?new URL(other).pathname:(en?'/':'/en'))

 if(en){
  $('a[href="/privacybeleid.html"]').attr('href','/en/privacy')
  $('a[href="/algemene-voorwaarden.html"]').attr('href','/en/terms').text('Terms')
 }
 if(legal[p]){
  if(!src('.content').length)throw Error('Missing legal text '+p)
  $('body').attr('class','inner readingpage')
  $('main').html('<div class="opening"><div class="tag">Stolk Webdesign</div><h1>'+legal[p]+'<em>.</em></h1></div><article class="story">'+src('.content').html()+'</article>')
  $('title').text(src('title').text())
  $('meta[name=description]').attr('content',src('meta[name=description]').attr('content')||legal[p])
  $('link[hreflang]').remove()
  const privacy=p.includes('privacy')
  $('head').append('<link rel="alternate" hreflang="nl" href="'+origin+(privacy?'/privacybeleid':'/algemene-voorwaarden')+'"><link rel="alternate" hreflang="en" href="'+origin+(privacy?'/en/privacy':'/en/terms')+'">')
  $('nav a.extra').last().attr('href',en?(privacy?'/privacybeleid':'/algemene-voorwaarden'):(privacy?'/en/privacy':'/en/terms'))
 }
 if(p.startsWith('blog/')){
  articles($,p,src)
  if(src){
   $('title').text(src('title').text())
   $('meta[name=description]').attr('content',src('meta[name=description]').attr('content')||$('h1').text())
  }
 }
 if(['index','en/index','diensten','tarieven'].includes(p))setPrices($,en)
 if(/(^|\/)modules$/.test(p))modules($,src,en)
 if(/(^|\/)contact$/.test(p))contact($,en)
 if(p.startsWith('werk/')&&src){
  const sections=src('.proj-section-text')
  if(sections.length>=2){
   $('.caseRows section').first().find('p').text(sections.first().text())
   $('.caseRows section').last().find('p').text(sections.last().text())
  }
 }
 $('#werk .grid .project').each((i,x)=>{
  const box=$(x).find('.viewport')
  $(x).append(wireframe(box.attr('data-key')))
 })
 if($('.grid .project').length&&projects.length){
  const grid=$('.grid .project').first().parent()
  for(const proj of projects){
   const card=grid.find('.project').filter((i,x)=>$(x).find('.viewport').attr('data-key')===proj.slug)
   if(card.length){card.find('a p').first().text(proj.name);grid.append(card)}
   else if(p.endsWith('portfolio'))grid.append($('<a class="post">').attr('href',proj.href).text(proj.name))
  }
 }
 if(p==='index'){
  $('main').attr('data-page','home')
  const blocks={'.hero':'hero','#werk':'portfolio','#diensten':'diensten','#tarieven':'pakketten','#aanpak':'aanpak','#reviews':'social-proof','#peter':'over'}
  for(const [selector,key] of Object.entries(blocks))$(selector).attr('data-block-id',key)
  $('.hero .copy p').first().attr('data-content-html','home.hero_sub')
  $('#reviews blockquote').attr('data-content','home.quote_text')
  $('#reviews figcaption').html('<span data-content="home.quote_name">Hans van der Stok</span> / <a href="/werk/maestr" data-content="home.quote_role">Maestr</a>')
  $('#diensten details summary').each((i,x)=>$(x).attr('data-content','home.pillar'+(i+1)+'_title'))
  $('#aanpak article p').each((i,x)=>$(x).attr('data-content','home.step'+(i+1)+'_body'))
  $('#peter img').attr('data-content-src','fotos.peter')
  $('#footer .invitation').attr('id','contact')
  $('#diensten').append('<a class="link" id="modules-teaser" href="/modules">Ontdek de extra modules</a>')
 }
 if((p==='contact'||p==='modules')&&src('.faq-list').length){
  $('main').append('<section class="faq"><h2>Veelgestelde vragen</h2>'+src('.faq-list').html()+'</section>')
  $('.faq-toggle').remove()
 }
 if(p==='tarieven'){
  const rows=src||home
  const spread=rows('.pkg-spread').toArray().map(x=>'<p>'+rows(x).text()+'</p>')
  $('.plan').each((i,x)=>$(x).find('a').before(spread[i]))
 }
 $('a[href^="mailto:info@"]').attr('data-content-href','contact.email_href')
 if(p==='over')$('.bio>div>p').first().attr('data-content','over.body1')
 $('a[href^="https://wa.me/"]').attr('data-content-href','contact.whatsapp_url')
 $('a[href*="convex.site/kennismaking"]').attr('data-content-href','contact.cal_url')
 $('#nextStep+a').attr('href','/plan-gesprek')
 $('meta[name=robots]').remove()
 if(preview||p==='404')$('head').append('<meta name="robots" content="noindex,nofollow">')
 else if(legal[p])$('head').append('<meta name="robots" content="noindex,follow">')
 $('link[rel=canonical]').attr('href',url)
 $('meta[property="og:title"]').attr('content',$('title').text())
 $('meta[property="og:description"]').attr('content',$('meta[name=description]').attr('content'))
 $('head').append('<meta property="og:url" content="'+url+'"><meta property="og:image" content="'+origin+'/assets/og-image.png">')
 if(src){
  $('head').append(src('script[type="application/ld+json"],meta[name^="twitter:"]').toString())
  const image=src('meta[property="og:image"]').attr('content')
  if(image)$('meta[property="og:image"]').attr('content',image)
 }
 $('[href],[src]').each((i,x)=>{
  const attr=$(x).is('[href]')?'href':'src',v=$(x).attr(attr)
  if(/^\/[\w-]+\.(css|js|webp|svg)$/.test(v))$(x).attr(attr,'/design'+v)
  else if(v.startsWith('/'))$(x).attr(attr,clean(v))
 })
 $('head').append(home('link[href^="/cookieconsent/"],script[src^="/cookieconsent/"],script[src="/utm.js"],meta[name="facebook-domain-verification"]').toString())
 if(!preview)$('head').append(home('script[data-category]').toString())
 if(!en||p==='en/modules'){
  $('body').append('<script defer src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script><script defer src="/config.js"></script>')
  if(!en)$('body').append('<script defer src="/content-loader.js"></script>')
 }
 if(src&&src('script[src$="chat.js"]').length)$('body').append('<script defer src="/chat.js"></script>')
 optimise($,p,url,en)
 mkdirSync(dirname(output(p)),{recursive:true})
 write(output(p),$.html())
}
let sitemap=get('site/sitemap.xml')
for(const p of pages){
 const loc=origin+route(p)
 if(p!=='404'&&!legal[p]&&!sitemap.includes('<loc>'+loc+'</loc>')&&!sitemap.includes('<loc>'+loc.replace(/\/$/,'')+'/</loc>'))
  sitemap=sitemap.replace('</urlset>','  <url><loc>'+loc+'</loc></url>\n</urlset>')
}
write('dist/sitemap.xml',sitemap)
console.log('Rendered',pages.length,'pages including error template,',posts.length,'posts and',projects.length,'projects')
