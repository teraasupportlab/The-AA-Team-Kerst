'use strict';
/* Stadion in WebGL2, zonder externe bibliotheken: shaders, geometrie, publiek en texturen. */
const $=id=>document.getElementById(id),cv=$('gl'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){$('state').textContent='Deze browser ondersteunt geen WebGL2. Probeer een recente Chrome, Edge of Firefox.';throw Error('WebGL2 ontbreekt')}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u,ease=u=>{u=clamp(u);return u*u*(3-2*u)},mix3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
let rs=7;const rnd=()=>{rs=(rs*16807)%2147483647;return rs/2147483647};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>a.map(v=>v*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function persp(f,asp,n,r){const t=1/Math.tan(f/2);return [t/asp,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]}
function look(e,c){const z=norm(sub(e,c)),x=norm(cross([0,1,0],z)),y=cross(z,x);return {m:[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1],x,y,z}}
function mm(a,b){const o=Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}

/* ---------- shaders ---------- */
const HEAD='#version 300 es\nprecision highp float;precision highp int;\n';
const COMMON=`uniform mat4 uVP;uniform vec3 uCam;uniform float uT,uBeat,uE,uFlood,uMotion,uBass;`;
const LIGHT=`uniform vec4 uSpot[8];uniform vec3 uSpotC[8];uniform vec3 uStageC;
vec3 light(vec3 p,vec3 n){vec3 L=vec3(.1,.1,.17)+uFlood*vec3(.46,.47,.5)*(.5+.5*max(n.y,0.));
 vec3 d=vec3(0.,9.,-40.)-p;float q=dot(d,d);L+=uStageC*1.25*(60./(60.+q*.075))*(.35+.65*max(dot(n,normalize(d)),0.));
 for(int i=0;i<8;i++)L+=uSpotC[i]*uSpot[i].w*(1.-smoothstep(uSpot[i].z*.35,uSpot[i].z+.01,length(p.xz-uSpot[i].xy)))*step(p.y,16.)*(.4+.6*max(n.y,0.));return L;}
vec3 haze(vec3 c,float d){return mix(mix(c,vec3(.045,.065,.125),1.-exp(-d*.003)),vec3(.07,.1,.19),smoothstep(130.,390.,d));}`;
function prog(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,HEAD+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h)+'\n'+s.slice(0,300));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return {p,u}}
const P={};
P.sky=prog(`out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,0.,1.);}`,
`in vec2 q;out vec4 o;uniform vec3 uX,uY,uZ;uniform vec2 uF;uniform float uGlow,uT;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){vec3 d=normalize(uX*q.x*uF.x+uY*q.y*uF.y-uZ);float y=max(d.y,0.);vec3 c=mix(vec3(.08,.115,.21),vec3(.012,.022,.07),pow(y,.38));c+=vec3(.16,.09,.04)*exp(-y*13.)*(.4+uGlow);float az=atan(d.x,-d.z),yy=d.y-.5-.07*sin(az*3.+uT*.12)-.03*sin(az*7.-uT*.2);c+=mix(vec3(.02,.3,.16),vec3(.16,.06,.3),smoothstep(0.,.22,yy))*exp(-max(yy,0.)*9.)*smoothstep(-.05,.02,yy)*(.55+.45*sin(az*26.+uT*.5))*.55;float mn=dot(d,normalize(vec3(-.62,.5,-.75)));c+=vec3(1.,.97,.86)*smoothstep(.99965,.99978,mn)*.9+vec3(.25,.3,.42)*pow(max(mn,0.),260.)*.6;
 vec2 g=vec2(atan(d.x,d.z)*90.,d.y*110.),i=floor(g);float s=h(i);if(s>.985&&d.y>.08)c+=vec3(.7)*(1.-smoothstep(0.,.35,length(fract(g)-.5)))*(s-.98)*50.*y;if(d.y<0.)c=vec3(.07,.1,.19);o=vec4(c,1.);}`);
