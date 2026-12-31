(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const arts={
dish:'<ellipse cx="50" cy="56" rx="47" ry="36" fill="#d3acee"/><ellipse cx="50" cy="51" rx="47" ry="35" fill="#f9edff"/><ellipse cx="50" cy="51" rx="39" ry="28" fill="#ee9653"/><g stroke="#ffd983" stroke-width="3" fill="none">'+[0,5,10,15,20].map(y=>'<path d="M17 '+(41+y)+' q12 -14 25 0t23 0t18 0"/>').join('')+'</g><ellipse cx="37" cy="46" rx="17" ry="14" fill="#fff5d8"/><circle cx="36" cy="46" r="9" fill="#ffb338"/><path d="M61 53q-10-17 5-22l16 14-8 12z" fill="#934637"/><path d="M61 48l34-39M69 50l30-35" stroke="#ebb079" stroke-width="4" stroke-linecap="round"/><path d="M34 68l8-6m9 7l7-7m7 4l6-7M22 32l8-3" stroke="#6da663" stroke-width="5"/>',
pack:'<defs><linearGradient id="bb"><stop stop-color="#9e3d41"/><stop offset=".33" stop-color="#ff875b"/><stop offset=".87" stop-color="#da4857"/><stop offset="1" stop-color="#8d363e"/></linearGradient></defs><g transform="rotate(-9 50 50)"><path d="M18 5H82L79 22Q86 57 80 81L84 95H16L20 81Q14 54 21 22Z" fill="url(#bb)"/><path d="M20 10H80M20 90H80" stroke="#ffb586" stroke-width="3" stroke-dasharray="2 1"/><path d="M19 19H81V43H19Z" fill="#402139"/><text x="50" y="34" text-anchor="middle" fill="white" font-family="Arial" font-weight="900" font-size="11">ПРОДУКТ</text><text x="50" y="54" text-anchor="middle" fill="#fff2bc" font-size="9" font-weight="bold"></text><g stroke="#bc652e" fill="#ffce64" stroke-width="1.5"><path d="M30 69Q50 44 52 80Q30 84 30 69"/><path d="M43 72Q53 50 68 71Q57 90 43 72"/></g><path d="M48 72l10-9m-6 13 10-9m-5 11 8-7" stroke="#ee9a3a" stroke-width="2"/></g>',
code:'<rect x="5" y="21" width="90" height="60" rx="9" fill="#fff5ee"/>'+Array.from({length:24},(_,i)=>'<rect x="'+(14+i*3.1)+'" y="30" width="'+[1,2.4,1.3,1.9,1][i%5]+'" height="34" fill="#2d1b38"/>').join('')+'<text x="50" y="74" font-size="9" fill="#301c34" text-anchor="middle">200 0000 0000 08</text>',
label:'<rect x="14" y="8" width="72" height="85" fill="#fff0df" rx="6"/><path d="M23 22H77M23 29H77" stroke="#402441" stroke-width="4"/><path d="M23 43h54M23 55h54M23 67h54M23 79h54M60 37v45" stroke="#846280" stroke-width="2"/>'};
const art=k=>'<svg class="art" aria-hidden="true" viewBox="0 0 100 100">'+arts[k]+'</svg>';
const action=(a,t,cls='action')=>'<button class="'+cls+'" data-px="'+a+'">'+t+'</button>';

const bad=m=>{throw Error(m)};
const num=v=>String(Math.round(v*10)/10).replace('.',',');
const codeOf=s=>String(s||'').replace(/[\s-]/g,'');
function valid(code){
 return !/^0+$/.test(code)&&/^(?:\d{8}|\d{12,14})$/.test(code)&&[...code].reverse().reduce((sum,n,i)=>sum+Number(n)*(i%2?3:1),0)%10===0
}
const equal=(a,b)=>valid(a)&&valid(b)&&a.padStart(14,'0')===b.padStart(14,'0');
function library(file,key){
 if(window[key])return Promise.resolve(window[key]);
 return new Promise((ok,no)=>{
  const s=document.createElement('script');s.src='./'+file+'.js';
  s.onload=()=>ok(window[key]);s.onerror=()=>no(Error('Не загрузился модуль. Открой приложение при подключённом интернете.'));
  document.head.append(s)
 })
}
async function bitmap(file,downscale){
 const src='data:image/jpeg;base64,'+await downscale(file,1760,.94);
 const img=new Image();img.src=src;await img.decode();
 const c=document.createElement('canvas');
 c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);return c
}
async function barcode(c){
 const Z=await library('zxing','ZXing');
 for(const angle of [0,90,-12,12,45,-45]){
  const canvas=document.createElement('canvas'),rot=angle===90;
  canvas.width=rot?c.height:c.width;canvas.height=rot?c.width:c.height;
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(c,-c.width/2,-c.height/2);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data,gray=new Uint8ClampedArray(pixels.length/4);
  for(let j=0;j<gray.length;j++)gray[j]=(pixels[j*4]+2*pixels[j*4+1]+pixels[j*4+2])>>2;
  const hints=new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A]],[Z.DecodeHintType.TRY_HARDER,true]]);
  try{
   const source=new Z.RGBLuminanceSource(gray,canvas.width,canvas.height);
   const reader=new Z.MultiFormatReader();
   const text=reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(source)),hints).getText();
   if(valid(text)&&text.length!==8)return text
  }catch{}
  if(angle===0||angle===90){
   // Sample rows with dense, high-contrast stripes, including very small barcodes.
   const w=canvas.width,h=canvas.height,rows=[];
   for(let y=6;y<h-6;y+=3){
    let edges=[],last=-30;
    for(let x=1;x<w;x++){
     const i=y*w+x;
     if(Math.abs(gray[i]-gray[i-1])<62||Math.abs(gray[i]-gray[i-5*w])>42||Math.abs(gray[i]-gray[i+5*w])>42)continue;
     if(x-last>13)edges=[];
     last=x;edges.push(x);
     if(edges.length>=28)rows.push([edges.length,y,edges[0],x]);
    }
   }
   const sampled=[],votes=new Map();
   for(const [,y,x0,x1] of rows.sort((a,b)=>b[0]-a[0])){
    if(sampled.some(v=>Math.abs(v-y)<5))continue;
    sampled.push(y);if(sampled.length>9)break;
    const strip=document.createElement('canvas'),width=Math.min(w,x1-x0+90),zoom=width<500?4:1;
    strip.width=width*zoom;strip.height=14*zoom;
    strip.getContext('2d').drawImage(canvas,Math.max(0,x0-45),y-7,width,14,0,0,strip.width,strip.height);
    const data=strip.getContext('2d').getImageData(0,0,strip.width,strip.height).data;
    const bits=new Uint8ClampedArray(data.length/4);
    for(let j=0;j<bits.length;j++)bits[j]=(data[4*j]+2*data[4*j+1]+data[4*j+2])>>2;
    try{
     const src=new Z.RGBLuminanceSource(bits,strip.width,strip.height);
     const r=new Z.MultiFormatReader().decode(new Z.BinaryBitmap(new Z.HybridBinarizer(src)),hints).getText();
     if(valid(r)){if(votes.has(r))return r;votes.set(r,true)}
    }catch{}
   }
  }
  await new Promise(r=>setTimeout(r,5))
 }
 return ''
}
async function ocr(c,signal,pack,english=false){
 const T=await library('tess','Tesseract');
 const base=new URL('./',document.baseURI).href;
 const options={workerPath:base+'worker.js',corePath:base+'ocr-core.js',langPath:base,workerBlobURL:false,cacheMethod:'none'};
 let worker,timer,stop;
 const cancel=new Promise((_,reject)=>{
  stop=()=>reject(Error('Не получилось прочитать текст. Попробуй снять крупнее или введи данные вручную.'));
  timer=setTimeout(stop,48000);
  signal.addEventListener('abort',stop,{once:true});
  options.errorHandler=stop;
 });
 try{
  if(signal.aborted)return '';
  const job=T.createWorker(english?'eng':pack?'eng+rus':'rus+eng',1,options).then(async w=>{
   if(signal.aborted||!timer){await w.terminate();return ''}
   worker=w;
   await w.setParameters({tessedit_pageseg_mode:pack?'11':'6'});
   return (await w.recognize(c)).data.text
  });
  return await Promise.race([job,cancel])
 }finally{
  signal.removeEventListener('abort',stop);clearTimeout(timer);timer=0;
  worker?.terminate()
 }
}
const number=s=>s==null||String(s).trim()===''?null:Number(String(s).replace(',','.'));
function fromLabel(raw){
 const s=raw.toLowerCase().replace(/(^|\s)[оo](?=\s*(?:г|g)(?:\s|$))/gm,(_,space)=>space+'0').replace(/(\d)\s*([,.])\s*(\d)/g,'$1$2$3').replace(/ккалории/g,'ккал');
 const grab=rx=>number(s.match(rx)?.[1]);
 const portion=grab(/(?:масс[аы](?:\s+нетто)?|нетто|net weight|вес)\D{0,10}(\d+(?:[.,]\d+)?)\s*(?:г|g)/);
 const base=grab(/(?:на|в|per)\s*(\d+)\s*(?:г|g|ml|мл)/);
 const unsafe=(base!=null&&base!==100)||/на порци|per serving|100\s*(?:ml|мл)/.test(s);
 const obj={portion};
 if(!unsafe){
  obj.kcal=grab(/(\d+(?:[.,]\d+)?)\s*(?:ккал|kcal)/)??grab(/(?:ккал|kcal|calories)[^\d\n]{0,8}(\d+(?:[.,]\d+)?)/);
  obj.p=grab(/(?:бел(?:ок|к[иа])|protein)[^\d\n<]{0,12}(\d+(?:[.,]\d+)?)/);
  obj.f=grab(/(?:жир[ыа]?|total fat|fat)[^\d\n<]{0,12}(\d+(?:[.,]\d+)?)/);
  obj.c=grab(/(?:углевод[ыа]?|carb(?:ohydrate)?s?)[^\d\n<]{0,12}(\d+(?:[.,]\d+)?)/);
  obj.fiber=grab(/(?:клетчатк[аи]|пищевые волокна|fib[er]{2})[^\d\n<]{0,10}(\d+(?:[.,]\d+)?)/)
 }
 obj.name=raw.split('\n').map(v=>v.trim()).find(v=>/[a-zа-яё]{3}/i.test(v)&&!/(пищевая|энергет|ценность|питател|нутри|ккал|состав|углевод|белки|жир|масс|нетто|порци|клетчатк|nutrition|protein|на 100)/i.test(v))||'';
 return {obj,warning:unsafe?'На снимке может быть другая порция или объём. Впиши значения именно на 100 г.':'Проверь все цифры по этикетке. Значения на 100 г.'}
}

