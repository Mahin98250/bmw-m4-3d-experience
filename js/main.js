// Use the pre-rendered turntable if the GPU or 3D scripts are unavailable.
const $=selector=>document.querySelector(selector);
const all=selector=>Array.from(document.querySelectorAll(selector));
const sections=all('section');
const navLinks=all('nav a');
const colors=all('[data-color]');
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const portrait=matchMedia('(max-aspect-ratio:1/1)');
let mode=null, available=false, frame=0, chapter=-1, requested=0, position=0;
let yaw=40, goal=40, firstFrame=true, lightsOn=true;
const angleButtons=all('[data-angle]');
const turn=$('.turn');
const stage=$('#stage');
const wrap=d=>((d%360)+360)%360;
function invalidate() {
  if(available && !frame && !document.hidden) frame=requestAnimationFrame(render);
}
function showChapter(i) {
  if (chapter===i) return;
  chapter=i;
  document.body.classList.toggle('in-studio',i===4);
  sections.forEach((s,n)=>s.classList.toggle('current',i===n));
  navLinks.forEach((a,n)=>{
    if(n===i) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  $('.next').href='#'+sections[(i+1)%sections.length].id;
  $('.next span').textContent=['Scroll to explore','Explore power','Explore dynamics','Open studio','Overview'][i];
  turn.tabIndex=i===4?0:-1;
  if(i!==4) {
    yaw=wrap(yaw+140)-140;
    goal=40;
  }
  $('#studio').inert=i!==4;
  if(i===3 && document.body.classList.contains('unavailable')) {
    $('.next').href='#overview';
    $('.next span').textContent='Overview';
  }
}
function scrollView() {
  const step=sections[0].offsetHeight;
  requested=Math.min(document.body.classList.contains('unavailable')?3:4,Math.max(0,scrollY/step));
  showChapter(Math.round(requested));
  invalidate();
}
function resize() {
  if(mode==="webgl") resizeStage(stage.clientWidth,stage.clientHeight);
  scrollView();
}
function choosePaint(button) {
  colors.forEach(c=>c.setAttribute('aria-pressed',String(c===button)));
  $('#paintName').value=button.getAttribute('aria-label');
  if(available) {
    if(mode==="webgl") paint.color.copy(srgb(button.dataset.color));
    invalidate();
  }
}
colors.forEach(button=>{
  button.style.setProperty('--finish',button.dataset.color);
  button.addEventListener('click',()=>choosePaint(button));
});
$('#lights').addEventListener('click',()=>{
  lightsOn=!lightsOn;
  $('#lights').setAttribute('aria-pressed',String(lightsOn));
  if(mode==="webgl") setLights(lightsOn);
  invalidate();
});
const full=$('#fullscreen');
full.hidden=!document.fullscreenEnabled;
full.onclick=async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { full.hidden=true }
};
document.addEventListener('fullscreenchange',()=>{
  const large=!!document.fullscreenElement;
  full.title=large?'Exit full screen':'Full screen';
  full.setAttribute('aria-label',full.title);
  full.querySelector('use').setAttribute('href',large?'#collapse':'#expand');
  resize();
});
function aim(degrees) {
  goal+=wrap(degrees-goal+180)-180;
  invalidate();
}
angleButtons.forEach(button=>button.onclick=()=>aim(Number(button.dataset.angle)));
$('#resetView').onclick=()=>aim(40);
turn.onkeydown=e=>{
  const moves={ArrowLeft:-10,ArrowRight:10,ArrowUp:10,ArrowDown:-10,Home:-goal,End:359-goal};
  if(e.key in moves) {
    e.preventDefault();
    goal+=moves[e.key];
    invalidate();
  }
};
let drag=null;
turn.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0) return;
  drag={id:e.pointerId,x:e.clientX,angle:yaw};
  turn.setPointerCapture(e.pointerId);
};
turn.onpointermove=e=>{
  if(drag?.id===e.pointerId) {
    goal=drag.angle+(e.clientX-drag.x)*235/turn.clientWidth;
    invalidate();
  }
};
turn.onlostpointercapture=()=>{drag=null};
addEventListener('keydown',e=>{
  if(chapter===4 && e.key==='Escape' && !document.fullscreenElement) location.hash='overview';
});
addEventListener('resize',resize);
addEventListener('scroll',scrollView,{passive:true});
document.addEventListener('visibilitychange',invalidate);
scrollView();