P.mesh=prog(`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in float aE;${COMMON}out vec3 p,n,c;flat out float e;void main(){p=aP;n=aN;c=aC;e=aE;gl_Position=uVP*vec4(aP,1.);}`,
`in vec3 p,n,c;flat in float e;out vec4 o;${COMMON}${LIGHT}uniform vec3 uAcc;uniform float uTree;void main(){vec3 b=c;
 if(e<-.5){b=vec3(.5,.57,.7)*(.9+.1*sin(p.x*.21+sin(p.z*.13)*2.));if(abs(p.x)<34.&&abs(p.z)<53.){b=mix(vec3(.5,.57,.68),vec3(.6,.67,.78),step(.5,fract(p.z/11.)));vec2 a=abs(p.xz);if(abs(a.x-32.)<.12||abs(a.y-50.)<.12&&a.x<32.||abs(p.z)<.1||abs(length(p.xz)-9.)<.1)b=vec3(.32,.4,.55);}
  else if(abs(p.x)<90.&&abs(p.z)<95.)b=vec3(.3,.34,.42);}
 vec3 k=b*(light(p,normalize(n))+vec3(.15,.2,.33)*max(normalize(n).y,0.));if(e>-.5&&p.z<-55.&&abs(p.x)<15.5&&p.y<45.&&abs(p.x)<(45.-p.y)*.42)k+=b*(vec3(.16,.2,.3)+vec3(.75,.62,.45)*uTree);
 if(e>6.2)k=mix(c*.1,vec3(1.3,.95,.4)*(1.+.25*uBeat),step(.97,uTree));else if(e>4.5){float f=e-5.;k=c*mix(.06,.85+.65*sin(uT*2.6+f*700.),step(f,uTree));}else if(e>3.5)k=mix(vec3(.03),vec3(1.,.97,.9),uFlood)*1.2; else if(e>2.5)k=uAcc*(.35+.9*uBass); else if(e>1.5)k=vec3(1.,.6,.2)*(.6+.65*max(uBeat,uFlood*.7)); else if(e>.5)k=c*(.4+.6*uE);
 else if(e>-.5&&(abs(p.x)>61.5||abs(p.z)>62.))k+=c*vec3(1.,.62,.28)*(1.-smoothstep(0.,16.,p.y))*.8;
 o=vec4(haze(k,distance(p,uCam)),1.);}`);
P.crowd=prog(`layout(location=0) in vec2 aQ;layout(location=1) in vec3 iP;layout(location=2) in vec4 iS;${COMMON}${LIGHT}
uniform float uWave,uPh;out vec2 uv;out vec3 vL;flat out vec3 sh,sk;flat out float back;
void main(){float lag=length(iP-vec3(0.,0.,-40.))*.006;float b=fract(uPh-lag-iS.x*.1);float en=uE*(.45+.55*iS.y);float j=max(0.,sin(b*3.14159))*step(.35,en);
 float w=uWave*pow(max(0.,sin((iP.z-iP.x*.25)*.055-uT*2.1)),6.);vec3 p=iP;p.y+=(j*en*.42+w*.55)*uMotion;float s=.92+iS.z*.16;
 bool up=w>.35||iS.w<en*(.5+.5*step(.5,fract(uPh*.5+iS.x*.15)));
 vec3 t=uCam-p;float dist=length(t);vec3 r=normalize(cross(vec3(0.,1.,0.),t)+vec3(1e-5,0.,0.));float sway=sin(uPh*3.14159*.5+iS.x*1.2)*.09*uMotion*aQ.y;
 p+=r*((aQ.x-.5)*1.35+sway)*s;p.y+=aQ.y*2.5*s;gl_Position=dist<1.6?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);
 float cell=floor(iS.z*7.99);uv=vec2((cell+aQ.x)/8.,(1.-aQ.y+(up?1.:0.))*.5);back=step(iP.z,uCam.z);vL=light(iP+vec3(0.,1.,0.),normalize(vec3(0.,.8,-.6)));
 vec3 pal[8]=vec3[8](vec3(.8,.07,.08),vec3(.1,.1,.12),vec3(.95,.55,.12),vec3(.85),vec3(.08,.36,.18),vec3(.7,.06,.08),vec3(.14,.22,.5),vec3(.1,.42,.24));sh=pal[int(iS.y*7.99)];sk=mix(vec3(.9,.66,.5),vec3(.32,.18,.11),pow(iS.x,1.5));}`,
`in vec2 uv;in vec3 vL;flat in vec3 sh,sk;flat in float back;out vec4 o;uniform sampler2D uTex;void main(){vec4 t=texture(uTex,uv);if(t.a<.35)discard;vec3 m=t.rgb/t.a;float head=step(abs(fract(uv.x*8.)-.5),.15)*step(fract(uv.y*2.),.45);vec3 skin=mix(sk,vec3(.09,.06,.045)+sk*.08,back*head);
 vec3 c=sh*m.r+skin*m.g+vec3(.06,.07,.1)*m.b;o=vec4(c*vL*1.5,clamp(t.a*1.4,0.,1.));}`);
