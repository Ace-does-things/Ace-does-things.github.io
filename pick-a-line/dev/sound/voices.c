/* The players. Each function renders one note (or one hit) of one instrument into a buffer, sample by sample.
   Strings are waves running up and down a wire, drums are ringing shapes, wind is noise pushed through a space. Built with: gcc -O3 -march=native -ffast-math -shared -fPIC */
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define SR 48000.0
#define TAU 6.283185307179586
static unsigned rs=12345;static inline double rnd(void){rs=rs*1664525u+1013904223u;return (double)rs/4294967296.0;}static inline double wn(void){return rnd()*2-1;}
void seed(unsigned s){rs=s*2654435761u+7;}

/* how much a loop filter with pole p lets through at frequency f */
static double thru(double p,double f){double w=TAU*f/SR;return (1-p)/sqrt(1+p*p-2*p*cos(w));}
/* the pole that makes partials at fh ring for th seconds on a string tuned to f0 */
static double pole(double f0,double fh,double th){double want=pow(10,-3.0/(f0*th)),lo=0,hi=.95;for(int i=0;i<40;i++){double m=(lo+hi)/2;if(thru(m,fh)>want)lo=m;else hi=m;}return lo;}

/* One plucked wire. f0, how long the low part rings, how long 4 kHz rings, where it's plucked (0 bridge to .5 middle), how soft the finger is (Hz), pick noise. Two directions of swing, a hair apart. */
void pluck(float*out,int n,double f0,double t60,double th,double pos,double soft,double noise,double vel,int off){
  for(int pol=0;pol<2;pol++){double f=f0*(pol?1.00022:.99985),T=pol?t60*1.5:t60*.75,p=pole(f,4000,th*(pol?1.15:.9)),g=pow(10,-3.0/(f*T))/thru(p,f);if(g>.99995)g=.99995;
    double wd=TAU*f/SR,pd=atan2(p*sin(wd),1-p*cos(wd))/wd,D=SR/f-pd;int N=(int)floor(D-.4);double fr=D-N,a=(1-fr)/(1+fr);
    /* allpass delay isn't quite fr at f0: nudge it */
    for(int k=0;k<4;k++){double ph=atan2(-sin(wd)*1.0,a+cos(wd))-atan2(-a*sin(wd),1+a*cos(wd));double d=-ph/wd;while(d<0)d+=TAU/wd;fr+=(D-N)-d;a=(1-fr)/(1+fr);}
    double*L=calloc(N+8,sizeof(double));int w=0;double lp=0,x1=0,y1=0,e1=0,e2=0,e3=0;int P=(int)(pos*SR/f);if(P<1)P=1;int M=P+4096;double*ex=calloc(M,sizeof(double));
    /* the push of a finger: a soft thump rolled off above `soft`, then the same again upside down when it comes back off the bridge */
    double kS=1-exp(-TAU*soft/SR),kI=1-exp(-TAU*f*.8/SR);for(int i=0;i<2048;i++){double x=(i==0?1.0:0)+(i<140?noise*.06*wn()*exp(-i/45.0):0);e1+=(x-e1)*kS;e2+=(e1-e2)*kS;e3+=(e2-e3)*kI;double v=e3;ex[i]+=v;ex[i+P]-=v*.96;}
    double E=0;for(int i=0;i<M;i++)E+=ex[i]*ex[i];double K=vel*(pol?.34:.72)/sqrt(E+1e-20)*.5;
    double rel=1;int len=off>0&&off<n?off:n;for(int i=0;i<n;i++){double y=L[w];/* oldest sample */
      double ap=a*y+x1-a*y1;x1=y;y1=ap;lp=(1-p)*ap+p*lp;double in=g*lp+(i<M?ex[i]*K:0);if(i>len){rel*=.9988;in*=.994;}L[w]=in;if(++w>=N)w=0;out[i]+=(float)(in*rel);if(i>len&&rel<1e-4)break;}
    free(L);free(ex);}}

