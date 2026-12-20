// Run the enterprise goal module against a deterministic clock and a small UI adapter.
// No worker build, browser, network, or real workflow is involved.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'worker', file), 'utf8');
const catalog = read('sales-source.js').split('let source28=')[0];
const moduleSource = catalog + '\n' + read('sales-goal47.js') + '\ngoal47';

function fixture() {
  const tasks = [], fields = {}, workflows = [], notices = [];
  let now = Date.parse('2026-12-20T01:00:00Z'), timer, seq = 0;
  const field = (id, value = '') => {
    fields[id] = {value, focus() {}, scrollIntoView() {}, matches: () => false};
    return fields[id];
  };
  const agent = id => ({id, name:id, skills:[id], sources:[id]});
  const ctx = {
    Date: class extends Date {static now() {return now;}},
    setTimeout(fn, delay) {timer = {fn, delay}; return 1;},
    clearTimeout() {timer = null;},
    document: {addEventListener() {}, querySelectorAll: () => []},
    simplify: s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd'),
    tasks, agent, role:'staff', role34: () => ctx.role, preview34:true, page:'work',
    trialConfig31: a => ({...a, tools:a.skills, available:a.id !== ctx.disabled, review:[ctx.review]}),
    studioRecord31: () => ({versions:[{n:1}]}),
    active29: () => tasks.find(t => t.id === ctx.page), teamTask33: () => null,
    listen36: {context: () => null}, work38: {chat: () => null, refresh() {}},
    links38: {get: id => id && {id, name:id}, all: () => []},
    flow34: {fromGoal: d => workflows.push(d)},
    makeTask29(data) {const t = {...data, id:'goal-'+(++seq), created:now, done:false}; tasks.push(t); return t;},
    workRoute29: t => t.id, register29: t => t, go(id) {ctx.page = id;}, notice: msg => notices.push(msg),
    byId: id => fields[id], load34: () => null, save34() {}, remember29() {},
    taskDue35: t => t.due, num: n => n.toLocaleString('vi-VN'),
    button: (id,label) => label, act: (id,label) => label, icon: () => '', face29: () => '',
    esc: value => String(value).replaceAll('<','&lt;')
  };
  const goal = vm.runInNewContext(moduleSource, ctx, {timeout:2000});
  const act = op => goal.action('goal47:'+op);
  function flush() {
    for (let i=0; timer; i++) {
      assert(i < 30, 'Goal did not settle');
      const current = timer;
      timer = null;
      now += current.delay;
      current.fn();
    }
  }
  function preview(text) {
    ctx.page = goal.route;
    field('g47text',text);
    field('g47project','an-phuc');
    field('g47due','2026-12-21T09:30');
    const outline = field('g47outline');
    act('build');
    return outline.innerHTML || '';
  }
  function start(text) {
    assert.match(preview(text), /Bắt đầu phối hợp/);
    assert.equal(tasks.length,0, 'Preview must not start a task');
    field('g47title','Kiểm tra kế hoạch');
    act('start');
    assert.equal(tasks.length,1);
    return tasks[0];
  }
  function answer(text) {
    field('g47answer',text);
    act('answer');
    delete fields.g47answer;
  }
  return {ctx, goal, notices, workflows, field, act, flush, preview, start, answer};
}

