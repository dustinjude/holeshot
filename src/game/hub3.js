// ---------- 3D walkable paddock & marina hub (v4 — living 4-zone waterfront & social sandbox) ----------
// Joined into shell.js at //@hub3. Runs an isolated Three.js r128 scene on the shared WebGL renderer (G.r)
// while Plate One's story screen is transparent above it (:host(.hub)).
//
// 4 connected walkable zones (~28m x 32m) + floating finger slips & live bay traffic:
//   A. Main Marina Pier: your ski on stand, floating finger slips w/ moored skis, South Launch Ramp
//   B. Concrete Paddock Apron & Pit Row: painted pit bays, canopies, Wrench Bench, GLTF Rival Ski, Standings Board, Town Travel Gate
//   C. West Waterfront Bar & Lounge Deck: 8-part bar shack, bistro tables, loungers, flickering torches, social pair
//   D. East Sound Stage & Overlook Jetty: PA speaker stack & mic, spectator bleachers, sunset overlook bench
//
// Living Social World:
//   - Autonomous patrolling NPCs, 2 social conversation pairs with overheard back-and-forth banter bubbles
//   - "Walk With Me" companion AI that physically follows you across all 4 zones with contextual zone remarks
//   - Over-the-shoulder cinematic focus camera for in-world 3D dialogue & live chat
//   - Tap/click-to-walk raycasting, wheel zoom, pitch/yaw orbit, fast-walk targeting & interactive mini-radar

const HUB_CACHE={};
const HUB={
  on:false,scene:null,cam:null,opts:null,clock:0,
  pl:null,npcs:[],ski:null,skiRing:null,spots:[],
  water:null,waterPos:null,waterBase:null,
  boats:[],mooredSkis:[],baySki:null,buoys:[],birds:[],palms:[],flags:[],torches:[],
  near:null,nearPair:null,zone:'',
  followId:null,focusId:null,coop:null,planIds:new Set(),
  banterT:3.0,banterPending:null,inviteT:15.0,
  stick:{x:0,y:0,run:false},keys:{w:0,s:0,a:0,d:0,run:0},
  auto:null,autoMark:null,
  camYaw:0,camPitch:.24,camDist:5.4,camPos:null,camLook:null,
  drag:null,disposables:[],textures:[],
  walkMeshes:[],pickTargets:[],floats:[],radarRect:null,
  ray:null,ndc:null,v1:null,v2:null,v3:null,v4:null
};

// Procedural Zone-Reactive Web Audio Engine (ocean surf, east-stage bass, bar warmth, footsteps & co-op SFX)
const HUB_AUD={ctx:null,master:null,surfG:null,bassG:null,bassO:null,barG:null,stepT:0,beatT:0,beatStep:0};
function hubAudEnabled(){
  try{return typeof localStorage==='undefined'||localStorage.getItem('tour.snd')!=='0';}catch(e){return true;}
}
function hubAudUnlock(){
  if(!HUB.on||!hubAudEnabled()) return;
  try{
    if(HUB_AUD.ctx){
      if(HUB_AUD.ctx.state==='suspended') HUB_AUD.ctx.resume().catch(()=>{});
      return;
    }
    const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
    if(!AC) return;
    const ctx=new AC();
    const master=ctx.createGain();
    master.gain.value=0.35;
    master.connect(ctx.destination);
    // Looping pink-ish ocean surf noise with gentle wave-swell LFO
    const len=ctx.sampleRate*2;
    const buf=ctx.createBuffer(1,len,ctx.sampleRate);
    const ch=buf.getChannelData(0);
    let b0=0,b1=0,b2=0;
    for(let i=0;i<len;i++){
      const w=Math.random()*2-1;
      b0=.997*b0+w*.029; b1=.985*b1+w*.032; b2=.950*b2+w*.048;
      ch[i]=(b0+b1+b2+w*.02)*.55;
    }
    const surfSrc=ctx.createBufferSource();
    surfSrc.buffer=buf; surfSrc.loop=true;
    const surfFlt=ctx.createBiquadFilter();
    surfFlt.type='lowpass'; surfFlt.frequency.value=440; surfFlt.Q.value=.7;
    const surfG=ctx.createGain();
    surfG.gain.value=0.055;
    const lfo=ctx.createOscillator();
    lfo.frequency.value=0.14;
    const lfoG=ctx.createGain();
    lfoG.gain.value=150;
    lfo.connect(lfoG); lfoG.connect(surfFlt.frequency);
    surfSrc.connect(surfFlt); surfFlt.connect(surfG); surfG.connect(master);
    surfSrc.start(); lfo.start();
    // East sound stage subtle sub-bass pulse (gains up smoothly only near east zone)
    const bassO=ctx.createOscillator();
    bassO.type='triangle'; bassO.frequency.value=58.27;
    const bassFlt=ctx.createBiquadFilter();
    bassFlt.type='lowpass'; bassFlt.frequency.value=180;
    const bassG=ctx.createGain();
    bassG.gain.value=0.0001;
    bassO.connect(bassFlt); bassFlt.connect(bassG); bassG.connect(master);
    bassO.start();
    // West waterfront bar subtle warm harmonic hum
    const barO=ctx.createOscillator();
    barO.type='sine'; barO.frequency.value=196;
    const barG=ctx.createGain();
    barG.gain.value=0.0001;
    barO.connect(barG); barG.connect(master);
    barO.start();
    HUB_AUD.ctx=ctx; HUB_AUD.master=master; HUB_AUD.surfG=surfG;
    HUB_AUD.bassG=bassG; HUB_AUD.bassO=bassO; HUB_AUD.barG=barG;
    HUB_AUD.stepT=0; HUB_AUD.beatT=0; HUB_AUD.beatStep=0;
  }catch(e){}
}
function hubAudSfx(kind){
  if(!HUB.on||!hubAudEnabled()) return;
  if(!HUB_AUD.ctx) hubAudUnlock();
  const ctx=HUB_AUD.ctx, m=HUB_AUD.master;
  if(!ctx||!m||ctx.state!=='running') return;
  try{
    const t=ctx.currentTime;
    const o=ctx.createOscillator(), g=ctx.createGain();
    if(kind==='step'){
      o.type='triangle'; o.frequency.setValueAtTime(115+Math.random()*28,t);
      o.frequency.exponentialRampToValueAtTime(52,t+.045);
      g.gain.setValueAtTime(.055,t); g.gain.exponentialRampToValueAtTime(.0008,t+.05);
      o.connect(g); g.connect(m); o.start(t); o.stop(t+.055);
    }else if(kind==='wrench'){
      o.type='square'; o.frequency.setValueAtTime(680,t); o.frequency.exponentialRampToValueAtTime(340,t+.09);
      g.gain.setValueAtTime(.05,t); g.gain.exponentialRampToValueAtTime(.0008,t+.11);
      o.connect(g); g.connect(m); o.start(t); o.stop(t+.12);
    }else if(kind==='bar'){
      o.type='sine'; o.frequency.setValueAtTime(1180,t); o.frequency.exponentialRampToValueAtTime(1560,t+.06);
      g.gain.setValueAtTime(.05,t); g.gain.exponentialRampToValueAtTime(.0008,t+.16);
      o.connect(g); g.connect(m); o.start(t); o.stop(t+.17);
    }else if(kind==='mic'||kind==='stage'){
      o.type='triangle'; o.frequency.setValueAtTime(220,t); o.frequency.setValueAtTime(330,t+.08);
      g.gain.setValueAtTime(.065,t); g.gain.exponentialRampToValueAtTime(.0008,t+.24);
      o.connect(g); g.connect(m); o.start(t); o.stop(t+.25);
    }else{
      o.type='sine'; o.frequency.setValueAtTime(kind==='flirt'?523.25:440,t);
      o.frequency.exponentialRampToValueAtTime(kind==='flirt'?659.25:554.37,t+.12);
      g.gain.setValueAtTime(.045,t); g.gain.exponentialRampToValueAtTime(.0008,t+.2);
      o.connect(g); g.connect(m); o.start(t); o.stop(t+.21);
    }
  }catch(e){}
}
function hubAudUpdate(dt,zone,moving,running){
  const ctx=HUB_AUD.ctx;
  if(!ctx||ctx.state!=='running') return;
  try{
    const t=ctx.currentTime;
    const on=hubAudEnabled()?0.35:0.0001;
    HUB_AUD.master.gain.setTargetAtTime(on,t,.12);
    const surfWant=zone==='apron'?0.028:zone==='east'?0.068:0.056;
    HUB_AUD.surfG.gain.setTargetAtTime(surfWant,t,.35);
    const barWant=zone==='bar'?0.014:0.0001;
    HUB_AUD.barG.gain.setTargetAtTime(barWant,t,.35);
    const nearStage=zone==='east'||(HUB.pl&&HUB.pl.x>4.2);
    if(nearStage){
      HUB_AUD.beatT+=dt;
      const stepLen=0.535;
      if(HUB_AUD.beatT>=stepLen){
        HUB_AUD.beatT-=stepLen;
        HUB_AUD.beatStep=(HUB_AUD.beatStep+1)%4;
        const notes=[58.27,58.27,65.41,51.91];
        HUB_AUD.bassO.frequency.setValueAtTime(notes[HUB_AUD.beatStep],t);
        HUB_AUD.bassG.gain.cancelScheduledValues(t);
        HUB_AUD.bassG.gain.setValueAtTime(zone==='east'?0.068:0.025,t);
        HUB_AUD.bassG.gain.exponentialRampToValueAtTime(0.004,t+stepLen*.75);
      }
    }else{
      HUB_AUD.bassG.gain.setTargetAtTime(0.0001,t,.25);
    }
    if(moving){
      HUB_AUD.stepT-=dt;
      if(HUB_AUD.stepT<=0){
        HUB_AUD.stepT=running?0.29:0.44;
        hubAudSfx('step');
      }
    }else{
      HUB_AUD.stepT=0.08;
    }
  }catch(e){}
}
function hubAudStop(){
  if(!HUB_AUD.ctx) return;
  try{HUB_AUD.ctx.close().catch(()=>{});}catch(e){}
  HUB_AUD.ctx=null; HUB_AUD.master=null; HUB_AUD.surfG=null; HUB_AUD.bassG=null; HUB_AUD.bassO=null; HUB_AUD.barG=null;
}

// Map every Plate One town code to its closest PAL3 site palette + display label
const HUB_PAL={
  mia:'lagoon',doh:'havasu',pat:'pattaya',cay:'cayman',dab:'daytona',
  olb:'lagoon',gyr:'river',tob:'pattaya',hav:'redrock',
  day:'daytona',bay:'bayou',gla:'glacier',riv:'river',red:'redrock',sto:'stormhead'
};
const HUB_TOWN_TITLE={
  mia:'MIAMI · BAY 7',doh:'DOHA · CORNICHE',pat:'PATTAYA · JOMTIEN',
  cay:'GRAND CAYMAN',dab:'DAYTONA BEACH',olb:'OLBIA · SARDINIA',
  gyr:'GYOR · DANUBE',tob:'LAKE TOBA',hav:'LAKE HAVASU'
};
const HUB_ZONE_NAMES={
  pier:'Main Marina Pier',
  apron:'Paddock Apron & Pit Row',
  bar:'West Waterfront Bar Deck',
  east:'East Sound Stage & Overlook'
};

// Curated multi-zone standing, social-pair & patrol spots across all 4 walkable zones
const HUB_SPOTS=[
  {x:-2.8,z:-2.0,yaw:.55,zone:'pier'},
  {x:2.2,z:-3.6,yaw:-.5,zone:'pier'},
  {x:-8.4,z:-1.6,yaw:-1.3,zone:'bar',pairWith:3},
  {x:-8.4,z:-3.5,yaw:1.3,zone:'bar',pairWith:2},
  {x:-4.6,z:-13.4,yaw:.4,zone:'apron',patrol:[[-4.6,-13.4],[1.8,-13.8],[1.2,-16.8],[-5.2,-16.2]]},
  {x:8.9,z:-2.4,yaw:-.9,zone:'east'},
  {x:-2.2,z:4.8,yaw:.8,zone:'pier',patrol:[[-2.6,4.8],[-2.4,-1.0],[1.4,-1.2],[1.2,4.4]]},
  {x:4.4,z:-13.6,yaw:-.8,zone:'apron',pairWith:8},
  {x:5.6,z:-14.8,yaw:2.2,zone:'apron',pairWith:7},
  {x:9.4,z:-6.4,yaw:-.4,zone:'east'}
];

// Living dockside activity stations that all NPCs autonomously rotate between
const HUB_ACT_STATIONS=[
  {id:'bar_1',x:-9.7,z:-3.5,yaw:-1.55,zone:'bar',state:'bar',label:'AT THE BAR',tags:['bar','music','social']},
  {id:'bar_2',x:-9.7,z:-1.1,yaw:-1.55,zone:'bar',state:'bar',label:'AT THE BAR',tags:['bar','social']},
  {id:'bistro',x:-7.3,z:2.5,yaw:-1.8,zone:'bar',state:'bar',label:'LOUNGE DECK',tags:['bar','social','music']},
  {id:'wrench_b',x:-4.2,z:-6.3,yaw:Math.PI,zone:'pier',state:'wrench',label:'WRENCHING',tags:['wrench','racer']},
  {id:'ski_chk',x:2.2,z:3.2,yaw:1.4,zone:'pier',state:'wrench',label:'CHECKING SKIS',tags:['wrench','racer']},
  {id:'rival_pit',x:-7.2,z:-14.8,yaw:-1.55,zone:'apron',state:'wrench',label:'IN THE PITS',tags:['wrench','racer']},
  {id:'board_l',x:-0.9,z:-17.1,yaw:Math.PI,zone:'apron',state:'board',label:'STANDINGS',tags:['racer','social']},
  {id:'board_r',x:1.2,z:-17.1,yaw:Math.PI,zone:'apron',state:'board',label:'STANDINGS',tags:['racer','social']},
  {id:'stage_1',x:9.4,z:-6.0,yaw:1.45,zone:'east',state:'stage',label:'BY THE STAGE',tags:['music','social']},
  {id:'stage_2',x:9.3,z:-4.3,yaw:1.15,zone:'east',state:'stage',label:'JAMMING',tags:['music','social']},
  {id:'lookout',x:10.7,z:1.3,yaw:1.55,zone:'east',state:'lookout',label:'WATCHING BAY',tags:['social','racer']},
  {id:'pier_end',x:-2.6,z:5.0,yaw:.45,zone:'pier',state:'lookout',label:'BY THE SLIPS',tags:['racer','social']},
  {id:'paddock_c',x:3.2,z:-13.4,yaw:-.5,zone:'apron',state:'wander',label:'PADDOCK WALK',tags:['racer','wrench','social']}
];

// Guided 3D Co-Op Activity staging coordinates (player + NPC side-by-side animations inside 3D!)
const HUB_COOP_SLOTS={
  bar:{pl:[-9.5,-2.9,-1.35],npc:[-9.5,-1.5,-1.75],state:'bar',lookY:1.46},
  wrench:{pl:[2.2,2.6,1.25],npc:[2.2,4.1,1.85],state:'wrench',lookY:1.28},
  mic:{pl:[9.4,-5.9,1.35],npc:[9.3,-4.5,1.75],state:'stage',lookY:1.48},
  lookout:{pl:[10.7,.6,1.45],npc:[10.7,1.9,1.65],state:'lookout',lookY:1.48},
  launch:{pl:[-1.1,8.5,.25],npc:[1.1,8.5,-.25],state:'lookout',lookY:1.44}
};

// Safe multi-zone waypoint router so avatars smoothly stroll between Bar, Pier, Paddock & East Stage without snagging
function hubBuildRoute(fx,fz,tx,tz){
  const fz0=hubZoneOf(fx,fz), tz0=hubZoneOf(tx,tz);
  const pts=[];
  if(fz0!==tz0){
    if(fz0==='apron'||tz0==='apron'){
      if(fz0==='bar') pts.push([-4.0,-9.6]);
      else if(fz0==='east') pts.push([4.0,-9.6]);
      else if(fz0==='pier') pts.push([0,-9.6]);
      if(tz0==='bar') pts.push([-4.5,-8.8]);
      else if(tz0==='east') pts.push([4.5,-8.8]);
      else if(tz0==='pier') pts.push([0,-8.5]);
    }else if((fz0==='bar'&&tz0==='east')||(fz0==='east'&&tz0==='bar')){
      pts.push([0,-4.4]);
    }else if(fz0==='bar'||tz0==='bar'){
      pts.push([-5.2,clamp((fz+tz)*.5,-8.2,4.2)]);
    }else if(fz0==='east'||tz0==='east'){
      pts.push([5.2,clamp((fz+tz)*.5,-8.2,1.8)]);
    }
  }
  pts.push([tx,tz]);
  return pts;
}

function hubZoneOf(x,z){
  if(z<=-9.6) return 'apron';
  if(x<=-6.1) return 'bar';
  if(x>=6.1) return 'east';
  return 'pier';
}

// Walkable 4-zone footprint check (exact union of Pier + Apron + West Bar Deck + East Jetty)
function hubInWalkZone(x,z){
  // Zone A: Main Marina Pier
  if(x>=-6.3&&x<=6.3&&z>=-9.8&&z<=10.8) return true;
  // Zone B: Concrete Paddock Apron (behind gantry)
  if(x>=-13.8&&x<=13.8&&z>=-20.0&&z<=-9.2) return true;
  // Zone C: West Waterfront Bar & Lounge Deck
  if(x>=-13.6&&x<=-6.0&&z>=-9.8&&z<=6.0) return true;
  // Zone D: East Sound Stage & Lookout Jetty
  if(x>=6.0&&x<=13.0&&z>=-9.8&&z<=2.8) return true;
  return false;
}

// Push out of solid prop obstacles (bar shack, gantry posts, ski stands, standings board, bleachers)
function hubResolveObstacles(x,z,skipNpcId){
  let nx=x, nz=z;
  // West bar counter solid rectangle
  if(nx<-10.65&&nz>-5.55&&nz<0.55){
    const dR=-10.65-nx, dN=nz-(-5.55), dS=0.55-nz;
    if(dR<=dN&&dR<=dS) nx=-10.65;
    else if(dN<=dS) nz=-5.55;
    else nz=0.55;
  }
  // Standings board frame at (0, -19.2)
  if(Math.abs(nx)<2.15&&nz<-18.45) nz=-18.45;
  // Gantry poles at (±4.6, -9.3)
  for(const gx of [-4.6,4.6]){
    const dx=nx-gx, dz=nz-(-9.3), d=Math.hypot(dx,dz);
    if(d<.58&&d>.001){nx=gx+dx/d*.58; nz=-9.3+dz/d*.58;}
  }
  // Player's ski on stand
  if(HUB.ski){
    const dx=nx-HUB.ski.x, dz=nz-HUB.ski.z, d=Math.hypot(dx,dz);
    if(d<1.75&&d>.001){nx=HUB.ski.x+dx/d*1.75; nz=HUB.ski.z+dz/d*1.75;}
  }
  // Rival display ski on paddock apron (-9.5, -14.8)
  {
    const dx=nx-(-9.5), dz=nz-(-14.8), d=Math.hypot(dx,dz);
    if(d<1.75&&d>.001){nx=-9.5+dx/d*1.75; nz=-14.8+dz/d*1.75;}
  }
  // Speaker stack on east jetty (11.6, -6.2)
  {
    const dx=nx-11.6, dz=nz-(-6.2), d=Math.hypot(dx,dz);
    if(d<1.15&&d>.001){nx=11.6+dx/d*1.15; nz=-6.2+dz/d*1.15;}
  }
  // East jetty bleachers (11.9, -2.0)
  if(nx>10.9&&nz>-3.6&&nz<-0.3){nx=10.9;}
  // West bistro tables (-8.2, 2.8) & (-10.6, 3.6)
  for(const [tx,tz] of [[-8.2,2.8],[-10.6,3.6]]){
    const dx=nx-tx, dz=nz-tz, d=Math.hypot(dx,dz);
    if(d<.78&&d>.001){nx=tx+dx/d*.78; nz=tz+dz/d*.78;}
  }
  // NPCs
  for(const n of HUB.npcs){
    if(n.id===skipNpcId) continue;
    const dx=nx-n.x, dz=nz-n.z, d=Math.hypot(dx,dz);
    if(d<.78&&d>.001){nx=n.x+dx/d*.78; nz=n.z+dz/d*.78;}
  }
  return [nx,nz];
}

// Smoothly clamp movement inside the 4-zone marina footprint (axis-sliding so corners never snag)
function hubMoveClamped(oldX,oldZ,tryX,tryZ,skipNpcId){
  let [nx,nz]=hubResolveObstacles(tryX,tryZ,skipNpcId);
  if(hubInWalkZone(nx,nz)) return [nx,nz];
  let [sx,sz]=hubResolveObstacles(tryX,oldZ,skipNpcId);
  if(hubInWalkZone(sx,sz)) return [sx,sz];
  let [tx,tz]=hubResolveObstacles(oldX,tryZ,skipNpcId);
  if(hubInWalkZone(tx,tz)) return [tx,tz];
  return [oldX,oldZ];
}

