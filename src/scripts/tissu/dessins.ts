// Les dessins de la Toile en 3D, écrits pour la carte graphique (WebGL 2). Toutes les longueurs sont en pixels CSS.

/** Le vent : de grands plis verticaux qui dérivent. La même formule existe en JavaScript (moteur.ts) pour que les textes suivent l'étoffe. */
export const VENT = `
float vent(vec2 p){
  p/=uVent.z;
  float d=.9*sin(p.y*.0034+uT*.31);
  return 19.*sin(p.x*.0092+d-uT*.5)
       +10.*sin(p.x*.0213+d*.7+p.y*.0021-uT*.72+1.3)
       +3.6*sin(p.x*.041-p.y*.0032+uT*.9)
       +3.*sin(p.y*.0105-uT*.9+p.x*.003);
}
float tenue(float y){ return 1.-exp(-max(y-uVent.x,0.)/(150.*uVent.z)); }
float relief(vec2 p){ return tenue(p.y)*(vent(p)*uVent.y+uVent.w*sin(3.1416*clamp(p.x/uVue.x,0.,1.))); }`;

export const SOMMETS = `#version 300 es
precision highp float;
layout(location=0) in vec2 a;
uniform vec4 uRect,uVue,uVent,uPlan;
uniform float uT;
uniform vec3 uGrille;
uniform highp sampler2D uOnde;
out vec2 vP,vS;
out float vZ;
${VENT}
vec3 onde(vec2 p){
  vec2 q=clamp(vec2(p.x,p.y-uGrille.z)/uGrille.x+1.,vec2(0.),vec2(textureSize(uOnde,0))-1.001);
  ivec2 i=ivec2(q); vec2 f=q-vec2(i);
  return mix(mix(texelFetch(uOnde,i,0).xyz,texelFetch(uOnde,i+ivec2(1,0),0).xyz,f.x),mix(texelFetch(uOnde,i+ivec2(0,1),0).xyz,texelFetch(uOnde,i+ivec2(1,1),0).xyz,f.x),f.y);
}
void main(){
  vec2 p=uRect.xy+a*uRect.zw;
  float z=relief(p); vec3 o=onde(p)*tenue(p.y)*(1.-uGrille.y);
  vS=vec2(relief(p+vec2(5.,0.))-z,relief(p+vec2(0.,5.))-z)/5.+o.yz+uPlan.yz;
  z+=o.x+uPlan.x+dot(uPlan.yz,p-(uRect.xy+uRect.zw*.5));
  vP=a*uRect.zw; vZ=z;
  float w=(1100.-z)/1100.;
  vec2 e=uVue.zw+(p-uVue.zw)/w; e.y-=uGrille.z;
  gl_Position=vec4((e.x/uVue.x*2.-1.)*w,(1.-e.y/uVue.y*2.)*w,-z*.0015*w,w);
}`;

export const COMMUN = `#version 300 es
precision highp float;
in vec2 vP,vS;
in float vZ;
out vec4 sortie;
uniform vec2 uTaille;
uniform float uPx,uT;
const float PI=3.14159265;
const vec3 LUM=vec3(-.52,-.6,.608);
const vec3 COTON=vec3(.922,.863,.768), OR=vec3(.8355,.4479,.0638), ENCRE=vec3(.0494,.021,.0097);
float h1(float n){ return fract(sin(n*91.17+3.7)*43758.5453); }
float net(){ return clamp(1.75-uPx*1.05,.0,1.); }
/** Lumière rasante venue du haut à gauche. g : inclinaison du fil ; T : sens du fil ; b : brillance. */
vec3 eclairer(vec3 base,vec2 g,vec3 T,float b,float creux,float haut){
  vec3 N=normalize(vec3(-vS*1.65+g,1.));
  float d=max(dot(N,LUM),0.)/LUM.z;
  float pli=1.+clamp(vZ*.005,-.2,.12);
  vec3 H=normalize(LUM+vec3(0.,0.,1.));
  float t=dot(normalize(T+vec3(0.,0.,dot(T.xy,vS))),H);
  float s=pow(max(1.-t*t,0.),22.)*pow(max(dot(N,H),0.),6.)*b;
  float l=min((.17+.83*d)*creux*pli,haut);
  return base*l*mix(vec3(.93,.97,1.07),vec3(1.01,1.,.98),clamp(d*.7,0.,1.))+s*mix(vec3(1.),base*3.,.55)*creux*.34;
}
/** Toile simple : un fil dessus, un fil dessous. */
void toile(vec2 p,out vec2 g,out float creux,out vec3 T,out float fil){
  vec2 pas=vec2(5.6,4.2),c=p/pas,i=floor(c),u=fract(c)-.5,s=sin(PI*u),k=cos(PI*u); float detail=net();
  bool trame=mod(i.x+i.y,2.)>.5;
  g=(trame?vec2(s.x*.34,s.y*.95):vec2(s.x*.95,s.y*.34))*detail;
  g+=(trame?vec2(.16,-.2):vec2(-.2,.16))*sin((trame?p.x*1.3+p.y*2.4:p.y*1.3+p.x*2.4))*detail;
  creux=mix(1.,mix(.5,1.08,sqrt(max(k.x*k.y,0.))),detail);
  T=trame?vec3(1.,0.,0.):vec3(0.,1.,0.); fil=h1(trame?i.y+7.:i.x+331.);
}
/** Bord replié, puis point de couture à la main. */
void ourlet(vec2 p,float ou,inout vec3 base,inout vec2 g,inout float creux,inout float b){
  vec2 e=min(p,uTaille-p); float d=min(e.x,e.y);
  vec2 dir=e.x<e.y?vec2(p.x<uTaille.x*.5?-1.:1.,0.):vec2(0.,p.y<uTaille.y*.5?-1.:1.);
  g+=dir*smoothstep(4.5,0.,d)*1.1; creux*=mix(1.,.72,smoothstep(1.4,0.,abs(d-ou*.62)));
  float l=e.x<e.y?p.y:p.x,w=(fract(l/13.)-.5)*13.,n=length(vec2(max(abs(w)-3.4,0.),d-ou))/1.2;
  if(n<1.){ base=COTON; g=dir*(d-ou)*-.8; creux=mix(.75,1.1,1.-n*n); b=.4; }
  else if(n<2.1) creux*=.74;
}
void rendre(vec3 c,float a){ sortie=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*a,a); }`;

