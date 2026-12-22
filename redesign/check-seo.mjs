import {load} from 'cheerio'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const root='https://www.stolkwebdesign.nl'
const locations=dir=>load(read(dir+'/sitemap.xml'),{xml:true})('url > loc').map((i,x)=>x.children[0].data).get()
const legal=['/privacybeleid','/algemene-voorwaarden','/en/privacy','/en/terms']
const urls=locations('dist'),titles=new Set(),descs=new Set(),langs=new Map()
assert.equal(urls.length,new Set(urls).size)
for(const prev of locations('site'))assert(urls.includes(prev),prev)
for(const path of legal){
 const $=load(read('dist'+path+'.html'))
 assert(!urls.some(url=>new URL(url).pathname.replace(/\/$/,'')===path),path+' must stay out of sitemap')
 assert.equal($('meta[name=robots]').length,1,path)
 const robots=$('meta[name=robots]').attr('content')
 assert.match(robots,/\bnoindex\b/i,path)
 if(process.env.VERCEL_ENV==='production')assert.match(robots,/(^|,\s*)follow($|,)/i,path)
 else assert.match(robots,/\bnofollow\b/i,path)
 assert.equal($('link[rel=canonical]').attr('href'),root+path)
}
const landing=read('dist/website-laten-maken.html','utf8')
if(process.env.VERCEL_ENV==='production'){
 assert.equal(landing,read('site/website-laten-maken.html','utf8'),'Production ad landing source must be preserved')
}else{
 const $=load(landing)
 assert.match($('meta[name=robots]').attr('content'),/noindex/i)
 assert.equal($('script[data-category]').length,0,'Preview must not load ad tracking')
}
assert.equal(load(landing)('#lp-form,#lp-step2,#lp-success').length,3,'Mockup funnel must remain present')
for(const url of urls){
 const path=new URL(url).pathname
 const page=path.endsWith('/')?path+'index':path==='/en'?'/en/index':path
 const $=load(read('dist'+page+'.html'))
 const title=$('title').text(),desc=$('meta[name=description]').attr('content')
 assert(title&&!titles.has(title),path+' duplicate or missing title')
 assert(desc&&!descs.has(desc),path+' duplicate or missing description')
 titles.add(title);descs.add(desc)
 assert.equal($('link[rel=canonical]').attr('href'),url)
 assert.equal($('h1').length,1,path)
 if(process.env.VERCEL_ENV==='production')assert(!/noindex/i.test($('meta[name=robots]').attr('content')||''),path)
 const data=$('script[type="application/ld+json"]')
 assert(data.length,path)
 data.each((_,el)=>JSON.parse($(el).text()))
 langs.set(url,$('link[hreflang]').map((_,el)=>$(el).attr('href')).get())
}
for(const [url,others] of langs)for(const alt of others)assert(langs.get(alt)?.includes(url),url+' → '+alt)
assert(read('dist/robots.txt','utf8').includes('Sitemap: '+root+'/sitemap.xml'))
for(const f of ['llms.txt','llms-full.txt'])assert(read('dist/'+f,'utf8').includes('Uithoorn'))
console.log(urls.length,'sitemap pages checked, reciprocal language references:',[...langs.values()].filter(x=>x.length).length)