function hubColor(hex,fb){return new T3.Color(hex||fb||'#ff8a3d');}
function hubTrack(obj){if(obj) HUB.disposables.push(obj); return obj;}
function hubTex(t){if(t) HUB.textures.push(t); return t;}
function hubHash(s){let h=2166136261; s=String(s||''); for(let i=0;i<s.length;i++){h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return (h>>>0)/4294967296;}
function hubAniso(t){try{if(t&&G.r&&G.r.capabilities) t.anisotropy=Math.min(4,G.r.capabilities.getMaxAnisotropy());}catch(e){} return t;}

// Procedural weathered wooden boardwalk plank or coastal stone paver texture
function hubDeckTex(stone,repX,repY){
  const c=mk(256,256), x=c.getContext('2d');
  if(stone){
    x.fillStyle='#9ea2a4'; x.fillRect(0,0,256,256);
    for(let row=0;row<8;row++){
      const y=row*32, off=(row%2)*32;
      for(let col=-1;col<5;col++){
        const shade=Math.round((hubHash('st'+row+':'+col)-.5)*24);
        x.fillStyle=`rgb(${164+shade},${162+shade},${154+shade})`;
        x.fillRect(col*64+off+2,y+2,60,28);
      }
      x.fillStyle='rgba(40,42,46,0.28)'; x.fillRect(0,y,256,2);
    }
  }else{
    x.fillStyle='#5c4532'; x.fillRect(0,0,256,256);
    for(let row=0;row<8;row++){
      const y=row*32, shade=Math.round((hubHash('p'+row)-.5)*22);
      x.fillStyle=`rgb(${96+shade},${71+shade},${51+shade})`;
      x.fillRect(0,y+2,256,28);
      x.fillStyle='rgba(25,15,8,0.14)';
      for(let g=0;g<6;g++) x.fillRect(0,y+4+g*4,256,1);
      x.fillStyle='rgba(24,18,14,0.45)';
      const jx=Math.floor(hubHash('j'+row)*190)+30;
      x.fillRect(jx-5,y+7,3,3); x.fillRect(jx-5,y+21,3,3);
      x.fillRect(jx+4,y+7,3,3); x.fillRect(jx+4,y+21,3,3);
      x.fillStyle='#2b1d13'; x.fillRect(0,y,256,2);
      x.fillRect(jx,y,2,32);
    }
  }
  const t=new T3.CanvasTexture(c);
  t.wrapS=t.wrapT=T3.RepeatWrapping; t.repeat.set(repX||4,repY||7); t.encoding=T3.LinearEncoding;
  return hubTex(hubAniso(t));
}

// Procedural Concrete Paddock Apron texture with painted pit bays & racing stripes
function hubApronTex(night,accentHex){
  const c=mk(512,256), x=c.getContext('2d');
  x.fillStyle=night?'#232930':'#5d666e';
  x.fillRect(0,0,512,256);
  // Subtle concrete slab grid & weathered grit
  for(let i=0;i<320;i++){
    const gx=hubHash('agx'+i)*512, gy=hubHash('agy'+i)*256, sz=2+hubHash('ags'+i)*6;
    x.fillStyle=i%2?'rgba(255,255,255,0.03)':'rgba(0,0,0,0.05)';
    x.fillRect(gx,gy,sz,sz);
  }
  x.strokeStyle='rgba(15,20,26,0.22)'; x.lineWidth=2;
  for(let lx=64;lx<512;lx+=64){x.beginPath(); x.moveTo(lx,0); x.lineTo(lx,256); x.stroke();}
  for(let ly=64;ly<256;ly+=64){x.beginPath(); x.moveTo(0,ly); x.lineTo(512,ly); x.stroke();}
  // Painted Pit Bays
  x.strokeStyle=night?'rgba(230,200,90,0.45)':'rgba(245,212,92,0.75)';
  x.lineWidth=4;
  x.strokeRect(24,26,140,170);
  x.strokeRect(186,26,140,170);
  x.strokeRect(348,26,140,170);
  // Pit lane accent chevron strip along front edge
  x.fillStyle=accentHex||'#ff8a3d';
  x.globalAlpha=night?.45:.68;
  for(let ch=0;ch<16;ch++) x.fillRect(10+ch*32,226,18,10);
  x.globalAlpha=1;
  // Stencil Pit Numbers
  x.fillStyle='rgba(240,245,248,0.42)';
  x.font='700 28px Archivo,system-ui,sans-serif';
  x.textAlign='center'; x.textBaseline='middle';
  x.fillText('PIT 01',94,112);
  x.fillText('PADDOCK',256,112);
  x.fillText('TOWN GATE',418,112);
  const t=new T3.CanvasTexture(c);
  t.encoding=T3.LinearEncoding;
  return hubTex(hubAniso(t));
}

// Procedural crisp paddock gantry banner texture
function hubBannerTex(title,accentHex,subTitle){
  const c=mk(512,128), x=c.getContext('2d');
  x.fillStyle='#101820'; x.fillRect(0,0,512,128);
  x.fillStyle=accentHex||'#ff8a3d';
  x.fillRect(0,0,512,12); x.fillRect(0,116,512,12);
  x.fillStyle='rgba(255,255,255,0.10)';
  for(let i=0;i<3;i++){
    x.beginPath(); x.moveTo(18+i*22,22); x.lineTo(36+i*22,22); x.lineTo(24+i*22,106); x.lineTo(6+i*22,106); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(494-i*22,22); x.lineTo(476-i*22,22); x.lineTo(488-i*22,106); x.lineTo(506-i*22,106); x.closePath(); x.fill();
  }
  x.fillStyle='#f4f8f7';
  x.font='700 34px Archivo,system-ui,sans-serif';
  x.textAlign='center'; x.textBaseline='middle';
  x.fillText(title||'RACE PADDOCK',256,54);
  x.fillStyle=accentHex||'#35d6e8';
  x.font='600 17px Archivo,system-ui,sans-serif';
  x.fillText(String(subTitle||'PRO TOUR PADDOCK · OPEN WATER').toUpperCase().slice(0,34),256,92);
  const t=new T3.CanvasTexture(c);
  t.encoding=T3.LinearEncoding;
  return hubTex(hubAniso(t));
}

// Procedural live Paddock Standings & Race Schedule board texture
function hubBoardTex(boardData,accentHex){
  const c=mk(512,256), x=c.getContext('2d');
  x.fillStyle='#0d141c'; x.fillRect(0,0,512,256);
  x.fillStyle=accentHex||'#35d6e8'; x.fillRect(0,0,512,10);
  x.fillStyle='#f3f7f9';
  x.font='700 22px Archivo,system-ui,sans-serif';
  x.textAlign='left'; x.textBaseline='top';
  x.fillText((boardData&&boardData.head)||'NINE WATERS STANDINGS',20,22);
  x.fillStyle=accentHex||'#35d6e8';
  x.font='600 14px Archivo,system-ui,sans-serif';
  x.fillText((boardData&&boardData.sub)||'LIVE TOUR TABLE · NEXT EVENT',20,52);
  const rows=(boardData&&Array.isArray(boardData.rows)&&boardData.rows.length)
    ? boardData.rows.slice(0,4)
    : ['1. CAMILLE  —  PRO TOUR','2. NICO     —  PRO TOUR','3. YOU      —  HUNGRY'];
  x.font='600 19px Archivo,system-ui,sans-serif';
  rows.forEach((line,i)=>{
    const y=88+i*36;
    x.fillStyle=i%2?'rgba(255,255,255,0.05)':'rgba(255,255,255,0.09)';
    x.fillRect(18,y-4,476,30);
    x.fillStyle=/you/i.test(line)?(accentHex||'#ff8a3d'):'#e6eef2';
    x.fillText(String(line).slice(0,38),28,y+1);
  });
  const t=new T3.CanvasTexture(c);
  t.encoding=T3.LinearEncoding;
  return hubTex(hubAniso(t));
}

// Procedural stylized human figure with distinct role silhouettes, hairstyles & accessories
function hubBuildActor(id,accentHex,isPlayer,meta){
  const g=new T3.Group(), h=hubHash(id);
  const m=meta||{};
  const fem=m.g==='she';
  const roleTxt=String(m.role||'').toLowerCase();
  const isRacer=/rival|racer|rider|freestyle|champion/.test(roleTxt)||m.mark==='⚡';
  const isWrench=/mechanic|wrench|crew chief|fabricator|hull|shop/.test(roleTxt);
  const isMusic=/music|rapper|dj|producer|singer|club|artist/.test(roleTxt)||id==='lux'||id==='yoyi';
  const isMedia=/photo|press|host|media|journalist|promoter|agent/.test(roleTxt);
  const skins=['#e3b692','#c9926b','#9e6745','#6d4329','#d8a782','#b57d56'];
  const skin=isPlayer?'#d8a782':skins[Math.floor(h*skins.length)];
  const shirt=isPlayer?'#1a1e24':(accentHex||['#2d6ea3','#c8553d','#2a8a78','#8e5ea2','#c98a3e','#364958'][Math.floor(hubHash(id+'s')*6)]);
  const jacket=isPlayer?'#232934':(isWrench?'#2b333c':isMusic?'#1c1824':['#26303d','#3e2c26','#213630','#34273c'][Math.floor(hubHash(id+'j')*4)]);
  const pants=isPlayer?'#14181e':(isWrench?'#272d34':h>.5?'#222c38':'#3d3830');
  const hair=isPlayer?'#231b15':['#1a1512','#3d281a','#664628','#c8c0b4','#151316','#8a4a2a'][Math.floor(hubHash(id+'h')*6)];

  const mat=col=>hubTrack(new T3.MeshLambertMaterial({color:col}));
  const M={
    skin:mat(skin),shirt:mat(shirt),jacket:mat(jacket),pants:mat(pants),
    hair:mat(hair),shoe:mat('#1e2226'),dark:mat('#111519'),
    trim:mat('#eef3f6'),gold:mat('#e6bc55'),accent:mat(accentHex||'#35d6e8')
  };
  const part=(geo,mt,px,py,pz,rx,rz)=>{
    const o=new T3.Mesh(hubTrack(geo),mt); o.position.set(px,py,pz);
    if(rx) o.rotation.x=rx; if(rz) o.rotation.z=rz;
    return o;
  };

  // Articulated legs + sneakers with white sole trim
  const legL=new T3.Group(), legR=new T3.Group();
  legL.position.set(fem?-.092:-.11,.88,0); legR.position.set(fem?.092:.11,.88,0);
  legL.add(part(new T3.CylinderGeometry(fem?.066:.074,fem?.052:.058,.78,8),M.pants,0,-.41,0));
  legL.add(part(new T3.BoxGeometry(.125,.085,.23),M.shoe,0,-.82,.04));
  legL.add(part(new T3.BoxGeometry(.128,.024,.235),M.trim,0,-.865,.04));
  legR.add(part(new T3.CylinderGeometry(fem?.066:.074,fem?.052:.058,.78,8),M.pants,0,-.41,0));
  legR.add(part(new T3.BoxGeometry(.125,.085,.23),M.shoe,0,-.82,.04));
  legR.add(part(new T3.BoxGeometry(.128,.024,.235),M.trim,0,-.865,.04));
  g.add(legL,legR);

  // Waist belt / hem
  g.add(part(new T3.CylinderGeometry(fem?.148:.168,fem?.150:.170,.08,10),M.dark,0,.90,0));

  // Torso + distinct silhouette layers
  const torso=part(new T3.CylinderGeometry(fem?.175:.208,fem?.142:.165,.56,10),M.shirt,0,1.19,0);
  torso.scale.set(fem?1.04:1.18,1,.72);
  g.add(torso);
  if(isRacer||isPlayer){
    // Racing chest stripe, collar & PFD race vest back/buckle detail
    g.add(part(new T3.BoxGeometry(fem?.34:.40,.08,.26),M.trim,0,1.30,.01));
    g.add(part(new T3.CylinderGeometry(.095,.105,.07,8),M.dark,0,1.47,0));
    if(isRacer){
      g.add(part(new T3.BoxGeometry(fem?.24:.28,.34,.05),M.dark,0,1.20,-.14));
      g.add(part(new T3.BoxGeometry(fem?.16:.20,.05,.06),M.accent,0,1.22,-.15));
    }
  }else if(isWrench||h>.55){
    // Open utility vest / jacket lapels
    g.add(part(new T3.BoxGeometry(.09,.52,.24),M.jacket,fem?-.12:-.145,1.19,.015));
    g.add(part(new T3.BoxGeometry(.09,.52,.24),M.jacket,fem?.12:.145,1.19,.015));
  }
  if(isMusic){
    // Gold chain collar accent
    const ch=part(new T3.TorusGeometry(.085,.014,6,14),M.gold,0,1.42,.08);
    ch.rotation.x=Math.PI*.42; g.add(ch);
  }
  if(isMedia){
    // Cross-body camera strap + lens body at hip
    g.add(part(new T3.BoxGeometry(.032,.56,.26),M.dark,0,1.20,.02,0,.55));
    g.add(part(new T3.BoxGeometry(.12,.09,.09),M.dark,.16,.98,.08));
  }

  // Articulated arms with sleeve contrast
  const armL=new T3.Group(), armR=new T3.Group();
  const ax=fem?.225:.275;
  const sleeveMat=isWrench||isPlayer?M.shirt:M.skin;
  armL.position.set(-ax,1.40,0); armR.position.set(ax,1.40,0);
  armL.add(part(new T3.CylinderGeometry(fem?.052:.058,fem?.046:.052,.22,7),M.shirt,0,-.10,0));
  armL.add(part(new T3.CylinderGeometry(fem?.044:.048,fem?.038:.044,.32,7),sleeveMat,0,-.35,0));
  armL.add(part(new T3.SphereGeometry(.046,7,6),M.skin,0,-.53,0));
  armR.add(part(new T3.CylinderGeometry(fem?.052:.058,fem?.046:.052,.22,7),M.shirt,0,-.10,0));
  armR.add(part(new T3.CylinderGeometry(fem?.044:.048,fem?.038:.044,.32,7),sleeveMat,0,-.35,0));
  armR.add(part(new T3.SphereGeometry(.046,7,6),M.skin,0,-.53,0));
  g.add(armL,armR);

  // Neck & expressive head with varied hairstyles
  g.add(part(new T3.CylinderGeometry(.054,.060,.12,8),M.skin,0,1.50,0));
  const head=new T3.Group(); head.position.set(0,1.65,0);
  head.add(part(new T3.SphereGeometry(.132,12,10),M.skin,0,0,0));
  head.add(part(new T3.SphereGeometry(.140,10,8,0,TAU,0,Math.PI*.56),M.hair,0,.02,-.01));
  const hairStyle=Math.floor(hubHash(id+'hs')*3);
  if(fem){
    if(hairStyle===0){
      // High ponytail
      head.add(part(new T3.SphereGeometry(.065,8,6),M.hair,0,.08,-.12));
      head.add(part(new T3.CylinderGeometry(.052,.032,.26,8),M.hair,0,-.05,-.16,.32));
    }else if(hairStyle===1){
      // Flowing shoulder waves
      head.add(part(new T3.CylinderGeometry(.11,.12,.26,8),M.hair,0,-.06,-.08,.12));
    }else{
      // Sleek chin bob
      head.add(part(new T3.SphereGeometry(.144,10,8,0,TAU,0,Math.PI*.68),M.hair,0,.01,-.02));
    }
  }else if(hairStyle===2&&!isWrench){
    // Styled top curl / locs volume
    head.add(part(new T3.BoxGeometry(.18,.075,.20),M.hair,0,.11,-.01));
  }
  if(isRacer||isMusic||h>.64){
    // Wraparound sport shades / club sunglasses
    head.add(part(new T3.BoxGeometry(.168,.044,.042),M.dark,0,.018,.118));
    head.add(part(new T3.BoxGeometry(.174,.012,.044),M.accent,0,.038,.118));
  }else{
    head.add(part(new T3.SphereGeometry(.015,6,5),M.dark,-.044,.018,.122));
    head.add(part(new T3.SphereGeometry(.015,6,5),M.dark,.044,.018,.122));
  }
  if(isWrench||(!fem&&h<.25)){
    // Baseball cap + front brim
    head.add(part(new T3.SphereGeometry(.144,10,6,0,TAU,0,Math.PI*.48),M.jacket,0,.035,0));
    head.add(part(new T3.BoxGeometry(.16,.018,.12),M.jacket,0,.065,.12));
  }
  if(isMusic){
    // Over-ear DJ headphones band + accent earcups
    const band=part(new T3.TorusGeometry(.142,.014,6,16,Math.PI),M.dark,0,.02,0);
    head.add(band);
    head.add(part(new T3.CylinderGeometry(.044,.044,.026,10),M.accent,-.148,.01,0,0,Math.PI/2));
    head.add(part(new T3.CylinderGeometry(.044,.044,.026,10),M.accent,.148,.01,0,0,Math.PI/2));
  }
  g.add(head);

  // Soft ground contact shadow disc
  const sh=new T3.Mesh(hubTrack(new T3.CircleGeometry(.38,16)),hubTrack(new T3.MeshBasicMaterial({color:0x05080c,transparent:true,opacity:.42,depthWrite:false})));
  sh.rotation.x=-Math.PI/2; sh.position.y=.015; g.add(sh);

  g.userData.limbs={legL,legR,armL,armR,head};
  return g;
}

// Sample walk(0) + walk(D/2) 50/50 to cancel leg stride & arm swing into a clean planted standing pose (zero T-pose, zero frozen stride)
function hubExtractRigData(root,walkClip){
  const bones={}, allBones=[];
  const findBone=(rx)=>{for(const b of allBones) if(rx.test(b.name||'')) return b; return null;};
  root.traverse(o=>{if(o.isBone) allBones.push(o);});
  bones.hips=findBone(/hips$/i);
  bones.spine=findBone(/spine$/i);
  bones.spine1=findBone(/spine0?1$/i);
  bones.spine2=findBone(/spine0?2$/i);
  bones.neck=findBone(/neck$/i);
  bones.head=findBone(/(?:^|:)head$/i);
  bones.shL=findBone(/leftshoulder$/i);
  bones.shR=findBone(/rightshoulder$/i);
  bones.armL=findBone(/leftarm$/i);
  bones.armR=findBone(/rightarm$/i);
  bones.foreL=findBone(/leftforearm$/i);
  bones.foreR=findBone(/rightforearm$/i);
  const idleQuats=new Map();
  if(walkClip&&allBones.length){
    const tmpMixer=new T3.AnimationMixer(root);
    const act=tmpMixer.clipAction(walkClip);
    act.play(); act.setEffectiveWeight(1); act.timeScale=1;
    const dur=walkClip.duration||1;
    const qA=new Map();
    tmpMixer.setTime(0);
    for(const b of allBones) qA.set(b,b.quaternion.clone());
    tmpMixer.setTime(dur*.5);
    for(const b of allBones){
      const qa=qA.get(b), qb=b.quaternion.clone();
      if(qa){qa.slerp(qb,.5); idleQuats.set(b,qa);}
    }
    tmpMixer.stopAllAction();
    tmpMixer.uncacheRoot(root);
    for(const [b,q] of idleQuats) b.quaternion.copy(q);
  }
  return {bones,allBones,idleQuats};
}

// Loads a rigged GLTF person from models/people/<name>/ (cached for the session)
function hubLoadPerson(name){
  if(!name||!(window.THREE&&THREE.GLTFLoader)) return Promise.reject();
  if(HUB_CACHE[name]) return HUB_CACHE[name];
  const p=g3Load('models/people/'+name+'/').then(gl=>{
    const root=gl.scene;
    const maxAniso=G.r&&G.r.capabilities?Math.min(4,G.r.capabilities.getMaxAnisotropy()):1;
    root.traverse(o=>{
      if(o.isMesh||o.isSkinnedMesh){
        o.frustumCulled=false;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        for(const M of mats){
          if(!M) continue;
          for(const t of [M.map,M.emissiveMap]) if(t){t.encoding=T3.LinearEncoding; if(maxAniso>1) t.anisotropy=maxAniso;}
          if(G.env){M.envMap=G.env; M.envMapIntensity=.36;}
          if(typeof M.roughness==='number') M.roughness=clamp(M.roughness,.50,.74);
          if(typeof M.metalness==='number'&&M.metalness>.22) M.metalness=.22;
          if(o.isSkinnedMesh) M.skinning=true;
          M.needsUpdate=true;
        }
      }
    });
    // Normalize height to ~1.78m and anchor feet cleanly at y=0.
    // Quantized SkinnedMeshes store normalized INT16 positions [-1,1], so Box3 on the unskinned mesh reads [-1,1]
    // and would lift characters ~0.9m off the dock. Measure world-space skeleton bones when present.
    root.updateMatrixWorld(true);
    let bMinY=Infinity, bMaxY=-Infinity, hasBones=false;
    const bv=new T3.Vector3();
    root.traverse(o=>{
      if(!o.isBone) return;
      hasBones=true;
      bv.setFromMatrixPosition(o.matrixWorld);
      if(bv.y<bMinY) bMinY=bv.y;
      if(bv.y>bMaxY) bMaxY=bv.y;
    });
    const wrap=new T3.Group();
    if(hasBones&&bMaxY-bMinY>.4){
      const footPad=Math.max(0,bMinY);
      const h=Math.max(.5,(bMaxY-bMinY)+footPad);
      const sc=1.78/h;
      root.scale.setScalar(sc);
      root.position.set(0,-(bMinY-footPad)*sc,0);
    }else{
      const box=new T3.Box3().setFromObject(root), sz=box.getSize(new T3.Vector3()), ctr=box.getCenter(new T3.Vector3());
      const h=Math.max(.5,sz.y), sc=1.78/h;
      root.scale.setScalar(sc);
      root.position.set(-ctr.x*sc,-box.min.y*sc,-ctr.z*sc);
    }
    wrap.add(root);
    const clips=gl.animations||[];
    const walkC=clips.find(c=>/walk/i.test(c.name||''))||clips[0]||null;
    const rigData=hubExtractRigData(root,walkC);
    return {wrap,root,clips,rigData};
  }).catch(err=>{delete HUB_CACHE[name]; throw err;});
  HUB_CACHE[name]=p;
  return p;
}

// Attaches a loaded rigged GLTF person onto a hub actor record
function hubAttachRig(actor,name,preferDance){
  hubLoadPerson(name).then(res=>{
    if(!HUB.on||!actor.group||!actor.group.parent) return;
    if(res.wrap.parent) res.wrap.parent.remove(res.wrap);
    if(actor.fallback) actor.fallback.visible=false;
    actor.group.add(res.wrap);
    actor.rigWrap=res.wrap;
    actor.rigData=res.rigData||null;
    actor.moveBlend=0;
    actor.lookYaw=0;
    actor.lookPitch=0;
    if(res.clips.length){
      const mixer=new T3.AnimationMixer(res.root);
      const find=rx=>res.clips.find(c=>rx.test(c.name||''));
      const walkC=find(/walk/i)||res.clips[0];
      const runC=find(/run/i)||walkC;
      const danceC=find(/strut|dance|beat/i)||null;
      const acts={};
      if(walkC){acts.walk=mixer.clipAction(walkC); acts.walk.play(); acts.walk.setEffectiveWeight(0); acts.walk.timeScale=1;}
      if(runC&&runC!==walkC){acts.run=mixer.clipAction(runC); acts.run.play(); acts.run.setEffectiveWeight(0);}
      if(danceC){acts.dance=mixer.clipAction(danceC); acts.dance.play(); acts.dance.setEffectiveWeight(0);}
      if(preferDance&&acts.dance){
        acts.dance.setEffectiveWeight(1); acts.dance.timeScale=.85;
      }
      mixer.update(0.016);
      actor.mixer=mixer; actor.acts=acts; actor.rigRoot=res.root; actor.preferDance=!!(preferDance&&acts.dance); actor.mode=actor.preferDance?'dance':'idle';
    }
  }).catch(()=>{});
}

// Build a jet ski (on stand for paddock/pier, or hull-only for water slips) with real GLTF model loading!
function hubBuildSki(me,isRival,inWater,modelOverride){
  const g=new T3.Group();
  const baseY=inWater?0:.52;
  if(!inWater){
    const matAl=hubTrack(new T3.MeshLambertMaterial({color:'#a9b6bf'}));
    const matRub=hubTrack(new T3.MeshLambertMaterial({color:'#1d2228'}));
    const box=(w,h,d,m,x,y,z)=>{const o=new T3.Mesh(hubTrack(new T3.BoxGeometry(w,h,d)),m); o.position.set(x,y,z); g.add(o); return o;};
    box(1.05,.08,2.2,matAl,0,.46,0);
    for(const sx of [-.48,.48]) for(const sz of [-.92,.92]){
      box(.07,.40,.07,matAl,sx,.26,sz);
      const wh=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.065,.065,.045,10)),matRub);
      wh.rotation.z=Math.PI/2; wh.position.set(sx,.065,sz); g.add(wh);
    }
    for(const sx of [-.46,.46]) box(.12,.06,2.3,matRub,sx,.52,0);
  }

  const fb=new T3.Group();
  const hullC=isRival?(me&&me.hull||'#b82238'):(me&&me.model==='miami'?'#16171b':(me&&me.hull||'#1f5fd6'));
  const trimC=isRival?(me&&me.trim||'#ffd048'):(me&&me.model==='miami'?'#ff4fa3':(me&&me.trim||'#ffc62a'));
  const slashC=isRival?(me&&me.slash||'#f2f6f8'):(me&&me.model==='miami'?'#35d6e8':(me&&me.slash||trimC));
  const mHull=hubTrack(new T3.MeshLambertMaterial({color:hullC}));
  const mTrim=hubTrack(new T3.MeshLambertMaterial({color:trimC}));
  const mSlash=hubTrack(new T3.MeshLambertMaterial({color:slashC}));
  const mSeat=hubTrack(new T3.MeshLambertMaterial({color:'#181c20'}));

  const body=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.12,.42,2.95)),mHull); body.position.set(0,baseY+.26,0); fb.add(body);
  const bow=new T3.Mesh(hubTrack(new T3.ConeGeometry(.58,1.0,4)),mHull); bow.rotation.set(Math.PI/2,Math.PI/4,0); bow.position.set(0,baseY+.24,1.88); fb.add(bow);
  const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.16,.11,2.5)),mTrim); stripe.position.set(0,baseY+.36,.1); fb.add(stripe);
  const hood=new T3.Mesh(hubTrack(new T3.BoxGeometry(.74,.24,1.15)),mSlash); hood.position.set(0,baseY+.56,.58); hood.rotation.x=.14; fb.add(hood);
  const seat=new T3.Mesh(hubTrack(new T3.BoxGeometry(.46,.24,1.35)),mSeat); seat.position.set(0,baseY+.56,-.48); fb.add(seat);
  const bar=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.03,.03,.76,8)),mSeat); bar.rotation.z=Math.PI/2; bar.position.set(0,baseY+.78,.32); fb.add(bar);
  g.add(fb);

  const cIdx=me&&me.craft!=null?me.craft|0:0;
  const skiDir=modelOverride||(isRival
    ? (me&&me.id==='nico'?'models/ski-105/':me&&me.id==='marco'?'models/green-black/':'models/ski-116/')
    : (me&&me.model==='miami'?'models/ski-miami/':me&&me.model==='apex'?'models/ski-apex/':me&&me.model==='viper'?'models/ski-viper/':(cIdx===1||cIdx===2)?'models/ski-116/':(cIdx===3||cIdx===4)?'models/ski-105/':'models/ski-blue/'));
  if(skiDir&&window.THREE&&THREE.GLTFLoader){
    g3Load(skiDir).then(gl=>{
      if(!HUB.on||!g.parent) return;
      const o=gl.scene.clone(true);
      o.traverse(m=>{
        if(!m.isMesh) return;
        const M=m.material;
        for(const t of [M.map,M.emissiveMap]) if(t) t.encoding=T3.LinearEncoding;
        if(G.env){M.envMap=G.env; M.envMapIntensity=.55;}
        M.needsUpdate=true;
      });
      o.updateMatrixWorld(true);
      const b=new T3.Box3().setFromObject(o), sz=b.getSize(new T3.Vector3()), ctr=b.getCenter(new T3.Vector3());
      const sc=3.2/Math.max(sz.x,sz.z,1);
      o.scale.setScalar(sc);
      o.position.set(-ctr.x*sc,baseY-b.min.y*sc,-ctr.z*sc);
      fb.visible=false;
      g.add(o);
    }).catch(()=>{});
  }

  if(!inWater){
    const ring=new T3.Mesh(
      hubTrack(new T3.RingGeometry(1.55,1.72,32)),
      hubTrack(new T3.MeshBasicMaterial({color:trimC,transparent:true,opacity:.26,side:T3.DoubleSide,depthWrite:false}))
    );
    ring.rotation.x=-Math.PI/2; ring.position.y=.02;
    g.add(ring);
    if(!isRival) HUB.skiRing=ring;
    else g.userData.ring=ring;
  }
  return g;
}

