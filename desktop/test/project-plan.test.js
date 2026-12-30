/* Runs the PROJECT-PLAN block and the Growth Point 1 plan hook exactly as shipped. node desktop/test/project-plan.test.js
   Every name and number here is made up. The real plan is private and must never be added to this repo. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const h=fs.readFileSync(path.join(__dirname,'../src/index.html'),'utf8');
const cut=(a,b)=>h.slice(h.indexOf(a),h.indexOf(b));
const PR=new Function(cut('/* PROJECT-PLAN:BEGIN','/* PROJECT-PLAN:END */')+';return PR;')();
const g=h.indexOf('GROWTH-POINT-1:BEGIN'),GP1=new Function(h.slice(h.indexOf('var GP1=',g),h.indexOf('/* GROWTH-POINT-1:END */'))+';return GP1;')();
let p=0,f=0;const t=(n,fn)=>{try{fn();p++;}catch(e){f++;console.log('FAIL',n,e.message);}};
const months=[...Array(12)].map((_,i)=>`2027-${String(i+1).padStart(2,'0')}`);
const file=()=>({kind:'joshos-project',v:1,title:'Project Sample',short:'Sample',fundGoal:1000,
  steps:[{id:'b',m:'2027-02',t:'Second'},{id:'a',m:'2027-01',t:'First'}],gates:[{id:'g1',t:'Gate'}],
  order:[{id:'o1',t:'Bill',amount:50},{id:'o2',t:'Unknown bill',amount:null}],
  months:months.map(m=>({m,pay:10})),kpis:[{id:'k1',t:'Cash',q1:'1',q4:'4'}],unknowns:[{id:'u1',t:'Q',where:'Bank'}]});
const rev=()=>({generators:[{key:'print',label:'Print',basis:'cash',live:['precisionVinylInk','chicagoPromotionalGroup'],source:'x'},
  {key:'builds',label:'Builds',basis:'cash',unitPrice:100,unitLabel:'sold',unitNoun:'sale',source:null},
  {key:'host',label:'Hosting',basis:'mrr',recurring:true,unitPrice:9,unitLabel:'sites',unitNoun:'site',source:null}],
  months:Object.fromEntries(months.map((m,i)=>[m,{print:1000+i,builds:2,host:i+1}]))});
const now=new Date(2027,0,16,12);
t('accepts a good file',()=>assert.equal(PR.check(file()),null));
t('refuses other files',()=>{assert.ok(PR.check({goals:[]}));assert.ok(PR.check(null));const d=file();d.steps[0].id='x" onclick="';assert.equal(PR.check(d),'bad_steps');const e=file();e.order[0].amount=1.5;assert.equal(PR.check(e),'bad_order');});
t('photo must be an embedded image and survives a file without one',()=>{const d=file();d.image='https://x.test/a.png';assert.equal(PR.check(d),'bad_image');d.image='data:image/webp;base64,AA\");x';assert.equal(PR.check(d),'bad_image');d.image='data:image/webp;base64,AAAA';assert.equal(PR.check(d),null);const m=PR.merge(null,d);assert.equal(PR.merge(m,file()).image,d.image);});
t('money becomes integer cents',()=>{const m=PR.merge(null,file());assert.equal(m.fundGoal,100000);assert.equal(m.order[0].amount,5000);assert.equal(m.order[1].amount,null);});
t('reloading keeps progress and added steps',()=>{const m=PR.merge(null,file());m.steps[0].done=true;m.steps.push({id:'u9',m:'2027-03',t:'Mine',done:false,mine:1});m.order[0].paid=2500;m.unknowns[0].a='42';m.paid['2027-01']=900;m.fundSaved=7;m.notes='n';
  const d=file();d.steps[0].t='Second, reworded';const r=PR.merge(m,d);
  assert.equal(r.steps[0].done,true);assert.equal(r.steps[0].t,'Second, reworded');assert.ok(r.steps.some(x=>x.id==='u9'));assert.equal(r.order[0].paid,2500);assert.equal(r.unknowns[0].a,'42');assert.equal(r.paid['2027-01'],900);assert.equal(r.fundSaved,7);assert.equal(r.notes,'n');});
t('next is earliest month first',()=>assert.equal(PR.next(PR.merge(null,file()),1)[0].id,'a'));
t('a bill clears when paid or ticked; an unknown one only when ticked',()=>{assert.ok(PR.cleared({amount:50,paid:50}));assert.ok(!PR.cleared({amount:50,paid:49}));assert.ok(!PR.cleared({amount:null,paid:99}));assert.ok(PR.cleared({amount:null,paid:0,done:true}));});
t('weeks start Monday',()=>{assert.equal(PR.weekKey(new Date(2027,0,3)),'2026-12-28');assert.equal(PR.weekKey(new Date(2027,0,4)),'2027-01-04');});
t('month clamps to the plan',()=>{const m=PR.merge(null,file());assert.equal(PR.month(m,new Date(2026,11,30)).m,'2027-01');assert.equal(PR.month(m,new Date(2027,4,2)).m,'2027-05');assert.equal(PR.month(m,new Date(2028,1,1)).m,'2027-12');});
t('KPI targets follow the quarter',()=>{const k={q1:'1',q4:'4'};assert.equal(PR.kpiTarget(k,'2027-02'),'1');assert.equal(PR.kpiTarget(k,'2027-11'),'4');assert.ok(/Q1.*Q4/.test(PR.kpiTarget(k,'2027-06')));});
t('without a plan the default goal stands',()=>assert.equal(GP1.compute(GP1.ensure({}),'2027-01',now).target,GP1.GOAL.monthlyTarget));
t('a plan sets a target per month',()=>{const s=GP1.ensure({});assert.ok(GP1.setPlan(s,rev()));assert.equal(GP1.compute(s,'2027-01',now).target,1000+200+9);assert.equal(GP1.compute(s,'2027-12',now).target,1011+200+108);assert.equal(GP1.history(s,now)[11].target,1319);GP1.setPlan(s,null);assert.equal(GP1.compute(s,'2027-01',now).target,GP1.GOAL.monthlyTarget);});
t('an incomplete plan is refused',()=>{const d=rev();delete d.months['2027-07'];const s=GP1.ensure({});assert.equal(GP1.setPlan(s,d),false);assert.ok(!s.plan);});
t('print adds up its live sources; units price themselves',()=>{const s=GP1.ensure({});GP1.setPlan(s,rev());
  GP1.applyLive(s,{month:'2027-01',generators:{precisionVinylInk:{available:true,cash:300},chicagoPromotionalGroup:{available:true,cash:50}}},now);
  assert.ok(GP1.setManual(s,'2027-01','builds',{units:3}).ok);assert.ok(GP1.setManual(s,'2027-01','host',{units:2}).ok);
  const r=GP1.compute(s,'2027-01',now),k=x=>r.generators.find(y=>y.key===x);
  assert.equal(k('print').actual,350);assert.equal(k('print').sourceKind,'live');assert.equal(k('builds').actual,300);assert.equal(k('builds').mrr,0);assert.equal(k('host').actual,18);assert.equal(r.mrr,18);assert.equal(r.actual,668);assert.equal(r.liveComplete,true);});
t('one missing live source does not become zero for both',()=>{const s=GP1.ensure({});GP1.setPlan(s,rev());GP1.applyLive(s,{month:'2027-01',generators:{precisionVinylInk:{available:true,cash:300},chicagoPromotionalGroup:{available:false}}},now);assert.equal(GP1.compute(s,'2027-01',now).generators[0].actual,300);});
console.log(`${p} passed, ${f} failed`);process.exit(f?1:0);
