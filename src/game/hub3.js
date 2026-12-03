// ---------- 3D walkable paddock & marina hub (v2) ----------
// Joined into shell.js at //@hub3. Runs an isolated Three.js r128 scene on the shared WebGL renderer (G.r)
// while Plate One's story screen is transparent above it (:host(.hub)). Loads the rigged mobile character
// models (models/people/hero-club, camille, vale, extra-rapper) on demand via g3Load and connects proximity
// interactions straight back into Plate One's dialogue, Gemini live chat, and ski customizer.
//
// Self-contained single-file module:
//   - Unique 3D venue landmarks & atmosphere for all 9 tour stops + Miami (Bay 7, Doha skyline, Pattaya
//     longtail & festoon lights, Cayman sandbar & charter boat, Daytona hauler & dunes, Olbia villas & yacht,
//     Gyor riverside spires, Lake Toba caldera & saddle roof, Lake Havasu mesas & stone bridge).
//   - Living marina: bobbing composite boats with waterline ripples, floating race buoys, catenary dock
//     string lights, curved multi-frond swaying palms, gliding seabirds, sun/moon sky halo.
//   - Expressive NPCs: idle look-around, smooth turn-to-player + wave/greet emote on approach, and crisp
//     2D overhead name badges with interactive prompt hints.

const HUB_CACHE={};
const HUB={
  on:false,scene:null,cam:null,opts:null,clock:0,
  pl:null,npcs:[],ski:null,skiRing:null,
  water:null,waterPos:null,waterBase:null,
  boats:[],buoys:[],birds:[],palms:[],
  near:null,stick:{x:0,y:0,run:false},keys:{w:0,s:0,a:0,d:0,run:0},
  camYaw:0,camPitch:.22,camPos:null,camLook:null,
  drag:null,disposables:[],textures:[],
  v1:null,v2:null,v3:null
};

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
// Curated dock & paddock standing spots (meters: x in -6..6, z in -8.5..10.5)
const HUB_SPOTS=[
  [-3.2,-2.2,.6],[2.1,-3.5,-.5],[-4.4,2.6,1.1],[-1.1,-5.4,.2],
  [4.2,-1.6,-1.2],[-3.6,6.0,.9],[.8,.6,-.3],[-1.8,4.1,.5]
];