// Animated vertical feather racing flag (flutters smoothly in the waterfront breeze)
function hubBuildFeatherFlag(colorHex,phase){
  const g=new T3.Group();
  const poleM=hubTrack(new T3.MeshLambertMaterial({color:'#232931'}));
  const pole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.03,.045,4.1,6)),poleM);
  pole.position.y=2.05; g.add(pole);
  const cloth=new T3.Mesh(
    hubTrack(new T3.PlaneGeometry(.82,2.65,2,6)),
    hubTrack(new T3.MeshLambertMaterial({color:colorHex||'#ff8a3d',side:T3.DoubleSide}))
  );
  cloth.position.set(.42,2.65,0);
  g.add(cloth);
  HUB.flags.push({cloth,phase:phase||0});
  return g;
}

// Dockside marina torch with glowing flickering ember flame at evening/night
function hubBuildTorch(night,evening,phase){
  const g=new T3.Group();
  const woodM=hubTrack(new T3.MeshLambertMaterial({color:'#4c3624'}));
  const cupM=hubTrack(new T3.MeshLambertMaterial({color:'#24292e'}));
  const pole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.035,.045,2.1,6)),woodM); pole.position.y=1.05; g.add(pole);
  const cup=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.11,.06,.24,7)),cupM); cup.position.y=2.16; g.add(cup);
  const flame=new T3.Mesh(
    hubTrack(new T3.ConeGeometry(.095,.28,6)),
    hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffb244:0x4b4238}))
  );
  flame.position.y=2.38; g.add(flame);
  HUB.torches.push({flame,lit:night||evening,phase:phase||0});
  return g;
}

// Composite 8-part Waterfront Bar & Cafe Shack (West Boardwalk Deck)
function hubBuildWaterfrontBar(accentHex,night,evening){
  const g=new T3.Group();
  const woodM=hubTrack(new T3.MeshLambertMaterial({color:night?'#332419':'#6b4a32'}));
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d242c'}));
  const topM=hubTrack(new T3.MeshLambertMaterial({color:night?'#453425':'#916a46'}));
  const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#2a221c':'#7f6448'}));
  const accM=hubTrack(new T3.MeshBasicMaterial({color:accentHex||'#ff8a3d'}));
  const glowM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffcf78:0xf0e8dc}));

  const base=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.8,1.05,5.0)),woodM); base.position.set(0,.525,0); g.add(base);
  const top=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.3,.12,5.4)),topM); top.position.set(.2,1.10,0); g.add(top);
  const shelf=new T3.Mesh(hubTrack(new T3.BoxGeometry(.45,1.8,4.2)),darkM); shelf.position.set(-.82,.95,0); g.add(shelf);
  for(let i=-3;i<=3;i++){
    const bt=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.055,.065,.28,6)),i%2?accM:glowM);
    bt.position.set(-.72,1.52,i*.52); g.add(bt);
  }
  for(const px of [-1.05,1.05]) for(const pz of [-2.45,2.45]){
    const post=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.08,.09,3.1,7)),woodM);
    post.position.set(px,1.55,pz); g.add(post);
  }
  const roof=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.2,.18,5.8)),roofM);
  roof.position.set(.15,3.15,0); roof.rotation.z=-.08; g.add(roof);
  const neon=new T3.Mesh(hubTrack(new T3.BoxGeometry(.12,.14,4.8)),accM);
  neon.position.set(1.62,2.95,0); g.add(neon);
  for(const sz of [-1.5,0,1.5]){
    const stLeg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.06,.72,6)),darkM); stLeg.position.set(1.55,.36,sz); g.add(stLeg);
    const stTop=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.22,.22,.07,10)),topM); stTop.position.set(1.55,.74,sz); g.add(stTop);
  }
  for(const lz of [-1.6,0,1.6]){
    const lamp=new T3.Mesh(hubTrack(new T3.SphereGeometry(.12,7,6)),glowM); lamp.position.set(1.25,2.65,lz); g.add(lamp);
  }
  if(night||evening){
    const pl=new T3.PointLight(0xffb45c,night?1.35:.70,15,1.6); pl.position.set(1.6,2.5,0); g.add(pl);
  }
  return g;
}

// Bistro table: glowing drinks on waterfront bar decks, or warm brass tea lanterns in Doha
function hubBuildBistro(accentHex,night,evening,dry){
  const g=new T3.Group();
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d242c'}));
  const woodM=hubTrack(new T3.MeshLambertMaterial({color:'#846042'}));
  const base=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.28,.34,.05,10)),darkM); base.position.y=.025; g.add(base);
  const stem=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.05,.96,7)),darkM); stem.position.y=.50; g.add(stem);
  const top=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.48,.48,.06,12)),woodM); top.position.y=1.0; g.add(top);
  if(dry){
    const lan=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.07,.08,.18,8)),hubTrack(new T3.MeshBasicMaterial({color:night||evening?'#ffcf6e':'#e6c07b'})));
    lan.position.set(0,1.12,0); g.add(lan);
    const cap=new T3.Mesh(hubTrack(new T3.ConeGeometry(.09,.07,8)),darkM); cap.position.set(0,1.24,0); g.add(cap);
  }else{
    const glM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?(accentHex||'#35d6e8'):'#d9eef4'}));
    const d1=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.035,.16,7)),glM); d1.position.set(-.14,1.11,.08); g.add(d1);
    const d2=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.035,.14,7)),hubTrack(new T3.MeshBasicMaterial({color:'#ff7eb2'}))); d2.position.set(.15,1.10,-.10); g.add(d2);
  }
  return g;
}

// Composite 6-part Dockside Speaker Stack & Live Mic Stand (East Jetty)
function hubBuildSoundStage(accentHex,night,evening){
  const g=new T3.Group();
  const cabM=hubTrack(new T3.MeshLambertMaterial({color:'#161b22'}));
  const trimM=hubTrack(new T3.MeshLambertMaterial({color:'#8b98a6'}));
  const coneM=hubTrack(new T3.MeshLambertMaterial({color:'#2c3540'}));
  const eqM=hubTrack(new T3.MeshBasicMaterial({color:accentHex||'#35d6e8'}));

  const sub=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.15,.95,.85)),cabM); sub.position.set(0,.48,0); g.add(sub);
  const top=new T3.Mesh(hubTrack(new T3.BoxGeometry(.95,.75,.72)),cabM); top.position.set(0,1.32,0); g.add(top);
  const w1=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.28,.28,.06,12)),coneM); w1.rotation.z=Math.PI/2; w1.position.set(-.58,.48,0); g.add(w1);
  const w2=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.22,.22,.06,12)),coneM); w2.rotation.z=Math.PI/2; w2.position.set(-.48,1.32,0); g.add(w2);
  const eq=new T3.Mesh(hubTrack(new T3.BoxGeometry(.08,.12,.64)),eqM); eq.position.set(-.48,1.62,0); g.add(eq);
  const mBase=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.20,.22,.04,10)),trimM); mBase.position.set(-1.05,.02,.72); g.add(mBase);
  const mPole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.022,.025,1.42,6)),trimM); mPole.position.set(-1.05,.73,.72); g.add(mPole);
  const micHead=new T3.Mesh(hubTrack(new T3.SphereGeometry(.055,8,6)),trimM); micHead.position.set(-1.12,1.45,.72); g.add(micHead);
  if(night||evening){
    const pl=new T3.PointLight(0x52e0ff,night?.85:.42,10,1.6); pl.position.set(-.9,2.1,.4); g.add(pl);
  }
  return g;
}

// Tiered Aluminum Spectator Bleachers (East Jetty)
function hubBuildBleachers(){
  const g=new T3.Group();
  const alM=hubTrack(new T3.MeshLambertMaterial({color:'#b8c3cc'}));
  const frM=hubTrack(new T3.MeshLambertMaterial({color:'#2c3540'}));
  for(let r=0;r<3;r++){
    const plank=new T3.Mesh(hubTrack(new T3.BoxGeometry(.36,.07,3.1)),alM);
    plank.position.set(r*.42,.38+r*.36,0); g.add(plank);
    const leg=new T3.Mesh(hubTrack(new T3.BoxGeometry(.10,.38+r*.36,.09)),frM);
    leg.position.set(r*.42,(.38+r*.36)/2,-1.3); g.add(leg);
    const leg2=leg.clone(); leg2.position.z=1.3; g.add(leg2);
  }
  return g;
}

// Composite 5-part Town Travel Arch / Marina Shuttle Gate (East Paddock Apron)
function hubBuildTravelGate(accentHex,destLabel,night,evening){
  const g=new T3.Group();
  const postM=hubTrack(new T3.MeshLambertMaterial({color:'#c0cbd4'}));
  const accM=hubTrack(new T3.MeshBasicMaterial({color:accentHex||'#35d6e8'}));
  for(const gz of [-1.55,1.55]){
    const p=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.10,.12,3.4,8)),postM); p.position.set(0,1.7,gz); g.add(p);
  }
  const sign=new T3.Mesh(
    hubTrack(new T3.BoxGeometry(.22,.85,3.5)),
    hubTrack(new T3.MeshLambertMaterial({map:hubBannerTex('TOWN TRAVEL',accentHex,destLabel||'WALK TO ANOTHER SPOT')}))
  );
  sign.position.set(0,3.15,0); g.add(sign);
  const strip=new T3.Mesh(hubTrack(new T3.BoxGeometry(.26,.09,3.55)),accM); strip.position.set(0,2.68,0); g.add(strip);
  return g;
}

// Composite multi-frond curved palm tree
function hubBuildPalm(trunkM,leafM,seed,scale){
  const g=new T3.Group(), sc=scale||1;
  const lean=(hubHash('pl'+seed)-.5)*.32;
  const segs=5, segH=1.18*sc;
  let cx=0, cy=0;
  for(let i=0;i<segs;i++){
    const r0=(.24-i*.028)*sc, r1=(.21-i*.026)*sc;
    const seg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(r1,r0,segH*1.06,6)),trunkM);
    const ang=lean*(i+1)*.38;
    seg.position.set(cx+Math.sin(ang)*segH*.5,cy+Math.cos(ang)*segH*.5,0);
    seg.rotation.z=-ang;
    g.add(seg);
    cx+=Math.sin(ang)*segH; cy+=Math.cos(ang)*segH;
  }
  const crown=new T3.Group();
  crown.position.set(cx,cy,0);
  const frondGeo=hubTrack(new T3.BoxGeometry(.42*sc,.05*sc,2.45*sc));
  for(let f=0;f<7;f++){
    const fg=new T3.Group();
    fg.rotation.y=(f/7)*TAU+hubHash('pf'+seed+f)*.35;
    const inner=new T3.Mesh(frondGeo,leafM);
    inner.position.set(0,.12*sc,1.15*sc);
    inner.rotation.x=.32+(f%2)*.14;
    const tip=new T3.Mesh(hubTrack(new T3.ConeGeometry(.24*sc,1.15*sc,4)),leafM);
    tip.position.set(0,-.26*sc,2.65*sc);
    tip.rotation.x=Math.PI*.66;
    fg.add(inner,tip);
    crown.add(fg);
  }
  g.add(crown);
  HUB.palms.push({crown,phase:seed*1.7});
  return g;
}

// Composite bobbing moored boat (style: 'cruiser' | 'yacht' | 'longtail')
function hubBuildBoat(style,accentHex,night,evening){
  const g=new T3.Group();
  const whiteM=hubTrack(new T3.MeshLambertMaterial({color:night?'#8f9ba6':'#eef2f4'}));
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d2934'}));
  const accM=hubTrack(new T3.MeshLambertMaterial({color:accentHex||'#2b74b8'}));
  const glassM=hubTrack(new T3.MeshLambertMaterial({color:night||evening?'#2d425a':'#223c54'}));
  const glowM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd584:0xdce8ee}));

  if(style==='longtail'){
    const woodM=hubTrack(new T3.MeshLambertMaterial({color:'#6e492c'}));
    const hull=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.55,.55,7.2)),woodM); hull.position.y=.18; g.add(hull);
    const prow=new T3.Mesh(hubTrack(new T3.ConeGeometry(.78,2.4,4)),woodM);
    prow.rotation.set(Math.PI*.36,Math.PI/4,0); prow.position.set(0,.88,4.35); g.add(prow);
    const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.60,.14,6.4)),accM); stripe.position.y=.38; g.add(stripe);
    const shade=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.65,.08,3.2)),accM); shade.position.set(0,1.45,-.4); g.add(shade);
    for(const sx of [-.72,.72]) for(const sz of [-1.8,1.0]){
      const post=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.03,.03,1.2,5)),woodM); post.position.set(sx,.85,sz); g.add(post);
    }
    const ribbon=new T3.Mesh(hubTrack(new T3.BoxGeometry(.16,.9,.16)),hubTrack(new T3.MeshLambertMaterial({color:'#f24968'})));
    ribbon.position.set(0,1.52,4.9); g.add(ribbon);
  }else if(style==='yacht'){
    const hull=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.8,1.35,12.5)),whiteM); hull.position.y=.52; g.add(hull);
    const bow=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.9,3.6,4)),whiteM);
    bow.rotation.set(Math.PI/2,Math.PI/4,0); bow.position.set(0,.58,8.0); g.add(bow);
    const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.9,.24,11.6)),darkM); stripe.position.y=.98; g.add(stripe);
    const deck1=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.1,1.15,6.8)),whiteM); deck1.position.set(0,1.72,-.6); g.add(deck1);
    const win1=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.18,.42,5.4)),glassM); win1.position.set(0,1.76,-.2); g.add(win1);
    const deck2=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.3,.92,3.8)),whiteM); deck2.position.set(0,2.72,-1.1); g.add(deck2);
    const arch=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.5,.16,.5)),whiteM); arch.position.set(0,3.55,-1.5); g.add(arch);
    const mast=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.04,.07,1.4,6)),whiteM); mast.position.set(0,4.25,-1.5); g.add(mast);
    const nav=new T3.Mesh(hubTrack(new T3.SphereGeometry(.12,6,6)),glowM); nav.position.set(0,4.96,-1.5); g.add(nav);
  }else{
    const hull=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.3,.85,6.6)),whiteM); hull.position.y=.28; g.add(hull);
    const bow=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.15,2.2,4)),whiteM);
    bow.rotation.set(Math.PI/2,Math.PI/4,0); bow.position.set(0,.32,4.35); g.add(bow);
    const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.36,.18,6.0)),accM); stripe.position.y=.52; g.add(stripe);
    const con=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.05,1.1,1.4)),whiteM); con.position.set(0,1.12,.1); g.add(con);
    const screen=new T3.Mesh(hubTrack(new T3.BoxGeometry(.98,.48,.12)),glassM); screen.position.set(0,1.52,.78); screen.rotation.x=-.35; g.add(screen);
    const top=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.75,.1,2.2)),accM); top.position.set(0,2.28,-.05); g.add(top);
    const ob=new T3.Mesh(hubTrack(new T3.BoxGeometry(.42,.82,.48)),darkM); ob.position.set(0,.62,-3.48); g.add(ob);
    const nav=new T3.Mesh(hubTrack(new T3.SphereGeometry(.09,6,6)),glowM); nav.position.set(0,2.42,.85); g.add(nav);
  }

  const rip=new T3.Mesh(
    hubTrack(new T3.RingGeometry(style==='yacht'?4.2:2.2,style==='yacht'?4.55:2.45,28)),
    hubTrack(new T3.MeshBasicMaterial({color:0xd8f4ff,transparent:true,opacity:.22,side:T3.DoubleSide,depthWrite:false}))
  );
  rip.rotation.x=-Math.PI/2; rip.position.y=-.05; g.add(rip);
  return {group:g,ripple:rip};
}

// Animated distant practice jet ski carving around the bay turn buoys with a live wake!
function hubBuildBaySki(accentHex){
  const g=new T3.Group();
  const hullM=hubTrack(new T3.MeshLambertMaterial({color:'#182028'}));
  const accM=hubTrack(new T3.MeshLambertMaterial({color:accentHex||'#35d6e8'}));
  const suitM=hubTrack(new T3.MeshLambertMaterial({color:'#ff5544'}));
  const hull=new T3.Mesh(hubTrack(new T3.BoxGeometry(.95,.36,2.6)),hullM); hull.position.y=.18; g.add(hull);
  const nose=new T3.Mesh(hubTrack(new T3.ConeGeometry(.48,.95,4)),accM); nose.rotation.set(Math.PI/2,Math.PI/4,0); nose.position.set(0,.20,1.65); g.add(nose);
  const rider=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.16,.14,.75,7)),suitM); rider.position.set(0,.78,-.15); rider.rotation.x=.22; g.add(rider);
  const helm=new T3.Mesh(hubTrack(new T3.SphereGeometry(.14,8,6)),accM); helm.position.set(0,1.22,-.04); g.add(helm);
  const wake=new T3.Mesh(
    hubTrack(new T3.ConeGeometry(1.15,6.5,5,1,true)),
    hubTrack(new T3.MeshBasicMaterial({color:0xdff7ff,transparent:true,opacity:.32,side:T3.DoubleSide,depthWrite:false}))
  );
  wake.rotation.x=-Math.PI/2; wake.position.set(0,.04,-4.4); g.add(wake);
  return {group:g,wake};
}

// Composite paddock team hauler semi-trailer
function hubBuildHauler(accentHex,night){
  const g=new T3.Group();
  const bodyM=hubTrack(new T3.MeshLambertMaterial({color:night?'#9aa4ae':'#eaeef2'}));
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d2329'}));
  const accM=hubTrack(new T3.MeshLambertMaterial({color:accentHex||'#d94832'}));
  const chromeM=hubTrack(new T3.MeshLambertMaterial({color:'#c8d2da'}));

  const trailer=new T3.Mesh(hubTrack(new T3.BoxGeometry(11.4,3.3,2.55)),bodyM); trailer.position.set(-1.2,2.25,0); g.add(trailer);
  const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(11.48,.68,2.60)),accM); stripe.position.set(-1.2,2.15,0); g.add(stripe);
  const cab=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.6,2.7,2.4)),accM); cab.position.set(5.9,1.95,0); g.add(cab);
  const hood=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.5,1.55,2.1)),accM); hood.position.set(7.7,1.38,0); g.add(hood);
  const grille=new T3.Mesh(hubTrack(new T3.BoxGeometry(.12,1.25,1.6)),chromeM); grille.position.set(8.46,1.35,0); g.add(grille);
  const wGeo=hubTrack(new T3.CylinderGeometry(.52,.52,.36,12));
  for(const wx of [-5.2,-4.0,5.2,7.6]) for(const wz of [-1.22,1.22]){
    const w=new T3.Mesh(wGeo,darkM); w.rotation.x=Math.PI/2; w.position.set(wx,.52,wz); g.add(w);
  }
  return g;
}

// Helper: register a walkable hotspot with a glowing ground ring + invisible raycast proxy
function hubAddSpot(scene,spec){
  const ring=new T3.Mesh(
    hubTrack(new T3.RingGeometry(spec.r0||.85,spec.r1||1.02,24)),
    hubTrack(new T3.MeshBasicMaterial({color:spec.color||'#ff8a3d',transparent:true,opacity:.24,side:T3.DoubleSide,depthWrite:false}))
  );
  ring.rotation.x=-Math.PI/2; ring.position.set(spec.x,.022,spec.z);
  scene.add(ring);
  const proxy=new T3.Mesh(
    hubTrack(new T3.CylinderGeometry(spec.r1||1.1,spec.r1||1.1,1.9,8)),
    hubTrack(new T3.MeshBasicMaterial({visible:false}))
  );
  proxy.position.set(spec.x,.95,spec.z);
  proxy.userData.pick={kind:spec.kind,id:spec.id,x:spec.x,z:spec.z,rad:spec.rad||2.5};
  scene.add(proxy);
  HUB.pickTargets.push(proxy);
  const rec=Object.assign({},spec,{ring,proxy});
  HUB.spots.push(rec);
  return rec;
}

