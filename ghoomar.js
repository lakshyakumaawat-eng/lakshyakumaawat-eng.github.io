// Lakshya's three-view cutout. Pivot coordinates are in the original 1774 × 887 artwork.
window.makeGhoomar = function(button) {
  const stage=button.querySelector('canvas'), pen=stage.getContext('2d');
  const load=src=>{const img=new Image();img.src='work/'+src+'.webp';return img;};
  const sheet=load('turns'), bare=load('sawaari'), rider=button.querySelector('img');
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
  const tau=circle, {sqrt,atan2,hypot,round,floor}=Math;
  const ramp=(v,a,b)=>ease((v-a)/(b-a));
  const pulse=(v,a,w)=>Math.exp(-(((v-a)/w)**2));
  // Wrap the original costume and head around graded, elliptical cross-sections.
  // The texture at yaw 0 comes straight from the rider, including his face and safa.
  function surface(isHead){
    const width=isHead?156:252,height=isHead?180:442,half=width/2;
    const src=document.createElement('canvas');src.width=width*3;src.height=height;
    const c=src.getContext('2d',{willReadFrequently:true});
    if(isHead){
      c.save(); c.translate(half,0);c.scale(.74,.74);c.translate(-297,0);
      c.clip(new Path2D('M192 0 H400 V94 L368 142 L363 190 L348 208 L333 219 Q298 249 267 222 L249 203 Q238 201 243 170 L227 119 L192 99 Z'));
      c.drawImage(rider,-350,0);c.restore();
      c.drawImage(sheet,1355,0,156,167,width,0,width,170);
      c.drawImage(sheet,817,0,156,171,width*2,0,width,171);
    }else{
      c.drawImage(sheet,210,160,252,442,0,0,width,height);
      c.drawImage(sheet,1307,156,252,449,width,0,width,height);
    }
    const data=c.getImageData(0,0,width*3,height).data;
    const shape=isHead?null:[[0,22],[15,29],[34,54],[53,99],[76,99],[116,85],[167,76],[209,67],[237,67],[265,86],[310,98],[386,107],[441,108]];
    function span(row,i,limit){
      const offset=row+i*width;
      let l=half-limit,r=half+limit-1;
      while(l<=r && data[(offset+l)*4+3]<135)l++;
      while(r>l && data[(offset+r)*4+3]<135)r--;
      return [(r+l)/2, max(0,(r-l)/2)];
    }
    const rows=[];
    for(let y=0;y<height;y++){
      let limit=half;
      if(shape)for(let i=1;i<shape.length;i++){
        const [a,u]=shape[i-1],[b,v]=shape[i];
        if(y<=b){limit=round(mix(u,v,(y-a)/(b-a)));break;}
      }
      const row=y*width*3;
      const [x0,r0]=span(row,0,limit),[x1,r1]=span(row,1,limit);
      const [xs,rs]=isHead?span(row,2,limit):[half,r0*.72];
      rows.push({row,x0,x1,xs,r0,r1,rs});
    }
    const count=isHead?96:72,cache=[];
    function render(k){
      if(cache[k])return cache[k];
      const angle=tau*k/count,ca=cos(angle),sa=sin(angle),side=abs(sa),dir=Math.sign(sa);
      const buf=document.createElement('canvas');buf.width=width;buf.height=height;
      const cx=buf.getContext('2d'),out=cx.createImageData(width,height),dst=out.data;
      for(let y=0;y<height;y++){
        const {row,x0,x1,xs,r0,r1,rs}=rows[y];
        const radius=ca>=0?r0:r1;
        const rx=hypot(radius*ca,rs*sa);
        const mid=half+((ca>=0?x0:x1)-half)*ca*ca+(xs-half)*sa*side;
        const R=max(1,rx),A=ca*radius/R,B=sa*rs/R;
        for(let x=max(0,Math.ceil(mid-rx));x<=min(width-1,mid+rx);x++){
          const u=(x-mid)/R,v=sqrt(max(0,1-u*u)),s=A*u+B*v,z=A*v-B*u;
          const back=z<0;
          const main=(row+(back?width+round(x1-r1*s):round(x0+r0*s)))*4;
          const p=(y*width+x)*4;
          const f=isHead?ramp(side,.35,.96)*ramp(dir*s,.24,.77):0;
          const aux=f?(row+2*width+round(xs-rs*z))*4:main;
          const light=1-.13*side*(1-v);
          dst[p]=light*mix(data[main],data[aux],f);
          dst[p+1]=light*mix(data[main+1],data[aux+1],f);
          dst[p+2]=light*mix(data[main+2],data[aux+2],f);
          dst[p+3]=mix(data[main+3],data[aux+3],f);
        }
      }
      cx.putImageData(out,0,0);return cache[k]=buf;
    }
    return function(yaw,x,y,h,dy,dh,flare=0){
      const q=(yaw/tau%1+1)%1*count;
      const stamp=render(round(q)%count);
      if(!flare){pen.drawImage(stamp,0,y,width,h,x,dy,width,dh);return;}
      // Loose hem trails the hip. Keep the waistband pinned.
      for(let i=0;i<h;i+=9){
        const u=i/h, w=width*(1+flare*u*u);
        pen.drawImage(stamp,0,y+i,width,min(h-i,10),-w/2,dy+i*dh/h,w,min(h-i,10)*dh/h);
      }
    }
  }
  let head,coat;
  const ready=Promise.all([sheet.decode(),bare.decode(),rider.decode()]).then(()=>{
    head=surface(true);coat=surface(false);
  });
  const sleeve='M391 215 Q429 182 479 248 L540 306 L505 354 L420 291 Q389 276 391 215 Z';
  const arm='M515 307 L614 387 L596 406 L505 349 Q495 326 515 307 Z';
  const hand='M595 371 L663 413 L656 467 L603 431 L582 392 Z';
  function shadow(x,y,w,h,strength){
    at(x,y,0,w,h);
    const g=pen.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(68,23,4,'+strength+')');g.addColorStop(1,'rgba(88,37,7,0)');
    pen.fillStyle=g;pen.fillRect(-1,-1,2,2);restore();
  }
  // 8 subdivisions per phrase. Each chakkar resolves to front on an accent;
  // the faster pairs carry angular momentum through the middle downbeat.
  const turns=[[4,8,1],[12,16,1],[20,24,-1],[26,32,-1],[36,40,1],[40,48,2],[48,56,2],[56,60,-1]];
  function turn(b){
    let yaw=0;
    for(const [a,z,n] of turns){
      const u=sat((b-a)/(z-a));
      yaw+=tau*n*(u-.42*sin(tau*u)/tau-.58*sin(tau*u*abs(n))/(tau*abs(n)));
    }
    return yaw;
  }
  // Catmull-Rom timing for the dismount and the dance's asymmetrical arm phrases.
  function curve(keys,t){
    let i=0;
    while(i+2<keys.length&&keys[i+1][0]<t)i++;
    const a=keys[max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[min(keys.length-1,i+2)];
    const span=c[0]-b[0],u=sat((t-b[0])/span);
    return b.slice(1).map((v,j)=>{
      const end=c[j+1];
      const m=i?(end-a[j+1])*span/(c[0]-a[0]):0;
      const n=i+2<keys.length?(d[j+1]-v)*span/(d[0]-b[0]):0;
      return mix(v,end,ease(u))+u*(1-u)*((1-u)*m-u*n);
    });
  }
  const descent=[
    // time, hip x/y, lean, body angle, left and right ankles relative to hips
    [0,320,245,.03,.82,-79,316,-57,314],
    [.34,316,254,-.095,.88,-86,312,-72,308],
    [.60,305,247,-.14,.90,-100,303,-48,287],
    [.88,288,225,-.21,.72,-130,321,42,245],
    [1.08,262,221,-.15,.52,-119,349,102,257],
    [1.29,232,241,-.04,.32,-99,381,108,308],
    [1.56,206,301,.078,.12,-73,406,91,357],
    [1.78,195,368,.10,.045,-65,411,82,374],
    [1.93,193,401,.04,0,-65,358,84,335],
    [2.08,196,407,-.04,0,-70,348,79,348],
    [2.33,209,372,-.09,0,-86,399,66,399],
    [2.55,222,367,-.04,0,-84,402,70,402]
  ];
  // Upper arm elevation, forearm elevation and forward reach. Opposite hand
  // follows with a delay. The wrists continue the circle after the elbows slow.
  const arms=[
    [0,-.32,-1.28,.12],[1,-.14,-1.02,.47],[2,.35,-.68,.80],
    [3,.05,-1.66,.67],[4,-.50,-2.12,.42],[5,-.78,-2.13,.21],
    [6,-.51,-1.77,.25],[7,-.24,-1.32,.40],[8,-.32,-1.28,.12],
    [9,-.16,-.46,.15],[10,.19,.11,.16],[11,.41,-.32,.49],
    [12,.18,-1.18,.66],[13,-.42,-1.76,.46],[14,-.85,-2.19,.19],
    [15,-.67,-1.89,.16],[16,-.32,-1.28,.12],[17,-.14,-1.02,.47]
  ];
  function track(b){
    const q=max(4,min(61,b));
    return 261+40*sin((q-6)*PI/8)-13*cos((q-4)*PI/4);
  }
  function plant(sign,b){
    const a=turn(b),r=sign*mix(74,46,abs(sin(a*.5)))+sign*10*cos(PI*b*.5);
    return [track(b)+.62*(r*cos(a)-21*sin(a)),r*sin(a)+21*cos(a)];
  }
  function foot(sign,b){
    const tick=floor((b+(sign===1?0:1))/2)*2-(sign===1?0:1);
    const phase=sat((b-tick-.87)/1.13),step=ease(phase);
    const from=plant(sign,tick+.44),to=plant(sign,tick+2.44),arc=sin(PI*phase)**2;
    const z=mix(from[1],to[1],step);
    return {x:mix(from[0],to[0],step)+arc*(sign*10-12*sin(turn(b))),z,
      y:658+z*.074-arc*(21+9*cos(PI*b/4)),roll:arc*.19+.11*sin(phase*tau)};
  }
  function person(t,b){
    const dance=ramp(t,2.12,2.86), settle=ramp(b,60,61.9);
    const [mx,my,tilt,rot,lx,ly,rx,ry]=curve(descent,t);
    const s=.62, beat=PI*b, travel=turn(b);
    const speed=(turn(b+.08)-turn(b-.08))/.16;
    const spinning=sat(abs(speed)*.62);
    const sway=sin(beat*.5-.6),transfer=cos(beat-1.1)*(1-settle);
    const hipX=mix(mx,track(b)+s*(transfer*15+11*sway),dance);
    const hipY=mix(my,367+4.4*cos(beat*2-.55)*(1-settle)+3.7*sway+3*spinning+settle*6,dance);
    const yaw=mix(rot,travel+.1*sin(beat*.5)*(1-spinning)*(1-settle),dance);
    const chest=yaw+.15*speed+.115*cos(beat*.5-.64)*dance*(1-settle);
    const lean=mix(tilt, (.112*sin(beat*.5-.15)+.034*transfer)*(1-.55*spinning),dance)*(1-settle);
    const headYaw=travel-.63*sin(travel)+.16*sin(beat*.5+.77)*(1-spinning)*(1-settle);
    const flare=.29*spinning+.06*abs(transfer);
    const bend=pulse(t,2.03,.17), inAir=ramp(t,.74,1.32)*(1-ramp(t,1.68,1.96));
    const legs=[-1,1].map(sign=>{
      const f=foot(sign,b);
      return {sign,x:mix(sign<0?lx:rx,(f.x-hipX)/s,dance),
        y:mix(sign<0?ly:ry,(f.y-hipY)/s-42,dance),
        depth:mix(sign*62*sin(rot),f.z,dance),roll:f.roll*dance+inAir*.24};
    });
    for(const L of legs)shadow(hipX+s*L.x,658+.074*L.depth,34,5,.39*ramp(t,1.55,1.94)*sat(1-(658+.074*L.depth-hipY-s*(L.y+42))/35));
    at(hipX,hipY,0,s);
    function leg({sign,x,y,depth,roll}){
      const a=yaw,face=cos(a),side=sin(a);
      const X=sign*45*face,Y=73;
      const flex=sqrt(max(0,179**2-((x-X)**2+(y-Y)**2)*.25));
      const kx=(X+x)*.5+flex*(sign*.40*face-.86*side)-inAir*21;
      const ky=(Y+y)*.5-9-flex*.21;
      const dir=sign*face-side*1.34>0?1:-1;
      const width=1+.001*depth;
      at(0,0,0,dir,1);
      limb(dir*X,Y,dir*kx,ky,383,551,397,685,'M336 579 L455 580 L478 690 L436 727 L355 707 L335 668 Z',[332,577,148,156],width);
      limb(dir*kx,ky,dir*x,y,397,685,417,830,'M338 648 L469 642 L456 827 L443 851 L394 841 L345 712 Z',[334,641,137,212],width);
      at(dir*x,y,roll,.77+.22*abs(sign*face-side),1);
      pen.translate(-417,-830);cut('M391 804 L438 806 L477 854 L474 882 L388 880 Z',384,802,94,82);
      restore();restore();
    }
    legs.sort((a,b)=>a.depth-b.depth).forEach(leg);
    // The lower half is independent of the spine, with a delayed fabric swing.
    at(0,0,-.06*speed-.078*transfer*dance+.09*inAir);
    coat(yaw-.13*speed,-126,221,221,-9,220-30*bend-12*spinning,flare);
    restore();
    at(0,0,lean,1,1-.065*bend);
    const finish=ramp(b,60.1,61.96);
    function armPose(sign){
      const phase=(b+(sign<0?2.45:0)+16)%16;
      const [a,,forward]=curve(arms,phase);
      const [,f]=curve(arms,(phase+15.71)%16);
      const wind=cos(PI*(b*.5+.12*sign));
      const danceIn=ramp(t,1.75,2.94);
      const rise=ramp(t,.39,1.14),drop=ramp(t,1.32,2.07);
      let upper=mix((sign<0?.31:.82)-.56*rise+.66*drop,a+.09*wind,danceIn);
      let lower=mix((sign<0?-1.7:.42)+rise*(sign<0?1.46:-.72)+.69*drop,f+.075*wind,danceIn);
      const reach=mix(.45,forward,danceIn);
      const shoulder=[sign*78,-151+sign*(dance*8*sway-5*speed),0];
      const ratio=.38*reach;
      const elbow=[shoulder[0]+sign*139*cos(upper)*cos(ratio),shoulder[1]+139*sin(upper),139*cos(upper)*sin(ratio)];
      const wrist=[elbow[0]+sign*126*cos(lower)*cos(reach),elbow[1]+126*sin(lower),elbow[2]+126*abs(cos(lower))*sin(reach)+18];
      const roll=.37*sin(beat*.98+sign*1.1-.6)+.21*cos(beat*.5);
      const handAngle=lower-.21+roll;
      const tip=[wrist[0]+sign*70*cos(handAngle),wrist[1]+70*sin(handAngle),wrist[2]+14*cos(beat+sign)];
      const project=([x,y,z],lag)=>[x*cos(chest-lag)-z*sin(chest-lag),y,x*sin(chest-lag)+z*cos(chest-lag)];
      const S=project(shoulder,0),E=project(elbow,.056*speed),W=project(wrist,.135*speed),H=project(tip,.175*speed);
      for(const [p,x,y] of [[E,sign*123,-46],[W,sign*13,-114],[H,sign*6,-184]]){
        p[0]=mix(p[0],x,finish);p[1]=mix(p[1],y,finish);
      }
      return {S,E,W,H,sign,front:S[2]+E[2]*.35+finish*180};
    }
    function reach({S,E,W,H,sign}){
      const draw=(p,q,src,path,box,thick)=>{
        const dx=q[0]-p[0],dy=q[1]-p[1];
        const len=hypot(dx,dy),extra=max(0,(45-len)/2)/(len||1);
        limb(p[0]-extra*dx,p[1]-extra*dy,q[0]+extra*dx,q[1]+extra*dy,...src,path,box,thick);
      };
      draw(S,E,[420,238,521,326],sleeve,[376,188,183,181],1.05);
      draw(E,W,[521,326,598,393],arm,[492,296,135,118],1.06);
      const dx=H[0]-W[0],dy=H[1]-W[1],length=hypot(dx,dy);
      at(W[0],W[1],atan2(dy,dx),max(.39,length/76),.84+.10*sin(beat*.91+sign));
      pen.rotate(-.80);pen.translate(-598,-393);cut(hand,574,358,94,111);restore();
    }
    const hands=[armPose(-1),armPose(1)].sort((a,b)=>a.front-b.front);
    hands.filter(a=>a.front<=18).forEach(reach);
    // Neck and head counter-rotate so the gaze lingers, then leads into the next step.
    at(0,-216,0,1,1);
    pen.drawImage(sheet,311,153,50,42,-24,-24,48,49);
    restore();
    coat(chest,-126,0,242,-230,242);
    at(0,-218,(.061*sin(beat*.5-.76)-.66*lean)*dance+.045*inAir,1,1-.045*settle);
    head(mix(0,headYaw,ramp(t,2,2.97)),-78,0,180,-171+7*settle,180);
    restore();
    hands.filter(a=>a.front>18).forEach(reach);
    restore();restore();
    return hipX;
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
  // The saddle stays fixed while Lakshya shifts his weight and swings a leg over.
  const seat=new Path2D('M187 40 L275 39 L280 0 H600 V230 L406 209 L382 224 L389 245 L435 342 L398 372 L350 313 L325 323 L300 394 L288 428 Q307 469 233 478 L234 462 L265 437 L243 331 L248 264 L274 210 L281 176 L182 150 Z');
  function frame(t){
    pen.clearRect(-114,-148,830,916);
    const b=(t-.506)*2.8;
    const swap=ramp(t,.39,.71),ground=ramp(t,1.77,2.14);
    const away=ramp(t,.9,3.64);
    const sw=600*(1-away*.47),left=away*293,base=668-away*55;
    confetti(t,ground*(.52+.31*cos(b*circle)),288);
    shadow(left+sw*.54,base-1,sw*.52,22,.57);
    pen.drawImage(bare,left,base-sw*1.113,sw,sw*1.113);
    if(swap>0){
      shadow(track(b),659,116,17,ground*.49);
      pen.save();pen.globalAlpha=ramp(swap,0,.55);person(t,b);restore();
    }
    if(swap<1){
      const [x,y,lean]=curve(descent,t);
      at(x,y,lean-.03+.03*ramp(t,0,.39));
      pen.translate(-320,-245);pen.clip(seat);pen.globalAlpha=1-ramp(swap,.4,1);
      pen.drawImage(rider,0,0,600,668);restore();
    }
    for(let j=0;j<52;j++){
      const age=t-1.86-(j%5)*.025;
      if(age<0||age>1.05)continue;
      at(193+(j%2?1:-1)*(12+age*(46+7*(j%19))),656-(28+j%9*8)*sin(age*PI));
      pen.globalAlpha=.52*(1-age/1.06);pen.fillStyle='#ffdc91';pen.beginPath();pen.arc(0,0,1+j%5,0,circle);pen.fill();restore();
    }
  }
  return {ready,frame,fit};
};
