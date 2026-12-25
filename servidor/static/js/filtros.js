/* Filtros: um programa WebGL por camera, no aparelho. O mesmo codigo desenha o visor, a foto grande e o video,
   entao o que se ve e o que sai. Medidas de grao, linha e borrao sao fracoes da imagem, nunca pixels da tela. */
import { DEZESSEIS, paletasDe } from './cameras.js';
import { escrevePontos, pontos } from './pontos.js';

const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const BASE = `precision highp float;varying vec2 v;
uniform sampler2D uTex,uSobre,uMem,uExtra;uniform float uTemMem;uniform vec2 uRes;uniform vec4 uCorte;uniform float uT,uMix,uGrao,uSem,uTemSobre,uEv;uniform vec3 uPal[4];
float asp(){return uRes.x/uRes.y;}
vec3 am(vec2 p){vec3 c=texture2D(uTex,uCorte.xy+clamp(p,.001,.999)*uCorte.zw).rgb;if(uEv==1.)return c;c*=uEv;
 return uEv>1.?mix(c,1.-.22*exp(-(c-.78)/.22),step(.78,c)):c;}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float luz(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 bor(vec2 p,float r){vec2 q=vec2(r/asp(),r);return (am(p+q*vec2(1,0))+am(p-q*vec2(1,0))+am(p+q*vec2(0,1))+am(p-q*vec2(0,1))
 +am(p+q*vec2(.7,.7))+am(p-q*vec2(.7,.7))+am(p+q*vec2(.7,-.7))+am(p-q*vec2(.7,-.7)))*.125;}
vec3 mol(vec2 p,float r){return am(p)*.25+bor(p,r)*.75;}
float vin(vec2 p,float a,float b){vec2 d=(p-.5)*vec2(min(asp(),1.4),min(1./asp(),1.4));return 1.-smoothstep(a,b,length(d));}
vec3 curva(vec3 c,float k){return mix(c,c*c*(3.-2.*c),k);}
float grao(vec2 p,float n,float quadro){vec2 q=p*vec2(asp(),1.)*n+quadro*vec2(37.1,17.7);return (ru(q)+ru(q*2.1+9.)-1.);}
vec3 vaza(vec2 p,float s,float forca){float lado=h(vec2(s,3.))<.5?p.x:1.-p.x;float y=p.y*.8+h(vec2(s,5.))*3.;
 float l=smoothstep(.34+.12*ru(vec2(y*2.4,s*9.)),0.,lado)*(.45+.55*ru(vec2(y*1.7,s*4.)));return vec3(1.,.42,.12)*l*forca;}
vec4 sob(vec2 p){return uTemSobre>.5?texture2D(uSobre,p):vec4(0.);}
`;
const FIM = `void main(){vec3 o=am(v);vec3 c=mix(o,rev(v),uMix);vec4 s=sob(v);gl_FragColor=vec4(mix(clamp(c+gr(v)*uGrao,0.,1.),s.rgb,s.a),1.);}`;