// Venue-specific 3D skyline, architecture, moored boats, moored jet skis, bay racer, buoys & seabirds
function hubBuildVenueLandmarks(scene,pal,night,evening,morning,townCode,accentHex){
  const shoreY=-1.05;
  const litM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd788:0xbcd6e8}));
  const cyanLitM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0x66e8ff:0x9ad4e4}));

  const sandM=hubTrack(new T3.MeshLambertMaterial({color:night?0x1b222c:hubColor(pal.sand)}));
  const shore=new T3.Mesh(hubTrack(new T3.BoxGeometry(190,2.4,34)),sandM);
  shore.position.set(0,shoreY,-39); scene.add(shore);

  if(townCode==='mia'){
    const bay=new T3.Group(); bay.position.set(-11.5,0,-25.5); bay.rotation.y=.18;
    const wallM=hubTrack(new T3.MeshLambertMaterial({color:night?'#384049':'#8b96a0'}));
    const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#232b34':'#4f5d6b'}));
    const trimM=hubTrack(new T3.MeshLambertMaterial({color:'#35d6e8'}));
    const shell=new T3.Mesh(hubTrack(new T3.BoxGeometry(9.2,4.8,6.2)),wallM); shell.position.y=2.4; bay.add(shell);
    const roof=new T3.Mesh(hubTrack(new T3.BoxGeometry(9.8,.42,6.8)),roofM); roof.position.y=4.9; roof.rotation.x=.06; bay.add(roof);
    const door=new T3.Mesh(hubTrack(new T3.BoxGeometry(4.4,3.4,.18)),hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffb85c:0x2b3640})));
    door.position.set(0,1.72,3.12); bay.add(door);
    const fascia=new T3.Mesh(hubTrack(new T3.BoxGeometry(9.3,.32,.22)),trimM); fascia.position.set(0,4.42,3.12); bay.add(fascia);
    scene.add(bay);

    const mCols=['#e2ecf2','#f4d4d8','#cde9eb','#dce4ee'];
    for(let i=0;i<11;i++){
      const bx=-48+i*9.6+(hubHash('mb'+i)-.5)*3, bh=14+hubHash('mh'+i)*28, bw=4.2+hubHash('mw'+i)*3.6;
      const bm=hubTrack(new T3.MeshLambertMaterial({color:night?'#1d293a':mCols[i%mCols.length]}));
      const b=new T3.Mesh(hubTrack(new T3.BoxGeometry(bw,bh,5.5)),bm);
      b.position.set(bx,bh/2-1,-68-hubHash('mz'+i)*14); scene.add(b);
      if(night||evening){
        const strip=new T3.Mesh(hubTrack(new T3.BoxGeometry(bw*.7,bh*.78,.2)),i%3===0?cyanLitM:litM);
        strip.position.set(bx,bh/2-1,-65.2-hubHash('mz'+i)*14); scene.add(strip);
      }
    }
  }else if(townCode==='doh'){
    for(let i=0;i<12;i++){
      const bx=-52+i*9.4, bh=18+hubHash('dh'+i)*36, bz=-70-hubHash('dz'+i)*16;
      const gm=hubTrack(new T3.MeshLambertMaterial({color:night?'#1b2b42':'#c8d8e6'}));
      const geo=i%3===0?new T3.CylinderGeometry(1.5,2.8,bh,10):new T3.BoxGeometry(4.2,bh,4.2);
      const t=new T3.Mesh(hubTrack(geo),gm); t.position.set(bx,bh/2-1,bz); scene.add(t);
      if(night||evening){
        const crown=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.2,1.2,3.2)),i%2===0?cyanLitM:litM);
        crown.position.set(bx,bh-1.2,bz); scene.add(crown);
      }
    }
    const stM=hubTrack(new T3.MeshLambertMaterial({color:night?'#5f6874':'#e6e2d8'}));
    const rail=new T3.Mesh(hubTrack(new T3.BoxGeometry(30,.95,.42)),stM); rail.position.set(0,.48,-21.6); scene.add(rail);
  }else if(townCode==='hav'){
    const mesaM=hubTrack(new T3.MeshLambertMaterial({color:night?'#2f2428':evening?'#a4563c':'#c47752'}));
    const farM=hubTrack(new T3.MeshLambertMaterial({color:night?'#201a24':'#a66246'}));
    for(let i=0;i<7;i++){
      const mx=-65+i*22, mh=10+hubHash('hm'+i)*16, mr=11+hubHash('hr'+i)*8;
      const mesa=new T3.Mesh(hubTrack(new T3.CylinderGeometry(mr*.62,mr,mh,7)),i%2?mesaM:farM);
      mesa.position.set(mx,mh/2-1.5,-68-hubHash('hz'+i)*18); scene.add(mesa);
    }
    const br=new T3.Group(); br.position.set(-28,-1.1,-44); br.rotation.y=.35;
    const brM=hubTrack(new T3.MeshLambertMaterial({color:night?'#4a423e':'#c4b59f'}));
    const span=new T3.Mesh(hubTrack(new T3.BoxGeometry(44,1.6,4.2)),brM); span.position.y=7.2; br.add(span);
    for(let a=-16;a<=16;a+=8){
      const pier=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.7,7.2,4.4)),brM); pier.position.set(a,3.6,0); br.add(pier);
    }
    scene.add(br);
    const h=hubBuildHauler(accentHex,night); h.position.set(-3.5,0,-24.2); scene.add(h);
  }else if(townCode==='dab'){
    const h=hubBuildHauler(accentHex,night); h.position.set(-3.5,0,-24.2); scene.add(h);
    const condoM=hubTrack(new T3.MeshLambertMaterial({color:night?'#24303e':'#e6dfd3'}));
    for(let i=0;i<7;i++){
      const bx=-46+i*15, bh=12+hubHash('db'+i)*16;
      const c=new T3.Mesh(hubTrack(new T3.BoxGeometry(8.2,bh,5.6)),condoM);
      c.position.set(bx,bh/2-1,-62-hubHash('dz'+i)*10); scene.add(c);
    }
  }else if(townCode==='olb'){
    const granM=hubTrack(new T3.MeshLambertMaterial({color:night?'#2c2e34':'#9a938a'}));
    const villaM=hubTrack(new T3.MeshLambertMaterial({color:night?'#3d3838':'#ecdcc4'}));
    const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#3b221e':'#b65238'}));
    for(let i=0;i<6;i++){
      const rx=-55+i*22, ry=8+hubHash('or'+i)*12;
      const hill=new T3.Mesh(hubTrack(new T3.ConeGeometry(16,ry,6)),granM);
      hill.position.set(rx,ry/2-1.2,-64-hubHash('oz'+i)*12); scene.add(hill);
    }
    for(let i=0;i<8;i++){
      const vx=-34+i*9.5, vw=4.6+hubHash('vw'+i)*2.4, vh=4.2+hubHash('vh'+i)*3.2, vz=-40-hubHash('vz'+i)*8;
      const v=new T3.Mesh(hubTrack(new T3.BoxGeometry(vw,vh,4.4)),villaM); v.position.set(vx,vh/2,vz); scene.add(v);
      const rf=new T3.Mesh(hubTrack(new T3.ConeGeometry(vw*.76,1.6,4)),roofM); rf.rotation.y=Math.PI/4; rf.position.set(vx,vh+.8,vz); scene.add(rf);
    }
  }else if(townCode==='gyr'){
    const facCols=['#e8cfa3','#e5b79c','#d8d2c4','#dfbe88'];
    const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#32201d':'#9e4632'}));
    const spireM=hubTrack(new T3.MeshLambertMaterial({color:night?'#1f332d':'#4b7a6b'}));
    for(let i=0;i<9;i++){
      const gx=-36+i*9, gh=5.8+hubHash('gh'+i)*2.6, gz=-38;
      const b=new T3.Mesh(hubTrack(new T3.BoxGeometry(7.8,gh,5.6)),hubTrack(new T3.MeshLambertMaterial({color:night?'#33353a':facCols[i%facCols.length]})));
      b.position.set(gx,gh/2,gz); scene.add(b);
      const rf=new T3.Mesh(hubTrack(new T3.ConeGeometry(5.6,2.4,4)),roofM); rf.rotation.y=Math.PI/4; rf.position.set(gx,gh+1.2,gz); scene.add(rf);
    }
    for(const sx of [-11,-6.5]){
      const tw=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.8,14,2.8)),hubTrack(new T3.MeshLambertMaterial({color:night?'#3b3c40':'#ebe0c8'})));
      tw.position.set(sx,7,-46); scene.add(tw);
      const sp=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.7,5.4,6)),spireM); sp.position.set(sx,16.7,-46); scene.add(sp);
    }
  }else if(townCode==='tob'){
    const ridgeM=hubTrack(new T3.MeshLambertMaterial({color:night?'#13221d':'#2f5b43'}));
    const ridgeFarM=hubTrack(new T3.MeshLambertMaterial({color:night?'#101b22':'#284c47'}));
    for(let i=0;i<9;i++){
      const tx=-75+i*19, th=18+hubHash('tb'+i)*24;
      const m=new T3.Mesh(hubTrack(new T3.ConeGeometry(22,th,6)),i%2?ridgeM:ridgeFarM);
      m.position.set(tx,th/2-1.5,-74-hubHash('tz'+i)*14); scene.add(m);
    }
    const pav=new T3.Group(); pav.position.set(12,0,-26); pav.rotation.y=-.25;
    const wdM=hubTrack(new T3.MeshLambertMaterial({color:night?'#281f1a':'#5a3b28'}));
    const thM=hubTrack(new T3.MeshLambertMaterial({color:night?'#1e1b18':'#3d332a'}));
    const base=new T3.Mesh(hubTrack(new T3.BoxGeometry(5.4,2.4,4.2)),wdM); base.position.y=1.2; pav.add(base);
    const roofL=new T3.Mesh(hubTrack(new T3.ConeGeometry(3.8,3.6,4)),thM); roofL.position.set(-1.6,4.0,0); roofL.rotation.set(0,Math.PI/4,.32); pav.add(roofL);
    const roofR=new T3.Mesh(hubTrack(new T3.ConeGeometry(3.8,3.6,4)),thM); roofR.position.set(1.6,4.0,0); roofR.rotation.set(0,Math.PI/4,-.32); pav.add(roofR);
    scene.add(pav);
  }else if(townCode==='pat'||townCode==='cay'){
    const hillM=hubTrack(new T3.MeshLambertMaterial({color:night?'#12241c':townCode==='cay'?'#428f52':'#2d6e42'}));
    const count=townCode==='cay'?3:6;
    for(let i=0;i<count;i++){
      const hx=-52+i*(townCode==='cay'?48:21), hh=townCode==='cay'?5.5:12+hubHash('ph'+i)*12;
      const h=new T3.Mesh(hubTrack(new T3.ConeGeometry(townCode==='cay'?24:18,hh,7)),hillM);
      h.position.set(hx,hh/2-1.5,-64-hubHash('pz'+i)*12); scene.add(h);
    }
  }

  // Coastal trees framing the shoreline behind the apron
  const palmTowns=['mia','doh','pat','cay','dab','olb','tob'];
  const usePalms=palmTowns.includes(townCode);
  const trunkM=hubTrack(new T3.MeshLambertMaterial({color:night?'#1e1915':'#634934'}));
  const leafM=hubTrack(new T3.MeshLambertMaterial({color:night?'#10261b':hubColor(pal.tree)}));
  for(let i=0;i<9;i++){
    const px=-32+i*8.0+(hubHash('tx'+i)-.5)*2.2, pz=-25.0-hubHash('tz'+i)*7.5;
    if(usePalms){
      const palm=hubBuildPalm(trunkM,leafM,i+1,.88+hubHash('ps'+i)*.32);
      palm.position.set(px,-.2,pz);
      scene.add(palm);
    }else if(townCode==='hav'){
      const sg=new T3.Group(); sg.position.set(px,-.2,pz);
      const col=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.22,.28,3.6,7)),leafM); col.position.y=1.8; sg.add(col);
      const arm=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.14,.16,1.2,6)),leafM); arm.position.set(.42,2.2,0); arm.rotation.z=-.5; sg.add(arm);
      scene.add(sg);
    }else{
      const tr=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.18,.26,2.2,6)),trunkM); tr.position.set(px,1.0,pz); scene.add(tr);
      const cr=new T3.Mesh(hubTrack(new T3.DodecahedronGeometry(2.1,0)),leafM); cr.position.set(px,3.2,pz); cr.scale.set(1.1,1.35,1.1); scene.add(cr);
    }
  }

  // Two floating finger slips + bobbing moored jet skis right beside the south pier!
  const fpMat=hubTrack(new T3.MeshLambertMaterial({color:night?'#3d454d':'#8b96a0'}));
  const cleatM=hubTrack(new T3.MeshLambertMaterial({color:'#232930'}));
  const slipConfigs=[
    {fx:-8.4,fz:9.4,sx:-10.2,sz:9.8,rot:.12,model:'models/ski-105/',col:{hull:'#1b4f8c',trim:'#35d6e8',slash:'#ffffff'}},
    {fx:8.4,fz:7.4,sx:10.3,sz:7.8,rot:-.16,model:'models/green-black/',col:{hull:'#1f5c3e',trim:'#ffd048',slash:'#e6f4ec'}}
  ];
  slipConfigs.forEach((sc,i)=>{
    const finger=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.1,.28,4.2)),fpMat);
    finger.position.set(sc.fx,-.84,sc.fz); scene.add(finger);
    const cl=new T3.Mesh(hubTrack(new T3.BoxGeometry(.24,.10,.12)),cleatM);
    cl.position.set(sc.fx,-.66,sc.fz+1.5); scene.add(cl);
    const ms=hubBuildSki(sc.col,true,true,sc.model);
    ms.position.set(sc.sx,-1.08,sc.sz); ms.rotation.y=sc.rot; scene.add(ms);
    HUB.mooredSkis.push({group:ms,baseY:-1.08,baseRot:sc.rot,phase:i*2.1+.8});
  });

  // Moored boats bobbing cleanly outside the expanded side decks
  const boatConfigs=townCode==='olb'
    ? [{style:'yacht',x:24,z:2.5,rot:-2.35},{style:'cruiser',x:-20.5,z:6.5,rot:.25}]
    : townCode==='pat'
      ? [{style:'longtail',x:-19.5,z:4.5,rot:.18},{style:'longtail',x:19.5,z:6.8,rot:-.35}]
      : [{style:'cruiser',x:-20.0,z:5.2,rot:.22},{style:'cruiser',x:20.5,z:1.5,rot:-2.8}];
  boatConfigs.forEach((bc,idx)=>{
    const built=hubBuildBoat(bc.style,idx===0?accentHex:'#2a79b5',night,evening);
    built.group.position.set(bc.x,-1.05,bc.z);
    built.group.rotation.y=bc.rot;
    scene.add(built.group);
    HUB.boats.push({group:built.group,ripple:built.ripple,baseY:-1.05,baseRot:bc.rot,phase:idx*2.4});
  });

  // Live practice jet ski carving figure-8 loops out around the bay turn buoys!
  const baySki=hubBuildBaySki(accentHex);
  baySki.group.position.set(0,-1.05,28);
  scene.add(baySki.group);
  HUB.baySki=baySki;

  // Floating race-course turn buoys out in the bay
  const buoyGeo=hubTrack(new T3.ConeGeometry(.42,1.1,8));
  const collarGeo=hubTrack(new T3.TorusGeometry(.42,.12,6,12));
  const buoyRed=hubTrack(new T3.MeshLambertMaterial({color:'#ff4b2b'}));
  const buoyYel=hubTrack(new T3.MeshLambertMaterial({color:'#ffd028'}));
  const buoySpots=[[-18,22],[0,29],[19,24],[-8,36],[14,38]];
  buoySpots.forEach(([bx,bz],idx)=>{
    const bg=new T3.Group(); bg.position.set(bx,-1.02,bz);
    const cone=new T3.Mesh(buoyGeo,idx%2?buoyYel:buoyRed); cone.position.y=.52; bg.add(cone);
    const col=new T3.Mesh(collarGeo,idx%2?buoyYel:buoyRed); col.rotation.x=Math.PI/2; col.position.y=.08; bg.add(col);
    scene.add(bg);
    HUB.buoys.push({group:bg,phase:idx*1.3});
  });

  if(!night){
    const birdM=hubTrack(new T3.MeshBasicMaterial({color:evening?0x2b1d28:0xf2f6f8,side:T3.DoubleSide}));
    const wGeo=hubTrack(new T3.PlaneGeometry(.75,.22));
    for(let i=0;i<4;i++){
      const bg=new T3.Group();
      const wL=new T3.Mesh(wGeo,birdM); wL.position.x=-.36; wL.rotation.x=Math.PI/2;
      const wR=new T3.Mesh(wGeo,birdM); wR.position.x=.36; wR.rotation.x=Math.PI/2;
      bg.add(wL,wR);
      scene.add(bg);
      HUB.birds.push({group:bg,wL,wR,rad:24+i*8,y:12+i*3.0,spd:.16+i*.032,phase:i*1.7});
    }
  }
}

