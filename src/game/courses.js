// ---------- Plate One's courses ----------
// The pro tour's seven new courses and its tables (S1 in docs/tour/tech.md). This file is joined straight after core.js,
// so tools/sim.mjs, which reads core.js alone, races exactly the eleven courses it always has.
// Every new course carries pro:true. Free play's course picker and free play's Tour are meant to skip pro courses; that
// skip lives in shell.js (R2), and until it lands these seven show in free play's picker after the eleven old ones.
// Each also carries RA-17's start: [forward, reverse] as a fraction of a lap, where the grid goes once buildCourse reads it
// (docs/race-audit/P17.md). Today's buildCourse ignores it, and every start below is chosen so the course races well
// either way: a real run to turn 1 from the line as it is now, and from the line RA-17 will move it to.

// A row of small round blobs from (x0,y0) to (x1,y1): a quay wall, a pier or a breakwater. buildCourse trims or drops any
// blob that would reach into the lane, so a row laid straight across the course is left with a gap where the lane runs.
function proRow(x0,y0,x1,y1,step,r,top){
  const L=Math.hypot(x1-x0,y1-y0), n=Math.max(1,Math.round(L/step)), out=[];
  for(let i=0;i<=n;i++) out.push([x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,r,top]);
  return out;
}
// the same rows as land, from a list of segments [x0,y0,x1,y1]
function proWalls(segs,step,r,top){return [].concat(...segs.map(q=>proRow(q[0],q[1],q[2],q[3],step,r,top)));}

// Doha: a walled port basin. Quay walls all round and a breakwater across the middle, which the lane passes through twice.
const PRO_QUAY_HARBOUR=[[260,330,3450,330],[3450,330,3450,3750],[3450,3750,260,3750],[260,3750,260,330]], PRO_MOLE_HARBOUR=[[260,1500,3450,1500]];
// Olbia: the old harbour between two long piers, the town quay at the head of it and the gulf open to the south.
const PRO_QUAY_OLBIA=[[330,150,2720,150],[330,150,330,4050],[2720,150,2720,4050]];
// Győr: the quarry lake's shore, a rough rectangle of lawn.
const PRO_SHORE_QUARRY=[[180,160,3700,160],[3700,160,3700,4250],[3700,4250,180,4250],[180,4250,180,160]];
// Miami: the Basin's grandstand stands along its east edge.
const PRO_STAND_BASIN=[[2700,380,2700,2820]];

