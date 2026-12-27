const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('dist/index.html','utf8');
const vc=new VirtualConsole();const errs=[];vc.on('jsdomError',e=>errs.push(String(e.detail||e.message||e)));vc.on('error',e=>errs.push(String(e)));
const dom=new JSDOM(html,{runScripts:'dangerously',virtualConsole:vc,url:'https://example.test/',pretendToBeVisual:true});
const w=dom.window;w.scrollTo=()=>{};const E=s=>w.eval(s);
const txt=()=>w.document.getElementById('app').textContent;
if(!txt().includes('샘플 주식회사'))throw new Error('home not rendered: '+txt().slice(0,200));
let screens=0;
for(const id of ['iso27001','iso20000','iso9001']){
 E(`(()=>{const p=newProject('P-${id}','조직','${id}');ST.projects.push(p);ST.cur={view:'proj',pid:p.id,stage:'dash'};render();})()`);
 const n=E(`fwOf(proj()).stages.length`);
 for(let i=0;i<n;i++){const steps=E(`fwOf(proj()).stages[${i}].steps.length`);
  for(let k=0;k<steps;k++){E(`go({stage:${i},step:${k}})`);screens++;const t=txt();if(t.length<80)throw new Error('empty screen '+id+i+k);}
  E(`(()=>{const p=proj(),st=fwOf(p).stages[${i}];p.appr[st.id]={rev:1,at:now(),by:'a',hist:[{rev:1,at:now(),by:'a'}],snap:clone(p.data[st.id]||{})};})()`);
  E(`go({stage:${i},step:${steps-1}})`);screens++;
 }
 E(`go({stage:'dash'})`);screens++;
}
// real approval click flow on stage 1 of the sample project
E(`(()=>{const p=ST.projects[0];ST.cur={view:'proj',pid:p.id,stage:0,step:3};render();})()`);
const d=w.document;const set=(id,v)=>{const e=d.getElementById(id);e.value=v;e.dispatchEvent(new w.Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));};
set('f-chair','예시 위원장');set('f-cycle','분기');set('f-line','위원회 → 대표이사');
E(`go({step:4})`);
const before=txt().includes('보완 필요');
const cb=d.getElementById('ap-ok');cb.checked=true;cb.dispatchEvent(new w.Event('change',{bubbles:true}));
const btn=[...d.querySelectorAll('button')].find(b=>b.textContent.includes('승인하고 산출물 확정'));
console.log('issues before approve:',before,'| approve disabled:',btn.disabled);
btn.click();
console.log('after approve locked:',txt().includes('승인된 스테이지입니다'),'| stage2 unlocked:',E(`unlocked(ST.projects[0],1)`));
E(`(()=>{const p=ST.projects[0];['base','meth','risk','soa'].forEach(id=>{p.appr[id]={rev:1,at:now(),by:'a',hist:[],snap:clone(p.data[id]||{})}});ST.cur={view:'proj',pid:p.id,stage:5,step:3};render();})()`);
const mkb=[...d.querySelectorAll('button')].find(b=>b.textContent.includes('빈 문서 모두 초안 만들기'));mkb.click();
const ta=d.getElementById('body-ta');console.log('doc editor: body chars',ta.value.length,'| docs listed',d.querySelectorAll('.de-list button').length,'| xlsx buttons on dashboard',(E(`go({stage:'dash'})`),[...d.querySelectorAll('button')].filter(b=>b.textContent==='.xlsx').length));
for(const v of ["{view:'home'}","{view:'ws',tab:'members'}","{view:'ws',tab:'auditors'}","{view:'ws',tab:'logs'}","{view:'ws',tab:'settings'}"]){E(`go(${v})`);screens++;}
E(`newProjDlg()`);E(`fmtDlg(ST.projects[0])`);
// 라이브러리 내장, 저장 실패 경고, 창 닫기 직전 저장
if(E('typeof docx')!=='object'||E('typeof ExcelJS')!=='object')throw new Error('libs not embedded');
if(/<(script|link)[^>]+(src|href)=["']?https?:/.test(html))throw new Error('external resource');
const stored=()=>JSON.parse(w.localStorage.getItem('msdoc.v1')).projects[0].data.gov.struct.chair,bar=d.getElementById('savebar');
E(`(()=>{const p=ST.projects[0];p.appr={};ST.cur={view:'proj',pid:p.id,stage:0,step:3};render();})()`);
set('f-chair','닫기 직전 입력');w.dispatchEvent(new w.Event('pagehide'));
if(stored()!=='닫기 직전 입력')throw new Error('pagehide did not flush: '+stored());
const orig=w.Storage.prototype.setItem;w.Storage.prototype.setItem=()=>{throw new Error('quota');};
set('f-chair','용량 초과 입력');E('flush()');
if(bar.hidden||!txt().includes('저장되지 않았습니다'))throw new Error('no save-failure warning');
const bu=new w.Event('beforeunload',{cancelable:true});w.dispatchEvent(bu);if(!bu.defaultPrevented)throw new Error('no unload guard');
w.Storage.prototype.setItem=orig;[...bar.querySelectorAll('button')].find(b=>b.textContent==='다시 저장').click();
if(!bar.hidden||stored()!=='용량 초과 입력')throw new Error('retry failed');
w.localStorage.setItem('msdoc.v1','{broken');E('ST=load()');
if(!E('loadErr')||w.localStorage.getItem('msdoc.v1.broken')!=='{broken')throw new Error('broken data not kept');
console.log('save checks ok');
console.log('screens rendered',screens,'errors',errs.length);errs.slice(0,5).forEach(e=>console.log('ERR',e.slice(0,300)));
process.exit(errs.length?1:0);