const REV = {
  solara: `vec3 rev(vec2 p){vec3 c=am(p),b=bor(p,.012);c+=smoothstep(.6,1.,luz(b))*vec3(.13,.045,.0);
   c=pow(max(c,0.),vec3(.9,.97,1.1));c=curva(c,.45);float l=luz(c);c=mix(vec3(l),c,1.14);
   c+=mix(vec3(-.012,.012,.03),vec3(.05,.022,-.055),smoothstep(.1,.8,l));c=c*vec3(.95,.93,.88)+vec3(.045,.032,.028);
   c*=mix(.74,1.,vin(p,.3,.86));if(h(vec2(uSem,1.))<.3)c+=vaza(p,uSem,.6)*(1.-c*.6);return c;}
   vec3 gr(vec2 p){float l=luz(am(p));return vec3(grao(p,560.,floor(uT*18.)))*.2*(1.1-l);}`,
  nocta: `vec3 rev(vec2 p){vec3 c=am(p),b=bor(p,.006);float l=dot(c,vec3(.44,.46,.1)),m=dot(b,vec3(.44,.46,.1));l+=(l-m)*.55;
   l=pow(clamp(l,0.,1.),1.06);l=mix(l,l*l*(3.-2.*l),.82);l=l*.97+.012;l*=mix(.62,1.,vin(p,.28,.84));return vec3(l,l*.995,l*.98);}
   vec3 gr(vec2 p){float l=luz(am(p));return vec3(grao(p,430.,floor(uT*18.)))*.3*(1.15-l);}`,
  festa: `vec3 rev(vec2 p){vec2 d=p-.5;float r=dot(d,d);vec2 q=.5+d*(1.-.06*r);float f=smoothstep(.1,.5,r);
   vec3 c=vec3(am(q+d*.012*r*3.).r,am(q).g,am(q-d*.012*r*3.).b);c=mix(c,bor(q,.009),f*.85);
   c=curva(c,.75);float l=luz(c);c=mix(vec3(l),c,1.32);c+=mix(vec3(-.03,.035,.03),vec3(.05,.02,-.045),smoothstep(.12,.75,l));
   c=c*vec3(.97,.96,.9)+vec3(.02,.03,.03);c*=mix(.36,1.,vin(p,.24,.8));if(h(vec2(uSem,1.))<.5)c+=vaza(p,uSem,.85)*(1.-c*.5);return c;}
   vec3 gr(vec2 p){float l=luz(am(p));return (vec3(grao(p,400.,floor(uT*18.)))+vec3(.35,-.1,.3)*grao(p+3.,260.,floor(uT*18.)))*.21*(1.15-l);}`,
  instanta: `vec3 rev(vec2 p){vec3 c=mix(am(p),bor(p,.006),.6);c+=smoothstep(.55,1.,luz(bor(p,.03)))*.07;float l=luz(c);c=mix(vec3(l),c,.74);
   c=c*.76+.15;c+=mix(vec3(-.03,.03,.045),vec3(.07,.045,-.035),smoothstep(.15,.8,l));float n=ru(p*2.3+uSem*20.);c+=(n-.5)*vec3(.05,.02,-.05);
   c*=mix(.8,1.,vin(p,.34,.78));return c;}
   vec3 gr(vec2 p){return vec3(grao(p,330.,floor(uT*12.)))*.15;}`,
  ciberlux: `vec3 rev(vec2 p){vec2 g=vec2(asp(),1.)*768.;vec2 q=(floor(p*g)+.5)/g;vec3 c=am(q),b=bor(q,.0045);c+=(c-b)*1.5;
   vec2 k=vec2(asp(),1.)*96.;vec3 cr=am((floor(p*k)+.5)/k);float lc=luz(c);c=mix(c,vec3(lc)+(cr-vec3(luz(cr))),.45);
   c=(c-.5)*1.2+.565;c=mix(vec3(luz(c)),c,1.2)*vec3(.96,1.,1.07);c+=smoothstep(.82,1.,luz(b))*.22;return clamp(c,0.,1.);}
   vec3 gr(vec2 p){vec2 g=floor(p*vec2(asp(),1.)*420.);float q=floor(uT*24.);float s=1.15-luz(am(p));return (vec3(h(g+q),h(g+q+7.),h(g+q+13.))-.5)*.2*s;}`,
  fitacam: `vec2 tre(vec2 p){float q=floor(uT*30.),l=floor(p.y*240.);float x=(h(vec2(l,q))-.5)*.0035+(ru(vec2(p.y*7.,uT*1.6))-.5)*.006;
    float t=smoothstep(.955,.985,p.y);x+=t*(ru(vec2(l*.7,q))-.35)*.09;return vec2(p.x+x*uMix,p.y);}
   vec3 yiq(vec3 c){return vec3(luz(c),dot(c,vec3(.596,-.274,-.322)),dot(c,vec3(.211,-.523,.312)));}
   vec3 rgb(vec3 y){return vec3(y.x+.956*y.y+.621*y.z,y.x-.272*y.y-.647*y.z,y.x-1.106*y.y+1.703*y.z);}
   vec3 fo(vec2 p){vec3 c=am(p);vec4 s=sob(p);return mix(c,s.rgb,s.a);}
   vec3 rev(vec2 p){vec2 q=tre(p);q.y=(floor(q.y*480.)+.5)/480.;float d=.0022;vec3 a=yiq(fo(q)),b=yiq(fo(q-vec2(d,0))),e=yiq(fo(q+vec2(d,0)));
    float y=a.x*.5+b.x*.25+e.x*.25;y+=(a.x-yiq(fo(q-vec2(.007,0))).x)*.35;vec2 cr=vec2(0.);for(int i=0;i<6;i++)cr+=yiq(fo(q-vec2(float(i)*.0045-.004,0.))).yz;cr/=6.;
    vec3 c=rgb(vec3(y,cr*1.25));c=c*.88+.06;c*=.93+.07*sin(p.y*480.*3.14159);c+=vec3(.012,-.004,.03);
    float t=smoothstep(.955,.985,p.y),q2=floor(uT*30.);c=mix(c,vec3(h(vec2(floor(p.x*160.),floor(p.y*240.)+q2))),t*.5);
    float risco=step(.9994,h(vec2(floor(p.y*240.),q2)))*step(.62,ru(vec2(p.x*9.,q2)));c+=risco*.5;return c*mix(.8,1.,vin(p,.4,.9));}
   vec3 gr(vec2 p){float q=floor(uT*30.);vec2 g=vec2(floor(p.x*210.),floor(p.y*480.));return (vec3(h(g+q))-.5)*.17+(vec3(h(g+q+5.),h(g+q+9.),h(g+q+2.))-.5)*.07;}`,
  bobina: `vec3 rev(vec2 p){float q=floor(uT*18.);vec2 j=(vec2(h(vec2(q,1.)),h(vec2(q,2.)))-.5)*vec2(.0035,.006);vec2 s=p+j;
    vec3 c=mix(am(s),bor(s,.006),.55);c+=smoothstep(.6,1.,luz(bor(s,.02)))*vec3(.12,.06,.02);c=curva(c,.55);float l=luz(c);c=mix(vec3(l),c,.9);
    c=c*vec3(1.04,.94,.74)+vec3(.05,.028,.012);c*=.93+.1*h(vec2(q,4.));c*=mix(.4,1.,vin(p,.26,.76));
    for(int i=0;i<3;i++){float f=float(i);vec2 o=vec2(h(vec2(q,10.+f)),h(vec2(q,20.+f)));float e=length((p-o)*vec2(asp(),1.)+vec2(ru(p*60.)-.5)*.012);
     if(h(vec2(q,30.+f))<.45)c=mix(c,vec3(f<1.5?.05:.92),smoothstep(.007,.003,e)*.8);}
    float rx=.2+.6*h(vec2(floor(uT*.7),8.));c+=smoothstep(.0014,.0,abs(p.x-rx-(ru(vec2(p.y*3.,q))-.5)*.004))*.16*step(.5,h(vec2(floor(uT*3.),9.)));
    vec2 b=abs(p+j*.6-.5)*vec2(asp(),1.)-vec2(asp(),1.)*.5+vec2(.075);float bd=length(max(b,0.))-.055;return c*smoothstep(.006,-.004,bd);}
   vec3 gr(vec2 p){float l=luz(am(p));return vec3(grao(p,230.,floor(uT*18.)),grao(p+5.,230.,floor(uT*18.)),grao(p+9.,230.,floor(uT*18.)))*.25*(1.1-l);}`,
  pixelito: `float ba(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
   vec3 rev(vec2 p){vec2 g=vec2(128.,112.),c=floor(p*g);vec2 u=1./g;float l=0.;for(int y=0;y<3;y++)for(int x=0;x<3;x++)l+=luz(am((c+(vec2(x,y)+.5)/3.)*u));l/=9.;
    float m=luz((am((c+vec2(-1.,.5))*u)+am((c+vec2(2.,.5))*u)+am((c+vec2(.5,-1.))*u)+am((c+vec2(.5,2.))*u))*.25);l+=(l-m)*.8;
    l=(l-.5)*mix(.9,2.3,uMix)+.52;float d=ba(.25*c)*.0625+ba(.5*c)*.25+ba(c);l=clamp(l,0.,1.)*3.+d-.5;
    return l<.5?uPal[0]:l<1.5?uPal[1]:l<2.5?uPal[2]:uPal[3];}`,
  lambe: `float lz(vec3 c){return dot(c,vec3(.17,.5,.33));}
   vec3 rev(vec2 p){vec2 d=p-.5;float r=dot(d,d);vec3 c=mix(am(p),bor(p,.012),smoothstep(.05,.4,r));float l=lz(c);l+=smoothstep(.55,1.,lz(bor(p,.022)))*.08;
    l=mix(l,l*l*(3.-2.*l),.4)*.86+.07;l*=mix(.66,1.,vin(p,.3,.82));l+=(ru(p*2.6+uSem*30.)-.5)*.07;
    vec2 pg=p*vec2(asp(),1.)*60.,pc=floor(pg)+floor(uSem*90.);float po=step(.986,h(pc))*smoothstep(.12,.05,length(fract(pg)-.3-.4*vec2(h(pc+1.),h(pc+2.))));l=mix(l,.92,po*.7);return vec3(l*1.02+.012,l*.985+.006,l*.92);}
   vec3 gr(vec2 p){return vec3(grao(p,380.,floor(uT*18.)))*.2*(1.1-luz(am(p)));}`,
  lunar: `vec3 rev(vec2 p){vec3 c=am(p),b=bor(p,.0035);c+=(c-b)*.8;c=curva(clamp(c,0.,1.),.9);float l=luz(c);c=mix(vec3(l),c,.9);
    c=max(c-.04,0.)*1.09;c*=vec3(1.,.995,1.02);c+=smoothstep(.72,1.,luz(bor(p,.04)))*vec3(.05,.055,.075);return c*mix(.82,1.,vin(p,.42,.82));}
   vec3 gr(vec2 p){return vec3(grao(p,680.,floor(uT*18.)))*.17*(1.1-luz(am(p)));}`,
  ferrotipo: `vec3 rev(vec2 p){vec2 d=p-.5;float r=dot(d,d);vec3 c=mix(am(p),bor(p,.017),smoothstep(.02,.32,r));
    float l=dot(c,vec3(.03,.17,.8));l=pow(clamp(l*1.1,0.,1.),1.12);l=mix(l,l*l*(3.-2.*l),.5)*.84+.03;
    float f=ru(vec2(p.x*3.+uSem*9.,p.y*1.3))*.5+ru(vec2(p.x*15.,p.y*2.2+uSem*5.))*.5;l*=.84+.3*f;
    vec2 q=min(p,1.-p)*vec2(asp(),1.);float b=min(q.x,q.y)-.014-.05*ru(p*vec2(5.,6.)+uSem*20.)-.014*ru(p*38.);
    float m=smoothstep(-.01,.02,b);l=mix(.05,l,m)+(smoothstep(0.,.012,b)-smoothstep(.012,.04,b))*.13;
    vec2 g=p*vec2(asp(),1.);vec2 ce=floor(g*46.)+floor(uSem*70.);float pt=step(.985,h(ce))*smoothstep(.16,.07,length(fract(g*46.)-.3-.4*vec2(h(ce+1.),h(ce+2.))));l=mix(l,.05,pt*.75);
    float rx=abs(p.x-.2-.6*h(vec2(uSem,7.))-p.y*.12*(h(vec2(uSem,8.))-.5));l+=smoothstep(.0016,.0004,rx)*.14*step(.35,ru(vec2(p.y*9.,uSem*6.)));
    return mix(vec3(.085,.065,.055),vec3(.9,.865,.79),clamp(l,0.,1.));}
   vec3 gr(vec2 p){return vec3(grao(p,520.,1.))*.12;}`,
  fecula: `vec3 rev(vec2 p){vec3 c=mix(am(p),bor(p,.007),.6);float l=luz(c);c=clamp(mix(vec3(l),c,1.55),0.,1.);c=curva(c,.3);
    vec2 g=p*vec2(asp(),1.)*500.;g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g);float k=h(i+3.);k=mix(k,h(floor(i*.5)+11.),step(.72,h(i+9.)));
    vec3 f=k<.34?vec3(1.,.4,.13):k<.68?vec3(.26,.9,.28):vec3(.42,.32,1.);float v=dot(c,f)/dot(f,vec3(1.));float e=length(fract(g)-.5);
    vec3 pt=f*v*1.62*mix(1.14,.72,smoothstep(.3,.68,e));vec3 s=mix(c*.8+.04,pt,.26+.62*uGrao);
    s=s*vec3(1.05,.985,.88)+vec3(.03,.018,.012);s*=mix(.55,1.,vin(p,.3,.8));
    vec2 q=min(p,1.-p)*vec2(asp(),1.);float b=min(q.x,q.y)-.013-.006*ru(p*22.);return mix(vec3(.03,.028,.026),s,smoothstep(-.002,.004,b));}
   vec3 gr(vec2 p){return vec3(0.);}`,
  disquete: `vec3 rev(vec2 p){vec2 g=vec2(640.,480.);vec2 i=floor(p*g);i.y=floor(i.y*.5)*2.;vec2 q=(i+.5)/g;vec3 c=am(q);
    c+=(c-(am(q+vec2(1.6,0.)/g)+am(q-vec2(1.6,0.)/g))*.5)*1.1;vec2 o=floor(i/8.)*8.;
    vec3 m=(am((o+2.)/g)+am((o+vec2(6.,2.))/g)+am((o+vec2(2.,6.))/g)+am((o+6.)/g))*.25;float d=luz(c)-luz(m);
    float y=luz(m)+mix(d,floor(d/.09+.5)*.09,.72);vec3 cr=am((floor(i/16.)*16.+8.)/g);c=vec3(y)+(cr-luz(cr))*1.2;
    c=(c-.5)*1.14+.53;c*=vec3(.97,1.015,1.);c+=smoothstep(.8,1.,y)*.14;return clamp(c,0.,1.);}
   vec3 gr(vec2 p){vec2 g=floor(p*vec2(320.,240.));float q=floor(uT*24.);return (vec3(h(g+q),h(g+q+7.),h(g+q+13.))-.5)*.16*(1.15-luz(am(p)));}`,
  cassete: `float pv(vec2 q){return (luz(am(q+vec2(.0025,.003)))+luz(am(q+vec2(-.0025,.003)))+luz(am(q+vec2(.0025,-.003)))+luz(am(q-vec2(.0025,.003))))*.25;}
   vec3 rev(vec2 p){vec2 s=(p-.5)*1.13+.5;float dt=smoothstep(0.,.012,min(min(s.x,1.-s.x),min(s.y,1.-s.y)));vec2 g=vec2(120.,90.);float q=floor(uT*15.);
    float li=floor(s.y*g.y);float y=(li+.5)/g.y;float x=s.x+(h(vec2(li,q))-.5)*.007+(ru(vec2(s.y*5.,uT*2.))-.5)*.008;
    float xc=(floor(x*g.x)+.5)/g.x;float a=mix(pv(vec2(x,y)),pv(vec2(xc,y)),.55);float fa=pv(vec2(x-.022,y));float l=a+(a-fa)*.55;
    l=(l-.5)*1.65+.5;l=floor(clamp(l,0.,1.)*20.+.5)/20.;l*=.86+.14*smoothstep(0.,.35,.5-abs(fract(s.y*g.y)-.5));
    float su=step(.988,h(vec2(li,q+3.)))*step(.45,ru(vec2(s.x*7.,q+li)));l=mix(l,.92,su*.7);l=clamp(l,0.,1.)*.9+.05;return vec3(l*.96,l*.985,l*1.02)*dt+.012;}
   vec3 gr(vec2 p){float q=floor(uT*15.);vec2 s=(p-.5)*1.13+.5;float d=step(0.,min(min(s.x,1.-s.x),min(s.y,1.-s.y)));return (vec3(h(floor(s*vec2(120.,90.))+q))-.5)*.26*d;}`,
  estudio: `vec3 rev(vec2 p){float q=floor(uT*30.);vec2 s=vec2(p.x+(h(vec2(floor(p.y*240.),q))-.5)*.0014,p.y);float d=.0024;
    vec3 c=vec3(am(s+vec2(d,.0008)).r,am(s).g,am(s-vec2(d,-.0008)).b);c=mix(c,bor(s,.006),.55);float lc=luz(c);
    c+=smoothstep(.68,1.,luz(bor(s,.022)))*vec3(.24,.17,.21);c-=smoothstep(.62,.95,luz(bor(s,.055)))*(1.-smoothstep(.55,.85,lc))*.2;
    float l=luz(c);c=mix(vec3(l),c,1.28);c=curva(clamp(c,0.,1.),.25)*vec3(1.05,.965,.96)+vec3(.045,.028,.04);c*=.965+.035*sin(p.y*480.*3.14159);
    if(uTemMem>.5){vec3 m=texture2D(uMem,vec2(p.x,uTemMem>1.5?p.y:1.-p.y)).rgb;float k=smoothstep(.46,.84,luz(m));c=max(c,m*mix(vec3(.62),vec3(.968,.945,.93),k));}
    return c*mix(.78,1.,vin(p,.38,.86));}
   vec3 gr(vec2 p){float q=floor(uT*30.);vec2 g=vec2(floor(p.x*300.),floor(p.y*480.));return (vec3(h(g+q))-.5)*.13;}`,
  cartucho: `uniform vec3 uCores[16];float ba(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
   vec3 rev(vec2 p){vec2 g=vec2(128.),i=floor(p*g),u=1./g;vec3 c=vec3(0.);for(int y=0;y<3;y++)for(int x=0;x<3;x++)c+=am((i+(vec2(x,y)+.5)/3.)*u);c/=9.;
    float l=luz(c);c=clamp(mix(vec3(l),c,1.2+.6*uMix),0.,1.);c=(c-.5)*mix(.85,1.45,uMix)+.5;c+=(ba(.5*i)*.25+ba(i)-.47)*.4*uGrao;
    float m=9.;vec3 r=c;for(int k=0;k<16;k++){vec3 q=uCores[k],e=q-c;float t=dot(e*e,vec3(.3,.5,.2));if(t<m){m=t;r=q;}}return r;}`,
  astigmatica: `vec3 rev(vec2 p){vec3 c=am(p);vec3 s=texture2D(uExtra,vec2(p.x,1.-p.y)).rgb;s=1.-exp(-s*1.35);float lc=luz(c);c=mix(vec3(lc),c,1.06)*.96;
    vec3 b=bor(p,.018);c+=b*smoothstep(.5,1.,luz(b))*.16;return c+s*(1.-.55*clamp(c,0.,1.));}
   vec3 gr(vec2 p){return vec3(grao(p,520.,floor(uT*18.)))*.17*(1.05-luz(am(p)));}`,
  cordel: `float l4(vec2 p,float e){vec2 q=vec2(e/asp(),e);return luz(am(p+q)+am(p-q)+am(p+q*vec2(1,-1))+am(p-q*vec2(1,-1)))*.25;}
   vec3 rev(vec2 p){vec2 q=p*vec2(asp(),1.);p+=(vec2(ru(q*40.),ru(q*40.+9.))-.5)*.004;float e=.0045,l=l4(p,.004)*.6+luz(am(p))*.4;l=clamp(l+(.5-uMix)*.36,0.,1.);
    float m=length(vec2(l4(p+vec2(e/asp(),0.),.0025)-l4(p-vec2(e/asp(),0.),.0025),l4(p+vec2(0.,e),.0025)-l4(p-vec2(0.,e),.0025)));
    float an=.5+floor(ru(q*4.+uSem*9.)*3.)*.6,li=abs(fract((q.x*cos(an)+q.y*sin(an))*52.+ru(q*24.)*.55)-.5)*2.,t=mix(.05,.95,smoothstep(.12,.72,l));
    float k=smoothstep(-.12,.12,li-t);k=max(k,1.-smoothstep(.12,.2,l));k*=1.-smoothstep(.66,.74,l);k=max(k,smoothstep(.12,.21,m));k*=.92+.08*ru(q*160.);k*=1.-.5*step(.93,ru(q*300.));
    return mix(uPal[0]*(.985+.03*ru(q*260.)),uPal[1],k);}`,
  datilografa: `uniform vec2 uCel;
   vec3 rev(vec2 p){vec2 g=p*uCel,i=floor(g),f=fract(g),c0=(i+.5)/uCel,u=.27/uCel;vec3 c=(am(c0+u)+am(c0-u)+am(c0+u*vec2(1,-1))+am(c0-u*vec2(1,-1)))*.25;
    float l=luz(c);l+=(l-luz(bor(c0,.035)))*.9;l=clamp((l-.5)*1.3+.53,0.,1.);float k=clamp(floor(pow(1.-l,.92)*31.+.5+(h(i)-.5)*.35),0.,31.);
    vec2 bo=min(i,uCel-1.-i);if(bo.x<2.||bo.y<1.)k=0.;f=(f-.5)*1.04+.5+(vec2(h(i+5.),h(i+8.))-.5)*vec2(.12,.1);float den=step(0.,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
    float t=texture2D(uExtra,(vec2(mod(k,8.),floor(k/8.))+clamp(f,.02,.98))/vec2(8.,4.)).r*den;vec2 q=p*vec2(asp(),1.);
    float fo=mix(.62,1.,uMix)*(1.-uGrao*(.55*h(i+13.)+.3*ru(q*180.)));float ve=step(c.g*1.75,c.r)*step(c.b*1.5,c.r)*step(.26,c.r);
    vec3 pa=vec3(.957,.925,.855)*(.985+.025*ru(q*240.));return mix(pa,mix(vec3(.085,.075,.095),vec3(.7,.13,.1),ve),clamp(t*fo*1.15,0.,1.));}`,
  /* pontilhado termico: cada ponto da cabeca de impressao acende ou nao. O sorteio e fixo (ruido de gradiente intercalado) */
  cupom: `vec3 rev(vec2 p){vec2 g=vec2(288.),i=floor(p*g),c=(i+.5)/g,u=.25/g;float l=luz(am(c+u)+am(c-u)+am(c+u*vec2(1,-1))+am(c-u*vec2(1,-1)))*.25;l+=(l-luz(bor(c,.016)))*1.1;
    l=(l-.5)*mix(.75,1.6,uMix)+.57;float d=fract(52.9829189*fract(dot(i,vec2(.06711056,.00583715))));float k=step(l,d*.94+.03);
    float ve=step(1.-.022*uGrao,h(vec2(i.x,uSem*90.)));k*=1.-ve;k*=1.-uGrao*.55*smoothstep(.45,.8,ru(vec2(p.x*5.+uSem*9.,p.y*2.5)))*step(.35,h(i+7.));k*=1.-uGrao*.5*step(.93,h(vec2(i.y,uSem*70.)));
    return mix(uPal[0],uPal[1],k*(.86+.14*sin(i.y*.5)));}`,
  /* furo de agulha: sem lente (tudo mole), papel curvado dentro da lata e exposicao longa (soma com o quadro anterior) */
  lata: `vec3 rev(vec2 p){vec2 d=(p-.5)*2.,z=vec2(d.x*(1.-.1*d.y*d.y),d.y*(1.+.32*d.x*d.x)*.94)*.5+.5;float r=length(d),b=.0045+.006*r*r;vec3 c=am(z)*.12+bor(z,b*.6)*.4+bor(z,b*1.3)*.48;
    float l=dot(c,vec3(.12,.4,.48));l=pow(clamp(l,0.,1.),.86);l=mix(l,l*l*(3.-2.*l),.75);l*=smoothstep(1.36,.45,length(d*vec2(.92,1.)));l=l*.93+.03;
    l+=(ru(p*430.)+ru(p*900.)-1.)*.16*uGrao;l+=smoothstep(.996,1.,ru(vec2(p.x*260.+uSem*50.,p.y*3.)))*.35*uGrao;
    float bo=step(.985,max(abs(d.x+.012*ru(p*9.+uSem*5.)),abs(d.y+.012*ru(p.yx*9.))));l=mix(l,.03,bo);vec3 s=vec3(l,l*.985,l*.95);
    if(uTemMem>.5){vec3 m=texture2D(uMem,vec2(p.x,uTemMem>1.5?p.y:1.-p.y)).rgb;s=mix(m,clamp(s,0.,1.),exp2(-1.-3.6*uMix));s+=(h(floor(p*uRes)+floor(fract(uT)*977.))-.5)/255.;}return s;}`,
  flip: `vec3 rev(vec2 p){vec2 g=vec2(asp(),1.)*(asp()<1.?320.:240.),i=floor(p*g),q=(i+.5)/g;float e=1./g.y;vec3 c=am(q)*.6+bor(q,e*1.1)*.4;float l=luz(c),m=luz(bor(q,e*2.2));l+=(l-m)*1.5;
    vec2 o=floor(i/8.);vec3 k=(bor((o*8.+4.)/g,e*3.6)+bor((o*8.+vec2(7.,4.))/g,e*4.6))*.5,cr=k-luz(k);l=clamp((l-.5)*1.2+.55,0.,1.);l=floor(l*30.+(h(o*7.3)-.5)*.9+.5)/30.;
    c=l+cr*.9;c=c*.93+.045;c+=vec3(.035,-.012,.06)*(1.-l)+vec3(.02,.015,-.02)*l;c+=smoothstep(.8,1.,m)*.14;return c*mix(.8,1.,vin(p,.35,.85));}
   vec3 gr(vec2 p){vec2 g=vec2(asp(),1.)*(asp()<1.?320.:240.);float q=floor(uT*15.);vec2 i=floor(p*g);return (vec3(h(i+q),h(i+q+7.),h(i+q+13.))*.6+h(i+q+3.)*.4-.5)*.24*(1.15-luz(am(p)));}`,
  /* imagem mandada por som: 256 linhas, cor desencontrada, linhas que escorregam e faixas de chiado */
  radio: `vec3 rev(vec2 p){vec2 g=vec2(320.,256.);float q=floor(uT*7.),y=floor(p.y*g.y),li=h(vec2(y,q)),de=(li-.5)*.005*uGrao+step(1.-.05*uGrao,li)*(h(vec2(y,q+8.))-.5)*.06+(p.y-.5)*.016;
    vec2 i=vec2((floor(p.x*g.x)+.5)/g.x+de,(y+.5)/g.y);vec3 c=vec3(am(i+vec2(.004,0.)).r,am(i).g,am(i-vec2(.005,0.)).b);c+=(am(i)-bor(i,.007))*.5;float l=luz(c);c=(mix(vec3(l),c,1.25)-.5)*1.1+.5;
    float x=floor(p.x*160.),fa=smoothstep(.035,0.,abs(p.y-fract(uT*.11+uSem)))*step(.25,uGrao);vec3 z=vec3(h(vec2(x,y+q)),h(vec2(x+7.,y+q)),h(vec2(x,y+q+7.)))-.5;
    c+=z*uGrao*(.2+1.1*step(.95,h(vec2(y,q+21.)))+1.*fa);float v0=abs(p.y-fract(uT*.07+uSem*3.));c=mix(c,vec3(.05,.0,.12)+vec3(.12,.9,.3)*l,1.3*uGrao*smoothstep(.013,0.,v0));return c*(.91+.09*step(.25,fract(p.y*g.y)));}`,
  duas: `vec3 rev(vec2 p){float q=floor(uT*20.);vec2 j=(vec2(h(vec2(q,1.)),h(vec2(q,2.)))-.5)*.0016;vec3 a=mol(p+j+vec2(.0022,.0008),.0018),b=mol(p+j-vec2(.0018,.0006),.0018);float r=a.r*.9+a.g*.1,g=b.g*.72+b.b*.28;
    r=pow(r,.92);r=mix(r,r*r*(3.-2.*r),.6);g=mix(g,g*g*(3.-2.*g),.6);float dif=(r-g)*1.45,m=(r+g)*.5;r=m+dif*.5;g=m-dif*.5;vec3 c=r*vec3(.97,.35,.25)+g*vec3(.03,.61,.6);c=c*.93+vec3(.05,.035,.03);
    c+=smoothstep(.65,1.,luz(bor(p,.014)))*vec3(.06,.045,.02);c*=(.965+.05*h(vec2(q,4.)))*mix(.62,1.,vin(p,.3,.86));float rx=.15+.7*h(vec2(floor(uT*.8),8.));c+=smoothstep(.0012,0.,abs(p.x-rx-(ru(vec2(p.y*3.,q))-.5)*.003))*.16*step(.55,h(vec2(floor(uT*3.),9.)));return c;}
   vec3 gr(vec2 p){return vec3(grao(p,430.,floor(uT*20.)))*.2;}`,
  mateira: `vec3 rev(vec2 p){float l=dot(mol(p,.0022),vec3(.52,.36,.12)),m=luz(bor(p,.012));l+=(l-m)*.8;float R=length((p-vec2(.5,.48))*vec2(1.,1.12));l=l*mix(.16,1.55,smoothstep(.76,.12,R));l=clamp(l/(1.+.28*l)*1.02,0.,1.);return vec3(l*.95,l,l*.965)+vec3(0.,.008,.004);}
   vec3 gr(vec2 p){float q=floor(uT*15.);vec2 i=floor(p*vec2(asp(),1.)*430.);return vec3((h(i+q)-.5)*.24*(1.1-luz(am(p))));}`,
  /* lente anamorfica: o risco vem do mesmo motor da Astigmatica, num eixo so e em azul */
  telona: `vec3 rev(vec2 p){vec3 c=mol(p,.0012);float l=luz(c);c=mix(vec3(l),c,1.12);c=curva(clamp(c,0.,1.),.35);c+=mix(vec3(-.012,.016,.04),vec3(.035,.01,-.028),smoothstep(.05,.65,l));
    vec3 s=texture2D(uExtra,vec2(p.x,1.-p.y)).rgb;s=1.-exp(-s*1.5);s*=.55+.45*s;float dia=luz(bor(vec2(.5),.38)+bor(vec2(.5),.2))*.5,f=luz(s);s*=mix(1.,.25,smoothstep(.26,.52,dia));f*=mix(1.,.25,smoothstep(.26,.52,dia));c+=(s*.35+f*vec3(.1,.42,1.))*(1.-.5*clamp(c,0.,1.));vec3 b=bor(p,.03);c+=b*smoothstep(.55,1.,luz(b))*vec3(.1,.13,.2);return c*mix(.66,1.,smoothstep(.62,.28,abs(p.x-.5)));}
   vec3 gr(vec2 p){return vec3(grao(p,430.,floor(uT*24.)))*.17*(1.05-luz(am(p)));}`,
  /* sempre 6 pecas no lado menor. Cada peca sai um pouco torta e fora do lugar, como pintada antes de assentar */
  azulejo: `vec3 rev(vec2 p){vec2 q=p*vec2(asp(),1.),n=vec2(asp(),1.)*(asp()<1.?6./asp():6.),g=p*n,i=floor(g),f=fract(g);float a=(h(i+4.)-.5)*.022;vec2 fc=f-.5;fc=mat2(cos(a),-sin(a),sin(a),cos(a))*fc;
    vec2 z=(i+.5+fc+(vec2(h(i),h(i+9.))-.5)*.05)/n;z+=(vec2(ru(q*60.),ru(q*60.+7.))-.5)*.005;float l=luz(mol(z,.004)),m=luz(bor(z,.028));l=clamp(l+(l-m)*1.5+(.5-uMix)*.4,0.,1.);
    float d=1.-l,ag=ru(q*vec2(34.,80.))*.5+ru(q*17.)*.5,t=smoothstep(.2,.42,d+(ag-.5)*.16)*.34+smoothstep(.46,.6,d+(ag-.5)*.14)*.3+smoothstep(.68,.82,d+(ag-.5)*.12)*.36;t*=.86+.26*ag;
    vec3 c=mix(uPal[0]*(.975+.05*h(i+2.)),uPal[1],smoothstep(0.,.45,t));c=mix(c,uPal[2],smoothstep(.35,1.,t));vec2 e=min(f,1.-f);float b=min(e.x,e.y);c*=.86+.14*smoothstep(.012,.05,b);
    c+=.13*(smoothstep(.06,.02,f.x)*smoothstep(0.,.03,f.x)+smoothstep(.06,.02,f.y)*smoothstep(0.,.03,f.y))+.07*smoothstep(.35,0.,length(f-vec2(.26+.1*h(i),.22)));
    float cr=abs(ru(q*46.+3.)-.5);c=mix(c,vec3(.62,.62,.6),.16*smoothstep(.012,0.,cr));return mix(uPal[3]*(.9+.2*ru(q*240.)),c,smoothstep(.01,.017,b+.003*(ru(q*50.)-.5)));}`,
  /* painel de 96 x 96 LEDs. O texto vem do letreiro, um ponto por LED */
  itinerario: `vec3 rev(vec2 p){vec2 g=vec2(96.),i=floor(p*g),f=fract(p*g)-.5,c=(i+.5)/g,u=.26/g;float tx=step(.5,uTemSobre)*step(78.,i.y),l;
    if(tx>.5)l=step(.5,sob(c).a);else{l=luz(am(c+u)+am(c-u)+am(c+u*vec2(1,-1))+am(c-u*vec2(1,-1)))*.25;l+=(l-luz(bor(c,.03)))*.8;l=clamp((l-.5)*mix(.85,1.9,uMix)+.47,0.,1.);l=min(1.,floor(l*5.+mix(.3,.7,mod(i.x+i.y,2.)))/5.);l*=1.-step(.5,uTemSobre)*step(77.,i.y);}
    float r=length(f),b=smoothstep(.45,.36,r+.05*(1.-l));vec3 on=mix(uPal[1],uPal[2],l);on=mix(on,uPal[3],smoothstep(.7,1.,l)*smoothstep(.3,.05,r));return mix(uPal[0],on,b)+uPal[2]*l*.13*smoothstep(.75,.3,r);}`,
  automato: `uniform vec2 uMira;
   vec3 rev(vec2 p){float n=300.;vec2 g=vec2(asp(),1.)*n,i=(floor(p*g)+.5)/g;float l=luz(am(i)*.6+bor(i,.004)*.4),m=luz(bor(i,.016));l+=(l-m)*.9;l=clamp((l-.5)*mix(.9,1.8,uMix)+.46,0.,1.);l=floor(l*9.+.5)/9.;
    vec3 c=mix(uPal[0],uPal[1],smoothstep(0.,.78,l));c=mix(c,uPal[2],smoothstep(.72,1.,l));c*=.78+.22*step(.35,fract(p.y*150.));c*=mix(.4,.84,vin(p,.3,.8));c+=uPal[1]*.1*smoothstep(.06,0.,abs(p.y-fract(uT*.22)));
    vec2 q=(p-uMira)*vec2(asp(),1.)/min(asp(),1.),a=abs(q),d=abs(a-.19);float w=.0042,k=step(d.x,w)*step(a.y,.19+w)*step(.125,a.y)+step(d.y,w)*step(a.x,.19+w)*step(.125,a.x);
    float r=length(q);k+=step(abs(r-.062),w*.8)+step(min(a.x,a.y),w*.7)*step(.042,r)*step(r,.088);float so=smoothstep(.02,.0,abs(r-.062));return mix(c*(1.-.45*so),uPal[3],clamp(k,0.,1.)*.95);}`,
  /* quarta leva. Espiral: uma linha so, do centro para fora. A foto e lida no MEIO da linha, entao a borda dela sai lisa; uGrao = quantas voltas */
  espiral: `vec3 rev(vec2 p){float N=floor(mix(34.,86.,uGrao));vec2 d=(p-.5)*2.06;float r=length(d),t=atan(d.y,d.x)/6.2831853,f=r*N-t,k=floor(f)+.5,rc=(k+t)/N;vec2 q=.5+d/max(r,1e-4)*rc/2.06;
    float l=luz(mol(q,.3/N)),m=luz(bor(q,.05));l=clamp((l+(l-m)*.9-.5)*mix(.9,1.75,uMix)+.5,0.,1.);float e=luz(uPal[0])>luz(uPal[1])?1.-l:l;
    float w=mix(.05,.93,pow(e,.92)),a=abs(fract(f)-.5)*2.,aa=N*2.06/uRes.x*1.3,li=(1.-smoothstep(w-aa,w+aa,a))*step(k,N-.4)*step(0.,rc);return mix(uPal[0],uPal[1],li);}`,
  redonda: `vec3 rev(vec2 p){vec3 c=mol(p,.0032);float l=luz(c);c=mix(vec3(l),c,1.12);c=curva(clamp(c,0.,1.),.35)*.9+.075;c*=vec3(1.05,1.,.92);c+=vec3(-.02,.015,.05)*(1.-l);
    float n=ru(p*2.3+uSem*20.);c+=(n-.5)*vec3(.04,.015,-.04);return c*mix(.72,1.,vin(p,.25,.72));}
   vec3 gr(vec2 p){return vec3(grao(p,330.,floor(uT*12.)))*.15;}`,
  tintas: `vec3 rev(vec2 p){float l=luz(mol(p,.0024)),m=luz(bor(p,.03));l+=(l-m)*.5;l=clamp((l-.5)*mix(.85,1.95,uMix)+.52,0.,1.);l*=mix(.8,1.,vin(p,.34,.8));l+=grao(p,340.,floor(uT*12.))*.17*uGrao;l+=(ru(p*2.6+uSem*30.)-.5)*.05;return mix(uPal[1],uPal[0],clamp(l,0.,1.));}`,
  /* a borda de quimica e por cima de tudo, no final proprio: nao some quando a intensidade baixa */
  destaca: `vec3 rev(vec2 p){vec3 c=mol(p,.0018);c=curva(clamp(c,0.,1.),.55);c=c*vec3(1.04,.97,.9)+vec3(.03,.012,.02);c+=vec3(0.,.025,.045)*(1.-luz(c));return c;}
   vec3 gr(vec2 p){return vec3(grao(p,420.,floor(uT*18.)))*.13;}
   vec3 borda(vec2 p,vec3 c){float k=min(asp(),1.);vec2 q=p*vec2(asp(),1.)/k,b=min(p,1.-p)*vec2(asp(),1.)/k;float s=uSem*40.,e=min(b.x,b.y)-.03-ru(q*vec2(13.,15.)+s)*.034-ru(q*48.+s)*.017-ru(q*150.)*.006;
    vec3 pap=vec3(.955,.94,.9)*(.985+.03*ru(q*230.));c=mix(c,vec3(.32,.2,.13),.7*smoothstep(.024,0.,abs(e-.007)));c=mix(pap-.13*smoothstep(-.035,0.,e)*vec3(.4,.7,1.),c,smoothstep(-.003,.007,e));return c;}`,
  miuda: `vec3 rev(vec2 p){vec3 c=mol(p,.0022);float f=smoothstep(.75,.1,length((p-vec2(.5,.46))*vec2(min(asp(),1.),min(1.,1./asp()))));c*=.72+.62*f;c=c/(1.+.18*c);float l=luz(c);c=mix(vec3(l),c,1.05);c=curva(clamp(c,0.,1.),.35);
    c+=vec3(.035,.045,.065)*(1.-luz(c));return mix(c,c*vec3(.97,1.01,1.05),.8);}
   vec3 gr(vec2 p){return vec3(grao(p,300.,floor(uT*12.)))*.12;}`,
  trocada: `vec3 rev(vec2 p){vec3 c=mol(p,.0011);float l=luz(c);c=clamp(mix(vec3(l),c,1.2),0.,1.);c.r=pow(c.r,1.15);c=curva(c,1.);c.r=mix(c.r,smoothstep(.08,.88,c.r),.8);c.g=pow(c.g,.8)*1.03;c.b=c.b*.62+.2;c=c*1.06-.02;c+=vec3(.05,.045,-.03)*luz(c);return c*mix(.42,1.,vin(p,.24,.84));}
   vec3 gr(vec2 p){return vec3(grao(p,480.,floor(uT*18.)))*.22*(1.1-luz(am(p)));}`,
  /* filmadora digital: 480 linhas, contorno exagerado para os lados e cor com menos detalhe que a luz */
  fitinha: `vec3 rev(vec2 p){vec2 g=vec2(asp(),1.)*480.,i=(floor(p*g)+.5)/g;float e=1.5/g.x;vec3 c=am(i),b=(am(i+vec2(e,0.))+am(i-vec2(e,0.))+am(i+vec2(e*2.2,0.))+am(i-vec2(e*2.2,0.)))*.25;float l=luz(c)+(luz(c)-luz(b))*1.25;
    vec3 cr=(bor(i,.009)+bor(i+vec2(.007,0.),.012))*.5;cr-=luz(cr);l=(l-.5)*1.2+.55;c=l+cr*1.7;c=mix(c,vec3(1.),smoothstep(.9,1.12,l)*.8);c*=vec3(1.,.985,1.03);return c*(.96+.04*step(.5,fract(p.y*240.)));}
   vec3 gr(vec2 p){vec2 g=floor(p*vec2(asp(),1.)*480.);float q=floor(uT*30.);return (vec3(h(g+q),h(g+q+7.),h(g+q+13.))-.5)*.15*(1.2-luz(am(p)));}`,
  /* o slide la no fundo do tubo de plastico. As paredes brilham com a luz do proprio slide */
  monoculo: `float cx(vec2 d,float a,float r){vec2 q=abs(d)-a+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
   vec3 rev(vec2 p){vec2 d=(p-.5)*2.;float a=.665,s=cx(d,a,.035),lz=mix(.75,1.5,uMix);vec2 z=d/a*.5+.5;vec3 c=mol(z,.002);float l=luz(c);c=mix(vec3(l),c,1.42);c=curva(clamp(c,0.,1.),.65);c*=vec3(1.08,1.,.88)*lz;c+=vec3(.05,.025,0.);
    c*=.62+.5*(1.-smoothstep(.1,.8,length(z-vec2(.5,.45))));c+=(ru(z*300.+uSem*30.)-.5)*.13*uGrao;c+=.45*uGrao*smoothstep(1.-.01*uGrao,1.,ru(z*vec2(150.,170.)+uSem*50.));
    vec2 e=abs(z-.5);vec2 mi=mix(z,.5+sign(z-.5)*(.5-(e-.5)*1.6),step(.5,e));float t=clamp(s/(.99-a),0.,1.);vec3 re=bor(mi,.06)*.6+bor(mi,.11)*.4;float cl=luz(re);
    vec3 pa=mix(uPal[1],uPal[0],pow(t,.55))*(.32+1.05*cl*lz)+re*uPal[1]*.55*exp(-t*4.);float qi=abs(abs(d.x)-abs(d.y));pa+=uPal[2]*.13*smoothstep(.012,0.,qi)*(1.-t);pa*=mix(1.,.8,step(abs(d.x),abs(d.y))*step(d.y,0.));
    pa*=1.-smoothstep(.84,1.06,pow(pow(abs(d.x),3.6)+pow(abs(d.y),3.6),1./3.6));vec3 o=mix(c,pa,smoothstep(-.004,.004,s));return o*(1.-.85*smoothstep(.014,.004,abs(s)));}`,
};
const FIM_PIX = 'void main(){vec4 s=sob(v);gl_FragColor=vec4(mix(rev(v),s.rgb,s.a),1.);}';
const FIM_FITA = 'void main(){vec4 s=sob(v);vec3 o=mix(am(v),s.rgb,s.a);gl_FragColor=vec4(clamp(mix(o,rev(v),uMix)+gr(v)*uGrao,0.,1.),1.);}';