// Build complete 4-zone walkable paddock & marina environment
function hubBuildEnvironment(scene,pal,night,evening,morning,townCode){
  const accentHex=(HUB.opts&&HUB.opts.accent)||'#ff8a3d';

  // Sky gradient dome
  const skyGeo=hubTrack(new T3.SphereGeometry(148,24,14));
  const pos=skyGeo.attributes.position, cols=[];
  const cZen=night?new T3.Color('#060d1c'):evening?new T3.Color('#23244c'):morning?new T3.Color('#3b6fa8'):hubColor(pal.zen);
  const cHor=night?new T3.Color('#132238'):evening?new T3.Color('#e88754'):morning?new T3.Color('#f4c49c'):hubColor(pal.hor);
  const tmp=new T3.Color();
  for(let i=0;i<pos.count;i++){
    const u=clamp((pos.getY(i)+10)/130,0,1);
    tmp.copy(cHor).lerp(cZen,Math.pow(u,.65));
    cols.push(tmp.r,tmp.g,tmp.b);
  }
  skyGeo.setAttribute('color',new T3.Float32BufferAttribute(cols,3));
  scene.add(new T3.Mesh(skyGeo,hubTrack(new T3.MeshBasicMaterial({vertexColors:true,side:T3.BackSide,fog:false}))));

  const sd=pal.sun||[.4,.5,-.7];
  const sunDir=new T3.Vector3(sd[0],night?.45:evening?.16:morning?.26:Math.max(.35,sd[1]),sd[2]).normalize();
  const orb=new T3.Mesh(
    hubTrack(new T3.SphereGeometry(night?3.4:5.2,14,12)),
    hubTrack(new T3.MeshBasicMaterial({color:night?0xdfeaff:evening?0xffb268:morning?0xffe0a8:0xfff9e2,fog:false}))
  );
  orb.position.copy(sunDir).multiplyScalar(128);
  scene.add(orb);

  if(night){
    const sp=[], n=210;
    for(let i=0;i<n;i++){
      const th=hubHash('sa'+i)*TAU, ph=.18+hubHash('sb'+i)*1.2;
      sp.push(Math.cos(th)*Math.cos(ph)*134,Math.sin(ph)*134,Math.sin(th)*Math.cos(ph)*134);
    }
    const sg=hubTrack(new T3.BufferGeometry());
    sg.setAttribute('position',new T3.Float32BufferAttribute(sp,3));
    scene.add(new T3.Points(sg,hubTrack(new T3.PointsMaterial({color:0xfff2dc,size:1.2,sizeAttenuation:true,fog:false}))));
  }

  // 3-point outdoor lighting (sculpted warm sun key + balanced HemisphereLight fill + crisp sky rim)
  const hemiSky=night?0x46669c:evening?0xffc294:morning?0xffe4c6:0xeaf4ff;
  const hemiGnd=night?0x152030:hubColor(pal.shal).lerp(new T3.Color('#ffffff'),.22);
  scene.add(new T3.HemisphereLight(hemiSky,hemiGnd,night?.66:evening?.76:.70));

  const sun=new T3.DirectionalLight(night?0x92b8f2:evening?0xffa05c:morning?0xffd8b2:0xfff6e2,night?.58:evening?.96:.88);
  sun.position.copy(sunDir).multiplyScalar(45);
  scene.add(sun);

  const rim=new T3.DirectionalLight(night?0x4a7cc2:0xbce6ff,night?.42:.36);
  rim.position.set(-sun.position.x*.7,14,-sun.position.z*.7);
  scene.add(rim);

  // Shimmering ocean/lake water
  const wGeo=hubTrack(new T3.PlaneGeometry(260,260,36,36));
  wGeo.rotateX(-Math.PI/2);
  const wPos=wGeo.attributes.position;
  const wBase=new Float32Array(wPos.count);
  for(let i=0;i<wPos.count;i++) wBase[i]=wPos.getY(i);
  const wCol=hubColor(pal.deep).lerp(hubColor(pal.shal),townCode==='cay'?.55:.36);
  if(night) wCol.multiplyScalar(.32); else if(evening) wCol.lerp(new T3.Color('#3b2c44'),.26);
  const water=new T3.Mesh(wGeo,hubTrack(new T3.MeshPhongMaterial({color:wCol,specular:night?0x44689a:evening?0xffae6e:0xc4eef6,shininess:82,flatShading:true})));
  water.position.y=-1.15;
  scene.add(water);
  HUB.water=water; HUB.waterPos=wPos; HUB.waterBase=wBase;

  // ZONE A: Main Marina Pier Deck (walkable)
  const stonePier=['doh','olb','gyr'].includes(townCode);
  const deckMat=hubTrack(new T3.MeshLambertMaterial({map:hubDeckTex(stonePier,4,7)}));
  const deck=new T3.Mesh(hubTrack(new T3.BoxGeometry(14.0,.42,21.6)),deckMat);
  deck.position.set(0,-.21,1.0);
  scene.add(deck); HUB.walkMeshes.push(deck);

  // ZONE C: West Waterfront Bar & Lounge Deck
  const westMat=hubTrack(new T3.MeshLambertMaterial({map:hubDeckTex(stonePier,2.5,5)}));
  const westDeck=new T3.Mesh(hubTrack(new T3.BoxGeometry(8.2,.42,16.4)),westMat);
  westDeck.position.set(-10.8,-.21,-1.6);
  scene.add(westDeck); HUB.walkMeshes.push(westDeck);

  // ZONE D: East Sound Stage & Lookout Jetty
  const eastMat=hubTrack(new T3.MeshLambertMaterial({map:hubDeckTex(stonePier,2.2,4)}));
  const eastDeck=new T3.Mesh(hubTrack(new T3.BoxGeometry(7.2,.42,13.0)),eastMat);
  eastDeck.position.set(10.2,-.21,-3.2);
  scene.add(eastDeck); HUB.walkMeshes.push(eastDeck);

  // ZONE B: Walkable Concrete Paddock Apron with painted PIT 01 / PADDOCK / TOWN GATE markings
  const apronMat=hubTrack(new T3.MeshLambertMaterial({map:hubApronTex(night,accentHex)}));
  const apron=new T3.Mesh(hubTrack(new T3.BoxGeometry(30.4,.44,12.2)),apronMat);
  apron.position.set(0,-.22,-15.5);
  scene.add(apron); HUB.walkMeshes.push(apron);

  // Painted yellow paddock safety stripe separating apron & pier
  const stripeM=hubTrack(new T3.MeshBasicMaterial({color:night?'#9a7f2d':'#e5be3b'}));
  const lineA=new T3.Mesh(hubTrack(new T3.BoxGeometry(28,.02,.18)),stripeM);
  lineA.position.set(0,.012,-9.8); scene.add(lineA);

  // Perimeter curbs only along open water edges
  const timberMat=hubTrack(new T3.MeshLambertMaterial({color:stonePier?'#6c7072':'#3b2b1e'}));
  const curb=(w,d,cx,cz)=>{const m=new T3.Mesh(hubTrack(new T3.BoxGeometry(w,.16,d)),timberMat); m.position.set(cx,.08,cz); scene.add(m);};
  curb(.28,5.2,-6.86,9.2);
  curb(.28,8.4,6.86,7.5);
  curb(4.6,.28,-4.5,11.66);
  curb(4.6,.28,4.5,11.66);
  curb(.28,16.4,-14.76,-1.6);
  curb(8.2,.28,-10.8,6.46);
  curb(.28,13.0,13.66,-3.2);
  curb(7.2,.28,10.2,3.16);

  // South Launch Ramp / Practice Slip sloping into the bay
  const ramp=new T3.Mesh(hubTrack(new T3.BoxGeometry(4.4,.18,3.2)),hubTrack(new T3.MeshLambertMaterial({color:'#4a5259'})));
  ramp.position.set(0,-.48,12.9); ramp.rotation.x=.34; scene.add(ramp);
  hubAddSpot(scene,{kind:'launch',id:'launch',name:'Launch Slip · Practice Ride',x:0,z:10.3,r0:1.05,r1:1.25,rad:2.6,color:'#35d6e8',zone:'pier'});

  // Pilings & perimeter dock lanterns
  const pileGeo=hubTrack(new T3.CylinderGeometry(.20,.23,2.5,8));
  const capGeo=hubTrack(new T3.CylinderGeometry(.22,.22,.08,8));
  const lampMat=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffcb78:0xdce4e8}));
  const capMat=hubTrack(new T3.MeshLambertMaterial({color:'#231a14'}));
  const postMat=hubTrack(new T3.MeshLambertMaterial({color:'#262d34'}));
  const pileCoords=[
    [-14.9,-8.0],[-14.9,-2.0],[-14.9,4.0],[-14.9,6.6],[-10.8,6.6],[-7.0,11.4],
    [7.0,11.4],[7.0,6.6],[13.8,3.2],[13.8,-2.5],[13.8,-8.2]
  ];
  pileCoords.forEach(([px,pz],idx)=>{
    const p=new T3.Mesh(pileGeo,timberMat); p.position.set(px,-.25,pz); scene.add(p);
    const cap=new T3.Mesh(capGeo,capMat); cap.position.set(px,1.02,pz); scene.add(cap);
    if(idx%2===0){
      const bulb=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.11,.11,.18,8)),lampMat);
      bulb.position.set(px,.88,pz); scene.add(bulb);
    }
  });

  // Tall string-light poles & catenary warm festoon bulbs spanning the main pier (high arch clears Standings Board)
  const bulbGeo=hubTrack(new T3.SphereGeometry(.075,6,5));
  const wireMat=hubTrack(new T3.MeshBasicMaterial({color:0x1b2026}));
  const bulbMat=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd37a:0xe8ecee}));
  for(const sz of [-3.5,3.6]){
    for(const sx of [-6.8,6.8]){
      const pole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.055,.07,5.2,6)),postMat);
      pole.position.set(sx,2.6,sz); scene.add(pole);
    }
    const pts=[];
    for(let s=0;s<=10;s++){
      const u=s/10, bx=-6.8+u*13.6, by=5.15-Math.sin(u*Math.PI)*.58;
      pts.push(new T3.Vector3(bx,by,sz));
      if(s>0&&s<10){const b=new T3.Mesh(bulbGeo,bulbMat); b.position.set(bx,by-.09,sz); scene.add(b);}
    }
    const curve=new T3.CatmullRomCurve3(pts);
    scene.add(new T3.Mesh(hubTrack(new T3.TubeGeometry(curve,16,.018,4,false)),wireMat));
  }

  if(night||evening){
    const pl1=new T3.PointLight(0xffb45c,night?1.45:.85,22,1.6); pl1.position.set(-4.5,3.3,-2.5); scene.add(pl1);
    const pl2=new T3.PointLight(0xffb45c,night?1.45:.85,22,1.6); pl2.position.set(4.5,3.3,2.5); scene.add(pl2);
    const pl3=new T3.PointLight(0x6fd4ff,night?.75:.35,18,1.6); pl3.position.set(0,3.2,-14.5); scene.add(pl3);
  }

  // Paddock entrance gantry arch + animated fluttering race feather flags
  const gantry=new T3.Group(); gantry.position.set(0,0,-9.3);
  const gPoleM=hubTrack(new T3.MeshLambertMaterial({color:'#c5cfd6'}));
  for(const gx of [-4.6,4.6]){
    const leg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.11,.13,4.2,8)),gPoleM); leg.position.set(gx,2.1,0); gantry.add(leg);
  }
  const board=new T3.Mesh(
    hubTrack(new T3.BoxGeometry(9.6,1.15,.22)),
    hubTrack(new T3.MeshLambertMaterial({map:hubBannerTex(HUB_TOWN_TITLE[townCode]||'PRO TOUR PADDOCK',accentHex,HUB.opts&&HUB.opts.placeName)}))
  );
  board.position.set(0,3.85,0); gantry.add(board);
  scene.add(gantry);

  // 4 fluttering race feather flags across the waterfront
  const flagCoords=[[-6.6,-9.4,accentHex,0],[6.6,-9.4,'#35d6e8',1.6],[-13.4,-9.4,'#ffd048',3.1],[12.8,-9.4,accentHex,4.5]];
  flagCoords.forEach(([fx,fz,fc,ph])=>{
    const fl=hubBuildFeatherFlag(fc,ph); fl.position.set(fx,0,fz); scene.add(fl);
  });

  // Two paddock canopy tents flanking the gantry
  const tentColors=[hubColor(accentHex,'#ff8a3d'),new T3.Color('#1f6fd1')];
  const poleMat=hubTrack(new T3.MeshLambertMaterial({color:'#c8d2d8'}));
  [-4.1,3.9].forEach((tx,i)=>{
    const tz=-7.0, tg=new T3.Group(); tg.position.set(tx,0,tz);
    const roof=new T3.Mesh(hubTrack(new T3.ConeGeometry(2.7,.95,4)),hubTrack(new T3.MeshLambertMaterial({color:tentColors[i]})));
    roof.rotation.y=Math.PI/4; roof.position.y=3.15; tg.add(roof);
    const valance=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.8,.28,3.8)),hubTrack(new T3.MeshLambertMaterial({color:tentColors[i]})));
    valance.position.y=2.56; tg.add(valance);
    for(const lx of [-1.82,1.82]) for(const lz of [-1.82,1.82]){
      const leg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.045,2.6,6)),poleMat);
      leg.position.set(lx,1.3,lz); tg.add(leg);
    }
    scene.add(tg);
  });

  // ZONE A/B PROP: Interactive rolling red tool chest (Wrench Bench)
  const redM=hubTrack(new T3.MeshLambertMaterial({color:'#c9362b'}));
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d232a'}));
  const chest=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.1,.95,.55)),redM); chest.position.set(-4.6,.48,-7.8); scene.add(chest);
  hubAddSpot(scene,{kind:'bench',id:'bench',name:'Wrench Bench · Tune & Repair',x:-4.6,z:-7.4,r0:.85,r1:1.02,rad:2.5,color:accentHex,zone:'pier'});
  for(let k=0;k<3;k++){
    const jug=new T3.Mesh(hubTrack(new T3.BoxGeometry(.26,.42,.26)),k===1?hubTrack(new T3.MeshLambertMaterial({color:'#e8b828'})):redM);
    jug.position.set(-3.4+k*.34,.21,-7.9); scene.add(jug);
  }
  const tireGeo=hubTrack(new T3.TorusGeometry(.32,.12,8,14));
  for(let k=0;k<2;k++){const tr=new T3.Mesh(tireGeo,darkM); tr.rotation.x=Math.PI/2; tr.position.set(5.4,.12+k*.22,-6.8); scene.add(tr);}
  const cooler=new T3.Mesh(hubTrack(new T3.BoxGeometry(.72,.44,.44)),hubTrack(new T3.MeshLambertMaterial({color:'#237cc2'})));
  cooler.position.set(3.2,.22,-7.6); scene.add(cooler);
  const lid=new T3.Mesh(hubTrack(new T3.BoxGeometry(.76,.08,.48)),hubTrack(new T3.MeshLambertMaterial({color:'#eef2f5'})));
  lid.position.set(3.2,.46,-7.6); scene.add(lid);

  // ZONE B: Standings & Race Schedule Display Board (back center of apron)
  const brdG=new T3.Group(); brdG.position.set(0,0,-19.2);
  for(const bx of [-1.85,1.85]){
    const leg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.07,.08,2.6,6)),gPoleM); leg.position.set(bx,1.3,0); brdG.add(leg);
  }
  const brdFace=new T3.Mesh(
    hubTrack(new T3.BoxGeometry(3.8,1.9,.16)),
    hubTrack(new T3.MeshLambertMaterial({map:hubBoardTex(HUB.opts&&HUB.opts.board,accentHex)}))
  );
  brdFace.position.set(0,1.75,0); brdG.add(brdFace);
  scene.add(brdG);
  hubAddSpot(scene,{kind:'board',id:'board',name:'Tour Standings & Schedule',x:0,z:-18.0,r0:.95,r1:1.15,rad:2.7,color:'#35d6e8',zone:'apron'});

  // ZONE B: Rival Display Ski on paddock apron (-9.5, -14.8) — now with real GLTF model!
  const rvSkiInfo=(HUB.opts&&HUB.opts.rivalSki)||{id:'camille',name:"Camille's Factory Ski",hull:'#b82238',trim:'#ffd048',slash:'#f2f6f8'};
  const rvSki=hubBuildSki(rvSkiInfo,true,false);
  rvSki.position.set(-9.5,0,-14.8); rvSki.rotation.y=.62;
  scene.add(rvSki);
  hubAddSpot(scene,{kind:'rival_ski',id:'rival_ski',name:rvSkiInfo.name||'Rival Factory Ski',x:-9.5,z:-14.8,r0:1.55,r1:1.72,rad:3.0,color:rvSkiInfo.trim||'#ffd048',zone:'apron'});

  // ZONE B: Town Travel Gate (east apron edge)
  const travelDest=HUB.opts&&Array.isArray(HUB.opts.travel)&&HUB.opts.travel[0];
  const tGate=hubBuildTravelGate(accentHex,travelDest?('NEXT: '+travelDest.n):'AROUND TOWN',night,evening);
  tGate.position.set(13.0,0,-14.8);
  scene.add(tGate);
  if(HUB.opts&&Array.isArray(HUB.opts.travel)&&HUB.opts.travel.length){
    hubAddSpot(scene,{kind:'travel',id:'travel',name:'Walk to Another Spot in Town',x:12.0,z:-14.8,r0:1.05,r1:1.25,rad:2.8,color:accentHex,zone:'apron'});
  }

  // ZONE C: West Waterfront Bar / Doha Lounge Deck + Bistro Tables + Marina Torches
  const isDry=townCode==='doh';
  const bar=hubBuildWaterfrontBar(accentHex,night,evening);
  bar.position.set(-12.4,0,-2.5);
  scene.add(bar);
  hubAddSpot(scene,{kind:'bar',id:'bar',name:isDry?'Waterfront Lounge · Work the Room':'Waterfront Bar · Work the Room',x:-10.0,z:-2.5,r0:.95,r1:1.12,rad:2.7,color:accentHex,zone:'bar'});
  const b1=hubBuildBistro(accentHex,night,evening,isDry); b1.position.set(-8.2,0,2.8); scene.add(b1);
  const b2=hubBuildBistro(accentHex,night,evening,isDry); b2.position.set(-10.6,0,3.6); scene.add(b2);
  const umbPole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.055,2.5,6)),gPoleM); umbPole.position.set(-12.6,1.25,4.6); scene.add(umbPole);
  const umbTop=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.75,.55,8)),hubTrack(new T3.MeshLambertMaterial({color:accentHex||'#ff8a3d'})));
  umbTop.position.set(-12.6,2.45,4.6); scene.add(umbTop);
  [[-14.2,-6.8],[-14.2,1.6],[-14.2,5.8]].forEach(([tx,tz],ti)=>{
    const tc=hubBuildTorch(night,evening,ti*2.1); tc.position.set(tx,0,tz); scene.add(tc);
  });

  // ZONE D: East Sound Stage, Spectator Bleachers & Sunset Lookout Bench
  const stage=hubBuildSoundStage(accentHex,night,evening);
  stage.position.set(11.6,0,-6.2);
  scene.add(stage);
  hubAddSpot(scene,{kind:'mic',id:'mic',name:'Dockside Mic · Freestyle / Studio',x:10.1,z:-5.6,r0:.9,r1:1.08,rad:2.6,color:'#35d6e8',zone:'east'});
  const bleach=hubBuildBleachers(); bleach.position.set(11.9,0,-2.0); scene.add(bleach);
  const bWood=hubTrack(new T3.MeshLambertMaterial({color:'#6e4c30'}));
  const benchSeat=new T3.Mesh(hubTrack(new T3.BoxGeometry(.56,.10,2.2)),bWood); benchSeat.position.set(12.2,.48,1.2); scene.add(benchSeat);
  for(const bz of [.4,2.0]){
    const leg=new T3.Mesh(hubTrack(new T3.BoxGeometry(.44,.44,.12)),darkM); leg.position.set(12.2,.22,bz); scene.add(leg);
  }
  hubAddSpot(scene,{kind:'lookout',id:'lookout',name:'Waterfront Overlook · Catch Breath',x:11.2,z:1.2,r0:.85,r1:1.02,rad:2.5,color:'#ff6fa3',zone:'east'});

  // Place-specific 3D venue prop accents so Pits, Bar/Club, and Beach/Water spots feel visually distinct
  const pk=String((HUB.opts&&HUB.opts.placeKind)||'').toLowerCase();
  if(/pits|shop|paddock|garage|hauler|work|yard|techbay/.test(pk)){
    const drumM=hubTrack(new T3.MeshLambertMaterial({color:'#1f5ca8'}));
    const drumG=hubTrack(new T3.CylinderGeometry(.30,.30,.86,12));
    [[6.4,-12.2],[7.1,-12.4],[6.75,-11.7]].forEach(([dx,dz])=>{
      const d=new T3.Mesh(drumG,drumM); d.position.set(dx,.43,dz); scene.add(d);
    });
    const lampM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xfff1c4:0xdce8f0}));
    for(const lx of [-4.1,3.9]){
      const bulb=new T3.Mesh(hubTrack(new T3.BoxGeometry(.9,.09,.18)),lampM);
      bulb.position.set(lx,2.52,-7.0); scene.add(bulb);
    }
  }else if(/bar|club|lounge|eat|party|cafe|restaurant/.test(pk)){
    const neonM=hubTrack(new T3.MeshBasicMaterial({color:hubColor(accentHex,'#ff4fa3')}));
    const rail=new T3.Mesh(hubTrack(new T3.BoxGeometry(.09,.09,10.5)),neonM);
    rail.position.set(-13.45,1.02,-1.6); scene.add(rail);
    const bulbGeo=hubTrack(new T3.SphereGeometry(.07,6,6));
    const bulbM=hubTrack(new T3.MeshBasicMaterial({color:0xffd888}));
    for(let bi=0;bi<7;bi++){
      const t=bi/6, bx=-12.2+t*5.6, by=2.75-Math.sin(t*Math.PI)*.32;
      const b=new T3.Mesh(bulbGeo,bulbM); b.position.set(bx,by,1.4); scene.add(b);
    }
  }else if(/water|beach|marina|dock|pier|harbor|harbour|lake|river|boat/.test(pk)){
    const umbCols=[hubColor(accentHex,'#35d6e8'),new T3.Color('#ff7a45')];
    [[-5.5,7.4],[5.5,7.4]].forEach(([ux,uz],ui)=>{
      const p=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.04,.05,2.35,6)),gPoleM); p.position.set(ux,1.18,uz); scene.add(p);
      const c=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.45,.46,8)),hubTrack(new T3.MeshLambertMaterial({color:umbCols[ui]})));
      c.position.set(ux,2.32,uz); scene.add(c);
    });
  }

  hubBuildVenueLandmarks(scene,pal,night,evening,morning,townCode,accentHex);
}

// Start or stop the 3D walkable paddock hub
function hub3Set(on,opts){
  if(!G.on||!T3) return false;
  if(!on){hub3Dispose(); return true;}
  hub3Dispose();
  HUB.on=true; HUB.opts=opts||{}; HUB.clock=0; HUB.near=null; HUB.nearPair=null; HUB.auto=null;
  HUB.followId=null; HUB.focusId=null; HUB.coop=null; HUB.zone=''; HUB.banterT=3.2; HUB.banterPending=null; HUB.inviteT=14.0;
  HUB.planIds=new Set(Array.isArray(HUB.opts.planIds)?HUB.opts.planIds:[]);
  HUB.stick={x:0,y:0,run:false}; HUB.keys={w:0,s:0,a:0,d:0,run:0};
  HUB.camYaw=0; HUB.camPitch=.24; HUB.camDist=W<H?6.0:5.2;
  if(!HUB.v1){
    HUB.v1=new T3.Vector3(); HUB.v2=new T3.Vector3(); HUB.v3=new T3.Vector3(); HUB.v4=new T3.Vector3();
    HUB.camPos=new T3.Vector3(); HUB.camLook=new T3.Vector3();
    HUB.ray=new T3.Raycaster(); HUB.ndc=new T3.Vector2();
  }

  const town=HUB.opts.town||'mia';
  const pal=PAL3[HUB_PAL[town]||'daytona']||PAL3.daytona;
  const light=HUB.opts.light||'afternoon';
  const night=light==='night', evening=light==='evening', morning=light==='morning';

  const scene=new T3.Scene();
  const fogCol=night?0x0c1728:evening?0x7e4d46:hubColor(pal.hor);
  scene.fog=new T3.FogExp2(fogCol,night?.0095:.0048);
  const cam=new T3.PerspectiveCamera(W<H?60:48,Math.max(1,W)/Math.max(1,H),.2,220);
  HUB.scene=scene; HUB.cam=cam;

  hubBuildEnvironment(scene,pal,night,evening,morning,town);

  // Tap-to-walk glowing waypoint marker
  const autoMark=new T3.Mesh(
    hubTrack(new T3.RingGeometry(.28,.44,24)),
    hubTrack(new T3.MeshBasicMaterial({color:HUB.opts.accent||'#35d6e8',transparent:true,opacity:.75,side:T3.DoubleSide,depthWrite:false}))
  );
  autoMark.rotation.x=-Math.PI/2; autoMark.position.y=.03; autoMark.visible=false;
  scene.add(autoMark);
  HUB.autoMark=autoMark;

  // Player's jet ski on stand
  const skiG=hubBuildSki(HUB.opts.me||ME,false,false);
  skiG.position.set(4.1,0,3.4); skiG.rotation.y=-.55;
  scene.add(skiG);
  const skiProxy=new T3.Mesh(hubTrack(new T3.CylinderGeometry(1.5,1.5,1.8,8)),hubTrack(new T3.MeshBasicMaterial({visible:false})));
  skiProxy.position.set(4.1,.9,3.4);
  skiProxy.userData.pick={kind:'ski',id:'ski',x:4.1,z:3.4,rad:2.6};
  scene.add(skiProxy); HUB.pickTargets.push(skiProxy);
  HUB.ski={group:skiG,x:4.1,z:3.4};

  // Shared soft ground contact shadow disc (lives on actor.group so GLB rigs stay firmly grounded when fallback hides)
  const shGeo=hubTrack(new T3.CircleGeometry(.42,18));
  const shMat=hubTrack(new T3.MeshBasicMaterial({color:0x04070c,transparent:true,opacity:night?.34:.44,depthWrite:false}));
  const addShadow=grp=>{const s=new T3.Mesh(shGeo,shMat); s.rotation.x=-Math.PI/2; s.position.y=.014; grp.add(s);};

  // Player avatar: chosen hero model (m1 cycles race/club/casual by time of day; f1/m2/f2 use their rigged pro model)
  const plGroup=new T3.Group(); plGroup.position.set(0,0,5.6);
  const plFb=hubBuildActor('player',HUB.opts.accent,true);
  plGroup.add(plFb); addShadow(plGroup); scene.add(plGroup);
  HUB.pl={group:plGroup,fallback:plFb,x:0,z:5.6,yaw:Math.PI,speed:0,bob:0,emote:0,mixer:null,acts:null,rigWrap:null,rigRoot:null,rigData:null,moveBlend:0,lookYaw:0,lookPitch:0,mode:'idle'};
  const av=HUB.opts.me&&HUB.opts.me.avatar;
  const heroRig=av&&/^(f1|m2|f2)$/.test(av)?'hero-'+av:HUB.opts.raceDay?'hero-race':(night||evening)?'hero-club':'hero-casual';
  hubAttachRig(HUB.pl,heroRig,false);

  // Present NPCs distributed across all 4 zones — attach dedicated GLB rig when casting/gender matches
  const HUB_RIGS={
    camille:{rig:'camille',g:'w'},nico:{rig:'nico',g:'m'},vale:{rig:'vale',g:'w'},
    dalia:{rig:'dalia',g:'w'},jali:{rig:'jali',g:'w'},lux:{rig:'lux',g:'w'},
    nour:{rig:'nour',g:'w'},rory:{rig:'rory',g:'m'},yoyi:{rig:'yoyi',g:'m'},
    quinn:{rig:'quinn',g:'w'},sienna:{rig:'sienna',g:'w'},mateo:{rig:'mateo',g:'m'},
    marisa:{rig:'marisa',g:'w'},teo:{rig:'teo',g:'m'},ari:{rig:'ari',g:'m'},
    marlo:{rig:'marlo',g:'w'},boyd:{rig:'boyd',g:'m'},hap:{rig:'hap',g:'m'}
  };
  const people=Array.isArray(HUB.opts.people)?HUB.opts.people.slice(0,10):[];
  const usedRig=new Set();
  const beaconGeo=hubTrack(new T3.OctahedronGeometry(.13,0));
  HUB.npcs=[];
  people.forEach((p,i)=>{
    const sp=HUB_SPOTS[i%HUB_SPOTS.length];
    const g=new T3.Group(); g.position.set(sp.x,0,sp.z); g.rotation.y=sp.yaw;
    const fb=hubBuildActor(p.id,p.color||HUB.opts.accent,false,p);
    g.add(fb); addShadow(g); scene.add(g);
    const hasPlan=HUB.planIds.has(p.id);
    const bCol=hasPlan?'#ffd058':p.racer?'#ff5a36':p.canDate?'#ff6fa3':p.hasBeat?'#35d6e8':null;
    const ring=new T3.Mesh(
      hubTrack(new T3.RingGeometry(.52,.66,24)),
      hubTrack(new T3.MeshBasicMaterial({color:bCol||p.color||HUB.opts.accent||'#ff8a3d',transparent:true,opacity:bCol?.44:.22,side:T3.DoubleSide,depthWrite:false}))
    );
    ring.rotation.x=-Math.PI/2; ring.position.y=.02; g.add(ring);

    const beacon=new T3.Mesh(
      beaconGeo,
      hubTrack(new T3.MeshBasicMaterial({color:bCol||'#ffd058',transparent:true,opacity:.88}))
    );
    beacon.position.y=2.48;
    beacon.visible=!!bCol;
    g.add(beacon);

    const proxy=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.68,.68,1.9,8)),hubTrack(new T3.MeshBasicMaterial({visible:false})));
    proxy.position.set(0,.95,0);
    proxy.userData.pick={kind:'talk',id:p.id,rad:2.1};
    g.add(proxy); HUB.pickTargets.push(proxy);

    const roleTxt=String(p.role||'').toLowerCase();
    const prefTag=/mechanic|wrench|fabricator|hull|shop/.test(roleTxt)?'wrench'
      :/music|rapper|dj|producer|club|artist/.test(roleTxt)||p.id==='lux'?'music'
      :/rival|racer|rider|champion/.test(roleTxt)||p.racer?'racer':'social';
    const initState=sp.zone==='bar'?'bar':sp.zone==='east'?'stage':sp.zone==='apron'?'wrench':'lookout';
    const initLabel=sp.zone==='bar'?(town==='doh'?'AT THE LOUNGE':'AT THE BAR'):sp.zone==='east'?'BY THE STAGE':sp.zone==='apron'?'IN THE PITS':'BY THE SLIPS';
    const patrol=Array.isArray(sp.patrol)?sp.patrol.map(pt=>[pt[0],pt[1]]):null;
    const npc={
      id:p.id,name:p.name,role:p.role||'',color:p.color||HUB.opts.accent||'#ff8a3d',
      mark:p.mark||'',rom:!!p.rom,canDate:!!p.canDate,hasBeat:!!p.hasBeat,racer:!!p.racer,canChat:!!p.canChat,canFollow:!!p.canFollow,
      prefTag,
      greetLine:p.greet||'',flirtLine:p.flirt||'',
      banterLines:Array.isArray(p.banter)?p.banter:[],
      group:g,fallback:fb,ring,beacon,proxy,
      x:sp.x,z:sp.z,homeX:sp.x,homeZ:sp.z,zone:sp.zone||'pier',baseYaw:sp.yaw,yaw:sp.yaw,
      pairIdx:sp.pairWith!=null&&sp.pairWith<people.length?sp.pairWith:-1,
      patrol,patIdx:0,patWait:1.5+hubHash('pw'+p.id)*3.5,
      stationId:'',actState:initState,actLabel:initLabel,
      actTimer:5.5+hubHash('at'+p.id)*9.5,route:[],fxT:1.5+hubHash('fx'+p.id)*2.0,
      approaching:false,approachT:0,
      bob:i*1.3,greet:0,wasNear:false,
      sayTxt:'',sayT:0,sayCd:0,
      mixer:null,acts:null,mode:'idle'
    };
    const entry=HUB_RIGS[p.id];
    const pGen=p.gender||(p.g==='she'?'w':p.g==='he'?'m':'');
    const rigName=entry&&!usedRig.has(entry.rig)&&(!pGen||pGen===entry.g)?entry.rig:null;
    if(rigName){usedRig.add(rigName); hubAttachRig(npc,rigName,false);}
    HUB.npcs.push(npc);
  });

  HUB.camPos.set(0,3.1,10.6); HUB.camLook.set(0,1.4,4.2);
  cam.position.copy(HUB.camPos); cam.lookAt(HUB.camLook);
  return true;
}

