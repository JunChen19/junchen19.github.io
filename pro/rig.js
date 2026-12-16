/* The stage and joint locations use the coordinates of the original 1586 × 992 portrait.
   All silhouettes are cached at load. Only the joint transforms change during a dance. */
(() => {
  'use strict';
  const W=1586, H=992, {sin,cos,PI,abs}=Math;
  const faces=[
    [147,294,332,305,202,580,260,.534,
     'M173 513 C178 492 187 472 195 455 C179 446 205 391 220 391 L224 393 Q223 358 244 338 L236 340 251 327 244 328 266 316 262 312 287 309 273 302 303 305 298 299 322 309 Q340 301 364 313 L356 305 379 317 377 312 405 326 Q445 337 459 381 L454 379 467 412 461 405 472 438 464 431 471 454 464 450 467 465 462 461 Q458 480 415 510 C407 541 374 570 356 557 Q316 585 259 585 Q228 594 198 580 C175 568 168 540 173 513Z'],
    [590,270,220,286,697,547,192,0,
     'M620 439 L615 414 604 422 609 401 598 412 605 392 595 397 608 379 596 385 610 360 594 367 616 348 606 344 627 337 609 331 636 327 621 317 646 321 636 310 666 314 647 302 676 312 668 292 683 306 678 281 692 299 690 278 700 301 711 274 714 296 723 282 720 300 736 284 729 308 749 292 742 311 769 300 746 323 778 314 761 327 787 327 764 335 Q786 349 791 376 L798 369 789 393 797 388 779 434 C801 411 808 479 779 484 L771 483 Q754 534 720 545 C710 550 683 550 672 542 Q645 528 630 486 C606 505 589 426 620 439Z'],
    [791,306,255,262,956,551,222,-.39,
     'M852 507 L833 480 821 465 813 441 806 452 810 429 802 434 804 405 798 402 805 377 800 369 811 362 804 356 822 352 Q824 335 851 325 L857 324 878 320 884 316 885 320 903 313 897 318 913 316 921 320 921 317 Q970 318 994 371 L1004 400 C1023 392 1041 454 1020 460 Q1015 516 975 542 Q947 569 912 557 L883 544 Q855 542 852 507Z'],
    [1150,177,359,364,1300,520,307,-.32,
     'M1204 396 L1183 370 1177 378 1176 358 1165 365 1174 338 1157 344 1171 322 1166 321 Q1179 257 1212 245 L1208 238 1231 244 1228 237 1243 238 1241 233 1257 235 1254 228 1266 231 1272 224 1277 226 1288 222 1295 219 1297 221 1315 216 1311 215 1323 216 1332 210 1330 216 1344 214 1342 218 Q1359 215 1372 218 L1368 220 Q1400 213 1434 237 L1427 232 1447 243 1444 245 Q1492 291 1491 320 L1503 324 1483 325 1494 345 1483 344 Q1496 399 1458 410 Q1441 466 1371 505 C1341 526 1299 537 1273 519 Q1230 500 1211 453 Q1200 427 1204 396Z'],
    [348,48,230,266,487,302,204,-.16,
     'M400 217 L379 196 372 176 367 183 366 158 356 167 364 145 355 149 363 131 359 132 377 104 368 107 392 90 379 90 402 80 394 77 408 79 403 73 420 75 418 69 436 72 429 66 445 70 444 64 453 74 467 69 482 67 478 72 494 67 490 71 508 73 506 76 Q552 94 565 148 L561 149 566 174 559 184 C575 181 575 232 557 234 Q553 280 514 298 Q473 315 441 287 Q413 267 400 217Z'],
    [869,24,209,268,986,279,186,-.085,
     'M897 182 Q875 148 884 121 L875 137 882 96 889 86 886 76 903 62 898 59 925 47 927 40 944 40 957 34 968 37 976 30 983 36 990 31 998 40 1015 39 1009 44 Q1050 56 1058 111 L1065 108 1061 132 1056 156 C1077 144 1069 205 1049 211 Q1031 263 1002 274 Q975 289 947 273 Q926 266 911 220 C894 217 882 175 897 182Z']
  ];
  // The underlap fills the shoulders when the adjoining dancer leans away.
  const fronts=[
    [0,478,443,423,
     'M0 481 C69 483 91 530 173 487 L181 487 218 469 320 548 291 592 Q297 603 333 620 L393 649 390 691 340 892 0 893Z',
     'M-220 474 Q-45 467 51 501 L175 517 294 599 Q388 616 467 702 L467 968 H-220Z','#100d0e'],
    [334,500,500,407,
     'M347 893 L371 789 Q390 725 397 650 Q398 625 419 604 L435 570 Q432 541 460 539 L622 536 639 526 650 506 742 509 754 557 763 574 819 605 Q795 628 815 711 L821 760 823 901 438 894Z',
     'M359 1100 L359 928 Q383 762 400 654 L547 548 751 582 Q874 608 889 735 L888 1101Z','#bb9476'],
    [775,478,556,461,
     'M833 903 Q830 822 817 751 L817 710 C805 640 805 619 825 605 Q860 578 919 561 L933 531 1013 486 1048 513 Q1080 514 1117 542 L1299 553 1315 595 Q1261 618 1268 667 L1287 690 1302 834 1308 930Z',
     'M829 980 Q815 813 808 645 Q804 612 847 602 L933 559 1047 529 1247 559 Q1353 544 1407 652 L1440 994Z','#100d0e'],
    [1258,386,328,606,
     'M1287 490 L1419 388 1459 404 Q1466 449 1476 477 Q1507 479 1523 501 Q1566 476 1586 477 V992 H1347 L1335 935 1314 869 1305 830 1316 748 1293 675 Q1269 668 1275 644 Q1280 626 1323 600 Q1296 546 1286 527 L1265 511Z',
     'M1302 502 L1465 474 Q1526 462 1725 461 V1040 H1382 L1344 930 1316 744Z','#0e0b0d']
  ];
  const arms=[
    [0,609,141,127,'M0 626 L104 616 Q130 614 127 631 Q125 641 112 640 L18 654 15 666 123 699 Q145 707 133 723 L124 725 21 699 Q23 731 0 725Z'],
    [623,582,162,326,'M691 890 Q645 806 682 759 L675 718 637 699 Q627 690 644 687 L657 686 660 662 674 658 687 663 663 606 Q657 587 673 591 L711 653 736 598 Q742 581 751 589 L748 612 736 681 Q741 725 731 740 L738 774 Q750 769 753 811 L782 902 Q721 901 691 890Z'],
    [778,789,300,157,'M785 902 Q792 819 903 841 Q909 817 930 821 Q944 786 972 805 Q985 804 993 816 L1058 812 Q1072 813 1070 835 L1063 931 Q1060 941 1041 936 C986 945 904 945 891 910 L785 902Z']
  ];
  function sprite(source,[x,y,w,h,outline,back,color],face) {
    // In the portrait, ink the head, neck and suit from one exposure and
    // one silhouette. Only the tabletop puppets need a separate jaw edge.
    const mask=new Path2D(outline);
    if(face){
      mask.addPath(new Path2D(face[8]));
      const left=Math.min(x,face[0]),top=Math.min(y,face[1]);
      w+=x-left;h+=y-top;
      x=left;y=top;
    }
    const cell=document.createElement('canvas'), g=cell.getContext('2d');
    const pad=back?240:0;
    cell.width=w+2*pad; cell.height=h+pad;
    g.translate(pad-x,-y);
    if(back){
      const gr=g.createLinearGradient(x,y,x+w,y+h);
      gr.addColorStop(0,color);gr.addColorStop(.64,color);gr.addColorStop(1,color==='#bb9476'?'#906d59':'#080709');
      g.fillStyle=gr;g.fill(new Path2D(back));
    }
    g.save();g.clip(mask);g.drawImage(source,0,0,W,H);g.restore();
    // Extend suit fabric into regions revealed when leaning and bobbing.
    if(color==='#bb9476'){
      g.save();g.clip(new Path2D(back));
      g.drawImage(source,343,883,475,109,343,883,475,109);
      g.save();g.translate(0,H*2);g.scale(1,-1);
      g.drawImage(source,343,H-113,475,113,343,H-113,475,113);g.restore();
      g.save();g.translate(1299,0);g.scale(-1,1);
      g.drawImage(source,398,662,94,226,398,624,94,478);
      g.restore();
      const shade=g.createLinearGradient(799,672,871,672);
      shade.addColorStop(0,'#2c0f01aa');shade.addColorStop(.24,'#340b0136');shade.addColorStop(.7,'#27160408');
      g.fillStyle=shade;g.fillRect(806,621,100,480);
      g.restore();
    }
    if(x===0&&back)g.drawImage(source,0,482,8,409,-142,482,143,410);
    if(back && x+w===W)g.drawImage(source,1575,481,10,511,1584,481,142,511);
    return c=>c.drawImage(cell,x-pad,y);
  }
  function pivot(c,x,y,angle,dx=0,dy=0,s=1){
    c.translate(x+dx,y+dy);c.rotate(angle);c.scale(s,s);c.translate(-x,-y);
  }
  function move(i,b,t,a,pair,boost){
    const cycle=PI*b, wave=sin(cycle), off=cos(cycle), hit=cos(2*cycle), sharp=Math.tanh(2.4*wave);
    let dx=0, dy=0, lean=0, nod=0, roll=0, pop=0;
    switch(i){
      case 0: // shoulder pops and a syncopated head roll
        dx=21*wave; dy=14*hit-9*abs(wave); lean=.068*sharp;nod=-.18*off;roll=.06*hit;pop=4*wave;
        break;
      case 1: // seated moonwalk, V sign as counterweight
        dx=57*sin(cycle*.5)+9*wave;dy=-19*abs(wave);lean=-.08*wave;nod=.17*wave;roll=.035*off;pop=7*hit;
        break;
      case 2: // scratch
        dx=14*off;dy=15*hit;lean=.087*sin(cycle*.5);nod=.12*sharp;roll=-.04*wave;pop=-5*hit;
        break;
      case 3: { // a late double take
        const lag=cycle-1.6;
        dx=27*sin(lag);dy=14*cos(lag*2);lean=.09*sin(lag);nod=.17*cos(lag)+.07*sin(2*lag);roll=.04*sin(lag*2);
        break;
      }
      case 4:
        dx=45*sin(cycle*.5);dy=-4+16*hit;lean=.09*wave;nod=.13*sharp;roll=.09*wave;pop=5*off;
        break;
      case 5:
        dx=25*sharp;dy=16*off;lean=-.085*sharp;nod=.17*wave;roll=-.052*wave;pop=5*wave;
        break;
    }
    if(i===1) dx+=pair[2]*20*sharp-22;
    if(i===3) nod-=pair[5]*.15*hit;
    if(i===0) dy+=pair[4]*10*hit;
    const breath=2.1*sin(t*1.7+i*2.7)*(1-a);
    return {dx:dx*a,dy:dy*a+breath-108*boost,lean:lean*a,nod:nod*a,roll:roll*a,pop:pop*a};
  }
  const backs=[
    [10,226,790,567,'M17 638 Q35 587 52 552 L91 456 167 397 311 284 Q317 248 348 248 L446 240 487 235 549 243 Q571 259 605 266 L707 293 Q727 298 722 330 L793 514 751 709 722 720 649 721 693 513 668 466 642 564 667 718 206 715 311 490 313 425 164 511 97 655Z'],
    [790,216,780,521,'M795 546 L820 327 Q822 312 863 295 L939 265 997 230 1043 227 1079 242 1235 243 Q1250 247 1256 275 L1424 385 1473 432 1560 658 1471 676 1385 482 1257 426 1266 522 1370 717 927 714 938 580 907 503 892 548 928 678 846 705Z']
  ];
  const chairs=[[216,682],[658,637],[1017,665],[1377,677],[515,419],[990,407]];
  const labels=[[218,670],[578,623],[1012,621],[1380,607],[525,348],[1034,327]];
  const centers=[[301,462],[697,421],[909,435],[1321,359],[460,182],[971,157]];
  const table=new Path2D('M0 889 Q241 889 432 896 L432 811 Q480 795 538 811 L537 897 1153 913 1151 844 Q1209 824 1270 844 L1267 915 1586 944 V992 H0Z');
  const cuff=new Path2D('M689 886 L777 882 L857 1082 H744Z');
  // Keep the same portrait through the first beat and the switch to minis.
  // Only borrow fabric hidden behind moving hands, glasses and the front row.
  function portraitRow(crew,underlay,occluders,row,offset){
    const sheet=document.createElement('canvas');
    sheet.width=W;sheet.height=H;
    const g=sheet.getContext('2d');
    g.drawImage(crew,0,0,W,H);
    g.globalCompositeOperation='destination-out';
    g.lineJoin='round';
    for(const shape of occluders){
      // Feather only the seam in the jackets, never the outer silhouette.
      // Nested strokes work in car browsers without canvas filter support.
      for(let edge=10;edge>0;edge--){
        g.globalAlpha=1/edge;
        g.lineWidth=(offset?18:6)+(edge-1)*6;
        g.stroke(shape);
      }
      g.fill(shape);
    }
    g.globalCompositeOperation='destination-over';
    g.drawImage(underlay,0,0,W,H);
    return row.map((data,i)=>sprite(sheet,data,faces[i+offset]));
  }
  function create(art) {
    const heads=faces.map(([x,y,w,h,,,,,p])=>sprite(art.crew,[x,y,w,h,p]));
    const props=[table,...arms.map(a=>new Path2D(a[4]))];
    const seated=fronts.flatMap((f,i)=>[new Path2D(f[4]),new Path2D(faces[i][8])]);
    const portraits=[
      ...portraitRow(art.crew,art.clean,props,fronts,0),
      ...portraitRow(art.crew,art.back,seated,backs,fronts.length)
    ];
    const hands=arms.map(data=>sprite(art.crew,data));
    const stillLife=sprite(art.lounge,[0,794,W,198,table]);
    const kit=[];
    function draw(c,i,b,t,amplitudes,boost,exit,flight) {
      const a=amplitudes[i], m=move(i,b,t,a,amplitudes,boost);
      const [, , , ,hx,hy]=faces[i], [cx,cy]=chairs[i];
      const side=i===0||i===1||i===4?-1:1;
      c.save();
      pivot(c,cx,cy,exit*side*.32,exit*side*W*.84,exit*90);
      if(flight>0) pivot(c,hx,hy,flight*side*.38,0,flight*280-143*sin(flight*PI),1-.99*flight);
      pivot(c,cx,cy,m.lean,m.dx,m.dy);
      // Carry the secondary nod through the upper chest. It shares the
      // shoulder transform, even during a boost, an exit or a duet.
      pivot(c,hx,hy+48,m.nod*.54,0,m.pop);
      // One shoulder travels slightly ahead of the other.
      c.translate(cx,cy);c.transform(1,m.roll,.2*m.roll,1,0,0);c.translate(-cx,-cy);
      const transform=c.getTransform();
      kit[i]={transform,dx:m.dx,dy:m.dy};
      portraits[i](c);
      const v=sin(b*PI), h=cos(b*PI*2);
      if(i<2) {
        c.save();
        if(i===1){
          pivot(c,721,861,.21*v*a,7*h*a,-7*(1+h)*a);
          // Follow the taper of the cuff as it rises above the table.
          c.save();c.clip(cuff);
          c.transform(1,0,.32,1,-284,0);
          c.translate(0,889);c.scale(1,-1);
          c.drawImage(art.crew,696,865,58,24,687,-200,94,200);c.restore();
        } else {
          pivot(c,0,651,-.22*v*a,-m.dx-14*a,23*h*a);
        }
        hands[i](c); c.restore();
      }
      if(i===2 && exit+flight>0) hands[2](c);
      c.restore();
    }
    function phone(c,a,b) {
      c.save();
      c.setTransform(kit[2].transform);
      pivot(c,902,883,-a*(.11+.17*sin(PI*b)),23*a*sin(PI*2*b),-a*(22+18*cos(PI*b)));
      kit[2].phone=c.getTransform();hands[2](c);
      c.restore();
    }
    const chinOffsets=[[3,-7],[0,-1],[-8,-1],[57,-1],[0,-1],[-6,-1]];
    function head(c,i,x,y,w,r){
      const [,,,,hx,hy,width,tilt]=faces[i];
      // The first portrait leans further than the others. Centre the
      // turn on the underside of his chin so it stays inside the collar.
      const [offsetX,offsetY]=chinOffsets[i];
      c.save();c.translate(x,y+3);
      c.rotate(r-(i===0 ? tilt : tilt*.92));
      c.scale(w/width,w/width);
      c.translate(-hx-offsetX,-hy-offsetY);
      heads[i](c);c.restore();
    }
    return {draw,head,phone,kit,centers,labels,desk:stillLife};
  }
  window.PortraitRig=create;
})();