SITES.push(
  // Doha. The basin is walled in, so the wind chop never runs out: it stands up all race. A long run up the west quay to a
  // fast right at the top, a chicane down through the breakwater gap, then the east basin and home along the south quay.
  {id:'harbour',name:'Doha Harbour',sub:'A walled port basin. Quay walls, a breakwater with two gaps to thread, and a steady chop that has nowhere to go.',
   pro:true,laps:4,chop:.6,swell:null,lane:125,city:true,flora:'palm',start:[0,0],
   ctrl:[[700,2500],[690,1850],[720,1200],[800,930,1.1],[1050,830,1.1],[1400,980],[1850,800],[2080,1200],[1850,1650],[2150,2050],[2700,2000],[3050,2350],[2950,2950],
     [2450,3250],[1950,3050],[1450,3350],[950,3350],[730,3000]],
   land:proWalls(PRO_QUAY_HARBOUR,70,45,0).concat(proWalls(PRO_MOLE_HARBOUR,70,45,0)),quay:PRO_QUAY_HARBOUR.concat(PRO_MOLE_HARBOUR),
   zones:[],marks:[{t:'startboat',f:.012}]},
  // Olbia. Long and narrow between the piers: up the west pier, round the town quay, a slalom down the east side and a
  // hook out at the pier heads where the gulf comes in.
  {id:'olbia',name:'Olbia',sub:'The old harbour between two long piers, Tavolara across the gulf. Calm inside the piers, until the maestrale blows.',
   pro:true,laps:4,chop:.35,swell:null,lane:125,flora:'pine',start:[0,.1],
   ctrl:[[800,3300],[780,2550],[820,1850],[960,1500,1.1],[1350,1380,1.1],[1650,1050],[1950,700,1.2],[2300,850],[2350,1250],[2000,1600],[2150,2050,1.1],[1950,2500],[2250,3000],[2150,3600],
     [1700,3950],[1150,3950],[850,3700]],
   land:proWalls(PRO_QUAY_OLBIA,70,45,0),quay:PRO_QUAY_OLBIA,zones:[[1500,4100,500,.35]],marks:[{t:'startboat',f:.012}]},
  // Győr. A flat quarry lake with lawns all round: no water to hide in, so the race is won in the corners.
  {id:'quarry',name:'Győr Quarry Lake',sub:'A clear quarry lake in the Hungarian plain, lawns and poplars all round. Flat water and tight corners.',
   pro:true,laps:3,chop:.05,swell:null,lane:125,flora:'canopy',start:[0,.94],
   ctrl:[[700,3200],[690,2400],[720,1750],[860,1450,1.1],[1200,1350,1.1],[1350,950],[1650,620],[2000,800],[2100,1150],[1800,1600],[2050,2050],[2650,1950],[2850,1300],[3150,900,1.15],
     [3450,1250],[3300,2200],[3000,3000],[2500,3500],[1900,3350],[1500,3750],[1000,3750],[750,3550]],
   land:proWalls(PRO_SHORE_QUARRY,150,150,1),shoreSegs:PRO_SHORE_QUARRY,zones:[],marks:[{t:'startboat',f:.012}]},
  // Pattaya, at Jomtien Beach: the offshore circuit with the swell taken out and a wind chop instead. The surf variant puts it back.
  {id:'jomtien',name:'Jomtien Beach',sub:'Off the long beach at Jomtien, the sun going down behind the course. Fast legs and doglegs in a stiff wind chop.',
   pro:true,laps:3,chop:.55,swell:null,lane:150,sweep:800,city:true,flora:'palm',start:[0,0],
   ctrl:SITES.find(s=>s.id==='pattaya').ctrl.map((p,i)=>i===3?[990,2295,1.1]:i===15?[1680,2124,1.1]:i===16?[1610,2358,1.1]:p.slice()),
   shore:{x:-140,y0:-400,y1:5600},
   land:[[1530,3375,140,1],[1656,3474,100,1],[1440,3483,85,0]],
   zones:[[792,2790,420,.4],[1602,2358,300,.3]],
   marks:[{t:'pier',x:140,y:2925,x2:560},{t:'startboat',f:.012}],boats:[[.3,.42,-1],[.74,.86,-1]]},
  // Lake Toba, off Balige. A shore course along the south of the caldera, islets off the corners, and the hardest water
  // of the season: a big wind chop on a short, steep swell.
  {id:'toba',name:'Lake Toba',sub:'Along the Balige shore under the caldera walls. A hard wind chop on a short, steep swell, worst in the afternoon.',
   pro:true,laps:3,chop:.75,swell:{a:.4,len:230,c:42,amp:2.4},lane:140,isles:true,flora:'pine',start:[0,0],
   ctrl:[[700,3600],[690,2800],[760,2100],[1080,1720,1.1],[960,1250],[1100,600],[1700,400],[2200,700],[2350,1250],[2900,1450],[3300,1900],[3150,2500],[2600,2600],
     [2200,2950],[2500,3450],[2150,3950],[1500,4050],[1000,3900]],
   shore:{x:-140,y0:-400,y1:4600},
   land:[[2700,2050,140,1],[1650,2750,190,1],[1480,2900,120,0]],
   zones:[[3300,1900,320,.5]],marks:[{t:'startboat',f:.012}]},
  // Miami, the Basin: Sundown Stadium's hairpins and chicanes laid out on the open basin, one grandstand along the east side
  // and the skyline across the bay.
  {id:'basin',name:'The Basin',sub:'The old stadium basin on the bay. One long grandstand, the skyline across the water, hairpins and chicanes.',
   pro:true,laps:4,chop:.25,swell:null,lane:100,city:true,flora:'palm',start:[0,.1],
   ctrl:SITES.find(s=>s.id==='arena').ctrl.map(p=>p.slice()),
   land:proWalls(PRO_STAND_BASIN,70,50,0),quay:PRO_STAND_BASIN,zones:[],marks:[{t:'startboat',f:.012}]},
  // St. Petersburg, the fallback for the home round: Daytona's course off a long pier on a calm bay, no surf, and the
  // slalom opened out.
  {id:'stpete',name:'St. Petersburg',sub:'Off the long pier on Tampa Bay. Daytona\'s course without the surf: a long run out and a wide slalom.',
   pro:true,laps:3,chop:.3,swell:null,lane:150,sweep:900,city:true,flora:'palm',start:[0,0],
   ctrl:[[850,4200],[830,3500],[860,2900],[1130,2450],[830,2000],[1000,1480,1.1],[1400,1080,1.15],[2000,960,1.1],[2580,1230],[2760,1750],[2560,2150,1.1],[2880,2560,1.2],
     [2580,2980,1.1],[2920,3400],[2700,3850],[2150,3700],[1750,4050],[1950,4500],[1500,4800],[1000,4680]],
   shore:{x:-140,y0:-400,y1:5600},
   land:[],zones:[],marks:[{t:'pier',x:140,y:3000,x2:760},{t:'startboat',f:.012}],boats:[[.38,.5,-1]]}
);

