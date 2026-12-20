// Exercise the live monitoring calculations with deterministic local inputs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const controls = {}, storage = new Map(), plans = [];
const now = Date.now();
const sandbox = vm.createContext({
  document: {addEventListener() {}}, names:new Map(), byId: id => controls[id], role34: () => 'staff',
  save34: (key, value) => storage.set(key, value),
  load34: (key, fallback) => storage.get(key) ?? fallback,
  icon: () => '', esc: value => String(value).replaceAll('<', '&lt;'),
  button: (cmd, label) => label, act: (cmd, html) => '<button data-do="' + cmd + '">' + html + '</button>',
  agent: () => ({name:'Agent'}), doneSteps33: run => run.plan.steps,
  flow34: {history: () => [{id:'wf', name:'Test', created:now, flowId:'F', status:'Hoàn tất', tokens:1000}]},
  goal47: {metrics: () => plans}, notice: text => {throw new Error(text)}
});
for(const name of ['source','deals','activity','monitor34']){
  const file = path.join(__dirname, '..', 'worker', 'sales-'+name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file});
}
const {deals, runs, monitor} = vm.runInContext('({deals:records28, runs, monitor:monitor34})',sandbox);
const quote = {id:'BG-A-001',task:'test',log:[['Draft',now]],customer:'A',state:'waiting'};
deals.push(quote);
for(let i=0;i<3;i++)runs.push({id:'R'+i,query:'abcd',state:'finished',task:quote.task,created:now,
  refs:['sales'],plan:{title:'Quote',record:quote.id,trade:{intent:'quote'},steps:[{id:'sales',source:'',detail:''}]}});
const impact = () => monitor.view();
const count = key => Number(impact().match(new RegExp('data-do="monitor34:outcome:'+key+'"><span>[^<]+</span><strong>([0-9]+)'))[1]);
monitor.select('impact');
assert.equal(count('all'),1);
assert.match(impact(), /3 lượt lập báo giá/);
assert.match(impact(), /145 đ/); // Three attempts plus one workflow, never three outputs.
for(const state of ['waiting','returned','draft','rejected','approved']){
  quote.state=state;
  assert.equal(count('done'),0);
  assert.equal(count('rejected'),Number(state==='rejected'));
  assert.doesNotMatch(impact(),/mnBefore/);
  assert.match(impact(),/Chưa đủ dữ liệu/);
}
quote.delivery45 = {status:'sent', id:quote.id, customer:'wrong', channel:'Email', at:now};
assert.equal(count('done'),0);
quote.delivery45.customer = 'A';
assert.equal(count('done'),1);
assert.match(impact(),/Đã gửi thử/);
assert.match(impact(),/Chưa đủ dữ liệu/);
const input = n => ({valueAsNumber:n, validity:{valid:true}, value:String(n)});
Object.assign(controls,{mnCase:{value:'quote/'+quote.id},mnBefore:input(30),mnAfter:input(12),mnHourly:input(120000)});
monitor.action('monitor34:apply');
assert.match(impact(),/Giảm 18 phút công/);
assert.match(impact(),/36.000 đ/);
controls.mnAfter=input(40);
monitor.action('monitor34:apply');
assert.match(impact(),/Tăng 10 phút công/);
monitor.action('monitor34:forget');
assert.doesNotMatch(impact(),/Tăng 10 phút công/);
const plan = {id:'G1', title:'Mục tiêu <mẫu>', route:'viec/g1',created:now,status:'waiting',steps:3,doneSteps:2,waiting:1,edited:1};
plans.push(plan);
assert.equal(count('all'),2);
assert.equal(count('attention'),1);
assert.match(impact(),/1 bước chờ/);
assert.doesNotMatch(impact(),/<mẫu>/);
monitor.action('monitor34:outcome:attention');
assert.doesNotMatch(impact(),/data-do="hoso\//);
assert.match(impact(),/data-do="viec\/g1"/);
plan.status='stopped';
assert.equal(count('rejected'),1);
plan.status='accepted';plan.ended=now;
assert.equal(count('done'),2);
monitor.select('impact');
controls.mnCase.value='plan/'+plan.id;
monitor.action('monitor34:apply');
assert.match(impact(),/Đã đo 1\/2 hồ sơ đủ điều kiện/);
plan.ended=now+100;
assert.doesNotMatch(impact(),/Đã đo/);
quote.state='rejected';
assert.equal(count('done'),1);
assert.equal(count('rejected'),1);
assert.doesNotMatch(impact(),/Đã đo/);
// A sent quote authored by a person with only failed AI attempts is not a
// valid sample for measuring assisted labour.
quote.state='approved';
for(const run of runs)run.plan.blocked=true;
delete sandbox.goal47;
assert.equal(count('done'),1);
assert.doesNotMatch(impact(),/mnBefore/);
console.log('OK · Báo giá, lượt lặp, gửi thử, kế hoạch, chi phí và đối chiếu công');