function hub3Dispose(){
  hubAudStop();
  if(!HUB.on&&!HUB.scene) return;
  HUB.on=false; HUB.near=null; HUB.nearPair=null; HUB.drag=null; HUB.auto=null;
  HUB.followId=null; HUB.focusId=null; HUB.coop=null; HUB.zone=''; HUB.banterPending=null; HUB.radarRect=null;
  HUB.planIds=new Set();
  const disposeActor=a=>{
    if(!a) return;
    if(a.mixer){
      try{a.mixer.stopAllAction();}catch(e){}
      try{if(a.rigRoot) a.mixer.uncacheRoot(a.rigRoot);}catch(e){}
      a.mixer=null; a.acts=null;
    }
    if(a.rigWrap){
      a.rigWrap.position.set(0,0,0);
      if(a.rigWrap.parent) a.rigWrap.parent.remove(a.rigWrap);
    }
  };
  disposeActor(HUB.pl);
  for(const n of HUB.npcs) disposeActor(n);
  for(const d of HUB.disposables) try{if(d&&d.dispose) d.dispose();}catch(e){}
  for(const t of HUB.textures) try{if(t&&t.dispose) t.dispose();}catch(e){}
  HUB.disposables=[]; HUB.textures=[]; HUB.npcs=[]; HUB.spots=[];
  HUB.boats=[]; HUB.mooredSkis=[]; HUB.baySki=null; HUB.buoys=[]; HUB.birds=[]; HUB.palms=[]; HUB.flags=[]; HUB.torches=[];
  HUB.walkMeshes=[]; HUB.pickTargets=[]; HUB.floats=[];
  HUB.pl=null; HUB.ski=null; HUB.skiRing=null; HUB.autoMark=null;
  HUB.water=null; HUB.waterPos=null; HUB.waterBase=null; HUB.scene=null; HUB.cam=null;
}

function hub3Key(e,down){
  if(!HUB.on) return false;
  if(down) hubAudUnlock();
  const k=e.key;
  if(k==='ArrowUp'||k==='w'||k==='W'){HUB.keys.w=down?1:0; if(down){HUB.auto=null; if(HUB.focusId) HUB.focusId=null;} e.preventDefault(); return true;}
  if(k==='ArrowDown'||k==='s'||k==='S'){HUB.keys.s=down?1:0; if(down){HUB.auto=null; if(HUB.focusId) HUB.focusId=null;} e.preventDefault(); return true;}
  if(k==='ArrowLeft'||k==='a'||k==='A'){HUB.keys.a=down?1:0; if(down){HUB.auto=null; if(HUB.focusId) HUB.focusId=null;} e.preventDefault(); return true;}
  if(k==='ArrowRight'||k==='d'||k==='D'){HUB.keys.d=down?1:0; if(down){HUB.auto=null; if(HUB.focusId) HUB.focusId=null;} e.preventDefault(); return true;}
  if(k==='Shift'){HUB.keys.run=down?1:0; return true;}
  if(down&&(k==='e'||k==='E'||k==='Enter'||k===' ')){
    if(HUB.near&&!HUB.focusId&&!HUB.coop){e.preventDefault(); hub3Trigger(); return true;}
  }
  if(down&&(k==='q'||k==='Q')&&HUB.near&&HUB.near.kind==='talk'&&!HUB.focusId&&!HUB.coop&&HUB.opts&&HUB.opts.onQuick){
    e.preventDefault(); HUB.opts.onQuick(HUB.near.id,HUB.near.rom?'flirt':'emote'); return true;
  }
  if(down&&(k==='c'||k==='C')&&HUB.near&&HUB.near.kind==='talk'&&!HUB.focusId&&!HUB.coop&&HUB.opts&&HUB.opts.onQuick){
    e.preventDefault(); HUB.opts.onQuick(HUB.near.id,'live3d'); return true;
  }
  if(down&&k==='Escape'){
    e.preventDefault();
    if(HUB.coop){hub3StopActivity(); if(HUB.opts&&HUB.opts.onFocusEnd) HUB.opts.onFocusEnd(); return true;}
    if(HUB.focusId){HUB.focusId=null; if(HUB.opts&&HUB.opts.onFocusEnd) HUB.opts.onFocusEnd(); return true;}
    if(HUB.opts&&HUB.opts.onExit) HUB.opts.onExit();
    return true;
  }
  return false;
}

function hub3Stick(x,y,run){
  HUB.stick.x=clamp(+x||0,-1,1);
  HUB.stick.y=clamp(+y||0,-1,1);
  HUB.stick.run=!!run;
  if(Math.hypot(HUB.stick.x,HUB.stick.y)>.1){hubAudUnlock(); HUB.auto=null; HUB.focusId=null;}
}

function hub3Orbit(dx,dy){
  if(!HUB.on) return;
  hubAudUnlock();
  HUB.camYaw-=dx*.0055;
  if(dy) HUB.camPitch=clamp(HUB.camPitch+dy*.0038,.10,.56);
}

function hub3Zoom(deltaY){
  if(!HUB.on) return;
  HUB.camDist=clamp(HUB.camDist+Math.sign(deltaY)*.45,3.4,8.4);
}

// Highlight NPCs who have active AI-chat plans waiting
function hub3SetPlans(ids){
  HUB.planIds=new Set(Array.isArray(ids)?ids:[]);
  return true;
}

// Walk-With-Me companion toggle
function hub3Follow(id){
  if(!HUB.on) return false;
  if(!id){
    HUB.followId=null;
    return true;
  }
  const n=HUB.npcs.find(o=>o.id===id);
  if(!n) return false;
  HUB.followId=n.id;
  n.approaching=false; n.route=[];
  n.greet=1.4;
  return true;
}

// Cinematic over-the-shoulder focus framing for in-world 3D dialogue
function hub3Focus(id){
  if(!HUB.on) return false;
  HUB.focusId=id||null;
  if(id){
    HUB.auto=null;
    const n=HUB.npcs.find(o=>o.id===id);
    if(n){n.approaching=false; n.route=[];}
  }
  return true;
}

// Launch an animated in-world 3D Co-Op Activity (walks BOTH player & NPC to the spot and performs live animations!)
function hub3StartActivity(npcId,actType){
  if(!HUB.on||!HUB.pl) return false;
  hubAudUnlock();
  const n=HUB.npcs.find(o=>o.id===npcId);
  if(!n) return false;
  const key=HUB_COOP_SLOTS[actType]?actType:'bar';
  hubAudSfx(key);
  const slot=HUB_COOP_SLOTS[key];
  HUB.auto=null;
  HUB.focusId=null;
  n.approaching=false; n.route=[];
  HUB.coop={
    npcId:n.id,act:key,phase:'walk',t:0,arrived:false,
    plWay:hubBuildRoute(HUB.pl.x,HUB.pl.z,slot.pl[0],slot.pl[1]),
    npcWay:hubBuildRoute(n.x,n.z,slot.npc[0],slot.npc[1]),
    plDest:slot.pl,npcDest:slot.npc,state:slot.state,lookY:slot.lookY
  };
  return true;
}

function hub3StopActivity(){
  if(!HUB.coop) return false;
  const n=HUB.npcs.find(o=>o.id===HUB.coop.npcId);
  if(n) n.actTimer=6.0;
  HUB.coop=null;
  return true;
}

// Smoothly auto-walk player to any person, ski, or hotspot by kind+id (used by Fast-Walk Directory & Plan Pill)
function hub3WalkTo(kind,id,autoInteract){
  if(!HUB.on||!HUB.pl) return false;
  HUB.focusId=null;
  HUB.coop=null;
  if(kind==='talk'){
    const n=HUB.npcs.find(o=>o.id===id);
    if(!n) return false;
    HUB.auto={x:n.x,z:n.z,kind:'talk',id:n.id,stopDist:2.2,route:hubBuildRoute(HUB.pl.x,HUB.pl.z,n.x,n.z),autoOpen:autoInteract!==false};
    return true;
  }
  if(kind==='ski'&&HUB.ski){
    HUB.auto={x:HUB.ski.x,z:HUB.ski.z,kind:'ski',id:'ski',stopDist:2.5,route:hubBuildRoute(HUB.pl.x,HUB.pl.z,HUB.ski.x,HUB.ski.z),autoOpen:false};
    return true;
  }
  const sp=HUB.spots.find(s=>s.kind===kind||s.id===id);
  if(sp){
    HUB.auto={x:sp.x,z:sp.z,kind:sp.kind,id:sp.id,stopDist:Math.min(2.1,(sp.rad||2.5)-.2),route:hubBuildRoute(HUB.pl.x,HUB.pl.z,sp.x,sp.z),autoOpen:false};
    return true;
  }
  return false;
}

// Tap/Click-to-Walk & Tap-to-Interact (plus clickable Mini-Radar)
function hub3Tap(clientX,clientY){
  if(!HUB.on||!HUB.cam||!HUB.ray||!HUB.pl) return false;
  const rc=cv.getBoundingClientRect();
  if(!rc.width||!rc.height) return false;
  const lx=clientX-rc.left, ly=clientY-rc.top;

  // Check interactive top-right Mini-Radar first
  if(HUB.radarRect){
    const r=HUB.radarRect;
    if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h){
      if(HUB.opts&&HUB.opts.onRadarTap){HUB.opts.onRadarTap(); return true;}
    }
  }
  if(HUB.focusId||HUB.coop) return false;

  HUB.ndc.set((lx/rc.width)*2-1,-(ly/rc.height)*2+1);
  HUB.ray.setFromCamera(HUB.ndc,HUB.cam);

  // 1. Check NPCs & interactive hotspots first
  const hitP=HUB.ray.intersectObjects(HUB.pickTargets,false);
  if(hitP.length){
    const pk=hitP[0].object.userData.pick;
    if(pk){
      let tx=pk.x, tz=pk.z;
      if(pk.kind==='talk'){
        const n=HUB.npcs.find(o=>o.id===pk.id);
        if(n){
          tx=n.x; tz=n.z;
          if(Math.hypot(HUB.pl.x-n.x,HUB.pl.z-n.z)<3.6){
            if(HUB.opts&&HUB.opts.onQuick){HUB.opts.onQuick(n.id,'banter'); return true;}
            if(HUB.opts&&HUB.opts.onTalk){HUB.opts.onTalk(n.id); return true;}
          }
          HUB.auto={x:tx,z:tz,kind:'talk',id:n.id,stopDist:2.3,route:hubBuildRoute(HUB.pl.x,HUB.pl.z,tx,tz),autoOpen:true};
          return true;
        }
      }else if(Math.hypot(HUB.pl.x-tx,HUB.pl.z-tz)<(pk.rad||2.6)+.4){
        HUB.near={kind:pk.kind,id:pk.id};
        hub3Trigger();
        return true;
      }
      HUB.auto={x:tx,z:tz,kind:pk.kind,id:pk.id,stopDist:pk.rad||2.0,route:hubBuildRoute(HUB.pl.x,HUB.pl.z,tx,tz),autoOpen:false};
      return true;
    }
  }
  // 2. Otherwise check walkable deck/apron surfaces for smooth tap-to-walk
  const hitW=HUB.ray.intersectObjects(HUB.walkMeshes,false);
  if(hitW.length){
    const pt=hitW[0].point;
    if(hubInWalkZone(pt.x,pt.z)){
      HUB.auto={x:pt.x,z:pt.z,kind:'walk',id:'',stopDist:.45,route:hubBuildRoute(HUB.pl.x,HUB.pl.z,pt.x,pt.z),autoOpen:false};
      return true;
    }
  }
  return false;
}

// Trigger an in-world 3D character reaction (wave/nod, floating speech bubble, floating +Bond / ♥ badge)
function hub3Emote(id,kind,line,badge){
  if(!HUB.on) return false;
  hubAudSfx(kind||'wave');
  if(HUB.pl) HUB.pl.emote=1.1;
  const n=HUB.npcs.find(o=>o.id===id);
  if(!n) return false;
  n.greet=1.7;
  if(line){n.sayTxt=String(line).slice(0,115); n.sayT=5.4; n.sayCd=7.0;}
  if(badge){
    HUB.floats.push({x:n.x,y:2.35,z:n.z,text:badge,col:kind==='flirt'?'#ff6fa3':kind==='grudge'||kind==='tune'?'#35d6e8':kind==='follow'?'#ffd058':'#ffe066',t:2.6,max:2.6});
  }
  return true;
}

function hub3Trigger(actKind){
  if(!HUB.on||!HUB.near||!HUB.opts) return false;
  const t=HUB.near;
  if(t.kind==='talk'){
    if(actKind&&HUB.opts.onQuick){HUB.opts.onQuick(t.id,actKind); return true;}
    if(HUB.opts.onQuick){HUB.opts.onQuick(t.id,'banter'); return true;}
    if(HUB.opts.onTalk){HUB.opts.onTalk(t.id); return true;}
  }
  if((t.kind==='ski'||t.kind==='bench')&&HUB.opts.onSki){HUB.opts.onSki(t.kind); return true;}
  if(HUB.opts.onSpot){HUB.opts.onSpot(t.kind,t.id); return true;}
  return false;
}

function hub3Proj(x,y,z){
  const v=HUB.v1.set(x,y,z).applyMatrix4(HUB.cam.matrixWorldInverse);
  if(v.z>-.5) return null;
  v.applyMatrix4(HUB.cam.projectionMatrix);
  if(v.x<-1.1||v.x>1.1||v.y<-1.1||v.y>1.1) return null;
  return [(v.x*.5+.5)*W,(-v.y*.5+.5)*H];
}

const _hubQ=new T3.Quaternion(), _hubE=new T3.Euler();
function hubMulBone(b,rx,ry,rz){
  if(!b) return;
  _hubE.set(rx,ry,rz,'XYZ');
  _hubQ.setFromEuler(_hubE);
  b.quaternion.multiply(_hubQ);
}