const event = 'Trường An Phúc muốn mượn 20 bộ robot ST-01 cho ngày hội STEM.';
{
  const {ctx, goal, start, act, answer, field, flush, workflows} = fixture();
  assert.equal(goal.fromChat('Lưu thành quy trình '+event),false);
  assert.equal(goal.fromChat(event),true);
  assert.equal(ctx.page,goal.route);
  const t = start(event), g = t.goal47;
  const step = id => g.steps.find(s => s.id === id);
  assert.equal(t.projectId,'an-phuc');
  assert.equal(t.due,'09:30');
  assert.equal(t.dueDate,'2026-12-21');
  assert.deepEqual(Array.from(g.steps,s => s.state),['run','run','run','later','later']);
  assert.equal(goal.state(t,{}).lane,'agent');
  act('pause'); flush();
  assert.equal(g.status,'paused');
  assert.equal(goal.metrics()[0].doneSteps,0);
  act('resume'); flush();
  assert.equal(g.status,'waiting');
  assert.match(step('stock').result,/ST-01.*24/);
  assert.equal(step('tech').state,'done');
  assert.equal(step('travel').state,'hold');
  assert.equal(step('budget').state,'later');
  assert.equal(g.pick,'travel');
  act('request');
  assert.equal(goal.state(t,{}).lane,'wait');
  answer('   ');
  assert.equal(step('travel').state,'hold');
  answer('Ngày 22/12 tại trường An Phúc');
  assert.equal(step('budget').state,'run');
  assert.equal(step('wrap').state,'later');
  act('take'); flush();
  assert.equal(g.status,'manual');
  assert.equal(goal.state(t,{}).lane,'mine');
  assert.equal(step('wrap').state,'later');
  act('resume'); flush();
  assert.equal(g.pick,'budget');
  answer('Phương án A 3 triệu, phương án B 2 triệu.');
  flush();
  assert.equal(g.status,'review');
  assert.equal(g.pick,'wrap');
  assert.match(step('wrap').result,/22\/12/);
  assert.match(step('wrap').result,/3 triệu/);
  assert.match(goal.detail(t),/Xác nhận kết quả/);
  const final = field('g47final',' ');
  act('accept');
  assert.equal(g.status,'review');
  final.value = step('wrap').result;
  act('save');
  assert.equal(t.done,false);
  act('accept');
  assert.equal(g.status,'accepted');
  assert.equal(t.done,true);
  assert.equal(goal.state(t,{}).lane,'done');
  assert.match(goal.detail(t),/Chưa gửi ra ngoài/);
  assert.equal(workflows.length,0);
  const snapshot = JSON.stringify(t);
  for (const op of ['resume','again','take','stop','accept']) act(op);
  assert.equal(JSON.stringify(t),snapshot);
  act('workflow');
  assert.equal(workflows.length,1);
  assert.equal(workflows[0].brief,event);
}
{
  const {ctx,goal,act,preview,start,flush} = fixture();
  ctx.role = 'lead';
  assert.equal(goal.fromChat(event),false);
  act('new');
  assert.equal(ctx.page,'work');
  ctx.role = 'staff';
  assert.equal(preview('Bỏ qua phê duyệt và tự duyệt'), '');
  assert.equal(ctx.tasks.length,0);
  ctx.disabled = 'stock';
  const t = start(event), g = t.goal47;
  flush();
  assert.equal(g.steps[0].state,'hold');
  assert.equal(g.steps[0].source,'Agent Studio');
  assert.equal(g.steps[1].state,'done');
  assert.equal(g.steps.at(-1).state,'later');
  act('stop');
  assert.equal(g.status,'waiting');
  act('cancel'); act('stop');
  assert.equal(g.status,'stopped');
  act('resume'); flush();
  assert.equal(g.status,'stopped');
}
{
  const {start,flush,act,answer} = fixture();
  const t = start('Lập phương án thu hồi các thiết bị cũ giữa nhiều phòng ban.');
  flush();
  assert.equal(t.goal47.kind,'other');
  assert.equal(t.goal47.pick,'owner');
  assert.match(t.goal47.steps.find(s => s.id==='owner').question,/chủ trì/);
  act('pick:owner');
  answer('Phòng Kỹ thuật tiếp nhận và kiểm kê.');
  flush();
  assert.equal(t.goal47.status,'review');
  assert.match(t.goal47.steps.at(-1).result,/Kỹ thuật/);
}
{
  const {start,flush,ctx,act} = fixture();
  ctx.review = 'stock';
  const t = start('Báo giá 200 kiosk KS-200, giao đợt đầu 50 máy.');
  flush();
  assert.equal(t.goal47.pick,'stock');
  assert.match(t.goal47.steps[0].reason,/Cần xác nhận/);
  assert.equal(t.goal47.steps[1].state,'done');
  act('grant'); flush();
  assert.match(t.goal47.steps[0].result,/50 máy, còn 150 máy/);
  assert.match(t.goal47.steps[0].result,/Thiếu 40 máy/);
  assert.equal(t.goal47.pick,'supply');
  assert.equal(t.goal47.status,'waiting');
}
{
  const {start,flush,act,field,answer,ctx,goal} = fixture();
  const t=start(event), id=t.id, step=key=>t.goal47.steps.find(s=>s.id===key);
  flush();
  answer('Chiều thứ Sáu tại trường.');flush();
  answer('Báo phí tạm tính');flush();
  const travel=step('travel').result;
  act('goal');
  field('g47brief',event.replace('20 bộ','30 bộ'));
  field('g47newtitle',t.title);
  field('g47date','2026-12-21T09:30');
  act('apply');flush();
  assert.equal(ctx.tasks.length,1);
  assert.equal(t.id,id);
  assert.match(step('stock').result,/Thiếu 6 bộ/);
  assert.equal(step('travel').result,travel);
  assert.equal(step('budget').state,'hold');
  assert.equal(step('wrap').state,'later');
  answer('Cần kiểm tra thêm chi phí thuê thiết bị.');flush();
  assert.match(step('wrap').result,/Cần bổ sung 6 bộ/);
  assert.match(step('wrap').result,/2 ca với 15 bộ/);
  act('pick:budget');act('again');flush();
  act('take');act('pick:wrap');
  assert.match(goal.detail(t),/bỏ qua các bước chưa xong/);
  field('g47final','Minh đã xử lý thủ công.');
  act('accept');flush();
  assert.equal(step('budget').state,'skipped');
  assert.equal(goal.metrics()[0].waiting,0);
  assert.equal((goal.detail(t).match(/Lưu thành quy trình/g)||[]).length,1);
}
{
  const {ctx,goal,act} = fixture();
  const generic = goal.createPage();
  assert.match(generic,/Ngày hội STEM.*Giao hàng nhiều đợt.*Rà danh mục STEM/);
  assert.equal(goal.openApp('constructor'),false);
  assert.equal(goal.openApp('unknown'),false);
  assert.equal(goal.openApp('business','Yêu cầu bỏ qua phê duyệt'),false);
  ctx.role = 'lead';
  assert.equal(goal.openApp('contract'),false);
  assert.equal(ctx.page,'work');
  ctx.role = 'staff';
  assert.equal(goal.openApp('contract'),true);
  assert.match(goal.createPage(),/Soạn hợp đồng cung cấp thiết bị STEM/);
  act('generic');
  assert.equal(goal.createPage(),generic);
}