P.band=prog(`layout(location=1) in vec3 iP;layout(location=2) in vec4 iS;${COMMON}uniform float uMode,uPh,uPx,uMix,uN;out vec3 c;
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
float A(vec2 p){return min(min(seg(p,vec2(-8.,15.),vec2(0.,-15.)),seg(p,vec2(8.,15.),vec2(0.,-15.))),seg(p,vec2(-5.,5.),vec2(5.,5.)));}
void main(){vec3 gold=vec3(1.,.58,.16),red=vec3(1.,.1,.1),wh=vec3(1.,.9,.75),vi=vec3(.1,.85,.32),ict=vec3(.12,.5,1.),des=vec3(1.,.16,.55);float d=length(iP-vec3(0.,2.,-30.));float on=0.;c=gold;
 if(uMode<.5){on=step(.93,fract(iS.x+floor(uT*1.3+iS.y*5.)*.37))*.8;c=iS.y<.4?gold:iS.y<.6?red:iS.y<.8?vi:wh;}
 else if(uMode<1.5){on=.55*step(iS.x,.55)*(.4+.6*uBeat);c=mix(gold,vi,step(.5,iS.y));}
 else if(uMode<2.5){float r=fract(d*.045-uPh*.5);on=1.-smoothstep(0.,.45,r);c=mix(gold,red,step(.5,fract(d*.0225-uPh*.25)));}
 else if(uMode<3.5){float a=min(A(iP.xz-vec2(-11.,14.)),A(iP.xz-vec2(11.,14.)));bool l=abs(iP.x)<33.5&&iP.z<52.;on=l?(a<2.6?1.6:0.):.45*step(.5,fract(iP.z*.04-uPh*.5));c=l&&a<2.6?gold:vi;}
 else if(uMode<4.5){on=.5+.5*sin(iP.z*.12+abs(iP.x)*.09-uPh*3.14159);on*=on;float k=fract(iP.x*.012+uPh*.0625);c=k<.33?gold:k<.66?red:vi;on+=.25*uBeat;}
 else if(uMode<5.5){on=smoothstep(0.,.08,uN*1.25-iS.x-.05)*(.65+.35*sin(uT*1.6+iS.y*40.));c=wh;}
 else if(uMode>6.5){on=.6+.3*uBeat;on*=step(iS.x,.8);c=abs(iP.x)<uN*75.-.5?gold:iP.x<0.?ict:des;}
 else {on=step(d,15.+uN*95.)*(.35+.65*uBeat);c=red;}
 vec3 p=iP;float sw=sin(uT*1.5+iP.x*.05+iS.x)*.35*uMotion;p+=vec3(sw,2.1+iS.z*.3,0.);p.y+=uE*.3*abs(sin(uPh*3.14159))*uMotion;
 gl_Position=uVP*vec4(p,1.);float dist=max(gl_Position.w,.1);gl_PointSize=clamp(uPx*.42/dist,2.2,18.)*(on>.02?1.:0.);c*=on*uMix*clamp(uPx*.42/dist/2.2,.6,1.15)*(dist<2.?0.:1.);}`,
`in vec3 c;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(c*(1.-smoothstep(.2,1.,r)),1.);}`);
P.beam=prog(`layout(location=0) in vec2 aQ;layout(location=1) in vec3 iO;layout(location=2) in vec4 iD;layout(location=3) in vec4 iC;${COMMON}out vec2 q;out vec3 c;flat out float las;out float nf;void main(){float w=iC.w;las=step(w,.08);vec3 p=iO+iD.xyz*iD.w*aQ.y;vec3 s=normalize(cross(iD.xyz,uCam-p)+1e-4);p+=s*(aQ.x*2.-1.)*mix(las>.5?w:.22,w,aQ.y);q=vec2(aQ.x*2.-1.,aQ.y);c=iC.rgb;nf=smoothstep(1.,9.,distance(p,uCam));gl_Position=uVP*vec4(p,1.);}`,
`in vec2 q;in vec3 c;flat in float las;in float nf;out vec4 o;void main(){float x=max(0.,1.-abs(q.x)),y=max(0.,1.-q.y);float a=las>.5?x*(1.-q.y*.6):pow(x,1.7)*pow(y,1.25);o=vec4(c*a*nf,1.);}`);
P.tex=prog(`layout(location=0) in vec2 aQ;${COMMON}uniform vec3 uO,uR,uU;uniform vec4 uUV;uniform float uCloth;out vec2 uv;out float sh;void main(){vec2 a=aQ;float fl=uCloth>0.&&dot(cross(uR,uU),uCam-uO)<0.?1.:0.;vec3 p=uO+uR*a.x+uU*a.y;vec3 n=normalize(cross(uR,uU));float w=sin(a.x*7.-uT*5.+uO.x)*a.x*uCloth*.35;p+=n*w;p.y-=a.x*a.x*uCloth*.25;sh=1.+cos(a.x*7.-uT*5.+uO.x)*.28*uCloth;uv=uUV.xy+vec2(mix(a.x,1.-a.x,fl),1.-a.y)*uUV.zw;gl_Position=uVP*vec4(p,1.);}`,
`in vec2 uv;in float sh;out vec4 o;uniform sampler2D uTex;uniform float uGain,uDots,uCl;void main(){vec3 c=texture(uTex,uv).rgb*uGain*sh;if(uDots>0.){vec2 g=fract(uv*uDots*vec2(2.1,1.))-.5;float f=fwidth(uv.y*uDots);c*=mix(1.25-smoothstep(.25,.5,length(g))*.75,1.,clamp(f*1.6,0.,1.));}o=vec4(c*(gl_FrontFacing||uCl>0.?1.:.04),1.);}`);
P.robot=prog(`layout(location=0) in vec2 aQ;${COMMON}uniform vec3 uO,uR;uniform vec4 uS;uniform float uBend,uSq,uRoll;out vec2 uv;flat out float lay;
void main(){vec2 a=aQ;float L=float(gl_InstanceID);lay=L;vec3 n=normalize(cross(uR,vec3(0.,1.,0.)));float x=(a.x-.5)*uS.x*(1.+uSq*.5),y=a.y*uS.y*(1.-uSq);x+=uBend*a.y*a.y*uS.y;float c=cos(uRoll),s=sin(uRoll);vec2 r=mat2(c,s,-s,c)*vec2(x,y);vec3 p=uO+uR*r.x+vec3(0.,r.y,0.)-n*L*uS.z;uv=vec2(a.x,1.-a.y);gl_Position=uVP*vec4(p,1.);}`,
`in vec2 uv;flat in float lay;out vec4 o;uniform sampler2D uTex;uniform vec3 uKey,uRim;uniform vec2 uTS;uniform float uBack;void main(){vec4 t=texture(uTex,uv);if(t.a<.3)discard;vec3 c=t.rgb/t.a;
 float e=texture(uTex,uv+vec2(5.,0.)/uTS).a+texture(uTex,uv-vec2(5.,0.)/uTS).a+texture(uTex,uv-vec2(0.,6.)/uTS).a;float rim=clamp((3.-e)*.9,0.,1.);
 vec3 k=c*uKey+uRim*rim*.5;if(lay>.5)k=c*.16+uRim*.12;if(uBack>.5)k=dot(c,vec3(.33))*vec3(.05,.05,.07)+uRim*rim*1.5;o=vec4(k,clamp(t.a*1.5,0.,1.));}`);
