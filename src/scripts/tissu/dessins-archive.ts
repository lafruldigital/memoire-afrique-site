// Le geste signature : une archive tissée. Chaque fil de trame prend la couleur du document à sa place ;
// quand l'étoffe se tend, les fils s'effacent et le document apparaît tel quel.
import { COMMUN } from './dessins';

export const ARCHIVE = `${COMMUN}
uniform sampler2D uImage;
uniform vec2 uCentre;
uniform vec3 uBande;
uniform float uFront,uPasses,uNet,uImageRatio;
vec2 dansImage(vec2 p){
  float r=uTaille.x/uTaille.y/uImageRatio; vec2 k=r>1.?vec2(1.,1./r):vec2(r,1.);
  return p/uTaille*k+(1.-k)*uCentre;
}
void main(){
  vec2 p=vP, dx=dFdx(dansImage(p)), dy=dFdy(dansImage(p));
  float reste=1.-uNet, detail=net()*reste, fil=0.;
  // Le métier monte : le bas est tissé d'abord, la navette va et vient.
  if(uFront<uPasses){
    float P=uTaille.y/uPasses, y=uTaille.y-p.y, k=floor(y/P), f=floor(uFront), r=fract(uFront), x=p.x/uTaille.x;
    if(mod(k,2.)>.5) x=1.-x;
    if(k>f) discard;
    if(k==f){
      float m=y-(k+.5)*P;
      if(x>r){
        float n=(x-r)*uTaille.x/26.-1., forme=1.-n*n;
        if(forme<0.||abs(m)>8.5*pow(forme,.7)) discard;
        float v=m/(8.5*pow(forme,.7)+.01);
        rendre(eclairer(mix(vec3(.17,.075,.025),OR,step(abs(n),.38)*step(abs(v),.45)),vec2(n*.7,-v*1.3),vec3(1.,0.,0.),1.2,1.,1.5),1.); return;
      }
      fil=smoothstep(2.4,1.2,abs(m-P*.5+2.));
    }
  }
  // Une tapisserie : la trame cache la chaîne et passe tour à tour dessus et dessous.
  float fin=max(clamp(uTaille.x/1000.,.64,1.),uPx*1.22); // jamais plus fins que l'écran ne peut montrer ; fils plus fins sur un petit écran : le document se devine
  vec2 pas=vec2(5.2,3.)*fin, c=p/pas; float rang=floor(c.y); c.x+=.5*mod(rang,2.);
  vec2 i=floor(c), u=fract(c)-.5;
  vec2 centre=(i+.5)*pas; centre.x-=.5*mod(rang,2.)*pas.x;
  vec3 large=pow(textureLod(uImage,dansImage(centre),log2(max(1.,float(textureSize(uImage,0).x)*pas.x*.42/uTaille.x))).rgb,vec3(2.2));
  vec3 fine=pow(textureGrad(uImage,dansImage(p),dx,dy).rgb,vec3(2.2));
  large=clamp((large-.2)*1.22+.2,.004,1.)*(.86+.28*h1(rang*3.1+floor(c.x/9.)*.37));
  // Un fil d'or, de loin en loin.
  large=mix(large,OR*1.15,.6*step(.972,h1(rang*1.93+4.)));
  float s=sin(PI*u.y), k=cos(PI*u.y), b=cos(PI*u.x);
  vec2 g=vec2(sin(PI*u.x)*.55,s*1.35)*detail;
  float creux=mix(1.,mix(.36,1.1,k)*mix(.78,1.04,b),detail);
  vec3 base=mix(large,fine,smoothstep(0.,1.,uNet));
  float lustre=.42*reste;
  // Lisières de coton, tant que l'étoffe est une étoffe.
  float bord=min(p.x,uTaille.x-p.x);
  float bas=uTaille.y-p.y;
  if(min(bord*1.3,bas)<11.*reste) base=(min(bord*1.3,bas)<4.5?COTON*.95:uBande*1.15)*(.84+.24*h1(rang+floor(bord/3.)));
  if(fil>0.){ base=mix(base,OR*1.3,fil); g*=1.-fil; creux=mix(creux,1.,fil); lustre=mix(lustre,1.6,fil); }
  creux*=mix(1.,.5,reste*smoothstep(40.,0.,p.y));
  rendre(eclairer(base,g,vec3(1.,0.,0.),lustre,creux,mix(1.7,1.,uNet)),1.);
}`;