/* filtros que desenham a imagem inteira de novo (nada da foto limpa por baixo): uMix vira contraste, tinta, forca... */
const INTEIROS = ['pixelito', 'cartucho', 'cordel', 'datilografa', 'cupom', 'lata', 'azulejo', 'automato', 'espiral', 'tintas', 'monoculo'];
/* os que tem um final so deles. Na Radioamadora o cabecalho cai certinho nos pontos da imagem; no Itinerario o texto ja vem aceso no painel */
const FINS = { fitacam: FIM_FITA, telona: 'void main(){vec3 c=rev(v);gl_FragColor=vec4(clamp(c+gr(v)*uGrao,0.,1.),1.);}', itinerario: 'void main(){gl_FragColor=vec4(rev(v),1.);}',
  redonda: 'void main(){vec3 c=mix(am(v),rev(v),uMix)+gr(v)*uGrao;float r=length(v-.5);gl_FragColor=vec4(mix(clamp(c,0.,1.),uPal[0],smoothstep(.4965,.4995,r)),1.);}',
  destaca: 'void main(){gl_FragColor=vec4(clamp(borda(v,mix(am(v),rev(v),uMix)+gr(v)*uGrao),0.,1.),1.);}',
  radio: 'void main(){vec2 g=vec2(320.,256.);vec4 s=sob((floor(v*g)+.5)/g);gl_FragColor=vec4(mix(clamp(rev(v),0.,1.),s.rgb,s.a),1.);}' };
