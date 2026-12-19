if(!location.hash){if(location.protocol==='file:')location.replace('#calendar');else history.replaceState(null,'','#inbox')}
const runinSession=()=>{
 try{for(const key of ['nhap28','mail32','studio31'])sessionStorage.removeItem('runin:DEMO:minh.kd:'+key)}catch{}
 document.body.replaceChildren();
 const back=document.createElement('button');back.textContent='Mở lại bản mô phỏng · Nguyễn Minh';
 back.style.cssText='display:block;margin:20vh auto;padding:14px;border:1px solid #ccc;border-radius:9px';
 back.onclick=()=>location.reload();document.body.append(back);
};
