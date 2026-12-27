// A patch of real water around the player: boats press on it and the waves that result spread at their true speeds
// (exact linear dispersion through one forward and one inverse transform a step). The grid wraps, so it never has to be shifted
// as the player moves: only the window that soaks up waves near its edge moves.
#include "wave.c"
// z = height + i * potential, in place. E: cos(w dt), w/g sin(w dt), g/w sin(w dt), N*N each. Result includes the 1/N^2 scale.
X void wake_waves(f*re,f*im,f*tr,f*ti,const f*tw,const f*restrict E,int N){ ifft2(re,im,tr,ti,tw,N); int n=N*N; const f*c=E,*a=E+n,*b=E+2*n; f sc=.5f/n;
  // The inverse transform is used in both directions: forward(z) = conj(inverse(conj z)); taking the pair (k,-k) together absorbs the difference.
  for(int j=0;j<=N/2;j++){ int mj=(N-j)&(N-1); for(int i=0;i<N;i++){ int p=j*N+i,q=mj*N+((N-i)&(N-1)); if(q<p) continue;
      f zr=re[p],zi=im[p],yr=re[q],yi=im[q]; // height hat = (z(p)+conj z(q))/2, potential hat = (z(p)-conj z(q))/2i, with p standing for -k: the operators are even in k, so it does not matter.
      f er=zr+yr,ei=zi-yi,fr=zi+yi,fi=yr-zr; f C0=c[p]*sc,A0=a[p]*sc,B0=b[p]*sc;
      f hr=C0*er+A0*fr,hi=C0*ei+A0*fi,vr=C0*fr-B0*er,vi=C0*fi-B0*ei;
      // Back to z hat, stored at the mirrored place so that a second inverse transform undoes the first.
      f zpr=hr-vi,zpi=hi+vr,zqr=hr+vi,zqi=vr-hi; re[q]=zpr;im[q]=zpi; re[p]=zqr;im[p]=zqi; } }
  ifft2(re,im,tr,ti,tw,N); }
// The soaking window (separable), and the foam's fading.
X void wake_window(f*restrict re,f*restrict im,f*restrict foam,const f*restrict wx,const f*restrict wz,f fade,int N){ for(int j=0;j<N;j++){ v128_t z=C(wz[j]); for(int i=0;i<N;i+=4){ int p=j*N+i; v128_t w=M(L(wx+i),z); S(re+p,M(L(re+p),w)); S(im+p,M(L(im+p),w)); S(foam+p,M(L(foam+p),M(w,C(fade)))); } } }
