'use strict';
const app=$('app'),canvas=$('game'),g=canvas.getContext('2d'),art=new Image();
art.src='stages.webp';
const TAU=Math.PI*2,{sin,cos,abs,min,max,round,hypot,atan2,floor}=Math,clamp=(n,a,b)=>min(b,max(a,n)),rnd=(a,b)=>a+Math.random()*(b-a);
const names=['CINDER VALE','NEON DIVIDE','THE FOUNDRY'],titans=['IRON MAW','STORM WING','SOL ENGINE'],gear=['PULSE','SCATTER','LANCE','SWARM','REPAIR'],colors=['#4efbff','#ffc131','#b3ff51','#fb89ff','#61ff9e'];
let W=480,H=270,ground=219,mode='home',touch=location.search.includes('touch=1')||matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
let stage=0,points=0,high=0,combo=0,comboTime=0,kills=0,clock=0,age=0,cam=0,limit=0,gate=0,autoFire=false,lock=null,waves=[],retryGear=0,checkpoint=0,saveScore=0,saveKills=0,p,boss=null;
let enemies=[],level=[],queue=[],bullets=[],items=[],dust=[],pops=[],traps=[],shock=0,red=0,banner='',bannerTime=0,fin=0,muted=false;
try{high=Number(localStorage.emberBest)||0;muted=localStorage.emberMute==='1'}catch{}
const score=n=>String(n).padStart(6,'0');
$('high').textContent=score(high);
function resize(){canvas.dataset.still='';
 let r=$('world').getBoundingClientRect();
 W=clamp(round(H*r.width/r.height),402,600);canvas.width=W;canvas.height=H;g.imageSmoothingEnabled=false;
 $('sparks').width=innerWidth/2;$('sparks').height=innerHeight/2;
 if(p){limit=gate+480-W;if(boss){cam=limit;p.x=clamp(p.x,cam+16,cam+W-20);boss.x=cam+W-83;}else cam=clamp(p.x-W*.32,0,limit)}
}
app.classList.toggle('touch',touch);window.addEventListener('resize',resize);resize();
let ac,vol,noise,beat=0,next=0;
function audioOn(){
 if(muted)return;
 try{
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();vol=ac.createGain();vol.gain.value=.38;vol.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*.6,ac.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=rnd(-1,1)}
 if(ac.state==='suspended')ac.resume();
 }catch{}
}
function tone(f,end,d,v=.1,w='square',t=0){
 if(!ac||muted||ac.state!=='running')return;
 let a=ac.createGain(),s=w==='noise'?ac.createBufferSource():ac.createOscillator(),now=t||ac.currentTime;
 if(w==='noise')s.buffer=noise;else{s.type=w;s.frequency.setValueAtTime(f,now);s.frequency.exponentialRampToValueAtTime(end,now+d)}
 a.gain.setValueAtTime(.001,now);a.gain.linearRampToValueAtTime(v,now+.005);a.gain.exponentialRampToValueAtTime(.0001,now+d);
 s.connect(a);a.connect(vol);s.start(now);s.stop(now+d+.01);
}
function boom(big=false){tone(135,22,big?.55:.22,big?.45:.24,'triangle');tone(1,1,big?.5:.15,big?.24:.12,'noise')}
function chime(){[523,659,784,1047].forEach((f,i)=>tone(f,f,.24,.1,'square',(ac?.currentTime||0)+i*.075))}
function music(){
 if(!ac||muted||mode!=='game')return;
 if(next<ac.currentTime)next=ac.currentTime;
 while(next<ac.currentTime+.09){
 let i=beat%16,b=floor(beat/16)%4,f=[55,43.65,49,41.2][b]*[1,1.122,1.059][stage];
 if(i%4===0||i===10)tone(135,30,.21,.34,'sine',next);
 if(i%8===4)tone(1,1,.13,.105,'noise',next);
 if(i%2||boss)tone(1,1,.043,.023,'noise',next);
 if([0,2,3,6,8,10,11,14].includes(i))tone(f*(i===3?2:1),f,.18,.115,'sawtooth',next);
 let n=[0,7,12,15,12,7,10,7,0,7,12,19,15,12,7,10][i],v=4*f*2**(n/12);
 if(beat>=16&&(i%2===0||boss))tone(v,v,.17,.05,'triangle',next);
 beat++;next+=boss?.094:.114-stage*.005;
 }}