const keys=['kcal','p','f','c','fiber'];
function off(x){
 const n=x.nutriments||{},brand=[].concat(x.brands||'').map(b=>String(b).replace(/^..:/,'')).join(' ');
 const title=String(x.product_name_ru||x.product_name||x.product_name_en||'').replace(/&quot;/g,'"').trim();
 if(!title)return {name:''};
 const name=(brand&&!brand.split(/, */).some(b=>String(title).toLowerCase().includes(b.toLowerCase()))?brand+' ':'')+title;
 const q=String(x.quantity||'').trim().match(/^(\d+(?:[.,]\d+)?)\s*(kg|кг|g|г)\.?\s*[e℮]?$/i);
 const portion=q?number(q[1])*(q[2].length===2?1000:1):null;
 const kcal=number(n['energy-kcal_100g'])??(n['energy-kj_100g']!=null?number(n['energy-kj_100g'])/4.184:null);
 const record={name:name.trim().slice(0,95),barcode:codeOf(x.code),portion:portion>=1&&portion<=10000?portion:null,kcal,p:number(n.proteins_100g),f:number(n.fat_100g),c:number(n.carbohydrates_100g),fiber:number(n.fiber_100g)};
 if(/(?:ml|мл|литр|\d\s*[лl]\b)/i.test(x.quantity||''))for(const k of keys)record[k]=null;
 for(const k of keys)if(!Number.isFinite(record[k])||record[k]<0||record[k]>(k==='kcal'?1000:100))record[k]=null;
 if(record.p+record.f+record.c>102)return {name:''};
 return record
}
const fields='code,product_name,product_name_ru,product_name_en,brands,quantity,nutriments';
const memo=new Map();
async function openFacts(value,isCode,signal){
 const url=isCode?'https://world.openfoodfacts.org/api/v2/product/'+value+'.json?fields='+fields:'https://search.openfoodfacts.org/search?langs=ru,en&page_size=24&fields='+fields+'&q='+encodeURIComponent(value.toLowerCase());
 if(signal.aborted)return [];
 if(memo.has(url))return memo.get(url);
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),16000);
 signal.addEventListener('abort',()=>ctl.abort(),{once:true});
 try{
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal});
  if(r.status===404&&isCode)return [];
  if(!r.ok)bad('База временно недоступна.');
  const data=await r.json();
  const rows=(isCode?(data.product?[data.product]:[]):data.hits||[]).map(off).filter(x=>x.name&&valid(x.barcode)&&(!isCode||equal(x.barcode,value)));
  if(rows.length)memo.set(url,rows);return rows
 }catch{bad('Не удалось связаться с Open Food Facts. Попробуй ещё раз или сними этикетку.')}
 finally{clearTimeout(t)}
}



function packVector(img){
 const s=document.createElement('canvas');s.width=s.height=128;
 const ctx=s.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,128,128);ctx.drawImage(img,0,0,128,128);
 const d=ctx.getImageData(0,0,128,128).data;
 let l=128,r=0,t=128,b=0;
 for(let i=0;i<d.length;i+=4){
  const x=(i/4)%128,y=i>>9;
  if(Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])<45)continue;
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 if(r-l<20||b-t<20)return null;
 const v=[];
 for(let y=0;y<10;y++)for(let x=0;x<10;x++){
  let red=0,green=0,blue=0,n=0,edge=0;
  for(let j=Math.floor(t+y*(b-t)/10);j<Math.floor(t+(y+1)*(b-t)/10);j++)
   for(let k=Math.floor(l+x*(r-l)/10);k<Math.floor(l+(x+1)*(r-l)/10);k++){
    const i=4*(128*j+k);red+=d[i];green+=d[i+1];blue+=d[i+2];edge+=Math.abs(d[i+1]-d[i+5]);n++
   }
  v.push(Math.round(red/n),Math.round(green/n),Math.round(blue/n),Math.min(255,Math.round(edge*2/n)))
 }
 return v
}
const known=[
 ['Kinder Country',23.5,561,8.6,33.8,54.9,'','Kinder','Один батончик по данным производителя. Уточни вес на обёртке.'],
 ['Индилайт, стейк грудки',525,110,22,2.5,0,'4670012885405','Этикетка и база'],
 ['Индилайт, стейк индейки «По-мексикански»',null,85,16,2.5,null,'','Этикетка','На этикетке 85 ккал, на сайте 95. Укажи вес и проверь углеводы.'],
 ['Lay’s «Краб»',null,520,6,32,53,'','Яндекс Лавка','Укажи вес своей пачки. Сверь состав с этикеткой.'],
 ['Простоквашино, творог 5%',200,117,15,5,3,'4600605029312','Простоквашино'],
 ['Exponenta Greek «Клубника-арбуз»',150,44,8,0,3,'','Яндекс Лавка'],
 ['Exponenta High-Pro «Вишня-пломбир»',160,62,12.5,0,3,'','Магнит'],
 ['Ростагрокомплекс, сырок в молочном шоколаде с варёной сгущёнкой',50,420,8.5,26,35,'','Матур Маркет']
].map(([name,portion,kcal,p,f,c,barcode,publisher,note],i)=>({name,portion,kcal,p,f,c,barcode,publisher,note,link:["https://www.kinder.com/ru/ru/kinder-chocolate-cereals","https://indilight.ru/catalog/steyk-iz-grudki-indeyki/","https://indilight.ru/catalog/steyk-indeyki-po-meksikanski/","https://lavka.yandex.kz/good/chipsy-lays-krab-140-gram","https://prostokvashino.ru/product/tvorog-5-200-g/","https://lavka.yandex.kz/good/jogurt-grecheskij-obezzhirennyj-exponenta-greek-klubnika-arbuz-s-vysokim-soderzhaniem-belka-150-gram","https://magnit.ru/product/1000570520-exponenta_produkt_k_m_high_pro_vish_plomb_obezzh160g_pl_st","https://matur-market.ru/catalog/molochnaya_produktsiya_yaytso/tvorog_tvorozhnye_izdeliya_syrki/syrok_tvorozhnyy_rostagrokompleks_50gr_s_varenoy_sgushchenkoy_v_molochnom_shokolade/"][i]}));
const samples=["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"].map(s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0)));
function visualMatch(img){
 const direct=visualScore(img);if(direct)return direct;
 const c=document.createElement('canvas');c.width=280;c.height=Math.max(1,Math.round(280*img.height/img.width));
 const ctx=c.getContext('2d');
 for(const deg of [-9,9,-18,18]){
  ctx.save();ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
  ctx.translate(c.width/2,c.height/2);ctx.rotate(deg*Math.PI/180);
  ctx.drawImage(img,-c.width*.43,-c.height*.43,c.width*.86,c.height*.86);ctx.restore();
  const x=visualScore(c);if(x)return x
 }
 return null
}
function visualScore(img){
 const v=packVector(img);if(!v)return null;
 const scores=samples.map((ref,i)=>({i,error:v.reduce((s,x,k)=>s+Math.abs(x-ref[k]),0)/v.length})).sort((a,b)=>a.error-b.error);
 const best=scores[0];
 if(best.error>18||best.error>scores[1].error*.59)return null;
 return known[best.i]
}
function oneEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,edits=0;
 while(i<a.length&&j<b.length){
  if(a[i]===b[j]){i++;j++;continue}
  if(++edits>1)return false;
  if(a.length>=b.length)i++;
  if(b.length>=a.length)j++
 }
 return edits+a.length-i+b.length-j<=1
}

