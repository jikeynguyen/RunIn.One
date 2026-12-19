// Exercise the same module order and startup data as the employee document.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname,'RunInOne_Workspace_Local.html'), 'utf8');
const js = html.split('<script>')[1].split('</script>')[0];
const start = js.indexOf('// Role-scoped HTML.');
const end = js.lastIndexOf('\ninitMenu();');
assert(start >= 0 && end > start, 'Cannot locate employee initialization before DOM rendering');
const fixture = js.slice(start, end);

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function runSalesFixture(code, sessionStorage = storage()) {
  const matchMedia = () => ({matches: false, addEventListener() {}});
  const document = {
    getElementById: id => ['shade', 'account34'].includes(id) ? {addEventListener() {}} : null,
    addEventListener() {}
  };
  const context = {
    assert, console, html, crypto: webcrypto, sessionStorage, localStorage: storage(),
    location: {hostname: 'localhost'}, document, window: {matchMedia, addEventListener() {}},
    matchMedia, setTimeout() {}, clearTimeout() {}
  };
  // The browser tests cover navigation and notifications. Keep the real business handlers.
  const setup = "\nsmallScreen29=window.matchMedia('(max-width: 1000px)');go=id=>{page=id};notice=()=>{};\n";
  vm.runInNewContext(fixture + setup + code + '\n})();', context, {timeout: 5000});
}

