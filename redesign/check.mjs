import {load} from 'cheerio'
import {readFileSync as read,existsSync as exists,readdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
const base='http://localhost:3128'
function local(url){
 const path='dist'+decodeURIComponent(new URL(url).pathname)
 if(path.includes('..'))throw Error(path)
 return [path+'.html',path+'/index.html',path].find(x=>exists(x)&&!x.endsWith('/'))
}
const pages=readdirSync('dist',{recursive:true}).filter(x=>x.endsWith('.html')&&read('dist/'+x,'utf8').includes('/design/motion.js'))
const paths=pages.map(x=>'/'+x.replace(/(index)?\.html$/,''))
paths.push('/website-laten-maken')
const errors=new Set()
for(const path of paths){
 const $=load(read(local(base+path)))
 assert.equal($('h1').length,1,path)
 $('a[href],img[src],script[src],link[rel=stylesheet]').each((i,x)=>{
  const u=new URL($(x).attr('href')||$(x).attr('src'),base+path)
  if(u.origin!==base||u.pathname==='/plan-gesprek')return
  const p=local(u)
  if(!p)errors.add(path+' -> '+u.pathname)
  else if(u.hash&&!read(p,'utf8').includes('id="'+decodeURIComponent(u.hash.slice(1))+'"'))errors.add(path+' -> '+u.pathname+u.hash)
 })
}
console.log(paths.length,'pages, links:',[...errors])
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try{
const ctx=await browser.newContext({reducedMotion:'reduce'})
let request, reply={ok:true}, status=200
const leadRequests=[]
await ctx.route('**/*',async r=>{
 const url=new URL(r.request().url())
 if(url.origin!==base)return r.abort()
 if(url.pathname==='/api/lead'){
   request=r.request().postDataJSON()
   leadRequests.push(request)
   return r.fulfill({status,json:reply})
 }
 if(r.request().method()!=='GET')return r.abort()
 const p=local(url)
 if(!p&&url.pathname!=='/missing/page')errors.add('missing '+url.pathname)
 return r.fulfill({path:p||'dist/404.html',status:p?200:404})
})
const page=await ctx.newPage()
page.setDefaultTimeout(4000)
page.on('pageerror',err=>errors.add(page.url()+' '+err.message))
for(const width of [320,390,768,1024,1440]){
 await page.setViewportSize({width,height:844})
 for(const path of paths){
  await page.goto(base+path)
  const overflow=await page.evaluate(async()=>{await document.fonts.ready;return document.documentElement.scrollWidth-innerWidth})
  if(overflow>1)errors.add(path+' '+width+' overflow '+overflow)
 }
 console.log(width,errors.size)
}
await page.setViewportSize({width:390,height:844})
await page.goto(base+'/werk/bz-events')
await page.click('#menu')
await page.keyboard.press('Escape')
assert.equal(await page.getAttribute('#menu','aria-expanded'),'false')
for(const i of [1,2,0]){
 await page.locator('.formats button').nth(i).click()
 await page.waitForSelector('.project[data-mode="'+i+'"]')
}
await page.click('.insight button')
await page.click('.pin:nth-of-type(2)')
await page.click('.prompt a')
await page.fill('[name=person]','Test')
await page.fill('[name=email]','test@example.org')
await page.waitForTimeout(2600)
assert.equal(await page.isVisible('[name=company]'),false)
assert.equal(await page.locator('#intake .tag').count(),0)
await page.fill('[name=message]','Keep this on retry')
for(status of [502,200]){
 await page.click('#brief button.pill')
 await page.waitForFunction(()=>document.querySelector('.sendStatus')?.textContent.includes('Geen bevestiging'))
 assert.equal(await page.inputValue('[name=message]'),'Keep this on retry')
 assert.equal(await page.isEnabled('#brief button.pill'),true)
}
reply={ok:true,id:'mock-id'}
await page.click('#brief button.pill')
await page.waitForSelector('#brief button.pill',{state:'detached'})
assert(request.bericht.includes('BZ Events'))
assert.equal(request.company,'')
assert.match(await page.innerText('#brief'),/Bedankt!/)
// The campaign page has a separate acquisition path. All requests and
// conversion events below are intercepted; no real lead or analytics event is sent.
await page.goto(base+'/website-laten-maken?utm_source=qa&utm_medium=test&utm_campaign=mockup')
await page.evaluate(()=>{
 window.qaEvents=[]
 window.gtag=(...args)=>window.qaEvents.push(args)
 window.fbq=(...args)=>window.qaEvents.push(args)
})
const startCount=leadRequests.length
await page.click('.nav-cta')
assert.equal(new URL(page.url()).hash,'#aanvraag')
await page.fill('#lp-voornaam','Test Mockup')
await page.fill('#lp-email','mockup@example.org')
await page.fill('#lp-site','https://example.org')
await page.selectOption('#lp-budget','200-400')
await page.waitForTimeout(2600)
await page.click('#lp-btn')
await page.waitForSelector('#lp-step2')
assert.equal(leadRequests.length,startCount+1)
assert.equal(request.email,'mockup@example.org')
assert.match(request.bericht,/gratis mockup/)
assert.match(request.bericht,/200-400/)
assert.equal(request.bron,'qa / test / mockup')
assert.equal(request.company,'')
assert.deepEqual(await page.evaluate(()=>window.qaEvents),[
 ['track','Lead'],['event','generate_lead',{method:'landing_mockup'}]
])
await page.fill('#s2-bedrijf','Testbedrijf')
await page.locator('#s2-chips .chip').first().click()
await page.click('#s2-btn')
await page.waitForSelector('#lp-success')
assert.equal(leadRequests.length,startCount+2)
assert.equal(request.mode,'details')
assert.equal(request.id,'mock-id')
assert.equal(request.bedrijf,'Testbedrijf')
assert.match(request.uitstraling,/minimalistisch/)
assert.deepEqual(await page.evaluate(()=>window.qaEvents.at(-1)),['event','lead_details',{method:'landing_mockup'}])
// Optional second step can also be skipped without another request.
await page.goto(base+'/website-laten-maken')
await page.fill('#lp-voornaam','Test Skip')
await page.fill('#lp-email','skip@example.org')
await page.selectOption('#lp-budget','weet ik nog niet')
await page.waitForTimeout(2600)
await page.click('#lp-btn')
await page.waitForSelector('#lp-step2')
await page.click('#s2-skip')
await page.waitForSelector('#lp-success')
assert.equal(leadRequests.length,startCount+3)
console.log('Campaign mockup request, attribution, optional details, skip and conversion events passed with mocked transport.')

for(const path of ['/en/contact','/contact']){
 await page.goto(base+path)
 for(let i=0;i<5;i++){
  await page.locator('.choice').nth(i).click()
  await page.locator('.choice').first().click()
  assert(await page.isVisible('[name=email]'))
  await page.click('#intake .plain')
  await page.click('#intake .plain')
 }
}
await page.goto(base+'/modules?waitlist=blog')
assert(await page.isChecked('#wl-modules input[value=blog]'))
await page.keyboard.press('Escape')
await page.goto(base+'/blog/')
await page.fill('#find','ai citeerde')
assert.equal(await page.locator('.post:visible').count(),1)
assert.equal((await page.goto(base+'/missing/page')).status(),404)
assert(await page.isVisible('.canvas404'))
// Exercise the banner in a fresh mobile profile. The vendor normally skips headless clients.
for(const [path,reject,settings,accept] of [['/','Alleen noodzakelijk','Cookie-instellingen','Alles accepteren'],['/en','Necessary only','Cookie settings','Accept all']]){
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const tab=await mobile.newPage()
 tab.setDefaultTimeout(4000)
 const trackers=new Set()
 await mobile.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.origin!==base){
   if(['www.googletagmanager.com','connect.facebook.net'].includes(url.hostname))trackers.add(url.hostname)
   return r.abort()
  }
  if(url.pathname==='/cookieconsent/cc-init.js'){
   return r.fulfill({contentType:'application/javascript',body:read(local(url),'utf8').replace('CookieConsent.run({','CookieConsent.run({hideFromBots:false,')})
  }
  const p=local(url)
  return p?r.fulfill({path:p}):r.abort()
 })
 await tab.goto(base+path)
 const productionTags=await tab.locator('script[data-category]').count()
 await tab.getByRole('button',{name:reject,exact:true}).tap()
 await tab.reload()
 assert.equal(trackers.size,0)
 await tab.getByRole('link',{name:settings,exact:true}).tap()
 await tab.getByRole('button',{name:accept,exact:true}).first().tap()
 await tab.waitForFunction(()=>window.CookieConsent.acceptedCategory('analytics')&&window.CookieConsent.acceptedCategory('ads'))
 await tab.reload()
 assert.equal(trackers.size,productionTags?2:0)
 console.log(path,'consent choice persisted, intercepted tracker hosts:',trackers.size)
 await mobile.close()
}
console.log([...errors])
assert.equal(errors.size,0)
}finally{await browser.close()}
