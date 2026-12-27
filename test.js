const fs=require('fs'),vm=require('vm'),docx=require('docx'),ExcelJS=require('exceljs');
const src=fs.readFileSync('fw.js','utf8')+'\n'+fs.readFileSync('app.js','utf8')+`
;globalThis.__T={FW,CONTROLS,CL,buildDoc,allDocs,issues,newProject,stepVal,readiness,set:s=>{ST=s},fresh,SEEDS,polTemplate,mkBody,buildXlsx,hasTable,docRows};`;
const ctx={console,module:undefined,localStorage:{getItem(){return null},setItem(){}},setTimeout,clearTimeout,Blob,URL};ctx.globalThis=ctx;
vm.createContext(ctx);vm.runInContext(src,ctx);const T=ctx.__T;
(async()=>{
 console.log('controls',T.CONTROLS.length);
 let total=0,xl=0;
 for(const id of Object.keys(T.FW)){const fw=T.FW[id];
  const p=T.newProject('t','테스트 조직',id);T.set({ws:{members:[{name:'me'}],logs:[]},projects:[p],cur:{}});
  if(fw.stages.length!==10)throw new Error(id+' stages '+fw.stages.length);
  // fill every step with sample data, approve all stages
  for(const st of fw.stages){for(const step of st.steps){if(step.t==='form'){const v=T.stepVal(p,st,step);step.fields.forEach(f=>{if(!v[f.k])v[f.k]=f.ty==='sel'?f.opts[0]:f.ty==='num'?'5':f.ty==='date'?'2026-12-16':'샘플 값\n둘째 줄';});}
    if(step.t==='docedit'){const v=T.stepVal(p,st,step);T.docRows(p,st,step).forEach(r=>{v[r._id]=T.mkBody(p,st,r);});}
    if(step.t==='table'){const rows=T.stepVal(p,st,step);if(!rows.length)rows.push({});rows.forEach(r=>step.cols.forEach(c=>{if(c.ty==='ro'||c.ty==='calc')return;if(!r[c.k])r[c.k]=c.ty==='sel'?c.opts[0]:c.ty==='num'?'7':c.ty==='date'?'2026-12-16':(c.k==='ctrls'?'5.15, 8.5':'값');}));}}
   if(st.id==='meth'){Object.assign(p.data.meth.accept,{b1:'4',b2:'9',b3:'16'});}
   const iss=T.issues(p,st).filter(x=>x.lv==='err');
   if(iss.length&&st.id!=='ready')throw new Error(id+'/'+st.id+' issues: '+JSON.stringify(iss));
   p.appr[st.id]={rev:1,at:new Date().toISOString(),by:'승인자',hist:[{rev:1,at:new Date().toISOString(),by:'승인자'}],snap:JSON.parse(JSON.stringify(p.data[st.id]))};}
  const rIss=T.issues(p,fw.stages[9]).filter(x=>x.lv==='err');if(rIss.length)throw new Error('ready '+JSON.stringify(rIss));
  const docs=T.allDocs(p);
  for(const d of docs){const buf=await docx.Packer.toBuffer(T.buildDoc(docx,p,d));if(buf.length<2000)throw new Error('small '+d.doc.n);total++;if(d.doc.n==='표준 서비스 수준 합의서')fs.writeFileSync('/tmp/sla.docx',buf);if(d.doc.n.includes('접근통제'))fs.writeFileSync('/tmp/access.docx',buf);if(T.hasTable(p,d)){const xb=await T.buildXlsx(ExcelJS,p,d);if(xb.byteLength<3000)throw new Error('small xlsx '+d.doc.n);xl++;if(d.doc.n.includes('SoA'))fs.writeFileSync('/tmp/soa.xlsx',Buffer.from(xb));}}
  console.log(id,'docs',docs.length,'readiness',JSON.stringify(T.readiness(p)));
 }
 // draft doc on empty project
 const p=T.fresh().projects[0];T.set({ws:{members:[{name:'me'}],logs:[]},projects:[p],cur:{}});
 const d=T.allDocs(p)[0];const b=await docx.Packer.toBuffer(T.buildDoc(docx,p,d));console.log('draft ok',b.length,'total docs built',total,'xlsx built',xl);
 const q=T.newProject('q','큐 조직','iso27001');console.log(T.polTemplate(q,{name:'접근통제 정책',cycle:'연 1회',ctrls:'5.15'}).split('\n').slice(0,12).join(' / '));
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