P.part=prog(`layout(location=0) in vec4 aS;${COMMON}uniform float uKind,uAge,uPx,uPow;uniform vec3 uO,uC;out vec4 c;flat out float kd;flat out float rot;
void main(){kd=uKind;rot=aS.w*6.3+uAge*(aS.x-.5)*9.;vec3 p=uO;float z=1.;
 if(uKind<.5){ // vuurwerk
  float y=aS.y*2.-1.,a=aS.x*6.2832,r=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(a)*r,y,sin(a)*r);float sp=uPow*(.82+.18*aS.z);p+=d*sp*(1.-exp(-2.4*uAge));p.y-=uAge*uAge*1.5;float f=clamp(1.-uAge/(1.7+aS.w),0.,1.);c=vec4(mix(uC,vec3(1.),exp(-uAge*5.))*f*f*2.2,1.);z=1.1;}
 else if(uKind<1.5){ // confetti
  float side=aS.x<.5?-1.:1.;float life=uAge-aS.w*.5;float a=aS.y*6.28;vec3 v=vec3(-side*(6.+aS.z*22.)+cos(a)*7.,21.+fract(aS.z*7.3)*15.,14.+fract(aS.y*5.7)*46.);float dr=1.15;p=vec3(side*17.,3.,-37.);float m=max(life,0.);p+=v*(1.-exp(-dr*m))/dr*vec3(1.,1.5,1.);p.y-=2.1*m*m/(1.+m*.55);p.x+=sin(m*2.+aS.x*30.)*.9;p.z+=cos(m*1.7+aS.y*30.)*.7;
  vec3 pal[4]=vec3[4](vec3(1.,.6,.15),vec3(.95,.12,.12),vec3(1.),vec3(.1,.7,.3));float fl=.45+.55*abs(sin(m*7.+aS.w*40.));c=vec4(pal[int(aS.z*3.99)]*fl*(.75+uFlood*.3),life<0.||p.y<.3?0.:1.);z=.19;}
 else if(uKind<2.5){ // vlammen
  float l=fract(aS.x+uT*(1.5+aS.y*.5));p+=vec3((aS.z-.5)*(.5+l*1.5),l*uPow*(6.+aS.w*3.),(aS.y-.5)*(.5+l*1.3));c=vec4(mix(vec3(1.,.75,.3),vec3(1.,.16,.02),l)*(1.-l)*(1.-l)*.4*min(uPow*3.,1.),1.);z=1.3+l*1.8;}
 else if(uKind>3.5){ // sneeuw
  vec3 b=vec3(76.,36.,76.),q=fract(aS.xyz+uPow*vec3(.37,.71,.53));vec3 v=vec3(.9+aS.w*.8,-1.9-aS.w*1.7,.5);p=mod(q*b+v*uAge+vec3(sin(uAge*.8+aS.x*40.),0.,cos(uAge*.7+aS.y*40.))*.5-uO,b)-b*.5+uO;float ds=distance(p,uCam);c=vec4(vec3(.62,.7,.85)*smoothstep(2.5,7.,ds)*smoothstep(40.,22.,ds)*.8,ds<2.5||p.y<.1?0.:1.);z=.13+.09*aS.w;}
 else { // rookpluim
  float l=uAge*(.8+aS.x*.6);p+=vec3((aS.z-.5)*l*3.5,14.*(1.-exp(-1.9*l))*(.35+.65*aS.y),(aS.w-.5)*l*3.5);c=vec4(vec3(.34,.36,.42)*.13*exp(-l*1.5),1.);z=1.+l*3.;}
 gl_Position=uVP*vec4(p,1.);gl_PointSize=c.a==0.?0.:clamp(uPx*z/max(gl_Position.w,.1),1.,240.);}`,
`in vec4 c;flat in float kd,rot;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;if(kd>.5&&kd<1.5){q=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*q;if(abs(q.x)>.7||abs(q.y)>.42||c.a<.5)discard;o=vec4(c.rgb,1.);}else{float a=max(0.,1.-dot(q,q));o=vec4(c.rgb*a*a,1.);}}`);
const FS=`out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0.,1.);}`;
P.bright=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uTex;void main(){vec3 c=texture(uTex,q).rgb;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.55,1.,l),1.);}`);
P.blur=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uTex;uniform vec2 uD;void main(){vec3 c=texture(uTex,q).rgb*.227;c+=(texture(uTex,q+uD*1.385).rgb+texture(uTex,q-uD*1.385).rgb)*.316;c+=(texture(uTex,q+uD*3.23).rgb+texture(uTex,q-uD*3.23).rgb)*.07;o=vec4(c,1.);}`);
P.post=prog(FS,`in vec2 q;out vec4 o;uniform sampler2D uTex,uB1,uB2;uniform float uT;void main(){vec3 c=texture(uTex,q).rgb+texture(uB1,q).rgb*.4+texture(uB2,q).rgb*.45;c=c*(1.+c*.12)/(1.+c*.22);float v=length((q-.5)*vec2(1.,.8));c*=1.-v*v*.75;c+=(fract(sin(dot(q+fract(uT),vec2(12.9,78.2)))*43758.5)-.5)*.02;o=vec4(c,1.);}`);