function hub3AnimateRig(actor,dt,moving,running,greeting,talking,actState,spd,lookTargetYaw){
  const st=actState||'';
  const curSpd=typeof spd==='number'?spd:(running?4.8:moving?2.2:0);
  if(actor.mixer&&actor.acts){
    const a=actor.acts;
    const wantDance=!moving&&(actor.preferDance||st==='stage')&&!!a.dance;
    if(wantDance){
      if(actor.mode!=='dance'){
        if(a.walk) a.walk.setEffectiveWeight(0);
        if(a.run) a.run.setEffectiveWeight(0);
        a.dance.reset().setEffectiveWeight(1).play();
        a.dance.timeScale=.84;
        actor.mode='dance';
      }
      actor.moveBlend=0;
      actor.mixer.update(dt);
    }else{
      if(actor.mode==='dance'&&a.dance){a.dance.setEffectiveWeight(0); actor.mode='idle';}
      const targetBlend=moving?1:0;
      actor.moveBlend=(actor.moveBlend||0)+(targetBlend-(actor.moveBlend||0))*(1-Math.exp(-9.5*dt));
      if(actor.moveBlend<.008&&!moving) actor.moveBlend=0;
      if(moving){
        const want=running&&a.run?'run':'walk';
        if(actor.mode!==want){
          if(want==='run'){
            a.run.reset().setEffectiveWeight(1).play();
            if(a.walk) a.walk.crossFadeTo(a.run,.18,false);
          }else{
            a.walk.reset().setEffectiveWeight(1).play();
            if(actor.mode==='run'&&a.run) a.run.crossFadeTo(a.walk,.18,false);
          }
          actor.mode=want;
        }
        if(want==='walk'&&a.walk){
          a.walk.setEffectiveWeight(Math.max(.05,actor.moveBlend));
          a.walk.timeScale=clamp(curSpd/1.65,.72,1.55);
        }
        if(want==='run'&&a.run){
          a.run.setEffectiveWeight(Math.max(.05,actor.moveBlend));
          a.run.timeScale=clamp(curSpd/4.2,.85,1.45);
        }
        actor.mixer.update(dt);
      }else if(actor.moveBlend>.008){
        const active=actor.mode==='run'&&a.run?a.run:a.walk;
        if(active) active.setEffectiveWeight(actor.moveBlend);
        actor.mixer.update(dt*actor.moveBlend);
      }else{
        if(actor.mode!=='idle'){
          if(a.run) a.run.setEffectiveWeight(0);
          if(a.walk) a.walk.setEffectiveWeight(0);
          actor.mode='idle';
        }
      }
      // Smoothly blend into synthesized planted standing pose + live skeletal breathing, gestures & eye-contact head tracking
      if(actor.rigData&&actor.rigData.idleQuats){
        const idleW=1-(actor.moveBlend||0);
        const B=actor.rigData.bones;
        if(idleW>.005){
          for(const [b,iq] of actor.rigData.idleQuats){
            if(idleW>=.995) b.quaternion.copy(iq);
            else b.quaternion.slerp(iq,idleW);
          }
          actor.bob=(actor.bob||0)+dt*(st==='stage'?5.4:1.85);
          const ph=actor.bob;
          const breath=Math.sin(ph)*idleW;
          const sway=Math.sin(ph*.48)*idleW;
          hubMulBone(B.hips,0,sway*.028,sway*.016);
          hubMulBone(B.spine,breath*.016,-sway*.018,-sway*.012);
          hubMulBone(B.spine1,breath*.022,0,0);
          hubMulBone(B.spine2,Math.sin(ph-.4)*.020*idleW,0,0);
          if(st==='wrench'){
            const wr=Math.sin(HUB.clock*6.5+ph)*idleW;
            hubMulBone(B.spine,.20*idleW,0,0);
            hubMulBone(B.head,.14*idleW,Math.sin(HUB.clock*1.4+ph)*.10*idleW,0);
            hubMulBone(B.foreR,wr*.18,0,0);
          }else if(st==='stage'){
            const bt=HUB.clock*5.4+ph;
            hubMulBone(B.spine2,Math.sin(bt)*.055*idleW,Math.cos(bt*.5)*.05*idleW,0);
            hubMulBone(B.head,Math.sin(bt*2)*.075*idleW,Math.sin(bt*.5)*.09*idleW,0);
          }else if(greeting>0){
            const gw=Math.sin(greeting*Math.PI)*idleW;
            hubMulBone(B.spine2,.04*gw,0,0);
            hubMulBone(B.head,.08*gw,0,0);
            hubMulBone(B.foreR,-.28*gw,0,.18*Math.sin(HUB.clock*10)*gw);
          }else if(talking){
            hubMulBone(B.spine2,Math.sin(HUB.clock*2.2+ph)*.025*idleW,Math.sin(HUB.clock*1.3+ph)*.04*idleW,0);
            hubMulBone(B.head,Math.sin(HUB.clock*2.8+ph)*.06*idleW,Math.sin(HUB.clock*1.5+ph)*.07*idleW,0);
            hubMulBone(B.foreR,-.14*idleW+Math.sin(HUB.clock*3.4+ph)*.10*idleW,0,0);
          }else if(st==='bar'||st==='lookout'||st==='board'){
            hubMulBone(B.head,Math.sin(HUB.clock*.9+ph)*.035*idleW,Math.sin(HUB.clock*.6+ph)*.18*idleW,0);
          }else{
            hubMulBone(B.head,Math.sin(ph*.7)*.025*idleW,Math.sin(ph*.42)*.14*idleW,0);
          }
        }
        // Live eye-contact head/neck tracking toward nearby player
        const wantLook=typeof lookTargetYaw==='number'?clamp(angDiff(lookTargetYaw,actor.yaw),-.62,.62):0;
        actor.lookYaw=(actor.lookYaw||0)+(wantLook-(actor.lookYaw||0))*(1-Math.exp(-5.5*dt));
        if(Math.abs(actor.lookYaw)>.008){
          hubMulBone(B.neck,0,actor.lookYaw*.38,0);
          hubMulBone(B.head,0,actor.lookYaw*.62,0);
        }
      }
    }
  }
  if(actor.fallback&&actor.fallback.visible&&actor.fallback.userData.limbs){
    const L=actor.fallback.userData.limbs;
    if(moving){
      actor.bob+=dt*(running?11:7.5);
      const sw=Math.sin(actor.bob)*(running?.65:.42);
      L.legL.rotation.x=sw; L.legR.rotation.x=-sw;
      L.armL.rotation.x=-sw*.85; L.armR.rotation.x=sw*.85;
      L.armL.rotation.z*=.85; L.armR.rotation.z*=.85; L.head.rotation.y*=.85; L.head.rotation.x*=.85;
      actor.fallback.position.y=Math.abs(Math.sin(actor.bob))*.05;
    }else{
      actor.bob+=dt*2.0;
      L.legL.rotation.x*=.85; L.legR.rotation.x*=.85;
      const damp=1-Math.exp(-7*dt);
      if(greeting>0){
        L.armR.rotation.x+=(-2.45-L.armR.rotation.x)*(1-Math.exp(-10*dt));
        L.armR.rotation.z=Math.sin(HUB.clock*10)*.22-.22;
        L.armL.rotation.x*=.85; L.armL.rotation.z*=.85;
        L.head.rotation.x=Math.sin(HUB.clock*5)*.08;
        L.head.rotation.y*=.85;
        actor.fallback.position.y=0;
      }else if(st==='wrench'){
        const wr=Math.sin(HUB.clock*7.2+actor.bob);
        L.armR.rotation.x+=(-1.15+wr*.38-L.armR.rotation.x)*damp;
        L.armR.rotation.z+=(-0.18-L.armR.rotation.z)*damp;
        L.armL.rotation.x+=(-0.82-wr*.14-L.armL.rotation.x)*damp;
        L.armL.rotation.z+=(0.15-L.armL.rotation.z)*damp;
        L.head.rotation.x+=(0.24-L.head.rotation.x)*damp;
        L.head.rotation.y=Math.sin(HUB.clock*1.5+actor.bob)*.14;
        actor.fallback.position.y=-.03+Math.abs(wr)*.015;
      }else if(st==='stage'){
        const bt=HUB.clock*5.8+actor.bob;
        L.armL.rotation.x+=(-0.78+Math.sin(bt)*.30-L.armL.rotation.x)*damp;
        L.armR.rotation.x+=(-0.86+Math.cos(bt)*.32-L.armR.rotation.x)*damp;
        L.armL.rotation.z+=(0.22-L.armL.rotation.z)*damp;
        L.armR.rotation.z+=(-0.22-L.armR.rotation.z)*damp;
        L.head.rotation.x=Math.sin(bt*2)*.14;
        L.head.rotation.y=Math.sin(bt*.5)*.18;
        actor.fallback.position.y=Math.abs(Math.sin(bt))*.04;
      }else if(st==='bar'){
        const sip=Math.sin(HUB.clock*.95+actor.bob)>.35;
        const wantR=sip?-1.55:-0.48+Math.sin(HUB.clock*2.2+actor.bob)*.14;
        L.armR.rotation.x+=(wantR-L.armR.rotation.x)*damp;
        L.armR.rotation.z+=(-0.12-L.armR.rotation.z)*damp;
        L.armL.rotation.x+=(-0.28-L.armL.rotation.x)*damp;
        L.armL.rotation.z*=.85;
        L.head.rotation.x=sip?-.10:Math.sin(HUB.clock*1.8+actor.bob)*.06;
        L.head.rotation.y=Math.sin(HUB.clock*1.1+actor.bob)*.22;
        actor.fallback.position.y=0;
      }else if(st==='board'){
        L.armR.rotation.x+=(-1.20+Math.sin(HUB.clock*1.4+actor.bob)*.16-L.armR.rotation.x)*damp;
        L.armR.rotation.z*=.85; L.armL.rotation.x*=.85; L.armL.rotation.z*=.85;
        L.head.rotation.x+=(-0.12-L.head.rotation.x)*damp;
        L.head.rotation.y=Math.sin(HUB.clock*.9+actor.bob)*.28;
        actor.fallback.position.y=0;
      }else if(st==='lookout'){
        L.armL.rotation.x+=(-0.28-L.armL.rotation.x)*damp;
        L.armR.rotation.x+=(-0.28-L.armR.rotation.x)*damp;
        L.armL.rotation.z*=.85; L.armR.rotation.z*=.85;
        L.head.rotation.x=Math.sin(HUB.clock*.8+actor.bob)*.04;
        L.head.rotation.y=Math.sin(HUB.clock*.62+actor.bob)*.36;
        actor.fallback.position.y=0;
      }else if(talking){
        L.armR.rotation.x+=(-0.62+Math.sin(HUB.clock*3.6+actor.bob)*.24-L.armR.rotation.x)*damp;
        L.armL.rotation.x+=(-0.32+Math.cos(HUB.clock*2.8+actor.bob)*.14-L.armL.rotation.x)*damp;
        L.armR.rotation.z*=.85; L.armL.rotation.z*=.85;
        L.head.rotation.x=Math.sin(HUB.clock*2.4+actor.bob)*.08;
        L.head.rotation.y=Math.sin(HUB.clock*1.5+actor.bob)*.16;
        actor.fallback.position.y=0;
      }else{
        L.armL.rotation.x*=.85; L.armR.rotation.x*=.85; L.armL.rotation.z*=.85; L.armR.rotation.z*=.85;
        L.head.rotation.x*=.85;
        L.head.rotation.y=Math.sin(actor.bob*.45)*.22;
        actor.fallback.position.y=0;
      }
    }
  }
  if(actor.rigWrap){
    actor.rigWrap.position.y=0;
    actor.rigWrap.scale.set(1,1,1);
    actor.rigWrap.rotation.set(0,0,0);
  }
}

// Pick a fresh unoccupied activity station for an autonomous NPC to walk to next
function hubPickNextStation(npc){
  const taken=new Set();
  for(const o of HUB.npcs) if(o!==npc&&o.stationId) taken.add(o.stationId);
  const free=HUB_ACT_STATIONS.filter(s=>s.id!==npc.stationId&&!taken.has(s.id));
  const pool=free.length?free:HUB_ACT_STATIONS;
  const pref=pool.filter(s=>s.tags&&s.tags.includes(npc.prefTag));
  const list=(pref.length&&Math.random()<.65)?pref:pool;
  return list[Math.floor(Math.random()*list.length)]||HUB_ACT_STATIONS[0];
}