function hubColor(hex,fb){return new T3.Color(hex||fb||'#ff8a3d');}
function hubTrack(obj){if(obj) HUB.disposables.push(obj); return obj;}
function hubTex(t){if(t) HUB.textures.push(t); return t;}
function hubHash(s){let h=2166136261; s=String(s||''); for(let i=0;i<s.length;i++){h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return (h>>>0)/4294967296;}
function hubAniso(t){try{if(t&&G.r&&G.r.capabilities) t.anisotropy=Math.min(4,G.r.capabilities.getMaxAnisotropy());}catch(e){} return t;}

// Procedural weathered wooden boardwalk plank texture
function hubDeckTex(stone){
  const c=mk(256,256), x=c.getContext('2d');
  if(stone){
    // Mediterranean / Corniche / Riverfront stone paver texture
    x.fillStyle='#9ea2a4'; x.fillRect(0,0,256,256);
    for(let row=0;row<8;row++){
      const y=row*32, off=(row%2)*32;
      for(let col=-1;col<5;col++){
        const shade=Math.round((hubHash('st'+row+':'+col)-.5)*22);
        x.fillStyle=`rgb(${164+shade},${162+shade},${154+shade})`;
        x.fillRect(col*64+off+2,y+2,60,28);
      }
      x.fillStyle='rgba(40,42,46,0.28)'; x.fillRect(0,y,256,2);
    }
  }else{
    x.fillStyle='#5c4532'; x.fillRect(0,0,256,256);
    for(let row=0;row<8;row++){
      const y=row*32, shade=Math.round((hubHash('p'+row)-.5)*20);
      x.fillStyle=`rgb(${96+shade},${71+shade},${51+shade})`;
      x.fillRect(0,y+2,256,28);
      x.fillStyle='rgba(25,15,8,0.13)';
      for(let g=0;g<6;g++) x.fillRect(0,y+4+g*4,256,1);
      // Nail heads
      x.fillStyle='rgba(24,18,14,0.45)';
      const jx=Math.floor(hubHash('j'+row)*190)+30;
      x.fillRect(jx-5,y+7,3,3); x.fillRect(jx-5,y+21,3,3);
      x.fillRect(jx+4,y+7,3,3); x.fillRect(jx+4,y+21,3,3);
      x.fillStyle='#2b1d13'; x.fillRect(0,y,256,2);
      x.fillRect(jx,y,2,32);
    }
  }
  const t=new T3.CanvasTexture(c);
  t.wrapS=t.wrapT=T3.RepeatWrapping; t.repeat.set(4,7); t.encoding=T3.LinearEncoding;
  return hubTex(hubAniso(t));
}

// Procedural crisp paddock gantry banner texture (unbranded, venue-specific)
function hubBannerTex(title,accentHex){
  const c=mk(512,128), x=c.getContext('2d');
  x.fillStyle='#101820'; x.fillRect(0,0,512,128);
  x.fillStyle=accentHex||'#ff8a3d';
  x.fillRect(0,0,512,12); x.fillRect(0,116,512,12);
  // Subtle racing chevrons on left & right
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
  x.fillText('PRO TOUR PADDOCK · OPEN WATER',256,92);
  const t=new T3.CanvasTexture(c);
  t.encoding=T3.LinearEncoding;
  return hubTex(hubAniso(t));
}

// Procedural stylized human figure (used while rigged GLTF loads or for cast without a matching .glb)
function hubBuildActor(id,accentHex,isPlayer,gender){
  const g=new T3.Group(), h=hubHash(id), h2=hubHash(id+'b'), h3=hubHash(id+'c');
  const isW=!isPlayer&&gender==='w';
  const skins=['#e6ba96','#cf9870','#a46c49','#72472d','#dca984','#ba815a'];
  const skin=isPlayer?'#d8a782':skins[Math.floor(h*skins.length)];
  const palette=['#2d6ea3','#c8553d','#2a8a78','#8e5ea2','#c98a3e','#364958','#d46b4e','#27788e'];
  const shirt=isPlayer?'#1a1e24':(accentHex||palette[Math.floor(hubHash(id+'s')*palette.length)]);
  const pants=isPlayer?'#14181e':['#1f2936','#3d3830','#2a343d','#c8bfa8','#1c2026'][Math.floor(hubHash(id+'p')*5)];
  const hair=isPlayer?'#231b15':['#1a1512','#3d281a','#6e4b2a','#b8925a','#c8c4bc','#141216'][Math.floor(hubHash(id+'h')*6)];
  const shoeC=isPlayer?'#1c2026':(h2>.5?'#222830':'#d8dde0');

  const mat=col=>hubTrack(new T3.MeshLambertMaterial({color:col}));
  const M={skin:mat(skin),shirt:mat(shirt),pants:mat(pants),hair:mat(hair),shoe:mat(shoeC),
    sole:mat('#eceff2'),belt:mat('#1e1916'),trim:mat('#e6edf0'),glass:mat('#141a22')};
  const part=(geo,m,px,py,pz,rx,rz)=>{const o=new T3.Mesh(hubTrack(geo),m); o.position.set(px,py,pz); if(rx) o.rotation.x=rx; if(rz) o.rotation.z=rz; return o;};

  const shorts=!isPlayer&&h2<.46;
  const sleeveless=!isPlayer&&(isW?h3<.52:h3<.25);
  const hasCollar=!sleeveless&&h3>.52;
  const hasCap=!isPlayer&&(isW?h>.76:h>.54);
  const hasGlasses=!isPlayer&&hubHash(id+'g')>.56;

  // Legs with shorts/pants distinction and two-tone deck shoes flush at y=0
  const hipX=isW?.095:.112, legR0=isW?.068:.078, legR1=isW?.050:.060;
  const legL=new T3.Group(), legR=new T3.Group();
  legL.position.set(-hipX,.86,0); legR.position.set(hipX,.86,0);
  for(const lg of [legL,legR]){
    if(shorts){
      lg.add(part(new T3.CylinderGeometry(legR0,legR0*.92,.36,8),M.pants,0,-.18,0));
      lg.add(part(new T3.CylinderGeometry(legR0*.82,legR1*.86,.44,8),M.skin,0,-.56,0));
    }else{
      lg.add(part(new T3.CylinderGeometry(legR0,legR1,.77,8),M.pants,0,-.39,0));
    }
    lg.add(part(new T3.BoxGeometry(.115,.065,.23),M.shoe,0,-.80,.035));
    lg.add(part(new T3.BoxGeometry(.122,.028,.24),M.sole,0,-.846,.035));
  }
  g.add(legL,legR);

  // Pelvis / waistband & belt detail
  const hipW=isW?.175:.168;
  const pelvis=part(new T3.CylinderGeometry(hipW*.92,hipW,.18,10),M.pants,0,.89,0);
  pelvis.scale.set(1.12,1,.74); g.add(pelvis);
  const belt=part(new T3.CylinderGeometry(hipW*.96,hipW*.96,.045,10),M.belt,0,.97,0);
  belt.scale.set(1.13,1,.76); g.add(belt);

  // Gender-aware torso + collar/neckline detail
  const shW=isW?.178:.212, wW=isW?.136:.164;
  const torso=part(new T3.CylinderGeometry(shW,wW,.50,10),M.shirt,0,1.22,0);
  torso.scale.set(isW?1.08:1.18,1,isW?.70:.74); g.add(torso);
  if(hasCollar){
    const col=part(new T3.CylinderGeometry(.088,.10,.055,10),M.trim,0,1.46,.01);
    col.scale.set(1.05,1,.88); g.add(col);
  }else{
    g.add(part(new T3.CylinderGeometry(.075,.085,.04,8),M.skin,0,1.46,.02));
  }

  // Arms with short-sleeve / sleeveless skin forearms and distinct hands
  const armX=isW?.225:.275, armR0=isW?.046:.056, armR1=isW?.038:.046;
  const armL=new T3.Group(), armR=new T3.Group();
  armL.position.set(-armX,1.41,0); armR.position.set(armX,1.41,0);
  for(const am of [armL,armR]){
    if(sleeveless){
      am.add(part(new T3.CylinderGeometry(armR0,armR1,.50,8),M.skin,0,-.25,0));
    }else{
      am.add(part(new T3.CylinderGeometry(armR0*1.08,armR0*.98,.20,8),M.shirt,0,-.10,0));
      am.add(part(new T3.CylinderGeometry(armR0*.90,armR1,.31,8),M.skin,0,-.34,0));
    }
    am.add(part(new T3.SphereGeometry(armR1*1.05,7,6),M.skin,0,-.52,0));
  }
  g.add(armL,armR);

  // Neck + sculpted head + gender-aware hair + optional cap/sunglasses
  g.add(part(new T3.CylinderGeometry(.052,.058,.13,8),M.skin,0,1.51,0));
  const head=new T3.Group(); head.position.set(0,1.65,0);
  const skull=part(new T3.SphereGeometry(isW?.126:.134,12,10),M.skin,0,0,0);
  skull.scale.set(.94,1.06,.98); head.add(skull);

  if(isW){
    head.add(part(new T3.SphereGeometry(.134,10,8,0,TAU,0,Math.PI*.60),M.hair,0,.02,-.01));
    if(h3<.45){
      // Long draped back hair
      const back=part(new T3.CylinderGeometry(.11,.13,.30,9),M.hair,0,-.12,-.06);
      back.scale.set(1.05,1,.65); head.add(back);
    }else if(h3<.78){
      // High bun / ponytail
      head.add(part(new T3.SphereGeometry(.068,8,7),M.hair,0,.09,-.12));
    }else{
      // Chin-length bob
      const bob=part(new T3.CylinderGeometry(.125,.132,.18,9),M.hair,0,-.05,-.03);
      bob.scale.set(1.04,1,.88); head.add(bob);
    }
  }else{
    head.add(part(new T3.SphereGeometry(.140,10,8,0,TAU,0,Math.PI*.52),M.hair,0,.025,-.01));
    if(!isPlayer&&h3>.64){
      // Subtle short beard/jawline shade
      const beard=part(new T3.SphereGeometry(.124,10,6,0,TAU,Math.PI*.56,Math.PI*.36),M.hair,0,-.015,.018);
      beard.scale.set(.92,.96,.95); head.add(beard);
    }
  }

  if(hasCap){
    const capM=mat(h2>.5?'#1c232b':shirt);
    head.add(part(new T3.SphereGeometry(.144,10,7,0,TAU,0,Math.PI*.48),capM,0,.032,0));
    const bill=part(new T3.BoxGeometry(.17,.022,.14),capM,0,.042,.12,.08);
    head.add(bill);
  }
  if(hasGlasses){
    head.add(part(new T3.BoxGeometry(.056,.032,.02),M.glass,-.04,.012,.124));
    head.add(part(new T3.BoxGeometry(.056,.032,.02),M.glass,.04,.012,.124));
    head.add(part(new T3.BoxGeometry(.032,.01,.018),M.glass,0,.016,.126));
  }
  g.add(head);

  if(isW) g.scale.setScalar(.965);
  const sh=new T3.Mesh(hubTrack(new T3.CircleGeometry(.36,16)),hubTrack(new T3.MeshBasicMaterial({color:0x05080c,transparent:true,opacity:.42,depthWrite:false})));
  sh.rotation.x=-Math.PI/2; sh.position.y=.015; g.add(sh);

  g.userData.limbs={legL,legR,armL,armR,head};
  return g;
}

// Loads a rigged GLTF person from models/people/<name>/ (cached for the session)
function hubLoadPerson(name){
  if(!name||!(window.THREE&&THREE.GLTFLoader)) return Promise.reject();
  if(HUB_CACHE[name]) return HUB_CACHE[name];
  const p=g3Load('models/people/'+name+'/').then(gl=>{
    const root=gl.scene;
    root.traverse(o=>{
      if(o.isMesh||o.isSkinnedMesh){
        o.frustumCulled=false;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        for(const M of mats){
          if(!M) continue;
          for(const t of [M.map,M.emissiveMap]) if(t) t.encoding=T3.LinearEncoding;
          if(G.env){M.envMap=G.env; M.envMapIntensity=.45;}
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
      // Toe/foot bones sit inside the shoe at bMinY above the sole (sole sits at y=0 in authored space).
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
    return {wrap,root,clips:gl.animations||[]};
  }).catch(err=>{delete HUB_CACHE[name]; throw err;});
  HUB_CACHE[name]=p;
  return p;
}

// Attaches a loaded rigged GLTF person onto a hub actor record, replacing its placeholder mesh
function hubAttachRig(actor,name,preferDance){
  hubLoadPerson(name).then(res=>{
    if(!HUB.on||!actor.group||!actor.group.parent) return;
    if(res.wrap.parent) res.wrap.parent.remove(res.wrap);
    res.wrap.position.set(0,0,0);
    if(actor.fallback) actor.fallback.visible=false;
    actor.group.add(res.wrap);
    actor.rigWrap=res.wrap;
    actor.rigRoot=res.root;
    if(res.clips.length){
      const mixer=new T3.AnimationMixer(res.root);
      const find=rx=>res.clips.find(c=>rx.test(c.name||''));
      const walkC=find(/walk/i)||res.clips[0];
      const runC=find(/run/i)||walkC;
      const danceC=find(/strut|dance|beats/i)||null;
      const acts={};
      if(walkC){acts.walk=mixer.clipAction(walkC); acts.walk.play(); acts.walk.setEffectiveWeight(1); acts.walk.timeScale=0; acts.walk.time=0;}
      if(runC&&runC!==walkC){acts.run=mixer.clipAction(runC); acts.run.play(); acts.run.setEffectiveWeight(0);}
      if(danceC){acts.dance=mixer.clipAction(danceC); acts.dance.play(); acts.dance.setEffectiveWeight(0);}
      if(preferDance&&acts.dance){
        if(acts.walk) acts.walk.setEffectiveWeight(0);
        acts.dance.setEffectiveWeight(1); acts.dance.timeScale=.85;
      }
      mixer.update(0.016);
      actor.mixer=mixer; actor.acts=acts; actor.preferDance=!!(preferDance&&acts.dance); actor.mode=actor.preferDance?'dance':'idle';
    }
  }).catch(()=>{});
}

// Build the player's jet ski on an aluminum paddock stand
function hubBuildSki(me){
  const g=new T3.Group();
  const matAl=hubTrack(new T3.MeshLambertMaterial({color:'#a9b6bf'}));
  const matRub=hubTrack(new T3.MeshLambertMaterial({color:'#1d2228'}));
  const box=(w,h,d,m,x,y,z)=>{const o=new T3.Mesh(hubTrack(new T3.BoxGeometry(w,h,d)),m); o.position.set(x,y,z); g.add(o); return o;};
  // Rolling paddock stand with caster wheels
  box(1.05,.08,2.2,matAl,0,.46,0);
  for(const sx of [-.48,.48]) for(const sz of [-.92,.92]){
    box(.07,.40,.07,matAl,sx,.26,sz);
    const wh=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.065,.065,.045,10)),matRub);
    wh.rotation.z=Math.PI/2; wh.position.set(sx,.065,sz); g.add(wh);
  }
  for(const sx of [-.46,.46]) box(.12,.06,2.3,matRub,sx,.52,0);

  // Stylized fallback ski painted in the player's exact hull/trim/slash colours
  const fb=new T3.Group();
  const hullC=me&&me.model==='miami'?'#16171b':me&&me.model==='50'?'#ff5a1f':(me&&me.hull||'#1f5fd6');
  const trimC=me&&me.model==='miami'?'#ff4fa3':me&&me.model==='50'?'#10151c':(me&&me.trim||'#ffc62a');
  const slashC=me&&me.model==='miami'?'#35d6e8':me&&me.model==='50'?'#1b7ef2':(me&&me.slash||trimC);
  const mHull=hubTrack(new T3.MeshLambertMaterial({color:hullC}));
  const mTrim=hubTrack(new T3.MeshLambertMaterial({color:trimC}));
  const mSlash=hubTrack(new T3.MeshLambertMaterial({color:slashC}));
  const mSeat=hubTrack(new T3.MeshLambertMaterial({color:'#181c20'}));

  const body=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.12,.42,2.95)),mHull); body.position.set(0,.78,0); fb.add(body);
  const bow=new T3.Mesh(hubTrack(new T3.ConeGeometry(.58,1.0,4)),mHull); bow.rotation.set(Math.PI/2,Math.PI/4,0); bow.position.set(0,.76,1.88); fb.add(bow);
  const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.16,.11,2.5)),mTrim); stripe.position.set(0,.88,.1); fb.add(stripe);
  const hood=new T3.Mesh(hubTrack(new T3.BoxGeometry(.74,.24,1.15)),mSlash); hood.position.set(0,1.08,.58); hood.rotation.x=.14; fb.add(hood);
  const seat=new T3.Mesh(hubTrack(new T3.BoxGeometry(.46,.24,1.35)),mSeat); seat.position.set(0,1.08,-.48); fb.add(seat);
  const bar=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.03,.03,.76,8)),mSeat); bar.rotation.z=Math.PI/2; bar.position.set(0,1.30,.32); fb.add(bar);
  g.add(fb);

  // Load real 3D ski mesh (models/ski-miami/, models/ski-50/, or models/ski-blue/)
  const skiDir=me&&me.model==='miami'?'models/ski-miami/':me&&me.model==='50'?'models/ski-50/':'models/ski-blue/';
  if(window.THREE&&THREE.GLTFLoader){
    g3Load(skiDir).then(gl=>{
      if(!HUB.on||!g.parent) return;
      const o=gl.scene;
      o.traverse(m=>{
        if(!m.isMesh&&!m.isSkinnedMesh) return;
        const mats=Array.isArray(m.material)?m.material:[m.material];
        for(const M of mats){
          if(!M) continue;
          for(const t of [M.map,M.emissiveMap]) if(t) t.encoding=T3.LinearEncoding;
          if(G.env){M.envMap=G.env; M.envMapIntensity=.55;}
          if(m.isSkinnedMesh) M.skinning=true;
          M.needsUpdate=true;
        }
      });
      o.updateMatrixWorld(true);
      let b=new T3.Box3().setFromObject(o), sz=b.getSize(new T3.Vector3());
      if(sz.x>sz.z){o.rotation.y=Math.PI/2; o.updateMatrixWorld(true); b=new T3.Box3().setFromObject(o); sz=b.getSize(new T3.Vector3());}
      const ctr=b.getCenter(new T3.Vector3());
      const sc=3.2/Math.max(sz.x,sz.z,1);
      o.scale.setScalar(sc);
      o.position.set(-ctr.x*sc,.52-b.min.y*sc,-ctr.z*sc);
      fb.visible=false;
      g.add(o);
    }).catch(()=>{});
  }

  const ring=new T3.Mesh(
    hubTrack(new T3.RingGeometry(1.55,1.72,32)),
    hubTrack(new T3.MeshBasicMaterial({color:trimC,transparent:true,opacity:.26,side:T3.DoubleSide,depthWrite:false}))
  );
  ring.rotation.x=-Math.PI/2; ring.position.y=.02;
  g.add(ring);
  HUB.skiRing=ring;
  return g;
}