/* Astigmatica: 1) separa as luzes que se destacam do entorno, em tamanho pequeno; 2) estica cada uma em 4 direcoes,
   3 passadas curtas por direcao (7 leituras cada, alcance 7 x 7 x 7), ou 4 na Telona; 3) o filtro so soma o resultado. */
const LUZES = `float anel(float r){vec2 q=vec2(r/asp(),r);float m=0.;for(int i=0;i<8;i++){float a=float(i)*.785398;m=max(m,luz(am(v+q*vec2(cos(a),sin(a)))));}return m;}
void main(){vec2 u=vec2(.0012/asp(),.0012);vec3 c=(am(v+u)+am(v-u)+am(v+u*vec2(1,-1))+am(v-u*vec2(1,-1)))*.25;float m=max(c.r,max(c.g,c.b));
 float l=luz(c),s=smoothstep(.74,.97,m)*max(smoothstep(.14,.42,l-anel(.04)),smoothstep(.2,.5,l-anel(.095)));vec3 a=bor(v,.012);a/=max(.05,max(a.r,max(a.g,a.b)));gl_FragColor=vec4(mix(c,a*m,.85)*s,1.);}`;
const RAIO = `precision highp float;varying vec2 v;uniform sampler2D uTex;uniform vec2 uPasso;uniform float uCai,uGanho;
void main(){vec2 p=vec2(v.x,1.-v.y);vec3 s=texture2D(uTex,p).rgb;float f=1.;for(int i=1;i<4;i++){f*=uCai;s+=(texture2D(uTex,p+uPasso*float(i)).rgb+texture2D(uTex,p-uPasso*float(i)).rgb)*f;}gl_FragColor=vec4(s*uGanho,1.);}`;
/* Datilografa: folha com 32 sinais do mais vazio ao mais cheio, medidos de verdade. Refeita quando muda o tamanho da letra. */
const SINAIS = [' ', '.', ',', "'", '-', ':', ';', '^', '!', '/', '=', '+', '?', '(', 'i', 'l', 'c', 'r', 't', 'v', 's', 'x', 'z', 'o', 'u', 'n', 'e', 'a', 'J', 'L', 'T', 'Y', 'k', 'w', 'h', 'd', 'm', 'g', 'b', 'p', 'C', 'F', 'V', 'X', 'U', 'Z', 'O', 'S', 'A', 'K', 'H', 'D', 'E', 'N', 'G', 'R', 'Q', 'B', '&', '%', 'W', 'M', '@', '#', 'NX', 'HI', 'MW', 'BM', 'W#', 'HMX', 'NMW#'];
let ordem = null;
function folhaDeLetras(w, h) {
  const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
  const bate = (t, cx, cy, a, b) => { x.font = `${b * 0.86}px Maquina,"Courier New",monospace`; for (const l of t) { const g = Math.min(1, (a * 0.98) / x.measureText(l).width); x.save(); x.translate(cx, cy); x.scale(g, 1); x.fillText(l, 0, 0); x.restore(); } };
  const prepara = (a, b) => { cv.width = a; cv.height = b; x.fillStyle = '#000'; x.fillRect(0, 0, a, b); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; };
  if (!ordem || ordem.fonte !== document.fonts.check('20px Maquina')) {
    const d = SINAIS.map((t) => { prepara(24, 40); bate(t, 12, 22, 24, 40); const p = x.getImageData(0, 0, 24, 40).data; let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i]; return [t, s / 960 / 255]; }).sort((a, b) => a[1] - b[1]);
    const max = d[d.length - 1][1]; ordem = Array.from({ length: 32 }, (_, i) => d.reduce((m, q) => (Math.abs(q[1] - (max * i) / 31) < Math.abs(m[1] - (max * i) / 31) ? q : m))[0]); ordem.fonte = document.fonts.check('20px Maquina');
  }
  prepara(w * 8, h * 4); ordem.forEach((t, i) => bate(t, (i % 8 + 0.5) * w, (Math.floor(i / 8) + 0.55) * h, w, h));
  return cv;
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

