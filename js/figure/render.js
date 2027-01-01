// WebGL-2-Zeichner fuer die Uebungsfigur: Figur mit Muskelrelief und Geraet in weichem Studiolicht.
import { matMul, lookAt, persp, orthoM, project, delta, halb, HALS, drehachse, halsende, mirrorM, toWorld, add, mul, norm, dot, smooth, spiegel, biege, BIEGE } from './mathe.js';
import { an, netzhaltung, ruheVon } from './haltung.js';
import { FAULTIER } from './faultier.js';
import { art } from './anatomie.js';
import { STRAEHNEN } from './haare.js';

export { ruheVon };

const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
const VS_KOERPER = `${HEAD}
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aW;layout(location=3) in float aS;
layout(location=4) in vec3 aF;layout(location=5) in vec3 aE;layout(location=6) in vec4 aA;layout(location=7) in vec4 aK;uniform float uLast[38];uniform bool uKarte; // Belastung je Muskel, links und rechts
uniform mat4 uVP,uL,uR,uK,uB[6],uZ[2],uA[10],uH[4];uniform vec3 uSo[2],uSi[2],uSa[2];uniform vec3 uKurz,uBiege,uBeuge;uniform mat4 uQ,uQi;uniform vec4 uHa;uniform vec3 uHn,uHy,uHr; // Hals, siehe hals()
// uBeuge: Ruecken nach vorn und zur Seite gebogen, gedreht; uQ: Welt -> Rumpf in der Ruhehaltung, uR: Rumpf, uK: Kopf, uB: Beine, uZ: Zehen, uH: Huefte und Knie links, dann rechts (halbe Drehung), uA: je Arm Schulter, Oberarm, Ellbogen, Unterarm, Hand
out vec3 vP,vN,vF;out vec2 vE;out vec4 vL;out float vH,vHaar;out vec3 vS;uniform vec3 uHaarO;invariant gl_Position;
// Wirbelsaeule wie biege() in mathe.js, dreht die Normale mit
vec3 biege(vec3 p,inout vec3 n){
  float d=uBiege.y-p.y,l=uBiege.y-uBiege.x,g=length(uBeuge.xy);if(d<=0.)return p;
  float teil=min(d,l)/l,a=-uBeuge.z*teil,ca=cos(a),sa=sin(a);
  vec2 q=vec2(p.x*ca+(p.z-uBiege.z)*sa,(p.z-uBiege.z)*ca-p.x*sa),m=vec2(n.x*ca+n.z*sa,n.z*ca-n.x*sa);
  if(g<1e-5){n=vec3(m.x,n.y,m.y);return vec3(q.x,p.y,uBiege.z+q.y);}
  vec2 u=uBeuge.yx/g;float f=g*teil,r=l/g,s=sin(f),c=cos(f),e=max(0.,d-l),t=dot(q,u),h=dot(m,u);
  m+=u*(h*c-n.y*s-h);n=vec3(m.x,n.y*c+h*s,m.y);q+=u*(r*(1.-c)+e*s+t*c-t);
  return vec3(q.x,uBiege.y-r*s-e*c+t*s,uBiege.z+q.y);
}
// Hals: jede Ecke dreht um ihren Anteil v zwischen Rumpf (0) und Kopf (1) und sitzt auf einem Bogen, wie halsbogen() in mathe.js.
// Matrizen zu mischen, wuerde ihn beim Drehen einschnueren und beim Nicken knicken. uHa: Achse und Winkel, uHn: Halsansatz, uHy: Laengsachse, uHr: Versatz des Kopfs
const float HL=${HALS.l.toFixed(4)};
mat4 hals(float v){
  vec3 a=uHa.xyz,l=a*dot(a,uHy);float w=uHa.w,s=sin(w*v),c=cos(w*v),t=1.-c;
  vec3 b=w<1e-4?uHy*HL*v:l*HL*v+(uHy-l)*HL*s/w+cross(a,uHy)*HL*t/w;
  mat3 D=mat3(t*a.x*a.x+c,t*a.x*a.y+s*a.z,t*a.x*a.z-s*a.y,t*a.x*a.y-s*a.z,t*a.y*a.y+c,t*a.y*a.z+s*a.x,t*a.x*a.z+s*a.y,t*a.y*a.z-s*a.x,t*a.z*a.z+c);
  return mat4(vec4(D[0],0.),vec4(D[1],0.),vec4(D[2],0.),vec4(uHn+b+v*uHr-D*(uHn+HL*v*uHy),1.))*uR;
}
void main(){
  vec3 m=smoothstep(vec3(0.),vec3(1.),aF);
  vH=0.;if(uKarte){int s=aS<0.?19:0;vH=mix(uLast[s+int(aK.x+.5)],uLast[s+int(aK.y+.5)],aK.z)*smoothstep(-.12,.3,aK.w);}
  vec4 q=vec4(aP+aN*(dot(m,uKurz)+vH*.006)*smoothstep(0.,.03,abs(aP.x)),1.); // arbeitende Muskeln schwellen an, zur Koerpermitte laeuft das aus: Arbeitet nur eine Seite, klafft sonst die Naht
  int o=aS<0.?3:0;float r=1.-aW.x-aW.y-aW.z;
  // Im Schritt ziehen beide Beine gleich stark, sonst reisst das Netz beim Spreizen auf. Unterhalb der Knie nicht, dort zoege es die Waden zur Mitte
  float g=(.5-.5*smoothstep(0.,.035,abs(aP.x)))*(1.-smoothstep(0.,.3,aW.y+aW.z));float ky=min(aW.x,aW.y);int kn=aS<0.?2:0;
  mat4 M=(aW.x-ky)*((1.-g)*uB[o]+g*uB[3-o])+(aW.y-ky)*((1.-g)*uB[o+1]+g*uB[4-o])+2.*ky*uH[kn+1]+aW.z*mix(1.,0.,aE.z)*((1.-g)*uB[o+2]+g*uB[5-o])+aW.z*aE.z*uZ[o/3];
  // Schulter und Ellbogen gehen ueber einen Hilfsknochen mit halber Drehung, sonst faellt das Gelenk beim Beugen ein
  int a=aS<0.?5:0;vec2 h=min(vec2(1.),aA.xy*2.),v=max(vec2(0.),aA.xy*2.-1.);
  mat4 T=aA.w<.002?uR:aA.w>.998?uK:hals(aA.w);
  if(aA.x>0.){T=T*(1.-h.x)+uA[a]*h.x;T=T*(1.-v.x)+uA[a+1]*v.x;}
  if(aA.y>0.){T=T*(1.-h.y)+uA[a+2]*h.y;T=T*(1.-v.y)+uA[a+3]*v.y;T=T*(1.-aA.z)+uA[a+4]*aA.z;}
  // Huefte und Knie ebenso: uH dreht halb zwischen Becken und Oberschenkel, sonst wird das Gesaess spitz und das Schienbein in der Kniekehle duenn
  float t=1.-r,hh=aA.x>0.||t<.001?0.:min(r,t);mat4 H=(1.-g)*uH[kn]+g*uH[2-kn];M=M*(1.-hh/max(t,.001))+H*(2.*hh);r-=hh;
  vec4 w=T*q*r+M*q;
  vec3 n=mat3(T)*aN*r+mat3(M)*aN;
  if(uBeuge!=vec3(0.)){ // nur der Teil, der am Rumpf haengt
    vec3 nb=mat3(uQ)*aN,pb=biege((uQ*q).xyz,nb);float a=r*(1.-aA.w)*(1.-h.x)*(1.-v.x)*(1.-h.y)*(1.-v.y);
    w+=a*(uR*(uQi*vec4(pb,1.)-q));n+=a*(mat3(uR)*(mat3(uQi)*nb-aN));
  }
  // Wo sich der Arm zur Schulter hin faltet (ueber Kopf neben dem Hals), wird die Falte flach gedrueckt, sonst steht sie als Spitze heraus. uSo: Gelenk, uSi: Faltseite, Laenge = wie stark, uSa: Richtung des Oberarms
  if(aA.x>0.&&aA.y<.5){int j=aS<0.?1:0;float g=length(uSi[j]);if(g>.01){vec3 i=uSi[j]/g;vec3 e=w.xyz-uSo[j];float d=dot(e,i),b=max(h.x-v.x,v.x*(1.-smoothstep(.02,.14,dot(e,uSa[j]))))*g;b=b*(2.-b);if(d>.022){w.xyz-=i*(d-.022)*b*.8;n=normalize(n)+i*b*.8;}}}
  vHaar=aW.z>.01?0.:aE.z;vS=aP-uHaarO;
  vP=w.xyz;vN=normalize(n);vF=aF;vE=aE.xy;vL=uL*vec4(vP+vN*.01,1.);gl_Position=uVP*vec4(vP,1.);
}`;
const VS_GERAET = `${HEAD}
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aM;
uniform mat4 uVP,uL,uT;out vec3 vP,vN;out vec4 vL;out vec2 vB;flat out int vM;flat out float vF; // uT bewegt das Teil, vF: 1 = Faultier, vB: Ort in seinem Bild (gepackt in aM, siehe Mesh.faultier())
void main(){vP=(uT*vec4(aP,1.)).xyz;vN=mat3(uT)*aN;float m=floor(aM+.5),w=floor(m/65536.);m-=w*65536.;vF=min(w,1.);vB=vec2(floor(m/256.),mod(m,256.))/255.;vM=int(w>0.?w-1.:m);vL=uL*vec4(vP+vN*.012,1.);gl_Position=uVP*vec4(vP,1.);gl_Position.z-=vF*.0006;}`;
const LICHT = `
uniform sampler2DShadow uSch;uniform vec3 uSonne,uAuge;
float schatten(vec4 l,float weich){vec3 c=l.xyz/l.w*.5+.5;if(c.z>1.||any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return 1.;
  float s=0.;float a=6.2831*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<12;i++){float t=float(i)*2.399;float r=sqrt((float(i)+.5)/12.);s+=texture(uSch,vec3(c.xy+R*vec2(cos(t),sin(t))*r*weich,c.z-.002));}return s/12.;}
vec3 ton(vec3 c){return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}`;
const FS_KOERPER = `${HEAD}
in vec3 vP,vN,vF;in vec2 vE;in vec4 vL;in float vH,vHaar;in vec3 vS;out vec4 aus;
uniform float uHaarK;uniform vec3 uHaarA,uHaarV; // Achse, auf die alle Straehnen zulaufen, und eine Richtung quer dazu
uniform vec3 uHaut,uHaar,uHaupt,uRuhe,uNeben,uAct,uStufen[4];uniform bool uDurch,uKarte;
${LICHT}
float zufall(float i,float n){return fract(sin(mod(i,n)*91.7+n)*4375.85);}
float rausch(float x,float n){float i=floor(x),f=fract(x);return mix(zufall(i,n),zufall(i+1.,n),f*f*(3.-2.*f));}
// Straehnen: feine Linien, die vom Ansatz zum Wirbel (Mann) oder Dutt (Frau) laufen. Liefert Helligkeit um 0
float straehnen(){
  vec3 d=normalize(vS);float w=(atan(dot(d,cross(uHaarA,uHaarV)),dot(d,uHaarV))/6.28318+.5),r=acos(clamp(dot(d,uHaarA),-1.,1.)),b=fwidth(fract(w+.25)<.5?w:fract(w+.5))*90.;w+=.004*sin(r*9.);
  float s=.55*(rausch(w*44.,44.)-.5)+.6*(rausch(w*110.,110.)-.5)+.4*(rausch(w*230.,230.)-.5)*(1.-smoothstep(.5,2.,b));return s*smoothstep(.12,.5,r)*(1.-smoothstep(1.5,5.,b));
}
void main(){
  vec3 N=normalize(vN),V=normalize(uAuge-vP);float quer=dot(N,V);if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.02);
  vec3 m=smoothstep(vec3(-.12),vec3(.3),vF);float sum=m.x+m.y+m.z,ges=min(1.,sum); // Farbe laeuft am Rand weich aus
  float act=dot(m,uAct)/max(1e-3,sum),haupt=min(1.,(m.x+m.y)/max(1e-3,sum));
  if(uKarte){act=vH;ges=smoothstep(.3,.75,vH);haupt=1.;}
  if(uDurch){float a=(.3+.3*act)*smoothstep(.3,.7,ges)*smoothstep(0.,.35,quer);aus=vec4(mix(uNeben,uHaupt,haupt)*a*.8,a*.8);return;} // Muskel hinter dem Geraet
  float furche=vE.x,ao=vE.y;
  float ndl=dot(N,uSonne),ndv=clamp(dot(N,V),0.,1.);
  float s=mix(1.,schatten(vL,.0055),smoothstep(-.02,.3,ndl)); // am Schattenrand zaehlt die Rundung, nicht das grobe Netz
  vec3 b=mix(mix(lin(uHaut),lin(uHaar),smoothstep(.25,.75,vHaar)),mix(lin(uRuhe),lin(mix(uNeben,uHaupt,haupt)),smoothstep(.1,.85,act)),ges);
  if(uKarte){b=mix(b,lin(uStufen[0]),smoothstep(.04,.3,vH));b=mix(b,lin(uStufen[1]),smoothstep(.25,.55,vH));b=mix(b,lin(uStufen[2]),smoothstep(.5,.78,vH));b=mix(b,lin(uStufen[3]),smoothstep(.75,1.,vH));}
  b*=mix(mix(.72,.6,ges),1.,furche);
  float haar=smoothstep(.25,.75,vHaar),str=haar>0.?straehnen()*haar*uHaarK:0.;b*=1.+str*.75;
  float w=max(0.,(ndl+.18)/1.18),key=w*w*s;
  vec3 l=vec3(1.,.95,.88)*key*1.05+mix(vec3(.3,.25,.21),vec3(.62,.63,.66),N.y*.5+.5)*.62*ao;
  vec3 H=normalize(uSonne+V);
  vec3 c=b*l+pow(max(0.,dot(N,H)),26.)*.13*s*(1.+str*2.)+pow(1.-ndv,3.)*.15*ao*vec3(1.,.93,.85);
  c+=b*ges*act*act*.38;
  aus=vec4(ton(c),1.);
}`;
const FS_GERAET = `${HEAD}
in vec3 vP,vN;in vec4 vL;in vec2 vB;flat in int vM;flat in float vF;out vec4 aus;uniform vec3 uFarbe[7];uniform sampler2D uLogo;
${LICHT}
void main(){
  vec3 N=normalize(vN),V=normalize(uAuge-vP);if(dot(N,V)<0.)N=-N;
  float ndl=dot(N,uSonne),ndv=clamp(dot(N,V),0.,1.);bool st=vM==1||vM==6;vec3 b=lin(uFarbe[vM]);
  // Faultier Ton in Ton: heller auf dunklen Flaechen, dunkler auf hellen. Bild mit vormultipliziertem Alpha, daneben bleibt das Geraet
  vec4 bild=texture(uLogo,vB);if(vF>.5){if(bild.a<.02)discard;float hell=dot(bild.rgb,vec3(.3,.59,.11));b=dot(b,vec3(.33))<.25?b*(1.-bild.a*.45)+lin(uFarbe[1])*hell*hell*.75:b*(1.-bild.a*.8+hell*.55);}
  vec3 H=normalize(uSonne+V);float s=schatten(vL,.006),bod=.55+.45*smoothstep(0.,.5,vP.y);
  vec3 l=vec3(1.,.95,.88)*max(0.,ndl)*s*1.02+mix(vec3(.3,.25,.21),vec3(.62,.63,.66),N.y*.5+.5)*.6*bod;
  float gl=vM==2?14.:st?70.:34.,ks=vM==2?.08:st?.7:.16;
  vec3 R=reflect(-V,N),um=mix(vec3(.16,.13,.11),vec3(.95,.92,.88),smoothstep(-.15,.55,R.y+R.x*.25));
  aus=vec4(ton(b*l+pow(max(0.,dot(N,H)),gl)*ks*s+(st?um*b*.75:um*(.02+.1*pow(1.-ndv,4.)))),1.);
}`;
const VS_BODEN = `${HEAD}layout(location=0) in vec2 aP;uniform mat4 uVP,uL;out vec3 vP;out vec4 vL;void main(){vP=vec3(aP.x,0.,aP.y+.2);vL=uL*vec4(vP,1.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_BODEN = `${HEAD}in vec3 vP;in vec4 vL;out vec4 aus;uniform vec3 uBoden;uniform float uKraft;${LICHT}
void main(){float s=1.-schatten(vL,.012),d=length(vP.xz-vec2(0.,.2));vec2 e=vec2(vP.x/.55,(vP.z-.2)/1.2);
  float nah=exp(-dot(e,e)*1.6)*.35,a=(s*(1.-nah)+nah)*uKraft*(1.-smoothstep(1.3,2.2,d));aus=vec4(uBoden*a,a);}`;
// Wasseroberflaeche in der Hoehe uH: durchscheinend, mit feinen Wellen, am Rand laeuft sie aus. uZeit: 0 bis 1 ueber eine Runde
const VS_WASSER = `${HEAD}layout(location=0) in vec2 aP;uniform mat4 uVP;uniform float uH;uniform highp vec2 uWeit;out vec2 vP;void main(){vP=aP/2.5*uWeit;gl_Position=uVP*vec4(vP.x,uH,vP.y,1.);}`;
const FS_WASSER = `${HEAD}in vec2 vP;out vec4 aus;uniform vec3 uWasser;uniform float uZeit;uniform highp vec2 uWeit;
void main(){float t=uZeit*6.28318;vec2 p=vP;float w=sin(p.x*9.+p.y*3.+2.*t+1.3*sin(p.y*5.-t))+sin(p.y*8.-p.x*5.-3.*t+1.1*sin(p.x*7.+t));
  float g=pow(max(0.,1.-abs(w)*.9),5.),r=(1.-smoothstep(.6*uWeit.x,uWeit.x,abs(p.x)))*(1.-smoothstep(.63*uWeit.y,uWeit.y,abs(p.y))),a=(.4+.16*g)*r;aus=vec4(mix(uWasser,vec3(1.),g*.45)*a,a);}`;
const VS_SPUR = `${HEAD}layout(location=0) in vec4 aP;uniform mat4 uVP;out float vA;void main(){vA=aP.w;gl_Position=uVP*vec4(aP.xyz,1.);}`;
const FS_SPUR = `${HEAD}in float vA;out vec4 aus;uniform vec3 uFarbe;void main(){float a=vA*.5;aus=vec4(uFarbe*a,a);}`;
const FS_TIEFE = `${HEAD}void main(){}`;

/** Kehrt eine Matrix aus Drehung und Verschiebung um */
const invers = (m) => { const t = [m[12], m[13], m[14]], s = (i) => -(m[i] * t[0] + m[i + 1] * t[1] + m[i + 2] * t[2]); return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, s(0), s(4), s(8), 1]; };
const EINS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export class Buehne {
  /** daten: { koerper, geraet, ruhe, pose(k), bewegt(k), kamera, wasser? (Hoehe der Oberflaeche), karte? (Belastung je Muskel, dann st.last mit 38 Werten), spur? }. geraet: { fest, teile }, bewegt(k) liefert je Teil eine Matrix */
  constructor(canvas, daten) {
    this.c = canvas; this.d = daten = { ...daten, ruhe: netzhaltung(daten.ruhe) }; this.az = daten.kamera.az; this.el = daten.kamera.el;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL 2 fehlt');
    this.zeug = []; // alles, was Grafikspeicher belegt, fuer frei()
    const neu = (art) => { const x = gl[`create${art}`](); this.zeug.push([art, x]); return x; };
    const prog = (v, f) => {
      const p = neu('Program');
      for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const o = gl.createShader(t); gl.shaderSource(o, q); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o); gl.deleteShader(o); // lebt weiter, solange das Programm es tut
      }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    { const f = daten.ruhe.kopf, w = (q) => add(add(mul(f.X, q[0]), mul(f.Y, q[1])), mul(f.Z, q[2])), h = art === 'm' ? STRAEHNEN : { k: 1, a: [0, 0.8, -0.6] }, a = norm(h.a); this.haar = { o: toWorld(f, [0, 1.735, -0.012]), a: w(a), v: w([0, -a[2], a[1]]), k: h.k }; }
    this.pK = prog(VS_KOERPER, FS_KOERPER); this.pG = prog(VS_GERAET, FS_GERAET); this.pB = prog(VS_BODEN, FS_BODEN);
    if (daten.wasser) this.pW = prog(VS_WASSER, FS_WASSER);
    this.tK = prog(VS_KOERPER, FS_TIEFE); this.tG = prog(VS_GERAET, FS_TIEFE);
    const vao = (m, sizes) => {
      const a = neu('VertexArray'); gl.bindVertexArray(a);
      gl.bindBuffer(gl.ARRAY_BUFFER, neu('Buffer')); gl.bufferData(gl.ARRAY_BUFFER, m.V, gl.STATIC_DRAW);
      let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, m.stride * 4, o * 4); o += n; });
      if (m.I) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, neu('Buffer')); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.I, gl.STATIC_DRAW); }
      return { a, n: m.I ? m.I.length : 0 };
    };
    this.vK = vao(daten.koerper, [3, 3, 3, 1, 3, 3, 4, ...(daten.karte ? [4] : [])]);
    if (daten.spur) { // Schweif von Schlaeger, Fuss oder Ball: ein Band, das jeden Augenblick neu entsteht
      this.pS = prog(VS_SPUR, FS_SPUR); this.vS = neu('VertexArray'); this.bS = neu('Buffer'); gl.bindVertexArray(this.vS); gl.bindBuffer(gl.ARRAY_BUFFER, this.bS);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    }
    this.vF = vao(daten.geraet.fest, [3, 3, 1]); this.vT = daten.geraet.teile.map((m) => vao(m, [3, 3, 1]));
    this.vB = vao({ V: new Float32Array([-2.5, -2.5, 2.5, -2.5, -2.5, 2.5, 2.5, 2.5]), stride: 2 }, [2]);
    gl.bindVertexArray(null);
    // Faultier auf dem Geraet (Bild kommt nach; bis dahin durchsichtig)
    this.logo = neu('Texture'); gl.bindTexture(gl.TEXTURE_2D, this.logo);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    if ([daten.geraet.fest, ...daten.geraet.teile].some((m) => { for (let i = 6; i < m.V.length; i += 7) if (m.V[i] > 65535) return true; return false; })) {
      const bild = new Image(512, 512); this.bereit = new Promise((ok) => { bild.addEventListener('load', () => setTimeout(ok)); bild.addEventListener('error', ok); }); // fuer Pruefbilder
      bild.onload = () => {
        if (gl.isContextLost()) return;
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.logo);
        const blatt = document.createElement('canvas'); blatt.width = blatt.height = 512; blatt.getContext('2d').drawImage(bild, 0, 0, 512, 512); // Safari nimmt SVG nicht direkt
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, blatt); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.activeTexture(gl.TEXTURE0);
        if (daten.neu) daten.neu();
      };
      bild.src = FAULTIER;
    }
    // Schattenkarte
    const S = this.S = 1536; this.tex = neu('Texture'); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = neu('Framebuffer'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Den Grafikspeicher sofort hergeben. loseContext() allein genuegt nicht: Safari behaelt ihn sonst, bis irgendwann aufgeraeumt wird */
  frei() {
    const gl = this.gl, x = gl.getExtension('WEBGL_lose_context');
    if (!gl.isContextLost()) for (const [art, y] of this.zeug) gl[`delete${art}`](y);
    this.zeug = []; this.d = null;
    this.c.width = this.c.height = 1; // gibt auch die Bildflaeche frei
    if (x) x.loseContext();
  }

  knochen(pose) {
    const r = this.d.ruhe, seite = (p) => ['ober', 'unter', 'fuss'].map((b) => delta(r[b], p[b])), a = seite(pose);
    return new Float32Array([...a, ...(pose.re ? seite(pose.re) : a).map(mirrorM)].flat());
  }

  /** Je Schulter Gelenk und Faltseite: dorthin hat sich der Oberarm seit der Ruhehaltung gedreht */
  falten(pose) {
    const r = this.d.ruhe, S = [], I = [], A = [], nichts = [0, 0, 0, 0, 0, 0];
    if (!r.arm) return [nichts, nichts, nichts];
    [pose, pose.re || pose].forEach((p, i) => {
      const R = i && pose.re ? spiegel(pose.rumpf) : pose.rumpf, c = [r.rumpf.X, r.rumpf.Y, r.rumpf.Z].map((v) => dot(r.arm.Y, v)), a0 = add(add(mul(R.X, c[0]), mul(R.Y, c[1])), mul(R.Z, c[2])), d = mul(add(a0, mul(p.arm.Y, -1)), 0.5), s = i ? -1 : 1;
      const l = Math.hypot(...d), k = l > 0.01 ? smooth(0.12, 0.6, l) / l : 0; // d zeigt vom Arm in Ruhe zum Arm jetzt
      S.push(p.arm.o[0] * s, p.arm.o[1], p.arm.o[2]); I.push(d[0] * k * s, d[1] * k, d[2] * k); A.push(-p.arm.Y[0] * s, -p.arm.Y[1], -p.arm.Y[2]);
    });
    return [S, I, A];
  }

  /** Je Seite Huefte und Knie: halbe Drehung zwischen Becken und Oberschenkel, zwischen Ober- und Unterschenkel */
  hueften(pose) {
    const r = this.d.ruhe, B = delta(r.gesaess || r.rumpf, pose.gesaess || pose.rumpf), seite = (p, B) => { const o = delta(r.ober, p.ober); return [halb(B, o, r.ober.o, p.ober.o), halb(o, delta(r.unter, p.unter), r.unter.o, p.unter.o)]; }, a = seite(pose, B);
    return new Float32Array([...a, ...(pose.re ? seite(pose.re, mirrorM(B)) : a).map(mirrorM)].flat());
  }

  /** Je Arm fuenf Matrizen: Schulter (halbe Drehung), Oberarm, Ellbogen (halbe Drehung), Unterarm, Hand.
   *  pose.re: eigene Haltung der rechten Seite, gespiegelt angegeben (als waere sie links) */
  arme(pose, R) {
    const r = this.d.ruhe, seite = (p, R) => {
      const o = delta(r.arm, p.arm), u = delta(r.hand, p.hand), h = delta(r.griff || r.hand, p.griff || p.hand);
      return [halb(R, o, r.arm.o, p.arm.o), o, halb(o, u, r.hand.o, p.hand.o), u, h];
    }, a = seite(pose, R);
    return new Float32Array([...a, ...(pose.re ? seite(pose.re, mirrorM(R)) : a).map(mirrorM)].flat());
  }

  /** spur: { bahnen(k) -> [[Punkt, Punkt], ...], dauer, ab(k)? }: Band zwischen den zwei Punkten ueber die letzten dauer Sekunden */
  schweif(st, pal, VP) {
    const gl = this.gl, { bahnen, dauer, kraft = () => 1 } = this.d.spur, n = 44, reihen = Array.from({ length: n + 1 }, (_, i) => { const t = st.k - dauer * (1 - i / n); return t < 0 ? null : { b: bahnen(t, st.k), a: (i / n) ** 1.6 * kraft(t) }; });
    const q = [], start = [];
    for (let j = 0; j < reihen[n].b.length; j++) {
      const von = q.length / 4;
      for (const r of reihen) if (r && r.b[j]) for (const p of r.b[j]) q.push(...p, r.a);
      start.push([von, q.length / 4 - von]);
    }
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(this.pS.p); gl.uniformMatrix4fv(this.pS.u.uVP, false, VP); gl.uniform3fv(this.pS.u.uFarbe, hex(this.d.spur.farbe || pal.spur));
    gl.enable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(this.vS); gl.bindBuffer(gl.ARRAY_BUFFER, this.bS); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q), gl.DYNAMIC_DRAW);
    for (const [a, z] of start) if (z > 3) gl.drawArrays(gl.TRIANGLE_STRIP, a, z);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.enable(gl.CULL_FACE);
  }

  /** Zeichnet einen Augenblick. st = ablauf(), pal = Farben. Liefert Bildschirmorte fuer die Beschriftung */
  zeichne(st, pal) {
    const gl = this.gl, c = this.c, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
    if (!W || !H) return null;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const K = this.d.kamera, asp = W / H, fov = K.fov * Math.PI / 180, az = this.az * Math.PI / 180, el = this.el * Math.PI / 180;
    const dist = Math.max(K.breite / asp, K.hoehe) / 2 / Math.tan(fov / 2);
    const at = K.ziel, auge = add(at, mul([Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)], dist));
    const VP = matMul(persp(fov, asp, 0.5, 14), lookAt(auge, at));
    const sonne = norm(K.sonne || pal.sonne), LM = matMul(orthoM(1.75, 1.75, 0.5, 7), lookAt(add([0, 0.6, 0.2], mul(sonne, 3.5)), [0, 0.6, 0.2]));
    // z, Z: Zehen. Ohne eigene Lage gehen sie mit dem Fuss. Im Netz sind sie immer gerade, darum zaehlt vom Fuss der Ruhehaltung aus
    const p = this.d.pose(st.k), B = this.knochen(p), R = delta(this.d.ruhe.rumpf, p.rumpf), N = delta(this.d.ruhe.kopf, p.kopf), A = this.arme(p, R), HU = this.hueften(p), [FO, FI, FA] = this.falten(p), RF = this.d.ruhe.fuss, zeh = (q) => delta(RF, q.zehen || q.fuss), z = zeh(p), Z = new Float32Array([...z, ...mirrorM(p.re ? zeh(p.re) : z)]), T = this.d.bewegt(st.k);
    const bulge = st.act.map((a, i) => 0.005 * st.kurz[i] + 0.003 * a);

    // Hals: Achse und Winkel der Kopfdrehung gegen den Rumpf, dazu der Versatz, wenn der Kopf vorgeschoben ist
    const [ha, hw] = drehachse(p.rumpf, p.kopf), Hn = toWorld(p.rumpf, HALS.n), Hr = add(toWorld(p.kopf, HALS.n), mul(halsende(p.rumpf, p.kopf, HALS.n), -1));
    const Q = an(this.d.ruhe.rumpf), Qi = invers(Q), beuge = p.biegung;
    const setK = (P, vp) => { gl.useProgram(P.p); const u = P.u; gl.uniformMatrix4fv(u.uVP, false, vp); if (u.uL) gl.uniformMatrix4fv(u.uL, false, LM); gl.uniformMatrix4fv(u.uB, false, B); gl.uniformMatrix4fv(u.uR, false, R); gl.uniformMatrix4fv(u.uK, false, N); gl.uniform4f(u.uHa, ...ha, hw); gl.uniform3fv(u.uHn, Hn); gl.uniform3fv(u.uHy, p.rumpf.Y); gl.uniform3fv(u.uHr, Hr); gl.uniformMatrix4fv(u.uA, false, A); gl.uniformMatrix4fv(u.uH, false, HU); gl.uniform3fv(u.uSo, FO); gl.uniform3fv(u.uSi, FI); gl.uniform3fv(u.uSa, FA); gl.uniformMatrix4fv(u.uZ, false, Z); gl.uniform3fv(u.uKurz, bulge); if (this.d.karte) { gl.uniform1i(u.uKarte, 1); gl.uniform1fv(u.uLast, st.last); } gl.uniform3fv(u.uBeuge, beuge || [0, 0, 0]); if (beuge) { gl.uniform3f(u.uBiege, BIEGE.y0, BIEGE.y1, BIEGE.z0); gl.uniformMatrix4fv(u.uQ, false, Qi); gl.uniformMatrix4fv(u.uQi, false, Q); } };
    const setG = (P, vp) => { gl.useProgram(P.p); const u = P.u; gl.uniformMatrix4fv(u.uVP, false, vp); if (u.uL) gl.uniformMatrix4fv(u.uL, false, LM); };
    const licht = (P) => { const u = P.u; gl.uniform1i(u.uSch, 0); if (u.uSonne) gl.uniform3fv(u.uSonne, sonne); if (u.uAuge) gl.uniform3fv(u.uAuge, auge); };
    const f3 = (l, h) => l && gl.uniform3fv(l, hex(h));
    const drawK = () => { gl.bindVertexArray(this.vK.a); gl.drawElements(gl.TRIANGLES, this.vK.n, gl.UNSIGNED_INT, 0); };
    const drawG = (P) => {
      gl.uniformMatrix4fv(P.u.uT, false, EINS); gl.bindVertexArray(this.vF.a); gl.drawElements(gl.TRIANGLES, this.vF.n, gl.UNSIGNED_INT, 0);
      this.vT.forEach((v, i) => {
        const [a, b, c, , d, e, f, , g, h, j] = T[i], quer = a * (e * j - f * h) - b * (d * j - f * g) + c * (d * h - e * g) < 0; // gespiegelte Teile sind sonst von innen zu sehen
        if (quer) gl.frontFace(gl.CW); gl.uniformMatrix4fv(P.u.uT, false, T[i]); gl.bindVertexArray(v.a); gl.drawElements(gl.TRIANGLES, v.n, gl.UNSIGNED_INT, 0); if (quer) gl.frontFace(gl.CCW);
      });
    };
    // 1. Schatten
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.S, this.S); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3);
    // Figur nur mit den Rueckseiten: sonst wirft das Netz Streifen auf sich selbst
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); setK(this.tK, LM); drawK(); gl.disable(gl.CULL_FACE); setG(this.tG, LM); drawG(this.tG);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // 2. Boden, Figur, Geraet
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    { const u = this.pB.u; setG(this.pB, VP); licht(this.pB); f3(u.uBoden, pal.boden); gl.uniform1f(u.uKraft, pal.bodenKraft); gl.enable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(this.vB.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND); }
    const farbenK = (durch) => { const u = this.pK.u; licht(this.pK); f3(u.uHaar, pal.haar || pal.haut); gl.uniform3fv(u.uHaarO, this.haar.o); gl.uniform3fv(u.uHaarA, this.haar.a); gl.uniform3fv(u.uHaarV, this.haar.v); gl.uniform1f(u.uHaarK, this.haar.k); for (const n of ['Haut', 'Haupt', 'Ruhe', 'Neben']) f3(u[`u${n}`], pal[n.toLowerCase()]); gl.uniform3fv(u.uAct, st.act); gl.uniform1i(u.uDurch, durch ? 1 : 0); if (this.d.karte) gl.uniform3fv(u.uStufen, pal.stufen.flatMap(hex)); };
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    setK(this.pK, VP); farbenK(false); drawK();
    // Im Stencil steht danach, wo das Geraet vor der Figur liegt
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    setG(this.pG, VP); licht(this.pG); gl.uniform3fv(this.pG.u.uFarbe, pal.geraet.flatMap(hex));
    { const u = this.pG.u; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.logo); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uLogo, 1); }
    drawG(this.pG);
    if (this.pW) {
      const u = this.pW.u; gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(this.pW.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uH, this.d.wasser); gl.uniform2fv(u.uWeit, this.d.kamera.wasser || [1.25, 1.75]); gl.uniform1f(u.uZeit, st.anteil || 0); f3(u.uWasser, pal.wasser);
      gl.enable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(this.vB.a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.enable(gl.CULL_FACE);
    }
    if (this.pS) this.schweif(st, pal, VP);
    // 3. Zielmuskeln, die das Geraet verdeckt, scheinen durch
    gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL); gl.colorMask(false, false, false, false); setK(this.tK, VP); drawK(); gl.colorMask(true, true, true, true);
    gl.enable(gl.BLEND); setK(this.pK, VP); farbenK(true); drawK(); gl.disable(gl.BLEND);
    gl.disable(gl.STENCIL_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null);
    const ort = (q) => { const [x, y] = project(VP, q); return [(x * 0.5 + 0.5) * c.clientWidth, (0.5 - y * 0.5) * c.clientHeight]; };
    return { knochenpunkt: (b, q, rechts) => { const w = toWorld((rechts && p.re?.[b]) || p[b], b === 'rumpf' && beuge ? biege(q, beuge) : q); return ort(rechts ? [-w[0], w[1], w[2]] : w); } };
  }
}
