// tiny software renderer: triangles with normals, uv, colour (vertex or texture), sun + sky + gloss
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstring>
struct V{float x,y,z;}; static V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};} static V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};} static V nrm(V a){float l=sqrtf(dot(a,a));return l>0?a*(1/l):a;}
static V env(V d){ float t=d.y; V z={.25f,.45f,.85f},h={.85f,.92f,1.f},w={.10f,.22f,.24f}; if(t>0){float k=powf(1-t,4);return z*(1-k)+h*k;} float k=powf(1+t,10);return w*(1-k)+h*.5f*k; }
extern "C" void clearbuf(float*zb,float*im,int W,int H){for(int i=0;i<W*H;i++){zb[i]=1e9;V d=env(nrm({0,(H*.45f-i/W)/(float)H,-1}));im[i*3]=.25;im[i*3+1]=.38;im[i*3+2]=.42;}}
// P,N per corner index; F triangles; UV per vertex; col per vertex rgb (linear); tex HxWx3 float linear or null; mat rough per vertex; nm normal map as object-space? no
extern "C" void draw(const float*P,const float*N,const float*UV,const float*C,const float*R,int nv,const int*F,int nf,const unsigned char*tex,int tw,int th,const float*eye,const float*at,float fov,const float*sun,float*zb,float*im,int W,int H,int cull){
  V e={eye[0],eye[1],eye[2]},f=nrm(V{at[0],at[1],at[2]}-e),r=nrm(cross(f,{0,1,0})),u=cross(r,f),S=nrm({sun[0],sun[1],sun[2]}); float k=H*.5f/tanf(fov*.5f*3.14159265f/180);
  auto lin=[](float c){return powf(c/255.f,2.2f);};
  for(int t=0;t<nf;t++){ const int*q=F+3*t; V p[3],n[3]; float X[3],Y[3],Z[3]; bool bad=false; for(int i=0;i<3;i++){ p[i]={P[3*q[i]],P[3*q[i]+1],P[3*q[i]+2]}; n[i]={N[3*q[i]],N[3*q[i]+1],N[3*q[i]+2]}; V d=p[i]-e; Z[i]=dot(d,f); if(Z[i]<.03)bad=true; X[i]=W*.5f+k*dot(d,r)/Z[i]; Y[i]=H*.5f-k*dot(d,u)/Z[i]; } if(bad)continue;
    float A=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]); if(fabsf(A)<1e-9||(cull&&A>0))continue; int x0=std::max(0,(int)floorf(std::min({X[0],X[1],X[2]}))),x1=std::min(W-1,(int)ceilf(std::max({X[0],X[1],X[2]}))),y0=std::max(0,(int)floorf(std::min({Y[0],Y[1],Y[2]}))),y1=std::min(H-1,(int)ceilf(std::max({Y[0],Y[1],Y[2]})));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){ float px=x+.5f,py=y+.5f; float w0=((X[1]-px)*(Y[2]-py)-(X[2]-px)*(Y[1]-py))/A,w1=((X[2]-px)*(Y[0]-py)-(X[0]-px)*(Y[2]-py))/A,w2=1-w0-w1; if(w0<0||w1<0||w2<0)continue; float iz=w0/Z[0]+w1/Z[1]+w2/Z[2],z=1/iz; int o=y*W+x; if(z>=zb[o])continue; zb[o]=z; float a=w0/Z[0]*z,b=w1/Z[1]*z,c=w2/Z[2]*z;
      V nn=nrm(n[0]*a+n[1]*b+n[2]*c),pp=p[0]*a+p[1]*b+p[2]*c,v=nrm(e-pp); if(dot(nn,v)<0&&!cull)nn=nn*-1; float col[3]; for(int i=0;i<3;i++)col[i]=C[3*q[0]+i]*a+C[3*q[1]+i]*b+C[3*q[2]+i]*c; float ro=R[q[0]]*a+R[q[1]]*b+R[q[2]]*c;
      if(tex){ float uu=UV[2*q[0]]*a+UV[2*q[1]]*b+UV[2*q[2]]*c,vv=UV[2*q[0]+1]*a+UV[2*q[1]+1]*b+UV[2*q[2]+1]*c; uu-=floorf(uu);vv-=floorf(vv); float fx=uu*tw-.5f,fy=vv*th-.5f; int ix=(int)floorf(fx),iy=(int)floorf(fy); fx-=ix;fy-=iy; auto T=[&](int i,int j,int c){i=((i%tw)+tw)%tw;j=std::min(th-1,std::max(0,j));return lin(tex[(j*tw+i)*3+c]);}; for(int i=0;i<3;i++)col[i]*=(T(ix,iy,i)*(1-fx)+T(ix+1,iy,i)*fx)*(1-fy)+(T(ix,iy+1,i)*(1-fx)+T(ix+1,iy+1,i)*fx)*fy; }
      float d=std::max(0.f,dot(nn,S)); V h=nrm(S+v); float sp=powf(std::max(0.f,dot(nn,h)),2/(ro*ro*ro*ro+1e-3f))*.08f/(ro*ro+.02f); float fr=.04f+.96f*powf(1-std::max(0.f,dot(nn,v)),5)*(1-ro)*(1-ro); V rf=env(nrm(nn*(2*dot(nn,v))-v)); float am=.35f+.35f*nn.y; float L[3]={2.6f*d+am*.8f,2.5f*d+am*.95f,2.3f*d+am*1.1f}; float rr[3]={rf.x,rf.y,rf.z}; for(int i=0;i<3;i++) im[o*3+i]=col[i]*L[i]+d*sp*2.5f+rr[i]*fr*(1-ro*.7f)*1.2f; }
  } }