export class Laboratorio {
  constructor(canvas) {
    this.canvas = canvas;
    this.prog = {};
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.perdido = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.perdido = false; this.prog = {}; this.montar(); });
    this.montar();
  }

  montar() {
    const gl = this.gl = this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('Este navegador não consegue desenhar os filtros (WebGL desligado).');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.meia = (gl.getExtension('OES_texture_half_float') && gl.getExtension('OES_texture_half_float_linear') && gl.getExtension('EXT_color_buffer_half_float')) ? 0x8D61 : 0;
    const tex = this.novaTex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      return t; };
    this.tex = tex(); this.sobre = tex(); this.mem = tex(); this.extra = tex(); this.letras = ''; this.alvos = null; this.sobreV = -1; this.temMem = '';
  }

  programa(id) {
    if (this.prog[id]) return this.prog[id];
    const gl = this.gl, p = gl.createProgram();
    const fonte = id === 'raio' ? RAIO : id === 'luzes' ? BASE + LUZES : BASE + REV[id] + (FINS[id] || (INTEIROS.includes(id) ? FIM_PIX : FIM));
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fonte]]) {
      const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Filtro ' + id + ': ' + gl.getShaderInfoLog(x));
      gl.attachShader(p, x);
    }
    gl.linkProgram(p);
    const u = {};
    for (const k of ['uTex', 'uSobre', 'uRes', 'uCorte', 'uT', 'uMix', 'uGrao', 'uSem', 'uTemSobre', 'uPal', 'uMem', 'uTemMem', 'uEv', 'uExtra', 'uCores', 'uCel', 'uMira', 'uPasso', 'uCai', 'uGanho']) u[k] = gl.getUniformLocation(p, k);
    return (this.prog[id] = { p, u, a: gl.getAttribLocation(p, 'a') });
  }

  /* as luzes da cena esticadas em estrelas, numa imagem pequena que o filtro soma por cima (textura 3) */
  estrelas(o, usa) {
    const gl = this.gl, W = Math.min(960, Math.round((540 * o.w) / o.h)), H = Math.min(540, Math.round((W * o.h) / o.w)), telona = o.camera === 'telona';
    if (!this.alvos || this.alvos.W !== W || this.alvos.H !== H) {
      for (const q of this.alvos || []) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); }
      gl.activeTexture(gl.TEXTURE3);
      const cria = (tipo) => Object.assign([0, 1, 2, 3].map(() => { const t = this.novaTex(), f = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, tipo, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; }), { W, H });
      this.alvos = cria(this.meia || gl.UNSIGNED_BYTE);
      if (this.meia && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this.meia = 0; this.alvos = cria(gl.UNSIGNED_BYTE); }
    }
    const [luz, a, b, soma] = this.alvos, tira = () => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); };
    tira(); gl.bindFramebuffer(gl.FRAMEBUFFER, luz.f); usa('luzes', W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, soma.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const { p, u, a: at } = this.programa('raio'), T = 0.35 + 1.3 * (o.mix ?? 0.6);
    gl.useProgram(p); gl.viewport(0, 0, W, H); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.uniform1i(u.uTex, 3);
    /* astigmatismo: um eixo bem mais comprido que os outros. pisca = cintilar leve. Telona: um eixo so, deitado e compridissimo */
    (telona ? [[0, 0.9, 0.032]] : [[0, 1, 1], [90, 0.55, 0.8], [45, 0.3, 0.55], [135, 0.3, 0.55]]).forEach(([g, comp, forca], e) => {
      const an = ((telona ? 0 : o.angle ?? 0.13) * 180 + g) * Math.PI / 180, dx = (Math.cos(an) * 1.5) / W, dy = (Math.sin(an) * 1.5) / H, pisca = 1 + 0.07 * Math.sin(o.t * (5 + e) + e * 2);
      const cai = Math.exp(-1 / (46 * T * comp));                                              // quanto a luz perde por passo
      /* passos que se sobrepoem (1, 4, 14, 45) dao um risco liso; na estrela, 1, 7, 49 basta e custa menos */
      const ks = telona ? [1, 4, 14, 45] : [1, 7, 49], fim = ks.length - 1;
      ks.forEach((k, i) => {
        const de = i ? (i % 2 ? a : b) : luz, para = i === fim ? soma : i % 2 ? b : a;
        gl.bindFramebuffer(gl.FRAMEBUFFER, para.f); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, de.t);
        gl.uniform2f(u.uPasso, dx * k, dy * k); gl.uniform1f(u.uCai, cai ** k); gl.uniform1f(u.uGanho, i === fim ? forca * pisca : 1);
        if (i === fim) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
        gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
      });
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, soma.t);
  }

  /* fonte: video/imagem/canvas; sw, sh: tamanho dela. o: { camera, w, h, espelho, zoom, t, semente, mix, grain, palette, sobre, sobreV, memoria, ev, mira }
     ev: pontos de luz a mais ou a menos (0 = como veio), aplicados antes do filtro
     memoria: true = usa o proprio quadro anterior; um canvas = usa a imagem dele (a foto herda o rastro do visor) */
  revelar(fonte, sw, sh, o) {
    const gl = this.gl;
    if (this.perdido || gl.isContextLost() || !sw || !sh) return false;
    const c = this.canvas;
    if (c.width !== o.w || c.height !== o.h) { c.width = o.w; c.height = o.h; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fonte);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sobre);
    if (o.sobre && this.sobreV !== o.sobreV) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.sobre); this.sobreV = o.sobreV;
    }
    let tm = 0;
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.mem);
    if (o.memoria && o.memoria !== true) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, o.memoria); tm = 2; this.temMem = ''; }
    else if (o.memoria && this.temMem === o.camera + o.w + 'x' + o.h) tm = 1;
    /* corte central no formato da camera, com zoom digital */
    const alvo = o.w / o.h, tem = sw / sh, z = Math.max(1, o.zoom || 1);
    let cw = tem > alvo ? alvo / tem : 1, ch = tem > alvo ? 1 : tem / alvo; cw /= z; ch /= z;
    const corte = [o.espelho ? (1 + cw) / 2 : (1 - cw) / 2, (1 - ch) / 2, o.espelho ? -cw : cw, ch];
    const cel = [Math.round((alvo * (alvo >= 1 ? 46 : 64)) / 0.6), alvo >= 1 ? 46 : 64];       // colunas e linhas da Datilografa
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.extra);
    if (o.camera === 'datilografa') {
      const lw = Math.min(72, Math.ceil(o.w / cel[0])), lh = Math.min(120, Math.ceil(o.h / cel[1])), k = lw + 'x' + lh + document.fonts.check('20px Maquina');
      if (this.letras !== k) { this.letras = k; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, folhaDeLetras(lw, lh)); }
    }
    const usa = (id, w, h) => {
      const { p, u, a } = this.programa(id);
      gl.useProgram(p); gl.viewport(0, 0, w, h); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.uniform4f(u.uCorte, ...corte); gl.uniform2f(u.uRes, w, h); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uSobre, 1); gl.uniform1i(u.uMem, 2); gl.uniform1i(u.uExtra, 3); gl.uniform1f(u.uTemMem, tm);
      gl.uniform1f(u.uT, o.t % 600); gl.uniform1f(u.uMix, o.mix ?? 1); gl.uniform1f(u.uGrao, o.grain ?? 0.5); gl.uniform1f(u.uSem, o.semente ?? 0.5);
      gl.uniform1f(u.uTemSobre, o.sobre ? 1 : 0); gl.uniform1f(u.uEv, Math.abs(o.ev || 0) < 0.004 ? 1 : 2 ** (o.ev / 2.2));
      if (u.uPal) gl.uniform3fv(u.uPal, (paletasDe(o.camera)[o.palette || 0] || paletasDe(o.camera)[0]).cores.flatMap(hex));
      if (u.uCores) gl.uniform3fv(u.uCores, DEZESSEIS.flatMap(hex));
      if (u.uCel) gl.uniform2f(u.uCel, ...cel);
      if (u.uMira) gl.uniform2f(u.uMira, ...(o.mira || [0.5, 0.45]));
    };
    if (o.camera === 'astigmatica' || o.camera === 'telona') this.estrelas(o, usa);
    usa(o.camera, o.w, o.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (o.memoria === true) { gl.activeTexture(gl.TEXTURE2); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, o.w, o.h, 0); this.temMem = o.camera + o.w + 'x' + o.h; } else this.temMem = '';
    return true;
  }
}