function pose(value) {
  // Interpolate in polar coordinates so the camera never cuts through the car.
  const small=portrait.matches;
  // azimuth, camera height, centre x, centre y, max width, max height
  const keys=small?[
    [40,1.84,.5,.512,.962,.294],[90,1.29,.5,.524,.952,.266],
    [0,1.43,.5,.52,.886,.285],[-130,1.83,.5,.515,.948,.287],
    [yaw-360,1.84,.5,.467,.961,.34]
  ]:[
    [40,1.84,.614,.463,.68,.535],[90,1.35,.65,.47,.626,.52],
    [0,1.37,.683,.456,.531,.55],[-130,1.83,.657,.46,.625,.524],
    [yaw-360,1.84,.5,.448,.82,.548]
  ];
  const i=Math.min(3,Math.floor(value)),u=value-i,t=u*u*(3-2*u);
  const data=keys[i].map((start,j)=>start+(keys[i+1][j]-start)*t);
  if(small && innerHeight<735 && chapter!==4) data[3]+=.018;
  if(!small && innerHeight<=560) {
    data[3]=.44;
    data[5]=Math.min(.45,data[5]);
  }
  stage.style.setProperty('--pool',(data[2]*100+5)+'%');
  return data;
}
let previousTime=0;
function render(time) {
  frame=0;
  if(!available) return;
  const dt=Math.min(.065,(time-previousTime)*.001);
  previousTime=time;
  const factor=firstFrame || reduceMotion.matches?1:1-Math.exp(-dt*12);
  const before=position;
  position+=(requested-position)*factor;
  yaw+=(goal-yaw)*(drag?1:factor);
  if(Math.abs(requested-position)<.0007) position=requested;
  if(Math.abs(goal-yaw)<.05) yaw=goal;

  turn.setAttribute('aria-valuenow',String(Math.round(wrap(yaw))%360));
  angleButtons.forEach(b=>b.setAttribute('aria-pressed',String(Math.abs(wrap(yaw-Number(b.dataset.angle)+180)-180)<1)));
  const view=pose(position);
  try {
    if(mode==='webgl') {
      wheels.forEach(w=>w.rotation.z-=(position-before)*7*w.userData.side);
      compose(...view);
      drawStage();
      $('#loading').hidden=true;
    } else {
      const finish=$('[data-color][aria-pressed=true]').dataset.color;
      showFrame(view,finish,lightsOn);
    }
  } catch(error) {
    if(mode==='webgl') useFrames();
    else fallback(error);
    return;
  }
  firstFrame=false;
  if(position!==requested || yaw!==goal) invalidate();
}
function fallback(reason) {
  available=false;
  chapter=-1;
  mode=null;
  $('#angles').hidden=true;
  document.body.classList.add('unavailable');
  $('#loading').hidden=true;
  $('#gl').hidden=true;
  $('#fallback').hidden=false;
  $('#retry').onclick=()=>location.reload();
  scrollView();
  console.warn('M4 viewer:',reason);
}
function loadScript(src) {
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.async=false;
    tag.src=src;
    const timer=setTimeout(()=>reject(new Error('Timeout loading '+src)),12000);
    tag.onload=()=>{clearTimeout(timer);resolve()};
    tag.onerror=()=>{clearTimeout(timer);reject(new Error('Unable to load '+src))};
    document.head.append(tag);
  });
}
function useFrames() {
  $('#gl').hidden=true;
  $('#angles').hidden=false;
  mode='frames';
  available=true;
  resize();
}
async function init() {
  const view=$('#gl');
  const opts={antialias:true,alpha:true};
  if(!view.getContext('webgl2',opts) && !view.getContext('webgl',opts)) {
    useFrames();
    return;
  }
  await loadScript('vendor/three.min.js');
  // Ordered classic scripts share model materials while downloading in parallel.
  await Promise.all(['scene','car',...PARTS].map(name=>loadScript('js/'+name+'.js')));
  measureCar();
  batchParts(car);
  wheels.forEach(batchParts);
  view.addEventListener('webglcontextlost',useFrames);
  mode='webgl';
  available=true;
  choosePaint($('[data-color][aria-pressed=true]'));
  setLights(lightsOn);
  resize();
}
init().catch(useFrames);