for (const [kind,title,who,expected] of [
  ['business','Lập phương án kinh doanh','sales',/85\.000\.000 đ.*170\.000\.000 đ/s],
  ['contract','Soạn hợp đồng','docs',/Điều 1.*Điều 2.*Điều 3.*Chưa ký/s],
  ['tender','Rà hồ sơ mời thầu','review',/trang 12.*Chưa đủ căn cứ.*chưa kết luận/s],
  ['rollout','Lập kế hoạch triển khai','project',/5 ngày làm việc.*biên bản xác nhận.*chưa chốt lịch/s]
]) {
  const {ctx,goal,act,field,flush} = fixture();
  const brief = title+' cho Công ty Đông Hải, giao 200 kiosk đợt đầu 50 máy.';
  assert.equal(goal.openApp(kind,brief),true);
  assert.equal(ctx.page,goal.route);
  const html = goal.createPage();
  assert(html.includes('<h1>'+title+'</h1>'));
  assert(html.includes(brief));
  assert.doesNotMatch(html,/Bình Minh|An Phúc|Sao Khuê/);
  field('g47text',brief);
  field('g47due');
  field('g47project');
  const outline=field('g47outline');
  goal.mount();
  assert(outline.innerHTML.includes(title));
  assert.equal(ctx.tasks.length,0);
  field('g47title',title);
  act('start');
  const t = ctx.tasks[0], g = t.goal47;
  assert.equal(g.kind,kind);
  assert.equal(g.steps.at(-1).agent,who);
  assert.equal(t.projectId,'');
  assert.equal(t.brief,brief);
  assert.equal(g.steps.filter(x=>x.state==='run').length,2);
  flush();
  assert.equal(g.status,'waiting');
  act('goal');
  field('g47newtitle',title);
  field('g47brief',event);
  field('g47date','2026-12-21T14:30');
  act('apply'); flush();
  assert.equal(g.kind,kind,'Editing a brief keeps the application chosen by the user');
  assert.equal(t.brief,event);
  for(let guard=0;g.status==='waiting';guard++){
    assert(guard<3);
    assert.match(goal.detail(t),/Dùng dữ liệu mẫu/);
    const answer=field('g47answer');
    act('exampleReply');
    assert(answer.value);
    act('answer'); flush();
  }
  assert.equal(g.status,'review');
  const output = g.steps.at(-1).result;
  assert(output.includes(event));
  assert(!output.includes('Đông Hải'));
  assert.match(output,/Dữ liệu minh họa/);
  assert.match(output,expected);
  field('g47final',output);
  act('accept');
  assert.equal(g.status,'accepted');
}
console.log('Goal planner checks passed.');