let run;
window.foodScanner=H=>{
 let labelData=null,stamp='';
 let mode,code='',obj={},source,g,meal=H.ui.meal||'s',file,preview,query='',back,choices=[],session,raw='',warning='',fixedId='',saving=true;
 let aiButton=H.paid?'Фото и поиск OpenAI (платно)':'Оценить снимок через Cloudflare';
 const state=H.state, list=()=>state().custom||[], mine=c=>list().find(x=>equal(x.barcode,c));
 const cancel=()=>{session?.abort();session=null};
 function finish(){cancel();file=null;labelData=null;stamp='';if(preview)URL.revokeObjectURL(preview);preview=null}
 function show(title,body,prev=home){
  back=prev;
  H.openSheet('<div class="px"><div class="row">'+(prev?action('prev','‹','ico'):'')+'<h2>'+title+'</h2>'+action('exit','×','ico')+'</div>'+body+'</div>',finish);
  $('.px').onclick=e=>{const b=e.target.closest('[data-px]');if(b&&!b.disabled){e.preventDefault();run(b.dataset.px)}};
  $('.px [data-px=exit]').setAttribute('aria-label','Закрыть');$('.px [data-px=prev]')?.setAttribute('aria-label','Назад')
 }
 const credit='<small>Данные <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Food Facts</a> (<a target="_blank" rel="noreferrer" href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>). Сверь с упаковкой.</small>';

 const refs=[
  {barcode:'4640167418681',reference:true,name:'Индилайт, ветчина «Филе грудки индейки»',portion:120,kcal:100,p:16,f:2,c:4},
  {barcode:'4607046566734',name:'Ближние Горки, чевапчичи',portion:300,kcal:260,p:12,f:24,c:null,reference:true}
 ];
 const chips={name:'Bombbar Pro Chips «Четыре сыра»',portion:50,kcal:343,p:40,f:8.86,c:25.54,fiber:.79,link:'https://www.bombbar.ru/product/chipsi_bombbar_tselnozernovie_proteinovie_so_vkusom_chetire_sira_50_6.html'};

 const gorki={...refs[1],reference:false,kcal:180,p:14,f:13.5,link:'https://gorki-ferma.ru/catalog/syraya-myasnaya-produktsiya/kupaty-i-kolbaski/chevapchichi2/'};
 const desserts=[
  ['Малиновое суфле','chikalab_pechene_nachinkoy_sufle_malinoviy_desert_55gr',299,23,13,9.1],
  ['Сливочная ваниль','chikalab_pechene_nachinkoy_sufle_slivochnaya_vanil_55_g',321,25,16,5.6],
  ['Шоколадное суфле','chikalab_pechene_nachinkoy_sufle_shokoladniy_desert_55_g',321,25,16,5.6],
  ['Кофе с маршмеллоу','pechene_glazirovannoe_chikalab_so_vkusom_kofe_marshmellou_55_8',321,25,16,5.6]
 ].map(([flavour,slug,kcal,p,f,c])=>({name:'CHIKALAB Souffle Dessert «'+flavour+'»',portion:55,kcal,p,f,c,fiber:27,link:'https://www.bombbar.ru/product/'+slug+'.html'}));
 const products=(window.porciaFoods||[]).filter(row=>!known.some(x=>x.barcode===row[0])).map(([barcode,name,portion,kcal,p,f,c,fiber])=>({barcode,name,portion,kcal,p,f,c,fiber}));
 const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/киндер/g,'kinder').replace(/экспонента/g,'exponenta').replace(/лейс|lay.s/g,'lays').replace(/чикалаб/g,'chikalab').replace(/бомббар/g,'bombbar').replace(/теос/g,'teos').replace(/[^a-zа-я0-9]+/g,' ').trim();

 // Prefer a product line and flavour over generic packaging descriptions.
 const brands=['kinder','teos','chikalab','bombbar','lays','exponenta','ростагрокомплекс','индилайт','простоквашино','горки'];
 const wordsOf=q=>[...new Set(normalize(q).replace(/кантри/g,'country').replace(/грик/g,'greek')
  .replace(/четыре/g,'4').replace(/краба(?= |$)/g,'краб')
  .replace(/сгущен(?:ным|ное|кой|ка|ного)/g,'сгущен').replace(/chips/g,'чипсы').replace(/cheeses/g,'сыра')
  .split(' ').filter(t=>t.length>1||/^\d$/.test(t)))];
 const terms=['country','bueno','greek','high','стейк','ветчин','чипс','сырок','творог','краб','мексикан','грудк','клубник','арбуз','ванил','малин','черник','вишн','пломбир','сгущен','натурал','чевапчичи','суфле','тирамису','кокос','персик','манго','бекон','паприк','лук','гранд','лимон','карамел','груша','орех','банан','сметан'];
 const tags=w=>terms.filter(t=>w.some(a=>a.startsWith(t)));
 const brandOf=w=>brands.find(b=>w.includes(b));
 function rank(q,rows){
  const w=wordsOf(q),brand=brandOf(w),important=tags(w);
  const pct=normalizePercent(q);
  const ranked=[];
  for(const x of rows){
   const v=wordsOf(x.name),target=tags(v);
   if(!v.length||brand&&!v.includes(brand))continue;
   if(pct&&normalizePercent(x.name)&&pct!==normalizePercent(x.name))continue;
   if(important.some(t=>!target.includes(t)&&!(t==='чипс'&&brand==='lays')))continue;
   if(brand==='kinder'&&w.length>1&&!v.includes(w[w.indexOf(brand)+1])&&w[0]===brand)continue;
   if(brand==='bombbar'&&w.includes('4')!==v.includes('4'))continue;
   if(w.includes('сыра')&&!v.includes('сыра'))continue;
   if(!brand&&w.length>1&&!v.includes(w[0])&&/^[a-z]+$/.test(w[0]))continue;
   const hits=w.filter(t=>v.includes(t));
   if(!hits.length||hits.length===1&&w.length>1&&(!important.length||hits[0]===brand))continue;
   const score=hits.length*3+hits.length/v.length*6+(x.portion?3:0)+(x.link?4:0)+
    (x.id?5:0)+keys.slice(0,4).filter(k=>x[k]!=null).length*2+(pct&&pct===normalizePercent(x.name)?5:0);
   ranked.push({x,score})
  }
  ranked.sort((a,b)=>b.score-a.score);
  return ranked.filter(r=>r.score>=ranked[0].score-4).map(r=>r.x).filter((x,i,all)=>
   !all.slice(0,i).some(y=>(equal(x.barcode,y.barcode)&&x.publisher===y.publisher)||(!x.portion&&y.portion&&brand&&important.length>=2&&
    keys.slice(0,4).every(k=>x[k]===y[k])&&tags(wordsOf(x.name)).join()===tags(wordsOf(y.name)).join()))).slice(0,8)
 }
 function normalizePercent(q){return String(q).match(/(\d+(?:[.,]\d+)?)\s*%/)?.[1].replace(',','.')}
 const libraryRows=[...known,...desserts,chips,...refs,...products];
 function catalog(q,photo){
  if(brandOf(wordsOf(q))&&wordsOf(q).length>1)return rank(q,libraryRows);
  const tokens=normalize(q).split(' ').filter(t=>t.length>=3&&!/^(www|net|com|http|https|jpg)$/.test(t));
  if(!tokens.length)return [];
  const ranked=libraryRows.map(x=>{
   const name=normalize(x.name);
   const hits=tokens.filter(t=>name.includes(t)||(photo&&t.length>=5&&name.split(' ').some(w=>oneEdit(t,w))));
   if(!hits.length||(!photo&&hits.length!==tokens.length)||(photo&&hits.length<2&&(!hits.some(t=>t.length>=6)||tokens.length>3)))return null;
   return {x,score:hits.length*100+hits.reduce((sum,t)=>sum+t.length,0)+(x.portion?1:0)}
  }).filter(Boolean).sort((a,b)=>b.score-a.score).slice(0,12);
  return ranked.filter(r=>r.score>=ranked[0].score-75).map(r=>r.x)
 }
 async function lightLetters(canvas,signal){
  if(signal.aborted)return {text:'',pink:false};
  const layer=document.createElement('canvas');
  layer.width=Math.min(1000,canvas.width);layer.height=Math.round(layer.width*canvas.height/canvas.width);
  const ctx=layer.getContext('2d');ctx.drawImage(canvas,0,0,layer.width,layer.height);
  const frame=ctx.getImageData(0,0,layer.width,layer.height),d=frame.data;
  let pink=0;
  for(let i=0;i<d.length;i+=4){
   if(d[i]>165&&d[i]-d[i+1]>32&&d[i+2]-d[i+1]>9)pink++;
   d[i]=d[i+1]=d[i+2]=Math.min(d[i],d[i+1],d[i+2])>210?0:255;
  }
  ctx.putImageData(frame,0,0);
  return {text:await ocr(layer,signal,true,true),pink:pink*4/d.length>.08}
 }
 const refFor=c=>refs.find(x=>equal(c,x.barcode));
 function home(){
  finish();code=query=raw=fixedId=warning=source='';obj={};saving=true;mode='auto';capture()
 }
 const symbols={
  camera:'<path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><circle cx="12" cy="13" r="4"/>',
  photo:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/>',
  name:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  digits:'<path d="M3 5v14M6 5v14M10 5v14M12 5v14M16 5v14M21 5v14"/>',
  manual:'<path d="m4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>'
 };
 const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbols[k]+'</svg>';
 const inputs='<input hidden type="file" accept="image/*" capture="environment" id="pxCamera"><input hidden type="file" accept="image/*" id="scanFile">';
 const photos=()=>inputs+'<div class="pxPhotos">'+action('camera',icon('camera')+'Сделать фото')+action('pick',icon('photo')+'Из галереи','low')+'</div>';
 const alternatives=()=>'<div class="pxList">'+[['name','Найти по названию'],['digits','Ввести цифры штрихкода'],['manual','Ввести КБЖУ вручную']].map(([k,t])=>action(k,icon(k)+t,'pxRow')).join('')+'</div>';
 const thumb=()=>'<div class="stage"><img alt="Твой снимок" src="'+preview+'"></div>';
 function capture(msg=''){
  cancel();mode='auto';
  show('Фото еды',(preview?thumb():'<p class="hint">Сфотографируй блюдо, упаковку или штрихкод. Для точных КБЖУ сними таблицу на обороте.</p>')+
   '<small id="pxErr" role="status">'+esc(msg)+'</small>'+
   (preview?(modeBeforeError==='dish'?action('offline','Проверить на телефоне','low'):'')+action('dish',aiButton,'low')+action('home','Выбрать другое фото','sub'):photos())+
   alternatives()+'<details class="pxInfo"><summary>Как работает поиск</summary><small>Телефон читает фото сам. Для поиска в Open Food Facts и Perek.us передаётся только название или штрихкод. Снимок отправится через Cloudflare только по отдельному нажатию. Распознавание в OpenAI платное.</small></details>',null);
  if(!preview)bindPhotos()
 }
 function typed(digits){
  cancel();
  const title=digits?'Цифры под штрихкодом':'Название продукта';
  show(title,'<p class="hint">'+(digits?'Перепиши все цифры под полосками, включая первую и последнюю.':'Укажи бренд, название и вкус, как на упаковке.')+'</p>'+
   '<input class="wide" id="pxSearch" aria-label="'+title+'" enterkeyhint="search" '+(digits?'inputmode="numeric" maxlength="25" placeholder="Например, 4607104814494"':'maxlength="95" placeholder="Например, йогурт TEOS 2%"')+' value="'+esc(digits?code:query)+'"><small id="pxErr" role="alert"></small>'+action('search','Найти продукт')+'<small class="pxInfo">Если продукта нет на телефоне, поищу в интернете.</small>',()=>capture());
  const input=$('#pxSearch');input.dataset.kind=digits?'digits':'name';
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();run('search')}};
  input.focus()
 }
 let modeBeforeError='';
 function bindPhotos(){
  $('#pxCamera').onchange=$('#scanFile').onchange=e=>{
   modeBeforeError='';
   const next=e.target.files?.[0];if(!next)return;
   finish();file=next;preview=URL.createObjectURL(file);
   code=query=raw=fixedId=warning=source='';obj={};saving=true;
   if(H.ready&&!H.paid&&H.photoKey()){
    return task('Проверяю доступ…',async()=>{const enabled=await H.ready();return ()=>{
     H.paid=enabled;if(enabled)aiButton='Фото и поиск OpenAI (платно)';
     onSelected(next)
    }})
   }
   onSelected(next)
  }
 }
 function onSelected(next){
   if(H.paid&&H.photoKey())return task('Проверяю сохранённые продукты…',async signal=>{
    let hash='',saved;
    try{
     hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await next.arrayBuffer()))).join('.');
     const id=JSON.parse(localStorage.getItem('porcia.scan.history')||'{}')[hash];
     saved=list().find(x=>x.id===id)
    }catch{}
    if(!saved&&list().some(x=>valid(x.barcode))&&!signal.aborted){
     try{saved=mine(await barcode(await bitmap(next,H.downscale)))}catch{}
    }
    return ()=>{
     stamp=hash;
     if(saved){mode='pack';choices=[saved];return options(true,false,'Ты уже сохраняла этот продукт. Сверь упаковку и порцию.')}
     show('Проверить фото',thumb()+action('offline','Распознать бесплатно')+action('dish',aiButton,'low')+'<small class="pxInfo">Бесплатный поиск читает упаковку и штрихкод на телефоне. OpenAI получает фото через Cloudflare. Для упаковки дополнительно ищет данные в интернете по названию и штрихкоду.</small>'+action('home','Выбрать другое фото','sub'),()=>capture());
    }
   });
   auto()
 }
 function start(k){
  if(k==='label')return home();
  if(k!=='dish')return home();
  if(!file)return capture();if(!H.photoKey())return show('Оценка по фото','<p>Для оценки снимка введи код доступа в настройках.</p>'+action('settings','Открыть настройки'),()=>capture());
  labelData=null;code=fixedId=raw='';mode='dish';find()
 }
 function identify(text){
  const lines=text.split(/\n/).map(s=>s.trim()).filter(Boolean);
  const clean=lines.filter(l=>!/(?:\.ru|\.com|@|©|www|https)/i.test(l)&&/[a-zа-яё]{4,}/i.test(l)&&l.length<55);
  const t=clean.join(' ').toLowerCase();
  if(/teos|теос/.test(t)&&/йогурт/.test(t))return 'teos'+(/2\s*%/.test(text)&&/натур|нанир/i.test(text)?' натуральный':' йогурт');
  if(/bombb|бомббар/.test(t)&&/chips|чипсы/.test(t))return /4\s*(сыра|cheeses)|четыре сыра/i.test(text)?'bombbar чипсы 4 сыра':'bombbar чипсы';
  if(/горки/.test(t)&&/чевапчичи/.test(t))return 'горки чевапчичи';
  return clean.filter(l=>!/^[a-zа-яё]+[A-ZА-ЯЁ][a-zа-яё]+[A-ZА-ЯЁ]/.test(l)).slice(0,2).join(' ').replace(/[^а-яёa-z0-9 -]/gi,' ').trim().slice(0,65)
 }
 function auto(readTextOnly=false){
  const idFromPhoto=code;
  task('Смотрю снимок…',async signal=>{
   const c=await bitmap(file,H.downscale);
   if(signal.aborted)return;
   const id=readTextOnly?'':await barcode(c).catch(()=>'');
   if(id&&!(id.length===13&&/^2/.test(id)&&!mine(id)&&visualMatch(c)))return ()=>{code=id;search(true)};
   if(signal.aborted)return;
   const visual=visualMatch(c);
   if(visual&&visual!==known[0])return ()=>{
    mode='pack';code='';query=visual.name;choices=[visual];
    options(false,false,'Похожая упаковка. '+(visual.note||'Проверь вкус и вес перед записью.'),true)
   };
   // Try light text first on predominantly pink wrappers. Colour only ranks suggestions.
   const thumb=document.createElement('canvas');thumb.width=thumb.height=48;
   const ctx=thumb.getContext('2d');ctx.drawImage(c,0,0,48,48);
   const d=ctx.getImageData(0,0,48,48).data;
   let count=0;
   for(let i=0;i<d.length;i+=4)if(d[i]>165&&d[i]-d[i+1]>32&&d[i+2]-d[i+1]>9)count++;
   const lightPass=async()=>{
    let original;
    try{if(file.size<12000000)original=await createImageBitmap(file)}catch{}
    return lightLetters(original||c,signal).finally(()=>original?.close())
   };
   let extra=count>184?await lightPass():null;
   if(signal.aborted)return;
   const souffle=t=>/dessert/i.test(t)&&/souff|суфле|chikalab/i.test(t);
   let text=extra&&souffle(extra.text)?'':await ocr(c,signal,true);
   if(signal.aborted)return;
   if(text.replace(/[^a-zа-я]/gi,'').length<15&&!extra){
    const zoom=document.createElement('canvas'),w=c.width*.66,h=c.height*.48;
    const scale=Math.min(4,1500/Math.max(w,h));
    zoom.width=w*scale;zoom.height=h*scale;
    const z=zoom.getContext('2d');
    z.drawImage(c,(c.width-w)/2,(c.height-h)/2,w,h,0,0,zoom.width,zoom.height);
    const pixels=z.getImageData(0,0,zoom.width,zoom.height);
    for(let i=0;i<pixels.data.length;i+=4){
     const v=(pixels.data[i]*.3+pixels.data[i+1]*.6+pixels.data[i+2]*.1-92)*2+128;
     pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v
    }
    z.putImageData(pixels,0,0);
    text+='\n'+await ocr(zoom,signal,true);
    if(signal.aborted)return
   }
   if(/паштет/i.test(text)&&/деревенск/i.test(text)&&!/ккал|белки/i.test(text)){
    return ()=>{query='Паштет Деревенский';code='';mode='pack';suggestPate()}
   }
   const words=normalize(text).split(' ');
   const matched=words.some(w=>oneEdit(w,'kinder'))&&words.some(w=>oneEdit(w,'country'))?known[0]:
    words.some(w=>oneEdit(w,'мексикански'))&&/индейк/i.test(text)?known[2]:null;
   if(matched||visual)return ()=>{
    const x=matched||visual;
    mode='pack';code='';query=x.name;choices=[x];
    options(false,false,(matched?'По надписи. ':'Похожая упаковка. ')+(x.note||'Проверь вкус и вес.'),true)
   };
   if(!/ккал|kcal|белк|углевод|йогурт|чипсы|чевапчичи|chips|teos|bombbar/i.test(text)&&!catalog(identify(text),true).length){
    if(!extra)extra=await lightPass();
    if(signal.aborted)return;
    if(souffle(text+' '+extra.text)){
     return ()=>{query='CHIKALAB Souffle Dessert';code='';mode='pack';choices=desserts;options(false,false,extra.pink?'Похоже на малиновое суфле по цвету пачки. Проверь вкус. У разных вкусов отличаются КБЖУ.':'Похоже на суфле. Выбери вкус по упаковке.')}
    }
    text+='\n'+extra.text
   }
   return ()=>{
    if(isPate('',text)&&!/ккал/i.test(text))return suggestPate();
    raw=text;const r=fromLabel(text.replace(/\n+/g,'\n'));
    if(keys.filter(k=>r.obj[k]!=null).length>=2||/на\s*100|per\s*100|ккал|kcal/i.test(text)){
     obj=r.obj;warning=r.warning;return edit()
    }
    if(readTextOnly){code='';mode='pack'}
    query=identify(text);
    if(catalog(query,true).length||query.length>=3 && !/recommend\.ru|отзовик/i.test(text))return search(true);
    if(readTextOnly){code=idFromPhoto;query='';return miss()}
    capture('Не удалось уверенно прочитать упаковку. Сними оборот крупнее или уточни название.')
   }
  })
 }
 async function task(text,fn,prev=()=>capture()){
  cancel();const ctl=session=new AbortController();
  show(text,preview?'<div class="stage working"><img alt="" src="'+preview+'"></div>':'<p>Одну минутку…</p>',prev);
  try{const next=await fn(ctl.signal);if(!ctl.signal.aborted)next()}
  catch(e){if(!ctl.signal.aborted){modeBeforeError=mode;capture(e.message||'Попробуй другое фото.')}}
 }
 const pate={name:'Егорьевская фабрика, паштет «Деревенский» из печени',barcode:'4607104814494',portion:150};
 const isPate=(id,name)=>equal(id,pate.barcode)||(!id&&/егорьевск/i.test(name)&&/деревенск/i.test(name)&&/паштет/i.test(name));
 function suggestPate(){
  choices=[{...pate,publisher:'Проверь штрихкод'}];
  return options(false,false,'Это твой паштет? Сверь производителя, вес и штрихкод. Если не совпадают, поищи другие варианты.',true)
 }
 function verifyPate(x){
  const saved=mine(pate.barcode);
  if(saved?.labelChecked&&(!labelData||!keys.some(k=>labelData[k]!=null))){labelData=null;return pick(saved)}
  const a=labelData||{};
  obj={...pate,portion:a.portion||x.portion||pate.portion};
  const label={p:13,f:11.5,c:4.5};
  const changed=Object.keys(label).some(k=>a[k]!=null&&a[k]!==label[k]);
  for(const k of keys)obj[k]=a[k]??(changed?null:label[k]??null);
  if(!changed&&obj.kcal==null)obj.kcal=173.5;
  code=pate.barcode;fixedId=saved?.id||'';source='';saving=true;
  warning=changed?'БЖУ на фото отличаются от прежней пачки. Сверь все поля.':
   'БЖУ с твоей пачки. В интернете встречаются другие значения. '+(a.kcal==null?'173,5 ккал на 100 г рассчитаны по БЖУ. Уточни калорийность по этикетке.':'Проверь калорийность по этикетке.');
  edit()
 }
 function readPackage(x,web=[],failed=false){
  mode='pack';query=x.name.trim().slice(0,95);
  code=x.barcode&&valid(x.barcode)?x.barcode:'';
  obj={name:query,kcal:x.kcal,p:x.protein,f:x.fat,c:x.carbs,fiber:x.fiber,portion:x.grams};
  labelData={...obj,barcode:code};
  source='Этикетка на фото (OpenAI)';fixedId='';saving=true;
  if(isPate(code,query))return code?verifyPate(obj):suggestPate();
  const exact=code&&(mine(code)||refs.find(x=>equal(x.barcode,code))||libraryRows.find(x=>equal(x.barcode,code)));
  if(exact?.id||keys.slice(0,4).every(k=>obj[k]!=null)&&obj.portion)return pick(exact||labelData);
  const online=web.filter(v=>/^https:\/\//.test(v.url)&&(!obj.portion||!v.grams||v.grams===obj.portion)).map(v=>({
   name:v.name,barcode:code,kcal:v.kcal,p:v.protein,f:v.fat,c:v.carbs,fiber:v.fiber,portion:v.grams,
   webUrl:v.url,publisher:'Поиск OpenAI'
  }));
  if(online.length){
   const local=exact?[exact]:rank(query,[...list(),...libraryRows]).filter(v=>!code||!v.barcode||equal(code,v.barcode)).slice(0,2);
   choices=[...local,...online];
   if(!obj.portion&&new Set(choices.map(v=>v.portion).filter(Boolean)).size>1){
    for(const v of online)v.checkWeight=true
   }
   const differs=choices.some(v=>[obj,...choices].some(z=>keys.slice(0,4).some(k=>v[k]!=null&&z[k]!=null&&Math.abs(v[k]-z[k])>(k==='kcal'?1:.11))));
   return options(false,differs,differs?'В источниках разные КБЖУ. Сверь с таблицей на пачке. Данные с фото важнее.':'Сверь название, вкус и вес. Открой источник под карточкой, чтобы проверить цифры.',true)
  }
  if(failed)H.toast('Веб-поиск недоступен. Проверяю справочники.');
  if(exact)return pick(exact);
  if(!query&&!code&&!keys.some(k=>obj[k]!=null))return capture('Не видно названия или штрихкода. Сними упаковку крупнее.');
  if(keys.slice(0,4).every(k=>obj[k]!=null)&&obj.portion)return pick(labelData);
  choices=rank(query,[...list(),...libraryRows]).filter(x=>!code||!x.barcode||equal(code,x.barcode));
  if(choices.length)return options(false,false,'Проверь продукт. Цифры с фото имеют приоритет.',true);
  if(code||query.length>1)return remote(true);
  pick(labelData)
 }
 function find(){
  return task(mode==='dish'?'Распознаю фото…':'Читаю снимок…',async signal=>{
   if(mode==='dish'){
    const jpeg=await H.downscale(file,H.paid?2048:1024,H.paid ? .93:.82);if(signal.aborted)return;
    const data=await H.photoRequest(H.photoKey(),jpeg,H.paid);
    if(H.paid){
     if(data.kind==='package'&&data.items?.length===1)return ()=>readPackage(data.items[0],data.matches,data.searchFailed);
     if(data.kind!=='dish')return ()=>{modeBeforeError='dish';return capture('Не удалось определить продукт. Сними один товар или таблицу КБЖУ крупнее.')};
    }
    const r=H.parseAi(data);
    if(!r.items.length)bad('Еды на снимке не нашлось.');
    if(r.items.length>1)return ()=>H.sendToDraft(r.items,r.note,file);
    return ()=>{const x=r.items[0];obj={name:x.name,kcal:x.ph.k,p:x.ph.p,f:x.ph.f,c:x.ph.c,fiber:x.ph.fiber,portion:x.grams};source='Оценка по фото';g=x.grams;result()}
   }
  })
 }
 function checkCode(){if(!valid(code)){ $('#pxErr').textContent='Проверь все цифры штрихкода, включая последнюю.';return false}return true}
 function search(fromPhoto=false){
  const digits=codeOf(code||query);
  mode=/^\d+$/.test(digits)?'code':'pack';
  if(mode==='code'){
   code=digits;query='';
   if(!checkCode())return;
   if(isPate(code,''))return verifyPate({});
   const found=mine(code);if(found)return pick(found);
   if(equal(code,gorki.barcode)){choices=[refs[1],gorki];return options(false,true)}
   const cached=known.find(x=>x.barcode===code)||products.find(x=>equal(x.barcode,code));if(cached)return pick(cached);
  }else{
   query=query.trim();if(query.length<2){$('#pxErr').textContent='Введи название продукта.';return}
   
   if(/паштет/i.test(query)&&/деревенск/i.test(query))return suggestPate();
   const words=query.toLowerCase().split(/\s+/);
   choices=list().filter(x=>words.every(w=>x.name.toLowerCase().includes(w)));
   if(choices.length)return options(true)
  }
  if(mode==='pack' && /горки/i.test(query)&&/чевапчичи/i.test(query)&&!/гранд/i.test(query)){choices=[refs[1],gorki];return options(false,true)}
  if(mode==='pack' && /bombbar|бомббар/i.test(query)&&/чипс|chips/i.test(query)&&/4 сыра|четыре сыра|4 cheeses/i.test(query)){choices=[chips];return options(false)}
  if(mode==='pack'){
   choices=catalog(query,fromPhoto);
   if(choices.length===1&&choices[0]===refs[1]){choices=[refs[1],gorki];return options(false,true)}
   if(choices.length)return options(false,false,'Сверь вкус и вес. Эти варианты есть в справочнике на телефоне.',true)
  }
  remote(fromPhoto)
 }
 async function lookup(value,isCode,signal){
  const answers=await Promise.allSettled([openFacts(value,isCode,signal),H.catalogSearch?.(value,isCode,signal)]);
  const rows=answers.flatMap(r=>r.value||[]);
  if(!rows.length&&answers.some(r=>r.status==='rejected'))bad('Поиск в интернете недоступен. Попробуй снять таблицу КБЖУ.');
  return rows
 }
 function attribution(x){
  if(x.publisher==='Perek.us')return '<small>Данные <a target="_blank" rel="noreferrer" href="https://perek.us/">Perek.us</a></small>';
  if(x.webUrl){
   try{const u=new URL(x.webUrl);if(u.protocol==='https:')return '<small><a target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">Источник — '+esc(u.hostname)+'</a></small>'}catch{}
  }
  return ''
 }
 function remote(fromPhoto=false){
  const byCode=mode==='code'||!!labelData?.barcode;
  const title=labelData?.name||query, id=labelData?.barcode||code;
  if(labelData||!byCode){
   return task('Ищу в справочниках…',async signal=>{
    const words=wordsOf(title),brand=brandOf(words);
    const concise=words.filter(t=>t===brand||tags([t]).length||/^\d+$/.test(t)).join(' ');
    const searches=[...new Set([title,concise.split(' ').length>1?concise:''].filter(q=>q.length>1))];
    let failed=false,rows=[];
    try{
     if(byCode)rows=await lookup(id,true,signal);
     for(const q of searches){
      if(rows.length||signal.aborted)break;
      rows=rank(title,await lookup(q,false,signal)).filter(x=>!id||!valid(id)||equal(id,x.barcode))
     }
    }catch{failed=true}
    return ()=>{
     if(rows.length){choices=rows;return options(false,false,'Сверь название, вкус и вес.')}
     if(labelData)return pick(labelData,failed?'Справочник недоступен.':'Точного совпадения нет.');
     if(failed)return capture('Справочник недоступен. Попробуй позже или сними этикетку.');
     miss()
    }
   })
  }
  task('Ищу продукт…',async signal=>{
   const ref=byCode&&refFor(code);
   const matches=await lookup(byCode?code:query,byCode,signal).catch(e=>{if(ref||(byCode&&fromPhoto&&file))return [];throw e});
   return ()=>{
    if(ref){
     if(matches.length&&keys.some(k=>ref[k]!=null&&matches[0][k]!=null&&ref[k]!==matches[0][k])){
      choices=[{...ref,reference:true},matches[0]];
      return options(false,true)
     }
     return pick({...ref,reference:true})
    }
    choices=matches;
    if(!choices.length)return byCode&&fromPhoto&&file?auto(true):miss();
    if(byCode&&matches.length>1){
     const differs=matches.some(x=>keys.slice(0,4).some(k=>x[k]!==matches[0][k])||x.portion!==matches[0].portion);
     if(differs)return options(false,true)
    }
    if(byCode)return pick(choices[0]);
    options(false)
   }
  })
 }
 function miss(){
  show('Нужна этикетка','<div class="hero2"><svg width="80" height="80" viewBox="0 0 120 120"><use href="#bear"/></svg><strong>Сонечка, покажи мне оборот пачки.</strong></div><p>Не нашёл точного совпадения. Давай сверим цифры.</p>'+action('label','Снять таблицу КБЖУ')+action('manual','Ввести вручную','low')+action('name','Уточнить название','sub')+(preview?action('dish',aiButton,'sub'):''),()=>capture())
 }
 function options(local,conflict=false,tip='',more=false){
  show(conflict?'Цифры отличаются':local?'Мои продукты':'Выбери продукт','<p class="hint">'+(tip|| (conflict?'Данные для одного штрихкода расходятся. Выбери то, что напечатано на твоей пачке.':'Сверь название, вкус и вес с упаковкой.'))+'</p>'+choices.map((x,i)=>'<button class="option" data-px="option'+i+'"><b>'+esc(x.name)+'</b><small>'+(x.publisher?x.publisher:x.reference?'Сохранённая этикетка':x.link?'Производитель':local?'':'Open Food Facts')+(x.barcode?'　'+esc(x.barcode):'')+'<br>'+' '+(x.portion?num(x.portion)+' г ':'')+(x.kcal!=null?num(x.kcal)+' ккал на 100 г<br>Б '+(x.p==null?'—':num(x.p))+'　Ж '+(x.f==null?'—':num(x.f))+'　У '+(x.c==null?'—':num(x.c)):'Нужна этикетка')+'</small></button>'+attribution(x)).join('')+(more?action('remote','Ещё варианты в интернете','low'):'')+(local?action('remote','Поиск в интернете','low'):choices.some(x=>!x.link&&!x.reference&&!x.publisher&&!x.id)?credit:'')+action('label','Снять этикетку','low')+action('name','Уточнить название','sub')+(file&&!labelData?action('dish',aiButton,'sub'):''),()=>capture())
 }
 function pick(x,problem=''){
  if(isPate(x.barcode,x.name)&&(!x.labelChecked||labelData))return verifyPate(x);
  if(labelData){
   const a=labelData, matched=x!==a;
   const mismatch=keys.some(k=>a[k]!=null&&x[k]!=null&&Math.abs(x[k]-a[k])>.1);
   const from=matched?x.id?'Мои продукты':x.publisher|| (x.reference?'Справочник по этикеткам':x.link?'Производитель':'Open Food Facts'):'';
   obj={...x,name:a.name||x.name,portion:a.portion??(x.checkWeight||mismatch&&x.webUrl?null:x.portion)};
   code=a.barcode||x.barcode||'';fixedId=x.id||'';
   const used=[];
   for(const k of keys){
    obj[k]=a[k]??(mismatch?null:x[k]);
    if(a[k]==null&&obj[k]!=null)used.push(k)
   }
   if(a.portion==null&&obj.portion)used.push('portion');
   const names={portion:'вес',kcal:'ккал',p:'белки',f:'жиры',c:'углеводы',fiber:'клетчатка'};
   const info=used.length?'Данные из источника «'+from+'» — '+used.map(k=>names[k]).join(', ')+'. ':'';
   warning=problem+' '+info+(mismatch?'Цифры отличаются. Оставлены данные этикетки. ':'')+
    (x.note||(!obj.portion||keys.slice(0,4).some(k=>obj[k]==null)?'Сверь пустые поля с этикеткой. КБЖУ на 100 г.':'Проверь порцию перед записью.'));
   source=keys.some(k=>a[k]!=null)?'Этикетка на фото (OpenAI)':from||'Фото';
   if(!obj.portion||mismatch||keys.slice(0,4).some(k=>obj[k]==null)||obj.p+obj.f+obj.c>102)return edit();
   g=obj.portion;return result()
  }
  x=mine(x.barcode)||x;
  obj={...x};code=x.barcode||'';fixedId=x.id||'';
  source=fixedId?(x.calculated?'Калорийность рассчитана по БЖУ':'Из моих продуктов'):x.publisher?x.publisher:x.reference?'Справочник по этикеткам':x.link?'Производитель':'Open Food Facts';
  g=x.portion||100;
  if(equal(code,gorki.barcode)&&obj.c==null){warning='В пачке 300 г, '+Math.round(obj.kcal*3)+' ккал. Углеводы не указаны в источнике. Сверь их с упаковкой перед записью.';return edit()}
  if(!obj.portion||keys.slice(0,4).some(k=>obj[k]==null)){
   warning=x.note||'Сверь КБЖУ на 100 г и укажи вес упаковки.';return edit()
  }
  result()
 }