// Composite multi-frond curved palm tree (grounded at y=0, swaying crown)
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
    // Sport center-console / charter cruiser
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

  // Animated waterline ripple ring
  const rip=new T3.Mesh(
    hubTrack(new T3.RingGeometry(style==='yacht'?4.2:2.2,style==='yacht'?4.55:2.45,28)),
    hubTrack(new T3.MeshBasicMaterial({color:0xd8f4ff,transparent:true,opacity:.22,side:T3.DoubleSide,depthWrite:false}))
  );
  rip.rotation.x=-Math.PI/2; rip.position.y=-.05; g.add(rip);
  return {group:g,ripple:rip};
}

// Composite paddock team hauler semi-trailer (Daytona & Havasu)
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

// Venue-specific 3D skyline, architecture, boats, and horizon landmarks for all 10 Plate One stops
function hubBuildVenueLandmarks(scene,pal,night,evening,morning,townCode,accentHex){
  const shoreY=-1.05;
  const litM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd788:0xbcd6e8}));
  const cyanLitM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0x66e8ff:0x9ad4e4}));

  // Distant coastal landform
  const sandM=hubTrack(new T3.MeshLambertMaterial({color:night?0x1b222c:hubColor(pal.sand)}));
  const shore=new T3.Mesh(hubTrack(new T3.BoxGeometry(180,2.4,34)),sandM);
  shore.position.set(0,shoreY,-36); scene.add(shore);

  // Town-specific skyline & focal landmarks
  if(townCode==='mia'){
    // Bay 7 boat-shop corrugated garage behind the paddock apron
    const bay=new T3.Group(); bay.position.set(-10.5,0,-16.5); bay.rotation.y=.22;
    const wallM=hubTrack(new T3.MeshLambertMaterial({color:night?'#384049':'#8b96a0'}));
    const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#232b34':'#4f5d6b'}));
    const trimM=hubTrack(new T3.MeshLambertMaterial({color:'#35d6e8'}));
    const shell=new T3.Mesh(hubTrack(new T3.BoxGeometry(8.8,4.6,6.2)),wallM); shell.position.y=2.3; bay.add(shell);
    const roof=new T3.Mesh(hubTrack(new T3.BoxGeometry(9.4,.42,6.8)),roofM); roof.position.y=4.72; roof.rotation.x=.06; bay.add(roof);
    const door=new T3.Mesh(hubTrack(new T3.BoxGeometry(4.4,3.4,.18)),hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffb85c:0x2b3640})));
    door.position.set(0,1.72,3.12); bay.add(door);
    const fascia=new T3.Mesh(hubTrack(new T3.BoxGeometry(8.9,.32,.22)),trimM); fascia.position.set(0,4.28,3.12); bay.add(fascia);
    scene.add(bay);

    // Distant Biscayne Miami pastel & glass towers across the bay
    const mCols=['#e2ecf2','#f4d4d8','#cde9eb','#dce4ee'];
    for(let i=0;i<11;i++){
      const bx=-48+i*9.6+(hubHash('mb'+i)-.5)*3, bh=14+hubHash('mh'+i)*28, bw=4.2+hubHash('mw'+i)*3.6;
      const bm=hubTrack(new T3.MeshLambertMaterial({color:night?'#1d293a':mCols[i%mCols.length]}));
      const b=new T3.Mesh(hubTrack(new T3.BoxGeometry(bw,bh,5.5)),bm);
      b.position.set(bx,bh/2-1,-66-hubHash('mz'+i)*14); scene.add(b);
      if(night||evening){
        const strip=new T3.Mesh(hubTrack(new T3.BoxGeometry(bw*.7,bh*.78,.2)),i%3===0?cyanLitM:litM);
        strip.position.set(bx,bh/2-1,-63.2-hubHash('mz'+i)*14); scene.add(strip);
      }
    }
  }else if(townCode==='doh'){
    // Doha West Bay futuristic skyline (tapered cylinders, stepped spires & glowing glass bands)
    for(let i=0;i<12;i++){
      const bx=-52+i*9.4, bh=18+hubHash('dh'+i)*36, bz=-68-hubHash('dz'+i)*16;
      const gm=hubTrack(new T3.MeshLambertMaterial({color:night?'#1b2b42':'#c8d8e6'}));
      const geo=i%3===0?new T3.CylinderGeometry(1.5,2.8,bh,10):new T3.BoxGeometry(4.2,bh,4.2);
      const t=new T3.Mesh(hubTrack(geo),gm); t.position.set(bx,bh/2-1,bz); scene.add(t);
      if(night||evening){
        const crown=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.2,1.2,3.2)),i%2===0?cyanLitM:litM);
        crown.position.set(bx,bh-1.2,bz); scene.add(crown);
      }
    }
    // White Corniche stone balustrade along back apron
    const stM=hubTrack(new T3.MeshLambertMaterial({color:night?'#5f6874':'#e6e2d8'}));
    const rail=new T3.Mesh(hubTrack(new T3.BoxGeometry(28,.95,.42)),stM); rail.position.set(0,.48,-21.4); scene.add(rail);
  }else if(townCode==='hav'){
    // Lake Havasu red-ochre desert mesas & multi-arch stone bridge silhouette
    const mesaM=hubTrack(new T3.MeshLambertMaterial({color:night?'#2f2428':evening?'#a4563c':'#c47752'}));
    const farM=hubTrack(new T3.MeshLambertMaterial({color:night?'#201a24':'#a66246'}));
    for(let i=0;i<7;i++){
      const mx=-65+i*22, mh=10+hubHash('hm'+i)*16, mr=11+hubHash('hr'+i)*8;
      const mesa=new T3.Mesh(hubTrack(new T3.CylinderGeometry(mr*.62,mr,mh,7)),i%2?mesaM:farM);
      mesa.position.set(mx,mh/2-1.5,-66-hubHash('hz'+i)*18); scene.add(mesa);
    }
    // Classic 5-arch stone bridge across the channel to the left-back
    const br=new T3.Group(); br.position.set(-28,-1.1,-40); br.rotation.y=.35;
    const brM=hubTrack(new T3.MeshLambertMaterial({color:night?'#4a423e':'#c4b59f'}));
    const span=new T3.Mesh(hubTrack(new T3.BoxGeometry(44,1.6,4.2)),brM); span.position.y=7.2; br.add(span);
    for(let a=-16;a<=16;a+=8){
      const pier=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.7,7.2,4.4)),brM); pier.position.set(a,3.6,0); br.add(pier);
    }
    scene.add(br);
    // Team racing hauler parked on the apron
    const h=hubBuildHauler(accentHex,night); h.position.set(-4.5,0,-17.5); scene.add(h);
  }else if(townCode==='dab'){
    // Daytona team hauler + coastal dunes + beachside resort condos
    const h=hubBuildHauler(accentHex,night); h.position.set(-3.5,0,-17.2); scene.add(h);
    const condoM=hubTrack(new T3.MeshLambertMaterial({color:night?'#24303e':'#e6dfd3'}));
    for(let i=0;i<7;i++){
      const bx=-46+i*15, bh=12+hubHash('db'+i)*16;
      const c=new T3.Mesh(hubTrack(new T3.BoxGeometry(8.2,bh,5.6)),condoM);
      c.position.set(bx,bh/2-1,-60-hubHash('dz'+i)*10); scene.add(c);
    }
  }else if(townCode==='olb'){
    // Olbia Sardinian granite headland & terracotta Mediterranean villas
    const granM=hubTrack(new T3.MeshLambertMaterial({color:night?'#2c2e34':'#9a938a'}));
    const villaM=hubTrack(new T3.MeshLambertMaterial({color:night?'#3d3838':'#ecdcc4'}));
    const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#3b221e':'#b65238'}));
    for(let i=0;i<6;i++){
      const rx=-55+i*22, ry=8+hubHash('or'+i)*12;
      const hill=new T3.Mesh(hubTrack(new T3.ConeGeometry(16,ry,6)),granM);
      hill.position.set(rx,ry/2-1.2,-62-hubHash('oz'+i)*12); scene.add(hill);
    }
    for(let i=0;i<8;i++){
      const vx=-34+i*9.5, vw=4.6+hubHash('vw'+i)*2.4, vh=4.2+hubHash('vh'+i)*3.2, vz=-38-hubHash('vz'+i)*8;
      const v=new T3.Mesh(hubTrack(new T3.BoxGeometry(vw,vh,4.4)),villaM); v.position.set(vx,vh/2,vz); scene.add(v);
      const rf=new T3.Mesh(hubTrack(new T3.ConeGeometry(vw*.76,1.6,4)),roofM); rf.rotation.y=Math.PI/4; rf.position.set(vx,vh+.8,vz); scene.add(rf);
    }
  }else if(townCode==='gyr'){
    // Gyor Baroque riverfront townhouses & twin spire church silhouette
    const facCols=['#e8cfa3','#e5b79c','#d8d2c4','#dfbe88'];
    const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#32201d':'#9e4632'}));
    const spireM=hubTrack(new T3.MeshLambertMaterial({color:night?'#1f332d':'#4b7a6b'}));
    for(let i=0;i<9;i++){
      const gx=-36+i*9, gh=5.8+hubHash('gh'+i)*2.6, gz=-36;
      const b=new T3.Mesh(hubTrack(new T3.BoxGeometry(7.8,gh,5.6)),hubTrack(new T3.MeshLambertMaterial({color:night?'#33353a':facCols[i%facCols.length]})));
      b.position.set(gx,gh/2,gz); scene.add(b);
      const rf=new T3.Mesh(hubTrack(new T3.ConeGeometry(5.6,2.4,4)),roofM); rf.rotation.y=Math.PI/4; rf.position.set(gx,gh+1.2,gz); scene.add(rf);
    }
    for(const sx of [-11,-6.5]){
      const tw=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.8,14,2.8)),hubTrack(new T3.MeshLambertMaterial({color:night?'#3b3c40':'#ebe0c8'})));
      tw.position.set(sx,7,-44); scene.add(tw);
      const sp=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.7,5.4,6)),spireM); sp.position.set(sx,16.7,-44); scene.add(sp);
    }
  }else if(townCode==='tob'){
    // Lake Toba volcanic caldera ridges + traditional steep saddle-roof wooden pavilion
    const ridgeM=hubTrack(new T3.MeshLambertMaterial({color:night?'#13221d':'#2f5b43'}));
    const ridgeFarM=hubTrack(new T3.MeshLambertMaterial({color:night?'#101b22':'#284c47'}));
    for(let i=0;i<9;i++){
      const tx=-75+i*19, th=18+hubHash('tb'+i)*24;
      const m=new T3.Mesh(hubTrack(new T3.ConeGeometry(22,th,6)),i%2?ridgeM:ridgeFarM);
      m.position.set(tx,th/2-1.5,-72-hubHash('tz'+i)*14); scene.add(m);
    }
    // Traditional Batak-inspired curved saddle-roof pavilion on the shore
    const pav=new T3.Group(); pav.position.set(11,0,-21); pav.rotation.y=-.25;
    const wdM=hubTrack(new T3.MeshLambertMaterial({color:night?'#281f1a':'#5a3b28'}));
    const thM=hubTrack(new T3.MeshLambertMaterial({color:night?'#1e1b18':'#3d332a'}));
    const base=new T3.Mesh(hubTrack(new T3.BoxGeometry(5.4,2.4,4.2)),wdM); base.position.y=1.2; pav.add(base);
    const roofL=new T3.Mesh(hubTrack(new T3.ConeGeometry(3.8,3.6,4)),thM); roofL.position.set(-1.6,4.0,0); roofL.rotation.set(0,Math.PI/4,.32); pav.add(roofL);
    const roofR=new T3.Mesh(hubTrack(new T3.ConeGeometry(3.8,3.6,4)),thM); roofR.position.set(1.6,4.0,0); roofR.rotation.set(0,Math.PI/4,-.32); pav.add(roofR);
    scene.add(pav);
  }else if(townCode==='pat'||townCode==='cay'){
    // Tropical green headland hills (Pattaya) or bright white Caribbean sandspit (Cayman)
    const hillM=hubTrack(new T3.MeshLambertMaterial({color:night?'#12241c':townCode==='cay'?'#428f52':'#2d6e42'}));
    const count=townCode==='cay'?3:6;
    for(let i=0;i<count;i++){
      const hx=-52+i*(townCode==='cay'?48:21), hh=townCode==='cay'?5.5:12+hubHash('ph'+i)*12;
      const h=new T3.Mesh(hubTrack(new T3.ConeGeometry(townCode==='cay'?24:18,hh,7)),hillM);
      h.position.set(hx,hh/2-1.5,-62-hubHash('pz'+i)*12); scene.add(h);
    }
  }

  // Coastal trees (multi-frond curved palms for tropical/warm venues, cypress/pines for cooler/desert)
  const palmTowns=['mia','doh','pat','cay','dab','olb','tob'];
  const usePalms=palmTowns.includes(townCode);
  const trunkM=hubTrack(new T3.MeshLambertMaterial({color:night?'#1e1915':'#634934'}));
  const leafM=hubTrack(new T3.MeshLambertMaterial({color:night?'#10261b':hubColor(pal.tree)}));
  for(let i=0;i<8;i++){
    const px=-29+i*8.4+(hubHash('tx'+i)-.5)*2.4, pz=-22.5-hubHash('tz'+i)*7.5;
    if(usePalms){
      const palm=hubBuildPalm(trunkM,leafM,i+1,.88+hubHash('ps'+i)*.32);
      palm.position.set(px,-.2,pz);
      scene.add(palm);
    }else if(townCode==='hav'){
      // Desert mesquite & saguaro silhouettes
      const sg=new T3.Group(); sg.position.set(px,-.2,pz);
      const col=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.22,.28,3.6,7)),leafM); col.position.y=1.8; sg.add(col);
      const arm=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.14,.16,1.2,6)),leafM); arm.position.set(.42,2.2,0); arm.rotation.z=-.5; sg.add(arm);
      scene.add(sg);
    }else{
      // Riverside willow/pine clusters
      const tr=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.18,.26,2.2,6)),trunkM); tr.position.set(px,1.0,pz); scene.add(tr);
      const cr=new T3.Mesh(hubTrack(new T3.DodecahedronGeometry(2.1,0)),leafM); cr.position.set(px,3.2,pz); cr.scale.set(1.1,1.35,1.1); scene.add(cr);
    }
  }

  // Moored boats bobbing gently in the water beside the pier
  const boatConfigs=townCode==='olb'
    ? [{style:'yacht',x:22,z:2,rot:-2.35},{style:'cruiser',x:-14.5,z:4.5,rot:.25}]
    : townCode==='pat'
      ? [{style:'longtail',x:-12.8,z:2.5,rot:.18},{style:'longtail',x:14.2,z:6.0,rot:-.35}]
      : [{style:'cruiser',x:-13.5,z:3.2,rot:.22},{style:'cruiser',x:15.5,z:-1.5,rot:-2.8}];
  boatConfigs.forEach((bc,idx)=>{
    const built=hubBuildBoat(bc.style,idx===0?accentHex:'#2a79b5',night,evening);
    built.group.position.set(bc.x,-1.05,bc.z);
    built.group.rotation.y=bc.rot;
    scene.add(built.group);
    HUB.boats.push({group:built.group,ripple:built.ripple,baseY:-1.05,baseRot:bc.rot,phase:idx*2.4});
  });

  // Floating race-course turn buoys out in the bay (connecting paddock visually to the water course)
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

  // Distant gliding seabirds (daytime / golden hour)
  if(!night){
    const birdM=hubTrack(new T3.MeshBasicMaterial({color:evening?0x2b1d28:0xf2f6f8,side:T3.DoubleSide}));
    const wGeo=hubTrack(new T3.PlaneGeometry(.75,.22));
    for(let i=0;i<3;i++){
      const bg=new T3.Group();
      const wL=new T3.Mesh(wGeo,birdM); wL.position.x=-.36; wL.rotation.x=Math.PI/2;
      const wR=new T3.Mesh(wGeo,birdM); wR.position.x=.36; wR.rotation.x=Math.PI/2;
      bg.add(wL,wR);
      scene.add(bg);
      HUB.birds.push({group:bg,wL,wR,rad:24+i*9,y:13+i*3.2,spd:.16+i*.035,phase:i*2.1});
    }
  }
}

