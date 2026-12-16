// The star, bulbs and light trails are anchored in the original 1682 × 935 artwork.
window.WinterStage = (c, art) => {
  'use strict';
  const {min,max,sin,cos,PI,abs}=Math, TAU=2*PI;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=x=>max(0,min(1,x));
  const bulbs=[[830,138],[859,177],[818,208],[885,210],[782,233],[862,242],[819,249],[777,273],[918,283],[869,284],[749,311],[839,311],[930,322],[796,327],[765,363],[949,367],[722,373],[821,375],[907,376],[862,407],[987,411],[782,415],[914,419],[689,443],[878,443],[963,447],[765,451],[839,452],[733,477],[687,484],[882,484],[791,485],[989,486],[649,503],[958,519],[869,527],[914,529],[680,554],[808,559],[966,560],[883,568],[1024,572],[844,575],[1066,576],[711,583],[921,586],[796,601],[956,605],[1002,605],[749,611],[626,617],[668,618],[865,619],[1039,626],[924,628],[779,638],[990,645],[591,646],[707,649],[1101,650],[890,651],[845,653],[657,661],[1055,662],[805,668]];
  let seed=2512;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const snow=Array.from({length:360},()=>[random(),random(),random()**3,random()*TAU]);
  function light(rgb,core){
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=96;
    const g=sheet.getContext('2d'),glow=g.createRadialGradient(48,48,0,48,48,48);
    glow.addColorStop(0,'#fffdf9');glow.addColorStop(core,'rgba('+rgb+',.86)');
    glow.addColorStop(.55,'rgba('+rgb+',.16)');glow.addColorStop(1,'rgba('+rgb+',0)');
    g.fillStyle=glow;g.fillRect(0,0,96,96);return sheet;
  }
  const flakes=light('204,230,255',.31),gold=light('255,182,68',.09),
    ruby=light('255,31,43',.22),ice=light('78,184,255',.1);
  function glow(sprite,x,y,r,a){
    if(a<.01||r<.2)return;
    c.globalAlpha=clamp(a);c.drawImage(sprite,x-r,y-r,2*r,2*r);
  }
  function star(x,y,r,a){
    glow(gold,x,y,r*1.6,a);
    c.globalAlpha=clamp(a);c.fillStyle='#fffcde';c.beginPath();
    for(let i=0;i<8;i++){
      const radius=i%2?r*.115:r;
      c.lineTo(x+radius*cos(i*PI/4),y+radius*sin(i*PI/4));
    }
    c.fill();
  }
  // Sample the three visible sections of the spiral, from the gifts to the star.
  const trail=[];
  for(const [x0,y0,x1,y1,x2,y2,x3,y3] of [
    [821,672,885,628,1186,599,1032,565],
    [632,572,450,485,1217,439,955,386],
    [728,371,515,312,1100,211,873,190]
  ]){
    for(let n=0;n<100;n++){
      const f=n/100,g=1-f;
      trail.push([x0*g**3+3*x1*f*g*g+3*x2*f*f*g+x3*f**3,
        y0*g**3+3*y1*f*g*g+3*y2*f*f*g+y3*f**3]);
    }
  }
  let view,width,height,plate;
  function fit(w,h){
    const s=min(w/850,h/935);
    width=w/s;height=h/s;
    view=new DOMMatrix([s,0,0,s,w/2-841*s,h/2-467.5*s]);
    // Keep tree, star and reflections at their natural proportions. Only the
    // distant landscape extends to fill the passenger display.
    plate=document.createElement('canvas');plate.width=w;plate.height=h;
    const g=plate.getContext('2d');g.setTransform(view);
    const edge=(width-1682)/2,top=(935-height)/2;
    if(top<0){
      const sky=g.createLinearGradient(0,top,0,935-top);
      sky.addColorStop(0,'#030916');sky.addColorStop(.48,'#07192f');sky.addColorStop(1,'#080c1a');
      g.fillStyle=sky;g.fillRect(-edge,top,width,height);
    }
    if(edge>0){
      g.drawImage(art,0,0,511,935,-edge,0,511+edge,935);
      g.drawImage(art,1171,0,511,935,1171,0,511+edge,935);
      g.drawImage(art,510,0,662,935,510,0,662,935);
    }else g.drawImage(art,0,0);
    if(top<0)for(const y of [0,935]){
      const dy=y?-1:1,fade=g.createLinearGradient(0,y-dy,0,y+dy*38);
      fade.addColorStop(0,y?'#0c1222':'#051023');fade.addColorStop(1,y?'#0c122200':'#05102300');
      g.fillStyle=fade;g.fillRect(-edge,y-38,width,76);
    }
    return view;
  }
  // Eight fans of tiny embers open like the red petals on the branches.
  function bloom(x,y,age,scale,color){
    if(age<0||age>2.65)return;
    const spread=scale*(1-Math.exp(-age*2.7)),fade=clamp(1.7-age*.65);
    glow(color,x,y,scale*1.35,fade*.18);
    for(let k=0;k<8;k++){
      const angle=k*PI/4+age*.07;
      for(let j=0;j<20;j++){
        const a=j*TAU/20,r=spread*(.59+.42*cos(a)),d=.13*spread*sin(a);
        const dx=r*cos(angle)-d*sin(angle),dy=r*sin(angle)+d*cos(angle);
        const size=2.2+2.6*(1+sin(k*37+j*21+age*7));
        glow(j%4?color:gold,x+dx,y+dy+age*age*15,size,fade);
      }
    }
  }
  function draw(t,b,elapsed,dancing){
    const playing=elapsed>=0, pulse=playing||dancing?.5+.5*cos(TAU*b):0;
    if(still)t=0;
    c.resetTransform();c.globalAlpha=1;c.drawImage(plate,0,0);
    c.setTransform(view);c.save();c.globalCompositeOperation='lighter';
    const cycle=still?0:elapsed%4;
    for(let i=0;i<bulbs.length;i++){
      const [x,y]=bulbs[i],phase=i*2.39;
      const glint=(.5+.5*sin(t*(1.2+(i%7)*.23)+phase))**9;
      const wave=playing?clamp(1-abs((cycle/3.2)-(680-y)/570)*6):0;
      const a=.1+.74*glint+.65*wave+.15*pulse;
      glow(i%6?gold:ruby,x,y,13+20*a,a);
      if(glint>.7||wave>.65)star(x,y,3+6*a,a*.86);
      if(y>565)glow(gold,x,1450-y,21,.23*a);
    }
    const crown=playing?clamp(1-abs(cycle-3.13)*1.6):0;
    glow(gold,841,91,92+44*crown,.24+.11*sin(t*1.8)+.22*pulse+.28*crown);
    if(playing&&!still){
      const index=Math.floor(cycle*100);
      for(let n=0;n<45;n++){
        const point=trail[index-n];if(!point)continue;
        const [x,y]=point,a=1-n/45;
        glow(gold,x,y,3+7*a,a*.83);
        if(n===0)star(x,y,23,1);
      }
      const offset=min(735,width*.34),r=min(146,width*.092);
      for(let k=0;k<4;k++){
        bloom(841-offset,258,elapsed-1.6-4*k,r,k%2?ice:ruby);
        bloom(841+offset,293,elapsed-2.25-4*k,r*.9,k%2?ruby:gold);
      }
    }
    if(!still)for(const [x,y,d,phase] of snow){
      const v=15+49*d;
      const px=841-width/2-24+(x*(width+48)+t*v*.16+10*sin(t*.71+phase))%(width+48);
      const py=467.5-height/2-16+(y*(height+32)+t*v)%(height+32);
      glow(flakes,px,py,1.3+4.8*d,.38+.32*d+.15*cos(t*1.3+phase));
    }
    c.restore();
  }
  const onTree=p=>p.y>31&&p.y<754&&abs(p.x-841)<max(74,p.y*.46);
  return {fit,draw,onTree,get width(){return width}};
};