/* ------------------------------------------------------------ data e letreiros por cima da imagem */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', "'": 'f', ' ': '' };
function digitos(x, s, px, py, t, grosso = 1) {       // numeros de 7 tracos, como o relogio das cameras
  const w = t * 0.52, e = t * 0.15, inc = (y) => (t - y) * 0.09;
  x.lineCap = 'round'; x.lineWidth = e * grosso;
  for (const ch of s) {
    const seg = { a: [e, 0, w - e, 0], b: [w, e, w, t / 2 - e], c: [w, t / 2 + e, w, t - e], d: [e, t, w - e, t], e: [0, t / 2 + e, 0, t - e], f: [0, e, 0, t / 2 - e], g: [e, t / 2, w - e, t / 2] };
    x.beginPath();
    for (const k of SEG[ch] || '') { const [a, b, c, d] = seg[k]; x.moveTo(px + a + inc(b), py + b); x.lineTo(px + c + inc(d), py + d); }
    x.stroke(); px += ch === "'" ? t * 0.3 : ch === ' ' ? t * 0.42 : t * 0.8;
  }
  return px;
}
const largura = (s, t) => [...s].reduce((q, ch) => q + (ch === "'" ? t * 0.3 : ch === ' ' ? t * 0.42 : t * 0.8), 0) - t * 0.28;
const MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const dd = (v) => String(v).padStart(2, '0');