/** L'étoffe tissée : fond de toile, motif broché en relief, image, ourlet, tissage en cours. */
export const ETOFFE = `${COMMUN}
uniform vec3 uBase;
uniform vec4 uZone,uZoneImage;
uniform vec2 uMaille,uMotifN;
uniform sampler2D uMotif,uImage;
uniform float uDeroule,uFront,uPasses,uTexte,uOurlet,uPoint,uImageMix,uImageRatio,uOmbreHaut;
vec4 maille(vec2 c){ if(c.y<0.||c.y>=uMotifN.y) return vec4(0.); return texelFetch(uMotif,ivec2(mod(floor(c.x),uMotifN.x),floor(c.y)),0); }
void main(){
  vec2 p=vP, dx=dFdx(p), dy=dFdy(p);
  // Enroulée : au-dessous du rouleau, rien ; sur le rouleau, l'étoffe tourne autour d'un cylindre.
  float tour=2.;
  if(uDeroule<9000.){ tour=(p.y-uDeroule)/20.; if(tour>1.) discard; if(tour>-1.) p.y=uDeroule+20.*asin(tour); }
  float rang=floor(p.y/4.2);
  float lis=h1(rang)*1.7*(1.-uOurlet);
  if(p.x<lis||p.x>uTaille.x-lis) discard;
  float fil=0.;
  if(uFront<900.){
    float P=max(uTaille.y/uPasses,1.), k=floor(p.y/P), f=floor(uFront), r=fract(uFront), x=p.x/uTaille.x;
    if(mod(k,2.)>.5) x=1.-x;
    if(k>f) discard;
    if(k==f){
      float m=p.y-(k+.5)*P;
      if(x>r){
        float n=(x-r)*uTaille.x/20.-1.;
        float forme=1.-n*n;
        if(forme<0.||abs(m)>7.5*pow(forme,.7)) discard;
        float v=m/(7.5*pow(forme,.7)+.01);
        rendre(eclairer(mix(vec3(.17,.075,.025),OR,step(abs(n),.38)*step(abs(v),.45)),vec2(n*.7,v*1.3),vec3(1.,0.,0.),1.2,1.,1.5),1.); return;
      }
      fil=smoothstep(2.6,1.4,abs(m));
    }
  }
  float detail=net();
  float zoneTexte=smoothstep(uTexte-12.,uTexte+10.,p.y);
  // Fond : un fil dessus, un fil dessous.
  vec2 pas=vec2(5.6,4.2), c=p/pas, i=floor(c), u=fract(c)-.5, s=sin(PI*u), k=cos(PI*u);
  bool trame=mod(i.x+i.y,2.)>.5;
  vec2 g=(trame?vec2(s.x*.34,s.y*.95):vec2(s.x*.95,s.y*.34))*detail;
  g+=(trame?vec2(.16,-.2):vec2(-.2,.16))*sin((trame?p.x*1.3+p.y*2.4:p.y*1.3+p.x*2.4))*detail;
  float creux=mix(1.,mix(.5,1.08,sqrt(max(k.x*k.y,0.))),detail);
  vec3 T=trame?vec3(1.,0.,0.):vec3(0.,1.,0.);
  vec3 base=uBase*(.86+.28*h1(trame?i.y+7.:i.x+331.));
  float b=.32;
  // Motif : des fils de couleur passés par-dessus, plus épais.
  vec2 m=p-uZone.xy;
  if(uZone.w>0.&&m.x>0.&&m.y>0.&&m.x<uZone.z&&m.y<uZone.w){
    vec2 q=vec2((m.x-uZone.z*.5)/uMaille.x+uMotifN.x*.5,m.y/uMaille.y);
    vec4 t=maille(q);
    if(t.a>.5){
      float v=fract(q.y)-.5, w=fract(q.x/5.+h1(floor(q.y)*7.3+uMotifN.y))-.5;
      float bout=smoothstep(.4,.5,abs(w));
      if(maille(q+vec2(sign(fract(q.x)-.5),0.)).a<.5) bout=max(bout,smoothstep(.1,.5,abs(fract(q.x)-.5))*.9);
      g=vec2(bout*sign(w)*.7,sin(PI*v)*1.55)*mix(.55,1.,detail);
      g+=vec2(.22,-.3)*sin(m.x*1.15+m.y*2.7)*detail;
      creux=mix(.34,1.12,cos(PI*v))*mix(1.,.62,bout);
      base=pow(t.rgb,vec3(2.2))*(.9+.2*h1(floor(q.y)*3.1+floor(q.x/5.)));
      T=vec3(1.,0.,0.); b=(t.r>.8&&t.b<.35)?1.5:.5;
    } else {
      // Les fils du motif portent une ombre sur le fond.
      float o=maille(q+vec2(-.75,-.6)).a+maille(q+vec2(-.3,-.35)).a;
      creux*=o>.5?.5:1.;
    }
  }
  if(uImageMix>0.){
    vec2 q=(p-uZoneImage.xy)/uZoneImage.zw;
    if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){
      vec2 cote=vec2(1.4,1.05); float r=uZoneImage.z/uZoneImage.w/uImageRatio; vec2 k2=r>1.?vec2(1.,1./r):vec2(r,1.);
      vec2 z=((floor(p/cote)+.5)*cote-uZoneImage.xy)/uZoneImage.zw-.5; z*=k2;
      float a=uImageMix*step(h1(floor(p.y/4.2)*1.7),uImageMix*1.01);
      vec4 vue=textureGrad(uImage,clamp(z+.5,0.,1.),dx/uZoneImage.zw*k2,dy/uZoneImage.zw*k2); a*=vue.a; // un motif sans fond laisse voir l'étoffe
      base=mix(base,pow(vue.rgb,vec3(2.2)),a);
      g=mix(g,(trame?vec2(s.x*.25,s.y*.6):vec2(s.x*.6,s.y*.25))*detail,a); creux=mix(creux,mix(.72,1.05,k.x*k.y),a); b=mix(b,.25,a);
    }
  }
  if(fil>0.){ base=mix(base,OR*1.3,fil); g=mix(g,vec2(0.),fil); creux=mix(creux,1.,fil); b=mix(b,1.6,fil); }
  g*=mix(1.,.42,zoneTexte); creux=mix(creux,mix(1.,creux,.4)*.98,zoneTexte); b*=1.-zoneTexte*.85;
  if(uOurlet>0.) ourlet(p,uPoint,base,g,creux,b);
  creux*=mix(1.,.42,uOmbreHaut*smoothstep(34.,0.,p.y));
  float haut=mix(1.9,.98,zoneTexte);
  if(uDeroule<9000.){
    if(tour>-1.){ g=g*.5+vec2(0.,tour*1.7); creux*=mix(.4,1.12,sqrt(max(1.-tour*tour,0.))); haut=1.7; }
    else creux*=mix(.5,1.,clamp((-tour-1.)/2.4,0.,1.));
  }
  rendre(eclairer(base,g,T,b,creux,haut),1.);
}`;