// Build complete paddock marina environment: sky, sun/moon halo, lighting, water, pier, string lights, props & landmarks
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

  // Glowing sun or moon disc on the sky dome
  const sd=pal.sun||[.4,.5,-.7];
  const sunDir=new T3.Vector3(sd[0],night?.45:evening?.16:morning?.26:Math.max(.35,sd[1]),sd[2]).normalize();
  const orb=new T3.Mesh(
    hubTrack(new T3.SphereGeometry(night?3.4:5.2,14,12)),
    hubTrack(new T3.MeshBasicMaterial({color:night?0xdfeaff:evening?0xffb268:morning?0xffe0a8:0xfff9e2,fog:false}))
  );
  orb.position.copy(sunDir).multiplyScalar(128);
  scene.add(orb);

  if(night){
    const sp=[], n=190;
    for(let i=0;i<n;i++){
      const th=hubHash('sa'+i)*TAU, ph=.18+hubHash('sb'+i)*1.2;
      sp.push(Math.cos(th)*Math.cos(ph)*134,Math.sin(ph)*134,Math.sin(th)*Math.cos(ph)*134);
    }
    const sg=hubTrack(new T3.BufferGeometry());
    sg.setAttribute('position',new T3.Float32BufferAttribute(sp,3));
    scene.add(new T3.Points(sg,hubTrack(new T3.PointsMaterial({color:0xfff2dc,size:1.2,sizeAttenuation:true,fog:false}))));
  }

  // 3-point outdoor lighting (warm sun key + cool sky/ground HemisphereLight + opposite subtle rim light)
  const hemiSky=night?0x3e5888:evening?0xffb888:morning?0xffe0be:0xf2f8ff;
  const hemiGnd=night?0x111a26:hubColor(pal.shal).lerp(new T3.Color('#ffffff'),.25);
  scene.add(new T3.HemisphereLight(hemiSky,hemiGnd,night?.64:evening?.74:.88));

  const sun=new T3.DirectionalLight(night?0x82ace8:evening?0xff9452:morning?0xffd2a6:0xfff4dc,night?.48:evening?.92:.98);
  sun.position.copy(sunDir).multiplyScalar(45);
  scene.add(sun);

  const rim=new T3.DirectionalLight(night?0x3a6494:0xa8dcff,night?.28:.24);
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
  const water=new T3.Mesh(wGeo,hubTrack(new T3.MeshPhongMaterial({color:wCol,specular:night?0x44689a:evening?0xffae6e:0xc4eef6,shininess:78,flatShading:true})));
  water.position.y=-1.15;
  scene.add(water);
  HUB.water=water; HUB.waterPos=wPos; HUB.waterBase=wBase;

  // Marina pier deck (stone pavers in Doha/Olbia/Gyor, weathered timber planks elsewhere)
  const stonePier=['doh','olb','gyr'].includes(townCode);
  const deckMat=hubTrack(new T3.MeshLambertMaterial({map:hubDeckTex(stonePier)}));
  const deck=new T3.Mesh(hubTrack(new T3.BoxGeometry(14.0,.42,21.4)),deckMat);
  deck.position.set(0,-.21,1.0);
  scene.add(deck);

  const timberMat=hubTrack(new T3.MeshLambertMaterial({color:stonePier?'#6c7072':'#3b2b1e'}));
  const curbGeo=hubTrack(new T3.BoxGeometry(.28,.16,21.4));
  for(const sx of [-6.86,6.86]){const c=new T3.Mesh(curbGeo,timberMat); c.position.set(sx,.08,1.0); scene.add(c);}
  const endCurb=new T3.Mesh(hubTrack(new T3.BoxGeometry(14.0,.16,.28)),timberMat);
  endCurb.position.set(0,.08,11.56); scene.add(endCurb);

  // Concrete paddock apron behind the pier
  const apronMat=hubTrack(new T3.MeshLambertMaterial({color:night?'#242930':'#5d646b'}));
  const apron=new T3.Mesh(hubTrack(new T3.BoxGeometry(30,.44,12)),apronMat);
  apron.position.set(0,-.22,-15.6); scene.add(apron);

  // Pilings, dock cleats, lanterns, and overhead catenary festoon string lights
  const pileGeo=hubTrack(new T3.CylinderGeometry(.20,.23,2.5,8));
  const capGeo=hubTrack(new T3.CylinderGeometry(.22,.22,.08,8));
  const lampMat=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffcb78:0xdce4e8}));
  const capMat=hubTrack(new T3.MeshLambertMaterial({color:'#231a14'}));
  const postMat=hubTrack(new T3.MeshLambertMaterial({color:'#262d34'}));
  for(const sx of [-7.12,7.12]){
    for(let z=-8.2;z<=11.0;z+=3.84){
      const p=new T3.Mesh(pileGeo,timberMat); p.position.set(sx,-.25,z); scene.add(p);
      const cap=new T3.Mesh(capGeo,capMat); cap.position.set(sx,1.02,z); scene.add(cap);
      if(Math.abs(z)<9){
        const bulb=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.11,.11,.18,8)),lampMat);
        bulb.position.set(sx,.88,z); scene.add(bulb);
      }
    }
  }

  // Tall string-light poles & catenary warm festoon bulbs spanning the dock
  const bulbGeo=hubTrack(new T3.SphereGeometry(.09,6,5));
  const wireMat=hubTrack(new T3.MeshBasicMaterial({color:0x1b2026}));
  const bulbMat=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd37a:0xe8ecee}));
  for(const sz of [-3.5,3.2]){
    for(const sx of [-6.8,6.8]){
      const pole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.055,.07,4.2,6)),postMat);
      pole.position.set(sx,2.1,sz); scene.add(pole);
    }
    const pts=[];
    for(let s=0;s<=10;s++){
      const u=s/10, bx=-6.8+u*13.6, by=4.15-Math.sin(u*Math.PI)*.92;
      pts.push(new T3.Vector3(bx,by,sz));
      if(s>0&&s<10){
        const b=new T3.Mesh(bulbGeo,bulbMat); b.position.set(bx,by-.1,sz); scene.add(b);
      }
    }
    const curve=new T3.CatmullRomCurve3(pts);
    scene.add(new T3.Mesh(hubTrack(new T3.TubeGeometry(curve,16,.018,4,false)),wireMat));
  }

  // Warm ambient dock lights at evening / night
  if(night||evening){
    const pl1=new T3.PointLight(0xffb45c,night?1.45:.85,22,1.6); pl1.position.set(-4.5,3.3,-2.5); scene.add(pl1);
    const pl2=new T3.PointLight(0xffb45c,night?1.45:.85,22,1.6); pl2.position.set(4.5,3.3,2.5); scene.add(pl2);
    const pl3=new T3.PointLight(0x6fd4ff,night?.75:.35,16,1.6); pl3.position.set(3.9,2.4,3.2); scene.add(pl3);
  }

  // Paddock entrance gantry arch with crisp venue banner
  const gantry=new T3.Group(); gantry.position.set(0,0,-9.3);
  const gPoleM=hubTrack(new T3.MeshLambertMaterial({color:'#c5cfd6'}));
  for(const gx of [-4.6,4.6]){
    const leg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.11,.13,4.2,8)),gPoleM); leg.position.set(gx,2.1,0); gantry.add(leg);
  }
  const board=new T3.Mesh(
    hubTrack(new T3.BoxGeometry(9.6,1.15,.22)),
    hubTrack(new T3.MeshLambertMaterial({map:hubBannerTex(HUB_TOWN_TITLE[townCode]||'PRO TOUR PADDOCK',accentHex)}))
  );
  board.position.set(0,3.85,0); gantry.add(board);
  scene.add(gantry);

  // Two paddock canopy tents at the back of the dock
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

  // Paddock props: rolling red tool chest, fuel jugs, stacked tires, cooler
  const redM=hubTrack(new T3.MeshLambertMaterial({color:'#c9362b'}));
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d232a'}));
  const chest=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.1,.95,.55)),redM); chest.position.set(-4.6,.48,-7.8); scene.add(chest);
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

  // Venue-specific shoreline, skyline, moored boats, buoys & seabirds
  hubBuildVenueLandmarks(scene,pal,night,evening,morning,townCode,accentHex);
}