function hub3Frame(dt){
  if(!HUB.on||!HUB.scene||!HUB.cam||!HUB.pl) return;
  HUB.clock+=dt;
  const pl=HUB.pl;

  const asp=Math.max(1,W)/Math.max(1,H), fov=W<H?60:48;
  if(Math.abs(HUB.cam.aspect-asp)>.01||Math.abs(HUB.cam.fov-fov)>.1){
    HUB.cam.aspect=asp; HUB.cam.fov=fov; HUB.cam.updateProjectionMatrix();
  }

  let ix=(HUB.keys.d-HUB.keys.a)+HUB.stick.x;
  let iz=(HUB.keys.s-HUB.keys.w)+HUB.stick.y;
  const mag=Math.hypot(ix,iz);
  if(mag>1){ix/=mag; iz/=mag;}
  let moving=mag>.08&&!HUB.focusId&&!HUB.coop;
  let running=moving&&(HUB.keys.run||HUB.stick.run||mag>.86);
  let wx=0, wz=0;
  let plActState='';

  // Co-Op Activity Sequencer: smoothly walks both player & NPC into place, then animates both!
  if(HUB.coop){
    const cp=HUB.coop;
    cp.t+=dt;
    const cn=HUB.npcs.find(o=>o.id===cp.npcId);
    if(!cn){
      HUB.coop=null;
    }else if(cp.phase==='walk'){
      let plDone=false;
      if(cp.plWay.length){
        const wp=cp.plWay[0], pdx=wp[0]-pl.x, pdz=wp[1]-pl.z, pd=Math.hypot(pdx,pdz);
        if(pd<.45) cp.plWay.shift();
        else{moving=true; running=pd>3.6; wx=pdx/pd; wz=pdz/pd;}
      }
      if(!cp.plWay.length) plDone=true;
      let nDone=false;
      if(cp.npcWay.length){
        const wp=cp.npcWay[0], ndx=wp[0]-cn.x, ndz=wp[1]-cn.z, nd=Math.hypot(ndx,ndz);
        if(nd<.45) cp.npcWay.shift();
      }
      if(!cp.npcWay.length) nDone=true;
      if((plDone&&nDone)||cp.t>4.2){
        pl.x=cp.plDest[0]; pl.z=cp.plDest[1]; pl.yaw=cp.plDest[2];
        cn.x=cp.npcDest[0]; cn.z=cp.npcDest[1]; cn.yaw=cp.npcDest[2];
        cn.group.position.set(cn.x,0,cn.z); cn.group.rotation.y=cn.yaw;
        cp.phase='play'; cp.t=0; moving=false;
        if(!cp.arrived){
          cp.arrived=true;
          if(HUB.opts&&HUB.opts.onActivityReady) try{HUB.opts.onActivityReady(cn.id,cp.act);}catch(e){}
        }
      }
    }else{
      plActState=cp.state;
      const wantYaw=cp.act==='bar'?Math.atan2(cn.x-pl.x,cn.z-pl.z):cp.plDest[2];
      pl.yaw+=angDiff(wantYaw,pl.yaw)*(1-Math.exp(-8*dt));
    }
  }else if(moving){
    const cs=Math.cos(HUB.camYaw), sn=Math.sin(HUB.camYaw);
    wx=ix*cs+iz*sn; wz=-ix*sn+iz*cs;
  }else if(HUB.auto&&!HUB.focusId){
    let tx=HUB.auto.x, tz=HUB.auto.z;
    if(HUB.auto.kind==='talk'){
      const tgt=HUB.npcs.find(o=>o.id===HUB.auto.id);
      if(tgt){tx=tgt.x; tz=tgt.z; if(HUB.auto.route&&HUB.auto.route.length) HUB.auto.route[HUB.auto.route.length-1]=[tx,tz];}
    }
    const wp=(HUB.auto.route&&HUB.auto.route.length>1)?HUB.auto.route[0]:[tx,tz];
    const dx=wp[0]-pl.x, dz=wp[1]-pl.z, d=Math.hypot(dx,dz);
    const isFinal=!(HUB.auto.route&&HUB.auto.route.length>1);
    if(d<=(isFinal?HUB.auto.stopDist:.85)){
      if(!isFinal){
        HUB.auto.route.shift();
      }else{
        const arrived=HUB.auto;
        HUB.auto=null;
        if(arrived.kind==='talk'){
          pl.yaw=Math.atan2(tx-pl.x,tz-pl.z);
          if(arrived.autoOpen&&HUB.opts&&HUB.opts.onQuick){
            HUB.opts.onQuick(arrived.id,'banter');
          }
        }
      }
    }else{
      moving=true; running=d>4.2||!isFinal;
      wx=dx/d; wz=dz/d;
    }
  }

  if(HUB.autoMark){
    if(HUB.auto){
      let mx=HUB.auto.x, mz=HUB.auto.z;
      if(HUB.auto.kind==='talk'){const tgt=HUB.npcs.find(o=>o.id===HUB.auto.id); if(tgt){mx=tgt.x; mz=tgt.z;}}
      HUB.autoMark.visible=true;
      HUB.autoMark.position.set(mx,.03,mz);
      HUB.autoMark.scale.setScalar(.92+Math.sin(HUB.clock*6)*.12);
    }else{
      HUB.autoMark.visible=false;
    }
  }

  if(moving){
    const spd=running?5.9:3.45;
    const [nx,nz]=hubMoveClamped(pl.x,pl.z,pl.x+wx*spd*dt,pl.z+wz*spd*dt,HUB.coop?HUB.coop.npcId:null);
    pl.x=nx; pl.z=nz;
    const wantYaw=Math.atan2(wx,wz);
    pl.yaw+=angDiff(wantYaw,pl.yaw)*(1-Math.exp(-12*dt));
    pl.speed=spd;
  }else{
    pl.speed*=.8;
    // Face the focused character during in-world 3D dialogue
    if(HUB.focusId){
      const fn=HUB.npcs.find(o=>o.id===HUB.focusId);
      if(fn){
        const fy=Math.atan2(fn.x-pl.x,fn.z-pl.z);
        pl.yaw+=angDiff(fy,pl.yaw)*(1-Math.exp(-10*dt));
      }
    }
  }
  if(pl.emote>0) pl.emote=Math.max(0,pl.emote-dt);
  pl.group.position.set(pl.x,0,pl.z);
  pl.group.rotation.y=pl.yaw;
  const plLook=HUB.focusId?(()=>{const fn=HUB.npcs.find(o=>o.id===HUB.focusId); return fn?Math.atan2(fn.x-pl.x,fn.z-pl.z):null;})():null;
  hub3AnimateRig(pl,dt,moving,running,pl.emote,false,plActState,pl.speed,plLook);

  // Detect live zone transitions (Main Pier, Paddock Apron, West Bar Deck, East Sound Stage)
  const curZ=hubZoneOf(pl.x,pl.z);
  hubAudUpdate(dt,curZ,moving,running);
  if(curZ!==HUB.zone){
    HUB.zone=curZ;
    if(HUB.opts&&HUB.opts.onZone) try{HUB.opts.onZone(curZ,curZ==='bar'&&HUB.opts.town==='doh'?'West Waterfront Tea Lounge':(HUB_ZONE_NAMES[curZ]||curZ));}catch(e){}
    if(HUB.followId){
      const comp=HUB.npcs.find(o=>o.id===HUB.followId);
      if(comp&&comp.sayT<=0){
        const zLines={
          bar:HUB.opts&&HUB.opts.town==='doh'?'"Quiet breeze on the tea lounge deck. Good spot to catch up."':'"Bar deck\'s got the best vibe on the dock. Grab a round?"',
          apron:'"Pit row\'s locked in. Want to check the standings board?"',
          east:'"Good view of the buoys and stage from this jetty."',
          pier:'"Right back by the slips and your ski."'
        };
        comp.sayTxt=zLines[curZ]||'';
        comp.sayT=4.2;
      }
    }
  }

  // Proactive NPC Approach & Live Invitation Scheduler (makes cast actively engage the player!)
  if(!HUB.focusId&&!HUB.coop&&!HUB.auto&&HUB.npcs.length){
    HUB.inviteT-=dt;
    if(HUB.inviteT<=0){
      HUB.inviteT=22.0+Math.random()*10.0;
      const cands=HUB.npcs.filter(n=>{
        if(n.id===HUB.followId||n.approaching) return false;
        const dd=Math.hypot(pl.x-n.x,pl.z-n.z);
        return dd>3.8&&dd<12.5;
      });
      if(cands.length){
        // Prefer someone with an active AI plan or romance/rivalry, else random nearby
        cands.sort((a,b)=>((HUB.planIds.has(b.id)?4:0)+(b.rom?2:0)+(b.racer?1:0))-((HUB.planIds.has(a.id)?4:0)+(a.rom?2:0)+(a.racer?1:0)));
        const pickN=cands[0];
        pickN.approaching=true;
        pickN.approachT=7.5;
        pickN.route=hubBuildRoute(pickN.x,pickN.z,pl.x,pl.z);
        pickN.actLabel='COMING OVER';
      }
    }
  }

  // Overheard NPC-to-NPC social banter (works dynamically whenever ANY 2 idle NPCs are close!)
  if(!HUB.focusId&&!HUB.coop){
    if(HUB.banterPending){
      HUB.banterPending.t-=dt;
      if(HUB.banterPending.t<=0){
        const rNpc=HUB.npcs[HUB.banterPending.idx];
        if(rNpc&&rNpc.id!==HUB.followId&&rNpc.sayT<=0){
          rNpc.sayTxt=HUB.banterPending.line;
          rNpc.sayT=4.2;
          rNpc.greet=.8;
        }
        HUB.banterPending=null;
      }
    }else{
      HUB.banterT-=dt;
      if(HUB.banterT<=0){
        HUB.banterT=8.5+Math.random()*4.0;
        const pairs=[];
        for(let i=0;i<HUB.npcs.length;i++){
          const a=HUB.npcs[i];
          if(a.id===HUB.followId||a.approaching||a.route.length) continue;
          for(let j=i+1;j<HUB.npcs.length;j++){
            const b=HUB.npcs[j];
            if(b.id===HUB.followId||b.approaching||b.route.length) continue;
            if(Math.hypot(a.x-b.x,a.z-b.z)<3.6&&Math.hypot(pl.x-a.x,pl.z-a.z)<15.0){
              pairs.push([i,j]);
            }
          }
        }
        if(pairs.length){
          const [ai,bi]=pairs[Math.floor(Math.random()*pairs.length)];
          const a=HUB.npcs[ai], b=HUB.npcs[bi];
          if(a.sayT<=0&&b.sayT<=0){
            const lA=(a.banterLines&&a.banterLines[Math.floor(Math.random()*a.banterLines.length)])||'"Water\'s laying flat out past the second buoy."';
            const lB=(b.banterLines&&b.banterLines[Math.floor(Math.random()*b.banterLines.length)])||'"Give it an hour — that breeze always kicks up."';
            a.sayTxt=String(lA).slice(0,95); a.sayT=3.9; a.greet=.6;
            HUB.banterPending={idx:bi,line:String(lB).slice(0,95),t:2.5};
          }
        }
      }
    }
  }

  // Update ALL NPCs: Co-Op Partner, Walk-With-Me Companion, Proactive Approach, or Autonomous Dockside Routine
  let best=null, bestD=3.1;
  let nearPair=null;
  for(let i=0;i<HUB.npcs.length;i++){
    const n=HUB.npcs[i];
    const isFollower=n.id===HUB.followId;
    const isCoop=HUB.coop&&HUB.coop.npcId===n.id;
    const dx=pl.x-n.x, dz=pl.z-n.z, d=Math.hypot(dx,dz);
    const close=d<4.2;
    if(n.sayT>0) n.sayT=Math.max(0,n.sayT-dt);
    if(n.sayCd>0) n.sayCd=Math.max(0,n.sayCd-dt);
    if(close&&!n.wasNear&&!isFollower&&!isCoop&&!n.approaching){
      n.greet=1.35;
      if(n.greetLine&&n.sayCd<=0){
        n.sayTxt=n.greetLine.slice(0,95);
        n.sayT=4.4;
        n.sayCd=15.0;
      }
    }
    n.wasNear=close;
    if(n.greet>0) n.greet=Math.max(0,n.greet-dt);

    let npcMoving=false, npcRunning=false, npcActState=n.actState;

    if(isCoop){
      const cp=HUB.coop;
      if(cp.phase==='walk'&&cp.npcWay.length){
        const wp=cp.npcWay[0], ndx=wp[0]-n.x, ndz=wp[1]-n.z, nd=Math.hypot(ndx,ndz);
        if(nd>.35){
          npcRunning=nd>3.6;
          const cSpd=npcRunning?5.2:3.3;
          const [nx,nz]=hubMoveClamped(n.x,n.z,n.x+(ndx/nd)*cSpd*dt,n.z+(ndz/nd)*cSpd*dt,n.id);
          n.x=nx; n.z=nz; n.group.position.set(n.x,0,n.z);
          const wy=Math.atan2(ndx,ndz);
          n.yaw+=angDiff(wy,n.yaw)*(1-Math.exp(-10*dt));
          npcMoving=true;
        }
      }else{
        npcActState=cp.state;
        const targetYaw=cp.act==='bar'?Math.atan2(dx,dz):cp.npcDest[2];
        n.yaw+=angDiff(targetYaw,n.yaw)*(1-Math.exp(-8*dt));
      }
    }else if(isFollower&&HUB.focusId!==n.id){
      const goalX=pl.x-Math.sin(pl.yaw)*1.35+Math.cos(pl.yaw)*1.05;
      const goalZ=pl.z-Math.cos(pl.yaw)*1.35-Math.sin(pl.yaw)*1.05;
      const fdx=goalX-n.x, fdz=goalZ-n.z, fd=Math.hypot(fdx,fdz);
      if(fd>.85){
        npcRunning=fd>3.4||running;
        const fSpd=npcRunning?5.4:3.2;
        const [nx,nz]=hubMoveClamped(n.x,n.z,n.x+(fdx/fd)*fSpd*dt,n.z+(fdz/fd)*fSpd*dt,n.id);
        if(Math.hypot(nx-n.x,nz-n.z)>.005){
          n.x=nx; n.z=nz; n.group.position.set(n.x,0,n.z);
          const wy=Math.atan2(fdx,fdz);
          n.yaw+=angDiff(wy,n.yaw)*(1-Math.exp(-9*dt));
          npcMoving=true;
        }
      }
      npcActState='';
    }else if(n.approaching&&!HUB.focusId&&!HUB.coop){
      n.approachT-=dt;
      if(d<2.65||n.approachT<=0){
        n.approaching=false; n.route=[]; n.actTimer=10.0;
        n.actLabel=n.actState==='bar'?'AT THE BAR':'CHATTING';
        if(d<3.4){
          n.greet=1.7;
          const invAct=n.racer?'launch':n.prefTag==='wrench'?'wrench':n.prefTag==='music'?'mic':n.rom?'lookout':'bar';
          const invLines={
            bar:`"Hey — grab a drink with me on the deck?"`,
            wrench:`"Come help me check this hull setup for a minute?"`,
            mic:`"Stage is open — come drop a hook with me?"`,
            lookout:`"Take five and watch the bay with me?"`,
            launch:`"Water's clean — want to run a sprint off the slip?"`
          };
          const ln=invLines[invAct]||`"Hey — got a minute?"`;
          n.sayTxt=ln; n.sayT=5.4; n.sayCd=12.0;
          if(HUB.opts&&HUB.opts.onInvite) try{HUB.opts.onInvite(n.id,invAct,ln);}catch(e){}
        }
      }else{
        const wp=n.route.length>1?n.route[0]:[pl.x,pl.z];
        const adx=wp[0]-n.x, adz=wp[1]-n.z, ad=Math.hypot(adx,adz);
        if(ad<.75&&n.route.length>1) n.route.shift();
        else if(ad>.05){
          const aSpd=2.25;
          const [nx,nz]=hubMoveClamped(n.x,n.z,n.x+(adx/ad)*aSpd*dt,n.z+(adz/ad)*aSpd*dt,n.id);
          if(Math.hypot(nx-n.x,nz-n.z)>.005){
            n.x=nx; n.z=nz; n.group.position.set(n.x,0,n.z);
            const wy=Math.atan2(adx,adz);
            n.yaw+=angDiff(wy,n.yaw)*(1-Math.exp(-8*dt));
            npcMoving=true;
          }else{
            n.approaching=false; n.route=[];
          }
        }
      }
    }else if(!close&&HUB.focusId!==n.id){
      // Autonomous Living Routine: walk along safe multi-zone waypoints between real dockside activities!
      if(n.route&&n.route.length){
        const wp=n.route[0], pdx=wp[0]-n.x, pdz=wp[1]-n.z, pd=Math.hypot(pdx,pdz);
        if(pd<.45){
          n.route.shift();
          if(!n.route.length){
            const stObj=HUB_ACT_STATIONS.find(s=>s.id===n.stationId);
            if(stObj){n.baseYaw=stObj.yaw; n.actState=stObj.state; n.actLabel=stObj.label; n.zone=stObj.zone;}
            n.actTimer=11.0+Math.random()*11.0;
          }
        }else{
          const nSpd=1.65;
          const [nx,nz]=hubMoveClamped(n.x,n.z,n.x+(pdx/pd)*nSpd*dt,n.z+(pdz/pd)*nSpd*dt,n.id);
          if(Math.hypot(nx-n.x,nz-n.z)>.004){
            n.x=nx; n.z=nz; n.group.position.set(n.x,0,n.z);
            const wy=Math.atan2(pdx,pdz);
            n.yaw+=angDiff(wy,n.yaw)*(1-Math.exp(-7*dt));
            npcMoving=true;
          }else{
            n.route=[];
            n.actTimer=5.0;
          }
        }
      }else{
        n.actTimer-=dt;
        if(n.actTimer<=0){
          const nextSt=hubPickNextStation(n);
          n.stationId=nextSt.id;
          n.route=hubBuildRoute(n.x,n.z,nextSt.x,nextSt.z);
          n.actLabel='STROLLING';
          n.actState='wander';
        }
      }
    }

    // Dynamic nearby idle partner check (social chatting between any 2 NPCs near each other)
    let mate=null;
    if(!isFollower&&!isCoop&&!npcMoving){
      for(let j=0;j<HUB.npcs.length;j++){
        const o=HUB.npcs[j];
        if(o===n||o.id===HUB.followId||o.route.length) continue;
        if(Math.hypot(n.x-o.x,n.z-o.z)<3.4){mate=o; break;}
      }
    }
    const talkingPair=!close&&!npcMoving&&!isCoop&&!!mate;
    if(!npcMoving&&!isCoop){
      const targetYaw=(close||isFollower||HUB.focusId===n.id)
        ? Math.atan2(dx,dz)
        : mate
          ? Math.atan2(mate.x-n.x,mate.z-n.z)
          : (n.baseYaw+Math.sin(HUB.clock*.55+n.bob)*.22);
      n.yaw+=angDiff(targetYaw,n.yaw)*(1-Math.exp(-(close||isFollower?7:2.4)*dt));
    }
    n.group.rotation.y=n.yaw;
    const animState=(close||HUB.focusId===n.id)&&!isCoop?'':(talkingPair?'':npcActState);
    const npcSpd=npcRunning?4.4:npcMoving?1.75:0;
    const npcLook=(d<7.0||HUB.focusId===n.id)?Math.atan2(dx,dz):(mate?Math.atan2(mate.x-n.x,mate.z-n.z):null);
    hub3AnimateRig(n,dt,npcMoving,npcRunning,n.greet,talkingPair||HUB.focusId===n.id,animState,npcSpd,npcLook);

    // Subtle living ambient cues while NPCs wrench or jam on stage (zero heavy allocations)
    if(!npcMoving&&!HUB.focusId&&(animState==='wrench'||animState==='stage')){
      n.fxT-=dt;
      if(n.fxT<=0){
        n.fxT=2.8+Math.random()*2.5;
        if(d<14.0&&HUB.floats.length<10){
          HUB.floats.push({
            x:n.x+(Math.random()-.5)*.4,y:animState==='wrench'?1.25:2.05,z:n.z+(Math.random()-.5)*.4,
            text:animState==='wrench'?'✦':'♪',
            col:animState==='wrench'?'#ffba52':'#5ce8ff',t:1.4,max:1.4
          });
        }
      }
    }

    if(!HUB.coop&&d<bestD){
      bestD=d;
      best={
        kind:'talk',id:n.id,name:n.name,role:n.role,
        rom:n.rom,racer:n.racer,canChat:n.canChat,canFollow:n.canFollow,
        following:isFollower,
        actLabel:n.actLabel,
        hasPlan:HUB.planIds.has(n.id),
        pairWith:mate?{id:mate.id,name:mate.name}:null
      };
      if(mate&&Math.hypot(pl.x-mate.x,pl.z-mate.z)<4.8) nearPair=[n.id,mate.id];
    }
    if(n.ring){
      const nearMe=d<3.1||HUB.focusId===n.id||isCoop;
      const hasP=HUB.planIds.has(n.id);
      n.ring.material.opacity=isFollower||hasP?.68:nearMe?.58+.18*Math.sin(HUB.clock*4.5):.18;
      n.ring.scale.setScalar(nearMe||hasP?1.08+.05*Math.sin(HUB.clock*4.5):1);
    }
  }

  // Player ski hotspot
  if(!HUB.coop&&HUB.ski){
    const dSki=Math.hypot(pl.x-HUB.ski.x,pl.z-HUB.ski.z);
    if(dSki<3.1&&(!best||dSki<bestD)){
      bestD=dSki;
      const m=HUB.opts&&HUB.opts.me||ME;
      best={kind:'ski',id:'ski',name:(m.full||'Your ski')+' #'+(m.num||40)};
    }
    if(HUB.skiRing){
      const hot=best&&best.kind==='ski';
      HUB.skiRing.material.opacity=hot?.62+.18*Math.sin(HUB.clock*4.5):.24;
    }
  }

  // All 4-zone interactive hotspots
  if(!HUB.coop){
    for(const sp of HUB.spots){
      const dS=Math.hypot(pl.x-sp.x,pl.z-sp.z);
      const rad=sp.rad||2.6;
      if(dS<rad&&(!best||dS<bestD)){
        bestD=dS;
        best={kind:sp.kind,id:sp.id,name:sp.name};
      }
      if(sp.ring){
        const hot=best&&best.kind===sp.kind&&best.id===sp.id;
        sp.ring.material.opacity=hot?.62+.18*Math.sin(HUB.clock*4.5):.20;
      }
    }
  }

  const prevKey=HUB.near?HUB.near.kind+':'+HUB.near.id+':'+(HUB.near.following?1:0):'';
  const nextKey=best?best.kind+':'+best.id+':'+(best.following?1:0):'';
  if(prevKey!==nextKey){
    HUB.near=best; HUB.nearPair=nearPair;
    if(HUB.opts&&HUB.opts.onNear) try{HUB.opts.onNear(best);}catch(e){}
  }

  // Floating feedback badges (+Bond, ♥ +Spark, wrench sparks, music notes)
  for(let i=HUB.floats.length-1;i>=0;i--){
    const f=HUB.floats[i];
    f.t-=dt; f.y+=dt*.42;
    if(f.t<=0) HUB.floats.splice(i,1);
  }

  // Living waterfront animations: water waves, moored boats/skis, live bay practice ski, flags, torches, palms, birds
  const t=HUB.clock;
  if(HUB.waterPos){
    const p=HUB.waterPos, wt=t*1.4;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i);
      p.setY(i,Math.sin(x*.18+wt)*.14+Math.cos(z*.15-wt*.85)*.11);
    }
    p.needsUpdate=true;
  }
  for(const b of HUB.boats){
    const ph=t*1.3+b.phase;
    b.group.position.y=b.baseY+Math.sin(ph)*.11;
    b.group.rotation.z=Math.sin(ph*.9)*.035;
    b.group.rotation.x=Math.cos(ph*.7)*.022;
    if(b.ripple){
      const u=(t*.35+b.phase)%1;
      b.ripple.scale.setScalar(.85+u*.45);
      b.ripple.material.opacity=(1-u)*.24;
    }
  }
  for(const ms of HUB.mooredSkis){
    const ph=t*1.75+ms.phase;
    ms.group.position.y=ms.baseY+Math.sin(ph)*.09;
    ms.group.rotation.z=Math.sin(ph*.85)*.06;
    ms.group.rotation.x=Math.cos(ph*.72)*.04;
  }
  if(HUB.baySki){
    const ang=t*.42;
    const bx=Math.sin(ang)*21, bz=30+Math.sin(ang*2)*7.5;
    const vx=Math.cos(ang)*21*.42, vz=Math.cos(ang*2)*15*.42;
    const yaw=Math.atan2(vx,vz);
    HUB.baySki.group.position.set(bx,-1.04+Math.sin(t*4.5)*.06,bz);
    HUB.baySki.group.rotation.y=yaw;
    HUB.baySki.group.rotation.z=-Math.cos(ang*2)*.26;
    if(HUB.baySki.wake) HUB.baySki.wake.material.opacity=.26+Math.sin(t*7)*.06;
  }
  for(const fl of HUB.flags){
    fl.cloth.rotation.y=Math.sin(t*3.2+fl.phase)*.22;
    fl.cloth.rotation.z=Math.cos(t*2.4+fl.phase)*.04;
  }
  for(const tc of HUB.torches){
    if(tc.lit){
      const s=.88+Math.sin(t*11+tc.phase)*.16+Math.cos(t*17+tc.phase)*.08;
      tc.flame.scale.set(s,s*1.12,s);
    }
  }
  for(const bu of HUB.buoys){
    const ph=t*1.9+bu.phase;
    bu.group.position.y=-1.04+Math.sin(ph)*.14;
    bu.group.rotation.z=Math.sin(ph*.85)*.14;
    bu.group.rotation.x=Math.cos(ph*.75)*.10;
  }
  for(const pm of HUB.palms){
    pm.crown.rotation.z=Math.sin(t*.9+pm.phase)*.055;
    pm.crown.rotation.x=Math.cos(t*.7+pm.phase)*.035;
  }
  for(const bd of HUB.birds){
    const a=t*bd.spd+bd.phase;
    bd.group.position.set(Math.cos(a)*bd.rad,bd.y+Math.sin(t*1.2+bd.phase)*.8,-18+Math.sin(a)*bd.rad*.65);
    bd.group.rotation.y=-a;
    const flap=Math.sin(t*6.5+bd.phase)*.36;
    bd.wL.rotation.z=flap; bd.wR.rotation.z=-flap;
  }

  // Smooth third-person camera (or cinematic two-shot for Co-Op Activities & In-World 3D Dialogue!)
  const k=1-Math.exp(-7.2*dt);
  const coopNpc=HUB.coop?HUB.npcs.find(o=>o.id===HUB.coop.npcId):null;
  const focusNpc=!coopNpc&&HUB.focusId?HUB.npcs.find(o=>o.id===HUB.focusId):null;
  if(coopNpc&&HUB.coop.phase==='play'){
    const midX=(pl.x+coopNpc.x)*.5, midZ=(pl.z+coopNpc.z)*.5;
    const ang=HUB.coop.act==='lookout'||HUB.coop.act==='mic'?-2.35:HUB.coop.act==='bar'?0.38:-0.85;
    HUB.v2.set(midX+Math.cos(ang)*3.5,2.05,midZ+Math.sin(ang)*3.5);
    HUB.v3.set(midX,HUB.coop.lookY||1.45,midZ);
  }else if(focusNpc){
    const midX=(pl.x+focusNpc.x)*.5, midZ=(pl.z+focusNpc.z)*.5;
    const dx=focusNpc.x-pl.x, dz=focusNpc.z-pl.z, dl=Math.max(.5,Math.hypot(dx,dz));
    const rx=-dz/dl, rz=dx/dl;
    HUB.v2.set(pl.x-dx/dl*2.3+rx*1.45,1.88,pl.z-dz/dl*2.3+rz*1.45);
    HUB.v3.set(midX,1.46,midZ);
  }else{
    const dist=HUB.camDist;
    const horiz=Math.cos(HUB.camPitch)*dist;
    const height=1.55+Math.sin(HUB.camPitch)*dist*1.35;
    const cx=pl.x+Math.sin(HUB.camYaw)*horiz, cz=pl.z+Math.cos(HUB.camYaw)*horiz;
    HUB.v2.set(cx,height,cz);
    HUB.v3.set(pl.x-Math.sin(HUB.camYaw)*1.2,1.42,pl.z-Math.cos(HUB.camYaw)*1.2);
  }
  HUB.camPos.lerp(HUB.v2,k);
  HUB.camLook.lerp(HUB.v3,k);
  HUB.cam.position.copy(HUB.camPos);
  HUB.cam.lookAt(HUB.camLook);
  HUB.cam.updateMatrixWorld();
  HUB.cam.matrixWorldInverse.copy(HUB.cam.matrixWorld).invert();

  G.r.render(HUB.scene,HUB.cam);

  // ---------- 2D Overlay Canvas: Live Activity Nameplates, Speech Bubbles, Floating Badges & Interactive Mini-Radar ----------
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);

  const drawTag=(wx,wy,wz,label,col,hot,sub,mark)=>{
    const p=hub3Proj(wx,wy,wz); if(!p||p[0]<14||p[0]>W-14||p[1]<64||p[1]>H-106) return;
    ctx.font=(hot?'700 13px':'600 11px')+' Archivo,system-ui,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    const text=(mark?mark+' ':'')+label+(sub?' · '+sub:'');
    const w=Math.min(W-16,ctx.measureText(text).width+16);
    const x0=clamp(p[0]-w/2,8,W-w-8), y0=p[1]-11;
    ctx.fillStyle=hot?'rgba(10,16,22,.94)':'rgba(10,16,22,.74)';
    ctx.fillRect(x0,y0,w,22);
    ctx.fillStyle=col||'#ff8a3d';
    ctx.fillRect(x0,y0+20,w,hot?3:2);
    ctx.fillStyle=hot?'#ffffff':'#e4eeec';
    ctx.fillText(text,x0+w/2,p[1],w-8);
  };

  const drawBubble=(wx,wy,wz,txt,col,alpha)=>{
    const p=hub3Proj(wx,wy,wz); if(!p||p[0]<24||p[0]>W-24||p[1]<70||p[1]>H-130) return;
    ctx.save();
    ctx.globalAlpha=clamp(alpha,0,1);
    ctx.font='600 12px Archivo,system-ui,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    const maxW=Math.min(250,W-24);
    const words=String(txt).split(/\s+/), lines=[];
    let cur='';
    for(const wd of words){
      const test=cur?cur+' '+wd:wd;
      if(ctx.measureText(test).width>maxW-20&&cur){lines.push(cur); cur=wd; if(lines.length===3) break;}
      else cur=test;
    }
    if(cur&&lines.length<3) lines.push(cur);
    const bw=Math.min(maxW,Math.max(...lines.map(l=>ctx.measureText(l).width))+22);
    const bh=lines.length*16+14;
    const bx=clamp(p[0]-bw/2,8,W-bw-8), by=p[1]-bh-12;
    const tipX=clamp(p[0],bx+12,bx+bw-12);
    ctx.fillStyle='rgba(12,18,26,.94)';
    ctx.fillRect(bx,by,bw,bh);
    ctx.strokeStyle=col||'#ff8a3d'; ctx.lineWidth=1.5;
    ctx.strokeRect(bx,by,bw,bh);
    ctx.beginPath(); ctx.moveTo(tipX-6,by+bh); ctx.lineTo(tipX+6,by+bh); ctx.lineTo(tipX,by+bh+6); ctx.closePath();
    ctx.fillStyle='rgba(12,18,26,.94)'; ctx.fill();
    ctx.fillStyle='#f4f8fa';
    lines.forEach((l,idx)=>ctx.fillText(l,p[0],by+14+idx*16));
    ctx.restore();
  };

  const isDryTown=HUB.opts&&HUB.opts.town==='doh';
  for(const n of HUB.npcs){
    const isF=n.id===HUB.followId;
    const hasP=HUB.planIds.has(n.id);
    const hot=(HUB.near&&HUB.near.kind==='talk'&&HUB.near.id===n.id)||HUB.focusId===n.id||(HUB.coop&&HUB.coop.npcId===n.id);
    if(n.beacon){
      const bCol=hasP?'#ffd058':n.racer?'#ff5a36':n.canDate?'#ff6fa3':n.hasBeat?'#35d6e8':null;
      n.beacon.visible=!!bCol&&!HUB.focusId&&!HUB.coop;
      if(n.beacon.visible){
        n.beacon.material.color.set(bCol);
        n.beacon.position.y=2.48+Math.sin(t*2.8+n.bob)*.09;
        n.beacon.rotation.y=t*1.9+n.bob;
      }
    }
    const baseAct=isDryTown&&n.actLabel==='AT THE BAR'?'AT THE LOUNGE':n.actLabel;
    const sub=isF?'WITH YOU':hasP?'PLAN READY':n.racer?'GRUDGE READY':n.canDate?'DATE READY':hot?'INTERACT':baseAct||null;
    const tagCol=hasP?'#ffd058':n.racer?'#ff5a36':n.canDate?'#ff6fa3':isF?'#ffd058':n.color;
    drawTag(n.x,2.08,n.z,n.name.toUpperCase(),tagCol,hot||hasP||n.racer,sub,hasP?'★':n.mark);
    if(n.sayT>0&&n.sayTxt){
      drawBubble(n.x,2.24,n.z,n.sayTxt,n.color,Math.min(1,n.sayT/.6));
    }
  }
  for(const f of HUB.floats){
    const p=hub3Proj(f.x,f.y,f.z); if(!p) continue;
    ctx.save();
    ctx.globalAlpha=clamp(f.t/f.max*1.4,0,1);
    ctx.font='800 14px Archivo,system-ui,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle=f.col||'#ffd066';
    ctx.fillText(f.text,p[0],p[1]);
    ctx.restore();
  }
  if(!HUB.focusId&&!HUB.coop){
    if(HUB.ski){
      const m=HUB.opts&&HUB.opts.me||ME;
      const hot=HUB.near&&HUB.near.kind==='ski';
      drawTag(HUB.ski.x,1.95,HUB.ski.z,'#'+(m.num||40)+' SKI',HUB.opts&&HUB.opts.accent||'#35d6e8',hot,hot?'SKI MENU':null);
    }
    const spotShort={bench:'WRENCH',bar:isDryTown?'LOUNGE':'BAR',mic:'LIVE MIC',lookout:'OVERLOOK',board:'STANDINGS',rival_ski:'RIVAL SKI',launch:'LAUNCH',travel:'TOWN GATE'};
    for(const sp of HUB.spots){
      const hot=HUB.near&&HUB.near.kind===sp.kind&&HUB.near.id===sp.id;
      const d=Math.hypot(pl.x-sp.x,pl.z-sp.z);
      if(hot||d<12.0){
        drawTag(sp.x,sp.kind==='board'?2.85:sp.kind==='travel'?3.75:1.55,sp.z,spotShort[sp.kind]||sp.name.toUpperCase(),sp.color,hot,hot?'USE':null);
      }
    }
  }

  // Interactive Static Marina Mini-Radar (top-right, dynamically positioned below Marina/Back buttons on all iPhones)
  if(W>=360&&H>=480&&!HUB.focusId&&!HUB.coop){
    const navEl=document.getElementById('tour')?.shadowRoot?.getElementById('hub-nav');
    const navBot=navEl&&!navEl.hidden?navEl.getBoundingClientRect().bottom:0;
    const mw=104, mh=104, mx=W-mw-16, my=Math.max(66,navBot?Math.ceil(navBot)+10:66);
    HUB.radarRect={x:mx,y:my,w:mw,h:mh};
    const toMap=(wx,wz)=>[mx+mw*.5+(wx/16)*(mw*.44), my+mh*.5+((wz+4.5)/18)*(mh*.44)];
    ctx.save();
    ctx.fillStyle='rgba(8,12,18,.84)';
    ctx.fillRect(mx,my,mw,mh);
    ctx.strokeStyle='rgba(255,255,255,.24)'; ctx.lineWidth=1;
    ctx.strokeRect(mx,my,mw,mh);
    ctx.fillStyle='rgba(255,255,255,.12)';
    const rectMap=(x0,z0,x1,z1)=>{
      const a=toMap(x0,z0), b=toMap(x1,z1);
      ctx.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
    };
    rectMap(-6.3,-9.8,6.3,10.8);
    rectMap(-13.8,-20.0,13.8,-9.2);
    rectMap(-13.6,-9.8,-6.0,6.0);
    rectMap(6.0,-9.8,13.0,2.8);
    ctx.font='700 8px Archivo,system-ui,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='rgba(255,255,255,.38)';
    ctx.fillText('PITS',mx+mw*.5,my+16);
    ctx.fillText(isDryTown?'TEA':'BAR',mx+18,my+54);
    ctx.fillText('STAGE',mx+mw-18,my+50);
    ctx.fillText('PIER',mx+mw*.5,my+84);
    ctx.fillStyle='rgba(255,255,255,.55)';
    ctx.fillText('N',mx+mw-9,my+10);
    for(const sp of HUB.spots){
      const p=toMap(sp.x,sp.z);
      ctx.fillStyle=sp.kind==='travel'?'#35d6e8':'rgba(255,255,255,.45)';
      ctx.fillRect(p[0]-2,p[1]-2,4,4);
    }
    for(const n of HUB.npcs){
      const p=toMap(n.x,n.z);
      if(n.id===HUB.followId||HUB.planIds.has(n.id)||n.racer||n.canDate){
        ctx.strokeStyle=HUB.planIds.has(n.id)?'#ffd058':n.racer?'#ff5a36':n.canDate?'#ff6fa3':'#ffd058'; ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.arc(p[0],p[1],5.2,0,TAU); ctx.stroke();
      }
      ctx.fillStyle=HUB.planIds.has(n.id)?'#ffd058':n.racer?'#ff5a36':n.canDate||n.mark==='♥'?'#ff6fa3':n.mark==='!'?'#35d6e8':'#d4e0e8';
      ctx.beginPath(); ctx.arc(p[0],p[1],3,0,TAU); ctx.fill();
    }
    const pp=toMap(pl.x,pl.z);
    ctx.strokeStyle='#ffffff'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(pp[0],pp[1]); ctx.lineTo(pp[0]+Math.sin(pl.yaw)*7,pp[1]+Math.cos(pl.yaw)*7); ctx.stroke();
    ctx.fillStyle=HUB.opts&&HUB.opts.accent||'#ff8a3d';
    ctx.beginPath(); ctx.arc(pp[0],pp[1],3.4,0,TAU); ctx.fill();
    ctx.restore();
  }else{
    HUB.radarRect=null;
  }
}
