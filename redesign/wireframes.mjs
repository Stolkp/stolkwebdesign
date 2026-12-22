// Layout studies traced against the 1440 × 900 captures on a 320 × 200 grid.
// The SVG and screenshot share the same viewport and aspect ratio.
const ink='#313537', grey='#969b9d', paper='#f9f8f5', tint='#e3e5e4'
const rect=(x,y,w,h,fill=ink,r=0,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".8"/>'
const line=(d,stroke=grey)=>'<path d="'+d+'" stroke="'+stroke+'" fill="none" stroke-width=".7"/>'
const circle=(x,y,r,fill=tint)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+grey+'" stroke-width=".7"/>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const bars=(x,y,widths,h=2,gap=5,color=grey)=>widths.map((w,i)=>rect(x,y+i*gap,w,h,color,.6)).join('')
const image=(x,y,w,h)=>rect(x,y,w,h,tint)+line('M'+x+' '+y+'l'+w+' '+h+'m0 -'+h+'l-'+w+' '+h,'#bbc1c2')
const button=(x,y,w,r=1,solid=false)=>rect(x,y,w,11,solid?ink:paper,r,ink)+rect(x+w*.2,y+4.5,w*.6,2,solid?paper:ink,1)
const nav=(x,y,n,step)=>repeat(n,i=>rect(x+i*step,y,step*.68,2.4,ink,1))
const logo=(x,y,w)=>rect(x,y,w,7,ink,1)+rect(x,y+9,w*.68,1.4,grey)
const header=h=>rect(0,0,320,h,paper)+line('M0 '+h+'H320')
const layouts={
 'bz-events':()=>image(0,0,320,200)+header(32)+logo(25,10,44)+nav(119,16,5,21)+button(258,11,41,0,true)+
  rect(70,50,175,102,paper)+bars(75,55,[91,126],10,15,ink)+bars(75,87,[157,115,151,154,123,88],2,5)+button(75,136,42,0,true)+bars(126,141,[24])+
  repeat(4,i=>rect(75+i*37,168,16,7,ink)+rect(75+i*37,180,28,2,grey)),
 'sauberhaus':()=>header(14)+logo(4,2,39)+button(151,2,18,6,true)+button(291,2,26,6,true)+
  nav(102,60,3,43)+rect(58,88,204,32,'none',0,ink)+repeat(10,i=>rect(63+i*19.7,94,15,20,i<6?grey:ink,1))+
  circle(160,207,85)+circle(268,140,14)+rect(137,178,46,3,ink),
 maestr:()=>image(0,34,320,166)+header(34)+circle(29,17,13)+rect(19,16,20,2,ink)+nav(74,16,8,29)+
  rect(9,65,152,60,paper)+bars(15,72,[120,88],8,13,ink)+button(15,108,39)+button(58,108,44,0,true)+button(106,108,45)+
  rect(156,171,7,12,paper,4,ink)+rect(275,172,14,14,paper,0,grey)+rect(295,172,14,14,paper,0,grey),
 'studio-leef-interieur':()=>image(0,25,320,148)+header(25)+logo(16,6,37)+nav(114,11,4,22)+button(257,7,46,6,true)+
  rect(86,54,148,83,paper,3)+bars(99,61,[122,122],10,15,ink)+bars(95,96,[130,130],2.5,6)+button(132,118,56,6,true),
 bestsupport08:()=>image(0,22,320,170)+header(22)+logo(46,6,56)+button(181,5,21,2,true)+nav(209,10,3,25)+
  circle(166,65,28,'#c8cdcf')+line('M114 190L126 109Q167 76 202 108L226 190')+
  rect(20,54,133,106,paper)+bars(25,62,[115,122,50],10,13,ink)+bars(25,106,[120,113,120,87],2,6)+button(25,144,82,2,true),
 expensematch:()=>header(18)+logo(39,3,36)+nav(215,8,2,21)+button(263,3,22,2,true)+
  rect(39,34,48,3,grey)+bars(38,53,[45,135,125],14,20,ink)+bars(38,121,[120,102,77])+button(38,148,61,2,true)+
  rect(180,59,96,63,tint,3)+rect(188,66,95,60,paper,3,grey)+bars(195,74,[26],3)+repeat(4,i=>bars(195+i%2*42,87+Math.floor(i/2)*17,[26,18],3,6,i%2?grey:ink)),
 'nm-we-create':()=>image(0,0,320,200)+header(31)+circle(21,15,12)+bars(305,11,[9,9,9],1,3,ink)+
  rect(8,70,146,78,paper)+bars(14,77,[132,55],15,21,ink)+button(14,131,53,0,true)+repeat(3,i=>circle(279+i*12,143,4,ink)),
 carlogic:()=>header(36)+logo(18,16,54)+nav(108,20,6,32)+image(0,36,320,164)+circle(238,151,67)+circle(238,151,40,paper)+
  rect(12,75,155,119,paper)+bars(18,82,[140,136,111],11,17,ink)+bars(18,145,[144,128,140,99],2,6)+rect(18,177,106,12,tint,1,grey)+rect(24,182,32,2,grey)
}
export function wireframe(key){
 const draw=Object.hasOwn(layouts,key)&&layouts[key]
 if(!draw)return ''
 return '<template class="sketch"><svg aria-hidden="true" viewBox="0 0 320 200">'+rect(0,0,320,200,paper)+draw()+'</svg></template>'
}
