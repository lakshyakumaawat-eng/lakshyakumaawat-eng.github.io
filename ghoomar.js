// Lakshya's three-view cutout. Pivot coordinates are in the original 1774 × 887 artwork.
window.makeGhoomar = function(button) {
  const stage=button.querySelector('canvas'), pen=stage.getContext('2d');
  const load=src=>{const img=new Image();img.src='work/'+src+'.webp';return img;};
  const sheet=load('turns'), bare=load('sawaari'), rider=button.querySelector('img');
  const ready=Promise.all([sheet.decode(),bare.decode(),rider.decode()]);
  const {sin,cos,PI,abs,min,max}=Math, circle=2*PI;
  const sat=v=>min(1,max(0,v)),ease=v=>sat(v)**2*(3-2*sat(v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const restore=()=>pen.restore();
  function at(x,y,a=0,sx=1,sy=sx){pen.save();pen.translate(x,y);pen.rotate(a);pen.scale(sx,sy);}
  function fit(){
    const scale=min(2,devicePixelRatio)*button.offsetWidth/600;
    stage.width=Math.round(828*scale);stage.height=Math.round(668*1.36*scale);
    pen.setTransform(stage.width/828,0,0,stage.height/(668*1.36),114*stage.width/828,stage.height*.22/1.36);
    pen.imageSmoothingQuality='high';
  }
  new ResizeObserver(fit).observe(button);
  fit();
  // Keep cut edges overlapped at elbows, knees and the neckline, even through a full turn.
  function cut(path,x,y,w,h){
    pen.save();pen.clip(new Path2D(path));pen.drawImage(sheet,x,y,w,h,x,y,w,h);restore();
  }
  function limb(ax,ay,bx,by,sx,sy,ex,ey,path,box,thickness=1){
    const length=Math.hypot(bx-ax,by-ay)/Math.hypot(ex-sx,ey-sy);
    at(ax,ay,Math.atan2(by-ay,bx-ax),length,thickness);
    pen.rotate(-Math.atan2(ey-sy,ex-sx));pen.translate(-sx,-sy);
    cut(path,...box);restore();
  }
  const front='M282 175 L397 175 Q431 215 416 268 L404 353 L476 602 L197 602 L266 352 L255 282 Q236 222 254 202 Z';
  const spine='M1379 162 L1490 162 Q1538 211 1514 279 L1504 361 L1564 605 L1300 605 L1362 366 L1354 282 Q1332 209 1362 199 Z';
  const profile='M847 154 L955 155 L982 610 L794 610 L814 386 L819 245 Z';
  const sleeve='M391 215 Q429 182 479 248 L540 306 L505 354 L420 291 Q389 276 391 215 Z';
  const arm='M515 307 L614 387 L596 406 L505 349 Q495 326 515 307 Z';
  const hand='M595 371 L663 413 L656 467 L603 431 L582 392 Z';
  function shadow(x,y,w,h,strength){
    at(x,y,0,w,h);
    const g=pen.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(68,23,4,'+strength+')');g.addColorStop(1,'rgba(88,37,7,0)');
    pen.fillStyle=g;pen.fillRect(-1,-1,2,2);restore();
  }
  function person(t,ground,hop,landing,px,py,size) {
    // The uploaded clip's downbeats start at 0.506 seconds, 8 subdivisions to each 2.857 s phrase.
    const b=(t-.506)*2.8,beat=PI*b;
    const lift=1-cos(beat*2),turnPhase=(b-4)/8;
    let yaw=0;
    for(const [start,duration,dir] of [[8,5,1],[19,5,-1],[27,5,1],[35,5,-1],[44,4,1],[48,4,1],[55,4,-1],[59,4,-1]]){
      yaw+=circle*dir*ease((b-start)/duration);
    }
    const spin=sin(yaw),facing=cos(yaw),back=facing<0,side=abs(facing)<.59;
    const travel=ground*sin(turnPhase*PI)*36, lean=ground*.066*sin(beat*.5)-hop*.18;
    const bow=landing*62+ground*(12+9*cos(beat*2)+20*abs(spin));
    const sway=sin(beat)*ground;
    at(px,py,0,size);
    pen.translate(travel+22*sway,0);
    // Foot placement, weight transfer, and alternating knee lifts in the local turning frame.
    function step(sign){
      const legLift=ground*max(0,sign*sin(beat-.32))**2;
      const spread=sign*(78+20*sin(beat*.5));
      const ankleX=spread*facing+spin*(sign*34+legLift*80)-sway*21-hop*100;
      const ankleY=-42-legLift*55-hop*(sign===1?98:58)-sign*spin*10;
      const thighX=sign*46*facing, thighY=-330+bow;
      const kneeX=(ankleX+thighX)/2+spin*(35+legLift*76)-hop*61+sign*facing*(landing*39+legLift*22);
      const kneeY=(thighY+ankleY)/2-24-legLift*26;
      const dir=side?(spin>0?-1:1):sign*Math.sign(facing);
      at(0,0,0,dir,1);
      limb(dir*thighX,thighY,dir*kneeX,kneeY,383,555,397,685,
        'M338 599 L456 597 L474 700 L436 727 L355 707 L335 668 Z',[332,595,145,138],.99);
      limb(dir*kneeX,kneeY,dir*ankleX,ankleY,397,685,417,830,
        'M338 648 L469 642 L456 827 L443 851 L394 841 L345 712 Z',[334,641,137,212]);
      at(dir*ankleX,ankleY,-legLift*.25+hop*.31);
      pen.translate(-417,-830);
      cut('M391 804 L438 806 L477 854 L474 882 L388 880 Z',384,802,94,82);
      restore();restore();
    }
    step(spin<0?1:-1);step(spin<0?-1:1);
    at(0,-480+bow,lean);
    // Upper arms and forearms move in three dimensions; depth controls draw order.
    const pose=1+sin(beat*.25-.4), high=ease((pose-.45)/1.1);
    const cross=ease((b-61)/1.45);
    function reach(sign){
      const openness=ground*(.56+.44*sin(beat*.25+sign*.74));
      const sx=sign*81*facing,sy=-155+sign*10*sway;
      const a=mix(.56,-.38*high-.38*openness+sign*.36*cos(beat*.5),ground)-hop*.51;
      const ax=sign*(84+135*cos(a)),az=48+43*sin(beat*.5+sign);
      const ex=mix(ax*facing-az*spin,130*sign,cross),ey=mix(sy+139*sin(a)+7*lift,-40,cross);
      const bend=mix(.77,-.52-1.34*high+sign*.34*cos(beat*.5+.62),ground)-hop*.41;
      const upper=sign*max(35,abs(ax)+147*cos(bend));
      const hx=mix(upper,sign*12,cross)*facing-(az+25)*spin;
      const hy=mix(ey+140*sin(bend),-119,cross);
      const flip=sign*(back?-1:1);
      at(0,0,0,flip,1);
      limb(flip*sx,sy,flip*ex,ey,420,238,521,326,sleeve,[376,188,183,181]);
      limb(flip*ex,ey,flip*hx,hy,521,326,598,393,arm,[492,296,135,118]);
      const wave=.54*ground*sin(beat+sign*1.7);
      at(flip*hx,hy,mix(bend+wave,-1.76,cross)-.77);
      pen.translate(-598,-393);cut(hand,574,358,94,111);restore();restore();
    }
    const near=spin>=0?1:-1;
    if(side)reach(-near);else if(!cross){reach(1);reach(-1);}
    const dir=side?(spin>0?1:-1):1;
    const torsoScale=side?1.03:.72+.28*abs(facing);
    at(0,0,0,dir*torsoScale,1);
    const cx=side?894:back?1432:336;
    pen.translate(-cx,-390);
    if(side){
      cut(profile,792,151,191,461);
      // The side photograph has a lowered arm. Replace its silhouette with the kurta
      // back and sash before drawing the two articulated sleeves at their new angles.
      pen.save();
      pen.clip(new Path2D('M816 245 L850 219 L861 308 L878 356 L874 374 L817 374 Z'));
      pen.drawImage(sheet,279,228,37,127,812,224,69,152);
      restore();
      pen.save();
      pen.clip(new Path2D('M844 225 Q914 161 948 209 L951 263 L928 370 L859 370 L843 320 Z'));
      pen.drawImage(sheet,1374,211,124,151,844,188,109,187);
      restore();
    }
    else if(back)cut(spine,1298,160,270,448);
    else cut(front,195,174,284,431);
    restore();
    at(0,-211,ground*(.07*sin(beat-.18)-lean*.7),dir*(side?1:.91+.09*abs(facing)),1);
    pen.translate(-cx,-179);
    if(side)cut('M792 0 H980 V156 L870 197 L801 169 Z',793,0,189,200);
    else if(back)cut('M1347 0 H1517 V181 H1347 Z',1347,0,172,182);
    else cut('M238 0 H423 V151 L369 164 L363 201 L338 221 L309 201 L305 165 L238 141 Z',238,0,190,223);
    restore();
    if(side)reach(near);else if(cross){reach(-1);reach(1);}
    restore();restore();
  }
  function confetti(t,power,center){
    const b=(t-.506)*2.8;
    at(center,300,b*.032);
    for(let k=0;k<40;k++){
      pen.rotate(circle/40);
      const band=k%2, d=259+12*sin(b*PI+k*1.57);
      pen.globalAlpha=power*(.52+band*.28);
      pen.fillStyle=band?'#fff3ab':'#d44922';
      pen.beginPath();pen.moveTo(236,-5);pen.lineTo(d+13,0);pen.lineTo(236,5);pen.fill();
      pen.beginPath();pen.arc(d+31,0,band?3:4.5,0,circle);pen.fill();
    }
    restore();
    for(let j=0;j<54;j++){
      const u=((t*.47+j*.618)%1);
      const xx=center+285*sin(j*7.3)+sin(t*4+j)*26,yy=15+u*660;
      at(xx,yy,t*4+j);
      pen.globalAlpha=power*sin(PI*u)*.85;
      pen.fillStyle=['#ffcc3e','#e74024','#fff5bf'][j%3];
      pen.beginPath();pen.ellipse(0,0,6,2.2+cos(t*6+j),0,0,circle);pen.fill();restore();
    }
  }
  function flare(t){
    // A burst of marigold petals covers the hand-off from the seated to the standing pose.
    if(t>.98)return;
    const f=ease((t-.14)/.72);
    at(320,218);
    const glow=pen.createRadialGradient(0,0,0,0,0,250);
    const k=Math.exp(-(((t-.395)/.102)**2));
    glow.addColorStop(0,'rgba(255,250,221,'+k+')');
    glow.addColorStop(1,'rgba(255,200,70,0)');
    pen.fillStyle=glow;pen.fillRect(-252,-252,504,504);
    for(let i=0;i<72;i++){
      pen.rotate(2.39996);const d=(93+i%7*51)*f;
      pen.globalAlpha=sin(PI*f)*.92;pen.fillStyle=['#ffca51','#fff2b1','#ff862a'][i%3];
      pen.beginPath();pen.ellipse(d,0,16-i%8,3+i%4,f*7,0,circle);pen.fill();
    }
    restore();
  }
  function frame(t){
    pen.clearRect(-114,-148,830,916);
    const a=ease((t-.32)/.11),f=sat((t-.48)/1.39);
    const hop=sin(PI*f),ground=ease((t-1.77)/.53);
    const landing=Math.exp(-(((t-1.96)/.123)**2));
    const away=ease((t-.6)/1.98),track=(t-.506)*2.8;
    const cx=320-113*ease(f)+ground*(46+50*sin(track*PI/8));
    const feet=447+211*f*f-49*hop;
    const size=.502+.104*ease(f);
    const sw=600*(1-away*.47),left=away*293;
    const base=668-away*55;
    confetti(t,ground*(.55+.33*cos(track*circle)),288);
    shadow(left+sw*.54,base-1,sw*.52,22,.65);
    if(a<1){
      at(320,644,-.046*sin(t*6.2));
      pen.globalAlpha=1;pen.drawImage(rider,-320,-644,600,668);restore();
    }
    if(a>0){
      at(left,base);
      pen.globalAlpha=a;
      pen.drawImage(bare,0,-sw*1.113+away*2*sin(track*PI),sw,sw*1.113);
      restore();
      shadow(cx,658,110+26*landing,16,ground*.69);
      pen.save();pen.globalAlpha=a;
      person(t,ground,hop,landing,cx,feet,size);
      restore();
      for(let j=0;j<52;j++){
        const age=t-1.83-(j%5)*.025;
        if(age<0||age>1.05)continue;
        at(cx+(j%2?1:-1)*(12+age*(46+7*(j%19))),656-(28+j%9*8)*sin(age*PI));
        pen.globalAlpha=.52*(1-age/1.06);pen.fillStyle='#ffdc91';pen.beginPath();pen.arc(0,0,1+j%5,0,circle);pen.fill();restore();
      }
    }
    flare(t);
  }
  return {ready,frame,fit};
};
