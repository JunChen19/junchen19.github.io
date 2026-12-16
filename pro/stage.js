(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const el=$('stage'), cv=$('scene'), c=cv.getContext('2d',{alpha:false});
  const W=1586,H=992, {max,min,sin,cos,abs,PI}=Math, TAU=2*PI;
  const music=window.PartyMusic;
  const names=['吸追','爱泄','懒春','意图约','揩油','包爽'];
  const order=[4,5,0,1,2,3], lineup=[0,4,1,2,5,3];
  const art={}, sprites=[], active=new Set(), amp=names.map(()=>0), flair=names.map(()=>-10);
  const clamp=x=>min(1,max(0,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const now=()=>performance.now()/1000;
  let rig, muted=false, turbo=false, partyAt=null, hover=-1, ascended=-20;
  let action='', actionAt=-10, noteId, hintId, touch, previous=0, lastBeep, loop, chargeUntil=0;
  let view, backing, footerTop, disco=0, clock=0, firstPlay=true;
  let pizza=false, platter=0, ballHint=false;
  const wantsWinter=()=>new URL(location.href).searchParams.get('scene')==='harmony';
  let winter=false, tree, showAt=null;
  const invitation=()=>winter?'轻点圣诞树，听铃儿响叮当':'点一下，看谁先绷不住';
  const canvasLabel='点击人物切换舞蹈。前排从左到右为'+names.slice(0,4).join('、')+'。后排为'+names.slice(4).join('、')+'。';
  cv.setAttribute('aria-label',canvasLabel);
  $('season').disabled=true;
  if(wantsWinter())el.classList.add('winter');
  const stars=Array.from({length:64},(_,i)=>[i*607%W, (i*433)%H, 2+i%4, (i*3.2)%TAU]);
  function image(key){
    return new Promise((ok,fail)=>{
      const pic=new Image();
      pic.onload=()=>{art[key]=pic;ok()}; pic.onerror=fail;
      pic.src=$('preload-'+key)?.href||'assets/'+key+'.webp';
    });
  }
  function resize(){
    const cssW=el.clientWidth,cssH=el.clientHeight;
    const dpr=min(window.devicePixelRatio||1,2304/cssW,1610/cssH);
    cv.width=Math.round(cssW*dpr);cv.height=Math.round(cssH*dpr);
    const w=cv.width,h=cv.height;
    // Fit the heads and the tabletop at the same scale on both axes. The
    // available viewport can be wider than the panel when the dock is visible.
    const s=min(w/W,h/885),top=h-H*s;
    view=winter?tree.fit(w,h):new DOMMatrix([s,0,0,s,(w-s*W)/2,top*(top<0?.12:.475)]);
    footerTop=(document.querySelector('footer').getBoundingClientRect().top*h/cssH-view.f)/view.d;
    backing=null;
    if(rig) render(now());
  }
  function frameBackdrop(){
    const club=disco>.5;
    if(!backing||backing.club!==club){
      const b=document.createElement('canvas'), s=b.getContext('2d');
      b.width=cv.width;b.height=cv.height;
      const k=1.12*max(b.width/W,b.height/H);
      s.filter='blur('+Math.ceil(b.height/78)+'px) brightness(0.57)';
      s.drawImage(club?art.club:art.lounge,(b.width-W*k)/2,(b.height-H*k)/2,W*k,H*k);
      b.club=club;backing=b;
    }
    c.resetTransform();c.drawImage(backing,0,0,cv.width,cv.height);
  }
  function softenEdges(){
    // Fade the photo into the wider room, clear of the two outer faces.
    const width=min(145,view.e/view.a);
    if(width<1)return;
    c.save();
    for(const dir of [1,-1]){
      c.setTransform(view);
      if(dir<0){c.translate(W,0);c.scale(-1,1)}
      const g=c.createLinearGradient(-width,0,width,0);
      const color='#100905';
      g.addColorStop(0,color+'00');g.addColorStop(.5,color+'ff');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(-width,0,width*2,H);
    }
    c.restore();
  }
  function inform(msg,seconds=1.8){
    $('note').textContent=msg;$('note').classList.add('show');
    clearTimeout(noteId);noteId=setTimeout(()=>$('note').classList.remove('show'),seconds*1000);
  }
  function hint(text,timeout=4300){
    clearTimeout(hintId);
    $('hint').querySelector('span').textContent=text;
    $('hint').classList.remove('faded');el.classList.remove('quiet');
    hintId=setTimeout(()=>{$('hint').classList.add('faded');el.classList.add('quiet')},timeout);
  }
  function updateTransport(){
    if(!active.size) turbo=false;
    const party=active.size===6;
    music.set({count:active.size||(showAt!==null?1:0),club:party,turbo,muted,winter});
    $('all').setAttribute('aria-pressed',String(party));
    $('all').querySelector('span').textContent=party?(winter?'收起舞团':'回到合照'):'全员开跳';
    el.classList.toggle('club',party);
    for(let i=0;i<6;i++) $('p'+i).setAttribute('aria-pressed',String(active.has(i)));
    if(!party) partyAt=null;
    else if(partyAt===null) {partyAt=now();music.fx('launch')}
  }
  function reset(){
    active.clear();amp.fill(0);ascended=-20;disco=0;chargeUntil=0;
    pizza=false;platter=0;ballHint=false;flair.fill(-10);
    action='';el.classList.remove('busy');$('count').textContent='';
    $('note').classList.remove('show');updateTransport();
    hint(invitation());
  }
  function lights(start){
    showAt=start?now():null;
    $('show').setAttribute('aria-pressed',String(start));
    updateTransport();
    if(start)hint('再点圣诞树，停止灯光秀',2600);
  }
  async function switchScene(next){
    if(action||$('season').disabled)return;
    if(next&&!tree){
      $('season').disabled=true;
      try{
        await image('harmony');
        tree=window.WinterStage(c,art.harmony);
      }catch{
        el.classList.remove('winter');
        if(!view)resize();
        inform('圣诞树加载失败，请再点一次');
        return;
      }finally{$('season').disabled=false}
    }
    release();hover=-1;winter=next;showAt=null;
    el.classList.toggle('winter',winter);el.classList.remove('clean');
    pressed('season',winter,'切换到鸿蒙圣诞树','回到合照');
    $('show').setAttribute('aria-pressed','false');
    cv.setAttribute('aria-label',winter?'鸿蒙圣诞树，轻点树身播放灯光秀，点全员开跳可召唤舞团。':canvasLabel);
    const url=new URL(location.href);
    if(winter)url.searchParams.set('scene','harmony');else url.searchParams.delete('scene');
    if(location.protocol!=='file:'&&url.href!==location.href)history.replaceState(null,'',url);
    reset();resize();
  }
  function toggle(i){
    if(!rig||action)return;
    music.unlock();
    if(partyAt!==null){
      flair[i]=music.beat();music.fx('tap');inform(names[i]+'，来个绝活！',1);
      return;
    }
    if(active.has(i)) active.delete(i); else active.add(i);
    updateTransport();music.fx('tap');
    if(winter)hint(active.size?'点人加戏，长按背景加速':invitation());
    else if(active.size===6) hint('再点一下，让他单独来一段');
    else if(!active.size) hint(invitation());
    else if(active.size===5) hint('还差'+names.find((_,n)=>!active.has(n))+'，全员上桌');
    else if(firstPlay){hint('再点一下停舞，点齐六人上桌');firstPlay=false}
    else hint('已上场  '+active.size+' / 6　·　点齐解锁团舞',2200);
  }
  function all(){
    if(!rig||action)return;
    music.unlock();
    if(partyAt!==null){reset();music.fx('snap');if(!winter)flash();return}
    names.forEach((_,i)=>active.add(i));updateTransport();
    hint(winter?'点人加戏，长按背景加速':'点人放大招，长按背景换电');
  }
  function special(i){
    if(action)return;
    music.unlock();
    if(i===1){
      ascended=now();active.add(1);updateTransport();music.fx('charge');
      if(partyAt!==null) flair[1]=music.beat();
      inform(names[i]+'已离开地球',1.8);
    }else{
      if(active.size<6)all();
      turbo=!turbo;chargeUntil=now()+1.8;updateTransport();music.fx('charge');
      inform(turbo?'换电完成　·　全员双倍速':'电量充足　·　恢复正常速度');
    }
  }
  function spin(){
    if(action||!art.pizza)return;
    music.unlock();pizza=!pizza;ballHint=true;
    music.fx(pizza?'charge':'tap');
    hint(pizza?'披萨上桌，脚底打碟':'点人放大招，长按背景换电',2300);
  }
  function flash(){
    const f=$('flash');f.style.transition='none';f.style.opacity='.94';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      f.style.transition='opacity .52s ease-out';f.style.opacity='0';
    }));
  }
  function event(type){
    if(!rig||action)return;
    music.unlock();action=type;actionAt=now();lastBeep=0;
    el.classList.add('busy');$('note').classList.remove('show');
    if(type==='bill'){
      music.set({count:0,club:false,muted,turbo:false});
      music.fx('bill');inform('「打扰一下，哪位买单？」',1.55);
    }
  }
  function sequence(t){
    const elapsed=t-actionAt;
    if(action==='photo'){
      const digit=3-Math.floor(elapsed/.84);
      if(digit<=0){reset();flash();music.fx('snap');return}
      if(lastBeep!==digit){
        lastBeep=digit;music.fx('beep');
        $('count').textContent=digit;
        $('count').animate?.([{opacity:.1,transform:'scale(1.3)'},{opacity:1,transform:'scale(1)',offset:.21},{opacity:.2,transform:'scale(.94)'}],{duration:840});
      }
    } else if(action==='bill'){
      if(elapsed>3.9){reset();flash()}
      else if(elapsed>2.28&&!lastBeep){lastBeep=1;inform('六人同行，无人买单。',1.54)}
    }
  }
  function paintSpark(x,y,r,alpha,color='#ffdfa0'){
    if(alpha<=0||r<=0)return;
    c.save();c.translate(x,y);c.globalAlpha*=alpha;c.fillStyle=color;c.beginPath();
    for(let i=0;i<4;i++){c.moveTo(0,0);c.lineTo(-.2*r,.2*r);c.lineTo(0,r);c.lineTo(.2*r,.2*r);c.rotate(PI*.5)}
    c.fill();c.restore();
  }
  function shine(x,y,r,color,strength){
    if(strength<=0)return;
    c.save();c.translate(x,y);c.globalAlpha*=strength;
    const grd=c.createRadialGradient(0,0,0,0,0,r);
    grd.addColorStop(0,color);grd.addColorStop(1,color+'00');
    c.fillStyle=grd;c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  function badge(x,y,i,opacity,b,playing=true){
    if(el.classList.contains('clean')||action||opacity<=0)return;
    c.save();c.translate(x,y);
    c.globalAlpha*=opacity;
    const font=26;
    c.font='600 '+font+'px "PingFang SC",system-ui,sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    const w=names[i].length*font+40+(playing?28:0);
    c.fillStyle='#140d0bce';c.strokeStyle='#ffefc872';c.lineWidth=1.25;
    c.beginPath();c.moveTo(-w/2+24,-24);c.arc(w/2-24,0,24,-PI/2,PI/2);c.arc(-w/2+24,0,24,PI/2,PI*1.5);c.closePath();c.fill();c.stroke();
    if(playing){
      c.fillStyle=disco>.5?'#ff9bdf':'#ffce7e';
      for(let j=0;j<3;j++){
        const h=7+14*abs(sin(b*PI*1.5+j));
        c.fillRect(-w/2+19+j*7,-h/2,4,h);
      }
    }
    c.fillStyle='#fff4df';c.fillText(names[i],playing?14:0,1);c.restore();
  }
  function duo(i){
    return i===0&&active.has(4)||i===3&&active.has(5)||i===1&&active.has(2);
  }
  const scatter=(i,t)=>action==='bill'?smooth((t-actionAt-.65-(i*5%6)*.108)/.89):0;
  function ascension(t){
    const u=t-ascended;
    return smooth(u/.47)*(1-smooth((u-1.6)/.7));
  }
  function portrait(t,b,flight){
    const any=active.size||action||amp.some(x=>x>.003);
    if(!any){
      const zoom=1+.003*(1+sin(t*.72));
      c.drawImage(art.crew,W*(1-zoom)/2,H*(1-zoom)*.38,W*zoom,H*zoom);
    } else {
      c.drawImage(art.lounge,0,0,W,H);
      for(const i of order){
        const lift=i===1?ascension(t):0;
        if(lift){
          shine(670,287,388,'#ffcc64',lift);
          for(let j=0;j<16;j++)paintSpark(655+cos(j)*165,510-((t*160+j*29)%500),8,lift);
        }
        rig.draw(c,i,b,t,amp,lift,scatter(i,t),flight);
      }
      rig.desk(c);
      if(!flight&&(action!=='bill'||t-actionAt<.65))rig.phone(c,amp[2],b);
      const blend=action?1:clamp(Math.max(...amp)*2);
      if(blend<1){c.globalAlpha=1-blend;c.drawImage(art.crew,0,0,W,H);c.globalAlpha=1}
    }
    if(!flight){
      c.save(); c.globalCompositeOperation='screen';
      shine(186,102,156,'#ff9e26',.09+.045*sin(t*1.5));
      shine(704,14,137,'#ffc554',.086+.054*cos(t*1.8));
      shine(1426,24,227,'#ef8d36',.08+.053*cos(t*1.1));
      for(let j=0;j<15;j++){
        const x=stars[j][0],y=(t*-6+stars[j][1]+500000)%410;
        if(x<245||x>1490||x>628&&x<821&&y<260)shine(x,y,stars[j][2], '#ffdda3',.21+.18*sin(t+j));
      }
      if(active.size){
        const pulse=.5+.5*cos(TAU*b);
        shine(0,394,583,'#ff275c',.015*active.size+.065*pulse);
        shine(1520,260,478,'#9b69ff',.021*active.size+.053*pulse);
      }
      c.restore();
    }
    if(!flight&&!action){
      for(const i of order){
        if(!active.has(i)&&hover!==i)continue;
        const [x,y]=rig.labels[i];
        const mp=any?fromLocal(rig.kit[i].transform,x,y):{x,y};
        badge(mp.x,mp.y,i,active.has(i)?clamp(amp[i]*2):.93,b,active.has(i));
      }
    }
  }
  function fromLocal(matrix,x,y){
    return new DOMPoint(x,y).matrixTransform(view.inverse().multiply(matrix));
  }
  function dancer(i){
    const sheet=document.createElement('canvas');
    const scale=1.6;
    sheet.width=320*scale;sheet.height=474*scale;
    const g=sheet.getContext('2d');
    return {i,x:0,y:0,s:1,
      update(beat,energy){
        g.resetTransform();g.clearRect(0,0,sheet.width,sheet.height);
        g.setTransform(scale,0,0,scale,160*scale,454*scale);
        window.drawMini(g,i,beat,rig.head,energy);
      },
      paint(burst){
        c.save();c.translate(this.x,this.y);c.scale(this.s,this.s);
        c.save();c.scale(1,.17);shine(0,10,113,'#080311',.98);c.restore();
        c.save();c.scale(1,-.46);c.globalAlpha*=.2;
        c.drawImage(sheet,-160,-454,320,474);c.restore();
        if(burst)shine(0,-153,206,'#ffb754',burst*.72);
        c.drawImage(sheet,-160,-454,320,474);
        c.restore();
      }};
  }
  function club(t,b,arrival){
    const pulse=.5+.5*cos(TAU*b);
    const wing=max(0,view.e/view.a);
    if(wing>0){
      // Extend the booths and stage, preserving the circular mirror ball.
      c.drawImage(art.club,0,0,538,H,-wing,0,538+wing,H);
      c.drawImage(art.club,W-538,0,538,H,W-538,0,538+wing,H);
      c.drawImage(art.club,537,0,W-1074,H,537,0,W-1074,H);
    }else c.drawImage(art.club,0,0,W,H);
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<4;i++){
      const side=i<2?1:-1,pos=i%2;
      const x=(side===1?(pos?460:318):(pos?1120:1297))-side*wing*(pos?.15:.43);
      const color=pos?'#077cff':'#ff17aa';
      const target=x+side*(330+306*sin(b*.72+pos*4));
      const ray=c.createLinearGradient(x,40,target,673);
      ray.addColorStop(0,color+'59');ray.addColorStop(.8,color+'11');ray.addColorStop(1,color+'00');
      c.fillStyle=ray;c.beginPath();c.moveTo(x-3,35);c.lineTo(target-153,715);
      c.lineTo(target+153,715);c.lineTo(x+3,35);c.fill();
    }
    shine(802,174,327,'#fa29c8',.08+pulse*.11);
    for(const [x,y,size,phase] of stars){
      const py=(y+t*46)%H,px=x*(1+2*wing/W)-wing+sin(t*1.6+phase)*25;
      paintSpark(px,py,size*1.6,.46+.45*sin(phase+b*1.5),x%2?'#ffe9a8':'#d7eaff');
    }
    for(let k=0;k<8;k++){
      const angle=k*2.39+b*.24, radius=40+k*13;
      paintSpark(792+radius*cos(angle),171+radius*sin(angle),14+8*sin(k+b),.56+.42*cos(k*8+b),'#fff4fc');
    }
    c.restore();
    if(platter>.002){
      c.save();c.globalAlpha*=platter;
      c.translate(793,172);c.scale(platter,platter);
      for(let j=0;j<52;j++){
        c.rotate(TAU/52);
        const height=20+42*abs(sin(b*PI+j*.74)*sin(b*PI*.5+j*.35));
        c.fillStyle=j%3===0?'#ff8b16':'#ffce65';
        c.fillRect(-6,128,12,height);c.fillStyle='#ffedb0';c.fillRect(-6,128,3,height);
      }
      c.rotate(b*.54);c.drawImage(art.pizza,-151,-151,302,302);
      c.fillStyle='#190c14';c.beginPath();c.arc(0,0,27,0,TAU);c.fill();
      c.fillStyle='#ffbf5b';c.beginPath();c.arc(0,0,6,0,TAU);c.fill();
      c.restore();
    }
    // Alternate lead and chorus, with a brief bounce when the crew lands.
    const base=min(777,max(688,footerTop-105));
    const step=clamp(arrival), arc=sin(step*PI);
    const shuffle=sin(PI*b*.5);
    const left=32-wing,space=(W-2*left)/6;
    const scale=min(1.14,space/223);
    for(let n=0;n<6;n++){
      const i=lineup[n],d=sprites[i],past=b-flair[i];
      const burst=clamp(1-past/3),away=scatter(i,t);
      const swap=sin(PI*clamp((b%32-20)/4))*cos(n*PI);
      const lift=i===1?ascension(t)*125:0;
      d.x=left+space*(n+.5)+shuffle*8+(n<3?-1:1)*away*W*.92;
      d.labelY=base+58;
      d.y=base-12+cos(n*PI)*17+swap*22-arc*(122+32*(n%2))-lift;
      d.s=scale*(.48+.52*step+.13*arc)*(1+.09*burst);
      if(platter>.002){
        c.save();c.translate(d.x,d.y-4);c.scale(platter,platter*.31);
        shine(0,0,133,'#ffb62f',.73);c.rotate(b*.82*(n%2?1:-1));
        c.drawImage(art.pizza,-116,-116,232,232);c.restore();
        d.y-=11*platter;
      }
      d.update(b,1+.4*burst);
      d.paint(burst);
      if(step===1)badge(d.x,d.labelY,i,1,b,false);
    }
    if(t<chargeUntil&&turbo){
      const level=clamp((1.8-chargeUntil+t)*.87);
      c.save();c.globalAlpha*=clamp((chargeUntil-t)*3);
      c.fillStyle='#0a081ad9';c.fillRect(657,124,272,96);
      c.strokeStyle='#e3f7ff';c.lineWidth=5;c.strokeRect(657,124,272,96);
      c.fillStyle='#e3f7ff';c.fillRect(930,154,10,37);
      c.fillStyle='#39f6b8';
      for(let n=0;n<10*level;n++)c.fillRect(667+n*25.6,134,21,76);
      c.fillStyle='#ffffff';c.font='bold 34px system-ui';c.textAlign='center';
      c.shadowColor='#08041f';c.shadowBlur=6;c.fillText(Math.floor(level*97+3)+'%',793,184);c.restore();
    }
  }
  function winterScene(t,b){
    if(showAt!==null&&t-showAt>=16)lights(false);
    tree.draw(t,b,showAt===null?-1:t-showAt,active.size>0);
    if(!active.size)return;
    // Three dancers on each side of the tree. Leave the star and lights clear.
    const gap=min(580,max(0,(tree.width-910)*.62));
    const space=min(258,(tree.width-36-gap)/6);
    const base=min(770,footerTop-91),s=min(1.09,space/225);
    const step=partyAt===null?1:smooth((t-partyAt)/.68);
    for(let n=0;n<6;n++){
      const i=lineup[n],d=sprites[i];
      if(!active.has(i))continue;
      const burst=clamp(1-(b-flair[i])/3);
      d.x=841+(n-2.5)*space+(n<3?-1:1)*gap*.5;
      d.y=base+12*cos(n*PI)-sin(PI*step)*96-(i===1?ascension(t)*125:0);
      d.s=s*(.38+.62*step)*(1+.09*burst);
      d.labelY=base+52;
      d.update(b,1+.4*burst);d.paint(burst);
      if(step===1)badge(d.x,d.labelY,i,1,b,false);
    }
  }
  function render(t){
    if(!rig||!view)return;
    const dt=min(.12,t-previous);previous=t;
    sequence(t);
    const b=music.beat();
    if(winter){winterScene(t,b);return}
    for(let i=0;i<6;i++){
      const target=active.has(i)?1:duo(i)?.34:0;
      amp[i]+=(target-amp[i])*(1-Math.exp(-dt*13));
      if(abs(amp[i]-target)<.002)amp[i]=target;
    }
    const age=partyAt===null?0:t-partyAt;
    if(age>5&&!ballHint&&!action&&art.pizza){
      hint('试试点头顶的镜球',3600);ballHint=true;
    }
    platter+=((pizza?1:0)-platter)*(1-Math.exp(-dt*11));
    const flight=smooth((age-.36)/.49);
    disco=smooth((age-.58)/.28);
    if((view.e>0&&disco<1)||view.f>0)frameBackdrop();
    c.setTransform(view);c.globalAlpha=1;
    c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
    if(disco<1)portrait(t,b,flight);
    c.restore();
    if(disco<1)softenEdges();
    if(disco>0){
      c.save();c.globalAlpha=disco;
      c.beginPath();c.rect(-view.e/view.a,0,cv.width/view.a,H);c.clip();
      club(t,b,smooth((age-.66)/.57));c.restore();
    }
    if(flight>0&&age<1)shine(798,497,991,'#ffebb0',.69*sin(PI*flight));
  }
  function tick(stamp){
    if(document.hidden)return;
    if(stamp-clock>=(active.size||action||amp.some(x=>x)?15:winter?30:65)){
      render(stamp/1000);clock=stamp;
    }
    loop=requestAnimationFrame(tick);
  }
  function localPoint(e){
    return new DOMPoint(e.clientX*cv.width/cv.clientWidth,e.clientY*cv.height/cv.clientHeight).matrixTransform(view.inverse());
  }
  function hitTest(e){
    const p=localPoint(e);
    if(winter){
      for(const d of sprites)if(active.has(d.i)&&abs(p.x-d.x)<113*d.s&&p.y>d.y-391*d.s&&p.y<d.labelY+31)return d.i;
      return tree.onTree(p)?8:-1;
    }
    if(disco>.5){
      if(Math.hypot(p.x-793,p.y-172)<159)return 7;
      for(const d of sprites)if(abs(p.x-d.x)<120*d.s&&p.y>d.y-391*d.s&&p.y<d.labelY+31)return d.i;
      return -1;
    }
    const anim=active.size||amp.some(x=>x);
    const project=(i,x,y)=>anim&&rig.kit[i]?fromLocal(rig.kit[i].transform,x,y):{x,y};
    if(rig.kit[2]?.phone&&anim){
      const center=fromLocal(rig.kit[2].phone,1011,866);
      if(abs(p.x-center.x)<72&&abs(p.y-center.y)<70)return 6;
    }else if(p.x>936&&p.x<1086&&p.y>791&&p.y<945)return 6;
    let dist=1,selected=-1;
    rig.centers.forEach(([x,y],i)=>{
      const center=project(i,x,y);
      const d=((p.x-center.x)/[182,125,142,177,142,144][i])**2+
              ((p.y-center.y)/[172,154,149,191,156,147][i])**2;
      if(d<dist){dist=d;selected=i}
    });
    if(selected>=0)return selected;
    if(p.y<210||p.y>925||p.x<0||p.x>W)return -1;
    if(p.y<345&&p.x>273&&p.x<765)return 4;
    if(p.y<345&&p.x>785&&p.x<1190)return 5;
    if(p.y<425)return -1;
    if(p.y<539&&p.x>414&&p.x<604)return 4;
    if(p.y<546&&p.x>1033&&p.x<1204)return 5;
    return p.x<390?0:p.x<802?1:p.x<1293?2:3;
  }
  function release(){
    if(touch)clearTimeout(touch.timer);
    touch=null;
  }
  cv.addEventListener('pointerdown',e=>{
    if(action||!rig||!view||e.button!==0)return;
    e.preventDefault();music.unlock();
    cv.setPointerCapture?.(e.pointerId);release();
    const id=hitTest(e);
    touch={id,x:e.clientX,y:e.clientY,pointer:e.pointerId};
    if(id===1||id===-1||id===7)touch.timer=setTimeout(()=>{
      if(touch && !action){touch.long=true;special(id)}
    },680);
  });
  cv.addEventListener('pointermove',e=>{
    if(!rig||!view||action)return;
    if(touch&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>26)release();
    if(e.pointerType==='mouse'){
      const id=hitTest(e);cv.style.cursor=id===-1?'default':'pointer';
      hover=id>=6?-1:id;
    }
  });
  cv.addEventListener('pointerup',e=>{
    if(!touch||touch.pointer!==e.pointerId)return;
    const {id,long}=touch;release();hover=-1;
    if(long)return;
    if(id===8)lights(showAt===null);
    else if(id===7)spin();
    else if(id===6)event('photo');
    else if(id>=0)toggle(id);
    else {el.classList.remove('clean');hint(active.size?'长按背景，给兄弟们换电':invitation())}
  });
  cv.addEventListener('pointercancel',release);
  cv.addEventListener('pointerleave',()=>{hover=-1});
  el.addEventListener('contextmenu',e=>e.preventDefault());
  $('logo').onclick=()=>el.classList.toggle('clean');
  $('photo').onclick=()=>event('photo');
  $('bill').onclick=()=>event('bill');
  $('all').onclick=all;
  $('season').onclick=()=>switchScene(!winter);
  $('show').onclick=()=>{music.unlock();lights(showAt===null)};
  function pressed(id,flag,off,on){
    const btn=$(id);btn.setAttribute('aria-pressed',String(flag));btn.title=flag?on:off;
    btn.setAttribute('aria-label',btn.title);
  }
  $('sound').onclick=()=>{
    muted=!muted;music.unlock();music.set({muted});
    if(!muted)music.fx('tap');
    pressed('sound',muted,'静音','打开声音');
  };
  const full=()=>document.fullscreenElement||document.webkitFullscreenElement;
  $('full').onclick=async()=>{
    try{
      if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else {
        const node=document.documentElement;
        await (node.requestFullscreen||node.webkitRequestFullscreen).call(node);
      }
    }catch{inform('请使用浏览器菜单中的全屏功能',2.4)}
  };
  function changed(){pressed('full',!!full(),'全屏','退出全屏');resize()}
  document.addEventListener('fullscreenchange',changed);
  document.addEventListener('webkitfullscreenchange',changed);
  names.forEach((name,i)=>{
    const button=document.createElement('button');button.textContent=name;button.id='p'+i;
    button.setAttribute('aria-pressed','false');button.onclick=()=>toggle(i);
    $('performers').appendChild(button);
  });
  window.addEventListener('keydown',e=>{
    if(!rig||e.repeat||action||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key>='1'&&e.key<='6')toggle(Number(e.key)-1);
    else if(e.key==='Escape'){el.classList.remove('clean');if(winter)lights(false);reset()}
    else if(e.code==='Space'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();all()}
  });
  window.addEventListener('resize',resize);
  window.visualViewport?.addEventListener('resize',resize);
  window.addEventListener('popstate',()=>{if(wantsWinter()!==winter)switchScene(wantsWinter())});
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(loop);release();
    if(document.hidden)music.pause();
    else {
      if(active.size||showAt!==null)music.unlock();
      resize();loop=requestAnimationFrame(tick);
    }
  });
  Promise.all(['crew','lounge','club','back','clean'].map(image)).then(()=>{
    image('pizza').catch(()=>{});
    rig=window.PortraitRig(art);names.forEach((_,i)=>sprites.push(dancer(i)));
    $('season').disabled=false;
    if(wantsWinter()&&!tree)switchScene(true);
    else {resize();hint(invitation(),6800)}
    loop=requestAnimationFrame(tick);
    if('serviceWorker' in navigator&&location.protocol!=='file:'){
      navigator.serviceWorker.register('./sw.js').catch(()=>{});
    }
  }).catch(()=>{
    $('note').style.pointerEvents='auto';
    inform('画面加载失败，轻点这里重试',120);
  });
  $('note').addEventListener('click',()=>{if(!rig)location.reload()});
})();
