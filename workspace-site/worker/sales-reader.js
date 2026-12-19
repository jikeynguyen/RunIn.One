// Inventory report reader. No network, rendering, persistence or formula evaluation.
async function readInventory28(file,wordXML=false) {
  const MB = 1048576, maxRows = 15000, maxCols = 128;
  const fail = msg => { throw new Error(msg); };
  const invalid = () => fail(wordXML?'Tệp Word không hợp lệ hoặc bị hỏng. Hãy lưu lại thành .docx.':'Tệp không hợp lệ hoặc bị hỏng. Hãy xuất lại báo cáo dạng dữ liệu.');
  const tooLarge = () => fail(wordXML?'Tài liệu Word quá lớn sau giải nén. Hãy tách tài liệu hoặc dán nội dung cần đọc.':'Báo cáo quá lớn. Hãy xuất riêng một kho hoặc giảm số cột, tối đa 15.000 dòng và 128 cột mỗi trang.');
  const dec = new TextDecoder('utf-8', {fatal:true});
  const decode = bytes => {
    try { return dec.decode(bytes); }
    catch { fail(wordXML?'Không đọc được nội dung Word. Hãy lưu lại thành .docx hoặc dán văn bản.':'Không đọc được văn bản. Hãy xuất lại thành Excel .xlsx hoặc CSV UTF-8.'); }
  };
  if (!file || !file.size) fail('Hãy chọn một báo cáo có dữ liệu.');
  if (file.size > 12 * MB) fail('Tệp vượt 12 MB. Hãy xuất riêng dữ liệu cần tra cứu.');
  const ext = String(file.name).toLowerCase().split('.').pop();
  if (wordXML) {
    if (ext!=='docx') invalid();
  } else if (!['xlsx','csv','tsv'].includes(ext)) fail('Hãy lưu lại báo cáo ở dạng .xlsx, .csv hoặc .tsv. Không hỗ trợ .xls và tệp có macro.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!bytes.length || bytes.length > 12 * MB) invalid();
  let cells = 0;
  const put = (row, col, val) => {
    if (col < 0 || col >= maxCols || ++cells > 350000 || val.length > 32767) tooLarge();
    while (row.length < col) row.push('');
    if (row.length !== col) invalid();
    row.push(val);
  };
  if (!wordXML && ext !== 'xlsx') {
    let raw = decode(bytes);
    if (raw.includes('\0')) fail('Dữ liệu không phải CSV UTF-8. Hãy lưu lại với mã hóa UTF-8.');
    const hint = raw.match(/^sep=([,;\t])(?:\r\n|\n|\r)/i);
    if (hint) raw = raw.slice(hint[0].length);
    function separator() {
      const counts = [0,0,0], scores = [0,0,0], chars = ['\t',';',','];
      let inQuote = false, n = 0;
      for (let i=0; i<=raw.length && n<35; i++) {
        const c = raw[i];
        if (c === '"') {
          if (inQuote && raw[i+1] === '"') i++;
          else inQuote = !inQuote;
        } else if (!inQuote && (i===raw.length || c==='\n' || c==='\r')) {
          if (counts.some(Boolean)) {
            counts.forEach((k,j) => { if (k) scores[j] += 1 + Math.min(k,8)/100; });
            counts.fill(0); n++;
          }
        } else if (!inQuote && chars.includes(c)) counts[chars.indexOf(c)]++;
      }
      if (!scores.some(Boolean)) fail('Không tìm thấy các cột dữ liệu. Hãy dùng dấu phẩy, chấm phẩy hoặc tab để tách cột.');
      return chars[scores.indexOf(Math.max(...scores))];
    }
    const sep = hint?.[1] || (ext==='tsv' ? '\t' : separator());
    const rows = [];
    let row=[], field='', quoted=false, closed=false;
    for (let i=0;i<=raw.length;i++) {
      const c = raw[i];
      if (quoted) {
        if (i===raw.length) fail('Thiếu dấu ngoặc kép ở dòng dữ liệu '+(rows.length+1)+'.');
        if (c==='"') {
          if (raw[i+1]==='"') { field+='"'; i++; }
          else { quoted=false; closed=true; }
        } else field += c;
      } else if (c===sep || c==='\r' || c==='\n' || i===raw.length) {
        if (i===raw.length && !field && !row.length && !closed) break;
        if (/^\s*=/.test(field)) fail('Dòng '+(rows.length+1)+' có công thức. Hãy xuất kết quả dưới dạng giá trị.');
        put(row,row.length,field);
        field=''; closed=false;
        if (c!==sep) {
          if (rows.length>=maxRows) tooLarge();
          rows.push(row); row=[];
          if (c==='\r' && raw[i+1]==='\n') i++;
        }
      } else if (closed) {
        if (c!==' ' && c!=='\t') fail('Sai dấu phân cách ở dòng dữ liệu '+(rows.length+1)+'. Hãy kiểm tra định dạng CSV.');
      } else if (c==='"' && !field) quoted=true;
      else field+=c;
      if (field.length>32767) tooLarge();
    }
    if (!rows.some(r=>r.some(v=>v.trim()))) fail('Báo cáo không có dữ liệu.');
    return [{name:file.name,rows}];
  }

  // Inspect the ZIP index first. Only read OOXML parts required for the table.
  const view = new DataView(bytes.buffer);
  const u16 = i => i>=0 && i+2<=bytes.length ? view.getUint16(i,true) : invalid();
  const u32 = i => i>=0 && i+4<=bytes.length ? view.getUint32(i,true) : invalid();
  const locked = () => fail(wordXML?'Không thể đọc tệp Word được mã hóa. Hãy dán phần văn bản được phép sử dụng.':'Không đọc được tệp có mật khẩu hoặc tệp Excel đời cũ. Hãy xuất bản .xlsx không mã hóa chỉ gồm các cột được chia sẻ.');
  if (bytes.length>=4 && u32(0)===0xe011cfd0) locked();
  let end = bytes.length-22;
  const lower = Math.max(0, end-65535);
  while (end>=lower && (u32(end)!==0x06054b50 || end+22+u16(end+20)!==bytes.length)) end--;
  if (end<lower || u16(end+4) || u16(end+6) || u16(end+8)!==u16(end+10)) invalid();
  const entries = new Map(), count = u16(end+10), dir = u32(end+16);
  if (count>512) tooLarge();
  if (dir+u32(end+12)!==end) invalid();
  let total=0, p=dir;
  for (let i=0;i<count;i++) {
    if (p+46>end || u32(p)!==0x02014b50) invalid();
    const method=u16(p+10), crc=u32(p+16), packed=u32(p+20), size=u32(p+24);
    const len=u16(p+28), pos=u32(p+42), next=p+46+len+u16(p+30)+u16(p+32);
    if (u16(p+8)&1) locked();
    if (next>end || pos+30>dir || u32(pos)!==0x04034b50 || u16(pos+8)!==method) invalid();
    const name = decode(bytes.subarray(p+46,p+46+len));
    const start = pos+30+u16(pos+26)+u16(pos+28);
    if (entries.has(name) || start+packed>dir || name!==decode(bytes.subarray(pos+30,pos+30+u16(pos+26)))) invalid();
    if (/vbaProject\.bin$/i.test(name)) fail(wordXML?'Hãy lưu thành tệp .docx không có macro.':'Hãy xuất dữ liệu ra một tệp .xlsx không có macro.');
    total += size;
    if (total>48*MB || size>24*MB) tooLarge();
    entries.set(name,{start,packed,size,method,crc});
    p=next;
  }
  if (p!==end) invalid();
  const crcTable = Array.from({length:256},(_,i)=>{
    for (let k=0;k<8;k++) i=(i>>>1)^((i&1)?0xedb88320:0);
    return i;
  });
  const elements = (el,tag) => el.getElementsByTagNameNS('*',tag);
  const xml = async name => {
    const entry=entries.get(name);
    if (!entry) invalid();
    const {start,packed,size,method,crc}=entry;
    const compressed=bytes.subarray(start,start+packed);
    let out;
    if (method===0 && packed===size) out=compressed;
    else if (method===8) {
      let stream;
      try { stream=new DecompressionStream('deflate-raw'); }
      catch { fail(wordXML?'Trình duyệt chưa hỗ trợ giải nén Word. Hãy dán văn bản.':'Trình duyệt chưa hỗ trợ giải nén Excel. Hãy dùng CSV UTF-8.'); }
      const reader=new Blob([compressed]).stream().pipeThrough(stream).getReader();
      out=new Uint8Array(size);
      let off=0;
      try {
        for (;;) {
          const {done,value}=await reader.read();
          if (done) break;
          if (off+value.length>size) { await reader.cancel(); invalid(); }
          out.set(value,off); off+=value.length;
        }
      } catch { invalid(); }
      if (off!==size) invalid();
    } else invalid();
    let check=-1;
    for (const b of out) check=(check>>>8)^crcTable[(check^b)&255];
    if (((check^-1)>>>0)!==crc) invalid();
    const text=decode(out);
    if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text)) invalid();
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if (!doc.documentElement || elements(doc,'parsererror').length) invalid();
    return doc;
  };
  // Only the knowledge importer opts in. Inventory callers still require a workbook.
  if (wordXML) return xml('word/document.xml');
  const book=await xml('xl/workbook.xml'), rels=await xml('xl/_rels/workbook.xml.rels');
  const paths=new Map();
  for (const rel of elements(rels,'Relationship')) {
    if (!/\/worksheet$/.test(rel.getAttribute('Type')||'')) continue;
    if (rel.getAttribute('TargetMode')==='External') invalid();
    let path=rel.getAttribute('Target')||'';
    path=path.startsWith('/') ? path.slice(1) : 'xl/'+path.replace(/^\.\//,'');
    if (!/^xl\/worksheets\/[^/\\]+\.xml$/.test(path)) invalid();
    paths.set(rel.getAttribute('Id'),path);
  }
  const textOf = element => {
    let s='';
    for (const t of elements(element,'t')) if (['si','r','is'].includes(t.parentNode.localName)) s+=t.textContent;
    return s;
  };
  const shared=[];
  if (entries.has('xl/sharedStrings.xml')) {
    const strings=await xml('xl/sharedStrings.xml');
    for (const si of elements(strings,'si')) {
      if (shared.length>=350000) tooLarge();
      shared.push(textOf(si));
    }
  }
  // Text SKUs remain strings. Also respect plain numeric zero-padding masks.
  const masks=[];
  if (entries.has('xl/styles.xml')) {
    const styles=await xml('xl/styles.xml'), formats=new Map();
    for (const fmt of elements(styles,'numFmt')) {
      const code=fmt.getAttribute('formatCode')||'';
      if (/^0{2,64}$/.test(code)) formats.set(fmt.getAttribute('numFmtId'),code.length);
    }
    const xfs=elements(styles,'cellXfs')[0];
    if (xfs) for (const xf of elements(xfs,'xf')) masks.push(formats.get(xf.getAttribute('numFmtId'))||0);
  }
  const sheets=[], seen=new Set();
  for (const sheet of elements(book,'sheet')) {
    const id=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value;
    const path=paths.get(id);
    if (!path) continue;
    if (seen.has(path)) invalid();
    seen.add(path);
    if (seen.size>20) tooLarge();
    const name=sheet.getAttribute('name')||'Trang '+seen.size, rows=[];
    const tab=await xml(path), data=elements(tab,'sheetData')[0];
    if (!data) invalid();
    for (const line of elements(data,'row')) {
      const n=Number(line.getAttribute('r')||rows.length+1);
      if (!Number.isInteger(n) || n<=rows.length) invalid();
      if (n>maxRows) tooLarge();
      const row=[];
      for (const c of elements(line,'c')) {
        const ref=c.getAttribute('r'), type=c.getAttribute('t')||'n';
        let col=row.length;
        if (ref) {
          const match=/^([A-Z]{1,3})([1-9]\d*)$/.exec(ref);
          if (!match || +match[2]!==n) invalid();
          col=0;
          for (const letter of match[1]) col=col*26+letter.charCodeAt(0)-64;
          col--;
        }
        const raw=elements(c,'v')[0]?.textContent??'';
        if (type==='e' || (elements(c,'f').length && !raw.trim()))
          fail('Ô '+(ref||'ở dòng '+n)+' trong trang '+name+' bị lỗi hoặc chưa có kết quả công thức. Hãy xuất báo cáo dưới dạng giá trị.');
        let val=raw;
        if (type==='s') {
          if (!/^\d+$/.test(raw) || shared[Number(raw)]===undefined) invalid();
          val=shared[Number(raw)];
        } else if (type==='inlineStr') val=textOf(c);
        else if (type==='n' && /^\d+$/.test(raw)) val=raw.padStart(masks[Number(c.getAttribute('s')||0)]||0,'0');
        if(type==='n'&&raw.trim()){row.numeric??=new Set();row.numeric.add(col)}
        put(row,col,val);
      }
      while (rows.length<n-1) rows.push([]);
      rows.push(row);
    }
    sheets.push({name,rows});
  }
  if (!sheets.some(sheet=>sheet.rows.some(row=>row.some(v=>v.trim())))) fail('Không có trang tính chứa dữ liệu kho.');
  return sheets;
}
