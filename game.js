(() => {
'use strict';
const $=id=>document.getElementById(id),canvas=$('shipCanvas'),ctx=canvas.getContext('2d'),SAVE_KEY='frogSwampSpaceEmpireV03';
const defs={
 bridge:{name:'Командний місток',desc:'Центр керування кораблем.',icon:'🧭',cost:{},beds:0,at:[0,0]},
 habitat:{name:'Житловий блок',desc:'Каюти для екіпажу та гостей.',icon:'🛏️',cost:{metal:35,energy:15},beds:4,at:[-1,0]},
 greenhouse:{name:'Оранжерея',desc:'Вирощує свіжу їжу.',icon:'🌱',cost:{metal:30,energy:20},food:12,at:[1,0]},
 reactor:{name:'Реактор',desc:'Забезпечує корабель енергією.',icon:'⚡',cost:{metal:45,data:5},energy:18,at:[0,-1]},
 lab:{name:'Лабораторія',desc:'Досліджує знахідки та сигнали.',icon:'🔬',cost:{metal:40,energy:25},data:4,at:[-1,-1]},
 medbay:{name:'Медичний блок',desc:'Допомагає екіпажу відновлюватися.',icon:'🩺',cost:{metal:35,food:10},at:[1,-1]},
 hangar:{name:'Ангар',desc:'Шатл для далеких експедицій.',icon:'🛸',cost:{metal:55,energy:30},at:[0,1]}
};
const fresh=()=>({day:1,resources:{energy:120,metal:100,food:80,data:0},crew:[
{id:1,name:'Міра',role:'Капітан',species:'Людина',health:100,mood:82,rest:88,hunger:15,room:'bridge',target:'bridge',work:0},
{id:2,name:'Остап',role:'Інженер',species:'Людина',health:100,mood:76,rest:92,hunger:12,room:'reactor',target:'reactor',work:0}
],modules:['bridge','habitat','greenhouse','reactor'],hull:100,discovered:0,log:['Експедиція починається.','Міра та Остап перевірили системи корабля.']});
let state,selected='bridge',lastFrame=0,elapsed=0,moveTimer=0,toastTimer;
const view={x:0,y:0,zoom:1};let drag=null,pointers=new Map(),pinchStart=null;
const counts=()=>state.modules.reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{});
const capacity=()=>2+(counts().habitat||0)*4;
const afford=c=>Object.entries(c).every(([k,v])=>state.resources[k]>=v);
const pay=c=>Object.entries(c).forEach(([k,v])=>state.resources[k]-=v);
function log(s){state.log.unshift('День '+state.day+': '+s);state.log=state.log.slice(0,14);}
function toast(s){const e=$('toast');e.textContent=s;e.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('show'),2200);}
function escape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function normalize(){state.crew.forEach((c,i)=>{c.id??=i+1;c.health??=100;c.mood??=75;c.rest??=80;c.hunger??=20;c.room??='bridge';c.target??=c.room;c.work??=0;});}
function renderCrew(){
 $('crewList').innerHTML=state.crew.map(c=>{const mood=c.mood>65?'Добрий настрій':c.mood>35?'Нормально':'Потрібен відпочинок';return '<div class="crewMember"><div class="crewAvatar">'+(c.species==='Людина'?'👩‍🚀':'👽')+'</div><div><div class="crewName">'+escape(c.name)+'</div><div class="crewRole">'+escape(c.role)+' · '+escape(c.species)+'</div><div class="needBar"><i style="width:'+Math.max(4,100-c.hunger)+'%"></i></div></div><div class="crewMood">'+mood+'<br>♥ '+c.health+'%</div></div>';}).join('');
}
function render(){
 $('dayLabel').textContent='ДЕНЬ '+state.day;
 for(const k of ['energy','metal','food','data'])$(k).textContent=Math.floor(state.resources[k]);
 $('crewCount').textContent=state.crew.length+' / '+capacity();$('bedsCount').textContent=capacity();$('hullCount').textContent=state.hull+'%';
 $('shipLevel').textContent='РІВЕНЬ '+(1+Math.floor((state.modules.length-4)/3))+' · '+state.modules.length+' МОДУЛІВ';
 $('selectedName').textContent=defs[selected].name;$('selectedDesc').textContent=defs[selected].desc;
 $('selectedMeta').textContent=selected==='bridge'?'Основний модуль':'Побудовано: '+(counts()[selected]||0);
 document.querySelectorAll('.buildCard').forEach(b=>b.disabled=!afford(defs[b.dataset.module].cost)||state.modules.length>=18);
 $('log').innerHTML=state.log.map(x=>'<p>'+escape(x)+'</p>').join('');renderCrew();draw();
}
function positions(){
 const r=canvas.getBoundingClientRect(),cell=Math.min(74,(r.width-28)/3.6,(r.height-35)/3.4),cx=r.width/2,cy=r.height/2;
 const seen={};return state.modules.map(type=>{const p=defs[type].at,n=seen[type]||0;seen[type]=n+1;const shifts=[[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[0,2]],s=n?shifts[(n-1)%shifts.length]:[0,0];return {type,x:cx+(p[0]+s[0])*cell,y:cy+(p[1]+s[1])*cell};});
}
function draw(){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);if(!r.width||!r.height)return;
 canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.width,r.height);
 let seed=37;const rand=()=>((seed=seed*9301+49297)%233280)/233280;
 for(let i=0;i<95;i++){ctx.globalAlpha=.25+rand()*.55;ctx.fillStyle='#d8e8ff';ctx.fillRect(rand()*r.width,rand()*r.height,1,1);}ctx.globalAlpha=1;
 ctx.setTransform(dpr*view.zoom,0,0,dpr*view.zoom,dpr*view.x,dpr*view.y);
 const ps=positions(),cell=Math.min(74,(r.width-28)/3.6,(r.height-35)/3.4),bridge=ps.find(p=>p.type==='bridge');
 // Visible ship hull surrounding the rooms: pointed bow, reinforced sides and engine stern.
 const minX=Math.min(...ps.map(p=>p.x))-cell*.67,maxX=Math.max(...ps.map(p=>p.x))+cell*.67;
 const minY=Math.min(...ps.map(p=>p.y))-cell*.72,maxY=Math.max(...ps.map(p=>p.y))+cell*.78;
 const mid=(minX+maxX)/2,half=(maxX-minX)/2;
 ctx.save();
 ctx.shadowColor='#0009';ctx.shadowBlur=18;ctx.fillStyle='#27343b';ctx.strokeStyle='#9aaeb3';ctx.lineWidth=5;
 ctx.beginPath();ctx.moveTo(mid,minY-cell*.55);ctx.lineTo(maxX,minY+cell*.25);ctx.lineTo(maxX+cell*.12,maxY-cell*.25);ctx.lineTo(mid+half*.72,maxY+cell*.48);ctx.lineTo(mid-half*.72,maxY+cell*.48);ctx.lineTo(minX-cell*.12,maxY-cell*.25);ctx.lineTo(minX,minY+cell*.25);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.shadowBlur=0;ctx.strokeStyle='#52656c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(mid,minY-cell*.38);ctx.lineTo(maxX-cell*.12,minY+cell*.34);ctx.lineTo(maxX-cell*.22,maxY-cell*.28);ctx.lineTo(mid+half*.64,maxY+cell*.34);ctx.lineTo(mid-half*.64,maxY+cell*.34);ctx.lineTo(minX+cell*.22,maxY-cell*.28);ctx.lineTo(minX+cell*.12,minY+cell*.34);ctx.closePath();ctx.stroke();
 // Engine block at the stern and navigation lights.
 ctx.fillStyle='#52636a';rr(ctx,mid-cell*.32,maxY+cell*.18,cell*.64,cell*.34,7);ctx.fill();
 ctx.fillStyle='#7bcfff';ctx.fillRect(mid-cell*.19,maxY+cell*.34,cell*.38,4);
 ctx.fillStyle='#d4e7f0';ps.forEach(p=>{ctx.beginPath();ctx.arc(p.x-cell*.34,p.y-cell*.31,2.2,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(p.x+cell*.34,p.y-cell*.31,2.2,0,Math.PI*2);ctx.fill();});
 ctx.restore();
 ctx.strokeStyle='#82949a';ctx.lineWidth=7;ps.forEach(p=>{if(p!==bridge){ctx.beginPath();ctx.moveTo(bridge.x,bridge.y);ctx.lineTo(p.x,p.y);ctx.stroke();}});
 ctx.strokeStyle='#34474f';ctx.lineWidth=3;ps.forEach(p=>{if(p!==bridge){ctx.beginPath();ctx.moveTo(bridge.x,bridge.y);ctx.lineTo(p.x,p.y);ctx.stroke();}});
 ps.forEach(p=>{const d=defs[p.type],s=cell*.72;ctx.fillStyle=selected===p.type?'#526b70':'#35454b';ctx.strokeStyle=selected===p.type?'#d4e7dc':'#9aadb0';ctx.lineWidth=selected===p.type?3:2;rr(ctx,p.x-s/2,p.y-s/2,s,s,5);ctx.fill();ctx.stroke();ctx.font=Math.floor(cell*.31)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(d.icon,p.x,p.y-3);ctx.font='8px system-ui';ctx.fillStyle='#e0e5df';ctx.fillText(d.name.split(' ')[0],p.x,p.y+s*.31);});
 state.crew.forEach((c,i)=>{const a=ps.find(p=>p.type===c.room)||bridge,b=ps.find(p=>p.type===c.target)||a;const t=Math.min(1,c.walk||0),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t+Math.sin(elapsed*5+i)*2;ctx.beginPath();ctx.fillStyle=c.species==='Людина'?'#76d9ff':'#b5a0ff';ctx.arc(x+(i%2?10:-10),y-27,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#07101e';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff';ctx.font='9px system-ui';ctx.fillText(c.name,x+(i%2?10:-10),y-39);});
 ctx.textAlign='left';ctx.textBaseline='alphabetic';
}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
function moveCrew(){const available=state.modules;state.crew.forEach(c=>{if(c.walk>0){c.walk=Math.max(0,c.walk-.018);if(!c.walk)c.room=c.target;return;}let choices=available.filter(x=>x!==c.room);if(!choices.length)return;let target;if(c.hunger>65&&available.includes('greenhouse'))target='greenhouse';else if(c.rest<30&&available.includes('habitat'))target='habitat';else if(c.role==='Інженер'&&available.includes('reactor'))target='reactor';else if(c.role==='Капітан')target='bridge';else target=choices[Math.floor(Math.random()*choices.length)];if(target!==c.room){c.target=target;c.walk=1;}});}
function frame(ts){if(!lastFrame)lastFrame=ts;const dt=Math.min(.05,(ts-lastFrame)/1000);lastFrame=ts;elapsed+=dt;moveTimer+=dt;if(moveTimer>4.5){moveCrew();moveTimer=0;}state.crew.forEach(c=>{if(c.walk>0)c.walk=Math.max(0,c.walk-dt*.65);if(c.walk===0)c.room=c.target;});draw();requestAnimationFrame(frame);}
function build(type){const d=defs[type];if(!afford(d.cost)){toast('Не вистачає ресурсів.');return;}if(state.modules.length>=18){toast('Досягнуто межі модулів цієї версії.');return;}pay(d.cost);state.modules.push(type);selected=type;log('збудовано модуль «'+d.name+'».');toast(d.name+' додано!');render();save(false);}
function nextDay(){
 state.day++;const n=counts();state.resources.energy=Math.min(999,state.resources.energy+8+(n.reactor||0)*18);state.resources.food=Math.min(999,Math.max(0,state.resources.food-state.crew.length*2)+(n.greenhouse||0)*12);state.resources.metal=Math.min(999,state.resources.metal+5);state.resources.data=Math.min(999,state.resources.data+(n.lab||0)*4);
 state.crew.forEach(c=>{c.hunger=Math.min(100,c.hunger+22);c.rest=Math.max(0,c.rest-14);c.mood=Math.max(0,Math.min(100,c.mood+(c.hunger>70?-12:2)+(c.rest<25?-10:0)));if(c.hunger>85){c.health=Math.max(50,c.health-5);log(c.name+' голодує — потрібні запаси їжі.');}if(c.rest<15)log(c.name+' дуже втомився.');if(c.room==='reactor'&&c.role==='Інженер')c.work++;});
 if(state.resources.food===0){state.hull=Math.max(55,state.hull-2);log('запаси їжі закінчуються.');}else log('екіпаж завершив робочий цикл; системи корабля працюють.');
 render();save(false);
}
const encounters=[
{title:'Сигнал лиха',text:'Малий транспортник дрейфує неподалік. На борту мандрівники просять допомоги.',run:()=>{if(state.crew.length<capacity()){state.crew.push({id:Date.now(),name:'Лея',role:'Механік',species:'Людина',health:100,mood:80,rest:80,hunger:15,room:'bridge',target:'bridge',work:0});state.resources.data+=5;log('врятовано Лею — вона приєдналася до екіпажу.');}else{state.resources.metal+=18;log('передали припаси й отримали метал.');}}}, 
{title:'Гість із Туманності',text:'До корабля наближається інопланетний човен. Пілот хоче познайомитися.',run:()=>{if(state.crew.length<capacity()){state.crew.push({id:Date.now(),name:'Ірі',role:'Дослідник',species:'Ауріанець',health:100,mood:85,rest:80,hunger:10,room:'lab',target:'lab',work:0});state.resources.data+=8;log('Ірі з народу ауріанців приєднався до команди.');}else{state.resources.data+=12;log('обмінялися знаннями з ауріанцем.');}}},
{title:'Старий супутник',text:'Сканери помітили покинутий науковий супутник.',run:()=>{state.resources.metal+=24;state.resources.data+=6;state.discovered++;log('знайдено метал і наукові дані на супутнику.');}},
{title:'Крижаний астероїд',text:'Поруч пролетів астероїд із замерзлими запасами води та органіки.',run:()=>{state.resources.food+=22;state.resources.metal+=8;log('зібрано припаси з крижаного астероїда.');}},
{title:'Невідомий сигнал',text:'Лабораторія зафіксувала дивний повторюваний сигнал.',run:()=>{state.resources.data+=15;state.discovered++;log('записано невідомий сигнал для дослідження.');}}
];
function explore(){if(state.resources.energy<15){toast('Для експедиції потрібно 15 енергії.');return;}if(!state.modules.includes('hangar')){$('eventTitle').textContent='Потрібен ангар';$('eventText').textContent='Побудуй ангар, щоб запускати шатл та досліджувати далекі сектори.';return;}state.resources.energy-=15;const e=encounters[Math.floor(Math.random()*encounters.length)];$('eventTitle').textContent=e.title;$('eventText').textContent=e.text;e.run();toast('Експедиція завершена.');render();save(false);}
function save(show=true){try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));if(show)toast('Прогрес збережено на цьому пристрої.');}catch(e){if(show)toast('Не вдалося зберегти гру.');}}
function load(){try{const v=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(v&&v.resources&&Array.isArray(v.modules)&&Array.isArray(v.crew)){state=v;normalize();return state;}}catch(e){}return fresh();}
function reset(){if(!confirm('Почати нову гру? Поточний прогрес буде замінено.'))return;state=fresh();selected='bridge';$('eventTitle').textContent='Тихий космос';$('eventText').textContent='Після аварії експедиційного корабля ти очолюєш маленький рятувальний корабель. Знайди людей, розширюй базу та побудуй новий дім серед зірок.';render();save(false);}
document.querySelectorAll('.buildCard').forEach(b=>b.addEventListener('click',()=>build(b.dataset.module)));
function zoomAt(factor,cx,cy){const old=view.zoom,next=Math.max(.55,Math.min(2.5,old*factor));const wx=(cx-view.x)/old,wy=(cy-view.y)/old;view.zoom=next;view.x=cx-wx*next;view.y=cy-wy*next;draw();}
function resetView(){view.zoom=1;view.x=0;view.y=0;draw();}
$('zoomIn').addEventListener('click',()=>{const r=canvas.getBoundingClientRect();zoomAt(1.2,r.width/2,r.height/2);});
$('zoomOut').addEventListener('click',()=>{const r=canvas.getBoundingClientRect();zoomAt(1/1.2,r.width/2,r.height/2);});
$('centerView').addEventListener('click',resetView);
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};else if(pointers.size===2){const a=[...pointers.values()];pinchStart={distance:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),zoom:view.zoom};drag=null;}});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const r=canvas.getBoundingClientRect();if(pointers.size===2&&pinchStart){const a=[...pointers.values()],dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),midX=(a[0].x+a[1].x)/2-r.left,midY=(a[0].y+a[1].y)/2-r.top;zoomAt(dist/pinchStart.distance,midX,midY);pinchStart.distance=dist;pinchStart.zoom=view.zoom;return;}if(drag&&drag.id===e.pointerId){const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;view.x+=dx;view.y+=dy;drag.lastX=e.clientX;drag.lastY=e.clientY;draw();}});
function endPointer(e){const wasDrag=drag&&drag.id===e.pointerId?drag.moved:false;if(drag&&drag.id===e.pointerId)drag=null;pointers.delete(e.pointerId);if(pointers.size<2)pinchStart=null;if(!wasDrag&&pointers.size===0){const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left-view.x)/view.zoom,y=(e.clientY-r.top-view.y)/view.zoom,ps=positions();let best=null,dist=Infinity;ps.forEach(p=>{const d=Math.hypot(x-p.x,y-p.y);if(d<dist){dist=d;best=p;}});if(best&&dist<42){selected=best.type;render();}}}
canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
const gameRoot=$('gameApp'),fsBtn=$('fullscreenBtn');
async function toggleFullscreen(){try{if(!document.fullscreenElement){if(gameRoot.requestFullscreen)await gameRoot.requestFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw new Error('fullscreen unavailable');if(screen.orientation&&screen.orientation.lock){try{await screen.orientation.lock('landscape');toast('Повний екран · горизонтальний режим увімкнено');}catch(e){toast('Повний екран увімкнено. Поверни телефон горизонтально.');}}else{toast('Повний екран увімкнено. Поверни телефон горизонтально.');}}else{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();await document.exitFullscreen();}}catch(e){toast('Не вдалося ввімкнути повний екран. Відкрий гру у Chrome та спробуй ще раз.');}}
fsBtn.addEventListener('click',toggleFullscreen);
document.addEventListener('fullscreenchange',()=>{fsBtn.textContent=document.fullscreenElement?'⤢':'⛶';fsBtn.title=document.fullscreenElement?'Вийти з повного екрана':'Повноекранний режим';setTimeout(()=>{draw();},100);});
$('eventBtn').addEventListener('click',nextDay);$('exploreBtn').addEventListener('click',explore);$('saveBtn').addEventListener('click',()=>save(true));$('resetBtn').addEventListener('click',reset);window.addEventListener('resize',draw);
state=load();render();requestAnimationFrame(frame);
})();