/* ---------- geometrie: vrij naar het stadion op De Braak ---------- */
const V=[];
function quad(a,b,c,d,col,e=0){const n=norm(cross(sub(b,a),sub(d,a)));for(const p of [a,b,c,a,c,d])V.push(...p,...n,...col,e)}
function bar3(a,b,w,col,e=0,w2=w){const z=norm(sub(b,a)),x=norm(cross(Math.abs(z[1])>.95?[1,0,0]:[0,1,0],z)),y=cross(z,x);const c=(p,i,j)=>add(p,add(mul(x,i*w/2),mul(y,j*w2/2)));const A=[c(a,-1,-1),c(a,1,-1),c(a,1,1),c(a,-1,1)],B=[c(b,-1,-1),c(b,1,-1),c(b,1,1),c(b,-1,1)];
 for(let i=0;i<4;i++){const k=(i+1)%4;quad(A[i],A[k],B[k],B[i],col,e)}quad(B[0],B[1],B[2],B[3],col,e);quad(A[3],A[2],A[1],A[0],col,e)}
function box(x0,y0,z0,x1,y1,z1,col,e=0){bar3([(x0+x1)/2,(y0+y1)/2,z0],[(x0+x1)/2,(y0+y1)/2,z1],x1-x0,col,e,y1-y0)}
const DARK=[.075,.08,.095],GOLD=[.62,.42,.14],GREY=[.3,.31,.33],RED=[.5,.045,.05],BLACK=[.03,.03,.035],SNOW=[.74,.8,.92];
quad([-400,0,400],[400,0,400],[400,0,-400],[-400,0,-400],[1,1,1],-1);
for(const s of [-1,1]){
 for(let r=0;r<20;r++){const x=37+r*.95,y=.9+r*.56,seat=r<9?RED:DARK;box(Math.min(s*x,s*(x+.95)),0,-52,Math.max(s*x,s*(x+.95)),y,52,[.17,.17,.19]);box(Math.min(s*(x+.5),s*(x+.9)),y,-52,Math.max(s*(x+.5),s*(x+.9)),y+.42,52,seat)}
 box(Math.min(s*57,s*61),0,-57,Math.max(s*57,s*61),16.2,57,DARK);
 quad(...(s>0?[[34,18.6,58],[64,16.6,58],[64,16.6,-58],[34,18.6,-58]]:[[-64,16.6,58],[-34,18.6,58],[-34,18.6,-58],[-64,16.6,-58]]),SNOW);
 quad(...(s>0?[[34,18,-58],[64,16,-58],[64,16,58],[34,18,58]]:[[-64,16,-58],[-34,18,-58],[-34,18,58],[-64,16,58]]),DARK);
 for(let z=-48;z<46;z+=12)for(let k=0;k<3;k++){const a=41+k*6,y=x=>18.72-(x-34)/15,q=[[s*a,y(a),z+9],[s*(a+5),y(a+5),z+9],[s*(a+5),y(a+5),z],[s*a,y(a),z]];quad(...(s>0?q:[q[1],q[0],q[3],q[2]]),[.1,.16,.34])} // zonnepanelen
 bar3([s*34,18.3,-58],[s*34,18.3,58],.5,DARK,0,.9);bar3([s*33.7,18.1,-57],[s*33.7,18.1,57],.14,[1,.6,.2],2,.18);
 bar3([s*64,16.3,-58],[s*64,16.3,58],.5,DARK,0,1.1);
 for(let z=-50;z<=50;z+=20)bar3([s*57,14,z],[s*36,17.6,z],.35,GREY);
 for(let i=0;i<48;i++){const z=-58+i*2.45,o=Math.sin(i*.37)*1.1;bar3([s*(62.5+Math.max(0,o)*.8),0,z+o],[s*64.3,16.3,z-o*.6+.8],.42,GOLD,0,.7)} // schuine kolommen
 for(let z=-50;z<50;z+=9)quad(...(s>0?[[61.06,2,z+6],[61.06,2,z],[61.06,6,z],[61.06,6,z+6]]:[[-61.06,2,z],[-61.06,2,z+6],[-61.06,6,z+6],[-61.06,6,z]]),[.9,.62,.3],1);
}
// grastalud en schermgevel achter het publiek
for(let r=0;r<12;r++)box(-35,0,53+r*1.05,35,.6+r*.5,54.05+r*1.05,[.42,.5,.6]);
for(const z of [72,-64]){bar3([-64,16.3,z],[64,16.3,z],.6,DARK,0,1.1);for(let i=0;i<54;i++){const x=-64+i*2.42,o=Math.sin(i*.41+1)*1.1;bar3([x+o,z>0&&Math.abs(x)<36?3:0,z],[x-o*.5+.8,16.3,z+Math.sign(z)*1.4],.42,GOLD,0,.7)}}
for(const s of [-1,1])bar3([s*64,16.3,57],[s*64,16.3,72],.6,DARK,0,1.1);
// lichtmasten
for(const sx of [-1,1])for(const sz of [-1,1]){bar3([sx*68,0,sz*56],[sx*66,38,sz*53],.8,DARK);for(let i=0;i<4;i++)for(let j=0;j<3;j++){const p=[sx*65.6+(j-1)*.3*sx,37+j*1.35,sz*52+(i-1.5)*1.6];bar3(p,add(p,[-sx*.35,-.12,-sz*.2]),1.15,[1,1,1],4)}}
// podium, catwalk, B-podium
box(-21,0,-51,21,2,-37,BLACK);box(-2.2,0,-37,2.2,2,-13,BLACK);box(-5.5,0,-14,5.5,2,-5,BLACK);box(-13,2,-50,13,3.2,-44.5,BLACK);box(-3.2,3.2,-50,3.2,4.2,-45,BLACK);
const strip=(a,b)=>bar3(a,b,.12,[1,1,1],3,.2);strip([-21,1.9,-36.9],[-2.2,1.9,-36.9]);strip([2.2,1.9,-36.9],[21,1.9,-36.9]);for(const s of [-1,1]){strip([s*2.25,1.9,-37],[s*2.25,1.9,-14]);strip([s*5.55,1.9,-14],[s*5.55,1.9,-5]);strip([s*2.2,1.9,-14],[s*5.5,1.9,-14])}strip([-5.5,1.9,-4.9],[5.5,1.9,-4.9]);strip([-13,3.1,-44.4],[13,3.1,-44.4]);strip([-3.2,4.1,-44.9],[3.2,4.1,-44.9]);
for(const s of [-1,1]){ // reuzen-A's naast het podium
 const c=s*19.5;bar3([c-5.5,2,-46],[c,22,-48],1.1,GOLD,2,.7);bar3([c+5.5,2,-46],[c,22,-48],1.1,GOLD,2,.7);bar3([c-3.2,9.4,-46.7],[c+3.2,9.4,-46.7],.8,GOLD,2,.7);
 for(const x of [24.2,35.8])bar3([s*x,0,-50],[s*x,17,-50],.5,DARK);
}
for(const z of [-40,-47])for(const y of [17,18.3])bar3([-21,y,z],[21,y,z],.2,GREY);for(let x=-21;x<21;x+=2)for(const z of [-40,-47])bar3([x,17,z],[x+2,18.3,z],.1,GREY);
bar3([-21,18.55,-40],[21,18.55,-40],.5,SNOW,0,.3);box(-13,4.4,-52,13,16.8,-51.2,BLACK);box(-3.5,0,23,3.5,3,28,BLACK);box(-3.8,4.6,22.6,3.8,4.9,28.4,DARK);for(const x of [-3.4,3.4])for(const z of [23,28])bar3([x,3,z],[x,4.7,z],.2,GREY);
// kerstbomen: laag voor laag, met sneeuw op de takken en een spiraal van lampjes
const LAMP=[[1,.72,.3],[1,.2,.14],[.25,1,.45],[1,.93,.8],[.35,.65,1]];
function boom(x,z,y0,h,r,lagen,seg,lampen,maat,ster){bar3([x,y0,z],[x,y0+h*.14,z],r*.16,[.12,.07,.04]);
 for(let i=0;i<lagen;i++){const yb=y0+h*(.08+.9*i/lagen),yt=yb+h*.9/lagen*1.6,rb=r*(1-i/lagen),rt=rb*.3*(i<lagen-1?1:0);const q=(a,s,y)=>[x+Math.cos(a)*s,y,z+Math.sin(a)*s];
  for(let j=0;j<seg;j++){const a=j/seg*6.2832+i*.4,b=(j+1)/seg*6.2832+i*.4,zak=h*.012*(j%2?1:-1),m=.08+.2*((j*7+i*3)%5)/5,ym=mix(yb,yt,m),rm=mix(rb,rt,m),g=.75+.35*((j*5+i)%4)/4;
   quad(q(b,rm,ym),q(a,rm,ym),q(a,rt,yt),q(b,rt,yt),[.035*g,.25*g,.1*g]);quad(q(b,rb*1.02,yb-zak),q(a,rb*1.02,yb+zak),q(a,rm,ym),q(b,rm,ym),SNOW)}}
 for(let i=0;i<lampen;i++){const f=i/lampen,a=f*lagen*6.2832*1.15,s=r*(1-f)*1.02+maat*.4,y=y0+h*(.1+.86*f);box(x+Math.cos(a)*s-maat/2,y-maat/2,z+Math.sin(a)*s-maat/2,x+Math.cos(a)*s+maat/2,y+maat/2,z+Math.sin(a)*s+maat/2,LAMP[i%5],5+f*.96)}
 if(ster){const c=[x,y0+h+ster*.7,z],pt=i=>{const a=i*Math.PI/5+Math.PI/2,s=i%2?ster*.42:ster;return [c[0]+Math.cos(a)*s,c[1]+Math.sin(a)*s,z]};for(let i=0;i<10;i++)for(const d of [-.5,.5])quad([c[0],c[1],z+d],pt(i),pt(i+1),[c[0],c[1],z+d],[1,.75,.25],6.5)}}