/** Les fils tendus qui attendent la trame, et la frange nouée. */
export const FILS = `${COMMUN}
uniform vec3 uTeintes[4];
uniform float uFrange,uTension,uOmbreHaut,uLisiere;
void main(){
  vec2 p=vP; float X=p.x; float bas=uTaille.y; float ombre=1.;
  if(uFrange>0.){
    float G=uTaille.x/max(floor(uTaille.x/19.),1.), n=floor(p.x/G), c=(n+.5)*G, y=p.y-(uTaille.y-uFrange+14.+h1(n+uTaille.x)*7.);
    float w=y<0.?mix(1.,.26,smoothstep(-30.,-3.,y)):mix(.26,.7,smoothstep(2.,30.,y));
    vec2 q=vec2((p.x-c)/5.4,y/4.6);
    if(dot(q,q)<1.&&uTension>=1.){ rendre(eclairer(COTON,q*1.1+vec2(.25)*sin(q.x*7.+q.y*9.)*net(),vec3(1.,0.,0.),.3,mix(.6,1.05,1.-dot(q,q)),1.4),1.); return; }
    float l=(p.x-c)/(G*.5)/w; if(abs(l)>1.&&y>-30.) discard;
    X=c+l*G*.5; ombre=mix(1.,.62,smoothstep(12.,0.,abs(y))); bas-=h1(floor(X/4.6)+n)*16.;
  }
  X+=1.5*sin(p.y*.021+p.x*.047-uT*.7)+.6*sin(p.y*.05-uT*1.1+p.x*.21);
  float i=floor(X/4.6), l=(fract(X/4.6)-.5)/.35, fond=1.;
  if(abs(l)>1.){ float Y=X+2.3; i=floor(Y/4.6)+57.; l=(fract(Y/4.6)-.5)/.4; fond=.2; if(abs(l)>1.) discard; }
  if(p.y>min(bas,uTension*uTaille.y*(1.+h1(i)*.25))) discard;
  vec3 base=uTeintes[int(pow(h1(i),1.35)*3.999)]*(.8+.35*h1(i*3.3));
  if(uLisiere>0.&&min(p.x,uTaille.x-p.x)<9.&&fond>.5) base=COTON*.9;
  vec2 g=vec2(l*1.25,.3*sin(p.y*1.5+l*1.6)*net());
  float creux=mix(.55,1.1,sqrt(1.-l*l))*fond*ombre*mix(1.,.35,uOmbreHaut*smoothstep(38.,0.,p.y));
  rendre(eclairer(base,g,vec3(0.,1.,0.),.55*fond,creux,1.7),1.);
}`;