// Conditions. variant(site, cond) gives a shallow copy of the site with the condition's fields laid over it, keeping the
// same id so its palette and scenery still resolve. loadSite uses it only when the story sets a condition (HX.cond, R2);
// free play never does, so free play's courses are untouched.
// Chop of .6 or more is rough water (Nico's fear follows it, GDD 6.2).
const VARIANTS={
  harbour:{night:{night:true}},                                                        // the set piece after dark
  olbia:{maestrale:{chop:.8,zones:[[1500,4100,700,.6],[2500,2600,500,.3]]}},
  quarry:{storm:{chop:.6,zones:[[2900,1300,500,.3]]}},
  jomtien:{surf:{swell:{a:.55,len:520,c:70,amp:7.5}}},                                  // pattaya's swell, back in
  toba:{am:{chop:.45,swell:{a:.4,len:230,c:42,amp:1.6}}},                               // before the afternoon wind
  basin:{night:{night:true}},
  havasu:{am:{chop:.3},pm:{chop:.8}},                                                  // Saturday morning's glass, the afternoon wind
  daytona:{break:{chop:.6},                                                            // the riders vote to race the break
    offshore:{chop:.4,swell:{a:3.02,len:640,c:85,amp:8},zones:[]}},                    // moved offshore: no break, a smaller swell
  cayman:{norwester:{zones:[[900,1400,1500,.8],[4300,150,1700,.95],[10000,100,1800,.7]]}}};   // rough west and north coasts
function variant(s,cond){
  const v=cond&&VARIANTS[s.id]&&VARIANTS[s.id][cond];
  return v?Object.assign({},s,v,{cond}):s;
}

// The season, in calendar order (GDD 3, tech.md 3.3). c is the pack code; site the course; laps a moto; motos how many count
// for points; cond the default condition for each moto (null for the course as it is); may the conditions the town's week
// can call instead; grid how moto 1 lines up.
const PRO_TOUR=[
  {c:'doh',site:'harbour',rev:false,laps:4,motos:2,cond:[null,null],may:['night'],grid:'quali'},
  {c:'pat',site:'jomtien',rev:false,laps:3,motos:2,cond:[null,null],may:['surf'],grid:'quali'},
  {c:'cay',site:'cayman',rev:false,laps:1,motos:1,cond:[null],may:['norwester'],grid:'standings'},
  {c:'dab',site:'daytona',rev:false,laps:3,motos:2,cond:['break',null],may:['break','offshore'],grid:'quali'},
  {c:'olb',site:'olbia',rev:false,laps:4,motos:2,cond:[null,null],may:['maestrale'],grid:'quali'},
  {c:'gyr',site:'quarry',rev:false,laps:3,motos:2,cond:[null,null],may:['storm'],grid:'quali'},
  {c:'tob',site:'toba',rev:false,laps:3,motos:2,cond:[null,null],may:['am'],grid:'quali'},
  {c:'mia',site:'basin',rev:false,laps:4,motos:2,cond:[null,null],may:['night'],grid:'quali',alt:'stpete'},
  // Havasu: two Crown motos first (no series points), then motos 3 and 4 for the title
  {c:'hav',site:'havasu',rev:false,laps:3,motos:2,cond:['am','pm'],may:['am','pm'],grid:'quali',crown:2,crownCond:['pm','pm']}];
// Miami's home water, ridden between rounds: the bay and the Basin.
const PRO_HOME={c:'mia',sites:['lagoon','basin']};
// Moto points for a field of twelve (open call 10). Free play's PTS is unchanged.
const PRO_PTS=[25,20,16,13,11,9,7,5,4,3,2,1];
// PROVISIONAL reference lap times in seconds, QREF[site][cond or 'base']: the winner's average lap at pace 1 in a scratch
// run of today's ten-rider sim. Placeholders only, so qualifying has numbers to work with before `sim --qref` exists:
// that tool (R4, after RA-5 and RA-17) measures them properly and overwrites this table.
const QREF={harbour:{base:34.8,night:34.8},olbia:{base:31.5,maestrale:35.4},quarry:{base:44.6,storm:46.8},jomtien:{base:46.2,surf:46.1},
  toba:{base:42.2,am:39.4},basin:{base:35.2,night:35.2},stpete:{base:42.3},havasu:{base:51.7,am:50,pm:56.3},
  daytona:{base:45.6,break:47,offshore:45.1},cayman:{base:143.9,norwester:145.3}};
