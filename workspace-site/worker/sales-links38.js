// Project membership is independent of the source brief, customer and quote.
// Reassigning a task must never retarget a draft or grant access to a source.
const links38=(()=>{
 const projects=new Map(),byName=new Map();
 const seededTasks=new Map([['binh-minh','binh-minh'],['khao-sat','stem'],['an-phuc','an-phuc'],['hoa-an','hoa-an']]);
 const generic=new Set(['kinh doanh','tro chuyen','viec ca nhan','lich va hop','tai lieu']);
 const clean=s=>typeof s==='string'?s.normalize('NFC').replace(/\s+/gu,' ').trim():'';
 const key=s=>simplify(clean(s));
 const valid=name=>name.length<=80&&/[\p{L}\p{N}]/u.test(name)&&!byName.has(key(name));
 function add(id,name,aliases=[]){
  const project=Object.freeze({id,name});
  projects.set(id,project);
  for(const label of [id,name,...aliases])byName.set(key(label),project);
  return project;
 }
 add('binh-minh','Kiosk Bình Minh',['Bình Minh','Bệnh viện Bình Minh','BV Bình Minh','Dự án Bình Minh']);
 add('stem','Khảo sát phòng STEM',['Phòng STEM','Dự án phòng STEM']);
 add('an-phuc',preview34?'STEM An Phúc':'Trường An Phúc',['An Phúc','STEM An Phúc','TH&THCS An Phúc','Trường An Phúc']);
 add('hoa-an',preview34?'STEM Hòa An':'Trường Hòa An',['Hòa An','Tiểu học Hòa An','Máy tính bảng Hòa An','Trường Hòa An']);
 if(preview34){
  add('sao-khue','STEM Sao Khuê',['THCS Sao Khuê','Trường THCS Sao Khuê','Sao Khuê']);
  add('an-hoa','STEM An Hòa',['An Hòa','Phường An Hòa']);
 }

 const all=()=>[...projects.values()];
 const get=id=>projects.get(id)||null;
 const customId=id=>typeof id==='string'&&/^p-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
 const saved=load34('projects38',[]);
 if(Array.isArray(saved))for(const item of saved){
  const name=clean(item?.name);
  if(customId(item?.id)&&!get(item.id)&&valid(name))add(item.id,name);
 }
 function create(value){
  const name=clean(value);
  if(!valid(name))return null;
  const id='p-'+crypto.randomUUID();
  const custom=all().filter(p=>customId(p.id));
  if(!save34('projects38',[...custom,{id,name}]))return null;
  return add(id,name);
 }

 // An explicit empty value means the employee detached this task. Keep it
 // across reloads even when the original project label still matches.
 const stored=load34('projectLinks38',{});
 const overrides=new Map(Object.entries(stored||{}).filter(([,id])=>id===''||get(id)));
 function of(t){
  if(!t?.id)return null;
  if(overrides.has(t.id))return get(overrides.get(t.id));
  if(t.projectId)return get(t.projectId);
  if(seededTasks.has(t.id))return get(seededTasks.get(t.id));
  const label=key(t.project);
  if(!label||generic.has(label))return null;
  // Listening and data tables copy the exact topic or account into project.
  // Never infer a link from keywords inside the task title, notes or messages.
  return byName.get(label)||null;
 }
 function assign(t,id){
  if(!t?.id||!task29(t.id)||(id!==''&&!get(id)))return false;
  const next=new Map(overrides).set(t.id,id);
  if(!save34('projectLinks38',Object.fromEntries(next)))return false;
  overrides.set(t.id,id);
  return true;
 }
 const linked=id=>visibleTasks29().filter(t=>(of(t)?.id||'')===id);

 // Navigation preferences use the same employee and role scope as the rail.
 // Only opaque IDs are persisted here. Other tabs can have different projects.
 const pinKey=()=>prefKey34()+':projects38';
 function readPins(){
  let ids;
  try{ids=JSON.parse(localStorage.getItem(pinKey())||'null')}catch{}
  return Array.isArray(ids)?[...new Set(ids.filter(id=>get(id)||customId(id)))]:preview34?['an-phuc','sao-khue','binh-minh']:['binh-minh'];
 }
 const pins=()=>readPins().filter(id=>get(id));
 function toggle(id){
  if(!get(id))return false;
  try{
   const ids=readPins();
   const next=ids.includes(id)?ids.filter(v=>v!==id):[...ids,id];
   localStorage.setItem(pinKey(),JSON.stringify(next));
   return true;
  }catch{return false}
 }
 return {all,get,of,tasks:linked,assign,create,pins,toggle};
})();
