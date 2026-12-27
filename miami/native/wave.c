// The same ocean step in C, compiled to WebAssembly with SIMD. No library calls: JavaScript passes in all tables.
#include <wasm_simd128.h>
typedef float f; typedef unsigned u;
#define X __attribute__((visibility("default")))
extern unsigned char __heap_base; static u top=0;
X void* alloc(u n){ if(!top) top=(u)&__heap_base; top=(top+63)&~63u; u p=top; top+=n; u need=(top+65535)>>16, have=__builtin_wasm_memory_size(0); if(need>have) __builtin_wasm_memory_grow(0,need-have); return (void*)p; }
#define L(p) wasm_v128_load(p)
#define S(p,v) wasm_v128_store(p,v)
#define A wasm_f32x4_add
#define B wasm_f32x4_sub
#define M wasm_f32x4_mul
#define C(x) wasm_f32x4_splat(x)
static void pass4(const f*restrict xr,const f*restrict xi,f*restrict yr,f*restrict yi,int m,int s,const f*w,int BB){ int sB=s*BB;
  for(int p=0;p<m;p++){ v128_t w1r=C(w[p*6]),w1i=C(w[p*6+1]),w2r=C(w[p*6+2]),w2i=C(w[p*6+3]),w3r=C(w[p*6+4]),w3i=C(w[p*6+5]);
    int a=p*sB,b=(p+m)*sB,c=(p+2*m)*sB,d=(p+3*m)*sB,o=4*p*sB,o1=o+sB,o2=o1+sB,o3=o2+sB;
    for(int q=0;q<sB;q+=4){ v128_t ar=L(xr+a+q),ai=L(xi+a+q),br=L(xr+b+q),bi=L(xi+b+q),cr=L(xr+c+q),ci=L(xi+c+q),dr=L(xr+d+q),di=L(xi+d+q);
      v128_t apcr=A(ar,cr),apci=A(ai,ci),amcr=B(ar,cr),amci=B(ai,ci),bpdr=A(br,dr),bpdi=A(bi,di),jr=B(di,bi),ji=B(br,dr);
      S(yr+o+q,A(apcr,bpdr)); S(yi+o+q,A(apci,bpdi));
      v128_t U=A(amcr,jr),V=A(amci,ji); S(yr+o1+q,B(M(U,w1r),M(V,w1i))); S(yi+o1+q,A(M(U,w1i),M(V,w1r)));
      U=B(apcr,bpdr); V=B(apci,bpdi); S(yr+o2+q,B(M(U,w2r),M(V,w2i))); S(yi+o2+q,A(M(U,w2i),M(V,w2r)));
      U=B(amcr,jr); V=B(amci,ji); S(yr+o3+q,B(M(U,w3r),M(V,w3i))); S(yi+o3+q,A(M(U,w3i),M(V,w3r))); } } }
static void pass2(const f*restrict xr,const f*restrict xi,f*restrict yr,f*restrict yi,int m,int s,const f*w,int BB){ int sB=s*BB;
  for(int p=0;p<m;p++){ v128_t w1r=C(w[p*6]),w1i=C(w[p*6+1]); int a=p*sB,b=(p+m)*sB,o=2*p*sB,o1=o+sB;
    for(int q=0;q<sB;q+=4){ v128_t ar=L(xr+a+q),ai=L(xi+a+q),br=L(xr+b+q),bi=L(xi+b+q); S(yr+o+q,A(ar,br)); S(yi+o+q,A(ai,bi)); v128_t U=B(ar,br),V=B(ai,bi); S(yr+o1+q,B(M(U,w1r),M(V,w1i))); S(yi+o1+q,A(M(U,w1i),M(V,w1r))); } } }
