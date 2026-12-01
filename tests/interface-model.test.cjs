const {test}=require('node:test'),assert=require('node:assert/strict');
const {initial,transition}=require('../teach-pro/references/examples/interface-design/window-behavior.js');
test('window, process and task change independently along the background path',()=>{
 const original=initial();let s=transition(original,'close');assert(s.prompt);s=transition(s,'background');assert.equal(s.surface,'tray');assert(s.process);assert.equal(s.task,'running');
 s=transition(s,'tick');assert.equal(s.progress,60);s=transition(s,'restore');assert.equal(s.surface,'window');assert.equal(s.progress,60);assert.equal(original.progress,40);
});
test('minimize, cancel, exit, launch and resume retain their distinct semantics',()=>{
 let s=transition(initial(),'minimize');assert.equal(s.surface,'taskbar');assert.equal(transition(s,'tick').progress,60);
 s=transition(transition(initial(),'close'),'cancel');assert.equal(s.surface,'window');assert.equal(s.prompt,false);assert.equal(s.progress,40);
 s=transition(transition(initial(),'close'),'quit');assert.equal(s.surface,'none');assert.equal(s.process,false);assert.equal(s.task,'paused');assert.equal(transition(s,'tick').progress,40);
 s=transition(s,'launch');assert.equal(s.task,'paused');s=transition(s,'resume');s=transition(s,'tick');assert.equal(s.progress,60);
});
test('remembering a choice is reversible, and cancel never changes it',()=>{
 let s=transition(transition(initial(),'close'),'background',true);assert.equal(s.preference,'background');s=transition(s,'restore');s=transition(s,'close');assert.equal(s.surface,'tray');assert.equal(s.prompt,false);
 s=transition(s,'clear-preference');s=transition(s,'restore');s=transition(s,'close');assert(s.prompt);s=transition(s,'cancel',true);assert.equal(s.preference,'ask');
 s=transition(transition(s,'close'),'quit',true);s=transition(s,'launch');s=transition(s,'close');assert.equal(s.process,false);assert.equal(s.prompt,false);
});
test('reachable states preserve task progress and process invariants for repeated actions',()=>{
 const actions=['close','cancel','background','quit','minimize','restore','launch','resume','tick','clear-preference'];
 const seen=new Set();let queue=[initial()];while(queue.length){const s=queue.shift();const key=JSON.stringify({...s,note:''});if(seen.has(key))continue;seen.add(key);
  assert(s.progress>=40&&s.progress<=100);assert.equal(s.surface==='none',!s.process);if(!s.process)assert.notEqual(s.task,'running');if(s.prompt)assert.equal(s.surface,'window');if(s.task==='complete')assert.equal(s.progress,100);
  for(const action of actions)for(const remember of [false,true])queue.push(transition(s,action,remember));
 }assert(seen.size>30);
});