/** 0 : ombre portée ; 1 : l'ensouple, la barre où les fils sont attachés ; 2 : points de couture entre deux bandes. */
export const DIVERS = `${COMMUN}
uniform int uMode;
uniform vec4 uOmbre;
void main(){
  vec2 p=vP;
  if(uMode==0){
    vec2 d=abs(p-uTaille*.5)-(uTaille*.5-uOmbre.x);
    float f=length(max(d,0.))+min(max(d.x,d.y),0.);
    sortie=vec4(0.,0.,0.,uOmbre.y*smoothstep(uOmbre.x*.95,-uOmbre.x*.55,f)); return;
  }
  if(uMode==1){
    float v=p.y/uTaille.y*2.-1., e=min(p.x,uTaille.x-p.x), R=1.;
    if(e<7.){ R=sqrt(max(1.-pow((7.-e)/7.,2.),0.)); if(abs(v)>R) discard; v/=max(R,.05); }
    float veine=.5+.5*sin(p.y*2.1+3.*sin(p.x*.017)+1.2*sin(p.x*.061));
    vec3 base=mix(vec3(.13,.06,.022),vec3(.3,.145,.05),veine*.7+.3*h1(floor(p.y*1.3)));
    vec2 g=vec2(0.,v*1.35); float creux=mix(.42,1.1,sqrt(max(1.-v*v,0.))); float b=.9;
    float a=(fract(p.x/26.)-.5)*26.;
    if(abs(a)<5.4&&e>14.){ float w=fract((a+v*1.2)/3.6)-.5; base=COTON*(.85+.2*h1(floor(p.x/26.)+floor((a+v*1.2)/3.6))); g=vec2(w*1.7,v*1.2); creux=mix(.5,1.08,cos(PI*w))*mix(.55,1.,sqrt(max(1.-v*v,0.))); b=.3; }
    else if(abs(a)<7.6&&e>14.) creux*=.6;
    rendre(eclairer(base,g,vec3(1.,0.,0.),b,creux,1.6),1.); return;
  }
  float n=floor(p.y/15.), y=(p.y-(n+.5)*15.), x=p.x-uTaille.x*.5, L=uTaille.x*.5-3.;
  float t=clamp(x/L,-1.,1.), d=length(vec2(x-t*L,y-t*(2.6+h1(n)*1.6)))/1.75;
  if(d>1.){ if(d<2.3&&abs(x)>uTaille.x*.24){ sortie=vec4(0.,0.,0.,.34); return; } discard; }
  float v=(y-t*3.4)/1.75;
  rendre(eclairer(COTON,vec2(t*.5,v*1.1),vec3(1.,.2,0.),.35,mix(.62,1.08,sqrt(max(1.-d*d,0.)))*mix(1.,.7,abs(t)),1.4),1.);
}`;
