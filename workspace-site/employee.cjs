// Assemble the standalone employee prototype without the hosted admin application.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const file = name => path.join(__dirname, name);
const read = name => fs.readFileSync(file(name), 'utf8');
const session = read('worker/session.js').trimEnd();
const css = read('worker/sales.css')+read('worker/sales-today.css')+read('worker/sales-studio.css')+read('worker/sales-trial.css')+read('worker/sales-mail.css')+read('worker/sales-team.css')+['suite','connect','flow','monitor','tables','library','services'].map(name=>read('worker/sales-'+name+'34.css')).join('\n')+['quality','sharing','calendar','data'].map(name=>read('worker/sales-'+name+'35.css')).join('\n')+read('worker/sales-listening36.css')+read('worker/sales-listening37.css')+read('worker/sales-listen-work37.css')+read('worker/sales-work38.css')+read('worker/sales-planner39.css')+read('worker/sales-task41.css')+read('worker/sales-timeline41.css')+read('worker/sales-catalog42.css')+read('worker/sales-viewport42.css')+read('worker/sales-approvals43.css')+['knowledge','watch','learn','crm','security'].map(name=>read('worker/sales-'+name+'45.css')).join('\n') + ['knowledge','sync','ingest'].map(name=>read('worker/sales-'+name+'46.css')).join('\n')+['goal','memory','exec','release'].map(name=>read('worker/sales-'+name+'47.css')).join('\n')+read('worker/sales-apps48.css');
const sales = ['catalog','agents','activity','reader','source','intent','deals','work','stem41','timeline41','task41','stream','today','studio','trial','mail-sources40','mail-events40','mail','team-parse','team-compose','team-plan','team-doc','team','team-view','apps48','base34','api45','security45','import45','ingest46','sync46','search46','knowledge45','learn45','watch45','crm45','connect34','viewport42','flow34','monitor34','quality35','sharing35','calendar35','data35','tables34','library34','services34','listening36','listen-fixtures37','listen-ask37','listen-work37','listening37','links38','work38','slots39','planner39','outputs44','approvals43','goal47','memory47','exec47','release47','suite34'].map(part=>read('worker/sales-'+part+'.js')).join('\n')
  .replace('/*FLOW_CATALOG42*/',()=>read('worker/sales-catalog42.js'));
const js = [session, read('worker/sales.js').replace('/*SALES_MODULES*/',()=>sales)].join('\n').replace(/\r\n?/g,'\n');
new vm.Script(js);
const html = read('worker/shell.html')
  .replace('/*EMPLOYEE_STYLES*/', () => css)
  .replace('<!--EMPLOYEE_VIEW-->', () => read('worker/sales.html') + '<script>' + js + '</script>');
assert(html.includes('data-role="sales"'));
assert(html.includes("connect-src 'none'"));
fs.writeFileSync(file('RunInOne_Workspace_Local.html'),
  html.replace(" · Minh · RunIn.One'", " · Minh · RunIn.One · Local'"));
