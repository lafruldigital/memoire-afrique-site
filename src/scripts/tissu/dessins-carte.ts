// Les dessins de la carte : une tapisserie sombre, l'Afrique brodée en épaisseur, des cordons qui passent au-dessus.
import { COMMUN, VENT } from './dessins';

/** 0 : la mer, en toile sombre ; 1 : l'épaisseur des terres ; 2 : le dessus des terres, brodé ; 3 : un lieu. */
export const TERRES = `${COMMUN}
uniform int uMode;
uniform sampler2D uTerres;
uniform vec4 uUV,uPerle;
uniform float uLod;
uniform vec3 uBase;
uniform sampler2D uZones,uZonesAvant;
uniform float uPousse;
float terre(vec2 p,float flou){ return textureLod(uTerres,uUV.xy+p*uUV.zw,max(uLod+log2(flou),0.)).r; }
/** Un territoire : la teinte, et la profondeur depuis son bord (0) jusqu'à son cœur (1). */
vec4 zone(sampler2D t,vec2 p){ return textureLod(t,uUV.xy+p*uUV.zw,0.); }
void main(){
  vec2 p=vP,g; float creux,b=.3,fil; vec3 T,base;
  if(uMode==3){
    // Un lieu : une perle de fil d'or. Emplacement discuté : un simple cercle de points.
    vec2 c=uTaille*.5,q=(p-c)/uPerle.x; float r=length(q);
    vec2 s=(p-c-vec2(4.5,5.5))/uPerle.x; float ombre=.5*smoothstep(1.7,.5,length(s))*uPerle.z;
    if(uPerle.y>.5){
      float a=atan(q.y,q.x)/6.2832*8.,k=abs(fract(a)-.5),d=length(vec2(max(k-.27,0.)*4.2,(r-.84)))/.25;
      if(d<1.){ rendre(eclairer(OR*1.1,normalize(q+1e-4)*(r-.84)*3.4,vec3(-q.y,q.x,0.),1.2,mix(.6,1.1,1.-d*d),1.9),uPerle.z); return; }
      if(r<1.16){ rendre(eclairer(ENCRE*2.2,vec2(0.),vec3(1.,0.,0.),0.,1.,1.),uPerle.z); return; } // cœur vide
      sortie=vec4(0.,0.,0.,ombre*.6); return;
    }
    if(r<1.){
      float z=sqrt(1.-r*r); vec2 u=q/(1.+z*.35);
      float t1=u.x*.86+u.y*.5,t2=u.x*-.5+u.y*.86,w=step(0.,sin(t2*3.1+1.));
      float o=mix(sin(t1*17.),sin(t2*17.),w); vec2 d=mix(vec2(.86,.5),vec2(-.5,.86),w);
      rendre(eclairer(OR*(.92+.16*o),q*1.25+d*o*.3*net(),vec3(d.y,-d.x,0.),1.5,mix(.45,1.12,z)*mix(.78,1.05,o*.5+.5),1.9),uPerle.z); return;
    }
    if(r<1.13){ sortie=vec4(0.,0.,0.,.75*uPerle.z); return; }
    sortie=vec4(0.,0.,0.,ombre); return;
  }
  if(uMode==0){
    toile(p,g,creux,T,fil); base=uBase*(.84+.32*fil);
    // La broderie porte son ombre sur la mer.
    creux*=mix(1.,.3,terre(p+LUM.xy*17.,5.))*mix(1.,.7,terre(p,20.));
    ourlet(p,10.,base,g,creux,b);
    creux*=mix(1.,.42,smoothstep(34.,0.,p.y));
    rendre(eclairer(base,g,T,b,creux,1.7),1.); return;
  }
  if(min(min(p.x,p.y),min(uTaille.x-p.x,uTaille.y-p.y))<17.) discard; // la broderie s'arrête avant l'ourlet
  if(terre(p,.6)<.5) discard;
  float bord=terre(p,5.); vec2 e=vec2(3.,0.),pente=(vec2(terre(p+e.xy,5.),terre(p+e.yx,5.))-bord)*1.8;
  if(uMode==1){ rendre(eclairer(COTON*(.72+.2*h1(floor(p.x*.5)+floor(p.y*.5)*3.)),-pente*3.4,vec3(0.,1.,0.),.1,.6,1.),1.); return; }
  // Dessus : des rangs de points lancés, bordés d'un cordonnet.
  float R=5.,rang=floor(p.y/R),v=fract(p.y/R)-.5,x=p.x/27.+h1(rang)*9.,w=fract(x)-.5,n=floor(x),detail=net();
  float bout=smoothstep(.43,.5,abs(w));
  g=vec2(bout*sign(w)*.6,sin(PI*v)*1.05)*mix(.5,1.,detail)+vec2(.2,-.28)*sin(p.x*1.15+p.y*2.7)*detail;
  creux=mix(.6,1.06,cos(PI*v))*mix(1.,.76,bout);
  base=COTON*vec3(.83,.79,.71)*(.86+.22*h1(rang*3.1+n*7.7)); T=vec3(1.,0.,0.);
  // Les territoires : des points croisés sur ceux du fond. Au bord, les fils se défont un à un : l'étendue est approximative.
  float col=floor(p.x/4.4),mx=fract(p.x/4.4)-.5,y=p.y/21.+h1(col+53.)*7.,my=fract(y)-.5,m=floor(y),tirage=h1(col*2.7+m*9.1);
  vec2 q=vec2((col+.5)*4.4,(m+.5-h1(col+53.)*7.)*21.); vec4 za=zone(uZonesAvant,q),zb=zone(uZones,q);
  float defait=.02+.36*tirage*tirage;
  bool neuf=zb.a>max(defait,(1.-uPousse)*1.04+(tirage-.5)*.1),vieux=za.a>max(defait,uPousse*1.04+(tirage-.5)*.1);
  // Présent avant et après : le territoire reste en place.
  if(min(za.a,zb.a)>defait&&distance(za.rgb,zb.rgb)<.02) neuf=true;
  if(neuf||vieux){
    vec3 teinte=pow(neuf?zb.rgb:za.rgb,vec3(2.2)); float fin=smoothstep(.4,.5,abs(my));
    g=vec2(sin(PI*mx)*1.1,fin*sign(my)*.6)*mix(.5,1.,detail)+vec2(.2,-.28)*sin(p.y*1.15+p.x*2.7)*detail;
    creux=mix(.62,1.12,cos(PI*mx))*mix(1.,.74,fin);
    base=teinte*(.94+.5*h1(col*3.1+m*7.7)); T=vec3(0.,1.,0.); b=.5;
  }
  float k=(bord-.63)/.13;
  if(abs(k)<1.){
    vec2 dir=normalize(-pente+1e-5),t=vec2(-dir.y,dir.x);
    g=dir*k*-1.25+t*.35*sin(dot(p,t)*1.5+k*2.)*detail; creux=mix(.55,1.12,sqrt(1.-k*k)); base=COTON*.94; T=vec3(t,0.); b=.45;
  } else if(k<=-1.){ g=-pente*3.; creux=.8; }
  rendre(eclairer(base,g,T,b,creux,1.28),1.);
}`;

