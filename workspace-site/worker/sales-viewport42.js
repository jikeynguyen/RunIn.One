// Coordinates in CSS pixels. View operations do not mutate the workflow or its order.
const viewport42=(()=>{
 let view,events,observer,canvas,world,mini,frame;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const control=(action,name,symbol)=>'<button type="button" data-vp42="'+action+'" title="'+name+'" aria-label="'+name+'">'+icon(symbol)+'</button>';
 function controls(){
  return '<div class="vp42tools" role="group" aria-label="Điều khiển sơ đồ">'+
   control('out','Thu nhỏ (−)','Minus')+
   '<label class="vp42zoom" title="Tỷ lệ hiển thị"><span></span>'+icon('ChevronDown')+
    '<select aria-label="Tỷ lệ hiển thị"><option value="" disabled>Chọn tỷ lệ</option>'+
    [25,50,75,100,125,150,200].map(v=>'<option value="'+v+'">'+v+'%</option>').join('')+'</select></label>'+
   control('in','Phóng to (+)','Plus')+'<i></i>'+control('hand','Kéo sơ đồ (giữ phím cách)','Hand')+
   control('pointer','Chọn và sắp xếp bước','MousePointer2')+'<i></i>'+control('fit','Vừa khung (0)','Scan')+'</div>'+
   '<div class="vp42map" aria-hidden="true" title="Kéo để di chuyển vùng xem"><svg viewBox="0 0 144 86"></svg></div>';
 }
 function clear(){
  events?.abort();observer?.disconnect();
  events=observer=canvas=world=view=mini=frame=null;
 }
 function buildMap(){
  const {w,h}=view,scale=Math.min(126/w,66/h),left=(144-w*scale)/2,top=(86-h*scale)/2;
  mini={scale,left,top};
  const edges=Array.from(world.querySelectorAll('.flWires42 path.flowPath42'),p=>'<path d="'+esc(p.getAttribute('d')||'')+'"/>');
  const nodes=Array.from(world.querySelectorAll('.flStage'),el=>{
   const {offsetLeft:x,offsetTop:y,offsetWidth:a,offsetHeight:b}=el;
   const color=getComputedStyle(el).getPropertyValue('--accent42').trim()||'#8691a4';
   return '<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" rx="12" stroke="'+esc(color)+'" fill="white"/>'+
    '<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+(b*.32)+'" rx="6" fill="'+esc(color)+'" opacity=".4"/>';
  });
  canvas.querySelector('.vp42map svg').innerHTML='<g transform="translate('+left+' '+top+') scale('+scale+')">'+
    '<g class="vp42lines">'+edges.join('')+'</g>'+nodes.join('')+'</g><rect class="vp42window" rx="2"/>';
  frame=canvas.querySelector('.vp42window');
 }
 function paint(){
  const v=view,{W,H,w,h,z}=v;
  // Keep part of the graph reachable even after a long drag or trackpad flick.
  const x=Math.min(76,W*.23,w*z*.45),y=Math.min(50,H*.14,h*z*.45);
  v.x=clamp(v.x,x-w*z,W-x);
  v.y=clamp(v.y,Math.min(H*.2,72)+y-h*z,H-Math.min(H*.2,74)-y);
  world.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+z+')';
  const pct=Math.max(1,Math.round(z*100)),label=canvas.querySelector('.vp42zoom');
  if(label.firstElementChild.textContent!==pct+'%'){
   label.firstElementChild.textContent=pct+'%';
   label.querySelector('select').value=String(pct);
   label.querySelector('select').setAttribute('aria-label','Tỷ lệ hiển thị '+pct+'%');
  }
  const {scale,left,top}=mini;
  const a=clamp(left-v.x*scale/z,1,142),b=clamp(top-v.y*scale/z,1,84);
  const right=clamp(left+(W-v.x)*scale/z,a+1,143),bottom=clamp(top+(H-v.y)*scale/z,b+1,85);
  for(const [key,val] of Object.entries({x:a,y:b,width:right-a,height:bottom-b}))frame.setAttribute(key,val);
 }
 function fit(exact){
  const v=view,{W,H,w,h}=v,margin=Math.min(34,W*.05);
  const ratio=Math.min(1.15,(W-2*margin)/w,Math.max(H-146,H*.44)/h);
  // At first open, very long flows start at the trigger. Explicit fit shows the entire flow.
  v.fit=exact?'full':'auto';v.z=exact?ratio:Math.max(W<620 ? .77 : .59,ratio);
  v.x=Math.max(margin,(W-w*v.z)/2);
  v.y=Math.max(Math.min(72,H*.22),(H-h*v.z)/2);
  paint();
 }
 function zoom(z,x=view.W/2,y=view.H/2){
  const v=view,next=clamp(z,Math.min(.12,v.z),2.5);
  v.x=x-(x-v.x)*next/v.z;v.y=y-(y-v.y)*next/v.z;
  v.z=next;v.fit='';paint();
 }
 function pan(x,y){view.x+=x;view.y+=y;view.fit='';paint()}
 function resize(){
  if(!canvas?.isConnected)return;
  const v=view,{W,H}=v;
  v.W=canvas.clientWidth;v.H=canvas.clientHeight;
  if(!v.W||!v.H)return;
  canvas.classList.toggle('vp42small',v.W<635||v.H<408);
  canvas.classList.toggle('vp42tight',v.W<310);
  if(v.fit)fit(v.fit==='full');
  else {v.x+=(v.W-W)/2;v.y+=(v.H-H)/2;paint()}
 }
 function reveal(selector){
  const el=world?.querySelector(selector);if(!el)return;
  const box=canvas.getBoundingClientRect(),r=el.getBoundingClientRect();
  const delta=(lo,hi,a,b)=>hi-lo>b-a?(a+b-lo-hi)/2:Math.max(a-lo,0)+Math.min(b-hi,0);
  const pad=Math.min(72,box.height*.22);
  const x=delta(r.left,r.right,box.left+14,box.right-14),y=delta(r.top,r.bottom,box.top+pad,box.bottom-pad);
  if(Math.abs(x)>.5||Math.abs(y)>.5)pan(x,y);
 }
 function mount(key,reset=false){
  events?.abort();observer?.disconnect();
  canvas=document.getElementById('flCanvas');world=document.getElementById('flWorld');
  if(!world||!canvas?.querySelector('.vp42tools'))return clear();
  if(!view||view.key!==key||reset)view={key,fit:'auto',hand:false,z:1,x:0,y:0,W:0,H:0};
  view.w=Math.max(1,world.offsetWidth);view.h=Math.max(1,world.offsetHeight);
  buildMap();resize();
  observer=new ResizeObserver(resize);observer.observe(canvas);
  events=new AbortController();
  const listen=(el,event,cb,options={})=>el.addEventListener(event,cb,{...options,signal:events.signal});
  const tools=canvas.querySelector('.vp42tools'),map=canvas.querySelector('.vp42map');
  const pointers=new Map();
  let space=false,dragging=false,ignoreClick=false;
  const showMode=()=>{
   canvas.classList.toggle('vp42hand',view.hand||space);
   tools.querySelector('[data-vp42=hand]').setAttribute('aria-pressed',String(view.hand));
   tools.querySelector('[data-vp42=pointer]').setAttribute('aria-pressed',String(!view.hand));
  };
  showMode();
  listen(tools,'click',e=>{
   const cmd=e.target.closest('[data-vp42]')?.dataset.vp42;
   if(cmd==='in'||cmd==='out')zoom(view.z*(cmd==='in'?1.2:1/1.2));
   if(cmd==='fit')fit(true);
   if(cmd==='hand'||cmd==='pointer'){view.hand=cmd==='hand';showMode()}
  });
  listen(tools,'change',e=>{if(e.target.value)zoom(+e.target.value/100)});
  function jump(e){
   const box=map.querySelector('svg').getBoundingClientRect();
   const x=((e.clientX-box.left)*144/box.width-mini.left)/mini.scale;
   const y=((e.clientY-box.top)*86/box.height-mini.top)/mini.scale;
   pan(view.W/2-view.x-x*view.z,view.H/2-view.y-y*view.z);
  }
  listen(map,'pointerdown',e=>{e.preventDefault();map.setPointerCapture(e.pointerId);jump(e)});
  listen(map,'pointermove',e=>{if(map.hasPointerCapture(e.pointerId))jump(e)});
  const onGraph=e=>e.target===canvas||world.contains(e.target);
  const point=e=>{const box=canvas.getBoundingClientRect();return {x:e.clientX-box.left,y:e.clientY-box.top}};
  const centroid=()=>{
   const [a,b]=pointers.values();
   return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a;
  };
  listen(canvas,'pointerdown',e=>{
   if(!onGraph(e)||e.button>1)return;
   ignoreClick=false;
   const free=view.hand||space||e.button===1,hit=e.target.closest('.flStage,button,[draggable=true]');
   if(hit&&!free&&e.pointerType!=='touch')return;
   pointers.set(e.pointerId,point(e));
   if(!hit||free){
    e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   }
  });
  listen(canvas,'pointermove',e=>{
   if(!pointers.has(e.pointerId))return;
   const before=centroid(),p=point(e),origin=pointers.get(e.pointerId);
   if(!dragging&&pointers.size===1&&Math.hypot(p.x-origin.x,p.y-origin.y)<4)return;
   if(!dragging){dragging=true;ignoreClick=true;canvas.classList.add('vp42moving')}
   if(!canvas.hasPointerCapture(e.pointerId))canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,p);
   const now=centroid();
   if(before.d>1&&now.d>1)zoom(view.z*now.d/before.d,before.x,before.y);
   pan(now.x-before.x,now.y-before.y);
  });
  const end=e=>{
   pointers.delete(e.pointerId);
   if(!pointers.size){dragging=false;canvas.classList.remove('vp42moving')}
  };
  listen(canvas,'pointerup',end);listen(canvas,'pointercancel',end);
  listen(canvas,'lostpointercapture',e=>{if(e.target===canvas)end(e)});
  listen(canvas,'click',e=>{
   if(ignoreClick&&e.detail&&onGraph(e)){ignoreClick=false;e.preventDefault();e.stopPropagation()}
  },{capture:true});
  listen(canvas,'wheel',e=>{
   if(!onGraph(e))return;
   e.preventDefault();
   const p=point(e),unit=e.deltaMode===1?16:e.deltaMode===2?view.H:1;
   if(!e.ctrlKey&&!e.metaKey&&(e.shiftKey||e.deltaX))pan(-(e.deltaX||e.deltaY)*unit,e.shiftKey?0:-e.deltaY*unit);
   else zoom(view.z*Math.exp(-e.deltaY*unit*(e.ctrlKey ? .01 : .002)),p.x,p.y);
  },{passive:false});
  listen(canvas,'focusin',e=>{
   if(e.target.closest('.flStage')&&e.target.matches(':focus-visible')){
    canvas.scrollLeft=canvas.scrollTop=0;reveal(':focus');
   }
  });
  listen(document,'keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target.closest('select,input,textarea,[contenteditable=true]'))return;
   if(e.code==='Space'&&!e.target.closest('button,a')&&(canvas.contains(e.target)||canvas.matches(':hover'))){
    e.preventDefault();space=true;showMode();return;
   }
   if(!onGraph(e))return;
   const direction={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50]}[e.key];
   if(direction)pan(...direction);
   else if(e.key==='0')fit(true);
   else if(['+','=','-'].includes(e.key))zoom(view.z*(e.key==='-'?1/1.2:1.2));
   else return;
   e.preventDefault();
  });
  listen(document,'keyup',e=>{if(space&&e.code==='Space'){space=false;showMode()}});
  listen(window,'blur',()=>{space=false;showMode();pointers.clear();dragging=false;canvas.classList.remove('vp42moving')});
 }
 return {controls,mount,clear,reveal};
})();
