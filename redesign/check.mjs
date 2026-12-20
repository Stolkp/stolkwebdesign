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
console.log(pages.length,'pages, links:',[...errors])
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try{
const ctx=await browser.newContext({reducedMotion:'reduce'})
let request
await ctx.route('**/*',async r=>{
 const url=new URL(r.request().url())
 if(url.origin!==base)return r.abort()
 if(url.pathname==='/api/lead'){
   request=r.request().postDataJSON()
   return r.fulfill({json:{ok:true}})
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
await page.click('#brief button.pill')
await page.waitForSelector('#brief[hidden]',{state:'attached'})
assert(request.bericht.includes('bz events'))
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
console.log([...errors])
assert.equal(errors.size,0)
}finally{await browser.close()}