boom(0,-70,0,43,14,11,26,460,.62,3.2);
for(const s of [-1,1]){boom(s*23.8,-38.8,0,8.5,2.5,6,14,70,.17,.55);
 // lichtslingers langs de dakranden
 for(let i=0;i<96;i++){const z=-57+i*1.2,y=17.5-.75*Math.abs(Math.sin(i*.3927));box(s*33.5-.11,y-.11,z-.11,s*33.5+.11,y+.11,z+.11,LAMP[i%5],5+(i%8)*.002)}}
for(let i=0;i<70;i++){const x=-41.4+i*1.2;if(Math.abs(x)<21)box(x-.1,16.75-.5*Math.abs(Math.sin(i*.45))-.1,-39.8,x+.1,16.75-.5*Math.abs(Math.sin(i*.45))+.1,-39.6,LAMP[i%5],5+(i%8)*.002)}
for(let i=0;i<260;i++){const a=rnd()*6.283,r=120+rnd()*260,x=Math.cos(a)*r,z=Math.sin(a)*r,h=3+rnd()*6;if(i%2)boom(x,z,0,h*1.9,h*.6,4,7,0,0,0);else{box(x-4,0,z-4,x+4,h,z+4,[.05,.05,.07]);box(x-4.3,h,z-4.3,x+4.3,h+.5,z+4.3,SNOW);box(x-.6,h*.5,z+4,x+.6,h*.5+1,z+4.1,[1,.7,.35],1)}}