function icon(id,name,label){$(id).querySelector('use').setAttribute('href','#'+name);$(id).ariaLabel=label;$(id).title=label}
function soundUI(){icon('sound',muted?'muted':'volume',muted?'Enable sound':'Mute')}
soundUI();$('sound').onclick=()=>{muted=!muted;if(ac)vol.gain.value=muted?0:.38;audioOn();soundUI();tone(650,950,.14);try{localStorage.emberMute=+muted}catch{}};
if(!document.fullscreenEnabled&&!document.documentElement.webkitRequestFullscreen)$('expandBtn').style.display='none';
$('expandBtn').onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
else await (app.requestFullscreen||app.webkitRequestFullscreen).call(app)}catch{}};
function fs(){let a=!!(document.fullscreenElement||document.webkitFullscreenElement);icon('expandBtn',a?'shrink':'expand',a?'Exit fullscreen':'Fullscreen');resize()}
document.addEventListener('fullscreenchange',fs);document.addEventListener('webkitfullscreenchange',fs);
const keys=new Set(),held=new Set();let sx=0,sy=0,stickId=null,jumpBuf=0,wantDash=false,previous='',lastTap=0;
function release(){keys.clear();held.clear();sx=sy=jumpBuf=0;stickId=null;wantDash=false;$('stick').firstChild.style.transform='';document.querySelectorAll('.pressed').forEach(x=>x.classList.remove('pressed'))}
function state(s){canvas.dataset.still='';mode=s;app.dataset.mode=s;release();$('overlay').hidden=['home','game'].includes(s);document.activeElement?.blur()}
function buttonSet(k,h,html,actions){
 $('kicker').textContent=k;$('heading').textContent=h;$('info').innerHTML=html;$('actions').replaceChildren();
 actions.forEach(([name,fn],i)=>{let b=document.createElement('button');b.textContent=name;if(!i)b.className='main';b.onclick=()=>{audioOn();tone(350,750,.11);fn()};$('actions').append(b)})
}
function home(){saveBest();state('home');$('high').textContent=score(high);boss=null;p=null}
function help(){
 previous=mode;state('help');
 let labels=touch?['Left stick','Hold bolt','Double chevron x2','Side chevron','Pause icon']:['WASD / Arrows','Hold J / X','Space / Z twice','Shift / K','P / Esc'];
 if(touch)labels[2]='Tap jump twice';
 let table=['Move + aim','Fire','Double jump','Dash','Pause'].map((s,i)=>'<div>'+s+'<b>'+labels[i]+'</b></div>').join('');
 buttonSet('FIELD MANUAL','How to play',table+'<p>Advance right and destroy the three guardians. Hold fire for assisted aim.'+(touch?' Tap AUTO to keep firing while you jump.':'')+' Aim up or down for manual shots. Dash through enemy fire when the blue bar is full. Collect glowing upgrades and green repairs.</p>',[['Back',previous==='pause'?pauseMenu:home]]);
}
function pauseMenu(){state('pause');buttonSet('SECTOR 0'+(stage+1)+' / '+names[stage],'Paused','SCORE '+score(points),[['Resume',resume],['How to play',help],['Title screen',home]])}
function resume(){state('game');audioOn();next=0}
function pause(){if(mode==='game'&&!fin)pauseMenu();else if(mode==='pause')resume()}
$('how').onclick=help;$('start').onclick=start;$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='game'&&!fin)pause()});window.addEventListener('blur',()=>{release();if(mode==='game'&&!fin)pause()});
window.addEventListener('keydown',e=>{
 let k=e.code;if(e.metaKey||e.ctrlKey||e.altKey)return;
 if((k==='Enter'||k==='Space')&&document.activeElement.tagName==='BUTTON')return;
 if(['Space','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].includes(k))e.preventDefault();
 if(e.repeat)return;
 if(k==='KeyM')$('sound').click();
 if(k==='Escape'||k==='KeyP'){if(mode==='help')$('actions').firstChild.click();else pause();return}
 if(mode!=='game'){if(k==='Enter'||k==='Space'){if(mode==='home')start();else $('actions').firstChild?.click()}return}
 keys.add(k);if(['Space','KeyZ'].includes(k))jumpBuf=.14;if(['ShiftLeft','ShiftRight','KeyK','KeyC'].includes(k))wantDash=true;
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){touch=true;app.classList.add('touch')}},{capture:true});
function autoUI(){
 $('auto').textContent=autoFire?'AUTO ON':'AUTO OFF';$('auto').setAttribute('aria-pressed',String(autoFire))
}
$('auto').onclick=()=>{autoFire=!autoFire;autoUI();tone(300,660,.14)};
autoUI();
document.addEventListener('contextmenu',e=>e.preventDefault());
for(let id of ['fire','jump','dash']){
 let b=$(id);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');held.add(id);if(id==='jump')jumpBuf=.15;if(id==='dash')wantDash=true};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{held.delete(id);b.classList.remove('pressed')};
}
let stick=$('stick');
function axis(e){
 if(e.pointerId!==stickId)return;
 let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=max(r.width*.31,hypot(x,y));sx=x/d;sy=y/d;
 stick.firstChild.style.transform='translate('+sx*r.width*.28+'px,'+sy*r.width*.28+'px)';
}
stick.onpointerdown=e=>{e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(stickId);axis(e)};stick.onpointermove=axis;
stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===stickId){stickId=null;sx=sy=0;stick.firstChild.style.transform=''}};
const down=(...a)=>a.some(k=>keys.has(k));
function start(){audioOn();points=stage=kills=checkpoint=saveScore=saveKills=0;loadLevel();chime()}
function loadLevel(){
 state('game');clock=combo=comboTime=shock=red=fin=beat=next=0;points=saveScore;kills=saveKills;
 gate=4800+stage*720;limit=gate+480-W;
 p={x:checkpoint===gate?limit+W*.315:checkpoint+(touch?W*.303:65),y:ground,vx:0,vy:0,face:1,angle:0,hp:6,inv:1.7,cd:0,dash:0,gun:0,ammo:0,fire:0,jumps:0,land:true,t:0};
 cam=clamp(checkpoint,0,limit);boss=null;lock=null;waves=[1120,2750,4250].slice(0,stage===0?2:3).filter(x=>x>checkpoint);
 if(checkpoint===gate){p.gun=retryGear||stage+1;p.ammo=100}enemies=[];queue=[];bullets=[];dust=[];items=[];level=[];traps=[];pops=[];
 for(let i=0;i<gate/480;i++){
 let x=i*480,pattern=(i+stage*2)%5;
 for(let [a,y,w] of [
 [[165,159,114],[340,108,100]],
 [[35,164,146],[228,112,112],[385,160,79]],
 [[74,148,100],[205,159,94],[350,98,124]],
 [[45,171,85],[165,121,125],[318,151,110]],
 [[10,113,98],[146,167,120],[302,118,130]]
 ][pattern])level.push({x:x+a,y,w});
 if(i>=1&&i<floor(gate/480)-1)traps.push({x:x+[264,335,109,149,284][pattern],w:33+stage*4});
 }
 level.push({x:gate+55,y:154,w:95},{x:gate+223,y:121,w:84});
 const sets=[['trooper','fly','trooper','turret','fly','runner','trooper','hopper','fly','tank'],['fly','trooper','runner','hopper','turret','tank','fly','runner','fly','tank'],['tank','fly','runner','trooper','hopper','fly','turret','runner','tank','fly','hopper']];
 let a=sets[stage];
 for(let i=0,x=310;x<gate-90;i++,x+=Math.floor((134-stage*12)+sin(i*11)*31)){
 let type=a[i%a.length];if(x<checkpoint+125||checkpoint&&x<p.x+75)continue;
 let ledge=level.find(q=>q.x<=x&&x<q.x+q.w);
 queue.push({x,type,y:type==='fly'?94+(i*31)%53:ledge&&['trooper','turret'].includes(type)&&i%3!==0?ledge.y:ground});
 if(i>2&&i%5===3)queue.push({x:x+26,type:'fly',y:85});
 if(i>4&&i%8===0)queue.push({x:x+40,type:'runner',y:ground,behind:true});
 }
 for(let i=0,x=255;x<gate;x+=400,i++)if(x>checkpoint)items.push({x,y:i%4===2?156:ground-16,t:i%3===2?4:1+((i+stage+floor(i/3))%3)});
 items.push({x:gate+21,y:ground-20,t:4},{x:gate+90,y:138,t:stage+1});
 notice(checkpoint?'CHECKPOINT':'0'+(stage+1)+' / '+names[stage],1.75);
}
function notice(s,time=1.3){banner=s;bannerTime=time}
function saveBest(){high=max(points,high);try{localStorage.emberBest=high}catch{}}
function stats(){return '<div>Score <b>'+score(points)+'</b></div><div>Enemies down <b>'+kills+'</b></div><div>High score <b>'+score(high)+'</b></div>'}
function over(){
 saveBest();state('over');tone(270,42,.87,.22,'sawtooth');
 buttonSet('SECTOR 0'+(stage+1)+' / '+names[stage],'Signal lost',stats(),[['Retry checkpoint',loadLevel],['Title screen',home]])
}
function clearStage(){
 saveBest();state('clear');let won=stage===2;
 buttonSet(won?'ALL THREE SECTORS CLEAR':'GUARDIAN DEFEATED',won?'Mission complete':'Sector clear',stats(),[[won?'Play again':'Next sector',won?start:()=>{stage++;checkpoint=0;saveScore=points;saveKills=kills;loadLevel();chime()}],['Title screen',home]]);
}
function fx(x,y,c,n=6,v=90){
 for(let i=0;i<n;i++){let a=rnd(0,TAU),u=rnd(.1,1)*v;dust.push({x,y,vx:cos(a)*u,vy:sin(a)*u-22,c:i%4?c:'#fff8be',t:rnd(.12,.42),s:rnd(1,3.5)})}
}
function blast(x,y,big){
 fx(x,y,'#ff7624',big?32:13,big?180:106);pops.push({x,y,t:.32,big});shock=max(shock,big?3:1.2);boom(big)
}
function hurt(){
 if(p.inv>0||p.dash>0||fin)return;
 p.hp--;p.inv=1.55;combo=0;shock=3;red=.28;tone(280,65,.28,.21,'sawtooth');fx(p.x,p.y-15,'#51faff',14);
 if(p.hp<=0){blast(p.x,p.y-15,true);fin=-.61}
}
function spawn(q){
 let type=q.type,fly=type==='fly',tank=type==='tank',run=type==='runner',x=q.behind?cam-12:q.x;
 enemies.push({x,y:q.y,base:q.y,type,h:tank?27:fly?15:run?16:22,w:tank?18:fly?13:9,hp:({fly:2,trooper:3,turret:5,tank:8,runner:2,hopper:4})[type],t:0,flash:0,dir:q.behind?1:-1,fire:rnd(.55,1.12),id:rnd(0,6),burst:0});
}
function fight(){
 boss={x:cam+W-73,y:ground,base:ground,h:76,w:39,hp:78+24*stage,t:0,fire:1.45,flash:0,cycle:0,type:'boss',ray:0};
 boss.max=boss.hp;enemies.push(boss);if(checkpoint!==gate){retryGear=p.gun||stage+1;checkpoint=gate;saveScore=points;saveKills=kills;}notice(titans[stage],1.2);tone(150,55,.8,.28,'sawtooth')
}
function projectile(x,y,a,s,friend=false,t=0){
 bullets.push({x,y,vx:cos(a)*s,vy:sin(a)*s,t,friend,life:friend?1.45:5,hit:new Set()})
}
function aim(x,y){return atan2(p.y-14-y,p.x-x)}
function spread(x,y,a,s,count,step){
 for(let i=0;i<count;i++)projectile(x,y,a+(i-(count-1)/2)*step,s);
 tone(360,130,.13,.035,'sawtooth')
}
function guardian(e,dt){
 let hot=e.hp<e.max*.5;
 e.y=stage===0?ground:stage===1?157+sin(e.t*2)*49:166+cos(e.t*1.6)*47;
 e.x=cam+W-76+sin(e.t*1.6)*(stage?30:14);
 const x=e.x-23,y=e.y-36;
 if(e.ray>0){
 let last=e.ray;e.ray-=dt;
 if(last>.31&&e.ray<=.31){tone(800,36,.37,.25,'sawtooth');shock=2}
 if(e.ray<.31&&abs(p.y-14-e.line)<14&&p.x<e.x)hurt();
 }
 if(e.fire>0)return;
 let i=e.cycle++;e.fire=(hot?.82:1.06)-.07*stage;
 if(i%4===2){e.ray=1.15;e.line=clamp(p.y-14,65,ground-10);e.fire=1.55;tone(280,870,.77,.06);return}
 if(i%4===3){
 if(stage===1||hot)spawn({x:e.x-10,y:90,type:'fly'});
 if(stage!==1)spawn({x:e.x-19,y:ground,type:'runner'});
 }
 if(stage===0)spread(x,y,aim(x,y),hot?114:95,i%2?5:3,.24);
 else if(stage===1)spread(x,y,Math.PI-.26+sin(i)*.34,114,hot?10:8,.28);
 else{spread(x,y,aim(x,y),126,5,.27);spread(x,y,Math.PI+sin(i)*.45,74,9,.32)}
}
function updateEnemy(e,dt){
 e.t+=dt;e.fire-=dt;e.flash-=dt;
 if(e===boss){guardian(e,dt);return}
 let dx=p.x-e.x,old=e.dir;
 if(e.type!=='runner')e.dir=dx<0?-1:1;
 switch(e.type){
 case 'fly':e.x-=dt*(40+stage*8);e.y=e.base+sin(e.t*3+e.id)*23;break;
 case 'runner':e.x+=dt*e.dir*(89+stage*10);return;
 case 'hopper':e.x+=dt*e.dir*47;e.y=ground-abs(sin(e.t*2.5))*84;break;
 case 'trooper':case 'tank':if(abs(dx)>115&&e.base===ground)e.x+=e.dir*dt*(e.type==='tank'?20:34);break;
 }
 if(e.fire<=0&&e.x<cam+W-5&&e.x>cam){
 let x=e.x+e.dir*7,y=e.y-e.h*.54;
 spread(x,y,aim(x,y),96+stage*11,e.type==='tank'?3:e.type==='turret'?3:1,e.type==='tank'?.19:.32);
 e.fire=(e.type==='turret'?1.35:rnd(1.6,2.35))-stage*.14;
 }
}
function nearest(x,y,face,cone=4){
 let best=1e6,out=null;
 for(let e of enemies){let a=e.x-x,b=e.y-e.h/2-y,d=hypot(a,b)+abs(b)*.38;
 if(e.hp>0&&e.x>=cam-8&&e.x<=cam+W+10&&(!face||a*face>0)&&(cone>100||abs(b)<abs(a)*cone+17)&&d<best){best=d;out=e}}
 return out
}
function updatePlayer(dt){
 let ax=(down('KeyD','ArrowRight')?1:0)-(down('KeyA','ArrowLeft')?1:0)|| (abs(sx)>.32?Math.sign(sx):0);
 let ay=(down('KeyS','ArrowDown')?1:0)-(down('KeyW','ArrowUp')?1:0)|| (abs(sy)>.47?Math.sign(sy):0);
 let shooting=down('KeyJ','KeyX','KeyF')||held.has('fire')||(touch&&autoFire);
 p.inv-=dt;p.cd-=dt;p.dash-=dt;p.fire-=dt;jumpBuf-=dt;
 if(ax&&p.dash<=0)p.face=ax;
 if(wantDash&&p.cd<=0){p.dash=.16;p.cd=1.35;tone(155,730,.19,.12,'triangle');tone(1,1,.15,.08,'noise')}wantDash=false;
 if(jumpBuf>0&&p.jumps<2){p.vy=-304;p.jumps++;p.land=false;jumpBuf=0;fx(p.x,p.y,'#6efaff',6);tone(225,520,.18,.08)}
 p.vx=p.dash>0?p.face*345:ax*116;p.x=clamp(p.x+p.vx*dt,cam+11,lock?cam+W-16:gate+466);
 if(p.dash>0){p.vy=0;fx(p.x,p.y-14,'#33cffa',2,38)}
 if(!boss&&!lock)cam=min(limit,max(cam,p.x-W*.315));
 if(!lock&&waves.length&&p.x>=waves[0]){
  lock={x:waves.shift(),t:.5,left:4+stage};notice('AMBUSH',1.3);tone(110,490,.5,.16,'sawtooth')
 }
 if(lock){
  for(let e of enemies)if(e.type!=='runner'&&e.type!=='fly')e.x=clamp(e.x,cam+12,cam+W-13);
  lock.t-=dt;
  if(lock.t<=0&&lock.left>0){
   let i=--lock.left;
   lock.t=1.22-stage*.09;
   spawn({x:cam+W+6,y:ground,type:['runner','trooper','hopper','tank'][i%4]});
   spawn({x:cam+W-15,y:97+i*10,type:'fly'});
   if(i%2===0)spawn({type:'runner',behind:true,y:ground})
  }
  if(lock.left===0&&!enemies.length){lock=null;points+=500;p.hp=min(6,p.hp+1);notice('CLEAR +500');chime()}
 }

 let old=p.y;p.vy=min(450,p.vy+740*dt);p.y+=p.vy*dt;p.land=false;if(p.y<35){p.y=35;p.vy=max(0,p.vy)}
 if(p.vy>=0){
 for(let q of level)if(p.x>=q.x-4&&p.x<=q.x+q.w+4&&old<=q.y&&p.y>=q.y)p.y=q.y;
 if(p.y>=ground)p.y=ground;
 if(p.y<=old||p.y===ground||level.some(q=>q.y===p.y&&abs(p.x-q.x-q.w/2)<=q.w/2+4)){p.land=true;p.vy=0;p.jumps=0}
 }
 if(!p.land&&p.jumps===0&&p.vy>65)p.jumps=1;
 p.t+=dt*(ax?14:4);
 for(let z of traps)if(p.y>ground-6&&p.x>z.x&&p.x<z.x+z.w)hurt();
 if(!lock&&!boss&&p.x>=limit+W*.315){cam=limit;fight()}
 else if(!boss&&!lock&&p.x>checkpoint+1560&&p.x<gate-500){checkpoint+=1500;saveScore=points;saveKills=kills;notice('CHECKPOINT');chime()}
 for(let i of items){
 if(i.used||abs(i.x-p.x)>16||abs(i.y-p.y+14)>25)continue;
 if(i.t===4){if(p.hp>=6)continue;p.hp=min(6,p.hp+2)}
 else{p.gun=i.t;p.ammo=100}
 i.used=true;points+=100;notice(gear[i.t]+(i.t===4?' +2':''),1);chime();fx(i.x,i.y,colors[i.t],13)
 }
 let x=p.x,y=p.y-16;
 p.angle=atan2(ay,ay?ax:p.face);
 if(shooting&&!ay){
 let target=nearest(x,y,p.face,1.5);
 if(!target&&(!ax||lock))target=nearest(x,y,0,1e6);
 if(target){p.angle=atan2(target.y-target.h*.5-y,target.x-x);p.face=cos(p.angle)<0?-1:1}
 }
 if(shooting&&p.fire<=0&&p.dash<=0){
 let a=p.angle,t=p.gun;p.fire=[.097,.142,.114,.14][t];
 for(let off of t===1?[-.23,0,.23]:t===3?[-.13,.13]:[0])projectile(x+cos(a)*9,y+sin(a)*9,a+off,t===3?254:t===2?515:380,true,t);
 tone([665,410,1050,850][t],t===2?350:82,.105,.091,t===2?'sine':'square');tone(1,1,.048,.044,'noise');
 if(t&&--p.ammo===0)p.gun=0;
 }
}
function hit(e,b){
 e.hp-=b.t===2?2:1;e.flash=.074;fx(b.x,b.y,colors[b.t],3,55);
 if(e.hp>0)return;
 kills++;combo=comboTime>0?min(9,combo+1):1;comboTime=2.5;
 points+=e===boss?5000:(e.type==='tank'?250:100)*combo;blast(e.x,e.y-e.h/2,e===boss||e.type==='tank');
 if(e===boss){fin=2.45;bullets.length=0;chime()}
 else if(kills%11===0)items.push({x:e.x,y:ground-17,t:4});
}
function step(dt){
 clock+=dt;shock=max(0,shock-dt*14);red=max(0,red-dt);bannerTime-=dt;comboTime-=dt;
 for(let d of dust){d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=310*dt;d.t-=dt}
 dust=dust.filter(d=>d.t>0).slice(-320);for(let d of pops)d.t-=dt;pops=pops.filter(d=>d.t>0);
 if(fin<0){fin+=dt;if(fin>=0)over();return}
 if(fin>0){fin-=dt;if(fin<1.8&&fin>.7&&Math.random()<dt*14)blast(boss.x+rnd(-43,43),boss.y-rnd(10,86),true);if(fin<=0)clearStage();return}
 updatePlayer(dt);if(fin<0)return;
 while(!lock&&queue.length&&queue[0].x<cam+W+20)spawn(queue.shift());
 for(let e of enemies){updateEnemy(e,dt);if(abs(e.x-p.x)<e.w+4&&p.y>e.y-e.h+3&&p.y-24<e.y)hurt()}
 if(fin<0)return;
 for(let b of bullets){
 if(fin<0)break;
 b.life-=dt;
 if(b.t===3){let e=nearest(b.x,b.y,0,1000);if(e){let a=atan2(e.y-e.h*.5-b.y,e.x-b.x);b.vx+=(cos(a)*290-b.vx)*dt*10;b.vy+=(sin(a)*290-b.vy)*dt*10}}
 b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.friend){
 for(let e of enemies)if(e.hp>0&&!b.hit.has(e)&&abs(b.x-e.x)<e.w+2&&b.y>=e.y-e.h-2&&b.y<=e.y+2){
 b.hit.add(e);hit(e,b);if(b.t!==2){b.life=0;break}}
 }else if(abs(b.x-p.x)<7&&abs(b.y-p.y+14)<12){hurt();b.life=0}
 }
 bullets=bullets.filter(b=>b.x>cam-20&&b.x<cam+W+20&&b.life>0&&b.y>=-10&&b.y<ground+5);
 enemies=enemies.filter(e=>e.hp>0&&e.x>cam-35&&e.x<cam+W+70);
}
const night='#0c0920',ink='#130f2a',steel='#3e4463',cyan='#46faff',white='#fff9db',gold='#ffb943',hot='#ff3744';
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function line(x,y,a,b,w,c){g.beginPath();g.moveTo(round(x),round(y));g.lineTo(round(a),round(b));g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function disc(x,y,r,c){g.beginPath();g.arc(round(x),round(y),r,0,TAU);g.fillStyle=c;g.fill()}
const glyphs={"A": [14, 17, 17, 31, 17, 17, 17], "B": [30, 17, 17, 30, 17, 17, 30], "C": [15, 16, 16, 16, 16, 16, 15], "D": [30, 17, 17, 17, 17, 17, 30], "E": [31, 16, 16, 30, 16, 16, 31], "F": [31, 16, 16, 30, 16, 16, 16], "G": [15, 16, 16, 23, 17, 17, 15], "H": [17, 17, 17, 31, 17, 17, 17], "I": [31, 4, 4, 4, 4, 4, 31], "J": [7, 2, 2, 2, 18, 18, 12], "K": [17, 18, 20, 24, 20, 18, 17], "L": [16, 16, 16, 16, 16, 16, 31], "M": [17, 27, 21, 21, 17, 17, 17], "N": [17, 25, 21, 19, 17, 17, 17], "O": [14, 17, 17, 17, 17, 17, 14], "P": [30, 17, 17, 30, 16, 16, 16], "Q": [14, 17, 17, 17, 21, 18, 13], "R": [30, 17, 17, 30, 20, 18, 17], "S": [15, 16, 16, 14, 1, 1, 30], "T": [31, 4, 4, 4, 4, 4, 4], "U": [17, 17, 17, 17, 17, 17, 14], "V": [17, 17, 17, 17, 17, 10, 4], "W": [17, 17, 17, 21, 21, 21, 10], "X": [17, 17, 10, 4, 10, 17, 17], "Y": [17, 17, 10, 4, 4, 4, 4], "Z": [31, 1, 2, 4, 8, 16, 31], "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14], "2": [30, 1, 1, 14, 16, 16, 31], "3": [30, 1, 1, 14, 1, 1, 30], "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 16, 30, 1, 1, 30], "6": [14, 16, 16, 30, 17, 17, 14], "7": [31, 1, 1, 2, 4, 8, 8], "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 1, 14], " ": [0, 0, 0, 0, 0, 0, 0], ":": [0, 4, 0, 0, 0, 4, 0], "!": [4, 4, 4, 4, 4, 0, 4], "?": [14, 17, 1, 2, 4, 0, 4], "-": [0, 0, 0, 31, 0, 0, 0], ".": [0, 0, 0, 0, 0, 4, 4], "/": [1, 1, 2, 4, 8, 16, 16], "+": [0, 4, 4, 31, 4, 4, 0]};
function label(str,x,y,s=8,c=white,align='left'){
 let size=s>=15?2:1,advance=6*size+(s>10?1:0);
 x=round(x-(align==='center'?(str.length*advance-1)/2:align==='right'?str.length*advance-1:0));y=round(y-3.5*size);
 for(let ch of str){
 let rows=glyphs[ch]||glyphs[' '];
 for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(rows[j]&(16>>k))box(x+k*size,y+j*size,size,size,c);
 x+=advance;
 }
}
function light(x,y,r,c){
 const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');box(x-r,y-r,r*2,r*2,a)
}
const atlas={};
function sprite(id,pal,rows){
 let b=document.createElement('canvas');b.width=Math.max(...rows.map(s=>s.length));b.height=rows.length;let ctx=b.getContext('2d');
 rows.forEach((s,y)=>[...s].forEach((c,x)=>{if(pal[c]){ctx.fillStyle=pal[c];ctx.fillRect(x,y,1,1)}}));atlas[id]=b
}
function stamp(id,x,y,w,h){let b=atlas[id];g.drawImage(b,round(x),round(y),w||b.width,h||b.height)}
const armor={o:'#09091e',b:'#1a2050',c:'#305093',l:'#678ce0',w:'#c4eaff',t:cyan,h:'#fff',r:'#ff3942',s:'#ab153a',a:'#ff9650',g:'#1575a6'};
sprite('pilot',armor,[
'.....ooooooo....',
'...oowllcccbbo..',
'..owlccbbbbcbbo.',
'..olccboooooooo.',
'..ocboogttthhto.',
'..obgobtttttgo..',
'...obbbboobbo...',
'..osrrrrraaro...',
'.orrrssrrrsso...',
'ossoocccbbboo...',
'oobwllccobbcbo..',
'oolcccbbootto...',
'otobbbobcctbo...',
'otobcooobbcbo...',
'ogobooccccco....',
'.ooboobbobbo....',
'..oooogggooo....',
'...obboobbo.....']);
sprite('gun',armor,['..ooooo............','..olllo..ooooooo...','ooooooolwwwwwwlooo.','olccccccccccccccblo','obbbotttttttooooooo','ooobbbboobbbo...oo.','..ooooo..ooo.......']);
const bad={o:'#100b21',b:'#36223e',d:'#69223a',r:'#b63538',a:'#ee5734',y:'#ffae43',w:'#fff3b5',g:'#8e6783',l:'#d6958b'};
sprite('troop',bad,['....oooooo....','...olaaaaro...','..oaarrrddo...','..orooooobbo..','..oyyywwobo...','...orddobo....','..oobbbbooo...','.oaaorrraagoo.','oolrobdrrdroo.','obbdobywobboo.','oggbooobbdooo.','.obboorrro....','..oooddddo....','...obbbboo....']);
sprite('drone',bad,['..oo..................oo..','.oyo....oooooooo....oyo...','.orao..olaaarrddo..oaro...','oarrrooarrdddddbooorrrao..','olrrdoobbooooooboodrrrlo..','obbbbooooywwwyoooobbbbo...','.oooo..ooyyyyo...oooo.....','...oo..obddddbo..oo.......','...oo...oooooo...oo.......']);
sprite('hound',bad,['.oo..oooooo......oo..','orooolaaaarooooooyo..','oarroarrdddorrraaro..','.odddboobbbooooywwo..','..obbooraaoorrdddo...','...ooooobbbobbooo....','........oooooo.......']);
function player(){
 if(fin<0)return;
 let x=round(p.x),y=round(p.y),f=p.face,m=p.land&&p.vx!==0;
 g.save();g.translate(x,y);g.scale(f,1);
 if(p.inv>0&&floor(clock*12)%2===0)g.globalAlpha=.63;
 if(p.land)box(-9,-1,20,2,'#08071e99');
 if(p.dash>0)g.translate(0,4);
 let up=m?round(abs(sin(p.t))*2):0;
 for(let i of [-1,1]){
 let a=m?i*sin(p.t):i*.42,foot=p.land?round(8*a):i*6,knee=round(5*a+2),lift=p.land?(m?max(0,round(i*cos(p.t)*5)):0):i<0?7:3;
 line(i*2,-12-up,knee,-7-lift,7,night);line(knee,-8-lift,foot,-3-lift,6,night);
 line(i*2,-12-up,knee,-7-lift,4,i>0?'#4974ba':'#283567');line(knee,-7-lift,foot,-3-lift,3,'#34549a');
 box(knee-2,-9-lift,5,3,steel);box(knee,-9-lift,3,1,'#a0d8fa');box(foot-3,-4-lift,8,4,night);box(foot-2,-4-lift,5,2,'#405c97')
 }
 for(let i=0;i<17;i++){let a=-22+sin(i*.5-clock*12)*1.5+i*(m?.06:.29)-up;box(-6-i,a,2,i<12?4:2,'#a40f36');box(-6-i,a,2,2,'#ff3043')}
 stamp('pilot',-9,-31-up,19,22);
 let a=atan2(sin(p.angle),cos(p.angle)*f);g.translate(0,-16-up);g.rotate(a);stamp('gun',0,-4,22,8);box(-4,-2,8,7,night);box(-4,-2,7,5,'#325190');box(-3,-2,5,1,'#98eeff');box(4,0,6,3,'#6178a6');
 if(p.fire>.066&&p.dash<=0){box(22,-2,7,4,gold);box(24,-4,2,8,white);box(21,-1,11,2,white);light(23,0,12,'#ffee7466')}
 g.restore()
}
function panel(x,y,w,h,col,rim){
 box(x+2,y,w-4,h,night);box(x,y+2,w,h-4,night);box(x+2,y+2,w-4,h-4,col);box(x+3,y+2,w-6,2,rim);box(x+3,y+h-5,w-6,3,'#110e2677')
}
function enemy(e){
 if(e===boss){bossArt(e);return}
 g.save();g.translate(round(e.x),round(e.y));g.scale(e.dir,1);
 let m=sin(e.t*14),c=e.flash>0?white:'#ad3845';
 if(e.type==='fly'){
 for(let i of [-1,1]){box(i*9-2,-6,4,round(5+sin(clock*20)*2),gold);box(i*9-1,-5,2,4,white)}
 stamp('drone',-15,-17,31,13);light(0,-10,9,'#ff32348c')
 }else if(e.type==='runner'){
 for(let i of [-1,1]){line(i*5,-8,i*7+m*4*i,-1,4,night);box(i*7+m*4*i-2,-3,6,2,'#af4251')}
 stamp('hound',-12,-16+sin(e.t*20),25,11);
 }else if(e.type==='tank'||e.type==='turret'){
 let w=e.type==='tank'?19:13;panel(-w,-10,w*2,11,'#392641','#86697d');
 for(let j=-w+3;j<w-1;j+=6){disc(j,-5,3,night);disc(j,-5,1,'#b99193')}
 panel(-w+3,-e.h,w*2-6,e.h-7,c,'#ffa16b');box(-w+5,-e.h+5,w*2-10,5,night);box(0,-e.h+6,7,2,gold);
 box(4,-14,20,7,night);box(5,-13,17,3,'#8d7286');box(17,-14,3,6,'#f27136')
 }else{
 for(let i of [-1,1]){let f=i*(e.type==='hopper'?6:3+m*2);line(i*3,-9,f,-1,5,night);box(f-1,-6,4,4,c);box(f-2,-2,6,2,night)}
 stamp('troop',-8,-25,17,18);box(3,-15,15,5,night);box(4,-14,12,2,'#a46b75');box(1,-13,6,4,c);
 if(e.type==='hopper'){box(-10,-19,5,10,'#fb7e33');box(-9,-10,3,5,gold)}
 }
 if(e.fire<.32&&e.type!=='runner'){light(8,-13,12,'#ff5e1bb5');disc(8,-13,2,white)}
 if(e.flash>0){box(-6,-e.h*.76,13,8,'#fffbdaca');light(0,-13,13,'#fffcb0b0')}
 g.restore()
}
function bossArt(e){
 let x=round(e.x),y=round(e.y),c=[hot,'#df43ce','#ff6c31'][stage],r=[gold,'#ffa6ff','#ffe288'][stage];
 if(e.ray>0){
 let h=e.ray<.31?11:1;box(cam,e.line-h,x-cam,h*2,h>1?'#ff2548':'#ff5358');
 if(h>1)box(cam,e.line-4,x-cam,8,white);
 else for(let i=0;i<x-cam;i+=17)box(cam+i,e.line-1,8,2,white);
 disc(x,e.line,8,hot);disc(x,e.line,5,white)
 }
 g.save();g.translate(x,y-38);
 if(stage===0){
 for(let i of [-1,1]){panel(i*26-11,0,22,34,steel,'#bd9aad');panel(i*26-17,23,33,15,'#673045',hot);box(i*26-9,16,18,3,gold)}
 panel(-36,-35,70,54,'#883548','#e77651');
 for(let i=0;i<3;i++)panel(-59,-28+i*12,38,12,steel,'#bac3cd')
 }else if(stage===1){
 for(let i of [-1,1]){g.save();g.scale(i,1);for(let j=0;j<4;j++){let a=sin(e.t*6)*4+j*9;panel(13+j*8,-31+a,50-j*4,14,'#433965','#bc89e3');box(53+j*4,-28+a,5,8,c)}
 panel(30,-38,20,58,'#524870','#829aec');box(35,20,10,8+sin(e.t*22)*4,cyan);g.restore()}
 }else{
 for(let i=0;i<8;i++){g.save();g.rotate(e.t+i*TAU/8);panel(-10,29,21,23,'#9b3d3c',r);box(-4,44,8,6,c);g.restore()}
 disc(0,0,41,night);disc(0,0,36,'#633049');disc(0,0,31,c)
 }
 for(let i of [-1,1]){panel(i*29-9,-19,18,41,'#443957','#c3948c');for(let j=0;j<4;j++)box(i*29-6,-10+j*6,12,3,night)}
 panel(-24,-27,48,54,steel,'#d5acc0');disc(0,0,22,night);disc(0,0,18,c);disc(0,0,14,'#671634');disc(-2,0,10,e.flash>0?white:c);disc(-4,0,6,r);disc(-6,-2,3,white);light(-3,0,31,'#ff59276b');
 for(let i of [-1,1]){panel(-26,i*24-5,52,10,'#823044',c);box(-12,i*24-1,24,2,r)}
 if(e.flash>0)box(-18,-11,36,22,'#fff5daba');
 g.restore()
}
function scene(){
 box(0,0,W,H,'#261939');
 if(art.complete&&art.naturalWidth){
 let offset=round((cam/limit)*(752-W));
 g.drawImage(art,0,[1,418,836][stage],1254,413,-offset,0,752,249)
 }
 box(0,0,W,H,['#240d361f','#13083136','#300d2438'][stage]);
 for(let i=0;i<55;i++){
 let x=((i*113-cam*.45-clock*(stage===1?86:9))%W+W)%W,y=((i*47+clock*(stage===1?260:-18))%H+H)%H;
 if(stage===1)line(x,y,x-3,y+8,.6,'#a3e5ff6e');else box(x,y,1+i%2,1+i%2,'#ffb755a8')
 }
 for(let i=0;i<11;i++){
 let x=round(i*268-cam*.36-17);if(x>W+60||x<-150)continue;
 if(stage===0){
 if(i%2===1)continue;let y=129+sin(i*135)*30;
 for(let j=0;j<130;j+=3)box(x+sin(j/65)*13,y+j,6+j*.05,4,'#201233c4');
 for(let dir of [-1,1])for(let k=0;k<4;k++){
 let len=[19,34,50,31][k],rise=[-26,-19,-8,4][k];
 for(let j=0;j<len;j++){
 let t=j/len,xx=x+dir*j,yy=y+sin(t*2.55)*rise+t*t*18-5*t;
 box(xx,yy,2,2,'#24163b');
 if(j%4===0)for(let m=1;m<2+sin(t*3.14)*10;m++)box(xx+dir*m*.54,yy+m,1.4,1.6,'#25163ae6')
 }
 }
 }else{
 box(x,0,12,224,'#140f29b0');box(x+22,0,6,224,'#150f28b5');
 for(let j=0;j<9;j++)line(x+8,j*28,x+25,j*28+24,3,'#171027b5');
 for(let j=0;j<142;j++)box(x+j,25+38*sin(j/142*Math.PI),2,2,'#0b0b22ad');
 box(x-3,60,34,7,night);box(x+1,61,21,2,stage===1?'#e5499e':gold)
 }}
}
function terrain(){
 let a=['#6bb397','#58bbeb','#ffab57'][stage],b=['#2b615f','#355481','#894345'][stage];
 let left=floor(cam/48)*48;
 box(left,ground,W+60,60,night);
 for(let x=left;x<cam+W+4;x+=48){
 panel(x-1,ground+1,50,15,b,a);box(x,ground,48,2,a);box(x,ground+5,48,3,steel);
 for(let i=0;i<3;i++)box(x+5+i*4,ground+9,2,3,night);
 box(x+35,ground+9,7,2,gold);panel(x,ground+16,48,32,'#202139','#36314c');
 for(let i=0;i<5;i++)box(x+7,ground+21+i*4,34,2,night);
 if(x%144===0){panel(x+6,ground+19,32,21,steel,'#726176');for(let i=0;i<3;i++)box(x+12+i*8,ground+23,4,12,b)}
 if(!stage)for(let i=0;i<12;i++){let j=x+i*4,h=3+sin(j*42)*4;box(j,ground-h,3,h+1,b);box(j,ground+3,3,h*1.45,'#15454a')}
 }
 for(let q of level){
 let {x,y,w}=q;if(x>cam+W||x+w<cam)continue;
 for(let u=x+7;u<x+w-10;u+=46){line(u,y+16,u+10,y+6,4,night);line(u+12,y+6,u+33,y+6,3,night)}
 panel(x,y,w,12,steel,a);box(x+2,y,w-4,2,a);box(x+5,y+5,w-10,3,night);
 for(let j=7;j<w-8;j+=17)box(x+j,y+5,7,2,b);
 for(let i of [x+3,x+w-9])box(i,y+4,6,3,gold);
 if(stage===0)for(let j=0;j<w;j+=6){let h=6+sin(j+x)*8;box(x+j,y+1,4,h,b);if(j%18===0)box(x+j,y+4,2,15+h,'#143648')}
 }
 for(let z of traps){
 box(z.x,ground-2,z.w,11,night);
 for(let j=0;j<z.w;j+=6){let y=ground+1;box(z.x+j,y-4,5,8,hot);box(z.x+j+1,y-7,3,8,gold);box(z.x+j+2,y-9,1,4,white)}
 light(z.x+15,ground,23,'#ff5d2280')
 }
 for(let i of items)if(!i.used&&i.x>cam-14&&i.x<cam+W+14){
 let x=i.x,y=i.y+sin(clock*4+i.x)*3,c=colors[i.t];light(x,y,18,c+'77');panel(x-9,y-9,19,19,c,white);box(x-6,y-6,13,13,night);
 label(i.t===4?'+':['','S','L','W'][i.t],x+1,y+1,12,c,'center')
 }
}
function hud(){
 let c=colors[p.gun];
 g.globalAlpha=.87;box(5,5,121,33,night);box(7,3,117,37,night);g.globalAlpha=1;
 stamp('pilot',10,8,22,26);
 for(let i=0;i<6;i++){box(37+i*14,10,12,7,i<p.hp?'#f74352':'#43273c');box(37+i*14,10,12,2,i<p.hp?'#ff9784':'#68425d')}
 box(37,20,82,2,steel);box(37,20,82*(1-max(0,p.cd)/1.35),2,cyan);
 label(gear[p.gun],37,30,9,c);label(p.gun?String(p.ammo):'MAX',119,30,9,white,'right');
 let xx=W-56;box(xx-70,5,72,25,'#0b0a22d5');label(score(points),xx-3,13,12,white,'right');label('SECTOR 0'+(stage+1),xx-3,24,8,gold,'right');
 if(combo>1&&comboTime>0)label('COMBO X'+combo,xx,39,9,gold,'right');
 if(boss&&boss.hp>0){
 box(W/2-64,6,128,25,'#0d0a22e0');label(titans[stage],W/2,14,9,white,'center');box(W/2-59,21,118,5,steel);box(W/2-59,21,118*boss.hp/boss.max,5,hot)
 }else if(!boss){
 let n=min(104,W-279);box(W/2-n/2,14,n,5,night);box(W/2-n/2,15,n*clamp(p.x/gate,0,1),3,gold);
 }
 if(lock){
  for(let i=0;i<10;i++)box(W-4,65+i*15,3,8,sin(clock*10)>0?gold:hot);
  label('AMBUSH',W/2,29,8,gold,'center');
 }
 if(bannerTime>0&&fin===0){
 g.globalAlpha=min(1,bannerTime*4);let w=banner.length*7.8+24;
 box(W/2-w/2,48,w,21,'#0b0921eb');box(W/2-w/2,48,3,21,gold);box(W/2+w/2-3,48,3,21,gold);label(banner,W/2,59,12,white,'center');g.globalAlpha=1
 }
}
function render(){
 scene();g.save();g.translate(-round(cam)+round(rnd(-shock,shock)),round(rnd(-shock,shock)));
 terrain();
 for(let e of enemies)enemy(e);
 player();
 for(let b of bullets){
 if(b.friend){let t=b.t;g.save();g.translate(round(b.x),round(b.y));g.rotate(atan2(b.vy,b.vx));let l=[8,6,19,8][t];box(-l,-2,l+2,4,colors[t]);box(-l+2,-1,l,2,white);g.restore()}
 else{disc(b.x,b.y,5,night);disc(b.x,b.y,4,'#fc2548');disc(b.x,b.y,2.4,'#ffef87');disc(b.x,b.y,1,'#fff')}
 }
 for(let d of pops){
 let r=(d.big?36:19)*(1-d.t/.34);g.globalAlpha=min(1,d.t*5);disc(d.x,d.y,r,'#ff431d8f');disc(d.x,d.y,r*.75,'#ffa636');disc(d.x,d.y,r*.46,white);g.globalAlpha=1
 }
 for(let d of dust)box(d.x,d.y,d.s,d.s,d.c);
 g.restore();
 if(red>0){g.globalAlpha=red;box(0,0,W,H,hot);g.globalAlpha=1}
 hud()
}
let prev=performance.now(),acc=0;
function frame(now){
 let dt=min(.08,(now-prev)/1000);prev=now;age+=dt;
 if(mode==='home'||(mode==='help'&&!p)){
 const b=$('sparks'),ctx=b.getContext('2d'),w=b.width,h=b.height;
 ctx.clearRect(0,0,w,h);
 for(let i=0;i<46;i++){
 let x=(i*317+age*(5+i%5)+sin(age+i)*7)%w,y=h-((i*113+age*(7+i%11))%h);
 ctx.fillStyle=i%3?'#ff832f':'#ffe382';ctx.globalAlpha=(.56+.36*sin(age*3+i))*y/h;ctx.fillRect(round(x),round(y),2+i%3,1+i%2)
 }
 }else if(mode==='game'){
 acc+=dt;while(acc>=1/120&&mode==='game'){step(1/120);acc-=1/120}render();music()
 }else if(p&&mode!=='home'&&canvas.dataset.still!=='1'){render();canvas.dataset.still='1'}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
