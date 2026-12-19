'use strict';
/* Alles wat alleen bij het kerstoptreden hoort: kerstmutsen, lichtjes in de boom en de beelden op het grote scherm. */

/* ---------- kerstmutsen ---------- */
const PAD=84; // ruimte boven elke robot voor de muts
// midden x, onderrand y, halve breedte, draaiing
const MUTS={saartje:[146,36,50,0],aali:[114,34,47,.08],haarald:[213,56,37,0],paablo:[143,14,33,-.12],chaang:[150,34,50,0],aadrie:[152,36,48,.04],saarah:[166,30,50,-.16],aadje:[166,32,49,.16],kaarel:[150,32,50,.12],aarno:[163,20,42,-.04]};
function muts(g,id,t,m){
 const [x,y,b,r]=MUTS[id],z=Math.sin(t*2.4+x)*.16*m;g.save();g.translate(x,y);g.rotate(r);
 const px=b*(1.12+z*.5),py=-b*(.62+z*.6);
 let v=g.createLinearGradient(-b,0,b,0);v.addColorStop(0,'#8e0d16');v.addColorStop(.4,'#e0232e');v.addColorStop(1,'#a3101b');
 g.fillStyle=v;g.beginPath();g.moveTo(-b*.92,-2);g.bezierCurveTo(-b*.85,-b*.95,-b*.2,-b*1.6,b*.35,-b*1.38);g.bezierCurveTo(b*.8,-b*1.2,px,-b*1.0,px,py);g.bezierCurveTo(b*.85,-b*.72,b*.8,-b*.6,b*.92,-2);g.closePath();g.fill();
 g.strokeStyle='#6d0911';g.lineWidth=1.6;g.stroke();g.beginPath();g.moveTo(b*.2,-b*1.1);g.quadraticCurveTo(b*.62,-b*.95,b*.74,-b*.55);g.stroke();
 const wol=(cx,cy,s)=>{const q=g.createRadialGradient(cx-s*.3,cy-s*.4,s*.1,cx,cy,s);q.addColorStop(0,'#fff');q.addColorStop(1,'#cfd8e6');g.fillStyle=q;g.beginPath();g.arc(cx,cy,s,0,7);g.fill()};
 for(let i=0;i<=8;i++){const u=i/4-1;wol(u*b,-2+(1-u*u)*b*.13,b*.2)}wol(px,py+b*.1,b*.25);g.restore();
}

/* ---------- momenten ---------- */
const regelTijd=(id,bar)=>{const l=LINES.find(x=>SONG[x.i].id===id&&x.bar===bar);return l?l.t:1e9};
// 0 = ICT en Design apart, 1 = samen één kleur
function samenU(st){return st.s.id==='vers2'?ease((st.t-regelTijd('vers2',4))/4):st.s.id==='vers5'?ease((st.t-regelTijd('vers5',4))/3):0}
// Hoeveel van de boom brandt: één lampje, steeds iets meer, en in het eerste refrein alles.
function boomU(st){const id=st.s.id;if(id==='intro')return .02;if(id==='vers1')return st.t<regelTijd('vers1',2)?.02:.06;if(id==='vers2')return mix(.06,.35,st.u);if(id==='refrein1')return mix(.35,1,ease(st.sec/2.6));if(id==='aftellen')return .02;if(id==='nieuwjaar')return mix(.02,1,ease(st.sec/1.2));return 1}
const zacht=s=>/brug|boodschap/.test(s.id);

