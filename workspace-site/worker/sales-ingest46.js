// Temporary import state belongs to the input. Leaving this form releases the chosen file.
const ingest46=(()=>{
 const forms=new WeakMap(),limit=120000;
 const size=n=>n<1024?n+' B':(n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB').replace('.',',');
 const fmt=n=>n.toLocaleString('vi-VN');
 function fields(){
  return '<div class="kingest46">'+
   '<label class="kiDrop">'+icon('Upload')+'<span><b>Chọn tệp</b> hoặc kéo thả vào đây</span>'+
    '<small>Word, Excel, CSV, TSV, TXT, MD · Tối đa 12 MB</small>'+
    '<input id="kupload45" type="file" aria-label="Chọn tệp trên máy" accept=".txt,.md,.docx,.csv,.tsv,.xlsx,.pdf,.jpeg,.jpg,.png"></label>'+
   '<div class="kiFile" id="kiFile46" hidden>'+icon('FileText')+'<span id="kiName46"></span>'+
    '<button type="button" class="kghost45" data-ki="retry" hidden>'+icon('RotateCcw')+'Đọc lại</button>'+
    '<button type="button" class="kghost45" data-ki="clear" aria-label="Bỏ tệp và nội dung" title="Bỏ tệp và nội dung">'+icon('X')+'</button></div>'+
   '<div id="kstatus45" role="status">Với PDF hoặc ảnh, hãy dán phần văn bản cần tra cứu bên dưới.</div>'+
   '<label class="kiBody"><span>Nội dung để tra cứu <small id="kiLength46">0 / 120.000 ký tự</small></span>'+
    '<textarea id="kbody45" maxlength="120000" required rows="6" placeholder="Dán văn bản hoặc kiểm tra nội dung đã đọc từ tệp…"></textarea></label>'+
   '<details id="kiPreview46" hidden><summary></summary><div class="kiControls">'+
    '<button type="button" data-ki="prev" aria-label="Đoạn trước">'+icon('ChevronLeft')+'</button><b id="kiHeading46"></b>'+
    '<button type="button" data-ki="next" aria-label="Đoạn sau">'+icon('ChevronRight')+'</button></div>'+
    '<div id="kiText46"></div></details></div>';
 }
 function render(input,index=0){
  const s=forms.get(input),body=byId('kbody45').value,text=body.trim(),box=byId('kiPreview46');
  byId('kiLength46').textContent=fmt(body.length)+' / 120.000 ký tự';
  box.hidden=!text;
  if(!text){box.open=false;byId('kiText46').textContent='';return}
  // Edited or pasted text is split the same way as the save path in knowledge45.
  const parts=text===s?.importText?s.parts:null,n=parts?.length||Math.ceil(text.length/1800);
  const i=Math.max(0,Math.min(n-1,index)),part=parts?.[i];
  box.dataset.index=String(i);
  box.querySelector('summary').textContent='Xem trước '+fmt(n)+' đoạn dùng để tra cứu';
  box.querySelector('[data-ki=prev]').disabled=i===0;
  box.querySelector('[data-ki=next]').disabled=i===n-1;
  byId('kiHeading46').textContent=(i+1)+' / '+n+'  ·  '+(part?.heading||'Phần '+(i+1));
  byId('kiText46').textContent=part?.text||text.slice(i*1800,(i+1)*1800);
  byId('kiText46').scrollTop=0;
 }
 function status(text,tone=''){
  const el=byId('kstatus45');el.dataset.tone=tone;el.textContent=text;
 }
 function reset(s){
  Object.assign(s,{rawText:'',fileInfo:null,importText:'',parts:[],confirmed:''});
 }
 const base=f=>f.name.replace(/\.\w+$/,'').slice(0,100);
 async function ingest(input,s){
  const file=input.files?.[0];if(!file||input.disabled)return;
  const field=byId('kbody45'),title=byId('ktitle45'),fileRow=byId('kiFile46');
  forms.set(input,s);
  const format=file.name.toLowerCase().split('.').pop();
  function suggestName(){
   if(!title.value.trim()||title.value===input.dataset.suggested)title.value=base(file);
   input.dataset.suggested=base(file);
  }
  input.disabled=true;field.readOnly=true;
  fileRow.hidden=false;
  fileRow.querySelector('[data-ki=clear]').disabled=true;
  fileRow.querySelector('[data-ki=retry]').hidden=true;
  byId('kiName46').textContent=file.name+' · '+size(file.size);
  status('Đang đọc tệp tại máy…','loading');
  try{
   const parts=await importFile45(file);
   let rawText='';
   if(['txt','md','csv','tsv'].includes(format)){
    // Keep the original line endings. Never retain an oversized raw CSV as a second copy.
    const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());
    if(raw.length<=limit)rawText=raw;
   }
   if(byId('kupload45')!==input)return;
   reset(s);
   s.parts=parts;s.importText=parts.map(p=>p.text).join('\n\n').trim();
   s.fileInfo={name:file.name,format,bytes:file.size};s.rawText=rawText;
   suggestName();
   field.value=s.importText;
   status('Đã đọc '+fmt(parts.length)+' đoạn. Kiểm tra nội dung trước khi lưu.','ok');
  }catch(error){
   if(byId('kupload45')!==input)return;
   // A failed replacement must not silently discard a draft.
   if(!field.value.trim()){
    reset(s);
    suggestName();
   }
   fileRow.querySelector('[data-ki=retry]').hidden=false;
   status((error.message||'Không đọc được tệp. Hãy chọn tệp khác hoặc dán văn bản.')+
    (field.value.trim()?' Vẫn giữ nội dung trước đó.':''),'warn');
  }finally{
   if(byId('kupload45')===input){
    input.disabled=false;field.readOnly=false;
    fileRow.querySelector('[data-ki=clear]').disabled=false;
    render(input);
   }
  }
 }
 document.addEventListener('click',e=>{
  const btn=e.target.closest?.('.kingest46 [data-ki]');if(!btn)return;
  const op=btn.dataset.ki,input=byId('kupload45'),s=forms.get(input);
  if(input.disabled)return;
  if(op==='retry'&&s)return ingest(input,s);
  if(op==='clear'){
   const title=byId('ktitle45');
   if(title.value===input.dataset.suggested)title.value='';
   delete input.dataset.suggested;
   if(s)reset(s);
   input.value='';byId('kbody45').value='';byId('kiFile46').hidden=true;
   status('Có thể chọn một tệp khác hoặc dán văn bản.');
   render(input);input.focus();return;
  }
  render(input,Number(byId('kiPreview46').dataset.index)+(op==='next'?1:-1));
 });
 document.addEventListener('input',e=>{
  if(e.target.id!=='kbody45')return;
  const input=byId('kupload45'),s=forms.get(input);
  if(s)s.confirmed='';
  render(input);
  if(e.target.value.trim()){
   const same=s?.importText===e.target.value.trim();
   status(same?'Đã đọc nội dung từ tệp.':s?.fileInfo?'Đã chỉnh sửa. Các đoạn sẽ được tách lại khi lưu.':'Đang dùng văn bản nhập tay.');
  }else status('Hãy nhập nội dung cần tra cứu.');
 });
 document.addEventListener('paste',e=>{
  if(e.target.id!=='kbody45'||!e.clipboardData)return;
  const f=e.target,length=f.value.length-(f.selectionEnd-f.selectionStart)+e.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n').length;
  if(length>limit){e.preventDefault();status('Nội dung vượt 120.000 ký tự. Hãy tách thành các tài liệu nhỏ hơn.','warn')}
 });
 for(const event of ['dragover','dragleave','drop'])document.addEventListener(event,e=>{
  const zone=e.target.closest?.('.kingest46 .kiDrop');if(!zone)return;
  e.preventDefault();zone.classList.toggle('isOver',event==='dragover');
  if(event!=='drop')return;
  const input=byId('kupload45'),files=e.dataTransfer?.files;
  if(input.disabled)return;
  if(files?.length!==1)return status('Mỗi lần chỉ nhận một tệp.','warn');
  input.files=files;input.dispatchEvent(new Event('change',{bubbles:true}));
 });
 return {fields,ingest};
})();
