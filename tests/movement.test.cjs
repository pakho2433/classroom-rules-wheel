const {test}=require('node:test');
const assert=require('node:assert/strict');
const {positions,pose}=require('../dist/movement.js');

const displays=[
  [1364,936,110,765], [1920,1080,130,880], [1280,720,95,575], [1024,768,95,572],
  [390,844,145,640],[375,667,146,440],[820,380,65,247],[568,320,51,190],[320,568,144,332]
];
for(const habitat of ['tank','woods','grass']){
  test(habitat+' keeps visible animals within the stage, including the fourth arrival',()=>{
    for(const [w,h,top,base] of displays) for(const n of [0,1,2,3,4,5,6,7,8,9,10,12,19,24,35,45,60,80]) {
      const layout=positions(habitat,n,w,h,top,base);
      assert.equal(layout.length,n);
      for(const p of layout) {
        const message=[w,h,n,p.i].join('/');
        assert.ok(p.size>0,message);
        for(let s=0;s<44;s++){
          const a=pose(p,s*.57), x=p.x+a.dx, y=p.y+a.dy;
          assert.ok(x>=p.size/2 && x<=w-p.size/2,message+' horizontal');
          assert.ok(y-p.size/2>=top && y+p.size/2<=base,message+' vertical');
          assert.ok(a.dir===1 || a.dir===-1);
          assert.ok(a.frame>=-1 && a.frame<=3);
        }
      }
    }
  });
  test(habitat+' travels, turns, and uses each ground walking frame',()=>{
    const slots=positions(habitat,9,1364,936,110,765);
    for(const p of slots) {
      const motion=Array.from({length:1200},(_,i)=>pose(p,i*.05));
      assert.equal(new Set(motion.map(a=>a.dir)).size,2);
      assert.ok(Math.max(...motion.map(a=>a.dx))-Math.min(...motion.map(a=>a.dx))>10);
      if(habitat!=='tank') assert.equal(new Set(motion.map(a=>a.frame)).size,5);
    }
  });
}
