(() => {
  'use strict';
  const canvas = document.getElementById('scene');
  const c = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const W = 960, H = 400, floor = 330, playerX = 145;
  canvas.width=W*2;canvas.height=H*2;c.scale(2,2);
  let state = 'ready', distance = 0, coins = 0, best = 0;
  let y = 0, vy = 0, slideTime = 0, landing = 0, objects = [], next = 0, last = 0;
  let frameId = 0, sceneVisible = true;
  let skyGradient, groundGradient;
  let shownDistance = -1, shownCoins = -1, shownBest = -1;
  function requestFrame() {
    if (!frameId && !document.hidden && (sceneVisible || state === 'running')) {
      frameId = requestAnimationFrame(frame);
    }
  }
  function cancelFrame() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  }
  try { best = Number(localStorage.getItem('ooc-runner-best')) || 0; } catch (_) {}
  $('best').textContent = best;
  const rect = (x,y,w,h,color) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
  function polygon(points,color) {
    c.fillStyle=color; c.beginPath();
    points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath(); c.fill();
  }
  function arch(x, bottom, width, height, color) {
    c.fillStyle=color; c.beginPath(); c.moveTo(x,bottom);
    c.lineTo(x,bottom-height*.52);
    c.quadraticCurveTo(x,bottom-height*.78,x+width/2,bottom-height);
    c.quadraticCurveTo(x+width,bottom-height*.78,x+width,bottom-height*.52);
    c.lineTo(x+width,bottom); c.closePath(); c.fill();
  }
  function emblem(x,y,s) {
    c.save(); c.translate(x,y); c.scale(s,s);
    polygon([[-3,-15],[3,-15],[3,-4],[12,-4],[12,1],[3,1],[3,15],[-3,15],[-3,1],[-12,1],[-12,-4],[-3,-4]],'#f5e6c6');
    c.restore();
  }
  const wallImage=new Image(), floorImage=new Image();
  let scenery=null, floorPattern=null, wallPattern=null;
  wallImage.onload=()=>{scenery=null;wallPattern=c.createPattern(wallImage,'repeat');requestFrame();};
  floorImage.onload=()=>{floorPattern=c.createPattern(floorImage,'repeat');requestFrame();};
  wallImage.src='rustic_stone_wall_02.jpg';
  floorImage.src='stone_floor.jpg';
  function buildScenery() {
    const tile=document.createElement('canvas');
    tile.width=360;tile.height=330;
    const d=tile.getContext('2d');
    const fill=(x,y,w,h,col)=>{d.fillStyle=col;d.fillRect(x,y,w,h);};
    fill(0,0,360,330,'#40343b');
    if(wallImage.complete && wallImage.naturalWidth){
      d.globalAlpha=.62;
      d.drawImage(wallImage,0,0,360,330);
      d.globalAlpha=1;
      fill(0,0,360,330,'rgba(40,22,35,.46)');
    }
    function pointed(x,b,w,h,color){
      d.fillStyle=color;d.beginPath();d.moveTo(x,b);d.lineTo(x,b-h*.48);
      d.quadraticCurveTo(x,b-h*.76,x+w/2,b-h);
      d.quadraticCurveTo(x+w,b-h*.76,x+w,b-h*.48);
      d.lineTo(x+w,b);d.closePath();d.fill();
    }
    pointed(48,298,264,292,'#28212b');
    pointed(54,295,252,282,'#80616a');
    pointed(62,294,236,271,'#47323e');
    pointed(73,290,214,251,'#a17a72');
    pointed(78,288,204,243,'#211e2b');
    d.save();
    d.beginPath();d.moveTo(84,278);d.lineTo(84,160);
    d.quadraticCurveTo(84,103,180,53);
    d.quadraticCurveTo(276,103,276,160);d.lineTo(276,278);d.closePath();d.clip();
    const glass=d.createLinearGradient(0,50,0,285);
    glass.addColorStop(0,'#c78a64');glass.addColorStop(.35,'#644d79');
    glass.addColorStop(.7,'#36536b');glass.addColorStop(1,'#493249');
    fill(80,45,200,240,glass);
    const colors=['#a84e54','#c58b60','#536b86','#755a86','#45747b'];
    for(let row=0;row<9;row++)for(let col=0;col<8;col++){
      const x=78+col*28+(row%2)*14, y=49+row*28;
      d.beginPath();d.moveTo(x,y);d.lineTo(x+14,y+14);
      d.lineTo(x,y+28);d.lineTo(x-14,y+14);d.closePath();
      d.fillStyle=colors[(row*7+col*3+row*col)%colors.length];d.fill();
      d.strokeStyle='#453844';d.lineWidth=2;d.stroke();
    }
    fill(176,58,8,226,'#463944');
    fill(125,115,4,170,'#4d3c47');fill(231,115,4,170,'#4d3c47');
    d.save();d.translate(180,145);
    d.strokeStyle='#b48a75';d.lineWidth=3;
    d.beginPath();d.arc(0,0,35,0,Math.PI*2);d.stroke();
    d.strokeStyle='#483643';d.lineWidth=2;
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      d.beginPath();d.moveTo(Math.cos(a)*8,Math.sin(a)*8);
      d.lineTo(Math.cos(a)*33,Math.sin(a)*33);d.stroke();
    }
    d.fillStyle='#d8a773';d.beginPath();d.arc(0,0,7,0,Math.PI*2);d.fill();
    d.restore();
    d.restore();
    // Stone tracery and repeated columns frame the glass.
    for(const x of [0,336]){
      const col=d.createLinearGradient(x,0,x+24,0);
      col.addColorStop(0,'#382832');col.addColorStop(.45,'#92716e');col.addColorStop(1,'#46323e');
      fill(x,0,24,307,col);fill(x-5,34,34,9,'#a38375');
      fill(x-3,43,30,7,'#59404b');fill(x-5,285,34,9,'#9b786e');
      fill(x-8,296,40,12,'#503944');
    }
    fill(0,308,360,4,'#a48072');fill(0,312,360,18,'#46343e');
    return tile;
  }
  function background() {
    if (!skyGradient) {
      skyGradient=c.createLinearGradient(0,0,0,H);
      skyGradient.addColorStop(0,'#201c2a');skyGradient.addColorStop(.7,'#72505a');skyGradient.addColorStop(1,'#a87661');
    }
    rect(0,0,W,H,skyGradient);
    if(!scenery)scenery=buildScenery();
    const offset=(distance*.16)%360;
    for(let x=-offset;x<W;x+=360)c.drawImage(scenery,x,0);
    // Soft colored light from the windows.
    for(let x=180-offset;x<W+180;x+=360){
      const glow=c.createLinearGradient(x,110,x+95,330);
      glow.addColorStop(0,'rgba(232,170,122,.17)');glow.addColorStop(1,'rgba(212,123,115,0)');
      polygon([[x-48,114],[x+48,114],[x+180,330],[x+5,330]],glow);
    }
    rect(0,326,W,5,'#b18b75');
    rect(0,331,W,69,'#46363c');
    c.save();c.beginPath();c.rect(0,334,W,66);c.clip();
    if(floorPattern){
      c.translate(-(distance*1.8)%512,334);
      rect(0,0,W+512,70,floorPattern);
    }else{
      for(let x=-(distance*1.8)%96;x<W;x+=96){
        rect(x,335,94,65,'#59454a');rect(x,356,94,1,'#75575a');
      }
    }
    c.restore();
    if (!groundGradient) {
      groundGradient=c.createLinearGradient(0,331,0,400);
      groundGradient.addColorStop(0,'rgba(53,32,39,.28)');groundGradient.addColorStop(1,'rgba(22,15,24,.68)');
    }
    rect(0,334,W,66,groundGradient);
    // Slowly drifting dust, deterministic across frames.
    for(let i=0;i<34;i++){
      const x=((i*137.51-distance*.09)%W+W)%W;
      const yy=30+(i*71.7)%277+Math.sin(distance*.006+i)*4;
      c.fillStyle='rgba(248,210,151,'+(.12+(i%4)*.045)+')';
      c.beginPath();c.arc(x,yy,.7+(i%3)*.35,0,Math.PI*2);c.fill();
    }
  }

  function runner(t) {
    const slide=slideTime>0?Math.max(0,Math.min(1,(.60-slideTime)/.055,slideTime/.09)):0;
    const air=Math.min(1,y/20), rise=Math.max(-1,Math.min(1,vy/610));
    const impact=Math.min(1,landing/.14);
    const moving=state==='running';
    const phase=t*12, cycle=moving?1:0;
    const bob=Math.cos(phase*2)*.8*cycle;
    const mix=(a,b,k)=>a+(b-a)*k;
    const steel=c.createLinearGradient(-14,-20,12,8);
    [[0,'#302d39'],[.17,'#666474'],[.32,'#c7c7cd'],[.4,'#f6e6ce'],[.49,'#a3a0aa'],[.68,'#505063'],[.88,'#a49b9b'],[1,'#554957']].forEach(([p,v])=>steel.addColorStop(p,v));
    const cloth=c.createLinearGradient(-45,-30,9,7);
    [[0,'#40162a'],[.3,'#762038'],[.58,'#b93547'],[.76,'#d45b57'],[1,'#67182e']].forEach(([p,v])=>cloth.addColorStop(p,v));
    const linen=c.createLinearGradient(-12,-20,12,7);
    linen.addColorStop(0,'#a69682');linen.addColorStop(.35,'#e9d9bd');linen.addColorStop(.6,'#fff0d2');linen.addColorStop(1,'#b29d82');
    function shape(color,draw,edge,width=1){
      c.beginPath();draw();c.closePath();c.fillStyle=color;c.fill();
      if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
    }
    function line(color,width,draw){
      c.beginPath();draw();c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
    }
    function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
    function plate(ax,ay,bx,by,wa,wb,back){
      const len=Math.hypot(bx-ax,by-ay)||1;
      c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));
      shape(back?'#66606b':steel,()=>{
        c.moveTo(0,-wa);c.quadraticCurveTo(len*.48,-wa-1.1,len,-wb);
        c.lineTo(len,wb);c.quadraticCurveTo(len*.45,wa+1,0,wa);
      },'#39303b',.9);
      line('#d5bda0',.8,()=>{c.moveTo(1,-wa+.7);c.lineTo(len-1,-wb+.7);});
      line('rgba(255,240,213,.45)',.7,()=>{c.moveTo(2,0);c.lineTo(len-2,-.6);});
      c.restore();
    }
    function joint(x,y,r){dot(x,y,r,'#3c3440');dot(x,y,r*.72,steel);dot(x+1,y-.6,1,'#d7b88c');}
    function legPose(s){
      let thigh=s*Math.sin(phase)*.94*cycle;
      let bend=.15+Math.max(0,s*Math.cos(phase))*1.05*cycle;
      thigh=mix(thigh,s>0?.68:-.7,air);
      bend=mix(bend,.6+Math.max(0,rise)*.42,air);
      thigh=mix(thigh,s>0?.98:-.82,slide);
      bend=mix(bend,1.15,slide)+impact*.28;
      const ax=0, ay=0;
      const kx=Math.sin(thigh)*19, ky=Math.cos(thigh)*19;
      const fx=kx+Math.sin(thigh-bend)*19, fy=ky+Math.cos(thigh-bend)*19;
      return {ax,ay,kx,ky,fx,fy,angle:thigh-bend};
    }
    const legs=[legPose(-1),legPose(1)];
    const lowest=Math.max(legs[0].fy,legs[1].fy);
    const hipX=-3-6*slide, hipY=mix(-lowest-2,-20,slide)+impact*3;
    c.save();c.fillStyle='rgba(16,10,18,'+(.36*(1-y/230))+')';
    c.beginPath();c.ellipse(playerX,floor+2,24+y*.03,4,0,0,Math.PI*2);c.fill();c.restore();
    c.save();c.translate(playerX,floor-y);
    function leg(p,back){
      const x=hipX, yy=hipY, kx=x+p.kx, ky=yy+p.ky, fx=x+p.fx, fy=yy+p.fy;
      plate(x,yy,kx,ky,5.3,4.1,back);
      joint(kx,ky,4.7);
      shape(steel,()=>{c.moveTo(kx+1,ky-4);c.lineTo(kx+5,ky);c.lineTo(kx+1,ky+4);c.lineTo(kx-2,ky);},'#a58a71',.7);
      plate(kx,ky+2,fx,fy,4.2,3.2,back);
      c.save();c.translate(fx,fy);c.rotate(Math.max(-.55,Math.min(.5,p.angle*.35)));
      shape('#51404a',()=>{c.moveTo(-4,-4);c.lineTo(2,-4);c.quadraticCurveTo(6,-2,10,-1);c.lineTo(10,2);c.lineTo(-4,2);},'#342b35');
      line('#b79a79',.8,()=>{c.moveTo(-3,1);c.lineTo(9,1);});c.restore();
    }
    leg(legs[0],true);
    c.save();c.translate(hipX,hipY);
    c.rotate(.16*cycle+Math.sin(phase*2)*.025*cycle+.79*slide+air*(.08+rise*.12)+impact*.2);
    const wave=Math.sin(phase*.7)*3*cycle;
    shape(cloth,()=>{
      c.moveTo(-8,-27);c.bezierCurveTo(-21,-24,-29,-10-air*4,-48,-8+wave-air*6);
      c.quadraticCurveTo(-40,-3+wave,-32,-6);c.lineTo(-37,-1+wave);
      c.quadraticCurveTo(-20,-1,-8,-17);c.lineTo(1,-24);
    },'#491d2e',1.2);
    line('#ce9b78',1,()=>{c.moveTo(-10,-25);c.bezierCurveTo(-23,-21,-31,-8,-43,-8+wave-air*6);});
    line('#ca4c50',.9,()=>{c.moveTo(-17,-21);c.quadraticCurveTo(-24,-11,-34,-8+wave*.5);});
    line('rgba(64,18,37,.65)',1.1,()=>{c.moveTo(-14,-23);c.bezierCurveTo(-24,-17,-29,-8,-39,-5+wave);});
    line('rgba(243,123,99,.65)',.65,()=>{c.moveTo(-23,-16);c.quadraticCurveTo(-30,-10,-37,-9+wave);});
    function arm(side,back){
      const swing=-side*Math.sin(phase)*.98*cycle;
      const angle=mix(swing,side*(.72+rise*.28),air)*(1-slide)-slide*.6;
      const sx=back?-8:7, sy=-25;
      const ex=sx+Math.sin(angle)*13, ey=sy+Math.cos(angle)*13;
      const fore=angle+.95;
      const fx=ex+Math.sin(fore)*12, fy=ey+Math.cos(fore)*12;
      plate(sx,sy,ex,ey,4.2,3.3,back);joint(ex,ey,3.5);
      plate(ex,ey,fx,fy,3.8,2.8,back);
      dot(fx,fy,3.2,back?'#50434c':steel);
      shape(steel,()=>{c.moveTo(sx-5,sy);c.quadraticCurveTo(sx-4,sy-7,sx+2,sy-6);c.quadraticCurveTo(sx+7,sy-5,sx+7,sy+1);c.quadraticCurveTo(sx,sy+3,sx-5,sy);},'#493a46',1);
      line('#d7b68e',.9,()=>{c.moveTo(sx-4,sy-1);c.quadraticCurveTo(sx,sy-6,sx+5,sy-3);});
    }
    arm(-1,true);
    shape('#57515d',()=>{c.moveTo(-10,-27);c.quadraticCurveTo(0,-33,9,-27);c.lineTo(10,-9);c.lineTo(8,2);c.lineTo(-10,2);},'#3b303a',1);
    c.save();c.beginPath();c.moveTo(-10,-28);c.lineTo(9,-29);c.lineTo(10,-21);c.lineTo(-10,-20);c.closePath();c.clip();
    for(let yy=-30;yy<-18;yy+=3)for(let xx=-12;xx<13;xx+=3){
      c.strokeStyle='#a39ba1';c.lineWidth=.6;c.beginPath();c.arc(xx+(yy%2)*1.5,yy,1.2,0,Math.PI);c.stroke();
    }c.restore();
    shape(linen,()=>{c.moveTo(-7,-25);c.quadraticCurveTo(0,-29,8,-25);c.lineTo(9,-9);c.quadraticCurveTo(10,0,13,6+wave*.25);c.lineTo(5,4);c.lineTo(1,9);c.lineTo(-3,4);c.lineTo(-13,6+wave*.3);c.lineTo(-8,-9);},'#766658');
    line('#b19d83',.85,()=>{c.moveTo(-5,-24);c.quadraticCurveTo(-3,-10,-7,4);});
    line('#ab9277',.75,()=>{c.moveTo(6,-22);c.quadraticCurveTo(4,-9,8,2);});
    line('#b39573',.8,()=>{c.moveTo(-11,4);c.lineTo(-4,2);c.lineTo(1,7);c.lineTo(5,2);c.lineTo(11,4);});
    shape('#972336',()=>{c.moveTo(-1,-24);c.lineTo(2,-24);c.lineTo(2,-19);c.lineTo(7,-19);c.lineTo(7,-16);c.lineTo(2,-16);c.lineTo(2,-9);c.lineTo(-1,-9);c.lineTo(-1,-16);c.lineTo(-6,-16);c.lineTo(-6,-19);c.lineTo(-1,-19);});
    shape('#60413b',()=>{c.moveTo(-10,-7);c.lineTo(10,-9);c.lineTo(11,-5);c.lineTo(-10,-3);},'#392b31');
    shape('#c6a46e',()=>{c.moveTo(0,-8);c.lineTo(5,-9);c.lineTo(5,-5);c.lineTo(0,-4);});
    arm(1,false);
    c.save();c.translate(0,-29);c.rotate(-.08*cycle*Math.cos(phase)+air*rise*.1);c.scale(.84,.84);c.translate(0,29);
    shape(cloth,()=>{c.moveTo(0,-49);c.bezierCurveTo(-5,-56,-11,-55,-16,-51);c.quadraticCurveTo(-20,-48,-24,-49+wave*.2);c.quadraticCurveTo(-17,-46,-12,-50);c.lineTo(-3,-47);},'#542233');
    shape(steel,()=>{c.moveTo(-9,-35);c.quadraticCurveTo(-13,-42,-8,-48);c.quadraticCurveTo(-3,-53,3,-51);c.quadraticCurveTo(10,-49,11,-44);c.lineTo(12,-40);c.lineTo(8,-35);c.lineTo(4,-32);c.lineTo(-5,-33);},'#37313c',1.2);
    shape('#bcb1a7',()=>{c.moveTo(1,-50);c.quadraticCurveTo(7,-49,9,-45);c.lineTo(1,-44);c.lineTo(-2,-43);});
    line('#f4e2c6',1.2,()=>{c.moveTo(-9,-44);c.quadraticCurveTo(-6,-50,1,-51);});
    shape('#28242e',()=>{c.moveTo(-1,-43);c.lineTo(11,-44);c.lineTo(11,-41);c.lineTo(1,-39);},'#c6a77d',.9);
    shape(steel,()=>{c.moveTo(1,-39);c.lineTo(11,-41);c.lineTo(9,-36);c.lineTo(4,-33);c.lineTo(-2,-35);});
    for(let i=0;i<3;i++)line('#49414b',.9,()=>{c.moveTo(3+i*2,-38);c.lineTo(2+i*2,-35.5);});
    dot(-7,-40,1.7,'#4a3840');dot(-7,-40,1.1,'#d8b783');
    c.restore();c.restore();
    leg(legs[1],false);
    c.restore();
  }

  function drawObject(o) {
    const x=o.x-distance;
    if(o.type==='coin'){
      const light=c.createRadialGradient(x,o.y,3,x,o.y,27);
      light.addColorStop(0,'rgba(255,211,127,.45)');light.addColorStop(1,'rgba(255,184,95,0)');
      rect(x-27,o.y-27,54,54,light);
      c.fillStyle='#775334';c.beginPath();c.arc(x,o.y,15,0,Math.PI*2);c.fill();
      c.strokeStyle='#e5ba76';c.lineWidth=2;c.stroke();
      c.strokeStyle='#c69b62';c.lineWidth=1;c.beginPath();c.arc(x,o.y,11.5,0,Math.PI*2);c.stroke();
      emblem(x,o.y,.55);
    } else if(o.type==='block'){
      const top=floor-o.h;
      rect(x,top,o.w,o.h,wallPattern||'#695057');
      rect(x,top,o.w,o.h,'rgba(58,35,43,.35)');
      polygon([[x-3,top],[x+3,top-5],[x+o.w+3,top-5],[x+o.w+3,top+2]],'#bb9581');
      rect(x-3,top,o.w+6,5,'#977362');
      rect(x+3,top+9,o.w-6,2,'#b08a78');
      rect(x+4,floor-5,o.w-8,4,'#4a333b');
    } else {
      rect(x,0,o.w,252,wallPattern||'#503a40');
      rect(x,0,o.w,252,'rgba(54,31,42,.48)');
      rect(x-4,242,o.w+8,5,'#c09a82');
      rect(x-4,247,o.w+8,11,'#846357');
      rect(x-4,258,o.w+8,6,'#533b43');
      for(let k=0;k<o.w;k+=16){
        polygon([[x+k,231],[x+k+7,237],[x+k,243],[x+k-7,237]],'#a77c68');
      }
    }
  }
  function render(t) {
    background();
    objects.forEach(o=>{if(o.x-distance>-50 && o.x-distance<W+50)drawObject(o);});
    runner(t);
  }
  function show(title,hint,button) {
    $('message').textContent=title; $('hint').textContent=hint;
    $('start').textContent=button; $('overlay').hidden=false;
  }
  function reset() {
    distance=0;coins=0;y=0;vy=0;slideTime=0;landing=0;objects=[];next=480;last=0;
    state='running';$('overlay').hidden=true;$('pause').textContent='暂停';hud();requestFrame();
  }
  function hud() {
    const value=Math.floor(distance/10);
    if (value!==shownDistance) { $('distance').textContent=value; shownDistance=value; }
    if (coins!==shownCoins) { $('coins').textContent=coins; shownCoins=coins; }
    if (best!==shownBest) { $('best').textContent=best; shownBest=best; }
  }
  function end() {
    state='over'; best=Math.max(best,Math.floor(distance/10));
    try{localStorage.setItem('ooc-runner-best',String(best));}catch(_){}
    hud();show('旅途暂歇','本次距离 '+Math.floor(distance/10)+' m · 印记 '+coins,'再试一次');
  }
  function jump() {
    if(state==='running' && y===0 && slideTime<=0) vy=610;
  }
  function slide() {
    if(state==='running' && y===0) slideTime=.60;
  }
  function pause() {
    if(state==='running'){state='paused';show('已暂停','准备好后继续前行。','继续游戏');$('pause').textContent='继续';}
    else if(state==='paused'){state='running';last=0;$('overlay').hidden=true;$('pause').textContent='暂停';}
    requestFrame();
  }
  function spawn() {
    const type=Math.random()<.58?'block':'beam';
    const h=38+Math.random()*17;
    objects.push({type,x:next,w:type==='block'?34:65,h});
    objects.push({type:'coin',x:next+100,y:floor-40});
    next+=330+Math.random()*110;
  }
  function frame(ms) {
    frameId=0;
    const dt=last?Math.min(.035,(ms-last)/1000):0;last=ms;
    if(state==='running'){
      distance+=(300+Math.min(150,distance/100))*dt;
      if(next-distance<W+100) spawn();
      landing=Math.max(0,landing-dt);
      if(vy!==0 || y>0){
        y+=vy*dt;vy-=1550*dt;
        if(y<=0){y=0;vy=0;landing=.14;}
      }
      slideTime=Math.max(0,slideTime-dt);
      for(const o of objects){
        const x=o.x-distance;
        if(o.type==='coin'){
          if(!o.got && Math.abs(x-playerX)<22 && Math.abs(o.y-(floor-y-28))<27){o.got=true;coins++;}
        } else if(playerX+10>x && playerX-10<x+o.w){
          const top=floor-y-(slideTime>0?23:73);
          const bottom=floor-y-2;
          const obstacleTop=o.type==='block'?floor-o.h:0;
          const obstacleBottom=o.type==='block'?floor:264;
          if(bottom>obstacleTop && top<obstacleBottom){end();break;}
        }
      }
      let kept=0;
      for (const o of objects) {
        if (!o.got && o.x-distance>-100) objects[kept++]=o;
      }
      objects.length=kept;
      hud();
    }
    if (sceneVisible) render(ms/1000);
    if (state==='running') requestFrame();
  }
  $('start').addEventListener('click',()=>state==='paused'?pause():reset());
  $('jump').addEventListener('click',jump);
  $('slide').addEventListener('click',slide);
  $('pause').addEventListener('click',pause);
  let touchStart=null;
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    touchStart={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!touchStart || e.pointerId!==touchStart.id)return;
    const dx=e.clientX-touchStart.x, dy=e.clientY-touchStart.y;
    touchStart=null;
    if(dy>24 && dy>Math.abs(dx)*.8) slide();
    else if(Math.hypot(dx,dy)<24) jump();
  });
  canvas.addEventListener('pointercancel',()=>{touchStart=null;});
  document.addEventListener('keydown',e=>{
    if(e.target instanceof HTMLElement && e.target.tagName==='BUTTON' && e.code==='Space') return;
    if(['Space','ShiftLeft','ShiftRight','KeyP'].includes(e.code)){
      if(state==='running'||state==='paused') e.preventDefault();
      if(e.repeat)return;
      if(e.code==='Space')jump();
      if(e.code==='ShiftLeft'||e.code==='ShiftRight')slide();
      if(e.code==='KeyP')pause();
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {
      if (state==='running') pause();
      cancelFrame();
      last=0;
    } else requestFrame();
  });
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      sceneVisible=entries[entries.length-1].isIntersecting;
      if (!sceneVisible && state!=='running') cancelFrame();
      else requestFrame();
    });
    observer.observe(canvas);
  }
  requestFrame();
})();








