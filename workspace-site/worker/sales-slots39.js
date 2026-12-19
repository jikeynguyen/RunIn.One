// Vietnam wall times throughout. UTC arithmetic on day keys avoids browser time zone shifts.
const slots39=(()=>{
 const pad=n=>String(n).padStart(2,'0');
 const validTime=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
 function validDate(s){
  if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s)||s.startsWith('0000'))return false;
  const d=new Date(s+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
 }
 const shift=(date,n)=>new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10);
 const begin=a=>Date.parse(a.date+'T'+a.time+':00+07:00');
 const span=a=>60000*(Number(a.duration)||30);
 function clash(events,slot,excludeId=''){
  const start=begin(slot),end=start+span(slot);
  return events.find(a=>{
   if(excludeId&&a.id===excludeId)return false;
   const at=begin(a);
   return at<end&&at+span(a)>start;
  })||null;
 }
 function suggest(events,date,duration=30,excludeId='',now=day28()){
  const today=now.slice(0,10),out=[];
  if(!Number.isInteger(+duration)||duration<=0||duration>270)return out;
  let day=validDate(date)&&date>=today?date:today;
  // Each full day offers at least one slot. Each busy event can span two days.
  for(let i=0;i<events.length*2+4&&validDate(day);i++,day=shift(day,1)){
   for(const [from,until] of [[480,720],[780,1050]]){
    for(let m=from;m+Number(duration)<=until;m+=30){
     const time=pad(Math.floor(m/60))+':'+pad(m%60);
     if(day+'T'+time<=now||clash(events,{date:day,time,duration},excludeId))continue;
     out.push({date:day,time});
     if(out.length===3)return out;
    }
   }
  }
  return out;
 }
 function parse(text,defaultDate,now=day28()){
  const today=now.slice(0,10);
  let date=defaultDate||today,time='',duration=30,error='';
  let title=String(text||'').normalize('NFC').trim().replace(/\s+/gu,' ');
  // Match without accents, preserving the original spelling of names in the draft.
  const take=m=>{
   title=(title.slice(0,m.index)+' '+title.slice(m.index+m[0].length)).trim().replace(/\s+/g,' ');
   return m;
  };
  const find=re=>{const m=simplify(title).match(re);return m&&take(m)};
  find(/^(?:(?:hay|vui long) )?(?:dat lich|len lich|sap lich|tao lich|hen lich|tao cuoc hop)(?: giup (?:toi|minh))?\b/);
  const numeric=find(/\b(?:vao )?(?:ngay )?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b(?!\/)/);
  const weekday=find(/\b(?:vao )?(?:thu (hai|ba|tu|nam|sau|bay|[2-7])|chu nhat|cn)(?: (tuan sau|tuan nay|toi))?\b/);
  if(numeric){
   const [,d,m,y]=numeric;
   date=(y||today.slice(0,4))+'-'+pad(m)+'-'+pad(d);
  }else if(weekday){
   const [,name,week]=weekday;
   const dow=({hai:2,ba:3,tu:4,nam:5,sau:6,bay:7})[name]||Number(name)||8;
   let delta=dow-2-(new Date(today).getUTCDay()+6)%7;
   if(week==='tuan sau'||(week!=='tuan nay'&&(delta<0||(!delta&&week==='toi'))))delta+=7;
   date=shift(today,delta);
  }else{
   const day=find(/\b(?:vao )?(hom nay|ngay mai|ngay mot|ngay kia)\b/);
   if(day)date=shift(today,day[1]==='hom nay'?0:day[1]==='ngay mai'?1:2);
   else{
    // "Bình Minh" and "với Mai" are names. "Một" is not "mốt".
    const relative=[...simplify(title).matchAll(/\b(mai|nay|mot)\b/g)].find(m=>
     !/\b(?:bach|voi|chi|anh|co|ban|em|le|thanh) $/.test(simplify(title.slice(0,m.index)))&&
     (m[1]!=='mot'||title.slice(m.index,m.index+3).toLowerCase()==='mốt'));
    if(relative)date=shift(today,({mai:1,nay:0,mot:2})[take(relative)[1]]);
   }
  }
  if(!validDate(date)){date='';error='Kiểm tra lại ngày họp.'}
  // Remove explicit durations first so "trong 1 giờ" never becomes the start time.
  const length=find(/\b(?:trong|keo dai|thoi luong) (\d+)\s*(gio|h|tieng|phut|p)(?: (\d+)\s*phut| (ruoi))?\b/)||
   find(/\b(\d+)\s*(tieng)(?: (\d+)\s*phut| (ruoi))?\b/);
  const endMatch=simplify(title).match(/\b(?:den|toi) (\d{1,2})(?::(\d{1,2})|\s*(?:h|gio)(?:\s*(\d{2})(?:\s*phut)?| (ruoi))?)\b/);
  const stop=endMatch&&!/^(tôi|tối)$/iu.test(title.slice(endMatch.index,endMatch.index+3))?take(endMatch):null;
  const clock=find(/\b(?:vao |tu )?(?:luc )?(\d{1,2})(?:\s*:\s*(\d{1,2})|\s*(?:h|gio)(?:\s*(\d{2})(?:\s*phut)?| (ruoi))?)\b/)||
   find(/\b(?:vao |tu )?luc (\d{1,2})\b(?!\s*(?:phut|p)\b)/)||
   find(/\b(\d{1,2})(?= (?:sang|trua|chieu|toi)\b)/);
  if(clock){
   // Distinguish "tối" from the pronoun "tôi" after folding accents.
   const part=[...simplify(title).matchAll(/\b(?:vao )?(?:buoi )?(sang|trua|chieu|toi)\b/g)].find(m=>
    !/(?:tôi|chiếu)$/iu.test(title.slice(m.index,m.index+m[0].length)));
   if(part)take(part);
   let hour=Number(clock[1]);
   if(part&&part[1]!=='sang'&&hour<12)hour+=12;
   if(part?.[1]==='sang'&&hour===12)hour=0;
   time=pad(hour)+':'+pad(clock[2]||clock[3]||(clock[4]?30:0));
   if(!validTime(time)){time='';error=error||'Kiểm tra lại giờ bắt đầu.'}
   if(stop&&time){
    let until=Number(stop[1]);
    if(part&&part[1]!=='sang'&&until<12)until+=12;
    const minute=Number(stop[2]||stop[3]||(stop[4]?30:0));
    const minutes=(until-hour)*60+minute-Number(time.slice(3));
    if(until>24||minute>59||minutes<=0||minutes>480){time='';error='Kiểm tra lại giờ kết thúc.'}
    else duration=minutes;
   }
  }else if(stop)error=error||'Cần chọn giờ bắt đầu.';
  const mins=length||find(/\b(\d+)\s*(phut|p|gio)\b/);
  if(mins){
   const requested=Number(mins[1])*(mins[2].startsWith('p')?1:60)+Number(mins[3]||(mins[4]?30:0));
   if(stop&&requested!==duration){time='';error=error||'Giờ kết thúc và thời lượng chưa khớp.'}
   duration=requested;
   if(!Number.isSafeInteger(duration)||duration<=0){duration=30;error=error||'Kiểm tra lại thời lượng họp.'}
  }
  title=title.replace(/^[,.:;\s-]+|[,.;:\s-]+$/g,'').replace(/\s+([,.])/g,'$1');
  title=title.charAt(0).toUpperCase()+title.slice(1);
  return {date,time,duration,title,error};
 }
 return {parse,clash,suggest,validDate,validTime};
})();