// Start or stop the 3D walkable paddock hub
function hub3Set(on,opts){
  if(!G.on||!T3) return false;
  if(!on){
    hub3Dispose();
    return true;
  }
  hub3Dispose();
  HUB.on=true; HUB.opts=opts||{}; HUB.clock=0; HUB.near=null;
  HUB.stick={x:0,y:0,run:false}; HUB.keys={w:0,s:0,a:0,d:0,run:0};
  HUB.camYaw=0; HUB.camPitch=.22;
  if(!HUB.v1){HUB.v1=new T3.Vector3(); HUB.v2=new T3.Vector3(); HUB.v3=new T3.Vector3(); HUB.camPos=new T3.Vector3(); HUB.camLook=new T3.Vector3();}

  const town=HUB.opts.town||'mia';
  const pal=PAL3[HUB_PAL[town]||'daytona']||PAL3.daytona;
  const light=HUB.opts.light||'afternoon';
  const night=light==='night', evening=light==='evening', morning=light==='morning';

  const scene=new T3.Scene();
  const fogCol=night?0x0c1728:evening?0x7e4d46:hubColor(pal.hor);
  scene.fog=new T3.FogExp2(fogCol,night?.010:.0055);
  const cam=new T3.PerspectiveCamera(W<H?60:48,Math.max(1,W)/Math.max(1,H),.2,220);
  HUB.scene=scene; HUB.cam=cam;

  hubBuildEnvironment(scene,pal,night,evening,morning,town);

  // Player's jet ski on stand
  const skiG=hubBuildSki(HUB.opts.me||ME);
  skiG.position.set(4.1,0,3.4); skiG.rotation.y=-.55;
  scene.add(skiG);
  HUB.ski={group:skiG,x:4.1,z:3.4};

  // Player avatar: hero-race on race days, hero-club evening/night, hero-casual daytime
  const plGroup=new T3.Group(); plGroup.position.set(0,0,5.6);
  const plFb=hubBuildActor('player',HUB.opts.accent,true,'m');
  plGroup.add(plFb); scene.add(plGroup);
  HUB.pl={group:plGroup,fallback:plFb,x:0,z:5.6,yaw:Math.PI,speed:0,bob:0,mixer:null,acts:null,rigWrap:null,rigRoot:null,mode:'idle'};
  const heroRig=HUB.opts.raceDay?'hero-race':(night||evening)?'hero-club':'hero-casual';
  hubAttachRig(HUB.pl,heroRig,false);

  // Present NPCs around the paddock — only attach a GLB rig when the character's current casting/gender matches that model
  const HUB_RIGS={
    camille:{rig:'camille',g:'w'},nico:{rig:'nico',g:'m'},vale:{rig:'vale',g:'w'},
    dalia:{rig:'dalia',g:'w'},jali:{rig:'jali',g:'w'},lux:{rig:'lux',g:'w'},
    nour:{rig:'nour',g:'w'},rory:{rig:'rory',g:'m'},yoyi:{rig:'yoyi',g:'m'}
  };
  const people=Array.isArray(HUB.opts.people)?HUB.opts.people.slice(0,8):[];
  const usedRig=new Set();
  HUB.npcs=[];
  people.forEach((p,i)=>{
    const sp=HUB_SPOTS[i%HUB_SPOTS.length];
    const g=new T3.Group(); g.position.set(sp[0],0,sp[1]); g.rotation.y=sp[2];
    const fb=hubBuildActor(p.id,p.color||HUB.opts.accent,false,p.gender||'');
    g.add(fb); scene.add(g);
    const ring=new T3.Mesh(
      hubTrack(new T3.RingGeometry(.52,.64,24)),
      hubTrack(new T3.MeshBasicMaterial({color:p.color||HUB.opts.accent||'#ff8a3d',transparent:true,opacity:.22,side:T3.DoubleSide,depthWrite:false}))
    );
    ring.rotation.x=-Math.PI/2; ring.position.y=.02; g.add(ring);

    const tag=p.tag||'';
    let beacon=null;
    if(tag){
      const bCol=tag==='grudge'?'#ff7b29':tag==='heart'?'#ff4fa3':'#35d6e8';
      beacon=new T3.Mesh(
        hubTrack(new T3.OctahedronGeometry(.11,0)),
        hubTrack(new T3.MeshBasicMaterial({color:bCol,transparent:true,opacity:.9}))
      );
      beacon.position.y=2.36;
      g.add(beacon);
    }

    const npc={
      id:p.id,name:p.name,role:p.role||'',gender:p.gender||'',color:p.color||HUB.opts.accent||'#ff8a3d',tag,
      group:g,fallback:fb,ring,beacon,x:sp[0],z:sp[1],baseYaw:sp[2],yaw:sp[2],
      bob:i*1.3,greet:0,wasNear:false,mixer:null,acts:null,rigWrap:null,rigRoot:null,mode:'idle'
    };
    const entry=HUB_RIGS[p.id];
    const rigName=entry&&!usedRig.has(entry.rig)&&(!p.gender||p.gender===entry.g)?entry.rig:null;
    if(rigName){usedRig.add(rigName); hubAttachRig(npc,rigName,(rigName==='vale'||rigName==='lux'||rigName==='nour')&&night);}
    HUB.npcs.push(npc);
  });

  HUB.camPos.set(0,3.1,10.6); HUB.camLook.set(0,1.4,4.2);
  cam.position.copy(HUB.camPos); cam.lookAt(HUB.camLook);
  return true;
}

