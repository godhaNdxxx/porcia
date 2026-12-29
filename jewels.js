// Порция. Палитры и зимняя ёлочка.
window.initJewels=function({getSettings,view,save,openSheet,renderGems,treeGemColors,gemsTotal,gemPrefs,stone,jewelId,names,gemShape,habitStone,habitNames}){

const $=sel=>document.querySelector(sel)
let ready=false
function preferences(){
const prefs=getSettings().jewels||{}
const index=(k,max,def)=>Number.isInteger(prefs[k])&&prefs[k]>=0&&prefs[k]<=max?prefs[k]:def
return {tree:index('tree',5,4),tint:prefs.tint===-1?-1:index('tint',6,6),pal:index('pal',7,7),batch:index('batch',5,0),snow:prefs.snow!==false,paused:prefs.paused===true,cut:gemShape()}
}
const state=preferences()
function restore(){
 release()
 Object.assign(state,preferences())
 if(!ready)return
 updateThumbs()
 makeHearts()
 installJewels()
}
const trees=['Мятная','Ледяная','Бархатная','Царская','Звёздная','Пряничная'],pals=['Пастель','Лёд','Роза','Сирень','Мята','Мёд','На ёлке','Все цвета'],cuts=['heart','classic','mix'],shapeNames=['Сердечки','Круги','Микс']
const pics=[],jewels=[],hearts=[],thumbs=[],points=[
[[259,137],[196,227],[313,221],[260,273],[147,328],[360,328],[222,368],[299,378],[173,407]],
[[256,139],[196,225],[315,225],[256,281],[159,330],[353,330],[256,384],[169,403],[343,403]],
[[255,137],[195,226],[315,226],[255,275],[154,330],[357,330],[255,379],[173,404],[338,404]],
[[258,120],[212,197],[303,197],[258,263],[173,314],[343,314],[258,382],[171,398],[346,398]],
[[256,121],[207,198],[304,198],[256,261],[170,317],[342,317],[256,379],[168,394],[343,394]],
[[255,121],[205,197],[304,197],[255,262],[172,313],[339,313],[255,385],[165,390],[345,390]]]
const tintColors=[['72dbcd','f494c9','b88cf2','ffad86'],['0ad5fa','9cbce5','6282ff','acecff'],['de145c','fc7aaa','ff466f','c50c41'],['b679f1','869bff','db9dfa','9167e9'],['36dba8','73e7ac','06bea2','06ab75'],['ffab42','ffda8b','ff8050','fd9141']]
const painted=new Map()
const tones=[
 ['f585aa','62d9ce','ffa987','bd91f4','cf9aff','859dfc','ffc85e','65d9ad'],
 ['82e2fa','59bdf5','98c7ff','809fff','b2ceff','708cf7','709fec','3752e7'],
 ['ff8aae','ff68ad','f98481','f26cbd','ff5098','ec4d94','ea3764','ce204c'],
 ['d893fa','aa95fe','cfadff','b879f8','bda5fa','9b77ff','ce77f5','8672f9'],
 ['82e8ae','5bec9e','8de7a9','49e1c4','7be0ca','26d3dd','14c280','00aa80'],
 ['ffcd75','ffc360','ffb647','ff9951','ffa886','ff8b38','ff9c4a','fa716c']
]
function gemSkin(row,shape,i){
 const mixed=row===7
 const n=mixed?mixIndex(i)[0]:row===6?[0,1,2,2,3,5][state.tree]:row
 if(!mixed&&row!==6&&(i===shape||shape!==0&&shape!==7))return jewels[n][shape]
 if(row===6&&shape===0)return hearts[i]
 let hex=mixed?mixHex(i):row===6?(state.tint<0?['73dfcb 7ae4dc 9ceade 78e5d3 91e8d4 7ddfca c994ed ffa294','06d8ff b3c1dc d1d7f0 1ed5fa 10cafa 10dff3 30eeff b3bfdf','ee125c d61252 ff1667 ec1554 eb0050 e80c46 ff1d68 d32555','cd0027 b60723 db0d26 ae042b eb0f2c c30d20 b60d2a d10228','6edbfb c072ff bc84ee 7ee3ec 6bcdff 65defa 8be2f4 b06ad9','e32a37 fbd698 f8c897 e32934 ffd3a9 f7cf9f ffe3b0 d5212c'][state.tree].split(' ')[i]:ornamentHex(state.tint,i)):tones[n][i]
 return tintGem(hex,shape,n)
}
function tintGem(hex,shape,n){
 let id=hex+'-'+shape+'-'+n
 if(painted.has(id))return painted.get(id)
 let c=canvas(160)
 c.drawImage(pics[1],[138,307,472,634,811,977,1140,1316][shape]-80,[110,287,462,625,794,960][n]-80,160,160,0,0,160,160)
 let img=unmatte(c.getImageData(0,0,160,160),true),a=img.data,rgb=hex.match(/../g).map(s=>parseInt(s,16))
 let low=255
 for(let j=0;j<a.length;j+=4)if(a[j+3]>245)low=Math.min(low,Math.min(a[j],a[j+1],a[j+2]))
 for(let j=0;j<a.length;j+=4){
  const high=Math.max(a[j],a[j+1],a[j+2]),min=Math.min(a[j],a[j+1],a[j+2])
  const s=Math.min(1,(high-min)/Math.max(1,high-low)),v=high/255
  for(let k=0;k<3;k++)a[j+k]=v*(255-(255-rgb[k])*Math.pow(s,.76))
 }
 c.putImageData(img,0,0);let out=c.canvas.toDataURL();painted.set(id,out);return out
}


// Cached banks, in the same 512 px frame as the tree. The lip sits over the base of each trunk.
function snowBank(n){
 const ground=canvas(512),front=canvas(512),y=[451,462,463,462,458,467][n]
 const paint=(ctx,path,fill,outline,width=1)=>{
  const p=new Path2D(path)
  ctx.fillStyle=fill;ctx.fill(p)
  if(outline){ctx.strokeStyle=outline;ctx.lineWidth=width;ctx.stroke(p)}
 }
 const grad=(ctx,a,b,colors)=>{
  let gradient=ctx.createLinearGradient(0,a,0,b)
  colors.forEach((v,i)=>gradient.addColorStop(i/(colors.length-1),v));return gradient
 }
 for(const c of [ground,front]){c.translate(256,y);c.scale([1,1.02,.98,1.03,1.07,1][n],.92)}
 const bank='M-176 12 Q-176 5 -155 2 Q-146 -10 -113 -9 Q-90 -20 -53 -15 Q-11 -24 39 -16 Q66 -22 100 -13 Q130 -15 148 -3 Q177 0 174 10 Q170 23 119 25 Q77 34 29 30 Q-25 37 -81 29 Q-133 30 -146 23 Q-174 22 -176 12Z'
 ground.shadowColor='#432a7550';ground.shadowBlur=8;ground.shadowOffsetY=5
 paint(ground,bank,grad(ground,-11,32,['#e7ebff','#ffffff','#dde6ff','#a8afe2']),'#bccaf1',1.5)
 ground.shadowColor='transparent'
 paint(ground,'M-156 3 Q-135 -3 -119 -1 Q-93 -15 -63 -10 Q-48 -9 -31 -12 Q-84 -1 -107 1 Q-129 1 -156 3Z','#ffffff')
 paint(ground,'M54 -11 Q93 -20 117 -8 Q132 -8 146 -3 Q114 -4 105 -1 Q85 -9 54 -11Z','#fff')
 const shade=ground.createRadialGradient(0,0,2,0,0,132)
 shade.addColorStop(0,'#64548fb5');shade.addColorStop(.52,'#8084c647');shade.addColorStop(1,'#93a0d600')
 ground.save();ground.scale(1,.17);ground.fillStyle=shade;ground.fillRect(-134,-134,268,268);ground.restore()
 paint(front,'M-99 11 Q-71 9 -55 3 Q-38 -5 -24 -2 Q-14 -7 -1 -4 Q11 -8 24 -4 Q41 -6 53 2 Q79 2 96 10 Q66 8 44 14 Q9 23 -34 17 Q-65 10 -99 11Z',grad(front,-5,18,['#ffffff','#f6faff','#f0f5ff','#e9f1ff88','#e1e9ff00']))
 paint(front,'M-107 16 Q-81 17 -71 13 Q-88 21 -107 16 M47 21 Q68 16 84 17 Q61 18 47 21','#fff')
 for(const [x,a,r] of [[-132,5,5],[-58,12,3],[122,8,4],[79,-4,3],[-108,-5,2],[36,9,2]]){
  front.save();front.translate(x,a);front.scale(r,r)
  paint(front,'M0 -1.4 Q.12 -.1 1 0 Q.13 .09 0 1.4 Q-.13 .1 -1 0 Q-.13 -.1 0 -1.4','#fff')
  front.restore()
 }
 return [ground.canvas,front.canvas]
}
const banks=[]
// Feather the original video into the bank above the old oval shadow.
// The base of each trunk disappears behind the white ridge.
function trunkMask(n){
 const mask=canvas(512), pixels=mask.createImageData(512,512)
 const skirt=[433,442,444,439,439,444][n],base=[451,462,463,462,458,467][n]
 const width=[29,31,27,29,28,33][n]
 function fade(t){t=Math.max(0,Math.min(1,t));return 1-t*t*(3-2*t)}
 pixels.data.fill(255,0,skirt*2048)
 for(let y=skirt;y<base+4;y++){
  const foliage=fade((y-skirt)/7)
  const buried=fade((y-base+3)/6)
  for(let x=0;x<512;x++){
   const trunk=fade((Math.abs(x-256)-width+1)/7)
   pixels.data[(y*512+x)*4+3]=255*Math.max(foliage,trunk*buried)
  }
 }
 mask.putImageData(pixels,0,0)
 return mask.canvas
}
const masks=[],layer=canvas(512)
function groundTree(ctx,n,tree,size){
 ctx.clearRect(0,0,size,size)
 if(!state.snow){ctx.drawImage(tree,0,0,size,size);return}
 masks[n]??=trunkMask(n)
 banks[n]??=snowBank(n)
 layer.globalCompositeOperation='copy'
 layer.drawImage(tree,0,0)
 layer.globalCompositeOperation='destination-in'
 layer.drawImage(masks[n],0,0)
 ctx.drawImage(banks[n][0],0,0,size,size)
 ctx.drawImage(layer.canvas,0,0,size,size)
 ctx.drawImage(banks[n][1],0,0,size,size)
}

function mixIndex(i){
 // A full cycle includes each of the 6 x 8 source colours. Adjacent stones vary in hue.
 const family=[0,4,5,3,2,1][(i+state.batch)%6]
 const col=family===2?(i+3)%8:i%8
 return [family,col]
}
function mixHex(i){const [row,col]=mixIndex(i);return tones[row][col]}
function ornamentHex(t,i){return t===6?['ff82b1','44dcc7','ffbc52','bc81fa','ff5573','419afa','ffda63','15cc91','ff995c'][i]:tintColors[t][[0,1,1,0,2,2,0,3,3][i]]}
const tintNames=['Оригинал',...pals.slice(0,6),'Все цвета']
function tonePreview(n,i){
 if(i===0)return '<svg class="orig-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="#f3bd63" stroke="#ffe2a8" stroke-linejoin="round" stroke-width="1.6" d="M12 2 15 8.5 22 9.5 17 14.5 18.3 21.5 12 18 5.7 21.5 7 14.5 2 9.5 9 8.5Z"/></svg>'
 return i===7?'<span class="rainbow"></span>':photo(jewels[i-1][0])
}



function canvas(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
// A decoded MP4 and the PNG fallback can have different RGB backgrounds.
// Both top corners are empty in all six 512px trees, even during sparkles.
function treeMatte(a){
 const samples=[[],[],[]]
 for(let row=8;row<144;row+=12){
  for(let col=8;col<72;col+=8){
   for(const x of [col,511-col]){
    const i=(row*512+x)*4
    for(let c=0;c<3;c++)samples[c].push(a[i+c])
   }
  }
 }
 return samples.map(channel=>channel.sort((a,b)=>a-b)[channel.length>>1])
}
function unmatte(im,gem=false){
 let a=im.data
 const [br,bg,bb]=gem?[46,29,59]:treeMatte(a)
 for(let i=0;i<a.length;i+=4){
  let x=a[i]-br,y=a[i+1]-bg,z=a[i+2]-bb,k=Math.max(Math.abs(x),Math.abs(y),Math.abs(z))
  if(k<=(gem?18:10)){a[i+3]=0;continue}
  let t=Math.min(1,(k-(gem?18:10))/(gem?60:39))
  if(!gem){
   const line=i>>11
   if(line>483)t*=Math.max(0,(495-line)/12)
   const alpha=Math.max(x/(255-br),y/(255-bg),z/(255-bb),-x/br,-y/bg,-z/bb)
   const lum=Math.max(0, Math.min(1,(k-8)/165))
   const protect=Math.max(0,Math.min(1,(line-72)/44))*Math.max(0,Math.min(1,(line*.47-Math.abs(((i>>2)&511)-256))/28))
   t=Math.min(t,Math.max(lum,alpha*(.8+protect*.24),protect*Math.min(1,(k-8)/70)))
  }else if(k<95)t=Math.min(t,Math.max(0,(k-18)/104))
  if(t>0&&t<1){a[i]=br+x/t;a[i+1]=bg+y/t;a[i+2]=bb+z/t}
  if(!gem){
   // Fade only the outer margin, after colour recovery so it cannot brighten.
   const col=(i>>2)&511,row=i>>11
   const rim=Math.min(1,col/16,(511-col)/16,row/(k>150?3:24))
   t*=rim*rim*(3-2*rim)*Math.min(1,(k-10)/10)
  }
  a[i+3]*=t
 }
 return im
}
function sprite(i){
 let g=canvas(512),x=[34,512,992][i%3],y=i<3?0:512
 g.drawImage(pics[0],x,y,512,512,0,0,512,512)
 return g
}
function key(g){g.putImageData(unmatte(g.getImageData(0,0,512,512)),0,0);return g.canvas}
async function loadAssets(){
 for(let row=0;row<6;row++){
  let set=[]
  for(let col=0;col<8;col++){
   let c=canvas(160)
   c.drawImage(pics[1],[138,307,472,634,811,977,1140,1316][col]-80,[110,287,462,625,794,960][row]-80,160,160,0,0,160,160)
   c.putImageData(unmatte(c.getImageData(0,0,160,160),true),0,0)
   set.push(c.canvas.toDataURL())
  }
  jewels.push(set)
  let g=sprite(row),s=canvas(152)
  groundTree(s,row,key(g),152)
  thumbs.push(s.canvas.toDataURL())
  // Give taps and the entrance animation a chance to paint between sprite rows.
  await new Promise(resolve=>setTimeout(resolve,0))
 }
}
function heartPath(c,x,y,w,h){
 c.beginPath();c.moveTo(x,y+h);c.bezierCurveTo(x-w*.32,y+h*.68,x-w,y+h*.16,x-w,y-h*.39)
 c.bezierCurveTo(x-w,y-h*1.03,x-w*.4,y-h*1.26,x,y-h*.62)
 c.bezierCurveTo(x+w*.4,y-h*1.26,x+w,y-h*1.03,x+w,y-h*.39)
 c.bezierCurveTo(x+w,y+h*.16,x+w*.32,y+h*.68,x,y+h);c.closePath()
}
function styleTree(g,n,t){
 if(t<0)return
 let wide=[28,28,26,23,26,26][n]
 points[n].forEach(([x,y],i)=>{
  let w=wide+[.35,1.3,1,.1,1.6,.6][n],h=w*.94
  let col=ornamentHex(t,i).match(/../g).map(s=>parseInt(s,16))
  let src=g.getImageData(x-32,y-32,64,64),a=src.data,raw=tile
  for(let j=0;j<a.length;j+=4){
   let high=Math.max(a[j],a[j+1],a[j+2]),low=Math.min(a[j],a[j+1],a[j+2])
   let v=Math.min(1,(high*.53+low*.47)/[305,270,258,230,285,264][n])
   for(let b=0;b<3;b++){let q=col[b];a[j+b]=v<.55?q*(.19+v*1.47):q+(255-q)*(v-.55)/.45}
  }
  raw.putImageData(src,0,0);g.save();heartPath(g,x,y,w,h);g.clip();g.drawImage(raw.canvas,x-32,y-32);g.restore()
 })
}
function makeHearts(){
 let n=state.tree,g=sprite(n);styleTree(g,n,state.tint)
 hearts.length=0
 for(let i=0;i<9;i++){
  let c=canvas(96),[x,y]=points[n][i],w=[27,27,25,22,25,25][n];heartPath(c,48,48,40,36);c.clip();c.drawImage(g.canvas,x-w,y-w,2*w,2*w,8,8,80,80);hearts.push(c.canvas.toDataURL())
 }
}
// Load only the selected movie. Blob URLs allow offline seeking on iOS.
let movie=null, movieUrl='', selected=-1, visible=false, frame=0, beat=0, loading=0
const g=canvas(512),tile=canvas(64)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
function animates(){return !motion.matches&&!state.paused}
function stop(){
 cancelAnimationFrame(frame);frame=0
 if(movie)movie.pause()
}
function release(){
 stop();loading++
 if(movie){movie.removeAttribute('src');movie.load();movie=null}
 if(movieUrl)URL.revokeObjectURL(movieUrl)
 movieUrl='';selected=-1
}
function paint(){
 if(!current?.isConnected||!current.offsetWidth||!ready)return
 const n=state.tree
 g.clearRect(0,0,512,512)
 if(selected===n&&movie?.readyState>=2)g.drawImage(movie,0,0,512,512)
 else g.drawImage(sprite(n).canvas,0,0)
 styleTree(g,n,state.tint);key(g)
 groundTree(current.getContext('2d'),n,g.canvas,512)
}
function tick(t){
 frame=0
 if(!visible||!animates()||document.hidden||!movie||movie.paused)return
 if(t-beat>=40){beat=t;paint()}
 frame=requestAnimationFrame(tick)
}
async function playback(){
 if(document.hidden||!animates()||!visible){stop();return}
 if(selected!==state.tree){
  release()
  const token=loading
  selected=state.tree
  try{
   const response=await fetch('tree-'+(selected+1)+'.mp4')
   if(!response.ok)throw Error('tree')
   const data=await response.blob()
   if(token!==loading)return
   movieUrl=URL.createObjectURL(data)
   const v=movie=document.createElement('video')
   v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true
   v.onloadeddata=()=>{if(v===movie)paint()}
   v.onplaying=()=>{if(v===movie&&!frame)frame=requestAnimationFrame(tick)}
   v.src=movieUrl
  }catch{if(token===loading)release();return}
 }
 if(movie&&visible&&!document.hidden&&animates()){
  try{await movie.play();if(!frame)frame=requestAnimationFrame(tick)}catch{paint()}
 }
}
const watch=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.target===current){visible=e.isIntersecting;playback()}
})
let current=null
function observe(){
 const next=$('#backdrop:not(.closing) .pine-sheet canvas')||$('#actGems canvas.pine')
 if(next!==current){
  watch.disconnect();current=next;visible=false
  if(next)watch.observe(next)
  else release()
 }
 paint()
}
motion.addEventListener?.('change',()=>{
 document.querySelectorAll('.pine-switches [data-prop=paused]').forEach(b=>b.hidden=motion.matches)
 playback()
})
document.addEventListener('visibilitychange',playback)
window.addEventListener('pagehide',release)
window.addEventListener('pageshow',playback)
function updateThumbs(){
  for(let n=0;n<6;n++){const c=canvas(152);groundTree(c,n,key(sprite(n)),152);thumbs[n]=c.canvas.toDataURL()}
}
function select(k,i){
 if(k==='batch')state.batch=(state.batch+1)%6
 else if(k==='snow'||k==='paused')state[k]=!state[k]
 else if(k==='cut')state.cut=cuts[i]
 else if(k==='tint')state.tint=i-1
 else if(k==='pal'||k==='tree')state[k]=i
 else return
 if(k==='snow'){
  updateThumbs()
 }
 if(k==='tree'||k==='tint')makeHearts()
 const {tree,tint,pal,batch,snow,paused}=state
 const settings=getSettings()
 settings.jewels={tree,tint,pal,batch,snow,paused}
 settings.gemShape=state.cut
 save()
 if(k==='cut'||k==='pal'||k==='batch'||((k==='tree'||k==='tint')&&state.pal===6))installJewels()
 const wrap=$('.pine-sheet')
 if(wrap){
  wrap.querySelector('h2').textContent=trees[state.tree]
  $('#sheet').setAttribute('aria-label',trees[state.tree])
  $('#actGems .new-pine')?.setAttribute('aria-label',pineLabel())
  wrap.querySelector('.tone-name').textContent=tintNames[state.tint+1]
  refreshControls(wrap)
  paint()
 }else if(view()==='more'){
  gemPrefs()
  if(k==='snow'||k==='paused')refreshControls($('.jewel-colors'))
  else updateJewelSettings()
 }else if(view()==='act')renderGems()
 playback()
}
function photo(src){return '<img alt="" src="'+src+'">'}
function buttons(key,labels,html){return labels.map((n,i)=>'<button data-prop="'+key+'" data-v="'+i+'" title="'+n+'" aria-label="'+n+'">'+html(n,i)+'</button>').join('')}
function switches(){
 const button=(k,label,on)=>'<button type="button" data-prop="'+k+'" aria-pressed="'+on+'">'+label+'</button>'
 return '<div class="pine-switches">'+button('snow','Снег',state.snow)+button('paused','Анимация',!state.paused)+'</div>'
}


