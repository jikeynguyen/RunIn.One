// Exercise the employee's workflow module directly, without rebuilding the site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const worker = part => fs.readFileSync(path.join(__dirname, '..', 'worker', 'sales-' + part + '.js'), 'utf8');
let saved, route, message;
const context = {
  crypto: webcrypto, page: 'chat', names: new Map(),
  document: {addEventListener() {}}, matchMedia: () => ({addEventListener() {}}),
  role34: () => 'staff', preview34: false, byId: () => null,
  save34(key, data) { assert.equal(key, 'flow34-staff'); saved = structuredClone(data); return true; },
  load34: () => null, go(to) { route = to; }, notice(msg) { message = msg; },
  listening37: {recognize: () => false}
};
const source = ['catalog', 'agents', 'source', 'flow34'].map(worker).join('\n');
const intercept = worker('suite34').match(/function intercept34\([\s\S]+?\n}/)[0];
const flow = vm.runInNewContext(source + '\n' + intercept + '\nflow34', context);
const request = 'Trường An Phúc muốn mượn 20 bộ robot ST-01 cho ngày hội STEM. Chuẩn bị hai phương án và chi phí';
const save = (text, page = 'chat') => {
  context.page = page;
  const prev = {state:'finished', plan:{}, refs:['personal'], query:text};
  assert(context.intercept34('Lưu thành quy trình', [], prev));
  const {id, d, active, versions} = saved.items[0];
  assert.equal(active, 0);
  assert.deepEqual(versions, []);
  assert.equal(route, (d.kind === 'schedule' ? 'routines/' : 'workflows/') + id);
  return d;
};
for (const due of ['trước 15h hôm nay','lúc 15:30 ngày mai','trước 3 giờ chiều','vào thứ 2','trong 2 ngày làm việc']) {
  assert.equal(save(request + ' ' + due).kind, 'manual', due);
}
assert.equal(save(request + ' trước 15h hôm nay', 'routines').kind, 'manual');
for (const [text, frequency, at] of [
  ['Hằng ngày lúc 15h tổng hợp báo cáo','Hằng ngày','15:00'],
  ['Mỗi sáng 8:30 tổng hợp báo cáo','Hằng ngày','08:30'],
  ['Mỗi ngày lúc 4 giờ chiều','Hằng ngày','16:00'],
  ['Thứ 2 đến thứ 6 lúc 09h15','Thứ Hai đến thứ Sáu','09:15'],
  ['Thứ Sáu hàng tuần lúc 8 giờ 30','Thứ Sáu hằng tuần','08:30'],
  ['Mỗi thứ 3 lúc 11:00','Thứ Ba hằng tuần','11:00'],
  ['Mỗi tuần lúc 9h','Thứ Hai hằng tuần','09:00']
]) {
  const d=save(text);
  assert.deepEqual([d.kind,d.frequency,d.at],['schedule',frequency,at],text);
}
assert.equal(save('Khi nhận yêu cầu giao trước 15h').kind,'event');
const steps = [
  {id:'check', agent:'stock', label:'Kiểm tra thiết bị'},
  {id:'tech', agent:'stem', label:'Bố trí kỹ thuật'},
  {id:'vehicle', agent:'project', label:'Lập kế hoạch vận chuyển'},
  {id:'cost', agent:'finance', label:'Dự toán chi phí', depends:['check','vehicle']},
  {id:'summary', agent:'personal', label:'Tổng hợp cho Cô Ánh 15h', depends:['tech','cost']}
];
const id = flow.fromGoal({title:request, brief:'Gọi Cô Ánh trước 15h ngày 20/12', steps});
const {d, active, versions} = saved.items[0];
assert.equal(route,'workflows/'+id);
assert.equal(d.kind,'manual');
assert.equal(active,0);
assert.deepEqual(versions,[]);
assert.deepEqual(d.nodes.map(n=>n.kind),['trigger','team','agent','agent','approval']);
assert.deepEqual(d.nodes[1].members,['stock','stem','project']);
assert.equal(d.nodes[2].title,'Dự toán chi phí');
assert.equal(d.nodes[3].title,'Tổng hợp phương án');
assert.match(d.note,/Kiểm tra thiết bị · Bố trí kỹ thuật · Lập kế hoạch vận chuyển/);
assert.doesNotMatch(JSON.stringify(d),/Ánh|An Phúc|15h|20\/12|ST-01/);
const count=saved.items.length;
assert.equal(flow.fromGoal({steps:[{agent:'docs',depends:[1]},{agent:'review',depends:[0]}]}),null);
assert.match(message,/phụ thuộc/);
assert.equal(saved.items.length,count);
console.log('Workflow checks passed for deadlines, recurring schedules, inactive reusable drafts and dependencies.');
