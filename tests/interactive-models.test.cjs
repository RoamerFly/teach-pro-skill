const {test}=require('node:test');
const assert=require('node:assert/strict');
const {statistics,gradientStep,binaryStart,binaryStep}=require('../teach-pro/assets/interactive.js');
test('statistics sorts without mutating input, including negatives, duplicates, even and odd sizes',()=>{
  const data=[70,20,10,30,20];const original=[...data];
  assert.deepEqual(statistics(data),{sorted:[10,20,20,30,70],mean:30,median:20,count:5,total:150,range:60});assert.deepEqual(data,original);
  assert.equal(statistics([10,20,30,700]).median,25);
  assert.equal(statistics([-8,0,4,12]).mean,2);assert.equal(statistics([-8,0,4,12]).median,2);
  assert.equal(statistics([9]).median,9);assert.equal(statistics([1e308,1e308]).mean,1e308);
});
test('replacement and addition have independently verified different median behavior',()=>{
  assert.equal(statistics([10,20,20,30,700]).mean,156);
  assert.equal(statistics([10,20,20,30,700]).median,20);
  assert.equal(statistics([10,20,20,30,700,1000]).median,25);
});
test('invalid statistics data produces recoverable errors',()=>{for(const a of [[],[NaN],[Infinity],[''],[null],[true],Array(101).fill(1)])assert.throws(()=>statistics(a));});
test('gradient uses actual derivative and loss for each curvature',()=>{
  const r=gradientStep(3,.2);assert(Math.abs(r.x-1.8)<1e-12);assert(Math.abs(r.loss-3.24)<1e-12);assert.equal(r.gradient,6);
  assert.equal(gradientStep(4,.25,2).x,0);assert.equal(gradientStep(4,.5,2).loss,32);
});
test('gradient zero, exact solution, convergence, oscillation and divergence remain distinct',()=>{
  assert.equal(gradientStep(3,0).x,3);assert.equal(gradientStep(3,.5).x,0);assert.equal(gradientStep(0,1.5).x,0);
  let x=3;for(let i=0;i<10;i++)x=gradientStep(x,.1).x;assert(Math.abs(x)<.33);
  x=3;for(let i=0;i<3;i++)x=gradientStep(x,1).x;assert.equal(x,-3);
  assert(gradientStep(3,1.2).loss>9);
});
test('invalid gradient parameters and numeric overflow never become false successful states',()=>{
  for(const args of [[3,-1],[3,.1,0],[NaN,.2],[1e308,1e308]])assert.throws(()=>gradientStep(...args));
});
test('binary transitions preserve candidates and terminate for every present and absent target',()=>{
  const array=[-3,0,1,5,5,8,13];
  for(let target=-5;target<16;target++){
    let state=binaryStart(array,target),count=0;
    while(!state.done){const previous={...state};state=binaryStep(state);assert.deepEqual(previous.array,array);assert(++count<=4);if(!state.done)assert(array.slice(state.low,state.high+1).includes(target)===array.includes(target));}
    assert.equal(state.found!==null,array.includes(target));if(state.found!==null)assert.equal(array[state.found],target);
    assert.deepEqual(binaryStep(state),state);
  }
});
test('binary rejects unsorted, empty and oversized arrays; one-element and boundary absence work',()=>{
  for(const v of [[],[2,1],Array(33).fill(1),[NaN]])assert.throws(()=>binaryStart(v,1));
  assert.equal(binaryStep(binaryStart([1],1)).found,0);assert.equal(binaryStep(binaryStart([1],0)).high,-1);
});