/* fase da lua: 0 = nova, 0,25 = crescente, 0,5 = cheia, 0,75 = minguante (conta media, erra menos de um dia) */
export const lua = (q) => { const f = ((q.getTime() / 864e5 + 2440587.5 - 2451550.26) / 29.530588853) % 1; return f < 0 ? f + 1 : f; };
/* vista do Brasil: crescente clara do lado esquerdo (C), minguante do direito (D) */
export function desenhaLua(x, cx, cy, r, f, claro, escuro) {
  const k = Math.cos(f * 2 * Math.PI), l = f < 0.5 ? -1 : 1; x.fillStyle = escuro; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = claro; x.beginPath();
  for (let q = -90; q <= 90; q += 6) x.lineTo(cx + l * r * Math.cos(q * Math.PI / 180), cy + r * Math.sin(q * Math.PI / 180));
  for (let q = 90; q >= -90; q -= 6) x.lineTo(cx + l * k * r * Math.cos(q * Math.PI / 180), cy + r * Math.sin(q * Math.PI / 180));
  x.fill();
}
/* Itinerario: texto curto cabe parado (grande ou pequeno); comprido corre, um LED por passo. Devolve a escala e se corre */
export function destino(texto) { const w = pontos((texto || '').trim()).w; return { w, cel: w * 2 <= 92 || w > 94 ? 2 : 1, corre: w > 94 }; }
const HUMOR = ['CURIOSO', 'COM FOME', 'EM PAZ', 'DESCONFIADO', 'FILOSÓFICO', 'COM SAUDADE', 'JULGANDO', 'ENCANTADO', 'SONOLENTO', 'POÉTICO', 'ANIMADO', 'CONFUSO'];

/* devolve true se desenhou alguma coisa. est = { data: bool, quando: Date, gravando: bool, seg: numero, texto, t, sorte, luz, mexe, cor } */
export function letreiro(cv, camera, est) {
  const x = cv.getContext('2d'), { width: W, height: H } = cv, m = Math.min(W, H);
  x.clearRect(0, 0, W, H);
  const q = est.quando;
  if (camera === 'fitacam') {
    const t = m * 0.062;
    x.font = `700 ${t}px "Roboto Mono",ui-monospace,Menlo,monospace`; x.textBaseline = 'alphabetic';
    const esc = (s, px, py, al = 'left') => { x.textAlign = al; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillText(s, px + t * 0.07, py + t * 0.07); x.fillStyle = '#f6f6f2'; x.fillText(s, px, py); };
    let fez = false;
    if (est.gravando) {
      const s = Math.floor(est.seg);
      if (s % 2 === 0) { x.fillStyle = '#ff3b30'; x.beginPath(); x.arc(W * 0.075, H * 0.105, t * 0.3, 0, 7); x.fill(); }
      esc('REC', W * 0.075 + t * 0.55, H * 0.105 + t * 0.34);
      esc(`${Math.floor(s / 3600)}:${dd(Math.floor(s / 60) % 60)}:${dd(s % 60)}`, W * 0.94, H * 0.105 + t * 0.34, 'right'); fez = true;
    }
    if (est.data) { esc(`${dd(q.getHours())}:${dd(q.getMinutes())}`, W * 0.06, H * 0.835); esc(`${dd(q.getDate())} ${MES[q.getMonth()]} ${q.getFullYear()}`, W * 0.06, H * 0.91); fez = true; }
    return fez;
  }
  if (camera === 'fitinha') {                // bateria do aparelho (quando ele conta), SP, REC, contador, dia e hora
    if (!est.data) return false;
    const t = m * 0.043, a = m * 0.06; x.font = `700 ${t}px Roboto,"Helvetica Neue",Arial,sans-serif`; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const z = (s, px, py, al = 'left') => { x.textAlign = al; x.lineWidth = t * 0.2; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(s, px, py); x.fillStyle = '#fff'; x.fillText(s, px, py); };
    const bw = t * 1.75, bh = t * 0.86, by = a + t * 0.1, caixa = () => { x.strokeRect(a, by - bh / 2, bw, bh); x.fillRect(a + bw + t * 0.06, by - bh * 0.22, t * 0.14, bh * 0.44); };
    x.fillStyle = 'rgba(0,0,0,.6)'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = t * 0.28; caixa(); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = t * 0.1; caixa();
    const n = Math.max(1, Math.ceil((est.bateria ?? 0.6) * 3)); for (let i = 0; i < n; i++) x.fillRect(a + t * 0.16 + i * bw * 0.31, by - bh * 0.28, bw * 0.24, bh * 0.56);
    z('SP', a + bw + t * 0.6, by);
    if (est.gravando) { const s = Math.floor(est.seg), c = `${Math.floor(s / 3600)}:${dd(Math.floor(s / 60) % 60)}:${dd(s % 60)}`; z(c, W - a, by, 'right'); const l = x.measureText('0:00:00').width; if (s % 2 === 0) { x.fillStyle = '#ff2d2d'; x.beginPath(); x.arc(W - a - l - t * 0.75, by, t * 0.36, 0, 7); x.fill(); } z('REC', W - a - l - t * 1.4, by, 'right'); }
    z(`${dd(q.getHours())}:${dd(q.getMinutes())}`, a, H - a); z(`${dd(q.getDate())} ${dd(q.getMonth() + 1)} ${q.getFullYear()}`, W - a, H - a, 'right'); return true;
  }
  if (camera === 'radio') {                  // canvas de 320 x 256, um ponto por pixel da imagem
    x.fillStyle = '#0a1430'; x.fillRect(0, 0, W, 25); const hora = `${dd(q.getHours())}:${dd(q.getMinutes())}`, s = 'CQ DE ' + ((est.texto || '').trim() || 'MACADAMIA'), g = pontos(s).w * 2 < W - 44 ? 2 : 1;
    escrevePontos(x, s, 6, g === 2 ? 7 : 10, g, '#ffe45c'); escrevePontos(x, hora, W - 6 - pontos(hora).w, 10, 1, '#7cf0ff'); return true;
  }
  if (camera === 'itinerario') {             // canvas de 96 x 96, um ponto por LED
    const s = (est.texto || '').trim(); if (!s) return false;
    const d = destino(s); escrevePontos(x, s, d.corre ? W - (Math.floor((est.t || 0) * 16) % Math.ceil(d.w * 2 + W)) : Math.round((W - d.w * d.cel) / 2), d.cel === 2 ? 80 : 84, d.cel, '#fff'); return true;
  }
  if (camera === 'mateira') {
    const f = m * 0.085, t = f * 0.46, y = H - f / 2; x.fillStyle = '#0b0d0c'; x.fillRect(0, H - f, W, f); x.textBaseline = 'middle'; x.fillStyle = '#e9efe9'; x.font = `700 ${t}px "Roboto Mono",ui-monospace,Menlo,monospace`;
    x.textAlign = 'left'; x.fillText(((est.texto || '').trim() || 'Mateira 01').toLocaleUpperCase('pt-BR'), m * 0.03, y, W * 0.42); x.textAlign = 'right'; x.fillText(`${dd(q.getDate())}/${dd(q.getMonth() + 1)}/${q.getFullYear()}  ${dd(q.getHours())}:${dd(q.getMinutes())}`, W - f * 1.15, y);
    desenhaLua(x, W - f * 0.58, y, f * 0.31, lua(q), '#e9efe9', '#3a423d'); return true;
  }
  if (camera === 'automato') {
    const t = m * 0.036, e = m * 0.045, z = (s, px, py, al = 'left') => { x.textAlign = al; x.fillText(s, px, py); }; x.font = `700 ${t}px "Roboto Mono",ui-monospace,Menlo,monospace`; x.textBaseline = 'alphabetic'; x.fillStyle = est.cor || '#ffe2da'; x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = t * 0.45;
    const luz = est.luz ?? 0.5, mexe = est.mexe ?? 0; z('UNIDADE MCD-29', e, e + t); z(`${dd(q.getHours())}:${dd(q.getMinutes())}:${dd(q.getSeconds())}`, W - e, e + t, 'right');
    const l = [`LUZ       ${Math.round(luz * 100)}%`, `MOVIMENTO ${Math.round(mexe * 100)}%`, `HUMOR     ${HUMOR[Math.floor((est.sorte ?? 0.5) * HUMOR.length) % HUMOR.length]}`]; l.forEach((s, i) => z(s, e, H - e - (l.length - 1 - i) * t * 1.45));
    const w = m * 0.2, h = t * 0.6, px = W - e - w, py = H - e - h; x.strokeStyle = x.fillStyle; x.lineWidth = Math.max(1, m * 0.0035); x.strokeRect(px, py, w, h); x.fillRect(px + h * 0.2, py + h * 0.2, (w - h * 0.4) * Math.max(0.04, luz), h * 0.6); z('ENERGIA', W - e, py - t * 0.45, 'right'); x.shadowBlur = 0; return true;
  }
  if (camera === 'lunar') {                  // placa de vidro com 5 x 5 cruzes, a do meio maior; 10 mm entre elas num quadro de 54 mm
    x.strokeStyle = 'rgba(8,8,10,.8)'; x.lineWidth = Math.max(1, m * 0.0021); x.beginPath();
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = m * (i || j ? 0.0105 : 0.019), cx = W / 2 + (i * W) / 5.4, cy = H / 2 + (j * H) / 5.4; x.moveTo(cx - a, cy); x.lineTo(cx + a, cy); x.moveTo(cx, cy - a); x.lineTo(cx, cy + a); }
    x.stroke(); return true;
  }
  if (!est.data) return false;
  const s = `${dd(q.getDate())} ${dd(q.getMonth() + 1)} '${dd(q.getFullYear() % 100)}`, t = m * (camera === 'ciberlux' ? 0.046 : 0.038);
  const px = W - largura(s, t) - m * 0.065, py = H - t - m * 0.06;
  x.strokeStyle = 'rgba(70,14,0,.38)'; x.save(); x.translate(t * 0.05, t * 0.06); digitos(x, s, px, py, t, 1.9); x.restore();
  x.shadowColor = 'rgba(255,60,0,.9)'; x.shadowBlur = t * 0.4; x.strokeStyle = '#ff7a1c'; digitos(x, s, px, py, t); digitos(x, s, px, py, t);
  x.shadowBlur = 0; x.strokeStyle = '#ff8f2e'; digitos(x, s, px, py, t);
  return true;
}