function hub3Dispose(){
  if(!HUB.on&&!HUB.scene) return;
  HUB.on=false; HUB.near=null; HUB.drag=null;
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
      a.rigWrap=null;
    }
    a.rigRoot=null;
  };
  disposeActor(HUB.pl);
  for(const n of HUB.npcs) disposeActor(n);
  for(const d of HUB.disposables) try{if(d&&d.dispose) d.dispose();}catch(e){}
  for(const t of HUB.textures) try{if(t&&t.dispose) t.dispose();}catch(e){}
  HUB.disposables=[]; HUB.textures=[]; HUB.npcs=[]; HUB.boats=[]; HUB.buoys=[]; HUB.birds=[]; HUB.palms=[];
  HUB.pl=null; HUB.ski=null; HUB.skiRing=null;
  HUB.water=null; HUB.waterPos=null; HUB.waterBase=null; HUB.scene=null; HUB.cam=null;
}

function hub3Key(e,down){
  if(!HUB.on) return false;
  const k=e.key;
  if(k==='ArrowUp'||k==='w'||k==='W'){HUB.keys.w=down?1:0; e.preventDefault(); return true;}
  if(k==='ArrowDown'||k==='s'||k==='S'){HUB.keys.s=down?1:0; e.preventDefault(); return true;}
  if(k==='ArrowLeft'||k==='a'||k==='A'){HUB.keys.a=down?1:0; e.preventDefault(); return true;}
  if(k==='ArrowRight'||k==='d'||k==='D'){HUB.keys.d=down?1:0; e.preventDefault(); return true;}
  if(k==='Shift'){HUB.keys.run=down?1:0; return true;}
  if(down&&(k==='e'||k==='E'||k==='Enter'||k===' ')){
    if(HUB.near){e.preventDefault(); hub3Trigger(); return true;}
  }
  if(down&&k==='Escape'){
    e.preventDefault();
    if(HUB.opts&&HUB.opts.onExit) HUB.opts.onExit();
    return true;
  }
  return false;
}

