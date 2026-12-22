import {load} from 'cheerio'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const root='https://www.stolkwebdesign.nl'
const locations=dir=>load(read(dir+'/sitemap.xml'),{xml:true})('url > loc').map((i,x)=>x.children[0].data).get()
const urls=locations('dist'),titles=new Set(),descs=new Set(),langs=new Map()
assert.equal(urls.length,new Set(urls).size)
for(const prev of locations('site'))assert(urls.includes(prev),prev)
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