const fields=[['kcal','Калории, ккал'],['p','Белки, г'],['f','Жиры, г'],['c','Углеводы, г'],['fiber','Клетчатка, г'],['portion','Вес упаковки, г']];
function scanTable(){
 const draft={name:$('#pxTitle').value.trim(),portion:number($('#pxportion').value)};
 const bar=codeOf($('#pxBar').value);
 for(const [k] of fields)draft[k]=number($('#px'+k).value);
 const restore=()=>{obj=draft;code=bar;edit()};
 show('Таблица КБЖУ','<p class="hint">Сними крупно только таблицу на 100 г. Название и вес упаковки сохранятся.</p>'+photos(),restore);
 $('#pxCamera').onchange=$('#scanFile').onchange=e=>{
  const image=e.target.files?.[0];if(!image)return;
  task('Читаю таблицу…',async signal=>{
   let text='';
   try{text=await ocr(await bitmap(image,H.downscale),signal,false)}catch{}
   return ()=>{
    const r=fromLabel(text);
    raw=text;code=bar;labelData=null;
    obj={...r.obj,name:draft.name||r.obj.name,portion:draft.portion||r.obj.portion};
    const any=keys.some(k=>obj[k]!=null);if(!any)obj=draft;
    warning=any?r.warning:'Не удалось прочитать таблицу. Поля остались без изменений.';
    edit()
   }
  },restore)
 }
}
function edit(){
 show('Проверка этикетки',attribution(obj)+((obj.link===gorki.link)?'<small><a href="'+gorki.link+'" target="_blank" rel="noreferrer">Сайт производителя</a></small>':'')+(known.some(x=>x.link===obj.link)?'<small><a href="'+obj.link+'" target="_blank" rel="noreferrer">Проверить источник</a></small>':'')+'<div class="hint">'+esc(warning||'Значения на 100 г. Если клетчатки нет в таблице, оставь поле пустым.')+'</div>'+
  action('table',icon('camera')+'Считать таблицу с фото','low pxTable')+
  (raw?'<details><summary>Распознанный текст</summary><small style="white-space:pre-wrap">'+esc(raw)+'</small></details>':'')+
  '<div class="t"><textarea aria-label="Название" placeholder="Название продукта" id="pxTitle" class="wide" rows="2" maxlength="95">'+esc(obj.name||'')+'</textarea>'+
  fields.map(([k,l])=>(k==='kcal'?'<h3>На 100 г продукта</h3>':k==='portion'?'<h3>Упаковка</h3>':'')+'<label class="line">'+l+'<input inputmode="decimal" placeholder="—" id="px'+k+'" value="'+(obj[k]==null?'':num(obj[k]))+'"></label>').join('')+
  '<label class="line">Штрихкод<input inputmode="numeric" id="pxBar" placeholder="Необязательно" value="'+esc(code)+'"></label></div><small id="pxErr" role="alert"></small>'+action('apply','Рассчитать порцию')+(H.paid&&file&&(code||query)?action('search','Сверить со справочником','low'):'')+(source==='Open Food Facts'?credit:''),()=>capture())
}
function apply(){
 const next={name:$('#pxTitle').value.trim()};
 const fail=m=>$('#pxErr').textContent=m;
 if(!next.name)return fail('Укажи название.');
 for(const [k,l] of fields){
  const s=$('#px'+k).value.trim(),n=number(s);
  if(!s&&k==='fiber'){next[k]=null;continue}
  if(!/^\d+(?:[.,]\d+)?$/.test(s)||n>(k==='portion'?10000:k==='kcal'?1000:100)||(k==='portion'&&n<1))return fail('Проверь поле «'+l+'».');
  next[k]=n
 }
 if(next.p+next.f+next.c>102)return fail('Проверь БЖУ на 100 г.');
 code=codeOf($('#pxBar').value);
 if(code&&!checkCode())return;
 if(code&&mine(code)&&mine(code).id!==fixedId)return fail('Этот код уже сохранён. Найди продукт по штрихкоду или оставь поле пустым.');
 labelData=null;obj=next;source=isPate(code,next.name)&&next.kcal===173.5?'Калорийность рассчитана по БЖУ':'Проверено вручную';g=obj.portion;result()
}