function hub3Stick(x,y,run){
  HUB.stick.x=clamp(+x||0,-1,1);
  HUB.stick.y=clamp(+y||0,-1,1);
  HUB.stick.run=!!run;
}

function hub3Orbit(dx){
  if(!HUB.on) return;
  HUB.camYaw-=dx*.0055;
}

function hub3Trigger(){
  if(!HUB.on||!HUB.near||!HUB.opts) return false;
  const t=HUB.near;
  if(t.kind==='talk'&&HUB.opts.onTalk){HUB.opts.onTalk(t.id); return true;}
  if(t.kind==='ski'&&HUB.opts.onSki){HUB.opts.onSki(); return true;}
  return false;
}

function hub3Proj(x,y,z){
  const v=HUB.v1.set(x,y,z).applyMatrix4(HUB.cam.matrixWorldInverse);
  if(v.z>-.5) return null;
  v.applyMatrix4(HUB.cam.projectionMatrix);
  if(v.x<-1.1||v.x>1.1||v.y<-1.1||v.y>1.1) return null;
  return [(v.x*.5+.5)*W,(-v.y*.5+.5)*H];
}

// Tap directly on an NPC (body or overhead badge) or the ski on screen to talk/customize
function hub3Tap(sx,sy){
  if(!HUB.on||!HUB.cam||!HUB.opts) return false;
  const segDist=(px,py,a,b)=>{
    if(!a&&!b) return Infinity;
    if(!a) return Math.hypot(px-b[0],py-b[1]);
    if(!b) return Math.hypot(px-a[0],py-a[1]);
    const dx=b[0]-a[0], dy=b[1]-a[1], l2=dx*dx+dy*dy;
    const t=l2>1?clamp(((px-a[0])*dx+(py-a[1])*dy)/l2,0,1):0;
    return Math.hypot(px-(a[0]+dx*t),py-(a[1]+dy*t));
  };
  let best=null, bestD=Infinity;
  for(const n of HUB.npcs){
    const d=segDist(sx,sy,hub3Proj(n.x,.25,n.z),hub3Proj(n.x,2.10,n.z));
    if(d<56&&d<bestD){bestD=d; best={kind:'talk',id:n.id};}
  }
  if(HUB.ski){
    const d=segDist(sx,sy,hub3Proj(HUB.ski.x,.80,HUB.ski.z),hub3Proj(HUB.ski.x,1.95,HUB.ski.z));
    if(d<72&&d<bestD){bestD=d; best={kind:'ski'};}
  }
  if(!best) return false;
  if(best.kind==='talk'&&HUB.opts.onTalk){HUB.opts.onTalk(best.id); return true;}
  if(best.kind==='ski'&&HUB.opts.onSki){HUB.opts.onSki(); return true;}
  return false;
}

