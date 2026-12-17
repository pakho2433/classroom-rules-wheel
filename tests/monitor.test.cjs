const {test} = require('node:test');
const assert = require('node:assert/strict');
const {QuietClock,loudness} = require('../dist/monitor.js');

test('a new animal at 60 seconds, with excess time carried forward',()=>{
  const clock = new QuietClock();
  assert.equal(clock.count,3);
  assert.equal(clock.seconds,60);
  clock.step(59999,false);
  assert.equal(clock.count,3);
  assert.equal(clock.seconds,1);
  assert.equal(clock.step(1,false),'join');
  assert.equal(clock.seconds,60);
  clock.step(59990,false);
  assert.equal(clock.step(25,false),'join');
  assert.equal(clock.count,5);
  assert.equal(clock.quiet,15);
});
test('an isolated noise freezes progress without taking away an animal',()=>{
  const clock = new QuietClock();
  clock.step(44400,false);
  clock.step(2999,true);
  assert.equal(clock.count,3);
  assert.equal(clock.quiet,44400);
  assert.equal(clock.step(15600,false),'join');
});
test('one loss per noisy spell and no negative totals',()=>{
  const clock = new QuietClock();
  clock.step(52000,false);
  assert.equal(clock.step(3000,true),'leave');
  assert.equal(clock.quiet,0);
  clock.step(300000,true);
  assert.equal(clock.count,2);
  clock.step(1999,false);
  clock.step(4000,true);
  assert.equal(clock.count,2);
  for(let i=0;i<6;i++) {clock.step(2000,false);clock.step(3000,true)}
  assert.equal(clock.count,0);
  assert.equal(clock.step(60000,false),'join');
  assert.equal(clock.count,1);
  clock.reset();
  assert.equal(clock.count,3);
  assert.equal(clock.quiet,0);
});
test('suspension clears incomplete penalties and preserves quiet progress',()=>{
  const clock = new QuietClock();
  clock.step(52000,false);
  clock.step(2400,true);
  clock.suspend();
  clock.step(600,true);
  assert.equal(clock.count,3);
  assert.equal(clock.quiet,52000);
  assert.equal(clock.step(2400,true),'leave');
});
test('teacher-selected grace interval is respected',()=>{
  const clock = new QuietClock();
  assert.equal(clock.step(3000,true,5000),undefined);
  assert.equal(clock.step(2000,true,5000),'leave');
});
test('microphone RMS ignores DC offset, saturates and increases with amplitude',()=>{
  assert.equal(loudness([0,0]),0);
  assert.equal(loudness([.25,.25]),0);
  assert.equal(loudness([-1,1]),100);
  assert.ok(loudness([.05,-.05])>loudness([.005,-.005]));
});