/* a wire whose pitch is bent all the way through: slide and pedal steel. fc: pitch for every sample. am: loudness for every sample */
void slide(float*out,int n,const float*fc,const float*am,const float*hit,double t60,double th,double pos,double soft){
  int Z=4096;double*L=calloc(Z,sizeof(double));int w=0;double lp=0,dc=0,e1=0,e2=0;double p=0,g=0;int hold=0;double pend[64];memset(pend,0,sizeof pend);
  int PM=4096;double*ex=calloc(PM,sizeof(double));int ew=0;
  for(int i=0;i<n;i++){double f=fc[i];if(!hold--){p=pole(f,4000,th);g=pow(10,-3.0/(f*t60))/thru(p,f);if(g>.99993)g=.99993;hold=256;}
    double wd=TAU*f/SR,pd=p/(1-p)*1.0;double D=SR/f-pd-1;int k=(int)D;double u=D-k;/* four point curve through the wire */
    #define R(q) L[(w-1-(q)+2*Z)%Z]
    double a0=R(k-1),a1=R(k),a2=R(k+1),a3=R(k+2),y=a1+.5*u*(a2-a0+u*(2*a0-5*a1+4*a2-a3+u*(3*(a1-a2)+a3-a0)));(void)wd;
    if(hit[i]>0){int P=(int)(pos*SR/f);for(int q=0;q<900;q++){double x=q==0?hit[i]:0;e1+=(x-e1)*(1-exp(-TAU*soft/SR));e2+=(e1-e2)*(1-exp(-TAU*f/SR));ex[(ew+q)%PM]+=e2*9;ex[(ew+q+P)%PM]-=e2*8.4;}}
    lp=(1-p)*y+p*lp;double in=g*lp+ex[ew];ex[ew]=0;if(++ew>=PM)ew=0;L[w]=in;if(++w>=Z)w=0;dc+=(in-dc)*.001;out[i]+=(float)((in-dc)*am[i]);}
  free(L);free(ex);}

/* a section of bowed strings: each player a little out, each with their own shake. v: how many. br: brightness Hz */
void bowed(float*L,float*R,int n,double f0,int v,double att,double rel,int off,double br,double vib,double amp,double width){
  for(int k=0;k<v;k++){double ph=rnd(),det=pow(2,(v>1?((k*2+1)/(double)v-1)*5*(k&1?1:-1)*((k>>1)&1?1:-1)+wn()*1.5:0)/1200.0),vr=5.0+rnd()*1.1,vp=rnd()*TAU,vd=vib*(.7+.6*rnd()),dr=wn()*.4,pan=v>1?((k+.5)/v*2-1)*width+wn()*.1:width*wn();if(pan>1)pan=1;if(pan<-1)pan=-1;double gl=cos((pan+1)*M_PI/4),gr=sin((pan+1)*M_PI/4),l1=0,l2=0,l3=0,nz=0,nl=0,sw=rnd()*TAU,ds=rnd()*.03*SR,a1=att*(.8+.5*rnd());
    for(int i=0;i<n;i++){double t=(i-ds)/SR;if(t<0)continue;double env=t<a1?.5-.5*cos(M_PI*t/a1):1;if(i>off){double q=(i-off)/SR/rel;env*=q<1?.5+.5*cos(M_PI*q):0;if(q>=1)break;}
      double vb=vd*(t<.25?0:t<.9?(t-.25)/.65:1)*sin(vp+TAU*vr*t)+dr*4*sin(TAU*.31*t+sw),f=f0*det*pow(2,vb/1200.0),inc=f/SR;ph+=inc;if(ph>=1)ph-=1;
      double s=2*ph-1;if(ph<inc){double x=ph/inc;s-=x+x-x*x-1;}else if(ph>1-inc){double x=(ph-1)/inc;s-=x*x+x+x+1;}
      double bow=.92+.08*sin(TAU*.7*t+sw);double c=1-exp(-TAU*br*(.45+.55*env)/SR);l1+=(s-l1)*c;l2+=(l1-l2)*c;nl+=(wn()-nl)*.35;nz=nl*(.05+.05*fabs(s));l3=l2+nz*.5;double o=l3*env*bow*amp/sqrt(v);L[i]+=(float)(o*gl);R[i]+=(float)(o*gr);}}}

