// Mentions use the same directory as the picker, including personal Agents.
// Offsets are UTF-16 indices, matching selectionStart and setRangeText.
const atBoundary33=(value,i)=>i>=0&&(i===0||!/[\p{L}\p{M}\p{N}_@.%+-]/u.test(value[i-1]));
function teamTags33(raw){
 const tags=[];
 const maxWords=Math.max(...allAgents().map(a=>a.name.split(/\s+/).length),2);
 for(const match of raw.matchAll(/@/g)){
  const start=match.index;
  if(!atBoundary33(raw,start))continue;
  const tail=raw.slice(start+1);
  const words=tail.match(/^[\p{L}\p{M}\p{N}_]+(?:[- \t]+[\p{L}\p{M}\p{N}_]+)*/u)?.[0]||'';
  let term=words.match(/^[^ \t]*/)[0],id='';
  // Prefer the longest exact match, e.g. @Kho hàng over @Kho.
  let count=0;
  for(const part of words.matchAll(/[^ \t]+/g)){
   if(++count>maxWords)break;
   const candidate=words.slice(0,part.index+part[0].length),a=findTag(candidate);
   if(a){term=candidate;id=a.id}
  }
  tags.push({start,end:start+1+term.length,term,id});
 }
 return tags;
}
function mentionAt33(value,caret=value.length){
 const start=value.slice(0,caret).lastIndexOf('@');
 if(!atBoundary33(value,start))return null;
 const term=value.slice(start+1,caret);
 if(!/^[\p{L}\p{M}\p{N}_-]*(?:[ \t]+[\p{L}\p{M}\p{N}_-]+)*$/u.test(term))return null;
 if(/[ \t]/.test(term)&&!allAgents().some(a=>compact(a.name).startsWith(compact(term))))return null;
 const tag=teamTags33(value).find(t=>t.start===start);
 return {start,end:Math.max(caret,tag?.end||0),term};
}
function parseTeam33(raw,selectedIds=[]){
 const tags=teamTags33(raw);
 const unknown=new Map(),jobs=new Map();
 function include(id){
  if(id&&id!=='auto'&&!jobs.has(id))jobs.set(id,{id,text:'',depends:[]});
 }
 for(const id of selectedIds){
  if(agent(id))include(id);
  else unknown.set(compact(id),id);
 }
 const intro=raw.slice(0,tags[0]?.start??raw.length).trim();
 const groups=[];
 let ids=[];
 for(const [i,tag] of tags.entries()){
  if(!tag.id)unknown.set(compact(tag.term),tag.term);
  else if(tag.id!=='auto'&&!ids.includes(tag.id)){include(tag.id);ids.push(tag.id)}
  const text=raw.slice(tag.end,tags[i+1]?.start??raw.length).trim();
  // Adjacent tags share one brief, even with commas or "và" in between.
  const separator=/^(?:va|voi|cung|cungvoi|and)?$/.test(compact(text));
  if(separator&&tags[i+1])continue;
  groups.push({ids,text:separator?'':text.replace(/^[,;:–—\s]+/,'')});
  ids=[];
 }
 const query=[intro,...groups.map(g=>g.text)].filter(Boolean).join(' ').trim();
 if(groups.length>1){
  // Support "việc A @Kho, việc B @Sales" as well as "@Kho việc A, @Sales việc B".
  if(intro&&!groups.at(-1).text){
   for(let i=groups.length-1;i>=0;i--)groups[i].text=i?groups[i-1].text:intro;
  }
  const prior=new Set();
  let sequenced=false;
  for(const group of groups){
   const clause=simplify(group.text).replace(/\s+/g,' ');
   const follows=sequenced||/\b(tong hop|dua (tren|vao)|tu (hai |cac )?ket qua|sau khi|khi co ket qua|cho ket qua|ket qua (o )?tren)\b/.test(clause)||/^(sau do|tiep theo|roi)\b/.test(clause);
   sequenced=/\b(roi|sau do|tiep theo|xong)[\s,;:.]*$/.test(clause);
   for(const id of group.ids){
    const job=jobs.get(id);
    const text=group.text.replace(/[\s,;:]+$/,'');
    if(text)job.text=[job.text,text].filter(Boolean).join(' · ');
    // Depend only on earlier groups, never on a peer or a repeated self-reference.
    if(follows&&!prior.has(id))job.depends=[...prior];
   }
   for(const id of group.ids)prior.add(id);
  }
 }
 return {query,assignments:[...jobs.values()],unknown:[...unknown.values()]};
}
