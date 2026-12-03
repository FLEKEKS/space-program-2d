(() => {
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
let W=0,H=0,dpr=1, last=0, running=false, crashed=false, landed=false;
let rocket, cameraY=0, stars=[];
const G=9.81, SCALE=0.095;
function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);stars=Array.from({length:100},()=>({x:Math.random()*W,y:Math.random()*H,s:Math.random()*1.5+.3,a:Math.random()*.6+.2}));}
function reset(){rocket={x:W*.5,y:0,vx:0,vy:0,angle:0,fuel:100,mass:1200,throttle:0,stage:1,engine:true,alt:0};cameraY=0;running=false;crashed=false;landed=false;$('throttle').value=0;$('status').textContent='НА СТАРТОВОМУ МАЙДАНЧИКУ';$('message').innerHTML='<b>ПЕРШИЙ ЗАПУСК</b><span>Увімкни двигун і спробуй вивести ракету в небо.</span>';updateHud();}
function updateHud(){$('alt').textContent=Math.max(0,Math.round(rocket.alt)).toLocaleString('uk-UA')+' м';$('vel').textContent=Math.round(Math.hypot(rocket.vx,rocket.vy))+' м/с';$('fuel').textContent=Math.round(rocket.fuel)+'%';$('fuelbar').style.width=rocket.fuel+'%';$('thrust').textContent=Math.round(rocket.throttle)+'%';}
function drawRocket(x,y,a,flame){ctx.save();ctx.translate(x,y);ctx.rotate(a);if(flame){ctx.fillStyle='#ffb34d';ctx.beginPath();ctx.moveTo(-7,18);ctx.lineTo(0,18+12+Math.random()*9);ctx.lineTo(7,18);ctx.fill();ctx.fillStyle='#fff0a5';ctx.beginPath();ctx.moveTo(-3,18);ctx.lineTo(0,25+Math.random()*8);ctx.lineTo(3,18);ctx.fill();}
ctx.fillStyle='#d9e5f5';ctx.beginPath();ctx.moveTo(0,-28);ctx.lineTo(8,-12);ctx.lineTo(7,17);ctx.lineTo(-7,17);ctx.lineTo(-8,-12);ctx.closePath();ctx.fill();
ctx.fillStyle='#e65c65';ctx.beginPath();ctx.moveTo(0,-28);ctx.lineTo(8,-12);ctx.lineTo(-8,-12);ctx.closePath();ctx.fill();
ctx.fillStyle='#4d83b8';ctx.fillRect(-5,-7,10,7);ctx.fillStyle='#e65c65';ctx.beginPath();ctx.moveTo(-7,8);ctx.lineTo(-15,19);ctx.lineTo(-7,16);ctx.fill();ctx.beginPath();ctx.moveTo(7,8);ctx.lineTo(15,19);ctx.lineTo(7,16);ctx.fill();ctx.fillStyle='#879bb8';ctx.fillRect(-5,17,10,4);ctx.restore();}
function draw(){ctx.clearRect(0,0,W,H);let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#071022');sky.addColorStop(.7,'#132e4b');sky.addColorStop(1,'#a6b9bd');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
stars.forEach(s=>{ctx.globalAlpha=s.a;ctx.fillStyle='#fff';ctx.fillRect(s.x,s.y, s.s,s.s);});ctx.globalAlpha=1;
const groundY=H-65+cameraY;ctx.fillStyle='#243d35';ctx.fillRect(0,groundY,W,H-groundY+100);ctx.fillStyle='#75946a';ctx.fillRect(0,groundY,W,4);
ctx.fillStyle='#b5c6d4';ctx.fillRect(W*.5-2,groundY-42,4,42);ctx.fillRect(W*.5-26,groundY-7,52,7);
let ry=groundY-32-rocket.alt*SCALE+cameraY*.0;let rx=rocket.x;
if(rocket.alt>H*3)ry=H*.55;
drawRocket(rx,ry,rocket.angle,running&&!crashed&&rocket.throttle>0&&rocket.fuel>0);
if(rocket.alt>150){ctx.strokeStyle='#b8d9f5';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(rx,ry+25);ctx.lineTo(rx-rocket.vx*1.5,ry+25+Math.min(100,rocket.vy*.25));ctx.stroke();ctx.setLineDash([]);}
ctx.fillStyle='#d5e2ef';ctx.font='10px system-ui';ctx.fillText('ЗЕМЛЯ · АТМОСФЕРА',12,H-75);
}
function step(dt){if(running&&!crashed&&!landed){let t=rocket.throttle/100;let burn=t*dt*(rocket.stage===1?.8:0);rocket.fuel=Math.max(0,rocket.fuel-burn);if(rocket.fuel<=0)rocket.throttle=0;
let thrust=rocket.engine&&rocket.fuel>0?t*24000:0;let accel=thrust/rocket.mass;
rocket.vx+=Math.sin(rocket.angle)*accel*dt;rocket.vy+=(-Math.cos(rocket.angle)*accel+G)*dt;
let drag=Math.max(0,1-Math.hypot(rocket.vx,rocket.vy)*.00035*dt);rocket.vx*=drag;rocket.vy*=drag;
rocket.x+=rocket.vx*dt;rocket.alt=Math.max(0,rocket.alt-rocket.vy*dt);
if(rocket.x<18){rocket.x=18;rocket.vx=Math.abs(rocket.vx)*.4}if(rocket.x>W-18){rocket.x=W-18;rocket.vx=-Math.abs(rocket.vx)*.4}
if(rocket.alt<=0){rocket.alt=0;if(Math.abs(rocket.vy)<12&&Math.abs(rocket.angle)<.25){landed=true;$('status').textContent='ПОСАДКА УСПІШНА';$('message').innerHTML='<b>М’ЯКА ПОСАДКА!</b><span>Чудова робота. Можеш спробувати ще раз.</span>';}else{crashed=true;$('status').textContent='АВАРІЯ';$('message').innerHTML='<b>РАКЕТА ВТРАТИЛА КЕРОВАНІСТЬ</b><span>Спробуй плавніше керувати нахилом і тягою.</span>';}}
if(rocket.alt>0)$('status').textContent='ПОЛІТ · СТУПІНЬ '+rocket.stage;
updateHud();}}
function loop(ts){let dt=Math.min((ts-last)/1000||0,.04);last=ts;step(dt);draw();requestAnimationFrame(loop);}
function holdButton(id,fn){let el=$(id),active=false;const start=e=>{e.preventDefault();active=true;fn(true)},end=e=>{e.preventDefault();active=false;fn(false)};el.addEventListener('pointerdown',start);['pointerup','pointercancel','pointerleave'].forEach(n=>el.addEventListener(n,end));return()=>active;}
let l=false,r=false;holdButton('left',v=>l=v);holdButton('right',v=>r=v);
function steerLoop(){if(running&&!crashed&&!landed){if(l)rocket.angle=Math.max(-1.35,rocket.angle-0.018);if(r)rocket.angle=Math.min(1.35,rocket.angle+0.018);}requestAnimationFrame(steerLoop);}
$('throttle').addEventListener('input',e=>{rocket.throttle=+e.target.value;updateHud();});
$('launch').addEventListener('click',()=>{if(!crashed&&!landed){running=true;if(rocket.fuel>0)rocket.throttle=Math.max(rocket.throttle,65);$('throttle').value=rocket.throttle;$('message').innerHTML='<b>ДВИГУН УВІМКНЕНО</b><span>Керуй нахилом і стеж за паливом.</span>';updateHud();}});
$('stage').addEventListener('click',()=>{if(rocket.stage===1&&rocket.alt>100){rocket.stage=2;rocket.mass=700;rocket.engine=true;rocket.fuel=Math.max(rocket.fuel,45);$('status').textContent='ВІДДІЛЕННЯ СТУПЕНЯ';$('message').innerHTML='<b>СТУПІНЬ ВІДДІЛЕНО</b><span>Друга ступінь готова до роботи.</span>';}});
$('reset').addEventListener('click',reset);
window.addEventListener('resize',()=>{resize();reset();});
resize();reset();requestAnimationFrame(loop);requestAnimationFrame(steerLoop);
})();