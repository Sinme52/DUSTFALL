"""DUSTFALL original score. Render using numpy + scipy and ffmpeg."""
from pathlib import Path
from functools import lru_cache
import subprocess,json,sys
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
root=Path(__file__).resolve().parents[1]
R=32000
rng=np.random.default_rng(2100)
tau=2*np.pi
def time(sec):return np.arange(round(sec*R))/R
def noise(t):return rng.standard_normal(len(t))
def tone(f,t,ph=0):return np.sin(tau*f*t+ph)
def lp(x,f):return sosfilt(butter(2,f,fs=R,output='sos'),x)
def hp(x,f):return sosfilt(butter(2,f,fs=R,btype='highpass',output='sos'),x)
def bp(x,f,q=1):
 return sosfilt(butter(2,[f/(1+.6/q),min(15200,f*(1+.6/q))],fs=R,btype='bandpass',output='sos'),x)
def env(t,a=.005,r=.06):
 return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/r)
def down(t,f0,f1,k):return np.sin(tau*(f1*t+(f0-f1)*(1-np.exp(-k*t))/k))
def norm(x):
 return x/max(.001,abs(x).max())
def encode(x,name,bitrate='160k'):
 path=root/'assets'/(name+'.mp3')
 subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(R),'-ac',str(1 if x.ndim==1 else 2),'-i','-','-codec:a','libmp3lame','-b:a',bitrate,str(path)],input=np.asarray(x,dtype='f').tobytes(),check=True)
 print(name,round(len(x)/R,2),'sec, RMS',round(10*np.log10(np.mean(x*x)),1),flush=True)

@lru_cache(1200)
def instrument(kind,n,d):
 t=time(d);f=440*2**((n-69)/12);u=noise(t)
 if kind=='kick':
  x=down(t,181,47,46)*np.exp(-8.2*t)+.27*down(t,730,79,87)*np.exp(-76*t)+.23*hp(u,3000)*np.exp(-170*t)
  return np.tanh(x*1.94)*env(t,.0007,.07)
 if kind=='snare':
  x=down(t,f*1.7,f,62)*np.exp(-21*t)+bp(u,2560,.42)*np.exp(-15*t)*.77+.36*hp(u,5700)*np.exp(-11*t)
  return np.tanh(x*1.85)*env(t,.0007,.03)
 if kind=='metal':
  x=sum(tone(f*z,t,rng.random()*tau) for z in [1,1.46,1.91,2.39,2.43,3.81])*.28
  return (x+hp(u,4200)*.58)*np.exp(-3.7*t/d)*env(t,.001,.02)
 if kind=='tom':
  return np.tanh(1.45*down(t,f*1.67,f,17)+.55*bp(u,840,.6)*np.exp(-12*t))*np.exp(-5*t)*env(t,.002,.07)
 if kind=='bass':
  phase=tau*f*t+.3*np.sin(tau*f*t)
  x=np.sin(phase)+.42*tone(f*2,t)+.25*tone(f*3,t)+.16*tone(f*4,t)*np.exp(-9*t)
  return np.tanh(1.3*x)*env(t,.004,.04)
 if kind=='grit':
  x=sum((tone(f*i,t)+tone(f*i*1.004,t,.5))/i**.88 for i in range(1,14))
  return lp(np.tanh(x*1.8)+.23*bp(u,680)*np.exp(-18*t),1800)*env(t,.004,.035)*(.55+.45*np.exp(-8*t))
 if kind=='pad' or kind=='strings':
  x=0
  for det in [.994,1.002,1.007]:
   th=rng.random()*tau
   for i in range(1,8 if kind=='pad' else 14):
    x+=tone(f*det*i,t,th*i+.11*tone(4.23,t)*i)/i**1.23
  return x/3*env(t,.42 if kind=='pad' else .055,.42 if kind=='pad' else .115)
 if kind=='piano':
  x=tone(f,t,1.5*tone(f*2.002,t)*np.exp(-6*t))*.8+.16*tone(f*1.005,t)+.12*tone(f*3.99,t)*np.exp(-8*t)
  x+=.27*tone(f*2,t+.00003*tone(2,t))*np.exp(-2*t)+.06*bp(u,2800)*np.exp(-45*t)
  return x*env(t,.003,.25)*np.exp(-1.5*t)
 if kind=='lead':
  phase=.099*np.sin(5*tau*t)*np.minimum(1,t*2)-.38*np.exp(-t*50)
  x=sum((tone(f*.997*i,t,i*phase)+tone(f*1.004*i,t,i*phase))*(1 if i%2 else .37)/i**1.28 for i in range(1,10))
  return np.tanh(.64*x)*env(t,.027,.113)*(.68+.32*np.exp(-6*t))
 if kind=='bell':
  return (tone(f,t,2* tone(f*3,t)*np.exp(-11*t))+.17*tone(f*2.007,t))*np.exp(-4.4*t)*env(t,.004,.15)
 if kind=='wave':return bp(u,4100,.4)*env(t,d,.04)**2
 raise ValueError(kind)