/* ---------- het grote scherm ---------- */
const vlok=Array.from({length:70},(_,i)=>[(Math.sin(i*127.1)*43758.5%1+1)%1,(Math.sin(i*311.7)*24634.6%1+1)%1,1.5+(i%5)*.9]);
function kerstscherm(g,W,H,st,regel,e){
 const s=st.s,k=st.beat,t=st.t,id=s.id,G1='#efa242',R1='#d4261c',GR='#1d8a4a',WIT='#fff',BL='#1b6fd8',RZ='#d81b76';
 const L=LINES.filter(l=>l.i===st.i)[regel],u=L&&t>=L.t?clamp((t-L.t)/Math.max(.1,L.end-L.t)):0,begonnen=L&&t>=L.t;
 const tekst=(w,size,y=H/2,col=WIT,x=W/2,max=W*.92)=>{const f=n=>g.font='italic 900 '+n+'px Segoe UI,sans-serif';f(size);const b=g.measureText(w).width;if(b>max)f(size*max/b);g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(w,x,y>H/2+40?y-24:y)};
 const aan=(voor,size,y)=>{g.font='italic 900 '+size+'px Segoe UI,sans-serif';const tot=g.measureText(voor+'AAN').width;if(tot>W*.94)g.font='italic 900 '+size*W*.94/tot+'px Segoe UI,sans-serif';const b=g.measureText(voor).width,a=g.measureText('AA').width,x=W/2-g.measureText(voor+'AAN').width/2;g.textAlign='left';g.textBaseline='middle';g.lineJoin='round';g.fillStyle=WIT;g.fillText(voor,x,y);g.lineWidth=12;g.strokeStyle='#1a0905';g.strokeText('AA',x+b,y);g.fillStyle=G1;g.fillText('AA',x+b,y);g.fillStyle=WIT;g.fillText('N',x+b+a,y)};
 const vlak=c=>{g.fillStyle=c;g.fillRect(0,0,W,H)};
 const nacht=()=>{const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#050a1e');q.addColorStop(1,'#1c3566');g.fillStyle=q;g.fillRect(0,0,W,H);g.fillStyle='#c9d8ee';g.beginPath();g.moveTo(0,H);g.lineTo(0,H-70);g.quadraticCurveTo(W*.25,H-130,W*.5,H-70);g.quadraticCurveTo(W*.78,H-20,W,H-90);g.lineTo(W,H);g.fill()};
 const sneeuw=(a=.9)=>{g.fillStyle=WIT;g.globalAlpha=a;for(const [x,y,r] of vlok){g.beginPath();g.arc((x*W+Math.sin(t+y*9)*18+W)%W,(y+t*(.04+r*.018))%1*H,r*1.5,0,7);g.fill()}g.globalAlpha=1};
 const boompje=(x,y,h,n)=>{g.fillStyle='#5b3a1e';g.fillRect(x-h*.04,y-h*.1,h*.08,h*.1);for(let i=0;i<4;i++){const b=h*(.36-i*.075),yy=y-h*.1-i*h*.2;g.fillStyle=i%2?'#1b7a42':'#15663a';g.beginPath();g.moveTo(x-b,yy);g.lineTo(x,yy-h*.34);g.lineTo(x+b,yy);g.fill()}const K=['#ffd37a','#ff5a4d','#7ad7ff','#fff'];for(let i=0;i<n;i++){const f=i/24,b=h*.3*(1-f);g.fillStyle=K[i%4];g.shadowColor=K[i%4];g.shadowBlur=18;g.beginPath();g.arc(x+Math.sin(i*2.4)*b,y-h*.16-f*h*.66,h*.02,0,7);g.fill()}g.shadowBlur=0};
 const robot=(rid,x,y,h)=>{const a=actor(rid);if(a.cv)g.drawImage(a.cv,x-h*a.cv.width/a.cv.height/2,y,h*a.cv.width/a.cv.height,h)};
 const stralen=(a,b)=>{vlak(a);g.save();g.translate(W/2,H/2);g.rotate(t*.15);g.fillStyle=b;for(let i=0;i<14;i++){g.beginPath();g.moveTo(0,0);g.arc(0,0,760,i*Math.PI/7,(i+.5)*Math.PI/7);g.fill()}g.restore()};
 g.globalAlpha=1;g.shadowBlur=0;
 if(id==='intro'){nacht();sneeuw();if(begonnen&&regel===1){tekst('ONS JAAR',90,120,G1);tekst('2026',250,290)}else tekst('THE AA-TEAM',150,200)}
 else if(id==='vers1'){nacht();boompje(W/2,H-40,390,regel<1?0:regel<2?1:Math.floor(mix(1,9,st.u)));sneeuw();g.fillStyle='#2b1a10';for(const x of [0,W/4-9,W*3/4-9,W-18])g.fillRect(x,0,18,H);g.fillRect(0,0,W,18);g.fillRect(0,H-26,W,26)}
 else if(id==='vers2'||id==='vers5'&&regel>=2){const m=samenU(st);vlak(BL);g.fillStyle=RZ;g.fillRect(W/2,0,W/2,H);
  g.globalAlpha=.3;g.fillStyle='#bfe3ff';g.font='700 24px Consolas,monospace';g.textAlign='left';for(let i=0;i<9;i++)g.fillText(['<team>','if(samen){','10110100','ping ter-aa','0 errors','}','npm start','01101110','</team>'][i],24+(i*83)%260,36+i*52);for(let i=0;i<7;i++){g.fillStyle=['#ffd0e6','#ffcf5a','#fff','#8fe3ff'][i%4];g.beginPath();g.arc(W*.56+(i*137)%400,50+(i*97)%380,26+i*6+k*8,0,7);g.fill()}g.globalAlpha=1;
  const los=1-m;if(los>.02){tekst('ICT',190,H/2,WIT,W*.25-los*10,W*.44);tekst('DESIGN',150,H/2,WIT,W*.75+los*10,W*.44)}
  if(m>0){g.save();g.beginPath();g.rect(W/2-W/2*m,0,W*m,H);g.clip();stralen(G1,'#f4b35e');tekst('ICT & DESIGN',165,H/2-60,'#17110a');tekst(id==='vers5'?'ÉÉN VERHAAL':'COLLEGE',165,H/2+95,'#a3101b');g.restore()}}
 else if(/refrein|slot/.test(id)){const K=[R1,G1,GR];vlak('#2a0b05');for(let i=8;i>=0;i--){const r=((((i+st.ph*.5)%9)+9)%9)*85;g.strokeStyle=K[i%3];g.lineWidth=26;g.globalAlpha=clamp(1.1-r/760);g.beginPath();g.ellipse(W/2,H/2,r*1.25,r,0,0,7);g.stroke()}g.globalAlpha=1;g.shadowColor='#000';g.shadowBlur=28;const slot=id==='slot';
  if(regel===0||regel===3){if(regel===3&&u<.4)tekst('TER AA',250+k*16);else{tekst('STEEK DE',135,130);aan('LICHTJES ',170+k*10,H/2+60)}}else if(slot&&regel===1)tekst('2027',330+k*24,H/2+8);else if(regel===1||slot){tekst('ICT &',170+k*10,140);tekst('DESIGN',200+k*10,320)}else tekst('GEDAAN!',215+k*14,H/2+8);g.shadowBlur=0}
 else if(id==='vers3'){if(regel<2){vlak('#0b3157');for(let j=0;j<3;j++){g.fillStyle=['#12477a','#1a63a5','#2f86cf'][j];g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=32)g.lineTo(x,H-150+j*48+Math.sin(x*.011+t*(1.1+j*.4)+j)*20);g.lineTo(W,H);g.fill()}
   g.save();g.translate(W*.25,H/2-15);g.rotate(Math.sin(t*.9)*.5);g.strokeStyle='#c98a45';g.lineWidth=24;g.lineCap='round';for(let i=0;i<8;i++){g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(i*Math.PI/4)*160,Math.sin(i*Math.PI/4)*160);g.stroke()}g.beginPath();g.arc(0,0,112,0,7);g.stroke();g.fillStyle=G1;g.beginPath();g.arc(0,0,30,0,7);g.fill();g.restore();tekst('OP',150,130,WIT,W*.7,W*.5);tekst('KOERS',170,280,G1,W*.7,W*.5)}
  else if(regel===2){nacht();sneeuw();g.save();g.translate(W/2,H/2);g.rotate(-.04);g.fillStyle=WIT;g.beginPath();g.roundRect(-210,-205,420,410,24);g.fill();g.fillStyle=R1;g.beginPath();g.roundRect(-210,-205,420,110,[24,24,0,0]);g.fill();g.restore();tekst('DECEMBER',72,H/2-148);tekst('1',330,H/2+64,'#17110a')}
  else{stralen(R1,'#e8463b');tekst('WELKOM',215,180+k*6);tekst('IN DE SHOW!',120,350,'#ffd79b')}}
 else if(id==='pre1'){vlak('#04140c');g.font='700 26px Consolas,monospace';g.textAlign='center';g.textBaseline='middle';for(let x=0;x<32;x++)for(let y=0;y<16;y++){const a=((y/16-t*(.35+x%5*.09)-x*.37)%1+1)%1;g.globalAlpha=a*a*.8;g.fillStyle='#35ff8d';g.fillText('01AI?{}'[(x*7+y*3+Math.floor(t*3))%7],16+x*32,18+y*30)}g.globalAlpha=1;g.shadowColor='#000';g.shadowBlur=30;tekst(regel?'WAAR BEGINNEN WE?':'AI',regel?120:400+k*22,H/2+8);g.shadowBlur=0}
 else if(id==='vertel'){vlak('#3a1608');stralen('#5a250c','#6d3012');if(regel<1){robot('aarno',250,10,470);tekst('2026',190,180,G1,W*.69,W*.5);tekst('VEEL TE LACHEN',90,330,WIT,W*.69,W*.5)}else{g.save();g.translate(W/2,H);g.rotate(Math.sin(st.ph*Math.PI)*.14);robot('aadje',0,-H+20,470);g.restore()}}
 else if(id==='vers4'){if(regel<2){stralen('#0d5a39','#10703f');cast.forEach((a,i)=>{const x=((i*150+t*120)%1500)-200;robot(a.id,x,60+Math.abs(Math.sin(st.ph*Math.PI+i))*-30,430)})}
  else if(regel===2){vlak('#101033');g.fillStyle='#3a9d4b';g.fillRect(0,H-70,W,70);for(let i=0;i<5;i++){g.fillStyle=G1;const x=(i*240-t*170)%1200;g.fillRect((x+1200)%1200-60,H-210-(i%2)*70,60,60)}robot('aadje',240,H-340-Math.abs(Math.sin(st.ph*Math.PI))*70,280);g.font='900 92px Consolas,monospace';g.textAlign='center';g.fillStyle=WIT;g.fillText('LEVEL UP!',W*.64,100)}
  else{stralen(G1,'#f4b35e');tekst('WIJ ZIJN',150,150,'#17110a');tekst('HET IDEE',220+k*12,320,'#a3101b')}}
 else if(id==='vers5'){const o=ease(regel?1:u*1.4);vlak('#ffe2a8');tekst('OPEN DAG',190,185,R1);tekst('15 NOVEMBER',110,340,'#17110a');for(const z of [-1,1]){g.fillStyle='#3c2415';const x=z<0?-W/2*o:W/2+W/2*o;g.fillRect(x,0,W/2,H);g.fillStyle='#55341f';g.fillRect(x+40,40,W/2-80,H-80);g.fillStyle=G1;g.beginPath();g.arc(z<0?x+W/2-26:x+26,H/2,15,0,7);g.fill()}}
 else if(id==='brug'){vlak('#04040f');const n=Math.floor(st.u*st.u*300)+1;for(let i=0;i<n;i++){const x=i?(Math.sin(i*127.1)*43758.5%1+1)%1*W:W/2,y=i?(Math.sin(i*311.7)*24634.6%1+1)%1*H:H/2;g.globalAlpha=.55+.4*Math.sin(t*2+i);g.fillStyle='#ffe2b0';g.beginPath();g.arc(x,y,i?3.5:11,0,7);g.fill()}g.globalAlpha=1;if(regel===3&&begonnen){g.globalAlpha=ease(u*2);tekst('NOOIT ALLEEN',170);g.globalAlpha=1}}
 else if(id==='boodschap'){nacht();sneeuw(.7);if(begonnen){const w=['EN DAN NU...','VERTRAAG','GEEF AANDACHT','WEES DANKBAAR','GENIET','FIJNE FEESTDAGEN'][regel];g.globalAlpha=ease(u*4);g.shadowColor='#050a1e';g.shadowBlur=24;tekst(w,regel?175:120,H/2-10,regel===5?'#ffd79b':WIT);g.shadowBlur=0;g.globalAlpha=1}}
 else if(id==='aftellen'){vlak('#b01018');const f=u;g.strokeStyle='#ffffff55';g.lineWidth=20;g.beginPath();g.arc(W/2,H/2,215,-Math.PI/2,-Math.PI/2+f*Math.PI*2);g.stroke();tekst(String(5-Math.min(4,regel)),mix(430,320,ease(f*2)),H/2+14)}
 else if(id==='nieuwjaar'){stralen('#12205a','#1d3285');tekst('GELUKKIG',170+k*8,140,G1);tekst('NIEUWJAAR!',200+k*10,320)}
 else if(id==='outro'){if(regel<1){stralen('#0d5a39','#10703f');tekst('FIJNE',170,130,G1);tekst('KERST!',230,310);sneeuw()}else if(regel<2&&st.loc<4.5){stralen(R1,'#e8463b');tekst('OP ELKAAR!',200+k*10)}else{vlak(WIT);if(logo.naturalWidth){const r=Math.min(620/logo.naturalWidth,250/logo.naturalHeight);g.drawImage(logo,W/2-logo.naturalWidth*r/2,60,logo.naturalWidth*r,logo.naturalHeight*r)}tekst('ICT & DESIGN COLLEGE',62,390,'#17110a')}}
}