/** Un cordon de deux fils, l'un à la couleur de la série, l'autre en coton : il se voit sur la terre comme sur la mer. */
export const SOMMETS_CORDON = `#version 300 es
precision highp float;
layout(location=0) in vec2 aLieu;
layout(location=1) in vec2 aSens;
layout(location=2) in vec4 aFil; // côté, avancée, hauteur, longueur
uniform vec4 uRect,uVue,uVent,uPlan;
uniform vec3 uGrille,uPlace;
uniform float uT,uLarge,uArc,uSol,uOmbreCordon;
out vec2 vP,vS;
out float vZ,vT;
out vec2 vLieu;
${VENT}
void main(){
  vec2 p=uPlace.xy+aLieu*uPlace.z,n=normalize(vec2(-aSens.y,aSens.x)); float h=aFil.z*uPlace.z*uArc;
  if(uOmbreCordon>.5){ p+=vec2(.5,.58)*(h+5.); h=0.; }
  p+=n*aFil.x*uLarge*.5;
  vec2 c=uRect.xy+uRect.zw*.5; float z=relief(p);
  vS=vec2(relief(p+vec2(5.,0.))-z,relief(p+vec2(0.,5.))-z)/5.+uPlan.yz; z+=uPlan.x+dot(uPlan.yz,p-c)+uSol+h;
  vP=vec2(aFil.w*uPlace.z,aFil.x); vT=aFil.y; vZ=0.; vLieu=p-uRect.xy;
  float w=(1100.-z)/1100.; vec2 e=uVue.zw+(p-uVue.zw)/w; e.y-=uGrille.z;
  gl_Position=vec4((e.x/uVue.x*2.-1.)*w,(1.-e.y/uVue.y*2.)*w,0.,w);
}`;
export const CORDON = `${COMMUN}
in float vT;
in vec2 vLieu;
uniform vec3 uBase;
uniform float uTrace,uForce,uOmbreCordon;
void main(){
  if(vT>uTrace||min(min(vLieu.x,vLieu.y),min(uTaille.x-vLieu.x,uTaille.y-vLieu.y))<4.) discard;
  float l=vP.y;
  if(uOmbreCordon>.5){ sortie=vec4(0.,0.,0.,.42*uForce*(1.-l*l)); return; }
  float u=fract((vP.x+l*5.)/13.),brin=step(.62,u),w=brin>.5?(u-.81)/.19:(u-.31)/.31;
  vec3 base=mix(uBase,COTON,brin);
  vec2 g=vec2(w*.8,l*1.15)+vec2(.2)*sin(vP.x*1.9-l*3.)*net();
  rendre(eclairer(base,g,vec3(1.,.5,0.),.6,mix(.5,1.12,sqrt(max(1.-l*l,0.)))*mix(.62,1.08,sqrt(max(1.-w*w,0.))),1.7),uForce);
}`;