static void copy(f*d,const f*s,int n){ for(int i=0;i<n;i+=4) S(d+i,L(s+i)); }
static void axis(f*re,f*im,f*tr,f*ti,const f*tw,int N){ f*xr=re,*xi=im,*yr=tr,*yi=ti; int n=N,s=1; while(n>1){ int r=(n%4==0)?4:2,m=n/r; if(r==4) pass4(xr,xi,yr,yi,m,s,tw,N); else pass2(xr,xi,yr,yi,m,s,tw,N); tw+=6*m; f*t=xr;xr=yr;yr=t; t=xi;xi=yi;yi=t; n=m;s*=r; } if(xr!=re){ copy(re,xr,N*N); copy(im,xi,N*N); } }
static void tp(f*restrict a,int N){ for(int j=0;j<N;j+=4) for(int i=j;i<N;i+=4){ f*p=a+j*N+i,*q=a+i*N+j; v128_t r0=L(p),r1=L(p+N),r2=L(p+2*N),r3=L(p+3*N);
  v128_t t0=wasm_i32x4_shuffle(r0,r1,0,4,1,5),t1=wasm_i32x4_shuffle(r0,r1,2,6,3,7),t2=wasm_i32x4_shuffle(r2,r3,0,4,1,5),t3=wasm_i32x4_shuffle(r2,r3,2,6,3,7);
  v128_t a0=wasm_i64x2_shuffle(t0,t2,0,2),a1=wasm_i64x2_shuffle(t0,t2,1,3),a2=wasm_i64x2_shuffle(t1,t3,0,2),a3=wasm_i64x2_shuffle(t1,t3,1,3);
  if(i!=j){ v128_t s0=L(q),s1=L(q+N),s2=L(q+2*N),s3=L(q+3*N); t0=wasm_i32x4_shuffle(s0,s1,0,4,1,5);t1=wasm_i32x4_shuffle(s0,s1,2,6,3,7);t2=wasm_i32x4_shuffle(s2,s3,0,4,1,5);t3=wasm_i32x4_shuffle(s2,s3,2,6,3,7);
    S(p,wasm_i64x2_shuffle(t0,t2,0,2));S(p+N,wasm_i64x2_shuffle(t0,t2,1,3));S(p+2*N,wasm_i64x2_shuffle(t1,t3,0,2));S(p+3*N,wasm_i64x2_shuffle(t1,t3,1,3)); }
  S(q,a0);S(q+N,a1);S(q+2*N,a2);S(q+3*N,a3); } }
X void ifft2(f*re,f*im,f*tr,f*ti,const f*tw,int N){ axis(re,im,tr,ti,tw,N); tp(re,N); tp(im,N); axis(re,im,tr,ti,tw,N); tp(re,N); tp(im,N); }
// Advance the phase table by one fixed time step (a rotation per wave), then fill the transforms.
// P: phase cos, sin; R: rotation cos, sin; H: h0r,h0i, b r,i (already looked up from -k); K: kx,kz,1/k. All N*N floats each, one after another.
X void spectrum(f*restrict P,const f*restrict R,const f*restrict H,const f*restrict K,f*restrict O,int N,int fields){ int n=N*N; f*pc=P,*ps=P+n; const f*rc=R,*rs=R+n,*ar=H,*ai=H+n,*br=H+2*n,*bi=H+3*n,*kx=K,*kz=K+n,*q=K+2*n;
  for(int a=0;a<n;a+=4){ v128_t c0=L(pc+a),s0=L(ps+a),cr=L(rc+a),sr=L(rs+a); v128_t c=B(M(c0,cr),M(s0,sr)),s=A(M(s0,cr),M(c0,sr)); v128_t e=M(C(.5f),B(C(3.f),A(M(c,c),M(s,s)))); c=M(c,e); s=M(s,e); S(pc+a,c); S(ps+a,s);
    v128_t Ar=L(ar+a),Ai=L(ai+a),Br=L(br+a),Bi=L(bi+a); v128_t hr=A(M(A(Ar,Br),c),M(B(Ai,Bi),s)),hi=A(M(A(Ai,Bi),c),M(B(Br,Ar),s)); v128_t x=L(kx+a),z=L(kz+a),k1=L(q+a),xq=M(x,k1),zq=M(z,k1);
    S(O+a,A(M(xq,hi),M(zq,hr))); S(O+n+a,B(M(zq,hi),M(xq,hr))); v128_t xz=M(xq,z); S(O+2*n+a,B(hr,M(xz,hi))); S(O+3*n+a,A(hi,M(xz,hr)));
    if(fields>2){ S(O+4*n+a,B(C(0.f),A(M(x,hi),M(z,hr)))); S(O+5*n+a,B(M(x,hr),M(z,hi))); v128_t xx=M(xq,x),zz=M(zq,z); S(O+6*n+a,B(M(xx,hr),M(zz,hi))); S(O+7*n+a,A(M(xx,hi),M(zz,hr))); } } }
// `mask` says which of the four transforms are wanted: 1 sideways x and z, 2 height and mixed stretch, 4 slopes, 8 stretches.
X void ocean(f*P,const f*R,const f*H,const f*K,f*O,f*tr,f*ti,const f*tw,int N,int mask){ spectrum(P,R,H,K,O,N,4); int n=N*N; for(int i=0;i<4;i++) if(mask>>i&1) ifft2(O+2*i*n,O+(2*i+1)*n,tr,ti,tw,N); }
X void keep(f*restrict d,const f*restrict s,int n){ copy(d,s,n); }
