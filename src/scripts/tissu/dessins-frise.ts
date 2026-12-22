// Les dessins de la frise : la corde d'or, ses nœuds, la navette et les points de couture.
import { COMMUN } from './dessins';

/** 0 : la corde ; 1 : un nœud ; 2 : la navette ; 3 : la couture entre deux périodes ; 4 : le brin qui tient une pièce ; 5 : le fil qui attend ; 6 : la corde couchée. */
export const CORDE = `${COMMUN}
uniform int uMode;
uniform vec3 uBase,uBille;
uniform vec4 uNoeud;
vec3 corde(float l,float y,float b,float ombre){
  float u=fract((y+l*7.5)/12.5)-.5;
  vec2 g=vec2(l*1.1,u*1.7)+vec2(.24,-.18)*sin(y*1.7-l*6.)*net();
  return eclairer(OR*(.94+.12*h1(floor((y+l*7.5)/12.5))),g,vec3(.45,.9,0.),b,mix(.4,1.14,sqrt(max(1.-l*l,0.)))*mix(.5,1.1,cos(PI*u))*ombre,2.);
}
void main(){
  vec2 p=vP,c=uTaille*.5;
  if(uMode==0){
    float y=p.y+uNoeud.x,x=p.x-c.x-2.2*sin(y*.0125+uT*.55)-1.1*sin(y*.031-uT*.8),l=x/uNoeud.y;
    if(abs(l)>1.) discard;
    rendre(corde(l,y,1.3,1.),1.); return;
  }
  if(uMode==6){
    float y=p.x,x=p.y-c.y-1.8*sin(y*.018+uT*.7),l=x/uNoeud.y,u=fract((y+l*7.5)/12.5)-.5;
    if(abs(l)>1.) discard;
    rendre(eclairer(OR*(.94+.12*h1(floor((y+l*7.5)/12.5))),vec2(u*1.7,l*1.1)+vec2(-.18,.24)*sin(y*1.7-l*6.)*net(),vec3(.9,.45,0.),1.3,mix(.4,1.14,sqrt(max(1.-l*l,0.)))*mix(.5,1.1,cos(PI*u)),2.),1.); return;
  }
  if(uMode==5){
    float y=p.y+uNoeud.x,x=p.x-c.x-2.2*sin(y*.0125+uT*.55)-1.1*sin(y*.031-uT*.8),l=x/1.5;
    if(abs(l)>1.) discard;
    rendre(eclairer(COTON*.5,vec2(l*1.1,.3*sin(y*1.8)*net()),vec3(0.,1.,0.),.2,mix(.5,1.,1.-l*l),1.2),1.); return;
  }
  if(uMode==1){
    vec2 q=(p-c)/uNoeud.y; float r=length(q),a=atan(q.y,q.x);
    if(r<.6){
      vec2 k=q/.6; float z=sqrt(max(1.-dot(k,k),0.)); vec2 u=k/(1.+z*.4);
      float t1=u.x*.8+u.y*.6,t2=u.x*-.6+u.y*.8,w=smoothstep(-.12,.12,sin(t2*2.6+.7)); float o=mix(sin(t1*15.),sin(t2*15.),w); vec2 d=mix(vec2(.8,.6),vec2(-.6,.8),w);
      rendre(eclairer(uBille*(.93+.14*o),k*1.3+d*o*.36*net(),vec3(d.y,-d.x,0.),1.6,mix(.42,1.14,z)*mix(.76,1.06,o*.5+.5),2.),uNoeud.z); return;
    }
    // Une rondelle de tissu à la couleur de la série, cousue sous le nœud.
    float bord=.95+.035*sin(a*11.);
    if(r>bord) discard;
    vec2 g; float creux,fil; vec3 T; toile(p,g,creux,T,fil); vec3 base=uBase*(.86+.28*fil); float b=.3;
    g+=q/r*smoothstep(bord-.12,bord,r)*1.1; creux*=mix(.45,1.,smoothstep(.6,.76,r));
    float s=abs(fract(a/6.2832*13.)-.5),n=length(vec2(max(s-.27,0.)*3.6,r-.8))/.055;
    if(n<1.){ base=COTON; g=vec2(0.); creux=1.05; } else if(n<1.9) creux*=.72;
    rendre(eclairer(base,g,T,b,creux,1.3),uNoeud.z); return;
  }
  if(uMode==2){
    float n=(p.y-c.y)/c.y,f=1.-n*n,L=c.x*.92*pow(max(f,0.),.62),l=(p.x-c.x)/max(L,.01);
    if(abs(l)>1.) discard;
    float bobine=step(abs(n),.4)*step(abs(l),.52);
    vec3 bois=mix(vec3(.12,.052,.018),vec3(.27,.125,.042),.5+.5*sin(p.x*2.3+2.*sin(p.y*.11)));
    vec2 g=bobine>.5?vec2(l*1.6,.5*sin(p.y*1.9)):vec2(l*1.25,n*.6);
    rendre(eclairer(mix(bois,OR,bobine),g,vec3(bobine,1.-bobine,0.),1.2,mix(.5,1.12,sqrt(1.-l*l))*(bobine>.5?mix(.75,1.05,cos(p.y*1.9)*.5+.5):mix(1.,.55,step(abs(n),.46)*step(abs(l),.62))),1.8),1.); return;
  }
  if(uMode==3){
    float i=floor(p.x/25.),x=(p.x-(i+.5)*25.),y=p.y-c.y-(h1(i)-.5)*3.-x*(h1(i*3.3)-.5)*.12,d=length(vec2(max(abs(x)-8.,0.),y))/1.7;
    if(d>1.) discard;
    rendre(eclairer(COTON,vec2(sign(x)*smoothstep(6.,9.5,abs(x))*.8,y/1.7*1.2)+vec2(.25)*sin(x*1.9+y*2.)*net(),vec3(1.,0.,0.),.4,mix(.6,1.1,sqrt(1.-d*d)),1.5),1.); return;
  }
  float t=p.x/uTaille.x,y=(p.y-c.y-uNoeud.x*sin(PI*t))/2.3;
  if(abs(y)>1.) discard;
  float u=fract((p.x+y*2.5)/6.)-.5;
  rendre(eclairer(OR,vec2(u*1.5,y*1.2),vec3(1.,.4,0.),1.1,mix(.5,1.12,sqrt(1.-y*y))*mix(.6,1.08,cos(PI*u)),1.9),uNoeud.z);
}`;
