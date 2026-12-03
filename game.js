(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('shipCanvas');
  const ctx = canvas.getContext('2d');
  const SAVE_KEY = 'frogSwampSpaceEmpireV02';
  const definitions = {
    bridge:{name:'Командний місток',desc:'Центр керування кораблем. Тут почалася твоя експедиція.',icon:'🧭',cost:{},beds:0,kind:'bridge'},
    habitat:{name:'Житловий блок',desc:'Додаткові каюти для людей та гостей з інших світів.',icon:'🛏️',cost:{metal:35,energy:15},beds:4,kind:'habitat'},
    greenhouse:{name:'Оранжерея',desc:'Вирощує свіжу їжу в контрольованому середовищі.',icon:'🌱',cost:{metal:30,energy:20},food:12,kind:'greenhouse'},
    reactor:{name:'Реактор',desc:'Допомагає кораблю забезпечувати себе енергією.',icon:'⚡',cost:{metal:45,data:5},energy:18,kind:'reactor'},
    lab:{name:'Лабораторія',desc:'Досліджує незнайомі форми життя та космічні знахідки.',icon:'🔬',cost:{metal:40,energy:25},data:4,kind:'lab'},
    medbay:{name:'Медичний блок',desc:'Місце для відпочинку та відновлення здоров’я екіпажу.',icon:'🩺',cost:{metal:35,food:10},heal:1,kind:'medbay'},
    hangar:{name:'Ангар',desc:'Малий шатл для далеких експедицій та рятувальних місій.',icon:'🛸',cost:{metal:55,energy:30},kind:'hangar'}
  };
  const layouts = {
    bridge:[0,0], habitat:[-1,0], greenhouse:[1,0], reactor:[0,-1], lab:[-1,-1], medbay:[1,-1], hangar:[0,1]
  };
  let state;
  let selected = 'bridge';
  let toastTimer;
  const freshState = () => ({day:1,resources:{energy:120,metal:100,food:80,data:0},crew:[{name:'Міра',role:'Капітан',species:'Людина'},{name:'Остап',role:'Інженер',species:'Людина'}],modules:['bridge','habitat','greenhouse','reactor'],hull:100,visitors:0,discovered:0,storyStep:0,log:['День 1: експедиція починається.','Міра та Остап перевірили системи корабля.']});
  function addLog(message){state.log.unshift(`День ${state.day}: ${message}`);state.log=state.log.slice(0,12);renderLog();}
  function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300);}
  function moduleCounts(){return state.modules.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{});}
  function capacity(){return 2+(moduleCounts().habitat||0)*4;}
  function canAfford(cost){return Object.entries(cost).every(([k,v])=>state.resources[k]>=v);}
  function pay(cost){Object.entries(cost).forEach(([k,v])=>state.resources[k]-=v);}
  function renderLog(){$('log').innerHTML=state.log.map(line=>`<p>${escapeHtml(line)}</p>`).join('');}
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function render(){
    $('dayLabel').textContent=`ДЕНЬ ${state.day}`;
    for(const k of ['energy','metal','food','data'])$(k).textContent=state.resources[k];
    $('crewCount').textContent=`${state.crew.length} / ${capacity()}`;
    $('bedsCount').textContent=capacity();
    $('hullCount').textContent=`${state.hull}%`;
    $('shipLevel').textContent=`РІВЕНЬ ${1+Math.floor((state.modules.length-4)/3)} · ${state.modules.length} МОДУЛІВ`;
    $('selectedName').textContent=definitions[selected].name;
    $('selectedDesc').textContent=definitions[selected].desc;
    $('selectedMeta').textContent=selected==='bridge'?'Основний модуль':`Побудовано: ${moduleCounts()[selected]||0}`;
    document.querySelectorAll('.buildCard').forEach(btn=>{const d=definitions[btn.dataset.module];btn.disabled=!canAfford(d.cost);});
    renderLog();drawShip();
  }
  function drawShip(){
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    if(!rect.width||!rect.height)return;
    canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const w=rect.width,h=rect.height;ctx.clearRect(0,0,w,h);
    let seed=37;const rand=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
    for(let i=0;i<95;i++){const x=rand()*w,y=rand()*h,r=rand()*1.2+.25;ctx.globalAlpha=.25+rand()*.55;ctx.fillStyle='#d8e8ff';ctx.fillRect(x,y,r,r);}ctx.globalAlpha=1;
    const cell=Math.min(74,(w-28)/3.6,(h-35)/3.4),cx=w/2,cy=h/2;
    const coords=state.modules.map((type,index)=>{const base=layouts[type]||[0,0];let duplicate=state.modules.slice(0,index).filter(x=>x===type).length;let dx=base[0],dy=base[1];if(duplicate){const shifts=[[1,1],[-1,1],[1,-1],[-1,-1],[2,0],[0,2]];dx+=shifts[(duplicate-1)%shifts.length][0];dy+=shifts[(duplicate-1)%shifts.length][1];}return {type,x:cx+dx*cell,y:cy+dy*cell};});
    ctx.strokeStyle='#365579';ctx.lineWidth=4;ctx.lineCap='round';
    const bridge=coords.find(m=>m.type==='bridge');coords.forEach(m=>{if(m!==bridge){ctx.beginPath();ctx.moveTo(bridge.x,bridge.y);ctx.lineTo(m.x,m.y);ctx.stroke();}});
    coords.forEach((m,i)=>{
      const d=definitions[m.type],size=cell*.72,active=selected===m.type;
      ctx.fillStyle=active?'#244a68':'#142640';ctx.strokeStyle=active?'#8edaff':'#55779d';ctx.lineWidth=active?3:2;
      roundRect(ctx,m.x-size/2,m.y-size/2,size,size,10);ctx.fill();ctx.stroke();
      ctx.font=`${Math.floor(cell*.31)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(d.icon,m.x,m.y-3);
      ctx.font='8px system-ui';ctx.fillStyle='#b9cce4';ctx.fillText(d.name.split(' ')[0],m.x,m.y+size*.31);
    });
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }
  function roundRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function build(type){const d=definitions[type];if(!canAfford(d.cost)){toast('Не вистачає ресурсів для будівництва.');return;}if(state.modules.length>=12){toast('Досягнуто межі модулів першої версії.');return;}pay(d.cost);state.modules.push(type);selected=type;addLog(`збудовано модуль «${d.name}».`);toast(`${d.name} додано до корабля!`);render();save(false);}
  function nextDay(){state.day++;const counts=moduleCounts();state.resources.energy=Math.min(999,state.resources.energy+8+(counts.reactor||0)*18);state.resources.food=Math.min(999,state.resources.food- Math.min(state.resources.food,Math.max(0,state.crew.length*2))+(counts.greenhouse||0)*12);state.resources.metal=Math.min(999,state.resources.metal+5);state.resources.data=Math.min(999,state.resources.data+(counts.lab||0)*4);
    if(state.resources.food===0){state.hull=Math.max(55,state.hull-2);addLog('запаси їжі закінчуються. Потрібна оранжерея або нові припаси.');}
    else addLog('системи корабля завершили щоденний цикл.');
    render();save(false);
  }
  const encounters=[
    {title:'Сигнал лиха',text:'Малий транспортник дрейфує неподалік. На борту двоє мандрівників просять допомоги.',run:()=>{if(state.crew.length<capacity()){state.crew.push({name:'Лея',role:'Механік',species:'Людина'});state.resources.data+=5;addLog('врятовано Лею — тепер вона допомагатиме екіпажу.');toast('До екіпажу приєдналася Лея!');}else{state.resources.metal+=18;addLog('передали транспортнику припаси, натомість отримали метал.');toast('Отримано 18 металу.');}}},
    {title:'Гість із Туманності',text:'До корабля наближається невеликий інопланетний човен. Його пілот хоче познайомитися.',run:()=>{if(state.crew.length<capacity()){state.crew.push({name:'Ірі',role:'Дослідник',species:'Ауріанець'});state.resources.data+=8;addLog('Ірі з народу ауріанців приєднався до нашої команди.');toast('Новий прибулець у команді!');}else{state.resources.data+=12;addLog('обмінялися знаннями з ауріанцем.');toast('Отримано 12 даних.');}}},
    {title:'Старий супутник',text:'Сканери помітили покинутий науковий супутник. Усередині залишилися корисні матеріали.',run:()=>{state.resources.metal+=24;state.resources.data+=6;state.discovered++;addLog('знайдено метал і наукові дані на покинутому супутнику.');toast('Знахідка: +24 металу, +6 даних.');}},
    {title:'Крижаний астероїд',text:'Поруч пролетів астероїд із замерзлими запасами води та органічних речовин.',run:()=>{state.resources.food+=22;state.resources.metal+=8;addLog('зібрано припаси з крижаного астероїда.');toast('Отримано +22 їжі та +8 металу.');}},
    {title:'Невідомий сигнал',text:'Лабораторія зафіксувала дивний повторюваний сигнал. Його походження поки невідоме.',run:()=>{state.resources.data+=15;state.discovered++;addLog('записано невідомий сигнал для майбутнього дослідження.');toast('Отримано +15 наукових даних.');}}
  ];
  function explore(){if(state.resources.energy<15){toast('Для експедиції потрібно 15 енергії.');return;}if(!state.modules.includes('hangar')){toast('Спочатку побудуй ангар для шатла.');$('eventTitle').textContent='Потрібен ангар';$('eventText').textContent='Побудуй ангар, щоб запускати малі шатли та досліджувати далекі сектори.';return;}state.resources.energy-=15;const e=encounters[Math.floor(Math.random()*encounters.length)];$('eventTitle').textContent=e.title;$('eventText').textContent=e.text;e.run();render();save(false);}
  function save(show=true){try{localStorage.setItem(SAVE_KEY,JSON.stringify(state));if(show)toast('Прогрес збережено на цьому пристрої.');}catch(e){if(show)toast('Не вдалося зберегти прогрес у браузері.');}}
  function load(){try{const raw=localStorage.getItem(SAVE_KEY);if(raw){const parsed=JSON.parse(raw);if(parsed&&parsed.resources&&Array.isArray(parsed.modules)&&Array.isArray(parsed.crew))return parsed;}}catch(e){}return freshState();}
  function reset(){if(!confirm('Почати нову гру? Поточний локальний прогрес буде замінено.'))return;state=freshState();selected='bridge';$('eventTitle').textContent='Тихий космос';$('eventText').textContent='Після аварії експедиційного корабля ти очолюєш маленький рятувальний корабель. Знайди людей, розширюй базу та побудуй новий дім серед зірок.';save(false);render();toast('Нова експедиція почалася!');}
  document.querySelectorAll('.buildCard').forEach(btn=>btn.addEventListener('click',()=>build(btn.dataset.module)));
  $('shipCanvas').addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),cell=Math.min(74,(r.width-28)/3.6,(r.height-35)/3.4),cx=r.width/2,cy=r.height/2;let best=null,dist=Infinity;state.modules.forEach(type=>{const p=layouts[type]||[0,0],d=Math.hypot(e.clientX-r.left-(cx+p[0]*cell),e.clientY-r.top-(cy+p[1]*cell));if(d<dist){dist=d;best=type;}});if(best&&dist<cell*.55){selected=best;render();}});
  $('eventBtn').addEventListener('click',nextDay);$('exploreBtn').addEventListener('click',explore);$('saveBtn').addEventListener('click',()=>save(true));$('resetBtn').addEventListener('click',reset);
  window.addEventListener('resize',drawShip);
  state=load();render();
})();
