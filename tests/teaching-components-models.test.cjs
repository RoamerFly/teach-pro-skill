const {test}=require('node:test');
const assert=require('node:assert/strict');
const {matrixCalculation:calc,multiply,transpose,parameterValue,compareStatistics}=require('../teach-pro/assets/interactive.js');
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-10,`${actual} != ${expected}`);
test('matrix operations use independently solved products and preserve inputs',()=>{
 const a=[[1,2,3],[4,5,6]],copy=JSON.stringify(a);
 assert.deepEqual(transpose(a),[[1,4],[2,5],[3,6]]);
 assert.deepEqual(multiply(a,[[7,8],[9,10],[11,12]]),[[58,64],[139,154]]);
 assert.deepEqual(calc('outer',[[2,-1]],[[3,4,0]]).result,[[6,8,0],[-3,-4,0]]);
 assert.equal(JSON.stringify(a),copy);
 assert.deepEqual(calc('normalize',[[2,6],[0,0]]).result,[[.25,.75],[0,0]]);
});
test('cooccurrence removes only self-flow pairs and counts ordered distinct flows',()=>{
 const r=calc('cooccurrence',[[1,0,0],[0,1,0],[0,0,1]]);
 assert.deepEqual(r.stages[1].value,[[1,1,1],[1,1,1],[1,1,1]]);
 assert.deepEqual(r.stages[3].value,[[0,1,1],[1,0,1],[1,1,0]]);
 near(r.sum,1);near(r.result[0][1],1/6);
 assert.deepEqual(calc('cooccurrence',[[1,0],[1,0]]).result,[[1,0],[0,0]]);
 // Independent enumeration of all ordered distinct flow pairs.
 const flows=[[.2,.8],[.6,.4],[1,0]],actual=calc('cooccurrence',flows).result,expected=[[0,0],[0,0]];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j)for(let k=0;k<2;k++)for(let l=0;l<2;l++)expected[k][l]+=flows[i][k]*flows[j][l]/6;
 actual.forEach((row,i)=>row.forEach((v,j)=>near(v,expected[i][j])));
});
test('square-root projection is elementwise then weighted, and is not a probability vector',()=>{
 const r=calc('projection',[[.2,.8],[.6,.4]],[[.75,.25]]);
 // Independently evaluated with Python Decimal at 40-digit precision.
 near(r.result[0][0],.5290593639353288);near(r.result[0][1],.8289342762583559);
 assert(r.sum>1);assert(r.interpretation.includes('不能称为归一化概率'));
 assert.deepEqual(calc('projection',[[1,0],[0,1]],[[0,1]]).result,[[0,1]]);
});
test('matrix dimension errors, invalid JSON-shaped data, invalid probabilities and overflow reject',()=>{
 for(const [op,a,b] of [
  ['multiply',[[1,2]],[[1,2]]],['transpose',[]],['transpose',[[1],[2,3]]],['transpose',[[null]]],['transpose',[[Infinity]]],['transpose',Array(17).fill([1])],
  ['outer',[[1],[2]],[[1]]],['normalize',[[-1,2]]],['cooccurrence',[[1,0]]],['cooccurrence',[[1,1],[0,1]]],
  ['projection',[[.2,.8]],[[1,0]]],['projection',[[.2,.8]],[[.5]]],['multiply',[[1e308]],[[2]]],['bogus',[[1]]]
 ]) assert.throws(()=>calc(op,a,b),`${op} ${JSON.stringify(a)}`);
});
test('parameter models include zero coefficient, sign, boundaries and reject arbitrary expressions',()=>{
 assert.equal(parameterValue('linear',3,2,-1),5);assert.equal(parameterValue('quadratic',-3,2,1),19);assert.equal(parameterValue('linear',100,0,7),7);
 for(const args of [['eval',1],['linear',''],['linear',Infinity],['quadratic',1e308]])assert.throws(()=>parameterValue(...args));
});
test('comparison holds count and all but the last input constant',()=>{
 const r=compareStatistics([10,20,20,30,70],700);
 assert.equal(r.baseline.mean,30);assert.equal(r.changed.mean,156);assert.equal(r.changed.median,20);assert.equal(r.meanShift,126);assert.equal(r.medianShift,0);
 assert.equal(compareStatistics([1,2,3],-10).changed.median,1);
 assert.throws(()=>compareStatistics([1],3));assert.throws(()=>compareStatistics([1,2],NaN));
});