// Habit rewards keep their own colour independently of the rotating palette.
function habitSymbol(color,index){
 const shape=state.cut==='heart'?0:state.cut==='classic'?7:index%8
 const id='habit-jewel-'+shape+'-'+index
 if(!document.getElementById(id)){
   const ns='http://www.w3.org/2000/svg'
   let pool=document.getElementById('habitJewelPool')
   if(!pool){
     pool=document.createElementNS(ns,'svg')
     pool.id='habitJewelPool'
     pool.style='position:absolute;width:0;height:0;pointer-events:none'
     document.body.append(pool)
   }
   const symbol=document.createElementNS(ns,'symbol')
   symbol.id=id
   symbol.setAttribute('viewBox','0 0 24 24')
   const image=document.createElementNS(ns,'image')
   image.setAttribute('href',tintGem(color.slice(1),shape,0))
   image.setAttribute('width',24)
   image.setAttribute('height',24)
   symbol.append(image)
   pool.append(symbol)
 }
 return id
}
function paletteStone(i){
  const n=Math.max(i,0)%8
  return 'shine-'+(state.cut==='heart'?0:state.cut==='classic'?7:n)+'-'+n
}
function gemArt(row,shape,i){
 return gemSkin(row,shape,i)
}
function installJewels(){

 let pool=document.getElementById('jewelPool')
 if(!pool){pool=document.createElementNS('http://www.w3.org/2000/svg','svg');pool.id='jewelPool';pool.style='position:absolute;width:0;height:0;pointer-events:none';document.body.append(pool)}
 let content=''
 for(let i=0;i<8;i++){
   for(let shape of new Set([0,7,i])){
    let src=gemArt(state.pal,shape,i)
    content+='<symbol id="shine-'+shape+'-'+i+'" viewBox="0 0 24 24"><image href="'+src+'" width="24" height="24"/></symbol>'
   }
 }
 pool.innerHTML=content
}
function pineLabel(){return 'Настроить ёлочку «'+trees[state.tree]+'» и рассмотреть стразики'}
function mountPine(card,colors){
 const b=document.createElement('button')
 b.type='button';b.className='tree-button new-pine';b.setAttribute('aria-label',pineLabel())
 b.innerHTML='<canvas class="pine" width="512" height="512"></canvas>'
 b.onclick=()=>pineSheet(colors)
 card.append(b);requestAnimationFrame(observe)
}
function pineSheet(colors){
 const earned=colors.map((c,i)=>'<button type="button" data-examine="'+i+'" aria-label="Рассмотреть стразик '+(i+1)+'">'+stone(c?.habit!==undefined?habitStone(c.habit):c==='-present'?'gem-present':jewelId(c,i),'collected')+'</button>').join('')
 openSheet('<div class="pine-sheet"><div class="pine-title" aria-live="polite"><button aria-label="Предыдущая ёлка" data-step="-1">‹</button><h2>'+trees[state.tree]+'</h2><button aria-label="Следующая ёлка" data-step="1">›</button></div><canvas class="pine" width="512" height="512"></canvas><div class="mini-trees">'+buttons('tree',trees,(n,i)=>photo(thumbs[i]))+'</div><div class="stone-head">Сердечки на ёлке<span class="tone-name">'+(tintNames[state.tint+1])+'</span></div>'+toneStrip()+switches()+'<div class="stone-head"><span class="detail" aria-live="polite">Из шкатулки</span><span>Всего '+gemsTotal()+'</span></div><div class="pouch">'+(earned||'<span class="small muted">Первый стразик можно получить за тренировку.</span>')+'</div><button class="btn block" data-act="sheet-close">Готово</button></div>',()=>{
   // The closing sheet stays in the DOM during its exit transition.
   // Return the observer to the small tree rather than its detached canvas.
   requestAnimationFrame(observe)
 })
 let wrap=$('.pine-sheet')
 controlsOn(wrap)
 wrap.querySelectorAll('[data-examine]').forEach((el,i)=>el.onclick=()=>{
  wrap.querySelectorAll('[data-examine]').forEach(b=>b.setAttribute('aria-pressed',el===b))
  wrap.querySelector('.detail').textContent=colors[i]?.habit!==undefined?'Цвет привычки — '+habitNames[colors[i].habit]:window.PorciaJewel.label(colors[i],i)
 })
 wrap.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>select('tree',(state.tree+6+Number(b.dataset.step))%6))
 requestAnimationFrame(observe)
}
function toneStrip(){return '<div class="tones">'+buttons('tint',tintNames,tonePreview)+'</div>'}
function refreshControls(wrap){
 wrap.querySelectorAll('[data-prop]').forEach(b=>{
   const k=b.dataset.prop,i=Number(b.dataset.v)
   const on=k==='snow'?state.snow:k==='paused'?!state.paused:(k==='tint'?i-1:i)===state[k]
   b.setAttribute('aria-pressed',String(on))
   if(k==='paused')b.hidden=motion.matches
   if(k==='tree'&&b.firstElementChild.getAttribute('src')!==thumbs[i])b.firstElementChild.src=thumbs[i]
 })
}
function controlsOn(wrap){
 refreshControls(wrap)
 wrap.querySelectorAll('[data-prop]').forEach(b=>{
   b.onclick=()=>select(b.dataset.prop,Number(b.dataset.v))
 })
}
function updateJewelSettings(){
 let card=$('#setGems')
 if(!card||!ready)return
 let host=card.querySelector('.jewel-colors')
 if(!host){
   host=document.createElement('div');host.className='jewel-colors';card.append(host)

   {
     card.querySelector('.small').textContent='Выбери форму и палитру. Нажми на камень, чтобы рассмотреть его.'
     card.querySelectorAll('[data-cut]').forEach(b=>b.onclick=()=>select('cut',cuts.indexOf(b.dataset.cut)))
     card.querySelector('.samples').hidden=true
   }
 }
 const focus=host.contains(document.activeElement)?document.activeElement:null
 const same=focus?.classList.contains('shuffle')?'.shuffle':focus?.dataset.prop?'[data-prop="'+focus.dataset.prop+'"][data-v="'+focus.dataset.v+'"]':null
 const list=[7,0,1,2,3,4,5,6].map(i=>'<button data-prop="pal" data-v="'+i+'"><span>'+pals[i]+'</span><span>'+Array.from({length:8},(_,j)=>photo(gemArt(i,state.cut==='heart'?0:state.cut==='classic'?7:j,j))).join('')+'</span></button>').join('')
 const sample=Array.from({length:8},(_,i)=>'<button data-sample="'+i+'" aria-label="Рассмотреть камень '+(i+1)+'">'+stone(paletteStone(i))+'</button>').join('')
 host.innerHTML=('<div class="enlarge" aria-live="polite"></div><div class="pick-gem">'+sample+'</div><div class="stone-head">Палитра шкатулки'+(state.pal===7?'<button type="button" class="shuffle">Другие оттенки</button>':'')+'</div><div class="sets">'+list+'</div>' )+('<div class="stone-head">Ёлочка<span>'+trees[state.tree]+'</span></div><div class="mini-trees">'+buttons('tree',trees,(n,i)=>photo(thumbs[i]))+'</div><div class="stone-head">Сердечки на ёлке<span>'+tintNames[state.tint+1]+'</span></div>'+toneStrip()+switches())
 controlsOn(host)
 if(same)host.querySelector(same)?.focus({preventScroll:true})
 const shuffle=host.querySelector('.shuffle')
 if(shuffle)shuffle.onclick=()=>select('batch',0)
 {
  const previewStone=i=>{
   host.dataset.chosen=i
   host.querySelectorAll('[data-sample]').forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
   host.querySelector('.enlarge').innerHTML=stone(paletteStone(i))+'<div><b>'+names[state.cut==='heart'?0:state.cut==='classic'?7:i]+'</b><br><span class="muted small">'+pals[state.pal]+'</span></div>'
  }
  host.querySelectorAll('[data-sample]').forEach((b,i)=>b.onclick=()=>previewStone(i));previewStone(Number(host.dataset.chosen||0))
 }
}

async function prepare(){
 try{
  const images=await Promise.all(['winter-trees.png','crystals.png'].map(async url=>{
   const img=new Image();img.src=url;await img.decode();return img
  }))
  pics.push(...images)
  await loadAssets()
  Object.assign(state,preferences())
  makeHearts();installJewels()
 }catch(err){console.warn('Не загрузились зимние украшения',err);return}
 ready=true
 if(view()==='act')renderGems()
 if(view()==='more')updateJewelSettings()
}
prepare()
return {habitStone:habitSymbol,restore,get ready(){return ready},mountPine,updateJewelSettings,paletteStone}
}

