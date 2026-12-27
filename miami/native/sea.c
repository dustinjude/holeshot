// Everything the water needs from the processor, in one small module: spectrum, transforms, wake patch, and packing into textures.
#include "wake.c"
typedef unsigned short h16;
static inline v128_t half4(v128_t x){ v128_t i=x, s=wasm_v128_and(wasm_u32x4_shr(i,16),wasm_i32x4_splat(0x8000)); v128_t m=wasm_v128_and(i,wasm_i32x4_splat(0x7fffffff)); v128_t e=wasm_i32x4_shr(wasm_i32x4_sub(m,wasm_i32x4_splat(0x38000000-0x1000)),13); e=wasm_i32x4_max(e,wasm_i32x4_splat(0)); e=wasm_i32x4_min(e,wasm_i32x4_splat(0x7bff)); return wasm_v128_or(s,e); }
// Four planes of floats to interleaved half floats.
static inline void put4(h16*o,v128_t a,v128_t b,v128_t c,v128_t d){ v128_t ab=wasm_v128_or(half4(a),wasm_i32x4_shl(half4(b),16)), cd=wasm_v128_or(half4(c),wasm_i32x4_shl(half4(d),16)); S(o,wasm_i32x4_shuffle(ab,cd,0,4,1,5)); S(o+8,wasm_i32x4_shuffle(ab,cd,2,6,3,7)); }
// O holds dx,dz,h,xz,sx,sz,xx,zz. A: sideways x, height, sideways z, foam. T: slope x, slope z, fold, foam. `foam` remembers where crests folded.
X void pack(const f*restrict O,f*restrict foam,h16*restrict oa,h16*restrict ot,int n,f lam,f thr,f gain,f keep){ const f*dx=O,*dz=O+n,*h=O+2*n,*xz=O+3*n,*sx=O+4*n,*sz=O+5*n,*xx=O+6*n,*zz=O+7*n; v128_t l=C(lam),one=C(1.f);
  for(int i=0;i<n;i+=4){ v128_t jx=A(one,M(l,L(xx+i))),jz=A(one,M(l,L(zz+i))),jc=M(l,L(xz+i)); v128_t J=B(M(jx,jz),M(jc,jc)); v128_t fresh=wasm_f32x4_min(one,wasm_f32x4_max(C(0.f),M(B(C(thr),J),C(gain)))); v128_t fo=wasm_f32x4_max(fresh,M(L(foam+i),C(keep))); S(foam+i,fo);
    v128_t ix=wasm_f32x4_div(one,wasm_f32x4_max(C(.25f),jx)),iz=wasm_f32x4_div(one,wasm_f32x4_max(C(.25f),jz)); put4(oa+4*i,M(l,L(dx+i)),L(h+i),M(l,L(dz+i)),fo); put4(ot+4*i,M(L(sx+i),ix),M(L(sz+i),iz),J,fo); } }
// The wake patch: height, slopes by difference, foam.
X void pack_wake(const f*restrict h,const f*restrict foam,h16*restrict o,int N,f inv2d){ for(int j=0;j<N;j++){ const f*a=h+j*N,*u=h+((j+1)&(N-1))*N,*d=h+((j-1)&(N-1))*N; for(int i=0;i<N;i+=4){ f lx[4],rx[4]; for(int k=0;k<4;k++){ lx[k]=a[(i+k-1)&(N-1)]; rx[k]=a[(i+k+1)&(N-1)]; } v128_t s=C(inv2d); put4(o+4*(j*N+i),L(a+i),M(B(L(rx),L(lx)),s),M(B(L(u+i),L(d+i)),s),L(foam+j*N+i)); } } }
// The finest patch is only ever drawn, never ridden: slopes, how much it folds, nothing else.
X void pack_fine(const f*restrict O,h16*restrict ot,int n,f lam){ const f*sx=O+4*n,*sz=O+5*n,*xx=O+6*n,*zz=O+7*n; v128_t l=C(lam),one=C(1.f),zero=C(0.f); for(int i=0;i<n;i+=4){ v128_t jx=A(one,M(l,L(xx+i))),jz=A(one,M(l,L(zz+i))); put4(ot+4*i,L(sx+i),L(sz+i),M(jx,jz),zero); } }