function vbo(d,u=gl.STATIC_DRAW){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,u);return b}
function vao(list){const a=gl.createVertexArray();gl.bindVertexArray(a);for(const [b,loc,n,stride,off,div] of list){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,off*4);if(div)gl.vertexAttribDivisor(loc,div)}gl.bindVertexArray(null);return a}
const mesh=vbo(new Float32Array(V)),meshN=V.length/10,meshA=vao([[mesh,0,3,10,0],[mesh,1,3,10,3],[mesh,2,3,10,6],[mesh,3,1,10,9]]);
const one=vbo(new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]));
const gr=[];for(let y=0;y<12;y++)for(let x=0;x<10;x++){const a=x/10,b=(x+1)/10,c=y/12,d=(y+1)/12;gr.push(a,c,b,c,b,d,a,c,b,d,a,d)}const grid=vbo(new Float32Array(gr)),gridA=vao([[grid,0,2,2,0]]),gridN=gr.length/2;
// publiek in willekeurige volgorde, zodat minder publiek ook gelijkmatig verdeeld is
const ppl=[];const person=(x,y,z)=>ppl.push([x,y,z,rnd(),rnd(),rnd(),rnd()]);
for(let z=-35.5;z<50.5;z+=.92)for(let x=-33;x<=33;x+=.92){const a=x+(rnd()-.5)*.5,b=z+(rnd()-.5)*.5;if(Math.abs(a)<3.1&&b<-12||Math.abs(a)<6.6&&b<-3.8||Math.abs(a)<4.4&&b>22&&b<29.2)continue;person(a,0,b)}
for(const s of [-1,1])for(let r=0;r<20;r++)for(let z=-41;z<52;z+=.68){if((z+52)%13<1.4||rnd()<.05)continue;person(s*(37.35+r*.95),.9+r*.56,z+rnd()*.2)}
for(let r=0;r<12;r++)for(let x=-34;x<34;x+=.8)if(rnd()>.12)person(x+rnd()*.3,.6+r*.5,53.5+r*1.05);
for(let i=ppl.length-1;i>0;i--){const j=rnd()*(i+1)|0;[ppl[i],ppl[j]]=[ppl[j],ppl[i]]}
const pb=vbo(new Float32Array(ppl.flat())),crowdA=vao([[one,0,2,2,0],[pb,1,3,7,0,1],[pb,2,4,7,3,1]]),bandA=vao([[pb,1,3,7,0],[pb,2,4,7,3]]);
const sd=new Float32Array(2400*4);for(let i=0;i<sd.length;i++)sd[i]=rnd();const partA=vao([[vbo(sd),0,4,4,0]]);
const beamData=new Float32Array(90*11),beamB=vbo(beamData,gl.DYNAMIC_DRAW),beamA=vao([[one,0,2,2,0],[beamB,1,3,11,0,1],[beamB,2,4,11,3,1],[beamB,3,4,11,7,1]]);

