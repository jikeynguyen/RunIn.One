// Read locally into plain text. The caller chooses whether to save the result.
async function importFile45(file){
 const limit=120000,maxBytes=12*1048576,parts=[];
 const large=()=>{throw Error('Nội dung vượt 120.000 ký tự. Hãy tách tệp hoặc chỉ dán phần cần đọc.')};
 if(!file?.size)throw Error('Chọn một tệp có nội dung.');
 if(file.size>maxBytes)throw Error('Tệp vượt 12 MB. Hãy chia nhỏ trước khi nhập.');
 const ext=String(file.name).toLowerCase().split('.').pop();
 let count=0,heading='',lines=[],length=0;
 function flush(){
  const text=lines.join('\n').trim();
  if(text)parts.push({heading:heading||'Phần '+(parts.length+1),text});
  lines=[];length=0;
 }
 function append(line,label='',section=false){
  count+=line.length+(count?1:0);
  if(count>limit)large();
  if(!line.trim())return;
  if(section||length+line.length>2400)flush();
  if(!lines.length)heading=label;
  lines.push(line);length+=line.length+1;
 }
 if(['xlsx','csv','tsv'].includes(ext)){
  for(const sheet of await readInventory28(file)){
   flush();
   sheet.rows.forEach((row,i)=>{
    if(row.some(value=>value.trim()))append(row.join('\t'),sheet.name+' · Từ dòng '+(i+1));
   });
  }
 }else if(ext==='docx'){
  const doc=await readInventory28(file,true);
  const tag=n=>n.localName.split(':').pop();
  const body=Array.from(doc.documentElement.children).find(el=>tag(el)==='body');
  if(!body||tag(doc.documentElement)!=='document')throw Error('Không tìm thấy phần nội dung tài liệu Word.');
  let paragraph=0;
  // Read only visible text runs. Keep cells in a table row together.
  function walk(node,depth=0,inCell=false){
   if(depth>100)throw Error('Bố cục Word quá phức tạp. Hãy dán phần văn bản cần đọc.');
   const type=tag(node);
   if(['del','moveFrom','drawing','pict','object','AlternateContent'].includes(type))return '';
   if(type==='t')return node.textContent;
   if(type==='tab')return '\t';
   if(type==='br'||type==='cr')return '\n';
   if(type==='r'&&node.getElementsByTagNameNS('*','vanish').length)return '';
   const children=Array.from(node.children);
   const readChild=c=>walk(c,depth+1,inCell||type==='tc');
   if(type==='p'||type==='tr'){
    const s=children.map(readChild).join(type==='tr'?'\t':'');
    if(inCell)return s;
    paragraph++;
    const style=node.getElementsByTagNameNS('*','pStyle')[0];
    const title=style&&Array.from(style.attributes).some(a=>/^(heading\s*\d+|title)$/i.test(a.value));
    append(s,title?s.trim().slice(0,100):'Đoạn '+paragraph,title);
    return '';
   }
   return children.map(readChild).filter(Boolean).join(type==='tc'?' · ':'');
  }
  walk(body);
 }else if(ext==='txt'||ext==='md'){
  const bytes=await file.arrayBuffer();
  if(bytes.byteLength>maxBytes)throw Error('Tệp vượt 12 MB. Hãy chia nhỏ trước khi nhập.');
  let raw;
  try{raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
  catch{throw Error('Không đọc được văn bản. Hãy lưu tệp với mã hóa UTF-8.')}
  if(raw.includes('\0'))throw Error('Hãy lưu văn bản thuần với mã hóa UTF-8.');
  raw=raw.replace(/\r\n?/g,'\n');
  if(raw.length>limit)large();
  raw.split('\n').forEach((line,i)=>{
   const title=ext==='md'&&line.match(/^#{1,6}\s+(.+)/);
   append(line,title?title[1].trim().slice(0,100):'Từ dòng '+(i+1),!!title);
  });
 }else if(['pdf','png','jpg','jpeg','webp','gif','bmp','heic','tif','tiff','avif','svg'].includes(ext)||file.type?.startsWith('image/')){
  throw Error('Bản mô phỏng chưa hỗ trợ đọc PDF hoặc nhận dạng chữ trong ảnh. Hãy sao chép và dán nội dung văn bản thủ công.');
 }else throw Error('Hỗ trợ .docx, .xlsx, .csv, .tsv, .txt và .md. Với định dạng khác, hãy dán nội dung thủ công.');
 flush();
 if(!parts.length)throw Error('Không tìm thấy văn bản để đọc. Hãy kiểm tra tệp hoặc dán nội dung thủ công.');
 if(parts.reduce((n,p)=>n+p.text.length+2,-2)>limit)large();
 return parts;
}
