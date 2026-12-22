import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAN, todayKey, dayPlan, monthGrid, nextTreatment, addDays, daysBetween } from '../plan.js';

test('Moscow day changes at Moscow midnight, independently of device timezone',()=>{
  assert.equal(todayKey(new Date('2026-12-06T20:59:59Z')), '2026-12-06');
  assert.equal(todayKey(new Date('2026-12-06T21:00:00Z')), '2026-12-07');
});
test('the first two weeks after restarting use four application dates', () => {
  const found = [];
  for (let key = PLAN.restart; key < PLAN.areaFrom; key = addDays(key, 1)) {
    if (dayPlan(key).treatment) found.push(key);
  }
  assert.equal(daysBetween(PLAN.restart, PLAN.areaFrom), 14);
  assert.deepEqual(found, ['2026-12-22', '2026-12-25', '2026-12-29', '2027-01-01']);
  assert.equal(dayPlan('2026-12-22').trial, false);
  assert.equal(dayPlan('2027-01-01').shortDose, 'Меньше горошины');
});
test('the gap has no applications and earlier calendar dates remain available', () => {
  assert.equal(dayPlan('2026-12-06').trial, true);
  assert.equal(dayPlan('2026-12-09').treatment, true);
  assert.equal(dayPlan('2026-12-13').treatment, true);
  for (let key = PLAN.pauseFrom; key < PLAN.restart; key = addDays(key, 1)) {
    assert.equal(dayPlan(key).active, true);
    assert.equal(dayPlan(key).treatment, false);
  }
  assert.equal(nextTreatment('2026-12-14'), PLAN.restart);
});
test('larger area week keeps two applications, before alternate nights begin', () => {
  assert.equal(dayPlan('2027-01-05').shortDose, 'Около 1 горошины');
  assert.equal(dayPlan('2027-01-05').treatment, true);
  assert.equal(dayPlan('2027-01-08').treatment, true);
  assert.equal(dayPlan('2027-01-10').treatment, false);
  assert.equal(dayPlan('2027-01-11').treatment, false);
  assert.equal(dayPlan('2027-01-12').treatment, true);
});
test('539 application evenings across three years including leap day; no consecutive nights',()=>{
  let total=0; const treatments=[];
  for(let key=PLAN.start;key<=PLAN.end;key=addDays(key,1)){
    total++;
    if(dayPlan(key).treatment)treatments.push(key);
  }
  assert.equal(total,1096);assert.equal(treatments.length,539);
  for(let i=1;i<treatments.length;i++)assert.ok(daysBetween(treatments[i-1],treatments[i])>=2);
  const alternating=treatments.filter(key=>key>=PLAN.alternateFrom);
  for(let i=1;i<alternating.length;i++)assert.equal(daysBetween(alternating[i-1],alternating[i]),2);
});
test('month and year boundaries do not restart alternation',()=>{
  assert.equal(dayPlan('2026-12-31').treatment,false);
  assert.equal(dayPlan('2027-01-01').treatment,true);
  assert.equal(dayPlan('2027-01-02').treatment,false);
  assert.equal(nextTreatment('2026-12-07'),'2026-12-09');
  assert.equal(nextTreatment('2029-12-06'),null);
  assert.equal(dayPlan('2026-12-05').active,false);
  assert.equal(dayPlan('2029-12-06').active,false);
  assert.equal(dayPlan('2027-12-06').active,true);
  assert.equal(dayPlan('2028-02-29').active,true);
  assert.equal(addDays('2028-02-28',1),'2028-02-29');
  assert.equal(addDays('2028-02-29',1),'2028-03-01');
  assert.notEqual(dayPlan('2028-02-29').treatment,dayPlan('2028-03-01').treatment);
});
test('calendar grids start Monday, include six-row months and the plan final days',()=>{
  const may=monthGrid(2027,4);
  assert.equal(may.length,42);assert.equal(may[0],'2027-04-26');
  assert.equal(monthGrid(2027,0)[0],'2026-12-28');
  assert.equal(monthGrid(2029,11).filter(k=>k.slice(0,7)==='2029-12'&&dayPlan(k).active).length,5);
  assert.equal(monthGrid(2028,1).filter(k=>k.slice(0,7)==='2028-02').length,29);
});