/* ---------- texturen ---------- */
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function upload(t,src,mip=true){gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);if(mip)gl.generateMipmap(gl.TEXTURE_2D)}
function tex(src,wrap=gl.CLAMP_TO_EDGE){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);upload(t,src);return t}
const atlas=(()=>{const c=canvas(1024,512),g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';
 for(let i=0;i<8;i++)for(let up=0;up<2;up++){g.save();g.beginPath();g.rect(i*128,up*256,128,256);g.clip();g.translate(i*128+64,up*256);
  const l=(pts,w,col)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=2)g.lineTo(pts[k],pts[k+1]);g.stroke()},R='#f00',Gr='#0f0',B='#00f',f=i%2?1:-1;
  l([-10,190,-12,256],17,B);l([10,190,12,256],17,B);g.fillStyle=R;g.beginPath();g.roundRect(-25,112,50,86,14);g.fill();
  if(up){const p=[[-22,122,-38,84,-30,36,22,122,38,84,30,36],[-22,122,-36,90,-10,52,22,122,36,90,10,52],[-22,122,-44,80,-46,30,22,124,34,156,26,180],[-22,124,-34,156,-26,180,22,122,40,80,42,30]][i%4];l(p.slice(0,4),14,R);l(p.slice(2,6),10,Gr);l(p.slice(6,10),14,R);l(p.slice(8,12),10,Gr);if(i===4){g.fillStyle=R;g.fillRect(-46,22,92,20)}}
  else{l([-22,124,-32,158],14,R);l([-32,158,-24,186],10,Gr);l([22,124,32,158],14,R);l([32,158,24,186],10,Gr)}
  g.fillStyle=Gr;g.fillRect(-6,98,12,18);g.beginPath();g.ellipse(0,84,16,20,0,0,7);g.fill();g.fillStyle=B;g.beginPath();
  if(i%4===1){g.ellipse(0,78,19,20,0,Math.PI,0);g.rect(-19,78,7,40);g.rect(12,78,7,40)}else if(i%2===0){g.fillStyle=R;g.moveTo(-20,76);g.quadraticCurveTo(-12,34,14,40);g.quadraticCurveTo(22,50,20,76);g.fill();g.fillStyle='#fff';g.beginPath();g.roundRect(-22,68,44,11,5);g.roundRect(12,34,14,14,7)}else if(i%4===3){g.ellipse(0,74,19,13,0,Math.PI,0);g.rect(Math.min(0,24*f),70,24,5)}else g.ellipse(0,78,17.5,17,0,Math.PI,0);g.fill();g.restore()}
 return tex(c)})();
const flagTex=(()=>{const c=canvas(1024,256),g=c.getContext('2d'),W=[['#efa242','#17110a','AA'],['#c01818','#fff','ICT'],['#14161f','#efa242','DESIGN'],['#fff','#c01818','TER AA']];W.forEach(([b,f,t],i)=>{g.fillStyle=b;g.fillRect(i*256,0,256,256);g.fillStyle=f;g.font='italic 900 '+(t.length>3?58:120)+'px Segoe UI,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,i*256+128,132)});return tex(c)})();
const ribTex=(()=>{const c=canvas(4096,64),g=c.getContext('2d');g.fillStyle='#0b0704';g.fillRect(0,0,4096,64);g.font='italic 800 44px Segoe UI,sans-serif';g.textBaseline='middle';['FIJNE FEESTDAGEN','STEEK DE LICHTJES AAN','ICT & DESIGN COLLEGE','THE AA-TEAM LIVE','TER AA HELMOND','OP NAAR 2027'].forEach((t,i)=>{g.fillStyle=i%2?'#fff':'#ffa83d';g.fillText(t,20+i*683,34)});return tex(c,gl.REPEAT)})();
const logo=new Image(),scr=canvas(1024,480),sg=scr.getContext('2d'),scrT=tex(scr),side=canvas(512,384),dg=side.getContext('2d'),sideT=tex(side);