/* a person whistling: almost a pure tone, with breath around it. fc, am per sample */
void whistle(float*out,int n,const float*fc,const float*am){double ph=0,b1=0,b2=0,h=0,s=0;for(int i=0;i<n;i++){double f=fc[i]*(1+.0011*s);s+=(wn()-s)*.004;ph+=TAU*f/SR;if(ph>TAU)ph-=TAU;double a=am[i],x=wn();
    double w=TAU*f/SR,r=.985,k=2*r*cos(w);double y=x*(1-r)*2*sin(w)+k*b1-r*r*b2;b2=b1;b1=y;h+=(x-h)*.25;out[i]+=(float)(a*(sin(ph)*(1+.06*s*3)+.05*sin(2*ph+.4)+.012*sin(3*ph)+y*.75+(x-h)*.010));}}

/* singers on "oo": a buzz shaped by a throat. */
void choir(float*L,float*R,int n,double f0,int v,double att,double rel,int off,double amp){static const double F[4]={330,800,2250,2900},B[4]={70,95,150,190},G[4]={1,.30,.045,.03};
  for(int k=0;k<v;k++){double ph=rnd(),det=pow(2,wn()*9/1200.0),vr=4.7+rnd()*1.0,vp=rnd()*TAU,vd=11+rnd()*9,pan=(k+.5)/v*2-1,gl=cos((pan+1)*M_PI/4),gr=sin((pan+1)*M_PI/4),z[4][2],l1=0,l2=0,a1=att*(.7+.7*rnd()),ds=rnd()*.06*SR,sf=.95+.1*rnd(),sw=rnd()*TAU;memset(z,0,sizeof z);double A1[4],A2[4],K[4];for(int j=0;j<4;j++){double r=exp(-M_PI*B[j]/SR),w=TAU*F[j]*sf/SR;A1[j]=2*r*cos(w);A2[j]=-r*r;K[j]=(1-r)*sqrt(1-2*r*cos(2*w)+r*r)*G[j]*6;}
    for(int i=0;i<n;i++){double t=(i-ds)/SR;if(t<0)continue;double env=t<a1?.5-.5*cos(M_PI*t/a1):1;if(i>off){double q=(i-off)/SR/rel;env*=q<1?.5+.5*cos(M_PI*q):0;if(q>=1)break;}
      double f=f0*det*pow(2,(vd*(t<.4?t/.4:1)*sin(vp+TAU*vr*t)+5*sin(TAU*.23*t+sw))/1200.0),inc=f/SR;ph+=inc;if(ph>=1)ph-=1;double s=2*ph-1;if(ph<inc){double x=ph/inc;s-=x+x-x*x-1;}else if(ph>1-inc){double x=(ph-1)/inc;s-=x*x+x+x+1;}
      l1+=(s-l1)*.09;l2+=(l1-l2)*.12;double x=l2+wn()*.02,o=0;for(int j=0;j<4;j++){double y=x*K[j]+A1[j]*z[j][0]+A2[j]*z[j][1];z[j][1]=z[j][0];z[j][0]=y;o+=y;}o*=env*amp/sqrt(v);L[i]+=(float)(o*gl);R[i]+=(float)(o*gr);}}}

