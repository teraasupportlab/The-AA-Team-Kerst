'use strict';
// Robot-animatie (armen, monden, drumstokken), overgenomen uit The AA-Team Live versie 1.
let hits=[[0,0,0]];
function timeline(arr,t){let l=0,r=arr.length;while(l<r){let m=(l+r)>>1;if(arr[m][0]<=t)l=m+1;else r=m}return l-1}
function shape(g,pts){g.beginPath();for(let i=0;i<pts.length;i+=2)i?g.lineTo(pts[i],pts[i+1]):g.moveTo(pts[i],pts[i+1]);g.closePath()}
function pivot(g,x,y,r,fn){g.save();g.translate(x,y);g.rotate(r);g.translate(-x,-y);fn();g.restore()}
function line(g,x,y,u,v,w,c){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.lineCap='round';g.stroke()}
function fillOval(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
function mouth(g,img,male,a){
 const cut=male?[158,73,163,69,199,79,205,79,202,86,195,85,188,89,184,99,174,98,165,92]:[154,81,158,76,188,66,193,67,192,85,186,96,173,97,162,91];
 g.save();shape(g,cut);g.clip();
 let grad=g.createLinearGradient(0,70,0,99);
 grad.addColorStop(0,male?'#ffe9de':'#ffdce6');grad.addColorStop(.55,male?'#edc9b9':'#f1b6ca');grad.addColorStop(1,male?'#c29884':'#d48ca9');
 g.fillStyle=grad;g.fillRect(150,64,60,37);
 const x=male?181:174,y=male?79:76;
 g.translate(x,y);g.rotate(male?.26:-.32);
 const w=(male?18:16)*(1-.14*a),h=1.6+16*a;
 g.beginPath();g.moveTo(-w,-1);g.quadraticCurveTo(0,4,w,-1);g.bezierCurveTo(w*.63,h*1.35,-w*.58,h*1.35,-w,-1);
 g.fillStyle='#190e1c';g.fill();g.strokeStyle='#583039';g.lineWidth=1.35;g.stroke();
 if(a>.16){g.clip();fillOval(g,0,h*.96,w*.63,h*.28,'#ed3778');line(g,-w*.72,1.3,w*.72,1.3,2,'#9bfcff')}
 g.restore();
}
const drums=[
 {s:1,x:155,y:140,ex:106,ey:124,hx:100,hy:60,arm:[60,25,116,22,131,46,124,80,121,112,142,117,127,150,65,136],fore:[69,25,113,26,130,48,119,74,124,117,109,141,72,128],stick:[113,41,188,-5,199,3,121,56],plate:[12,129,75,132,142,151,140,188,79,190,10,165]},
 {s:-1,x:267,y:143,ex:304,ey:128,hx:315,hy:66,arm:[287,22,351,26,350,137,284,154,274,116,279,110,282,84,287,64],fore:[288,39,352,29,346,130,304,145,284,124,298,80,289,63],stick:[218,1,230,-10,313,45,297,60],plate:[284,162,345,136,398,132,398,164,335,191,284,187]}
];
function part(g,img,pts){g.save();shape(g,pts);g.clip();g.drawImage(img,0,0);g.restore()}
function erase(g,pts){g.save();g.globalCompositeOperation='destination-out';shape(g,pts);g.fill();g.restore()}
function drum(g,img,t,m){
 const k=timeline(hits,t);
 for(const d of drums){erase(g,d.stick);erase(g,d.arm);erase(g,d.plate)}
 for(const [j,d] of drums.entries()){
  let strike=0,wobble=0,crash=0;
  for(let i=Math.max(0,k-8);i<=Math.min(hits.length-1,k+3);i++){
   if(i%2!==j)continue;
   const [time,power,bright]=hits[i],dt=t-time;
   const cym=bright&&power>68&&i%5<2;
   const v=Math.exp(-Math.pow(dt/(dt<0?.067:.093),2));
   if(v>strike){strike=v;crash=cym?1:0}
   if(cym&&dt>=0)wobble+=Math.sin(dt*68)*Math.exp(-dt*8)*.13;
  }
  const {s,x,y,ex,ey,hx,hy}=d;
  const down=strike*m,upper=-s*(.12+down*.45),fore=s*(.10+down*(crash?-.24:.27));
  pivot(g,j?345:74,160,wobble*m,()=>part(g,img,d.plate));
  pivot(g,x,y,upper,()=>{
   fillOval(g,ex,ey,17,17,'#271d1a');
   part(g,img,j?[252,127,290,111,312,124,306,145,269,165,255,158]:[102,114,133,112,164,128,154,159,118,146,101,135]);
   pivot(g,ex,ey,fore-upper,()=>{
    const r=s*(-.45+down*(crash?2.36:1.75))-fore;
    const dx=Math.cos(r)*s,dy=Math.sin(r)*s;
    const len=crash?94-28*down:110;
    line(g,hx-dx*25,hy-dy*25,hx+dx*len,hy+dy*len,5,'#693615');
    line(g,hx-dx*25,hy-dy*25-1,hx+dx*len,hy+dy*len-1,2.7,'#f1b96d');
    part(g,img,d.fore);
   });
  });
 }
}
const arms={
 aadje:[[107,137,[0,101,64,100,92,116,110,143,93,176,68,192,0,196]]],
 saarah:[[136,139,[0,88,64,85,80,113,127,121,139,145,112,162,0,160]]],
 aarno:[[45,151,[0,0,82,0,37,116,57,148,49,185,0,192]],[285,159,[268,148,307,98,351,96,351,180,286,194]]],
 aadrie:[[48,172,[32,160,63,157,106,180,134,193,153,220,127,242,99,231,76,216,40,198]]],
 kaarel:[[22,170,[0,161,39,154,82,171,108,211,91,234,61,225,12,204]]],
 saartje:[[58,179,[44,175,70,158,124,170,135,198,54,198]],[195,178,[185,172,226,160,258,166,272,192,188,194]]],
 chaang:[[31,185,[8,168,58,162,113,170,133,194,88,201,14,201]],[188,178,[176,167,228,141,264,151,273,190,195,193]]],
 paablo:[[59,186,[39,179,73,161,127,171,154,194,147,204,49,206]],[229,181,[217,180,246,157,282,164,293,194,229,195]]],
 aali:[[50,202,[42,187,86,188,145,192,162,208,150,234,53,225]]]
};
function pose(g,img,id,t,m,beat,energy,playing){
 g.clearRect(0,-PAD,img.width,img.height+PAD);g.drawImage(img,0,0);
 if(id==='haarald'){drum(g,img,t,m);return}
 const singer=id==='aadje'||id==='saarah',v=singer&&playing?voice(t,id):0;
 if(singer)mouth(g,img,id==='aadje',v);
 const k=timeline(hits,t);
 for(const [j,[x,y,path]] of arms[id].entries()){
  let hit=0;
  for(let i=Math.max(0,k-3);i<=Math.min(k+2,hits.length-1);i++){
   if(arms[id].length===2&&i%2!==j)continue;
   const dt=t-hits[i][0];hit=Math.max(hit,Math.exp(-((dt/.067)**2))*(.45+.0055*hits[i][1]));
  }
  let angle=0,under=false;
  if(singer)angle=(.04+.095*v)*Math.sin(2.6*t+(id==='aadje'?1:0))+.055*v;
  else if(id==='aarno')angle=j?.16*Math.sin(5*t):.26*Math.sin(5*t+.8)+.22*beat;
  else if(id==='kaarel'||id==='aadrie'){angle=(hit-.45)*(id==='kaarel'?.16:.245);under=true}
  else if(id==='aali'){angle=.042*(hit-.5);under=true}
  else {angle=(hit-1)*(id==='paablo'?.19:.075);under=true}
  if(!m)continue;
  if(under){
   // A narrow overlap under the pivot keeps the wrist connected.
   shape(g,path);g.save();g.clip();g.fillStyle=id==='paablo'?'#553021':'#24212a';g.fill();g.restore();
  }else erase(g,path);
  pivot(g,x,y,angle*m,()=>part(g,img,path));
 }
}
