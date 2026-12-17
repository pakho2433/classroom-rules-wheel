// Paths stay inside the visible space between the scene selector and the controls.
// Slots within a row have separate territories. Smaller back rows leave room for new arrivals.
(function(root){
  'use strict';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const tau=2*Math.PI;
  const rightward=[true,true,false,true,true,false,true,true,false];

  function positions(scene,n,w,h,top,base) {
    const wet=scene==='tank', forest=scene==='woods';
    const space=Math.max(1,base-top);
    const portrait=w/h<.85;
    const lanes=wet ? Math.max(1,Math.round(Math.sqrt(n*space/w))) :
      n<=3 ? 1 : Math.max(1,Math.ceil(Math.sqrt(n*(portrait?.60:.325))-.18));
    const rows=Math.min(n,lanes);
    const perRow=Math.ceil(n/rows);
    const usedRows=Math.ceil(n/perRow);
    const bottom=Math.min(base,h*.78);
    const ground=Math.min(bottom,Math.max(top+space*.46, h*(forest?.55:.49)));
    const depth=Math.max(0,bottom-ground);
    const result=[];
    for(let i=0;i<n;i++) {
      const k=i%9, r=Math.floor(i/perRow), c=i%perRow, count=Math.min(n-r*perRow,perRow);
      const stride=w*(portrait?.94:.86)/perRow;
      let x=w/2+(c-(count-1)/2)*stride, y, size, travel, rise;
      let east=x<=w/2;
      if(wet && n<=3) {
        const first=n===1, low=i===1;
        const fraction=first?.49:low?(portrait?.735:.70):i===0?(portrait?.255:.355):.286;
        y=top+space*fraction;
        const factor=[1.09,.98,.91][i];
        size=Math.min(w*(portrait?.35:.152),space*(portrait?.36:.34))*factor;
        x=w*(first||low?.50:i===0?.282:.718);
        travel=w*(first?.338:low?(portrait?.233:.246):(portrait?.048:.135));
        rise=space*(low?.04:.048);
      } else if(wet) {
        const cell=space/usedRows;
        y=top+(r+.5)*cell;
        size=Math.min(stride*.69,cell*.724)*(1-.048*(k%3));
        travel=(stride-size)*.45;
        rise=Math.min(cell*.09,(cell-size)*.39);
        east=(i+r)%2===0;
      } else if(n<=3) {
        const sx=portrait?.296:.183;
        const factor=forest?[1,.795,1.01][i]:[.91,1.11,.98][i];
        size=Math.min(w*sx,space*.445)*factor;
        const dx=(portrait?.313:.272)*w;
        x=w*.5+(i-(n-1)*.5)*(n===2?dx*1.25:dx);
        travel=n===1?w*.31:n===2?w*.14:(portrait?w*.020:w*.053);
        const feet=Math.min(base-5,h*(portrait?.719:.707))-(i===1?0:space*.048);
        y=feet-size/2;
        rise=space*.032;
        if(portrait && n===3){
          const front=i===1;
          x=w*(front?.5:i===0?.265:.735);
          travel=w*(front?.235:.08);
          size=Math.min(size,space*.276);
          const low=Math.min(base-5,h*.744);
          const high=Math.max(Math.min(h*(forest?.545:.505),low-size*.48),low-size*1.075);
          y=(front?low:high)-size/2;
          rise=size*.045;
        }
      } else {
        const near=usedRows===1?1:r/(usedRows-1);
        const span=usedRows===1?space*.36:depth/(usedRows-1);
        const amplitude=(forest && (k===1||k===5))?.82:(!forest&&k===1?1.07:1);
        const cap=Math.min(stride*.73,space*.365,usedRows===1?space*.365:span*1.12);
        size=cap*amplitude*(.86+.14*near);
        const stagger=usedRows>1?(r%2?1:-1)*stride*.105:0;
        x+=stagger;
        y=(usedRows===1?bottom-space*.085:ground+near*depth)-size*.5;
        travel=Math.min(stride*.23,(stride-size)*.44);
        rise=Math.min(size*.063,span*.09);
      }
      size=Math.min(size,space*.68);
      x=clamp(x,size*.53,w-size*.53);
      y=clamp(y,top+size*.56,base-size*.53);
      travel=Math.max(0,Math.min(travel,x-size*.52,w-x-size*.52));
      rise=Math.max(0,Math.min(rise,y-top-size*.55,base-y-size*.53));
      const facesRight=wet?rightward[k]:!forest||(k!==1&&k!==8);
      result.push({x,y,size,travel,rise,wet,east,facesRight,i,k,
        hop:forest && (k===1||k===7), owl:forest&&k===7});
    }
    return result;
  }
  function pose(slot,t) {
    const {i,k,east,facesRight,size,travel,rise}=slot;
    const direction=east?1:-1;
    // Seconds, not animation frames, determine travel on slow devices.
    if(slot.wet){
      const phase=t/(5.15+(i*1.721%3.65)) + ((i%3)-1)*.16;
      const dx=direction*travel*Math.sin(phase);
      const dy=rise*Math.sin(phase*2.7+i*3.2);
      const facing=direction*Math.sign(Math.cos(phase)||1);
      const tilt=2.9*Math.sin(phase*2.7+i*3.2+.72);
      return {dx,dy,dir:facesRight?facing:-facing,tilt,frame:-1};
    }
    // Walk several steps, rest, then walk in the other direction.
    // Start the first excursion from the centre of each slot.
    const time=t-.86-(i*1.11%2.87);
    const distance=travel*2;
    const stepLength=size*(slot.hop?.57:.45);
    const cycles=Math.max(1,Math.ceil(distance/stepLength));
    const duration=cycles*(slot.hop?.59:.74+(k%3)*.09);
    const rest=1.72+(i*1.51%1.80);
    const block=duration+rest;
    const elapsed=time+duration*.5;
    const half=Math.floor(elapsed/block);
    const u=clamp((elapsed-half*block)/duration,0,1);
    const sign=direction*(half%2===0?1:-1);
    const step=(u*cycles)%1;
    const walking=time>=0 && u<1;
    const dx=time<0?0:sign*(2*u-1)*travel;
    const shift=travel?dx/travel:0;
    const bounce=slot.hop?Math.sin(Math.PI*step)*(slot.owl?.18:.125):.018*Math.abs(Math.sin(tau*step));
    const dy=Math.max(-rise,Math.min(rise,rise*shift*Math.sin(i*3.76+1)))-(walking?size*bounce:0);
    const facing=time<0?direction:sign;
    const dir=walking||facesRight?facing:-facing;
    return {dx,dy,dir,tilt:0,frame:walking?Math.floor(4*step):-1};
  }
  const lib={positions,pose};
  if(typeof module!=='undefined'&&module.exports) module.exports=lib;
  else root.QuietMovement=lib;
})(globalThis);
