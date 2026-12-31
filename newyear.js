(()=>{
const sides=Array.from({length:6},(_,i)=>i);
const cut=sides.map(i=>`<g transform="rotate(${60*i} 12 12)">
 <path fill="#f4feff" d="M12 .45 15 6.8 12 5 9 6.8Z"/>
 <path fill="#82defb" d="M12 .45 12 5 9 6.8Z"/>
 <path fill="#ae91ee" d="M12 5 15 6.8 14 8.54Z"/>
 <path fill="#5c71cd" d="M12 5 14 8.54 12 12Z"/>
 <path fill="#ffc2e6" d="M12 5 10 8.54 9 6.8Z"/>
 <path fill="#cdf7ff" d="M12 5 12 12 10 8.54Z"/>
 <path fill="#8d6dcd" d="M10 8.54 9 6.8 12 12Z"/>
 <path fill="#e192da" d="M14 8.54 15 6.8 12 12Z"/>
 </g>`).join('');
document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="nyStar" viewBox="0 0 24 24">
 <g stroke="#fff6ed" stroke-width=".08" stroke-linejoin="round">${cut}</g>
 ${sides.map(i=>`<path transform="rotate(${60*i} 12 12)" fill="${['#fff9e7','#ffd985','#f699ab','#ffd496','#fff1ba','#fff'][i]}" d="M12 12 12 8.4 15.12 10.2Z"/>`).join('')}
 <path fill="white" d="M12 8.8 12.6 11.4 15.2 12 12.6 12.6 12 15.2 11.4 12.6 8.8 12 11.4 11.4Z"/>
 </symbol></svg>`);
const box=`<svg class="nyBox" viewBox="0 0 260 220" aria-hidden="true">
<defs>
<linearGradient id="nyRed" x2="1" y2="1"><stop stop-color="#ff95ab"/><stop offset=".48" stop-color="#e44c78"/><stop offset="1" stop-color="#9d205e"/></linearGradient>
<linearGradient id="nyGold"><stop stop-color="#d5814d"/><stop offset=".18" stop-color="#ffe7a0"/><stop offset=".43" stop-color="#fff6c7"/><stop offset=".72" stop-color="#ffd272"/><stop offset="1" stop-color="#d37a42"/></linearGradient>
<pattern id="nyPrint" width="32" height="32" patternUnits="userSpaceOnUse"><path fill="#fff3cd" d="M8 2Q8 8 14 8Q8 8 8 14Q8 8 2 8Q8 8 8 2"/><circle fill="#fff4d0" cx="24" cy="24" r="1.7"/></pattern></defs>
<ellipse cx="130" cy="200" rx="110" ry="12" fill="#352465" opacity=".3"/>
<rect x="39" y="94" width="182" height="103" rx="10" fill="url(#nyRed)"/>
<rect x="39" y="94" width="182" height="103" rx="10" fill="url(#nyPrint)" opacity=".55"/>
<path fill="url(#nyGold)" d="M111 98h38v99h-38z"/>
<path fill="#691b54" opacity=".35" d="M39 108h182v17H39z"/>
<g class="nyLid"><rect x="29" y="74" width="202" height="41" rx="9" fill="url(#nyRed)" stroke="#ffb4be" stroke-width="2"/>
<path fill="url(#nyGold)" d="M108 74h44v41h-44z"/>
${[1,-1].map(k=>`<g transform="translate(130 70) scale(${k} 1)">
<path fill="url(#nyGold)" d="M0 0Q55 13 72 60L48 51 42 69Q23 17 0 13Z"/>
<path fill="url(#nyGold)" stroke="#ffe8ac" stroke-width="1.6" d="M0 1C17-42 64-71 74-30C86 13 35 8 0 6Z"/>
<path fill="#b75439" d="M9 1C26-17 65-35 71-20C72-2 44 3 9 1Z"/>
<path fill="#ffbd67" d="M9 1Q48-14 63-7Q54 3 9 1Z"/></g>`).join('')}
<rect x="113" y="52" width="34" height="32" rx="12" fill="url(#nyGold)"/>
<use href="#nyStar" x="106" y="49" width="48" height="48"/></g></svg>`;
function fireworks(c,still){
 const ctx=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);
 c.width=w*d;c.height=h*d;ctx.scale(d,d);
 const bursts=[[.22,.12,0,'#ffd89d'],[.79,.135,460,'#ffa9d6'],[.51,.085,970,'#8cf7ff'],[.12,.62,1600,'#f4a0ff'],[.86,.58,2100,'#ffda86'],[.3,.24,2800,'#95efff'],[.72,.17,3150,'#ffb3d7']];
 const t0=performance.now();let id;
 function frame(now){
  if(!c.isConnected)return;
  ctx.clearRect(0,0,w,h);
  for(const [x,y,start,color] of bursts){
   const t=still ? .5 :(now-t0-start)/1600;
   if(t<0||t>1)continue;
   ctx.strokeStyle=color;ctx.lineCap='round';
   for(let j=0;j<48;j++){
    const a=j*Math.PI/24, r=Math.min(w*.32,138)*(.58+.42*(j%3)/2);
    const path=s=>[x*w+Math.cos(a)*r*(1-Math.exp(-3*s)),y*h+Math.sin(a)*r*(1-Math.exp(-3*s))+46*s*s];
    ctx.globalAlpha=(1-t*t)*.94;ctx.lineWidth=1.85;
    ctx.beginPath();ctx.moveTo(...path(Math.max(0,t-.115)));ctx.lineTo(...path(t));ctx.stroke();
    ctx.fillStyle='#fff6de';ctx.beginPath();ctx.arc(...path(t),1.15,0,Math.PI*2);ctx.fill()
   }
  }
  if(!still&&now-t0<4900)id=requestAnimationFrame(frame)
 }
 frame(t0);return ()=>cancelAnimationFrame(id)
}
window.showNYCard=({bear,claim,done,close,still})=>{
 const modal=document.createElement('dialog');modal.id='nyCard';modal.setAttribute('aria-labelledby','nyTitle');
 const stars=Array.from({length:65},(_,i)=>`<circle cx="${(i*137)%397}" cy="${(i*i*71)%677}" r="${.5+i%3*.46}" fill="white" opacity="${.24+i%6*.13}"/>`).join('');
 const pine=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path fill="#403b7a" d="M0 0 -22 47 -13 46 -33 80 -21 78 -43 119 43 119 21 78 33 80 13 46 22 47Z"/><path fill="#dbe5ff" d="M0 0 -20 42 -5 32 2 38 8 30 20 42ZM-14 47 -30 76 -10 65 2 73 12 65 30 76 15 47 0 57Z"/></g>`;
 modal.innerHTML=`<svg class="nySky" viewBox="0 0 400 780" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${stars}
 <path fill="#ffebbd" d="M340 76a26 26 0 1 1-28-36 24 24 0 0 0 28 36"/>
 ${pine(35,580,1.5)}${pine(375,557,1.8)}${pine(318,650,.8)}${pine(75,657,.7)}
 <path fill="#adb6eb" d="M0 709Q110 666 230 715T400 699V780H0Z"/>
 <path fill="#eaeaff" d="M0 742Q170 766 280 719T400 705V780H0Z"/></svg>
 <canvas aria-hidden="true"></canvas><div class="nyInside"></div>
 <button type="button" class="nyClose" aria-label="Закрыть">×</button>`;
 document.body.append(modal);
 const inner=modal.querySelector('.nyInside'),canvas=modal.querySelector('canvas');
 let stop=()=>{},timer,opening=false;
 const button=t=>`<button class="nyBtn">${t}</button>`;
 function page(html,fn){
  inner.innerHTML=html;modal.scrollTop=0;
  const btn=inner.querySelector('.nyBtn');btn.onclick=fn;
  if(modal.open)btn.focus({preventScroll:true})
 }
 function letter(){
  page(`<article class="nyPaper"><div class="nyDate">1 января 2027</div>
   <h2 id="nyTitle">Сонечка, с Новым годом!</h2>
   <p>Мы с котиком ждали полуночи у окошка. Я три раза перевязал бант, а он три раза его развязал. Говорит, так красивее.</p>
   <p>Пусть в этом году у тебя будет побольше утр, когда можно ещё пять минуточек полежать, и вечеров, когда от смеха болят щёки.</p>
   <p>И пусть рядом всегда будут те, с кем можно быть собой. Я вот уже занят на весь год. Буду рядом с тобой.</p>
   <em>Обнимаю лапками,<br>твой Мишка</em></article>${button('А что под письмом?')}`,reveal);
  stop=fireworks(canvas,still)
 }
 function reveal(){
  stop();stop=fireworks(canvas,still);
  page(`<div class="nyDate">На память о 2027 годе</div><h2 id="nyTitle">Полярная звезда</h2>
   <svg class="nyBig" viewBox="0 0 24 24"><use href="#nyStar"/></svg>
   <p>Если вдруг собьёшься с пути, пусть она напомнит, что у тебя всегда есть огонёк в нашем окошке.</p>
   <small role="status"></small>${button(done?'Закрыть':'Забрать в шкатулку')}`,()=>{
    if(done)return modal.close();
    if(!claim()){inner.querySelector('small').textContent='Не удалось сохранить подарок. Попробуй ещё раз.';return}
    done=true;inner.querySelector('small').textContent='Звезда теперь в твоей шкатулке!';
    inner.querySelector('.nyBtn').textContent='Спасибо, Мишка!'
   })
 }
 function unwrap(){
  if(opening)return;opening=true;inner.classList.add('nyOpening');
  timer=setTimeout(letter,still?0:630)
 }
 page(`<div class="nyDate">Новогодняя почта</div><h2 id="nyTitle">Сонечка, это тебе!</h2>
  <button class="nyScene" aria-label="Открыть коробку">${bear}${box}</button>${button('Открыть подарок')}`,unwrap);
 inner.querySelector('.nyScene').onclick=unwrap;
 modal.querySelector('.nyClose').onclick=()=>modal.close();
 modal.onclose=()=>{clearTimeout(timer);stop();modal.remove();close()};
 modal.querySelector(".nyBtn").autofocus=true;modal.showModal()
}
})();
