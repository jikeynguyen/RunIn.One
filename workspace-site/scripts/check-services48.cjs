// Exercise local service drafts, role changes and resubmission without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const storage = new Map(), disabled = new Set(), notices = [];
let role = 'staff', sequence = 0, edits = {}, prompt = '';
const state = () => storage.get('services34-' + role);
const selected = () => state().rows.find(r => r.id === state().selection);
const context = vm.createContext({
  document: {addEventListener() {}}, names: new Map(),
  role34: () => role, preview34: true, apps48: {allowed: kind => !disabled.has(kind)},
  load34: (key, fallback) => structuredClone(storage.get(key) ?? fallback),
  save34: (key, value) => { storage.set(key, structuredClone(value)); return true; },
  notice: text => { notices.push(text); }, go: page => assert.equal(page, 'services'),
  unique28: () => String(++sequence), icon: () => '', esc: String, num: String,
  button: (id, label) => label,
  byId: id => id === 'svprompt' ? {value: prompt} : {
    querySelectorAll: () => Object.entries({...selected().data, ...edits}).map(([name, value]) =>
      ({name, value, reportValidity: () => !!value, focus() {}}))
  }
});
for (const name of ['agents', 'source', 'services34']) {
  const file = path.join(__dirname, '..', 'worker', 'sales-' + name + '.js');
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, {filename: file});
}
const service = vm.runInContext('services34', context);
const submit = () => service.action('services34:submit');
for (const text of [
  'Lập báo giá 10 bộ robot ST-01 cho Trường An Phúc.',
  'Đề nghị mua hàng kèm báo giá', 'Đề nghị điều xe và tạm ứng',
  'Khách hàng cần mua 10 bộ robot.', 'Quy định điều xe', 'Điều xe và chuyển tiền'
]) assert.equal(service.fromChat(text), false, text);
assert.equal(storage.size, 0);
const tomorrow = vm.runInContext('new Date(Date.parse(day28().slice(0,10))+86400000).toISOString().slice(0,10)', context);
const vehicle = service.examples('vehicle');
assert.equal(service.detect(vehicle.normalize('NFD')), 'vehicle');
assert(service.fromChat(vehicle));
assert.deepEqual(selected().data, {
  start: tomorrow, depart: '08:00', passengers: '4', pickup: 'Văn phòng DEMO',
  destination: 'Trường An Phúc', note: vehicle
});
const dx = selected().id;
assert.equal(service.draft('vehicle',vehicle,'employee'),dx);
assert.equal(selected().creator,'agent');
assert.equal(service.draft('vehicle', vehicle), dx);
assert.equal(state().rows.length, 1);
edits = {destination: selected().data.pickup};
submit();
assert.equal(selected().state, 'draft');
edits = {};
submit();
assert.equal(selected().state, 'wait');
assert.equal(service.review('staff', dx, 'approve'), false);
role = 'lead';
assert.match(service.approvals()[0].summary, /4 người/);
assert(service.review('staff', dx, 'redo', 'Đổi giờ đón thành 09:30 cho 5 người'));
role = 'staff';
assert.equal(selected().data.depart, '09:30');
assert.equal(selected().data.passengers, '5');
disabled.add('vehicle');
service.open();
assert.doesNotMatch(service.view(), /services34:new:vehicle/);
service.open('vehicle');
assert.equal(state().selection, '');
service.draft('vehicle', vehicle);
assert.match(notices.at(-1), /chưa được cấp/);
assert.equal(state().rows.length, 1);
service.action('services34:open:' + dx);
assert.match(service.view(), /Trình lại mô phỏng/);
submit();
role = 'lead';
assert(service.review('staff', dx, 'approve'));
role = 'staff';
assert.match(service.view(), /Chưa đặt xe/);

const purchase = service.examples('purchase');
const mh = service.draft('purchase', purchase);
assert.equal(selected().creator, 'agent');
assert.deepEqual(selected().data, {
  item: 'robot ST-01', quantity: '10', unit: 'bộ', amount: '165000000', start: tomorrow, note: purchase
});
submit();
role = 'lead';
assert(service.review('staff', mh, 'redo', 'Đổi số lượng thành 8 bộ, tổng dự toán 132 triệu đồng'));
role = 'staff';
assert.equal(selected().data.quantity, '8');
assert.equal(selected().data.amount, '132000000');
submit();
role = 'lead';
assert(service.review('staff', mh, 'approve'));
role = 'staff';
assert.match(service.view(), /Chưa đặt hàng/);

role = 'lead';
prompt = 'De nghi mua hang: 4 ram giay A4, ngan sach 1,5 trieu, can ngay mai';
service.open('purchase');
service.action('services34:draft');
assert.equal(selected().creator, 'employee');
assert.equal(selected().data.amount, '1500000');
const leadId = selected().id;
edits={quantity:'8',note:'Mua bổ sung theo danh sách đã duyệt'};
service.action('services34:save');
edits={};
assert.equal(service.draft('purchase',prompt,'agent'),leadId);
assert.equal(selected().creator,'employee');
assert.equal(selected().data.quantity,'8');
assert.equal(selected().data.note,'Mua bổ sung theo danh sách đã duyệt');
submit();
assert.equal(selected().state, 'wait');
role = 'ceo';
assert(service.review('lead', leadId, 'reject', 'Chưa có kế hoạch mua.'));
role = 'lead';
assert.equal(selected().state, 'rejected');
assert(service.fromChat('Đề nghị mua 2 bộ ST-01 ngày mai.'));
assert.equal(selected().data.amount, '');
submit();
assert.equal(selected().state, 'draft');
console.log('Vehicle and purchase simulations passed.');
