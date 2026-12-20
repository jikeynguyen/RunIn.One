// Local, deterministic ranking. Only references survive the query, never cached source text.
const search46=(()=>{
 const stop=new Set('gi minh toi cho hoi la cua tu duoc voi va ai hay ve phai can the nao bao nhieu theo giup mot trong khi ban o khong co nhu tai lieu tim kiem tra doc trang hien nay'.split(' '));
 const terms=q=>[...new Set(clean28(q).split(' ').filter(w=>w&&!stop.has(w)))].slice(0,40);
 const summary=q=>/\b(tom tat|noi dung chinh|tong hop tai lieu)\b/.test(clean28(q));
 const tokens=text=>String(text).matchAll(/[\p{L}\p{M}\d]+/gu);
 function highlight(text,query){
  const words=terms(query);
  if(!words.length||summary(query))return esc(text);
  let out='',start=0;
  for(const m of tokens(text)){
   if(!words.includes(simplify(m[0])))continue;
   out+=esc(text.slice(start,m.index))+'<mark>'+esc(m[0])+'</mark>';
   start=m.index+m[0].length;
  }
  return out+esc(text.slice(start));
 }
 function rank(docs,query){
  const q=clean28(query),words=terms(q),brief=summary(q),matches=[];
  const contains=(txt,w)=>(' '+txt+' ').includes(' '+w+' ');
  const tender=/\b(ho so moi thau|hsmt|co cq)\b/,hotel=/\b(luu tru|khach san)\b/;
  const pairs=words.slice(1).map((w,i)=>words[i]+' '+w);
  for(const d of docs){
   const title=clean28(d.title);
   for(const [i,p] of d.sections.entries()){
    const ref={id:d.id,i,version:d.version};
    if(brief){matches.push({...ref,score:-i});continue}
    const heading=clean28(p.heading),a=heading+' '+clean28(p.text);
    if(tender.test(q)&&!tender.test(a+' '+title)||hotel.test(q)&&!hotel.test(a))continue;
    const hits=words.filter(w=>contains(a,w));
    const titleHits=words.filter(w=>contains(title,w));
    const both=new Set([...hits,...titleHits]).size;
    const phrases=pairs.filter(pair=>contains(a,pair)).length;
    if(!both||(!hits.length&&titleHits.length!==words.length)||(!phrases&&both<Math.ceil(words.length*.5)))continue;
    const score=hits.length*4+phrases*5+titleHits.length+hits.filter(w=>contains(heading,w)).length*2;
    let offset=0,best=0;
    if(p.text.length>320){
     for(const m of tokens(p.text)){
      const term=simplify(m[0]);
      if(term.length>best&&hits.includes(term)){best=term.length;offset=m.index}
     }
    }
    matches.push({...ref,score,offset,matched:both,total:words.length});
   }
  }
  return matches.sort((a,b)=>b.score-a.score).slice(0,brief?8:20);
 }
 function excerpt(text,offset=0){
  const start=Math.max(0,Math.min(offset-96,text.length-316));
  return text.length<=320?text:(start?'…':'')+text.slice(start,start+316)+(text.length>start+316?'…':'');
 }
 return {rank,highlight,excerpt,summary};
})();
