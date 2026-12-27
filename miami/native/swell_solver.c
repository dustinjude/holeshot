// The same solver, native: swell <depth.f32> <G> <cell m> <period s> <amplitude m> <angle rad> <out.f32>. Writes real part, imaginary part and breaking.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef float f;
static void step(int G,const f*restrict cx,const f*restrict cy,const f*restrict inv,const f*restrict m0,const f*restrict m1,const f*restrict a,const f*restrict b,f*restrict q){
  for(int j=1;j<G-1;j++){ int o=j*G; for(int i=1;i<G-1;i++){ int p=o+i; f h=b[p],e=cx[p]*(b[p+1]-h)-cx[p-1]*(h-b[p-1])+cy[p]*(b[p+G]-h)-cy[p-G]*(h-b[p-G]); q[p]=(2*h-m0[p]*a[p]+inv[p]*e)*m1[p]; } } }
int main(int c_,char**v){ int G=atoi(v[2]),n=G*G; f D=atof(v[3]),T=atof(v[4]),amp=atof(v[5]),ang=atof(v[6]); f*dep=malloc(4*n); FILE*F=fopen(v[1],"rb"); if(fread(dep,4,n,F)!=n) return 1; fclose(F);
#define N(x) f*x=calloc(n+8,4)
  N(c);N(cg);N(K);N(cx);N(cy);N(inv);N(m0);N(m1);N(brk);N(re);N(im); f w=2*M_PI/T,g=9.81,cm=0;
  for(int i=0;i<n;i++){ f d=fmaxf(.25,dep[i]),k=w*w/g/sqrtf(tanhf(w*w*d/g)); for(int r=0;r<8;r++){ f t=tanhf(k*d); k-=(g*k*t-w*w)/(g*t+g*k*d*(1-t*t)); } c[i]=w/k; f kd=2*k*d; cg[i]=c[i]*.5f*(1+(kd<30?kd/sinhf(kd):0)); K[i]=k; cm=fmaxf(cm,c[i]); }
  f dt=.62f*D/(1.4143f*cm); int per=ceilf(T/dt); dt=T/per; int S=26,src=G-S-3; f kz=K[(G/2)*G+src]*sinf(ang); int steps=(int)((G*D/5.2f)/dt)+8*per;
  for(int i=0;i<n;i++) inv[i]=dt*dt/(D*D)*c[i]/cg[i]; for(int p=0;p<n-G-1;p++){ cx[p]=.5f*(c[p]*cg[p]+c[p+1]*cg[p+1]); cy[p]=.5f*(c[p]*cg[p]+c[p+G]*cg[p+G]); }
  for(int R=0;R<3;R++){ N(a);N(b);N(q); memset(re,0,4*n);memset(im,0,4*n);
    for(int j=0;j<G;j++)for(int i=0;i<G;i++){ int p=j*G+i,e=i<j?i:j; if(G-1-j<e)e=G-1-j; if(G-1-i<e)e=G-1-i; f sp=e<S?powf((S-e)/(f)S,2)*1.4f:0, la=dep[p]<=0?.9f:0, m=(sp+la+brk[p])*dt*.5f; m0[p]=1-m; m1[p]=1/(1+m); }
    for(int s=0;s<steps+per;s++){ f t=s*dt,ram=fminf(1,t/(3*T)); step(G,cx,cy,inv,m0,m1,a,b,q);
      for(int j=S;j<G-S;j++){ int p=j*G+src,e=(j<G-1-j?j:G-1-j)-S; f ed=fminf(1,e/30.f); q[p]+=2*amp*ram*ed*sinf(w*t-kz*j*D)*(c[p]*cosf(ang)*dt/D)*(w*dt); }
      f*t2=a;a=b;b=q;q=t2; if(s>=steps){ f C=cosf(w*(t+dt))*2/per,Q=sinf(w*(t+dt))*2/per; for(int p=0;p<n;p++){ re[p]+=b[p]*C; im[p]+=b[p]*Q; } } }
    if(R<2) for(int p=0;p<n;p++){ f H=2*hypotf(re[p],im[p]),lim=.62f*fmaxf(.05f,dep[p]),x=dep[p]>0?fminf(1.2f,fmaxf(0,H/lim-1)*.8f):0; brk[p]=R?.5f*(brk[p]+x):x; } free(a);free(b);free(q); }
  F=fopen(v[7],"wb"); fwrite(re,4,n,F);fwrite(im,4,n,F);fwrite(brk,4,n,F);fclose(F); printf("%d steps a round, dt %.3f\n",steps+per,dt); return 0; }