/* a stack of ringing modes hit once: bells, bars, drum shells, boxes, sheet metal. f,a,t60 lists. burst: the knock itself, in seconds, rolled off at soft Hz */
void modes(float*out,int n,const double*f,const double*a,const double*t,int m,double burst,double soft,double noise){int B=(int)(burst*SR)+1;double*ex=calloc(B+1,sizeof(double)),l=0,l2=0,k=1-exp(-TAU*soft/SR);for(int i=0;i<=B;i++){double h=.5-.5*cos(TAU*i/(double)B);double x=h*(1-noise)+noise*wn()*h;l+=(x-l)*k;l2+=(l-l2)*k;ex[i]=l2;}
  double E=0;for(int i=0;i<=B;i++)E+=fabs(ex[i]);for(int i=0;i<=B;i++)ex[i]/=E+1e-12;
  for(int j=0;j<m;j++){if(f[j]>SR*.46)continue;double w=TAU*f[j]/SR,r=pow(10,-3/(t[j]*SR)),c1=2*r*cos(w),c2=-r*r,g=sin(w)*a[j],y1=0,y2=0;for(int i=0;i<n;i++){double y=(i<=B?ex[i]*g:0)+c1*y1+c2*y2;y2=y1;y1=y;out[i]+=(float)y;}}
  free(ex);}

/* noise through a moving window: brushes, wind, tires, rain. fc centre, q, am per sample */
void wash(float*out,int n,const float*fc,const float*am,double q){double lo=0,bd=0;for(int i=0;i<n;i++){double f=2*sin(M_PI*fmin(fc[i],SR*.16)/SR),d=1/q;for(int k=0;k<2;k++){double x=wn();lo+=f*bd;double hi=x-lo-d*bd;bd+=f*hi;}out[i]+=(float)(bd*am[i]*sqrt(d));}}
/* a biquad down a buffer */
void biq(float*x,int n,double b0,double b1,double b2,double a1,double a2){double z1=0,z2=0;for(int i=0;i<n;i++){double v=x[i],y=b0*v+z1;z1=b1*v-a1*y+z2;z2=b2*v-a2*y;x[i]=(float)y;}}
/* strings that weren't touched, humming along: a few loops fed very quietly */
void hum(float*x,int n,const double*f,int m,double t60,double amt){float*o=calloc(n,sizeof(float));for(int j=0;j<m;j++){int N=(int)(SR/f[j]+.5);double g=pow(10,-3/(f[j]*t60)),lp=0;float*L=calloc(N,sizeof(float));int w=0;for(int i=0;i<n;i++){double y=L[w];lp+=(y-lp)*.55;double v=x[i]*amt+g*lp;L[w]=(float)v;if(++w>=N)w=0;o[i]+=(float)(g*lp);}free(L);}for(int i=0;i<n;i++)x[i]+=o[i];free(o);}
/* gentle levelling, both sides together */
void comp(float*L,float*R,int n,double th,double ratio,double at,double re,double knee){double e=0,ka=1-exp(-1/(at*SR)),kr=1-exp(-1/(re*SR)),g=0;for(int i=0;i<n;i++){double a=fabs(L[i]),b=fabs(R[i]);double x=a>b?a:b;e+=(x*x-e)*.004;double db=10*log10(e+1e-12),o=db-th,want=0;if(o>knee)want=-o*(1-1/ratio);else if(o>-knee)want=-(o+knee)*(o+knee)/(4*knee)*(1-1/ratio);g+=(want-g)*(want<g?ka:kr);double m=pow(10,g/20);L[i]*=(float)m;R[i]*=(float)m;}}
/* catches the last peaks a few milliseconds before they arrive */
void limit(float*L,float*R,int n,double ceil_){int W=240;double*g=malloc(sizeof(double)*(n+W));for(int i=0;i<n;i++){double a=fmax(fabs(L[i]),fabs(R[i]));g[i]=a>ceil_?ceil_/a:1;}for(int i=n;i<n+W;i++)g[i]=1;double cur=1;for(int i=n-1;i>=0;i--){cur=cur<1?cur+(1-cur)*.012:1;if(g[i]<cur)cur=g[i];g[i]=cur;}cur=1;for(int i=0;i<n;i++){double t=g[i];cur=t<cur?t:cur+(t-cur)*.0006;L[i]*=(float)cur;R[i]*=(float)cur;}free(g);}
