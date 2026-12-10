/* 진단 셋트: 학습 경로 챕터(6-1은 1문단 / 2문단 / 3·4문단 / 5문단)마다 한 판. 출제 내용 수만큼(5·10·15개) 1문제 1점.
   틀리면 그 문장에 든 함정마다 갈래를 나눠 확인한다. 갈래에서 또 틀리면 같은 함정의 새 문장이 한 번 더 나오고,
   갈래를 모두 맞히면 그 문제는 +1(만회). 만회했더라도 처음에 틀린 문장은 판 끝에서 맞힐 때까지 다시 푼다.
   (확인 문장·섞는 문장의 오답은 다시 풀기에 넣지 않는다: 하위권 숙제 양이 몇 배로 불어서.)
   나중 복습은 처음에 틀린 출제 내용을 다른 유형 문장으로 묻는다. */
(function(global){
'use strict';
const KIND={T:'함정 거짓',C:'바꿔치기 거짓',P:'바꿔 말한 참',O:'원문 참'};
// 거짓 5(함정 3·바꿔치기 2), 참 5(바꿔 말한 참 3·원문 참 2): O만 찍어도, X만 찍어도 5점이다.
const PLAN=['T','T','T','C','C','P','P','P','O','O'];
const PLAN5=[['T','T','C','P','O'],['T','C','P','P','O']];  // 5문제 셋트: 거짓 3·참 2 또는 거짓 2·참 3을 고루
// 10개마다 PLAN, 남은 5개는 PLAN5(6-3의 3·4·5문단처럼 15개면 둘을 이어 붙인다). 시험범위 밖을 빼서 5개가 안 되는 나머지(1~4개)는 함정·참부터.
const planFor=(n,rand)=>Array.from({length:Math.floor(n/10)},()=>PLAN).flat().concat(n%10>=5?PLAN5[rand()<0.5?0:1]:[]).concat(['T','P','C','O'].slice(0,n%5));
const OTHER={T:['C','P','O'],C:['T','P','O'],P:['T','C','O'],O:['P','T','C']};  // 복습에서 물을 다른 유형 순서
const PARAPHRASE='바꿔 말하기';  // 맞는 문장을 틀렸을 때의 갈래
const BRANCH_LIMIT=2;            // 갈래 하나에서 이어 나오는 문장은 2개까지(3개면 찍어도 거의 다 만회돼서)
const REDO='오답 다시 풀기';
function byId(pool){const map=new Map();for(const p of pool.parts)for(const q of p.items)map.set(q.id,q);return map;}
const examCount=(pool,twist)=>pool.examFrequency?.[twist]||0;
const factOf=(pool,id)=>pool.facts.find(f=>f.id===id);
const twistsOf=(fact,kind)=>kind==='T'||kind==='C'?fact.twists[kind]:[];
const kindFor=(pool,twist)=>twist===PARAPHRASE?'P':(pool.contentTwists||[]).includes(twist)?'C':'T';
function shuffled(list,rand){return list.map(v=>[rand(),v]).sort((a,b)=>a[0]-b[0]).map(p=>p[1]);}
const inPlan=(plan,f)=>plan.slots.some(s=>s.fact===f.id);
const usedIds=plan=>new Set(plan.slots.flatMap(s=>[s.main,...s.seq.map(e=>e.id)]));
const slotName=i=>(i+1)+'번';
const groupOf=(pool,id)=>(pool.groups||[]).find(g=>g.id===id);
const setId=(poolId,group,mode)=>poolId.replace(/-pool$/,'-'+(group?group+'-':'')+mode);
const newSlot=(pool,fact,kind)=>({fact:fact.id,kind,twists:twistsOf(fact,kind),main:fact.items[kind],branches:[],seq:[]});

// 새 판: 셋트(group)를 주면 그 셋트의 출제 내용만으로. 출제 내용이 겹치지 않게, 안 본 문장 먼저. 함정은 지난번에 놓친 함정, 그다음 기출에 많이 나온 함정부터.
function session(pool,{seen=[],missed=[],rand=Math.random,group=null}={}){
 seen=new Set(seen);const used=new Set(),picks=[],paragraphs=new Map(),refs=group&&groupOf(pool,group).refs;
 const facts=refs?pool.facts.filter(f=>refs.includes(f.ref)):pool.facts;
 const cost=(f,kind)=>{const ts=twistsOf(f,kind);return (seen.has(f.items[kind])?100:0)-(ts.some(t=>missed.includes(t))?50:0)-Math.max(0,...ts.map(t=>examCount(pool,t)))+(paragraphs.get(f.ref)||0)*3+rand();};
 for(const kind of planFor(refs?facts.length:10,rand)){  // 셋트 없이 부르면 전체에서 10문제
  const twists=new Set(picks.filter(p=>p.kind==='T').map(p=>p.fact.twist.T));
  const f=facts.filter(f=>!used.has(f.id)).map(f=>({f,c:cost(f,kind)+(kind==='T'&&twists.has(f.twist.T)?20:0)})).sort((a,b)=>a.c-b.c)[0].f;
  used.add(f.id);paragraphs.set(f.ref,(paragraphs.get(f.ref)||0)+1);picks.push({fact:f,kind});
 }
 return {mode:'ten',group,slots:shuffled(picks,rand).map(p=>newSlot(pool,p.fact,p.kind)),redo:[]};
}
// 한 번에 풀기: 셋트(groups)마다 새 판을 짜서 차례로 이어 붙인다. 셋트별 거짓·참 비율은 그대로.
function whole(pool,{groups=(pool.groups||[]).map(g=>g.id),...opt}={}){
 return {mode:'ten',group:'all',groups,slots:groups.flatMap(group=>session(pool,{...opt,group}).slots),redo:[]};
}
// 나중 복습: 지난 판에서 처음에 틀린 출제 내용을, 다른 유형 문장으로. 안 본 문장 먼저.
function review(pool,last,{seen=[]}={}){
 seen=new Set(seen);
 const slots=(last?.slots||[]).filter(s=>!s.first&&factOf(pool,s.fact)).map(s=>{const fact=factOf(pool,s.fact),kind=OTHER[s.kind].find(k=>!seen.has(fact.items[k]))||OTHER[s.kind][0];return newSlot(pool,fact,kind);});  // 판에서 뺀(retired) 출제 내용은 복습하지 않는다
 return slots.length?{mode:'review',group:last.group||null,slots,redo:[]}:null;
}
// 갈래 문장: 그 함정이 든 다른 출제 내용의 문장. 이번 판에 나오지 않은 출제 내용(같은 내용의 참·거짓을 견줘 답을 알아채지 않게),
// 그 함정만 든 문장, 안 본 문장 순으로 먼저.
function branchItem(pool,plan,slot,twist,seen,rand){
 const kind=kindFor(pool,twist),used=usedIds(plan);
 const all=shuffled(pool.facts.filter(f=>f.id!==slot.fact&&!used.has(f.items[kind])&&(kind==='P'||twistsOf(f,kind).includes(twist))),rand);
 const only=f=>kind==='P'||twistsOf(f,kind).length===1,fresh=f=>!seen.has(f.items[kind]);
 const rank=f=>(inPlan(plan,f)?4:0)+(only(f)?0:2)+(fresh(f)?0:1);
 return all.sort((a,b)=>rank(a)-rank(b))[0]?.items[kind]||null;
}
// 정답이 늘 X(또는 O)로 이어지지 않게 섞는 맞는(또는 틀린) 문장. 결과는 갈래 판정에 넣지 않는다.
function controlItem(pool,plan,slot,twist,rand){
 const kind=kindFor(pool,twist)==='P'?'C':'P',used=usedIds(plan);
 return shuffled(pool.facts.filter(f=>f.id!==slot.fact&&!used.has(f.items[kind])),rand).sort((a,b)=>inPlan(plan,a)-inPlan(plan,b))[0]?.items[kind]||null;
}
// 갈래 b를 시작하거나 이어 간다. 문장이 없으면 그 갈래는 확인하지 못한 것으로 두고 다음 갈래로 간다.
function advance(pool,plan,i,b,seen,rand,out){
 const slot=plan.slots[i];
 for(;b<slot.branches.length;b++){
  const twist=slot.branches[b].twist,id=branchItem(pool,plan,slot,twist,seen,rand);
  if(!id){slot.branches[b].ok=false;continue;}
  if(rand()<0.5){const c=controlItem(pool,plan,slot,twist,rand);if(c){slot.seq.push({id:c,b,control:true});out.push(c);}}
  slot.seq.push({id,b});out.push(id);return;
 }
}
// 답한 뒤 할 일. 본문제를 틀리면 판 끝에 다시 풀 문장을 붙이고(맞힐 때까지), 갈래를 열거나 이어 간다.
function onAnswer(pool,plan,q,ok,{seen=[],rand=Math.random}={}){
 seen=new Set(seen);const items=byId(pool),base=q.redoOf||q.id,ids=[],out={redo:null,insert:[]};
 if(!ok&&plan.slots.some(s=>s.main===base)){const n=plan.redo.filter(id=>id===base).length+1;plan.redo.push(base);out.redo={...redoItem(items.get(base),n),part:REDO,pi:plan.slots.length};}
 if(!q.redoOf){
  const i=plan.slots.findIndex(s=>s.main===q.id||s.seq.some(e=>e.id===q.id));
  if(i>=0){
   const slot=plan.slots[i],entry=slot.seq.find(e=>e.id===q.id);
   if(!entry&&!ok){slot.branches=(slot.twists.length?slot.twists:[PARAPHRASE]).map(twist=>({twist,ok:null}));advance(pool,plan,i,0,seen,rand,ids);}
   else if(entry&&!entry.control){
    const branch=slot.branches[entry.b],tries=slot.seq.filter(e=>e.b===entry.b&&!e.control).length;
    if(ok){branch.ok=true;advance(pool,plan,i,entry.b+1,seen,rand,ids);}
    else if(tries<BRANCH_LIMIT)advance(pool,plan,i,entry.b,seen,rand,ids);
    else{branch.ok=false;advance(pool,plan,i,entry.b+1,seen,rand,ids);}
   }
   out.insert=ids.map(id=>({...items.get(id),chainOf:slot.main,part:slotName(i),pi:i}));
  }
 }
 return out;
}
// 저장해 둔 판으로 세트를 만든다(이어 풀기에도 같은 순서). 묶음 이름은 '1번'처럼 두어 정답을 드러내지 않는다.
function build(pool,plan){
 const items=byId(pool),count=new Map();
 const parts=plan.slots.map((s,i)=>({name:slotName(i),items:[items.get(s.main),...s.seq.map(e=>({...items.get(e.id),chainOf:s.main}))]}));
 if(plan.redo.length)parts.push({name:REDO,items:plan.redo.map(id=>{const n=(count.get(id)||0)+1;count.set(id,n);return redoItem(items.get(id),n);})});
 const g=plan.group&&groupOf(pool,plan.group),label=plan.group==='all'?'전체 · ':g?g.name+' · ':'';
 return {id:setId(pool.id,plan.group,plan.mode),unitId:pool.unitId,chapterIds:pool.chapterIds,group:pool.group,name:label+(plan.mode==='ten'?plan.slots.length+'문제':'다른 유형으로 복습 · '+plan.slots.length+'문제'),level:'기본',revision:pool.revision,originPage:pool.originPage,timedMode:pool.timedMode,shuffleQuestions:false,diagnosisSession:plan.mode,diagnosisPlan:plan,parts};
}
// 이어 풀 판에서, 아직 안 푼 문제 가운데 그 뒤로 판에서 뺀(retired) 출제 내용은 건너뛴다. 푼 문제는 그대로라 저장된 자리(idx)가 맞다.
const prune=(pool,plan,logs=[])=>{const done=new Set(logs.map(l=>l.qid));return {...plan,slots:plan.slots.filter(s=>done.has(s.main)||factOf(pool,s.fact))};};
const redoItem=(q,n)=>({...q,id:q.id+'#다시'+n,redoOf:q.id});
// 한 문제에 1점: 처음에 맞히면 1점, 틀렸으면 갈래를 모두 맞혀야 1점(만회).
function score(plan,logs){
 const ok=new Map();for(const l of logs)if(l.qid)ok.set(l.qid,ok.get(l.qid)||!!l.ok);
 const slots=plan.slots.map((s,i)=>{const first=ok.get(s.main)===true;
  const branches=s.branches.map((b,j)=>({twist:b.twist,ok:s.seq.some(e=>e.b===j&&!e.control&&ok.get(e.id)===true)}));
  const redeemed=!first&&branches.length>0&&branches.every(b=>b.ok);
  return {name:slotName(i),kind:s.kind,twists:s.twists,fact:s.fact,main:s.main,first,redeemed,branches,got:first||redeemed?1:0};});
 const redoIds=[...new Set(plan.redo)];
 return {slots,got:slots.reduce((n,s)=>n+s.got,0),max:slots.length,first:slots.filter(s=>s.first).length,redeemed:slots.filter(s=>s.redeemed).length,
  redo:redoIds.length,redoDone:redoIds.filter(id=>logs.some(l=>String(l.qid||'').startsWith(id+'#다시')&&l.ok)).length};
}
function describe(result){
 const lines=['처음에 맞힘 '+result.first+'개','만회 +'+result.redeemed,'놓침 '+(result.max-result.got)+'개'];
 if(result.redo)lines.push('오답 다시 풀기 '+result.redoDone+'/'+result.redo);
 for(const s of result.slots.filter(s=>!s.first))lines.push(s.name+' '+KIND[s.kind]+(s.branches.length?' → '+s.branches.map(b=>b.twist+(b.ok?' ✓':' ✗')).join(' · '):''));
 return lines;
}
// 다음 판에서 먼저 낼 함정: 처음에 틀렸고 갈래에서도 다 맞히지 못한 함정.
const missedTwists=last=>(last?.slots||[]).filter(s=>!s.first).flatMap(s=>s.branches.filter(b=>!b.ok).map(b=>b.twist));
// 셋트 기록(diagnosisSets)이 동기화 충돌로 덮여도 결과 보고가 끝나 있으면 그 판을 끝낸 것으로 읽는다(지우 1-1 12/1, 1-2 12/3).
// 끝낸 날은 언제나 그 판 셋트의 doneDays에, 보고 로그의 문항은 seen에 넣고, 저장된 판(current.ten)이 바로 그 판이면 비운다.
// 같은 판: 푸는 중 기록(run)의 session이 보고와 같거나, run이 없으면 판의 본문제가 모두 보고 로그에 있을 때.
// 한 번에 풀기 판의 셋트는 그 판이면 판의 groups, 아니면 보고 점수 만점이 단원 셋트 문제 수 합과 같을 때만 전부.
// get(키 꼬리)는 저장된 값을 JSON으로, groupList는 단원 셋트 [{id,count}].
function settle(state,poolId,get,groupList=[]){
 const groups={...state.groups},seen=new Set(state.seen||[]),seen0=seen.size;let changed=false;
 const total=groupList.reduce((n,g)=>n+(g.count||0),0);
 const addDay=(x,day)=>{const days=groups[x]?.doneDays||[];if(days.includes(day))return;groups[x]={...groups[x],doneDays:[...days,day].sort()};changed=true;};
 for(const gid of new Set([...Object.keys(state.groups||{}),...groupList.map(g=>g.id),'all'])){
  const id=setId(poolId,gid,'ten'),done=get('report_v1_'+id)?.normal;if(!done?.endedAt)continue;
  const plan=groups[gid]?.current?.ten,run=get('run_v1_'+id),qids=new Set((done.logs||[]).map(l=>l.qid));
  const same=!!plan&&(run?.session?run.session===done.session:!!plan.slots?.length&&plan.slots.every(s=>qids.has(s.main)));
  const day=String(done.endedAt).slice(0,10);for(const q of qids)if(q)seen.add(String(q).replace(/#다시\d+$/,''));
  for(const x of gid!=='all'?[gid]:same?plan.groups||[]:total&&done.max===total?groupList.map(g=>g.id):[])addDay(x,day);
  if(same){const current={...groups[gid].current};delete current.ten;groups[gid]={...groups[gid],current};changed=true;}
 }
 return changed||seen.size>seen0?{...state,groups,seen:[...seen]}:state;
}
global.HomeworkDiagnosis={KIND,PLAN,REDO,PARAPHRASE,setId,session,whole,review,onAnswer,prune,build,score,describe,missedTwists,settle};
})(typeof window==='undefined'?globalThis:window);