def score(name,bpm,bars,shift=0):
 beat=60/bpm;N=round(beat*4*bars*R)
 dry=np.zeros((N,2));wet=dry.copy();duck=np.ones(N)
 battle=name in ('road','night','titan')
 boss=name=='titan';night=name=='night';shop=name=='garage';quiet=not (shop or battle)
 def add(kind,n,at,d,v,pan=0,room=.0):
  key=n if kind in ('wave','metal','kick','snare','tom') else n+shift
  wav=instrument(kind,key,round(beat*d,4))*v
  i=round(at*beat*R)%N
  length=min(len(wav),N-i)
  xy=wav[:,None]*np.sqrt([1-pan,1+pan])
  for bus,scale in [(dry,1),(wet,room)]:
   if not scale:continue
   bus[i:i+length]+=xy[:length]*scale
   if len(wav)>length:bus[:len(wav)-length]+=xy[length:]*scale
  if kind=='kick':
   a=round(.195*R);q=min(N-i,a)
   duck[i:i+q]=1-.54*np.exp(-np.arange(q)/(.059*R))
 # Four notes D / A / C / F recur in the field and in Aki's music box.
 motif=[74,69,72,77]
 chords=[(38,[53,57,60,64]),(34,[53,57,62,65]),(29,[53,57,60,67]),(36,[52,55,62,67]),
         (31,[50,53,57,58]),(34,[50,53,57,62]),(38,[53,57,60,64]),(33,[52,55,57,61])]
 if boss:chords=[chords[j] for j in (0,0,1,7,0,4,1,7)];chords[1]=(39,[51,55,58,62])
 if night:chords=[chords[j] for j in (0,3,4,1,0,2,1,7)]
 if name=='return':chords=[chords[j] for j in (2,3,0,1,4,0,3,2)]
 for bar in range(bars):
  base=bar*4;j=bar%8;part=bar//8
  root,ch=chords[j]
  def note(k,n,start,d,v,pan=0,room=.0):add(k,n,base+start,d,v,pan,room)
  for i,n in enumerate(ch):
   note('pad',n-12 if i<2 else n,i*.035,4.75,.12 if battle else .15,[-.49,.31,.6,-.23][i],.38)
  if quiet:
   note('pad',root,0,4.67,.22,-.03,.25)
   note('piano',root+12,0,3.9,.28,-.24,.48)
   for k in range(4):
    note('piano',ch[(k+bar)%4],k+.48,2.1,.095+k*.012,.31,.56)
   phrase=[motif,[76,72,69,67],[69,72,76,81],[79,76,74,72],[70,69,67,65],[69,72,74,77],[76,72,69,74],[73,69,67,69]][j]
   if name=='return' and j==7:phrase=[77,72,69,65]
   for k,n in enumerate(phrase):
    at=[0,1.48,2.0,2.74][k] if j%2 else [0,.76,1.5,2.46][k]
    note('piano',n,at,2.95,.25 if k==0 else .19,-.07,.77)
    if j in (0,5) or name=='return':note('bell',n+12,at+.012,1.9,.069,.38,.58)
   if name=='return' or bar>=8:
    for i in [0,2]:note('pad',ch[i]+12,.51+i*.4,3.65,.105,(i-1)*.72,.62)
   continue
  # Broken sixteenths, then an eight-bar refrain over an open bass.
  stripped=battle and part==2 and j<4
  kicks=[0,1.5,2.5] if shop or night else [0,1.5,2,2.75]
  if j%2:kicks=[0,.75,2,3.5] if not shop else [0,2.5]
  if boss:kicks=[0,.5,1.5,2,2.5,3.5] if j%2 else [0,.75,1.5,2,3]
  if stripped:kicks=[0,2.75]
  if j==7:kicks=[0,1.5,2]
  for beat0 in kicks:note('kick',0,beat0,1.1,.74 if battle else .58)
  for bt in ([2] if stripped else [1,3]):
   note('snare',54,bt+.012,.95,.385 if battle else .265,-.04,.21)
   note('snare',59,bt+.034,.46,.12,.31,.45)
  if not stripped:
   for i in range(8):
    note('metal',97,i*.5,.19 if i%4!=3 else .46,.056 if i%2==0 else .108,-.37+.08*(i%3),.09)
    if (boss or j%2) and i in (2,5,7):note('metal',94,i*.5+.253,.21,.06,.5)
  if j in (3,7):
   for k in range(3 if j==3 else 6):
    note('tom',48-k*2,3.75-k*.25,1.32,.22+.025*k,-.45+.15*k,.23)
  if j==0:
   note('metal',92,0,4,.175,.23,.46)
   note('tom',32,0,2,.34,0,.18)
  if j==7:note('wave',0,2,2,.18,.03,.35)
  for k in range(8):
   n=root+(12 if k in (3,7) and not stripped else 0)
   if k==7 and j%2:n=root+7
   if stripped and k%2:continue
   note('bass',n,k*.5,.47 if not stripped else .95,.255 if shop else .33)
   if battle and not stripped:
    note('grit',n+12,k*.5,.29 if k%2 else .44,.102 if night else .141,(-1)**k*.26)
    if boss:note('grit',n+19,k*.5+.015,.28,.124,(-1)**(k+1)*.62)
  seq=[0,2,1,3,2,1,3,1]
  for i in range(8):
   if shop and i%3==1:continue
   key=ch[seq[i]]+(12 if night or shop else 0)
   note('bell',key,i*.5+.231 if shop else i*.5,.98,.104 if i%3 else .146,(-1)**i*.55,.45)
  if battle:
   for i in [0,1,2]:
    for bt in ([0,1.5,2.75] if not night else [0,2.5]):
     note('strings',ch[i],bt,.72,.132 if not stripped else .08,(i-1)*.5,.33)
   if part%2==1 or stripped or j<2:
    melody=[motif,[77,76,74,69],[69,72,77,79],[79,76,72,67],[70,74,77,81],[82,81,77,74],[76,77,81,84],[85,81,79,73]][j]
    if boss and j==1:melody=[75,70,67,63]
    for i,(bt,length) in enumerate([(0,.71),(.75,.68),(1.5,.96),(2.5,1.42)]):
     if stripped or i==3 and j==7:continue
     n=melody[i]+(-12 if boss and part!=3 else 0)
     note('lead',n,bt,length,.173,.0,.39)
     if part==3:note('strings',n-12,bt,length,.113,-.32,.28)
  elif j%2==0:
   for k,n in enumerate(motif):note('piano',n-12,k*.75,2.54,.22,.17,.48)
 # Stereo room and rhythmic cross-feedback, folded around the loop.
 def wrap(x):
  final=x[:N].copy();final[:len(x)-N]+=x[N:];return final
 for k in range(1,5):
  dry+=np.roll(wet[:,::(-1 if k%2 else 1)],round(beat*.75*k*R),axis=0)*.50**k
 for i in range(2):
  t=time(2.3);ir=lp(hp(noise(t),200),4600)*np.exp(-t*3.7)*np.minimum(1,t/.055)
  ir*=.67/np.sqrt(ir@ir)
  dry[:,i]+=wrap(fftconvolve(wet[:,i],ir))
  dry[:,i]=hp(dry[:,i],32)
 dry*=duck[:,None]**.35
 y=np.tanh(dry*(.197 if quiet else .228)/np.std(dry))*.93
 encode(y,name)
if __name__=='__main__':
 for track in [('link',78,16,0),('garage',100,8,0),('road',134,32,0),('night',126,24,-2),('titan',153,24,0),('return',67,8,0)]:
  if len(sys.argv)==1 or track[0] in sys.argv:score(*track)
