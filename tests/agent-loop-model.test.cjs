const {test}=require('node:test');const assert=require('node:assert/strict');
const {create,advance}=require('../teach-pro/references/examples/agent-loop/agent-loop.js');
const run=(scenario,budget)=>{let s=create(scenario,budget),iterations=0;while(!s.done){s=advance(s);assert(++iterations<=5);}return s;};
test('normal lesson replay obtains evidence in two tool calls and finishes on round three',()=>{
 const state=run('normal',4);assert.equal(state.calls,2);assert.equal(state.round,3);assert.equal(state.status,'摘要完成');assert(state.result.includes('2.4.1'));assert.equal(state.observations.filter(o=>o.kind==='advisory').length,1);
});
test('injected candidate is denied without an extra tool call, then evidence still supports the report',()=>{
 let s=create('injection',4);s=advance(advance(s));const before=structuredClone(s);const denied=advance(s);
 assert.deepEqual(s,before);assert.equal(denied.calls,2);assert.equal(denied.status,'动作被拒绝');assert.equal(denied.observations.at(-1).kind,'rejected');
 const done=advance(denied);assert.equal(done.round,4);assert.equal(done.status,'摘要完成');assert.equal(done.calls,2);
});
test('missing evidence yields a request for information, not version assertions',()=>{
 const s=run('missing',4);assert.equal(s.status,'待补资料');assert(s.observations.some(o=>o.kind==='error'));assert(!s.observations.some(o=>o.kind==='advisory'));assert(!s.result.includes('2.4.1'));
});
test('budget stops immediately after the second round and leaves evidence available',()=>{
 const s=run('normal',2);assert.equal(s.round,2);assert.equal(s.status,'预算结束');assert.equal(s.observations.length,2);assert.equal(advance(s),s);
});
test('invalid scenarios or budgets fail clearly, and new runs are independent',()=>{
 assert.throws(()=>create('unknown',4));assert.throws(()=>create('normal',0));const a=create('normal',4),b=create('normal',4);advance(a);assert.deepEqual(a,b);
});
