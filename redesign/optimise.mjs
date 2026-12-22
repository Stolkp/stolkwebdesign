// Final pass on public HTML after the CMS generators.
const descriptions={
 portfolio:'Bekijk acht websites van Stolk Webdesign uit Uithoorn. Vergelijk desktop, tablet en mobiel en ontdek de ontwerpkeuzes achter elk project.',
 'en/index':'Peter Stolk designs and builds custom websites for businesses in Uithoorn, Amsterdam and beyond. Explore his work, approach and pricing.',
 'en/portfolio':'Explore eight websites by Peter Stolk. Switch between desktop, tablet and mobile previews and read the Dutch case studies.',
 'en/contact':'Discuss your website with Peter Stolk. Book a call, send a message or describe your project in a few steps.',
 'en/modules':'Explore website modules for online bookings, content management, invoicing and more. See the options and join the waiting list.',
 'en/over':'Meet Peter Stolk, a UX designer and web developer in Uithoorn. Learn how he works with entrepreneurs from the first sketch to launch.'
}
export function optimise($,p,url,en){
 const head=$('head')
 const titles={'en/contact':'Discuss your website with Peter Stolk | Stolk Webdesign',portfolio:'Portfolio – Websites op maat | Stolk Webdesign','en/portfolio':'Website design portfolio | Stolk Webdesign',modules:'Extra modules voor je website | Stolk Webdesign','en/modules':'Website add-ons and modules | Stolk Webdesign'}
 if(titles[p]){$('title').text(titles[p]);$('meta[property="og:title"]').attr('content',titles[p])}
 if(descriptions[p])$('meta[name=description],meta[property="og:description"],meta[name="twitter:description"]').attr('content',descriptions[p])
 $('meta[name="twitter:title"]').attr('content',$('title').text())
 if(p!=='404'&&!$('script[type="application/ld+json"]').length){
  const graph={'@context':'https://schema.org','@type':p==='blog/index'?'CollectionPage':'WebPage',name:$('title').text(),url,inLanguage:en?'en':'nl',description:$('meta[name=description]').attr('content')}
  head.append('<script type="application/ld+json">'+JSON.stringify(graph).replaceAll('<','\\u003c')+'</script>')
 }
 const css=$('link[rel=stylesheet][href^="/design/"]')
 css.first().attr('href','/design/style.css')
 css.slice(1).remove()
 head.find('meta[name=viewport]').after('<link rel="preload" as="font" type="font/woff2" crossorigin href="/design/archivo.woff2"><link rel="preload" as="font" type="font/woff2" crossorigin href="/design/space.woff2">')
 if($('.demo').length){
  head.find('meta[name=viewport]').after('<link rel="preload" as="image" fetchpriority="high" href="/design/bz-events-hero.webp">')
  $('image[href="/design/bz-events-card.webp"]').attr('href','/design/bz-events-hero.webp')
 }
 $('.grid .viewport img').each((i,x)=>{
  const src=$(x).attr('src')
  if(src.endsWith('-1440.webp'))$(x).attr({width:1440,height:900,decoding:'async',sizes:'(max-width: 800px) 85vw, 42vw',srcset:src.replace('-1440','-704')+' 704w, '+src+' 1440w'})
 })
 $('#peter img').attr({loading:'lazy',decoding:'async'})
 $('#gdpr-form label').each((i,x)=>{
  const id=$(x).next('input,select,textarea').attr('id')
  if(id)$(x).attr('for',id)
 })
 $('#gdpr-submit').attr('style',(_,s)=>s.replace(/#ea2525/i,'#d51c20'))
 $('#gdpr-msg-error').attr('role','alert')
 $('#gdpr-msg-sent').attr('role','status')
}
