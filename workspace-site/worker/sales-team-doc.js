// Build a minimal Word document in memory from the employee-visible draft.
function downloadTeamDoc33({title,lines}){
 const heading=String(title||'Bản tổng hợp').trim()||'Bản tổng hợp';
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const ns='http://schemas.openxmlformats.org/';
 const text=value=>String(value).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'')
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const paragraph=(value,size,color,bold=false)=>
  '<w:p><w:pPr>'+(bold?'<w:keepNext/>':'')+'<w:spacing w:after="180" w:line="310" w:lineRule="auto"/></w:pPr>'+
  '<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/>'+(bold?'<w:b/>':'')+
  '<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/><w:lang w:val="vi-VN"/></w:rPr>'+
  '<w:t xml:space="preserve">'+text(value)+'</w:t></w:r></w:p>';
 const parts={
  '[Content_Types].xml':xml+'<Types xmlns="'+ns+'package/2006/content-types">'+
   '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
   '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels':xml+'<Relationships xmlns="'+ns+'package/2006/relationships">'+
   '<Relationship Id="rId1" Type="'+ns+'officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml':xml+'<w:document xmlns:w="'+ns+'wordprocessingml/2006/main"><w:body>'+
   paragraph('RunIn.One    ·    Bản nháp · Dữ liệu mô phỏng',20,'29558D',true)+
   paragraph(heading,34,'112C4B',true)+
   lines.flatMap(line=>String(line).split(/\r\n?|\n/)).map(line=>paragraph(line,23,'252F3C')).join('')+
   '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1280" w:right="1200" w:bottom="1280" w:left="1200" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>'
 };
 // ZIP method 0 (stored). All paths are constant ASCII strings, lengths count UTF-8 bytes.
 const utf8=new TextEncoder(),chunks=[],directory=[];
 const u16=n=>[n&255,(n>>>8)&255],u32=n=>[...u16(n),...u16(n>>>16)];
 let offset=0,dirSize=0;
 for(const [path,content] of Object.entries(parts)){
  const name=utf8.encode(path),data=utf8.encode(content);
  let crc=0xffffffff;
  for(const byte of data){
   crc^=byte;
   for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  const fields=[...u16(20),...u16(0),...u16(0),...u16(0),...u16(0x21),...u32(~crc),
   ...u32(data.length),...u32(data.length),...u16(name.length),...u16(0)];
  const local=new Uint8Array([...u32(0x04034b50),...fields,...name]);
  const entry=new Uint8Array([...u32(0x02014b50),...u16(20),...fields,...u16(0),...u16(0),
   ...u16(0),...u32(0),...u32(offset),...name]);
  chunks.push(local,data);directory.push(entry);
  offset+=local.length+data.length;dirSize+=entry.length;
 }
 const tail=new Uint8Array([...u32(0x06054b50),...u32(0),...u16(directory.length),...u16(directory.length),
  ...u32(dirSize),...u32(offset),...u16(0)]);
 const blob=new Blob([...chunks,...directory,tail],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 const link=document.createElement('a'),url=URL.createObjectURL(blob);
 const safe=heading.normalize('NFC').replace(/[^\p{L}\p{N}-]+/gu,'_').slice(0,72).replace(/^_+|_+$/g,'');
 link.download='RunInOne_'+(safe||'Ban_nhap')+'.docx';link.href=url;link.hidden=true;
 document.body.append(link);
 try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
}
