// Offline volume renderer. From the repository root run:
// g++ -O3 -std=c++17 tools/plumes.cpp -o /tmp/plumes
// /tmp/plumes | ffmpeg -y -f rawvideo -pixel_format rgba -video_size 1536x768 -i - -frames:v 1 -c:v libwebp -quality 94 assets/plumes.webp
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
using namespace std;
constexpr int N=192,Z=80;
float grid[64][64][64],density[N][N][Z],heat[N][N][Z],shade[N][N][Z];
unsigned char out[N*4][N*8][4];
inline float unit(float v){return clamp(v,0.f,1.f);}
inline float smooth(float x){return x*x*(3-2*x);}
inline float lerpf(float a,float b,float w){return a+(b-a)*w;}
inline float noise(float x,float y,float z){
 x+=256;y+=256;z+=256;
 int i=int(x),j=int(y),k=int(z);
 float a=smooth(x-i),b=smooth(y-j),c=smooth(z-k);
 auto row=[&](int u,int v){
  auto p=grid[u&63][v&63];
  return lerpf(p[k&63],p[(k+1)&63],c);
 };
 return lerpf(lerpf(row(i,j),row(i,j+1),b),lerpf(row(i+1,j),row(i+1,j+1),b),a);
}
void bake(int tile){
 bool fire=tile<16,smoke=tile<20;
 float t=fire?tile/15.f:0.f,offset=fire?31.2f:tile*6.932f;
 for(int j=0;j<N;j++)for(int i=0;i<N;i++)for(int k=0;k<Z;k++){
  float x=(2*i+1.f)/N-1,y=(2*j+1.f)/N-1,z=(2*k+1.f)/Z-1;
  float d=sqrtf(x*x+y*y+z*z);
  float &rho=density[j][i][k],&flame=heat[j][i][k];
  rho=flame=0;
  if(d>.98f)continue;
  // Turbulence displaces the density field. Advect the hot part faster.
  float u=x*2.6f+offset,v=y*2.6f+t*.72f,w=z*2.6f+t*.23f;
  float a=u+.52f*noise(u,v,w+4),b=v+.57f*noise(u-5,v,w),c=w+.51f*noise(u,v+9,w);
  float billow=0,rough=0,amp=.52f;
  for(int o=0;o<6;o++){
   float n=noise(a,b,c);
   billow+=amp*(.32f-fabs(n));rough+=amp*n;
   float q=a;
   a=1.7f*a-1.18f*b+3;
   b=1.18f*q+1.7f*b+8+t*.38f;c=2.07f*c-7; amp*=.61f;
  }
  float form=.60f-d+.78f*billow+.17f*rough+.11f*noise(x*2,y*2,z*2+offset);
  rho=unit((form+.06f)*4.6f)*unit((.98f-d)*7);
  if(fire&&rho>0){
   float fuel=noise(u*1.68f+offset,v*1.68f+t*1.6f,w*1.68f);
   flame=unit(1.39f-1.28f*t-1.13f*d+.84f*rough+.51f*fuel+.48f*billow+.16f*y);
  }
 }
 // Light from upper left. Integrate transmittance through successive slices.
 for(int j=0;j<N;j++)for(int i=0;i<N;i++)for(int k=0;k<Z;k++){
  float shadow=0;
  if(i&&j&&k){
   auto &row=shade[j-1];
   shadow=lerpf(lerpf(row[i][k],row[i-1][k],.67f),lerpf(row[i][k-1],row[i-1][k-1],.67f),.38f);
  }
  shade[j][i][k]=shadow+density[j][i][k]*.119f;
 }
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
  float T=1,R=0,G=0,B=0;
  for(int k=0;k<Z&&T>.003f;k++){
   float rho=density[j][i][k];if(rho<=0)continue;
   float light=expf(-shade[j][i][k]),h=heat[j][i][k];
   float r,g,b;
   if(smoke){
    r=31+130*light;g=27+119*light;b=27+106*light;
    if(fire){
     float hot=unit(h*2.85f),glow=unit(h*1.25f);
     r=lerpf(r,255,hot)+120*glow;
     g=lerpf(g,40,hot)+298*powf(glow,1.38f);
     b=lerpf(b,4,hot)+254*powf(glow,3.4f);
    }
   }else if(tile<26){
    r=144+125*light;g=88+143*light;b=47+138*light;
   }else{
    r=80+141*light;g=75+143*light;b=75+138*light;
   }
   float absorb=1-expf(-rho*(smoke?.24f:.113f));
   float weight=absorb*T;
   R+=weight*r;G+=weight*g;B+=weight*b;T-=weight;
  }
  float alpha=1-T;
  if(alpha<.001f)continue;
  auto p=out[tile/8*N+j][tile%8*N+i];
  p[0]=min(255.f,R/alpha);p[1]=min(255.f,G/alpha);p[2]=min(255.f,B/alpha);p[3]=roundf(255*alpha);
 }
}
int main(){
 mt19937 gen(2125);
 for(auto &plane:grid)for(auto &row:plane)for(auto &v:row)v=gen()/2147483648.f-1;
 for(int i=0;i<32;i++)bake(i);
 fwrite(out,1,sizeof(out),stdout);
}