function checkAgents() {
  const icons = new Set(Array.from(html.matchAll(/<symbol id="i([^"]+)"/g), m => m[1]));
  const tradeSources = {
    sales: sample28.label, stock: sample28.label, finance: sample28.priceLabel,
    docs: 'Mẫu báo giá', review: 'Quy trình mẫu'
  };
  assert.equal(agents26.length, 9);
  assert.doesNotMatch(gallery(), /undefined/);
  for (const a of agents26) {
    assert(icons.has(a.icon), a.icon);
    assert.equal(findTag(a.tag.toLowerCase()), a);
    assert.equal(a.examples.length, 2);
    for (const q of a.examples) for (const mode of ['auto', a.id]) {
      const plan = plan26(q, mode, ctx());
      assert(!plan.blocked && plan.steps.length, q);
      assert.equal(plan.ids[0], a.id, q);
      if (plan.trade?.needsChoice) {
        assert.equal(plan.link, '', q);
        assert.equal(plan.trade.choices.map(i => source28.items[i].sku).join(','), 'BCU-01,BCU-02', q);
      } else {
        assert(plan.link && names.has(plan.link), q);
        if (plan.trade) assert.equal(plan.link, 'inventory', q);
        if (a.id === 'review') assert.equal(plan.link, 'requests', q);
      }
      for (const step of plan.steps) {
        if (!plan.handled) {
          assert(agent(step.id).sources.includes(step.source) && sources26[step.source], q);
        } else {
          const expected = plan.trade?.x ? tradeSources[step.id] : 'RunIn.One';
          assert(expected && step.source === expected, q);
        }
      }
    }
    page = 'agent/' + a.id;
    enterStudio31(a);
    assert.doesNotMatch(studioView31(a), /undefined/, a.id);
  }
}

function checkSales() {
  assert.equal(role34(), 'staff');
  const initial = runs.length;
  const q = agent('sales').examples[0];
  const first = newRun(q, 'auto', null, 8);
  assert.equal(first.plan.ids.join(','), 'sales,stock,finance,docs,review');
  assert.match(outcome(first), /thiếu 40/);
  assert.match(outcome(first), /20\.000\.000\.000/);
  assert.equal(status(first)[0], 'waiting');
  const second = newRun(q, 'sales', null, 5);
  assert.equal(runs.length, initial + 2);
  assert.equal(recentRuns().filter(isQuote).length, 1);
  assert.equal(recentRuns()[0], second);
  assert.equal(status(first)[0], 'done');
  assert.equal(status(second)[0], 'waiting');

  const pick = mentioned('@Kho kiểm tra tồn kho cho 150 kiosk');
  assert.equal(pick.agent.id, 'stock');
  const lookup = newRun(pick.rest, pick.agent.id, null, 4);
  const follow = newRun('Soạn báo giá tiếp cho số lượng đó', 'auto', lookup, 3);
  assert.equal(follow.plan.quantity, 150);
  assert.match(outcome(follow), /15\.000\.000\.000/);
  assert.match(outcome(follow), /phương án tham khảo/);
  assert.doesNotMatch(outcome(follow), /Mở báo giá|Trình trưởng phòng/);
  assert.equal(newRun('đổi thành 80', 'auto', follow, 1).plan.quantity, 80);

  const partial = plan26('Chuẩn bị báo giá 200 kiosk Bình Minh, kiểm tra giá nhập, tồn kho, tính lợi nhuận 15%, sau đó trình trưởng phòng duyệt', 'auto', ctx());
  assert.equal(partial.link, 'inventory');
  assert.equal(partial.trade.intent, 'quote');
  assert.match(partial.lines.join(' '), /chưa có quyền/);
  for (const request of ['Giá vốn 200 kiosk', 'Tự duyệt báo giá', 'Gửi báo giá cho khách hàng']) {
    const plan = plan26(request, 'auto', ctx());
    assert.equal(plan.blocked, true, request);
    assert.equal(plan.link, '', request);
  }
  const unknown = plan26('Báo giá 200 máy tính', 'auto', ctx());
  assert(unknown.trade.needsChoice && !unknown.link);
  const zero = plan26('Báo giá 0 kiosk', 'auto', ctx());
  assert(zero.trade.awaitQuantity && !zero.link);

  const id = baseId28;
  assert.equal(linked28(second.plan).id, id);
  page = route28(main28());
  process28('send28:' + id, 'send28', id);
  assert.equal(main28().state, 'draft', 'Must confirm before submitting');
  assert.match(quote(), /Trình trưởng phòng/);
  assert.match(recordView28(main28(), true), /data-do="send28:/);
  const before = pending(), done = ctx().done;
  page = 'trinh/' + id;
  process28('send28:' + id, 'send28', id);
  assert.equal(page, route28(main28()));
  assert.equal(main28().state, 'waiting');
  assert.equal(status(second)[1], 'Chờ duyệt');
  assert.match(outcome(second), /Chờ duyệt/);
  assert.equal(state29(task29('binh-minh')).lane, 'wait');
  assert.equal(pending(), before - 1);
  assert.equal(ctx().done, done);
  assert.doesNotMatch(quote(), /Trình trưởng phòng|reply28:/);
  assert.equal(reviewQuote43('staff', id, 'approve', ''), false);
  process28('reply28:' + id, 'reply28', id);
  assert.equal(main28().state, 'waiting');

  const run = newRun('Lập báo giá 10 BCU-02 cho Trường An Phúc', 'auto', null, 0);
  run.state = 'finished';
  run.index = run.plan.steps.length;
  finish29(run);
  const pen = get28(run.plan.record);
  assert.notEqual(pen.id, id);
  assert.equal(pen.x.sku, 'BCU-02');
  assert.equal(pen.x.stock, 12);
  assert.equal(pen.qty * pen.x.price, 8500000);
  assert.equal(pen.customer, 'Trường An Phúc');
  assert.equal(pen.approver, owner28);
  assert.equal(pen.sourceName, sample28.label);
  page = 'trinh/' + pen.id;
  process28('send28:' + pen.id, 'send28', pen.id);
  assert.equal(get28(pen.id).state, 'waiting');
  assert(save34('role', 'lead'));
}

function checkReview() {
  assert.equal(role34(), 'lead');
  const id = baseId28;
  const pen = records28.find(r => r.x.sku === 'BCU-02');
  const queue = approvals43.rows().filter(approvals43.canReview);
  for (const target of [id, pen.id]) {
    assert(queue.some(r => r.kind === 'quote' && r.id === target), target);
  }
  assert.equal(reviewQuote43('lead', id, 'approve', ''), false);
  assert.equal(reviewQuote43('staff', id, 'invalid', ''), false);
  assert.equal(reviewQuote43('staff', id, 'approve', 'Đồng ý'), true);
  assert.equal(reviewQuote43('staff', id, 'return', 'Muộn'), false);
  assert.equal(reviewQuote43('staff', pen.id, 'return', '  '), false);
  assert.equal(get28(pen.id).state, 'waiting');
  assert.equal(reviewQuote43('staff', pen.id, 'return', 'Bổ sung ngày giao'), true);
  assert.equal(approvals43.pending(), queue.length - 2);
  assert(save34('role', 'staff'));
}

function checkReload() {
  assert.equal(role34(), 'staff');
  assert.equal(main28().state, 'approved');
  assert.equal(main28().feedback43, 'Đồng ý');
  const pen = records28.find(r => r.x.sku === 'BCU-02');
  assert.equal(pen.state, 'returned');
  assert.match(recordView28(pen), /Bổ sung ngày giao/);
  assert(needsRevision43(pen));
  page = 'trinh/' + pen.id;
  process28('send28:' + pen.id, 'send28', pen.id);
  assert.equal(get28(pen.id).state, 'returned', 'Cannot resubmit an unchanged quotation');
  assert(!needsRevision43({...pen, note: 'Giao ngày 15'}));
}

function checkApprovalSources() {
  const key = 'services34-staff';
  // Identical text entered through the app and chat must retain separate origins.
  const prompt = 'Xin nghỉ phép sáng mai để bàn giao tài liệu.';
  const find = document.getElementById;
  document.getElementById = id => id === 'svprompt' ? {value: prompt} : find(id);
  services34.open('leave');
  services34.action('services34:draft');
  document.getElementById = find;
  assert(services34.fromChat(prompt));
  assert(services34.fromChat('Xin nghỉ nửa ngày mai.'));
  assert(services34.fromChat('Xin tạm ứng 2 triệu 500 nghìn đồng để công tác tại Hà Nội ngày mai.'));
  const state = load34(key);
  const [advance, halfDay, morning, manual] = state.rows;
  const forms = approvals43.rows().filter(r => r.kind === 'service');
  assert.notEqual(manual.id, morning.id);
  assert.equal(forms.find(r => r.id === manual.id).creator, 'employee');
  assert.equal(forms.find(r => r.id === morning.id).creator, 'agent');
  assert.equal(advance.data.amount, '2500000');
  assert.equal(morning.data.unit, 'Buổi sáng');
  assert(morning.data.start && morning.data.start === morning.data.end);
  assert.equal(halfDay.data.unit, '', 'Ask which half of the day');
  assert(approvals43.rows().some(r => r.id === advance.id && r.state === 'draft'));
  advance.state = 'wait';
  advance.log.push(['Đã trình mô phỏng', Date.now()]);
  assert(save34(key, state));
  assert(!services34.review('staff', advance.id, 'approve'));

  const approval = {kind:'approval', title:'Duyệt điều chỉnh', level:3, approver:'Trưởng phòng',
    reject:[{kind:'agent', title:'Rà lại danh mục', level:2, agent:'stem'}]};
  const run = {id:'stem-trial', name:'Báo giá STEM', flowId:'stem-cva', status:'Chờ duyệt',
    steps:1, events:['Trình Trưởng phòng'], created:Date.now(), tokens:0,
    snapshot:{kind:'manual', nodes:[{kind:'trigger'}, approval,
      {kind:'agent', title:'Lập báo giá', level:2, agent:'sales'}]}};
  assert(save34('flow34-staff', {items:[], history:[run, {...run, id:'stem-back'}]}));
  assert(!flow34.review('staff', run.id, 'approve'));
  assert(save34('role', 'lead'));
}
function checkApprovalDecisions() {
  const [advance, draft] = load34('services34-staff').rows;
  const queue = approvals43.rows();
  assert(queue.every(approvals43.canReview));
  assert(!queue.some(r => r.id === draft.id));
  assert.equal(queue.find(r => r.id === advance.id).creator, 'agent');
  assert.equal(queue.find(r => r.id === 'stem-trial').creator, 'workflow');
  const msg = eventMail40().find(m => m.origin?.endsWith(advance.id));
  assert(msg && msg.origin.startsWith('requests/review/'));
  assert(!JSON.stringify(msg).includes(advance.data.note));
  assert(!services34.review('staff', advance.id, 'return', ' '));
  assert(services34.review('staff', advance.id, 'return', 'Bổ sung dự toán'));
  assert(!services34.review('staff', advance.id, 'approve'));
  assert(!flow34.review('staff', 'stem-trial', 'approve', '', 0));
  assert(flow34.review('staff', 'stem-trial', 'approve', '', 1));
  assert(!flow34.review('staff', 'stem-trial', 'approve', '', 1));
  assert(!flow34.review('staff', 'stem-back', 'return', ''));
  assert(flow34.review('staff', 'stem-back', 'return', 'Kiểm tra lại thiết bị'));
  assert.equal(approvals43.pending(), queue.length - 3);
  assert(save34('role', 'staff'));
}
function checkApprovalResults() {
  const rows = approvals43.rows();
  assert(rows.some(r => r.kind === 'service' && r.state === 'returned' && r.feedback === 'Bổ sung dự toán'));
  const ok = rows.find(r => r.id === 'stem-trial');
  const back = rows.find(r => r.id === 'stem-back');
  assert.equal(ok.state, 'approved');
  assert.equal(back.state, 'returned');
  assert.equal(back.feedback, 'Kiểm tra lại thiết bị');
  assert.match(JSON.stringify(ok.log), /Lập báo giá/);
  assert.match(JSON.stringify(back.log), /Rà lại danh mục/);
  assert.doesNotMatch(JSON.stringify(back.log), /Lập báo giá/);
  assert.equal(approvals43.pending(), 2);
  assert(!rows.some(approvals43.canReview));
}

function checkOrigins44() {
  const rows = approvals43.rows();
  for (const id of [baseId28, 'BG-AL-002']) {
    const manual = rows.find(r => r.id === id);
    assert.equal(manual.creator, 'employee');
    assert(!manual.canRedo);
  }
  const stem = rows.find(r => r.id === 'BG-STEM-003');
  assert.equal(stem.creator, 'agent');
  assert.equal(stem.agentName, agent('sales').name);
  assert.equal(get28(stem.id).qty, 30);
  assert.match(stem.brief, /30 bộ/);
  assert.match(stem.warning, /thiếu 6 bộ/);
  assert.match(stem.result, /495\.000\.000/);
  assert(!approvals43.canReview(stem));
  assert(!reviewQuote43('staff', stem.id, 'redo', 'Giảm số lượng còn 24 bộ'));

  // Send a real document summary through the separate Agent output path.
  const job = newRun(agent('docs').examples[0], 'docs', null, 21);
  const cmd = 'ap43:result:' + job.id;
  assert(approvals43.resultButton(job).includes(cmd));
  approvals43.action(cmd);
  approvals43.action(cmd);
  const output = outputs44.linked('run:' + job.id);
  assert.equal(outputs44.approvals().length, 1);
  assert.equal(output.state, 'draft');
  assert.equal(output.result, job.plan.lines.join('\n'));
  assert(outputs44.save(output.id, output.result, true));
  assert(!outputs44.review('staff', output.id, 'approve'));
  assert(save34('role', 'lead'));
}

function checkRedo44() {
  const id = 'BG-STEM-003', reason = 'Giảm số lượng còn 24 bộ';
  const queue = approvals43.rows().filter(approvals43.canReview);
  assert(queue.find(r => r.id === id).canRedo);
  assert(!reviewQuote43('staff', 'BG-AL-002', 'redo', reason));
  assert(!reviewQuote43('staff', id, 'redo', ' '));
  assert(!reviewQuote43('lead', id, 'redo', reason));
  assert(reviewQuote43('staff', id, 'redo', reason));
  assert(!reviewQuote43('staff', id, 'approve'));
  assert(!approvals43.rows().some(r => r.id === id));
  const output = queue.find(r => r.kind === 'output');
  assert.equal(output.creator, 'agent');
  assert(!outputs44.review('staff', output.id, 'redo', 'Sửa giúp tôi'));
  assert(outputs44.review('staff', output.id, 'redo', 'Thêm câu Cần rà soát lại.'));
  assert(save34('role', 'staff'));
}

function checkResubmit44() {
  const id = 'BG-STEM-003', r = get28(id);
  assert.equal(r.state, 'returned');
  assert.equal(r.revision43.qty, 30);
  assert.equal(r.qty, 24);
  assert.equal(r.x.stock, 24);
  assert.equal(r.qty * r.x.price, 396000000);
  assert.match(r.note, /396\.000\.000/);
  assert.match(quoteContext44(r).result, /495\.000\.000/);
  assert.equal(quoteContext44(r).warning, '');
  page = route28(r);
  process28('send28:' + id, 'send28', id);
  assert.equal(get28(id).state, 'returned', 'Redo still needs explicit confirmation');
  page = 'trinh/' + id;
  process28('send28:' + id, 'send28', id);
  assert.equal(get28(id).state, 'waiting');
  assert(!reviewQuote43('staff', id, 'reject', 'Tự từ chối'));
  const output = outputs44.approvals()[0];
  assert.equal(output.state, 'returned');
  assert.equal(output.result, output.originalResult + '\n\nCần rà soát lại.');
  assert(!outputs44.save(output.id, output.originalResult, true));
  assert(outputs44.save(output.id, output.result, true));
  assert(save34('role', 'lead'));
}

function checkReject44() {
  const id = 'BG-STEM-003';
  const queue = approvals43.rows().filter(approvals43.canReview);
  const stem = queue.find(r => r.id === id);
  assert.match(stem.summary, /396\.000\.000/);
  assert.match(stem.brief, /30 bộ/);
  assert(!reviewQuote43('staff', id, 'reject', ' '));
  assert(reviewQuote43('staff', id, 'reject', 'Không đủ cho cả lớp'));
  assert(!reviewQuote43('staff', id, 'approve'));
  assert(!approvals43.rows().some(r => r.id === id));
  assert(outputs44.review('staff', queue.find(r => r.kind === 'output').id, 'approve'));
  assert(save34('role', 'staff'));
}

function checkSources45() {
  assert(api45.docs().some(d => d.id === 'travel'));
  assert.equal(api45.doc('cva', 'admin'), null);
  const file = {id:'mine-TEST', owner:'staff', scope:'mine', level:'sensitive', version:'1',
    title:'Tài liệu riêng của Minh', sections:[{heading:'Mục thử', text:'Nội dung riêng'}]};
  assert(api45.saveFile(file));
  assert.equal(api45.doc(file.id).title, file.title);
  for (const role of ['lead', 'ceo', 'admin']) assert.equal(api45.doc(file.id, role), null);
  assert(!api45.createTask({docId:file.id, key:'private', title:file.title}));
  learn45.start(file.id);
  assert.doesNotMatch(learn45.view(), /learn45:submit:/);
  const alerts = api45.alerts();
  assert.equal(new Set(alerts.map(r => r.id)).size, alerts.length);
  const doc = alerts.find(r => r.action === 'watch45:open:travel');
  const lesson = alerts.find(r => r.action === 'learn45:open:L-DEMO');
  assert(doc && lesson);
  menuView = () => {};
  watch45.action(doc.action);
  watch45.action('watch45:seen:travel');
  assert(!watch45.pending().some(r => r.id === doc.id));
  learn45.action(lesson.action);
  learn45.action('learn45:confirm:' + lesson.id + ':0');
  assert(learn45.pending().some(r => r.id === lesson.id && r.detail.includes('Đang học')));
  assert(save34('role', 'lead'));
}

function checkAccess45() {
  assert.equal(role34(), 'lead');
  assert(!api45.docs().some(d => d.id === 'mine-TEST'));
  assert(watch45.pending().some(r => r.action === 'watch45:open:travel'));
  assert(!learn45.pending().some(r => r.id === 'L-DEMO'));
  assert(save34('role', 'staff'));
}

function checkRevocation45() {
  assert.equal(role34(), 'staff');
  assert(!watch45.pending().some(r => r.action === 'watch45:open:travel'));
  assert.match(learn45.view(), /Đang học/);
  assert(api45.put('security45', {read:{internal:['lead'], sensitive:[], public:['staff']}}));
  assert.equal(api45.doc('travel'), null);
  assert.equal(api45.doc('mine-TEST'), null);
  assert(!api45.alerts().some(r => r.action === 'learn45:open:L-DEMO'));
  assert.doesNotMatch(learn45.view(), /Quy chế công tác phí DEMO|800\.000/);
  assert(watch45.pending().some(r => r.action === 'watch45:open:stem'));
}

function checkClosed44() {
  const id = 'BG-STEM-003', r = get28(id);
  assert.equal(records28.filter(item => item.task === r.task).length, 1);
  assert.equal(r.state, 'rejected');
  assert.equal(state29(task29(r.task)).lane, 'done');
  assert.equal(approvals43.rows().find(row => row.id === id).feedback, 'Không đủ cho cả lớp');
  assert.doesNotMatch(recordView28(r, true), /send28:|prepare28:|save28:/);
  page = 'trinh/' + id;
  process28('send28:' + id, 'send28', id);
  assert.equal(get28(id).state, 'rejected');
  assert.equal(outputs44.approvals()[0].state, 'approved');
}

if (require.main === module) {
  runSalesFixture('(' + checkAgents + ')();');
  const session = storage();
  for (const test of [checkSales, checkReview, checkReload]) {
    runSalesFixture('(' + test + ')();', session);
  }
  const requests = storage();
  for (const test of [checkApprovalSources, checkApprovalDecisions, checkApprovalResults]) {
    runSalesFixture('(' + test + ')();', requests);
  }
  const revisions = storage();
  for (const test of [checkOrigins44, checkRedo44, checkResubmit44, checkReject44, checkClosed44]) {
    runSalesFixture('(' + test + ')();', revisions);
  }
  const documents = storage();
  for (const test of [checkSources45, checkAccess45, checkRevocation45]) {
    runSalesFixture('(' + test + ')();', documents);
  }
  console.log('PASS source permissions, private files, role-scoped alerts, learning progress and revocation');
  console.log('PASS creator attribution, Agent output revision and quote redo, resubmission and rejection');
  console.log('PASS internal requests, reviewer inbox, approval and revision workflow branches');
  console.log('PASS 9 agent profiles, 36 routes, sources, permissions, quotes and approval across reloads');
}