/* folheto de cordel: papel na mesma cor da gravura, titulo em tipo de madeira, moldura e dentes de tinta */
export function folheto(foto, titulo, [papel_, tinta]) {
  const { width: w, height: h } = foto, u = Math.min(w, h), m = Math.round(u * 0.075), pe = Math.round(u * 0.1), c = document.createElement('canvas'), x = c.getContext('2d');
  const f = (z) => { x.font = `${z}px Madeira,Rockwell,serif`; }, larg = w * 0.98, linhas = []; let t = u * 0.125;
  const ts = titulo.toLocaleUpperCase('pt-BR');
  if (ts) {                                    // uma ou duas linhas, na maior letra que couber
    f(100); const inteiro = x.measureText(ts).width, ps = ts.split(/\s+/);
    let melhor = [ts], mz = (larg / inteiro) * 100;
    for (let i = 1; i < ps.length; i++) { const a = ps.slice(0, i).join(' '), b = ps.slice(i).join(' '), z = (larg / Math.max(x.measureText(a).width, x.measureText(b).width)) * 100; if (z > mz * 1.25) { mz = z; melhor = [a, b]; } }
    linhas.push(...melhor); t = Math.min(t, mz);
  }
  const th = linhas.length ? Math.round(linhas.length * t * 1.08 + u * 0.045) : 0;
  c.width = w + 2 * m; c.height = m + th + h + pe; x.fillStyle = papel_; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = x.strokeStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; f(t);
  linhas.forEach((l, i) => x.fillText(l, c.width / 2, m + u * 0.005 + (i + 0.5) * t * 1.08));
  x.drawImage(foto, m, m + th); x.lineWidth = u * 0.007; x.strokeRect(m, m + th, w, h);
  x.lineWidth = u * 0.009; x.strokeRect(m * 0.38, m * 0.38, c.width - m * 0.76, c.height - m * 0.76); x.lineWidth = u * 0.003; x.strokeRect(m * 0.6, m * 0.6, c.width - m * 1.2, c.height - m * 1.2);
  const n = Math.round(w / (u * 0.045)), d = w / n, y = m + th + h + pe * 0.52;
  x.beginPath(); for (let i = 0; i < n; i++) { x.moveTo(m + i * d, y); x.lineTo(m + (i + 0.5) * d, y - pe * 0.3); x.lineTo(m + (i + 1) * d, y); } x.fill();
  return c;
}
/* retrato de praca: margem de papel e, se houver, a dedicatoria embaixo */
export function retrato(foto, legenda) {
  const { width: w, height: h } = foto, u = Math.min(w, h), m = Math.round(u * 0.06), pe = legenda ? Math.round(u * 0.15) : m, c = document.createElement('canvas');
  c.width = w + 2 * m; c.height = h + m + pe;
  const x = c.getContext('2d'); x.fillStyle = '#f3ecdc'; x.fillRect(0, 0, c.width, c.height); x.drawImage(foto, m, m);
  x.strokeStyle = 'rgba(50,38,24,.35)'; x.lineWidth = Math.max(1, u * 0.002); x.strokeRect(m, m, w, h);
  if (legenda) escrever(x, legenda, c.width / 2, h + m + pe * 0.5, u * 0.095, w * 0.94, '#4a3826');
  return c;
}
function escrever(x, t, cx, cy, tam, max, cor) {
  const f = (z) => `600 ${z}px Caveat,"Segoe Print","Bradley Hand",cursive`;
  x.font = f(tam); const w = x.measureText(t).width; if (w > max) x.font = f((tam * max) / w);
  x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cy);
}
/* papel da Instanta: moldura com a legenda escrita a mao. As irmas dela mudam a cor do papel; na Redonda a janela e um circulo */
export function papel(foto, legenda, { cor = '#f7f3ea', fibra = ['#fffdf8', '#ebe5d8'], letra = '#2f3550', redonda = false } = {}) {
  const l = foto.width, m = Math.round(l * 0.07), pe = Math.round(l * 0.26), c = document.createElement('canvas');
  c.width = l + 2 * m; c.height = l + m + pe;
  const x = c.getContext('2d');
  x.fillStyle = cor; x.fillRect(0, 0, c.width, c.height);
  x.globalAlpha = 0.5;
  for (let i = 0; i < 1600; i++) { x.fillStyle = fibra[i % 2]; x.fillRect(Math.random() * c.width, Math.random() * c.height, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  x.globalAlpha = 1;
  x.strokeStyle = 'rgba(40,30,20,.28)'; x.lineWidth = Math.max(1, l * 0.0016);
  if (redonda) { x.save(); x.beginPath(); x.arc(m + l / 2, m + l / 2, l * 0.4965, 0, 7); x.clip(); x.drawImage(foto, m, m); x.restore(); x.beginPath(); x.arc(m + l / 2, m + l / 2, l * 0.4965, 0, 7); x.stroke(); }
  else { x.drawImage(foto, m, m); x.strokeRect(m, m, l, l); }
  if (legenda) escrever(x, legenda, c.width / 2, l + m + pe * 0.47, l * 0.125, l * 0.92, letra);
  return c;
}
/* papel da Miuda: pequeno, com estampa. motivo: bolinhas, listras, xadrez ou liso */
export function moldurinha(foto, legenda, { motivo, cores: [base, desenho, letra] }) {
  const { width: w, height: h } = foto, u = Math.min(w, h), m = Math.round(u * 0.087), topo = Math.round(u * 0.115), pe = Math.round(u * 0.31), c = document.createElement('canvas'), x = c.getContext('2d');
  const L = c.width = w + 2 * m, H = c.height = topo + h + pe; x.fillStyle = base; x.fillRect(0, 0, L, H); x.fillStyle = desenho;
  if (motivo === 'bolinhas') { const p = u * 0.112, r = u * 0.026; for (let j = 0; j * p * 0.86 < H + p; j++) for (let i = -1; i * p < L + p; i++) { x.beginPath(); x.arc((i + (j % 2) / 2) * p, j * p * 0.86, r, 0, 7); x.fill(); } }
  if (motivo === 'listras') { const p = u * 0.14, k = H * 0.5; for (let i = 0; i * p < L + k + p; i++) { x.beginPath(); x.moveTo(i * p, 0); x.lineTo(i * p + p / 2, 0); x.lineTo(i * p + p / 2 - k, H); x.lineTo(i * p - k, H); x.fill(); } }
  if (motivo === 'xadrez') { const n = Math.round(L / (u * 0.085)), p = L / n; for (let j = 0; j * p < H; j++) for (let i = j % 2; i < n; i += 2) x.fillRect(i * p, j * p, p + 0.5, p + 0.5); }
  x.drawImage(foto, m, topo); x.strokeStyle = 'rgba(40,30,20,.25)'; x.lineWidth = Math.max(1, u * 0.002); x.strokeRect(m, topo, w, h);
  if (legenda) {                               // a estampa atrapalha a letra: a legenda vai numa etiqueta lisa
    const cy = topo + h + pe * 0.5, t = u * 0.14; x.font = `600 ${t}px Caveat,"Segoe Print",cursive`; const lw = Math.min(w * 0.94, x.measureText(legenda).width) + t * 0.7;
    if (motivo !== 'liso') { x.fillStyle = 'rgba(255,253,248,.94)'; x.beginPath(); x.roundRect(c.width / 2 - lw / 2, cy - t * 0.62, lw, t * 1.24, t * 0.24); x.fill(); } escrever(x, legenda, c.width / 2, cy + t * 0.03, t, w * 0.92, letra);
  }
  return c;
}
/* papel de cupom: cabecalho, foto, itens e codigo de barras de verdade (Code 39 com dia e hora: ddmmaahhmm) */
const C39 = { 0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100', '*': '010010100' };
export function cupom(foto, texto, q) {
  const w = foto.width, k = w / 288, m = Math.round(w * 0.05), fora = Math.round(w * 0.055), P = '#f4f2ec', T = '#2d2d36', c = document.createElement('canvas'), x = c.getContext('2d'), L = w + 2 * m, f = (z, b = 500) => { x.font = `${b} ${z}px "Roboto Mono","Liberation Mono",ui-monospace,Menlo,monospace`; };
  const cab = Math.round(w * 0.155), pe = Math.round(w * 0.43), H = cab + w + pe, dente = w * 0.012, n = 36;
  c.width = L + 2 * fora; c.height = H + 2 * fora; x.fillStyle = '#b9835a'; x.fillRect(0, 0, c.width, c.height);
  x.save(); x.translate(fora, fora); x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo((i * L) / n, i % 2 ? dente : 0); for (let i = n; i >= 0; i--) x.lineTo((i * L) / n, H - (i % 2 ? 0 : dente)); x.closePath();
  x.shadowColor = 'rgba(40,20,5,.45)'; x.shadowBlur = w * 0.022; x.shadowOffsetY = w * 0.01; x.fillStyle = P; x.fill(); x.shadowColor = 'transparent';
  x.fillStyle = T; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; f(w * 0.056, 700); x.fillText('WHITE MACADAMIA', L / 2, w * 0.082); f(w * 0.033); x.fillText('CUPOM SEM VALOR FISCAL', L / 2, w * 0.13);
  x.imageSmoothingEnabled = false; x.drawImage(foto, m, cab);
  const li = (a, b, y, bo) => { f(w * 0.038, bo ? 700 : 500); x.textAlign = 'left'; x.fillText(a, m, y); x.textAlign = 'right'; x.fillText(b, L - m, y); }, y0 = cab + w;
  li('001 FOTO CUPOM', '1 UN', y0 + w * 0.06); li('002 LUZ DO DIA', 'GRÁTIS', y0 + w * 0.108); li(`${dd(q.getDate())}/${dd(q.getMonth() + 1)}/${q.getFullYear()} ${dd(q.getHours())}:${dd(q.getMinutes())}`, 'TOTAL 1', y0 + w * 0.165, 1);
  const cod = `*${dd(q.getDate())}${dd(q.getMonth() + 1)}${dd(q.getFullYear() % 100)}${dd(q.getHours())}${dd(q.getMinutes())}*`, un = Math.max(1, Math.floor((w * 0.86) / (cod.length * 16))); let px = Math.round((L - (cod.length * 16 - 1) * un) / 2); const by = Math.round(y0 + w * 0.195), bh = Math.round(w * 0.11);
  for (const ch of cod) { [...C39[ch]].forEach((g, i) => { const l = (g === '1' ? 3 : 1) * un; if (i % 2 === 0) x.fillRect(px, by, l, bh); px += l; }); px += un; }
  const tt = (texto || '').trim().toLocaleUpperCase('pt-BR') || 'OBRIGADO, VOLTE SEMPRE'; x.textAlign = 'center'; f(w * 0.042, 700); const tw = x.measureText(tt).width; if (tw > w) f((w * 0.042 * w) / tw, 700); x.fillText(tt, L / 2, y0 + w * 0.375); x.restore();
  return c;
}