function hub3AnimateRig(actor,dt,moving,running,greeting){
  if(actor.mixer&&actor.acts){
    const a=actor.acts;
    if(moving){
      const want=running&&a.run?'run':'walk';
      if(actor.mode!==want){
        if(want==='run'){
          a.run.reset().setEffectiveWeight(1).play();
          if(a.walk) a.walk.crossFadeTo(a.run,.18,false);
        }else{
          a.walk.timeScale=1.08;
          if(actor.mode==='run'&&a.run){a.walk.reset().setEffectiveWeight(1).play(); a.run.crossFadeTo(a.walk,.18,false);}
          else a.walk.setEffectiveWeight(1);
        }
        actor.mode=want;
      }
      if(want==='walk'&&a.walk) a.walk.timeScale=1.05;
      if(want==='run'&&a.run) a.run.timeScale=1.15;
      actor.mixer.update(dt);
    }else if((actor.preferDance||greeting>0)&&a.dance){
      if(actor.mode!=='dance'){
        if(a.walk) a.walk.setEffectiveWeight(0);
        a.dance.reset().setEffectiveWeight(1).play();
        a.dance.timeScale=.78;
        actor.mode='dance';
      }
      actor.mixer.update(dt);
    }else{
      if(actor.mode!=='idle'){
        if(a.run) a.run.setEffectiveWeight(0);
        if(a.dance) a.dance.setEffectiveWeight(0);
        if(a.walk){a.walk.setEffectiveWeight(1); a.walk.timeScale=0;}
        actor.mode='idle';
      }
      if(a.walk){
        // Smoothly return walk cycle to t=0 (neutral standing pose) instead of freezing mid-stride
        const dur=a.walk.getClip().duration||1;
        let tm=((a.walk.time%dur)+dur)%dur;
        if(tm>.015&&dur-tm>.015){
          const step=Math.min(1,dt*8);
          tm=tm>dur*.5?tm+(dur-tm)*step:tm*(1-step);
          if(tm>=dur-.015||tm<=.015) tm=0;
          a.walk.time=tm;
        }else if(a.walk.time!==0){
          a.walk.time=0;
        }
      }
      actor.mixer.update(0);
    }
  }
  // Procedural limb animation + friendly wave emote on approach
  if(actor.fallback&&actor.fallback.visible&&actor.fallback.userData.limbs){
    const L=actor.fallback.userData.limbs;
    if(moving){
      actor.bob+=dt*(running?11:7.5);
      const sw=Math.sin(actor.bob)*(running?.65:.42);
      L.legL.rotation.x=sw; L.legR.rotation.x=-sw;
      L.armL.rotation.x=-sw*.85; L.armR.rotation.x=sw*.85;
      L.armR.rotation.z*=.85; L.head.rotation.y*=.85;
      actor.fallback.position.y=Math.abs(Math.sin(actor.bob))*.06;
    }else{
      actor.bob+=dt*2.0;
      L.legL.rotation.x*=.85; L.legR.rotation.x*=.85;
      L.armL.rotation.x*=.85;
      if(greeting>0){
        // Friendly overhead wave + subtle nod when player walks up
        L.armR.rotation.x+=(-2.55-L.armR.rotation.x)*(1-Math.exp(-10*dt));
        L.armR.rotation.z=Math.sin(HUB.clock*11)*.26-.25;
        L.head.rotation.x=Math.sin(HUB.clock*6)*.10;
        L.head.rotation.y*=.85;
      }else{
        L.armR.rotation.x*=.85; L.armR.rotation.z*=.85;
        L.head.rotation.x*=.85;
        L.head.rotation.y=Math.sin(actor.bob*.45)*.22;
      }
      actor.fallback.position.y=Math.sin(actor.bob)*.015;
    }
  }
  if(actor.rigWrap){
    if(moving||actor.mode==='dance'){
      actor.rigWrap.position.y=0;
    }else{
      actor.bob+=dt*2.0;
      const greetHop=greeting>0?Math.sin(greeting*Math.PI)*.035:0;
      actor.rigWrap.position.y=(1+Math.sin(actor.bob))*.005+greetHop;
    }
  }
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
  const moving=mag>.08;
  const running=moving&&(HUB.keys.run||HUB.stick.run||mag>.86);

  if(moving){
    const spd=running?5.6:3.3;
    const cs=Math.cos(HUB.camYaw), sn=Math.sin(HUB.camYaw);
    const wx=ix*cs+iz*sn, wz=-ix*sn+iz*cs;
    let nx=clamp(pl.x+wx*spd*dt,-6.1,6.1);
    let nz=clamp(pl.z+wz*spd*dt,-8.4,10.7);
    if(HUB.ski){
      const dx=nx-HUB.ski.x, dz=nz-HUB.ski.z, d=Math.hypot(dx,dz);
      if(d<1.75&&d>.001){nx=HUB.ski.x+dx/d*1.75; nz=HUB.ski.z+dz/d*1.75;}
    }
    for(const n of HUB.npcs){
      const dx=nx-n.x, dz=nz-n.z, d=Math.hypot(dx,dz);
      if(d<.82&&d>.001){nx=n.x+dx/d*.82; nz=n.z+dz/d*.82;}
    }
    pl.x=nx; pl.z=nz;
    const wantYaw=Math.atan2(wx,wz);
    pl.yaw+=angDiff(wantYaw,pl.yaw)*(1-Math.exp(-12*dt));
    pl.speed=spd;
  }else{
    pl.speed*=.8;
  }
  pl.group.position.set(pl.x,0,pl.z);
  pl.group.rotation.y=pl.yaw;
  hub3AnimateRig(pl,dt,moving,running,0);

  // Update NPCs: idle look-around, face player smoothly on approach + trigger greet emote
  let best=null, bestD=2.9;
  for(const n of HUB.npcs){
    const dx=pl.x-n.x, dz=pl.z-n.z, d=Math.hypot(dx,dz);
    const close=d<4.2;
    if(close&&!n.wasNear) n.greet=1.35;
    n.wasNear=close;
    if(n.greet>0) n.greet=Math.max(0,n.greet-dt);

    const targetYaw=close?Math.atan2(dx,dz):(n.baseYaw+Math.sin(HUB.clock*.55+n.bob)*.24);
    n.yaw+=angDiff(targetYaw,n.yaw)*(1-Math.exp(-(close?6:1.8)*dt));
    n.group.rotation.y=n.yaw;
    hub3AnimateRig(n,dt,false,false,n.greet);
    if(d<bestD){bestD=d; best={kind:'talk',id:n.id,name:n.name,role:n.role,tag:n.tag};}
    if(n.ring){
      const nearMe=d<2.9;
      n.ring.material.opacity=nearMe?.58+.18*Math.sin(HUB.clock*4.5):.18;
      n.ring.scale.setScalar(nearMe?1.08+.05*Math.sin(HUB.clock*4.5):1);
    }
    if(n.beacon){
      n.beacon.rotation.y=HUB.clock*2.2+n.bob;
      n.beacon.position.y=2.36+Math.sin(HUB.clock*3.2+n.bob)*.08;
    }
  }
  if(HUB.ski){
    const dSki=Math.hypot(pl.x-HUB.ski.x,pl.z-HUB.ski.z);
    if(dSki<3.1&&(!best||dSki<bestD)){
      const m=HUB.opts&&HUB.opts.me||ME;
      best={kind:'ski',id:'ski',name:(m.full||'Your ski')+' #'+(m.num||40)};
    }
    if(HUB.skiRing){
      const hot=best&&best.kind==='ski';
      HUB.skiRing.material.opacity=hot?.62+.18*Math.sin(HUB.clock*4.5):.24;
    }
  }
  const prevKey=HUB.near?HUB.near.kind+':'+HUB.near.id:'';
  const nextKey=best?best.kind+':'+best.id:'';
  if(prevKey!==nextKey){
    HUB.near=best;
    if(HUB.opts&&HUB.opts.onNear) try{HUB.opts.onNear(best);}catch(e){}
  }

  // Gentle water ripples
  const t=HUB.clock;
  if(HUB.waterPos){
    const p=HUB.waterPos, wt=t*1.4;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i);
      p.setY(i,Math.sin(x*.18+wt)*.14+Math.cos(z*.15-wt*.85)*.11);
    }
    p.needsUpdate=true;
  }

  // Animate moored boats, floating buoys, swaying palm crowns & gliding seabirds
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

  // Smooth third-person camera with gantry (z=-9.3) & canopy (z=-7) clip avoidance
  const baseDist=W<H?5.8:5.0, baseH=W<H?3.1:2.65;
  const snY=Math.sin(HUB.camYaw), csY=Math.cos(HUB.camYaw);
  let effDist=baseDist, effH=baseH;
  if(csY<-.05){
    const maxZDist=(pl.z-(-8.5))/(-csY);
    if(maxZDist<effDist) effDist=clamp(maxZDist,2.2,baseDist);
  }
  let cx=pl.x+snY*effDist, cz=pl.z+csY*effDist;
  const inCanopy=(x,z)=>z<-4.8&&z>-9.2&&((x>-6.3&&x<-1.9)||(x>1.7&&x<6.1));
  if(inCanopy(cx,cz)||inCanopy((pl.x+cx)*.5,(pl.z+cz)*.5)){
    effDist=Math.min(effDist,3.4);
    effH=Math.min(effH,2.08);
    cx=pl.x+snY*effDist; cz=pl.z+csY*effDist;
  }
  cx=clamp(cx,-11.5,11.5);
  cz=clamp(cz,-8.5,15.8);
  const k=1-Math.exp(-7.5*dt);
  HUB.v2.set(cx,effH,cz);
  HUB.v3.set(pl.x-snY*1.2,1.42,pl.z-csY*1.2);
  HUB.camPos.lerp(HUB.v2,k);
  HUB.camLook.lerp(HUB.v3,k);
  HUB.cam.position.copy(HUB.camPos);
  HUB.cam.lookAt(HUB.camLook);
  HUB.cam.updateMatrixWorld();
  HUB.cam.matrixWorldInverse.copy(HUB.cam.matrixWorld).invert();

  G.r.render(HUB.scene,HUB.cam);

  // Crisp 2D name badges on the overlay canvas
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
  const drawTag=(wx,wy,wz,label,col,hot,sub)=>{
    const p=hub3Proj(wx,wy,wz); if(!p||p[0]<20||p[0]>W-20||p[1]<64||p[1]>H-96) return;
    ctx.font=(hot?"700 13px":"600 11px")+" Archivo,system-ui,sans-serif";
    ctx.textAlign='center'; ctx.textBaseline='middle';
    const text=sub?label+' · '+sub:label;
    const w=ctx.measureText(text).width+16, x0=p[0]-w/2, y0=p[1]-11;
    ctx.fillStyle=hot?'rgba(10,16,22,.92)':'rgba(10,16,22,.72)';
    ctx.fillRect(x0,y0,w,22);
    ctx.fillStyle=col||'#ff8a3d';
    ctx.fillRect(x0,y0+20,w,hot?3:2);
    ctx.fillStyle=hot?'#ffffff':'#e4eeec';
    ctx.fillText(text,p[0],p[1]);
  };
  for(const n of HUB.npcs){
    const hot=HUB.near&&HUB.near.kind==='talk'&&HUB.near.id===n.id;
    const tagCol=n.tag==='grudge'?'#ff7b29':n.tag==='heart'?'#ff4fa3':n.tag==='new'?'#35d6e8':n.color;
    const sub=hot?(n.tag==='grudge'?'GRUDGE':n.tag==='heart'?'♥ TALK':'TALK'):(n.tag==='grudge'?'GRUDGE':n.tag==='heart'?'♥':n.tag==='new'?'NEW':null);
    drawTag(n.x,2.08,n.z,n.name.toUpperCase(),tagCol,hot,sub);
  }
  if(HUB.ski){
    const m=HUB.opts&&HUB.opts.me||ME;
    const hot=HUB.near&&HUB.near.kind==='ski';
    drawTag(HUB.ski.x,1.95,HUB.ski.z,'#'+(m.num||40)+' SKI',HUB.opts&&HUB.opts.accent||'#35d6e8',hot,hot?'PAINT':null);
  }
}