function result(){
 const food=mode==='dish',label=food?'Порция':'Пачка';
 show('Проверь порцию','<div class="hero2">'+(preview?'<img class="pxThumb" alt="" src="'+preview+'">':'')+'<div><strong>'+esc(obj.name)+'</strong><small>'+label+' '+num(obj.portion)+' г</small></div></div>'+
 attribution(obj)+'<div class="pxBase"><b>На 100 г</b><span>'+num(obj.kcal)+' ккал</span>'+(food?'':action('edit','Исправить','sub'))+'</div><small>Белки '+num(obj.p)+' г, жиры '+num(obj.f)+' г, углеводы '+num(obj.c)+' г</small>'+
 (labelData?'<small>'+esc(warning)+'</small>':'')+
 '<details class="pxInfo"><summary>'+esc(source)+'</summary>'+(code?'<small>Штрихкод '+esc(code)+'</small>':'')+(source==='Open Food Facts'?credit:'')+
 ([chips,...desserts,gorki,...known].some(x=>x.link===obj.link)?'<small><a target="_blank" rel="noreferrer" href="'+obj.link+'">Источник данных</a></small>':'')+'<small>Сверь значения с упаковкой перед записью.</small></details><h3>Сколько съела?</h3>'+
 '<div class="chips">'+action('full',food?'Всё блюдо':'Вся пачка','')+action('half','Половина','')+action('weight','Указать вес','')+'</div><label class="line">Вес порции, г<input id="pxGrams" inputmode="decimal" value="'+num(g)+'"></label><div class="tot"></div><small id="pxFib"></small>'+
 '<label class="line">Приём пищи<select id="pxMeal">'+['Завтрак','Обед','Ужин','Перекус'].map((t,i)=>'<option value="'+'blds'[i]+'" '+(meal==='blds'[i]?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
 (food?'<div class="hint">Оценка по фото приблизительная. Уточни вес перед записью.</div>':'<label class="line">'+(fixedId?'Обновить мой продукт':'Сохранить в мои продукты')+'<input type="checkbox" '+(saving?'checked':'')+' id="pxSave"></label>')+action('record','Записать'),()=>capture());
 if($('#pxSave'))$('#pxSave').onchange=e=>saving=e.target.checked;
 $('#pxMeal').onchange=e=>meal=e.target.value;
 $('#pxGrams').oninput=calc;calc()
}
function amount(){return ['kcal','p','f','c','fiber'].map((k,i)=>obj[k]==null?null:i?Math.round(obj[k]*g/10)/10:Math.round(obj[k]*g/100))}
function calc(){
 g=Number($('#pxGrams').value.replace(',','.'));const ok=g>=1&&g<=10000;
 const values=amount();
 $('.px .tot').innerHTML=['ккал','Белки, г','Жиры, г','Углеводы, г'].map((x,i)=>'<span><small>'+x+'</small>'+(ok?num(values[i]):'—')+'</span>').join('');
 $('#pxFib').textContent=!ok?'Укажи вес от 1 до 10 000 г':values[4]==null?'Клетчатка не указана':'Клетчатка '+num(values[4])+' г';
 const b=$('[data-px=record]');b.disabled=!ok;b.textContent=ok?'Записать '+values[0]+' ккал':'Записать';
 document.querySelectorAll('.px .chips button').forEach((b,i)=>b.classList.toggle('on',i===(g===obj.portion?0:g===obj.portion/2?1:2)))
}

function record(){
 if(!(g>=1&&g<=10000))return;
 const [k,p,f,c,fiber]=amount(),save=$('#pxSave')?.checked,s=state(),old=s.custom;
 const day=H.ui.day,previous=list().find(x=>x.id===fixedId);
 let fid=null;
 if(save){
  if(code&&mine(code)&&mine(code).id!==fixedId)return H.toast('Этот штрихкод уже есть в твоих продуктах.');
  fid=previous?.id||'my:'+H.uid();
  const entry={...previous,id:fid,name:obj.name,aliases:previous?.aliases||[],portion:obj.portion,barcode:code};
  if(source==='Проверено вручную'||source==='Калорийность рассчитана по БЖУ'){
   entry.labelChecked=true;entry.calculated=source==='Калорийность рассчитана по БЖУ'
  }
  for(const key of keys)entry[key]=obj[key]??null;
  s.custom=[entry,...list().filter(x=>x.id!==fid)]
 }
 const ph={k:obj.kcal,p:obj.p,f:obj.f,c:obj.c,fiber:obj.fiber??null};
 const added=H.addEntries([{n:obj.name,g,k,p,f,c,fiber,fid,ph,l:num(g)+' г'}],meal);
 if(!added){s.custom=old;return}
 if(save&&stamp)try{
  const history=JSON.parse(localStorage.getItem('porcia.scan.history')||'{}');
  history[stamp]=fid;
  localStorage.setItem('porcia.scan.history',JSON.stringify(Object.fromEntries(Object.entries(history).slice(-80))))
 }catch{}
 H.render();finish();
 show('Записано','<div class="hero2">'+(mode==='dish'?art('dish'):'')+'<div><strong>'+esc(obj.name)+'</strong>'+num(g)+' г, '+k+' ккал</div></div><div class="hint">'+(save?(code?'Теперь этот штрихкод узнаю даже без интернета.':'Продукт сохранён в «Мои продукты».'):'Порция добавлена в дневник.')+'</div>'+action('entries','Посмотреть запись')+action('home','Ещё один продукт','low')+action('undo','Отменить запись','sub'),null);
 H.undo=()=>{H.undoAdd(added,day);if(!s.log[day]?.some(x=>x.id===added[0].id))H.closeSheet()}
}
run=a=>{
 if(a==='prev'){cancel();return back?.()}
 if(a==='exit')return H.closeSheet();
 if(a==='home')return home();
 if(a==='settings')return H.settings();
 if(['dish','label'].includes(a))return start(a);
 if(a==='offline'){modeBeforeError='';mode='auto';return auto()}
 if(a==='camera')return $('#pxCamera').click();
 if(a==='name'||a==='digits')return typed(a==='digits');
 if(a==='search'&&$('#pxSearch')){
  const input=$('#pxSearch'),v=input.value.trim();
  if(input.dataset.kind==='digits'&&!valid(codeOf(v))){$('#pxErr').textContent='Проверь цифры штрихкода.';return}
  labelData=null;query=v;code=raw=warning=fixedId=source=stamp='';obj={};saving=true;return search()
 }
 if(a==='pick')return $('#scanFile').click();
 
 if(a==='search')return labelData?remote(true):search();
 if(a==='remote')return remote();
 if(a.startsWith('option'))return pick(choices[+a.slice(6)]);
 if(a==='manual'){mode='pack';fixedId='';labelData=null;obj={name:query};raw=warning=source='';return edit()}
 if(a==='edit'){if(!labelData)warning='';return edit()}
 if(a==='table')return scanTable();
 if(a==='apply')return apply();
 if(a==='full'||a==='half'){$('#pxGrams').value=num(obj.portion/(a==='half'?2:1));return calc()}
 if(a==='weight'){$('#pxGrams').focus();return $('#pxGrams').select()}
 if(a==='record')return record();
 if(a==='undo')return H.undo();
 if(a==='entries'){H.closeSheet();setTimeout(()=>$('#entries').scrollIntoView({block:'center'}),280)}
};
home()
}
})();
