(()=>{'use strict';
//<core>
// Course units: 260 units a second (VMAX) reads 79.8 mph, the Sea-Doo 325 flat out with no parts on it.
const DS=16, VMAX=260, MPH=79.8/VMAX, TAU=6.283185307, FRONT=10, BACK=6;
const A0=150, TURN_MAX=1.6, GRIP=360, KLAT=12, ALIGN=1.4, IDLE=14, BRAKE=60, BRAKE_A=90, TRAIL_DT=.07, TRAIL_LIFE=2.4;
// How far outside a turn buoy's centre a rival aims (see aiDrive). It binds where the buoy stands inside the lane or close
// to its edge: in a corner tighter than the lane is wide (Daytona's slalom, Stormhead, Red Rock, Bayou, Pattaya, Havasu)
// and lightly at a few corners elsewhere. Chosen on the 264-race sim set: 48 and 60 still left Daytona's rivals touching
// a slalom buoy 0.8 to 2.8 times a race; 66 keeps every course under 0.5 with the fewest off-course episodes.
const AI_BUOY_GAP=66;
// The slowing a rival plans its corners with (see planThr). BRAKE is more than a ski off the throttle sheds before a
// corner: coasting, a ski loses 27 to 50 units a second each second from 120 to 180 units a second. Planning with 40
// makes a rival roll off earlier, so it does not arrive hot and wash out wide; it costs the winner about 2.3 s a race.
// It is the knob to turn toward BRAKE if Pro feels too easy. The player's throttle aid still plans with BRAKE.
const AI_BRAKE=52;
// What contact between two skis costs (see collide). A touch closing slower than CONTACT_RUB units a second (about 6 mph)
// is a rub and costs nothing. A harder one costs the ski that ran into the other CONTACT_TAKE of the speed it carried in,
// never more than CONTACT_MAX of its speed, once in CONTACT_HOLD seconds. These are first guesses, to be tuned once
// contact has been felt on a phone.
const CONTACT_RUB=20, CONTACT_TAKE=.5, CONTACT_MAX=.3, CONTACT_HOLD=.4;
// A turn buoy left on the wrong side, with the ski passing between it and the inside of the turn, is a missed buoy (see
// flowStep). In a race it costs all the flow and holds the engine to MISS_LIM of its power for MISS_HOLD seconds, a little
// harder than the hold for running off course. It is set so that a cut is slower than going round: with a 1.5 s hold at
// half power, cutting Daytona's slalom from the rivals' line still gained up to 1.8 s a race; with 2 s at .45 every cut
// measured loses at least 1 s. IJSBA closed course penalises a missed buoy at the flag instead; which to use, and how
// hard, is Dustin's call.
const MISS_HOLD=2, MISS_LIM=.45;
// the water has height: GRAV pulls a ski that has left it back down, and a hop smaller than HOP is not worth calling one
const GRAV=150, HOP=24, KICK=10, WAKE_T=1.3;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const angDiff=(a,b)=>{let d=(a-b)%TAU; if(d>Math.PI)d-=TAU; else if(d<-Math.PI)d+=TAU; return d;};
function hash(i,j,k){
  let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,2147483647)|0;
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}

// Rider and craft numbers are multipliers on the shared ski physics.
// name is what shows on the water and in the timing strip; full goes on the results and the podium.
// Full names and race numbers for Vanjae, Vaylon, Garrett, JJ, Chris and Dustin are their real ones; the other numbers and every
// rating are placeholders.
const RACERS=[
  {name:'Vanjae',full:'Vanjae Ramgeet',num:116,launch:1.10,corner:1.06,chopR:1.00,hull:'#ff8a3c',trim:'#06202a'},
  {name:'Vaylon',full:'Vaylon Ramgeet',num:3,launch:1.00,corner:1.12,chopR:.96,hull:'#38c6f4',trim:'#fcfdfb'},
  {name:'Deven',num:27,launch:.96,corner:1.02,chopR:1.12,hull:'#9be23c',trim:'#06202a'},
  {name:'Garrett',full:'Garrett Loftin',num:114,launch:1.06,corner:.98,chopR:1.06,hull:'#a78bfa',trim:'#fcfdfb'},
  {name:'Tory',num:88,launch:1.14,corner:.96,chopR:.98,hull:'#ff4fa3',trim:'#fcfdfb'},
  {name:'Andre',num:31,launch:.98,corner:1.09,chopR:1.02,hull:'#2de0b0',trim:'#06202a'},
  {name:'JJ',full:'JJ McLean',num:45,launch:1.04,corner:1.04,chopR:.99,hull:'#fcfdfb',trim:'#e4392c'},
  {name:'GJ',num:96,launch:.94,corner:1.00,chopR:1.16,hull:'#27343b',trim:'#ffc62a'},
  {name:'Chris',full:'Chris Macclugage',num:46,launch:1.02,corner:1.01,chopR:1.05,hull:'#c98a3e',trim:'#fcfdfb'},
  {name:'Dustin',full:'Dustin Charrier',num:40,launch:1.05,corner:1.05,chopR:1.06,hull:'#1f5fd6',trim:'#ffc62a'}];
for(const r of RACERS) if(!r.full) r.full=r.name;
//<R1 riders>
// The pro tour's field of twelve (docs/tour/tech.md 3.1): the ten above, the player in Dustin's slot (ri 9), and two invented
// rivals appended after them. Their ratings are placeholders that each sum to 3.16, the roster's ceiling (GDD 6.2). craft is
// the machine each rides in a pro field; team shows on the results. aggr is how hard each dives for the inside of a turn
// when the player is alongside (see aiDrive). fear is Nico's: in a moto whose chop is at least fear.chop his turning drops
// by fear.turn (counted as form, inside the cap) and his rough-water rating becomes fear.chopR.
// Camille rides the Sea-Doo 325 (craft 0), not the 350 tech.md 3.1 first gave her: on the 350's twitchy hull (stab .8) her
// rough-water rating was wasted and she averaged 4.1 at pace 1 in `sim --pro`, outside the top four GDD 6.1 asks for; on
// the 325 she averages 3.5, level with Vanjae, whose ratings sum to the same 3.16.
// Free play never uses ri 10 or 11: every free-play path loops over RACERS, and RIDERS[ri] is the same object as RACERS[ri]
// for ri 0 to 9, so free play races exactly as before.
const RIVALS=[
  {name:'Camille',full:'Camille Roux',num:11,launch:1.00,corner:1.04,chopR:1.12,hull:'#c9ced6',trim:'#0e4d64',craft:0,team:'Northwake',aggr:.3},
  {name:'Nico',full:'Nico Altamar',num:7,launch:1.14,corner:1.06,chopR:.96,hull:'#c8102e',trim:'#eef1f4',craft:2,team:'Altamar Racing',aggr:.75,
   fear:{chop:.6,turn:-.02,chopR:.92}}];
const RIDERS=RACERS.concat(RIVALS);
const RIDER_ID=['vanjae','vaylon','deven','garrett','tory','andre','jj','gj','chris','dustin','camille','nico'];
const RIDER_REAL=[1,1,1,1,1,1,1,1,1,1,0,0];
// The third grid row of a twelve-rider field, four path points behind BACK.
const BACK2=2;
// A landing that takes more than HARD_LAND units a second off a ski is a hard landing (W.ev 'land', read by tele.js as a
// possible crash). The most a landing can take is 14% of the speed. Measured with `sim --pro --crash` (Dec 1 2026): the
// median landing takes 6, one in a hundred 31; about one landing in a thousand takes more than 35, none at all at paces 0
// and .5, and at pace 1 about two a moto across the field of twelve, nearly all at Toba and Daytona.
const HARD_LAND=35;
// Story form on a ski, capped at FORM_CAP summed across top, turn and launch: past it all three are scaled down together
// (tech.md 0.2). mode 'axis' caps each axis on its own instead (rules.capMode).
const FORM_CAP=.02;
function capForm(f,mode){
  const o={top:+(f&&f.top)||0,turn:+(f&&f.turn)||0,launch:+(f&&f.launch)||0};
  if(mode==='axis'){for(const k in o) o[k]=clamp(o[k],-FORM_CAP,FORM_CAP); return o;}
  const sum=Math.abs(o.top)+Math.abs(o.turn)+Math.abs(o.launch);
  if(sum>FORM_CAP) for(const k in o) o[k]*=FORM_CAP/sum;
  return o;
}
// A per-rider option given either by ri or by id ('nico').
function byRider(m,ri){return m?(m[ri]!==undefined?m[ri]:m[RIDER_ID[ri]]):undefined;}
//</R1 riders>
const CRAFTS=[
  {name:'Sea-Doo 325',top:1.00,acc:1.07,turn:1.06,stab:.97,sh:{L:21,S:18,B:7.7,bow:13,seat:14,deck:0,mark:1}},
  {name:'Sea-Doo 350',top:1.04,acc:1.12,turn:.93,stab:.8,sh:{L:22.5,S:18,B:7.8,bow:11,seat:13,deck:0,mark:2}},
  {name:'Yamaha GP1800',top:.985,acc:1.08,turn:1.18,stab:.84,sh:{L:21,S:18.4,B:7.6,bow:12,seat:11,deck:0,mark:0}},
  {name:'Yamaha FX SVHO',top:1.01,acc:1.0,turn:.96,stab:1.2,sh:{L:22.5,S:19.6,B:7.9,bow:14,seat:19,deck:4,mark:3}},
  {name:'Kawasaki Ultra',top:1.03,acc:.97,turn:.93,stab:1.32,sh:{L:23,S:19.5,B:7.8,bow:16,seat:19,deck:5.5,mark:4}}];
// ---------- the garage ----------
// Parts come in three levels. fx is what one level adds, in percent, to top speed, acceleration, launch, turning and rough-water hookup.
const PARTS=[
  {name:'ECU reflash',by:'Dean Strong',note:'Limiter off, more boost and timing, tuned to your specs',fx:[1.2,1.2,0,0,0],cost:[1200,2600,4800]},
  {name:'Intake and intercooler',note:'A cooler, denser charge',fx:[.4,1.2,0,0,0],cost:[900,2000,3800]},
  {name:'Exhaust',note:'Free-flow pipe',fx:[.6,.6,0,0,0],cost:[700,1600,3000]},
  {name:'Supercharger wheel',note:'More boost, and it wears faster',fx:[.8,1.5,0,0,0],cost:[1500,3200,6000]},
  {name:'Valve train',note:'Springs and retainers, for more revs',fx:[.6,0,0,0,0],cost:[800,1800,3400]},
  {name:'Impeller and pump',note:'Bites harder off the line',fx:[0,.8,3,0,0],cost:[700,1500,2800]},
  {name:'Intake grate',note:'Keeps the pump fed in rough water',fx:[0,0,1,0,4],cost:[400,900,1700]},
  {name:'Handling kit',note:'Sponsons, ride plate and bars',fx:[0,0,0,2.5,2],cost:[600,1400,2600]}];
// Setup costs nothing and every setting is a trade. Five positions, -2 to 2; fx is what one step toward the right-hand end does.
// The right setup depends on the water: the launch end of the pitch pays on the hairpin courses and the top-speed end on the
// open ones; trim toward rough water pays in a chop and costs on flat water.
const TUNE=[
  {name:'Impeller pitch',lo:'Launch',hi:'Top speed',fx:[.4,-2.5,-4,0,0]},
  {name:'Sponson depth',lo:'Top speed',hi:'Turning',fx:[-.4,0,0,1.6,0]},
  {name:'Trim',lo:'Top speed',hi:'Rough water',fx:[-.3,0,0,0,6]}];
// Trim toward rough water also settles the hull. Each step toward that end raises what it takes for a wave top to throw the
// ski off the water by CALM, and softens the speed lost on landing by the square of that; each step toward top speed does the
// opposite. Only the player's ski has a setup, so rivals and patrols keep calm 1 and ride as before. CALM is a dial: .015
// splits the courses about evenly between the two ends, .025 or more makes rough trim win on most of them.
const CALM=.015;
const WEAR=['Engine','Supercharger','Pump'], BARE=.95;
// what a build is worth: a ski with no parts is a little down on today's race pace, a full one well up on it
function garageMod(levels,setup,wear){
  const m=[BARE,1,1,1,1];
  PARTS.forEach((p,i)=>{const l=levels?levels[i]||0:0; for(let k=0;k<5;k++) m[k]*=1+p.fx[k]*l/100;});
  if(setup) TUNE.forEach((t,i)=>{const v=setup[i]||0; for(let k=0;k<5;k++) m[k]*=1+t.fx[k]*v/100;});
  if(wear){
    // a tired engine is down on top speed, a tired supercharger on acceleration, a worn pump on launch and hookup
    const d=c=>c<60?(60-c)/60*.06:0;
    m[0]*=1-d(wear[0]); m[1]*=1-d(wear[1]); m[2]*=1-1.5*d(wear[2]); m[4]*=1-d(wear[2]);
  }
  return {top:m[0],acc:m[1],launch:m[2],turn:m[3],stab:m[4],calm:1+CALM*(setup?setup[2]||0:0)};
}
const NOMOD={top:1,acc:1,launch:1,turn:1,stab:1,calm:1};

// Rival pace runs from 0 to 1. The named levels are points on that scale; Auto moves along it after every race.
const LEVELS=[{name:'Easy',pace:.12},{name:'Medium',pace:.5},{name:'Hard',pace:.78},{name:'Pro',pace:1}];
// top: straight-line speed. skill: how hard they corner. line: how far they cut to the inside of a turn.
// ease: how much a rival well ahead of the player backs off. push: how much one behind is spurred on.
// A rival never has more engine than the same machine would give the player at full flow. Up to about pace .69 it has
// less than the bare machine; from there to Hard it has the same; over the last stretch to Pro it gains FLOW_TOP, what
// five buoys of flow give the player (1.5% each, see stepSki), so a Pro rival rides as if it never dropped its flow. What
// makes Pro harder than that is cornering: PRO_SKILL (how hard they plan their corners) and PRO_GRIP (how much more grip
// than you), both reached at Pro. They are first guesses, to be set once Dustin has played a few Pro races on his phone.
// Measured on Dec 1 2026 with a strong synthetic player at Pro on the same Stock-class machine, 20 races: grip .07 with
// skill .09 gives 2 wins and 15 podiums; grip .04 with skill .15 gives 5 wins and 16; grip .02 with skill .12 gives 6
// wins and 16. Both of the others are easier, so a harder Pro needs more of one or both.
const FLOW_TOP=.075, PRO_SKILL=.13, PRO_GRIP=.10;
function rivalSpec(p){
  p=clamp(p,0,1);
  const x=Math.max(0,p-.78)/.22;                                  // the last stretch of the scale, up to Pro, climbs more steeply
  return {top:Math.min(1,.92+.135*p)+FLOW_TOP*x,skill:.86+.304*p+PRO_SKILL*x,line:.84*p+.1*x,ease:.025*(1-p),push:.04+.035*p+.02*x,grip:1+PRO_GRIP*x};
}
// The patrol skis in a run from the law keep the rivals' old scale, which has a little more engine than the player's
// machine from about pace .69 up. The chase was tuned on it (tools/chase.mjs), so it stays as it was.
function patrolSpec(p){
  p=clamp(p,0,1);
  const x=Math.max(0,p-.78)/.22;
  return {top:.9+.144*p+.045*x,skill:.82+.304*p+.09*x,line:.8*p+.1*x,ease:.06*(1-p),push:.03+.03*p+.015*x,grip:1+.07*x};
}
const SITES=[
  // A closed course in the IJSBA mould: a long run to a wide first turn, then hairpins and two buoy slaloms too wide to straight-line.
  {id:'havasu',name:'Lake Havasu',sub:'Closed course off the beach. A long holeshot, four hairpins and two buoy slaloms, in a steady chop.',laps:3,chop:.6,swell:null,lane:112,
   ctrl:[[504,2970],[486,2250],[495,1575],[518,1035,1.2],[585,792,1.25],[720,711,1.25],[855,792,1.15],[909,1035],[1048,1350,.92],[752,1692,.92],[1048,2034,.92],[752,2376,.92],[909,2655],
     [972,2880],[1161,2979],[1350,2880],[1404,2655],[1404,2340],[1611,1962,.92],[1431,1584,.92],[1476,1260],[1548,1026],[1737,936],[1926,1026],[1998,1260],
     [2156,1575,.92],[1858,1917,.92],[2156,2259,.92],[1858,2601,.92],[1989,2925],[1890,3285],[1530,3465],[990,3492],[684,3420],[531,3204]],
   shore:{x:-70,y0:-600,y1:5000},
   land:[[2655,1890,150,1],[2763,2007,100,0],[1710,432,130,1],[1827,513,90,0]],
   zones:[[1260,3474,280,.6]],
   marks:[{t:'tower',x:150,y:2745},{t:'light',x:2655,y:1890}],boats:[[.5,.62,-1],[.68,.8,-1]]},
  // An offshore circuit after the AquaX enduro courses: fast legs broken by doglegs, a notch back toward the beach, surf along the shore.
  {id:'pattaya',name:'Pattaya Bay',sub:'Offshore circuit. Fast legs broken by doglegs under a rolling swell, with surf along the beach.',laps:3,chop:.5,swell:{a:.55,len:520,c:70,amp:7.5},lane:150,sweep:800,
   ctrl:[[810,3870],[774,3240],[792,2700],[1044,2295],[738,1890],[810,1350],[972,837,1.15],[1386,558,1.2],[1845,738],[2250,486],[2664,774],[2799,1260],[2754,1665],[2385,1944],[1935,1962],[1647,2124],[1557,2358],[1647,2592],
     [1935,2736],[2430,2718],[2835,2970],[2970,3465],[2565,3915],[2070,3825],[1620,4230],[1080,4320]],
   shore:{x:-140,y0:-400,y1:5600},
   land:[[1530,3375,140,1],[1656,3474,100,1],[1440,3483,85,0]],
   zones:[[792,2790,420,.4],[1602,2358,300,.3]],
   marks:[{t:'pier',x:140,y:2925,x2:560},{t:'startboat',f:.012}],boats:[[.3,.42,-1],[.74,.86,-1]]},
  // A river sprint: meanders that double back, a narrow cut, a wide lake bend and a timber bridge.
  {id:'bayou',name:'Blackwater Bayou',sub:'A river between mud banks. Flat water, tight meanders, a narrow cut and a bridge to run under.',laps:3,chop:0,swell:null,lane:110,banks:true,
   ctrl:[[600,3000],[600,2400],[570,1900],[790,1460],[450,1010],[780,500],[1380,380],[1850,680],[1700,1150,.84],[2100,1500,.84],[2600,1250],[3000,1480],[3430,1250,1.2],[3660,1750,1.25],[3380,2300,1.2],[2850,2480],[2500,2850],[2000,2550],[1620,2800],[1500,3300],[1150,3680],[780,3560]],
   land:[],marks:[{t:'bridge',f:.705}]},
  // A canyon run: a twisting squeeze between sandstone walls, out through a stone arch, then a slalom among the buttes.
  {id:'redrock',name:'Red Rock Reservoir',sub:'High-desert reservoir. A twisting canyon, a stone arch, then a slalom among the buttes in a wind chop.',laps:3,chop:.7,swell:null,lane:122,rocks:true,
   ctrl:[[720,2970],[702,2385],[810,1890,.8],[576,1440,.8],[864,1008,.8],[621,576,.8],[972,270],[1530,306],[1980,612],[1845,1080],[2250,1368],[2025,1782],[2430,2070],[2880,1917],[3204,2295],[3060,2790],[3258,3240],[2790,3510],[2340,3276],[1890,3555],[1440,3276],[1062,3537]],
   land:[],zones:[[972,270,260,.55],[3105,3015,320,.45]],
   marks:[{t:'arch',f:.262}]},
  // An ocean race off an Atlantic beach: out through the surf, a slalom offshore across a big swell, and back in with it behind you.
  {id:'daytona',name:'Daytona Beach',sub:'Atlantic surf race. Out through the break, a slalom across a big swell offshore, and back in with it behind you.',laps:3,chop:.35,ocean:true,city:true,
   swell:{a:3.02,len:640,c:85,amp:14},swell2:{a:2.2,len:330,c:55,amp:4},lane:150,sweep:900,
   ctrl:[[850,4200],[830,3500],[860,2900],[1130,2450],[830,2000],[1000,1480,1.1],[1400,1080,1.15],[2000,960,1.1],[2580,1230],[2780,1750],[2480,2150],[2960,2560],[2520,2980],[2980,3400],[2700,3850],[2150,3700],[1750,4050],[1950,4500],[1500,4800],[1000,4680]],
   shore:{x:-140,y0:-400,y1:5600},
   land:[],zones:[[870,2900,460,.3]],
   marks:[{t:'pier',x:140,y:3000,x2:560},{t:'startboat',f:.012}],boats:[[.38,.5,-1]]},
  // The biggest water of the six: a course threaded between sea stacks off a headland, with a long ocean swell and a second one crossing it.
  {id:'stormhead',name:'Stormhead Rocks',sub:'Open ocean off a headland. The biggest swell of the six, a cross sea, and a course threaded between sea stacks.',laps:3,chop:.4,ocean:true,rocks:true,
   swell:{a:2.5,len:760,c:95,amp:17},swell2:{a:.9,len:360,c:60,amp:5},lane:150,sweep:700,
   ctrl:[[800,3400],[780,2700],[950,2050],[700,1450],[1000,850],[1550,450],[2250,600],[2700,1100],[2420,1600],[2800,2100],[3300,1900],[3700,2400],[3500,3000],[3000,3300],[2500,3000],[2000,3400],[2300,3900],[1700,4150],[1200,3950]],
   land:[[1750,2050,150,1]],zones:[[2250,600,300,.25]],
   marks:[{t:'light',x:1750,y:2050}]},
  // Stadium watercross: a small pond inside a bowl of grandstands, raced at sundown under the lights. Hairpins and chicanes, no straight worth the name.
  {id:'arena',name:'Sundown Stadium',sub:'Stadium watercross at sundown. A tight pond course of hairpins and chicanes inside the grandstands.',laps:4,chop:.25,swell:null,lane:100,bowl:true,
   ctrl:[[600,2250],[600,1800],[620,1300],[700,850,1.1],[950,640,1.15],[1200,790,1.1],[1250,1150],[1060,1450,.9],[1300,1750,.9],[1560,1520],[1620,1080],[1780,720],[2060,650],[2260,860],
     [2220,1250],[2420,1600,.9],[2180,1950,.9],[2360,2280],[2120,2540],[1720,2470],[1380,2250],[1040,2470],[760,2520]],
   land:[],zones:[],marks:[{t:'startboat',f:.012}]},
  // An alpine lake: granite islands under pines, a gap between two of them, and snow on the peaks all round. Wind chop off the glacier.
  // Run in reverse, the line moves 5% of a lap on, off the corner at the first control point, so the field runs about 260 m
  // to the first corner that needs a lift (start, read by buildCourse). Forward keeps its line: no start point gives that
  // lap a real first turn.
  {id:'glacier',name:'Glacier Lake',sub:'Alpine lake under snowy peaks. Granite islands, a narrow gap between two of them, and an icy wind chop.',laps:3,chop:.6,swell:null,lane:130,isles:true,start:[0,.05],
   ctrl:[[700,3600],[680,2900],[760,2200],[1000,1600,.8],[860,1100,.8],[1100,560],[1700,400],[2200,700],[2350,1250],[2900,1450],[3300,1900],[3150,2500],[2600,2600,.85],[2200,2950,.85],[2500,3450],[2150,3950],[1500,4050],[1000,3900]],
   land:[[1650,1250,170,1],[1530,1420,110,0],[2700,2050,140,1],[1650,2750,190,1],[1480,2900,120,0],[1750,3350,130,1]],
   zones:[[3300,1900,320,.5]],marks:[{t:'startboat',f:.012}]},
  // A tropical lagoon: white-sand islands with palms, a reef channel, and huts on stilts over the water.
  {id:'lagoon',name:'Coral Lagoon',sub:'Turquoise lagoon between palm islands. A reef channel, huts over the water and a gentle swell.',laps:3,chop:.3,swell:{a:1.2,len:420,c:55,amp:3.5},lane:140,isles:true,sweep:700,
   ctrl:[[800,3800],[760,3100],[800,2400],[1150,1900],[900,1350],[1200,750],[1850,520],[2350,850],[2250,1400,.82],[2650,1800,.82],[3200,1700],[3500,2200],[3150,2850],[2600,3000],[2200,3450],[2550,3950],[2100,4400],[1400,4350]],
   land:[[1700,1300,180,1],[1550,1470,120,0],[2750,2450,170,1],[1600,3300,200,1],[1450,3480,130,0]],
   zones:[[3500,2200,300,.35]],marks:[{t:'huts',x:3050,y:3500},{t:'startboat',f:.012}],boats:[[.45,.6,1]]},
  // A city river loop: stone quays and parkland, a skyline on every side, and two steel bridges to run under.
  // In reverse the line moves 5.4% of a lap on, off the corner at the first control point, for about 210 m to the first
  // corner that needs a lift. Forward stays where it is, because the city's runs on this river go forward.
  {id:'river',name:'Riverfront',sub:'A city river loop between stone quays and parkland, under two steel bridges and a skyline.',laps:3,chop:.2,swell:null,lane:115,banks:true,start:[0,.054],
   ctrl:[[650,3300],[640,2600],[520,2000],[800,1450],[640,950],[1000,450],[1700,380],[2200,700],[2250,1250,.85],[2700,1550,.85],[3250,1400],[3550,1850],[3300,2400],[2750,2500],[2450,2950],[2700,3450],[2250,3900],[1500,3850],[1050,3650]],
   land:[],marks:[{t:'bridge',f:.36,steel:true},{t:'bridge',f:.83,steel:true}]},
  // After the real Jet Around Cayman: one lap of Grand Cayman, clockwise, from Seven Mile Public Beach heading north. Calm in
  // the lee of the west coast; big swell off the north coast past Stingray City; the roughest water at East End; heavy seas
  // off Pedro on the way home. The island is flat, so it is low land and palms. Its shape is drawn freehand and the length
  // is chosen for a phone race of about three minutes, not to scale.
  {id:'cayman',name:'Jet Around Cayman',sub:'Once around Grand Cayman. Calm off Seven Mile Beach, big swell on the north coast, the roughest water at East End.',
   laps:1,chop:.3,ocean:true,lane:150,sweep:1100,
   swell:{a:2.79,len:700,c:90,amp:6},swell2:{a:2.2,len:340,c:58,amp:2.5},
   ctrl:[[650,3600],[620,2800],[650,1900],[750,1000],[1050,300],[1800,50],[2700,150],[4000,100],[5200,150],[6400,100],[8000,50],[10000,100],[12000,250],
     [14000,400],[15800,700],[17000,1300],[17600,2200],[17300,3300],[16000,3850],[14000,3950],[12000,4200],[10000,4500],[8200,4900],[6600,5450],[5600,5900],
     [4200,6050],[2800,6150],[1600,6050],[900,5400],[680,4500]],
   // the island as an outline, filled with land when the course is built; the North Sound is the bay left open on the north side
   island:[[1400,5300],[1250,4300],[1200,3200],[1250,2100],[1350,1200],[1550,750],[2050,700],[2400,1100],[2450,2000],[2550,2900],[3100,3350],[4200,3500],[5200,3350],
     [5800,2800],[5950,1800],[6150,900],[7500,650],[9500,700],[11500,850],[13500,1000],[15200,1300],[16400,1800],[16900,2400],[16600,3000],[15200,3200],[13000,3350],
     [11000,3600],[9000,3900],[7200,4300],[5800,4850],[4200,5250],[2800,5450],[1900,5450]],
   beach:{x:1250,y0:2700,y1:4500},
   land:[],zones:[[4300,150,1500,.55],[17300,2300,1700,.95],[6100,5650,1500,.7]],
   // checkpoints called out as you pass them, with the time so far
   cps:[[900,700,'West Bay'],[3800,100,'Stingray City'],[8000,50,'North Side'],[17600,2200,'East End'],[11000,4350,'Bodden Town'],[5600,5900,'Pedro'],[1600,6050,'George Town']],
   marks:[{t:'startboat',f:.012},{t:'light',x:16700,y:2400},{t:'tower',x:1320,y:3300}],boats:[[.3,.38,-1],[.86,.92,-1]]}];

function buildCourse(site,rev){
  const CTRL=rev?[site.ctrl[0]].concat(site.ctrl.slice(1).reverse()):site.ctrl, n=CTRL.length, raw=[], lane=site.lane;
  for(let i=0;i<n;i++){
    const a=CTRL[(i-1+n)%n], b=CTRL[i], c=CTRL[(i+1)%n], d=CTRL[(i+2)%n];
    for(let k=0;k<40;k++){
      const t=k/40, t2=t*t, t3=t2*t;
      raw.push({
        x:.5*(2*b[0]+(-a[0]+c[0])*t+(2*a[0]-5*b[0]+4*c[0]-d[0])*t2+(-a[0]+3*b[0]-3*c[0]+d[0])*t3),
        y:.5*(2*b[1]+(-a[1]+c[1])*t+(2*a[1]-5*b[1]+4*c[1]-d[1])*t2+(-a[1]+3*b[1]-3*c[1]+d[1])*t3),
        w:(b[2]||1)+((c[2]||1)-(b[2]||1))*t2*(3-2*t)});                        // the lane can squeeze and open out: a third number on a control point scales its width there
    }
  }
  const m=raw.length, cum=[0];
  for(let i=0;i<m;i++){const p=raw[i], q=raw[(i+1)%m]; cum.push(cum[i]+Math.hypot(q.x-p.x,q.y-p.y));}
  const L=cum[m], N=Math.round(L/DS), path=[];
  let seg=0;
  for(let j=0;j<N;j++){
    const s=j*L/N;
    while(seg<m-1&&cum[seg+1]<s) seg++;
    const p=raw[seg], q=raw[(seg+1)%m], f=(s-cum[seg])/((cum[seg+1]-cum[seg])||1);
    path.push({x:p.x+(q.x-p.x)*f, y:p.y+(q.y-p.y)*f, w:lane*(p.w+(q.w-p.w)*f), c:0});
  }
  for(let j=0;j<N;j++){
    const a=path[(j-1+N)%N], c=path[(j+1)%N], p=path[j];
    const tx=c.x-a.x, ty=c.y-a.y, l=Math.hypot(tx,ty)||1;
    p.tx=tx/l; p.ty=ty/l; p.h=Math.atan2(ty,tx);
  }
  // curvature, positive = right turn (screen y points down)
  for(let j=0;j<N;j++) path[j].k=angDiff(path[(j+1)%N].h,path[(j-1+N)%N].h)/(2*L/N);
  // corners: where the smoothed curvature peaks. Each gets a turn buoy on the inside edge of the lane.
  const ks=path.map((p,j)=>{let a=0; for(let q=-4;q<=4;q++) a+=path[(j+q+N)%N].k; return a/9;}), turns=[];
  for(let j=0;j<N;j++) path[j].ks=ks[j];
  for(let j=0;j<N;j++){
    const a=Math.abs(ks[j]); if(a<1/(site.sweep||560)) continue;
    let peak=true;
    for(let q=-14;q<=14&&peak;q++) if(q&&Math.abs(ks[(j+q+N)%N])>=a&&(Math.abs(ks[(j+q+N)%N])>a||q<0)) peak=false;
    if(!peak) continue;
    const p=path[j], right=ks[j]>0, sg=right?1:-1, d=Math.min(p.w+8,.8/a);
    turns.push({idx:j,right,k:a,d,x:p.x-p.ty*sg*d,y:p.y+p.tx*sg*d,wob:0});
    // the points round a turn know which way it goes (c) and how far from the centre line its buoy stands (bd)
    for(let q=-9;q<=9;q++){const r=path[(j+q+N)%N]; r.c=sg; r.bd=d;}
  }

  // terrain: every land mass is a cluster of round blobs, and none of it may reach into the lane
  const land=[];
  const fit=(x,y,r,top,keep)=>{
    let d2=1e18;
    for(let q=0;q<N;q+=2){const a=path[q], e=Math.hypot(a.x-x,a.y-y)-a.w; if(e<d2) d2=e;}
    const room=d2-26;
    if(room<r){if(!keep||room<30) return false; r=room;}
    land.push({x,y,r,top}); return true;
  };
  for(const b of site.land) fit(b[0],b[1],b[2],b[3],true);
  if(site.shore){
    const sh=site.shore; let q=0;
    for(let y=sh.y0;y<=sh.y1;y+=190){
      q++;
      fit(sh.x+(hash(q,1,5)-.5)*70,y,280,0,true);
      fit(sh.x-400,y+95,340,hash(q,2,5)>.5?1:0,true);
      fit(sh.x-860,y,420,1,true);
    }
  }
  if(site.banks){
    for(let j=0;j<N;j+=4) for(const sd of [-1,1]){
      const p=path[j], r=105+hash(j,sd,9)*35, off=r+p.w+34+hash(j,sd,11)*20;
      fit(p.x-p.ty*sd*off,p.y+p.tx*sd*off,r,1,false);
    }
  }
  if(site.island){
    // a big island: round blobs on a grid inside its outline, beach at the edge and higher, greener ground inland
    const poly=site.island, inside=(x,y)=>{let c=false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i], b=poly[j]; if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) c=!c;} return c;};
    const edge=(x,y)=>{let d=1e18; for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[j], b=poly[i], ex=b[0]-a[0], ey=b[1]-a[1], t=clamp(((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey),0,1); d=Math.min(d,Math.hypot(a[0]+ex*t-x,a[1]+ey*t-y));} return d;};
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const q of poly){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
    let k=0;
    for(let y=y0;y<=y1;y+=330) for(let x=x0;x<=x1;x+=330){
      k++; const jx=x+(hash(k,1,81)-.5)*120, jy=y+(hash(k,2,81)-.5)*120; if(!inside(jx,jy)) continue;
      const e=edge(jx,jy); fit(jx,jy,Math.min(300,e+170),e>420?1:0,false);
    }
    // the coastline itself, so the island ends in a clean beach rather than a row of bumps
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[j], b=poly[i], l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      for(let t=0;t<l;t+=150) fit(a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l,170,0,false);
    }
  }
  if(site.rocks||site.isles){
    // islands: one inside each corner, then a scatter
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const p of path){if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;}
    turns.forEach((t,i)=>{
      const p=path[t.idx], sg=t.right?1:-1, r=78+hash(i,3,51)*52;
      for(let d=p.w+r+40;d<p.w+r+520;d+=36){
        const x=p.x-p.ty*sg*d, y=p.y+p.tx*sg*d;
        if(fit(x,y,r,1,false)){
          const a=hash(i,4,51)*TAU;
          fit(x+Math.cos(a)*r*.95,y+Math.sin(a)*r*.95,r*.62,0,false);
          fit(x-Math.cos(a)*r*.8,y-Math.sin(a)*r*.8,r*.5,1,false);
          break;
        }
      }
    });
    // where the lane squeezes, walls stand close on both sides: a canyon
    for(let j=0;j<N;j+=6) if(path[j].w<lane*.84) for(const sd of [-1,1]){
      const p=path[j], r=120+hash(j,sd,57)*50, off=r+p.w+30;
      fit(p.x-p.ty*sd*off,p.y+p.tx*sd*off,r,1,false);
    }
    for(let k=0;k<(site.isles?30:46);k++) fit(x0-420+hash(k,1,61)*(x1-x0+840),y0-420+hash(k,2,61)*(y1-y0+840),34+hash(k,3,61)*64,hash(k,4,61)>.45?1:0,false);
  }
  if(site.bowl){
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const p of path){if(p.x-p.w<x0)x0=p.x-p.w;if(p.x+p.w>x1)x1=p.x+p.w;if(p.y-p.w<y0)y0=p.y-p.w;if(p.y+p.w>y1)y1=p.y+p.w;}
    x0-=200; y0-=200; x1+=200; y1+=200;
    const wall=(x,y)=>land.push({x,y,r:60,top:0,obj:true});
    for(let x=x0;x<=x1;x+=90){wall(x,y0-60); wall(x,y1+60);}
    for(let y=y0;y<=y1;y+=90){wall(x0-60,y); wall(x1+60,y);}
    site.bowlBox=[x0,y0,x1,y1];
  }
  // The start line can sit anywhere on the lap: a site's start:[forward, reverse] is a fraction of the lap from the first
  // control point. The path and its turns are turned round so that index 0 is the line. This comes after all the land is
  // placed, on the unturned path, so the scenery and the banks stay exactly where they were.
  const so=((Math.round(((site.start&&site.start[rev?1:0])||0)*N)%N)+N)%N;
  if(so){
    const r=path.slice(so).concat(path.slice(0,so)); path.length=0; for(const p of r) path.push(p);
    for(const t of turns) t.idx=(t.idx-so+N)%N;
    turns.sort((a,b)=>a.idx-b.idx);                                     // gridUp finds the first buoy ahead of the grid by this order
  }
  const marks=(site.marks||[]).map(m=>{
    if(m.f==null) return Object.assign({idx:-1,h:0,w:0},m);
    // Bridges and arches keep their place on the water. So does the start boat, unless the line has moved: then it goes
    // beside the new grid. (Left where it was, it would lie far down the lap; moved on a reverse course whose line has not
    // moved, such as the lagoon's night runs, it would come within a few feet of an island.)
    const idx=m.t==='startboat'&&so?Math.round(m.f*N)%N:((Math.round((rev?1-m.f:m.f)*N)-so)%N+N)%N, p=path[idx], o={t:m.t,idx,x:p.x,y:p.y,h:p.h,w:p.w,steel:!!m.steel};
    if(m.t==='bridge'||m.t==='arch') for(const sd of [-1,1]) land.push({x:p.x-p.ty*sd*(p.w+34),y:p.y+p.tx*sd*(p.w+34),r:20,top:0,obj:true});
    return o;
  });
  // checkpoints: the point on the course nearest each named place
  const cps=(site.cps||[]).map(c=>{let bi=0,bd=1e18; for(let j=0;j<N;j++){const d=(path[j].x-c[0])**2+(path[j].y-c[1])**2; if(d<bd){bd=d; bi=j;}} return {idx:bi,name:c[2]};});
  if(rev) cps.reverse();
  if(so) cps.sort((a,b)=>a.idx-b.idx);                                  // they are met in lap order from the moved line
  return {path,N,L,turns,land,marks,cps,zones:site.zones||[]};
}

// The water surface is a handful of travelling waves. Each is [kx, ky, speed in radians a second, height, phase, share felt by a hull]:
// the swell and the big wind chop are ridden in full, the small ripples are mostly for the eye.
function makeWaves(site){
  const w=[], c=site.chop, sw=site.swell, s2=site.swell2, add=(ang,len,spd,amp,ph,feel)=>{const k=TAU/len; w.push([Math.cos(ang)*k,Math.sin(ang)*k,k*spd,amp,ph,feel]);};
  if(sw) add(sw.a,sw.len,sw.c,sw.amp||6,0,1);
  add(.9,150,38,.5+3.4*c,1.3,.7);
  add(2.3,88,30,.35+2.4*c,4.1,.55);
  if(s2) add(s2.a,s2.len,s2.c,s2.amp,2.2,1); else add(-.6,52,24,.25+1.2*c,2.2,.2);
  return w;
}
function waveH(x,y,t,waves,felt,zones){
  let h=0;
  for(const w of waves) h+=(felt?w[5]:1)*w[3]*Math.sin(w[0]*x+w[1]*y-w[2]*t+w[4]);
  // rough patches: the same waves, standing taller round a spot
  if(zones) for(const z of zones){const dx=x-z[0], dy=y-z[1], d=(dx*dx+dy*dy)/(z[2]*z[2]); if(d<6) h*=1+z[3]*Math.exp(-d);}
  return h;
}
function makeWorld(site,rev){
  const C=buildCourse(site,rev), sw=site.swell;
  return {site,rev:!!rev,path:C.path,N:C.N,L:C.L,turns:C.turns,land:C.land,marks:C.marks,cps:C.cps,skis:[],pl:null,t:0,go:false,laps:site.laps,
    env:{chop:site.chop,swell:sw,ux:sw?Math.cos(sw.a):1,uy:sw?Math.sin(sw.a):0,t:0,waves:makeWaves(site),zones:C.zones.length?C.zones:null}};
}

function makeSki(ri,ci,me,p,grid,laneT,idx,lv,md){
  const r=RIDERS[ri], c=CRAFTS[ci]; md=md||NOMOD;
  return {name:r.name,full:r.full,num:r.num,craft:c.name,hull:r.hull,trim:r.trim,sh:c.sh,ri,me,ai:!me,
    x:p.x-p.ty*grid,y:p.y+p.tx*grid,h:p.h,vx:0,vy:0,v:0,steer:0,thr:0,brk:0,slip:0,rough:0,lean:0,rpm:1800,
    z:0,vz:0,hw:null,hv0:0,air:0,kick:0,land:0,crook:0,lands:0,soft:0,wakeR:0,wakeCd:0,hops:0,
    top:VMAX*c.top*md.top*(me?1:lv.top),acc:c.acc*md.acc*(me?1:lv.top),launch:r.launch*md.launch,turn:c.turn*r.corner*md.turn*(me?1:lv.grip),stab:c.stab*r.chopR*md.stab,calm:md.calm||1,
    // room: how far the pack effect (band) may lift a rival's top end, so that on a straight it is never faster than the
    // player at full flow on the same machine. At Pro it is 0, and a rival behind catches up only by cornering harder.
    room:me?9:Math.max(0,(1+FLOW_TOP)/lv.top-1),
    skill:me?1:lv.skill,ease:me?0:lv.ease,push:me?0:lv.push,line:me?0:lv.line,band:0,flow:0,lim:1,
    hold:me?.1:.12+Math.max(0,1.16-r.launch)*.8+Math.max(0,1-lv.skill)*.3,seed:ri*1.7,
    idx,lap:0,off:grid,out:0,wrong:0,stuck:0,resc:0,fin:null,bump:0,hc:0,beach:0,tn:0,tl:0,clean:true,ta:null,miss:0,
    laneNow:grid,laneT,dodge:0,bobble:0,sec:-1,trail:[],trailT:0};
}

// line the field up just past the start line: five on the front row with the player, five behind
// order: optional, the riders in the order they finished the last moto; the grid is then lined up in that order,
// the front row first. Without it the player starts on the front row and the rest fill in round them.
function gridUp(W,pr,pc,pace,pm,rm,order,o){
  if(o) return gridPro(W,pr,pc,pace,pm,rm,order,o);
  const sw=W.path[FRONT].w, k=Math.min(1,(sw-38)/147), front=[-112,56,0,112], back=[-112,-56,0,56,112], lm=W.site.lane-70, lv=rivalSpec(pace);
  let n=0;
  W.skis=[]; W.t=0; W.go=false;
  if(order){
    const slots=[[FRONT,-56],[FRONT,0],[FRONT,56],[FRONT,-112],[FRONT,112],[BACK,-56],[BACK,0],[BACK,56],[BACK,-112],[BACK,112]];
    order.forEach((i,n)=>{
      const q=slots[Math.min(n,slots.length-1)], me=i===pr;
      const s=makeSki(i,me?pc:(i*2+1)%CRAFTS.length,me,W.path[q[0]],q[1]*k,me?0:(hash(i,7,3)*2-1)*lm,q[0],lv,me?pm:rm);
      W.skis.push(s); if(me) W.pl=s;
    });
  }else RACERS.forEach((r,i)=>{
    if(i===pr){W.pl=makeSki(i,pc,true,W.path[FRONT],-56*k,0,FRONT,lv,pm); W.skis.push(W.pl); return;}
    const fr=n<4, idx=fr?FRONT:BACK, g=(fr?front[n]:back[n-4])*k;
    W.skis.push(makeSki(i,(i*2+1)%CRAFTS.length,false,W.path[idx],g,(hash(i,7,3)*2-1)*lm,idx,lv,rm));
    n++;
  });
  for(const t of W.turns) t.wob=0;
  // the first turn buoy each rider will come to
  const first=Math.max(0,W.turns.findIndex(t=>t.idx>FRONT));
  for(const s of W.skis) s.tn=first;
  return W.pl;
}
//<R1 grid>
// gridUp with its ninth argument, o={field, grid12, form, fear, aggr, capMode}: the pro tour's field (tech.md 3.1).
// field: the riders by ri, the player included (all of RIDERS if left out). They line up three rows of four at FRONT, BACK
// and BACK2, each row filled from the inside of turn 1 outward, in the order given by order, or with the player first and
// the rest in the field's order. grid12:false with ten or fewer riders uses free play's ten slots instead.
// A rival rides its own craft (RIVALS' craft); the roster keeps free play's. form ({ri or id: {top,turn,launch}}) scales a
// rival's numbers under the summed cap; fear ({ri or id: false}) cancels a rider's fear, which otherwise applies when the
// moto's chop reaches it and counts inside the cap. aggr ({ri or id: n}) overrides a rider's own aggr.
function gridPro(W,pr,pc,pace,pm,rm,order,o){
  const sw=W.path[FRONT].w, k=Math.min(1,(sw-38)/147), lm=W.site.lane-70, lv=rivalSpec(pace);
  const field=o.field||RIDERS.map((r,i)=>i), seq=order||[pr].concat(field.filter(i=>i!==pr));
  const first=Math.max(0,W.turns.findIndex(t=>t.idx>FRONT)), t1=W.turns[first], sg=t1&&!t1.right?-1:1;
  let slots;
  if(o.grid12===false&&seq.length<=10) slots=[[FRONT,-56],[FRONT,0],[FRONT,56],[FRONT,-112],[FRONT,112],[BACK,-56],[BACK,0],[BACK,56],[BACK,-112],[BACK,112]];
  else{slots=[]; for(const row of [FRONT,BACK,BACK2]) for(const x of [84,28,-28,-84]) slots.push([row,x*sg]);}
  W.skis=[]; W.t=0; W.go=false;
  seq.forEach((i,n)=>{
    const q=slots[Math.min(n,slots.length-1)], me=i===pr, r=RIDERS[i];
    const ci=me?pc:r.craft!=null?r.craft:(i*2+1)%CRAFTS.length;
    const s=makeSki(i,ci,me,W.path[q[0]],q[1]*k,me?0:(hash(i,7,3)*2-1)*lm,q[0],lv,me?pm:rm);
    if(!me){
      // fear follows the chop: it is form for this moto, inside the cap, and swaps the rider's rough-water rating
      const fe=r.fear&&W.env.chop>=r.fear.chop&&byRider(o.fear,i)!==false, f=Object.assign({top:0,turn:0,launch:0},byRider(o.form,i));
      if(fe){f.turn=(+f.turn||0)+r.fear.turn; s.stab*=r.fear.chopR/r.chopR; s.fear=true;}
      const c=capForm(f,o.capMode);
      s.top*=1+c.top; s.turn*=1+c.turn; s.launch*=1+c.launch; s.form=c;
      const ag=byRider(o.aggr,i); if(ag!=null||r.aggr) s.aggr=ag!=null?+ag:r.aggr;
    }
    if(r.team) s.team=r.team;
    W.skis.push(s); if(me) W.pl=s;
  });
  for(const t of W.turns) t.wob=0;
  for(const s of W.skis) s.tn=first;
  return W.pl;
}
//</R1 grid>

// ---------- runs from the law ----------
// The player alone on the line with a load to carry, or just the law to lose. Patrol skis come off the bank behind at
// intervals and hunt (see aiDrive). n: how many. pace: as for rivals. cm: the machine they ride.
const PATROL={full:'Marine patrol',hull:'#16294d',trim:'#fcfdfb'};
const CHASE_R=100, CHASE_FILL=11, CHASE_DRAIN=6, CHASE_HIT=11, CHASE_CARGO=6, CHASE_LOST=620, CHASE_TOUCH=42, CHASE_KNOCK=.82, CHASE_COOL=2.2, CHASE_BAND=.2;
function runGrid(W,pr,pc,pm,n,pace,cm){
  const lv=patrolSpec(pace), k=Math.min(1,(W.path[FRONT].w-38)/147);
  W.skis=[]; W.t=0; W.go=false;
  W.pl=makeSki(pr,pc,true,W.path[FRONT],0,0,FRONT,lv,pm); W.skis.push(W.pl);
  for(let i=0;i<n;i++){
    const ri=(pr+1+i)%RACERS.length, s=makeSki(ri,(ri*2+1)%CRAFTS.length,false,W.path[BACK],(i%2?56:-56)*k*(1+(i>>1)*.8),0,BACK,lv,cm);
    // room 9: a patrol ski's pack effect (up to CHASE_BAND) lifts its speed without the rivals' cap
    Object.assign(s,PATROL,{name:'Patrol '+(i+1),num:i+1,hunt:true,cop:true,room:9,hit:0,hold:2.5+3.5*i,cool:0,push:.02+.06*pace,ease:.3,line:.3});
    W.skis.push(s);
  }
  W.run={bust:0,cargo:100,near:0,dist:1e9,ah:0,sd:0,clear:0,hits:0,lands:W.pl.lands,last:2.5+3.5*Math.max(0,n-1)};
  for(const t of W.turns) t.wob=0;
  const first=Math.max(0,W.turns.findIndex(t=>t.idx>FRONT));
  for(const s of W.skis) s.tn=first;
  return W.pl;
}
// A chase is decided by a pressure gauge, W.run.bust. It fills while a patrol ski is right on the player, much faster the
// slower the player is going; it jumps when one rams them; and it drains in clear water. Full, and they have you.
// A ram or a crooked landing also knocks the cargo about. clear counts the seconds since the last patrol ski was in sight.
function chaseStep(W,dt){
  const R=W.run, P=W.pl; let near=0, d1=1e9;
  if(R.pro) R.lit=false;                                  //<R5/> the spotlight is found again every step
  for(const s of W.skis){
    if(!s.cop) continue;
    if(R.pro&&patrolPro(W,s,dt)) continue;                //<R5/> a shaken patrol is out of the hunt
    const d=Math.hypot(s.x-P.x,s.y-P.y);
    // where the nearest one is from the saddle: ah ahead (negative is behind), sd to the right
    if(d<d1){d1=d; const ch=Math.cos(P.h), sh=Math.sin(P.h); R.ah=(s.x-P.x)*ch+(s.y-P.y)*sh; R.sd=-(s.x-P.x)*sh+(s.y-P.y)*ch;}
    if(d<(s.boat?BOAT_NEAR:CHASE_R)&&s.hold<=0) near++;   //<R5/> the boat reaches further
    // a patrol ski that gets hull to hull rams the player: it knocks speed off them and the load about, then drops back to come again
    if(d<(s.boat?BOAT_TOUCH:CHASE_TOUCH)&&s.hold<=0&&s.cool<=0&&!s.hit){   //<R5/> and is wider
      s.hit=1; s.cool=CHASE_COOL; R.hits++; R.bust=Math.min(100,R.bust+CHASE_HIT); R.cargo=Math.max(0,R.cargo-CHASE_CARGO);
      P.vx*=CHASE_KNOCK; P.vy*=CHASE_KNOCK; P.bump=Math.max(P.bump,.3);
    }else if(d>(s.boat?BOAT_TOUCH+28:70)) s.hit=0;
  }
  if(P.lands!==R.lands){R.lands=P.lands; if(P.land>18&&P.crook>.7) R.cargo=Math.max(0,R.cargo-5);}
  const slow=1-Math.min(1,P.v/(P.top*.8));
  //<R5 cone and cap>
  // In the boat's spotlight the gauge fills CONE_FILL times as fast and drains at CONE_DRAIN of the usual rate.
  // A run with a cap (the prologue) never fills past it. Neither is reached unless runPro set the run up.
  let rate=near?CHASE_FILL*(1+.5*(near-1))*(.15+2.2*slow):-CHASE_DRAIN;
  if(R.lit){rate*=near?CONE_FILL:CONE_DRAIN; R.seen+=dt;}
  R.bust=clamp(R.bust+rate*dt,0,100);
  if(R.cap) R.bust=Math.min(R.bust,R.cap);
  //</R5 cone and cap>
  //<R5 sitting>
  // Standing still or crawling never loses them. clear only counts while the player is riding at CHASE_GO of their top
  // speed or better, and a player below CHASE_SIT of it for a second is sitting: the patrols come round for them (aiDrive).
  const pv=P.v/P.top;
  R.slowT=W.go&&pv<CHASE_SIT?(R.slowT||0)+dt:0; R.sit=R.slowT>1;
  R.near=near; R.dist=d1; R.clear=d1>CHASE_LOST&&W.t>R.last+2?(pv>=CHASE_GO?R.clear+dt:R.clear):0;
  //</R5 sitting>
}
//<R5 sitting>
const CHASE_GO=.55, CHASE_SIT=.45;
// A patrol with the player sitting (W.run.sit). One that has gone past turns and comes back down the course the way it
// came, on the player's side of the lane; once it is close, from either side, it steers straight at them and stops on
// them, where the gauge fills at its fastest. True while it is doing so (simStep then does not count it as lost).
function patrolBack(s,W,dt,lm){
  const P=W.pl, N=W.N;
  s.back=false;
  if(!W.run.sit||s.gone||s.hold>0||s.fin!=null) {s.brk=0; return false;}
  const dx=P.x-s.x, dy=P.y-s.y, d=Math.hypot(dx,dy), g=(P.lap*N+P.idx)-(s.lap*N+s.idx);
  if(g>=-1&&d>=220){s.brk=0; return false;}
  let wx=P.x, wy=P.y;
  if(g<-5&&d>=220){const q=W.path[(s.idx-3+N)%N], o=clamp(P.off,-lm,lm); wx=q.x-q.ty*o; wy=q.y+q.tx*o;}
  const tg=clamp(angDiff(Math.atan2(wy-s.y,wx-s.x),s.h)*2.6,-1,1);
  s.steer=clamp(tg,s.steer0-9*dt,s.steer0+9*dt);
  s.thr=d>170?(Math.abs(tg)>.8?.45:.8):d>64?.35:0; s.brk=d>64?0:1;
  if(s.cool>0) s.thr=Math.min(s.thr,.3);
  return s.back=true;
}
//</R5 sitting>

//<R5 pro runs>
// What the story's runs add (tech.md 3.7). None of it is reached unless runPro is called after runGrid, so the old runs
// and tools/chase.mjs without flags come out exactly as before.
// CHASE_SPIN: seconds a shaken patrol spins. CHASE_SHAKE: what a shake takes off the gauge. CHASE_HOP: the climb off a
// wave top that throws a patrol, if it is within CHASE_LEAD of the player and has its bars turned more than CHASE_YAW
// (it was led there: a patrol far behind does not throw itself off). CHASE_BANK: how square a hit on land has to be. CHASE_CUT: how many path points ahead
// of the player the cut-off patrol aims.
const CHASE_SPIN=3, CHASE_SHAKE=25, CHASE_HOP=HOP*1.4, CHASE_LEAD=260, CHASE_YAW=.25, CHASE_BANK=.4, CHASE_CUT=11;
// The patrol boat: slower and far heavier on the helm than a ski, wide, and it reaches further. It waits BOAT_AT of the
// way round the lap and gets under way once the player is within BOAT_WAKE path points of it, aiming BOAT_CUT ahead of them.
// BOAT_ROOM: the most the chase may lift its top speed (a patrol ski's is not held), so a ski flat out leaves it behind.
const BOAT_TOP=.85, BOAT_TURN=.6, BOAT_NEAR=125, BOAT_TOUCH=58, BOAT_BODY=46, BOAT_AT=.42, BOAT_WAKE=42, BOAT_CUT=16, BOAT_ROOM=0;
// Its spotlight: how far it throws, half its width in radians, how fast it can be swung, and what it does to the gauge:
// the fill is CONE_FILL times as fast, and in clear water the drain is only CONE_DRAIN of what it was.
const CONE_R=420, CONE_A=.2, CONE_SWING=.8, CONE_FILL=1.3, CONE_DRAIN=.7;
// o is the story's run: {cops, level, pace, cap, shake, cutoff, boat, hold}. Call it straight after runGrid.
// A cap of 100 or more is no cap.
function runPro(W,o){
  const R=W.run, N=W.N, cops=W.skis.filter(s=>s.cop), late=Math.max(0,+o.hold||0);
  Object.assign(R,{pro:true,cap:o.cap>0&&o.cap<100?+o.cap:0,shake:!!o.shake,shakes:0,clips:[],seen:0,lit:false});
  // an ally's card or a bought edge: every patrol leaves the bank that much later
  if(late){for(const s of cops) s.hold+=late; R.last+=late;}
  // with two patrol skis the second works ahead of the player, on their line
  if(o.cutoff&&cops.length>=2) cops[1].cut=CHASE_CUT;
  const nb=clamp(o.boat|0,0,2), pace=o.pace==null?.3:+o.pace, lv=patrolSpec(pace), cm=garageMod(PARTS.map(()=>o.level|0),null,null);
  for(let b=0;b<nb;b++){
    const idx=Math.min(N-24,FRONT+Math.round(N*BOAT_AT*(b+1)/(nb>1?1.4:1))), ri=(W.pl.ri+1+cops.length+b)%RACERS.length;
    const s=makeSki(ri,(ri*2+1)%CRAFTS.length,false,W.path[idx],0,0,idx,lv,cm);
    Object.assign(s,PATROL,{name:'Patrol boat',num:7+b,hunt:true,cop:true,boat:true,room:BOAT_ROOM,hit:0,hold:1e6,wait:true,cool:0,push:.02+.06*pace,ease:.3,line:.3,
      cut:BOAT_CUT,lamp:s.h+Math.PI,sh:Object.assign({},s.sh,{L:36,S:30,B:12.5})});
    s.top*=BOAT_TOP; s.turn*=BOAT_TURN; s.tn=W.pl.tn;
    W.skis.push(s);
  }
  for(const s of W.skis) if(s.cop){s.gone=false; s.spin=0; s.hp0=s.hops; s.pv=0;}
  return R;
}
// Broken water for a patrol to be thrown off (tech.md 3.7): on the two flat courses a story run stands the water up at
// one bend, where a hunting ski has its bars turned. [x, y, radius, how much taller], as a site's own zones.
// runSite gives the course as a story run rides it; an ordinary race or an old run never sees it.
const RUN_CHOP={lagoon:[[1018,1618,240,.7],[2678,2965,240,.8]],river:[[2886,1511,300,2.8]]};
function runSite(site){const z=RUN_CHOP[site.id]; return z?Object.assign({},site,{zones:(site.zones||[]).concat(z)}):site;}
// One patrol in a story run, each step, before chaseStep weighs it. True when it has been shaken and is out of the hunt.
function patrolPro(W,s,dt){
  const R=W.run, P=W.pl, N=W.N;
  if(s.gone){
    // spun out: no throttle and the stern coming round, for CHASE_SPIN seconds; after that it sits where it stopped
    if(s.spin>0){s.spin-=dt; s.h+=s.spinD*2.6*Math.max(0,s.spin/CHASE_SPIN)*dt; s.steer=s.spinD;} else s.steer=0;
    s.thr=0; s.brk=0;
    return true;
  }
  const dx=P.x-s.x, dy=P.y-s.y, d=Math.hypot(dx,dy)||1;
  if(s.boat){
    const gap=(s.lap*N+s.idx)-(P.lap*N+P.idx);
    if(s.wait&&W.go&&gap<BOAT_WAKE){s.wait=false; s.hold=0;}
    // it works across to the player's line as they come up to it; once they are on it, it has had its one go at
    // blocking and follows like any patrol, on a slower hull
    if(gap<BOAT_CUT/2) s.cut=0;
    // the spotlight swings toward the player no faster than CONE_SWING, so a quick move across its bow gets out of it
    s.lamp+=clamp(angDiff(Math.atan2(dy,dx),s.lamp),-CONE_SWING*dt,CONE_SWING*dt);
    if(W.go&&d<CONE_R&&Math.abs(angDiff(Math.atan2(dy,dx),s.lamp))<CONE_A) R.lit=true;
    // a hull that size does not give way: the player is put outside it
    if(d<BOAT_BODY&&s.hold<=0){const k=(BOAT_BODY-d)/d; P.x+=dx*k; P.y+=dy*k;}
  }
  if(R.shake&&W.go&&s.hold<=0){
    const v=Math.hypot(s.vx,s.vy), fresh=s.bump>.3-1.5*dt;
    let why=null;
    // off a wave top too hard (skis only: the boat ploughs through)
    if(s.hops!==s.hp0){s.hp0=s.hops; if(!s.boat&&s.vz>CHASE_HOP&&d<CHASE_LEAD&&Math.abs(s.steer)>CHASE_YAW) why='hop';}
    // a turn buoy hit hard enough to jolt the hull (collide leaves the ski 24 units from it and sets bump)
    if(!why&&fresh) for(const g of W.turns) if(Math.hypot(s.x-g.x,s.y-g.y)<24.5){why='buoy'; break;}
    // land hit squarely: glance took half the square of the incidence off the speed, so the incidence is read back from the loss
    if(!why&&fresh&&s.beach>.2-1.5*dt&&s.pv>1&&Math.sqrt(Math.max(0,2*(1-v/s.pv)))*Math.min(1,s.pv/200)>CHASE_BANK) why='bank';
    s.pv=v;
    // nobody is shaken off a player who is sitting still
    if(why&&!R.sit){
      s.gone=true; s.spin=CHASE_SPIN; s.spinD=s.steer<0?-1:1; s.ai=false; s.nores=true; s.thr=0; s.brk=0; s.cool=0;
      R.shakes++; R.clips.push({kind:'shake',t:+W.t.toFixed(1),why,boat:!!s.boat});
      R.bust=Math.max(0,R.bust-CHASE_SHAKE);
      return true;
    }
  }
  return false;
}
//</R5 pro runs>

// rough water at this ski: site chop and swell, less of it for a stable hull
function roughAt(s,env){
  let r=0;
  if(env.chop){
    if(env.swell){
      const w=Math.sin(TAU*((s.x*env.ux+s.y*env.uy)-env.swell.c*env.t)/env.swell.len);
      r=w>.3?(w-.3)/.7:0;
    }else r=.5+.5*Math.sin(s.x*.021+env.t*2.1)*Math.sin(s.y*.017-env.t*1.7);
    r*=env.chop;
  }
  return clamp((r+s.wakeR)/(s.stab*s.stab),0,1);
}

function stepSki(s,dt,env){
  const r=s.rough=roughAt(s,env), sp=s.v, q=Math.min(1,sp/VMAX);
  // Riding the surface. The hull follows the water until the water drops away faster than it can fall, or a wake kicks it up:
  // then it is in the air, with no drive and little steering, until it comes down.
  const hw=waveH(s.x,s.y,env.t,env.waves,true,env.zones), hv=s.hw===null?0:clamp((hw-s.hw)/dt,-90,90), ha=s.hw===null?0:(hv-s.hv0)/dt; s.hw=hw; s.hv0=hv;
  let flying=s.air>0, landed=0;
  if(flying){
    s.vz-=GRAV*dt; s.z+=s.vz*dt; s.air+=dt;
    if(s.z<=hw){landed=Math.max(0,hv-s.vz); s.z=hw; s.vz=hv; s.air=0; flying=false; s.soft=.3;}
  }else{
    // it leaves the water when a wake kicks it up, or when it is climbing and the water under it falls away faster than it can fall: off the top of a wave
    // A hull trimmed for rough water (calm over 1) needs a little more of both to leave the water; one trimmed for top speed less.
    const kick=s.kick; s.kick=0;
    if(kick>KICK&&kick>hv){s.z=hw+kick*dt; s.vz=kick; s.air=dt; flying=true; s.hops++;}
    else if(hv>HOP*s.calm&&ha<-GRAV*s.calm){s.z=hw; s.vz=hv; s.air=dt; flying=true; s.hops++;}
    else{s.z=hw; s.vz=hv;}
  }
  if(s.soft>0) s.soft-=dt;
  if(s.surge>0) s.surge=Math.max(0,s.surge-dt);
  let c=Math.cos(s.h), sn=Math.sin(s.h), lat=-s.vx*sn+s.vy*c;
  // The bars turn the hull straight away, at much the same rate whatever the speed, only a little heavier flat out.
  // Braking bites the sponsons into the water for sharper hairpin rotation (+28% bite).
  // A hull that is sliding swings back toward the way it is going.
  const carve=s.brk&&!flying?1.28:1;
  const auth=flying?.3:.6+.4*Math.sqrt(s.thr);
  const w=s.steer*TURN_MAX*s.turn*carve*auth*Math.min(1,sp/50+.3*s.thr)/(1+.45*q*q)+ALIGN*lat/Math.max(sp,80);
  s.h+=w*dt;
  c=Math.cos(s.h); sn=Math.sin(s.h);
  let fwd=s.vx*c+s.vy*sn; lat=-s.vx*sn+s.vy*c;
  // flow, apex exit surge, and the pack effect lift the top end; rough water and leaving the lane pull it down
  const surgeLift=s.surge>0?.06*(s.surge/.7):0;
  const lift=1+.015*s.flow+surgeLift+Math.min(s.band,s.room), top=s.top*lift*(1-.12*r)*s.lim, vt=s.brk?0:IDLE+(top-IDLE)*s.thr;
  if(flying) fwd-=fwd*.05*dt;                                   // nothing drives a hull that is out of the water
  else if(fwd<vt){
    const u=fwd/top, a=A0*s.acc*lift*(1+surgeLift*2)*(fwd<s.top*.5?s.launch:1)*s.thr*(1-.26*r)*(1-u*u);
    fwd=Math.min(vt,fwd+Math.max(0,a)*dt);
  }else fwd+=(vt-fwd)*(s.lim<1?.9:.15+.25*fwd/s.top)*dt;
  if(s.brk&&fwd>0&&!flying) fwd=Math.max(0,fwd-BRAKE_A*dt);
  // Coming down costs speed, and more of it if the bars are turned or the hull is crossed up when it lands: land straight.
  // A hull trimmed for rough water lands softer, one trimmed for top speed harder.
  if(landed>0){
    s.crook=1.4*Math.abs(s.steer)+2*Math.abs(lat)/Math.max(60,sp); s.land=landed; s.lands++;
    fwd*=1-Math.min(.22,landed*(.0005+.0018*s.crook)/(s.calm*s.calm));
  }
  // Grip pulls the ski's track round to where it points, but only so hard. Past that it slides, and a slide scrubs speed.
  const cap=flying?0:GRIP*s.turn*carve*(1-.25*r)*(.8+.2*s.thr)*(s.soft>0?.6:1)*dt;
  lat-=clamp(lat*Math.min(1,KLAT*dt),-cap,cap);
  if(fwd>0&&!flying) fwd=Math.max(0,fwd-(.1*Math.abs(w)*fwd+.8*Math.abs(lat))*dt);
  s.vx=fwd*c-lat*sn; s.vy=fwd*sn+lat*c;
  s.x+=s.vx*dt; s.y+=s.vy*dt;
  s.v=Math.hypot(s.vx,s.vy); s.slip=lat;
  s.lean+=(clamp(w*sp/GRIP,-1,1)-s.lean)*Math.min(1,dt*8);
  const load=Math.min(1,sp/s.top);
  const rt=flying?8400:s.thr>.02?3400+2200*s.thr+2600*s.thr*load+r*650*(.5+.5*Math.sin(env.t*23+s.seed)):1800+1500*load;
  s.rpm+=(rt-s.rpm)*Math.min(1,dt*7);
}

// throttle a rider can hold now and still make the turns coming up, planning to slow at dec before each
function planThr(s,path,N,i0,skill,dec=BRAKE){
  const aLat=GRIP*s.turn*.7*skill, yaw=TURN_MAX*s.turn*.78, n=Math.min(64,10+Math.floor(s.v/5));
  let allow=1e12;
  for(let k=1;k<=n;k++){
    const kk=Math.abs(path[(i0+k)%N].k);
    if(kk<2e-4) continue;
    // the speed a corner can be taken at is set by grip, and in the tightest ones by how fast the hull can be turned
    const vy=yaw/kk, a2=Math.min(aLat/kk,vy*vy)+2*dec*k*DS;
    if(a2<allow) allow=a2;
  }
  return clamp((Math.sqrt(allow)-s.v)/30+.6,0,1);
}

// where a ski is on the course: its place along the lane and how far it sits across it (positive = right of centre)
function track(s,W){
  const path=W.path, N=W.N, hi=s.out>0?8:30;
  let best=s.idx, bd=1e18;
  for(let k=-3;k<=hi;k++){
    const j=(s.idx+k+N)%N, p=path[j], d=(p.x-s.x)*(p.x-s.x)+(p.y-s.y)*(p.y-s.y);
    if(d<bd){bd=d;best=j;}
  }
  if(best<s.idx-N/2) s.lap++; else if(best>s.idx+N/2) s.lap--;
  s.idx=best;
  const p=path[best]; s.off=-(s.x-p.x)*p.ty+(s.y-p.y)*p.tx;
}
function rescue(s,W){
  const p=W.path[s.idx];
  if(W.ev) W.ev.push({t:W.t,k:'rescue',ri:s.ri,why:s.stuck>1.6?'stuck':s.wrong>1.4?'wrong':'off'});   // R1: for tele.js
  s.x=p.x; s.y=p.y; s.h=p.h; s.vx=p.tx*70; s.vy=p.ty*70; s.v=70; s.steer=0; s.hw=null; s.air=0; s.vz=0; s.kick=0; s.off=0; s.out=0; s.wrong=0; s.stuck=0; s.trail.length=0; s.ta=null; s.resc++;
}

// What the player's thumbs ask for, turned into bars, throttle and brake.
// inp: steer -1..1, dig (a side is either held or not), brk. cfg: aids on or off, rate the bars move at.
function playerDrive(s,W,dt,inp,cfg){
  const path=W.path, N=W.N, q=Math.min(1,s.v/VMAX);
  let want=clamp(inp.steer*cfg.lock*(inp.dig?1-.3*q:1),-1,1);
  if(cfg.aids){
    // Light steering assist only: gently helps keep straight on straights without driving corners for you
    const n=5+Math.floor(s.v/24), a=path[(s.idx+n)%N], lane=Math.min(path[s.idx].w,a.w), e=Math.abs(s.off)/lane-.55;
    let bend=0;
    for(let k=0;k<=n+4;k+=2){const c=Math.abs(path[(s.idx+k)%N].ks); if(c>bend) bend=c;}
    const lim=.28-(.28-cfg.help*.45)*Math.min(1,bend*380);
    const help=clamp(angDiff(a.h,s.h)*1.1-(e>0?(s.off>0?e:-e)*1.1:0),-lim,lim);
    want=clamp(want+help*(1-.85*Math.abs(inp.steer)),-1,1);
  }
  // the bars move at a limited rate, and come back to centre faster than they go to lock
  const back=Math.abs(want)<Math.abs(s.steer)||want*s.steer<0;
  const lim=cfg.rate*(back?2.2:1)*dt;
  s.steer+=clamp(want-s.steer,-lim,lim);
  s.brk=inp.brk?1:0;
  let th=inp.brk?0:1;
  // Light throttle assist: trims a touch before hairpins, never replaces real braking
  if(cfg.aids&&th){const a=planThr(s,path,N,s.idx,.96); if(a<th) th=Math.max(a,.72);}
  s.thr=th;
}

// Flow: take a turn buoy on its inside half without having left the lane and the ski carries a little more speed.
// Five steps, all lost by running off course. A buoy is judged where the ski crosses the line through it, square to the
// course: the inside half of the lane is clean, nearer the outside is wide, and between the buoy and the inside of the turn
// is a missed buoy, which loses all the flow. In a corner tighter than the lane is wide the buoy stands inside the lane, so
// the lane alone does not stop a cut there. The crossing is found from one step to the next (s.ta keeps how far past the
// buoy the ski was), because at a tight apex the ski's place along the course can jump several points in one step. A ski
// that never crosses the line near the buoy (a rescue, or a line far outside it) is judged as wide once it is 24 points past.
// miss false (runs from the law and the crate run, where the line is not a racing line) judges a pass on the buoy's
// inside as wide: no flow for it, and no penalty.
// Returns 1 for a clean buoy, 2 for one passed wide, -1 when flow is lost off course, -2 for a missed buoy.
function flowStep(s,W,miss=true){
  const T=W.turns, N=W.N;
  if(!T.length) return 0;
  let lost=0;
  if(s.out>0){s.clean=false; if(s.flow){s.flow=0; lost=-1;}}
  const t=T[s.tn%T.length], p=W.path[t.idx], sg=t.right?1:-1;
  // along: how far past the buoy the ski is, along the course there; lat: how far across the lane from its centre line
  const along=(s.x-t.x)*p.tx+(s.y-t.y)*p.ty, lat=-(s.x-p.x)*p.ty+(s.y-p.y)*p.tx;
  const near=Math.abs(along)<160&&Math.abs(lat)<p.w+60, crossed=near&&s.ta!=null&&s.ta<0&&along>=0;
  s.ta=near?along:null;
  if(!crossed&&s.lap*N+s.idx<s.tl*N+t.idx+24) return lost;
  s.ta=null; s.tn++; if(s.tn%T.length===0) s.tl++;
  const was=s.clean; s.clean=true;
  if(crossed&&sg*lat>t.d){if(!miss) return lost||2; s.flow=0; return -2;}
  const clean=crossed&&was&&sg*lat/p.w>.25;
  if(clean){if(s.flow<5) s.flow++; s.surge=.7;}
  return lost||(clean?1:2);
}

function aiDrive(s,W,dt){
  const path=W.path, N=W.N;
  // pick a side to go round a ski that is right in front
  const ch=Math.cos(s.h), sh=Math.sin(s.h);
  let side=null, near=1e9;
  for(const o of W.skis){
    if(o===s||(s.hunt&&o.me)) continue;
    const dx=o.x-s.x, dy=o.y-s.y, ah=dx*ch+dy*sh, sd=-dx*sh+dy*ch;
    if(ah>8&&ah<140&&Math.abs(sd)<38&&ah<near&&o.v<s.v+20){near=ah; side=sd;}
  }
  if(side!==null) s.dodge+=((side>=0?-50:50)-s.dodge)*Math.min(1,dt*2.5); else s.dodge*=Math.exp(-.8*dt);
  // a quick rider leaves their own lane for the inside of a turn; a slow one holds station round the outside
  // each rival has a line of its own across the lane, squeezed in where the lane narrows
  const look=4+Math.floor(s.v/22), t=path[(s.idx+look)%N], lm=Math.min(t.w,path[s.idx].w,path[(s.idx+look+8)%N].w)-62, tc=path[(s.idx+look+10)%N].c*s.line;
  s.laneNow+=(s.laneT*lm/(W.site.lane-62)*(1-.7*Math.abs(tc))+tc*lm*.8-s.laneNow)*Math.min(1,dt*(tc?1.8:.7));
  let ln=clamp(s.laneNow+s.dodge,-lm,lm);
  //<R1 aggr>
  // A pro rival with aggr dives for the inside of a turn when the player is alongside as they come to its buoy: the aim
  // moves toward the inside by aggr x 0.35 of the lane. The buoy gap below still holds it outside the buoy. Only skis given
  // aggr in a pro field have it, so free play and the runs never reach this.
  if(s.aggr&&!s.hunt&&W.pl&&W.pl!==s&&W.turns.length){
    const tt=W.turns[s.tn%W.turns.length], ahd=(tt.idx-s.idx+N)%N, P=W.pl;
    const dx=P.x-s.x, dy=P.y-s.y;
    if(ahd>=2&&ahd<=6&&Math.abs(dx*ch+dy*sh)<60&&dx*dx+dy*dy<150*150) ln=clamp(ln+(tt.right?1:-1)*s.aggr*.35*lm,-lm,lm);
  }
  //</R1 aggr>
  // A rival keeps its aim at least AI_BUOY_GAP outside a turn buoy. In a corner tighter than the lane is wide the buoy
  // stands inside the lane, and an inside line would run through it or round its wrong side. Two points are checked: the
  // one ahead that sets the line into the turn, and one just ahead of the ski, so the aim stays outside while the ski
  // passes the buoy (aiming at a point ahead cuts the corner, and that is where rivals were hitting it). Runs from the law
  // (W.run: the patrol skis, and the player's ski when a test drives it) keep their old lines, so the chase is as tuned.
  if(!W.run) for(const q of [2,look+10]){
    const tq=path[(s.idx+q)%N];
    if(tq.c&&tq.bd!=null){const li=tq.bd-AI_BUOY_GAP; ln=tq.c>0?Math.min(ln,li):Math.max(ln,-li);}
  }
  // A patrol ski hunts: once it is near the player along the course it comes across the lane to where they are and sits on them.
  const hg=s.hunt?(W.pl.lap*N+W.pl.idx)-(s.lap*N+s.idx)+(s.cut||0):0;   //<R5/> s.cut: a cut-off patrol aims that far ahead of the player
  if(s.hunt&&hg>-6&&hg<14) ln=clamp(W.pl.off,-lm-24,lm+24);
  const want=Math.atan2(t.y+t.tx*ln-s.y,t.x-t.ty*ln-s.x), tg=clamp(angDiff(want,s.h)*2.6,-1,1);
  s.steer0=s.steer;                                       //<R5/> for patrolBack
  s.steer+=clamp(tg-s.steer,-9*dt,9*dt);
  // a rival chasing the player corners harder, as well as running a touch faster. Runs from the law plan with BRAKE, as before.
  s.thr=planThr(s,path,N,s.idx,s.skill*(1+1.2*Math.max(0,s.band)),W.run?BRAKE:AI_BRAKE);
  // one that has got ahead waits for the player to come to it, and one alongside holds their speed
  if(s.hunt){if(s.cool>0){s.cool-=dt; s.thr=Math.min(s.thr,.3);} else if(hg<-8) s.thr=Math.min(s.thr,.2);}
  if(s.hunt&&W.run) patrolBack(s,W,dt,lm);                //<R5/> the player is sitting: come round for them
  // the odd lazy moment (rarer at higher skill)
  if(s.bobble>0){s.bobble-=dt; s.thr=Math.min(s.thr,.5);}
  else{
    const sec=Math.floor(W.t);
    if(sec!==s.sec){s.sec=sec; if(sec>6&&hash(sec,s.ri,77)<.03*(1.05-s.skill)) s.bobble=.6;}
  }
}

// A bank is a glancing blow: the ski is turned to run along it. What that costs depends on how square the hit was,
// and a ski already running along a bank rides over its bumps for next to nothing.
function glance(s,nx,ny){
  const vn=s.vx*nx+s.vy*ny;
  if(vn>=0) return 0;
  const v=Math.hypot(s.vx,s.vy)||1, inc=-vn/v, rub=s.beach>0;
  let tx=s.vx-vn*nx, ty=s.vy-vn*ny, tl=Math.hypot(tx,ty);
  if(tl<v*.05){tx=-ny; ty=nx; tl=1; if(Math.cos(s.h)*tx+Math.sin(s.h)*ty<0){tx=-tx; ty=-ty;}}
  const k=v*(1-(rub?.08:.5)*inc*inc)/tl;
  s.vx=tx*k; s.vy=ty*k;
  return rub?0:inc*Math.min(1,v/200);
}
function collide(W,dt){
  const skis=W.skis, drag=Math.exp(-.4*dt);
  for(let i=0;i<skis.length;i++) for(let j=i+1;j<skis.length;j++){
    // Two skis closer than 34 units have touched. The ski that ran into the other pays for it: it is the one put back,
    // so the ski it hit is not towed along, and a hit (not a rub) costs it some of the speed it carried in.
    const a=skis[i], b=skis[j], dx=b.x-a.x, dy=b.y-a.y, d2=dx*dx+dy*dy;
    if(d2<1156&&d2>1e-4){
      const d=Math.sqrt(d2), nx=dx/d, ny=dy/d, an=a.vx*nx+a.vy*ny, bn=b.vx*nx+b.vy*ny, rv=bn-an;
      // ca and cb are the speed each ski carries into the other along the line between them. A patrol ski is shoved
      // evenly and costs nothing here, as before: the chase has its own ram in chaseStep.
      const law=a.cop||b.cop, ca=law?0:Math.max(0,an-Math.max(bn,0)), cb=law?0:Math.max(0,Math.min(an,0)-bn), cs=ca+cb;
      const wa=cs>1?ca/cs:.5, ov=34-d;
      a.x-=nx*ov*wa; a.y-=ny*ov*wa; b.x+=nx*ov*(1-wa); b.y+=ny*ov*(1-wa);
      // Once per touch: skis pinned together in a pile-up would otherwise be stripped of speed on every step.
      if(rv<-CONTACT_RUB&&a.hc<=0&&b.hc<=0){
        const ja=Math.min(CONTACT_TAKE*ca,CONTACT_MAX*a.v), jb=Math.min(CONTACT_TAKE*cb,CONTACT_MAX*b.v);
        a.vx-=ja*nx; a.vy-=ja*ny; b.vx+=jb*nx; b.vy+=jb*ny; a.hc=b.hc=CONTACT_HOLD;
        // R1: the hit for tele.js; by is the ski that ran into the other (the one from behind)
        if(W.ev) W.ev.push({t:W.t,k:'hit',a:a.ri,b:b.ri,by:ca>=cb?a.ri:b.ri,v:Math.round(-rv)});
      }
      // A hard hit shakes the player's camera and thuds, as a buoy or a bank does: shell.js acts on a bump over .27.
      if(rv<-50&&a.bump<=0&&b.bump<=0) a.bump=b.bump=.3;
    }
  }
  for(const s of skis){
    for(const g of W.turns){
      const dx=s.x-g.x, dy=s.y-g.y, d2=dx*dx+dy*dy;
      if(d2<576&&d2>1e-4){
        g.wob=1;
        // A ski already against a bank rides over the buoy: held between the two, it would be pushed back and forth
        // and pumped faster on every step.
        if(s.beach>0) continue;
        // A turn buoy gives way: the ski slips round it, never faster than it came in, and it loses more the squarer it hits.
        // Without the cap, the push along the buoy would add speed on a glancing touch.
        const d=Math.sqrt(d2), nx=dx/d, ny=dy/d, vn=s.vx*nx+s.vy*ny;
        s.x=g.x+nx*24; s.y=g.y+ny*24;
        if(vn<0){
          const cap=Math.max(0,Math.hypot(s.vx,s.vy)+.3*vn);
          let tx=-ny, ty=nx;
          if(Math.cos(s.h)*tx+Math.sin(s.h)*ty<0){tx=-tx; ty=-ty;}
          s.vx+=-vn*(nx+.7*tx); s.vy+=-vn*(ny+.7*ty);
          const v1=Math.hypot(s.vx,s.vy); if(v1>cap&&v1>0){s.vx*=cap/v1; s.vy*=cap/v1;}
          if(vn<-70){s.bump=.3; if(W.ev) W.ev.push({t:W.t,k:'buoy',ri:s.ri,v:Math.round(-vn)});}   // R1: event for tele.js
        }
        // As at a bank, the bow is pushed round to run along the buoy instead of into it, so a ski held into one slides off.
        const ch=Math.cos(s.h), sh=Math.sin(s.h);
        if(ch*nx+sh*ny<0){let tx=-ny, ty=nx; if(ch*tx+sh*ty<0){tx=-tx; ty=-ty;} s.h+=angDiff(Math.atan2(ty,tx),s.h)*Math.min(1,dt*14);}
      }
    }
    for(const b of W.land){
      const dx=s.x-b.x, dy=s.y-b.y, m=b.r+12;
      if(dx>m||dx<-m||dy>m||dy<-m) continue;
      const d2=dx*dx+dy*dy;
      if(d2<m*m&&d2>1e-4){
        const d=Math.sqrt(d2), nx=dx/d, ny=dy/d;
        s.x=b.x+nx*m; s.y=b.y+ny*m;
        const gl=glance(s,nx,ny);
        if(gl>.3){s.bump=.3; if(W.ev) W.ev.push({t:W.t,k:'bank',ri:s.ri,v:+gl.toFixed(2)});}   // R1: event for tele.js
        s.vx*=drag; s.vy*=drag; s.beach=.2;
        // the bow is pushed round to run along the bank instead of into it
        const ch=Math.cos(s.h), sh=Math.sin(s.h);
        if(ch*nx+sh*ny<0){
          let tx=-ny, ty=nx;
          if(ch*tx+sh*ty<0){tx=-tx; ty=-ty;}
          s.h+=angDiff(Math.atan2(ty,tx),s.h)*Math.min(1,dt*14);
        }
      }
    }
    if(s.bump>0) s.bump-=dt;
    if(s.hc>0) s.hc-=dt;
    if(s.beach>0) s.beach-=dt;
  }
}

// one tick of the whole race
function simStep(W,dt){
  const skis=W.skis, N=W.N, P=W.pl, go=W.go;
  if(go) W.t+=dt;
  const t=W.t;
  for(const s of skis) track(s,W);
  // Other riders' wakes. Running along one is rough water; crossing a fresh one kicks the hull into the air, harder the squarer it is hit.
  for(const s of skis){
    let rough=0;
    if(s.wakeCd>0) s.wakeCd-=dt;
    if(go&&s.v>70&&s.air<=0) for(const o of skis){
      if(o===s) continue;
      const tr=o.trail;
      for(let i=tr.length-6;i>=3;i-=3){
        const age=t-tr[i+2]; if(age>WAKE_T) break;
        const dx=s.x-tr[i], dy=s.y-tr[i+1];
        if(dx*dx+dy*dy>484) continue;
        const wx=tr[i+3]-tr[i-3], wy=tr[i+4]-tr[i-2], wl=Math.hypot(wx,wy)||1, cross=Math.abs(s.vx*wy-s.vy*wx)/(wl*s.v), f=1-age/WAKE_T;
        if(cross>.1){if(s.wakeCd<=0){s.kick=Math.max(s.kick,Math.min(30,10+.16*s.v*cross)*(.5+.5*f)); s.wakeCd=.5;}}
        else if(f*.4>rough) rough=f*.4;
        break;
      }
    }
    s.wakeR+=(rough-s.wakeR)*Math.min(1,dt*6);
  }
  const pa=P.lap*N+P.idx;
  for(const s of skis){
    if(s.ai){
      aiDrive(s,W,dt);
      // the pack closes up on the player: rivals behind push, and at the gentler levels rivals ahead ease a touch
      const gap=(pa-(s.lap*N+s.idx))/Math.min(N*.1,80);
      // a patrol ski is spurred on over a much shorter distance than a rival, and held back hard once it is past the player
      if(s.hunt){const g=pa-(s.lap*N+s.idx)+(s.cut||0); s.band=s.cool>0||g<-2?-s.ease:g>3?s.push+(CHASE_BAND-s.push)*Math.min(1,(g-3)/7):s.push;}   //<R5/> s.cut, as in aiDrive
      else s.band=gap>0?Math.min(1,gap)*s.push:Math.max(-1,gap)*s.ease;
      if(s.fin!=null) s.thr=Math.min(s.thr,.35);
    }
    if(!go||s.hold>0){if(go) s.hold-=dt; s.thr=0; s.brk=0;}
    // outside the lane the engine is held back until the ski is on course again
    const over=Math.abs(s.off)-W.path[s.idx].w;
    s.lim=over>0?1-.5*Math.min(1,over/50):1;
    // after a missed buoy the engine is held back the same way for a while (shell.js sets s.miss from flowStep's -2)
    if(s.miss>0){s.miss-=dt; s.lim=Math.min(s.lim,MISS_LIM);}
    const l0=s.lands;
    stepSki(s,dt,W.env);
    // R1: a hard landing for tele.js. stepSki took f of the speed on landing (from s.land and s.crook, as it worked it out).
    if(W.ev&&s.lands!==l0){
      const f=Math.min(.14,s.land*(.0004+.0014*s.crook)), lost=s.v*f/(1-f);
      if(W.landLog) W.landLog.push(lost);
      if(lost>HARD_LAND) W.ev.push({t:W.t,k:'land',ri:s.ri,v:Math.round(lost)});
    }
    if(!go) continue;
    if(s.fin==null&&s.lap>=W.laps) s.fin=t;
    const p=W.path[s.idx];
    s.out=over>6?s.out+dt:0;
    s.wrong=!s.back&&s.v>40&&Math.cos(s.h)*p.tx+Math.sin(s.h)*p.ty<-.3?s.wrong+dt:0;   //<R5/> s.back: a patrol coming round for a sitting player
    s.stuck=s.v<12&&s.hold<=0&&s.thr>.2?s.stuck+dt:0;
    // nobody is left lost: a ski that stays off course, turns round or parks on a bank is put back in the lane
    if(!s.nores&&(s.out>2.6||over>360||s.wrong>1.4||s.stuck>1.6)) rescue(s,W);
    s.trailT-=dt;
    if(s.trailT<=0&&s.v>30){s.trailT=TRAIL_DT; s.trail.push(s.x-Math.cos(s.h)*20,s.y-Math.sin(s.h)*20,t);}
    while(s.trail.length&&t-s.trail[2]>TRAIL_LIFE) s.trail.splice(0,3);
  }
  collide(W,dt);
}

// ---------- drag racing ----------
const DRAGK=[4.5,2.2,.3];
// Two identical skis side by side on a straight 1,000-foot strip, from a standing start on a pro tree: the ambers light
// together and the green follows four tenths later. The race is the reaction. Once a rider goes, the ski runs flat out on its own.
// Drag parts only count on the strip. fx as for PARTS: percent per level on top speed, acceleration, launch, turning, rough water.
const DRAG_PARTS=[
  {name:'Launch control',by:'Dean Strong',note:'Holds the revs on the line, so it hooks up the instant you go',fx:[0,0,DRAGK[0],0,0],cost:[800,1800,3500]},
  {name:'Drag impeller and nozzle',note:'Steeper bite down the strip',fx:[0,DRAGK[1],0,0,0],cost:[900,2000,3800]},
  {name:'Drag ride plate',note:'Lifts the hull for less drag at the top end',fx:[DRAGK[2],0,0,0,0],cost:[700,1600,3000]}];
function dragMod(md,levels){
  const m=Object.assign({},md), k=['top','acc','launch','turn','stab'];
  DRAG_PARTS.forEach((p,i)=>{const l=levels[i]||0; k.forEach((key,j)=>{m[key]*=1+p.fx[j]*l/100;});});
  return m;
}
const FT=.4502, DRAG_D=Math.round(1000/FT), DRAG_LANE=40, TREE=.4;
const DRAG_SITE={id:'drag',name:'Havasu Drag Strip',sub:'1,000 feet, two lanes, a pro tree.',laps:1,chop:.1,swell:null,lane:150,drag:true,
  ctrl:[[600,4000],[600,3000],[600,2000],[600,1000],[600,0],[650,-700],[1000,-1050],[1350,-700],[1400,0],[1400,1000],[1400,2000],[1400,3000],[1350,4700],[1000,5050],[650,4700]],
  shore:{x:-70,y0:-1400,y1:5600},land:[],zones:[],marks:[{t:'tower',x:150,y:1620},{t:'light',x:1000,y:-1300}],boats:[[.08,.3,1]]};
// each round's rival leaves quicker: [best reaction, spread, chance of a red light]
// Trim: three times down the strip a light comes on (at these fractions of top speed). Tap it quick and the hull trims up and runs
// freer for the rest of the run: TRIM_G is the most one trim can add, for a tap inside TRIM_BEST, falling to nothing at TRIM_LATE.
const TRIM_AT=[.42,.64,.82], TRIM_G=.012, TRIM_BEST=.12, TRIM_LATE=.5;
function trimGain(rt){return rt==null||rt<0?0:TRIM_G*clamp((TRIM_LATE-rt)/(TRIM_LATE-TRIM_BEST),0,1);}
// each round's rival: how quick its trim taps are [best, spread]
const DRAG_TRIM=[[.2,.18],[.16,.14],[.13,.12]];
const DRAG_RIVAL=[[.17,.2,.03],[.08,.15,.04],[.04,.12,.06]];
function dragRT(round,rnd){const q=DRAG_RIVAL[Math.min(round,DRAG_RIVAL.length-1)]; return rnd()<q[2]?-(.01+rnd()*.05):q[0]+rnd()*q[1];}
// the two riders on the line, on the same craft with the same build
function dragGrid(W,pr,pc,orr,pm,rt,rm){
  const p=W.path[FRONT], lv=rivalSpec(1);
  W.skis=[]; W.t=0; W.go=false; W.finIdx=FRONT+Math.round(DRAG_D/DS);
  const me=makeSki(pr,pc,true,p,-DRAG_LANE,0,FRONT,lv,pm), o=makeSki(orr,pc,false,p,DRAG_LANE,0,FRONT,lv,rm||pm);
  // the rival is your equal in machine and rider: only its drag parts differ
  const q=rm||pm; o.top=me.top/pm.top*q.top; o.acc=me.acc/pm.acc*q.acc; o.launch=me.launch/pm.launch*q.launch; o.turn=me.turn; o.stab=me.stab;
  for(const s of [me,o]){s.go=null; s.lc=s.off; s.dist=0; s.trap=0; s.top0=s.top; s.acc0=s.acc; s.bst=0; s.tk=0; s.ton=null; s.trims=[]; s.lock=false; s.lost=0;}
  o.rt=rt; W.skis.push(me,o); W.pl=me;
  return me;
}
// one step of a run. W.t is the time since the green: negative before it. launch is true once the player has gone.
// tap: true on a step where the player has just tapped (after launching). rnd: the rival's trim taps.
function dragStep(W,dt,launch,tap,rnd){
  const path=W.path, N=W.N;
  W.t+=dt; W.go=W.t>=0;
  for(const s of W.skis){
    track(s,W);
    const p=path[s.idx];
    s.steer=clamp(-(s.off-s.lc)*.012-angDiff(s.h,p.h)*2.4,-1,1);          // each ski holds its own lane
    if(s.go==null&&(s.me?launch:W.t>=s.rt)) s.go=W.t;
    const on=s.go!=null&&!(s.fin!=null&&W.t>s.fin+.4);
    s.thr=on?1:0; s.brk=s.go==null?1:0; s.lim=1; s.band=0;
    // the trim light: it comes on at its speed and waits for a tap; too slow and the chance is gone
    if(s.go!=null&&s.fin==null&&s.tk<TRIM_AT.length){
      // a tap with no light on is early, and costs the next trim: no mashing
      if(s.me&&tap&&s.ton==null) s.lock=true;
      else if(s.me&&s.lock&&s.v>=TRIM_AT[s.tk]*s.top0){s.lock=false; s.lost++; s.trims.push(null); s.tk++;}
      if(s.tk<TRIM_AT.length&&s.ton==null&&s.v>=TRIM_AT[s.tk]*s.top0){s.ton=W.t; if(!s.me) s.trt=(rnd||Math.random)()*DRAG_TRIM[W.round||0][1]+DRAG_TRIM[W.round||0][0];}
      if(s.ton!=null){
        const el=W.t-s.ton, hit=s.me?tap:el>=s.trt;
        if(hit||el>=TRIM_LATE){const r=hit?el:null; s.trims.push(r); s.bst+=trimGain(r); s.tk++; s.ton=null; s.top=s.top0*(1+s.bst); s.acc=s.acc0*(1+2*s.bst);}
      }
    }
    stepSki(s,dt,W.env);
    // how far down the strip, and the moment it crosses the line
    const d=(s.lap*N+s.idx-FRONT)*DS+(s.x-p.x)*p.tx+(s.y-p.y)*p.ty;
    if(s.fin==null&&d>=DRAG_D){s.fin=W.t-(d-DRAG_D)/Math.max(1,s.v); s.trap=s.v;}
    s.dist=d;
    s.trailT-=dt;
    if(s.trailT<=0&&s.v>30){s.trailT=TRAIL_DT; s.trail.push(s.x-Math.cos(s.h)*20,s.y-Math.sin(s.h)*20,W.t);}
    while(s.trail.length&&W.t-s.trail[2]>TRAIL_LIFE) s.trail.splice(0,3);
  }
}

// The on-water guide (rider aids) shows a racing line, not the lane centre. A buoy only counts as clean, and builds flow,
// when it is taken in the inside quarter of the lane (flowStep), so the guide bends to the inside of every turn buoy.
// guideLine gives the guide's sideways offset at each path point, on the same axis as s.off (positive is the ski's right).
// Each turn adds a cos-squared bell GUIDE_SPAN path points each side of its buoy, peaking at GUIDE_PEAK of the half-width
// on the inside but never nearer the buoy than GUIDE_CLEAR. The bells are added, not the larger one kept, so where a left
// and a right turn come close the line weaves smoothly instead of stepping sideways. The sum is held to GUIDE_MAX of the
// half-width. The peak stays at half the lane so the line keeps out of the zone where the steering aid starts to push back
// (playerDrive eases the ski back past half the lane). It is drawn only: no physics or AI reads it, and the sim never calls
// it. The shape, an inside line with no wide entry, is a first cut for Dustin to judge on his phone.
const GUIDE_PEAK=.5, GUIDE_CLEAR=30, GUIDE_SPAN=24, GUIDE_MAX=.6;
function guideLine(path,turns,N){
  const g=new Float32Array(N);
  for(const t of turns){
    const p=path[t.idx], sg=t.right?1:-1, bo=sg*(-(t.x-p.x)*p.ty+(t.y-p.y)*p.tx), pk=Math.max(0,Math.min(GUIDE_PEAK*p.w,bo-GUIDE_CLEAR));
    for(let q=-GUIDE_SPAN;q<=GUIDE_SPAN;q++){const c=Math.cos(Math.PI/2*q/GUIDE_SPAN); g[(t.idx+q+N)%N]+=sg*pk*c*c;}
  }
  for(let j=0;j<N;j++){const m=GUIDE_MAX*path[j].w; g[j]=clamp(g[j],-m,m);}
  return g;
}
//</core>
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
const $=id=>document.getElementById(id);
const cv=$('sea'), gcv=$('gl');
let ctx=cv.getContext('2d');
const el={};
for(const id of ['pos','posN','lap','lapN','time','mph','rpm','revFill','flow','flash','pauseBtn','gapA','gapB',
  'banner','banT','banH','start','result','pause','go','quit','again','swap','place','board','sum','stats','setup','resEyebrow',
  'padL','padR','hud','list','rules','panel','ride','modeS','modeT','tabR','tabC','tabS','tabH','optsMore','optsPause',
  'lvLabel','resume','restart','toSetup','garage','tabG','modeD','modeI','modeC','podBtn','cer','cerEyebrow','cerTitle','cerList','cerGo','toCity','startEyebrow']) el[id]=$(id);
const COL={foam:'#f1fbf8',ink:'#06202a',red:'#e4392c',yellow:'#ffc62a'};
const KEY='holeshot.';
const RSTAT=[['launch','Launch',.9,1.16],['corner','Corners',.9,1.16],['chopR','Rough',.9,1.18]];
const CSTAT=[['top','Speed',.94,1.06],['acc','Accel',.8,1.2],['turn','Turn',.8,1.2],['stab','Stable',.75,1.35]];
// The tour is a season of race weekends, ending at Havasu. Each weekend is two motos on the same course: moto points add up to the
// weekend overall, and the weekend overall pays series points on the same scale. Riverfront (round 4) and Glacier Lake
// (round 6) are run in reverse: forward, both give the field 800 m or more flat out before a corner that needs a lift, and
// reversed (with the line moved, see start in SITES) they have a real first turn and go round anticlockwise.
const TOUR=[[6,false],[10,false],[2,false],[9,true],[3,false],[7,true],[4,false],[8,false],[0,false]], PTS=[25,20,16,13,11,9,7,5,3,1], MOTOS=TOUR.length*2;
const PAINTS=['#fcfdfb','#16222a','#ff8a3c','#ff4fa3','#a78bfa','#38c6f4','#2de0b0','#9be23c','#c98a3e'];
const OPTS=[['ctrl','Steering',[['hold','Hold sides'],['slide','Slide']]],
  ['feel','Response',[['low','Calm'],['mid','Normal'],['high','Quick']]],
  ['cam','Camera',[['chase','Chase'],['helmet','Helmet']]],
  ['aids','Rider aids',[['off','Off'],['on','Assist']]],
  ['sound','Sound',[['off','Off'],['on','On']]],
  ['pic','Picture',[['auto','Auto'],['sharp','Sharp']]]];
// Race sound is on unless the player turned it off: a saved o8.sound still wins. In the city it follows the city's speaker (bridge.js).
// Picture on Auto lets the quality governor (govern) lower the resolution on a device that cannot keep up; Sharp keeps the top level.
const opt={ctrl:'hold',feel:'mid',cam:'chase',aids:'off',sound:'on',pic:'auto'};
// for each Response setting: how fast the bars move and how much lock a held side asks for; and how far the thumb slides for full lock
const FEEL={low:[2.6,.8],mid:[3.6,1],high:[5.2,1.15]}, SLIDE={low:74,mid:58,high:44}, STEP=1/120, HELP=.25;
// The gap readouts refresh every quarter second. Their colour compares each with the reading GAP_HIST refreshes (three seconds)
// back, for the same rider, and shows a change of more than GAP_TREND seconds.
const GAP_HIST=12, GAP_TREND=.2;
const calm=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const finePtr=!!(window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches);

let wd=null, site=SITES[0], rev=false, PATH=[], N=0, TURNS=[], LAND=[], LAPS=2, PROPS=[];
let bx0=0,by0=0,bx1=1,by1=1;
const sel={r:0,c:0,s:0,paint:-1};
let tab='r', gmode='single', resAction=null, quitArm=false;
// rivals: 'auto' follows the player's results along the pace scale; '0' to '3' pin it to a named level
const RIV=['auto','0','1','2','3'];
let riv='3', autoPace=.68, racePace=.68;
let tour=freshTour();
let W=0,H=0,DPR=1,hudBottom=84,safeB=0;
let skis=[],ais=[],pl=null,parts=[];
let mode='idle',paused=false,clock=0,countT=0,card=0,finT=0,resAt=0,flashUntil=0;
let lapSeen=0,lapStart=0,bestLap=0,rescSeen=0,landSeen=0,cpSeen=new Set();
// the race clock at each of the player's lap crossings and named checkpoints, the last lap's time, the course record this race
// is measured against (none in item races, crates, runs or drag), and the last three seconds of gap readings
let splits=[],cpT=[],lastLap=0,rec=null,gapH=[];
let stat={vmax:0,clean:0,turns:0,miss:0,off:0,rough:0};
let camX=0,camY=0,camA=0,zoom=.6,shake=0,gapT=0,tagA=null,tagB=null,idleS=0,revShown=-1,flowShown=-1,SK=1;
let QUAL=2,slowT=0,ftAvg=.016,calmT=1,acc=0,padL=false,padR=false,bothT=0,lastSide=0;
// The quality governor (govern) tries each step down as an experiment. It compares the median of Q_N frame intervals before the
// step with the median of Q_N after it, and keeps the step only if frames came at least 10% faster (after <= Q_GAIN of before).
// A step that did not help means the limit is a frame cap (iOS Low Power Mode, heat throttling) or the processor, not pixels, so
// the level goes back up and no step down is tried for Q_HOLD seconds. qRing holds the recent intervals and qProbe the step on trial.
const Q_N=60, Q_GAIN=.9, Q_HOLD=60;
let qRing=[],qProbe=null,qHold=0;
const V={ox:0,oy:0,c:1,s:0,rot:0};
const keys={left:false,right:false,lift:false}, ptrs=new Map(), inp={steer:0,dig:true,brk:0};
let stick=null;
// The race's sound. Besides the audio nodes, it keeps what knocks() needs between steps (see there).
const snd={ac:null,bump:0,kt:0,touchT:-9,ramT:-9,ram:0};

function store(k,v){try{localStorage.setItem(KEY+k,String(v));}catch(e){}}
function load(k){try{return localStorage.getItem(KEY+k);}catch(e){return null;}}
// "1 lap", "3 laps"
function lapsTxt(n){return n+(n===1?' lap':' laps');}
// a time as m:ss.s, rounded to the tenth first so that 59.96 s reads 1:00.0, not 0:60.0, and 9.96 s reads 0:10.0, not 0:010.0
function fmt(t){const r=Math.round(t*10)/10, m=Math.floor(r/60), s=r-m*60; return m+':'+(s<10?'0':'')+s.toFixed(1);}
function set(e,s){if(e._t!==s){e._t=s;e.textContent=s;}}
function ordinal(p){return p+(p===1?'st':p===2?'nd':p===3?'rd':'th');}
function lum(hex){const n=parseInt(hex.slice(1),16); return (.299*(n>>16)+.587*((n>>8)&255)+.114*(n&255))/255;}
function buzz(ms){try{if(navigator.vibrate) navigator.vibrate(ms);}catch(e){}}
function flash(text,cls,ms,sub){
  set(el.flash,text);
  const c='flash on'+(cls?' '+cls:''); if(el.flash.className!==c) el.flash.className=c;
  // an optional smaller second line, such as how far ahead of or behind the record a lap crossing is
  if(sub){if(el.flash.dataset.d!==sub) el.flash.dataset.d=sub;}else if('d' in el.flash.dataset) delete el.flash.dataset.d;
  flashUntil=clock+(ms||1400)/1000;
}
// The ski sits low on the screen with about three and a half seconds of water in view ahead of it at full speed.
function viewZoom(){return clamp(H*.72/(VMAX*3.4),.42,1.15);}
function setLive(b){
  document.body.classList.toggle('live',b);
  if(!b) el.banner.hidden=true;
}

// ---------- course, grid, modes ----------
function inLand(x,y,m){
  for(const b of LAND){const r=b.r-m, dx=x-b.x, dy=y-b.y; if(r>0&&dx*dx+dy*dy<r*r) return true;}
  return false;
}
function buildProps(){
  PROPS=[];
  if(site.shore){
    const sx=site.shore.x, y0=PATH[0].y-1500, y1=PATH[0].y+800; let q=0;
    for(let y=y0;y<y1;y+=56){
      q++;
      const x=sx+150+(hash(q,3,21)-.5)*34, ci=Math.floor(hash(q,5,21)*6);
      if(site.id==='havasu'){
        // pit tents along the sand with the tow rigs parked behind them
        if(hash(q,4,21)<.8&&inLand(x,y,40)) PROPS.push({t:0,x,y,ci,a:(hash(q,6,21)-.5)*.3,s:17});
        const xc=sx+52+(hash(q,10,21)-.5)*36;
        if(hash(q,11,21)<.5&&inLand(xc,y,40)) PROPS.push({t:3,x:xc,y,ci:Math.floor(hash(q,12,21)*6),a:(hash(q,13,21)-.5)*.5,s:1});
      }else if(hash(q,4,21)<.7&&inLand(x,y,28)) PROPS.push({t:1,x,y,ci,a:0,s:13});
      const x2=sx-130+(hash(q,7,21)-.5)*240, y2=y+22;
      if(hash(q,8,21)<.6&&inLand(x2,y2,34)) PROPS.push({t:2,x:x2,y:y2,a:0,s:24+hash(q,9,21)*14});
    }
  }
  if(site.beach){
    const B=site.beach; let q=0;
    for(let y=B.y0;y<B.y1;y+=52){
      q++;
      const x=B.x+80+(hash(q,3,23)-.5)*60, ci=Math.floor(hash(q,5,23)*6);
      if(inLand(x,y,30)) PROPS.push(hash(q,4,23)<.25?{t:0,x,y,ci,a:Math.PI/2+(hash(q,6,23)-.5)*.3,s:17}:{t:1,x,y,ci,a:0,s:13});
    }
  }
  if(site.banks||site.rocks||site.isles||site.island) LAND.forEach((b,i)=>{
    if(b.r<72||!b.top) return;
    const n=site.banks?3:site.isles?4:site.island?1:2;
    for(let k=0;k<n;k++){
      const a=hash(i,k,31)*TAU, d=hash(i,k,32)*(b.r-58);
      PROPS.push({t:2,x:b.x+Math.cos(a)*d,y:b.y+Math.sin(a)*d,a:0,s:(site.banks?30:site.isles?24:20)+hash(i,k,33)*14});
    }
  });
}

// ---------- garage ----------
// Money comes from finishing. It buys part levels for the craft you are on; setup is free; engine, supercharger and pump wear with racing.
const CLASSES=[{name:'Stock',cap:1,pay:1},{name:'Limited',cap:2,pay:1.6},{name:'Open',cap:3,pay:2.4}];
const PURSE=[2000,1500,1150,900,750,620,520,440,380,320], SERVICE=[250,500,300];
let gar={cash:3500,cls:0,crafts:{}};
function money(n){return '$'+Math.round(n).toLocaleString('en-US');}
function myCraft(){return gmode==='tour'&&tourLive()?tour.c:sel.c;}
function build(ci){
  let b=gar.crafts[ci];
  if(!b||!Array.isArray(b.p)||b.p.length!==PARTS.length||!Array.isArray(b.s)||b.s.length!==TUNE.length||!Array.isArray(b.w)||b.w.length!==WEAR.length)
    b=gar.crafts[ci]={p:PARTS.map(()=>0),s:TUNE.map(()=>0),w:WEAR.map(()=>100)};
  if(!Array.isArray(b.d)||b.d.length!==DRAG_PARTS.length) b.d=DRAG_PARTS.map(()=>0);       // drag parts came later: older builds start with none
  return b;
}
//<R2 pro garage>
// the pro garage is the class build and is never saved
function saveGar(){if(HX.pro) return; store(PKEY('garage1'),JSON.stringify(gar));}
//</R2>
function loadGar(){
  // the city's garage holds no cash of its own: its money is the city's, so only the class and the builds are read back
  try{
    const g=JSON.parse(load(PKEY('garage1')));
    if(!g||!(g.cls>=0&&g.cls<CLASSES.length)||!g.crafts||typeof g.crafts!=='object') return;
    if(HX.on){gar.cls=g.cls; gar.crafts=g.crafts;} else if(g.cash>=0) gar=g;
  }catch(e){}
}
function playerMod(){const b=build(myCraft()), cap=CLASSES[gar.cls].cap; const m=garageMod(b.p.map(l=>Math.min(l,cap)),b.s,b.w); m.top*=HX.top; m.turn*=HX.turn; return m;}
// the field is built to the limit of the class
function rivalMod(){const cap=CLASSES[gar.cls].cap; return garageMod(PARTS.map(()=>cap),null,null);}
function serviceCost(k,b){return Math.round((SERVICE[k]+(k===1?250*b.p[3]:0))*HX.svc/10)*10;}
function garChanged(){if(mode==='idle') reset(); summary(); buildGarage();}
// The course the setup is for: the one loaded for the next start, or in the city's garage, where nothing starts, the city's
// next race weekend while the season has one left.
function setupSite(){
  if(HX.on&&HX.kind==='garage') return tour.round<MOTOS?SITES[TOUR[tStop()][0]]:null;
  return wd?wd.site:null;
}
// The water on a course in a few words, from its chop and swell, so the setup can be chosen for it. It says what the water is
// like, not which setting to run.
function waterWords(s){
  const c=s.chop||0, a=s.swell?s.swell.amp||6:0;
  const chop=c<.25?'':(c<.35?'light':c<.55?'moderate':c<.65?'steady':'heavy')+' chop';
  const swell=a?(a>=12?'a big':a>=6?'a rolling':'a gentle')+' swell'+(s.swell2&&s.swell2.amp>=5?' and a cross sea':''):'';
  return chop&&swell?chop+' on '+swell:chop||swell||'flat water';
}
function buildGarage(){
  const box=el.garage, b=build(myCraft()), cap=CLASSES[gar.cls].cap;
  const E=(tag,cls,txt)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; if(tag==='button') e.type='button'; return e;};
  box.textContent='';
  const top=E('div','gtop'); top.append(E('span','eyebrow','Working on '+CRAFTS[myCraft()].name),E('span','cash',money(gar.cash))); box.appendChild(top);
  const cl=E('div','tabs three');
  CLASSES.forEach((c,i)=>{const t=E('button','tab',c.name); t.id='cls'+i; t.setAttribute('aria-pressed',String(i===gar.cls)); t.addEventListener('click',()=>{gar.cls=i; saveGar(); garChanged();}); cl.appendChild(t);});
  box.append(cl,E('p','fine',CLASSES[gar.cls].name+' class: parts count up to level '+cap+', and the whole field is built to that limit. A win against Pro rivals pays '+money(PURSE[0]*CLASSES[gar.cls].pay)+'.'));
  // in the city, parts are bought at Tommy's Garage only, at whatever price the city has earned there
  box.appendChild(E('div','eyebrow',HX.shop?'Parts'+(HX.disc<1?' · '+Math.round((1-HX.disc)*100)+'% off, shop price':''):'Parts · bought and fitted at Tommy\'s Garage'));
  PARTS.forEach((p,i)=>{
    const row=E('div','grow'), l=b.p[i], left=E('div'), nm=E('b',null,p.name), pips=E('span','pips');
    for(let k=0;k<3;k++){const d=E('i'); if(k<l) d.className=k<cap?'on':'over'; pips.appendChild(d);}
    nm.appendChild(pips);
    left.append(nm,E('small',null,(p.by?p.by+'. ':'')+p.note+'.'+(l>cap?' Above the class limit: level '+l+' does not count here.':'')));
    const bt=E('button','gbtn',l>=3?'Maxed':'Level '+(l+1)+' '+money(pcost(p,l))); bt.id='buy'+i; bt.disabled=l>=3||!HX.shop||gar.cash<pcost(p,l);
    bt.addEventListener('click',()=>{const n=b.p[i]; if(n<3&&HX.shop&&gar.cash>=pcost(p,n)){gar.cash-=pcost(p,n); b.p[i]=n+1; saveGar(); blip(660,.08,'square',.08); garChanged();}});
    row.append(left,bt); box.appendChild(row);
  });
  // drag parts: they only count on the strip, and the class limit does not apply to them
  box.appendChild(E('div','eyebrow','Drag parts'));
  box.appendChild(E('p','fine','Only for the drag strip. Each level is worth about two hundredths over 1,000 feet. Drag rivals run none in the quarterfinal, level 1 in the semifinal and level 2 in the final.'));
  DRAG_PARTS.forEach((p,i)=>{
    const row=E('div','grow'), l=b.d[i], left=E('div'), nm=E('b',null,p.name), pips=E('span','pips');
    for(let k=0;k<3;k++){const d=E('i'); if(k<l) d.className='on'; pips.appendChild(d);}
    nm.appendChild(pips);
    left.append(nm,E('small',null,(p.by?p.by+'. ':'')+p.note+'.'));
    const bt=E('button','gbtn',l>=3?'Maxed':'Level '+(l+1)+' '+money(pcost(p,l))); bt.id='dbuy'+i; bt.disabled=l>=3||!HX.shop||gar.cash<pcost(p,l);
    bt.addEventListener('click',()=>{const n=b.d[i]; if(n<3&&HX.shop&&gar.cash>=pcost(p,n)){gar.cash-=pcost(p,n); b.d[i]=n+1; saveGar(); blip(660,.08,'square',.08); garChanged();}});
    row.append(left,bt); box.appendChild(row);
  });
  box.appendChild(E('div','eyebrow','Setup'));
  const ws=setupSite(); if(ws) box.appendChild(E('p','fine',ws.name+': '+waterWords(ws)+'.'));
  TUNE.forEach((t,i)=>{
    const row=E('div','grow'), st=E('div','steps'), ends=E('div','ends');
    row.appendChild(E('b',null,t.name)); row.appendChild(E('span'));
    for(let v=-2;v<=2;v++){
      const bt=E('button'); bt.id='tune'+i+'_'+(v+2); bt.setAttribute('aria-label',t.name+', step '+(v+3)+' of 5, from '+t.lo+' to '+t.hi); bt.setAttribute('aria-pressed',String(b.s[i]===v));
      bt.addEventListener('click',()=>{b.s[i]=v; saveGar(); garChanged();}); st.appendChild(bt);
    }
    ends.append(E('span',null,t.lo),E('span',null,t.hi)); row.append(st,ends); box.appendChild(row);
  });
  box.appendChild(E('div','eyebrow','Service'));
  WEAR.forEach((w,k)=>{
    const row=E('div','grow'), c=Math.round(b.w[k]), left=E('div'), bar=E('div','cond'), fill=E('i'), cost=serviceCost(k,b);
    left.append(E('b',null,w+' '+c+'%'),E('small',null,c<60?['Down on top speed.','Down on acceleration.','Down on launch and hookup.'][k]:['Plugs and oil.','Rebuild.','Wear ring.'][k]));
    const bt=E('button','gbtn',c>=98?'Fresh':'Service '+money(cost)); bt.id='svc'+k; bt.disabled=c>=98||gar.cash<cost;
    // working on it takes a moment
    bt.addEventListener('click',()=>{if(gar.cash<cost||b.w[k]>=98) return; bt.disabled=true; bt.textContent='Working'; blip(300,.5,'sawtooth',.05);
      setTimeout(()=>{gar.cash-=cost; b.w[k]=100; saveGar(); garChanged();},700);});
    fill.style.width=c+'%'; if(c<60) fill.className='low'; bar.appendChild(fill);
    row.append(left,bt,bar); box.appendChild(row);
  });
}

function loadSite(i,rv){
  //<R2 conditions>
  // in pro the story sets the water: a variant of the course, or the course by night (proSite). Free play never does.
  wd=makeWorld(proSite(SITES[i]),rv); site=wd.site; rev=wd.rev; PATH=wd.path; N=wd.N; TURNS=wd.turns; LAND=wd.land;
  //</R2>
  bx0=by0=1e9; bx1=by1=-1e9;
  for(const p of PATH){if(p.x<bx0)bx0=p.x;if(p.x>bx1)bx1=p.x;if(p.y<by0)by0=p.y;if(p.y>by1)by1=p.y;}
  buildProps(); if(G.on) g3Site(); else buildArt();
  idleS=0; calmT=1;
  reset();
}
// The grid. Moto 2 of a tour weekend lines up in the order moto 1 finished. A single race, an item race and moto 1 draw the
// rivals' slots, as a moto 1 draw does at a real race, so the same four riders don't own the front row: the player keeps the
// front-row slot they have always started from (gridUp puts the first rider of an order there) and the nine rivals are shuffled
// into the rest. A tour's draw is seeded by the tour and the round, so restarting a moto lines up the same grid. Chases, the drag
// strip and the crate run pass no order and line up as they always have.
let gridO=null;      // the drawn order of a single or item race: kept through resets at the setup plate, drawn again for each race
function gridDraw(rnd){
  const o=RACERS.map((r,i)=>i).filter(i=>i!==sel.r);
  for(let i=o.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [o[i],o[j]]=[o[j],o[i]];}
  return [sel.r].concat(o);
}
// a small seeded generator (mulberry32): the same seed always gives the same numbers
function seeded(a){return ()=>{a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296;};}
function gridOrder(){
  if(gmode==='tour'){
    if(tour.round%2===1) return Array.isArray(tour.m1)&&tour.m1.length===RACERS.length?tour.m1:null;
    // a save from before the draw has no seed, and draws from 0
    return gridDraw(seeded(hash(tour.seed|0,tour.round,41)*4294967296));
  }
  if(gmode==='single'||gmode==='items'){
    if(!gridO||gridO[0]!==sel.r) gridO=gridDraw(Math.random);
    return gridO;
  }
  return null;
}
function reset(){
  cele=null; conf=[];
  // the gap readouts lose their trend colour: the drag and run readouts write the same two spans
  el.gapA.className=el.gapB.className='';
  if(gmode==='drag'){dragReset(); return;}
  const order=gridOrder();
  racePace=pace();
  if(gmode==='run'){const q=HX.run; wd.laps=q.laps||1; pl=runGrid(wd,sel.r,sel.c,playerMod(),q.cops,q.pace,garageMod(PARTS.map(()=>q.level|0),null,null)); runBegin();}
  //<R2 pro grid>
  else if(HX.pro) pl=proGrid();
  //</R2>
  else pl=gridUp(wd,sel.r,sel.c,racePace,playerMod(),rivalMod(),order);
  skis=wd.skis; ais=skis.filter(s=>!s.me);
  for(const s of skis) stampInit(s);
  // where the start is the player's reaction, the rivals react like people too (see BAND_WIN). Patrol skis are never here.
  if(reactStart()) for(const s of ais) s.hold+=RIV_REACT+(Math.random()*2-1)*RIV_JIT;
  if(sel.paint>=0){pl.hull=PAINTS[sel.paint]; pl.trim=lum(pl.hull)>.6?COL.ink:'#fcfdfb';}
  //<R2 pro racer>
  if(HX.pro) proDress(pl);
  //</R2>
  for(const s of skis){s.wx=[];s.wy=[];s.wa=[];s.wnx=[];s.wny=[];s.wm=0;}
  LAPS=wd.laps; set(el.lapN,'/'+LAPS); set(el.posN,'/'+skis.length);
  parts=[]; lapSeen=0; lapStart=0; bestLap=0; rescSeen=0; finT=0; cpSeen=new Set();
  splits=[]; cpT=[]; lastLap=0; gapH=[]; rec=recKeep()?recLoad(site.id,rev):null;
  stat={vmax:0,clean:0,turns:0,miss:0,off:0,rough:0};
  stick=null; ptrs.clear(); ST.id=null; tagA=tagB=null; gapT=0;
  camX=pl.x; camY=pl.y; camA=PATH[(pl.idx+4)%N].h;
  landSeen=0; knockReset();
  if(G.on) g3Skis(); else dressSkis();
  hudLabels();
  if(isArc()) arcadeSetup(); else objs=[];
  if(gmode==='crates'){set(el.posN,'/'+arc.total); set(el.lapN,'');}
  if(gmode==='run'){set(el.posN,''); set(el.lapN,'');}
}
function hudLabels(){const l=document.querySelectorAll('#hud .lbl'), rn=gmode==='run'; l[0].textContent=gmode==='crates'?'Crates':rn?'Law':'Pos'; l[1].textContent=gmode==='crates'?'Lives':rn?(HX.run.type==='chase'?'Patrols':'Load'):'Lap';}

function pace(){return riv==='auto'?autoPace:LEVELS[+riv].pace;}
function paceName(p){return p<.31?'Easy':p<.64?'Medium':p<.89?'Hard':'Pro';}
// Auto: after every race the field moves by how far you finished from the winner, in seconds, so that it settles where you
// finish about AUTO_AIM seconds behind on average. A win never makes it easier and a defeat never makes it quicker. Below
// .7 a win may move it further, so that a strong rider is not left long at the .5 a new life starts on. Above Hard (.78)
// the scale climbs two to four times as steeply (rivalSpec), so steps are halved there.
// AUTO_AIM is the dial, and a first guess until Dustin has raced on it. Measured on Dec 2 2026 with the made-up players of
// tools/auto.mjs: 1.2 wins 50% of races and loses 4.1% of them by 8 s or more, .8 wins 53% and loses 3.6% that heavily,
// 1.5 wins 48% and loses 4.5%, and 2.5 wins 42% and loses 5.9%. The rule before this one won 42% and lost 8.8%.
const AUTO_AIM=1.2;
function autoAdjust(p,margin){
  const e=.012*(margin+AUTO_AIM), was=autoPace;
  let d=p===1?clamp(e,.01,autoPace<.7?.12:.08):clamp(e,-.08,0);
  if(autoPace>.78) d*=.5;
  autoPace=clamp(autoPace+d,0,1); store(PKEY('o8.pace'),autoPace.toFixed(3));
  return autoPace-was;
}

// tour.round counts motos: the weekend is round/2, and an odd round means moto 2 is next
function tourLive(){return tour.round>0&&tour.round<MOTOS;}
function tStop(){return Math.min(TOUR.length-1,Math.floor(tour.round/2));}
// seed: draws each moto 1 grid (gridOrder). fin: for countback, how many times each rider has finished a weekend 1st, 2nd and so on.
function freshTour(){return {round:0,pts:RACERS.map(()=>0),wk:RACERS.map(()=>0),m1:null,m2:null,last:null,hist:[],r:sel.r,c:sel.c,
  seed:(Math.random()*1e9)|0,fin:RACERS.map(()=>PTS.map(()=>0))};}
const finOk=f=>Array.isArray(f)&&f.length===RACERS.length&&f.every(r=>Array.isArray(r)&&r.length===PTS.length&&r.every(n=>Number.isInteger(n)&&n>=0));
function saveTour(){store(PKEY('tour13'),JSON.stringify(tour));}
function loadTour(){
  try{
    const t=JSON.parse(load(PKEY('tour13')));
    if(t&&Array.isArray(t.pts)&&t.pts.length===RACERS.length&&Array.isArray(t.wk)&&t.wk.length===RACERS.length&&Array.isArray(t.hist)&&t.round>=0&&t.round<=MOTOS&&(t.round%2===0||Array.isArray(t.m1))&&
       t.r>=0&&t.r<RACERS.length&&t.c>=0&&t.c<CRAFTS.length){
      // A save from before countback, or one whose counts are the wrong shape, goes without them: the series order then falls to
      // the latest weekend, which is fairer than counts that miss half a season. Before any weekend is booked a zeroed count is exact.
      if(!finOk(t.fin)){if(t.round<2) t.fin=RACERS.map(()=>PTS.map(()=>0)); else delete t.fin;}
      tour=t;
    }
  }catch(e){}
}
// Book one moto. ris: the racers in finishing order. out, if given, is a rider who did not finish and scores nothing.
function tourScore(ris,out){
  const moto=tour.round%2;
  if(moto===0){tour.wk=RACERS.map(()=>0); tour.m1=null; tour.m2=null;}
  ris.forEach((ri,i)=>{if(ri!==out) tour.wk[ri]+=PTS[i];});
  if(moto===0) tour.m1=ris.slice();
  else{
    // the weekend overall: moto points added up, a tie going to whoever finished moto 2 ahead. It pays series points.
    tour.m2=ris.slice();
    const p1=RACERS.map(()=>0), p2=RACERS.map(()=>0);
    tour.m1.forEach((ri,i)=>{p1[ri]=i+1;}); tour.m2.forEach((ri,i)=>{p2[ri]=i+1;});
    const ord=RACERS.map((r,i)=>i).sort((a,b)=>tour.wk[b]-tour.wk[a]||p2[a]-p2[b]);
    ord.forEach((ri,i)=>{tour.pts[ri]+=PTS[i]; if(tour.fin&&tour.fin[ri]) tour.fin[ri][i]++;});
    tour.last={stop:tStop(),ord,wk:tour.wk.slice(),p1,p2};
    tour.hist.push(ord.indexOf(tour.r)+1);
  }
  tour.round++; saveTour();
}
// load the course for whatever is up next
function stage(){
  if(gmode==='drag'){loadDrag(); return;}
  if(gmode==='run'){loadSite(Math.max(0,SITES.findIndex(s=>s.id===HX.run.site)),!!HX.run.rev); return;}
  //<R2 pro stage>
  if(HX.pro){const w=proWhere(); loadSite(w.i,w.rev); return;}
  //</R2>
  if(gmode==='tour'){
    if(tour.round>=MOTOS) tour=freshTour();
    if(tour.round===0){tour.r=sel.r; tour.c=sel.c;}
    const st=TOUR[tStop()]; loadSite(st[0],st[1]);
  }else loadSite(sel.s,false);
}

function hintText(){
  // where the start is the player's, how to start comes first, in place of the line about landings, to keep the banner short
  const rs=reactStart(), air=rs?'':' Off a wave, land with the bars straight.';
  if(finePtr) return (rs?'Press the up arrow the moment the band drops. Press it after the 1 card and before the band and you\'re held. ':'')+
    'Left and right arrows steer. The throttle is automatic. Down arrow brakes.'+air;
  return (rs?'Tap the moment the band drops. Tap after the 1 card and before the band and you\'re held. ':'')+
    (opt.ctrl==='hold'?'Hold the left or right side of the screen to steer. Hold both sides to brake.'
    :'Slide your thumb left or right to steer. A second thumb brakes.')+air;
}
function startCountdown(){
  if(gmode==='drag'){startDrag(); return;}
  el.start.hidden=true; el.result.hidden=true; el.pause.hidden=true; paused=false; resAt=0;
  if(gmode==='tour'){stage(); saveTour();} else reset();
  if(typeof pinInputReset==='function') pinInputReset();
  gridO=null;          // the race has its grid, so the next one draws its own
  mode='count'; countT=0; card=0; tileRush=3; calmT=.8;
  // a fresh start: the band's moment, and the first turn buoy (as gridUp finds it), whose leader takes the holeshot
  const fi=TURNS.findIndex(t=>t.idx>FRONT);
  Object.assign(ST,{band:reactStart()?1.8+BAND_WIN[0]+Math.random()*(BAND_WIN[1]-BAND_WIN[0]):3,taps1:taps,tapsB:taps,go:false,jump:false,late:false,
    react:null,turn1:null,at:TURNS.length?(fi>=0?TURNS[fi].idx:N+TURNS[0].idx):0,id:null});
  setLive(true);
  const what=gmode==='tour'?'Round '+(tStop()+1)+' · Moto '+(tour.round%2+1)+' · ':gmode==='items'?'Item race · ':gmode==='crates'?'Crate run · ':'';
  el.banT.textContent=what+site.name+(rev?' reverse':'')+' · '+lapsTxt(LAPS);
  el.banH.textContent=gmode==='items'?'Drive through item boxes, then tap the item button (or up arrow) to use it. Coins add top speed.':gmode==='crates'?'Smash the crates, hit the ramps, dodge the mines. Three lives.':hintText();
  if(gmode==='crates') el.banT.textContent=what+site.name;
  if(gmode==='run'){el.banT.textContent=(HX.run.name||'Run')+' · '+site.name; el.banH.textContent=(HX.run.type==='chase'?'Get round the lap without letting them pin you. ':'Get the load round the lap. Every ram and every bad landing costs some of it. ')+'The gauge fills while a patrol ski is on you, fastest when you are slow.';}
  //<R2 pro count>
  if(HX.pro) proCount();
  //</R2>
  el.banner.hidden=false;
  audioInit(); audioWake();
}
function backToSetup(){
  mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=false;
  setLive(false); stage(); refreshSetup();
}
function pauseGame(){
  if(paused||(mode!=='race'&&mode!=='count')) return;
  paused=true; stick=null; ptrs.clear(); ST.id=null; el.pause.hidden=false; audioFrame();
}
// Touches made while paused are not a jump or a launch: only fresh taps after the resume count.
// Resume is a tap, so it also brings back sound that the phone stopped while the race was paused.
function resumeGame(){paused=false; el.pause.hidden=true; ST.taps1=ST.tapsB=taps; audioWake();}

function place(){
  const me=pl.lap*N+pl.idx; let p=1;
  for(const a of ais) if(a.fin!=null?(pl.fin==null||a.fin<pl.fin):(pl.fin==null&&a.lap*N+a.idx>me)) p++;
  return p;
}

// ---------- timing ----------
// Every ski keeps the race clock at which it reached each course point on its latest lap (tp), and its finished lap times (lt).
function stampInit(s){s.tp=new Float32Array(N).fill(-1); s.pg=s.lap*N+s.idx; s.ln=s.lap; s.l0=0; s.lt=[];}
// After each step of a race. track() can skip several course points in one step, so every point between the furthest one
// reached before and the one reached now gets this step's time. A ski that has finished keeps its stamps from the race.
function stampSkis(){
  const t=wd.t;
  for(const s of skis){
    if(!s.tp||s.ln>=LAPS) continue;
    const g=s.lap*N+s.idx;
    if(g>s.pg){for(let k=s.pg+1;k<=g;k++) s.tp[((k%N)+N)%N]=t; s.pg=g;}
    if(s.lap>s.ln){s.lt.push(t-s.l0); s.l0=t; s.ln=s.lap;}
  }
}
// The interval between a rider in front and one behind, d course points apart: how long ago the one in front was where the
// other is now. Until the one in front has a stamp there (a rider who started ahead on the grid), it is the distance over the
// player's speed. ok says it came from the stamps. A lap or more apart has no interval: null. A stamp made this very step can
// round up a hair past the race clock in the Float32Array, so the interval is held at zero or more, never shown as '-0.0'.
function interval(front,back,d,sp){
  if(d>=N) return null;
  const st=front.tp?front.tp[back.idx]:-1;
  return st>=0?{v:Math.max(0,wd.t-st),ok:true}:{v:Math.max(0,d)*DS/sp,ok:false};
}
// The record for a course, a direction and a class, kept as {t, lap, sp, cp, d}: the best race time, the best lap seen in any
// counted race, the race clock at each lap crossing and named checkpoint of the best race, and when it was set. Only plain races
// and tour motos count: item races lift top speed, and crates, runs and drag are not races round the course. PKEY keeps the
// city's records apart from free play's, as it does the garage.
function recKeep(){return gmode==='single'||gmode==='tour';}
function recKey(id,r){return PKEY('rec1.'+id+'.'+(r?'r':'f')+'.'+gar.cls);}
function recLoad(id,r){
  try{
    const o=JSON.parse(load(recKey(id,r))), arr=a=>Array.isArray(a)?a.map(Number):[];
    return o&&o.t>0?{t:+o.t,lap:o.lap>0?+o.lap:0,sp:arr(o.sp),cp:arr(o.cp),d:+o.d||0}:null;
  }catch(e){return null;}
}
// how far ahead (-) or behind (+) of the same split of the record race a crossing is, for the second line of its flash. It is
// rounded to the tenth first, so a crossing level with the record reads '0.0' rather than '-0.0' or '+0.0', and is not marked bad.
function recDelta(arr,i,t){
  const r=arr&&arr[i]; if(!(r>0)) return {txt:'',cls:''};
  const d=Math.round((t-r)*10)/10; return {txt:(d<0?'-':d>0?'+':'')+Math.abs(d).toFixed(1),cls:d>0?'bad':''};
}

function board(rows){
  el.board.textContent='';
  rows.forEach((r,i)=>{
    const li=document.createElement('li'); if(r.me) li.className='me';
    const a=document.createElement('span'); a.textContent=String(i+1);
    const b=document.createElement('span'); b.textContent=r.name;
    const sm=document.createElement('small'); sm.textContent=r.craft; b.appendChild(sm);
    const c=document.createElement('span'); c.textContent=r.val;
    if(r.extra){const x=document.createElement('small'); x.textContent=r.extra; c.appendChild(x);}
    li.append(a,b,c); el.board.appendChild(li);
  });
}
// each cell is [label, value], with an optional third entry: a short note in red under the value
function statCells(cells){
  el.stats.textContent=''; el.stats.hidden=!cells.length;
  for(const c of cells){
    const d=document.createElement('div'), s=document.createElement('span'), b=document.createElement('b');
    s.textContent=c[0]; b.textContent=c[1]; d.append(s,b);
    if(c[2]){const n=document.createElement('small'); n.textContent=c[2]; d.appendChild(n);}
    el.stats.appendChild(d);
  }
}

function finish(){
  if(gmode==='crates'){crateFinish(true); return;}
  if(gmode==='run'){runFinish('made'); return;}
  //<R2 pro flag>
  if(HX.pro){proFinish(); return;}
  //</R2>
  mode='done'; finT=pl.fin; setLive(false);
  pl.ai=true; pl.skill=.8; pl.laneT=0;                        // the rider cruises on round while the results are up
  // the last lap's time, and the finish against the record race's
  const df=recDelta(rec&&rec.sp,LAPS-1,finT);
  flash('Checkered flag'+(LAPS>1&&lastLap>0?' · '+fmt(lastLap):''),df.cls,1000,df.txt);
  blip(660,.5,'square',.12);
  const rows=[{ri:pl.ri,name:pl.full+' (you)',craft:pl.craft,t:finT,me:true}];
  for(const a of ais){
    // riders still on course are placed by the pace they have held so far
    const done=Math.max(1,(a.lap*N+a.idx-FRONT)*DS), left=Math.max(0,(LAPS*N-(a.lap*N+a.idx))*DS), pace=Math.max(90,done/Math.max(finT,1));
    rows.push({ri:a.ri,name:a.full,craft:a.craft,t:a.fin!=null?a.fin:finT+left/pace,me:false});
  }
  rows.sort((a,b)=>a.t-b.t);
  const p=rows.findIndex(r=>r.me)+1, inTour=gmode==='tour', moto=tour.round%2, stopNo=tStop()+1, win=rows[0].t;
  lastRows=rows;
  if(inTour) tourScore(rows.map(r=>r.ri));
  el.place.textContent=ordinal(p);
  el.resEyebrow.textContent=(inTour?'Round '+stopNo+' · Moto '+(moto+1):'Checkered flag')+' · '+site.name+(rev?' reverse':'');
  // Where the start was the player's, its cell takes the place of the rivals' level, which moves to the summary with turn 1.
  const rs=reactStart();
  statCells([['Best lap',bestLap>0?fmt(bestLap):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Clean buoys',stat.clean+' of '+stat.turns,stat.miss?stat.miss+' missed':''],rs?['Start',startText()]:['Rivals',paceName(racePace)]]);
  board(rows.map((r,i)=>({name:r.name,craft:r.craft,val:i?'+'+(r.t-win).toFixed(1):fmt(r.t),extra:inTour?'+'+PTS[i]+' pts':'',me:r.me})));
  // The record: a faster counted race replaces it with its splits, and the best lap is kept from any counted race.
  const keep=recKeep(), record=keep&&!(rec&&rec.t<=finT);
  if(keep){
    const r3=v=>Math.round(v*1000)/1000, lap=Math.min(rec&&rec.lap>0?rec.lap:Infinity,bestLap>0?bestLap:Infinity), lapK=lap<Infinity?r3(lap):0;
    if(record) store(recKey(site.id,rev),JSON.stringify({t:r3(finT),lap:lapK,sp:splits.map(r3),cp:cpT.map(r3),d:Date.now()}));
    else if(lapK&&lapK<rec.lap) store(recKey(site.id,rev),JSON.stringify(Object.assign({},rec,{lap:lapK})));
  }
  const recTxt=!keep||!rec?'':record?' New personal best here.':' Best here '+fmt(rec.t)+' (+'+(finT-rec.t).toFixed(1)+').';
  // every lap of the player's race, and the fastest lap anyone finished; a one-lap race has only the race time
  let fl=null;
  for(const s of skis) for(const v of s.lt||[]) if(!fl||v<fl.t) fl={s,t:v};
  const laps=LAPS>1&&pl.lt&&pl.lt.length?' Laps '+pl.lt.map(fmt).join(' · ')+'.'+(fl?' Fastest lap: '+fl.s.name+(fl.s===pl?' (you)':'')+' '+fmt(fl.t)+'.':''):'';
  let tip='';
  const margin=p===1?rows[1].t-win:win-finT;
  if(riv==='auto'){
    const d=autoAdjust(p,margin);
    tip=d>.001?' The rivals will be quicker next time.':d<-.001?' The rivals will ease off a little next time.':'';
  }else if(!inTour&&!stat.miss){
    // after a missed buoy the tip below says why, which matters more than the rival level
    if(p===1&&margin>4&&riv!=='3') tip=' Winning easily? Pick a tougher rival level, or Auto, under More.';
    else if(p>=6&&riv!=='0') tip=' Tough field? Pick a gentler rival level, or Auto, under More.';
  }
  if(!tip&&stat.miss) tip=' Go round the outside of every turn buoy, with the buoy on your inside: one left on the wrong side is a missed buoy, and costs your flow and speed.';
  if(rs&&!tip&&ST.jump) tip=' Wait for the band: a tap after the 1 card and before it holds you on the line.';
  else if(rs&&!tip&&ST.late) tip=' Tap the moment the band drops: wait for the ski and it leaves late.';
  if(!tip&&p>1&&stat.clean<stat.turns/2) tip=' Take the turn buoys close, keeping each buoy on your inside, to build flow and carry more speed.';
  // prize money, and what the race took out of the ski
  const gb=build(myCraft()), prize=Math.round(PURSE[p-1]*CLASSES[gar.cls].pay*(.3+.7*racePace)*HX.purse/10)*10;
  gar.cash+=prize;
  gb.w[0]=Math.max(0,gb.w[0]-(4+.2*stat.rough)); gb.w[1]=Math.max(0,gb.w[1]-(3+1.5*gb.p[3])); gb.w[2]=Math.max(0,gb.w[2]-(3+1.2*stat.off+.1*stat.rough));
  saveGar();
  const tired=Math.min(gb.w[0],gb.w[1],gb.w[2])<60?' Your ski needs work: see the Garage.':'';
  const lvl=paceName(racePace)+' rivals', into=!rs?'':ST.turn1===1?' You took the holeshot against '+lvl+'.':
    ST.turn1!=null?' You were '+ordinal(ST.turn1)+' into turn 1 against '+lvl+'.':' Rivals: '+paceName(racePace)+'.';
  el.sum.textContent='Your time '+fmt(finT)+'.'+recTxt+laps+' Prize '+money(prize)+'.'+into+tired+tip;
  el.podBtn.hidden=inTour;
  if(inTour){el.again.textContent=moto?'Weekend overall':'Weekend standings'; resAction=showWeekend; el.swap.hidden=true;}
  else if(HX.on){el.again.textContent='Back to the city'; resAction=hsExit; el.swap.hidden=true;}
  else{el.again.textContent='Race again'; resAction=startCountdown; el.swap.hidden=false;}
  resAt=clock+(p===1?4.4:1.1);
  if(p===1) celebrate(true);
  // the city hears about an open race at the flag, and about a weekend once moto 2 is in
  if(HX.on){
    HX.won+=prize;
    if(!inTour) hsDone({kind:'open',p,prize,site:site.name,dnf:0});
    else if(moto) hsDone(weekendRes(0));
  }
}

// The series order: points, then countback (most weekend wins, then most 2nds, and so on), then the better place at the latest
// weekend. Roster order settles it only before any weekend has been run, so the player, last on the roster, no longer loses every tie.
// A save from before countback has no fin and goes straight from points to the latest weekend.
function seriesKey(){
  const L=tour.last&&tour.last.ord;
  return {F:finOk(tour.fin)?tour.fin:null,L:Array.isArray(L)&&L.length===RACERS.length?L:null};
}
// [d, why]: d>0 puts b ahead of a; why is what settled it: 'pts', a countback place (0 for wins), 'last' or 'roster'
function seriesCmp(a,b,K){
  const d=tour.pts[b]-tour.pts[a]; if(d) return [d,'pts'];
  if(K.F) for(let k=0;k<PTS.length;k++) if(K.F[a][k]!==K.F[b][k]) return [K.F[b][k]-K.F[a][k],k];
  if(K.L) return [K.L.indexOf(a)-K.L.indexOf(b),'last'];
  return [a-b,'roster'];
}
function tourOrder(){const K=seriesKey(); return RACERS.map((r,i)=>i).sort((a,b)=>seriesCmp(a,b,K)[0]);}
function craftOf(i){return CRAFTS[i===tour.r?tour.c:(i*2+1)%CRAFTS.length].name;}
// the weekend so far: after moto 1, the points it paid; after moto 2, the overall
function showWeekend(){
  el.podBtn.hidden=true; statCells([]);
  const st=TOUR[tour.last&&tour.round%2===0?tour.last.stop:tStop()], S=SITES[st[0]], rv=st[1]?' reverse':'';
  if(tour.round%2===1){
    const p1=RACERS.map(()=>0); tour.m1.forEach((ri,i)=>{p1[ri]=i+1;});
    const ord=RACERS.map((r,i)=>i).sort((a,b)=>tour.wk[b]-tour.wk[a]||p1[a]-p1[b]), pos=ord.indexOf(tour.r)+1, slot=tour.m1.indexOf(tour.r);
    el.place.textContent=ordinal(pos);
    el.resEyebrow.textContent='Weekend after moto 1 · '+S.name+rv;
    board(ord.map(i=>({name:RACERS[i].full+(i===tour.r?' (you)':''),craft:'Moto 1 '+ordinal(p1[i]),val:tour.wk[i]+' pts',extra:'',me:i===tour.r})));
    el.sum.textContent='Moto 2 lines up in the order moto 1 finished: you start on the '+(slot<5?'front':'back')+' row. Points from both motos add up to the weekend overall; a tie goes to moto 2.';
    el.again.textContent='Start moto 2'; resAction=startCountdown; el.swap.hidden=true;
  }else{
    const L=tour.last, pos=L.ord.indexOf(tour.r)+1;
    el.place.textContent=pos===1?'Winner':ordinal(pos);
    el.resEyebrow.textContent='Weekend overall · '+S.name+rv;
    board(L.ord.map((i,n)=>({name:RACERS[i].full+(i===tour.r?' (you)':''),craft:'Motos '+L.p1[i]+'\u2011'+L.p2[i],val:L.wk[i]+' pts',extra:'+'+PTS[n]+' series',me:i===tour.r})));
    el.sum.textContent=(pos===1?'You won the weekend.':RACERS[L.ord[0]].full+' won the weekend. You were '+ordinal(pos)+' overall.')+' The top three go up for the award ceremony.';
    el.again.textContent='Award ceremony'; el.swap.hidden=true;
    resAction=()=>startCeremony({eyebrow:'Award ceremony · '+S.name,title:'Weekend overall',
      rows:L.ord.slice(0,3).map(i=>({ri:i,name:RACERS[i].full+(i===tour.r?' (you)':''),val:L.wk[i]+' pts'})),after:showStandings});
  }
}
function showStandings(){
  const order=tourOrder(), pos=order.indexOf(tour.r)+1, done=tour.round>=MOTOS;
  el.podBtn.hidden=true;
  el.place.textContent=done&&pos===1?'Champion':ordinal(pos);
  el.resEyebrow.textContent=done?'Final series standings':'Series standings after round '+Math.floor(tour.round/2)+' of '+TOUR.length;
  statCells([]);
  board(order.map(i=>({name:RACERS[i].full+(i===tour.r?' (you)':''),craft:craftOf(i),val:tour.pts[i]+' pts',extra:'',me:i===tour.r})));
  if(done){
    el.sum.textContent=pos===1?'You are the series champion.':RACERS[order[0]].full+' won the series. You finished '+ordinal(pos)+'.';
    el.again.textContent='Championship ceremony'; el.swap.hidden=true;
    resAction=()=>startCeremony({eyebrow:'Season finale · '+SITES[TOUR[TOUR.length-1][0]].name,title:'Series champions',
      rows:order.slice(0,3).map(i=>({ri:i,name:RACERS[i].full+(i===tour.r?' (you)':''),val:tour.pts[i]+' pts'})),after:HX.on?hsExit:backToSetup});
  }else{
    const st=TOUR[tStop()];
    el.sum.textContent='Next: round '+(tStop()+1)+' of '+TOUR.length+' at '+SITES[st[0]].name+(st[1]?' reverse':'')+', two motos.';
    el.again.textContent='Next weekend'; resAction=startCountdown; el.swap.hidden=false;
    // in the city the next weekend is five days off, and a lot can happen in five days
    if(HX.on){el.sum.textContent='Next: round '+(tStop()+1)+' of '+TOUR.length+' at '+SITES[st[0]].name+(st[1]?' reverse':'')+', in five days.'; el.again.textContent='Back to the city'; resAction=hsExit; el.swap.hidden=true;}
  }
  el.sum.textContent+=tieLine(order,done);
}
// The board shows only points, so when the top two are level, say what puts the leader ahead.
function tieLine(order,done){
  const a=order[0], b=order[1];
  if(b==null||tour.pts[a]!==tour.pts[b]||!tour.pts[a]) return '';
  const w=seriesCmp(a,b,seriesKey())[1];
  const by=w===0?'on weekend wins':typeof w==='number'?'on weekend '+ordinal(w+1)+'s':w==='last'?'on the latest weekend\'s result':'';
  if(!by) return '';
  return ' Level on points at the top: '+(a===tour.r?'you':RACERS[a].full)+(done?' took the title ':a===tour.r?' are ahead ':' is ahead ')+by+'.';
}

// ---------- drag racing ----------
// A ladder of three rounds. Each run: stage lights, then all three ambers together at a moment you cannot predict, then the green
// four tenths after. Go on the green, or leave on the ambers and time it.
const ROUNDS=['Quarterfinal','Semifinal','Final'], DRAG_PAY=[700,1100,1800];
let ladder={round:0,opp:[]}, dg=null, taps=0;
function newLadder(){
  const o=RACERS.map((r,i)=>i).filter(i=>i!==sel.r);
  for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [o[i],o[j]]=[o[j],o[i]];}
  ladder={round:0,opp:o.slice(0,3)};
}
function loadDrag(){
  //<R2 drag strip>
  const strip=DRAG_SITE;
  //</R2>
  wd=makeWorld(strip,false); site=wd.site; rev=false; PATH=wd.path; N=wd.N; TURNS=wd.turns; LAND=wd.land;
  wd.finIdx=FRONT+Math.round(DRAG_D/DS);
  bx0=by0=1e9; bx1=by1=-1e9;
  for(const p of PATH){if(p.x<bx0)bx0=p.x;if(p.x>bx1)bx1=p.x;if(p.y<by0)by0=p.y;if(p.y>by1)by1=p.y;}
  buildProps(); if(G.on) g3Site(); else buildArt();
  idleS=0; calmT=1;
  dragReset();
}
function dragReset(){
  if(!wd||!wd.site.drag){loadDrag(); return;}
  wd.env.t=clock;
  // your ski with its drag parts; the rival rides the same build with the drag parts of its round
  const base=playerMod(), rl=ladder.round;
  pl=dragGrid(wd,sel.r,sel.c,ladder.opp[rl],dragMod(base,build(myCraft()).d),dragRT(rl,Math.random),dragMod(base,DRAG_PARTS.map(()=>rl)));
  //<R2 drag rival>
  if(HX.on) proDragDress();
  //</R2>
  skis=wd.skis; ais=[skis[1]]; racePace=1; wd.round=rl;
  if(sel.paint>=0){pl.hull=PAINTS[sel.paint]; pl.trim=lum(pl.hull)>.6?COL.ink:'#fcfdfb';}
  for(const s of skis){s.wx=[];s.wy=[];s.wa=[];s.wnx=[];s.wny=[];s.wm=0;}
  LAPS=1; set(el.lapN,'/1'); set(el.posN,'/2');
  parts=[]; finT=0; stat={vmax:0,clean:0,turns:0,miss:0,off:0,rough:0};
  stick=null; ptrs.clear(); tagA=tagB=null; gapT=0;
  // The drag readout is plain. A race retired from the pause plate in the city can leave a trend colour on the shared span,
  // and a drag run reaches here without going through reset().
  el.gapA.className=el.gapB.className='';
  camX=pl.x; camY=pl.y; camA=PATH[(pl.idx+4)%N].h; landSeen=0;
  if(G.on) g3Skis(); else dressSkis();
}
function startDrag(){
  el.start.hidden=true; el.result.hidden=true; el.pause.hidden=true; paused=false; resAt=0;
  dragReset();
  if(typeof pinInputReset==='function') pinInputReset();
  const st=2.2+Math.random()*.4, amb=st+1+Math.random()*1.6;
  dg={tt:0,stage:st,amb,green:amb+TREE,lit:0,done:false,shown:false,tapSeen:taps,trimSeen:0,lostSeen:0};
  wd.t=-(dg.green); mode='count'; calmT=.8; keys.gas=false;
  setLive(true);
  el.banT.textContent=(HX.on?'Grudge run':ROUNDS[ladder.round])+' · you vs '+ais[0].name;
  el.banH.textContent=(finePtr?'Press the up arrow or space':'Tap anywhere')+' on the green: the ambers come four tenths before it. Then tap each green trim light the instant it comes on.';
  el.banner.hidden=false;
  audioInit(); audioWake();
}
function dragUpdate(dt){
  dg.tt+=dt;
  if(mode==='count'){
    if(dg.lit<1&&dg.tt>=dg.stage){dg.lit=1; el.banner.hidden=true; blip(520,.05,'square',.05);}
    if(dg.lit<2&&dg.tt>=dg.amb){dg.lit=2; blip(440,.12,'square',.09);}
    if(dg.tt>=dg.green){mode='race'; dg.lit=3; el.banner.hidden=true; blip(880,.25,'square',.12);}
  }
  // the first touch once the stage lights are on is the launch: anything before is ignored
  const held=ptrs.size>0||!!stick||keys.gas, launch=pl.go!=null||(held&&dg.tt>=dg.stage&&!dg.done);
  const before=pl.go, tapped=taps!==dg.tapSeen; dg.tapSeen=taps;
  dragStep(wd,dt,launch,tapped&&before!=null,Math.random);
  if(pl.trims.length!==dg.trimSeen){
    dg.trimSeen=pl.trims.length; const r=pl.trims[pl.trims.length-1];
    if(pl.lost!==dg.lostSeen){dg.lostSeen=pl.lost; flash('Early tap · trim lost','bad',900); blip(160,.2,'sawtooth',.1);}
    else if(r==null){flash('Missed trim','bad',800); blip(160,.2,'sawtooth',.1);}
    else{flash((r<.17?'Perfect trim ':'Trim ')+r.toFixed(3),r<.17?'':'',800); blip(r<.17?1040:760,.08,'square',.1); buzz(10);}
  }
  if(before==null&&pl.go!=null){
    buzz(25);
    if(pl.go<0){flash('Red light','bad',1600); blip(150,.6,'sawtooth',.14);}
    else flash(pl.go.toFixed(3),'big',800);
    if(mode==='count'){mode='race'; el.banner.hidden=true;}
  }
  const o=ais[0];
  if(o.go!=null&&o.go<0&&!dg.oFoul){dg.oFoul=true; flash(o.name+' red light','',1400);}
  if(pl.v>stat.vmax) stat.vmax=pl.v;
  if(pl.lands!==landSeen){landSeen=pl.lands; shake=Math.max(shake,Math.min(4,pl.land*.06)); splash(pl.land);}
  // the run is over once both are across the line, or one is and the other is well beaten
  const a=pl.fin, b=o.fin;
  if(!dg.done&&(a!=null&&b!=null||a!=null&&wd.t>a+2||b!=null&&wd.t>b+(pl.go==null?1.5:2.5))) dragFinish();
}
function dragFinish(){
  dg.done=true; mode='done'; setLive(false); finT=pl.fin;
  const o=ais[0], pf=pl.go!=null&&pl.go<0, of=o.go<0, round=ladder.round;
  let win;
  if(pf&&of) win=pl.go>o.go;                    // both jumped it: the first to go loses
  else if(pf) win=false; else if(of) win=true;
  else if(pl.fin==null) win=false; else if(o.fin==null) win=true; else win=pl.fin<o.fin;
  const rt=pl.go, et=pl.fin!=null&&rt!=null?pl.fin-Math.max(0,rt):null, mar=pl.fin!=null&&o.fin!=null?Math.abs(o.fin-pl.fin):null;
  el.place.textContent=win?(round===2&&!HX.on?'Winner':'Win'):pf?'Red light':'Loss';
  el.resEyebrow.textContent=(HX.on?'Grudge run':ROUNDS[round])+' · '+site.name;
  statCells([['Reaction',rt==null?'–':rt<0?'Red':rt.toFixed(3)],['1,000 ft',et==null?'–':et.toFixed(2)],['Trap',pl.trap?Math.round(pl.trap*MPH)+' mph':'–'],['Margin',mar==null?'–':mar.toFixed(3)]]);
  const tr=s=>s.trims.length?' · trims '+s.trims.map(x=>x==null?'miss':x.toFixed(2).replace(/^0/,'')).join(' '):'';
  const row=(s,me)=>({name:s.full+(me?' (you)':''),craft:'RT '+(s.go==null?'–':s.go<0?'red light':s.go.toFixed(3))+tr(s),val:s.fin!=null?s.fin.toFixed(3):'–',extra:'',me});
  board(win?[row(pl,true),row(o,false)]:[row(o,false),row(pl,true)]);
  const pay=CLASSES[gar.cls].pay, prize=Math.round((win?DRAG_PAY[round]:150)*pay*HX.purse/10)*10, gb=build(myCraft());
  gar.cash+=prize; gb.w[0]=Math.max(0,gb.w[0]-1.5); gb.w[1]=Math.max(0,gb.w[1]-(1+.6*gb.p[3])); gb.w[2]=Math.max(0,gb.w[2]-1.5); saveGar();
  let tip='';
  if(pf) tip=' You went '+(-rt).toFixed(3)+' before the green.';
  else if(!win&&rt!=null&&pl.trims.some(x=>x==null||x>.3)) tip=pl.lost?' Tap only when the trim light is on: an early tap costs you the next trim.':' Hit the trim lights quicker: each slow or missed one gives away speed for the rest of the run.';
  else if(!win&&rt!=null&&build(myCraft()).d.some(l=>l<ladder.round)) tip=' Your rival had more drag parts. See Drag parts in the Garage.';
  else if(!win&&rt!=null&&rt>.15) tip=' The ambers come exactly four tenths before the green: start your thumb moving on them.';
  else if(!win&&rt!=null) tip=' Close. A few hundredths sooner off the tree wins it.';
  el.sum.textContent=(win&&round===2?'You won the ladder. ':'')+'Prize '+money(prize)+'.'+tip;
  if(HX.on){
    //<R2 drag rival>
    el.sum.textContent=(win?'You beat '+dragRival().name+' to the line.':dragRival().name+' takes it.')+tip;
    el.again.textContent=HX.back; resAction=hsExit; el.swap.hidden=true; el.podBtn.hidden=true; resAt=clock+1.3;
    //</R2>
    hsDone({kind:'drag',win,red:pf,dnf:0}); return;
  }
  if(win&&round<2){ladder.round++; el.again.textContent='Next: '+ROUNDS[ladder.round].toLowerCase()+' vs '+RACERS[ladder.opp[ladder.round]].name; resAction=startDrag;}
  else{el.again.textContent=win?'Run the ladder again':'Start the ladder over'; resAction=()=>{newLadder(); startDrag();};}
  el.swap.hidden=false; el.podBtn.hidden=true;
  resAt=clock+1.3;
  if(win&&round===2){celebrate(false); resAt=clock+3.4;}
}
function dragHud(dt){
  const o=ais[0], t=mode==='done'?(pl.fin!=null?pl.fin:wd.t):Math.max(0,wd.t);
  set(el.pos,String(pl.dist>=o.dist?1:2)); set(el.time,t.toFixed(2)); set(el.lap,'1');
  set(el.mph,String(Math.round(pl.v*MPH)));
  set(el.rpm,(Math.round(pl.rpm/50)*50).toLocaleString('en-US')+' rpm');
  const f=clamp((pl.rpm-1200)/7700,0,1);
  if(Math.abs(f-revShown)>.004){revShown=f; el.revFill.style.transform='scaleX('+(1-f).toFixed(3)+')';}
  gapT-=dt;
  if(gapT<=0){
    gapT=.15;
    const d=(o.dist-pl.dist)/FT;
    if(mode==='race'&&(pl.go!=null||o.go!=null)) set(el.gapA,(d>0?'▲ ':'▼ ')+o.name+' '+Math.round(Math.abs(d))+' ft');
    else set(el.gapA,mode==='count'?'▲ '+o.name+' · next lane':'');
    set(el.gapB,'');
  }
}
// the tree, drawn at the top of the screen: two stage lights, three ambers, green, red. Then the trim light, mid-screen.
function dragOverlay(){
  if(!dg) return;
  dragTreeLights(); dragTrimLight();
}
function dragTreeLights(){
  const fade=mode==='count'?1:clamp(1-(wd.t-.5)/.35,0,1);
  if(fade<=0) return;
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.globalAlpha=fade;
  const x=W/2, y0=hudBottom+40, r=Math.min(16,W*.04), gap=r*2.5, pf=pl.go!=null&&pl.go<0;
  const lights=[['#fff4c0',dg.lit>=1,.65],['#fff4c0',dg.lit>=1,.65],['#ffb020',dg.lit===2,1],['#ffb020',dg.lit===2,1],['#ffb020',dg.lit===2,1],['#36e27a',dg.lit>=3&&!pf,1],['#ff3b30',pf,1]];
  ctx.fillStyle='rgba(6,20,26,.82)'; ctx.beginPath(); ctx.roundRect?ctx.roundRect(x-r*1.9,y0-r*1.6,r*3.8,gap*(lights.length-1)+r*3.2,r):ctx.rect(x-r*1.9,y0-r*1.6,r*3.8,gap*(lights.length-1)+r*3.2); ctx.fill();
  lights.forEach((L,i)=>{
    const y=y0+i*gap, rr=r*L[2];
    ctx.beginPath(); ctx.arc(x,y,rr,0,TAU);
    if(L[1]){ctx.shadowColor=L[0]; ctx.shadowBlur=rr*1.6; ctx.fillStyle=L[0];}
    else{ctx.shadowBlur=0; ctx.fillStyle='rgba(255,255,255,.1)';}
    ctx.fill(); ctx.shadowBlur=0;
  });
  ctx.globalAlpha=1;
}
function dragTrimLight(){
  if(pl.go!=null&&pl.fin==null&&mode!=='idle'){
    ctx.setTransform(DPR,0,0,DPR,0,0);
    const x=W/2, y=H*.56, R=Math.min(46,W*.12), on=pl.ton!=null;
    // three pips: how the trims went
    for(let i=0;i<TRIM_AT.length;i++){
      const r=pl.trims[i], px=x+(i-1)*26, py=y+R+26;
      ctx.beginPath(); ctx.arc(px,py,7,0,TAU);
      ctx.fillStyle=i>=pl.trims.length?'rgba(6,20,26,.5)':r==null?COL.red:r<.17?'#36e27a':COL.yellow; ctx.fill();
      ctx.lineWidth=2; ctx.strokeStyle='rgba(241,251,248,.8)'; ctx.stroke();
    }
    if(on){
      const a=wd.t-pl.ton, k=1-Math.min(1,a/TRIM_LATE);
      ctx.beginPath(); ctx.arc(x,y,R,0,TAU); ctx.fillStyle='rgba(6,20,26,.7)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x,y,R*.82,0,TAU); ctx.shadowColor='#36e27a'; ctx.shadowBlur=R; ctx.fillStyle='#36e27a'; ctx.fill(); ctx.shadowBlur=0;
      // a ring that runs out: the time left to tap
      ctx.beginPath(); ctx.arc(x,y,R+5,-Math.PI/2,-Math.PI/2+TAU*k); ctx.lineWidth=5; ctx.strokeStyle='#f1fbf8'; ctx.stroke();
      ctx.font="italic 800 "+Math.round(R*.62)+"px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#06202a'; ctx.fillText('TAP',x,y+2);
    }
  }
}

// ---------- reports ----------
// Timing points, passes, incidents and the moto and weekend reports for the tour (docs/tour/tech.md 3.6).
// Nothing here changes a race: it only reads the world, apart from making W.ev (the list core.js pushes contacts to once
// it exists) and adding its own 'off' entries to it. It has no DOM in it, so tests/tele.mjs runs it in Node with core.js.
//
// shell.js calls teleBegin(W,o) after gridUp, teleStep(W,dt) after every simStep, and teleReport(x) at the flag.
// teleWeekend(x) builds the weekend report from the motos' orders. teleHud() is what draw.js shows while racing.
// teleIncidents and teleThrow hold the classification rules and work on plain data, so they can be tested alone.

// TELE_WIN: the 2 seconds of "a rescue after a hit", "a clean pass" and "one hit per pair". TELE_HIT: the closing speed
// under which a touch is a rub, not an incident (core.js logs every touch over 20). TELE_OFF: how long a ski is outside
// the lane before it is logged as off course. TELE_GAP: seconds between two "Passed Nico" flashes.
// TELE_LAP and TELE_LOST are the throw's two tests (GDD 6.5): the last lap within 6% of the laps before it, and no more
// than two places lost on the last lap without a logged incident.
const TELE_WIN=2, TELE_HIT=40, TELE_OFF=.5, TELE_GAP=3, TELE_LAP=1.06, TELE_LOST=2, TELE_PASSES=60, TELE_INC=80;
let TELE=null;

// A rider given as a number (ri) or an id ('nico'), as a number; -1 if it is neither.
function teleRi(v){return typeof v==='number'?v:RIDER_ID.indexOf(v);}
function teleR3(v){return Math.round(v*1000)/1000;}

// Start watching a race. Call it after gridUp, before the first step.
// o: {me (the player's ri, W.pl's if left out), mark (riders to flash passes for, by ri or id; the invented rivals if
// left out), band (the throw band, tech.md 2.8), grid (the grid order if it is not W.skis' order), pb (the best lap to
// beat), flash (false for no flashes, or a function to call instead of shell.js's flash),
// and seq, stop, m, cond, pace, nopts, which are copied into the report}.
function teleBegin(W,o){
  o=o||{};
  const N=W.N, me=o.me!=null?teleRi(o.me):W.pl?W.pl.ri:-1;
  // The timing points: the line (at 0) and every turn buoy (at its turn number, from 1), in course order.
  const pts=[{idx:0,at:0}].concat(W.turns.map((t,k)=>({idx:t.idx,at:k+1}))).sort((a,b)=>a.idx-b.idx), M=pts.length;
  // Points are numbered round the laps: g = lap*M + k. Everyone's first is the first one past the front row.
  let g0=pts.findIndex(p=>p.idx>FRONT); if(g0<0) g0=M;
  const grid=(o.grid||W.skis.map(s=>s.ri)).slice(), slot={};
  W.skis.forEach((s,i)=>{slot[s.ri]=i;});
  const mark=(o.mark||W.skis.map(s=>s.ri).filter(ri=>RIDER_REAL[ri]===0&&ri!==me)).map(teleRi).filter(ri=>ri>=0&&ri!==me);
  W.ev=[];
  TELE={W,o,me,N,M,pts,g0,end:W.laps*M,grid,slot,mark,
    // per ski: g the next point, rk its place at the last point (its grid place before the first), tm the time at each
    // point, laps its lap times, lp its place each time over the line, top its highest speed, off whether it is off now
    q:W.skis.map(s=>({ri:s.ri,g:g0,rk:Math.max(0,grid.indexOf(s.ri)),tm:[],laps:[],lapT:0,lp:[],top:0,off:false})),
    cross:[],passes:[],flashes:[],flashT:-9,rep:null};
  return TELE;
}

// How far round the race point g is, in path points.
function teleVal(T,g){return Math.floor(g/T.M)*T.N+T.pts[g%T.M].idx;}

// Once a step, after simStep. For each ski: has it reached its next timing point, is it off course, how fast is it going.
function teleStep(W,dt){
  const T=TELE;
  if(!T||T.W!==W||!W.go) return;
  const skis=W.skis, t=W.t;
  for(let i=0;i<skis.length;i++){
    const s=skis[i], q=T.q[i];
    if(!q) continue;
    if(q.g<=T.end){
      const pr=s.lap*T.N+s.idx;
      while(q.g<=T.end&&pr>=teleVal(T,q.g)) teleCross(T,i,t);
    }
    if(s.out>TELE_OFF){if(!q.off){q.off=true; if(s.fin==null) W.ev.push({t,k:'off',ri:s.ri});}}
    else if(!(s.out>0)) q.off=false;
    if(s.fin==null&&s.v>q.top) q.top=s.v;
  }
}

// Ski i reaches its next timing point. Every ski that was ahead of it at the point before and has not reached this one
// yet has been passed by it. That is the whole of pass detection: the order at one point against the order at the next.
function teleCross(T,i,t){
  const q=T.q[i], g=q.g, gi=g-T.g0, k=g%T.M, row=T.cross[gi]||(T.cross[gi]=[]);
  if(q.rk>0) for(let j=0;j<T.q.length;j++){
    const p=T.q[j];
    if(j===i||p.g!==g||p.rk>=q.rk) continue;
    // t0: when the passed rider left the point before, the earliest the pass can have begun (0 off the grid)
    const ps={t,lap:Math.max(1,Math.ceil(g/T.M)),at:T.pts[k].at,by:q.ri,on:p.ri,t0:p.tm.length?p.tm[p.tm.length-1]:0};
    if(T.passes.length<4000) T.passes.push(ps);
    telePassFlash(T,ps);
  }
  q.rk=row.length; row.push(q.ri); q.tm.push(t); q.g++;
  if(k===0){q.laps.push(t-q.lapT); q.lapT=t; q.lp.push(q.rk);}
}

// "Passed Nico" and "Nico passed you": for marked rivals only, and no more than one every TELE_GAP seconds.
// Each is kept in TELE.flashes as {t, k:'passed'|'passedBy', ri, text} and shown through shell.js's flash() when it is there.
function telePassFlash(T,ps){
  const mine=ps.by===T.me, ri=mine?ps.on:ps.by;
  if(!(mine||ps.on===T.me)||!T.mark.includes(ri)||ps.t-T.flashT<TELE_GAP||T.o.flash===false) return;
  const r=RIDERS[ri], name=(T.W.skis[T.slot[ri]]||r||{}).name||'', text=mine?'Passed '+name:name+' passed you';
  T.flashT=ps.t;
  T.flashes.push({t:ps.t,k:mine?'passed':'passedBy',ri,text});
  try{
    if(typeof T.o.flash==='function') T.o.flash(text,mine?'':'bad');
    else if(typeof flash==='function') flash(text,mine?'':'bad',1200);
  }catch(e){}
}

// The incidents of a race, from W.ev. Plain data in, plain data out.
// ev: core.js's entries in time order: {t,k:'hit',a,b,by,v}, {t,k:'buoy'|'bank'|'land',ri,v}, {t,k:'rescue',ri,why}, and
// this file's {t,k:'off',ri}. o: {fin: {ri: finishing time} (what a ski does after its own flag is not the race's),
// hit: the closing speed that makes a touch an incident, win: the window in seconds}.
// Gives {inc: [{t,k,ri,with,by,crash,v}], resc: {ri: rescues}, crashResc: {ri: crash rescues}}.
// - A pair of skis that touch again within the window is one hit, with the hardest closing speed; by is the ski that ran
//   into the other the first time. Hits softer than o.hit are then left out of inc.
// - A rescue is a crash rescue when a hit involving the ski (any touch core.js logged, rubs included), or a hard landing
//   by it, came in the window before it. The rescue and what caused it carry crash:true.
function teleIncidents(ev,o){
  o=o||{};
  const win=o.win!=null?o.win:TELE_WIN, hitV=o.hit!=null?o.hit:TELE_HIT, fin=o.fin||{};
  const racing=(ri,t)=>fin[ri]==null||t<=fin[ri];
  const all=[], last={}, resc={}, crashResc={};
  for(let n=0;n<ev.length;n++){
    const e=ev[n];
    if(e.k==='hit'){
      if(!racing(e.a,e.t)&&!racing(e.b,e.t)) continue;
      const key=Math.min(e.a,e.b)+':'+Math.max(e.a,e.b), p=last[key];
      if(p&&e.t-p.t<=win){if(e.v>p.v) p.v=e.v; continue;}
      all.push(last[key]={t:e.t,k:'hit',ri:e.a,with:e.b,by:e.by,crash:false,v:e.v});
    }else if(e.k==='rescue'){
      if(!racing(e.ri,e.t)) continue;
      const r={t:e.t,k:'rescue',ri:e.ri,with:null,by:null,crash:false,why:e.why};
      // look back through the window for a touch or a hard landing of this ski's
      for(let m=n-1;m>=0&&ev[m].t>=e.t-win;m--){
        const h=ev[m];
        if((h.k==='hit'&&(h.a===e.ri||h.b===e.ri))||(h.k==='land'&&h.ri===e.ri)) r.crash=true;
      }
      if(r.crash) for(let m=all.length-1;m>=0&&all[m].t>=e.t-2*win;m--){
        const h=all[m];
        if(h.t>=e.t-win&&h.t<=e.t&&((h.k==='hit'&&(h.ri===e.ri||h.with===e.ri))||(h.k==='land'&&h.ri===e.ri))) h.crash=true;
      }
      resc[e.ri]=(resc[e.ri]||0)+1;
      if(r.crash) crashResc[e.ri]=(crashResc[e.ri]||0)+1;
      all.push(r);
    }else if(e.k==='buoy'||e.k==='bank'||e.k==='land'||e.k==='off'){
      if(!racing(e.ri,e.t)) continue;
      all.push({t:e.t,k:e.k,ri:e.ri,with:null,by:null,crash:false,v:e.v});
    }
  }
  // a merged hit a rescue pointed at stays in, however soft: it is why the rescue is a crash
  return {inc:all.filter(e=>e.k!=='hit'||e.v>=hitV||e.crash),resc,crashResc};
}

// A hard crash: two or more crash rescues in a moto, or a DNF or a retirement after one (tech.md 3.6).
function teleHard(crashResc,out){return crashResc>=2||(crashResc>=1&&!!out);}

// The throw (GDD 6.5; tech.md 2.8 for the band's forms). Plain data in, plain data out.
// band: {lo,hi,moto} is the player's place; with vs:'camille' it is that rival's place; {moto, behind:'nico'} is landed
// by finishing behind that rival. f: {m (this moto, from 0), place, places: {id: place}, laps: the player's lap times,
// lostLast: places lost on the last lap, incLast: an incident of the player's on the last lap, rescLast: a rescue of the
// player's on the last lap, retired}.
// Gives null when there is no band on this moto, or {inBand, lastRatio, lostLast, incLast, verdict}:
// 'outside' the band; 'dx', the double-cross, outside it by winning the moto you were paid to lose; 'obvious', in the
// band but the last lap was more than 6% slower than the laps before it (a rescue on that lap excuses it: the time went
// somewhere everyone saw), or more than two places went on the last lap with no incident logged, or the player simply
// retired with no crash; otherwise 'ok'.
function teleThrow(band,f){
  if(!band) return null;
  if(band.moto!=null&&f.m!=null&&+band.moto!==f.m+1) return null;
  const places=f.places||{}, rv=band.behind||band.vs, rp=rv!=null?places[rv]:null, lo=band.lo!=null?band.lo:1, hi=band.hi!=null?band.hi:99;
  let inBand;
  if(band.behind!=null) inBand=rp!=null&&f.place>rp;
  else if(band.vs!=null) inBand=rp!=null&&rp>=lo&&rp<=hi;
  else inBand=f.place>=lo&&f.place<=hi;
  const laps=f.laps||[], n=laps.length;
  let lastRatio=1;
  if(n>=2){let a=0; for(let i=0;i<n-1;i++) a+=laps[i]; a/=n-1; if(a>0) lastRatio=teleR3(laps[n-1]/a);}
  const lostLast=Math.max(0,f.lostLast||0), incLast=!!f.incLast;
  // paid to lose means a band on your own result that leaves first place out
  const paidToLose=band.vs==null&&(band.behind!=null||lo>1);
  let verdict='ok';
  if(!inBand) verdict=paidToLose&&f.place===1?'dx':'outside';
  else if((lastRatio>TELE_LAP&&!f.rescLast)||(lostLast>TELE_LOST&&!incLast)||(f.retired&&!f.crash)) verdict='obvious';
  return {inBand,lastRatio,lostLast,incLast,verdict};
}

// The words on the throw chip: "Band 5–8", "Behind Nico", or the rival's name and places for a band on a rival.
function teleBandText(band){
  if(!band) return '';
  const nm=id=>{const r=RIDERS[teleRi(id)]; return r?r.name:String(id);}, span=band.lo===band.hi?''+band.lo:band.lo+'–'+band.hi;
  return band.behind!=null?'Behind '+nm(band.behind):band.vs!=null?nm(band.vs)+' '+span:'Band '+span;
}

// The field in the order it stands now: the finished by time, then the rest by how far round they are.
function teleNow(T){
  const N=T.N;
  return T.W.skis.slice().sort((a,b)=>a.fin!=null||b.fin!=null?(a.fin!=null?a.fin:1e9)-(b.fin!=null?b.fin:1e9):(b.lap*N+b.idx)-(a.lap*N+a.idx)).map(s=>s.ri);
}
// The seconds from rider a back to rider b at the last timing point both have reached: over zero, a was there first.
function teleGap(T,a,b){
  const qa=T.q[T.slot[a]], qb=T.q[T.slot[b]];
  if(!qa||!qb) return null;
  const c=Math.min(qa.tm.length,qb.tm.length)-1;
  return c<0?null:teleR3(qb.tm[c]-qa.tm[c]);
}

// For the HUD (draw.js): the newest pass flash while it is fresh, each marked rival's place and gap (over zero, the rival
// is ahead of the player by that many seconds), the throw chip and whether the player is in the band as things stand.
function teleHud(){
  const T=TELE;
  if(!T) return null;
  const W=T.W, ord=teleNow(T), place=ord.indexOf(T.me)+1, f=T.flashes[T.flashes.length-1];
  const marks=T.mark.filter(ri=>T.slot[ri]!=null).map(ri=>{
    const g=teleGap(T,ri,T.me);
    return {ri,id:RIDER_ID[ri],name:W.skis[T.slot[ri]].name,place:ord.indexOf(ri)+1,gap:g};
  });
  let band=null;
  const b=T.o.band;
  if(b&&(b.moto==null||T.o.m==null||+b.moto===T.o.m+1)){
    const places={}; ord.forEach((ri,i)=>{places[RIDER_ID[ri]]=i+1;});
    const v=teleThrow(b,{place,places,laps:[]});
    band={text:teleBandText(b),inBand:!!(v&&v.inBand)};
  }
  return {place,flash:f&&W.t-f.t<TELE_GAP?f:null,marks,band};
}

// The moto report (tech.md 3.6), built at the flag.
// x: {ord (the finishing order shell.js booked; worked out here if left out), rows ([{ri,t}], the board's times, for
// riders still on course), out (a rider, or riders, who did not finish: last, and no points), retired, forfeit,
// wk (weekend points so far, after this moto), seq, stop, m, cond, pace, nopts (these over teleBegin's)}.
function teleReport(x){
  const T=TELE;
  if(!T) return null;
  x=x||{};
  const W=T.W, o=T.o, N=T.N, M=T.M, me=T.me, skis=W.skis, pick=k=>x[k]!==undefined?x[k]:o[k]!==undefined?o[k]:null;
  const outs=x.out==null?[]:[].concat(x.out).map(teleRi), given={};
  for(const r of x.rows||[]) given[r.ri]=r.t;
  // A rider still on course is timed by the pace held so far, as shell.js's board does it.
  const ref=W.pl&&W.pl.fin!=null?W.pl.fin:W.t;
  const time=s=>{
    if(given[s.ri]!=null) return given[s.ri];
    if(s.fin!=null) return s.fin;
    const at=s.lap*N+s.idx, done=Math.max(1,(at-FRONT)*DS), left=Math.max(0,(W.laps*N-at)*DS);
    return ref+left/Math.max(90,done/Math.max(ref,1));
  };
  const tOf={}; for(const s of skis) tOf[s.ri]=time(s);
  const ord=x.ord?x.ord.slice():skis.map(s=>s.ri).sort((a,b)=>(outs.includes(a)?1:0)-(outs.includes(b)?1:0)||tOf[a]-tOf[b]);
  const win=tOf[ord[0]];
  const rows=ord.map(ri=>{
    const q=T.q[T.slot[ri]], s=skis[T.slot[ri]], laps=q?q.laps.map(teleR3):[];
    return {ri,t:teleR3(tOf[ri]),gap:teleR3(Math.max(0,tOf[ri]-win)),laps,best:laps.length?Math.min(...laps):null,fin:!!(s&&s.fin!=null)&&!outs.includes(ri)};
  });
  // turn 1 is the first timing point that is a buoy; the leaders are the first over the line each lap
  let h=T.cross.findIndex((row,gi)=>row&&(gi+T.g0)%M!==0); if(h<0) h=0;
  const first=T.cross[h]||[], leaders=[];
  for(let l=1;l<=W.laps;l++){const row=T.cross[l*M-T.g0]; if(row&&row.length) leaders.push(row[0]);}
  let changes=0, lead=null;
  for(const row of T.cross){if(!row||!row.length) continue; if(lead!=null&&row[0]!==lead) changes++; lead=row[0];}
  let fast=null;
  for(const q of T.q) q.laps.forEach((v,l)=>{if(!fast||v<fast.t) fast={ri:q.ri,t:teleR3(v),lap:l+1};});

  // incidents: what a ski did after its own flag is left out
  const fin={}; for(const s of skis) if(s.fin!=null) fin[s.ri]=s.fin;
  const I=teleIncidents(W.ev||[],{fin}), mine=e=>e.ri===me||e.with===me, theirs=e=>T.mark.includes(e.ri)||T.mark.includes(e.with);
  const keep=tele1st(I.inc,TELE_INC,mine,theirs).sort((a,b)=>a.t-b.t);
  const inc=keep.map(e=>({t:teleR3(e.t),k:e.k,ri:e.ri,with:e.with,by:e.by,crash:e.crash}));
  // passes: the player's first, then the marked rivals', then the rest, each in time order
  const pmine=p=>p.by===me||p.on===me, ptheirs=p=>T.mark.includes(p.by)||T.mark.includes(p.on);
  const passes=tele1st(T.passes,TELE_PASSES,pmine,ptheirs).map(p=>({t:teleR3(p.t),lap:p.lap,at:p.at,by:p.by,on:p.on}));

  // the player
  const mq=T.q[T.slot[me]], place=ord.indexOf(me)+1, grid=T.grid.indexOf(me)+1, retired=!!x.retired, forfeit=!!x.forfeit;
  const near=d=>{const ri=ord[place-1+d]; return place>0&&ri!=null?{ri,gap:teleR3(Math.abs(tOf[ri]-tOf[me]))}:null;};
  const uniq=a=>a.filter((v,i)=>a.indexOf(v)===i);
  const myPass=T.passes.filter(p=>p.by===me), myInc=I.inc.filter(mine), cr=I.crashResc[me]||0, mlaps=mq?mq.laps:[], best=mlaps.length?teleR3(Math.min(...mlaps)):null;
  const meOut=retired||outs.includes(me);
  const hitWith=ri=>I.inc.filter(e=>e.k==='hit'&&((e.ri===me&&e.with===ri)||(e.ri===ri&&e.with===me)));
  const rep={seq:pick('seq'),kind:'moto',stop:pick('stop'),m:pick('m'),site:W.site.id,cond:x.cond!==undefined?x.cond:o.cond!==undefined?o.cond:W.site.cond||null,
    pace:pick('pace'),nopts:!!pick('nopts'),grid:T.grid.slice(),ord,rows,
    holeshot:first.length?first[0]:null,t1:first.slice(0,4),fast,leaders,changes,passes,inc,
    me:mq?{grid,place,gained:grid-place,ahead:near(-1),behind:near(1),best,pb:best!=null&&o.pb>0&&best<o.pb,top:Math.round(mq.top*MPH),
      clean:myInc.length===0,passed:uniq(myPass.map(p=>p.on)),passedBy:uniq(T.passes.filter(p=>p.on===me).map(p=>p.by)),
      // mpass: passes made on marked rivals, for the story's fame (res.mpass); not in tech.md 3.6's list
      mpass:myPass.filter(p=>T.mark.includes(p.on)).length,
      resc:I.resc[me]||0,crashResc:cr,crash:teleHard(cr,meOut||(skis[T.slot[me]].fin==null&&x.dnf===true)),retired,forfeit}:null,
    rivals:{},band:null,wk:null};
  // the invented rivals in the field, and any other marked rider
  const places={}; ord.forEach((ri,i)=>{places[RIDER_ID[ri]!=null?RIDER_ID[ri]:ri]=i+1;});
  for(const ri of uniq(skis.map(s=>s.ri).filter(r=>RIDER_REAL[r]===0&&r!==me).concat(T.mark))){
    if(T.slot[ri]==null) continue;
    const hits=hitWith(ri), ps=myPass.filter(p=>p.on===ri);
    // a pass is clean when the pair did not touch from 2 s before the stretch it was made on to 2 s after it
    const dirty=p=>hits.some(e=>e.t>=p.t0-TELE_WIN&&e.t<=p.t+TELE_WIN);
    rep.rivals[RIDER_ID[ri]!=null?RIDER_ID[ri]:ri]={place:ord.indexOf(ri)+1,dnf:outs.includes(ri),ahead:ord.indexOf(ri)<ord.indexOf(me),
      contact:hits.length>0,cleanPass:ps.length>0&&!ps.some(dirty),iStarted:hits.some(e=>e.by===me)};
  }
  // the throw: the last lap begins the last time over the line before the flag (halfway round, in a one-lap race)
  if(o.band&&mq){
    const L=mq.laps.length, t0=L>=2?mq.tm[mq.tm.length-1]-mq.laps[L-1]:mq.tm.length?mq.tm[mq.tm.length>>1]:0;
    const p0=L>=2?mq.lp[L-2]+1:place, last=myInc.filter(e=>e.t>=t0);
    rep.band=teleThrow(o.band,{m:rep.m,place,places,laps:mlaps,lostLast:place-p0,incLast:last.length>0,rescLast:last.some(e=>e.k==='rescue'),retired,crash:rep.me.crash});
  }
  // weekend points so far: shell.js's own count if it gave one, or this moto's alone
  rep.wk=x.wk?x.wk.slice():telePts([ord],[outs],rep.nopts);
  T.rep=rep;
  return rep;
}

// Up to n of list: those a() picks first, then those b() picks, then the rest, each group in the order it came.
function tele1st(list,n,a,b){
  const A=[], B=[], C=[];
  for(const e of list) (a(e)?A:b(e)?B:C).push(e);
  return A.concat(B,C).slice(0,n);
}
// Moto points by rider for a list of finishing orders. outs[m]: who scores nothing in moto m.
function telePts(mo,outs,nopts){
  const wk=RIDERS.map(()=>0);
  if(!nopts) mo.forEach((ord,m)=>{const out=outs&&outs[m]!=null?[].concat(outs[m]).map(teleRi):[]; ord.forEach((ri,i)=>{if(!out.includes(ri)) wk[ri]+=PRO_PTS[i]||0;});});
  return wk;
}

// The weekend report (tech.md 3.6), from the stop's motos.
// x: {mo: the finishing orders of the motos that count, out: per moto who scored nothing (a rider, a list, or null),
// pts: series points before this weekend, hist: the overall orders of the weekends before it (for countback),
// me, stop, total (stops in the season, PRO_TOUR's if left out), seq, motos: the moto reports' seq numbers,
// crown, skipped, retired, forfeit, band (the weekend's throw verdict, from the moto report that had one)}.
// Any of the report's own fields given in x (wk, ord, series, standings and the rest) is used as given: shell.js books
// the season and its numbers win.
// The overall is the motos' points added up, a tie going to the better last moto, and it pays PRO_PTS to the series.
// The standings go on countback (more wins, then more seconds, and so on, then the better latest weekend).
function teleWeekend(x){
  x=x||{};
  const mo=x.mo||[], n=RIDERS.length, me=x.me!=null?teleRi(x.me):TELE?TELE.me:9, lastM=mo[mo.length-1]||[];
  const field=[]; for(const ord of mo) for(const ri of ord) if(!field.includes(ri)) field.push(ri);
  const wk=x.wk?x.wk.slice():telePts(mo,x.out,false);
  const pl=ord=>{const p=new Array(n).fill(0); (ord||[]).forEach((ri,i)=>{p[ri]=i+1;}); return p;};
  const p1=pl(mo[0]), p2=mo.length>1?pl(lastM):null, pL=pl(lastM);
  const ord=x.ord?x.ord.slice():field.slice().sort((a,b)=>wk[b]-wk[a]||pL[a]-pL[b]);
  const before=x.pts||new Array(n).fill(0), series=x.series?x.series.slice():before.map((v,ri)=>v+(ord.indexOf(ri)>=0?PRO_PTS[ord.indexOf(ri)]||0:0));
  // countback: how many firsts, seconds and so on each rider has over the season's weekends, this one included
  const hist=(x.hist||[]).concat([ord]), cnt=RIDERS.map(()=>new Array(n).fill(0)), latest=new Array(n).fill(n+1);
  for(const w of hist) w.forEach((ri,i)=>{cnt[ri][i]++;});
  ord.forEach((ri,i)=>{latest[ri]=i;});
  const all=[]; for(let ri=0;ri<n;ri++) if(series[ri]>0||field.includes(ri)||hist.some(w=>w.includes(ri))) all.push(ri);
  all.sort((a,b)=>{
    if(series[b]!==series[a]) return series[b]-series[a];
    for(let i=0;i<n;i++) if(cnt[a][i]!==cnt[b][i]) return cnt[b][i]-cnt[a][i];
    return latest[a]-latest[b]||a-b;
  });
  const top=all.length?series[all[0]]:0;
  const standings=x.standings||all.map((ri,i)=>({pos:i+1,ri,id:RIDER_ID[ri],pts:series[ri],wins:cnt[ri][0],pods:cnt[ri][0]+cnt[ri][1]+cnt[ri][2],last:latest[ri]<=n?latest[ri]+1:null,gap:top-series[ri]}));
  const total=x.total!=null?x.total:typeof PRO_TOUR!=='undefined'?PRO_TOUR.length:9, stop=x.stop!=null?x.stop:null, left=Math.max(0,total-1-(stop||0));
  const leader=x.leader!==undefined?x.leader:all.length?all[0]:null, gap=x.gap!==undefined?x.gap:top-(series[me]||0), final=x.final!==undefined?!!x.final:left===0;
  const rep={seq:x.seq!=null?x.seq:null,kind:'weekend',stop,ord,p1,p2,wk,series,
    // tie: the player's weekend total was level with another rider's, so the last moto decided between them
    tie:x.tie!==undefined?!!x.tie:field.some(ri=>ri!==me&&field.includes(me)&&wk[ri]===wk[me]),
    standings,leader,gap,alive:x.alive!==undefined?!!x.alive:PRO_PTS[0]*left>=gap,final,champ:x.champ!==undefined?x.champ:final?leader:null,
    skipped:!!x.skipped,retired:!!x.retired,forfeit:!!x.forfeit,band:x.band||null,motos:(x.motos||[]).slice()};
  if(x.crown) rep.crown=x.crown;
  return rep;
}
// ---------- arcade modes ----------
// Items: a race with item boxes and coins. Crates: a solo run down the course smashing crates, jumping ramps and dodging mines.
const ITEMS={boost:{name:'Turbo',col:'#ff8a3c'},mine:{name:'Mine',col:'#e4392c'},torp:{name:'Torpedo',col:'#38c6f4'},shield:{name:'Shield',col:'#2de0b0'}};
let objs=[], arc=null;
const isArc=()=>gmode==='items'||gmode==='crates';
function lanePt(j,o){const p=PATH[((j%N)+N)%N]; return {x:p.x-p.ty*o,y:p.y+p.tx*o,p};}
function addObj(t,j,o,extra){const q=lanePt(j,o), ob=Object.assign({t,x:q.x,y:q.y,j:((j%N)+N)%N,o,h:0,alive:true,resp:0,rot:hash(j,o|0,5)*TAU},extra||{}); objs.push(ob); return ob;}
// True where a spot in the lane lies between a turn buoy and the inside of the turn, close to the line through the buoy.
// A ski could only take something there by passing the buoy on its wrong side, which flowStep calls a missed buoy, so the
// item race leaves its boxes and coins out of those spots (today that is one box on Daytona's slalom, in both directions).
function wrongSide(j,o){
  const q=lanePt(j,o);
  for(const t of TURNS){
    // along and lat as in flowStep: past the buoy along the course there, and across the lane from its centre line
    const p=PATH[t.idx], sg=t.right?1:-1, along=(q.x-t.x)*p.tx+(q.y-t.y)*p.ty, lat=-(q.x-p.x)*p.ty+(q.y-p.y)*p.tx;
    if(Math.abs(along)<40&&sg*lat>t.d&&sg*lat<p.w+60) return true;
  }
  return false;
}
// how sharp the course is around index j
function bendAt(j,n){let k=0; for(let i=0;i<n;i++) k=Math.max(k,Math.abs(PATH[(j+i)%N].k)); return k;}
// predicted height of a ski launched off a ramp at speed v, dj path steps later
function rampArc(dj,v){const t=dj*DS/v, k=RAMP_KICK+.1*v; return Math.max(0,k*t-.5*GRAV*t*t);}
const RAMP_KICK=55;

function arcadeSetup(){
  objs=[]; arc={t:gmode,got:0,total:0,lives:3,cp:FRONT,cps:[],imm:0,hitSeen:0};
  for(const s of skis){s.top0=s.top; s.acc0=s.acc; s.coins=0; s.item=null; s.itemT=0; s.boost=0; s.spin=0; s.spinV=0; s.shield=0; s.rampCd=0; s.hits=0;}
  if(gmode==='crates'){
    // a solo run: the rivals stay at home, and one lap is the whole level
    for(const s of skis) if(!s.me&&s.g3){s.g3.visible=false; if(s.g3s) s.g3s.visible=false;}
    wd.skis=[pl]; skis=[pl]; ais=[]; wd.laps=1; LAPS=1;
    // checkpoints every fifth of a lap, or closer on a long lap, so a lost life never sends you far back
    const nc=Math.max(4,Math.floor(N/200));
    for(let c=1;c<=nc;c++) arc.cps.push(Math.round(FRONT+(N-FRONT)*c/(nc+1)));
    for(const j of arc.cps) for(const sd of [-1,1]) addObj('cp',j,sd*(PATH[j].w+6));
    const v=pl.top*.92;
    for(let j=FRONT+24;j<N-14;){
      const w=PATH[j].w, bend=bendAt(j,14), r=hash(j,3,91), inside=PATH[(j+6)%N].c;
      if(arc.cps.some(c=>j>=c-4&&j<c+14)){j+=6; continue;}
      if(bend>1/240){
        // a corner: crates on the inside line, nothing to hit
        for(let i=0;i<4;i++) addObj('crate',j+i*2,inside*w*.5);
        j+=12;
      }else if(r<.3&&bendAt(j,14)<1/380){
        // a ramp with crates hung in the air along the jump
        addObj('ramp',j,0);
        for(const dj of [5,8,11]) addObj('crate',j+dj,0,{h:Math.max(4,rampArc(dj,v)-2),air:true});
        j+=22;
      }else if(r<.47){
        // a line of crates on one side, with a mine guarding the other
        const o=(hash(j,4,91)<.5?-1:1)*w*.45;
        for(let i=0;i<4;i++) addObj('crate',j+i*2,o);
        addObj('mine',j+3,-o*.9);
        j+=15;
      }else if(r<.62){
        // a row of mines with one gap to thread
        const gap=Math.floor(hash(j,5,91)*3);
        for(let i=0;i<3;i++) if(i!==gap) addObj('mine',j,(i-1)*w*.55);
        addObj('crate',j+3,(gap-1)*w*.55);
        j+=16;
      }else{
        // a zigzag of crates across the lane
        for(let i=0;i<5;i++) addObj('crate',j+i*2,(i%2?1:-1)*w*.35);
        j+=16;
      }
    }
    arc.total=objs.filter(o=>o.t==='crate').length;
  }else{
    // three rows of item boxes and 14 coin groups a lap, or more on a long lap so they come as often as on the others
    const nb=Math.max(3,Math.floor(3*N/750)), ng=Math.max(14,Math.floor(14*N/750));
    for(let b=0;b<nb;b++){const j=Math.round(N*(nb===3?[.2,.5,.8][b]:(b+.5)/nb)), w=PATH[j].w; for(let i=0;i<5;i++) if(!wrongSide(j,(i-2)*w*.36)) addObj('box',j,(i-2)*w*.36);}
    for(let c=0;c<ng;c++){
      const j=Math.round(FRONT+20+(N-40)*(c+.5)/ng), o=PATH[(j+4)%N].c*PATH[j].w*.4*(hash(c,2,93)<.6?1:-1);
      for(let i=0;i<3;i++) if(!wrongSide(j+i*2,o)) addObj('coin',j+i*2,o,{h:3});
    }
  }
  if(G.on) g3Arcade();
}
function pickItem(s){
  const order=skis.slice().sort((a,b)=>(b.lap*N+b.idx)-(a.lap*N+a.idx)), r=skis.length>1?order.indexOf(s)/(skis.length-1):1;
  const w=[['boost',.15+.35*r],['torp',.4*r],['mine',.45-.3*r],['shield',.35-.25*r]];
  let x=Math.random()*w.reduce((a,b)=>a+b[1],0);
  for(const q of w){x-=q[1]; if(x<=0) return q[0];}
  return 'boost';
}
function useItem(s){
  const it=s.item; if(!it) return; s.item=null;
  if(it==='boost'){s.boost=1.6; if(s.me){blip(980,.25,'sawtooth',.1); buzz(15);}}
  else if(it==='shield') s.shield=8;
  else if(it==='mine'){const c=Math.cos(s.h), sn=Math.sin(s.h), o={t:'mine',x:s.x-c*44,y:s.y-sn*44,j:s.idx,o:0,h:0,alive:true,resp:0,rot:0,owner:s,arm:1,life:30}; objs.push(o); if(G.on) g3Obj(o);}
  else if(it==='torp'){
    const me=s.lap*N+s.idx; let tg=null, bd=1e9;
    for(const o of skis) if(o!==s&&o.fin==null){const d=o.lap*N+o.idx-me; if(d>0&&d<bd){bd=d; tg=o;}}
    const c=Math.cos(s.h), sn=Math.sin(s.h), o={t:'torp',x:s.x+c*30,y:s.y+sn*30,h:s.h,idx:s.idx,alive:true,owner:s,target:tg,life:7,rot:0};
    objs.push(o); if(G.on) g3Obj(o);
    if(s.me) blip(500,.2,'square',.08);
  }
  if(s.me) flash(ITEMS[it].name,'',600);
}
function hitSki(s,what){
  if(s.spin>0) return;
  if(s.shield>0){s.shield=0; if(s.me) flash('Blocked','',700); return;}
  s.spin=1.1; s.vx*=.35; s.vy*=.35; s.kick=Math.max(s.kick,32); s.coins=Math.max(0,s.coins-3); s.hits++;
  if(s.me){flash(what,'bad',900); shake=Math.max(shake,4); buzz(40); blip(110,.35,'sawtooth',.14);}
}
// Slide boost: hold a hard turn at speed and a charge builds. Let go once it has passed the first mark for a short burst,
// or past the second for a longer one. Rivals take one now and then out of the tight corners.
const SLIDE_A=.6, SLIDE_B=1.2;
function slideStep(dt){
  const s=pl, hard=Math.abs(inp.steer)>.5&&s.v>120&&s.air<=0&&s.spin<=0;
  if(hard){s.slideT=(s.slideT||0)+dt; s.slideSd=Math.sign(inp.steer);}
  else if(s.slideT>0){
    if(s.slideT>=SLIDE_A){const big=s.slideT>=SLIDE_B; s.boost=Math.max(s.boost,big?.9:.5); flash(big?'Big slide boost':'Slide boost','',600); blip(big?1100:900,.15,'sawtooth',.09); buzz(12);}
    s.slideT=0;
  }
  for(const a of ais) if(a.boost<=0&&a.v>120&&Math.abs(PATH[(a.idx+2)%N].k)>1/260&&Math.random()<dt*.5*a.skill) a.boost=.5;
}
// before the physics step: what boost, coins and a spin-out do to each ski's speed
function arcadePre(dt){
  if(gmode==='items') slideStep(dt);
  for(const s of skis){
    if(s.boost>0) s.boost-=dt;
    if(s.spin>0){s.spin-=dt; s.spinV=TAU*Math.min(1,(1.1-s.spin)/.9);} else s.spinV=0;
    if(s.shield>0) s.shield-=dt;
    if(s.rampCd>0) s.rampCd-=dt;
    const m=(1+.012*s.coins)*(s.boost>0?1.3:1)*(s.spin>0?.35:1);
    s.top=s.top0*m; s.acc=s.acc0*(s.boost>0?2.2:1)*(s.spin>0?.5:1);
  }
}
// after the physics step: pickups, hits, ramps, moving objects
function arcadeStep(dt){
  if(arc.imm>0) arc.imm-=dt;
  for(const o of objs){
    if(!o.alive){if(o.resp>0&&(o.resp-=dt)<=0) o.alive=true; continue;}
    if(o.brk!=null) continue;
    if(o.t==='torp'){
      o.life-=dt; if(o.life<=0){o.alive=false; o.dead=true; continue;}
      // follow the lane, and home in once the target is close
      let best=o.idx, bd=1e18;
      for(let k=-2;k<=12;k++){const j=(o.idx+k+N)%N, p=PATH[j], d=(p.x-o.x)**2+(p.y-o.y)**2; if(d<bd){bd=d; best=j;}}
      o.idx=best;
      const tg=o.target&&o.target.fin==null?o.target:null, p=PATH[(o.idx+5)%N];
      let ax=p.x, ay=p.y;
      if(tg&&Math.hypot(tg.x-o.x,tg.y-o.y)<600){ax=tg.x; ay=tg.y;}
      o.h+=clamp(angDiff(Math.atan2(ay-o.y,ax-o.x),o.h),-4*dt,4*dt);
      const sp=VMAX*1.55; o.x+=Math.cos(o.h)*sp*dt; o.y+=Math.sin(o.h)*sp*dt;
    }
    if(o.t==='mine'&&o.life!=null){o.life-=dt; if(o.arm>0) o.arm-=dt; if(o.life<=0){o.alive=false; o.dead=true; continue;}}
    for(const s of skis){
      const dx=s.x-o.x, dy=s.y-o.y, d2=dx*dx+dy*dy, hop=s.air>0?s.z-s.hw:0;
      if(o.t==='crate'){
        if(d2<24*24&&(o.air?(s.air>0&&Math.abs(hop-o.h)<9):hop<8)){o.alive=false; o.brk=0; arc.got++; blip(620+arc.got%5*60,.06,'square',.07); if(G.on) g3Spark(o);}
      }else if(o.t==='mine'){
        if(d2<20*20&&hop<6&&!(o.owner===s&&o.arm>0)){
          if(gmode==='crates'){if(arc.imm<=0) loseLife();}
          else{hitSki(s,'Mine'); o.alive=false; o.dead=!!o.life; o.resp=o.life?0:6;}
          if(G.on) g3Boom(o);
        }
      }else if(o.t==='ramp'){
        const p=PATH[o.j], along=dx*p.tx+dy*p.ty, across=-dx*p.ty+dy*p.tx;
        if(s.air<=0&&s.rampCd<=0&&Math.abs(along)<22&&Math.abs(across)<40){s.kick=Math.max(s.kick,RAMP_KICK+.1*s.v); s.rampCd=1.5; if(s.me){blip(300,.3,'sine',.12); flash('Air!','',600);}}
      }else if(o.t==='box'){
        if(d2<22*22&&hop<8){o.alive=false; o.resp=.5; if(!s.item){s.item=pickItem(s); s.itemT=.6+Math.random()*1.8; if(s.me){flash(ITEMS[s.item].name,'',700); blip(880,.08,'square',.08);}}}
      }else if(o.t==='coin'){
        if(d2<20*20&&hop<10){o.alive=false; o.resp=8; if(s.coins<10){s.coins++; if(s.me) blip(1200,.05,'sine',.06);}}
      }else if(o.t==='torp'){
        if(s!==o.owner&&d2<22*22){hitSki(s,'Torpedo'); o.alive=false; o.dead=true; if(G.on) g3Boom(o); break;}
      }
    }
  }
  for(let i=objs.length-1;i>=0;i--) if(objs[i].dead){if(objs[i].m&&G.on) g3Drop(objs[i]); objs.splice(i,1);}
  if(gmode==='items'){
    // the rivals use what they pick up: a torpedo when someone is in range ahead, the rest after a moment
    for(const s of ais){
      if(!s.item) continue;
      s.itemT-=dt;
      if(s.itemT>0) continue;
      if(s.item==='torp'){
        const me=s.lap*N+s.idx; let near=false;
        for(const o of skis) if(o!==s){const d=o.lap*N+o.idx-me; if(d>0&&d*DS<700) near=true;}
        if(!near&&s.itemT>-5) continue;
      }
      useItem(s);
    }
  }else{
    // checkpoints
    for(const c of arc.cps) if(pl.idx>=c&&arc.cp<c&&pl.idx<c+40){arc.cp=c; flash('Checkpoint','',800); blip(760,.15,'sine',.08);}
  }
}
function loseLife(){
  arc.lives--; arc.imm=2.5;
  flash(arc.lives>0?'Mine · '+arc.lives+(arc.lives>1?' lives left':' life left'):'Out of lives','bad',1200); shake=5; buzz(60); blip(90,.5,'sawtooth',.16);
  if(arc.lives<=0){crateFinish(false); return;}
  pl.idx=arc.cp; rescue(pl,wd); pl.resc--;
}
function crateFinish(done){
  mode='done'; finT=done?pl.fin:wd.t; setLive(false); pl.ai=true; pl.skill=.8;
  const f=arc.total?arc.got/arc.total:0, medal=!done?-1:f>=.9?0:f>=.7?1:f>=.45?2:3;
  el.place.textContent=['Gold','Silver','Bronze','Finished','Out of lives'][medal<0?4:medal];
  el.resEyebrow.textContent='Crate run · '+site.name;
  statCells([['Crates',arc.got+' of '+arc.total],['Time',fmt(finT)],['Lives',String(Math.max(0,arc.lives))],['Medal',medal<0?'–':['Gold','Silver','Bronze','None'][medal]]]);
  board([]);
  const bk='crates1.'+site.id, best=parseInt(load(bk),10)||0;
  if(arc.got>best) store(bk,arc.got);
  const prize=Math.round((arc.got*15+(medal>=0&&medal<3?[800,400,200][medal]:0))*CLASSES[gar.cls].pay/10)*10;
  gar.cash+=prize; saveGar();
  el.sum.textContent=(done?'':'You ran out of lives. ')+'Prize '+money(prize)+'. Best here: '+Math.max(best,arc.got)+' crates.'+(medal>0&&done?' Gold needs 90% of the crates.':'');
  el.again.textContent='Run it again'; resAction=startCountdown; el.swap.hidden=false; el.podBtn.hidden=true;
  resAt=clock+1.1;
  if(medal===0){celebrate(false); resAt=clock+3.4;}
}
// the held item, drawn as a button at the foot of the screen; coins beside it
function itemBtn(){return {x:W/2,y:H-74,r:38};}
function arcadeOverlay(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(!G.on){
    // overhead view: the objects as simple marks
    for(const o of objs){
      if(!o.alive&&o.t!=='ramp') continue;
      const dx=o.x-camX, dy=o.y-camY, sx=V.ox+zoom*(dx*V.c-dy*V.s), sy=V.oy+zoom*(dx*V.s+dy*V.c);
      if(sx<-30||sx>W+30||sy<-30||sy>H+30) continue;
      ctx.fillStyle=o.t==='crate'?'#c98a3e':o.t==='mine'?'#1b2227':o.t==='box'?'#a78bfa':o.t==='coin'?'#ffc62a':o.t==='torp'?'#38c6f4':o.t==='cp'?'#f1fbf8':'#ffc62a';
      const r=(o.t==='ramp'?20:o.t==='coin'?4:8)*zoom*1.6;
      ctx.beginPath(); if(o.t==='crate'||o.t==='box'||o.t==='ramp') ctx.rect(sx-r,sy-r,r*2,r*2); else ctx.arc(sx,sy,r,0,TAU); ctx.fill();
    }
  }
  if(gmode==='items'&&(mode==='race'||mode==='count')){
    const b=itemBtn(), it=pl.item;
    ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,TAU); ctx.fillStyle=it?ITEMS[it].col:'rgba(6,20,26,.45)'; ctx.fill();
    ctx.lineWidth=3; ctx.strokeStyle='rgba(241,251,248,.85)'; ctx.stroke();
    ctx.font="italic 800 "+(it?17:13)+"px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle=it?'#06202a':'rgba(241,251,248,.7)'; ctx.fillText(it?ITEMS[it].name.toUpperCase():'NO ITEM',b.x,b.y+1);
    ctx.font="700 14px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.fillStyle='#ffc62a';
    ctx.fillText('COINS '+pl.coins+'/10',b.x,b.y-b.r-14);
    // the slide charge: an arc round the button that turns orange at the first mark and red at the second
    if(pl.slideT>0){
      const k=Math.min(1,pl.slideT/SLIDE_B);
      ctx.beginPath(); ctx.arc(b.x,b.y,b.r+8,-Math.PI/2,-Math.PI/2+TAU*k); ctx.lineWidth=7;
      ctx.strokeStyle=pl.slideT>=SLIDE_B?'#e4392c':pl.slideT>=SLIDE_A?'#ff8a3c':'rgba(241,251,248,.6)'; ctx.stroke();
      if(pl.slideT>=SLIDE_A){ctx.font="italic 800 15px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.fillStyle='#ff8a3c'; ctx.fillText('LET GO TO BOOST',b.x,b.y-b.r-34);}
    }
  }
}

// ---------- input ----------
function readInput(dt){
  const kS=(keys.right?1:0)-(keys.left?1:0);
  inp.brk=keys.lift?1:0;
  // In Slide the touch that launched the ski off the line is not a braking thumb, even with the steering thumb already down,
  // until it is lifted.
  const more=ptrs.size-(ST.id!=null&&ptrs.has(ST.id)?1:0);
  if(opt.ctrl==='slide'&&stick){
    // the bars follow the thumb: slide it left or right of where it landed. A second thumb is the brake.
    const dx=stick.x-stick.ox, a=Math.abs(dx)-5;
    inp.steer=a>0?clamp((dx<0?-a:a)/(SLIDE[opt.feel]||SLIDE.mid),-1,1):0; inp.dig=false;
    if(more) inp.brk=1;
    return;
  }
  let L=keys.left, R=keys.right;
  if(opt.ctrl==='hold') for(const x of ptrs.values()){if(x<W/2)L=true;else R=true;}
  else if(more) inp.brk=1;
  if(L!==padL){padL=L; el.padL.classList.toggle('on',L);}
  if(R!==padR){padR=R; el.padR.classList.toggle('on',R);}
  // A side held turns that way; both sides together is the brake. Thumbs that overlap for a moment while
  // swapping sides are not braking: until the overlap has lasted, the newer thumb steers.
  if(L&&R){
    bothT+=dt;
    if(bothT>.14){inp.steer=0; inp.brk=1;} else inp.steer=lastSide;
  }else{bothT=0; inp.steer=R?1:L?-1:kS;}
  inp.dig=true;
}

function spray(dt){
  for(const s of skis){
    if(s.v<90||parts.length>150) continue;
    const hard=Math.abs(s.lean)>.55||Math.abs(s.slip)>36, wet=s.rough>.45;
    if(!hard&&!wet) continue;
    if(Math.random()>dt*(hard?34:20)) continue;
    const c=Math.cos(s.h), sn=Math.sin(s.h), out=s.lean>0?-1:1, k=hard?out:(Math.random()<.5?-1:1);
    parts.push({x:s.x-c*12-sn*k*9,y:s.y-sn*12+c*k*9,vx:s.vx*.35-sn*k*70,vy:s.vy*.35+c*k*70,r:3+Math.random()*3,life:1,max:.35+Math.random()*.25});
  }
}

// ---------- the start ----------
// In a race or a tour (and so in the city's open races and race weekends) the start is the player's. The band drops at a
// moment nobody can predict, BAND_WIN seconds after the 1 card, and the ski goes on the first fresh tap or up arrow after
// it. A fresh tap after the 1 card and before the band jumps it: the ski is then held START_JUMP seconds from the band. With
// no tap the ski goes by itself START_LATE seconds after the band. Each rival leaves RIV_REACT later than its launch rating
// alone would say, give or take RIV_JIT each race, which stands for the time a person's eye, thumb and screen take.
// Every other mode keeps the band at 3 s and the ski's own .1 s launch: in items the up arrow is the item button, crates
// are solo, the drag strip has its own tree, and runs from the law are tuned to that launch.
// The window, the jump hold and RIV_REACT are first guesses, for Dustin to set once he has done a few starts on his phone.
const BAND_WIN=[.8,2.0], START_JUMP=1.0, START_LATE=.5, RIV_REACT=.08, RIV_JIT=.04;
//<R2 pro start>
// a pro moto and a duel start on the player's reaction too; qualifying and practice are ridden alone and keep the plain launch
const reactStart=()=>gmode==='single'||gmode==='tour'||gmode==='pro'||gmode==='duel';
//</R2>
// The start as it happens. band: when the band drops, on the countT clock. taps1 and tapsB: the tap count at the 1 card and
// at the band, so that only fresh taps count. go: the ski has been let go. react: seconds from the band to the launching tap.
// jump, late: how it went otherwise. at: how far along the course (lap*N+idx) the first turn buoy is. turn1: the player's
// place when the first ski got round it. tap: the pointer of the latest tap (null for a key). id: the launching pointer.
const ST={band:3,taps1:0,tapsB:0,go:false,jump:false,late:false,react:null,turn1:null,at:0,tap:null,id:null};
function startText(){return ST.jump?'Jump':ST.late?'Late':ST.react!=null?ST.react.toFixed(3).replace(/^0/,''):'–';}

// ---------- frame ----------
const CFG={aids:true,rate:3.6,lock:1,help:HELP};
function update(dt){
  {const f=FEEL[opt.feel]||FEEL.mid; CFG.aids=opt.aids==='on'; CFG.rate=f[0]; CFG.lock=f[1];}
  clock+=dt; wd.env.t=clock;
  if(flashUntil&&clock>flashUntil){el.flash.className='flash';flashUntil=0;}
  if(resAt&&clock>=resAt){resAt=0; if(mode==='done') el.result.hidden=false;}
  // The ski waits on the line for a fresh tap after the band, or goes by itself once START_LATE has run out. This comes
  // before the touches are read, so the launching touch is never taken for a brake, not even for one step.
  if(mode==='race'&&reactStart()&&!ST.go&&pl.hold>8){
    if(taps!==ST.tapsB){
      ST.go=true; ST.react=wd.t; ST.id=ST.tap; pl.hold=0;
      // Any other touch already down (bar Slide's steering thumb) was resting from before: it is forgotten until it is
      // lifted, so it can neither brake with the launching touch nor fight it for the bars.
      for(const id of [...ptrs.keys()]) if(id!==ST.id) ptrs.delete(id);
      flash(ST.react.toFixed(3),'big',700); blip(1040,.08,'square',.1); buzz(20);
    }else if(wd.t>=START_LATE){ST.go=ST.late=true; pl.hold=0; flash('Late off the line','bad',900);}
  }
  readInput(dt);
  if(typeof pinInput==='function'&&(mode==='race'||mode==='count')) pinInput();
  if(cele) celeStep(dt);
  if(gmode==='drag'){if(mode!=='idle') dragUpdate(dt);}
  else{
  if(mode==='count'){
    countT+=dt;
    // as on a real line: the 2 card, the 1 card, then the band goes, at 3 s or, in a race or a tour, when nobody can predict
    if(card<1&&countT>=.7){card=1; flash('2','big',800); blip(440,.12,'square',.1);}
    if(card<2&&countT>=1.8){card=2; flash('1','big',800); blip(440,.12,'square',.1); ST.taps1=taps;}
    // A fresh tap after the 1 card jumps the band. One seen in the step the band falls was made before it could be seen.
    if(reactStart()&&card===2&&!ST.jump&&taps!==ST.taps1){ST.jump=true; flash('Jumped the band','bad',1400); blip(150,.4,'sawtooth',.12); buzz(40);}
    if(countT>=ST.band){
      mode='race'; wd.go=true; el.banner.hidden=true;
      if(reactStart()){
        // a jumper is held from the band; a ski on autopilot (the test hook) goes as it always has; anyone else waits for a tap
        pl.hold=ST.jump?START_JUMP:pl.ai?.1:9; ST.tapsB=taps;
      }
      if(ST.jump) flash('Jumped the band','bad',START_JUMP*1000); else flash('Go','big now',650);
      blip(880,.35,'square',.14); buzz(30);
    }
  }
  if(mode==='podium'){if(cer) cer.t+=dt;}
  else if(mode!=='idle'){
    if(isArc()&&mode==='race') arcadePre(dt);
    if(mode==='race') playerDrive(pl,wd,dt,inp,CFG);
    else if(mode==='count'){pl.steer=0; pl.thr=0; pl.brk=0;}
    simStep(wd,dt);
    if(mode==='race') stampSkis();
    //<R2 pro step>
    if(HX.pro&&mode==='race') proStep(dt);
    //</R2>
    if(isArc()&&mode==='race') arcadeStep(dt);
    if(mode==='race'){
      if(pl.v>stat.vmax) stat.vmax=pl.v;
      // The holeshot: once the first ski is round the first turn buoy, the player's place then is kept and called out.
      if(reactStart()&&ST.turn1==null&&ST.at>0){
        let lead=null;
        for(const s of skis) if(s.lap*N+s.idx>=ST.at&&(!lead||s.lap*N+s.idx>lead.lap*N+lead.idx)) lead=s;
        if(lead){
          ST.turn1=place();
          if(ST.turn1===1){flash('Holeshot','',1400); blip(990,.25,'square',.12); buzz(25);}
          else{let o=null; for(const s of ais) if(!o||s.lap*N+s.idx>o.lap*N+o.idx) o=s; flash(o.name+' holeshot','',1400);}
        }
      }
      // Runs from the law (a getaway line) and the crate run (crates and mines sit across the lane) do not judge missed buoys.
      const f=flowStep(pl,wd,!wd.run&&gmode!=='crates');
      if(f>0||f===-2) stat.turns++;
      if(f===1){
        stat.clean++; blip(700+pl.flow*90,.07,'sine',.07); buzz(8);
        // the first turn buoy's flash is the holeshot call instead
        if(pl.flow>flowShown&&!(reactStart()&&stat.turns===1)) flash(pl.flow===5?'Full flow':'Flow '+pl.flow,'',pl.flow===5?900:550);
      }else if(f===-2){
        // a buoy left on the wrong side: flowStep has taken the flow, and the engine is held back for a while
        stat.miss++; pl.miss=MISS_HOLD; flash('Missed buoy','bad',1100); blip(130,.35,'sawtooth',.14); buzz(30);
      }else if(f<0) blip(200,.2,'sawtooth',.1);
      // off course: the call repeats while it lasts, but not over a missed buoy called in the last 1.1 s
      if(pl.out>0){if(pl.out<=dt*1.5) stat.off++; if(!(pl.miss>MISS_HOLD-1.1)) flash('Off course','bad',300);}
      if(pl.resc!==rescSeen){rescSeen=pl.resc; flash('Back on course','',1100);}
      // a named checkpoint passed: its name and the time so far
      if(wd.cps) for(let i=0;i<wd.cps.length;i++){
        const c=wd.cps[i], k=pl.lap*64+i;
        if(!cpSeen.has(k)&&pl.lap>=0&&(pl.idx-c.idx+N)%N<30){
          cpSeen.add(k); cpT.push(wd.t);
          const d=recDelta(rec&&rec.cp,cpT.length-1,wd.t); flash(c.name+' · '+fmt(wd.t),d.cls,1600,d.txt);
        }
      }
      // a one-lap race is on its last lap from the start: the white flag comes out once the field is under way
      if(LAPS===1&&!isArc()&&!cpSeen.has(-1)&&pl.lap===0&&pl.idx>FRONT+40){cpSeen.add(-1); flash('White flag · one lap','',1600); whiteFlag();}
      // laps count up only: dropping back behind the line and crossing it again is not a lap
      if(pl.lap>lapSeen){
        const lt=wd.t-lapStart; lapStart=wd.t; lastLap=lt; splits.push(wd.t);
        if(!(bestLap>0)||lt<bestLap) bestLap=lt;
        if(pl.lap<LAPS){
          // every crossing shows the lap just finished, and how it stands against the same crossing of the record race
          const d=recDelta(rec&&rec.sp,pl.lap-1,wd.t);
          flash((pl.lap===LAPS-1?'White flag · ':'Lap '+(pl.lap+1)+' · ')+fmt(lt),d.cls,1600,d.txt);
          // a note for each lap crossed, and the white flag's double note for the last lap (the finish has its own)
          if(pl.lap===LAPS-1) whiteFlag(); else blip(660,.12,'square',.09);
        }
        lapSeen=pl.lap;
      }
      knocks(dt);
      if(pl.lands!==landSeen){
        // back on the water: a splash, and a warning if the bars were turned when it came down
        landSeen=pl.lands; shake=Math.max(shake,Math.min(5,pl.land*.07)); splash(pl.land);
        if(pl.land>18&&pl.crook>.7){stat.rough++; flash('Rough landing','bad',700); buzz(18);}
      }
      if(gmode==='run'&&runTick(dt)){}
      else if(pl.fin!=null) finish();
    }
    if(!G.on) spray(dt);
  }
  }

  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i]; p.life-=dt/p.max; p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.life<=0){parts[i]=parts[parts.length-1];parts.pop();}
  }
  for(const g of TURNS) if(g.wob>0) g.wob=Math.max(0,g.wob-dt*2.5);
  shake=calm?0:Math.max(0,shake-dt*22);

  // Camera. The view follows the course, not the bars: the lane ahead always runs up the screen, so left is left and
  // right is right, and a tap on the bars turns the ski without swinging the whole picture.
  const zr=viewZoom(); let zt;
  if(mode==='idle'){
    idleS=(idleS+dt*4)%N;
    const i=Math.floor(idleS), p=PATH[i], f=Math.min(1,dt*2);
    camX+=(p.x-camX)*f; camY+=(p.y-camY)*f; camA+=angDiff(PATH[(i+10)%N].h,camA)*Math.min(1,dt*.9); zt=zr*.8;
  }else{
    const a=PATH[(pl.idx+2+Math.round(pl.v*.4/DS))%N].h, f=Math.min(1,dt*16);
    camA+=angDiff(a,camA)*Math.min(1,dt*2.5);
    camX+=(pl.x-camX)*f; camY+=(pl.y-camY)*f;
    zt=zr*(mode==='count'?.92:1-.04*pl.v/VMAX);
  }
  zoom+=(zt-zoom)*Math.min(1,dt*1.5);
  hud(dt);
}

function hud(dt){
  if(gmode==='drag'){dragHud(dt); return;}
  if(gmode==='run'){runHud(); return;}
  if(gmode==='crates'){set(el.pos,String(arc?arc.got:0)); set(el.lap,String(arc?Math.max(0,arc.lives):3)); set(el.time,fmt(mode==='done'?finT:mode==='race'?wd.t:0)); set(el.mph,String(Math.round(pl.v*MPH))); set(el.gapA,''); set(el.gapB,''); return;}
  const racing=mode==='race', t=mode==='done'?finT:racing?wd.t:0;
  set(el.pos,String(racing||mode==='done'?place():1));
  set(el.time,fmt(t));
  set(el.lap,String(clamp(pl.lap+1,1,LAPS)));
  set(el.mph,String(Math.round(pl.v*MPH)));
  set(el.rpm,(Math.round(pl.rpm/50)*50).toLocaleString('en-US')+' rpm');
  const f=clamp((pl.rpm-1200)/7700,0,1);
  if(Math.abs(f-revShown)>.004){revShown=f; el.revFill.style.transform='scaleX('+(1-f).toFixed(3)+')';}
  if(pl.flow!==flowShown){
    flowShown=pl.flow;
    for(let i=0;i<5;i++) el.flow.children[i+1].className=i<pl.flow?'on':'';
  }
  gapT-=dt;
  if(gapT<=0){
    gapT=.25; tagA=tagB=null;
    let a='',b='',ca='',cb='';
    if(racing){
      // the nearest rider ahead and behind; of riders who have finished, the last one in is the nearest ahead
      const me=pl.lap*N+pl.idx, sp=Math.max(110,pl.v); let ad=1e12, bd=1e12;
      for(const s of ais){
        const d=s.fin!=null?1e9-s.fin:s.lap*N+s.idx-me;
        if(d>0&&d<ad){ad=d;tagA=s;}
        if(d<=0&&-d<bd){bd=-d;tagB=s;}
      }
      // Intervals in seconds: how long ago the rider ahead was where you are, and how long ago you were where the rider behind is.
      // A rider who has finished is as far ahead as where they crossed the line.
      const ia=tagA?interval(tagA,pl,tagA.fin!=null?tagA.pg-me:ad,sp):null, ib=tagB?interval(pl,tagB,bd,sp):null;
      a=tagA?'▲ '+tagA.name+' '+(ia?ia.v.toFixed(1):'+1 lap'):'▲ Leading';
      b=tagB?'▼ '+tagB.name+' '+(ib?ib.v.toFixed(1):'+1 lap'):'';
      // The trend over the last three seconds, for the same rider read from the stamps both times: green when the rider ahead
      // comes back to you or the rider behind drops away, red the other way.
      const o=gapH.length>=GAP_HIST?gapH[0]:null, tr=(x,y)=>x&&y&&x.ok&&y.ok&&Math.abs(x.v-y.v)>GAP_TREND?x.v-y.v:0;
      if(o&&o.a===tagA){const t=tr(ia,o.ia); ca=t<0?'up':t>0?'dn':'';}
      if(o&&o.b===tagB){const t=tr(ib,o.ib); cb=t>0?'up':t<0?'dn':'';}
      gapH.push({a:tagA,ia,b:tagB,ib}); if(gapH.length>GAP_HIST) gapH.shift();
    }
    //<R2 marked rivals>
    // with marked rivals the second line is theirs: each one's gap to you
    if(HX.pro&&racing){const m=proMarkLine(); if(m){b=m; cb='';}}
    //</R2>
    set(el.gapA,a); set(el.gapB,b);
    if(el.gapA.className!==ca) el.gapA.className=ca;
    if(el.gapB.className!==cb) el.gapB.className=cb;
  }
}

// ---------- drawing ----------
// One sun: every shadow falls the same way across the water.
const SHX=5, SHY=7, RES=3;
const ART={
  havasu:{deep:'#145c78',shal:'#63c7c0',wet:'#b9a06c',sand:'#dcc797',top:'#bfa76f',tree:'#7d8c4c',kind:'scrub',wind:.5,glint:105,trough:72},
  pattaya:{deep:'#0c4a86',shal:'#62d2da',wet:'#cbb886',sand:'#efe1b6',top:'#4a9150',tree:'#2f7d3f',kind:'palm',wind:.9,glint:125,trough:84},
  bayou:{deep:'#26382c',shal:'#5f7150',wet:'#4b3f29',sand:'#6d5b3b',top:'#417d3d',tree:'#2a5a30',kind:'canopy',wind:.2,glint:62,trough:64},
  arena:{deep:'#123a52',shal:'#3a8a96',wet:'#5a5f66',sand:'#7a7f86',top:'#6b8f4a',tree:'#3f6b3a',kind:'canopy',wind:.3,glint:90,trough:60},
  glacier:{deep:'#0b3a4c',shal:'#4f9aa6',wet:'#545b5a',sand:'#8b8f8c',top:'#3f5f3c',tree:'#24452e',kind:'canopy',wind:.6,glint:110,trough:70},
  lagoon:{deep:'#0a6f8a',shal:'#5fe0d8',wet:'#d9c99a',sand:'#f4ecd2',top:'#5aa35a',tree:'#2f8a45',kind:'palm',wind:.4,glint:125,trough:80},
  cayman:{deep:'#0a5d86',shal:'#46d4d2',wet:'#dccb9c',sand:'#f6efd8',top:'#5d9e4f',tree:'#2f8a45',kind:'palm',wind:.6,glint:125,trough:90},
  river:{deep:'#1c4a56',shal:'#4f8f93',wet:'#8c8a84',sand:'#b8b4aa',top:'#5c8f48',tree:'#3d7440',kind:'canopy',wind:.3,glint:90,trough:64},
  redrock:{deep:'#11707b',shal:'#66cfbf',wet:'#a35b3c',sand:'#cf7c54',top:'#b6633d',tree:'#72834a',kind:'scrub',wind:.7,glint:112,trough:72}};
const TENTS=['#f4f6f3','#d8382c','#2b7fd9','#f2b824','#1f9d8a','#f07a1c'];
let art=ART.havasu, ripPat=null, sandPat=null, topPat=null, treeSpr=null, shoalSpr=null, lightCv=null;
const SPR={}, shapeSpr=[];

function mk(w,h){const c=document.createElement('canvas'); c.width=Math.max(2,Math.ceil(w)); c.height=Math.max(2,Math.ceil(h)); return c;}
function rgb(hex){const n=parseInt(hex.slice(1),16); return [n>>16,(n>>8)&255,n&255];}
function mix(a,b,t){const x=rgb(a), y=rgb(b); return 'rgb('+Math.round(x[0]+(y[0]-x[0])*t)+','+Math.round(x[1]+(y[1]-x[1])*t)+','+Math.round(x[2]+(y[2]-x[2])*t)+')';}
function shade(hex,f){return f>=0?mix(hex,'#ffffff',f):mix(hex,'#000000',-f);}
function rr(x,x0,y0,w,h,r){x.beginPath(); x.moveTo(x0+r,y0); x.arcTo(x0+w,y0,x0+w,y0+h,r); x.arcTo(x0+w,y0+h,x0,y0+h,r); x.arcTo(x0,y0+h,x0,y0,r); x.arcTo(x0,y0,x0+w,y0,r); x.closePath();}
function softDisc(col,stops){
  const c=mk(128,128), x=c.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64), k=rgb(col);
  for(const s of stops) g.addColorStop(s[0],'rgba('+k[0]+','+k[1]+','+k[2]+','+s[1]+')');
  x.fillStyle=g; x.fillRect(0,0,128,128); return c;
}

// ----- things painted once and reused -----
function buoySprite(col){
  const c=mk(72,72), x=c.getContext('2d'), g=x.createRadialGradient(27,25,2,36,36,30);
  g.addColorStop(0,shade(col,.62)); g.addColorStop(.36,col); g.addColorStop(1,shade(col,-.52));
  x.fillStyle=g; x.beginPath(); x.arc(36,36,30,0,TAU); x.fill();
  x.lineWidth=2; x.strokeStyle='rgba(6,32,42,.45)'; x.stroke();
  x.strokeStyle='rgba(255,255,255,.2)'; x.lineWidth=3; x.beginPath(); x.arc(36,36,19,0,TAU); x.stroke();
  x.fillStyle='rgba(255,255,255,.82)'; x.beginPath(); x.ellipse(25,23,6,4,-.6,0,TAU); x.fill();
  return c;
}
function tentSprite(col){
  const c=mk(64,64), x=c.getContext('2d'), s=20, cx=28, cy=28;
  x.fillStyle='rgba(6,32,42,.3)'; x.fillRect(cx-s+6,cy-s+8,s*2,s*2);
  // four canopy faces, each catching the sun differently
  const faces=[[.2,-s,-s,s,-s],[.04,-s,-s,-s,s],[-.14,s,-s,s,s],[-.28,-s,s,s,s]];
  for(const f of faces){x.fillStyle=shade(col,f[0]); x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+f[1],cy+f[2]); x.lineTo(cx+f[3],cy+f[4]); x.closePath(); x.fill();}
  x.strokeStyle='rgba(6,32,42,.35)'; x.lineWidth=1; x.strokeRect(cx-s,cy-s,s*2,s*2);
  return c;
}
function umbSprite(col){
  const c=mk(56,56), x=c.getContext('2d'), cx=24, cy=24, r=18;
  x.fillStyle='rgba(6,32,42,.3)'; x.beginPath(); x.arc(cx+6,cy+8,r,0,TAU); x.fill();
  for(let i=0;i<8;i++){x.fillStyle=i%2?'#f6f7f4':col; x.beginPath(); x.moveTo(cx,cy); x.arc(cx,cy,r,i*TAU/8,(i+1)*TAU/8); x.closePath(); x.fill();}
  const g=x.createRadialGradient(cx-6,cy-6,2,cx,cy,r); g.addColorStop(0,'rgba(255,255,255,.3)'); g.addColorStop(1,'rgba(0,0,0,.22)');
  x.fillStyle=g; x.beginPath(); x.arc(cx,cy,r,0,TAU); x.fill();
  x.fillStyle='rgba(6,32,42,.6)'; x.beginPath(); x.arc(cx,cy,1.6,0,TAU); x.fill();
  return c;
}
function carSprite(col){
  const c=mk(64,36), x=c.getContext('2d');
  x.fillStyle='rgba(6,32,42,.3)'; rr(x,9,9,48,22,5); x.fill();
  const g=x.createLinearGradient(0,4,0,26); g.addColorStop(0,shade(col,.28)); g.addColorStop(1,shade(col,-.28));
  x.fillStyle=g; rr(x,4,4,48,22,5); x.fill();
  x.fillStyle='rgba(10,22,30,.85)'; rr(x,14,7,9,16,2); x.fill(); rr(x,36,7,7,16,2); x.fill();
  x.fillStyle=shade(col,.12); rr(x,24,7,11,16,2); x.fill();
  return c;
}
function treeSprite(kind,col){
  const c=mk(96,96), x=c.getContext('2d'), cx=40, cy=40;
  if(kind==='palm'){
    const frond=(ox,oy,a,len,fill)=>{
      x.save(); x.translate(ox,oy); x.rotate(a); x.fillStyle=fill;
      x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(len*.5,-len*.24,len,0); x.quadraticCurveTo(len*.5,len*.24,0,0); x.fill(); x.restore();
    };
    for(let i=0;i<9;i++) frond(cx+8,cy+10,i/9*TAU+hash(i,1,93)*.4,30,'rgba(6,32,42,.24)');
    for(let i=0;i<9;i++){
      const a=i/9*TAU+hash(i,1,93)*.4, len=27+hash(i,2,93)*7;
      frond(cx,cy,a,len,shade(col,-.2+hash(i,3,93)*.36));
      x.strokeStyle='rgba(6,32,42,.28)'; x.lineWidth=1; x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+Math.cos(a)*len*.9,cy+Math.sin(a)*len*.9); x.stroke();
    }
    x.fillStyle=shade(col,-.45); x.beginPath(); x.arc(cx,cy,3.2,0,TAU); x.fill();
    return c;
  }
  const scrub=kind==='scrub', n=scrub?7:10, R0=scrub?17:26;
  x.fillStyle='rgba(6,32,42,.3)'; x.beginPath(); x.arc(cx+(scrub?5:8),cy+(scrub?7:10),R0+2,0,TAU); x.fill();
  x.fillStyle=shade(col,-.3); x.beginPath(); x.arc(cx,cy,R0,0,TAU); x.fill();
  for(let i=0;i<n;i++){
    const a=i/n*TAU+hash(i,1,91), d=R0*.52, r=R0*(.4+hash(i,2,91)*.2);
    x.fillStyle=shade(col,-.14+hash(i,3,91)*.22); x.beginPath(); x.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,r,0,TAU); x.fill();
  }
  x.globalAlpha=.7; x.fillStyle=shade(col,.26);
  for(let i=0;i<5;i++){
    const a=3.9+(hash(i,4,91)-.5)*1.7, d=R0*(.15+hash(i,5,91)*.5), r=R0*(.16+hash(i,6,91)*.14);
    x.beginPath(); x.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,r,0,TAU); x.fill();
  }
  return c;
}
function buildSprites(){
  SPR.light=softDisc('#ffffff',[[0,1],[.35,.7],[.7,.22],[1,0]]);
  SPR.dark=softDisc('#04202a',[[0,1],[.4,.62],[.75,.2],[1,0]]);
  SPR.br=buoySprite('#e4392c'); SPR.by=buoySprite('#ffc62a'); SPR.bw=buoySprite('#eef2ef');
  SPR.tent=TENTS.map(tentSprite); SPR.umb=TENTS.map(umbSprite);
  SPR.car=['#e9ebe8','#20262b','#8f1d1d','#2a4f8a','#6b7078','#c7c2b3'].map(carSprite);
}
function rippleTile(){
  const S=384, c=mk(S,S), x=c.getContext('2d'), im=x.createImageData(S,S), d=im.data, fine=[], broad=[], dk=rgb(art.deep).map(v=>v*.4);
  let nf=0, nb=0;
  for(let i=0;i<13;i++){
    const ang=art.wind+(hash(i,1,71)-.5)*1.5, f=9+Math.floor(hash(i,2,71)*26), amp=.5+hash(i,4,71);
    fine.push([Math.round(Math.cos(ang)*f),Math.round(Math.sin(ang)*f),hash(i,3,71)*TAU,amp]); nf+=amp;
  }
  for(let i=0;i<4;i++){
    const ang=hash(i,5,71)*TAU, f=1+Math.floor(hash(i,6,71)*3);
    broad.push([Math.round(Math.cos(ang)*f),Math.round(Math.sin(ang)*f),hash(i,7,71)*TAU,1]); nb+=1;
  }
  const row=new Float32Array(S), low=new Float32Array(S);
  for(let y=0;y<S;y++){
    row.fill(0); low.fill(0);
    for(const w of fine){const py=TAU*w[1]*y/S+w[2], kx=TAU*w[0]/S; for(let i=0;i<S;i++) row[i]+=w[3]*Math.sin(kx*i+py);}
    for(const w of broad){const py=TAU*w[1]*y/S+w[2], kx=TAU*w[0]/S; for(let i=0;i<S;i++) low[i]+=Math.sin(kx*i+py);}
    for(let i=0;i<S;i++){
      // the sun only glitters where the surface is ruffled, so the sparkle comes in patches
      const h=row[i]/(nf*.5)*1.7, patch=clamp(.5+low[i]/nb*1.3,0,1), o=(y*S+i)*4;
      if(h>0){const a=Math.min(1,h); d[o]=255; d[o+1]=255; d[o+2]=255; d[o+3]=a*a*a*art.glint*(.3+.7*patch);}
      else{const a=Math.min(1,-h); d[o]=dk[0]; d[o+1]=dk[1]; d[o+2]=dk[2]; d[o+3]=a*a*art.trough*(.55+.45*(1-patch));}
    }
  }
  x.putImageData(im,0,0);
  return c;
}
function groundTile(base,amp,cell,seed){
  const S=128, c=mk(S,S), x=c.getContext('2d'), im=x.createImageData(S,S), d=im.data, b=rgb(base), n=S/cell;
  for(let j=0;j<S;j++) for(let i=0;i<S;i++){
    const u=i/cell, v=j/cell, iu=Math.floor(u), iv=Math.floor(v), fu=u-iu, fv=v-iv, su=fu*fu*(3-2*fu), sv=fv*fv*(3-2*fv);
    const p=hash(iu%n,iv%n,seed), q=hash((iu+1)%n,iv%n,seed), r=hash(iu%n,(iv+1)%n,seed), s=hash((iu+1)%n,(iv+1)%n,seed);
    const low=p+(q-p)*su+(r-p)*sv+(p-q-r+s)*su*sv, k=1+amp*((low-.5)*1.5+(hash(i,j,seed+1)-.5)*.6), o=(j*S+i)*4;
    d[o]=Math.min(255,b[0]*k); d[o+1]=Math.min(255,b[1]*k); d[o+2]=Math.min(255,b[2]*k); d[o+3]=255;
  }
  x.putImageData(im,0,0);
  return c;
}
function buildArt(){
  art=ART[site.id]||ART.havasu;
  try{
    ripPat=ctx.createPattern(rippleTile(),'repeat');
    sandPat=ctx.createPattern(groundTile(art.sand,.14,16,81),'repeat');
    topPat=ctx.createPattern(groundTile(art.top,.3,site.banks?8:16,83),'repeat');
  }catch(e){ripPat=sandPat=topPat=null;}
  // the water pales toward the land: a disc that holds its colour to the shoreline, then fades out
  shoalSpr=softDisc(art.shal,[[0,.9],[.56,.9],[.68,.56],[.84,.2],[1,0]]);
  treeSpr=treeSprite(art.kind,art.tree);
  art.foam=mix(art.shal,'#ffffff',.78);
  for(const b of LAND) b.inner=!!(site.shore&&b.x<site.shore.x-200);
  tiles.clear();
}

// ----- skis -----
function hullPath(c,sh){
  c.beginPath(); c.moveTo(sh.L,0); c.quadraticCurveTo(sh.bow,-sh.B,-6,-sh.B); c.lineTo(-sh.S,-sh.B*.84);
  c.lineTo(-sh.S,sh.B*.84); c.lineTo(-6,sh.B); c.quadraticCurveTo(sh.bow,sh.B,sh.L,0); c.closePath();
}
function shapeSprites(ci){
  if(shapeSpr[ci]) return shapeSpr[ci];
  const sh=CRAFTS[ci].sh, pad=14, w=sh.L+sh.S+pad*2, h=sh.B*2+pad*2;
  const make=paint=>{const c=mk(w*RES,h*RES), x=c.getContext('2d'); x.scale(RES,RES); x.translate(sh.S+pad,sh.B+pad); paint(x); return c;};
  const shadow=make(x=>{x.shadowColor='rgba(4,24,32,.9)'; x.shadowBlur=4*RES; x.fillStyle='rgba(4,24,32,.7)'; hullPath(x,sh); x.fill();});
  const froth=make(x=>{x.shadowColor='rgba(255,255,255,.95)'; x.shadowBlur=5*RES; x.strokeStyle='rgba(255,255,255,.9)'; x.lineWidth=3.5; x.lineJoin='round'; hullPath(x,sh); x.stroke();});
  return shapeSpr[ci]={shadow,froth,w,h,ox:sh.S+pad,oy:sh.B+pad};
}
function hullSprite(s){
  const sh=s.sh, pad=4, B=sh.B, d=B-2.3, hull=s.hull, trim=s.trim;
  const c=mk((sh.L+sh.S+pad*2)*RES,(B*2+pad*2)*RES), x=c.getContext('2d');
  x.scale(RES,RES); x.translate(sh.S+pad,B+pad); x.lineJoin='round'; x.lineCap='round';
  // jet nozzle poking out of the transom
  x.fillStyle='#161d21'; x.fillRect(-sh.S-1.6,-2.1,3,4.2); x.fillStyle='#4a545a'; x.fillRect(-sh.S-1.6,-.9,1,1.8);
  // hull: dark down the sides, brightest along the centre line, with a black rub rail
  let g=x.createLinearGradient(0,-B,0,B);
  g.addColorStop(0,shade(hull,-.46)); g.addColorStop(.17,shade(hull,-.1)); g.addColorStop(.5,shade(hull,.18)); g.addColorStop(.83,shade(hull,-.16)); g.addColorStop(1,shade(hull,-.55));
  hullPath(x,sh); x.fillStyle=g; x.fill();
  x.lineWidth=1.3; x.strokeStyle='rgba(8,20,26,.92)'; x.stroke();
  // sponsons on the rear quarters
  x.strokeStyle='#11181c'; x.lineWidth=2;
  x.beginPath(); x.moveTo(-sh.S+1.5,-B*.87); x.lineTo(-sh.S+9,-B*.95); x.moveTo(-sh.S+1.5,B*.87); x.lineTo(-sh.S+9,B*.95); x.stroke();
  // deck, set in from the rail
  x.beginPath(); x.moveTo(sh.L-4,0); x.quadraticCurveTo(sh.bow-1,-d,-6,-d); x.lineTo(-sh.S+1.5,-d*.84); x.lineTo(-sh.S+1.5,d*.84);
  x.lineTo(-6,d); x.quadraticCurveTo(sh.bow-1,d,sh.L-4,0); x.closePath();
  g=x.createLinearGradient(0,-d,0,d); g.addColorStop(0,shade(hull,-.22)); g.addColorStop(.45,shade(hull,.3)); g.addColorStop(1,shade(hull,-.34));
  x.fillStyle=g; x.fill();
  // footwells with traction mats, and the rear platform on the bigger hulls
  const x0=-sh.seat+.5, len=sh.seat+3.5, fw=d-5.4;
  x.fillStyle='#161d21';
  if(fw>.8){x.fillRect(x0,4.8,len,fw); x.fillRect(x0,-4.8-fw,len,fw);}
  if(sh.deck) x.fillRect(-sh.S+2,-d*.74,sh.deck,d*1.48);
  x.strokeStyle='rgba(255,255,255,.1)'; x.lineWidth=.35; x.beginPath();
  if(fw>.8) for(let u=x0+1.2;u<x0+len;u+=1.7){x.moveTo(u,4.9); x.lineTo(u,4.7+fw); x.moveTo(u,-4.9); x.lineTo(u,-4.7-fw);}
  if(sh.deck) for(let v=-d*.6;v<d*.7;v+=1.6){x.moveTo(-sh.S+2.2,v); x.lineTo(-sh.S+1.8+sh.deck,v);}
  x.stroke();
  // hood in the trim colour, creased down the middle
  const hb=sh.L-5.5, hw=B*.6;
  x.beginPath(); x.moveTo(hb,0); x.quadraticCurveTo(hb-7,-hw,2.5,-hw); x.lineTo(2.5,hw); x.quadraticCurveTo(hb-7,hw,hb,0); x.closePath();
  g=x.createLinearGradient(0,-hw,0,hw); g.addColorStop(0,shade(trim,-.3)); g.addColorStop(.42,shade(trim,.22)); g.addColorStop(1,shade(trim,-.42));
  x.fillStyle=g; x.fill();
  x.strokeStyle='rgba(8,20,26,.5)'; x.lineWidth=.5; x.stroke();
  x.beginPath(); x.moveTo(hb-1.5,0); x.lineTo(3.2,-hw*.42); x.moveTo(hb-1.5,0); x.lineTo(3.2,hw*.42); x.stroke();
  // a different detail on each hood so the craft can be told apart
  x.fillStyle=shade(hull,-.1);
  if(sh.mark===1){x.fillRect(7,-hw*.72,5,1.5); x.fillRect(7,hw*.72-1.5,5,1.5);}
  else if(sh.mark===2){x.fillRect(5.5,-.9,hb-11,1.8);}
  else if(sh.mark===3){x.strokeStyle='rgba(150,205,225,.85)'; x.lineWidth=1.5; x.beginPath(); x.arc(3.6,0,hw*.9,-1.05,1.05); x.stroke();}
  else if(sh.mark===4){x.fillRect(6.5,-hw*.8,1.8,hw*1.6); x.fillRect(10.5,-hw*.62,1.8,hw*1.24);}
  // sunlight along the shoulder nearer the sun
  x.strokeStyle='rgba(255,255,255,.32)'; x.lineWidth=.8;
  x.beginPath(); x.moveTo(sh.L-7,-1.4); x.quadraticCurveTo(sh.bow-2,-d+1.3,-3,-d+1.3); x.stroke();
  // seat: charcoal, with a lighter insert and stitching
  g=x.createLinearGradient(0,-4.3,0,4.3); g.addColorStop(0,'#0e1316'); g.addColorStop(.45,'#3a4349'); g.addColorStop(1,'#0b0f12');
  x.fillStyle=g; rr(x,1-sh.seat,-4.3,sh.seat,8.6,2.2); x.fill();
  x.fillStyle='rgba(255,255,255,.07)'; rr(x,2.4-sh.seat,-1.9,sh.seat-3,3.8,1.4); x.fill();
  x.strokeStyle='rgba(255,255,255,.13)'; x.lineWidth=.3; x.beginPath();
  for(let u=3.5-sh.seat;u<-.5;u+=2.6){x.moveTo(u,-3.6); x.lineTo(u,3.6);}
  x.stroke();
  // steering column, bars and grips
  x.fillStyle='#161d21'; x.beginPath(); x.ellipse(4.3,0,2.5,3.3,0,0,TAU); x.fill();
  x.strokeStyle='#20282d'; x.lineWidth=1.5; x.beginPath(); x.moveTo(4.8,-7.2); x.lineTo(4.8,7.2); x.stroke();
  x.strokeStyle='#0a0d0f'; x.lineWidth=2.3; x.beginPath(); x.moveTo(4.8,-7.4); x.lineTo(4.8,-5.6); x.moveTo(4.8,5.6); x.lineTo(4.8,7.4); x.stroke();
  x.fillStyle=shade(trim,-.05); rr(x,4,-1.5,1.8,3,.6); x.fill();
  return c;
}
function riderSprite(s){
  const c=mk(28*RES,26*RES), x=c.getContext('2d'), suit='#12181c';
  const vest=lum(s.hull)>.22?s.hull:s.trim, lid=lum(s.trim)>.4?s.trim:'#f1f3f1';
  x.scale(RES,RES); x.translate(16,13); x.lineJoin='round'; x.lineCap='round';
  // legs gripping the seat, boots in the wells
  x.fillStyle=suit;
  for(const sd of [-1,1]){
    x.beginPath(); x.ellipse(-3,sd*4.9,3.6,2,sd*.18,0,TAU); x.fill();
    x.beginPath(); x.ellipse(1.6,sd*5.9,2.2,1.5,0,0,TAU); x.fill();
  }
  // arms out to the grips
  x.strokeStyle=suit; x.lineWidth=2.5;
  x.beginPath(); x.moveTo(-5.2,-5); x.lineTo(.4,-7.4); x.lineTo(4.6,-6.9); x.moveTo(-5.2,5); x.lineTo(.4,7.4); x.lineTo(4.6,6.9); x.stroke();
  x.fillStyle='#2b3338'; x.beginPath(); x.arc(4.7,-6.9,1.5,0,TAU); x.arc(4.7,6.9,1.5,0,TAU); x.fill();
  // life vest
  let g=x.createRadialGradient(-8.2,-2.2,1,-6.5,0,7);
  g.addColorStop(0,shade(vest,.3)); g.addColorStop(.6,vest); g.addColorStop(1,shade(vest,-.42));
  x.fillStyle=g; x.beginPath(); x.ellipse(-6.5,0,4.7,6.2,0,0,TAU); x.fill();
  x.strokeStyle='rgba(8,20,26,.55)'; x.lineWidth=.5; x.stroke();
  x.fillStyle='rgba(8,20,26,.4)'; x.fillRect(-9.6,-5.2,6.2,1.3); x.fillRect(-9.6,3.9,6.2,1.3);
  x.strokeStyle='rgba(8,20,26,.5)'; x.lineWidth=.5; x.beginPath(); x.moveTo(-10.6,0); x.lineTo(-4.4,0); x.stroke();
  // helmet with a peak and a dark visor
  x.fillStyle=shade(lid,-.25); x.beginPath(); x.moveTo(-1.4,-2.9); x.lineTo(2.3,-1.1); x.lineTo(2.3,1.1); x.lineTo(-1.4,2.9); x.closePath(); x.fill();
  g=x.createRadialGradient(-4.8,-1.6,.5,-3.2,0,4.3);
  g.addColorStop(0,shade(lid,.5)); g.addColorStop(.55,lid); g.addColorStop(1,shade(lid,-.5));
  x.fillStyle=g; x.beginPath(); x.arc(-3.2,0,4,0,TAU); x.fill();
  x.strokeStyle='rgba(8,20,26,.6)'; x.lineWidth=.5; x.stroke();
  x.strokeStyle='rgba(8,16,22,.9)'; x.lineWidth=1.5; x.beginPath(); x.arc(-3.2,0,3.3,-.85,.85); x.stroke();
  x.fillStyle='rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-4.9,-1.7,1.3,.8,-.6,0,TAU); x.fill();
  return c;
}
function dressSkis(){
  for(const s of skis){s.ci=CRAFTS.findIndex(c=>c.sh===s.sh); s.spr=hullSprite(s); s.rider=riderSprite(s);}
}
function drawSki(s){
  const sh=s.sh, sp=shapeSprites(s.ci), k=1.5*SK, f=Math.min(1,s.v/260);
  const bob=s.rough*.035*Math.sin(clock*6+s.seed), roll=s.rough*.045*Math.sin(clock*4.6+s.seed*2);
  ctx.save(); ctx.translate(s.x,s.y);
  ctx.save(); ctx.translate(SHX*SK,SHY*SK); ctx.rotate(s.h); ctx.scale(k,k);
  ctx.globalAlpha=.5; ctx.drawImage(sp.shadow,-sp.ox,-sp.oy,sp.w,sp.h); ctx.restore();
  if(s.me){
    ctx.lineWidth=1.6*SK; ctx.strokeStyle='rgba(255,255,255,.42)';
    ctx.beginPath(); ctx.arc(0,0,47*SK,0,TAU); ctx.stroke();
  }
  ctx.rotate(s.h+roll); ctx.scale(k,k);
  if(f>.08){
    // white water thrown off the hull, the jet behind it and spray peeling back off the bow
    ctx.globalAlpha=.8*f; ctx.drawImage(sp.froth,-sp.ox,-sp.oy,sp.w,sp.h);
    const len=10+30*f;
    ctx.globalAlpha=.85*f*Math.max(.3,s.thr); ctx.drawImage(SPR.light,-sh.S-len+4,-7.5,len,15);
    ctx.globalAlpha=.5*f;
    ctx.drawImage(SPR.light,sh.L*.3-10,-sh.B-8,20,11); ctx.drawImage(SPR.light,sh.L*.3-10,sh.B-3,20,11);
    ctx.globalAlpha=1;
  }
  ctx.scale(1+bob,(1+bob)*(1-.09*Math.abs(s.lean)));
  ctx.drawImage(s.spr,-(sh.S+4),-(sh.B+4),sh.L+sh.S+8,sh.B*2+8);
  // the rider hangs off the inside of the turn
  ctx.translate(0,s.lean*2.4); ctx.rotate(s.lean*.1);
  ctx.drawImage(s.rider,-16,-13,28,26);
  ctx.restore();
}

// ----- water -----
function drawDepth(R){
  // slow, soft changes in the colour of open water
  const G=900, i0=Math.floor((camX-R)/G)-1, i1=Math.ceil((camX+R)/G), j0=Math.floor((camY-R)/G)-1, j1=Math.ceil((camY+R)/G);
  for(let i=i0;i<=i1;i++) for(let j=j0;j<=j1;j++){
    const x=(i+hash(i,j,41))*G, y=(j+hash(j,i,42))*G, r=380+hash(i,j,43)*420, dark=hash(i,j,44)>.5;
    ctx.globalAlpha=dark?.2:.11; ctx.drawImage(dark?SPR.dark:SPR.light,x-r,y-r,r*2,r*2);
  }
  ctx.globalAlpha=1;
}
function landInView(R,grow){
  const vis=[];
  for(const b of LAND){const dx=b.x-camX, dy=b.y-camY, rr2=R+b.r+grow; if(dx*dx+dy*dy<rr2*rr2) vis.push(b);}
  return vis;
}
function drawShoals(R){
  for(const b of LAND){
    if(b.inner) continue;
    const q=(b.r+12)/.56, dx=b.x-camX, dy=b.y-camY, lim=R+q;
    if(dx*dx+dy*dy>lim*lim) continue;
    ctx.drawImage(shoalSpr,b.x-q,b.y-q,q*2,q*2);
  }
}
function drawSwell(R){
  const sw=site.swell; if(!sw) return;
  const ux=wd.env.ux, uy=wd.env.uy, d0=camX*ux+camY*uy, c0=-camX*uy+camY*ux, base=sw.c*wd.env.t+sw.len*.25;
  const m0=Math.floor((d0-R-base)/sw.len), m1=Math.ceil((d0+R-base)/sw.len);
  const lines=off=>{
    ctx.beginPath();
    for(let m=m0;m<=m1;m++){
      const d=base+(m+off)*sw.len, cx=ux*d-uy*c0, cy=uy*d+ux*c0;
      ctx.moveTo(cx+uy*R,cy-ux*R); ctx.lineTo(cx-uy*R,cy+ux*R);
    }
  };
  lines(.5); ctx.lineWidth=220; ctx.strokeStyle='rgba(3,18,40,.1)'; ctx.stroke();            // troughs
  lines(0); ctx.lineWidth=230; ctx.strokeStyle='rgba(255,255,255,.04)'; ctx.stroke();         // the swell's lit face
  ctx.lineWidth=110; ctx.strokeStyle='rgba(255,255,255,.06)'; ctx.stroke();
  // streaks of foam breaking along each crest, carried along with it
  const G=70, j0=Math.floor((c0-R)/G), j1=Math.ceil((c0+R)/G);
  ctx.save(); ctx.rotate(Math.atan2(uy,ux));
  for(let m=m0;m<=m1;m++){
    const d=base+m*sw.len;
    for(let j=j0;j<=j1;j++){
      const h=hash(j,m,17); if(h>.42) continue;
      const len=46+110*hash(j,m,18), th=11+9*hash(j,m,19);
      ctx.globalAlpha=.3+.9*h;
      ctx.drawImage(SPR.light,d-th/2+(hash(j,m,20)-.5)*26,j*G-len/2,th,len);
    }
  }
  ctx.restore(); ctx.globalAlpha=1;
}
function drawStill(R){
  if(!ripPat) return;
  const k=2.2, a=.83, c=Math.cos(a), sn=Math.sin(a), px=(camX*c+camY*sn)/k, py=(-camX*sn+camY*c)/k, r=R/k;
  ctx.save(); ctx.globalAlpha=.6; ctx.rotate(a); ctx.scale(k,k); ctx.fillStyle=ripPat; ctx.fillRect(px-r,py-r,r*2,r*2); ctx.restore();
}
// The shimmer is two sheets of ripples sliding over each other: a broad one painted into the still water, and this fine one drifting over it.
const RIP=typeof DOMMatrix==='function'?new DOMMatrix():null, RIP0=RIP?new DOMMatrix():null;
function drawRipples(R){
  if(!ripPat||QUAL<2||zoom<.3) return;
  const ox=clock*11, oy=clock*5;
  if(RIP&&ripPat.setTransform){
    // fill only the screen: the pattern itself carries the world's position, scale and turn
    const a=zoom*V.c, b=zoom*V.s;
    RIP.a=a; RIP.b=b; RIP.c=-b; RIP.d=a;
    RIP.e=V.ox+a*(ox-camX)-b*(oy-camY); RIP.f=V.oy+b*(ox-camX)+a*(oy-camY);
    ripPat.setTransform(RIP);
    ctx.save(); ctx.setTransform(DPR,0,0,DPR,0,0); ctx.globalAlpha=.95; ctx.fillStyle=ripPat; ctx.fillRect(0,0,W,H); ctx.restore();
    ripPat.setTransform(RIP0);
    return;
  }
  ctx.save(); ctx.globalAlpha=.95; ctx.translate(ox,oy); ctx.fillStyle=ripPat;
  ctx.fillRect(camX-ox-R,camY-oy-R,R*2,R*2); ctx.restore();
}

// ----- wakes -----
function wakeGeom(s,t){
  const tr=s.trail, n=tr.length/3, X=s.wx, Y=s.wy, A=s.wa, NX=s.wnx, NY=s.wny; let m=0;
  for(let i=0;i<n;i++){X[m]=tr[i*3]; Y[m]=tr[i*3+1]; A[m]=t-tr[i*3+2]; m++;}
  if(m&&s.v>30){X[m]=s.x-Math.cos(s.h)*20; Y[m]=s.y-Math.sin(s.h)*20; A[m]=0; m++;}
  for(let i=0;i<m;i++){
    const a=i>0?i-1:i, b=i<m-1?i+1:i, dx=X[b]-X[a], dy=Y[b]-Y[a], l=Math.hypot(dx,dy)||1;
    NX[i]=-dy/l; NY[i]=dx/l;
  }
  s.wm=m;
}
function drawWakes(R){
  const B=5, L=TRAIL_LIFE, t=wd.t, lim=(R+260)*(R+260), near=[];
  for(const s of skis){
    const dx=s.x-camX, dy=s.y-camY;
    if(dx*dx+dy*dy<lim){wakeGeom(s,t); near.push(s);}
  }
  // the V of bow wave spreading out behind, soft and faint
  for(let pass=0;pass<2;pass++) for(let b=0;b<B;b++){
    ctx.beginPath();
    for(const s of near){
      const X=s.wx, Y=s.wy, A=s.wa, NX=s.wnx, NY=s.wny;
      for(let i=0;i<s.wm-1;i++){
        if(Math.min(B-1,Math.floor((A[i]+A[i+1])/2/L*B))!==b) continue;
        const a0=12+70*A[i], a1=12+70*A[i+1];
        ctx.moveTo(X[i]+NX[i]*a0,Y[i]+NY[i]*a0); ctx.lineTo(X[i+1]+NX[i+1]*a1,Y[i+1]+NY[i+1]*a1);
        ctx.moveTo(X[i]-NX[i]*a0,Y[i]-NY[i]*a0); ctx.lineTo(X[i+1]-NX[i+1]*a1,Y[i+1]-NY[i+1]*a1);
      }
    }
    ctx.lineWidth=pass?4:13;
    ctx.strokeStyle='rgba(255,255,255,'+((pass?.11:.045)*(1-(b+.5)/B)).toFixed(3)+')'; ctx.stroke();
  }
  // churned white water: soft discs laid along the track, tight and bright at the pump, wide and thin by the end
  const lt=SPR.light;
  for(const s of near){
    const X=s.wx, Y=s.wy, A=s.wa, NX=s.wnx, NY=s.wny;
    for(let i=1;i<s.wm;i++) for(let h=0;h<2;h++){
      if(h&&A[i]>L*.4) break;
      const f=h*.5, age=A[i]+(A[i-1]-A[i])*f, u=clamp(age/L,0,1), id=Math.round((t-age)*29);
      const o=(hash(id,s.ri,5)-.5)*18*u, r=(7+30*Math.pow(u,.7))*(.85+.3*hash(id,s.ri,6));
      const x=X[i]+(X[i-1]-X[i])*f+NX[i]*o, y=Y[i]+(Y[i-1]-Y[i])*f+NY[i]*o;
      ctx.globalAlpha=.4*(1-u)*(1-u*.6);
      ctx.drawImage(lt,x-r,y-r,r*2,r*2);
    }
  }
  ctx.globalAlpha=1;
}

// ----- land -----
function drawShore(R){
  const vis=landInView(R,12);
  if(!vis.length) return;
  const ring=(grow,fill,topOnly)=>{
    ctx.fillStyle=fill;
    for(const b of vis){
      if(topOnly&&!b.top) continue;
      const r=b.r+grow; if(r<8) continue;
      ctx.beginPath(); ctx.arc(b.x,b.y,r,0,TAU); ctx.fill();
    }
  };
  // a line of foam at the edge, wet sand, dry sand, then the higher ground and the shadow it casts
  ctx.fillStyle=art.foam;
  for(const b of vis){
    if(b.inner) continue;
    ctx.beginPath(); ctx.arc(b.x,b.y,b.r+5,0,TAU); ctx.fill();
  }
  ring(1.5,art.wet,false);
  ring(-5,sandPat||art.sand,false);
  ctx.fillStyle='rgba(6,32,42,.26)';
  for(const b of vis){
    if(!b.top||b.r<46) continue;
    ctx.beginPath(); ctx.arc(b.x+SHX,b.y+SHY,b.r-35,0,TAU); ctx.fill();
  }
  ring(-38,topPat||art.top,true);
}
function drawProps(R2){
  for(const p of PROPS){
    const dx=p.x-camX, dy=p.y-camY; if(dx*dx+dy*dy>R2) continue;
    if(p.t===2){const k=p.s/30; ctx.drawImage(treeSpr,p.x-40*k,p.y-40*k,96*k,96*k); continue;}
    if(p.t===1){const k=p.s/18; ctx.drawImage(SPR.umb[p.ci],p.x-24*k,p.y-24*k,56*k,56*k); continue;}
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.a);
    if(p.t===0){const k=p.s/20; ctx.drawImage(SPR.tent[p.ci],-28*k,-28*k,64*k,64*k);}
    else ctx.drawImage(SPR.car[p.ci],-20,-11,46,26);
    ctx.restore();
  }
}
function drawClouds(){
  const span=(bx1-bx0)+3200;
  for(let i=0;i<2;i++){
    const r=620+i*160, x=bx0-1600+((clock*(16+i*7)+i*span*.55)%span), y=by0+(by1-by0)*(.25+.5*i)+Math.sin(clock*.03+i)*200;
    ctx.globalAlpha=.24; ctx.drawImage(SPR.dark,x-r,y-r,r*2,r*2);
  }
  ctx.globalAlpha=1;
}

// ----- the course -----
// The lane is the whole rulebook, so it has to read at a glance: a paler strip of water, a float line down each edge,
// chevrons pointing the way round, and colour on the inside of every corner. With rider aids on, the chevrons follow the
// same racing line as the 3D guide (guideLine, bent to the inside of each turn buoy); with aids off they run down the middle.
function drawLaneMarks(R){
  const lane=site.lane, R2=(R+20)*(R+20), go=opt.aids==='on'?guideOffs():null;
  ctx.beginPath();
  for(let j=0;j<N;j+=3){const p=PATH[j]; if(j) ctx.lineTo(p.x,p.y); else ctx.moveTo(p.x,p.y);}
  ctx.closePath(); ctx.lineJoin='round';
  ctx.lineWidth=lane*2+26; ctx.strokeStyle='rgba(4,24,32,.1)'; ctx.stroke();
  ctx.lineWidth=lane*2; ctx.strokeStyle='rgba(255,255,255,.085)'; ctx.stroke();
  ctx.beginPath();
  for(let j=0;j<N;j+=5){
    const p=go?guidePt(go,j):PATH[j], dx=p.x-camX, dy=p.y-camY; if(dx*dx+dy*dy>R2) continue;
    ctx.moveTo(p.x-p.ty*12-p.tx*6,p.y+p.tx*12-p.ty*6); ctx.lineTo(p.x+p.tx*9,p.y+p.ty*9); ctx.lineTo(p.x+p.ty*12-p.tx*6,p.y-p.tx*12-p.ty*6);
  }
  ctx.lineWidth=4.5; ctx.lineJoin='miter'; ctx.strokeStyle='rgba(255,255,255,.3)'; ctx.stroke();
  // floats: white, or red round the inside of a left turn and yellow round the inside of a right
  const fills=['rgba(6,32,42,.32)','rgba(244,248,244,.96)',COL.red,COL.yellow];
  for(let pass=0;pass<4;pass++){
    ctx.beginPath();
    for(let j=0;j<N;j+=3) for(const sd of [-1,1]){
      const p=PATH[j];
      if(1-p.ks*sd*p.w<.35) continue;                        // the inside of a very tight corner has no room for a float line
      const col=p.c===sd?(sd>0?3:2):1;
      if(pass&&col!==pass) continue;
      const x=p.x-p.ty*sd*p.w+(pass?0:2.5), y=p.y+p.tx*sd*p.w+(pass?0:3.5), dx=x-camX, dy=y-camY;
      if(dx*dx+dy*dy>R2) continue;
      const r=col>1?6.5:5;
      ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,TAU);
    }
    ctx.fillStyle=fills[pass]; ctx.fill();
  }
}
function drawFinish(){
  const f=PATH[0], n=Math.round(f.w/14);
  ctx.save(); ctx.translate(f.x,f.y); ctx.rotate(f.h);
  for(let i=-n;i<n;i++) for(let r=0;r<2;r++){
    ctx.fillStyle=((i+r)&1)?'rgba(6,32,42,.7)':'rgba(244,250,247,.8)';
    ctx.fillRect(-14+r*14,i*14,14,14);
  }
  ctx.restore();
}
function drawTurnBuoy(g,R2){
  const dx=g.x-camX, dy=g.y-camY; if(dx*dx+dy*dy>R2) return;
  const r=15*SK*(1+g.wob*.2);
  ctx.globalAlpha=.5; ctx.drawImage(SPR.dark,g.x-r*1.5+SHX,g.y-r*1.5+SHY,r*3,r*3); ctx.globalAlpha=1;
  ctx.strokeStyle='rgba(255,255,255,.32)'; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(g.x,g.y,r*1.32+1.5*Math.sin(clock*2+g.idx),0,TAU); ctx.stroke();
  ctx.drawImage(g.right?SPR.by:SPR.br,g.x-r*1.2,g.y-r*1.2,r*2.4,r*2.4);
}

function w2s(x,y){const dx=x-camX, dy=y-camY; return [V.ox+zoom*(dx*V.c-dy*V.s),V.oy+zoom*(dx*V.s+dy*V.c)];}
function tag(s,mark){
  if(!s||wd.t<3) return;
  //<R6 marked rivals: theirs is drawn by proTags>
  if(proMarked(s)) return;
  //</R6>
  const p=w2s(s.x,s.y), q=w2s(pl.x,pl.y), tx=mark+' '+s.name.toUpperCase();
  if(Math.hypot(p[0]-q[0],p[1]-q[1])<76) return;
  if(p[0]<10||p[0]>W-10||p[1]<hudBottom+20||p[1]>H-10) return;
  ctx.font="600 12px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='center'; ctx.textBaseline='middle';
  const w=ctx.measureText(tx).width+12, y=p[1]-40*zoom*SK-14;
  ctx.fillStyle='rgba(6,32,42,.72)'; ctx.fillRect(p[0]-w/2,y-9,w,18);
  ctx.fillStyle=s.hull; ctx.fillRect(p[0]-w/2,y+7,w,2);
  ctx.fillStyle=COL.foam; ctx.fillText(tx,p[0],y+.5);
}
function toWorld(){ctx.translate(V.ox,V.oy); ctx.scale(zoom,zoom); ctx.rotate(V.rot); ctx.translate(-camX,-camY); ctx.lineCap='round';}

// The still parts of the scene are painted once into tiles and blitted from then on: open water and the course (a), and anything standing on land (b).
// The chevrons painted into them follow the rider aids setting (tileAids), so changing it repaints the tiles.
const TILE=512, TILE_MAX=28, tiles=new Map();
let TS=1.25, tileStamp=0, tileRush=0, tileAids=null;
function paintTile(i,j){
  const sp=TILE/TS, x0=i*sp, y0=j*sp, R=sp*.707+90;
  let t=null;
  if(tiles.size>=TILE_MAX){
    // reuse the tile that has gone longest without being on screen
    let key=0, old=null;
    for(const e of tiles) if(e[1].used<tileStamp&&(!old||e[1].used<old.used)){old=e[1]; key=e[0];}
    if(old){tiles.delete(key); t=old;}
  }
  if(!t) t={a:mk(TILE,TILE),b:null,land:false,used:0};
  const main=ctx, sx=camX, sy=camY, sk=SK;
  camX=x0+sp/2; camY=y0+sp/2; SK=1;
  try{
    ctx=t.a.getContext('2d'); ctx.setTransform(TS,0,0,TS,-x0*TS,-y0*TS); ctx.lineCap='round';
    ctx.fillStyle=art.deep; ctx.fillRect(x0-1,y0-1,sp+2,sp+2);
    drawDepth(R); drawShoals(R); drawStill(R); drawLaneMarks(R); drawFinish();
    t.land=false;
    for(const b of LAND){const m=b.r+sp/2+30; if(Math.abs(b.x-camX)<m&&Math.abs(b.y-camY)<m){t.land=true; break;}}
    if(t.land){
      if(!t.b) t.b=mk(TILE,TILE);
      ctx=t.b.getContext('2d'); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,TILE,TILE);
      ctx.setTransform(TS,0,0,TS,-x0*TS,-y0*TS);
      drawShore(R); drawProps(R*R);
    }
  }finally{ctx=main; camX=sx; camY=sy; SK=sk;}
  tiles.set((i+2048)*4096+j+2048,t);
  return t;
}
// which tiles the screen could touch, from where its four corners land in the world
function viewTiles(){
  const sp=TILE/TS; let x0=1e9, y0=1e9, x1=-1e9, y1=-1e9;
  for(let q=0;q<4;q++){
    const dx=((q&1?W:0)-V.ox)/zoom, dy=((q&2?H:0)-V.oy)/zoom, wx=dx*V.c+dy*V.s, wy=-dx*V.s+dy*V.c;
    if(wx<x0)x0=wx; if(wx>x1)x1=wx; if(wy<y0)y0=wy; if(wy>y1)y1=wy;
  }
  return [Math.floor((camX+x0-4)/sp),Math.floor((camX+x1+4)/sp),Math.floor((camY+y0-4)/sp),Math.floor((camY+y1+4)/sp)];
}
function drawTiles(layer){
  const sp=TILE/TS, v=viewTiles(), t0=performance.now(), m=sp*.71*zoom+2;
  let made=0;
  if(!layer) tileStamp++;
  for(let i=v[0];i<=v[1];i++) for(let j=v[2];j<=v[3];j++){
    // the view is turned to follow the lane, so the corners of that box are off screen: those tiles are skipped
    const dx=(i+.5)*sp-camX, dy=(j+.5)*sp-camY, sx=V.ox+zoom*(dx*V.c-dy*V.s), sy=V.oy+zoom*(dx*V.s+dy*V.c);
    if(sx<-m||sx>W+m||sy<-m||sy>H+m) continue;
    let t=tiles.get((i+2048)*4096+j+2048);
    if(!t){
      // paint what is missing, but never spend a whole frame on it
      if(layer||(made&&!tileRush&&performance.now()-t0>9)) continue;
      t=paintTile(i,j); made++;
    }
    t.used=tileStamp;
    if(!layer) ctx.drawImage(t.a,i*sp,j*sp,sp+.6,sp+.6);
    else if(t.land) ctx.drawImage(t.b,i*sp,j*sp,sp+.6,sp+.6);
  }
  if(!layer&&tileRush) tileRush--;
  if(!layer&&!made&&pl&&mode!=='idle'){
    // nothing was missing: get one tile ready further up the lane, where the camera is heading
    for(let q=10;q<=70&&!made;q+=6){
      const p=PATH[(pl.idx+q)%N], i=Math.floor(p.x/sp), j=Math.floor(p.y/sp), k=(i+2048)*4096+j+2048, t=tiles.get(k);
      if(t) t.used=tileStamp; else{paintTile(i,j).used=tileStamp; made++;}
    }
  }
}

function render(){
  const idle=mode==='idle', racing=mode==='race'||mode==='count';
  const jx=shake?Math.sin(clock*57)*shake:0, jy=shake?Math.cos(clock*49)*shake:0;
  V.rot=-(camA+Math.PI/2); V.c=Math.cos(V.rot); V.s=Math.sin(V.rot);
  V.ox=W/2+jx; V.oy=(idle?H*.5:H*.72)+jy;
  SK=clamp(.4/zoom,1,2.6);
  const R=Math.hypot(W/2,H*.75)/zoom+60, R2=R*R;
  if(tileAids!==opt.aids){tileAids=opt.aids; tiles.clear();}
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle=art.deep; ctx.fillRect(0,0,W,H);
  ctx.save();
  toWorld();
  drawTiles(0);
  drawSwell(R);
  drawRipples(R);
  drawWakes(R);
  drawTiles(1);
  drawClouds();
  for(const p of parts){
    const dx=p.x-camX, dy=p.y-camY; if(dx*dx+dy*dy>R2) continue;
    const r=(p.r+(1-p.life)*9)*SK*1.7;
    ctx.globalAlpha=p.life*.75; ctx.drawImage(SPR.light,p.x-r,p.y-r,r*2,r*2);
  }
  ctx.globalAlpha=1;
  for(const g of TURNS) drawTurnBuoy(g,R2);
  for(const s of skis) if(!s.me) drawSki(s);
  drawSki(pl);
  ctx.restore();

  if(lightCv) ctx.drawImage(lightCv,0,0,W,H);      // low sun in one corner, the frame darkening toward the others
  if(mode==='race'&&pl.out>0){ctx.fillStyle='rgba(228,57,44,'+(.1+.06*Math.sin(clock*9)).toFixed(3)+')'; ctx.fillRect(0,0,W,H);}

  if(racing){tag(tagA,'▲'); tag(tagB,'▼');}
  if(cer) podium2D(); else hudOverlay(idle,racing);
  drawConfetti();
}
// drawn flat over either view: the course map, the slide control and the brake light
function hudOverlay(idle,racing){
  if(!idle){
    // course map, north up
    const sc=Math.min(92/(by1-by0),120/(bx1-bx0)), mh=(by1-by0)*sc, mw=(bx1-bx0)*sc, mx=W-16-mw-8, my=hudBottom+8;
    ctx.fillStyle='rgba(6,32,42,.5)'; ctx.fillRect(mx-8,my-8,mw+16,mh+16);
    ctx.beginPath();
    for(let j=0;j<=N;j+=4){const p=PATH[j%N], x=mx+(p.x-bx0)*sc, y=my+(p.y-by0)*sc; if(j) ctx.lineTo(x,y); else ctx.moveTo(x,y);}
    ctx.closePath(); ctx.lineWidth=2; ctx.lineJoin='round'; ctx.strokeStyle='rgba(241,251,248,.55)'; ctx.stroke();
    // rough patches, so you know where the water stands up
    ctx.fillStyle='rgba(241,251,248,.3)';
    for(const z of wd.env.zones||[]){ctx.beginPath(); ctx.arc(mx+(z[0]-bx0)*sc,my+(z[1]-by0)*sc,Math.max(3,z[2]*.8*sc),0,TAU); ctx.fill();}
    for(const s of skis){
      if(s.me) continue;
      ctx.fillStyle=s.hull; ctx.beginPath(); ctx.arc(mx+(s.x-bx0)*sc,my+(s.y-by0)*sc,2.4,0,TAU); ctx.fill();
    }
    const px=mx+(pl.x-bx0)*sc, py=my+(pl.y-by0)*sc;
    ctx.fillStyle=pl.hull; ctx.beginPath(); ctx.arc(px,py,3.6,0,TAU); ctx.fill();
    ctx.strokeStyle=COL.foam; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(px,py,6.5,0,TAU); ctx.stroke();
  }

  if(stick&&racing&&!paused){
    // the slide control: a short track with the thumb's knob on it
    const R0=(SLIDE[opt.feel]||SLIDE.mid)+5, kx=clamp(stick.x,stick.ox-R0,stick.ox+R0);
    ctx.lineCap='round'; ctx.lineWidth=34; ctx.strokeStyle='rgba(6,32,42,.26)';
    ctx.beginPath(); ctx.moveTo(stick.ox-R0,stick.oy); ctx.lineTo(stick.ox+R0,stick.oy); ctx.stroke();
    ctx.lineWidth=2; ctx.strokeStyle='rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.moveTo(stick.ox,stick.oy-12); ctx.lineTo(stick.ox,stick.oy+12); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(kx,stick.oy,20,0,TAU); ctx.fill();
  }
  //<R6 pro HUD>
  if(racing){proTags(); proChip();}
  //</R6>
  if(mode==='race'&&!paused&&inp.brk){
    ctx.font="italic 800 20px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle=COL.red; ctx.fillRect(W/2-44,H*.86-15,88,30);
    ctx.fillStyle='#fff'; ctx.fillText('BRAKE',W/2,H*.86+1);
  }
}

//<R6 pro HUD: marked rivals and the throw chip>
// In a pro race tele.js follows the marked rivals (the story's list, or the two invented riders) and any band the player
// has agreed to finish in. teleHud() is asked five times a second, not every frame. Free play has no telemetry, so nothing
// here draws there.
let proHudC=null, proHudT=-9, proBoxC=null, proBoxT=-9, proChipY=0;
function proHud(){
  if(!HX.pro||typeof teleHud!=='function'||!TELE||TELE.W!==wd) return null;
  if(proHudC&&proHudC.w===wd&&Math.abs(clock-proHudT)<.2) return proHudC.h;
  let h=null; try{h=teleHud();}catch(e){h=null;}
  proHudC={w:wd,h}; proHudT=clock;
  // where the chip goes: under the pause button and the two gap lines, which the page lays out
  if(h&&h.band){const e=$('sub'), r=e&&e.getBoundingClientRect(); proChipY=r&&r.bottom>20?r.bottom+8:hudBottom+120;}
  return h;
}
function proMarked(s){const h=proHud(); return !!(h&&s&&!s.me&&h.marks.some(m=>m.ri===s.ri));}
// Where each marked rival's tag goes this frame: [left, middle y, width, ski, words]. Worked out once a frame, because the
// 3D view asks first, to keep the other riders' names off them, and hudOverlay draws them afterwards. A marked rival is
// named whenever they are on screen, however far off; two that would touch are stacked.
function proBoxes(){
  if(proBoxC&&proBoxT===clock&&proBoxC.w===wd) return proBoxC.b;
  const h=proHud(), b=[];
  if(h&&h.marks.length&&(G.on||wd.t>=3)){
    ctx.font="700 13px 'Barlow Condensed','Arial Narrow',sans-serif";
    for(const m of h.marks){
      const s=skis.find(k=>k.ri===m.ri&&!k.me); if(!s||s.gone) continue;
      const d=Math.hypot(s.x-pl.x,s.y-pl.y); let x, y;
      if(G.on){
        if(d<40||d>3200||!s.g3||!s.g3.visible) continue;
        const p=g3Proj(s.x,s.g3.position.y+27,s.y); if(!p||p[0]<24||p[0]>W-24||p[1]<hudBottom+16||p[1]>H*.8) continue;
        x=p[0]; y=p[1]-10;
      }else{
        const p=w2s(s.x,s.y), q=w2s(pl.x,pl.y);
        if(Math.hypot(p[0]-q[0],p[1]-q[1])<76||p[0]<10||p[0]>W-10||p[1]<hudBottom+20||p[1]>H-10) continue;
        x=p[0]; y=p[1]-40*zoom*SK-14;
      }
      const tx=s.name.toUpperCase()+(m.place>0?'  P'+m.place:''), w=ctx.measureText(tx).width+14;
      for(const r of b) if(x-w/2<r[0]+r[2]+2&&r[0]<x+w/2+2&&Math.abs(y-r[1])<21) y=r[1]-21;
      b.push([x-w/2,y,w,s,tx,G.on?clamp(1.7-d/1200,.6,1):1]);
    }
  }
  proBoxC={w:wd,b}; proBoxT=clock;
  return b;
}
// a marked rival's tag: a plate in their hull colour with their trim under it, their name and their place
function proTags(){
  const b=proBoxes(); if(!b.length) return;
  ctx.font="700 13px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='center'; ctx.textBaseline='middle';
  for(const r of b){
    const s=r[3], v=parseInt(String(s.hull).slice(1),16)||0, lum=((v>>16&255)*.3+(v>>8&255)*.59+(v&255)*.11)/255;
    ctx.globalAlpha=r[5];
    ctx.fillStyle='rgba(6,32,42,.8)'; ctx.fillRect(r[0]-1.5,r[1]-11.5,r[2]+3,23);
    ctx.fillStyle=s.hull; ctx.fillRect(r[0],r[1]-10,r[2],20);
    ctx.fillStyle=s.trim; ctx.fillRect(r[0],r[1]+7,r[2],3);
    ctx.fillStyle=lum>.58?'#06202a':'#f8fcfa'; ctx.fillText(r[4],r[0]+r[2]/2,r[1]-.5);
  }
  ctx.globalAlpha=1;
}
// The throw chip, under the position and the gap lines: the band the player agreed to finish in ("Band 5–8", "Behind Nico"), amber. It is
// filled while the race stands inside the band and an outline while it does not.
function proChip(){
  const h=proHud(), bd=h&&h.band; if(!bd||!bd.text) return;
  const tx=bd.text.toUpperCase(), x=16, y=proChipY||hudBottom+120, AMB='#ffb020';
  ctx.font="700 13px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='left'; ctx.textBaseline='middle';
  const w=ctx.measureText(tx).width+18;
  ctx.fillStyle=bd.inBand?AMB:'rgba(6,32,42,.78)'; ctx.fillRect(x,y,w,22);
  ctx.strokeStyle=AMB; ctx.lineWidth=1.5; ctx.strokeRect(x+.75,y+.75,w-1.5,20.5);
  ctx.fillStyle=bd.inBand?'#06202a':AMB; ctx.fillText(tx,x+9,y+11.5);
}
//</R6>
// ---------- the view from behind the rider ----------
// The race is still run on a flat map. Here its (x, y) become (x, z) with y up, and the camera rides low behind your ski.
// A ski model points along +x. If the 3D library or WebGL is missing, the overhead view above is used instead.
const T3=window.THREE||null, G={on:false,lastT:0,ch:0,cy:0,sw:0,td:0,cx:0,cz:0,pi:0};
// How far the race camera may turn its aim toward the turn buoy, in radians, in portrait (half that in landscape and with
// reduced motion). A guess until Dustin rides it: if the ski sliding toward the outside of the picture through a turn feels
// like the camera looking away, try .12.
const CAM_AIM=.2;
// The least space between two 'rider right behind you' markers at the foot of the screen, in CSS pixels.
const MARK_GAP=26;
const PAL3={
  havasu:{zen:'#1f68c4',hor:'#d4e8ef',deep:'#083f62',shal:'#22a9b8',sand:'#e2cc98',wet:'#be9f68',top:'#c4aa6e',tree:'#768c46',rock:'#b08256',far:'#ae8464',fog:.00022,cloud:.45,sun:[-.5,.5,-.7]},
  pattaya:{zen:'#125ec9',hor:'#d8f2f6',deep:'#063872',shal:'#1eb8cf',sand:'#f3e4b8',wet:'#cfb984',top:'#43924c',tree:'#297d3b',rock:'#7a896e',far:'#589180',fog:.00020,cloud:.72,sun:[.3,.6,-.74]},
  bayou:{zen:'#72a8c4',hor:'#ece0c6',deep:'#152920',shal:'#456348',sand:'#6d5b3b',wet:'#4b3f29',top:'#3c7c39',tree:'#26582c',rock:'#5a5140',far:'#3c5941',fog:.00038,cloud:.88,sun:[.6,.36,.71]},
  daytona:{zen:'#2474c4',hor:'#dcecf0',deep:'#073e56',shal:'#24aca6',sand:'#ebdbb4',wet:'#c4b086',top:'#689854',tree:'#387b40',rock:'#7a896f',far:'#679388',fog:.00024,cloud:.58,sun:[.45,.5,-.74]},
  stormhead:{zen:'#4f728c',hor:'#cbd5d8',deep:'#092d40',shal:'#267984',sand:'#6a7072',wet:'#484f53',top:'#5a784c',tree:'#44663f',rock:'#4b5258',far:'#576870',fog:.00032,cloud:.96,sun:[-.4,.42,-.81]},
  redrock:{zen:'#1f62bc',hor:'#f5dec6',deep:'#085468',shal:'#2ec4b4',sand:'#d67a4e',wet:'#a65838',top:'#cf7448',tree:'#6e8446',rock:'#bc6038',far:'#bf6c4a',fog:.00022,cloud:.35,sun:[-.6,.42,.68]}};
PAL3.arena={zen:'#23285e',hor:'#f7a464',deep:'#0c324c',shal:'#247c90',sand:'#7a7f86',wet:'#5a5f66',top:'#6b8f4a',tree:'#3f6b3a',rock:'#6a6f76',far:'#4a3f5a',fog:.00030,cloud:.5,sun:[.7,.14,.7],sunCol:'#ffb266',sunI:.62,hemiI:.68};
PAL3.glacier={zen:'#2264b4',hor:'#e2ecf2',deep:'#083448',shal:'#2e92a4',sand:'#8b8f8c',wet:'#545b5a',top:'#3a5e39',tree:'#20442c',rock:'#7f8686',far:'#6a8198',fog:.00020,cloud:.4,sun:[-.4,.55,-.73],snow:[1100,760]};
PAL3.lagoon={zen:'#1274d4',hor:'#daf5f8',deep:'#076484',shal:'#2de0d6',sand:'#f7efd6',wet:'#dccb98',top:'#52a354',tree:'#298a42',rock:'#9a9a8a',far:'#4a8f6a',fog:.00018,cloud:.52,sun:[.35,.62,-.7]};
// Grand Cayman: clear Caribbean water, white sand, a flat green island and a high sun
PAL3.cayman={zen:'#106bd2',hor:'#d8f3f8',deep:'#075482',shal:'#28d4da',sand:'#f8f1dc',wet:'#dfcd9a',top:'#569e4a',tree:'#288a42',rock:'#a29d8a',far:'#589a72',fog:.00016,cloud:.48,sun:[.25,.7,-.66]};
PAL3.river={zen:'#3b80c4',hor:'#e0e8ec',deep:'#164454',shal:'#32838a',sand:'#bcb8ae',wet:'#8c8a84',top:'#568e44',tree:'#38723c',rock:'#8a8780',far:'#8b9aa4',fog:.00028,cloud:.58,sun:[.5,.5,.7]};
const CARS=['#e8e8e4','#30363a','#a8322c','#2b5d9c','#c8c2b0','#5a6066'];
const WAVE_GLSL=`
uniform vec3 uWk[4]; uniform vec2 uWa[4]; uniform vec4 uZ[3]; uniform float uT;
float zoneG(vec2 p){float g=1.; for(int i=0;i<3;i++){vec2 d=p-uZ[i].xy; g+=uZ[i].w*exp(-dot(d,d)*uZ[i].z);} return g;}
float waveY(vec2 p){float h=0.; for(int i=0;i<4;i++) h+=uWa[i].x*sin(uWk[i].x*p.x+uWk[i].y*p.y-uWk[i].z*uT+uWa[i].y); return h*zoneG(p);}
vec2 waveG(vec2 p){vec2 g=vec2(0.); for(int i=0;i<4;i++) g+=uWk[i].xy*(uWa[i].x*cos(uWk[i].x*p.x+uWk[i].y*p.y-uWk[i].z*uT+uWa[i].y)); return g*zoneG(p);}
float waveF(vec2 p){return 1.-smoothstep(900.,2800.,distance(p,cameraPosition.xz));}
`;
const FOG_GLSL=`
uniform vec3 uHor; uniform float uFogD;
vec3 fogged(vec3 c,float d){return mix(c,uHor,1.-exp(-uFogD*uFogD*d*d));}
`;

// a little mesh builder: flat-shaded triangles, each with its own colour
function Bld(){this.p=[];this.c=[];this.xn=[];}
Bld.prototype.tri=function(a,b,c,col){
  this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
  for(let i=0;i<3;i++) this.c.push(col.r,col.g,col.b);
};
Bld.prototype.tri3=function(a,b,c,ca,cb,cc){
  this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]); this.c.push(ca.r,ca.g,ca.b,cb.r,cb.g,cb.b,cc.r,cc.g,cc.b);
};
Bld.prototype.quad=function(a,b,c,d,col){this.tri(a,b,c,col); this.tri(a,c,d,col);};
// a box that can taper: a rear rectangle at x0 and a front one at x1, centred on z = zc
Bld.prototype.wedge=function(x0,x1,w0,w1,yb0,yt0,yb1,yt1,col,zc){
  zc=zc||0;
  const a=[x0,yb0,zc-w0],b=[x0,yb0,zc+w0],c=[x0,yt0,zc+w0],d=[x0,yt0,zc-w0],e=[x1,yb1,zc-w1],f=[x1,yb1,zc+w1],g=[x1,yt1,zc+w1],h=[x1,yt1,zc-w1];
  this.quad(a,b,c,d,col); this.quad(e,f,g,h,col); this.quad(d,c,g,h,col); this.quad(a,b,f,e,col); this.quad(b,c,g,f,col); this.quad(a,d,h,e,col);
};
Bld.prototype.box=function(cx,cy,cz,sx,sy,sz,col){this.wedge(cx-sx/2,cx+sx/2,sz/2,sz/2,cy-sy/2,cy+sy/2,cy-sy/2,cy+sy/2,col,cz);};
// a bar from a to b, w across and d deep
Bld.prototype.limb=function(a,b,w,d,col){
  let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]; const l=Math.hypot(ux,uy,uz)||1; ux/=l;uy/=l;uz/=l;
  let sx=0,sy=0,sz=1; if(Math.abs(uz)>.9){sx=0;sy=1;sz=0;}
  const dt=sx*ux+sy*uy+sz*uz; sx-=dt*ux;sy-=dt*uy;sz-=dt*uz; const sl=Math.hypot(sx,sy,sz); sx/=sl;sy/=sl;sz/=sl;
  const tx=uy*sz-uz*sy, ty=uz*sx-ux*sz, tz=ux*sy-uy*sx, P=(o,i,j)=>[o[0]+sx*i*w/2+tx*j*d/2,o[1]+sy*i*w/2+ty*j*d/2,o[2]+sz*i*w/2+tz*j*d/2];
  const A=[P(a,-1,-1),P(a,1,-1),P(a,1,1),P(a,-1,1)], B=[P(b,-1,-1),P(b,1,-1),P(b,1,1),P(b,-1,1)];
  this.quad(A[0],A[1],A[2],A[3],col); this.quad(B[0],B[1],B[2],B[3],col);
  for(let k=0;k<4;k++) this.quad(A[k],A[(k+1)%4],B[(k+1)%4],B[k],col);
};
// any ready-made shape, moved into place
Bld.prototype.geo=function(g,col,x,y,z,sx,sy,sz){
  const s=g.index?g.toNonIndexed():g, pos=s.attributes.position;
  sx=sx||1; sy=sy||sx; sz=sz||sx;
  for(let i=0;i<pos.count;i++){this.p.push(pos.getX(i)*sx+x,pos.getY(i)*sy+y,pos.getZ(i)*sz+z); this.c.push(col.r,col.g,col.b);}
  if(s!==g) s.dispose(); g.dispose();
};
// a corner with a normal of its own, for surfaces that should catch the light as curves
Bld.prototype.sv=function(p,n,col){this.xn.push(this.p.length/3,n[0],n[1],n[2]); this.p.push(p[0],p[1],p[2]); this.c.push(col.r,col.g,col.b);};
// A skin stretched over a run of rings, each ring the same number of points. It is smooth along its length; across it, it is
// smooth too except at ring points marked hard, which stay as creases (a chine, a rub rail).
Bld.prototype.loft=function(R,col,hard,closed){
  const M=R.length, K=R[0].length, Q=closed?K:K-1, F=[];
  for(let i=0;i<M-1;i++){
    F.push([]);
    for(let k=0;k<Q;k++){
      const a=R[i][k], b=R[i][(k+1)%K], c=R[i+1][(k+1)%K], d=R[i+1][k], ex=c[0]-a[0], ey=c[1]-a[1], ez=c[2]-a[2], fx=d[0]-b[0], fy=d[1]-b[1], fz=d[2]-b[2];
      const nx=ey*fz-ez*fy, ny=ez*fx-ex*fz, nz=ex*fy-ey*fx, l=Math.hypot(nx,ny,nz)||1; F[i].push([nx/l,ny/l,nz/l]);
    }
  }
  const vn=(i,q,right)=>{
    let x=0,y=0,z=0; const kp=right?(q+1)%K:q, o=right?q+1:q-1;
    const acc=(ii,kk)=>{if(ii<0||ii>=M-1) return; if(kk<0||kk>=Q){if(!closed) return; kk=(kk+Q)%Q;} const f=F[ii][kk]; x+=f[0]; y+=f[1]; z+=f[2];};
    acc(i-1,q); acc(i,q); if(!(hard&&hard[kp])){acc(i-1,o); acc(i,o);}
    const l=Math.hypot(x,y,z)||1; return [x/l,y/l,z/l];
  };
  for(let i=0;i<M-1;i++) for(let k=0;k<Q;k++){
    const a=R[i][k], b=R[i][(k+1)%K], c=R[i+1][(k+1)%K], d=R[i+1][k], C=col(i,k), na=vn(i,k,false), nb=vn(i,k,true), nc=vn(i+1,k,true), nd=vn(i+1,k,false);
    this.sv(a,na,C); this.sv(b,nb,C); this.sv(c,nc,C); this.sv(a,na,C); this.sv(c,nc,C); this.sv(d,nd,C);
  }
};
Bld.prototype.ball=function(c,r,col,ws,hs){
  const g0=new T3.SphereGeometry(1,ws||10,hs||7), g=g0.toNonIndexed(), P=g.attributes.position;
  for(let i=0;i<P.count;i++){
    const x=P.getX(i), y=P.getY(i), z=P.getZ(i), nx=x/r[0], ny=y/r[1], nz=z/r[2], l=Math.hypot(nx,ny,nz)||1;
    this.sv([c[0]+x*r[0],c[1]+y*r[1],c[2]+z*r[2]],[nx/l,ny/l,nz/l],col);
  }
  g0.dispose(); g.dispose();
};
// a round limb from a to b, r0 thick at a and r1 at b
Bld.prototype.tube=function(a,b,r0,r1,col,n){
  n=n||7; let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]; const l=Math.hypot(ux,uy,uz)||1; ux/=l;uy/=l;uz/=l;
  let sx=0,sy=1,sz=0; if(Math.abs(uy)>.9){sx=1;sy=0;}
  const d=sx*ux+sy*uy+sz*uz; sx-=d*ux; sy-=d*uy; sz-=d*uz; const sl=Math.hypot(sx,sy,sz); sx/=sl;sy/=sl;sz/=sl;
  const tx=uy*sz-uz*sy, ty=uz*sx-ux*sz, tz=ux*sy-uy*sx, N=[], P=(o,q,r)=>[o[0]+q[0]*r,o[1]+q[1]*r,o[2]+q[2]*r];
  for(let i=0;i<=n;i++){const an=i/n*TAU, c=Math.cos(an), sn=Math.sin(an); N.push([sx*c+tx*sn,sy*c+ty*sn,sz*c+tz*sn]);}
  for(let i=0;i<n;i++){
    const A=P(a,N[i],r0), B=P(a,N[i+1],r0), C=P(b,N[i+1],r1), D=P(b,N[i],r1);
    this.sv(A,N[i],col); this.sv(B,N[i+1],col); this.sv(C,N[i+1],col); this.sv(A,N[i],col); this.sv(C,N[i+1],col); this.sv(D,N[i],col);
  }
};
Bld.prototype.done=function(){
  const g=new T3.BufferGeometry();
  g.setAttribute('position',new T3.Float32BufferAttribute(this.p,3)); g.setAttribute('color',new T3.Float32BufferAttribute(this.c,3));
  g.computeVertexNormals();
  const na=g.attributes.normal.array, x=this.xn;
  for(let i=0;i<x.length;i+=4){const o=x[i]*3; na[o]=x[i+1]; na[o+1]=x[i+2]; na[o+2]=x[i+3];}
  return g;
};
const C3=h=>new T3.Color(h);

// surface height as drawn: all the waves at full size, flattening out far from the camera where the water mesh is coarse
function g3H(x,z){
  const d=Math.hypot(x-G.cx,z-G.cz), f=d<900?1:d>2800?0:1-(d-900)/1900;
  return f>0?waveH(x,z,clock,wd.env.waves,false,wd.env.zones)*(f*f*(3-2*f)):0;
}

function g3Detail(){
  // fine ripples: a tile of small waves, with its slopes in red and green and its height in blue
  const n=128, c=mk(n,n), x=c.getContext('2d'), im=x.createImageData(n,n), w=[], gx=new Float32Array(n*n), gy=new Float32Array(n*n), hh=new Float32Array(n*n);
  for(let i=0;i<18;i++){
    const kx=Math.round((hash(i,1,77)-.5)*18), ky=Math.round((hash(i,2,77)-.5)*18); if(!kx&&!ky) continue;
    w.push([kx,ky,hash(i,3,77)*TAU,1/Math.pow(Math.hypot(kx,ky),.8)]);
  }
  let gm=1e-6, hm=1e-6;
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    let a=0,b=0,h=0;
    for(const q of w){const p=TAU*(q[0]*i+q[1]*j)/n+q[2], cs=Math.cos(p)*q[3]; a+=cs*q[0]; b+=cs*q[1]; h+=Math.sin(p)*q[3];}
    gx[j*n+i]=a; gy[j*n+i]=b; hh[j*n+i]=h; gm=Math.max(gm,Math.abs(a),Math.abs(b)); hm=Math.max(hm,Math.abs(h));
  }
  for(let k=0;k<n*n;k++){im.data[k*4]=127.5+127.5*gx[k]/gm; im.data[k*4+1]=127.5+127.5*gy[k]/gm; im.data[k*4+2]=127.5+127.5*hh[k]/hm; im.data[k*4+3]=255;}
  x.putImageData(im,0,0);
  const t=new T3.CanvasTexture(c); t.wrapS=t.wrapT=T3.RepeatWrapping; return t;
}
function g3WaterGeo(){
  const rad=[0], SEG=84, pos=[], idx=[]; let r=0;
  while(r<300){r+=7; rad.push(r);}
  while(r<10000){r*=1.11; rad.push(r);}
  for(const q of rad) for(let j=0;j<SEG;j++){const a=j/SEG*TAU; pos.push(Math.cos(a)*q,0,Math.sin(a)*q);}
  for(let i=0;i<rad.length-1;i++) for(let j=0;j<SEG;j++){const a=i*SEG+j, b=i*SEG+(j+1)%SEG; idx.push(a,a+SEG,b,b,a+SEG,b+SEG);}
  const g=new T3.BufferGeometry(); g.setAttribute('position',new T3.Float32BufferAttribute(pos,3)); g.setIndex(idx); return g;
}

function g3Init(){
  if(!T3) return false;
  let r=null;
  try{r=new T3.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});}catch(e){return false;}
  r.toneMapping=T3.ACESFilmicToneMapping; r.toneMappingExposure=1.08;
  G.r=r; G.scene=new T3.Scene(); G.cam=new T3.PerspectiveCamera(70,1,2,17000);
  G.fog=new T3.FogExp2(0xffffff,.00024); G.scene.fog=G.fog;
  G.hemi=new T3.HemisphereLight(0xf6fbff,0x5aa6b4,.72); G.sunL=new T3.DirectionalLight(0xfff4de,.88); G.rimL=new T3.DirectionalLight(0xa8e4ff,.36); G.scene.add(G.hemi,G.sunL,G.rimL);
  G.mat=new T3.MeshLambertMaterial({vertexColors:true,side:T3.DoubleSide});
  G.matSki=new T3.MeshPhongMaterial({vertexColors:true,side:T3.DoubleSide,shininess:140,specular:0x9ab4c4});   // glossy clear-coat gelcoat
  G.matI=new T3.MeshLambertMaterial({vertexColors:true,side:T3.DoubleSide});          // for instanced props tinted one by one
  G.matF=new T3.MeshLambertMaterial({emissive:0x545454});                                                // floats
  G.matR=new T3.MeshPhongMaterial({vertexColors:true,emissive:0x66150c,shininess:95,specular:0x888888}); G.matY=new T3.MeshPhongMaterial({vertexColors:true,emissive:0x624c08,shininess:95,specular:0x888888});
  G.matBack=new T3.MeshBasicMaterial({vertexColors:true,fog:false,side:T3.DoubleSide});
  const V3=()=>new T3.Vector3(), V2=()=>new T3.Vector2();
  const u=G.u={uT:{value:0},uWk:{value:[V3(),V3(),V3(),V3()]},uWa:{value:[V2(),V2(),V2(),V2()]},uZ:{value:[new T3.Vector4(0,0,1,0),new T3.Vector4(0,0,1,0),new T3.Vector4(0,0,1,0)]},uAmp:{value:1},uChop:{value:.2},uCloud:{value:.5},
    uDeep:{value:C3('#083f62')},uShal:{value:C3('#22a9b8')},uZen:{value:C3('#1f68c4')},uHor:{value:C3('#d4e8ef')},uSun:{value:V3()},uSunCol:{value:C3('#fff4de')},
    uFogD:{value:.00022},uDet:{value:g3Detail()},uShore:{value:V2()},uPx:{value:600}};
  // water: subsurface turquoise wave crests, tri-layer sparkling ripples, Fresnel sky mirror, frothy whitecaps & ACES filmic rolloff
  G.water=new T3.Mesh(g3WaterGeo(),new T3.ShaderMaterial({uniforms:u,side:T3.DoubleSide,
    vertexShader:WAVE_GLSL+`varying vec3 vW; varying float vH;
void main(){vec4 w=modelMatrix*vec4(position,1.); vH=waveY(w.xz); w.y=vH*waveF(w.xz); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:WAVE_GLSL+FOG_GLSL+`uniform vec3 uDeep,uShal,uZen,uSun,uSunCol; uniform sampler2D uDet; uniform vec2 uShore; uniform float uChop,uAmp;
varying vec3 vW; varying float vH;
vec3 filmic(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec3 V=cameraPosition-vW; float d=length(V); V/=max(d,.001);
  float fd=waveF(vW.xz);
  vec2 g=waveG(vW.xz)*fd;
  vec3 t1=texture2D(uDet,vW.xz*.0135+vec2(uT*.048,uT*.032)).rgb;
  vec3 t2=texture2D(uDet,vW.zx*.0044+vec2(-uT*.022,uT*.015)).rgb;
  vec3 t3=texture2D(uDet,vW.xz*.0310+vec2(uT*.075,-uT*.045)).rgb;
  float nearM=1.-smoothstep(220.,1150.,d);
  g+=((t1.rg-.5)*.54+(t2.rg-.5)*.78+(t3.rg-.5)*.34*nearM)*(.46+uChop);
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float nv=max(dot(n,V),0.);
  float fres=.03+.97*pow(1.-nv,4.6);
  vec3 R=reflect(-V,n); R.y=abs(R.y);
  vec3 sky=mix(uHor,uZen,pow(R.y,.52));
  float sh=uShore.y*smoothstep(560.,40.,vW.x-uShore.x);
  float crest=clamp(vH/max(uAmp,1.),-1.,1.);
  vec3 body=mix(uDeep,uShal,clamp(.12+.52*nv*nv+.58*sh+.16*max(0.,crest)*fd,0.,1.));
  // Subsurface turquoise scattering when sunlight catches the back of a rising wave crest
  float sss=pow(max(dot(V,-uSun),0.),3.)*.35+max(0.,crest)*.55;
  body+=mix(uShal,vec3(.22,.94,.92),.45)*clamp(sss*fd*(.26+.35*uChop),0.,.42);
  vec3 col=mix(body,sky,fres*.88);
  float sd=max(dot(R,uSun),0.);
  col+=uSunCol*(pow(sd,560.)*1.95+pow(sd,64.)*.26+pow(sd,14.)*.08);
  float lace=t1.b*.52+t2.b*.30+t3.b*.18;
  float foam=(smoothstep(.38,.92,crest)*smoothstep(.46,.66,lace)*(.35+uChop*1.15)+smoothstep(.64,.82,lace)*uChop*.32)*fd;
  col=mix(col,vec3(.95,.985,1.),clamp(foam,0.,.84));
  gl_FragColor=vec4(filmic(fogged(col,d)*1.08),1.);
}`}));
  G.water.frustumCulled=false; G.water.renderOrder=-5; G.scene.add(G.water);
  // sky: sun-warmed coastal haze + sunlit silver-gold cloud rims
  G.sky=new T3.Mesh(new T3.SphereGeometry(5000,24,12),new T3.ShaderMaterial({uniforms:u,side:T3.BackSide,depthWrite:false,depthTest:false,
    vertexShader:`varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 uZen,uHor,uSun,uSunCol; uniform float uT,uCloud; varying vec3 vD;
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+vec2(1.,1.)),f.x),f.y);}
vec3 filmic(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec3 d=normalize(vD); float y=max(d.y,0.);
  vec3 col=mix(uHor,uZen,pow(y,.48));
  float s=max(dot(d,uSun),0.);
  col+=uSunCol*(pow(s,6.)*.18*exp(-y*3.2));
  col+=uSunCol*(pow(s,2600.)*2.4+pow(s,180.)*.36+pow(s,14.)*.11);
  vec2 p=d.xz/(d.y+.16)*1.5+vec2(uT*.005,0.);
  float c=vn(p)*.55+vn(p*2.1+3.)*.28+vn(p*4.3+7.)*.17, th=.74-.24*uCloud;
  float cm=smoothstep(th,th+.16,c)*smoothstep(.01,.17,d.y);
  vec3 cCol=mix(mix(uHor,vec3(.96,.98,1.),.72),mix(vec3(1.,.99,.97),uSunCol,.32),clamp(.45+.55*pow(s,3.),0.,1.));
  col=mix(col,cCol,cm*.84);
  gl_FragColor=vec4(filmic(col*1.06),1.);
}`}));
  G.sky.frustumCulled=false; G.sky.renderOrder=-10; G.scene.add(G.sky);
  // wakes: frothy aerated foam ribbons laid along each ski's track, riding the same waves
  G.WMAX=10*40*12;
  {const g=new T3.BufferGeometry();
   G.wp=new Float32Array(G.WMAX*3); G.wa=new Float32Array(G.WMAX*2);
   g.setAttribute('position',new T3.BufferAttribute(G.wp,3).setUsage(T3.DynamicDrawUsage));
   g.setAttribute('aA',new T3.BufferAttribute(G.wa,2).setUsage(T3.DynamicDrawUsage));
   // Foam is drawn straight after the water and before anything else, without a depth test: it can never be cut up by a
   // wave crest poking through it, and skis, buoys and land still draw over it.
   G.wake=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:u,side:T3.DoubleSide,blending:T3.CustomBlending,depthTest:false,depthWrite:false,
     vertexShader:WAVE_GLSL+`attribute vec2 aA; varying vec2 vA; varying vec3 vW;
void main(){vec4 w=vec4(position,1.); w.y=waveY(w.xz)*waveF(w.xz)+.45; vA=aA; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
     fragmentShader:FOG_GLSL+`uniform sampler2D uDet; varying vec2 vA; varying vec3 vW;
void main(){float n=texture2D(uDet,vW.xz*.025).b*.58+texture2D(uDet,vW.zx*.074).b*.42; float e=smoothstep(1.,.28,abs(vA.y));
  float rail=smoothstep(.45,.88,abs(vA.y))*.35;
  float a=vA.x*e*(.22+.78*smoothstep(.36,.60,n+.14*vA.x+rail));
  vec3 c=mix(vec3(.82,.97,1.),vec3(.98,.995,1.),clamp(vA.x*.75+n*.35,0.,1.));
  gl_FragColor=vec4(fogged(c,distance(cameraPosition,vW)),a*.82);}`}));
   G.wake.frustumCulled=false; G.wake.renderOrder=-4; G.scene.add(G.wake);}
  // the way ahead: luminous glowing chevrons lying on the water along the racing line (g3Guide), part of the rider aids
  {const g=new T3.BufferGeometry(); G.GN=16;
   G.gp=new Float32Array(G.GN*12*3); G.gc=new Float32Array(G.GN*12*4);
   g.setAttribute('position',new T3.BufferAttribute(G.gp,3).setUsage(T3.DynamicDrawUsage));
   g.setAttribute('aC',new T3.BufferAttribute(G.gc,4).setUsage(T3.DynamicDrawUsage));
   G.guide=new T3.Mesh(g,new T3.ShaderMaterial({uniforms:u,side:T3.DoubleSide,blending:T3.CustomBlending,depthTest:false,depthWrite:false,
     vertexShader:WAVE_GLSL+`attribute vec4 aC; varying vec4 vC;
void main(){vec4 w=vec4(position,1.); w.y=waveY(w.xz)*waveF(w.xz)+.45; vC=aC; gl_Position=projectionMatrix*viewMatrix*w;}`,
     fragmentShader:`varying vec4 vC; void main(){gl_FragColor=vC;}`}));
   G.guide.frustumCulled=false; G.guide.renderOrder=-4; G.scene.add(G.guide);}
  // spray
  G.PMAX=1300;
  {const g=new T3.BufferGeometry(), n=G.PMAX;
   G.pp=new Float32Array(n*3); G.ps=new Float32Array(n); G.pa=new Float32Array(n);
   G.pv=new Float32Array(n*3); G.pl=new Float32Array(n); G.pm=new Float32Array(n); G.pz=new Float32Array(n*2); G.pk=new Float32Array(n);
   g.setAttribute('position',new T3.BufferAttribute(G.pp,3).setUsage(T3.DynamicDrawUsage));
   g.setAttribute('aS',new T3.BufferAttribute(G.ps,1).setUsage(T3.DynamicDrawUsage));
   g.setAttribute('aA',new T3.BufferAttribute(G.pa,1).setUsage(T3.DynamicDrawUsage));
   G.spray=new T3.Points(g,new T3.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
     // spray close to the camera thins out and is capped in size, so it can't white out the screen
     vertexShader:`attribute float aS,aA; uniform float uPx; varying float vA;
void main(){vec4 mv=viewMatrix*vec4(position,1.); float d=max(1.,-mv.z), ps=aS*uPx/d; vA=aA*clamp(.093*d/aS,.25,1.); gl_PointSize=min(ps,uPx*.22); gl_Position=projectionMatrix*mv;}`,
     fragmentShader:`varying float vA; void main(){float r=length(gl_PointCoord-.5); gl_FragColor=vec4(.96,.985,1.,vA*smoothstep(.5,.12,r));}`}));
   G.spray.frustumCulled=false; G.spray.renderOrder=3; G.scene.add(G.spray);}
  // the finish banner's checkers
  {const c=mk(2,2), x=c.getContext('2d'); x.fillStyle='#f4f6f3'; x.fillRect(0,0,2,2); x.fillStyle='#10181c'; x.fillRect(0,0,1,1); x.fillRect(1,1,1,1);
   G.chk=new T3.CanvasTexture(c); G.chk.magFilter=T3.NearestFilter; G.chk.minFilter=T3.LinearFilter; G.chk.generateMipmaps=false; G.chk.wrapS=G.chk.wrapT=T3.RepeatWrapping;
   G.matChk=new T3.MeshBasicMaterial({map:G.chk,side:T3.DoubleSide});}
  // a soft shadow under each ski, left on the water when the ski leaves it
  {const c=mk(64,64), x=c.getContext('2d'), g=x.createRadialGradient(32,32,4,32,32,32);
   g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.55,'rgba(255,255,255,.7)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64);
   G.shGeo=new T3.PlaneGeometry(1,1);
   G.shMat=new T3.MeshBasicMaterial({map:new T3.CanvasTexture(c),color:0x031c26,opacity:.34,blending:T3.CustomBlending,depthTest:false,depthWrite:false,fog:false});}
  G.shG=new T3.Group(); G.scene.add(G.shG);
  G.Y=new T3.Vector3(0,1,0);
  G.tmp=new T3.Matrix4(); G.v=V3(); G.skiG=new T3.Group(); G.scene.add(G.skiG);
  return true;
}
function g3Clear(grp){
  // a racer's own model is kept for the next race: lift it out before the rest is thrown away
  for(const k in G.mdl||{}){const o=G.mdl[k]; if(o.parent) o.parent.remove(o);}
  // so is the shape of a painted ski model, which every racer on that model shares
  for(const b of G.bases||[]) if(b&&b.mesh){for(const m of b.mesh){if(m.parent) m.parent.remove(m); m.material.dispose();} b.mesh=[];}
  if(G.rider){for(const k of G.rider.used){if(k.root.parent) k.root.parent.remove(k.root); k.mesh.material.dispose(); k.mesh.skeleton.dispose();} G.rider.used=[];}
  grp.traverse(o=>{if(o.geometry&&o.geometry!==G.shGeo&&o.geometry!==G.plGeo&&!(o.geometry.userData&&o.geometry.userData.shared)) o.geometry.dispose(); if(o.material&&o.material.userData&&o.material.userData.own) o.material.dispose(); if(o.isInstancedMesh) o.dispose();});
  while(grp.children.length) grp.remove(grp.children[0]);
}

// ----- the land, built once per site -----
function g3Prof(d){return d<.55?1:d<.8?1-(d-.55)/.25*.55:Math.max(-.2,.45-(d-.8)/.2*.65);}
function g3Ground(x,z){
  let h=-1;
  for(const b of LAND){const d=Math.hypot(x-b.x,z-b.y)/b.r; if(d<1){const y=b.h3*(b.butte?(d<.62?1:d<.7?.3:.22*(1-d)/.3):g3Prof(d)); if(y>h) h=y;}}
  return h;
}
function g3Mound(rim,mid,top){
  const b=new Bld(), S=14, R=[[0,1,top],[.55,1,top],[.8,.45,mid],[1,-.2,rim]];
  for(let j=0;j<S;j++){
    const a0=j/S*TAU, a1=(j+1)/S*TAU, P=(k,a)=>[Math.cos(a)*R[k][0],R[k][1],Math.sin(a)*R[k][0]];
    b.tri(P(0,a0),P(1,a0),P(1,a1),top);
    b.quad(P(1,a0),P(2,a0),P(2,a1),P(1,a1),mid); b.quad(P(2,a0),P(3,a0),P(3,a1),P(2,a1),rim);
  }
  return b.done();
}
function g3Butte(rock,talus,cap){
  const b=new Bld(), S=10, band=rock.clone().multiplyScalar(.82);
  const R=[[1,0],[.74,.2],[.68,.3],[.65,.62],[.64,.7],[.61,1]], cols=[talus,talus,rock,band,rock];
  const jit=j=>1+(hash(j%S,5,91)-.5)*.2, P=(k,j)=>{const a=j/S*TAU, q=R[k][0]*jit(j); return [Math.cos(a)*q,R[k][1],Math.sin(a)*q];};
  for(let j=0;j<S;j++){
    for(let k=0;k<R.length-1;k++) b.quad(P(k,j),P(k+1,j),P(k+1,j+1),P(k,j+1),cols[k]);
    b.tri([0,1.02,0],P(R.length-1,j),P(R.length-1,j+1),cap);
  }
  return b.done();
}
function g3Tree(kind,leaf){
  const b=new Bld(), bark=C3(kind==='palm'?'#8a7355':'#4f3d2a'), l2=leaf.clone().multiplyScalar(.82);
  if(kind==='canopy'){
    b.geo(new T3.CylinderGeometry(.06,.11,1.2,5,1,true),bark,0,.6,0);
    b.geo(new T3.IcosahedronGeometry(.62,0),leaf,0,1.55,0,1,1.3,1);
    b.geo(new T3.IcosahedronGeometry(.42,0),l2,.38,1.15,.2); b.geo(new T3.IcosahedronGeometry(.4,0),l2,-.3,1.2,-.3);
  }else if(kind==='palm'){
    b.limb([0,0,0],[.12,1.9,.05],.1,.1,bark);
    for(let i=0;i<7;i++){const a=i/7*TAU; b.limb([.12,1.9,.05],[.12+Math.cos(a)*.8,1.62,.05+Math.sin(a)*.8],.3,.05,i&1?leaf:l2);}
  }else if(kind==='pine'){
    b.geo(new T3.CylinderGeometry(.05,.09,.6,5,1,true),bark,0,.3,0);
    b.geo(new T3.ConeGeometry(.5,.9,7),l2,0,.85,0); b.geo(new T3.ConeGeometry(.4,.8,7),leaf,0,1.3,0); b.geo(new T3.ConeGeometry(.28,.7,7),leaf,0,1.75,0);
  }else{
    b.geo(new T3.IcosahedronGeometry(.45,0),leaf,0,.2,0,1,.6,1); b.geo(new T3.IcosahedronGeometry(.3,0),l2,.3,.14,.2,1,.6,1);
  }
  return b.done();
}
function g3Tent(){
  const b=new Bld(), leg=C3('#8f979b'), w=C3('#ffffff');
  for(const i of [-1,1]) for(const j of [-1,1]) b.box(i*13,9.5,j*13,1,19,1,leg);
  b.box(0,20,0,30,2.6,30,w);
  const c=[[-15,21.3,-15],[15,21.3,-15],[15,21.3,15],[-15,21.3,15]];
  for(let k=0;k<4;k++) b.tri(c[k],c[(k+1)%4],[0,29.5,0],w);
  return b.done();
}
function g3Umb(){
  const b=new Bld(); b.box(0,10,0,.8,20,.8,C3('#8f979b')); b.geo(new T3.ConeGeometry(13,5.5,8),C3('#ffffff'),0,21,0); return b.done();
}
function g3Car(){
  const b=new Bld(), w=C3('#ffffff'), gl=C3('#5d6a72'), k=C3('#2a2f33');
  b.box(0,8.5,0,46,9,19,w); b.wedge(-14,10,8.5,8.5,13,20,13,19,gl); b.box(0,3.2,0,40,3.2,20,k); return b.done();
}
// many copies of one shape, each with its own place, size and tint
function g3Many(S,geo,mat,list){
  if(!list.length){geo.dispose(); return;}
  const m=new T3.InstancedMesh(geo,mat,list.length), o=new T3.Object3D();
  list.forEach((q,i)=>{
    o.position.set(q.x,q.y,q.z); o.rotation.set(0,q.a||0,0); o.scale.set(q.sx,q.sy||q.sx,q.sz||q.sx); o.updateMatrix(); m.setMatrixAt(i,o.matrix);
    if(q.col) m.setColorAt(i,q.col);
  });
  m.frustumCulled=false; S.add(m);
}
function g3Backdrop(S,P,cx,cz,R){
  const b=new Bld(), hor=C3(P.hor), id=site.id, sx=site.shore?site.shore.x:0, cityId=id==='river'||id==='arena', snowC=C3('#f4f7fa').lerp(hor,.25);
  const n1=(a,k)=>.5+.25*Math.sin(a*3+k)+.15*Math.sin(a*7+k*2.3)+.1*Math.sin(a*13+k*5.1);
  for(let layer=0;layer<2;layer++){
    const rad=R+(layer?0:2600), M=layer?260:200, top=C3(P.far).lerp(hor,layer?.3:.58), base=top.clone().lerp(hor,.6);
    const hgt=i=>{
      const a=i/M*TAU, n=n1(a,layer*4+1), j=hash(i,layer,41);
      if(id==='havasu') return (layer?200:460)+(layer?300:400)*n+j*26;
      if(id==='redrock') return 170+Math.round(n*3+hash(Math.floor(i/5),layer,43)*.8)*(layer?150:200)+j*10;
      if(id==='bayou') return (layer?130:210)+70*n+j*40;
      if(id==='glacier') return (layer?420:650)+(layer?900:1500)*n*n+j*(layer?120:220);
      if(id==='lagoon') return Math.max(0,n-.56)*(layer?1100:2000);
      if(id==='cayman') return 0;                                  // open sea all round the island
      if(cityId) return layer?(hash(i,7,47)>.35?110+hash(i,8,47)*(id==='river'?620:380):50):(id==='arena'?150:210)+120*n;
      // sea sites: land only along one side. A beach town has low hills behind a line of towers; the open ocean has a headland.
      const w=clamp((-Math.cos(a)-.25)*3,0,1); if(w<=0) return 0;
      if(id==='stormhead') return (layer?260:420)*w*(.6+.6*n)+j*30;
      return layer?(hash(i,7,47)>.5?80+hash(i,8,47)*300:36)*w:(200+260*n)*w;
    };
    const city=(site.city||id==='pattaya'||cityId)&&layer, cc=C3('#c9d6d8').lerp(hor,.35), cb=cc.clone().lerp(hor,.5);
    for(let i=0;i<M;i++){
      const a0=i/M*TAU, a1=(i+1)/M*TAU, h0=hgt(i), h1=city?h0:hgt(i+1); if(h0<=0&&h1<=0) continue;
      const x0=cx+Math.cos(a0)*rad, z0=cz+Math.sin(a0)*rad, x1=cx+Math.cos(a1)*rad, z1=cz+Math.sin(a1)*rad;
      if(site.shore&&id!=='havasu'&&x0>sx-200) continue;
      const t=city?cc:top, q=city?cb:base, sl=P.snow?P.snow[layer]:1e9, t0=h0>sl?snowC:t, t1=h1>sl?snowC:t;
      if(P.snow&&!city){
        // a snow line: below it the rock, above it the snow
        const m0=Math.min(h0,sl), m1=Math.min(h1,sl);
        b.tri3([x0,-12,z0],[x1,-12,z1],[x1,m1,z1],q,q,t); b.tri3([x0,-12,z0],[x1,m1,z1],[x0,m0,z0],q,t,t);
        if(h0>sl||h1>sl){b.tri3([x0,m0,z0],[x1,m1,z1],[x1,h1,z1],snowC,snowC,t1); b.tri3([x0,m0,z0],[x1,h1,z1],[x0,h0,z0],snowC,t1,t0);}
      }else{b.tri3([x0,-12,z0],[x1,-12,z1],[x1,h1,z1],q,q,t); b.tri3([x0,-12,z0],[x1,h1,z1],[x0,h0,z0],q,t,t);}
    }
  }
  if(b.p.length){const m=new T3.Mesh(b.done(),G.matBack.clone()); m.material.userData.own=true; S.add(m); G.backdrop=m;}
}

// ----- landmarks, and the life round a course -----
// stand a thing across the lane: its own x runs from the left edge to the right, its z back down the lane
function g3Across(m,x,z,h){m.position.set(x,0,z); m.rotation.y=-Math.atan2(Math.cos(h),-Math.sin(h)); return m;}
function g3BoatGeo(hull,stripe){
  const b=new Bld(), w=C3('#f3f5f2'), gl=C3('#33424b'), dk=C3('#1c2429');
  b.wedge(-40,18,13,13,-3,8,-3,9,hull); b.wedge(18,46,13,1.5,-3,9,3,11,hull); b.wedge(-40,18,13.4,13.4,8,10,9,11,stripe); b.wedge(18,46,13.4,1.8,9,11,11,12,stripe);
  b.wedge(-16,12,9.5,8.5,10,21,10,19,w); b.wedge(-15,13,9.8,8.8,15,19,15,17.5,gl); b.wedge(-18,14,10.5,9.5,21,22.4,19,20.4,w);
  b.box(-34,12,0,8,6,16,dk); b.box(-2,28,0,.8,12,.8,dk);
  return b.done();
}
// a stadium: a wall round the pond, tiers of seats full of people, floodlight towers at the corners
function g3Bowl(S){
  const [x0,y0,x1,y1]=site.bowlBox, b=new Bld(), con=C3('#b9bdc0'), con2=C3('#8e9396'), seatA=C3('#2b5d9c'), seatB=C3('#d8382c'), wall=C3('#f4f6f3'), pad=C3('#1f6fd1');
  const people=[], shirts=TENTS.concat(['#f4f6f3','#ffc62a','#38c6f4','#ff8a3c','#30363a','#9be23c']);
  const sides=[[[x0,y0],[x1,y0],[0,-1]],[[x1,y0],[x1,y1],[1,0]],[[x1,y1],[x0,y1],[0,1]],[[x0,y1],[x0,y0],[-1,0]]];
  for(const [A,B,n] of sides){
    const L=Math.hypot(B[0]-A[0],B[1]-A[1]), ux=(B[0]-A[0])/L, uy=(B[1]-A[1])/L;
    const P=(t,d,y)=>[A[0]+ux*t+n[0]*d,y,A[1]+uy*t+n[1]*d];
    // the padded wall at the water's edge
    b.quad(P(-60,0,-4),P(L+60,0,-4),P(L+60,0,14),P(-60,0,14),pad); b.quad(P(-60,0,14),P(L+60,0,14),P(L+60,12,14),P(-60,12,14),wall);
    for(let k=0;k<10;k++){
      const d0=12+k*24, d1=d0+24, yb=14+k*13, yt=yb+13, ex=40+k*24;
      b.quad(P(-ex,d0,yb),P(L+ex,d0,yb),P(L+ex,d0,yt),P(-ex,d0,yt),con2);
      b.quad(P(-ex,d0,yt),P(L+ex,d0,yt),P(L+ex,d1,yt),P(-ex,d1,yt),k%3===2?con:(k%2?seatA:seatB));
      for(let t=-ex+10;t<L+ex-10;t+=17){
        if(hash(Math.round(t),k,77+n[0]*3+n[1])<.28) continue;
        const q=P(t,d0+12,yt);
        people.push({x:q[0],y:q[1],z:q[2],a:0,sx:1,col:C3(shirts[Math.floor(hash(Math.round(t),k,79)*shirts.length)])});
      }
    }
    // a back wall behind the top tier
    b.quad(P(-280,252,0),P(L+280,252,0),P(L+280,252,170),P(-280,252,170),con2);
  }
  S.add(new T3.Mesh(b.done(),G.mat));
  {const p=new Bld(); p.box(0,4.2,0,3.4,8.4,2.6,C3('#ffffff')); p.box(0,10.2,0,2.6,2.6,2.6,C3('#c9a184')); g3Many(S,p.done(),G.matI,people);}
  // floodlights at the four corners, lamps lit
  const pole=new Bld(), lamp=new Bld(), st=C3('#9aa3a8'), on=C3('#fff6d8');
  for(const [cx,cz] of [[x0-200,y0-200],[x1+200,y0-200],[x1+200,y1+200],[x0-200,y1+200]]){
    pole.box(cx,170,cz,10,340,10,st);
    const dx=Math.sign((x0+x1)/2-cx), dz=Math.sign((y0+y1)/2-cz);
    pole.box(cx+dx*10,345,cz+dz*10,70,40,8,st);
    for(let r=0;r<3;r++) for(let c=0;c<4;c++) lamp.box(cx+dx*16-26+c*17,333+r*12,cz+dz*16,13,9,2,on);
  }
  S.add(new T3.Mesh(pole.done(),G.mat)); S.add(new T3.Mesh(lamp.done(),new T3.MeshBasicMaterial({color:0xfff6d8,side:T3.DoubleSide})));
  // ground outside the stands
  const gm=new T3.MeshLambertMaterial({color:0x5d6b52}); gm.userData.own=true;
  for(const [cx,cz,w,h] of [[(x0+x1)/2,y0-2700,20000,5000],[(x0+x1)/2,y1+2700,20000,5000],[x0-2700,(y0+y1)/2,5000,20000],[x1+2700,(y0+y1)/2,5000,20000]]){
    const m=new T3.Mesh(new T3.PlaneGeometry(w,h),gm); m.rotation.x=-Math.PI/2; m.position.set(cx,8,cz); S.add(m);
  }
}
// Cached session loader for Blender-authored race course hero props (shared GPU buffers, zero re-parse per course)
const G3_PROPS={};
function g3PropLoad(dir){
  if(!dir||!(window.THREE&&THREE.GLTFLoader)) return Promise.reject();
  if(G3_PROPS[dir]) return G3_PROPS[dir];
  const p=g3Load(dir).then(gl=>{
    const root=gl.scene;
    const maxA=G.r&&G.r.capabilities?Math.min(4,G.r.capabilities.getMaxAnisotropy()):1;
    root.traverse(o=>{
      if(o.isMesh){
        if(o.geometry){o.geometry.userData=o.geometry.userData||{}; o.geometry.userData.shared=true;}
        const mats=Array.isArray(o.material)?o.material:[o.material];
        for(const M of mats){
          if(!M) continue;
          for(const t of [M.map,M.emissiveMap]) if(t){t.encoding=T3.LinearEncoding; if(maxA>1) t.anisotropy=maxA;}
          if(G.env){M.envMap=G.env; M.envMapIntensity=.72;}
          M.needsUpdate=true;
        }
      }
    });
    return root;
  }).catch(err=>{delete G3_PROPS[dir]; throw err;});
  G3_PROPS[dir]=p;
  return p;
}
function g3Scenery(S,P){
  const add=(b,mat)=>{const m=new T3.Mesh(b.done(),mat||G.mat); S.add(m); return m;}, wht=C3('#f4f6f3'), red=C3(COL.red), dk=C3('#1c2429');
  G.bob=[];
  const yachtSlots=[];
  for(const m of wd.marks||[]){
    if(m.t==='bridge'){
      // a timber truss bridge: the channel runs under its main span
      const b=new Bld(), a=m.w+34, e=a+150, tim=C3(m.steel?'#e3e7ea':'#7b5b3a'), tim2=C3(m.steel?'#8f989e':'#5e4429'), pl=C3(m.steel?'#6f757a':'#8d6c47');
      b.box(0,84,0,e*2,5,46,pl);
      for(const z of [-21,21]){
        b.box(0,79,z*.7,e*2,6,6,tim2); b.box(0,95,z,e*2,2,2,tim);
        for(let x=-e;x<=e;x+=60) b.box(x,90,z,2.4,10,2.4,tim);
        b.limb([-a,86,z],[0,150,z],7,7,tim); b.limb([a,86,z],[0,150,z],7,7,tim);
        for(const k of [-.5,.5]){b.limb([a*k,86,z],[a*k,118,z],5,5,tim2); b.limb([a*k,118,z],[0,86,z],4,4,tim2);}
        b.box(0,117,z,5,62,5,tim2);
      }
      b.box(0,150,0,7,7,48,tim);
      for(const x of [-a-110,-a,a,a+110]){
        for(const z of [-16,16]) b.box(x,38,z,7,90,7,tim2);
        b.limb([x,6,-16],[x,74,16],4,4,tim); b.limb([x,6,16],[x,74,-16],4,4,tim); b.box(x,80,0,9,5,44,tim);
      }
      g3Across(add(b),m.x,m.y,m.h);
    }else if(m.t==='arch'){
      // a sandstone arch standing over the lane, a leg on each side of it
      const b=new Bld(), a=m.w+52, Hh=165, rock=C3(P.rock), band=rock.clone().multiplyScalar(.8), cap=C3(P.top), n=16, R=[];
      for(let i=0;i<=n;i++){
        const t=-.1+(Math.PI+.2)*i/n, c=Math.cos(t), sn=Math.sin(t), j=1+(hash(i,3,97)-.5)*.18, T=(30+26*Math.abs(c))*j, D=(34+16*Math.abs(c))*j;
        const ox=a*c, oy=Hh*sn, nx=c, ny=sn;                       // outward from the arch's curve
        R.push([[ox+nx*T,oy+ny*T,-D],[ox+nx*T,oy+ny*T,D],[ox-nx*T*.7,oy-ny*T*.7,D*.9],[ox-nx*T*.7,oy-ny*T*.7,-D*.9]]);
      }
      for(let i=0;i<n;i++) for(let k=0;k<4;k++){const A=R[i], B=R[i+1], col=k===0?(i>4&&i<n-5?cap:rock):k===2?band:(i&1?rock:band); b.quad(A[k],A[(k+1)%4],B[(k+1)%4],B[k],col);}
      g3Across(add(b),m.x,m.y,m.h);
    }else if(m.t==='tower'){
      // the race tower on the beach (upgrades to sculpted Blender Race Control & Timing Tower!)
      const b=new Bld(), y=Math.max(0,g3Ground(m.x,m.y)), st=C3('#9aa3a8');
      for(const i of [-1,1]) for(const j of [-1,1]){b.box(i*16,y+33,j*16,2,66,2,st); b.limb([i*16,y+2,j*16],[i*16,y+40,-j*16],1.2,1.2,st);}
      b.box(0,y+40,0,38,3,38,C3('#c9ced0')); b.box(0,y+67,0,44,3,44,wht); b.box(18,y+60,0,1.2,10,36,red); b.box(-18,y+46,0,1,9,34,dk);
      b.box(0,y+82,0,1.4,28,1.4,st);
      const fb=add(b); fb.position.set(m.x,0,m.y);
      const host=new T3.Group(); host.position.set(m.x,y,m.y); S.add(host);
      g3PropLoad('models/race/race-tower/').then(src=>{if(G.site!==S) return; host.add(src.clone(true)); fb.visible=false;}).catch(()=>{});
      const f=new T3.Mesh(new T3.PlaneGeometry(22,14),G.matChk); f.position.set(m.x+11,y+91,m.y); S.add(f);
    }else if(m.t==='light'){
      // coastal lighthouse (upgrades to sculpted Blender tapered stone & crimson-banded lighthouse!)
      const b=new Bld(), y=Math.max(0,g3Ground(m.x,m.y))-1;
      b.geo(new T3.CylinderGeometry(8,13,72,12),wht,0,y+36,0); b.geo(new T3.CylinderGeometry(10.6,11.8,13,12),red,0,y+40,0);
      b.geo(new T3.CylinderGeometry(13,13,3,12),dk,0,y+73,0); b.geo(new T3.CylinderGeometry(6.5,6.5,12,8),C3('#ffe9a0'),0,y+80,0); b.geo(new T3.ConeGeometry(9.5,10,8),red,0,y+91,0);
      const fb=add(b); fb.position.set(m.x,0,m.y);
      const host=new T3.Group(); host.position.set(m.x,y,m.y); S.add(host);
      g3PropLoad('models/race/lighthouse/').then(src=>{if(G.site!==S) return; host.add(src.clone(true)); fb.visible=false;}).catch(()=>{});
    }else if(m.t==='pier'){
      // a pier out from the beach with a pavilion on its head (upgrades to sculpted Blender Solmar Pier Club!)
      const b=new Bld(), L=m.x2-m.x, pl=C3('#b79a72'), pile=C3('#6b5843'), rL=Math.max(20,L-42);
      b.box(L/2,17,0,L,3,26,pl);
      for(let x=10;x<L;x+=48) for(const z of [-10,10]) b.box(x,6,z,4,24,4,pile);
      for(const z of [-13,13]) b.box(rL/2,23,z,rL,1.4,1.4,wht);
      const t=add(b); t.position.set(m.x,0,m.y);
      const pb=new Bld();
      pb.box(L-22,27,0,34,17,30,wht); pb.box(L-22,23,0,35,6,31,C3('#2b7fd9'));
      const c=[[L-42,36,-18],[L-2,36,-18],[L-2,36,18],[L-42,36,18]]; for(let k=0;k<4;k++) pb.tri(c[k],c[(k+1)%4],[L-22,48,0],C3('#d8563a'));
      const pavFb=add(pb); pavFb.position.set(m.x,0,m.y);
      const pavHost=new T3.Group(); pavHost.position.set(m.x+L-22,18.4,m.y); S.add(pavHost);
      g3PropLoad('models/race/pier-pavilion/').then(src=>{if(G.site!==S) return; pavHost.add(src.clone(true)); pavFb.visible=false;}).catch(()=>{});
    }else if(m.t==='huts'){
      // huts on stilts over the lagoon, joined by a boardwalk
      const b=new Bld(), pile=C3('#6b5843'), deck=C3('#b79a72'), wall=C3('#e9dcc0'), roof=C3('#b08a4a');
      b.box(0,14,-180,10,2,420,deck);
      for(let i=0;i<5;i++){
        const z=-360+i*90, x=i%2?-46:46;
        for(const dx of [-16,16]) for(const dz of [-16,16]) b.box(x+dx,6,z+dz,3,24,3,pile);
        b.box(x,15,z,40,3,40,deck); b.box(x,24,z,30,16,30,wall); b.box(x*.5,14.5,z,Math.abs(x),2,8,deck);
        const c=[[x-22,31,z-22],[x+22,31,z-22],[x+22,31,z+22],[x-22,31,z+22]]; for(let k=0;k<4;k++) b.tri(c[k],c[(k+1)%4],[x,46,z],roof);
      }
      for(let z=-380;z<=40;z+=40) b.box(0,6,z,3,22,3,pile);
      const t=add(b); t.position.set(m.x,0,m.y);
    }else if(m.t==='startboat'){
      // the start boat, lying off the line (upgrades to sculpted Blender luxury sport yacht!)
      const p=PATH[m.idx], x=p.x+p.ty*(p.w+70), z=p.y-p.tx*(p.w+70);
      const t=new T3.Group(), fb=new T3.Mesh(g3BoatGeo(wht,C3('#e4392c')),G.mat);
      t.add(fb); t.rotation.y=-p.h; S.add(t); G.bob.push({m:t,x,z,k:1});
      const f=new T3.Mesh(new T3.PlaneGeometry(16,10),G.matChk); f.position.set(-14,38,0); t.add(f);
      yachtSlots.push({host:t,fb,sc:8.2});
    }
  }
  if(site.bowl&&site.bowlBox) g3Bowl(S);
  // boats lying off the course to watch (nearest spectator yachts upgrade to sculpted Blender sport yachts!)
  const tints=[[wht,C3('#1f4f8a')],[C3('#1d2b3a'),wht],[wht,C3('#1f9d8a')],[C3('#c9ced0'),C3('#e4392c')]], geos=[];
  (site.boats||[]).forEach((r,ri)=>{
    const sd=rev?-r[2]:r[2], f0=rev?1-r[1]:r[0], f1=rev?1-r[0]:r[1];
    for(let j=Math.round(f0*N), n=0;j<f1*N;j+=17,n++){
      const p=PATH[((j%N)+N)%N], off=p.w+130+hash(j,ri,61)*110, x=p.x-p.ty*sd*off, z=p.y+p.tx*sd*off;
      if(inLand(x,z,-60)) continue;
      const k=Math.floor(hash(j,ri,62)*tints.length); if(!geos[k]) geos[k]=g3BoatGeo(tints[k][0],tints[k][1]);
      const sc=.8+hash(j,ri,63)*.5, ry=hash(j,ri,64)*TAU;
      if(yachtSlots.length<11){
        const host=new T3.Group(), fb=new T3.Mesh(geos[k],G.mat);
        fb.scale.set(sc,sc,sc); host.add(fb); host.rotation.y=ry; S.add(host); G.bob.push({m:host,x,z,k:sc});
        yachtSlots.push({host,fb,sc:7.8*sc});
      }else{
        const t=new T3.Mesh(geos[k],G.mat); t.scale.set(sc,sc,sc); t.rotation.y=ry; S.add(t); G.bob.push({m:t,x,z,k:sc});
      }
    }
  });
  if(yachtSlots.length){
    g3PropLoad('models/hub/marina-yacht/').then(src=>{
      if(G.site!==S) return;
      for(const slot of yachtSlots){
        const cl=src.clone(true);
        cl.scale.setScalar(slot.sc);
        cl.rotation.y=Math.PI/2;
        cl.position.y=-2;
        slot.host.add(cl);
        slot.fb.visible=false;
      }
    }).catch(()=>{});
  }
  // people along the water's edge near the start
  if(site.shore){
    const b=new Bld(), w=C3('#ffffff'), list=[], f=PATH[0], shirts=TENTS.concat(['#f4f6f3','#ffc62a','#38c6f4','#ff8a3c']);
    b.box(0,4.6,0,3.4,9.2,2.6,w); b.box(0,11,0,2.7,2.7,2.7,C3('#c9a184'));
    for(let i=0;i<150;i++){
      const x=site.shore.x+168+hash(i,1,83)*60, z=f.y-900+hash(i,2,83)*1500, y=g3Ground(x,z);
      if(y>1) list.push({x,y:y-.2,z,a:hash(i,3,83)*TAU,sx:.9+hash(i,4,83)*.3,col:C3(shirts[i%shirts.length])});
    }
    g3Many(S,b.done(),G.matI,list);
  }
  // the start band, stretched across the lane just ahead of the front row (upgrades to sculpted Blender optical start-gate pylons!)
  {const p=PATH[(FRONT+3)%N], b=new Bld(), w=p.w+6;
   for(const sd of [-1,1]){b.geo(new T3.CylinderGeometry(3.2,3.2,14,8),red,sd*w,5,0); b.geo(new T3.CylinderGeometry(3.4,3.4,4,8),wht,sd*w,7,0);}
   const poleFb=add(b); g3Across(poleFb,p.x,p.y,p.h);
   const poleHost=new T3.Group(); g3Across(poleHost,p.x,p.y,p.h); S.add(poleHost);
   g3PropLoad('models/race/start-pylon/').then(src=>{
     if(G.site!==S) return;
     for(const sd of [-1,1]){const cl=src.clone(true); cl.position.set(sd*w,0,0); poleHost.add(cl);}
     poleFb.visible=false;
   }).catch(()=>{});
   G.band=new T3.Mesh(new T3.BoxGeometry(w*2,1.3,1.3),new T3.MeshBasicMaterial({color:0xfdfdf8})); G.band.material.userData.own=true;
   g3Across(G.band,p.x,p.y,p.h); S.add(G.band); G.bandT=0;}
}

function g3Site(){
  const P=G.P=PAL3[site.id]||PAL3.havasu, u=G.u; G.backdrop=null;
  if(G.site){g3Clear(G.site); G.scene.remove(G.site);}
  const S=G.site=new T3.Group(); G.scene.add(S);
  u.uDeep.value.set(P.deep); u.uShal.value.set(P.shal); u.uZen.value.set(P.zen); u.uHor.value.set(P.hor);
  u.uSun.value.set(P.sun[0],P.sun[1],P.sun[2]).normalize(); u.uFogD.value=P.fog; u.uCloud.value=P.cloud; u.uChop.value=.15+site.chop;
  u.uShore.value.set(site.shore?site.shore.x+250:0,site.shore?1:0);
  G.fog.color.set(P.hor); G.fog.density=P.fog; G.r.setClearColor(G.fog.color,1);
  G.sunL.position.copy(u.uSun.value); u.uSunCol.value.set(P.sunCol||'#fff4de'); G.sunL.color.set(P.sunCol||'#fff4de'); G.sunL.intensity=(P.sunI||.6)*1.42; G.hemi.intensity=(P.hemiI||.66)*1.08; G.hemi.groundColor.set(P.shal).lerp(C3('#ffffff'),.32);
  if(G.rimL){G.rimL.position.set(-u.uSun.value.x,.48,-u.uSun.value.z).normalize(); G.rimL.color.set('#a8e4ff'); G.rimL.intensity=.36;}
  const wv=wd.env.waves; let amp=0;
  for(let i=0;i<4;i++){const w=wv[i]; if(w){u.uWk.value[i].set(w[0],w[1],w[2]); u.uWa.value[i].set(w[3],w[4]); amp+=w[3];}else{u.uWk.value[i].set(0,0,0); u.uWa.value[i].set(0,0);}}
  u.uAmp.value=Math.max(1,amp);
  for(let i=0;i<3;i++){const z=(wd.env.zones||[])[i]; if(z) u.uZ.value[i].set(z[0],z[1],1/(z[2]*z[2]),z[3]); else u.uZ.value[i].set(0,0,1,0);}

  // land
  const sand=C3(P.sand), wet=C3(P.wet), top=C3(P.top), rock=C3(P.rock), mA=[], mB=[], bu=[];
  LAND.forEach((b,i)=>{
    if(b.obj){b.h3=0; b.butte=false; return;}
    b.butte=!!(site.rocks&&b.top);
    if(site.isles||site.island){b.h3=site.id==='glacier'?(b.top?16+b.r*.2:8+b.r*.08):(b.top?9+b.r*.04:4+b.r*.01); (b.top?mB:mA).push({x:b.x,y:0,z:b.y,a:hash(i,1,71)*TAU,sx:b.r,sy:b.h3}); return;}
    b.h3=b.butte?70+b.r*.9+hash(i,2,71)*50:site.rocks?12+b.r*.28:site.banks?7+hash(i,3,71)*5:b.top?15+b.r*.05:6+b.r*.012;
    const q={x:b.x,y:0,z:b.y,a:hash(i,1,71)*TAU,sx:b.r,sy:b.h3};
    (b.butte?bu:b.top?mB:mA).push(q);
  });
  const granite=site.id==='glacier';
  g3Many(S,g3Mound(wet,granite?rock:sand,site.rocks||granite?rock:sand),G.mat,mA);
  g3Many(S,g3Mound(wet,granite?rock:site.rocks||site.banks?sand:sand.clone().lerp(top,.5),top),G.mat,mB);
  g3Many(S,g3Butte(rock,sand,top),G.mat,bu);
  if(site.shore){
    // behind the beach the ground runs back to the hills
    const g=new T3.PlaneGeometry(9000,16000), m=new T3.Mesh(g,new T3.MeshLambertMaterial({color:top.clone().lerp(sand,.35)}));
    m.material.userData.own=true; m.rotation.x=-Math.PI/2; m.position.set(site.shore.x-5100,14,(by0+by1)/2); S.add(m);
  }
  // things standing on it
  // a course can name its own trees (site.flora); without it the trees are picked as they always were
  const kind=site.flora||(site.id==='pattaya'||site.id==='lagoon'||site.id==='cayman'?'palm':site.id==='glacier'?'pine':site.banks?'canopy':'scrub'), tr=[], te=[], um=[], ca=[];
  PROPS.forEach((p,i)=>{
    const y=Math.max(0,g3Ground(p.x,p.y))-.3;
    if(p.t===2) tr.push({x:p.x,y,z:p.y,a:hash(i,1,73)*TAU,sx:p.s*(kind==='canopy'?1.05:kind==='palm'?1.25:kind==='pine'?1.45:1.1)});
    else if(p.t===0) te.push({x:p.x,y,z:p.y,a:-p.a,sx:1,col:C3(TENTS[p.ci%TENTS.length])});
    else if(p.t===1) um.push({x:p.x,y,z:p.y,a:0,sx:1,col:C3(TENTS[p.ci%TENTS.length])});
    else ca.push({x:p.x,y,z:p.y,a:Math.PI/2-p.a,sx:1,col:C3(CARS[p.ci%CARS.length])});
  });
  g3Many(S,g3Tree(kind,C3(P.tree)),G.mat,tr); g3Many(S,g3Tent(),G.matI,te); g3Many(S,g3Umb(),G.matI,um); g3Many(S,g3Car(),G.matI,ca);

  // the lane: a float line down each edge, coloured round the inside of every corner
  const fl=[], red=C3(COL.red), yel=C3(COL.yellow), wht=C3('#f6f8f4');
  for(let j=0;j<N;j+=3) for(const sd of [-1,1]){
    const p=PATH[j], lane=p.w; if(1-p.ks*sd*lane<.35) continue;
    const c=p.c===sd?(sd>0?yel:red):wht;
    fl.push({x:p.x-p.ty*sd*lane,z:p.y+p.tx*sd*lane,s:c===wht?5.5:7.5,col:c});
  }
  // the drag strip: a line of floats between the two lanes, from the start to past the finish
  if(site.drag) for(let j=FRONT+2;j<wd.finIdx+40;j+=2){const p=PATH[j]; fl.push({x:p.x,z:p.y,s:4.4,col:j===wd.finIdx?red:wht});}
  G.fl=fl; G.flM=new T3.InstancedMesh(new T3.IcosahedronGeometry(1,1),G.matF,fl.length); G.flM.frustumCulled=false;
  fl.forEach((f,i)=>G.flM.setColorAt(i,f.col)); S.add(G.flM);
  // turn buoys: sculpted glossy inflatable motorsport apex buoys (red for left turn, yellow for right; instant procedural fallback!)
  const buoySlots=[];
  G.tb=TURNS.map(g=>{
    const host=new T3.Group(), b=new Bld(), c=g.right?yel:red;
    b.geo(new T3.CylinderGeometry(11,11,12,12),c,0,5,0); b.geo(new T3.CylinderGeometry(11.3,11.3,6,12),wht,0,14,0);
    b.geo(new T3.CylinderGeometry(11,11,12,12),c,0,23,0); b.geo(new T3.ConeGeometry(11,8,12),c,0,33,0);
    const fb=new T3.Mesh(b.done(),g.right?G.matY:G.matR);
    host.add(fb); host.position.set(g.x,0,g.y); S.add(host);
    buoySlots.push({host,fb,right:!!g.right});
    return host;
  });
  if(buoySlots.length){
    for(const right of [false,true]){
      const list=buoySlots.filter(q=>q.right===right);
      if(!list.length) continue;
      g3PropLoad(right?'models/race/turn-buoy-yel/':'models/race/turn-buoy-red/').then(src=>{
        if(G.site!==S) return;
        for(const q of list){q.host.add(src.clone(true)); q.fb.visible=false;}
      }).catch(()=>{});
    }
  }
  // the finish: sculpted Blender pontoon box-truss gantry w/ HOLESHOT FINISH banner (instant procedural fallback while loading!)
  {const f=PATH[wd.finIdx||0], w=f.w+16, b=new Bld(), k=C3('#10181c');
   const finFb=new T3.Group();
   for(const sd of [-1,1]) for(let q=0;q<8;q++) b.geo(new T3.CylinderGeometry(7,7,8,10),(q+(sd>0?1:0))&1?k:wht,f.x-f.ty*sd*w,4+q*8,f.y+f.tx*sd*w);
   finFb.add(new T3.Mesh(b.done(),G.mat));
   const g=new T3.PlaneGeometry(w*2,18), uv=g.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w*2/18,uv.getY(i));
   const m=new T3.Mesh(g,G.matChk); m.position.set(f.x,55,f.y); m.rotation.y=-Math.atan2(f.tx,-f.ty); finFb.add(m);
   S.add(finFb);
   const finHost=new T3.Group();
   finHost.position.set(f.x,0,f.y);
   finHost.rotation.y=-Math.atan2(f.tx,-f.ty);
   S.add(finHost);
   g3PropLoad('models/race/finish-gantry/').then(src=>{
     if(G.site!==S) return;
     const cl=src.clone(true);
     const sy=clamp(w/82,.95,1.55);
     cl.scale.set(w/50,sy,sy);
     finHost.add(cl);
     finFb.visible=false;
   }).catch(()=>{});}
  g3Scenery(S,P);
  if(typeof g3Extra==='function') g3Extra(S,P);   // the new courses' own scenery (pro3.js), when it is built in
  g3Backdrop(S,P,(bx0+bx1)/2,(by0+by1)/2,Math.hypot(bx1-bx0,by1-by0)/2+(site.banks?1500:4600));
  G.pa.fill(0); G.ps.fill(0); G.pl.fill(0);
}

// ----- skis and riders -----
// What sets one hull apart from the next: how tall and long the cowl is, how many tiers the seat has and how long it runs,
// how much side the hull shows above the water, how deep its V is, and whether it carries mirrors.
const HULL3=[{hood:5.1,tiers:1,seatL:11,fb:0,vee:2.6,mir:0},{hood:5.6,tiers:1,seatL:12,fb:.2,vee:2.9,mir:0},{hood:6,tiers:2,seatL:14,fb:.3,vee:2.9,mir:0},
  {hood:6.3,tiers:3,seatL:17.5,fb:.5,vee:2.7,mir:1},{hood:6.8,tiers:3,seatL:17.5,fb:.9,vee:3.4,mir:1}];
// where the bars sit on a hull: the rider's hands go there
function g3Bar(sh){const K3=HULL3[sh.mark]||HULL3[1]; return [3.1,5.1+K3.fb+K3.hood+1.25];}
// The ski in two parts: paint that shines, and the fittings that do not (with the rider's legs, which stay put).
function g3SkiGeo(s){
  const sh=s.sh, K3=HULL3[sh.mark]||HULL3[1], g=new Bld(), m=new Bld();
  const hull=C3(s.hull), trim=C3(s.trim), deck=hull.clone().multiplyScalar(.88), dark=C3('#12181c'), blk=C3('#07090a'), mat=C3('#3b464d'), seatC=C3('#181e22');
  const bot=lum(s.hull)>.6?C3('#20282d'):C3('#eef1f0'), B=sh.B, L=sh.L, S=sh.S, fb=K3.fb, x0=-2;
  const U=x=>x<=x0?0:(x-x0)/(L-x0), sheer=x=>1.3*Math.pow(U(x),1.6);
  const wid=x=>x<=x0?B*(x<-S*.3?.84+.16*(x+S)/(S*.7):1):B*Math.pow(1-Math.pow(U(x),1.55),1.05);
  const deckY=x=>{const u=U(x), f=clamp(u/.16,0,1), fs=f*f*(3-2*f), gw=3.2+fb+sheer(x)+2.6*(1-Math.pow(u,2.5)); return 3.9+(gw+.45*(1-Math.pow(u,2.5))-3.9)*fs;};
  // one slice of the hull, from the keel round to the keel: chine, rub rail, gunwale, down into the footwell, across the floor and back
  const ring=x=>{
    // toward the bow the gunwale comes down to meet the rub rail and the stem rakes back under it, so the nose ends in a point
    const u=U(x), w=wid(x), sr=sheer(x), nose=1-Math.pow(u,2.5), gw=3.2+fb+sr+(1.5+1.1*clamp((x+S)/5,0,1))*nose, f=clamp(u/.16,0,1), fs=f*f*(3-2*f), fl=deckY(x), u3=u*u*u;
    const h=[[x-1.6*u3,-.4+3.1*Math.pow(u,2.2),w*.88],[x-.5*u3,2.3+fb+sr,w],[x,3.2+fb+sr,w*1.01],[x,gw,w*.93],[x,gw+.15*nose,w*(.79-.2*fs)],[x,fl,w*(.7-.3*fs)]];
    return [[x-3.2*u3,-K3.vee+(K3.vee+2.6)*Math.pow(u,2.6),0]].concat(h,[[x,fl+.5*fs*nose,0]],h.map(q=>[q[0],q[1],-q[2]]).reverse());
  };
  const xs=[-S,-S+2.5,-S*.6,-S*.3,x0].concat([.12,.25,.4,.55,.68,.8,.9,.96,1].map(u=>x0+u*(L-x0))), R=xs.map(ring);
  const aft=[bot,bot,blk,hull,hull,dark,mat,mat,dark,hull,hull,blk,bot,bot], fore=[bot,bot,blk,hull,hull,deck,deck,deck,deck,hull,hull,blk,bot,bot];
  g.loft(R,(i,k)=>{const c=(i<5?aft:fore)[k]; return (k===3||k===10)&&i<3?trim:c;},[1,1,1,1,0,1,1,0,1,1,0,1,1,1],true);
  {const a=R[0];                                                                                       // transom
   g.tri(a[0],a[1],a[2],dark); g.tri(a[0],a[2],a[12],dark); g.tri(a[0],a[12],a[13],dark);
   for(const k of [2,3,4,5]){g.tri(a[7],a[k],a[k+1],deck); g.tri(a[7],a[14-k],a[13-k],deck);}
   g.tri(a[7],a[12],a[2],deck);}
  // cowl: an arch that swells up behind the bars and runs down to the nose, with a stripe along its crown
  const cx0=2.4, cx1=L*.94, CK=8, cw=t=>Math.min(B*(.6-.4*Math.pow(t,1.15)),wid(cx0+(cx1-cx0)*t)*.8+.2);
  const chh=t=>t<.1?K3.hood*(.86+1.4*t):K3.hood*Math.pow(1-(t-.1)/.9,1.15)+.35, cby=x=>Math.min(deckY(x)-.4,5.1+fb+sheer(x)), cowl=[];
  for(let i=0;i<=10;i++){
    const t=i/10, x=cx0+(cx1-cx0)*t, w=cw(t), h=chh(t), by=cby(x), r=[];
    for(let k=0;k<=CK;k++){const an=k/CK*Math.PI, c=Math.cos(an); r.push([x,by+h*Math.pow(Math.sin(an),.7),w*Math.sign(c)*Math.pow(Math.abs(c),.75)]);}
    cowl.push(r);
  }
  g.loft(cowl,(i,k)=>(k===3||k===4)&&i>0&&i<8?trim:i>=9?deck:hull,null,false);
  {const r=cowl[0], c=[cx0,cby(cx0)+K3.hood*.45,0]; for(let k=0;k<CK;k++) m.tri(c,r[k],r[k+1],dark);}
  const topY=cby(cx0)+K3.hood, bar=g3Bar(sh), bx=bar[0], barY=bar[1];
  m.wedge(cx0+.3,cx0+3.2,1.7,1.3,topY-.3,topY+1,topY-.5,topY-.2,dark);                                   // gauge hood
  // the bars are a part of their own, so they can turn
  const hb=new Bld(); hb.tube([0,0,-4.6],[0,0,4.6],.4,.4,dark,6); hb.box(0,.05,0,1.3,1.2,3.2,trim);
  m.tube([cx0+1.6,topY-.6,0],[bx,barY-.2,0],.75,.6,dark,6);
  for(const sd of [-1,1]){
    hb.tube([0,0,sd*3.3],[0,0,sd*4.9],.62,.62,blk,6);
    if(K3.mir){m.tube([cx0+3.5,cby(cx0+3.5)+K3.hood*.6,sd*cw(.25)*.8],[cx0+2.6,topY+.4,sd*(cw(.25)+1.5)],.3,.3,dark,5); m.box(cx0+2.5,topY+.9,sd*(cw(.25)+1.9),.5,1.5,2.3,dark);}
    m.wedge(-S+1.5,-S*.45,.42,.42,-.5,.9,-.4,1,dark,sd*B*.9);                                           // sponsons
  }
  // seat: a painted pedestal with the cushion on it, stepped up toward the back on the longer hulls
  const sx0=-K3.seatL+1, sx1=1.4, pw=B*.4, n=K3.tiers, seat=[];
  g.wedge(sx0+.4,sx1,pw*.9,pw,3.9,7.4,3.9,7.4,hull);
  const seatY=x=>{const f=clamp((sx1-x)/(sx1-sx0),0,.999)*n, j=Math.floor(f), fr=f-j, e=fr<.68?0:(fr-.68)/.32; return 8.5+j*.75+(n===1?1.8:.85)*e*e*(3-2*e);};
  for(let i=0;i<=14;i++){
    const x=sx1+(sx0-sx1)*i/14, top=(i===0||i===14?7.9:seatY(x)), w=pw*(i===0?.75:i===14?.8:1), r=[];
    for(let k=0;k<=6;k++){const an=k/6*Math.PI, c=Math.cos(an); r.push([x,7.3+(top-7.3)*Math.pow(Math.sin(an),.6),w*Math.sign(c)*Math.pow(Math.abs(c),.7)]);}
    seat.push(r);
  }
  m.loft(seat,(i,k)=>k===0||k===5?mat:seatC,null,false);
  {const r=seat[14], c=[sx0,7.5,0]; for(let k=0;k<6;k++) m.tri(c,r[k],r[k+1],seatC);}
  m.box(sx0-.5,8,0,.7,.7,pw*1.7,dark);                                                                  // grab handle
  m.tube([-S-2.2,.3,0],[-S+.4,.3,0],1.15,1.6,dark,8); m.box(-S+.3,-1.7,0,3,.35,4.6,dark);               // pump and ride plate
  // the rider's boots, planted in the footwells
  const fz=B*.5;
  for(const sd of [-1,1]){m.wedge(-1.3,1.9,.8,.7,3.95,5.9,3.95,4.9,blk,sd*fz); m.box(-.6,6,sd*fz,1.7,1.5,1.5,blk);}
  return {body:g.done(),trim:m.done(),bar:hb.done(),fz,plate:[cx0+(cx1-cx0)*.3,cby(cx0+(cx1-cx0)*.3)+chh(.3)*.48,cw(.3)*.97+.14]};
}
// The rider is a jointed figure. Hips ride the seat, boots stay in the footwells and gloves stay on the grips;
// knees and elbows are worked out from those each frame, so the body can stand, lean and steer.
const RIG={hip:[-4,9.9],sh:[4.4,5.1,2.95],neck:[4.95,6.05],hj:[0,-.35,1.45],ua:3.2,fa:3,th:5.3,sn:4.7};
// How a ski heels over in a turn, all drawing only (the physics never sees it).
// BANK is how far the hull rolls, in radians, per unit of lean: the one knob for how laid over a turn looks (.5 to .8).
// BANK_MAX is the most the hull may roll from lean and waves together, in radians (.6 is about 34 degrees).
// BANK_LIFT raises the hull by that share of its beam times the sine of its roll, so the inside rail sits on the water
// instead of sinking through it and showing as loose pieces of hull beside the ski.
// LEAN_IN is the rider's own roll relative to the hull; the banked hull already carries most of the lean, and more than
// this pulls the outside glove off its grip.
// HIP_IN is how far the hips slide to the inside of a turn; more than about 1.6 also pulls the outside glove off its grip.
const BANK=.6, BANK_MAX=.6, BANK_LIFT=.3, LEAN_IN=.2, HIP_IN=1.6;
function g3RiderGeo(s){
  const jersey=C3(s.hull), vest=C3(s.trim), lid=lum(s.trim)<.25?C3('#f2f5f3'):vest, blk=C3('#0b1013'), dk=C3('#1b2227'), pants=C3('#20282e'), skin=C3('#2a3238');
  // torso: ovals strung along the spine, fuller in the chest, under a vest with dark side panels
  const t=new Bld(), sp=[[0,0,2.45,1.7,1.7],[1.05,1.55,2.3,1.55,1.6],[2.2,3,2.75,2.1,1.8],[3.3,4.25,3.05,2.15,1.85],[4.25,5.15,3.2,1.6,1.7],[4.8,5.85,1.5,1.1,1.1]], T=[];
  for(let i=0;i<sp.length;i++){
    const a=sp[Math.max(0,i-1)], c=sp[Math.min(sp.length-1,i+1)], dl=Math.hypot(c[0]-a[0],c[1]-a[1])||1, px=(c[1]-a[1])/dl, py=-(c[0]-a[0])/dl, q=sp[i], r=[];
    for(let k=0;k<12;k++){const an=k/12*TAU, f=Math.sin(an), d=f>0?q[3]:q[4]; r.push([q[0]+px*d*f,q[1]+py*d*f,q[2]*Math.cos(an)]);}
    T.push(r);
  }
  t.loft(T,(i,k)=>i===0?pants:i>=4?jersey:(k===11||k===0||k===5||k===6)?dk:vest,null,true);
  t.ball([RIG.sh[0]-.2,RIG.sh[1]+.1,0],[1.5,1.1,3.3],jersey,10,6);                                   // shoulders
  // head: helmet shell, chin bar, goggles, a peak and a stripe over the crown
  const h=new Bld();
  h.tube([-.15,-.5,0],[.8,.9,0],.85,.8,skin,6);
  h.ball([1.3,2,0],[2.05,1.9,1.8],lid,14,9); h.ball([2.55,1.05,0],[1.25,.92,1.38],lid,10,6); h.ball([2.72,2.1,0],[.62,.72,1.42],blk,9,6);
  h.wedge(1.9,4.6,1.6,1.25,3.25,3.6,3,3.2,jersey); h.box(1.1,3.82,0,2.7,.22,.75,jersey); h.box(.2,2.15,0,.35,.6,3.7,blk);
  // limbs, each built along its own length from the joint it hangs from
  const bone=(len,r0,r1,col,end,ec)=>{const b=new Bld(); b.ball([0,0,0],[r0*1.08,r0*1.08,r0*1.08],col,8,5); b.tube([0,0,0],[0,len,0],r0,r1,col,8); if(end) b.ball([0,len,0],[end,end,end],ec,8,5); return b.done();};
  return {torso:t.done(),head:h.done(),ua:bone(RIG.ua,1.02,.86,jersey),fa:bone(RIG.fa,.84,.68,jersey,.88,blk),th:bone(RIG.th,1.38,1.08,pants),sn:bone(RIG.sn,1.12,.82,dk,.9,blk)};
}
// two bones from a to b, bending toward the pole
function g3IK(a,b,l1,l2,px,py,pz,up,lo){
  let dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2]; const d=Math.hypot(dx,dy,dz)||1e-6, m=Math.min(d,l1+l2-.02); dx/=d; dy/=d; dz/=d;
  const al=(l1*l1-l2*l2+m*m)/(2*m), h=Math.sqrt(Math.max(0,l1*l1-al*al)), k=px*dx+py*dy+pz*dz;
  px-=k*dx; py-=k*dy; pz-=k*dz; const pl2=Math.hypot(px,py,pz)||1;
  const ex=a[0]+dx*al+px/pl2*h, ey=a[1]+dy*al+py/pl2*h, ez=a[2]+dz*al+pz/pl2*h;
  up.position.set(a[0],a[1],a[2]); up.quaternion.setFromUnitVectors(G.Y,G.v.set(ex-a[0],ey-a[1],ez-a[2]).normalize());
  lo.position.set(ex,ey,ez); lo.quaternion.setFromUnitVectors(G.Y,G.v.set(b[0]-ex,b[1]-ey,b[2]-ez).normalize());
}
function g3Pose(s,sq,near){
  if(s.model) return;                          // a model's rider is part of the model
  //<R6 boats: nobody is drawn aboard; only the wheel turns with the helm>
  if(s.boat){s.rig.bar.rotation.y=-s.steer*.42; return;}
  //</R6>
  const R=s.rig, st=s.gy, lean=s.lean;
  // hips come up off the seat in the air and in rough water, and slide to the inside of a turn; the body leans with them
  // a winner stands up tall to celebrate
  const ch=s.cheer>0?Math.min(1,s.cheer*2,(4-s.cheer)*3):0;
  R.torso.position.set(R.hx+.9*st+.6*ch,R.hy+1.6*st+.3*s.rough*sq+1.8*ch,lean*HIP_IN);
  R.torso.rotation.set(lean*LEAN_IN*(1-ch),0,.1*st-.07*sq+.4*ch);
  R.head.rotation.set(-lean*.22,-s.steer*.3-lean*.25,.06-.05*st);
  R.bar.rotation.y=s.skinMesh?0:-s.steer*.42;     // a painted model's bars are part of the hull and do not turn
  // under a rigged rider the built body is hidden, but its joints are still worked out, near or far, to pose the rig
  for(const q of R.limbs) q.visible=near&&!R.k3;
  if(!near&&!R.k3) return;
  R.torso.updateMatrix(); R.bar.updateMatrix();
  const v=G.v, P=(m,x,y,z)=>{v.set(x,y,z).applyMatrix4(m); return [v.x,v.y,v.z];};
  for(let i=0;i<2;i++){
    const sd=i?1:-1, S=P(R.torso.matrix,RIG.sh[0],RIG.sh[1],sd*RIG.sh[2]), H=P(R.bar.matrix,0,.3,sd*R.gz), J=P(R.torso.matrix,RIG.hj[0],RIG.hj[1],sd*RIG.hj[2]);
    if(i&&ch>0){
      // the right fist punches the air
      const u=4.6+Math.sin(clock*11)*.9;
      g3IK(S,[S[0]+(H[0]-S[0])*(1-ch)+.8*ch,S[1]+(H[1]-S[1])*(1-ch)+u*ch,S[2]+(H[2]-S[2])*(1-ch)+.7*ch],RIG.ua,RIG.fa,-.3,0,1,R.ua[i],R.fa[i]);
    }else g3IK(S,H,RIG.ua,RIG.fa,-.25,.4,sd*.9,R.ua[i],R.fa[i]);
    g3IK(J,[R.fx,R.fy,sd*R.fz],RIG.th,RIG.sn,.8,.55,sd*.3,R.th[i],R.sn[i]);
  }
  if(R.k3){g3RigPose(s); if(R.bkM) R.bk.matrix.multiplyMatrices(R.torso.matrix,R.bkM);}
}
//<R6 plate colour: bg is the player's own plate colour (s.plate); without it the plate is white with dark numbers as before>
function g3Dark(hex){const v=parseInt(String(hex).slice(1),16)||0; return ((v>>16&255)*.3+(v>>8&255)*.59+(v&255)*.11)/255<.45;}
//</R6>
function g3Plate(n,bg){
  const c=mk(96,60), x=c.getContext('2d');
  x.fillStyle=bg||'#fdfdf8'; x.beginPath(); x.moveTo(10,2); x.arcTo(94,2,94,58,10); x.arcTo(94,58,2,58,10); x.arcTo(2,58,2,2,10); x.arcTo(2,2,94,2,10); x.closePath(); x.fill();
  // three-digit numbers are squeezed to fit the plate rather than shrunk
  x.fillStyle=bg&&g3Dark(bg)?'#fafaf6':'#0b1013'; x.font="italic 800 50px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; x.textAlign='center'; x.textBaseline='middle';
  const tw=x.measureText(String(n)).width, k=Math.min(1,80/Math.max(1,tw));
  x.save(); x.translate(48,33); x.scale(k,1); x.fillText(String(n),0,0); x.restore();
  const t=new T3.CanvasTexture(c); t.generateMipmaps=false; t.minFilter=T3.LinearFilter; return t;
}
function g3Skis(){
  G.skiG.traverse(o=>{if(o.material&&o.material.map&&o.material.userData.own&&!o.material.userData.cached){o.material.map.dispose();}});
  g3Clear(G.skiG);
  while(G.shG.children.length) G.shG.remove(G.shG.children[0]);
  if(!G.plGeo){G.plGeo=new T3.PlaneGeometry(1,1); G.backM=new T3.Matrix4().makeBasis(new T3.Vector3(0,0,1),new T3.Vector3(.647,.762,0),new T3.Vector3(-.762,.647,0));}
  for(const s of skis){
    s.g3s=new T3.Mesh(G.shGeo,G.shMat); s.g3s.renderOrder=-3; s.g3s.scale.set(s.sh.L+s.sh.S+8,s.sh.B*2+6,1); G.shG.add(s.g3s);
    // a boat (s.boat) gets its own hull from g3BoatGeo2 once that is built in; everything else is a ski as before
    const g=new T3.Group(), geo=s.boat&&typeof g3BoatGeo2==='function'?g3BoatGeo2(s):g3SkiGeo(s), rg=g3RiderGeo(s), bar=g3Bar(s.sh), M=x=>new T3.Mesh(x,G.mat);
    const pm=new T3.MeshBasicMaterial({map:g3Plate(s.num,s.plate/*<R6/>*/)}); pm.userData.own=true;
    // hx, hy: where the hips sit; fx, fy, fz: where the feet go; gz: how far out the grips are. A painted ski model moves them to fit its own shape.
    const R=s.rig={torso:M(rg.torso),head:M(rg.head),bar:M(geo.bar),ua:[M(rg.ua),M(rg.ua)],fa:[M(rg.fa),M(rg.fa)],th:[M(rg.th),M(rg.th)],sn:[M(rg.sn),M(rg.sn)],
      fz:geo.fz,hx:RIG.hip[0],hy:RIG.hip[1],fx:-.6,fy:6.3,gz:4.15};
    R.limbs=R.ua.concat(R.fa,R.th,R.sn);
    R.head.position.set(RIG.neck[0],RIG.neck[1],0); R.torso.add(R.head); R.bar.position.set(bar[0],bar[1],0);
    const body=new T3.Mesh(geo.body,G.matSki), fit=new T3.Mesh(geo.trim,G.mat);
    g.add(body,fit,R.bar,R.torso); for(const q of R.limbs) g.add(q);
    s.hull3=[body,fit,R.bar];                    // the built ski, hidden when a painted ski model takes its place
    for(const sd of [-1,1]){const pl8=new T3.Mesh(G.plGeo,pm); pl8.scale.set(4.6,2.9,1); pl8.position.set(geo.plate[0],geo.plate[1],sd*geo.plate[2]); pl8.rotation.set(sd*-.2,sd<0?Math.PI:0,0); g.add(pl8); s.hull3.push(pl8);}
    {const bk=new T3.Mesh(G.plGeo,pm); bk.scale.set(3.5,2.5,1); bk.setRotationFromMatrix(G.backM); bk.position.set(1.95-2.2*.762,2.65+2.2*.647,0); R.torso.add(bk); R.bk=bk;
     bk.visible=!s.blank;   //<R6/> a ski with blank plates has no number on the rider's back either
    }
    s.parts=g.children.slice(); s.hullBox=new T3.Box3().setFromBufferAttribute(geo.body.attributes.position);
    // a patrol ski carries a light bar ahead of the bars: a red lamp and a blue one, lit turn about (render3)
    s.lights=null;
    if(s.cop){
      const lamp=(c,z)=>{const m=new T3.Mesh(new T3.BoxGeometry(1.3,.9,2.1),new T3.MeshBasicMaterial({color:c})); m.material.userData.own=true; m.position.set(bar[0]+2.4,bar[1]+1.3,z); g.add(m); return m;};
      s.lights=[lamp(0xff2a2a,-1.1),lamp(0x2a6bff,1.1)];
      //<R6 boat lamps: a boat's are bigger and sit along the top of its console's windscreen (g3BoatGeo2 in run.js: the
      // console's top is at bar[1]+.85 and the screen stands 2.6 over it, 4.4 to 6.1 ahead of the wheel)>
      if(s.boat) s.lights.forEach((m,i)=>{m.scale.set(1.25,1.25,1.5); m.position.set(bar[0]+5.2,bar[1]+.85+2.6+.55,(i?1:-1)*1.75);});
      //</R6>
    }
    G.skiG.add(g); s.g3=g; s.gp=0; s.gr=0; s.gy=0; s.gl=s.lands; s.ge=0; s.skin=null; s.skinMesh=null; s.model=false;
  }
  G.ch=pl.h; G.sw=0; G.cy=0; G.td=0;
  g3UseModels(); g3UseBases(); g3UseRiders();
}

function g3Emit(x,y,z,vx,vy,vz,s0,s1,life,a){
  const i=G.pi=(G.pi+1)%G.PMAX, p=G.pp, v=G.pv;
  p[i*3]=x; p[i*3+1]=y; p[i*3+2]=z; v[i*3]=vx; v[i*3+1]=vy; v[i*3+2]=vz;
  G.pz[i*2]=s0; G.pz[i*2+1]=s1; G.pl[i]=1; G.pm[i]=life; G.pk[i]=a;
}
function g3Spray(dt){
  const rnd=Math.random;
  for(const s of skis){
    if(G.cer) break;
    const dx=s.x-G.cx, dz=s.y-G.cz; if(dx*dx+dz*dz>1300*1300) continue;
    const c=Math.cos(s.h), sn=Math.sin(s.h), q=Math.min(1,s.v/VMAX), y=s.g3.position.y, B=s.sh.B, S=s.sh.S;
    if(s.lands!==s.gl){
      // coming down: a sheet of water thrown out from both sides
      s.gl=s.lands; const k=clamp(s.land/40,.4,1.4);
      for(let i=0;i<44;i++){const sd=i&1?1:-1, o=40+rnd()*80, f=(rnd()-.3)*16;
        g3Emit(s.x+c*f-sn*sd*B,y+1,s.y+sn*f+c*sd*B,s.vx*.7-sn*sd*o*k,(22+rnd()*56)*k,s.vy*.7+c*sd*o*k,2.6,9,.4+rnd()*.4,.55);}
    }
    if(s.air>0||s.v<45) continue;
    s.ge+=dt;
    if(s.me){
      // your own wash: low, out to the sides, so it never hides the water ahead
      for(;s.ge>.014;s.ge-=.014){const sd=rnd()<.5?1:-1, o=26+rnd()*30, f=(rnd()-.5)*10;
        g3Emit(s.x-c*(4+f)-sn*sd*B,y+.5,s.y-sn*(4+f)+c*sd*B,s.vx*.8-sn*sd*o,8+rnd()*18*q,s.vy*.8+c*sd*o,2.2,6.5,.28+rnd()*.2,.3*q);}
    }else{
      // a rival's rooster tail, kept low and thin so the skis behind it in the pack stay readable
      for(;s.ge>.016;s.ge-=.016){const o=(rnd()-.5)*26;
        g3Emit(s.x-c*S,y+2,s.y-sn*S,s.vx*.5-sn*o,(26+rnd()*30)*q,s.vy*.5+c*o,4.5,14,.6+rnd()*.4,.55*q);}
    }
    const hard=Math.abs(s.lean)>.5||Math.abs(s.slip)>34;
    if(hard) for(let i=0;i<4;i++){
      // the sheet of water a hard turn throws to the outside
      const sd=s.lean>0?-1:1, o=45+rnd()*60, f=(rnd()-.6)*20;
      g3Emit(s.x+c*f-sn*sd*B,y+1,s.y+sn*f+c*sd*B,s.vx*.6-sn*sd*o,22+rnd()*40,s.vy*.6+c*sd*o,2.4,8,.35+rnd()*.3,.5);
    }
  }
  const p=G.pp, v=G.pv, n=G.PMAX;
  for(let i=0;i<n;i++){
    if(G.pl[i]<=0) continue;
    const l=G.pl[i]-=dt/G.pm[i];
    if(l<=0){G.pa[i]=0; G.ps[i]=0; continue;}
    v[i*3+1]-=150*dt; p[i*3]+=v[i*3]*dt; p[i*3+1]+=v[i*3+1]*dt; p[i*3+2]+=v[i*3+2]*dt;
    if(p[i*3+1]<0){p[i*3+1]=0; v[i*3+1]=0; v[i*3]*=.9; v[i*3+2]*=.9;}
    G.ps[i]=G.pz[i*2]+(G.pz[i*2+1]-G.pz[i*2])*(1-l); G.pa[i]=G.pk[i]*Math.min(1,l*1.6);
  }
  const g=G.spray.geometry; g.attributes.position.needsUpdate=true; g.attributes.aS.needsUpdate=true; g.attributes.aA.needsUpdate=true;
}
// The drawn wake behind each ski: its foam spreads WAKE_SPREAD units to each side beyond the first 4 over the trail's life,
// and its alpha falls as (1-age)^WAKE_FADE. At 20 and 1.9 ten wakes don't lay a white sheet over the water, and the foam
// still covers most of the band where core.js makes a wake felt (22 units each side for WAKE_T). 14 and 2.2 give less foam.
const WAKE_SPREAD=20, WAKE_FADE=1.9;
function g3Wakes(){
  const L=TRAIL_LIFE, t=wd.t, P=G.wp, A=G.wa; let n=0;
  for(const s of skis){
    const dx=s.x-G.cx, dz=s.y-G.cz; if(dx*dx+dz*dz>1800*1800) continue;
    wakeGeom(s,t);
    const X=s.wx, Y=s.wy, T=s.wa, NX=s.wnx, NY=s.wny;
    for(let i=0;i<s.wm-1&&n<G.WMAX-12;i++){
      const u0=clamp(T[i]/L,0,1), u1=clamp(T[i+1]/L,0,1), w0=4+WAKE_SPREAD*Math.pow(u0,.6), w1=4+WAKE_SPREAD*Math.pow(u1,.6), a0=Math.pow(1-u0,WAKE_FADE), a1=Math.pow(1-u1,WAKE_FADE);
      const q=[[X[i]+NX[i]*w0,Y[i]+NY[i]*w0,a0,1],[X[i]-NX[i]*w0,Y[i]-NY[i]*w0,a0,-1],[X[i+1]+NX[i+1]*w1,Y[i+1]+NY[i+1]*w1,a1,1],[X[i+1]-NX[i+1]*w1,Y[i+1]-NY[i+1]*w1,a1,-1],[X[i],Y[i],a0,0],[X[i+1],Y[i+1],a1,0]];
      for(const k of [0,4,2,2,4,5,4,1,5,5,1,3]){P[n*3]=q[k][0]; P[n*3+1]=0; P[n*3+2]=q[k][1]; A[n*2]=q[k][2]; A[n*2+1]=q[k][3]; n++;}
    }
  }
  const g=G.wake.geometry; g.setDrawRange(0,n); g.attributes.position.needsUpdate=true; g.attributes.aA.needsUpdate=true;
}

// The guide's sideways offset at every path point (guideLine in core.js), worked out once per course and direction: PATH
// is a new array on every load. The 3D chevrons and the flat view's chevrons both read it.
function guideOffs(){
  if(G.goffP!==PATH){G.goffP=PATH; G.goff=guideLine(PATH,TURNS,N);}
  return G.goff;
}
// The point on the guide at path point j, and the direction of the bent line there: the chord between its neighbours on
// the guide, so a chevron in a bend points where the line goes rather than along the lane centre.
function guidePt(go,j){
  const p=PATH[j], q0=PATH[(j-1+N)%N], q1=PATH[(j+1)%N], o0=go[(j-1+N)%N], o1=go[(j+1)%N], o=go[j];
  const ex=q1.x-q1.ty*o1-q0.x+q0.ty*o0, ey=q1.y+q1.tx*o1-q0.y-q0.tx*o0, el=Math.hypot(ex,ey)||1;
  return {x:p.x-p.ty*o, y:p.y+p.tx*o, tx:ex/el, ty:ey/el};
}
// The way-ahead chevrons (rider aids) run along the racing line, bent to the inside of each turn buoy, so a rider who
// follows them takes the buoys clean.
function g3Guide(){
  const P=G.gp, C=G.gc, g=G.guide.geometry; let n=0;
  G.guide.visible=mode==='race'&&opt.aids==='on'&&pl.out<=0&&gmode!=='drag';
  if(!G.guide.visible) return;
  const go=guideOffs();
  for(let k=0;k<G.GN;k++){
    const j=(pl.idx+5+k*3)%N, p0=PATH[j], pulse=.78+.22*Math.sin(clock*6.5-k*.65);
    const a=.72*pulse*Math.min(1,k/1.8)*Math.min(1,(G.GN-k)/4.5), col=p0.c>0?[1,.82,.18]:p0.c<0?[1,.28,.22]:[.58,.96,1], w=Math.min(34,p0.w*.22);
    const p=guidePt(go,j), T=[p.x+p.tx*18,p.y+p.ty*18], T2=[p.x+p.tx*4,p.y+p.ty*4];
    for(const sd of [-1,1]){
      const L=[p.x-p.ty*sd*w-p.tx*13,p.y+p.tx*sd*w-p.ty*13], L1=[L[0]+p.tx*13,L[1]+p.ty*13];
      for(const q of [T,L1,L,T,L,T2]){P[n*3]=q[0]; P[n*3+1]=0; P[n*3+2]=q[1]; C[n*4]=col[0]; C[n*4+1]=col[1]; C[n*4+2]=col[2]; C[n*4+3]=a; n++;}
    }
  }
  g.setDrawRange(0,n); g.attributes.position.needsUpdate=true; g.attributes.aC.needsUpdate=true;
}
// where a point in the world lands on the screen, or null if it is behind the camera
function g3Proj(x,y,z){
  const v=G.v.set(x,y,z).applyMatrix4(G.cam.matrixWorldInverse); if(v.z>-8) return null;
  v.applyMatrix4(G.cam.projectionMatrix); return [(v.x*.5+.5)*W,(-v.y*.5+.5)*H];
}
// a rival's name over their ski; put holds the boxes already drawn this frame, and a name that would touch one is left out
function g3Tag(s,put){
  const d=Math.hypot(s.x-pl.x,s.y-pl.y); if(d>1000||d<40) return;
  const p=g3Proj(s.x,s.g3.position.y+27,s.y); if(!p||p[0]<24||p[0]>W-24||p[1]<hudBottom+16||p[1]>H*.8) return;
  const tx=s.name.toUpperCase(), big=s===tagA;
  ctx.font="600 "+(big?13:11)+"px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='center'; ctx.textBaseline='middle';
  const w=ctx.measureText(tx).width+12, y=p[1]-10, x0=p[0]-w/2;
  for(const r of put) if(x0<r[0]+r[2]+2&&r[0]<x0+w+2&&y-11<r[1]+9&&r[1]-11<y+9) return;
  put.push([x0,y,w]);
  ctx.globalAlpha=clamp(1.5-d/700,.35,1);
  ctx.fillStyle='rgba(6,32,42,.72)'; ctx.fillRect(x0,y-9,w,18);
  ctx.fillStyle=s.hull; ctx.fillRect(x0,y+7,w,2);
  ctx.fillStyle=COL.foam; ctx.fillText(tx,p[0],y+.5);
  ctx.globalAlpha=1;
}
// the next turn, called early: chevrons in the buoy's colour, pointing the way round
function g3Cue(){
  if(!TURNS.length) return;
  const g=TURNS[pl.tn%TURNS.length], d=((g.idx-pl.idx+N)%N)*DS, far=Math.max(520,pl.v*3.4);
  if(d>far||d<40) return;
  const sg=g.right?1:-1, x=W/2, y=hudBottom+64, k=1-d/far, n=g.k>1/170?3:g.k>1/260?2:1;
  ctx.lineCap='round'; ctx.lineJoin='round';
  for(let pass=0;pass<2;pass++){
    ctx.lineWidth=pass?5:9; ctx.strokeStyle=pass?(g.right?COL.yellow:COL.red):'rgba(6,32,42,.55)'; ctx.globalAlpha=clamp(.35+k*1.2,0,1);
    ctx.beginPath();
    for(let i=0;i<n;i++){const cx=x+sg*(i-(n-1)/2)*20; ctx.moveTo(cx-sg*7,y-13); ctx.lineTo(cx+sg*7,y); ctx.lineTo(cx-sg*7,y+13);}
    ctx.stroke();
  }
  ctx.globalAlpha=1;
}

function render3(){
  const u=G.u, cam=G.cam, dt=clamp(clock-G.lastT,0,.1), idle=mode==='idle', racing=mode==='race'||mode==='count', q=Math.min(1,pl.v/VMAX);
  G.lastT=clock; u.uT.value=clock;
  // camera: low behind the ski, turning with it a beat late, steady while the ski rides the water under it
  G.sw+=((mode==='done'?2.5:0)-G.sw)*Math.min(1,dt*.8);
  let px,py,pz,tx,ty,tz;
  if(G.cer){
    // the ceremony: a slow drift from side to side in front of the podium
    const c=G.cer, a=c.a0+Math.sin(clock*.28)*.3, d=W<H?86:112; px=c.x+Math.cos(a)*d; pz=c.z+Math.sin(a)*d; py=W<H?17:22; tx=c.x; tz=c.z; ty=W<H?9:17; G.ch=pl.h;
  //<R6 preview: the turntable's own camera>
  }else if(G.tt&&idle){
    const o=g3PreviewCam(); px=o[0]; py=o[1]; pz=o[2]; tx=pl.x; ty=o[3]; tz=pl.y; G.ch=pl.h;
  //</R6>
  }else if(idle){
    const a=clock*.2+1; px=pl.x+Math.cos(a)*170; pz=pl.y+Math.sin(a)*170; py=64; tx=pl.x; ty=9; tz=pl.y; G.ch=pl.h;
  }else{
    const helmet=typeof opt!=='undefined'&&opt.cam==='helmet'&&racing&&gmode!=='drag';
    const into=mode==='race'&&pl.out<=0?clamp(angDiff(PATH[(pl.idx+12)%N].h,pl.h),-.6,.6)*.5:0;
    // while a winner spins a donut the camera holds its heading, or the picture would spin with the ski
    G.ch+=angDiff(pl.h+into,G.ch)*(cele&&cele.donut&&cele.t<4?0:Math.min(1,dt*(helmet?14:mode==='count'?8:4.5)));
    if(helmet){
      const ch=Math.cos(pl.h), sh=Math.sin(pl.h);
      const hop=pl.air>0?Math.max(0,pl.z-pl.hw):0, up=2.2*hop/(1+hop/30);
      px=pl.x+ch*3; pz=pl.y+sh*3; py=19+up;
      tx=pl.x+Math.cos(pl.h+into*.35)*190; tz=pl.y+Math.sin(pl.h+into*.35)*190; ty=13+up*.45;
      G.td=0;
    }else{
      let fw=0, fx=0, fz=0;
      if(mode==='race'&&pl.out<=0&&TURNS.length&&gmode!=='drag'&&G.sw<.01){
        const L=TURNS.length, A=TURNS[pl.tn%L], B=TURNS[(pl.tn-1+L)%L];
        const da=Math.hypot(A.x-pl.x,A.y-pl.y), db=Math.hypot(B.x-pl.x,B.y-pl.y), bb=angDiff(Math.atan2(B.y-pl.y,B.x-pl.x),pl.h);
        const wa=pl.tl<wd.laps?clamp((280-da)/180,0,1):0, wb=pl.tn>0?clamp((150-db)/80,0,1)*clamp((1.9-Math.abs(bb))/.6,0,1):0;
        if(wa>=wb){fw=wa; fx=A.x; fz=A.y;}else{fw=wb; fx=B.x; fz=B.y;}
        fw=fw*fw*(3-2*fw);
      }
      // On the line the camera eases in. Where the band's moment is the player's to catch, it has settled by the 1 card, so its
      // movement never hints at when the band will drop.
      const k=mode==='count'?1+.35*(1-Math.min(1,countT/(reactStart()?1.8:3))):1, a=G.ch+G.sw, back=(80+10*q)*k, ah=150*Math.max(0,1-G.sw/1.3);
      // on the drag strip the camera sits behind the middle of the two lanes, so both skis are in the picture
      const dr=gmode==='drag', sh=dr?-pl.off*.85:0, cx=pl.x-Math.sin(pl.h)*sh, cz=pl.y+Math.cos(pl.h)*sh, bk=dr?back*1.25:back;
      px=cx-Math.cos(a)*bk; pz=cz-Math.sin(a)*bk; py=(dr?48:41)*k;
      // The aim point lies along the orbit, so the ski stays in the middle of the picture while the camera swings round at the
      // flag (while racing the orbit is the heading). Near a turn the aim turns about the camera toward the buoy, by half its
      // bearing and at most CAM_AIM, so the buoy stays in frame through turn-in and the apex. The camera itself does not move.
      const AIM=(W<H?CAM_AIM:CAM_AIM/2)*(calm?.5:1), ta=fw>0?clamp(angDiff(Math.atan2(fz-pz,fx-px),a)*.5,-AIM,AIM)*fw:0;
      G.td+=(ta-G.td)*Math.min(1,dt*3);
      const ux=cx+Math.cos(a)*ah-px, uz=cz+Math.sin(a)*ah-pz, cs=Math.cos(G.td), sn=Math.sin(G.td);
      tx=px+ux*cs-uz*sn; tz=pz+ux*sn+uz*cs; ty=13;
    }
  }
  G.cx=px; G.cz=pz;
  {const l=Math.hypot(tx-px,tz-pz)||1; G.fx=(tx-px)/l; G.fz=(tz-pz)/l;}
  const isHelm=typeof opt!=='undefined'&&opt.cam==='helmet'&&racing&&gmode!=='drag';
  G.cy+=(g3H(pl.x,pl.y)*(isHelm?.82:.45)-G.cy)*Math.min(1,dt*(isHelm?8:2.5));
  const jy=shake?Math.sin(clock*53)*shake*.5:0;
  cam.position.set(px,py+G.cy+jy,pz); cam.up.set(0,1,0); cam.lookAt(tx,ty+G.cy*(isHelm?.65:.5),tz);
  if(!calm&&!idle&&!G.cer) cam.rotateZ(-pl.lean*(isHelm?.16:.045)+(shake?Math.sin(clock*47)*shake*.004:0));
  const surgeFov=racing&&pl.surge>0?3.8*Math.min(1,pl.surge/.7):0;
  let fov=G.cer?(W<H?66:48):(W<H?(isHelm?88:80):(isHelm?66:54))+(idle?0:6*q+surgeFov);
  if(G.tt&&idle) fov=34;   //<R6/> the turntable is seen through a longer lens
  if(Math.abs(fov-cam.fov)>.05){cam.fov=fov; cam.updateProjectionMatrix();}
  cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  G.sky.position.copy(cam.position); G.water.position.set(px,0,pz);
  u.uPx.value=G.r.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));

  // skis ride the surface they are drawn on
  for(const s of skis){
    if(s.lights){const f=Math.floor(clock*7)%2; s.lights[0].material.color.setHex(f?0xff2a2a:0x5a1010); s.lights[1].material.color.setHex(f?0x10255a:0x2a6bff);}
    const c=Math.cos(s.h), sn=Math.sin(s.h), sq=Math.min(1,s.v/VMAX);
    const hf=g3H(s.x+c*13,s.y+sn*13), hb=g3H(s.x-c*13,s.y-sn*13), hr=g3H(s.x-sn*8,s.y+c*8), hl=g3H(s.x+sn*8,s.y-c*8);
    const hop=s.air>0?Math.max(0,s.z-s.hw):0, up=2.2*hop/(1+hop/30);
    let pt=Math.atan2(hf-hb,26)*.9+.03+.05*sq*s.thr;
    if(s.air>0) pt+=.07+clamp(s.vz*.005,-.1,.16);
    // the hull heels over into the turn and with the swell across it, and rises as it banks so its inside rail stays on the water
    const rl=clamp(s.lean*BANK-Math.atan2(hr-hl,16)*.8,-BANK_MAX,BANK_MAX);
    s.gp+=(pt-s.gp)*Math.min(1,dt*10); s.gr+=(rl-s.gr)*Math.min(1,dt*10);
    s.g3.position.set(s.x,(hf+hb+hr+hl)/4+up-.5+s.rough*sq*Math.sin(clock*29+s.seed)*.5+Math.abs(Math.sin(s.gr))*s.sh.B*BANK_LIFT,s.y);
    if(s.me){s.g3.visible=!isHelm; s.g3s.visible=true;}
    if(!s.me){
      // a rival that comes between the camera and your ski would fill the screen: it is left out, and a marker at the foot of the screen stands in for it
      const dx=s.x-px, dz=s.y-pz, fw=dx*G.fx+dz*G.fz;
      s.g3.visible=s.g3s.visible=idle||fw>(isHelm?16:62)||fw<-30; s.gs=s.g3.visible?null:(-dx*G.fz+dz*G.fx);
    }
    s.g3.rotation.set(s.gr,-s.h-(s.spinV||0),s.gp,'YZX');
    s.g3s.position.set(s.x+c*2,(hf+hb+hr+hl)/4+.2,s.y+sn*2); s.g3s.rotation.set(-Math.PI/2,0,-s.h);
    // the rider leans into the turn, sits up off the seat in the air and tucks down at speed
    s.gy+=((s.air>0||s.soft>0?1:Math.min(.6,s.rough*sq*1.2))-s.gy)*Math.min(1,dt*(s.air>0?12:5));
    g3Pose(s,sq,idle||(s.x-px)*(s.x-px)+(s.y-pz)*(s.y-pz)<520*520);
  }
  //<R6 preview: only the player's ski is on the turntable>
  if(G.tt){for(const s of skis) if(!s.me&&s.g3){s.g3.visible=false; s.g3s.visible=false;}}
  //</R6>
  // floats and buoys bob on it
  {const m=G.tmp, fl=G.fl, e=m.elements;
   for(let i=0;i<fl.length;i++){const f=fl[i]; m.makeScale(f.s,f.s,f.s); e[12]=f.x; e[13]=g3H(f.x,f.z)+f.s*.25; e[14]=f.z; G.flM.setMatrixAt(i,m);}
   G.flM.instanceMatrix.needsUpdate=true;}
  for(const o of G.bob){o.m.position.set(o.x,g3H(o.x,o.z)*.6-1,o.z); o.m.rotation.x=Math.sin(clock*.9+o.x)*.03;}
  if(G.band){
    if(wd.go) G.bandT+=dt; else G.bandT=0;
    G.band.visible=G.bandT<.5; G.band.position.y=5-G.bandT*G.bandT*220; G.band.rotation.z=G.bandT*1.5;
  }
  if(G.tt&&G.band) G.band.visible=false;   //<R6/> no start band across the turntable
  TURNS.forEach((g,i)=>{const m=G.tb[i]; m.position.y=g3H(g.x,g.y)-1.5; m.rotation.z=g.wob*.45*Math.sin(clock*13); m.rotation.x=g.wob*.3*Math.cos(clock*11);});
  if(G.cer) g3CerFrame(dt);
  if(dt>0){g3Spray(dt); g3Wakes(); g3FwFrame(dt);}
  g3ArcFrame(dt);
  g3Guide();
  G.r.render(G.scene,cam);

  // what is drawn flat over the top
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H);
  if(mode==='race'&&pl.out>0){ctx.fillStyle='rgba(228,57,44,'+(.1+.06*Math.sin(clock*9)).toFixed(3)+')'; ctx.fillRect(0,0,W,H);}
  if(mode==='race'&&pl.wakeR>.05&&pl.v>80){
    // sitting in someone's wake: their spray in your face
    const a=Math.min(.15,pl.wakeR*.35)*(.7+.3*Math.sin(clock*17)), g=ctx.createLinearGradient(0,H*.3,0,H*.75);
    g.addColorStop(0,'rgba(240,250,252,0)'); g.addColorStop(.5,'rgba(240,250,252,'+a.toFixed(3)+')'); g.addColorStop(1,'rgba(240,250,252,0)');
    ctx.fillStyle=g; ctx.fillRect(0,H*.3,W,H*.45);
  }
  if(racing){
    // name up to four rivals in view, not the whole field: the rider directly ahead first, then the nearest. A name that
    // would cover one already drawn is left out rather than painted over it.
    //<R6 marked rivals: their tags are drawn by hudOverlay (proTags in draw.js); the other names keep off them>
    const mb=proBoxes();
    const near=ais.filter(s=>s.g3.visible&&!mb.some(r=>r[3]===s)).sort((a,b)=>Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y)), ia=tagA?near.indexOf(tagA):-1;
    if(ia>0){near.splice(ia,1); near.unshift(tagA);}
    const put=mb.map(r=>[r[0],r[1],r[2]]); for(const s of near.slice(0,4)) g3Tag(s,put);
    //</R6>
    // Rivals hidden right behind you get a marker at the foot of the screen, on the side they are on. The row sits above the
    // phone's home bar (safeB), between the steering pads, and in Items either side of the item button. The markers are
    // spread MARK_GAP apart so none sits on another; where a stretch is too short for them all, they overlap rather than leave it.
    const M=[];
    if(mode==='race') for(const s of ais) if(!s.g3.visible&&s.gs!=null) M.push({s,x:W/2+s.gs*3.2});
    if(M.length){
      M.sort((a,b)=>a.x-b.x);
      const lo=opt.ctrl==='hold'?104:26, hi=W-lo, y=H-safeB-16;
      const segs=gmode==='items'?[[lo,W/2-58,M.filter(m=>m.x<W/2)],[W/2+58,hi,M.filter(m=>m.x>=W/2)]]:[[lo,hi,M]];
      for(const [a,b,R] of segs){
        for(let i=0;i<R.length;i++) R[i].x=Math.max(clamp(R[i].x,a,b),i?R[i-1].x+MARK_GAP:a);
        for(let i=R.length-1;i>=0;i--) R[i].x=Math.max(a,Math.min(R[i].x,i<R.length-1?R[i+1].x-MARK_GAP:b));
      }
      for(const m of M){
        const s=m.s, x=m.x, sd=s.gs<0?-1:1;
        ctx.fillStyle='rgba(6,32,42,.7)'; ctx.beginPath(); ctx.moveTo(x-15,y+6); ctx.lineTo(x+15,y+6); ctx.lineTo(x+sd*3,y-13); ctx.closePath(); ctx.fill();
        ctx.fillStyle=s.hull; ctx.beginPath(); ctx.moveTo(x-10,y+3); ctx.lineTo(x+10,y+3); ctx.lineTo(x+sd*2,y-8); ctx.closePath(); ctx.fill();
      }
    }
    if(mode==='race') g3Cue();
  }
  if(G.cer) g3CerLabels(); else hudOverlay(idle,racing);
}

// ----- arcade objects: crates, mines, ramps, item boxes, coins, torpedoes, checkpoints -----
function g3ArcGeo(){
  if(G.ag) return G.ag;
  const A=G.ag={}, wood=C3('#b07a3c'), dark=C3('#6b4520'), band=C3('#d9a25a');
  {const b=new Bld(); b.box(0,0,0,14,14,14,wood); for(const y of [-6.2,6.2]) b.box(0,y,0,14.6,1.6,14.6,dark); for(const z of [-6.2,6.2]) b.box(0,0,z,14.6,14.6,1.6,band); A.crate=b.done();}
  {const b=new Bld(), m=C3('#2a3136'), sp=C3('#4a545b');
   b.ball([0,0,0],[7,7,7],m,12,8);
   for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,0,1],[0,0,-1],[.7,.7,0],[-.7,.7,0],[0,.7,.7],[0,.7,-.7]]) b.tube([d[0]*6,d[1]*6,d[2]*6],[d[0]*10.5,d[1]*10.5,d[2]*10.5],1.2,.3,sp,5);
   b.ball([0,7.2,0],[1.6,1.6,1.6],C3('#ff3b30'),6,4); A.mine=b.done();}
  {const b=new Bld(), y=C3('#ffc62a'), k=C3('#16222a'), L=48, Wd=36, Hh=13;
   // a floating ramp: a wedge rising toward the far end, striped on its lip
   b.quad([-L/2,0,-Wd],[-L/2,0,Wd],[L/2,Hh,Wd],[L/2,Hh,-Wd],C3('#d8dde0'));
   b.quad([L/2,0,-Wd],[L/2,0,Wd],[L/2,Hh,Wd],[L/2,Hh,-Wd],k);
   for(const sd of [-1,1]) b.tri([-L/2,0,sd*Wd],[L/2,0,sd*Wd],[L/2,Hh,sd*Wd],k);
   for(let i=0;i<6;i++) b.box(L/2-1.5,Hh+.4,-Wd+Wd/3*(i+.5),3,1,Wd/3-1,i%2?k:y);
   for(let i=0;i<4;i++) b.box(-L/2+L*(i+.5)/4,Hh*(i+.5)/4+.6,0,2,1,Wd*2-2,i%2?k:y);
   A.ramp=b.done();}
  A.boxM=new T3.MeshLambertMaterial({color:0xb48cff,emissive:0x5a2ac0,transparent:true,opacity:.88});
  {const b=new Bld(), w=C3('#ffffff'); b.box(0,0,0,13,13,13,w); A.box=b.done();
   const c=new Bld(), k=C3('#ffffff'); c.box(0,0,0,4,4,13.6,k); c.box(0,0,0,13.6,4,4,k); c.box(0,0,0,4,13.6,4,k); A.boxCore=c.done();}
  A.coinM=new T3.MeshLambertMaterial({color:0xffc62a,emissive:0x8a5a00});
  A.coin=new T3.CylinderGeometry(5,5,1.4,14); A.coin.rotateX(Math.PI/2);
  {const b=new Bld(), g=C3('#c9ced0'), r=C3('#e4392c'); b.tube([-12,0,0],[8,0,0],2.6,2.6,g,8); b.tube([8,0,0],[14,0,0],2.6,.4,r,8); for(const a of [0,1,2,3]){const c=Math.cos(a*Math.PI/2), s=Math.sin(a*Math.PI/2); b.box(-11,c*3.2,s*3.2,4,s?.5:2.4,c?.5:2.4,r);} A.torp=b.done();}
  {const b=new Bld(), w=C3('#f4f6f3'), bl=C3('#1f6fd1'); b.box(0,18,0,2.4,36,2.4,w); b.box(0,32,5,.6,8,10,bl); A.cp=b.done();}
  A.shield=new T3.SphereGeometry(19,16,10); A.shieldM=new T3.MeshLambertMaterial({color:0x2de0b0,emissive:0x0f6a55,transparent:true,opacity:.18,depthWrite:false});
  A.flame=new T3.ConeGeometry(3.2,16,8); A.flame.rotateZ(Math.PI/2); A.flameM=new T3.MeshBasicMaterial({color:0xffa53c,transparent:true,opacity:.85});
  return A;
}
function g3Obj(o){
  const A=g3ArcGeo(); let m;
  if(o.t==='box'){m=new T3.Group(); m.add(new T3.Mesh(A.box,A.boxM),new T3.Mesh(A.boxCore,G.mat));}
  else if(o.t==='coin') m=new T3.Mesh(A.coin,A.coinM);
  else m=new T3.Mesh(A[o.t],G.mat);
  if(o.t==='ramp'||o.t==='cp'){const p=PATH[o.j]; m.rotation.y=-p.h;}
  o.m=m; G.objG.add(m); return m;
}
function g3Drop(o){if(o.m){G.objG.remove(o.m); o.m=null;}}
function g3Arcade(){
  if(!G.objG){G.objG=new T3.Group(); G.scene.add(G.objG);}
  while(G.objG.children.length) G.objG.remove(G.objG.children[0]);
  for(const o of objs) g3Obj(o);
  // a shield bubble and a turbo flame for every ski, shown when in use
  const A=g3ArcGeo();
  for(const s of skis){
    if(!s.g3) continue;
    if(s.g3sh) s.g3.remove(s.g3sh); if(s.g3fl) s.g3.remove(s.g3fl);
    s.g3sh=new T3.Mesh(A.shield,A.shieldM); s.g3sh.position.set(0,8,0); s.g3sh.visible=false; s.g3.add(s.g3sh);
    s.g3fl=new T3.Mesh(A.flame,A.flameM); s.g3fl.position.set(-s.sh.S-10,1,0); s.g3fl.visible=false; s.g3.add(s.g3fl);
  }
}
function g3Spark(o){for(let i=0;i<10;i++) g3Emit(o.x,(o.m?o.m.position.y:4)+4,o.y,(Math.random()-.5)*90,40+Math.random()*60,(Math.random()-.5)*90,3,7,.4+Math.random()*.3,.7);}
function g3Boom(o){for(let i=0;i<28;i++){const a=Math.random()*TAU, sp=30+Math.random()*70; g3Emit(o.x,3,o.y,Math.cos(a)*sp,50+Math.random()*90,Math.sin(a)*sp,5,18,.6+Math.random()*.5,.8);} shake=Math.max(shake,2);}
function g3ArcFrame(dt){
  if(!G.objG) return;
  const on=isArc();
  G.objG.visible=on;
  if(!on) return;
  for(const o of objs){
    const m=o.m; if(!m) continue;
    const dx=o.x-G.cx, dz=o.y-G.cz, near=dx*dx+dz*dz<2600*2600;
    if(o.brk!=null){
      // a smashed crate flies up, spins and shrinks away
      o.brk+=dt; const k=o.brk/.45;
      if(k>=1){m.visible=false; continue;}
      m.visible=true; m.position.y+=60*dt; m.rotation.x+=9*dt; m.rotation.z+=7*dt; m.scale.setScalar(1-k);
      continue;
    }
    m.visible=near&&(o.alive||o.t==='ramp'||o.t==='cp');
    if(!m.visible) continue;
    const w=g3H(o.x,o.y);
    if(o.t==='crate'){const hh=o.air?2.2*o.h/(1+o.h/30):0; m.position.set(o.x,w+7+hh,o.y); m.rotation.y=o.rot+(o.air?clock*1.5:0);}
    else if(o.t==='mine'){m.position.set(o.x,w+1+Math.sin(clock*2+o.rot)*.8,o.y);}
    else if(o.t==='ramp'||o.t==='cp'){m.position.set(o.x,w*.8-(o.t==='ramp'?.5:0),o.y);}
    else if(o.t==='box'){m.position.set(o.x,w+9+Math.sin(clock*3+o.rot)*1.5,o.y); m.rotation.set(.4,clock*1.6+o.rot,.3);}
    else if(o.t==='coin'){m.position.set(o.x,w+8,o.y); m.rotation.y=clock*3+o.rot;}
    else if(o.t==='torp'){m.position.set(o.x,w+2,o.y); m.rotation.set(0,-o.h,0); if(Math.random()<.5) g3Emit(o.x-Math.cos(o.h)*14,w+1,o.y-Math.sin(o.h)*14,0,20,0,3,8,.4,.5);}
  }
  for(const s of skis){
    if(!s.g3sh) continue;
    s.g3sh.visible=s.shield>0; s.g3fl.visible=s.boost>0;
    if(s.boost>0) s.g3fl.scale.set(1+.3*Math.sin(clock*40),1,1);
  }
}

// ----- fireworks, confetti and the podium -----
function g3FwInit(){
  if(G.fw) return;
  FWC=['#ff4d3d','#ffd23a','#3ad0ff','#5dff9a','#ff5fc0','#ffffff','#b48cff','#ff9a3a'].map(h=>new T3.Color(h));
  const n=G.FMAX=1800, g=new T3.BufferGeometry();
  G.fp=new Float32Array(n*3); G.fc=new Float32Array(n*4); G.fs=new Float32Array(n); G.fq=new Float32Array(n);
  G.fv=new Float32Array(n*3); G.fL=new Float32Array(n); G.fM=new Float32Array(n); G.fK=new Uint8Array(n); G.fS=new Float32Array(n); G.fR=new Float32Array(n*3); G.fi=0;
  g.setAttribute('position',new T3.BufferAttribute(G.fp,3).setUsage(T3.DynamicDrawUsage));
  g.setAttribute('aC',new T3.BufferAttribute(G.fc,4).setUsage(T3.DynamicDrawUsage));
  g.setAttribute('aS',new T3.BufferAttribute(G.fs,1).setUsage(T3.DynamicDrawUsage));
  g.setAttribute('aQ',new T3.BufferAttribute(G.fq,1).setUsage(T3.DynamicDrawUsage));
  G.fw=new T3.Points(g,new T3.ShaderMaterial({uniforms:G.u,transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 aC; attribute float aS,aQ; uniform float uPx; varying vec4 vC; varying float vQ;
void main(){vec4 mv=viewMatrix*vec4(position,1.); vC=aC; vQ=aQ; gl_PointSize=aS*uPx/max(1.,-mv.z); gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec4 vC; varying float vQ;
void main(){vec2 d=gl_PointCoord-.5; float r=length(d), a; vec3 c=vC.rgb;
 if(vQ>.5){a=step(abs(d.x),.5)*step(abs(d.y),.26);}
 else{a=smoothstep(.5,.08,r); c=mix(vec3(1.),c,smoothstep(.04,.3,r));}
 if(a<.02) discard; gl_FragColor=vec4(c,vC.a*a);}`}));
  G.fw.frustumCulled=false; G.fw.renderOrder=4; G.scene.add(G.fw);
}
let FWC=null;
// kind 0 a spark, 1 a piece of confetti, 2 a rocket that bursts when it runs out
function g3Fx(x,y,z,vx,vy,vz,size,life,col,kind){
  const i=G.fi=(G.fi+1)%G.FMAX;
  G.fp[i*3]=x; G.fp[i*3+1]=y; G.fp[i*3+2]=z; G.fv[i*3]=vx; G.fv[i*3+1]=vy; G.fv[i*3+2]=vz;
  G.fR[i*3]=col.r; G.fR[i*3+1]=col.g; G.fR[i*3+2]=col.b; G.fS[i]=size; G.fL[i]=1; G.fM[i]=life; G.fK[i]=kind; G.fq[i]=kind===1?1:0;
}
function g3Burst(x,y,z){
  const a=FWC[Math.floor(Math.random()*FWC.length)], b=FWC[Math.floor(Math.random()*FWC.length)], n=80, sp=62+Math.random()*30;
  for(let k=0;k<n;k++){
    const u=Math.random()*2-1, t=Math.random()*TAU, r=Math.sqrt(1-u*u), s=sp*(.85+Math.random()*.25);
    g3Fx(x,y,z,r*Math.cos(t)*s,u*s+8,r*Math.sin(t)*s,6+Math.random()*2.5,1.1+Math.random()*.6,k&1?a:b,0);
  }
  setTimeout(()=>blip(70+Math.random()*50,.3,'sawtooth',.05),180);
}
// a rocket up from the water: ahead of the camera, or from (x, z) when given
function g3Firework(x,z,h){
  if(!G.fw) g3FwInit();
  if(x==null){
    const d=300+Math.random()*140, l=(Math.random()-.5)*340;
    x=G.cx+G.fx*d-G.fz*l; z=G.cz+G.fz*d+G.fx*l;
  }
  g3Fx(x,0,z,(Math.random()-.5)*12,h||(165+Math.random()*35),(Math.random()-.5)*12,4,.95+Math.random()*.3,FWC[1],2);
}
function g3FwFrame(dt){
  if(!G.fw) return;
  const p=G.fp, v=G.fv, n=G.FMAX, C=G.fc, R=G.fR;
  for(let i=0;i<n;i++){
    if(G.fL[i]<=0) continue;
    const l=G.fL[i]-=dt/G.fM[i], k=G.fK[i];
    if(l<=0){
      G.fs[i]=0; C[i*4+3]=0;
      if(k===2) g3Burst(p[i*3],p[i*3+1],p[i*3+2]);
      continue;
    }
    if(k===0){v[i*3+1]-=35*dt; const f=Math.exp(-1.5*dt); v[i*3]*=f; v[i*3+1]*=f; v[i*3+2]*=f;}
    else if(k===1){v[i*3+1]-=40*dt; const f=Math.exp(-3.2*dt); v[i*3]=v[i*3]*f+Math.sin(clock*3+i)*12*dt; v[i*3+1]*=f; v[i*3+2]=v[i*3+2]*f+Math.cos(clock*2.6+i*1.7)*12*dt;}
    else{v[i*3+1]-=120*dt; if(Math.random()<.6) g3Fx(p[i*3],p[i*3+1],p[i*3+2],(Math.random()-.5)*8,-10,(Math.random()-.5)*8,2.6,.35,FWC[7],0);}
    p[i*3]+=v[i*3]*dt; p[i*3+1]+=v[i*3+1]*dt; p[i*3+2]+=v[i*3+2]*dt;
    if(k===1&&p[i*3+1]<G.fy){p[i*3+1]=G.fy; v[i*3]=v[i*3+1]=v[i*3+2]=0;}
    const fl=k===1?.55+.45*Math.abs(Math.sin(clock*7+i*1.3)):1;
    C[i*4]=R[i*3]*fl; C[i*4+1]=R[i*3+1]*fl; C[i*4+2]=R[i*3+2]*fl; C[i*4+3]=k===1?Math.min(1,l*4):Math.min(1,l*1.8);
    G.fs[i]=k===0?G.fS[i]*(.5+.5*l):G.fS[i];
  }
  const g=G.fw.geometry; g.attributes.position.needsUpdate=true; g.attributes.aC.needsUpdate=true; g.attributes.aS.needsUpdate=true; g.attributes.aQ.needsUpdate=true;
}

// The podium: a pontoon moored beside the finish line, three blocks on it, the top three standing on them with their trophies.
function g3Tex(w,h,f){const c=mk(w,h), x=c.getContext('2d'); f(x,w,h); const t=new T3.CanvasTexture(c); t.minFilter=T3.LinearFilter; t.generateMipmaps=false; return t;}
function g3TrophyLoad(){
  if(G.trophySrc||G.trophyAsk) return; G.trophyAsk=1;
  g3Load('models/trophy/').then(gl=>{
    const o=gl.scene;
    o.traverse(m=>{
      if(!m.isMesh) return;
      m.userData.shared=true;
      const M=m.material;
      for(const t of [M.map,M.emissiveMap]) if(t) t.encoding=T3.LinearEncoding;
      if(G.env){M.envMap=G.env; M.envMapIntensity=.75;}
      M.needsUpdate=true;
    });
    o.updateMatrixWorld(true);
    const b=new T3.Box3().setFromObject(o), sz=b.getSize(new T3.Vector3()), ctr=b.getCenter(new T3.Vector3());
    const sc=5.6/Math.max(.1,sz.y);
    const wrap=new T3.Group();
    o.scale.setScalar(sc);
    o.position.set(-ctr.x*sc,-b.min.y*sc,-ctr.z*sc);
    o.rotation.y=Math.PI/2;
    wrap.add(o);
    G.trophySrc=wrap;
    if(G.cer&&G.cer.figs&&G.cer.figs[0]&&!G.cer.figs[0].tr3){
      const f=G.cer.figs[0], m=wrap.clone(true);
      m.position.copy(f.tr.position); m.rotation.copy(f.tr.rotation);
      G.cer.g.remove(f.tr); G.cer.g.add(m); f.tr=m; f.tr3=1;
    }
  }).catch(()=>{G.trophyAsk=0;});
}
function g3Trophy(col,k){
  const b=new Bld(), c=C3(col), d=C3('#231a14'), hi=C3('#fff6d8'), globe=C3('#1c6fd6'), rim=C3('#ffd75c');
  b.box(0,.5*k,0,2.2*k,1*k,2.2*k,d); b.box(0,1.1*k,0,1.6*k,.26*k,1.6*k,c);
  b.tube([0,1.2*k,0],[0,2.35*k,0],.30*k,.24*k,c,8); b.ball([0,2.4*k,0],[.52*k,.28*k,.52*k],rim,10,5);
  if(k>1){
    // Winner's championship trophy: gold cradle holding a sapphire-blue globe
    b.tube([0,2.55*k,0],[0,3.15*k,0],.38*k,.95*k,c,10);
    b.ball([0,3.85*k,0],[.92*k,.92*k,.92*k],globe,14,10);
    b.ball([0,3.85*k,0],[1.06*k,.14*k,1.06*k],rim,14,4);
    for(const sd of [-1,1]) b.tube([0,3.95*k,sd*1.05*k],[0,3.05*k,sd*1.38*k],.16*k,.16*k,hi,6);
  }else{
    b.tube([0,2.45*k,0],[0,3*k,0],.35*k,1*k,c,10); b.tube([0,3*k,0],[0,4.1*k,0],1*k,1.2*k,c,10); b.ball([0,4.1*k,0],[1.2*k,.18*k,1.2*k],hi,10,3);
    for(const sd of [-1,1]) b.tube([0,3.9*k,sd*1.05*k],[0,3.05*k,sd*1.45*k],.16*k,.16*k,c,5);
  }
  const mesh=new T3.Mesh(b.done(),G.matSki);
  // External championship trophy model (models/trophy/) when loaded
  if(k>1){
    g3TrophyLoad();
    if(G.trophySrc){const m=G.trophySrc.clone(true); m.userData.tr3=1; return m;}
  }
  return mesh;
}
function g3Bottle(){
  const b=new Bld(), g=C3('#1f4a2c'), f=C3('#e2c25a');
  b.tube([0,0,0],[0,2.6,0],.5,.5,g,8); b.tube([0,2.6,0],[0,3.3,0],.5,.2,g,8); b.tube([0,3.3,0],[0,4.1,0],.2,.22,f,6);
  return new T3.Mesh(b.done(),G.matSki);
}
function g3Figure(ri){
  const r=cerLook(ri)/*<R6/>*/, rg=g3RiderGeo({hull:r.hull,trim:r.trim}), M=x=>new T3.Mesh(x,G.mat), F=new T3.Group();
  const R={torso:M(rg.torso),head:M(rg.head),ua:[M(rg.ua),M(rg.ua)],fa:[M(rg.fa),M(rg.fa)],th:[M(rg.th),M(rg.th)],sn:[M(rg.sn),M(rg.sn)]};
  R.head.position.set(RIG.neck[0],RIG.neck[1],0); R.torso.add(R.head); F.add(R.torso);
  for(const q of R.ua.concat(R.fa,R.th,R.sn)) F.add(q);
  F.userData.R=R; return F;
}
function g3CerStart(rows){
  g3FwInit(); g3CerEnd();
  // Moored on the course just short of the finish line, facing back down the run-in, so the camera looks at it from open lane
  // water with the finish behind it. The first spot with no land, buoy or boat between camera and pontoon is used.
  let X=null,Z=0,FX=1,FZ=0;
  const clear=(x,z)=>{
    if(inLand(x,z,-14)) return false;
    if(site.bowlBox){const b=site.bowlBox; if(x<b[0]+50||x>b[2]-50||z<b[1]+50||z>b[3]-50) return false;}
    for(const g of TURNS) if((g.x-x)*(g.x-x)+(g.y-z)*(g.y-z)<30*30) return false;
    for(const m of site.marks||[]) if(m.x!=null&&(m.x-x)*(m.x-x)+(m.y-z)*(m.y-z)<200*200) return false;
    return true;
  };
  for(const k of [16,24,32,12,40,8,48]){
    const q=PATH[(N-k)%N], fx=-Math.cos(q.h), fz=-Math.sin(q.h), sx=-fz, sz=fx; let ok=true;
    for(let d=-24;d<=112&&ok;d+=8) for(const l of d<=24?[-38,0,38]:[-28,0,28]) if(!clear(q.x+fx*d+sx*l,q.y+fz*d+sz*l)){ok=false; break;}
    if(ok){X=q.x; Z=q.y; FX=fx; FZ=fz; break;}
  }
  if(X===null){const q=PATH[(N-16)%N]; X=q.x; Z=q.y; FX=-Math.cos(q.h); FZ=-Math.sin(q.h);}
  const g=new T3.Group(), b=new Bld(), wh=C3('#eef2f0'), gy=C3('#9aa4a8'), dk=C3('#1c2a33'), bl=C3('#1f5fd6'), D=4.5;
  // the pontoon: a deck on black floats, a navy skirt, a backdrop behind the blocks
  b.box(0,D-.6,0,40,1.2,74,gy); b.box(0,D-2.2,0,40.4,2,74.4,dk);
  for(const z of [-30,-10,10,30]) b.tube([-19,0,z],[19,0,z],2.6,2.6,C3('#111'),8);
  b.box(-17,D+13,0,1.2,26,70,dk); b.box(-16.3,D+.8,0,.4,1.6,70,bl);
  const H=[9,6,4], Zs=[0,13.5,-13.5];
  for(let i=0;i<3;i++){b.box(0,D+H[i]/2,Zs[i],11,H[i],13,wh); b.box(0,D+H[i]-.35,Zs[i],11.1,.7,13.1,C3(MEDAL[i]));}
  for(const z of [-35,35]){b.tube([16,D,z],[16,D+24,z],.3,.3,gy,5);}
  g.add(new T3.Mesh(b.done(),G.mat));
  // the numbers on the blocks, the event on the backdrop, the flags on the poles
  for(let i=0;i<3;i++){
    const m=new T3.Mesh(new T3.PlaneGeometry(6,Math.min(5,H[i]-1.2)),new T3.MeshBasicMaterial({map:g3Tex(96,80,(x,w,h)=>{x.fillStyle='#eef2f0'; x.fillRect(0,0,w,h); x.fillStyle='#0b1013'; x.font="italic 800 72px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; x.textAlign='center'; x.textBaseline='middle'; x.fillText(String(i+1),w/2,h/2+4);})}));
    m.position.set(5.56,D+(H[i]-.7)/2,Zs[i]); m.rotation.y=Math.PI/2; m.userData.own=true; g.add(m);
  }
  {const m=new T3.Mesh(new T3.PlaneGeometry(68,24),new T3.MeshBasicMaterial({map:g3Tex(1024,360,(x,w,h)=>{
      x.fillStyle='#0d2a3a'; x.fillRect(0,0,w,h);
      for(let i=0;i<64;i++){x.fillStyle=i&1?'#f4f6f3':'#10181c'; x.fillRect(i*16,0,16,16); x.fillStyle=i&1?'#10181c':'#f4f6f3'; x.fillRect(i*16,16,16,16);}
      x.fillStyle='#f1fbf8'; x.textAlign='center'; x.textBaseline='middle';
      x.font="italic 800 150px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; x.fillText('HOLESHOT',w/2,h*.47);
      x.fillStyle='#ffc62a'; x.font="700 54px 'Barlow Condensed','Arial Narrow',Arial,sans-serif"; x.fillText((cer&&cer.title||'Podium').toUpperCase()+' · '+site.name.toUpperCase(),w/2,h*.8);})}));
   m.position.set(-16.3,D+13,0); m.rotation.y=Math.PI/2; m.userData.own=true; g.add(m);}
  for(const z of [-35,35]){const m=new T3.Mesh(new T3.PlaneGeometry(7,4.5),G.matChk); m.position.set(16,D+21.5,z+(z<0?3.5:-3.5)); m.rotation.y=Math.PI/2; m.userData.flag=z; g.add(m);}
  // the riders and their trophies; second and third carry a bottle each
  const figs=[];
  rows.forEach((r,i)=>{
    if(i>2) return;
    const F=g3Figure(r.ri); F.position.set(0,D+H[i],Zs[i]); g.add(F);
    const tr=g3Trophy(MEDAL[i],i?.85:1.15); g.add(tr);
    const bt=i?g3Bottle():null; if(bt) g.add(bt);
    const isHero=!!(typeof HX==='object'&&HX.pro&&r.ri===HX.me);
    if(isHero) g3HeroRider();
    figs.push({F,tr,bt,i,ph:i*1.9,ri:r.ri,isHero,k3:null});
  });
  g.position.set(X,0,Z); g.rotation.y=-Math.atan2(FZ,FX);
  G.scene.add(g);
  G.cer={g,x:X,z:Z,a0:Math.atan2(FZ,FX),figs,D,H,Zs,fwT:.3,cfT:0};
  G.fy=0;
  G.skiG.visible=G.shG.visible=G.wake.visible=G.guide.visible=false; if(G.objG) G.objG.visible=false;
  // a first round of fireworks behind the pontoon
  for(let k=0;k<3;k++) setTimeout(()=>{if(G.cer) g3CerRocket();},k*260);
}
function g3CerRocket(){
  const c=G.cer, l=(Math.random()-.5)*160, d=70+Math.random()*90, ca=Math.cos(c.a0), sa=Math.sin(c.a0);
  g3Firework(c.x-ca*d-sa*l,c.z-sa*d+ca*l,150+Math.random()*50);
}
function g3CerEnd(){
  const c=G.cer; if(!c) return;
  for(const f of c.figs||[]) if(f.k3){if(f.k3.root.parent) f.k3.root.parent.remove(f.k3.root); if(f.k3.mesh&&f.k3.mesh.material) f.k3.mesh.material.dispose(); f.k3=null;}
  c.g.traverse(o=>{if(o.material&&o.material.map&&o.userData.own){o.material.map.dispose(); o.material.dispose();} if(o.geometry&&o.geometry!==G.plGeo&&!o.isSkinnedMesh&&!o.userData.shared) o.geometry.dispose();});
  G.scene.remove(c.g); G.cer=null;
  if(G.fw){G.fL.fill(0); G.fs.fill(0); G.fc.fill(0); const g=G.fw.geometry; g.attributes.aS.needsUpdate=g.attributes.aC.needsUpdate=true;}
  G.skiG.visible=G.shG.visible=G.wake.visible=G.guide.visible=true; if(G.objG) G.objG.visible=true;
}
function g3CerFrame(dt){
  const c=G.cer, g=c.g, w=c.w||(c.w=new T3.Vector3()), v=G.v, P=(m,x,y,z)=>{v.set(x,y,z).applyMatrix4(m); return [v.x,v.y,v.z];};
  g.position.y=g3H(c.x,c.z)*.7; g.rotation.z=Math.sin(clock*.9)*.006; g.updateMatrixWorld();
  G.fy=g.position.y+c.D;
  for(const o of g.children) if(o.userData.flag) o.rotation.x=Math.sin(clock*5+o.userData.flag)*.12;
  for(const f of c.figs){
    const R=f.F.userData.R, i=f.i, t=clock*1+f.ph, hop=i===0?Math.max(0,Math.sin(clock*5.2))*.7:0;
    f.F.position.y=c.D+c.H[i]+hop;
    R.torso.position.set(0,10.1,0); R.torso.rotation.set(0,0,.66+(i===0?.06:0));
    R.head.rotation.set(0,i===1?-.35:i===2?.35:0,.12);
    R.torso.updateMatrix();
    for(let k=0;k<2;k++){
      const sd=k?1:-1, J=P(R.torso.matrix,RIG.hj[0],RIG.hj[1],sd*RIG.hj[2]);
      g3IK(J,[J[0]+.5,.9-hop,sd*2.1],RIG.th,RIG.sn,1,0,sd*.25,R.th[k],R.sn[k]);
    }
    const S=k=>P(R.torso.matrix,RIG.sh[0],RIG.sh[1],(k?1:-1)*RIG.sh[2]);
    if(i===0){
      // the winner lifts the cup over the head, again and again
      const up=4.9+Math.sin(clock*5.2)*.9;
      for(let k=0;k<2;k++){const sd=k?1:-1, s=S(k); g3IK(s,[s[0]+.9,s[1]+up,sd*1.55],RIG.ua,RIG.fa,-.2,0,sd,R.ua[k],R.fa[k]);}
      const s=S(1); f.tr.position.set(s[0]+.9,s[1]+up+.4+f.F.position.y,0); f.tr.rotation.set(Math.sin(clock*5.2)*.08,0,0);
    }else{
      // the arm away from the winner holds the trophy up; the one nearer sprays the champagne across
      const tw=i===1?-1:1, far=tw>0?0:1, near=1-far, sf=S(far), sn=S(near), sdF=far?1:-1;
      const ty=4+Math.sin(t*2.2)*.6;
      g3IK(sf,[sf[0]+1,sf[1]+ty,sdF*3.6],RIG.ua,RIG.fa,-.3,0,sdF,R.ua[far],R.fa[far]);
      f.tr.position.set(sf[0]+1,sf[1]+ty+.3+f.F.position.y,c.Zs[i]+sdF*3.6);
      const hx=sn[0]+3, hy=sn[1]+1.8+Math.sin(t*3)*.4, hz=tw*1.6;
      g3IK(sn,[hx,hy,hz],RIG.ua,RIG.fa,.2,-.6,-tw,R.ua[near],R.fa[near]);
      const dx=1.2, dy=1.5, dz=tw*1.4, dl=Math.hypot(dx,dy,dz);
      f.bt.position.set(hx,hy+f.F.position.y,c.Zs[i]+hz);
      f.bt.quaternion.setFromUnitVectors(G.Y,G.v.set(dx/dl,dy/dl,dz/dl));
      if(dt>0&&Math.sin(t*2.4)>-.2){
        for(let k=0;k<5;k++){
          const L=4.1, bx=hx+dx/dl*L, by=hy+f.F.position.y+dy/dl*L, bz=c.Zs[i]+hz+dz/dl*L, s=46+Math.random()*26;
          w.set(bx,by,bz).applyMatrix4(g.matrixWorld);
          const vx=(.25+Math.random()*.35)*s, vy=(.45+Math.random()*.4)*s, vz=tw*(.55+Math.random()*.35)*s, a=-c.a0;
          g3Emit(w.x,w.y,w.z,vx*Math.cos(a)+vz*Math.sin(a),vy,-vx*Math.sin(a)+vz*Math.cos(a),.9,3.2,.55+Math.random()*.3,.7);
        }
      }
    }
    // Pose rigged 3D riders on the podium: chosen player hero for Tour player, painted rider-fly for rivals
    const hk=g3HeroKey();
    const podSrc=f.isHero?((G.heroRiders&&G.heroRiders[hk])||G.rider):G.rider;
    if(podSrc){
      if(f.k3&&f.k3.src!==podSrc){if(f.k3.root.parent) f.k3.root.parent.remove(f.k3.root); if(f.k3.mesh&&f.k3.mesh.material) f.k3.mesh.material.dispose(); f.k3=null;}
      if(!f.k3){
        const K=g3RiderCopy(podSrc); f.k3=K;
        K.mesh.material=podSrc.mesh.material.clone(); K.mesh.material.skinning=true;
        if(!podSrc.ownTex&&podSrc.tex){const lk=cerLook(f.ri), t=podSrc.tex[lk.hull+'|'+lk.trim]; if(t) K.mesh.material.map=t;}
        if(G.env){K.mesh.material.envMap=G.env; K.mesh.material.envMapIntensity=.6;}
        f.F.add(K.root);
        R.torso.visible=false; for(const q of R.ua.concat(R.fa,R.th,R.sn)) q.visible=false;
      }
      f.F.updateMatrixWorld(true);
      g3RigPoseObj(f.k3,f.F,R);
    }
  }
  // confetti drifting down over the blocks, and more fireworks behind
  c.cfT-=dt;
  while(c.cfT<0){
    c.cfT+=.016;
    w.set(-4+Math.random()*22,c.D+34+Math.random()*10,(Math.random()-.5)*48).applyMatrix4(g.matrixWorld);
    g3Fx(w.x,w.y,w.z,(Math.random()-.5)*10,-4,(Math.random()-.5)*10,.85+Math.random()*.45,4+Math.random()*1.5,FWC[Math.floor(Math.random()*FWC.length)],1);
  }
  c.fwT-=dt; if(c.fwT<0){c.fwT=.7+Math.random()*.6; g3CerRocket();}
}
// the names over the riders' heads
function g3CerLabels(){
  const c=G.cer; if(!c||!cer) return;
  ctx.textAlign='center'; ctx.textBaseline='middle';
  for(const f of c.figs){
    const r=cer.rows[f.i]; if(!r) continue;
    G.v.set(0,c.D+c.H[f.i]+(f.i?23:30),c.Zs[f.i]).applyMatrix4(c.g.matrixWorld);
    const q=g3Proj(G.v.x,G.v.y,G.v.z); if(!q) continue;
    const s=cerLook(r.ri,r.name).name.toUpperCase();   //<R6/>
    ctx.font="700 15px 'Barlow Condensed','Arial Narrow',sans-serif"; const tw=ctx.measureText(s).width+14;
    ctx.fillStyle='rgba(6,32,42,.72)'; ctx.fillRect(q[0]-tw/2,q[1]-11,tw,22);
    ctx.fillStyle=MEDAL[f.i]; ctx.fillRect(q[0]-tw/2,q[1]+9,tw,3);
    ctx.fillStyle='#f1fbf8'; ctx.fillText(s,q[0],q[1]+1);
  }
}


// ----- racers' own 3D models -----
// Real skis, rider included, loaded from model files published beside the page. Until one arrives, or if it cannot load, the
// racer keeps the built ski. The rider in a model is part of the same piece, so it leans with the hull but does not move on its own.
// Each model is a folder holding model.json (glTF in its JSON form) and its JPEG textures.
// Empty for now: every racer rides a painted ski model with a built rider who moves (see below). The folders are still
// in models/, and adding {0:'models/vanjae-116/',2:'models/green-black/'} back brings those two fused models back.
const MODELS={};
// Images go through plain <img> decoding rather than ImageBitmap, which this loader version gets wrong on some iPhones.
function g3Load(dir){
  const L=THREE.GLTFLoader;
  return fetch(dir+'model.json').then(r=>{if(!r.ok) throw 0; return r.arrayBuffer();}).then(buf=>{
    const cib=window.createImageBitmap; let p;
    try{window.createImageBitmap=undefined; p=new Promise((ok,no)=>new L().parse(buf,dir,ok,no));}finally{window.createImageBitmap=cib;}
    return p;
  });
}
function g3Models(){
  if(G.mdl) return; G.mdl={};
  const L=window.THREE&&THREE.GLTFLoader; if(!L) return;
  g3Bases();
  // a crisp sunlit coastal sky, bright horizon glint, and turquoise-to-deep marine bounce for wet clear-coat gelcoat & chrome
  let env=null;
  try{
    const c=mk(256,128), x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,128);
    g.addColorStop(0,'#1f66c4'); g.addColorStop(.38,'#cfe8f4'); g.addColorStop(.48,'#fffdf2'); g.addColorStop(.52,'#c4f0f4'); g.addColorStop(.60,'#1caab8'); g.addColorStop(1,'#062d42');
    x.fillStyle=g; x.fillRect(0,0,256,128);
    x.fillStyle='rgba(255,252,235,0.92)'; x.beginPath(); x.ellipse(128,44,24,10,0,0,Math.PI*2); x.fill();
    const t=new T3.CanvasTexture(c); t.mapping=T3.EquirectangularReflectionMapping;
    const pm=new T3.PMREMGenerator(G.r); env=pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
  }catch(e){env=null;}
  G.env=env;
  for(const k in MODELS){
    g3Load(MODELS[k]).then(gl=>{
      const o=gl.scene;
      o.traverse(m=>{
        if(!m.isMesh) return;
        const M=m.material;
        // the game draws its colours as they are stored, so the model's textures are read the same way
        for(const t of [M.map,M.emissiveMap]) if(t) t.encoding=T3.LinearEncoding;
        if(env){M.envMap=env; M.envMapIntensity=.6;}
        M.needsUpdate=true;
      });
      const box=new T3.Box3().setFromObject(o), sz=box.getSize(new T3.Vector3()), ctr=box.getCenter(new T3.Vector3());
      // the model's bow points along +z with the keel at its lowest point; the game's skis point along +x
      const w=new T3.Group(), inner=new T3.Group(); inner.add(o); o.position.set(-ctr.x,-box.min.y,-ctr.z);
      inner.rotation.y=Math.PI/2; w.add(inner); w.userData.len=Math.max(sz.z,sz.x);
      G.mdl[k]=w; g3UseModels();
    }).catch(()=>{});
  }
}
function g3UseModels(){
  if(!G.mdl) return;
  for(const s of skis){
    const w=G.mdl[s.ri]; if(!w||!s.parts) continue;
    // sized to the built hull it replaces, so wakes, spray and shadow still line up
    const b=s.hullBox, len=b.max.x-b.min.x, k=len/w.userData.len;
    w.scale.setScalar(k); w.position.set((b.max.x+b.min.x)/2,b.min.y+.4,0);
    for(const q of s.parts) q.visible=false;
    s.g3.add(w); s.model=true;
  }
}

// ----- painted ski models -----
// Three ski models, each painted afresh for every racer who rides it: the racer's colours, two raked slashes, number
// plates and name. A model's paint is stored as scattered patches, so nothing can be drawn on its flat picture. Instead
// every pixel of the picture is traced back to the spot on the hull it covers, and the new colour is chosen from where that
// spot is. The built rider rides on top and moves as before. Which model a racer gets goes by their craft.
const BASES=['models/ski-blue/','models/ski-116/','models/ski-105/'];
//<R6 miami: a fourth base>
// Dustin's own ski, models/ski-miami/. No craft maps to it: a ski rides it only when it asks for it by name (s.base), which
// the pro player's does. With s.stamp it keeps its own paint, and only the number plates and the name are stamped on; without,
// it is repainted like the other three. It is not fetched until a ski asks, so free play never downloads it. BASE_OWN: from
// this index on a base keeps its own picture (for stamping), its normal map and its roughness map.
BASES.push('models/ski-miami/','models/ski-apex/','models/ski-viper/');
const BASE_OWN=3;
function g3BaseOf(s){const i=s.base?BASES.indexOf(s.base):-1; return i>=0?i:BASE_OF[s.sh.mark]||0;}
function g3BaseAsk(i){
  if(!G.baseAsk) G.baseAsk={};
  if(G.baseAsk[i]) return; G.baseAsk[i]=1;
  g3Load(BASES[i]).then(gl=>{
    let mesh=null; gl.scene.updateMatrixWorld(true); gl.scene.traverse(o=>{if(o.isMesh&&!mesh) mesh=o;});
    if(mesh&&mesh.material.map) g3Work({bi:i,mesh},true);
  }).catch(()=>{});
}
// what the paint depends on beyond the hull, the trim, the number and the name; nothing for a ski with none of it set
function g3SkinMore(s){return s.slash||s.plate||s.blank||s.stamp||(s.wrap&&s.wrap!=='slash')?'|'+(s.slash||'')+','+(s.plate||'')+','+(s.blank?1:0)+(s.stamp?1:0)+(s.wrap&&s.wrap!=='slash'?','+s.wrap:''):'';}
//</R6>
const BASE_OF=[0,1,1,2,2];                     // by craft mark: GP1800, Sea-Doo 325, Sea-Doo 350, FX SVHO, Ultra
const SKIN_N=1024;
function g3Bases(){
  G.bases=[]; G.skinTex={}; G.skinQ=[];
  BASES.forEach((dir,i)=>i>=BASE_OWN/*<R6/> fetched when asked for*/?null:g3Load(dir).then(gl=>{
    let mesh=null; gl.scene.updateMatrixWorld(true); gl.scene.traverse(o=>{if(o.isMesh&&!mesh) mesh=o;});
    if(mesh&&mesh.material.map) g3Work({bi:i,mesh},false);
  }).catch(()=>{}));
  g3Load(RIDER).then(gl=>{G.rider=g3RiderSrc(gl.scene); g3UseRiders();}).catch(()=>{});
}
// The slow work (reading a model, painting a ski) goes through one queue, a piece at a time, so it is spread over
// several frames rather than stalling one. The player's own ski goes to the front.
function g3Work(job,first){
  G.skinQ[first?'unshift':'push'](job);
  if(!G.skinBusy){G.skinBusy=true; setTimeout(g3SkinNext,0);}
}
// An attribute as plain floats. Shrunk models store positions, normals and UVs as small integers, which are scaled back here.
function g3Arr(a){
  const n=a.count, k=a.itemSize, o=new Float32Array(n*k), arr=a.isInterleavedBufferAttribute?a.data.array:a.array;
  const sc=!a.normalized?1:arr instanceof Int8Array?1/127:arr instanceof Uint8Array?1/255:arr instanceof Int16Array?1/32767:arr instanceof Uint16Array?1/65535:1;
  const get=[a.getX,a.getY,a.getZ,a.getW];
  for(let i=0;i<n;i++) for(let j=0;j<k;j++){const v=get[j].call(a,i)*sc; o[i*k+j]=a.normalized?Math.max(-1,v):v;}
  return o;
}
function g3Base(j){
  const mesh=j.mesh, g=mesh.geometry, A=g.attributes, pos=g3Arr(A.position), uv=g3Arr(A.uv), idx=g.index?g.index.array:null;
  const v=new T3.Vector3(), M=mesh.matrixWorld, NM=new T3.Matrix3().getNormalMatrix(M);
  for(let i=0;i<pos.length;i+=3){v.set(pos[i],pos[i+1],pos[i+2]).applyMatrix4(M); pos[i]=v.x; pos[i+1]=v.y; pos[i+2]=v.z;}
  let nrm;
  if(A.normal){nrm=g3Arr(A.normal); for(let i=0;i<nrm.length;i+=3){v.set(nrm[i],nrm[i+1],nrm[i+2]).applyMatrix3(NM).normalize(); nrm[i]=v.x; nrm[i+1]=v.y; nrm[i+2]=v.z;}}
  else{const t=new T3.BufferGeometry(); t.setAttribute('position',new T3.BufferAttribute(pos,3)); if(idx) t.setIndex(new T3.BufferAttribute(idx,1)); t.computeVertexNormals(); nrm=t.attributes.normal.array;}
  const N=SKIN_N, c=mk(N,N), x=c.getContext('2d'); x.drawImage(mesh.material.map.image,0,0,N,N);
  const src=x.getImageData(0,0,N,N).data; c.width=c.height=1;
  //<R6 miami: its own surface is kept>
  const own=j.bi>=BASE_OWN?{normalMap:mesh.material.normalMap||null,roughnessMap:mesh.material.roughnessMap||null}:null;
  //</R6>
  return skinCall({type:'prep',bi:j.bi,src,pos,nrm,uv,idx,N,keep:!!own}).then(F=>{
    // the shape in the ski's own frame: bow along +x, keel at y=0, rider's right along +z, one unit long
    const geo=new T3.BufferGeometry();
    geo.setAttribute('position',new T3.BufferAttribute(F.P,3)); geo.setAttribute('normal',new T3.BufferAttribute(F.Q,3)); geo.setAttribute('uv',new T3.BufferAttribute(uv,2));
    if(idx) geo.setIndex(new T3.BufferAttribute(idx,1));
    geo.computeBoundingSphere();
    mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose();
    G.bases[j.bi]={geo,F,mesh:[],own/*<R6/>*/}; g3UseBases();
  });
}
// What the paint depends on. The player's ski is painted at full size; rivals, seen from further off, at half.
function g3SkinKey(s,bi){return bi+'|'+s.hull+'|'+s.trim+'|'+s.num+'|'+s.name+'|'+(s.me?1:0)+g3SkinMore(s)/*<R6/>*/;}
function g3UseBases(){
  if(!G.bases) return;
  const want={};
  for(const s of skis){
    if(!s.hull3||!s.g3||s.model) continue;
    //<R6 boats keep their own hull; a ski may ask for a base by name>
    if(s.boat) continue;
    const bi=g3BaseOf(s), B=G.bases[bi]; if(!B){if(bi>=BASE_OWN) g3BaseAsk(bi); continue;}
    //</R6>
    const key=g3SkinKey(s,bi); want[key]=1;
    if(s.skin===key) continue;
    const tex=G.skinTex[key];
    if(tex) g3PutBase(s,B,tex,key);
    else if(!G.skinQ.some(j=>j.key===key)) g3Work({key,bi,s},s.me);
  }
  // paint no racer in this race is using is let go once a few have built up
  const keys=Object.keys(G.skinTex);
  if(keys.length>16) for(const k of keys) if(!want[k]){G.skinTex[k].dispose(); delete G.skinTex[k];}
}
function g3SkinNext(){
  const j=G.skinQ.shift(); if(!j){G.skinBusy=false; return;}
  let p;
  try{p=j.mesh?g3Base(j):j.rider?g3RiderPaint(j):g3PaintJob(j);}catch(e){p=null;}
  Promise.resolve(p).catch(()=>{}).then(()=>{if(G.skinQ.length) setTimeout(g3SkinNext,16); else G.skinBusy=false;});
}
function g3PaintJob(j){
  const B=G.bases[j.bi], s=j.s, racer={hull:s.hull,trim:s.trim,num:s.num,name:s.name};
  //<R6 the player's own slash and plate colours, blank plates, and paint kept under a stamp>
  if(s.slash) racer.slash=s.slash; if(s.plate) racer.plate=s.plate;
  if(s.wrap&&s.wrap!=='slash') racer.wrap=s.wrap;
  if(s.blank){racer.blank=true; racer.name='';}
  if(s.stamp&&B.own) racer.stamp=true;
  //</R6>
  const gl=skinGlyphs(racer);
  return skinCall({type:'paint',bi:j.bi,racer,half:!s.me,plate:gl.plate,name:gl.name}).then(r=>{
    const t=new T3.CanvasTexture(skinFinish(r)); t.flipY=false; t.encoding=T3.LinearEncoding; t.anisotropy=Math.min(4,G.r.capabilities.getMaxAnisotropy());
    G.skinTex[j.key]=t;
    for(const o of skis) if(o.hull3&&!o.model&&!o.boat&&o.skin!==j.key&&g3SkinKey(o,j.bi)===j.key&&g3BaseOf(o)===j.bi/*<R6/>*/) g3PutBase(o,B,t,j.key);
  });
}
// The heavy part of the work runs in a worker thread, so the game keeps drawing while a model is read or a ski is painted.
// The worker is made from these same functions; where workers are not available the work runs here instead.
const SKIN_SRC="'use strict';\n"+[skinFrame,skinHsl,skinBlur,skinPrep,skinRgb,skinPaint,skinRecolour,skinDo].map(String).join('\n')+
  "\nconst P={};\nonmessage=e=>{const m=e.data; let r=null, err=null; try{r=skinDo(m,P);}catch(x){err=String(x);} postMessage({id:m.id,r,err});};";
function skinCall(m){
  if(G.skinW===undefined){
    G.skinCb={}; G.skinId=0; G.skinP={};
    try{
      G.skinW=new Worker(URL.createObjectURL(new Blob([SKIN_SRC],{type:'text/javascript'})));
      G.skinW.onmessage=e=>{const d=e.data, cb=G.skinCb[d.id]; delete G.skinCb[d.id]; if(cb) d.err?cb[1](d.err):cb[0](d.r);};
      // if the worker cannot run, everything waiting on it is done here instead
      G.skinW.onerror=()=>{const w=G.skinCb; G.skinW=null; G.skinCb={}; for(const id in w) w[id][2]();};
    }catch(e){G.skinW=null;}
  }
  const local=()=>skinDo(m,G.skinP);
  if(!G.skinW) return new Promise(ok=>ok(local()));
  return new Promise((ok,no)=>{const id=++G.skinId; G.skinCb[id]=[ok,no,()=>{try{ok(local());}catch(e){no(e);}}]; m.id=id; G.skinW.postMessage(m);});
}
// What the worker does with a message. A worker keeps each model's prep, so painting only needs the racer's details.
function skinDo(m,P){
  if(m.type==='prep'){const p=skinPrep(m.src,m.pos,m.nrm,m.uv,m.idx,m.N); if(m.keep) p.src=m.src; /*<R6/> the picture itself, for stamping*/ P[m.bi]=p; return p.F;}
  if(m.type==='paint') return skinPaint(P[m.bi],m.racer,m.half,m.plate,m.name);
  if(m.type==='rider') return skinRecolour(m.px,m.to,m.to2/*<R6/>*/);
  return null;
}
function g3PutBase(s,B,tex,key){
  if(s.skinMesh&&s.skinMesh.parent) s.skinMesh.parent.remove(s.skinMesh);
  const b=s.hullBox, len=b.max.x-b.min.x, cx=(b.max.x+b.min.x)/2, y0=b.min.y+.4;
  const mat=new T3.MeshStandardMaterial({map:tex,roughness:.24,metalness:.08,envMap:G.env||null,envMapIntensity:1.0,side:T3.DoubleSide}); mat.userData.own=true; mat.userData.cached=true;
  //<R6 miami: the model's own relief, and under a stamp its own gloss>
  if(B.own&&B.own.normalMap) mat.normalMap=B.own.normalMap;
  if(B.own&&B.own.roughnessMap&&s.stamp){mat.roughnessMap=B.own.roughnessMap; mat.roughness=1;}
  //</R6>
  const m=new T3.Mesh(B.geo,mat); m.scale.setScalar(len); m.position.set(cx,y0,0);
  s.g3.add(m); B.mesh.push(m); s.skinMesh=m; s.skin=key;
  for(const q of s.hull3) q.visible=false;
  // the rider sits on this model's seat, keeps their boots in its footwells and their hands on its grips
  const F=B.F, R=s.rig, X=x=>cx+x*len, Y=y=>y0+y*len;
  R.hx=X(F.barX-.185); R.hy=Y(F.seatTop)+1.4; R.fx=X(F.barX-.095); R.fy=Y(F.floorY)+1.6; R.fz=F.footZ*len; R.gz=F.gripZ*len;
  R.bar.position.set(X(F.barX),Y(F.barY)-1,0);
}

// Puts the model in the ski's own frame: x toward the bow, y up from the keel, z to the rider's right, length 1. Also finds
// where the rider goes: the seat, the footwells and the grips.
function skinFrame(pos,nrm){
  const n=pos.length/3, mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9];
  for(let i=0;i<n;i++) for(let k=0;k<3;k++){const v=pos[i*3+k]; if(v<mn[k]) mn[k]=v; if(v>mx[k]) mx[k]=v;}
  // the long side is the length; models arrive pointing along x or z
  const ax=mx[0]-mn[0]>=mx[2]-mn[2]?0:2, az=2-ax, len=mx[ax]-mn[ax], ca=(mx[ax]+mn[ax])/2, cz=(mx[az]+mn[az])/2;
  // the bow is the end that comes to a point: compare how wide the hull is near each end
  let wa=0, wb=0;
  for(let i=0;i<n;i++){const u=(pos[i*3+ax]-mn[ax])/len, w=Math.abs(pos[i*3+az]-cz); if(u<.08) wa=Math.max(wa,w); else if(u>.92) wb=Math.max(wb,w);}
  const dir=wb<wa?1:-1, sz=ax===0?dir:-dir, P=new Float32Array(n*3), Q=new Float32Array(n*3);
  for(let i=0;i<n;i++){
    P[i*3]=(pos[i*3+ax]-ca)/len*dir; P[i*3+1]=(pos[i*3+1]-mn[1])/len; P[i*3+2]=(pos[i*3+az]-cz)/len*sz;
    Q[i*3]=nrm[i*3+ax]*dir; Q[i*3+1]=nrm[i*3+1]; Q[i*3+2]=nrm[i*3+az]*sz;
  }
  // the outer width of the hull along its length, so plates go only on the outside skin
  const zmax=new Float32Array(41);
  for(let i=0;i<n;i++){const b=Math.max(0,Math.min(40,Math.round((P[i*3]+.5)*40))); zmax[b]=Math.max(zmax[b],Math.abs(P[i*3+2]));}
  const high=(mx[1]-mn[1])/len, wide=(mx[az]-mn[az])/len, med=a=>{a.sort((p,q)=>p-q); return a[a.length>>1];};
  // the seat: the highest broad upward-facing surface in the back half, away from the sides
  const ys=[];
  for(let i=0;i<n;i++){const x=P[i*3], y=P[i*3+1], z=P[i*3+2]; if(x>-.38&&x<-.02&&Math.abs(z)<wide*.12&&Q[i*3+1]>.8&&y<high*.9) ys.push(y);}
  ys.sort((a,b)=>a-b); const seatTop=ys[Math.floor(ys.length*.9)]||high*.7;
  // the bars: the highest points ahead of the seat, and how far out the grips reach
  let barY=0;
  for(let i=0;i<n;i++){const x=P[i*3]; if(x>-.15&&x<.3&&P[i*3+1]>barY) barY=P[i*3+1];}
  const bx=[], gz=[];
  for(let i=0;i<n;i++){const x=P[i*3], y=P[i*3+1]; if(x>-.15&&x<.3&&y>barY-high*.06){bx.push(x); gz.push(Math.abs(P[i*3+2]));}}
  const barX=med(bx)||.02, gripZ=Math.max(wide*.25,gz.sort((p,q)=>p-q)[Math.floor(gz.length*.92)]||wide*.3)*.9;
  // the footwells: flat floor either side of the seat, below it and behind the bars
  const fy=[], fz=[];
  for(let i=0;i<n;i++){const x=P[i*3], y=P[i*3+1], z=Math.abs(P[i*3+2]); if(Q[i*3+1]>.8&&x>barX-.22&&x<barX+.03&&z>wide*.12&&z<wide*.42&&y<seatTop-.04&&y>high*.15){fy.push(y); fz.push(z);}}
  const floorY=fy.length?med(fy):seatTop-high*.3, footZ=fz.length?med(fz):wide*.25;
  return {P,Q,high,wide,zmax,seatTop,seatY:seatTop-high*.1,seatX0:-.42,seatX1:.06,barX,barY,gripZ,floorY,footZ};
}
function skinHsl(r,g,b){
  r/=255; g/=255; b/=255; const mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2; let h=0, s=0;
  if(mx!==mn){const d=mx-mn; s=l>.5?d/(2-mx-mn):d/(mx+mn); h=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60;}
  return [h,s,l];
}
// the mean of a over a square of half-width r around each pixel
function skinBlur(a,N,r){
  const S=new Float64Array((N+1)*(N+1)), o=new Float32Array(N*N);
  for(let y=0;y<N;y++){let row=0; for(let x=0;x<N;x++){row+=a[y*N+x]; S[(y+1)*(N+1)+x+1]=S[y*(N+1)+x+1]+row;}}
  for(let y=0;y<N;y++){const y0=Math.max(0,y-r), y1=Math.min(N,y+r+1);
    for(let x=0;x<N;x++){const x0=Math.max(0,x-r), x1=Math.min(N,x+r+1);
      o[y*N+x]=(S[y1*(N+1)+x1]-S[y0*(N+1)+x1]-S[y1*(N+1)+x0]+S[y0*(N+1)+x0])/((y1-y0)*(x1-x0));}}
  return o;
}
// The work shared by every racer on a model: where each pixel sits on the hull, and what the original paint was there.
// kind: 0 not used, 1 a dark fitting, 2 paint, 3 old lettering on a fitting, 5 a fitting by its place (seat, hull bottom, bars).
function skinPrep(src,pos,nrm,uv,idx,N){
  const F=skinFrame(pos,nrm), P=F.P, Q=F.Q, pm=new Float32Array(N*N*3), nm=new Float32Array(N*N*3), used=new Uint8Array(N*N);
  const tris=idx?idx.length/3:pos.length/9;
  for(let t=0;t<tris;t++){
    const a=idx?idx[t*3]:t*3, b=idx?idx[t*3+1]:t*3+1, c=idx?idx[t*3+2]:t*3+2;
    const u0=uv[a*2]*N, v0=uv[a*2+1]*N, u1=uv[b*2]*N, v1=uv[b*2+1]*N, u2=uv[c*2]*N, v2=uv[c*2+1]*N;
    const area=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0); if(Math.abs(area)<1e-9) continue;
    const x0=Math.max(0,Math.floor(Math.min(u0,u1,u2)-1)), x1=Math.min(N-1,Math.ceil(Math.max(u0,u1,u2)+1));
    const y0=Math.max(0,Math.floor(Math.min(v0,v1,v2)-1)), y1=Math.min(N-1,Math.ceil(Math.max(v0,v1,v2)+1));
    // a pixel just outside the triangle is still filled, at lower priority, so the seams between patches are covered
    const slack=1.2*Math.max(Math.hypot(u1-u0,v1-v0),Math.hypot(u2-u1,v2-v1),Math.hypot(u0-u2,v0-v2))/Math.abs(area);
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){
      const px=x+.5, py=y+.5;
      let w0=((u1-px)*(v2-py)-(u2-px)*(v1-py))/area, w1=((u2-px)*(v0-py)-(u0-px)*(v2-py))/area, w2=1-w0-w1;
      const m=Math.min(w0,w1,w2), k=y*N+x, rank=m>=0?2:m>=-slack?1:0;
      if(rank<=used[k]) continue; used[k]=rank;
      if(rank===1){w0=Math.max(0,w0); w1=Math.max(0,w1); w2=Math.max(0,w2); const s=w0+w1+w2; w0/=s; w1/=s; w2/=s;}
      for(let j=0;j<3;j++){pm[k*3+j]=P[a*3+j]*w0+P[b*3+j]*w1+P[c*3+j]*w2; nm[k*3+j]=Q[a*3+j]*w0+Q[b*3+j]*w1+Q[c*3+j]*w2;}
    }
  }
  const kind=new Uint8Array(N*N), lit=new Float32Array(N*N), isK=new Float32Array(N*N), isB=new Float32Array(N*N), isU=new Float32Array(N*N);
  // Each pixel goes in a colour class: dark (0), one of twelve hues (1-12) or white (13). The commonest class is the
  // model's main paint, whose light and dark show the shading baked into the model.
  const cls=new Uint8Array(N*N), count=new Float64Array(14); let nUsed=0;
  for(let k=0;k<N*N;k++){
    if(!used[k]) continue; isU[k]=1; nUsed++;
    const hsl=skinHsl(src[k*4],src[k*4+1],src[k*4+2]), h=hsl[0], s=hsl[1], l=hsl[2]; lit[k]=l;
    const c=l<.2||(s<.22&&l<.62)?0:s>=.3?1+Math.floor(h/30)%12:l>.7?13:0;
    cls[k]=c; count[c]++; if(c===0) isK[k]=1;
  }
  // a mostly black ski has black bodywork, so dark no longer marks a fitting there
  const darkBody=count[0]/nUsed>.5;
  let main=darkBody?0:1; if(!darkBody) for(let c=1;c<14;c++) if(count[c]>count[main]) main=c;
  const ls=[]; for(let k=0;k<N*N;k+=7) if(isU[k]&&cls[k]===main) ls.push(lit[k]);
  for(let k=0;k<N*N;k++) if(isU[k]&&cls[k]===main) isB[k]=1;
  ls.sort((a,b)=>a-b); const mid=ls[ls.length>>1]||.4, r=Math.max(2,Math.round(N/100)), rL=Math.round(N/25);
  const sh=new Float32Array(N*N), shB=new Float32Array(N*N);
  for(let k=0;k<N*N;k++) if(isB[k]) shB[k]=lit[k]/mid;
  // shading is also taken from a wide neighbourhood, so old logos printed in the main colour hardly show through
  const sb=skinBlur(shB,N,r), bf=skinBlur(isB,N,r), sbL=skinBlur(shB,N,rL), bfL=skinBlur(isB,N,rL);
  // The texture is cut into patches, one piece of the ski each. A patch with any colour in it is bodywork and is painted
  // over whole, panels and logos included. A patch that is mostly dark with no colour is a fitting (seat, mats, bars,
  // bumpers) and keeps its light and dark, with any lettering on it covered.
  const lab=new Int32Array(N*N).fill(-1), stats=[], stack=[];
  for(let k0=0;k0<N*N;k0++){
    if(used[k0]!==2||lab[k0]>=0) continue;
    const id=stats.length, st={n:0,dark:0,paint:0}; stats.push(st); lab[k0]=id; stack.push(k0);
    while(stack.length){
      const k=stack.pop(); st.n++; st.dark+=isK[k]; st.paint+=cls[k]>=1&&cls[k]<=12?1:0; const x=k%N, y=(k-x)/N;
      if(x>0&&used[k-1]===2&&lab[k-1]<0){lab[k-1]=id; stack.push(k-1);}
      if(x<N-1&&used[k+1]===2&&lab[k+1]<0){lab[k+1]=id; stack.push(k+1);}
      if(y>0&&used[k-N]===2&&lab[k-N]<0){lab[k-N]=id; stack.push(k-N);}
      if(y<N-1&&used[k+N]===2&&lab[k+N]<0){lab[k+N]=id; stack.push(k+N);}
    }
  }
  // the thin border filled around each patch takes the label of the patch beside it
  for(let pass=0;pass<3;pass++) for(let k=0;k<N*N;k++){
    if(!used[k]||lab[k]>=0) continue; const x=k%N;
    for(const j of [x>0?k-1:-1,x<N-1?k+1:-1,k-N,k+N]) if(j>=0&&j<N*N&&lab[j]>=0){lab[k]=lab[j]; break;}
  }
  const fit=stats.map(st=>!darkBody&&st.paint/st.n<.04&&st.dark/st.n>.45);
  for(let k=0;k<N*N;k++){
    if(!isU[k]) continue;
    const id=lab[k];
    kind[k]=id<0||!fit[id]?2:isK[k]?1:3;
    // places on the shape that are fittings whatever colour they were: the seat, the hull bottom, the bars
    const X=pm[k*3], Y=pm[k*3+1], Z=pm[k*3+2], ny=nm[k*3+1]/(Math.hypot(nm[k*3],nm[k*3+1],nm[k*3+2])||1);
    if(Y>F.seatY&&X>F.seatX0&&X<F.seatX1&&Math.abs(Z)<F.wide*.17&&ny>.35) kind[k]=5;
    else if(ny<-.45||Y<F.high*.07||Y>F.high*.9) kind[k]=5;
    // how light or dark the original paint was here against its usual tone: the shading baked into the model, kept under the new paint
    const near=bf[k]>.02?sb[k]/bf[k]:1, far=bfL[k]>.01?sbL[k]/bfL[k]:1;
    sh[k]=Math.min(1.2,Math.max(.7,isB[k]?.55*lit[k]/mid+.3*near+.15*far:.7*near+.3*far));
  }
  const pq=new Int16Array(N*N*3), nq=new Int8Array(N*N*3), shq=new Uint8Array(N*N), lq=new Uint8Array(N*N);
  for(let i=0;i<N*N*3;i++){pq[i]=Math.round(pm[i]*30000); nq[i]=Math.round(Math.max(-1,Math.min(1,nm[i]))*127);}
  for(let k=0;k<N*N;k++){shq[k]=Math.round(sh[k]*200); lq[k]=Math.round(Math.min(1,lit[k])*255);}
  return {N,pm:pq,nm:nq,kind,sh:shq,lit:lq,high:F.high,zmax:F.zmax,F};
}
function skinRgb(hex){const v=parseInt(hex.slice(1),16); return [v>>16&255,v>>8&255,v&255];}
function skinText(w,h,draw){const c=mk(w,h), x=c.getContext('2d'); draw(x,w,h); return x.getImageData(0,0,w,h).data;}
// the racer's number and name drawn once, as plain pixels for the painter to sample
function skinGlyphs(racer){
  const FONT="italic 800 112px 'Barlow Condensed','Arial Narrow',Arial,sans-serif";
  const plate=skinText(256,128,(x,w,h)=>{
    x.fillStyle='#fff'; x.fillRect(0,0,w,h); x.fillStyle='#000'; x.font=FONT; x.textAlign='center'; x.textBaseline='middle';
    const tw=x.measureText(String(racer.num)).width, k=Math.min(1,(w-36)/Math.max(1,tw)); x.translate(w/2,h/2+6); x.scale(k,1); x.fillText(String(racer.num),0,0);});
  const name=skinText(512,64,(x,w,h)=>{
    x.fillStyle='#000'; x.fillRect(0,0,w,h); x.fillStyle='#fff'; x.font=FONT.replace('112px','58px'); x.textAlign='center'; x.textBaseline='middle';
    const t=racer.name.toUpperCase(), tw=x.measureText(t).width, k=Math.min(1,(w-16)/Math.max(1,tw)); x.translate(w/2,h/2+3); x.scale(k,1); x.fillText(t,0,0);});
  return {plate,name};
}
// the painted pixels onto a canvas; pixels no part of the hull uses take the colour beside them, so no dark line shows
// where patches meet at a distance
function skinFinish(r){
  const W=r.W, out=mk(W,W), ox=out.getContext('2d'), im=ox.createImageData(W,W); im.data.set(r.d); ox.putImageData(im,0,0);
  const pad=mk(W,W), px=pad.getContext('2d');
  px.fillStyle='rgb('+r.tail.map(Math.round).join(',')+')'; px.fillRect(0,0,W,W);
  for(const q of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,1],[-1,1],[1,-1]]) px.drawImage(out,q[0],q[1]);
  px.drawImage(out,0,0); out.width=out.height=1;
  return pad;
}
// One racer's paint: hull colour with a darker tail, two raked slashes and a crown stripe in the trim colour, a number
// plate on each side and on the hood, and the name along the tail. half paints at half size, for skis seen from further off.
function skinPaint(prep,racer,half,plate,name){
  const N=prep.N, pm=prep.pm, nm=prep.nm, kind=prep.kind, sh=prep.sh, lit=prep.lit, high=prep.high, zmax=prep.zmax;
  const st=half?2:1, W=N/st, d=new Uint8ClampedArray(W*W*4);
  const hull=skinRgb(racer.hull), trim=skinRgb(racer.trim), lumH=(hull[0]*.3+hull[1]*.59+hull[2]*.11)/255;
  const tail=hull.map(v=>v*(lumH>.75?.8:.62)), PW=256, PH=128, NW=512, NH=64;
  //<R6 the racer's own slash and plate colours; stamp keeps the model's own paint (prep.src) under the plates and the name>
  const slash=racer.slash?skinRgb(racer.slash):trim, paper=racer.plate?skinRgb(racer.plate):[253,253,248];
  const ink=(paper[0]*.3+paper[1]*.59+paper[2]*.11)/255<.45?[250,250,246]:[11,16,19], stamp=racer.stamp&&prep.src?prep.src:null;
  //</R6>
  // a rounded plate: u and v run 0..1 across it; -1 outside, else how much ink the number puts there
  const onPlate=(u,v)=>{if(u<0||u>1||v<0||v>1) return -1; const ex=Math.max(0,Math.abs(u-.5)*2-.82)/.18, ey=Math.max(0,Math.abs(v-.5)*2-.64)/.36; if(ex*ex+ey*ey>1) return -1;
    return 1-plate[(Math.min(PH-1,v*PH|0)*PW+Math.min(PW-1,u*PW|0))*4]/255;};
  for(let yy=0;yy<W;yy++) for(let xx=0;xx<W;xx++){
    const k=yy*st*N+xx*st, o=(yy*W+xx)*4, kd=kind[k];
    if(stamp){d[o]=stamp[k*4]; d[o+1]=stamp[k*4+1]; d[o+2]=stamp[k*4+2]; d[o+3]=255;}   //<R6/> the model's own paint first
    if(!kd) continue;
    const X=pm[k*3]/30000, Y=pm[k*3+1]/30000, Z=pm[k*3+2]/30000, nx=nm[k*3], ny=nm[k*3+1], nz=nm[k*3+2], nl=Math.hypot(nx,ny,nz)||1;
    const top=ny/nl, side=nz/nl, l=lit[k]/255; let c=null, s=sh[k]/200;
    // number plates go over paint and fittings alike, so they are always whole; side plates only on the outer skin,
    // so they are not printed again on the footwell walls
    let ink0=-1;
    const outer=Math.abs(Z)>zmax[Math.max(0,Math.min(40,Math.round((X+.5)*40)))]*.55;
    if(Math.abs(side)>.35&&side*Z>0&&outer) ink0=onPlate(((X-.12)/.062*(side>0?1:-1)+1)/2,1-((Y-high*.36)/(high*.088)+1)/2);
    if(ink0<0&&top>.5&&kd!==5) ink0=onPlate((Z/.062+1)/2,1-((X-.24)/.034+1)/2);
    if(ink0>=0){c=paper.map((v,j)=>v+(ink[j]-v)*ink0); s=.85+.15*Math.min(1,s);}
    //<R6 stamp: off the plates only the name is added, in the plate's colour>
    else if(stamp){
      if(!(Math.abs(side)>.45&&Y>.095&&Y<.13&&X>-.44&&X<-.16)) continue;
      const u=((X+.30)/.14*(side>0?1:-1)+1)/2, v=1-(Y-.095)/.035;
      if(!(u>=0&&u<=1&&name[(Math.min(NH-1,v*NH|0)*NW+Math.min(NW-1,u*NW|0))*4]>110)) continue;
      c=paper; s=1;
    }
    //</R6>
    else if(kd===1||kd===5){
      // fittings keep their light and dark but lose any colour, so no old logo or trim colour is left on them
      const g=kd===5?20+l*90:14+l*140; d[o]=g; d[o+1]=g*1.04; d[o+2]=g*1.1; d[o+3]=255; continue;}
    else if(kd===3){d[o]=16; d[o+1]=20; d[o+2]=23; d[o+3]=255; continue;}
    else{
      const wp=racer.wrap||'slash';
      if(wp==='check'){
        // Checkered racing flank banner fading into dark tail + bold hood spear
        const q=X-(Y-.14)*.95+.04;
        const chk=((Math.floor((X+.5)*24)+Math.floor(Y*34))&1);
        c=q>.10?hull:q>-.08?(chk?slash:trim):tail;
        if(top>.55&&Math.abs(Z)<.038*Math.max(.18,1-(X-.02)*1.6)&&X>-.04) c=trim;
      }else if(wp==='wave'){
        // Sweeping twin-wave offshore livery + dual hood stripes
        const wv=Y-.12-.046*Math.sin((X+.12)*11.5);
        c=wv>.028?hull:wv>.004?trim:wv>-.022?slash:tail;
        if(top>.6&&Math.abs(Math.abs(Z)-.024)<.009&&X>-.04) c=trim;
      }else if(wp==='split'){
        // Diagonal two-tone stealth split with crisp chine pinstripe
        const sp=X*.78+(Y-.14)*1.35;
        c=sp>.07?hull:sp>.048?trim:sp>.024?tail:sp>.006?slash:tail;
        if(top>.6&&Math.abs(Z)<.018&&X>-.02) c=slash;
      }else{
        // Classic slashes rake forward as they rise; ahead of them the hull colour, behind them its darker tone
        const q=X-(Y-.14)*1.15+.06;
        c=q>.1?hull:q>.075?slash:q>.055?hull:q>-.03?slash:tail;   //<R6/> slash is the trim colour unless the racer has their own
        if(top>.6&&Math.abs(Z)<.016&&X>-.02) c=trim;              // crown stripe along the hood
      }
      if(Math.abs(side)>.45&&Y>.095&&Y<.13&&X>-.44&&X<-.16){      // name along the tail
        const u=((X+.30)/.14*(side>0?1:-1)+1)/2, v=1-(Y-.095)/.035;
        if(u>=0&&u<=1&&name[(Math.min(NH-1,v*NH|0)*NW+Math.min(NW-1,u*NW|0))*4]>110) c=trim;
      }
    }
    for(let j=0;j<3;j++) d[o+j]=s<=1?c[j]*s:c[j]+(255-c[j])*(s-1)*.6;
    d[o+3]=255;
  }
  return {d,W,tail};
}

// ----- the rigged rider -----
// A rider model with a skeleton (Mixamo-style bone names, each bone pointing along its own +y toward its child). It takes
// the place of the built rider's body: every frame the built rider's joints are still worked out (hips on the seat, hands on
// the grips, boots in the footwells, lean, standing up, the fist in the air), and the rig's bones are turned to match,
// using the rig's own bone lengths. Each racer gets their own copy of the skeleton and their colours on the gear.
const RIDER='models/rider-fly/', K3BACK=.6;
const HERO_RIDERS={m1:'models/hero-race/',f1:'models/people/hero-f1/',m2:'models/people/hero-m2/',f2:'models/people/hero-f2/'};
const RIG3=['Hips','Spine02','Spine01','Spine','neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
function g3HeroKey(){
  const q=typeof HX==='object'&&(HX.look||(typeof ME==='object'&&ME));
  return q&&q.avatar&&HERO_RIDERS[q.avatar]?q.avatar:'m1';
}
function g3HeroRider(k){
  k=k||g3HeroKey();
  if(!G.heroRiders) G.heroRiders={};
  if(!G.heroRiderAsk) G.heroRiderAsk={};
  if(G.heroRiders[k]||G.heroRiderAsk[k]) return; G.heroRiderAsk[k]=1;
  g3Load(HERO_RIDERS[k]).then(gl=>{const src=g3RiderSrc(gl.scene); if(src){src.ownTex=true; G.heroRiders[k]=src;} g3UseRiders();}).catch(()=>{G.heroRiderAsk[k]=0;});
}
function g3RiderSrc(scene){
  let mesh=null; scene.traverse(o=>{if(o.isSkinnedMesh&&!mesh) mesh=o;});
  if(!mesh||!mesh.material.map) return null;
  // measured in the rest pose, with the model at its own size: where the hips are and how long each limb is
  scene.updateMatrixWorld(true);
  const W={}; scene.traverse(o=>{if(o.isBone) W[o.name]=new T3.Vector3().setFromMatrixPosition(o.matrixWorld);});
  if(RIG3.some(n=>!W[n])) return null;
  const d=(a,b)=>W[a].distanceTo(W[b]);
  const leg=d('LeftUpLeg','LeftLeg')+d('LeftLeg','LeftFoot'), k=(RIG.th+RIG.sn)/leg;   // sized so its legs match the built rider's
  const M=mesh.material; for(const t of [M.map,M.emissiveMap]) if(t) t.encoding=T3.LinearEncoding;
  return {scene,mesh,k,hips:W.Hips.clone(),ua:d('LeftArm','LeftForeArm')*k,fa:d('LeftForeArm','LeftHand')*k,th:d('LeftUpLeg','LeftLeg')*k,sn:d('LeftLeg','LeftFoot')*k,
    tex:{},used:[]};
}
// A copy with its own bones, bound the way the original is, so each racer can be posed on their own.
function g3RiderCopy(src){
  const root=new T3.Group(), sc=src.scene.clone(true); root.add(sc);
  const bones={}; let mesh=null;
  sc.traverse(o=>{if(o.isBone) bones[o.name]=o; if(o.isSkinnedMesh) mesh=o;});
  const sk=src.mesh.skeleton, list=sk.bones.map(b=>bones[b.name]);
  mesh.bind(new T3.Skeleton(list,sk.boneInverses.map(m=>m.clone())),src.mesh.bindMatrix);
  mesh.frustumCulled=false;                  // posed far from how it was bound, so its bounds would be wrong
  const rest={}; for(const n in bones) rest[n]=bones[n].quaternion.clone();
  root.rotation.y=Math.PI/2;                 // the model faces +z, the ski points along +x
  root.scale.setScalar(src.k);
  return {root,mesh,bones,rest,src};
}
function g3RiderKey(s){return s.gear?'g|'+s.gear[0]+'|'+s.gear[1]:s.hull+'|'+s.trim;}   //<R6/> gear: the player's own two colours
function g3UseRiders(){
  const defSrc=G.rider;
  for(const s of skis){
    const R=s.rig; if(!R||!s.g3||s.model) continue;
    if(s.boat) continue;   //<R6/> nobody is drawn aboard a boat
    const wantHero=!!(s.me&&typeof HX==='object'&&HX.pro);
    const hk=wantHero?(s.avatar&&HERO_RIDERS[s.avatar]?s.avatar:g3HeroKey()):null;
    if(wantHero) g3HeroRider(hk);
    const src=(wantHero&&G.heroRiders&&G.heroRiders[hk])||defSrc;
    if(!src) continue;
    // Swap from generic rider-fly to hero-race once hero-race finishes loading
    if(R.k3&&R.k3.src!==src){
      if(R.k3.root.parent) R.k3.root.parent.remove(R.k3.root);
      if(R.k3.mesh&&R.k3.mesh.material) R.k3.mesh.material.dispose();
      R.k3=null;
    }
    if(!R.k3){
      const K=g3RiderCopy(src); R.k3=K; src.used.push(K);
      K.mesh.material=src.mesh.material.clone(); K.mesh.material.skinning=true;
      if(G.env){K.mesh.material.envMap=G.env; K.mesh.material.envMapIntensity=.6;}
      s.g3.add(K.root); R.torso.visible=false; for(const q of R.limbs) q.visible=false;
      // the back number stays: it moves off the hidden built torso and follows it from outside, a little further back to
      // sit on the rigged rider's vest
      if(R.bk&&!R.bkMoved){R.bk.position.x-=K3BACK; R.bk.updateMatrix(); R.bkM=R.bk.matrix.clone(); R.torso.remove(R.bk); s.g3.add(R.bk); R.bk.matrixAutoUpdate=false; R.bkMoved=true;}
    }
    if(src.ownTex) continue;
    const key=g3RiderKey(s), t=src.tex[key];
    if(t){if(R.k3.mesh.material.map!==t){R.k3.mesh.material.map=t; R.k3.mesh.material.needsUpdate=true;}}
    else if(!G.skinQ.some(j=>j.rider&&j.key===key)) g3Work({rider:true,key,hull:s.gear?s.gear[0]:s.hull,trim:s.trim,to2:s.gear?s.gear[1]:s.trim/*<R6/>*/},s.me);
  }
}
// The racer's colours on the gear.
function g3RiderPaint(j){
  const src=G.rider, o=src.mesh.material.map, img=o.image;
  if(!src.px){const N=Math.min(1024,img.width||1024), c=mk(N,N), x=c.getContext('2d'); x.drawImage(img,0,0,N,N); src.px=x.getImageData(0,0,N,N).data; src.N=N; c.width=c.height=1;}
  return skinCall({type:'rider',px:src.px,to:skinRgb(j.hull),to2:j.to2?skinRgb(j.to2):null/*<R6/>*/}).then(p=>{
    const N=src.N, c=mk(N,N), x=c.getContext('2d'), im=x.createImageData(N,N); im.data.set(p); x.putImageData(im,0,0);
    const t=new T3.CanvasTexture(c); t.flipY=o.flipY; t.encoding=T3.LinearEncoding; t.wrapS=o.wrapS; t.wrapT=o.wrapT;
    src.tex[j.key]=t; g3UseRiders();
  });
}
// The model's own turquoise vest & helmet stripes become the racer's hull colour, and neon coral accents become the trim colour.
function skinRecolour(px,to,to2){
  const p=new Uint8ClampedArray(px);
  for(let i=0;i<p.length;i+=4){
    const hsl=skinHsl(p[i],p[i+1],p[i+2]), h=hsl[0], s=hsl[1], l=hsl[2];
    if(h>155&&h<220&&s>.35&&l>.18&&l<.85){const f=Math.min(1.6,l/.5); for(let q=0;q<3;q++) p[i+q]=Math.min(255,to[q]*f);}
    //<R6 gear: with a second colour, the suit's coral/red trim accents take it>
    else if(to2&&(h<=32||h>=330)&&s>.4&&l>.2&&l<.84){const f=Math.min(1.6,l/.5); for(let q=0;q<3;q++) p[i+q]=Math.min(255,to2[q]*f);}
    //</R6>
  }
  return p;
}
// turns bone b so its +y points along d, both in the ski's own space
const RQ={a:null};
function g3Aim(K,b,d,stop){
  if(!RQ.a) RQ.a={p:new T3.Quaternion(),w:new T3.Quaternion(),r:new T3.Quaternion(),y:new T3.Vector3(),c:new T3.Vector3()};
  const Q=RQ.a; Q.p.identity();
  for(let o=b.parent;o&&o!==stop;o=o.parent) Q.p.premultiply(o.quaternion);   // the parent's turn relative to the ski
  Q.w.copy(Q.p).multiply(b.quaternion);
  Q.c.copy(Q.y.set(0,1,0)).applyQuaternion(Q.w);
  Q.r.setFromUnitVectors(Q.c,d.normalize()); Q.w.premultiply(Q.r);
  b.quaternion.copy(Q.p.invert()).multiply(Q.w);
}
// two bones from a to b with lengths l1, l2, bending toward the pole; returns the middle joint
function g3Knee(a,b,l1,l2,px,py,pz){
  let dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z; const d=Math.hypot(dx,dy,dz)||1e-6, m=Math.min(d,l1+l2-.02); dx/=d; dy/=d; dz/=d;
  const al=(l1*l1-l2*l2+m*m)/(2*m), h=Math.sqrt(Math.max(0,l1*l1-al*al)), k=px*dx+py*dy+pz*dz;
  px-=k*dx; py-=k*dy; pz-=k*dz; const pl=Math.hypot(px,py,pz)||1;
  return new T3.Vector3(a.x+dx*al+px/pl*h,a.y+dy*al+py/pl*h,a.z+dz*al+pz/pl*h);
}
const SPINE3=[[0,0],[1.05,1.55],[2.2,3],[3.3,4.25],[4.25,5.15],[4.95,6.05]];
function g3RigPose(s){g3RigPoseObj(s.rig.k3,s.g3,s.rig);}
function g3RigPoseObj(K,g,R){
  const src=K.src||G.rider, B=K.bones, V=T3.Vector3;
  if(!src) return;
  for(const n in B) B[n].quaternion.copy(K.rest[n]);
  // hips where the built rider's hips are
  const tq=R.torso.quaternion, hip=new V(0,-.35,0).applyQuaternion(tq).add(R.torso.position);
  K.root.position.copy(src.hips).multiplyScalar(src.k).applyAxisAngle(G.Y,Math.PI/2).negate().add(hip);
  // the back follows the built rider's spine, bend and lean included; the head turns with the built head
  const dir=(a,b)=>new V(b[0]-a[0],b[1]-a[1],0).applyQuaternion(tq);
  const sp=['Hips','Spine02','Spine01','Spine','neck'];
  for(let i=0;i<sp.length;i++) g3Aim(K,B[sp[i]],dir(SPINE3[i],SPINE3[i+1]),g);
  g3Aim(K,B.Head,new V(0,1,0).applyQuaternion(R.head.quaternion).applyQuaternion(tq),g);
  // arms and legs: from the rig's own shoulders and hips to the built rider's hands and ankles
  K.root.updateMatrixWorld(true);
  const gi=new T3.Matrix4().copy(g.matrixWorld).invert(), at=n=>new V().setFromMatrixPosition(B[n].matrixWorld).applyMatrix4(gi);
  const end=(q,len)=>new V(0,len,0).applyQuaternion(q.quaternion).add(q.position);
  for(let i=0;i<2;i++){
    const sd=i?1:-1, side=i?'Right':'Left';
    const S=at(side+'Arm'), H=end(R.fa[i],RIG.fa), E=g3Knee(S,H,src.ua,src.fa,-.25,.4,sd*.9);
    g3Aim(K,B[side+'Arm'],E.clone().sub(S),g); g3Aim(K,B[side+'ForeArm'],H.clone().sub(E),g);
    const J=at(side+'UpLeg'), A=end(R.sn[i],RIG.sn), N=g3Knee(J,A,src.th,src.sn,.8,.55,sd*.3);
    g3Aim(K,B[side+'UpLeg'],N.clone().sub(J),g); g3Aim(K,B[side+'Leg'],A.clone().sub(N),g);
  }
}

//<R6 preview: the creation turntable>
// g3Preview(true, me) shows the player's ski and rider alone, in an even light, with the camera going slowly round them and
// no race running: the shell has loaded the home water with the ski dressed as `me` and left the mode idle. `at` is optional,
// {x, y, size}: where on the screen the ski sits (fractions of the width and height) and how much of the width its length
// takes. Without `at`: on a wide screen the ski sits in the right-hand 40%, clear of a form laid over the left; on an upright
// phone it sits across the top quarter, clear of a form laid over the rest. g3Preview(false) puts the light, the lens and
// the camera's centre back as they were. Loading a course while the preview is on puts that
// course's light back, so every g3Preview(true) sets the even light again.
function g3Preview(on,me,at){
  if(!G.on) return false;
  const t0=G.tt?G.tt.t0:clock;                 // a ski redressed mid-turn carries on turning from where it was
  if(G.tt){
    // undo: the course's own light (the same lines g3Site sets it with), and the picture centred again
    const P=G.P;
    if(P){G.sunL.position.copy(G.u.uSun.value); G.sunL.color.set(P.sunCol||'#fff4de'); G.sunL.intensity=(P.sunI||.6)*1.42; G.hemi.intensity=(P.hemiI||.66)*1.08; G.hemi.color.set(0xf6fbff); G.hemi.groundColor.set(P.shal).lerp(C3('#ffffff'),.32); if(G.rimL){G.rimL.position.set(-G.u.uSun.value.x,.48,-G.u.uSun.value.z).normalize(); G.rimL.color.set('#a8e4ff'); G.rimL.intensity=.36;}}
    if(G.night&&typeof g3Night==='function') g3Night(true);
    G.cam.clearViewOffset(); G.cam.updateProjectionMatrix();
    G.tt=null;
  }
  if(!on) return true;
  const a=at||{}, land=W>=H;
  G.tt={x:a.x!=null?+a.x:land?.8:.5,y:a.y!=null?+a.y:land?.56:.25,size:a.size>0?+a.size:land?.3:.6,w:0,h:0,t0};
  // even light from above and a soft key from over the camera's shoulder (render3 keeps it there), white, so the colours
  // on the form are the colours on the ski
  G.hemi.color.set(0xffffff); G.hemi.groundColor.set(0xb8c4c8); G.hemi.intensity=.86; G.sunL.color.set(0xffffff); G.sunL.intensity=.68;
  if(G.rimL){G.rimL.color.set('#d4eeff'); G.rimL.intensity=.28;}
  return true;
}
// where the turntable's camera stands this frame: [x, y, z, the height it looks at]
function g3PreviewCam(){
  const v=G.tt, cam=G.cam, len=pl.sh.L+pl.sh.S;
  // the ski is put at its place on the screen by sliding the whole picture, which leaves its shape undistorted
  if(v.w!==W||v.h!==H){v.w=W; v.h=H; cam.setViewOffset(W,H,(.5-v.x)*W,(.5-v.y)*H,W,H);}
  // far enough back that the ski's length takes `size` of the width through the 34 degree lens
  const d=len/(2*Math.tan(17*Math.PI/180)*(W/H)*v.size), a=(clock-v.t0)*.42+pl.h+2.3, el=.26;
  const px=pl.x+Math.cos(a)*d*Math.cos(el), pz=pl.y+Math.sin(a)*d*Math.cos(el);
  G.sunL.position.set(px-pl.x+Math.sin(a)*d*.5,d*.9,pz-pl.y-Math.cos(a)*d*.5).normalize();
  return [px,d*Math.sin(el)+7,pz,7];
}
//</R6>
// ---------- the new courses in 3D ----------
// Palettes and scenery for Plate One's seven courses (courses.js), and night. Joined after r3.js, so PAL3, G, Bld, C3 and
// g3Many are all there. g3Site calls g3Extra(S,P) once a course's land, trees and marks are built; for every older course
// it does nothing beyond clearing the night, so free play looks exactly as it did. Everything here is drawn from code and
// original: no real buildings, boats, brands or logos. It is built for phones: one merged mesh per kind of thing,
// instancing where a shape repeats, and no lights beyond the two every course already has.
PAL3.harbour={zen:'#4a86c2',hor:'#ece2cc',deep:'#0e5566',shal:'#3c9ea2',sand:'#cfc2a6',wet:'#a6977c',top:'#d9ceb4',tree:'#5f8a4a',rock:'#bcae94',far:'#cbbb9e',fog:.00036,cloud:.15,sun:[.2,.78,-.6],sunCol:'#fff1d6'};   // a white noon sky and heat haze
PAL3.olbia={zen:'#2a78c8',hor:'#d8e8ee',deep:'#0a4f70',shal:'#3fb4ba',sand:'#c9aa9c',wet:'#9d857a',top:'#b9a594',tree:'#4f6f3c',rock:'#c98a7a',far:'#8f8a94',fog:.0002,cloud:.3,sun:[-.35,.6,-.72]};
PAL3.quarry={zen:'#3a80d2',hor:'#e3edef',deep:'#1b6a5c',shal:'#52b8a2',sand:'#c2c49e',wet:'#8f9a70',top:'#6fa64a',tree:'#3a7232',rock:'#a3a28a',far:'#9fae6c',fog:.00024,cloud:.65,sun:[.4,.62,-.68]};
PAL3.jomtien={zen:'#3c5fa6',hor:'#f7d6a4',deep:'#17496e',shal:'#3f9aa6',sand:'#ecd9ac',wet:'#c7b080',top:'#5a8f4e',tree:'#2f7d3f',rock:'#7d8a70',far:'#86868c',fog:.00026,cloud:.45,sun:[.92,.17,-.22],sunCol:'#ffb46a',sunI:.56};  // the sun low over the sea
PAL3.toba={zen:'#3d78b8',hor:'#d5e1df',deep:'#113e4b',shal:'#33777a',sand:'#8c7f62',wet:'#5e5644',top:'#5f8f3e',tree:'#2d5a32',rock:'#6f6a5c',far:'#557d48',fog:.00028,cloud:.7,sun:[.3,.56,-.77]};
PAL3.basin={zen:'#2f74c4',hor:'#dcebee',deep:'#0e4f6a',shal:'#36a8b2',sand:'#cfc8b8',wet:'#9a958a',top:'#6f9a5a',tree:'#3f8a4a',rock:'#a8a49a',far:'#8fa0a8',fog:.00024,cloud:.55,sun:[.42,.6,.68]};
PAL3.stpete={zen:'#3485cf',hor:'#dbeef0',deep:'#165a72',shal:'#47b0b0',sand:'#efe4c4',wet:'#cdbf98',top:'#78a45e',tree:'#3f8a4a',rock:'#8a8f80',far:'#7f9a90',fog:.00024,cloud:.5,sun:[.45,.55,-.7]};
// the overhead view's colours, for phones without WebGL
ART.harbour={deep:'#145c6e',shal:'#4fb0b0',wet:'#a6977c',sand:'#cfc2a6',top:'#d9ceb4',tree:'#5f8a4a',kind:'palm',wind:.7,glint:115,trough:74};
ART.olbia={deep:'#0c5576',shal:'#5cc6c8',wet:'#9d857a',sand:'#c9aa9c',top:'#b9a594',tree:'#4f6f3c',kind:'canopy',wind:.5,glint:118,trough:72};
ART.quarry={deep:'#1f7262',shal:'#62c8b0',wet:'#8f9a70',sand:'#c2c49e',top:'#6fa64a',tree:'#3a7232',kind:'canopy',wind:.1,glint:96,trough:60};
ART.jomtien={deep:'#17496e',shal:'#5ab2bc',wet:'#c7b080',sand:'#ecd9ac',top:'#5a8f4e',tree:'#2f7d3f',kind:'palm',wind:.8,glint:125,trough:80};
ART.toba={deep:'#16485a',shal:'#4a8c8c',wet:'#5e5644',sand:'#8c7f62',top:'#5f8f3e',tree:'#2d5a32',kind:'canopy',wind:.9,glint:100,trough:76};
ART.basin={deep:'#0e4f6a',shal:'#4cb4bc',wet:'#9a958a',sand:'#cfc8b8',top:'#6f9a5a',tree:'#3f8a4a',kind:'palm',wind:.3,glint:100,trough:64};
ART.stpete={deep:'#165a72',shal:'#5cc0bc',wet:'#cdbf98',sand:'#efe4c4',top:'#78a45e',tree:'#3f8a4a',kind:'palm',wind:.4,glint:115,trough:70};

// how far a point is outside the lane (negative inside it), checked every third point of the path
function proGap(x,z){let d=1e9; for(let j=0;j<N;j+=3){const p=PATH[j], e=Math.hypot(p.x-x,p.y-z)-p.w; if(e<d) d=e;} return d;}
// the height of the ground at a point: the land blobs, or the plain behind a beach
function proGround(x,z){return Math.max(0,g3Ground(x,z),site.shore&&x<site.shore.x-600?14:0);}
// a flat ground plane, its own material so g3Clear throws it away with the course
function proPlane(S,col,cx,cz,w,d,y){
  const m=new T3.Mesh(new T3.PlaneGeometry(w,d),new T3.MeshLambertMaterial({color:col})); m.material.userData.own=true;
  m.rotation.x=-Math.PI/2; m.position.set(cx,y,cz); S.add(m); return m;
}
// a box turned to angle a about the vertical, centred at (x, y, z), sx long along a
function proBox(b,x,y,z,sx,sy,sz,a,col){
  const c=Math.cos(a), s=Math.sin(a), P=(u,v,w)=>[x+u*c-w*s,y+v,z+u*s+w*c], hx=sx/2, hy=sy/2, hz=sz/2;
  const q=[P(-hx,-hy,-hz),P(hx,-hy,-hz),P(hx,-hy,hz),P(-hx,-hy,hz),P(-hx,hy,-hz),P(hx,hy,-hz),P(hx,hy,hz),P(-hx,hy,hz)];
  b.quad(q[4],q[5],q[6],q[7],col); b.quad(q[0],q[1],q[5],q[4],col); b.quad(q[1],q[2],q[6],q[5],col); b.quad(q[2],q[3],q[7],q[6],col); b.quad(q[3],q[0],q[4],q[7],col);
}
// the centre of the course, to tell which side of a wall the water is on
function proMid(){return [(bx0+bx1)/2,(by0+by1)/2];}

// Quay walls, piers and breakwaters: a dressed stone block over every land blob that lies on one of the site's quay lines,
// so a gap the lane cut through a breakwater stays open. Lamp posts every so often along the top, and nav lights at
// the ends of each gap. Returns the blocks it laid, for whatever wants to stand along them.
function proQuays(S,lit,stone){
  const segs=site.quay||[], b=new Bld(), cap=stone.clone().lerp(C3('#ffffff'),.25), face=stone.clone().multiplyScalar(.72), pole=C3('#5d6468'), out=[];
  const onSeg=(x,y)=>{for(const q of segs){const ex=q[2]-q[0], ey=q[3]-q[1], l2=ex*ex+ey*ey, t=clamp(((x-q[0])*ex+(y-q[1])*ey)/l2,0,1); if(Math.hypot(q[0]+ex*t-x,q[1]+ey*t-y)<6) return q;} return null;};
  LAND.forEach((l,i)=>{
    const q=onSeg(l.x,l.y); if(!q) return;
    const a=Math.atan2(q[3]-q[1],q[2]-q[0]), d=l.r*2+12;
    proBox(b,l.x,-3,l.y,76,22,d,a,face); proBox(b,l.x,9,l.y,77,2.5,d+1,a,cap);
    out.push({x:l.x,z:l.y,a,r:l.r,i});
    if(i%4===0){proBox(b,l.x,25,l.y,1.6,30,1.6,a,pole); proBox(lit,l.x,41,l.y,5,2.2,5,a,C3('#ffe9b0'));}
  });
  // the ends of each gap: a short white light tower, red to one side and green to the other
  for(let k=1;k<out.length;k++){
    const A=out[k-1], B=out[k], g=Math.hypot(A.x-B.x,A.z-B.z);
    if(g>150&&g<700) for(const [E,col] of [[A,'#ff3b30'],[B,'#3bff6a']]){proBox(b,E.x,22,E.z,9,26,9,0,C3('#f2f2ee')); proBox(lit,E.x,38,E.z,7,6,7,0,C3(col));}
  }
  S.add(new T3.Mesh(b.done(),G.mat));
  return out;
}
// a moored boat's shape: a wooden dhow with a raised stern and a short mast, or a white motor yacht
function proDhow(){
  const b=new Bld(), w=C3('#8a5a32'), d=C3('#5d3a1f'), t=C3('#d8c6a0');
  b.wedge(-30,14,9,9,-3,8,-3,8,w); b.wedge(14,34,9,1,-3,8,0,12,w); b.wedge(-36,-30,7,9,-1,14,-3,8,w);
  b.box(-26,15,0,14,6,16,d); b.box(-6,8.5,0,36,1,15,t); b.box(4,30,0,1.4,46,1.4,d); b.limb([4,48,0],[24,14,0],1,1,d);
  return b.done();
}
function proYacht(){
  const b=new Bld(), w=C3('#f4f6f3'), g=C3('#2c3a44'), k=C3('#cfd5d8');
  b.wedge(-60,30,15,15,-4,10,-4,12,w); b.wedge(30,66,15,1.5,-4,12,4,14,w); b.box(-10,16,0,64,10,24,w); b.box(-10,17,0,62,4,24.4,g);
  b.box(-16,25,0,40,8,20,w); b.box(-14,26,0,36,3,20.4,g); b.box(-20,33,0,10,8,2,k);
  return b.done();
}
// a row of buildings along a line, each a box with a darker roof slab, in a set of colours
function proTown(b,x0,z0,x1,z1,n,dep,h0,h1,cols,seed){
  const a=Math.atan2(z1-z0,x1-x0), L=Math.hypot(x1-x0,z1-z0), w=L/n;
  for(let i=0;i<n;i++){
    const t=(i+.5)/n, x=x0+(x1-x0)*t, z=z0+(z1-z0)*t, h=h0+(h1-h0)*hash(i,1,seed), c=C3(cols[Math.floor(hash(i,2,seed)*cols.length)]);
    proBox(b,x,h/2,z,w*.92,h,dep*(.8+.4*hash(i,3,seed)),a,c); proBox(b,x,h+1.5,z,w*.95,3,dep*.9,a,c.clone().multiplyScalar(.7));
    // two rows of windows on the long face
    for(let f=1;f<=Math.min(4,Math.floor(h/26));f++) proBox(b,x,f*24,z,w*.8,4,dep*(.8+.4*hash(i,3,seed))+.6,a,C3('#3b4650'));
  }
}

// ----- each course's own things -----
function proHarbour(S,P,lit){
  const [cx,cz]=proMid(), stone=C3('#cbbd9e'), q=proQuays(S,lit,stone), pave=C3('#cdc3ad');
  // the paved quays beyond the walls
  proPlane(S,pave,1855,330-2600,12000,5200,8); proPlane(S,pave,1855,3750+2600,12000,5200,8);
  proPlane(S,pave,260-2600,2040,5200,3420,8); proPlane(S,pave,3450+2600,2040,5200,3420,8);
  // warehouses along the north and east quays, the old port's pastel blocks along the south, and a few glass towers
  const b=new Bld();
  proTown(b,400,180,3300,180,14,120,40,70,['#d9c8a8','#cdb894','#e2d6bc','#bfae8e'],11);
  proTown(b,3820,500,3820,3600,12,150,46,80,['#d9c8a8','#c9b48e','#e6dcc4'],13);
  proTown(b,400,3930,3300,3930,16,110,36,64,['#e8c9b0','#c9d8d0','#e6d7a4','#d6b8c4','#f0e6d0'],17);
  for(let i=0;i<7;i++){const x=-500-hash(i,1,19)*900, z=600+i*480, h=260+hash(i,2,19)*420; proBox(b,x,h/2,z,120,h,110,0,C3(i%2?'#7f98a8':'#5d7a8c')); proBox(b,x,h+4,z,90,8,80,0,C3('#c9d2d8'));}
  // gantry cranes on the east quay
  const cr=C3('#d0612f');
  for(const z of [900,1350,2600]){
    for(const dz of [-34,34]) for(const dx of [40,170]) b.limb([3450+dx,8,z+dz],[3450+dx,150,z+dz],5,5,cr);
    b.box(3500,152,z,320,10,80,cr); b.box(3560,170,z,60,26,40,C3('#e6e1d4'));
  }
  S.add(new T3.Mesh(b.done(),G.mat));
  // dhows moored along the inside of the quays, away from the lane
  const dh=[]; q.forEach((w,k)=>{
    if(hash(k,4,23)>.3) return;
    const nx=-Math.sin(w.a), nz=Math.cos(w.a), sg=(cx-w.x)*nx+(cz-w.z)*nz>0?1:-1, x=w.x+nx*sg*(w.r+26), z=w.z+nz*sg*(w.r+26);
    if(proGap(x,z)<70) return;
    dh.push({x,y:0,z,a:-w.a+(hash(k,5,23)<.5?0:Math.PI),sx:1});
  });
  const geo=dh.length?proDhow():null;
  for(const d of dh){const m=new T3.Mesh(geo,G.mat); m.rotation.y=d.a; S.add(m); G.bob.push({m,x:d.x,z:d.z,k:1});}
}
function proOlbia(S,P,lit){
  const stone=C3('#c9a598'), q=proQuays(S,lit,stone), b=new Bld();
  // the town along the quay at the head of the harbour: three and four storeys, pastel and granite
  proPlane(S,C3('#c3ad9c'),1525,150-2600,9000,5200,8);
  proTown(b,380,-20,2680,-20,18,120,44,96,['#e8c99c','#e3b0a0','#f0e2c0','#d8a48a','#c9b8a8','#efd8b0'],29);
  proTown(b,450,-260,2600,-260,12,140,60,120,['#d9b49a','#eadcc0','#c98a7a'],31);
  S.add(new T3.Mesh(b.done(),G.mat));
  // a ferry the size of a block alongside the east pier, yachts at anchor off the pier heads
  {const f=new Bld(), w=C3('#f4f6f3'), k=C3('#2c3a44'), r=C3('#1f4f8a');
   f.wedge(-170,130,30,30,-6,40,-6,44,w); f.wedge(130,190,30,3,-6,44,10,48,w); f.box(-20,8,0,300,6,60.4,r);
   f.box(-30,58,0,220,28,54,w); f.box(-30,60,0,218,6,54.6,k); f.box(-50,82,0,140,20,46,w); f.box(-50,84,0,138,5,46.6,k); f.box(-110,104,0,22,24,14,r);
   const m=new T3.Mesh(f.done(),G.mat); m.rotation.y=-Math.PI/2; S.add(m); G.bob.push({m,x:2900,z:2200,k:.4});}
  const yg=proYacht(), ySlots=[];
  for(const [x,z,a] of [[700,4500,.4],[2300,4650,2],[1500,4900,1.2]]) if(proGap(x,z)>120){
    const host=new T3.Group(), fb=new T3.Mesh(yg,G.mat);
    host.add(fb); host.rotation.y=a; S.add(host); G.bob.push({m:host,x,z,k:1});
    ySlots.push({host,fb});
  }
  if(ySlots.length&&typeof g3PropLoad==='function'){
    g3PropLoad('models/hub/marina-yacht/').then(src=>{
      if(G.site!==S) return;
      for(const sl of ySlots){const cl=src.clone(true); cl.scale.setScalar(11.5); cl.rotation.y=Math.PI/2; cl.position.y=-2.5; sl.host.add(cl); sl.fb.visible=false;}
    }).catch(()=>{});
  }
  // rows of mussel floats west of the west pier
  const fl=[]; for(let r=0;r<6;r++) for(let i=0;i<22;i++) fl.push({x:-150-r*70,y:1,z:900+i*90,a:0,sx:5,col:C3(i%3?'#2a2f33':'#d8382c')});
  g3Many(S,new T3.SphereGeometry(1,8,6),G.matI,fl);
  // Tavolara across the gulf: a sheer limestone island, a wall of rock rising straight out of the sea
  {const t=new Bld(), hor=C3(P.hor), rk=C3('#9a948c').lerp(hor,.45), tp=C3('#7d8a6a').lerp(hor,.45), x0=3200, z0=9800, L=5200, n=26, ys=[];
   for(let i=0;i<=n;i++){const u=i/n, e=Math.min(1,u*7,(1-u)*5); ys.push(e*(560+90*Math.sin(u*9)+60*Math.sin(u*23)));}
   for(let i=0;i<n;i++){const xa=x0+L*i/n, xb=x0+L*(i+1)/n; t.tri3([xa,-10,z0],[xb,-10,z0],[xb,ys[i+1],z0],rk,rk,tp); t.tri3([xa,-10,z0],[xb,ys[i+1],z0],[xa,ys[i],z0],rk,tp,tp);}
   S.add(new T3.Mesh(t.done(),G.matBack));}
}
function proQuarry(S,P){
  const segs=site.shoreSegs||[], [cx,cz]=proMid(), lawn=C3(P.top);
  // lawns round the lake, the plain beyond: maize and sunflowers in strips
  // (four planes outside the shore line, so the lake itself stays open)
  {const gl=lawn.clone().lerp(C3(P.sand),.2), xs=segs.map(q=>q[0]), ys=segs.map(q=>q[1]), X0=Math.min(...xs)+60, X1=Math.max(...xs)-60, Y0=Math.min(...ys)+60, Y1=Math.max(...ys)-60, F=6000;
   proPlane(S,gl,(X0+X1)/2,Y0-F/2,X1-X0+2*F,F,16); proPlane(S,gl,(X0+X1)/2,Y1+F/2,X1-X0+2*F,F,16);
   proPlane(S,gl,X0-F/2,(Y0+Y1)/2,F,Y1-Y0,16); proPlane(S,gl,X1+F/2,(Y0+Y1)/2,F,Y1-Y0,16);}
  const b=new Bld(), fields=['#c9b23a','#7f9a3e','#e0c23a','#8aa04a','#b8a04a'];
  for(let i=0;i<10;i++){const r=5200+i*900; for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) proBox(b,cx+dx*r,15+i*.1,cz+dz*r,dx?900:12000,1,dx?12000:900,0,C3(fields[(i+(dx+2)*3+dz)%fields.length]));}
  S.add(new T3.Mesh(b.done(),G.mat));
  // poplar windbreaks behind the shore, tall and narrow
  const pop=new Bld(), leaf=C3(P.tree); pop.geo(new T3.CylinderGeometry(.05,.08,.4,5,1,true),C3('#5a4a36'),0,.2,0); pop.geo(new T3.IcosahedronGeometry(.5,1),leaf,0,1.35,0,.32,1.2,.32);
  const list=[];
  segs.forEach((q,s)=>{
    const L=Math.hypot(q[2]-q[0],q[3]-q[1]), nx=-(q[3]-q[1])/L, nz=(q[2]-q[0])/L, sg=(cx-q[0])*nx+(cz-q[1])*nz>0?-1:1;
    for(let t=0;t<L;t+=58){const x=q[0]+(q[2]-q[0])*t/L+nx*sg*260, z=q[1]+(q[3]-q[1])*t/L+nz*sg*260; list.push({x,y:16,z,a:0,sx:46+hash(s,Math.round(t),37)*14});}
  });
  g3Many(S,pop.done(),G.mat,list);
  // parasols and a food stand on the south lawn, by the start
  const um=[], f=PATH[0];
  for(let i=0;i<26;i++){const x=f.x-300+hash(i,1,39)*1400, z=4140+hash(i,2,39)*120; um.push({x,y:16+Math.max(0,g3Ground(x,z)-16),z,a:0,sx:1,col:C3(TENTS[i%TENTS.length])});}
  g3Many(S,g3Umb(),G.matI,um);
  {const k=new Bld(); proBox(k,0,12,0,60,24,30,0,C3('#f4f6f3')); proBox(k,0,26,0,70,4,40,0,C3('#d8382c')); proBox(k,0,14,15.5,50,8,1,0,C3('#3b4650'));
   const m=new T3.Mesh(k.done(),G.mat); m.position.set(f.x+500,16+Math.max(0,g3Ground(f.x+500,4200)-16),4200); S.add(m);}
}
function proJomtien(S,P,lit){
  // condo towers behind the beach road, white and pastel, with balcony bands
  const b=new Bld(), sx=site.shore.x;
  for(let i=0;i<16;i++){
    const x=sx-700-hash(i,1,41)*1600, z=-200+i*360+hash(i,2,41)*120, h=180+hash(i,3,41)*360, w=90+hash(i,4,41)*60, c=C3(['#f4f2ea','#e8e0d0','#f0d8c0','#d8e4e8'][i%4]);
    proBox(b,x,h/2,z,w,h,w*.8,0,c);
    for(let f=24;f<h;f+=30) proBox(b,x,f,z,w+3,3,w*.8+3,0,C3('#9aa6ae'));
  }
  // lamps along the beach road
  for(let z=-300;z<5400;z+=220){proBox(b,sx-610,26,z,1.6,26,1.6,0,C3('#5d6468')); proBox(lit,sx-610,40,z,5,2.4,5,0,C3('#ffe2a0'));}
  S.add(new T3.Mesh(b.done(),G.mat));
}
// A Batak house: a timber body on stilts under a saddle roof whose ridge sweeps up at both ends, the gables carved in
// red, white and black. It points along x.
function proBatak(){
  const b=new Bld(), wood=C3('#4a3020'), red=C3('#8b1e2d'), wht=C3('#efe8dc'), blk=C3('#181412'), roof=C3('#3a3530');
  for(const x of [-11,0,11]) for(const z of [-6,6]) b.box(x,4,z,2.2,8,2.2,wood);
  b.box(0,13,0,28,10,15,wood); b.box(0,15.5,0,28.6,2.6,15.6,red); b.box(0,17.3,0,28.8,1,15.8,wht); b.box(0,11,0,28.6,1.2,15.6,blk);
  const n=10, R=x=>30+13*Math.pow(x/24,2), E=x=>18.5+5*Math.pow(x/19,2);
  for(let i=0;i<n;i++){
    const xa=-24+48*i/n, xb=-24+48*(i+1)/n, ea=xa*19/24, eb=xb*19/24;
    for(const z of [-12,12]) b.quad([xa,R(xa),0],[xb,R(xb),0],[eb,E(eb),z],[ea,E(ea),z],roof);
  }
  // the gables, carved
  for(const sg of [-1,1]){const r=[sg*24,R(24),0], a=[sg*19,E(19),-12], c=[sg*19,E(19),12], m=[sg*20.5,E(19)+5,0]; b.tri(r,a,c,red); b.tri(m,[sg*20.6,E(19)+1,-7],[sg*20.6,E(19)+1,7],wht); b.tri([sg*21,E(19)+9,0],[sg*21,E(19)+6,-3],[sg*21,E(19)+6,3],blk);}
  return b.done();
}
function proToba(S,P,lit){
  // the caldera's walls all round, steep and green with gold where the grass has dried
  const [cx,cz]=proMid(), hor=C3(P.hor), b=new Bld(), M=180, R=7600;
  for(let i=0;i<M;i++){
    const a0=i/M*TAU, a1=(i+1)/M*TAU, h=a=>560+260*Math.sin(a*3+1)+140*Math.sin(a*7+.5)+60*Math.sin(a*17), c0=C3(hash(i,1,43)>.6?'#a59a52':'#4f7a42').lerp(hor,.5), c1=C3('#6f8a5a').lerp(hor,.62);
    b.tri3([cx+Math.cos(a0)*R,-12,cz+Math.sin(a0)*R],[cx+Math.cos(a1)*R,-12,cz+Math.sin(a1)*R],[cx+Math.cos(a1)*R,h(a1),cz+Math.sin(a1)*R],c0,c0,c1);
    b.tri3([cx+Math.cos(a0)*R,-12,cz+Math.sin(a0)*R],[cx+Math.cos(a1)*R,h(a1),cz+Math.sin(a1)*R],[cx+Math.cos(a0)*R,h(a0),cz+Math.sin(a0)*R],c0,c1,c1);
  }
  S.add(new T3.Mesh(b.done(),G.matBack));
  // villages of Batak houses along the shore, family tombs with little roofs in the fields, a white church
  const sx=site.shore.x, hs=[], tb=[];
  for(let i=0;i<34;i++){
    const x=sx-160-hash(i,1,47)*900, z=-200+hash(i,2,47)*4700, y=proGround(x,z);
    if(y<2||proGap(x,z)<60) continue;
    (i%4===3?tb:hs).push({x,y,z,a:Math.PI/2+(hash(i,3,47)-.5)*.5,sx:i%4===3?.55:1});
  }
  const hg=proBatak(); g3Many(S,hg,G.mat,hs); g3Many(S,proBatak(),G.mat,tb);
  const c=new Bld(), w=C3('#f4f2ea'), x=sx-700, z=1500, y=proGround(x,z);
  c.box(x,y+22,z,90,44,48,w); c.box(x-55,y+45,z,24,90,24,w); c.geo(new T3.ConeGeometry(17,44,4),C3('#8b1e2d'),x-55,y+112,z); c.geo(new T3.ConeGeometry(52,26,4),C3('#5f3a2a'),x,y+57,z,1,1,.65);
  // a painted double-deck ferry tied up off the start
  const f=new Bld(), hull=C3('#2b7fd9'), top=C3('#f2b824'), wd=C3('#efe8dc');
  f.wedge(-50,30,13,13,-3,8,-3,9,hull); f.wedge(30,56,13,1.5,-3,9,3,11,hull); f.box(-6,15,0,80,12,24,wd); f.box(-6,22,0,84,2,28,top); f.box(-10,29,0,64,12,22,wd); f.box(-10,36,0,68,2,26,C3('#d8382c'));
  S.add(new T3.Mesh(c.done(),G.mat));
  const p0=PATH[0], fx=sx+250, fz=p0.y+400; if(proGap(fx,fz)>60){const m=new T3.Mesh(f.done(),G.mat); m.rotation.y=Math.PI/2; S.add(m); G.bob.push({m,x:fx,z:fz,k:1});}
}
function proBasin(S,P,lit){
  // the old stadium: one long grandstand of raked concrete along the east side of the basin, its folded-plate roof
  // cantilevered out over the seats, its walls painted over end to end
  const seg=(site.quay||[])[0]; if(!seg) return;
  const x0=seg[0]+58, z0=seg[1]+300, z1=seg[3]-300, L=z1-z0, b=new Bld(), con=C3('#c9c6bc'), con2=C3('#a19e96'), seat=C3('#e8e6de'), people=[];
  const paint=['#ff4fa3','#38c6f4','#ffc62a','#9be23c','#7a5cff','#ff6a3c','#1fd1b0','#f4f6f3'];
  proQuays(S,lit,con2);
  // the front wall at the water's edge, painted in blocks
  for(let z=z0-40;z<z1+40;z+=36) proBox(b,x0,9,z+18,4,20,36,0,C3(paint[Math.floor(hash(Math.round(z),1,53)*paint.length)]).lerp(con,.25));
  for(let k=0;k<12;k++){
    const x=x0+12+k*20, y=14+k*10;
    proBox(b,x,y-5,(z0+z1)/2,20,10,L,0,k%4===3?con2:con);
    proBox(b,x+3,y+1.5,(z0+z1)/2,14,3,L,0,seat);
    for(let z=z0+10;z<z1-10;z+=17){if(hash(Math.round(z),k,59)<.35) continue; people.push({x:x+2,y:y+3,z,a:0,sx:1,col:C3(paint[Math.floor(hash(Math.round(z),k,61)*paint.length)])});}
  }
  const xb=x0+12+12*20, top=14+12*10;
  proBox(b,xb+6,top/2,(z0+z1)/2,12,top+30,L+60,0,con2);
  // graffiti on the back wall and the end walls, big blocks of colour
  for(let z=z0;z<z1;z+=60) proBox(b,xb+12.5,20+hash(Math.round(z),2,53)*60,z+30,1,20+hash(Math.round(z),3,53)*40,40+hash(Math.round(z),4,53)*30,0,C3(paint[Math.floor(hash(Math.round(z),5,53)*paint.length)]));
  for(const zz of [z0-30,z1+30]) for(let k=0;k<6;k++) proBox(b,x0+40+k*40,20+k*14,zz,36,20,1.5,0,C3(paint[(k+(zz>z0?3:0))%paint.length]));
  // the folded-plate roof, on raking columns from the back wall
  const ry=top+40, rx0=x0+30, rx1=xb+10, per=110;
  for(let z=z0;z<z1;z+=per){
    const za=z, zm=z+per/2, zc=Math.min(z1,z+per);
    b.tri([rx1,ry,za],[rx0,ry-10,za],[rx0,ry+12,zm],con); b.tri([rx1,ry,za],[rx0,ry+12,zm],[rx1,ry+16,zm],con);
    b.tri([rx1,ry+16,zm],[rx0,ry+12,zm],[rx0,ry-10,zc],con2); b.tri([rx1,ry+16,zm],[rx0,ry-10,zc],[rx1,ry,zc],con2);
    b.limb([xb,top+30,za],[rx1,ry,za],5,5,con2);
    proBox(lit,rx0+2,ry-12,zm,6,3,40,0,C3('#fff6d8'));
  }
  proPlane(S,C3('#8a9a7a'),seg[0]+2900,(seg[1]+seg[3])/2,5600,12000,8);
  S.add(new T3.Mesh(b.done(),G.mat));
  {const p=new Bld(); p.box(0,4.2,0,3.4,8.4,2.6,C3('#ffffff')); p.box(0,10.2,0,2.6,2.6,2.6,C3('#c9a184')); g3Many(S,p.done(),G.matI,people);}
  // palms at the ends of the stand
  const pl=[]; for(let i=0;i<10;i++){const z=i<5?z0-120-i*70:z1+120+(i-5)*70; pl.push({x:x0+60+hash(i,1,67)*160,y:8,z,a:hash(i,2,67)*TAU,sx:30+hash(i,3,67)*10});}
  g3Many(S,g3Tree('palm',C3(P.tree)),G.mat,pl);
}
function proStpete(S,P,lit){
  // lamps along the pier, the city's low towers behind the beach
  const b=new Bld(), pier=(site.marks||[]).find(m=>m.t==='pier');
  if(pier) for(let x=pier.x+30;x<pier.x2-40;x+=70) for(const z of [-14,14]){b.box(x,30,pier.y+z,1.4,22,1.4,C3('#5d6468')); proBox(lit,x,42,pier.y+z,4,2,4,0,C3('#ffe9b0'));}
  for(let i=0;i<9;i++){const x=site.shore.x-900-hash(i,1,71)*900, z=1200+i*420, h=90+hash(i,2,71)*220; proBox(b,x,h/2,z,110,h,90,0,C3(['#e8e4da','#cfd8dc','#f0e0c8'][i%3]));}
  S.add(new T3.Mesh(b.done(),G.mat));
}
const PRO3={harbour:proHarbour,olbia:proOlbia,quarry:proQuarry,jomtien:proJomtien,toba:proToba,basin:proBasin,stpete:proStpete};

// Weather that a condition brings with it: grey storm light over the quarry, a hard clear sky for the maestrale.
function proSky(P){
  const u=G.u;
  if(site.cond==='storm'){u.uZen.value.set('#56626e'); u.uHor.value.set('#a9b0b2'); u.uCloud.value=1; u.uSunCol.value.set('#c9ccd0'); G.sunL.intensity=.48; G.hemi.intensity=.64; if(G.rimL) G.rimL.intensity=.22; G.fog.color.set('#a9b0b2'); G.fog.density=u.uFogD.value=P.fog*1.5; G.r.setClearColor(G.fog.color,1);}
  else if(site.cond==='maestrale'){u.uZen.value.set('#1c66c4'); u.uCloud.value=.1; G.fog.density=u.uFogD.value=P.fog*.7;}
}

function g3Extra(S,P){
  G.night=false; G.proLit=null;
  const f=PRO3[site.id]; if(!f) return;               // the eleven old courses are left exactly as they were
  const lit=new Bld();
  f(S,P,lit);
  if(lit.p.length){
    // lamp heads and nav lights: dim by day, lit at night (g3Night)
    const m=new T3.Mesh(lit.done(),new T3.MeshBasicMaterial({vertexColors:true,color:0x8a8a84})); m.material.userData.own=true; S.add(m); G.proLit=m;
  }
  proSky(P);
  if(site.night) g3Night(true);
}

// Night: a dark sky and fog, the sun swapped for a pale moon, the land and skis lit low, the lamps and nav lights on.
// g3Site sets every course up by day, so loading a course always clears it; g3Night(false) puts the day back by hand.
function g3Night(on){
  if(!G.on||!G.P) return;
  const P=G.P, u=G.u; G.night=!!on;
  if(on){
    u.uZen.value.set('#03070f'); u.uHor.value.set('#142033'); u.uDeep.value.set('#04141c'); u.uShal.value.set('#0d3038');
    u.uSun.value.set(-.35,.42,.6).normalize(); u.uSunCol.value.set('#7f93b8'); u.uCloud.value=-1;
    G.fog.color.set('#142033'); G.fog.density=u.uFogD.value=P.fog*1.6; G.r.setClearColor(G.fog.color,1);
    G.sunL.position.copy(u.uSun.value); G.sunL.color.set('#8fa6cc'); G.sunL.intensity=.38; G.hemi.intensity=.36; G.hemi.groundColor.set('#0d2030');
    if(G.rimL){G.rimL.position.set(-u.uSun.value.x,.55,-u.uSun.value.z).normalize(); G.rimL.color.set('#3b6fa8'); G.rimL.intensity=.22;}
  }else{
    u.uDeep.value.set(P.deep); u.uShal.value.set(P.shal); u.uZen.value.set(P.zen); u.uHor.value.set(P.hor);
    u.uSun.value.set(P.sun[0],P.sun[1],P.sun[2]).normalize(); u.uFogD.value=P.fog; u.uCloud.value=P.cloud;
    G.fog.color.set(P.hor); G.fog.density=P.fog; G.r.setClearColor(G.fog.color,1);
    G.sunL.position.copy(u.uSun.value); u.uSunCol.value.set(P.sunCol||'#fff2d8'); G.sunL.color.set(P.sunCol||'#fff2d8'); G.sunL.intensity=(P.sunI||.6)*1.42; G.hemi.intensity=(P.hemiI||.66)*1.08; G.hemi.groundColor.set(P.shal).lerp(C3('#ffffff'),.35);
    if(G.rimL){G.rimL.position.set(-u.uSun.value.x,.48,-u.uSun.value.z).normalize(); G.rimL.color.set('#a8e4ff'); G.rimL.intensity=.36;}
  }
  if(G.proLit) G.proLit.material.color.set(on?0xffffff:0x8a8a84);
  if(G.backdrop) G.backdrop.material.color.set(on?0x182538:0xffffff);
}
// ---------- the win celebration and the award ceremony ----------
let lastRows=null, cer=null, cele=null, conf=[], confT=0;
const MEDAL=['#e8b923','#c9ced3','#c27c3a'];
function fanfare(big){
  const notes=big?[[523,0],[659,.13],[784,.26],[1047,.42],[784,.64],[1047,.78]]:[[659,0],[784,.13],[1047,.28]];
  for(const n of notes) setTimeout(()=>blip(n[0],.24,'square',.09),n[1]*1000);
}
// A win: the rider stands up and pumps a fist, the ski spins a donut in its own spray, and fireworks go up over the water.
function celebrate(donut){
  cele={t:0,donut:!!donut,fw:.2};
  pl.cheer=4; pl.nores=true;
  flash('Winner','big',1500); fanfare(true); buzz(60);
  if(!G.on) confetti2D(160);
}
function celeStep(dt){
  cele.t+=dt;
  if(pl.cheer>0) pl.cheer-=dt;
  if(cele.donut){
    if(cele.t>.6&&cele.t<3.4){
      // full lock and a steady throttle, the hull swung round faster than it would turn on its own
      pl.ai=false; pl.steer=1; pl.thr=.55; pl.brk=0; pl.h+=2.5*dt;
    }else if(cele.t>=3.4&&!pl.ai){pl.ai=true; pl.skill=.8; pl.laneT=0;}
  }
  if(G.on&&cele.t<3.8){cele.fw-=dt; if(cele.fw<=0){cele.fw=.25+Math.random()*.2; g3Firework();}}
  if(cele.t>4.6){pl.nores=false; cele=null;}
}

//<R6 names and colours for any of the twelve>
// Who stands on the podium: the short name over the figure and the colours they wear. The field is twelve (RIDERS), and in
// the pro season the player's slot shows the racer they made (the shell's whoShort and ME), never the roster's name for
// that slot. name0 is the row's own name, used when the slot is not a rider at all.
function cerLook(ri,name0){
  const r=RIDERS[ri], pro=typeof whoShort==='function'&&HX.pro;
  if(pro&&ri===HX.me) return {name:whoShort(ri),full:who(ri),hull:(pl&&pl.me&&pl.hull)||ME.hull,trim:(pl&&pl.me&&pl.trim)||ME.trim};
  if(!r) return {name:String(name0||'').replace(' (you)',''),full:String(name0||''),hull:RIDERS[0].hull,trim:RIDERS[0].trim};
  return {name:r.name,full:pro?who(ri):r.full,hull:r.hull,trim:r.trim};
}
//</R6>
// the ceremony: the top three on a podium, trophies, champagne and confetti, then on to whatever comes next
function startCeremony(o){
  // building the podium compiles shaders and loads meshes, which is not a fair sample for the quality governor
  cer=Object.assign({t:0},o); mode='podium'; setLive(false); resAt=0; cele=null; calmT=1;
  el.result.hidden=true; el.start.hidden=true; el.pause.hidden=true;
  el.cerEyebrow.textContent=o.eyebrow; el.cerTitle.textContent=o.title; el.cerList.textContent='';
  o.rows.forEach((r,i)=>{
    const li=document.createElement('li'), d=document.createElement('span'), n=document.createElement('span'), v=document.createElement('span');
    d.className='medal'; d.style.background=MEDAL[i]; d.textContent=String(i+1);
    n.textContent=r.name; v.textContent=r.val;
    if(/\(you\)/.test(r.name)) li.className='me';
    li.append(d,n,v); el.cerList.appendChild(li);
  });
  el.cer.hidden=false; document.body.classList.add('cering');
  if(G.on) g3CerStart(o.rows); else confetti2D(220);
  fanfare(true); buzz(40);
}
function endCeremony(){
  if(!cer) return;
  const a=cer.after; cer=null; el.cer.hidden=true; document.body.classList.remove('cering');
  if(G.on) g3CerEnd();
  conf=[]; mode='done'; el.result.hidden=false;
  if(a) a();
}
// the podium for a single race: the top three of the last results
function racePodium(){
  if(!lastRows) return;
  const w=lastRows[0].t;
  startCeremony({eyebrow:'Award ceremony · '+site.name,title:gmode==='items'?'Item race podium':'Race podium',
    rows:lastRows.slice(0,3).map((r,i)=>({ri:r.ri,name:r.name,val:i?'+'+(r.t-w).toFixed(1):fmt(r.t)})),after:null});
}

// Without WebGL: paper confetti drawn over the overhead view, and a flat podium.
function confetti2D(n){
  const cols=['#e4392c','#ffc62a','#38c6f4','#2de0b0','#ff4fa3','#f1fbf8','#a78bfa','#ff8a3c'];
  for(let i=0;i<n;i++) conf.push({x:Math.random()*W,y:-20-Math.random()*H*.6,vx:(Math.random()-.5)*60,vy:60+Math.random()*80,r:Math.random()*TAU,vr:(Math.random()-.5)*10,c:cols[i%cols.length],w:5+Math.random()*5,h:3+Math.random()*4,l:4+Math.random()*3});
}
function drawConfetti(){
  const dt=clamp(clock-confT,0,.05); confT=clock;
  if(!conf.length) return;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  for(let i=conf.length-1;i>=0;i--){
    const c=conf[i]; c.l-=dt; c.x+=(c.vx+Math.sin(clock*3+i)*30)*dt; c.y+=c.vy*dt; c.r+=c.vr*dt;
    if(c.l<=0||c.y>H+20){conf[i]=conf[conf.length-1]; conf.pop(); continue;}
    ctx.save(); ctx.translate(c.x,c.y); ctx.rotate(c.r); ctx.globalAlpha=Math.min(1,c.l); ctx.fillStyle=c.c; ctx.fillRect(-c.w/2,-c.h/2,c.w,c.h); ctx.restore();
  }
  ctx.globalAlpha=1;
}
function podium2D(){
  if(!cer) return;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='rgba(6,32,42,.45)'; ctx.fillRect(0,0,W,H);
  const cx=W/2, base=H*.52, bw=Math.min(96,W*.25), hs=[150,105,72], xs=[cx,cx-bw,cx+bw], order=[1,0,2];
  ctx.textAlign='center'; ctx.textBaseline='middle';
  for(const i of order){
    const r=cer.rows[i]; if(!r) continue;
    const x=xs[i], h=hs[i]*Math.min(1,cer.t*1.5);
    ctx.fillStyle='#fcfdfb'; ctx.fillRect(x-bw/2+3,base-h,bw-6,h);
    ctx.fillStyle=MEDAL[i]; ctx.fillRect(x-bw/2+3,base-h,bw-6,8);
    ctx.fillStyle='#06202a'; ctx.font="italic 800 38px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.fillText(String(i+1),x,base-h/2+4);
    const col=cerLook(r.ri).hull;   //<R6/>
    ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,base-h-26,16,0,TAU); ctx.fill(); ctx.strokeStyle='#fcfdfb'; ctx.lineWidth=3; ctx.stroke();
    ctx.fillStyle='#f1fbf8'; ctx.font="700 15px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.fillText(r.name.replace(' (you)','').toUpperCase(),x,base-h-56);
  }
}

function resize(){
  // level 3 draws at the screen's full pixel density (3 on recent iPhones); a device that cannot hold the frame rate steps down
  DPR=qDpr(QUAL);
  {const q=document.querySelectorAll('.qnow'), s='Drawing at '+(Math.round(DPR*10)/10)+'x now'; for(let i=0;i<q.length;i++) set(q[i],s);}
  W=cv.clientWidth||window.innerWidth||390; H=cv.clientHeight||window.innerHeight||700;
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR);
  const r=el.hud.getBoundingClientRect(); hudBottom=(r&&r.bottom>20?r.bottom:98)-16;
  // the phone's bottom inset (the home bar), read from where the steering pads sit: 22 px above it, shown or hidden
  safeB=Math.max(0,(parseFloat(getComputedStyle(el.padL).bottom)||22)-22);
  if(G.on){G.r.setPixelRatio(DPR); G.r.setSize(W,H,false); G.cam.aspect=W/H; G.cam.updateProjectionMatrix(); return;}
  // sunlight and vignette are smooth, so they are painted small and stretched over the frame
  {const w=Math.ceil(W/3), h=Math.ceil(H/3), c=mk(w,h), x=c.getContext('2d');
   let g=x.createRadialGradient(w*.1,-h*.06,0,w*.1,-h*.06,Math.hypot(w,h)*.85);
   g.addColorStop(0,'rgba(255,243,212,.26)'); g.addColorStop(.4,'rgba(255,243,212,.07)'); g.addColorStop(1,'rgba(255,243,212,0)');
   x.fillStyle=g; x.fillRect(0,0,w,h);
   g=x.createRadialGradient(w/2,h*.6,Math.min(w,h)*.35,w/2,h*.6,Math.hypot(w,h)*.72);
   g.addColorStop(0,'rgba(6,32,42,0)'); g.addColorStop(1,'rgba(6,32,42,.4)');
   x.fillStyle=g; x.fillRect(0,0,w,h); lightCv=c;}
  // tiles are painted at about the sharpness the race camera shows them
  const ts=clamp(viewZoom()*DPR,.8,1.5);
  if(Math.abs(ts-TS)>.01){TS=ts; tiles.clear();}
}

// ---------- setup plate ----------
function miniBar(v,lo,hi){
  const bar=document.createElement('span'); bar.className='bar';
  const fill=document.createElement('b'); fill.style.width=Math.round(clamp((v-lo)/(hi-lo),.05,1)*100)+'%';
  bar.appendChild(fill); return bar;
}
function summary(){
  //<R2 pro summary>
  if(HX.pro){proSummary(); return;}
  //</R2>
  const r=RACERS[sel.r], c=CRAFTS[sel.c];
  const where=gmode==='drag'?'Drag strip, 1,000 ft':gmode==='crates'?SITES[sel.s].name+' crate run':gmode==='items'?SITES[sel.s].name+' item race':gmode==='tour'?'Tour, round '+(tStop()+1)+' of '+TOUR.length+', moto '+(tour.round%2+1):SITES[sel.s].name;
  set(el.setup,r.full+' #'+r.num+' · '+c.name+' · '+where+' · '+CLASSES[gar.cls].name+' class · '+money(gar.cash));
  // what this rider on this craft adds up to
  el.ride.textContent='';
  const gm=playerMod();
  for(const m of [['Speed',c.top*gm.top,.88,1.12],['Launch',c.acc*r.launch*gm.acc*gm.launch,.7,1.6],['Turning',c.turn*r.corner*gm.turn,.8,1.45],['Rough water',c.stab*r.chopR*gm.stab,.76,1.85]]){
    const d=document.createElement('div'), s=document.createElement('span'); s.textContent=m[0];
    d.append(s,miniBar(m[1],m[2],m[3])); el.ride.appendChild(d);
  }
}
function press(sel0,i){
  const opts=el.list.querySelectorAll(sel0);
  for(let j=0;j<opts.length;j++) opts[j].setAttribute('aria-pressed',String(j===i));
}
function craftIcon(sh){
  const NS='http://www.w3.org/2000/svg', svg=document.createElementNS(NS,'svg'), B=sh.B, b=(B*.84).toFixed(1);
  svg.setAttribute('viewBox','-25 -13 54 26'); svg.setAttribute('class','cf'); svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(NS,'path');
  p.setAttribute('d','M'+sh.L+' 0Q'+sh.bow+' '+(-B)+' -6 '+(-B)+'L'+(-sh.S)+' -'+b+'L'+(-sh.S)+' '+b+'L-6 '+B+'Q'+sh.bow+' '+B+' '+sh.L+' 0Z');
  p.setAttribute('fill','currentColor');
  const r=document.createElementNS(NS,'rect');
  r.setAttribute('x',String(1-sh.seat)); r.setAttribute('y','-4'); r.setAttribute('width',String(sh.seat)); r.setAttribute('height','8');
  svg.append(p,r); return svg;
}
const siteShapes=[];
// a thumbnail of the course for the site list
function siteIcon(i){
  if(!siteShapes[i]){
    const C=buildCourse(SITES[i],false); let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const p of C.path){if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;}
    const k=46/(y1-y0), pts=[];
    for(let j=0;j<C.N;j+=5){const p=C.path[j]; pts.push(((p.x-x0)*k+3).toFixed(1)+','+((p.y-y0)*k+3).toFixed(1));}
    siteShapes[i]={pts:pts.join(' '),w:Math.ceil((x1-x0)*k+6)};
  }
  const NS='http://www.w3.org/2000/svg', svg=document.createElementNS(NS,'svg'), sh=siteShapes[i];
  svg.setAttribute('viewBox','0 0 '+sh.w+' 52'); svg.setAttribute('class','ci'); svg.setAttribute('aria-hidden','true');
  const pg=document.createElementNS(NS,'polygon');
  pg.setAttribute('points',sh.pts); pg.setAttribute('fill','none'); pg.setAttribute('stroke','currentColor');
  // a wide course is drawn smaller to fit the box, so its line is drawn thicker to stay as bold as the others
  pg.setAttribute('stroke-width',String(3*Math.max(1,sh.w/52))); pg.setAttribute('stroke-linejoin','round');
  svg.appendChild(pg); return svg;
}
function syncOpts(){
  const bs=document.querySelectorAll('[data-k]');
  for(let i=0;i<bs.length;i++) bs[i].setAttribute('aria-pressed',String(opt[bs[i].getAttribute('data-k')]===bs[i].getAttribute('data-v')));
  for(const r of RIV) $('rv'+r).setAttribute('aria-pressed',String(r===riv));
  el.lvLabel.textContent=riv==='auto'?'Rivals: Auto, now at '+paceName(autoPace)+' pace':'Rivals: '+LEVELS[+riv].name;
  document.body.classList.toggle('pads',opt.ctrl==='hold');
}
function setOpt(k,v){
  opt[k]=v;
  // In the city the race's Sound is the city's speaker switch, so a change here shows in You, and free play's choice is left alone.
  //<R2 pro settings>
  // In pro the race's Sound is the tour's own switch (tour.snd), so a change here shows in You, and every other setting made in
  // the pits is saved under the tour's keys: free play's choices are left alone.
  if(k==='sound'&&HX.on){try{localStorage.setItem('tour.snd',v==='on'?'1':'0');}catch(e){}}
  else store(PKEY('o8.'+k),v);
  //</R2>
  if(k==='ctrl'){stick=null; ptrs.clear();}
  if(k==='sound'&&v==='on'){audioInit(); audioWake();}
  // Sharp goes to the top level at once; back on Auto, the level found today (or the top one) is tried again from a fresh start.
  if(k==='pic'){qReset(); QUAL=qLoad(); resize();}
  syncOpts();
}
function buildOpts(box,pre){
  for(const o of OPTS){
    const row=document.createElement('div'); row.className='orow';
    const lab=document.createElement('div'); lab.className='eyebrow'; lab.textContent=o[1];
    const seg=document.createElement('div'); seg.className='tabs '+(o[2].length===3?'three':'two');
    o[2].forEach(c=>{
      const b=document.createElement('button'); b.type='button'; b.className='tab'; b.id=pre+o[0]+c[0];
      b.setAttribute('data-k',o[0]); b.setAttribute('data-v',c[0]); b.textContent=c[1];
      b.addEventListener('click',()=>setOpt(o[0],c[0]));
      seg.appendChild(b);
    });
    row.append(lab,seg);
    // a phone on silent mutes the page's sound whatever this says
    if(o[0]==='sound'){const n=document.createElement('div'); n.className='fine'; n.textContent='Silent mode on the phone mutes it'; row.appendChild(n);}
    // the pixel density the race is drawn at now, kept up to date by resize()
    if(o[0]==='pic'){const n=document.createElement('div'); n.className='fine qnow'; row.appendChild(n);}
    box.appendChild(row);
  }
}
function refreshSetup(){
  const t=gmode==='tour', live=t&&tourLive();
  const dr=gmode==='drag';
  el.modeS.setAttribute('aria-pressed',String(gmode==='single')); el.modeT.setAttribute('aria-pressed',String(t)); el.modeD.setAttribute('aria-pressed',String(dr)); el.modeI.setAttribute('aria-pressed',String(gmode==='items')); el.modeC.setAttribute('aria-pressed',String(gmode==='crates'));
  el.tabS.textContent=t?'Stops':'Site'; el.tabS.disabled=dr;
  el.go.textContent=dr&&HX.on?'Line up against '+dragRival().name:dr?(ladder.round?'Run the '+ROUNDS[ladder.round].toLowerCase()+' vs '+RACERS[ladder.opp[ladder.round]].name:'Start the ladder'):gmode==='items'?'Start item race':gmode==='crates'?'Start crate run':!t?'Start race':live?(tour.round%2?'Start moto 2':'Start round '+(tStop()+1)):'Start tour';
  el.quit.hidden=!live||dr||HX.on; el.quit.textContent='Abandon tour'; quitArm=false;
  // from the city the plate is the pits for one thing: a weekend, an open race, a drag run, or the garage with nothing to start
  el.go.hidden=HX.on&&HX.kind==='garage';
  el.startEyebrow.textContent=!HX.on?'Closed course · 10 riders':HX.kind==='garage'?'Tommy\'s Garage · your ski':t?'Race weekend · 10 riders':dr?'Drag strip · you against '+dragRival().name:'Open race · 10 riders';
  syncOpts(); summary(); showTab(tab);
  //<R2 pro pits>
  if(HX.pro) proSetup();
  //</R2>
}
function setMode(m){
  gmode=m; store('mode',m); hudLabels(); document.body.classList.toggle('drag',m==='drag');
  if(m==='tour'&&tourLive()){sel.r=tour.r; sel.c=tour.c;}
  stage(); refreshSetup();
}
function showTab(t){
  if(gmode==='drag'&&t==='s') t='r';
  tab=t;
  for(const k of ['R','C','G','S','H']) el['tab'+k].setAttribute('aria-pressed',String(k.toLowerCase()===t));
  el.rules.hidden=t!=='h'; el.list.hidden=t==='h'||t==='g'; el.garage.hidden=t!=='g';
  if(t==='g'){buildGarage(); el.panel.scrollTop=0; return;}
  el.list.textContent=''; el.list.className='list'+(t==='c'?' craft':''); el.panel.scrollTop=0;
  if(t==='h') return;
  const inTour=gmode==='tour';
  if(t==='s'&&inTour){
    const cur=Math.floor(tour.round/2);
    TOUR.forEach((st,i)=>{
      const s=SITES[st[0]], d=document.createElement('div'); d.className='opt site'+(i===cur?' cur':'');
      const l=document.createElement('span'); l.textContent=s.name;
      const sm=document.createElement('small'); sm.textContent='Round '+(i+1)+(st[1]?' · reverse':'')+' · two motos · '+lapsTxt(s.laps)+' each'; l.appendChild(sm);
      const n=document.createElement('span'); n.className='laps'; n.textContent=i<cur?(tour.hist[i]?ordinal(tour.hist[i])+' overall':'Done'):i===cur?(tour.round%2?'Moto 2 next':'Next'):'';
      d.append(siteIcon(st[0]),l,n); el.list.appendChild(d);
    });
    if(tour.round>0){
      const p=document.createElement('p'); p.className='fine';
      p.textContent='You are '+ordinal(tourOrder().indexOf(tour.r)+1)+' with '+tour.pts[tour.r]+' points.';
      el.list.appendChild(p);
    }
    return;
  }
  if(t==='s'){
    SITES.forEach((s,i)=>{
      //<R2 pro courses>
      if(s.pro) return;                     // the pro tour's courses stay out of free play's picker (S1)
      //</R2>
      const b=document.createElement('button'); b.type='button'; b.className='opt site'; b.id='optS'+i;
      b.setAttribute('aria-pressed',String(i===sel.s));
      const l=document.createElement('span'); l.textContent=s.name;
      const d=document.createElement('small'); d.textContent=s.sub; l.appendChild(d);
      const n=document.createElement('span'); n.className='laps'; n.textContent=lapsTxt(s.laps);
      // the record in this class: the best race and, where there is more than one lap, the best lap
      const r=recLoad(s.id,false);
      if(r){const sm=document.createElement('small'); sm.textContent='Best '+fmt(r.t)+(r.lap>0&&s.laps>1?' · lap '+fmt(r.lap):''); n.appendChild(sm);}
      b.append(siteIcon(i),l,n);
      b.addEventListener('click',()=>{sel.s=i; store('site',i); press('.opt',i); loadSite(i,false); summary();});
      el.list.appendChild(b);
    });
    return;
  }
  const racer=t==='r', items=racer?RACERS:CRAFTS, stats=racer?RSTAT:CSTAT, cur=racer?sel.r:sel.c, locked=(inTour||HX.on)&&tourLive();
  el.list.style.setProperty('--k',String(stats.length));
  if(locked){
    const p=document.createElement('p'); p.className='fine'; p.textContent='Racer and craft are locked until this tour ends.';
    el.list.appendChild(p);
  }
  const head=document.createElement('div'); head.className='cols';
  head.appendChild(document.createElement('span'));
  for(const st of stats){const s=document.createElement('span'); s.textContent=st[1]; head.appendChild(s);}
  el.list.appendChild(head);
  items.forEach((it,i)=>{
    const b=document.createElement('button'); b.type='button'; b.className='opt'; b.id='opt'+t.toUpperCase()+i;
    b.setAttribute('aria-pressed',String(i===cur)); b.disabled=locked;
    const nm=document.createElement('span'); nm.className='nm';
    if(racer){const sw=document.createElement('i'); sw.className='sw'; sw.style.background=it.hull; nm.appendChild(sw);}
    else nm.appendChild(craftIcon(it.sh));
    nm.appendChild(document.createTextNode(it.name));
    b.appendChild(nm);
    for(const st of stats) b.appendChild(miniBar(it[st[0]],st[2],st[3]));
    b.addEventListener('click',()=>{
      if(racer){sel.r=i; store(PKEY('racer'),i);}else{sel.c=i; store(PKEY('craft'),i);}
      press('.opt',i); summary(); if(mode==='idle') reset();
    });
    el.list.appendChild(b);
  });
  if(!racer){
    // paint for your own hull; the first dab keeps the racer's own colours
    const row=document.createElement('div'); row.className='paint';
    const lab=document.createElement('span'); lab.className='eyebrow'; lab.textContent='Paint'; row.appendChild(lab);
    for(let i=-1;i<PAINTS.length;i++){
      const d=document.createElement('button'); d.type='button'; d.className='dab'; d.id='paint'+(i+1);
      d.setAttribute('aria-pressed',String(i===sel.paint));
      if(i<0){d.textContent='Own'; d.setAttribute('aria-label','Racer colours');}
      else{d.style.background=PAINTS[i]; d.setAttribute('aria-label','Paint '+(i+1));}
      d.addEventListener('click',()=>{sel.paint=i; store(PKEY('paint'),i); press('.dab',i+1); if(mode==='idle') reset();});
      row.appendChild(d);
    }
    el.list.appendChild(row);
  }
}

// ---------- sound ----------
// How many cylinders each craft's engine has. A four-stroke fires on half its cylinders each turn, so at the same revs the
// Yamaha and Kawasaki fours sound a third higher than the Sea-Doo threes. Only the sound reads this, so it lives here, not in CRAFTS.
const CYL={'Sea-Doo 325':3,'Sea-Doo 350':3,'Yamaha GP1800':4,'Yamaha FX SVHO':4,'Kawasaki Ultra':4};
// Out of the water the engine flares at once: the note jumps this much (one and a half semitones) on top of the slower rise in
// rpm that core.js models, and the sound brightens and roughens with it.
const AIR_REV=Math.pow(2,1.5/12);
// Levels, set from offline renders through a model of a phone speaker (nothing much under 300 Hz) and still to be judged by ear on
// Dustin's phone. The engine plays at ENG_G idling and ENG_THR more at full throttle. WATER_G is the hull's hiss at top speed on
// flat water, as it was before the engine was made louder, so it now sits well under the engine. CUE_G turns up every note the race
// plays (blip: the countdown, the lap and flag notes, a clean buoy, the arcade's, the fanfares, the siren). Those notes were set
// against an engine about 16 dB quieter on a phone; left alone, a lap note is 17 dB under this one and the countdown is under the
// idling engine. At 2.5 a lap note is about 9 dB under the racing engine and the countdown 4 dB over the idling one.
const ENG_G=.2, ENG_THR=.1, WATER_G=.06, CUE_G=2.5;
function audioInit(){
  if(snd.ac||opt.sound!=='on') return;
  // On an iPhone this states what Web Audio does there anyway: it plays alongside the player's music and the silent switch mutes it.
  try{if(navigator.audioSession) navigator.audioSession.type='ambient';}catch(e){}
  try{
    const AC=window.AudioContext||window.webkitAudioContext, ac=new AC();
    // Everything leaves through a compressor, so the race can play loud on a phone speaker and a splash or a fanfare on top of the
    // engine is held down instead of clipping. The compressor also adds some make-up gain of its own.
    const master=ac.createGain(), comp=ac.createDynamicsCompressor();
    master.gain.value=.8; comp.threshold.value=-18; comp.knee.value=8; comp.ratio.value=4; comp.attack.value=.004; comp.release.value=.2;
    master.connect(comp); comp.connect(ac.destination);
    // The engine's level and the water's. They are made straight after the master, so a check that reads the context's gains in
    // the order they were made still finds them second and third.
    const eg=ac.createGain(), wg=ac.createGain(); eg.gain.value=0; wg.gain.value=0;
    // The engine: a sawtooth at the firing rate and a quieter square a hair above it, so the two beat slowly. Nothing plays below
    // the firing rate, where a phone speaker plays almost nothing. A soft clipper (tanh) then adds the upper harmonics that carry
    // the note on a phone, more of them the harder it is driven, so throttle and air make it bark. Last, a resonant low-pass that
    // opens with the revs, and a lift round 1.1 kHz, where a phone speaker is at its best.
    const o1=ac.createOscillator(), o2=ac.createOscillator(), g2=ac.createGain(), drive=ac.createGain(), clip=ac.createWaveShaper();
    const lp=ac.createBiquadFilter(), pk=ac.createBiquadFilter(), curve=new Float32Array(1024);
    for(let i=0;i<1024;i++) curve[i]=Math.tanh(2*(i/511.5-1))/Math.tanh(2);
    o1.type='sawtooth'; o2.type='square'; g2.gain.value=.35; drive.gain.value=.6; clip.curve=curve; clip.oversample='2x';
    lp.type='lowpass'; lp.frequency.value=1000; lp.Q.value=2;
    pk.type='peaking'; pk.frequency.value=1100; pk.Q.value=.8; pk.gain.value=6;
    o1.connect(drive); o2.connect(g2); g2.connect(drive); drive.connect(clip); clip.connect(lp); lp.connect(pk); pk.connect(eg);
    eg.connect(master); o1.start(); o2.start();
    // A second of noise: the hiss of the hull on the water, and every splash, knock and scrape (hit) plays a piece of it.
    const len=ac.sampleRate, buf=ac.createBuffer(1,len,ac.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    const ns=ac.createBufferSource(); ns.buffer=buf; ns.loop=true;
    const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1800; bp.Q.value=.6;
    ns.connect(bp); bp.connect(wg); wg.connect(master); ns.start();
    snd.ac=ac; snd.master=master; snd.buf=buf; snd.o1=o1; snd.o2=o2; snd.drive=drive; snd.lp=lp; snd.eg=eg; snd.wg=wg;
  }catch(e){snd.ac=null;}
}
// iOS stops a page's sound for a call, Siri, the app switcher or a lock, and lets it start again only inside a tap. So the race
// wakes its sound at every start, at Resume, and on any lifted finger or key while the city is not on screen.
function audioWake(){
  const ac=snd.ac;
  if(!ac||opt.sound!=='on'||window.CITYON||ac.state==='running') return;
  try{const p=ac.resume(); if(p&&p.catch) p.catch(()=>{});}catch(e){}
}
// The city has the screen: the race's sound stops there, and the next start wakes it. Results and pause keep it, for the fanfare.
// The engine and the water are set to nothing first, or a later wake would start with a burst of the last race's engine.
function audioSleep(){
  const ac=snd.ac;
  if(!ac) return;
  try{const t=ac.currentTime; snd.eg.gain.setValueAtTime(0,t); snd.wg.gain.setValueAtTime(0,t);}catch(e){}
  // It is suspended whatever state it reports. The tap that brings the city back has already asked for a resume on its lifted
  // finger, and that resume is still on its way, so the context reads 'suspended' here and would start running under the city.
  // On an iPhone an interrupted context would also start again by itself once the interruption ends.
  if(ac.state==='closed') return;
  try{const p=ac.suspend(); if(p&&p.catch) p.catch(()=>{});}catch(e){}
}
// How slowly (time constants in seconds) the engine fades. ROLL_OUT is for the engine and the water once the results plate is up
// after the flag: at .25 a cruising engine (gain about .23) is below .001 about 1.4 s after the plate. CUT is for a pause, a
// hidden page or Sound turned off: at .04 a full-throttle engine (.3) is below .001 in under a quarter of a second. Both were
// shortened when the engine was made louder, so it is gone as soon after the plate or a pause as the quieter one was.
const ROLL_OUT=.25, CUT=.04;
function audioFrame(){
  if(!snd.ac) return;
  try{
    // The ski still runs after the flag (cruising, or the win donut), so the engine plays on until the results plate shows,
    // then rolls away. A pause, a hidden page or Sound turned off silence it at once.
    const live=opt.sound==='on'&&!paused&&!document.hidden&&(mode==='race'||mode==='count'||(mode==='done'&&resAt>0));
    const roll=!live&&mode==='done'&&opt.sound==='on'&&!document.hidden;
    const t=snd.ac.currentTime, air=pl.air>0, f=pl.rpm/60*(CYL[pl.craft]||3)/2*(air?AIR_REV:1);
    snd.o1.frequency.setTargetAtTime(f,t,.04); snd.o2.frequency.setTargetAtTime(f*1.003,t,.04);
    // more throttle drives the clipper harder and opens the filter with the revs; in the air both go further
    snd.drive.gain.setTargetAtTime(.6+1.2*pl.thr+(air?.5:0),t,.05);
    snd.lp.frequency.setTargetAtTime((600+pl.rpm*.25)*(air?1.4:1),t,.05);
    snd.eg.gain.setTargetAtTime(live?ENG_G+ENG_THR*pl.thr:0,t,roll?ROLL_OUT:live?.06:CUT);
    // The hull's hiss stops within a few hundredths of a second of leaving the water, and comes back on landing.
    snd.wg.gain.setTargetAtTime(live&&!air?WATER_G*Math.min(1,pl.v/VMAX)*(1+pl.rough):0,t,roll?ROLL_OUT:air?.02:.1);
    // Supercharger bypass chirp on sharp off-throttle lift or airborne unload off a wave crest
    if(live&&(!snd.bovT||t-snd.bovT>.55)){
      if((snd.prevThr>.72&&pl.thr<.28&&pl.rpm>5000)||(!snd.prevAir&&air&&pl.v>145)){
        snd.bovT=t; bovChirp();
      }
    }
    snd.prevThr=pl.thr; snd.prevAir=air;
  }catch(e){}
}
// Supercharger blow-off valve flutter/chirp on boost release
function bovChirp(){
  if(!snd.ac||opt.sound!=='on') return;
  hit({f:2600,q:4.5,g:.22,att:.005,dec:.095,f0:1750,f1:980,sw:.075,sg:.045});
}
// One note: vol is its level among the race's notes, before CUE_G.
function blip(freq,dur,type,vol){
  if(!snd.ac||opt.sound!=='on') return;
  try{
    const ac=snd.ac, t=ac.currentTime, o=ac.createOscillator(), g=ac.createGain();
    o.type=type||'sine'; o.frequency.value=freq;
    g.gain.setValueAtTime((vol||.2)*CUE_G,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g); g.connect(snd.master); o.start(t); o.stop(t+dur+.02);
  }catch(e){}
}
// One splash, knock or scrape: a piece of the stored noise from a random place in it, through a band-pass at f (Q q), rising to
// gain g in att seconds and dying away over dec, panned when pan is given (-1 left to 1 right). With f0 it also plays a sine that
// falls from f0 to f1 Hz over sw seconds at gain sg, for the body of a knock. Every source is stopped when its sound is over.
function hit(o){
  if(!snd.ac||opt.sound!=='on') return;
  try{
    const ac=snd.ac, t=ac.currentTime, att=o.att||.004;
    let out=snd.master;
    if(o.pan&&ac.createStereoPanner){const p=ac.createStereoPanner(); p.pan.value=clamp(o.pan,-1,1); p.connect(out); out=p;}
    if(o.g>0){
      const s=ac.createBufferSource(), b=ac.createBiquadFilter(), g=ac.createGain(), end=t+att+o.dec;
      s.buffer=snd.buf; s.loop=true; b.type='bandpass'; b.frequency.value=o.f; b.Q.value=o.q||1;
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(o.g,t+att); g.gain.exponentialRampToValueAtTime(.001,end);
      s.connect(b); b.connect(g); g.connect(out); s.start(t,Math.random()*.9); s.stop(end+.02);
    }
    if(o.f0&&o.sg>0){
      const w=ac.createOscillator(), g=ac.createGain(), end=t+o.sw+.04;
      w.type='sine'; w.frequency.setValueAtTime(o.f0,t); w.frequency.exponentialRampToValueAtTime(o.f1,t+o.sw);
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(o.sg,t+.004); g.gain.exponentialRampToValueAtTime(.001,end);
      w.connect(g); g.connect(out); w.start(t); w.stop(end+.02);
    }
  }catch(e){}
}
// A landing. pl.land says how hard the hull came down: about 23 is a typical landing, over 40 a big one (about one in five).
// The splash grows and lasts longer with it; only a big landing adds the low slap of the hull coming down flat, or the slaps
// would come every few seconds on rough water. SPLASH_G is set from an offline render through a phone-speaker model: a typical
// landing about 11 dB under the engine, a big one within about 6 dB of it. Dustin's ear on his phone has the last word.
const SPLASH_G=1.1, SLAP_G=.3;
function splash(land){
  if(typeof spawnSpray==='function') spawnSpray(clamp(Math.round(land/8),2,8));
  const k=clamp(land/40,.3,1.5);
  hit({f:900,q:.7,g:SPLASH_G*k,att:.006,dec:.18+.004*land,f0:land>40?190:0,f1:70,sw:.09,sg:SLAP_G*Math.min(1,k)});
}
// A turn buoy or a bank: a hollow knock, a falling note with some noise on it. A ski against the player's is a contact instead.
const BONK_G=2.5, BONK_TONE=.6;
function bonk(){hit({f:600,q:1,g:BONK_G,att:.003,dec:.14,f0:240,f1:150,sw:.08,sg:BONK_TONE});}
// Another ski against the player's: a short scrape and a knock, from the side it is on (at most .6 of the way to one ear, so both
// still hear it). A rub that goes on repeats it about four times a second, so a repeat is the scrape alone, and quieter.
const RUB_G=1.4, RUB_TONE=.8;
function rub(pan,again){hit({f:1500,q:1,g:again?RUB_G*.5:RUB_G,att:.003,dec:.06,pan,f0:again?0:250,f1:220,sw:.04,sg:RUB_TONE});}
// What the player's ski runs into, checked on every step of a race; it shakes the view even with the sound off.
// A contact is another ski within TOUCH_R that is still closing on the player at TOUCH_V or more, the closing speed collide() in
// core.js counts as a contact, heard at most every TOUCH_GAP seconds (core.js counts one at most every quarter second too).
// A buoy or a bank sets pl.bump to .3, which then counts down: the knock plays on the step it rises, not on every step it is
// high. A ski that close is a contact rather than a buoy, and a ram in a run from the law already has its own sound (run.js), so
// neither plays a knock; nothing plays for TOUCH_AGAIN seconds after a ram.
const TOUCH_R=36, TOUCH_V=50, TOUCH_GAP=.25, TOUCH_AGAIN=.4;
function knockReset(){snd.bump=pl.bump; snd.kt=0; snd.touchT=snd.ramT=-9; snd.ram=wd.run?wd.run.hits:0;}
function knocks(dt){
  snd.kt+=dt;
  if(wd.run&&wd.run.hits!==snd.ram){snd.ram=wd.run.hits; snd.ramT=snd.kt;}
  const ram=snd.kt-snd.ramT<TOUCH_AGAIN;
  let o=null, od=1e9, touch=false;
  for(const s of skis) if(s!==pl){const d=Math.hypot(s.x-pl.x,s.y-pl.y); if(d<od){od=d; o=s;}}
  if(o&&od<TOUCH_R){
    const dx=o.x-pl.x, dy=o.y-pl.y, cl=-((o.vx-pl.vx)*dx+(o.vy-pl.vy)*dy)/(od||1);
    if(cl>=TOUCH_V&&snd.kt-snd.touchT>=TOUCH_GAP){
      const again=snd.kt-snd.touchT<TOUCH_AGAIN, side=(dy*Math.cos(pl.h)-dx*Math.sin(pl.h))/(od||1);
      touch=true; snd.touchT=snd.kt;
      if(!ram) rub(clamp(side,-1,1)*.6,again);
      if(!calm) shake=Math.max(shake,1.2);
    }
  }
  if(pl.bump>snd.bump+.01&&pl.bump>.27){
    shake=Math.max(shake,2.2);
    if(!touch&&od>=TOUCH_R&&!ram) bonk();
  }
  snd.bump=pl.bump;
}
// the white flag: two short high notes 150 ms apart
function whiteFlag(){blip(990,.1,'square',.1); setTimeout(()=>blip(990,.1,'square',.1),150);}

// ---------- the picture quality governor ----------
// The local day number, so a level the governor settled on is used only on the day it was found.
function qDay(){const d=new Date(); return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);}
function qMed(a){const b=a.slice().sort((x,y)=>x-y); return b[b.length>>1];}
// The top level is 3 in 3D (the screen's full pixel density) and 2 on the flat view.
function qTop(){return G.on?3:2;}
// The pixel density a level draws at on this screen: never more than the screen's own.
function qDpr(q){return Math.min(q>2?3:q>1?2:q?1.5:G.on?1:1.1,window.devicePixelRatio||1);}
// The level a step down goes to: the next one down that draws less. On a 2x screen levels 3 and 2 both draw at 2x, so a trial of
// that step could never show a gain and the phone would never get below 2x; the step goes straight to 1.5x. On the flat view a step
// below level 2 also drops the moving ripples. -1 when no lower level draws less, as on a 1x screen in 3D.
function qNext(){
  for(let q=QUAL-1;q>=0;q--) if(qDpr(q)<qDpr(QUAL)||(!G.on&&QUAL>1&&q<2)) return q;
  return -1;
}
// A level the governor kept is saved with its day (o18.q in 3D, o18.q2 on the flat view), so one slow day, or a phone stuck by an
// older version (o17.q, o8.q), does not keep the picture soft for good. On Sharp, or with nothing saved today, it is the top level.
function qLoad(){
  const top=qTop(), v=String(load(PKEY(G.on?'o18.q':'o18.q2'))||'').split(','), q=parseInt(v[0],10);
  return opt.pic!=='sharp'&&+v[1]===qDay()&&q>=0&&q<=top?q:top;
}
//<R2 pro quality> a level kept during the pro season is saved under the tour's key, not free play's
function qSave(){store(PKEY(G.on?'o18.q':'o18.q2'),QUAL+','+qDay());}
//</R2>
// forgets any step on trial and the frames seen so far, and waits a moment before sampling again
function qReset(){qRing=[]; qProbe=null; qHold=0; slowT=0; ftAvg=.016; calmT=Math.max(calmT,.7);}
// Called once a frame with raw, the frame's time as the race uses it (at most .1 s), and gap, the time since the last frame (at
// most 5 s), which the trial compares: raw would hide whether a step down helped a device slower than ten frames a second, and
// one long gap, such as a page coming back from the background, cannot move a median. It never steps up on its own, in a race
// or out of one: a level is only raised to undo its own step down that did not help.
function govern(raw,gap){
  // No samples while skis are being painted: handing a finished ski to the screen can cost a frame, which says nothing about the device.
  if(G.skinBusy) calmT=Math.max(calmT,.5);
  if(paused||opt.pic==='sharp') return;
  if(qHold>0) qHold-=raw;
  if(calmT>0){calmT-=raw; return;}               // a course that has just loaded is still painting its tiles: not a fair sample
  qRing.push(gap); if(qRing.length>Q_N) qRing.shift();
  if(qProbe){
    // a step on trial is judged once Q_N frames have been seen at the lower level
    if(qRing.length<Q_N) return;
    if(qMed(qRing)>qProbe.med*Q_GAIN){QUAL=qProbe.from; qHold=Q_HOLD; calmT=.7; resize();}
    else qSave();
    qProbe=null; qRing=[]; slowT=0; ftAvg=.016;
    return;
  }
  ftAvg+=(raw-ftAvg)*.05;
  if(QUAL<1||qHold>0){slowT=0; return;}
  slowT=ftAvg>(mode==='race'?.022:.02)?slowT+raw:0;
  if(slowT>1.1){
    const q=qNext(); slowT=0; ftAvg=.016;
    if(q<0) return;                                // nothing lower draws less, so there is nothing to try
    qProbe={from:QUAL,med:qMed(qRing)}; qRing=[]; QUAL=q; calmT=.7; resize();
  }
}

// ---------- helmet-visor water spray droplets (3D racing overlay, off when reduced motion / calm is on) ----------
const SPRAY=[];
function spawnSpray(n){
  if(!G.on||calm||mode!=='race') return;
  for(let i=0;i<n;i++){
    if(SPRAY.length>=28) SPRAY.shift();
    const edge=Math.random()<.5?Math.random()*.28:1-Math.random()*.28;
    SPRAY.push({
      x:edge*W,
      y:(.16+Math.random()*.64)*H,
      r:2.2+Math.random()*4.2,
      vy:14+Math.random()*26,
      life:1.1+Math.random()*.8,
      max:1.9
    });
  }
}
function sprayOverlay(dt){
  if(!G.on||calm||mode!=='race'){SPRAY.length=0; return;}
  // Subtle carving spray when leaning hard at speed or trailing closely behind a rival's wake
  if(pl.air<=0&&pl.v>155&&Math.abs(pl.steer)>.68&&Math.random()<dt*4.5) spawnSpray(1);
  if(!SPRAY.length) return;
  ctx.save();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  for(let i=SPRAY.length-1;i>=0;i--){
    const d=SPRAY[i];
    d.life-=dt;
    if(d.life<=0){SPRAY.splice(i,1); continue;}
    d.y+=d.vy*dt;
    const a=clamp(d.life/d.max,.05,1)*.34;
    ctx.fillStyle=`rgba(218,246,255,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(d.x,d.y,d.r*.78,d.r*1.28,0,0,TAU); ctx.fill();
    ctx.fillStyle=`rgba(255,255,255,${(a*1.15).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(d.x-d.r*.22,d.y-d.r*.32,d.r*.28,0,TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- loop and listeners ----------
let last=0;
function frame(ts){
  if(window.CITYON){last=ts; requestAnimationFrame(frame); return;}          // nothing runs or draws while the city is on screen
  const dt=(ts-last)/1000, raw=Math.min(.1,dt||.016); last=ts;
  if(typeof PIN!=='undefined'&&PIN.open){requestAnimationFrame(frame); return;}
  if(typeof HUB!=='undefined'&&HUB.on){hub3Frame(raw); if(typeof pinTick==='function') pinTick(raw); requestAnimationFrame(frame); return;}
  // A device that cannot hold the frame rate loses the moving shimmer and some sharpness, a step at a time, if a step helps.
  // This is watched from the setup screen on, so the picture has usually settled before the first race.
  govern(raw,Math.min(5,dt||.016));
  if(!paused){
    // the race always advances in the same small steps, so the ski handles the same at any frame rate
    acc+=raw; let n=0;
    while(acc>=STEP&&n<12){update(STEP); acc-=STEP; n++;}
    if(acc>=STEP) acc=0;
    audioFrame();
  }
  if(G.on) render3(); else render();
  if(G.on&&!paused) sprayOverlay(raw);
  if(gmode==='drag'&&mode!=='idle') dragOverlay();
  if(isArc()&&mode!=='idle') arcadeOverlay();
  if(gmode==='run'&&mode!=='idle') runOverlay();
  if(typeof pinTick==='function') pinTick(raw);
  requestAnimationFrame(frame);
}
function key(e,d){
  if(window.CITYON) return;
  //<R2 keys>
  // The creation turntable is behind a form: no key is the racing's while it is up. And a key typed into a field or a
  // list anywhere is that field's, never the ski's (the story's fields are in a shadow root, so the event's path is read).
  if(HX.kind==='preview') return;
  {const cp=e.composedPath?e.composedPath():null, t=cp&&cp.length?cp[0]:e.target; if(t&&t.nodeType===1&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable)) return;}
  if(typeof HUB!=='undefined'&&HUB.on){hub3Key(e,d); return;}
  //</R2>
  const k=e.key;
  if(k==='ArrowLeft'||k==='a'||k==='A'){keys.left=d; if(d) lastSide=-1;}
  else if(k==='ArrowRight'||k==='d'||k==='D'){keys.right=d; if(d) lastSide=1;}
  else if(k==='ArrowDown'||k==='s'||k==='S') keys.lift=d;
  else if(gmode==='items'&&(k==='ArrowUp'||k==='w'||k==='W'||k===' ')){if(d&&!e.repeat&&mode==='race') useItem(pl); if(mode==='race'||mode==='count'){e.preventDefault(); return;}}
  else if(k==='ArrowUp'||k==='w'||k==='W'||(k===' '&&gmode==='drag'&&(mode==='count'||mode==='race'))){if(d&&!e.repeat&&!keys.gas){taps++; ST.tap=null;} keys.gas=d;}
  else if(d&&(k==='v'||k==='V')&&(mode==='race'||mode==='count')){opt.cam=opt.cam==='helmet'?'chase':'helmet'; store('o8.cam',opt.cam); flash(opt.cam==='helmet'?'Helmet cam':'Chase cam','',700); return;}
  else if(d&&(k==='p'||k==='P'||k==='Escape')){if(paused) resumeGame(); else pauseGame(); return;}
  else if(d&&(k===' '||k==='Enter')){
    if(e.target&&e.target.tagName==='BUTTON') return;
    if(mode==='podium'){e.preventDefault(); endCeremony();}
    else if(mode==='idle'&&el.go.hidden) return;
    else if(mode==='idle'||mode==='done'){e.preventDefault(); if(mode==='done'&&resAction) resAction(); else startCountdown();}
    return;
  }else return;
  e.preventDefault();
}
window.addEventListener('keydown',e=>key(e,true));
window.addEventListener('keyup',e=>key(e,false));
window.addEventListener('blur',()=>{
  keys.left=keys.right=keys.lift=keys.gas=false; ptrs.clear(); stick=null; ST.id=null;
  if(typeof HUB!=='undefined'){HUB.keys={w:0,s:0,a:0,d:0,run:0}; HUB.stick={x:0,y:0,run:false}; HUB.drag=null;}
});
// A hidden page stops drawing frames, so the sound is set silent here: the ski after the flag would otherwise keep its engine going.
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(typeof HUB!=='undefined'){HUB.keys={w:0,s:0,a:0,d:0,run:0}; HUB.stick={x:0,y:0,run:false}; HUB.drag=null;}
    pauseGame(); audioFrame();
  }
});
// A lifted finger or a key is a tap iOS accepts for starting sound again (a finger going down is not), wherever it lands.
for(const t of ['pointerup','touchend','keydown']) window.addEventListener(t,audioWake,{capture:true,passive:true});
cv.addEventListener('pointerdown',e=>{
  if(typeof HUB!=='undefined'&&HUB.on){
    HUB.drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:0};
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
    e.preventDefault(); return;
  }
  if(gmode==='items'&&mode==='race'){const b=itemBtn(); if(Math.hypot(e.clientX-b.x,e.clientY-b.y)<b.r+10){useItem(pl); e.preventDefault(); return;}}
  if(mode==='race'||mode==='count'){
    taps++; ST.tap=e.pointerId;
    if(opt.ctrl==='slide'&&!stick) stick={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX};
    else{ptrs.set(e.pointerId,e.clientX); lastSide=e.clientX<W/2?-1:1;}
  }
  try{cv.setPointerCapture(e.pointerId);}catch(err){}
  e.preventDefault();
});
cv.addEventListener('pointermove',e=>{
  if(typeof HUB!=='undefined'&&HUB.on&&HUB.drag&&e.pointerId===HUB.drag.id){
    const dx=e.clientX-HUB.drag.x, dy=e.clientY-HUB.drag.y;
    HUB.drag.moved=Math.max(HUB.drag.moved,Math.hypot(e.clientX-HUB.drag.sx,e.clientY-HUB.drag.sy));
    hub3Orbit(dx,dy); HUB.drag.x=e.clientX; HUB.drag.y=e.clientY; return;
  }
  if(stick&&e.pointerId===stick.id){
    stick.x=e.clientX;
    // the track follows a thumb that slides past its end, so coming back steers at once
    const R=(SLIDE[opt.feel]||SLIDE.mid)+5, dx=stick.x-stick.ox;
    if(dx>R) stick.ox=stick.x-R; else if(dx<-R) stick.ox=stick.x+R;
  }else if(ptrs.has(e.pointerId)) ptrs.set(e.pointerId,e.clientX);
});
for(const t of ['pointerup','pointercancel','lostpointercapture']) cv.addEventListener(t,e=>{
  if(typeof HUB!=='undefined'&&HUB.drag&&e.pointerId===HUB.drag.id){
    const d=HUB.drag; HUB.drag=null;
    if(t==='pointerup'&&HUB.on&&d.moved<8&&typeof hub3Tap==='function') hub3Tap(e.clientX,e.clientY);
  }
  if(stick&&e.pointerId===stick.id) stick=null;
  if(e.pointerId===ST.id) ST.id=null;
  ptrs.delete(e.pointerId);
});
cv.addEventListener('wheel',e=>{
  if(typeof HUB!=='undefined'&&HUB.on&&typeof hub3Zoom==='function'){hub3Zoom(e.deltaY); e.preventDefault();}
},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
el.go.addEventListener('click',startCountdown);
el.again.addEventListener('click',()=>resAction());
el.swap.addEventListener('click',backToSetup);
el.podBtn.addEventListener('click',racePodium);
el.cerGo.addEventListener('click',endCeremony);
el.pauseBtn.addEventListener('click',pauseGame);
el.resume.addEventListener('click',resumeGame);
el.restart.addEventListener('click',startCountdown);
el.toSetup.addEventListener('click',()=>{if(HX.on) hsRetire(); else backToSetup();});
// from free play the button goes to the city; from the city's pits it goes back to it
el.toCity.addEventListener('click',()=>{if(HX.on) hsExit(); else if(window.CITY) window.CITY.enter();});
el.modeS.addEventListener('click',()=>setMode('single'));
el.modeT.addEventListener('click',()=>setMode('tour'));
el.modeD.addEventListener('click',()=>setMode('drag'));
el.modeI.addEventListener('click',()=>setMode('items'));
el.modeC.addEventListener('click',()=>setMode('crates'));
el.quit.addEventListener('click',()=>{
  if(!quitArm){quitArm=true; el.quit.textContent='Tap again to abandon'; return;}
  tour=freshTour(); saveTour(); stage(); refreshSetup();
});
for(const k of ['r','c','g','s','h']) el['tab'+k.toUpperCase()].addEventListener('click',()=>showTab(k));
for(const r of RIV) $('rv'+r).addEventListener('click',()=>{
  riv=r; if(!HX.on) store('o10.riv',r); syncOpts(); if(mode==='idle') reset();
});
window.addEventListener('resize',resize);

//<R2 pro season>
// ---------- the pro season ----------
// Holeshot: Plate One's racing (docs/tour/tech.md 3.2 to 3.5): a season of nine stops for a field of twelve, reached only
// from the story through window.HS (bridge.js). It has its own save, pro.ptour1, and never reads or writes free play's
// tour, garage or settings. A weekend is split across visits: a moto is ridden and booked, the story plays, and the story
// opens the next. The racing pays no purse and holds no ceremony here: the story does both.
// The player rides in slot HX.me (ri 9) as ME, a display override that never changes RACERS. In pro every ski is the class
// build (all parts at level 3, no setup, no wear); what the story adds comes as edge, under the one cap.
const PRO_N=RIDERS.length, ME_TAKEN=[116,3,27,114,88,31,45,96,46,11,7];
// The default racer is Dustin Charrier #40 on his own Miami ski. model 'miami' is a hook for r3.js (R6): the player's ski
// then carries base 'models/ski-miami/' and stamp:true, which asks for that model with its own texture kept and only the
// plates and the name stamped on. Until R6 reads it, the ski is painted in the hull and trim colours like any other.
const ME_DEFAULT={name:'Dustin',full:'Dustin Charrier',num:40,hull:'#1f5fd6',trim:'#ffc62a',slash:null,plate:null,gear:null,craft:0,model:'miami'};
let ME=Object.assign({},ME_DEFAULT), pro=null, PT=null;
// Every name in pro goes through these: the player's own for their slot, the rider's for the rest.
function who(ri){return HX.pro&&ri===HX.me?ME.full:(RIDERS[ri]||RIDERS[0]).full;}
function whoShort(ri){return HX.pro&&ri===HX.me?ME.name:(RIDERS[ri]||RIDERS[0]).name;}
// A racer spec checked: a name, a number from 2 to 199 that nobody in the field carries (1 is the champion's, lax lets it
// through for a saved racer), colours as #rrggbb. Returns {ok, me} or {ok:false, err}.
function meCheck(q,lax){
  if(!q||typeof q!=='object') return {ok:false,err:'name'};
  const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;
  const txt=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
  const full=txt(q.full||q.name,32), name=txt(q.name,14)||full.split(' ')[0].slice(0,14);
  if(!full||!name) return {ok:false,err:'name'};
  const num=+q.num;
  if(num!==Math.floor(num)||!((num>=2&&num<=199&&ME_TAKEN.indexOf(num)<0)||(lax&&num===1))) return {ok:false,err:'num'};
  const hull=hex(q.hull), trim=hex(q.trim);
  if(!hull||!trim) return {ok:false,err:'colour'};
  const slash=hex(q.slash), plate=hex(q.plate), gear=Array.isArray(q.gear)&&hex(q.gear[0])&&hex(q.gear[1])?[hex(q.gear[0]),hex(q.gear[1])]:null;
  const stock=hull===ME_DEFAULT.hull&&trim===ME_DEFAULT.trim&&!slash&&!plate;
  const modelOk=v=>v==='miami'||v==='apex'||v==='viper';
  const me={name,full,num,hull,trim,slash,plate,gear,craft:q.craft>=0&&q.craft<CRAFTS.length?q.craft|0:0,model:modelOk(q.model)?q.model:(q.model===undefined&&stock)?'miami':null};
  if(q.avatar&&/^(m1|f1|m2|f2)$/.test(q.avatar)) me.avatar=q.avatar;
  if(q.wrap&&/^(slash|check|wave|split)$/.test(q.wrap)) me.wrap=q.wrap;
  if(q.num0>=2&&q.num0<=199) me.num0=q.num0|0;
  return {ok:true,me};
}
function saveMe(){store(HX.prefix+'racer',JSON.stringify(ME));}
function loadMe(){
  ME=Object.assign({},ME_DEFAULT);
  try{const r=meCheck(JSON.parse(load(HX.prefix+'racer')),true); if(r.ok) ME=r.me;}catch(e){}
}
// The class build for every craft, with the story's wallet behind its cash. It is never saved.
function proGarage(){
  const g={cls:CLASSES.length-1,crafts:{}};
  Object.defineProperty(g,'cash',{get(){return HX.wget();},set(v){HX.wset(v);}});
  CRAFTS.forEach((c,i)=>{g.crafts[i]={p:PARTS.map(()=>3),s:TUNE.map(()=>0),w:WEAR.map(()=>100),d:DRAG_PARTS.map(()=>0)};});
  return g;
}
// the player's ski in pro: the class build with the story's edge on top, turn and launch
function proMod(){const m=playerMod(); m.launch*=HX.launch; return m;}

// The save. stop: the next stop in PRO_TOUR; m: the next moto of it, Crown motos first where a stop has them. pts: the
// series; wk and mo: this stop's moto points and finishing orders; ox: who was out of each moto booked at this stop (-1
// for nobody); crown: the Crown table of a stop that has one; grid: qualifying, {stop, ord, times}; hist: a record per
// stop done; rep: the last eight reports, each with its seq; live: a moto under way, so a page killed in one can be told
// (S6); fl: what this stop has seen that keeps Auto still (a throw band, a forfeit, a retirement, a skip); seed: this
// season's lots.
const z12=()=>RIDERS.map(()=>0);
function freshPro(){
  return {v:1,stop:0,m:0,r:HX.me,c:ME.craft|0,pts:z12(),wk:z12(),mo:[],ox:[],crown:{pts:z12(),mo:[]},grid:null,hist:[],seq:0,rep:[],live:null,fl:{},
    seed:(Math.random()*1e6)|0,crownRes:null,pb:{}};
}
function savePro(){if(pro) store(HX.prefix+'ptour1',JSON.stringify(pro));}
function loadPro(){
  pro=null;
  try{
    const t=JSON.parse(load(HX.prefix+'ptour1')), a12=a=>Array.isArray(a)&&a.length===PRO_N;
    if(t&&t.v===1&&t.stop>=0&&t.stop<=PRO_TOUR.length&&t.m>=0&&a12(t.pts)&&a12(t.wk)&&Array.isArray(t.mo)&&Array.isArray(t.ox)&&t.crown&&a12(t.crown.pts)&&Array.isArray(t.crown.mo)&&
       Array.isArray(t.hist)&&Array.isArray(t.rep)&&t.seq>=0&&t.r===HX.me&&t.c>=0&&t.c<CRAFTS.length&&t.fl&&typeof t.fl==='object'&&
       (t.stop>=PRO_TOUR.length||t.m<proMotos(PRO_TOUR[t.stop]))) pro=t;
  }catch(e){}
  if(!pro) pro=freshPro();
  if(!pro.pb||typeof pro.pb!=='object') pro.pb={};
}
const proDone=()=>pro.stop>=PRO_TOUR.length;
const proT=()=>PRO_TOUR[Math.min(pro.stop,PRO_TOUR.length-1)];
const proMotos=T=>(T.crown|0)+T.motos;
const proCrown=(T,m)=>m<(T.crown|0);
// "Moto 1", "Crown moto 2"; Havasu's points motos are its motos 3 and 4
function proMotoName(T,m){return proCrown(T,m)?'Crown moto '+(m+1):T.motos===1&&!T.crown?'The moto':'Moto '+(m+1);}
// the condition a moto runs in: what the story asked for, else the calendar's
function proCond(){
  let c=HX.cond;
  if(gmode!=='pro') return c||null;
  const T=proT(), k=T.crown|0;
  if(Array.isArray(c)) c=c[pro.m];
  return c||(pro.m<k?(T.crownCond||[])[pro.m]:T.cond[pro.m-k])||null;
}
// The course as this open rides it: a named variant (courses.js), or the story's own chop, swell, zones and night.
function proSite(s){
  if(!HX.on) return s;
  const c=proCond(); let v=s;
  if(typeof c==='string') v=variant(s,c);
  else if(c&&typeof c==='object'){
    v=Object.assign({},s,{cond:typeof c.name==='string'?c.name.slice(0,20):'custom'});
    if(c.chop>=0&&c.chop<=1) v.chop=+c.chop;
    if(c.swell===null||(c.swell&&typeof c.swell==='object')) v.swell=c.swell;
    if(Array.isArray(c.zones)) v.zones=c.zones;
    if(c.night) v.night=true;
  }
  if(HX.night&&!v.night) v=Object.assign({},v,{night:true});
  // a story run on a flat course has its broken water (core.js, RUN_CHOP), so the 3D water and the map show it
  if(gmode==='run'&&runIsPro(HX.run)) v=runSite(v);
  return v;
}
// which course, which way round and how many laps this open runs
function proWhere(){
  const T=proT(), tour=gmode==='pro';
  const id=tour?(HX.site&&HX.site===T.alt?T.alt:T.site):HX.site||(proDone()?PRO_HOME.sites[0]:T.site);
  return {i:Math.max(0,SITES.findIndex(s=>s.id===id)),rev:tour?!!T.rev:HX.rev,laps:tour?T.laps:gmode==='quali'?2:gmode==='duel'?HX.laps||1:HX.laps||2};
}

// Standings: points, then countback (most weekend wins, then most seconds, and so on), then the better place at the latest
// weekend; before any weekend has run, by this season's lots. Never by roster order (GDD 6.1; the rule RA-13 gives free play).
function proOrder(){
  const F=RIDERS.map(()=>PRO_PTS.map(()=>0)), L=pro.hist.length?pro.hist[pro.hist.length-1].ord:null, sd=pro.seed%9973;
  for(const h of pro.hist) h.ord.forEach((ri,i)=>{if(h.series[ri]>0||i<PRO_PTS.length&&h.dns!==ri) F[ri][i]++;});
  const cb=(a,b)=>{for(let k=0;k<PRO_PTS.length;k++) if(F[a][k]!==F[b][k]) return F[b][k]-F[a][k]; return 0;};
  return RIDERS.map((r,i)=>i).sort((a,b)=>pro.pts[b]-pro.pts[a]||cb(a,b)||(L?L.indexOf(a)-L.indexOf(b):hash(a,sd,43)-hash(b,sd,43)));
}
// alive: the points still to be won are at least the gap to the leader
function proStandings(){
  const ord=proOrder(), top=pro.pts[ord[0]], left=PRO_PTS[0]*Math.max(0,PRO_TOUR.length-pro.stop), L=pro.hist.length?pro.hist[pro.hist.length-1]:null;
  return ord.map((ri,i)=>{
    const me=ri===HX.me, q=me?ME:RIDERS[ri]; let wins=0, pods=0;
    for(const h of pro.hist){const p=h.ord.indexOf(ri); if(h.dns===ri) continue; if(p===0) wins++; if(p<3) pods++;}
    return {pos:i+1,ri,id:RIDER_ID[ri],name:q.name,full:q.full,num:q.num,real:!me&&!!RIDER_REAL[ri],me,team:RIDERS[ri].team||'',pts:pro.pts[ri],wins,pods,
      last:L&&L.dns!==ri?L.ord.indexOf(ri)+1:0,gap:top-pro.pts[ri],alive:left>=top-pro.pts[ri]};
  });
}
// The field without the player, in the order a moto nobody watched would have finished: each rider's three ratings added
// up, any form (and Nico's fear in rough water), and luck.
function proLots(o){
  const T=proT(), s0=SITES.find(s=>s.id===T.site), s=proSite(s0), salt=pro.stop*8+pro.m+pro.seed%9973;
  const sc=i=>{
    const r=RIDERS[i], f=Object.assign({top:0,turn:0,launch:0},byRider(o&&o.form,i));
    if(r.fear&&s.chop>=r.fear.chop&&byRider(o&&o.fear,i)!==false) f.turn+=r.fear.turn;
    const c=capForm(f,HX.capMode);
    return r.launch+r.corner+r.chopR+c.top+c.turn+c.launch+hash(i,salt,57)*.3;
  };
  return RIDERS.map((r,i)=>i).filter(i=>i!==pro.r).sort((a,b)=>sc(b)-sc(a));
}
// Where a moto lines up. Crown moto 1 and a stop with no qualifying go by the standings; a stop's first points moto by
// qualifying (or the grid the story gives, or the standings if qualifying never ran); any later moto in the order the one
// before it finished.
function proGridOrder(){
  const T=proT(), k=T.crown|0, m=pro.m, ok=g=>Array.isArray(g)&&g.length===PRO_N&&new Set(g).size===PRO_N&&g.every(i=>i>=0&&i<PRO_N&&i===Math.floor(i));
  if(m>0&&m!==k){const prev=m<k?pro.crown.mo[m-1]:pro.mo[m-k-1]; if(ok(prev)) return prev.slice();}
  if(ok(HX.grid)) return HX.grid.slice();
  if(m===k&&T.grid==='quali'&&pro.grid&&pro.grid.stop===pro.stop&&ok(pro.grid.ord)) return pro.grid.ord.slice();
  return proOrder();
}
// Qualifying for everyone but the player: the course's reference lap, quicker for a better rider and a rider in form, at
// the field's pace, with a little luck (tech.md 3.4). QREF is the winner's lap at pace 1, so the pace term is measured
// from there. t: the player's flying lap, or null. Stored as the grid for the stop's first points moto.
function proQualiGrid(t){
  const T=proT(), q=QREF[site.id]||{}, ref=q[site.cond||'base']||q.base||60, lv=rivalSpec(1).top/rivalSpec(racePace).top, salt=pro.stop+pro.seed%9973;
  const times={};
  RIDERS.forEach((r,i)=>{
    if(i===pro.r) return;
    const f=Object.assign({top:0,turn:0,launch:0},byRider(HX.form,i));
    if(r.fear&&wd.env.chop>=r.fear.chop&&byRider(HX.fear,i)!==false) f.turn+=r.fear.turn;
    const c=capForm(f,HX.capMode);
    times[i]=Math.round(ref*(1-.6*((r.launch+r.corner+r.chopR)/3-1.03))*(1-(c.top+c.turn))*lv*(1+(hash(i,salt,91)*2-1)*.004)*1000)/1000;
  });
  const ord=Object.keys(times).map(Number).sort((a,b)=>times[a]-times[b]);
  if(t>0){times[pro.r]=Math.round(t*1000)/1000; const at=ord.findIndex(i=>times[i]>t); ord.splice(at<0?ord.length:at,0,pro.r);}
  else ord.push(pro.r);
  pro.grid={stop:pro.stop,ord,times};
  return {kind:'quali',stop:pro.stop,site:site.id,cond:site.cond||null,pace:racePace,grid:ord.slice(),pos:ord.indexOf(pro.r)+1,time:t>0?times[pro.r]:null,times};
}

// Book one moto. order: the twelve in finishing order; out: a rider who did not finish or did not start, who scores
// nothing. A Crown moto (Havasu's first two) pays into the Crown table only. Every Havasu moto counts for the Desert
// Crown: the best Crown total over all four, a tie going to moto 4. After the stop's last moto the weekend overall is the
// moto points added up, a tie going to the better last moto, and it pays series points on the same scale, never doubled.
// A rider out of every points moto of a stop takes no series points from it. auto: the player's place and margin in the
// last moto, for the field's pace. Returns the stop's record once it is closed.
function proScore(order,out,auto){
  const T=proT(), crown=proCrown(T,pro.m), sp=pro.stop;
  order.forEach((ri,i)=>{
    if(ri===out) return;
    if(T.crown) pro.crown.pts[ri]+=PRO_PTS[i];
    if(!crown) pro.wk[ri]+=PRO_PTS[i];
  });
  if(T.crown) pro.crown.mo.push(order.slice());
  if(!crown) pro.mo.push(order.slice());
  pro.ox.push(out==null?-1:out); pro.m++; pro.live=null;
  if(pro.m<proMotos(T)){savePro(); return null;}
  const last=pro.mo[pro.mo.length-1], outs=pro.ox.slice(T.crown|0), dns=outs.every(x=>x===pro.r)?pro.r:-1;
  const ord=RIDERS.map((r,i)=>i).sort((a,b)=>(a===dns)-(b===dns)||pro.wk[b]-pro.wk[a]||last.indexOf(a)-last.indexOf(b)), series=z12();
  ord.forEach((ri,i)=>{if(ri!==dns){series[ri]=PRO_PTS[i]; pro.pts[ri]+=PRO_PTS[i];}});
  const mp=ord.indexOf(pro.r), nb=[ord[mp-1],ord[mp+1]].filter(i=>i!=null&&i!==dns);
  const h={stop:sp,ord,mo:pro.mo,ox:outs,wk:pro.wk,series,dns,tie:dns<0&&nb.some(i=>pro.wk[i]===pro.wk[pro.r]),
    skipped:!!pro.fl.skipped,retired:!!pro.fl.retired,forfeit:!!pro.fl.forfeit,band:!!pro.fl.band,bv:pro.fl.bv||null};
  if(T.crown){
    const l4=pro.crown.mo[pro.crown.mo.length-1], cp=pro.crown.pts;
    h.crown={pts:cp,ord:RIDERS.map((r,i)=>i).sort((a,b)=>cp[b]-cp[a]||l4.indexOf(a)-l4.indexOf(b))};
    pro.crownRes={stop:sp,pts:cp.slice(),ord:h.crown.ord.slice()};
  }
  pro.hist.push(h);
  // Auto moves once a stop, after its last moto, and not at all after a stop with a throw band, a forfeit, a retirement
  // or a skip, so throwing a race never makes the next ones easier.
  if(auto&&!(pro.fl.band||pro.fl.forfeit||pro.fl.retired||pro.fl.skipped)) autoAdjust(auto.p,auto.margin);
  pro.stop++; pro.m=0; pro.wk=z12(); pro.mo=[]; pro.ox=[]; pro.crown={pts:z12(),mo:[]}; pro.grid=null; pro.fl={};
  savePro();
  return h;
}
// A report gets the next seq and is kept, the last eight of them, so the story can ask again after a reload.
function proKeep(rep){rep.seq=++pro.seq; pro.rep.push(rep); while(pro.rep.length>8) pro.rep.shift(); savePro(); return rep;}
// The weekend's report, from the stop's record (tech.md 3.6). tele.js lays it out where it is built in, from the season's
// own numbers: series is every rider's points after the weekend, paid what this weekend added, leader and champ a ri.
function proWeekendRep(h,motoSeqs){
  const st=proStandings(), me=st.find(r=>r.me), pl2=o=>{const a=z12(); if(o) o.forEach((ri,i)=>{a[ri]=i+1;}); return a;}, fin=proDone();
  const x={stop:h.stop,ord:h.ord.slice(),p1:pl2(h.mo[0]),p2:h.mo[1]?pl2(h.mo[1]):null,wk:h.wk.slice(),series:pro.pts.slice(),tie:!!h.tie,
    standings:st,leader:st[0].ri,gap:me.gap,alive:me.alive,final:fin,champ:fin?st[0].ri:null,
    crown:h.crown?{pts:h.crown.pts.slice(),ord:h.crown.ord.slice()}:null,skipped:h.skipped,retired:h.retired,forfeit:h.forfeit,band:h.bv||null,motos:motoSeqs||[]};
  let t=null;
  if(typeof teleWeekend==='function') try{t=teleWeekend(Object.assign({mo:h.mo,out:h.ox,me:pro.r,total:PRO_TOUR.length},x));}catch(e){t=null;}
  return Object.assign(t||{kind:'weekend'},x,{kind:'weekend',c:PRO_TOUR[h.stop].c,paid:h.series.slice(),banded:h.band,dns:h.dns===pro.r,
    me:{place:h.ord.indexOf(pro.r)+1,dns:h.dns===pro.r,m:h.mo.map(o=>o.indexOf(pro.r)+1),out:h.ox.map(o=>o===pro.r),wk:h.wk[pro.r],paid:h.series[pro.r],pts:me.pts,pos:me.pos}});
}
// The moto's report: the booking's own facts here, and everything tele.js timed and saw (tech.md 3.6) where it is built
// in. rows: the board, in finishing order. x: {retired, forfeit, skipped}.
function proMotoRep(order,rows,x){
  const T=proT(), mi=order.indexOf(pro.r), out=x.retired||x.forfeit||x.skipped, win=rows&&rows.length?rows[0].t:0;
  const base={kind:'moto',stop:pro.stop,c:T.c,m:pro.m,site:rows?site.id:T.site,cond:rows?site.cond||null:null,pace:rows?racePace:autoPace,nopts:proCrown(T,pro.m),
    grid:PT&&PT.grid?PT.grid.slice():[],ord:order.slice()};
  let t=null;
  if(rows&&typeof teleReport==='function') try{t=teleReport(Object.assign({rows:x.retired?undefined:rows.map(r=>({ri:r.ri,t:r.t})),out:out?pro.r:null,retired:!!x.retired,forfeit:!!x.forfeit},base));}catch(e){t=null;}
  const rep=Object.assign({},t||{},base), me0={grid:base.grid.indexOf(pro.r)+1,place:mi+1,out:!!out,retired:!!x.retired,forfeit:!!x.forfeit,skipped:!!x.skipped};
  if(!rep.rows) rep.rows=(rows||[]).map(r=>{const s=skis.find(k=>k.ri===r.ri); return {ri:r.ri,t:Math.round(r.t*1000)/1000,gap:Math.round((r.t-win)*1000)/1000,
    laps:s&&s.lt?s.lt.map(v=>Math.round(v*1000)/1000):[],best:s&&s.lt&&s.lt.length?Math.round(Math.min(...s.lt)*1000)/1000:null,fin:!!(s&&s.fin!=null)};});
  if(rows&&PT){
    // what the shell itself saw, for a build without tele.js: the holeshot, the leader at each lap, the fastest lap
    if(rep.holeshot==null) rep.holeshot=PT.t1.length?PT.t1[0]:null;
    if(!rep.t1) rep.t1=PT.t1.slice(0,4);
    if(!rep.leaders) rep.leaders=PT.leaders.slice();
    if(rep.changes==null) rep.changes=PT.changes;
    if(!rep.fast){let fl=null; for(const s of skis) (s.lt||[]).forEach((v,i)=>{if(!fl||v<fl.t) fl={ri:s.ri,t:Math.round(v*1000)/1000,lap:i+1};}); rep.fast=fl;}
    if(!rep.passes) rep.passes=[];
    if(!rep.inc) rep.inc=[];
    const ah=rows[mi-1], bh=rows[mi+1], mt=rows[mi].t;
    Object.assign(me0,{gained:me0.grid?me0.grid-(mi+1):0,ahead:!out&&ah?{ri:ah.ri,gap:Math.round((mt-ah.t)*1000)/1000}:null,behind:!out&&bh?{ri:bh.ri,gap:Math.round((bh.t-mt)*1000)/1000}:null,
      best:bestLap>0?Math.round(bestLap*1000)/1000:null,top:Math.round(stat.vmax*MPH),clean:stat.clean,turns:stat.turns,miss:stat.miss,resc:pl.resc,start:startText()});
  }
  rep.me=Object.assign(me0,t&&t.me||{},{place:mi+1,out:!!out,retired:!!x.retired,forfeit:!!x.forfeit,skipped:!!x.skipped});
  const rv=Object.assign({},t&&t.rivals||{});
  RIDERS.forEach((r,i)=>{
    if(i<RACERS.length) return;
    const id=RIDER_ID[i], p=order.indexOf(i)+1, s=rows?skis.find(k=>k.ri===i):null;
    rv[id]=Object.assign({place:p,dnf:!!(rows&&s&&s.fin==null&&s.lap<LAPS-1),ahead:out||p<mi+1,contact:!!(PT&&PT.hit[i]),cleanPass:false,iStarted:false,fear:!!(s&&s.fear)},rv[id]||{});
  });
  rep.rivals=rv;
  if(HX.band&&rows&&!rep.band){
    // without tele.js: only whether the finish landed in the band
    const b=HX.band, vs=riOf(b.vs!=null?b.vs:b.behind), p=mi+1, inBand=!out&&(b.behind!=null?vs>=0&&order.indexOf(vs)<mi:p>=(b.lo||1)&&p<=(b.hi||PRO_N));
    rep.band={inBand,verdict:inBand?'ok':'outside',lo:b.lo||null,hi:b.hi||null,vs:vs>=0?RIDER_ID[vs]:null};
  }
  return rep;
}
// Booking a moto and telling the story: the moto's report always, and the weekend's when the moto closed it. Returns both.
function proBook(order,out,rows,x,auto){
  const rep=proMotoRep(order,rows,x), sq=pro.rep.filter(r=>r.kind==='moto'&&r.stop===pro.stop).map(r=>r.seq);
  if(x.retired) pro.fl.retired=1;
  if(x.forfeit) pro.fl.forfeit=1;
  if(x.skipped) pro.fl.skipped=1;
  if(rep.band) pro.fl.bv=rep.band;
  if(rows&&rep.me.best>0){const k=site.id+'|'+(site.cond||'')+(rev?'|r':''); if(!(pro.pb[k]>0)||rep.me.best<pro.pb[k]) pro.pb[k]=rep.me.best;}
  const T=proT(), h=proScore(order,out,auto);
  rep.wk=(h?h.wk:pro.wk).slice(); if(T.crown) rep.crownPts=(h?h.crown.pts:pro.crown.pts).slice();
  proKeep(rep);
  const wk=h?proKeep(proWeekendRep(h,sq.concat(rep.seq))):null;
  return {moto:rep,weekend:wk};
}
// A moto given up without riding it (tech.md 3.3): the player is a non-start with no points for it, the rest of the field
// finishes as proLots says. If it was the stop's last moto the weekend closes on the motos actually ridden.
function proForfeit(o){
  const b=proBook(proLots(o).concat(pro.r),pro.r,null,{forfeit:true},null);
  // the reports are returned, and kept for HS.report: no callback is called, since any still held belongs to an open that is over
  return b.weekend?[b.moto,b.weekend]:[b.moto];
}
// A missed stop: every moto of it still to run is booked with the player out. Returns the weekend's report.
function proSkip(o){
  let b=null;
  const sp=pro.stop;
  while(!proDone()&&pro.stop===sp) b=proBook(proLots(o).concat(pro.r),pro.r,null,{skipped:true},null);
  return b&&b.weekend;
}

// ---------- pro on the water ----------
// The grid for whatever the story opened: the twelve for a moto, the player alone for qualifying and practice, the
// player and one other for a duel. Called by reset().
function proGrid(){
  const w=proWhere(), me=HX.me, o={form:HX.form,fear:HX.fear,aggr:HX.aggr,capMode:HX.capMode,grid12:gmode==='pro'};
  let order=null;
  wd.laps=w.laps;
  if(gmode==='pro'){o.field=RIDERS.map((r,i)=>i); order=proGridOrder();}
  else if(gmode==='duel') o.field=[me,HX.guest?(me+1)%RACERS.length:HX.opp];
  else o.field=[me];
  const p=gridUp(wd,me,sel.c,racePace,proMod(),rivalMod(),order,o);
  if(gmode==='duel'&&HX.guest){
    // a guest rides a roster slot's physics with its own name, colours, ratings and craft laid over (as the drag rival is)
    const s=wd.skis.find(k=>!k.me), g=HX.guest, r=RIDERS[s.ri], c0=CRAFTS.find(c=>c.name===s.craft)||CRAFTS[0], c1=g.craft!=null?CRAFTS[g.craft]:c0;
    Object.assign(s,{name:g.name,full:g.full,num:g.num,hull:g.hull,trim:g.trim,guest:true,team:g.team||'',craft:c1.name,sh:c1.sh});
    s.top*=c1.top/c0.top; s.acc*=c1.acc/c0.acc; s.turn*=c1.turn/c0.turn*g.corner/r.corner; s.stab*=c1.stab/c0.stab*g.chopR/r.chopR; s.launch*=g.launch/r.launch;
    s.hold+=(Math.max(0,1.16-g.launch)-Math.max(0,1.16-r.launch))*.8;
  }
  PT={grid:(order||o.field).slice(),t1:[],leaders:[],lead:-1,changes:0,hit:{},ev:0};
  wd.ev=null;
  // tele.js (R3) times and watches the race from here on; without it the shell keeps the little it needs
  if(gmode!=='practice'&&typeof teleBegin==='function'){
    const t={me,grid:PT.grid.slice(),band:gmode==='pro'?HX.band:null,pb:pro.pb[wd.site.id+'|'+(wd.site.cond||'')+(wd.rev?'|r':'')]||0,
      seq:pro.seq+1,stop:pro.stop,m:pro.m,cond:wd.site.cond||null,pace:racePace,nopts:gmode==='pro'&&proCrown(proT(),pro.m)};
    if(HX.mark) t.mark=HX.mark.slice();
    try{teleBegin(wd,t);}catch(e){}
  }
  if(!wd.ev&&gmode!=='practice'&&gmode!=='quali') wd.ev=[];
  return p;
}
// The player's ski as the story has it: ME's name, number and colours, then this open's livery over them. Painting reads
// name, num, hull and trim from the ski, so the livery paints with no more said. slash, plate, gear, blank, base and stamp
// are for r3.js (R6): slash and plate colours, rider gear, a ski with no number or name on it, and Dustin's own model.
function proDress(s){
  const L=HX.livery||{}, q=HX.look||ME;
  s.name=q.name; s.full=q.full; s.num=L.blank?'':L.num!=null?L.num:q.num; s.hull=L.hull||q.hull; s.trim=L.trim||q.trim;
  s.slash=L.slash||(L.hull?null:q.slash)||null; s.plate=L.plate||(L.hull?null:q.plate)||null; s.gear=q.gear||null; s.blank=!!L.blank;
  s.wrap=(!HX.livery&&q.wrap)||'slash'; s.avatar=q.avatar||'m1';
  if(q.model&&!HX.livery){s.base='models/ski-'+q.model+'/'; s.stamp=true;}
}
// the other ski on the drag strip, when the story sent a guest
function proDragDress(){
  proDress(pl);
  const g=HX.guest; if(g) Object.assign(wd.skis[1],{name:g.name,full:g.full,num:g.num,hull:g.hull,trim:g.trim,guest:true});
}
// Each step of a pro race. Until tele.js is built in this keeps the holeshot, the first four into turn 1, the leader at
// each lap and whether a marked rival and the player touched.
function proStep(dt){
  if(gmode==='practice') return;
  if(typeof teleStep==='function') try{teleStep(wd,dt);}catch(e){}
  const T=PT; if(!T) return;
  let lead=null;
  for(const s of skis){
    const g=s.fin!=null?1e9-s.fin:s.lap*N+s.idx;
    if(!lead||g>lead.g) lead={s,g};
    if(ST.at>0&&!s.t1&&g>=ST.at){s.t1=1; T.t1.push(s.ri);}
  }
  if(lead&&T.t1.length){
    if(T.lead>=0&&lead.s.ri!==T.lead) T.changes++;
    T.lead=lead.s.ri;
    if(lead.s.lap>T.leaders.length&&T.leaders.length<LAPS) T.leaders.push(lead.s.ri);
  }
  const ev=wd.ev;
  if(ev&&ev.length>T.ev){
    for(let i=T.ev;i<ev.length;i++){const e=ev[i]; if(e.k==='hit'&&(e.a===pl.ri||e.b===pl.ri)) T.hit[e.a===pl.ri?e.b:e.a]=1;}
    T.ev=ev.length;
    // nobody else reads the list without tele.js, so it is not left to grow
    if(typeof teleStep!=='function'&&ev.length>600){ev.length=0; T.ev=0;}
  }
}
// The sub-HUD line for marked rivals: "Camille +1.2 · Nico -0.8", seconds by where each is on the course; + is ahead of you.
function proMarkLine(){
  if(!HX.mark||!HX.mark.length) return '';
  const me=pl.lap*N+pl.idx, sp=Math.max(110,pl.v), out=[];
  for(const ri of HX.mark){
    const s=skis.find(k=>k.ri===ri&&!k.me); if(!s) continue;
    const d=s.fin!=null?1e6:s.lap*N+s.idx-me, iv=d>0?interval(s,pl,s.fin!=null?s.pg-me:d,sp):interval(pl,s,-d,sp);
    out.push(s.name+' '+(iv?(d>0?'+':'−')+iv.v.toFixed(1):(d>0?'+':'−')+'1 lap'));
  }
  return out.join(' · ');
}
// the banner as the count starts, and the mark that a moto is under way
function proCount(){
  if(gmode==='run'||gmode==='drag') return;
  el.banT.textContent=proTitle()+' · '+site.name+' · '+lapsTxt(LAPS);
  if(gmode==='quali') el.banH.textContent='Two laps alone. The second is the flying lap, and its time is your place on the grid. '+hintText();
  else if(gmode==='practice') el.banH.textContent='The course to yourself. '+hintText();
  if(gmode==='pro'){pro.live={stop:pro.stop,m:pro.m}; if(HX.band) pro.fl.band=1; savePro();}
}
function proTitle(){
  if(HX.strip) return HX.strip;
  const T=proT();
  return gmode==='pro'?'Round '+(pro.stop+1)+' · '+proMotoName(T,pro.m):gmode==='quali'?'Qualifying':gmode==='practice'?'Practice':gmode==='duel'?'Match race':gmode==='drag'?'Drag run':'';
}
// the rows of a finished race, as finish() builds them: riders still on course are placed by the pace they have held
function proRows(){
  const rows=[{ri:pl.ri,s:pl,t:finT,me:true}];
  for(const a of ais){
    const done=Math.max(1,(a.lap*N+a.idx-FRONT)*DS), left=Math.max(0,(LAPS*N-(a.lap*N+a.idx))*DS), pc=Math.max(90,done/Math.max(finT,1));
    rows.push({ri:a.ri,s:a,t:a.fin!=null?a.fin:finT+left/pc,me:false});
  }
  return rows.sort((a,b)=>a.t-b.t);
}
// what the board says under a name in pro: the player's own number (the name already says "(you)"), a rival's team, a real rider's number. No manufacturer's name.
function proTag(s){return s.me?'#'+s.num:s.guest?(s.team||'#'+s.num):s.ri>=RACERS.length?s.team||'#'+s.num:'#'+s.num;}
function proBoard(rows,extra){
  const win=rows[0].t;
  board(rows.map((r,i)=>({name:r.s.full+(r.me?' (you)':''),craft:proTag(r.s),val:i?'+'+(r.t-win).toFixed(1):fmt(r.t),extra:extra?extra(i,r):'',me:r.me})));
}
// The flag in pro. A moto is booked and reported, and the plate sends the rider to the pits or the podium: the story
// holds the ceremony and pays the purse. Qualifying, practice and a duel report and go back.
function proFinish(){
  mode='done'; finT=pl.fin; setLive(false);
  pl.ai=true; pl.skill=.8; pl.laneT=0;
  flash('Checkered flag'+(LAPS>1&&lastLap>0?' · '+fmt(lastLap):''),'',1000);
  blip(660,.5,'square',.12);
  const rows=proRows(), p=rows.findIndex(r=>r.me)+1, win=rows[0].t, T=proT(), title=proTitle();
  lastRows=rows.map(r=>({ri:r.ri,name:r.s.full,t:r.t}));
  el.podBtn.hidden=true; el.swap.hidden=true; resAction=hsExit; el.again.textContent=HX.back;
  el.resEyebrow.textContent=title+' · '+site.name+(rev?' reverse':'');
  const lapsTx=LAPS>1&&pl.lt&&pl.lt.length?' Laps '+pl.lt.map(fmt).join(' · ')+'.':'';
  if(gmode==='quali'){
    const t=pl.lt&&pl.lt.length>1?pl.lt[1]:0, q=proKeep(proQualiGrid(t));
    el.place.textContent=ordinal(q.pos);
    statCells([['Flying lap',t>0?fmt(t):'–'],['Out lap',pl.lt&&pl.lt[0]>0?fmt(pl.lt[0]):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Pole',fmt(q.times[q.grid[0]])]]);
    board(q.grid.map((ri,i)=>({name:who(ri)+(ri===pro.r?' (you)':''),craft:ri===pro.r?'#'+ME.num:RIDERS[ri].team||'#'+RIDERS[ri].num,
      val:q.times[ri]!=null?(i?'+'+(q.times[ri]-q.times[q.grid[0]]).toFixed(2):fmt(q.times[ri])):'No time',extra:'',me:ri===pro.r})));
    el.sum.textContent='You line up '+ordinal(q.pos)+' of '+PRO_N+', on the '+(q.pos<=4?'front':q.pos<=8?'second':'third')+' row.';
    resAt=clock+1.1; hsDone(q); return;
  }
  if(gmode==='practice'){
    const lt=pl.lt||[], best=lt.length?Math.min(...lt):0;
    el.place.textContent=best>0?fmt(best):'Done';
    statCells([['Best lap',best>0?fmt(best):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Clean buoys',stat.clean+' of '+stat.turns,stat.miss?stat.miss+' missed':''],['Laps',String(lt.length)]]);
    board([]); el.sum.textContent='Your time '+fmt(finT)+'.'+lapsTx;
    resAt=clock+1.1; hsDone({kind:'practice',site:site.id,cond:site.cond||null,best:best>0?Math.round(best*1000)/1000:null,laps:lt.map(v=>Math.round(v*1000)/1000),resc:pl.resc,
      t:Math.round(finT*1000)/1000,top:Math.round(stat.vmax*MPH),clean:stat.clean,turns:stat.turns}); return;
  }
  if(gmode==='duel'){
    const o=rows.find(r=>!r.me), won=p===1, margin=Math.round(Math.abs(o.t-finT)*1000)/1000, contact=!!(PT&&PT.hit[o.ri]);
    let t=null;
    if(typeof teleReport==='function') try{t=teleReport({ord:rows.map(r=>r.ri),rows:rows.map(r=>({ri:r.ri,t:r.t}))});}catch(e){t=null;}
    const touch=t&&t.inc?t.inc.some(e=>e.k==='hit'&&(e.ri===pl.ri||e.with===pl.ri)):contact;
    el.place.textContent=won?'Win':'Loss';
    statCells([['Margin',margin.toFixed(2)],['Best lap',bestLap>0?fmt(bestLap):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Start',startText()]]);
    proBoard(rows);
    el.sum.textContent=(won?'You beat '+o.s.name+' to the line.':o.s.name+' takes it.')+' Your time '+fmt(finT)+'.';
    resAt=clock+(won?4.4:1.1); if(won) celebrate(true);
    hsDone({kind:'duel',win:won,margin,contact:touch,iStarted:!!(t&&t.inc&&t.inc.some(e=>e.k==='hit'&&e.by===pl.ri)),site:site.id,cond:site.cond||null,
      vs:o.s.guest?'guest':RIDER_ID[o.ri],t:Math.round(finT*1000)/1000,holeshot:t&&t.holeshot!=null?t.holeshot===pl.ri:PT&&PT.t1.length?PT.t1[0]===pl.ri:null,
      crash:!!(t&&t.me&&t.me.crash),resc:pl.resc}); return;
  }
  // a moto
  const m=pro.m, crown=proCrown(T,m), margin=p===1?rows[1].t-win:win-finT;
  const b=proBook(rows.map(r=>r.ri),null,rows,{},{p,margin}), rep=b.moto, closed=!!b.weekend;
  el.place.textContent=ordinal(p);
  const hs=rep.holeshot!=null?skis.find(s=>s.ri===rep.holeshot):null, fl=rep.fast?skis.find(s=>s.ri===rep.fast.ri):null;
  const mk=HX.mark&&HX.mark.length?rows.find(r=>r.ri===HX.mark[0]):null;
  statCells([['Holeshot',hs?(hs.me?'You':hs.name):'–'],['Fastest lap',fl?(fl.me?'You':fl.name)+' '+fmt(rep.fast.t):'–'],
    mk?['vs '+mk.s.name,(finT<=mk.t?'+':'−')+Math.abs(mk.t-finT).toFixed(1)]:['Best lap',bestLap>0?fmt(bestLap):'–'],['Start',startText()]]);
  proBoard(rows,i=>'+'+PRO_PTS[i]+(crown?' Crown':' pts'));
  const next=closed?'':' '+proMotoName(T,m+1)+(m+1===(T.crown|0)?' lines up by qualifying.':' lines up in this order.');
  el.sum.textContent='Your time '+fmt(finT)+'.'+lapsTx+(crown?' The Crown motos pay no series points.':'')+next;
  if(closed||HX.one){el.again.textContent=closed?'To the podium':'To the pits'; resAction=hsExit;}
  else{el.again.textContent='Line up for '+proMotoName(T,m+1).toLowerCase(); resAction=startCountdown;}
  resAt=clock+(p===1?4.4:1.1);
  if(p===1) celebrate(true);
  hsMoto(rep);
  if(closed) hsDone(b.weekend);
}
// Retiring from a started pro race. A moto is booked with the player out: in the first, the next is still offered; in the
// stop's last, the weekend closes. Either way the report says retired. Anything else is reported as given up.
function proRetire(){
  if(gmode==='pro'){
    const o=ais.slice().sort((a,b)=>(b.fin!=null?1e9-b.fin:b.lap*N+b.idx)-(a.fin!=null?1e9-a.fin:a.lap*N+a.idx)).map(s=>s.ri);
    finT=wd.t;
    const rows=o.map((ri,i)=>({ri,s:skis.find(s=>s.ri===ri),t:wd.t+i,me:false})).concat({ri:pl.ri,s:pl,t:wd.t+99,me:true});
    const b=proBook(o.concat(pro.r),pro.r,rows,{retired:true},null);
    hsMoto(b.moto); if(b.weekend) hsDone(b.weekend);
  }else if(gmode==='quali') hsDone(Object.assign(proKeep(proQualiGrid(0)),{retired:true}));
  else if(gmode==='practice') hsDone({kind:'practice',site:site.id,cond:site.cond||null,best:pl.lt&&pl.lt.length?Math.round(Math.min(...pl.lt)*1000)/1000:null,
    laps:(pl.lt||[]).map(v=>Math.round(v*1000)/1000),resc:pl.resc,quit:true});
  else hsDone({kind:gmode,win:false,margin:null,contact:!!(PT&&Object.keys(PT.hit).length),quit:true,site:site.id});
}
// The pits in pro: the racer, the craft, the garage and the course are the story's, so only the settings show.
function proPlate(on){
  el.tabR.parentElement.hidden=on; el.lvLabel.parentElement.hidden=on;
  for(const p of el.rules.querySelectorAll('.rules,p')) p.hidden=on;
}
function proSetup(){
  proPlate(true);
  const T=proT(), dr=gmode==='drag', n=gmode==='pro'?PRO_N:gmode==='duel'||dr?2:1;
  el.startEyebrow.textContent=proTitle()+(n>2?' · '+n+' riders':n===2?' · you against '+dragRival().name:'');
  el.go.hidden=false; el.quit.hidden=true;
  el.go.textContent=dr?'Line up against '+dragRival().name:gmode==='quali'?'Go out for your lap':gmode==='practice'?'Ride':'To the line';
  el.toCity.textContent=HX.back;
}
function proSummary(){
  const w=proWhere(), s=wd.site;
  set(el.setup,ME.full+' #'+ME.num+' · '+(gmode==='drag'?'Drag strip, 1,000 ft':s.name+' · '+lapsTxt(w.laps)+(s.cond?' · '+s.cond:'')));
  el.ride.textContent='';
}
//</R2>

// ---------- runs from the law ----------
// A run is reached only from the story (HS.open with mode 'run'): a lap of a course with a load on the ski, or with nothing to
// lose but the law, while the marine patrol hunts the player. core.js decides it (runGrid, runPro, chaseStep); this is what the
// player sees and hears, and what the story is told. HX.run is what the story asked for (tech.md 3.7):
// {type:'drop' or 'chase', name, site, rev, laps, cops, level (their parts, 0 to 3), pace, and, each optional, night, cap (the
// gauge stops there), shake (patrols can be shaken), cutoff (the second patrol works ahead of you), boat (how many patrol
// boats), hold (seconds every patrol is late leaving the bank)}. A run without the optional keys is the run it always was.
let runSeen={hits:0,near:0,warn:0,sir:0,hi:false,shakes:0,lit:false};
// How loud the siren is with the nearest patrol ski d units away: SIREN_FAR at 520, the edge of hearing it, rising to
// SIREN_FAR+SIREN_UP alongside. It tells the player how close the law is, so it has to stay plainly above the engine: these are
// about five times the levels it had against the old, quieter engine (.02 and .07), on top of what blip() adds to every note.
const SIREN_FAR=.13, SIREN_UP=.3;
function sirenVol(d){return SIREN_FAR+SIREN_UP*(1-d/520);}
function runBegin(){
  const q=HX.run;
  runSeen={hits:0,near:0,warn:0,sir:0,hi:false,shakes:0,lit:false};
  if(runIsPro(q)) runPro(wd,q);
  // A night run on one of the old courses: pro3.js lights its own courses by site.night; the others are darkened here.
  // Loading a course always puts the day back, so nothing has to be undone afterwards.
  if(G.on&&typeof g3Night==='function'&&(q.night||wd.site.night)&&!G.night) g3Night(true);
  if(q.type==='chase') flash(q.shake?'Shake the patrol off':'Stay clear to lose them','',1600);
}
// A story run: one that asks for anything runPro adds. A cap of 100 or more is no cap.
function runIsPro(q){return !!(q&&(q.cap>0&&q.cap<100||q.shake||q.cutoff||q.boat||q.hold));}
// the patrols still hunting: a shaken one is out of it
const runLaw=()=>ais.filter(s=>s.cop&&!s.gone).length;
// One step of a run, after the sim has moved. True once it is over.
function runTick(dt){
  const R=wd.run, q=HX.run;
  chaseStep(wd,dt);
  if(R.hits!==runSeen.hits){runSeen.hits=R.hits; flash('Rammed','bad',650); buzz(30); shake=Math.max(shake,4); blip(110,.18,'sawtooth',.2);}
  if(R.shakes&&R.shakes!==runSeen.shakes){runSeen.shakes=R.shakes; const c=R.clips[R.clips.length-1]; flash(c.boat?'Shook the boat':'Shook one','',900,c.why==='hop'?'Off a wave top':c.why==='buoy'?'Into the buoy':'Into the bank'); buzz(20); blip(880,.25,'triangle',.12);}
  if(!!R.near!==!!runSeen.near){runSeen.near=R.near; if(R.near&&R.bust<45) flash('Patrol on you','bad',700);}
  if(!!R.lit!==runSeen.lit){runSeen.lit=!!R.lit; if(R.lit&&!R.near) flash('In the spotlight','bad',700);}
  const w=R.bust>=75?2:R.bust>=45?1:0;
  if(w>runSeen.warn) flash(w===2?'They nearly have you':'They are closing in','bad',900);
  runSeen.warn=w;
  // a two-tone siren, louder the closer the nearest patrol is
  runSeen.sir-=dt;
  if(R.dist<520&&runSeen.sir<=0){runSeen.sir=.36; runSeen.hi=!runSeen.hi; blip(runSeen.hi?740:560,.3,'triangle',sirenVol(R.dist));}
  if(R.bust>=100){runFinish('pinched'); return true;}
  if(q.type!=='chase'&&R.cargo<=0){runFinish('gone'); return true;}
  if(q.type==='chase'&&R.clear>=6){runFinish('lost'); return true;}
  return false;
}
// The four ways a run ends, in the fence's words (S12): 'made' (Made it: the load is round the lap), 'lost' (Lost them: a
// chase ridden out, or nobody left in sight), 'gone' (Cargo gone: the load is in the water, or was dumped) and 'pinched'
// (Pinched: they have you, or you gave yourself up). The bridge's old words still come in: 'bust' is pinched, and 'quit' is
// the load dumped on a drop and giving yourself up in a chase. A capped run (the prologue) is never Pinched.
const RUN_WORD={made:'Made it',lost:'Lost them',gone:'Cargo gone',pinched:'Pinched'};
function runFinish(how){
  const R=wd.run, q=HX.run, drop=q.type!=='chase', quit=how==='quit';
  if(quit) how=drop?'gone':R.cap?'lost':'pinched';
  else if(how==='bust') how='pinched';
  else if(how==='made'&&!drop) how='lost';
  else if(how==='made'&&R.cargo<=0) how='gone';
  if(how==='pinched'&&R.cap) how=drop?'gone':'lost';
  const ok=how==='made'||how==='lost', law=runLaw(), all=ais.filter(s=>s.cop).length, clean=!law||R.clear>=6;
  mode='done'; finT=wd.t; setLive(false);
  for(const s of ais){s.hunt=false; s.laneT=0;}
  if(ok){pl.ai=true; pl.skill=.8; pl.laneT=0;} else{pl.thr=0; pl.brk=1; pl.steer=0;}
  flash(RUN_WORD[how],ok?'':'bad',1200);
  blip(ok?660:150,.5,'square',.12);
  el.place.textContent=RUN_WORD[how];
  el.resEyebrow.textContent=(q.name||'Run')+' · '+site.name;
  statCells([['Time',fmt(finT)],[drop?'Load intact':'Rammed',drop?Math.round(R.cargo)+'%':R.hits+(R.hits===1?' time':' times')],
    R.shake?['Shaken',(R.shakes|0)+' of '+all]:['Patrols',String(all)],['Fastest',Math.round(stat.vmax*MPH)+' mph']]);
  board([]);
  // a run is hard on the ski: every ram and every rough landing tells
  const gb=build(myCraft());
  gb.w[0]=Math.max(0,gb.w[0]-(3+.2*stat.rough)); gb.w[1]=Math.max(0,gb.w[1]-(2+gb.p[3])); gb.w[2]=Math.max(0,gb.w[2]-(2+1.5*R.hits+stat.off));
  saveGar();
  el.sum.textContent=how==='made'?(R.cargo>=95?'Not a mark on the load.':R.cargo>=60?'The load took some knocks. It will pay less.':'Most of the load is in the water.')
    :how==='lost'?(clean?'Nobody behind you. They will be looking for somebody else tonight.':'You made the slip with them still behind you. They saw the ski.')
    :how==='gone'?(quit?'You put the load over the side and let them go past.':'The last of the load went over the side. Nothing left to deliver.')
    :'They have you, the ski and whatever was on it.';
  el.again.textContent='Back to the city'; resAction=hsExit; el.swap.hidden=true; el.podBtn.hidden=true;
  resAt=clock+1.1;
  // site: the course's id, as in every other report; siteName: its name for showing.
  // seen: whole seconds in the boat's spotlight. shakes: how many patrols were shaken; clips has one {kind:'shake'} for each.
  hsDone({kind:'run',ok,how,cargo:Math.round(R.cargo),hits:R.hits,shakes:R.shakes|0,clips:(R.clips||[]).slice(),seen:Math.round(R.seen||0),
    clean,quit,night:!!(q.night||wd.site.night),t:finT,site:site.id,siteName:site.name});
}
function runHud(){
  const R=wd.run, racing=mode==='race', t=mode==='done'?finT:racing?wd.t:0, drop=HX.run.type!=='chase';
  set(el.pos,Math.round(R.bust)+'%'); set(el.lap,drop?Math.round(R.cargo)+'%':String(runLaw()));
  set(el.time,fmt(t)); set(el.mph,String(Math.round(pl.v*MPH)));
  set(el.rpm,(Math.round(pl.rpm/50)*50).toLocaleString('en-US')+' rpm');
  const f=clamp((pl.rpm-1200)/7700,0,1);
  if(Math.abs(f-revShown)>.004){revShown=f; el.revFill.style.transform='scaleX('+(1-f).toFixed(3)+')';}
  if(pl.flow!==flowShown){flowShown=pl.flow; for(let i=0;i<5;i++) el.flow.children[i+1].className=i<pl.flow?'on':'';}
  set(el.gapA,racing?(R.dist<1e8?'▼ Patrol '+Math.max(0,Math.round((R.dist-34)/26))+' lengths':''):'');
  set(el.gapB,racing?Math.max(0,Math.round((LAPS*N-(pl.lap*N+pl.idx))*DS/260))+' to go':'');
}
// the gauge that decides it, under the top strip: amber while it creeps, red and blue while a patrol ski is on the player
function runOverlay(){
  const R=wd.run; if(!R) return;
  runBoats();
  if(mode==='done') return;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(R.pro) runCones(R);
  // it sits between the pause button and the course map
  const w=Math.min(200,W-224), x=70, y=hudBottom+10, on=R.near>0, lit=Math.floor(clock*6)%2;
  ctx.fillStyle='rgba(6,32,42,.6)'; ctx.fillRect(x-3,y-3,w+6,16);
  ctx.fillStyle=on?(lit?'#e4392c':'#2f6fe4'):'#f1b53c'; ctx.fillRect(x,y,w*R.bust/100,10);
  ctx.font="800 12px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='left'; ctx.textBaseline='top';
  // a capped run: a tick where the gauge stops
  if(R.cap&&R.cap<100){ctx.fillStyle='rgba(255,255,255,.7)'; ctx.fillRect(x+w*R.cap/100-1,y-2,2,14);}
  ctx.fillStyle='#fff'; ctx.fillText(on?'PATROL ON YOU':R.lit?'IN THE SPOTLIGHT':'MARINE PATROL',x,y+16);
  // a patrol ski that is behind or alongside cannot be seen from the saddle: a marker low on the screen shows which side it is on,
  // bigger the closer it is
  if(R.dist<420&&R.ah<30){
    const mx=W/2+clamp(R.sd/90,-1,1)*(W/2-46), my=H*.76, r=9+10*(1-R.dist/420);
    ctx.fillStyle=lit?'#e4392c':'#2f6fe4'; ctx.beginPath(); ctx.moveTo(mx-r,my-r); ctx.lineTo(mx+r,my-r); ctx.lineTo(mx,my+r*.7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.9)'; ctx.lineWidth=2; ctx.stroke();
  }
  if(on){
    // the lights wash the edges of the screen
    const g=ctx.createLinearGradient(0,0,W,0), a=lit?'228,57,44':'47,111,228', b=lit?'47,111,228':'228,57,44';
    g.addColorStop(0,'rgba('+a+',.34)'); g.addColorStop(.16,'rgba('+a+',0)'); g.addColorStop(.84,'rgba('+b+',0)'); g.addColorStop(1,'rgba('+b+',.34)');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  }
}
// A patrol boat is built as a ski is (g3Skis), with a rider and number plates it has no use for: the first time each one is
// seen they are put away. Its wheel stays, and the two lamps r3.js gives every patrol sit on its console.
function runBoats(){
  if(!G.on) return;
  for(const s of ais){
    if(!s.boat||!s.g3||s.g3.userData.boat) continue;
    s.g3.userData.boat=true;
    const R=s.rig; if(R){R.torso.visible=false; for(const q of R.limbs) q.visible=false;}
  }
}
// The patrol boat's spotlight, drawn over the 3D view: the pool it throws on the water, and the beam down to it when the
// boat itself is in view. The pool lies along the lamp's line at the player's distance, so when it is on the ski the
// player sees the water round them light up. It is brighter at night, and warmer while it has the player.
function runCones(R){
  if(!G.on||typeof g3Proj!=='function') return;
  for(const s of ais){
    if(!s.boat||s.gone||s.lamp==null) continue;
    const d=Math.min(CONE_R,Math.hypot(pl.x-s.x,pl.y-s.y)); if(d<30||Math.hypot(pl.x-s.x,pl.y-s.y)>CONE_R*2.2) continue;
    const c=Math.cos(s.lamp), sn=Math.sin(s.lamp), cx=s.x+c*d, cy=s.y+sn*d, r=Math.max(16,d*Math.tan(CONE_A)), k=(G.night?1.5:1)*(R.lit?1.25:1);
    const pts=[]; let miss=0;
    for(let i=0;i<16;i++){const a=i/16*TAU, x=cx+Math.cos(a)*r, y=cy+Math.sin(a)*r, p=g3Proj(x,g3H(x,y)+.4,y); if(p) pts.push(p); else miss++;}
    if(pts.length<5||miss>8) continue;
    const poly=q=>{ctx.beginPath(); ctx.moveTo(q[0][0],q[0][1]); for(let i=1;i<q.length;i++) ctx.lineTo(q[i][0],q[i][1]); ctx.closePath(); ctx.fill();};
    ctx.fillStyle='rgba(255,246,206,'+(.17*k).toFixed(3)+')'; poly(pts);
    // the beam: from the lamp on the boat to the two sides of the pool
    const a0=g3Proj(s.x+c*20,s.g3?s.g3.position.y+9:9,s.y+sn*20), e1=g3Proj(cx-sn*r,g3H(cx-sn*r,cy+c*r)+.4,cy+c*r), e2=g3Proj(cx+sn*r,g3H(cx+sn*r,cy-c*r)+.4,cy-c*r);
    if(a0&&e1&&e2){
      const g=ctx.createLinearGradient(a0[0],a0[1],(e1[0]+e2[0])/2,(e1[1]+e2[1])/2);
      g.addColorStop(0,'rgba(255,250,224,'+(.42*k).toFixed(3)+')'); g.addColorStop(1,'rgba(255,246,206,'+(.06*k).toFixed(3)+')');
      ctx.fillStyle=g; poly([a0,e1,e2]);
      ctx.fillStyle='rgba(255,252,236,.95)'; ctx.beginPath(); ctx.arc(a0[0],a0[1],3.2,0,TAU); ctx.fill();
    }
  }
  // caught in it: the glare comes down from the top of the screen
  if(R.lit){
    const g=ctx.createLinearGradient(0,0,0,H*.5);
    g.addColorStop(0,'rgba(255,248,214,'+(G.night?.3:.2)+')'); g.addColorStop(1,'rgba(255,248,214,0)');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H*.5);
  }
}
// The patrol boat's hull, for g3Skis (r3.js calls this in place of g3SkiGeo when s.boat): a rigid inflatable with a centre
// console, in the patrol's colours, about 5 metres to a ski's 3. Same parts as g3SkiGeo returns: body (the paint), trim (the
// fittings), bar (the wheel, which turns with the helm), fz (the feet, unused: nobody is drawn aboard) and plate (where the
// number goes, on the console's sides).
function g3BoatGeo2(s){
  const sh=s.sh, L=sh.L, S=sh.S, B=sh.B, g=new Bld(), m=new Bld(), hb=new Bld();
  const hull=C3(s.hull), trim=C3(s.trim), deck=C3('#56616a'), dark=C3('#12181c'), glass=C3('#0b1418'), lampC=C3('#fff3c4'), eng=C3('#1b2228');
  const bar=g3Bar(sh), top=bar[1]+.85, cx0=bar[0]-6, cx1=bar[0]+5;
  // the rigid hull: straight-sided aft, then rising and closing to the stem
  g.wedge(-S,L*.3,B*.74,B*.8,-1.4,4.2,-1.4,4.4,hull);
  g.wedge(L*.3,L*.78,B*.8,B*.46,-1.4,4.4,1,5.2,hull);
  g.wedge(L*.78,L-1,B*.46,B*.1,1,5.2,3.4,6,hull);
  // the collar: a tube down each side that meets at the bow
  for(const sd of [-1,1]){
    g.tube([-S-1,4.9,sd*B*.84],[L*.3,5.1,sd*B*.9],2.2,2.2,trim,8);
    g.tube([L*.3,5.1,sd*B*.9],[L*.78,5.9,sd*B*.54],2.2,2,trim,8);
    g.tube([L*.78,5.9,sd*B*.54],[L,6.7,sd*B*.05],2,1.5,trim,8);
    // a band in the hull colour along the collar, and an outboard each side of the transom
    g.wedge(-S+4,L*.25,.35,.35,4.2,5.9,4.4,6.1,hull,sd*(B*.87+2.1));
    m.box(-S-2.6,6.2,sd*3.2,3.6,5.2,3,eng); m.box(-S-2.9,2.2,sd*3.2,1.6,3.6,1.4,dark);
  }
  m.wedge(-S+.5,L*.74,B*.68,B*.38,4,4.7,4.2,5.5,deck);                                    // deck
  m.wedge(cx0,cx1,4.2,3.7,4.7,top,4.7,top-2.4,trim);                                      // console
  m.wedge(cx1-.6,cx1+1.1,3.5,3.2,top-2.4,top+2.6,top-2.6,top+1.6,glass);                  // windscreen
  m.box(cx0-4.5,6.3,0,4,3.2,7.5,dark);                                                    // helm seat
  // a post on the foredeck with the searchlight on it
  m.tube([L*.5,5.3,0],[L*.5,9.2,0],.4,.4,dark,6); m.box(L*.5+.7,9.9,0,2.4,2,2,lampC);
  hb.tube([0,0,-1.5],[0,0,1.5],.3,.3,dark,6); hb.box(0,0,0,.5,2.6,.5,dark);
  return {body:g.done(),trim:m.done(),bar:hb.done(),fz:3,plate:[bar[0]-.5,(4.7+top)/2+.3,4.32]};
}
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
  water:null,waterPos:null,waterBase:null,waterMat:null,skyMat:null,
  eqBars:[],embers:null,emberPos:null,sunLight:null,prevRender:null,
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
      if(fz0==='bar') pts.push([-1.8,-8.4],[0,-10.4]);
      else if(fz0==='east') pts.push([1.8,-8.4],[0,-10.4]);
      else if(fz0==='pier') pts.push([0,-9.8]);
      if(tz0==='bar') pts.push([0,-10.2],[-1.8,-8.4]);
      else if(tz0==='east') pts.push([0,-10.2],[1.8,-8.4]);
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

// Push out of solid prop obstacles (bar shack, gantry posts, ski stands, standings board, bleachers, pit props)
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
  // Speaker stack & DJ stage on east jetty (11.6, -6.2)
  {
    const dx=nx-11.6, dz=nz-(-6.2), d=Math.hypot(dx,dz);
    if(d<1.35&&d>.001){nx=11.6+dx/d*1.35; nz=-6.2+dz/d*1.35;}
  }
  // East jetty bleachers (11.9, -2.0)
  if(nx>10.9&&nz>-3.6&&nz<-0.3){nx=10.9;}
  // West bistro tables + West/East Pit Bay props (wrench chest, tire rack, diagnostic table, marine cooler)
  for(const [tx,tz,rad] of [[-8.2,2.8,.78],[-10.6,3.6,.78],[-4.6,-7.85,.92],[5.14,-7.68,.88],[3.55,-7.95,.92],[3.12,-6.42,.68]]){
    const dx=nx-tx, dz=nz-tz, d=Math.hypot(dx,dz);
    if(d<rad&&d>.001){nx=tx+dx/d*rad; nz=tz+dz/d*rad;}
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
function hubKHash(s){let h=2166136261>>>0; s=String(s||'?'); for(let i=0;i<s.length;i++){h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0;} return h>>>0;}
function hubKRng(seed){let a=(seed>>>0)||7; return ()=>{a=(a+0x6D2B79F5)>>>0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296;};}
function hubAniso(t){try{if(t&&G.r&&G.r.capabilities) t.anisotropy=Math.min(4,G.r.capabilities.getMaxAnisotropy());}catch(e){} return t;}
function hubStd(opts){
  const o=Object.assign({roughness:.68,metalness:.06},opts||{});
  if(G.env&&o.envMap===undefined){o.envMap=G.env; if(o.envMapIntensity===undefined) o.envMapIntensity=.34;}
  return hubTrack(new T3.MeshStandardMaterial(o));
}
function hubCast(obj,recvOnly){
  if(!obj) return obj;
  obj.traverse(m=>{
    if(!m.isMesh&&!m.isSkinnedMesh) return;
    if(m.material&&m.material.visible===false) return;
    if(!recvOnly) m.castShadow=true;
    m.receiveShadow=true;
  });
  return obj;
}

// Physical 3D handheld props (cocktail/tea cup, wrench, handheld mic) toggled live by activity state
function hubBuildHandProps(accentHex,dry){
  const g=new T3.Group();
  // 1. Drink glass (or Doha brass karak-tea cup)
  const drink=new T3.Group();
  if(dry){
    const brassM=hubStd({color:'#d8aa4a',roughness:.30,metalness:.68});
    const teaM=hubStd({color:'#6e3d1e',roughness:.25,metalness:.05});
    const cup=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.042,.034,.11,10)),brassM);
    const tea=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.038,.038,.015,10)),teaM); tea.position.y=.046;
    drink.add(cup,tea);
  }else{
    const glassM=hubStd({color:accentHex||'#35d6e8',roughness:.18,metalness:.12,emissive:accentHex||'#35d6e8',emissiveIntensity:.28});
    const rimM=hubStd({color:'#eef6f8',roughness:.2,metalness:.1});
    const cup=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.042,.030,.13,10)),glassM);
    const straw=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.006,.006,.16,6)),rimM);
    straw.position.set(.014,.05,0); straw.rotation.z=-.22;
    drink.add(cup,straw);
  }
  drink.position.set(0,-.02,.05);
  drink.visible=false;
  g.add(drink);

  // 2. Chrome mechanic wrench
  const wrench=new T3.Group();
  const chM=hubStd({color:'#cfd8e0',roughness:.24,metalness:.82});
  const shaft=new T3.Mesh(hubTrack(new T3.BoxGeometry(.024,.014,.26)),chM); shaft.position.z=.10;
  const jaw=new T3.Mesh(hubTrack(new T3.TorusGeometry(.032,.010,6,10,Math.PI*1.35)),chM);
  jaw.rotation.x=Math.PI/2; jaw.position.z=.24;
  wrench.add(shaft,jaw);
  wrench.visible=false;
  g.add(wrench);

  // 3. Handheld stage microphone
  const mic=new T3.Group();
  const bodyM=hubStd({color:'#1c222a',roughness:.42,metalness:.35});
  const grillM=hubStd({color:'#c8d2dc',roughness:.28,metalness:.78});
  const handle=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.018,.014,.16,8)),bodyM);
  const head=new T3.Mesh(hubTrack(new T3.SphereGeometry(.032,10,8)),grillM); head.position.y=.095;
  mic.add(handle,head);
  mic.rotation.x=.55; mic.position.set(0,.02,.05);
  mic.visible=false;
  g.add(mic);

  return {group:g,drink,wrench,mic};
}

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

// Procedural stylized PBR human figure synced to faceSvg portrait colors/hair/gender with articulated forearms & handheld props
function hubBuildActor(id,accentHex,isPlayer,meta){
  const g=new T3.Group(), h=hubHash(id);
  const kh=hubKHash(id), kr=hubKRng(kh||7);
  const m=meta||{};
  const fem=m.gender?m.gender==='w':m.g==='she';
  const roleTxt=String(m.role||'').toLowerCase();
  const isRacer=/rival|racer|rider|freestyle|champion/.test(roleTxt)||m.mark==='⚡';
  const isWrench=/mechanic|wrench|crew chief|fabricator|hull|shop/.test(roleTxt);
  const isMusic=/music|rapper|dj|producer|singer|club|artist/.test(roleTxt)||id==='lux'||id==='yoyi';
  const isMedia=/photo|press|host|media|journalist|promoter|agent/.test(roleTxt);
  // Exact same skin/hair/shirt palette & deterministic hash as faceSvg (kinds.js) so 3D cast matches 2D portraits!
  const skins=['#e7bc98','#d49f77','#b57c56','#8a5638','#dfb08a','#c48a62'];
  const hairs=['#1a1513','#382418','#5e3d22','#121318','#7c4324','#a68b67'];
  const shirts=['#265f8f','#b84c37','#227b6c','#6c4a82','#b87a2e','#2f4656'];
  const skin=isPlayer?'#d8a782':skins[kh%skins.length];
  const hair=isPlayer?'#231b15':hairs[(kh>>3)%hairs.length];
  const bgAcc=accentHex||shirts[(kh>>5)%shirts.length];
  const shirt=isPlayer?'#1a1e24':(isWrench?'#2a333d':isMusic?'#20182b':isMedia?'#28303b':shirts[(kh>>7)%shirts.length]);
  const jacket=isPlayer?'#232934':(isWrench?'#1b222a':isMusic?'#1c1824':['#26303d','#3e2c26','#213630','#34273c'][Math.floor(hubHash(id+'j')*4)]);
  const pants=isPlayer?'#14181e':(isWrench?'#232930':h>.5?'#1e2733':'#3b352d');
  const hairStyle=(kh>>2)%3;
  const hasCap=isWrench||(!fem&&kr()<.24);
  const hasShades=isRacer||(isMusic&&!fem)||kr()>.76;

  const M={
    skin:hubStd({color:skin,roughness:.54,metalness:.02,envMapIntensity:.28}),
    shirt:hubStd({color:shirt,roughness:.74,metalness:.04,envMapIntensity:.25}),
    jacket:hubStd({color:jacket,roughness:.66,metalness:.08,envMapIntensity:.30}),
    pants:hubStd({color:pants,roughness:.78,metalness:.03,envMapIntensity:.22}),
    hair:hubStd({color:hair,roughness:.58,metalness:.06,envMapIntensity:.30}),
    shoe:hubStd({color:'#1c2026',roughness:.46,metalness:.10,envMapIntensity:.36}),
    dark:hubStd({color:'#11151a',roughness:.36,metalness:.25,envMapIntensity:.45}),
    lens:hubStd({color:'#0e141c',roughness:.12,metalness:.88,envMapIntensity:.95}),
    trim:hubStd({color:'#eef3f6',roughness:.56,metalness:.08,envMapIntensity:.32}),
    gold:hubStd({color:'#eec458',roughness:.24,metalness:.82,envMapIntensity:.85}),
    accent:hubStd({color:bgAcc,roughness:.48,metalness:.14,envMapIntensity:.42})
  };
  const part=(geo,mt,px,py,pz,rx,rz)=>{
    const o=new T3.Mesh(hubTrack(geo),mt); o.position.set(px,py,pz);
    if(rx) o.rotation.x=rx; if(rz) o.rotation.z=rz;
    o.castShadow=true; o.receiveShadow=true;
    return o;
  };

  // Articulated legs + sculpted athletic sneakers with sole trim
  const legL=new T3.Group(), legR=new T3.Group();
  legL.position.set(fem?-.094:-.112,.88,0); legR.position.set(fem?.094:.112,.88,0);
  const buildLeg=lg=>{
    lg.add(part(new T3.CylinderGeometry(fem?.068:.076,fem?.056:.064,.40,10),M.pants,0,-.20,0));
    lg.add(part(new T3.SphereGeometry(fem?.056:.063,8,6),M.pants,0,-.40,0));
    lg.add(part(new T3.CylinderGeometry(fem?.055:.062,fem?.046:.052,.38,10),M.pants,0,-.59,0));
    lg.add(part(new T3.BoxGeometry(.124,.078,.235),M.shoe,0,-.82,.042));
    lg.add(part(new T3.BoxGeometry(.128,.025,.242),M.trim,0,-.865,.042));
    lg.add(part(new T3.BoxGeometry(.116,.024,.08),M.accent,0,-.80,-.035));
  };
  buildLeg(legL); buildLeg(legR);
  g.add(legL,legR);

  // Pelvis / belt with metallic buckle
  g.add(part(new T3.CylinderGeometry(fem?.148:.168,fem?.152:.172,.09,12),M.dark,0,.90,0));
  g.add(part(new T3.BoxGeometry(.055,.048,.025),M.gold,0,.90,fem?.148:.166));

  // Tapered sculpted torso + shoulder yoke
  const torso=part(new T3.CylinderGeometry(fem?.176:.212,fem?.140:.164,.56,14),M.shirt,0,1.19,0);
  torso.scale.set(fem?1.04:1.18,1,.72);
  g.add(torso);
  const chestCap=part(new T3.SphereGeometry(fem?.175:.210,12,8),M.shirt,0,1.42,0);
  chestCap.scale.set(fem?1.04:1.18,.42,.70);
  g.add(chestCap);

  if(isRacer||isPlayer){
    g.add(part(new T3.BoxGeometry(fem?.34:.40,.085,.265),M.trim,0,1.30,.01));
    g.add(part(new T3.CylinderGeometry(.094,.106,.07,10),M.dark,0,1.47,0));
    g.add(part(new T3.BoxGeometry(fem?.18:.22,.055,.27),M.accent,0,1.37,.01));
    if(isRacer){
      g.add(part(new T3.BoxGeometry(fem?.24:.28,.34,.055),M.dark,0,1.20,-.14));
      g.add(part(new T3.BoxGeometry(fem?.16:.20,.055,.065),M.accent,0,1.22,-.15));
    }
  }else if(isWrench||h>.55){
    g.add(part(new T3.BoxGeometry(.095,.52,.245),M.jacket,fem?-.122:-.148,1.19,.016));
    g.add(part(new T3.BoxGeometry(.095,.52,.245),M.jacket,fem?.122:.148,1.19,.016));
  }
  if(isMusic){
    const ch=part(new T3.TorusGeometry(.088,.014,8,16),M.gold,0,1.42,.085);
    ch.rotation.x=Math.PI*.42; g.add(ch);
  }
  if(isMedia){
    g.add(part(new T3.BoxGeometry(.034,.56,.265),M.dark,0,1.20,.02,0,.55));
    g.add(part(new T3.BoxGeometry(.12,.09,.095),M.dark,.16,.98,.085));
    g.add(part(new T3.CylinderGeometry(.032,.034,.04,10),M.lens,.16,.98,.135,Math.PI/2));
  }

  // Articulated shoulders, upper arms, elbows, forearms & hand anchor
  const armL=new T3.Group(), armR=new T3.Group();
  const foreL=new T3.Group(), foreR=new T3.Group();
  const ax=fem?.224:.272;
  const sleeveMat=isWrench||isPlayer?M.shirt:M.skin;
  armL.position.set(-ax,1.41,0); armR.position.set(ax,1.41,0);
  const buildArm=(arm,fore,side)=>{
    arm.add(part(new T3.SphereGeometry(fem?.058:.066,10,8),M.shirt,0,0,0));
    arm.add(part(new T3.CylinderGeometry(fem?.052:.058,fem?.044:.050,.25,9),M.shirt,0,-.13,0));
    fore.position.set(0,-.26,0);
    fore.add(part(new T3.SphereGeometry(fem?.044:.050,8,6),sleeveMat,0,0,0));
    fore.add(part(new T3.CylinderGeometry(fem?.043:.048,fem?.035:.040,.25,9),sleeveMat,0,-.13,0));
    fore.add(part(new T3.SphereGeometry(.042,8,7),M.skin,0,-.27,0));
    arm.add(fore);
    if(side>0){
      const handAnchor=new T3.Group();
      handAnchor.position.set(0,-.28,.02);
      fore.add(handAnchor);
      return handAnchor;
    }
    return null;
  };
  buildArm(armL,foreL,-1);
  const handR=buildArm(armR,foreR,1);
  g.add(armL,armR);

  // Sculpted neck, ears, contoured head & portrait-matched hairstyle/accessories
  g.add(part(new T3.CylinderGeometry(.052,.062,.13,10),M.skin,0,1.50,0));
  const head=new T3.Group(); head.position.set(0,1.65,0);
  const skull=part(new T3.SphereGeometry(.132,16,12),M.skin,0,0,0);
  skull.scale.set(fem?.94:.98,1.06,.98);
  head.add(skull);
  // Ears
  head.add(part(new T3.SphereGeometry(.024,7,6),M.skin,fem?-.124:-.128,0,0));
  head.add(part(new T3.SphereGeometry(.024,7,6),M.skin,fem?.124:.128,0,0));
  // Hair cap
  head.add(part(new T3.SphereGeometry(.141,14,10,0,TAU,0,Math.PI*.56),M.hair,0,.022,-.012));
  if(fem){
    if(hairStyle===0){
      head.add(part(new T3.SphereGeometry(.065,10,8),M.hair,0,.08,-.12));
      head.add(part(new T3.CylinderGeometry(.052,.030,.28,10),M.hair,0,-.06,-.16,.32));
    }else if(hairStyle===1){
      head.add(part(new T3.CylinderGeometry(.112,.124,.28,12),M.hair,0,-.06,-.075,.12));
    }else{
      head.add(part(new T3.SphereGeometry(.145,14,10,0,TAU,0,Math.PI*.68),M.hair,0,.01,-.02));
    }
  }else if(hairStyle===2&&!isWrench){
    const topHair=part(new T3.SphereGeometry(.118,12,8),M.hair,0,.10,-.01);
    topHair.scale.set(1.05,.55,1.05); head.add(topHair);
  }
  if(hasShades){
    // Sleek dual-lens reflective sport sunglasses
    head.add(part(new T3.BoxGeometry(.072,.042,.028),M.lens,-.044,.018,.122));
    head.add(part(new T3.BoxGeometry(.072,.042,.028),M.lens,.044,.018,.122));
    head.add(part(new T3.BoxGeometry(.024,.014,.024),M.accent,0,.024,.124));
    head.add(part(new T3.BoxGeometry(.168,.010,.030),M.accent,0,.039,.122));
  }else{
    head.add(part(new T3.SphereGeometry(.014,8,6),M.dark,-.042,.018,.122));
    head.add(part(new T3.SphereGeometry(.014,8,6),M.dark,.042,.018,.122));
    head.add(part(new T3.BoxGeometry(.034,.009,.012),M.hair,-.042,.042,.121));
    head.add(part(new T3.BoxGeometry(.034,.009,.012),M.hair,.042,.042,.121));
  }
  if(hasCap){
    head.add(part(new T3.SphereGeometry(.145,12,8,0,TAU,0,Math.PI*.48),M.shirt,0,.038,0));
    head.add(part(new T3.BoxGeometry(.158,.016,.115),M.dark,0,.064,.12));
  }
  if(isMusic){
    const band=part(new T3.TorusGeometry(.142,.014,8,18,Math.PI),M.dark,0,.02,0);
    head.add(band);
    head.add(part(new T3.CylinderGeometry(.044,.044,.028,12),M.accent,-.148,.01,0,0,Math.PI/2));
    head.add(part(new T3.CylinderGeometry(.044,.044,.028,12),M.accent,.148,.01,0,0,Math.PI/2));
  }
  g.add(head);

  const isDry=HUB.opts&&HUB.opts.town==='doh';
  const handProps=hubBuildHandProps(bgAcc,isDry);
  if(handR) handR.add(handProps.group);

  g.userData.limbs={legL,legR,armL,armR,foreL,foreR,head,handR,handProps};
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
  bones.handR=findBone(/righthand$/i);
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

// Loads a Blender-authored architectural hero prop from models/hub/<name>/ (cached per session, shared GPU buffers)
const HUB_PROP_CACHE={};
function hubLoadProp(name){
  if(!name||!(window.THREE&&THREE.GLTFLoader)) return Promise.reject();
  if(HUB_PROP_CACHE[name]) return HUB_PROP_CACHE[name];
  const p=g3Load('models/hub/'+name+'/').then(gl=>{
    const root=gl.scene;
    const maxAniso=G.r&&G.r.capabilities?Math.min(4,G.r.capabilities.getMaxAnisotropy()):1;
    root.traverse(o=>{
      if(o.isMesh){
        o.castShadow=true;
        o.receiveShadow=true;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        for(const M of mats){
          if(!M) continue;
          for(const t of [M.map,M.emissiveMap]) if(t){t.encoding=T3.LinearEncoding; if(maxAniso>1) t.anisotropy=maxAniso;}
          if(G.env){M.envMap=G.env; M.envMapIntensity=.68;}
          M.needsUpdate=true;
        }
      }
    });
    return root;
  }).catch(err=>{delete HUB_PROP_CACHE[name]; throw err;});
  HUB_PROP_CACHE[name]=p;
  return p;
}
function hubAttachProp(hostGroup,fallbackGroup,propName,onReady){
  hubLoadProp(propName).then(src=>{
    if(!HUB.on||!hostGroup||!hostGroup.parent) return;
    const clone=src.clone(true);
    hostGroup.add(clone);
    if(fallbackGroup) fallbackGroup.visible=false;
    if(typeof onReady==='function') onReady(clone);
  }).catch(()=>{});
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
        o.castShadow=false;
        o.receiveShadow=true;
        const mats=Array.isArray(o.material)?o.material:[o.material];
        for(const M of mats){
          if(!M) continue;
          for(const t of [M.map,M.emissiveMap]) if(t){t.encoding=T3.LinearEncoding; if(maxAniso>1) t.anisotropy=maxAniso;}
          if(G.env){M.envMap=G.env; M.envMapIntensity=.45;}
          if(typeof M.roughness==='number') M.roughness=clamp(M.roughness,.46,.74);
          if(typeof M.metalness==='number'&&M.metalness>.24) M.metalness=.24;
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
    // Attach physical 3D handheld props directly onto the GLB skeleton's right hand bone!
    if(actor.rigData&&actor.rigData.bones&&actor.rigData.bones.handR){
      const handB=actor.rigData.bones.handR;
      const isDry=HUB.opts&&HUB.opts.town==='doh';
      const hp=hubBuildHandProps(actor.color||(HUB.opts&&HUB.opts.accent),isDry);
      const worldS=new T3.Vector3();
      res.root.updateMatrixWorld(true);
      handB.getWorldScale(worldS);
      const inv=1/Math.max(.005,worldS.x||1);
      hp.group.scale.setScalar(inv);
      handB.add(hp.group);
      actor.rigHandProps=hp;
    }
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
    const matAl=hubStd({color:'#b4c0ca',roughness:.32,metalness:.78,envMapIntensity:.65});
    const matRub=hubStd({color:'#1d2228',roughness:.82,metalness:.06});
    const box=(w,h,d,m,x,y,z)=>{const o=new T3.Mesh(hubTrack(new T3.BoxGeometry(w,h,d)),m); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; g.add(o); return o;};
    box(1.05,.08,2.2,matAl,0,.46,0);
    for(const sx of [-.48,.48]) for(const sz of [-.92,.92]){
      box(.07,.40,.07,matAl,sx,.26,sz);
      const wh=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.065,.065,.045,10)),matRub);
      wh.rotation.z=Math.PI/2; wh.position.set(sx,.065,sz); wh.castShadow=true; g.add(wh);
    }
    for(const sx of [-.46,.46]) box(.12,.06,2.3,matRub,sx,.52,0);
  }

  const fb=new T3.Group();
  const hullC=isRival?(me&&me.hull||'#b82238'):(me&&me.model==='miami'?'#16171b':(me&&me.hull||'#1f5fd6'));
  const trimC=isRival?(me&&me.trim||'#ffd048'):(me&&me.model==='miami'?'#ff4fa3':(me&&me.trim||'#ffc62a'));
  const slashC=isRival?(me&&me.slash||'#f2f6f8'):(me&&me.model==='miami'?'#35d6e8':(me&&me.slash||trimC));
  const mHull=hubStd({color:hullC,roughness:.24,metalness:.18,envMapIntensity:.72});
  const mTrim=hubStd({color:trimC,roughness:.28,metalness:.22,envMapIntensity:.62});
  const mSlash=hubStd({color:slashC,roughness:.26,metalness:.20,envMapIntensity:.62});
  const mSeat=hubStd({color:'#181c20',roughness:.76,metalness:.06});

  const body=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.12,.42,2.95)),mHull); body.position.set(0,baseY+.26,0); fb.add(body);
  const bow=new T3.Mesh(hubTrack(new T3.ConeGeometry(.58,1.0,4)),mHull); bow.rotation.set(Math.PI/2,Math.PI/4,0); bow.position.set(0,baseY+.24,1.88); fb.add(bow);
  const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.16,.11,2.5)),mTrim); stripe.position.set(0,baseY+.36,.1); fb.add(stripe);
  const hood=new T3.Mesh(hubTrack(new T3.BoxGeometry(.74,.24,1.15)),mSlash); hood.position.set(0,baseY+.56,.58); hood.rotation.x=.14; fb.add(hood);
  const seat=new T3.Mesh(hubTrack(new T3.BoxGeometry(.46,.24,1.35)),mSeat); seat.position.set(0,baseY+.56,-.48); fb.add(seat);
  const bar=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.03,.03,.76,8)),mSeat); bar.rotation.z=Math.PI/2; bar.position.set(0,baseY+.78,.32); fb.add(bar);
  hubCast(fb);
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
        m.castShadow=true; m.receiveShadow=true;
        const M=m.material;
        for(const t of [M.map,M.emissiveMap]) if(t) t.encoding=T3.LinearEncoding;
        if(G.env){M.envMap=G.env; M.envMapIntensity=.65;}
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
  const woodM=hubStd({color:night?'#332419':'#6b4a32',roughness:.72,metalness:.04});
  const darkM=hubStd({color:'#1d242c',roughness:.44,metalness:.42});
  const topM=hubStd({color:night?'#453425':'#916a46',roughness:.36,metalness:.06,envMapIntensity:.55});
  const roofM=hubStd({color:night?'#2a221c':'#7f6448',roughness:.78,metalness:.04});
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
  hubCast(g);
  if(night||evening){
    const pl=new T3.PointLight(0xffb45c,night?1.55:.85,16,1.6); pl.position.set(1.6,2.5,0); g.add(pl);
  }
  return g;
}

// Bistro table: glowing drinks on waterfront bar decks, or warm brass tea lanterns in Doha
function hubBuildBistro(accentHex,night,evening,dry){
  const g=new T3.Group();
  const darkM=hubStd({color:'#1d242c',roughness:.38,metalness:.55});
  const woodM=hubStd({color:'#846042',roughness:.44,metalness:.06,envMapIntensity:.45});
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
  return hubCast(g);
}

// Composite 6-part Dockside Speaker Stack, Audio-Reactive EQ & Live Mic Stand (East Jetty)
function hubBuildSoundStage(accentHex,night,evening){
  const g=new T3.Group();
  const cabM=hubStd({color:'#161b22',roughness:.58,metalness:.24});
  const trimM=hubStd({color:'#aebac6',roughness:.26,metalness:.82,envMapIntensity:.75});
  const coneM=hubStd({color:'#2c3540',roughness:.48,metalness:.30});
  const eqCols=[accentHex||'#35d6e8','#5ce8ff','#ff6fa3','#ffd058',accentHex||'#35d6e8'];

  const sub=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.15,.95,.85)),cabM); sub.position.set(0,.48,0); g.add(sub);
  const top=new T3.Mesh(hubTrack(new T3.BoxGeometry(.95,.75,.72)),cabM); top.position.set(0,1.32,0); g.add(top);
  const w1=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.28,.28,.06,12)),coneM); w1.rotation.z=Math.PI/2; w1.position.set(-.58,.48,0); g.add(w1);
  const w2=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.22,.22,.06,12)),coneM); w2.rotation.z=Math.PI/2; w2.position.set(-.48,1.32,0); g.add(w2);
  // 5 live pulsing equalizer light bars along the speaker brow
  for(let ei=0;ei<5;ei++){
    const eqM=hubTrack(new T3.MeshBasicMaterial({color:eqCols[ei]}));
    const bar=new T3.Mesh(hubTrack(new T3.BoxGeometry(.07,.22,.085)),eqM);
    bar.position.set(-.49,1.64,(ei-2)*.13);
    g.add(bar);
    HUB.eqBars.push({mesh:bar,phase:ei*1.15});
  }
  const mBase=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.20,.22,.04,10)),trimM); mBase.position.set(-1.05,.02,.72); g.add(mBase);
  const mPole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.022,.025,1.42,6)),trimM); mPole.position.set(-1.05,.73,.72); g.add(mPole);
  const micHead=new T3.Mesh(hubTrack(new T3.SphereGeometry(.055,10,8)),trimM); micHead.position.set(-1.12,1.45,.72); g.add(micHead);
  hubCast(g);
  if(night||evening){
    const pl=new T3.PointLight(0x52e0ff,night?1.05:.52,12,1.6); pl.position.set(-.9,2.1,.4); g.add(pl);
  }
  return g;
}

// Tiered Aluminum Spectator Bleachers (East Jetty)
function hubBuildBleachers(){
  const g=new T3.Group();
  const alM=hubStd({color:'#c2ccd6',roughness:.30,metalness:.74,envMapIntensity:.65});
  const frM=hubStd({color:'#2c3540',roughness:.50,metalness:.48});
  for(let r=0;r<3;r++){
    const plank=new T3.Mesh(hubTrack(new T3.BoxGeometry(.36,.07,3.1)),alM);
    plank.position.set(r*.42,.38+r*.36,0); g.add(plank);
    const leg=new T3.Mesh(hubTrack(new T3.BoxGeometry(.10,.38+r*.36,.09)),frM);
    leg.position.set(r*.42,(.38+r*.36)/2,-1.3); g.add(leg);
    const leg2=leg.clone(); leg2.position.z=1.3; g.add(leg2);
  }
  return hubCast(g);
}

// Composite 5-part Town Travel Arch / Marina Shuttle Gate (East Paddock Apron)
function hubBuildTravelGate(accentHex,destLabel,night,evening){
  const g=new T3.Group();
  const postM=hubStd({color:'#c4cfd8',roughness:.32,metalness:.72,envMapIntensity:.60});
  const accM=hubTrack(new T3.MeshBasicMaterial({color:accentHex||'#35d6e8'}));
  for(const gz of [-1.55,1.55]){
    const p=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.10,.12,3.4,8)),postM); p.position.set(0,1.7,gz); g.add(p);
  }
  const sign=new T3.Mesh(
    hubTrack(new T3.BoxGeometry(.22,.85,3.5)),
    hubStd({map:hubBannerTex('TOWN TRAVEL',accentHex,destLabel||'WALK TO ANOTHER SPOT'),roughness:.45,metalness:.10})
  );
  sign.position.set(0,3.15,0); g.add(sign);
  const strip=new T3.Mesh(hubTrack(new T3.BoxGeometry(.26,.09,3.55)),accM); strip.position.set(0,2.68,0); g.add(strip);
  return hubCast(g);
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

// Composite bobbing moored boat (style: 'cruiser' | 'yacht' | 'longtail') — cruiser & yacht upgrade to sculpted Blender marina-yacht!
function hubBuildBoat(style,accentHex,night,evening){
  const g=new T3.Group();
  const fb=new T3.Group();
  const whiteM=hubTrack(new T3.MeshLambertMaterial({color:night?'#8f9ba6':'#eef2f4'}));
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d2934'}));
  const accM=hubTrack(new T3.MeshLambertMaterial({color:accentHex||'#2b74b8'}));
  const glassM=hubTrack(new T3.MeshLambertMaterial({color:night||evening?'#2d425a':'#223c54'}));
  const glowM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd584:0xdce8ee}));

  if(style==='longtail'){
    const woodM=hubTrack(new T3.MeshLambertMaterial({color:'#6e492c'}));
    const hull=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.55,.55,7.2)),woodM); hull.position.y=.18; fb.add(hull);
    const prow=new T3.Mesh(hubTrack(new T3.ConeGeometry(.78,2.4,4)),woodM);
    prow.rotation.set(Math.PI*.36,Math.PI/4,0); prow.position.set(0,.88,4.35); fb.add(prow);
    const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.60,.14,6.4)),accM); stripe.position.y=.38; fb.add(stripe);
    const shade=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.65,.08,3.2)),accM); shade.position.set(0,1.45,-.4); fb.add(shade);
    for(const sx of [-.72,.72]) for(const sz of [-1.8,1.0]){
      const post=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.03,.03,1.2,5)),woodM); post.position.set(sx,.85,sz); fb.add(post);
    }
    const ribbon=new T3.Mesh(hubTrack(new T3.BoxGeometry(.16,.9,.16)),hubTrack(new T3.MeshLambertMaterial({color:'#f24968'})));
    ribbon.position.set(0,1.52,4.9); fb.add(ribbon);
  }else if(style==='yacht'){
    const hull=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.8,1.35,12.5)),whiteM); hull.position.y=.52; fb.add(hull);
    const bow=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.9,3.6,4)),whiteM);
    bow.rotation.set(Math.PI/2,Math.PI/4,0); bow.position.set(0,.58,8.0); fb.add(bow);
    const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.9,.24,11.6)),darkM); stripe.position.y=.98; fb.add(stripe);
    const deck1=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.1,1.15,6.8)),whiteM); deck1.position.set(0,1.72,-.6); fb.add(deck1);
    const win1=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.18,.42,5.4)),glassM); win1.position.set(0,1.76,-.2); fb.add(win1);
    const deck2=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.3,.92,3.8)),whiteM); deck2.position.set(0,2.72,-1.1); fb.add(deck2);
    const arch=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.5,.16,.5)),whiteM); arch.position.set(0,3.55,-1.5); fb.add(arch);
    const mast=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.04,.07,1.4,6)),whiteM); mast.position.set(0,4.25,-1.5); fb.add(mast);
    const nav=new T3.Mesh(hubTrack(new T3.SphereGeometry(.12,6,6)),glowM); nav.position.set(0,4.96,-1.5); fb.add(nav);
  }else{
    const hull=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.3,.85,6.6)),whiteM); hull.position.y=.28; fb.add(hull);
    const bow=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.15,2.2,4)),whiteM);
    bow.rotation.set(Math.PI/2,Math.PI/4,0); bow.position.set(0,.32,4.35); fb.add(bow);
    const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.36,.18,6.0)),accM); stripe.position.y=.52; fb.add(stripe);
    const con=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.05,1.1,1.4)),whiteM); con.position.set(0,1.12,.1); fb.add(con);
    const screen=new T3.Mesh(hubTrack(new T3.BoxGeometry(.98,.48,.12)),glassM); screen.position.set(0,1.52,.78); screen.rotation.x=-.35; fb.add(screen);
    const top=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.75,.1,2.2)),accM); top.position.set(0,2.28,-.05); fb.add(top);
    const ob=new T3.Mesh(hubTrack(new T3.BoxGeometry(.42,.82,.48)),darkM); ob.position.set(0,.62,-3.48); fb.add(ob);
    const nav=new T3.Mesh(hubTrack(new T3.SphereGeometry(.09,6,6)),glowM); nav.position.set(0,2.42,.85); fb.add(nav);
  }
  g.add(fb);
  if(style!=='longtail'){
    hubAttachProp(g,fb,'marina-yacht',clone=>{
      const sc=style==='yacht'?1.18:.86;
      clone.scale.setScalar(sc);
      clone.position.y=-.06;
      clone.traverse(m=>{if(m.isMesh) m.castShadow=false;});
    });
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

// Composite paddock team hauler semi-trailer (upgrades to Blender PLATE ONE RACING #40 Team Hauler!)
function hubBuildHauler(accentHex,night){
  const g=new T3.Group();
  const fb=new T3.Group();
  const bodyM=hubTrack(new T3.MeshLambertMaterial({color:night?'#9aa4ae':'#eaeef2'}));
  const darkM=hubTrack(new T3.MeshLambertMaterial({color:'#1d2329'}));
  const accM=hubTrack(new T3.MeshLambertMaterial({color:accentHex||'#d94832'}));
  const chromeM=hubTrack(new T3.MeshLambertMaterial({color:'#c8d2da'}));

  const trailer=new T3.Mesh(hubTrack(new T3.BoxGeometry(11.4,3.3,2.55)),bodyM); trailer.position.set(-1.2,2.25,0); fb.add(trailer);
  const stripe=new T3.Mesh(hubTrack(new T3.BoxGeometry(11.48,.68,2.60)),accM); stripe.position.set(-1.2,2.15,0); fb.add(stripe);
  const cab=new T3.Mesh(hubTrack(new T3.BoxGeometry(2.6,2.7,2.4)),accM); cab.position.set(5.9,1.95,0); fb.add(cab);
  const hood=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.5,1.55,2.1)),accM); hood.position.set(7.7,1.38,0); fb.add(hood);
  const grille=new T3.Mesh(hubTrack(new T3.BoxGeometry(.12,1.25,1.6)),chromeM); grille.position.set(8.46,1.35,0); fb.add(grille);
  const wGeo=hubTrack(new T3.CylinderGeometry(.52,.52,.36,12));
  for(const wx of [-5.2,-4.0,5.2,7.6]) for(const wz of [-1.22,1.22]){
    const w=new T3.Mesh(wGeo,darkM); w.rotation.x=Math.PI/2; w.position.set(wx,.52,wz); fb.add(w);
  }
  g.add(fb);
  hubAttachProp(g,fb,'team-hauler',clone=>{
    clone.traverse(m=>{if(m.isMesh) m.castShadow=false;});
  });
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
  const litM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd788:0xbcd6e8}));
  const cyanLitM=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0x66e8ff:0x9ad4e4}));

  // Grounded coastal seawall embankment strictly behind the paddock apron (no awkward sand shelf slicing across East/West open water!)
  const wallM=hubTrack(new T3.MeshLambertMaterial({color:night?0x1b222c:townCode==='hav'?hubColor(pal.sand):0x4d555d}));
  const shore=new T3.Mesh(hubTrack(new T3.BoxGeometry(72,1.2,20)),wallM);
  shore.position.set(0,-.76,-30.5); scene.add(shore);
  const farLandM=hubTrack(new T3.MeshLambertMaterial({color:night?0x161f2a:hubColor(pal.sand).lerp(new T3.Color('#4a5c58'),.38)}));
  const farShore=new T3.Mesh(hubTrack(new T3.BoxGeometry(150,1.0,26)),farLandM);
  farShore.position.set(0,-1.48,-76); scene.add(farShore);

  if(townCode==='mia'){
    const bay=new T3.Group(); bay.position.set(-11.5,0,-25.5); bay.rotation.y=.18;
    const bayWallM=hubTrack(new T3.MeshLambertMaterial({color:night?'#384049':'#8b96a0'}));
    const roofM=hubTrack(new T3.MeshLambertMaterial({color:night?'#232b34':'#4f5d6b'}));
    const trimM=hubTrack(new T3.MeshLambertMaterial({color:'#35d6e8'}));
    const shell=new T3.Mesh(hubTrack(new T3.BoxGeometry(9.2,4.8,6.2)),bayWallM); shell.position.y=2.4; bay.add(shell);
    const roof=new T3.Mesh(hubTrack(new T3.BoxGeometry(9.8,.42,6.8)),roofM); roof.position.y=4.9; roof.rotation.x=.06; bay.add(roof);
    const door=new T3.Mesh(hubTrack(new T3.BoxGeometry(4.4,3.4,.18)),hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffb85c:0x2b3640})));
    door.position.set(0,1.72,3.12); bay.add(door);
    const fascia=new T3.Mesh(hubTrack(new T3.BoxGeometry(9.3,.32,.22)),trimM); fascia.position.set(0,4.42,3.12); bay.add(fascia);
    scene.add(bay);

    // Factory Plate One Racing #40 Semi-Hauler parked on the east rear apron facing the marina!
    const miaHauler=hubBuildHauler(accentHex,night);
    miaHauler.position.set(8.2,0,-24.6); miaHauler.rotation.y=-.16;
    scene.add(miaHauler);

    // Sculpted Blender Art-Deco Miami Bayfront Skyline clusters (replaces flat box slabs once loaded!)
    const miaSkyHost=new T3.Group();
    const miaSkyFb=new T3.Group();
    const mCols=['#e2ecf2','#f4d4d8','#cde9eb','#dce4ee'];
    for(let i=0;i<11;i++){
      const bx=-48+i*9.6+(hubHash('mb'+i)-.5)*3, bh=14+hubHash('mh'+i)*28, bw=4.2+hubHash('mw'+i)*3.6;
      const bm=hubTrack(new T3.MeshLambertMaterial({color:night?'#1d293a':mCols[i%mCols.length]}));
      const b=new T3.Mesh(hubTrack(new T3.BoxGeometry(bw,bh,5.5)),bm);
      b.position.set(bx,bh/2-1,-78-hubHash('mz'+i)*14); miaSkyFb.add(b);
      if(night||evening){
        const strip=new T3.Mesh(hubTrack(new T3.BoxGeometry(bw*.7,bh*.78,.2)),i%3===0?cyanLitM:litM);
        strip.position.set(bx,bh/2-1,-75.2-hubHash('mz'+i)*14); miaSkyFb.add(strip);
      }
    }
    miaSkyHost.add(miaSkyFb);
    scene.add(miaSkyHost);
    hubLoadProp('miami-skyline').then(src=>{
      if(!HUB.on||!miaSkyHost.parent) return;
      [
        {x:-24,y:-1.4,z:-82,ry:-.06,sx:1.05,sy:.84},
        {x:24,y:-1.4,z:-86,ry:.14,sx:1.04,sy:.78}
      ].forEach(cfg=>{
        const cl=src.clone(true);
        cl.position.set(cfg.x,cfg.y,cfg.z);
        cl.rotation.y=cfg.ry;
        cl.scale.set(cfg.sx,cfg.sy,1.0);
        cl.traverse(m=>{if(m.isMesh) m.castShadow=false;});
        miaSkyHost.add(cl);
      });
      miaSkyFb.visible=false;
    }).catch(()=>{});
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
      const sc=.90+hubHash('ps'+i)*.34;
      const host=new T3.Group();
      host.position.set(px,-.2,pz);
      host.rotation.y=hubHash('pr'+i)*TAU;
      const palmFb=hubBuildPalm(trunkM,leafM,i+1,sc);
      host.add(palmFb);
      scene.add(host);
      hubAttachProp(host,palmFb,'coastal-palm',clone=>{
        clone.scale.setScalar(sc);
        clone.traverse(m=>{if(m.isMesh) m.castShadow=false;});
        HUB.palms.push({crown:clone,phase:(i+1)*1.7});
      });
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
  const boatConfigs=townCode==='olb'||townCode==='mia'
    ? [{style:'yacht',x:22.5,z:3.2,rot:-2.42},{style:'cruiser',x:-20.0,z:5.6,rot:.28}]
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

  // GLSL Atmospheric Sky Dome with drifting volumetric clouds & glowing sun/moon corona
  const cZen=night?new T3.Color('#050c1a'):evening?new T3.Color('#1c2246'):morning?new T3.Color('#3468a2'):hubColor(pal.zen);
  const cHor=night?new T3.Color('#14243c'):evening?new T3.Color('#ee844e'):morning?new T3.Color('#f6c69c'):hubColor(pal.hor);
  const cSun=night?new T3.Color('#c8dcff'):evening?new T3.Color('#ffb266'):morning?new T3.Color('#ffe0a8'):new T3.Color('#fff7de');
  const sd=pal.sun||[.4,.5,-.7];
  const sunDir=new T3.Vector3(sd[0],night?.45:evening?.16:morning?.26:Math.max(.35,sd[1]),sd[2]).normalize();

  const skyMat=hubTrack(new T3.ShaderMaterial({
    side:T3.BackSide,depthWrite:false,fog:false,
    uniforms:{
      uT:{value:0},
      uZen:{value:cZen.clone()},
      uHor:{value:cHor.clone()},
      uSun:{value:sunDir.clone()},
      uSunCol:{value:cSun.clone()},
      uNight:{value:night?1.0:0.0},
      uWarm:{value:evening?0.85:morning?0.45:0.15}
    },
    vertexShader:`varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform vec3 uZen,uHor,uSun,uSunCol; uniform float uT,uNight,uWarm; varying vec3 vD;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
void main(){
  vec3 d=normalize(vD); float y=max(d.y,0.0);
  vec3 col=mix(uHor,uZen,pow(y,0.52));
  float s=max(dot(d,uSun),0.0);
  // Horizon sunset/sunrise glow band toward sun azimuth + warm coastal city night horizon glow behind skyline (-Z)
  col+=uSunCol*(pow(s,6.0)*0.24*uWarm*exp(-y*3.2));
  float cityDir=smoothstep(-0.15,0.85,-d.z);
  col+=mix(vec3(0.45,0.22,0.44),vec3(0.14,0.42,0.58),0.5+0.5*d.x)*cityDir*exp(-y*5.2)*(uNight*0.42+uWarm*0.18);
  // Crisp sun/moon disc + soft atmospheric halo
  col+=uSunCol*(pow(s,mix(1600.0,2600.0,uNight))*2.2+pow(s,140.0)*0.34+pow(s,16.0)*0.11);
  // Multi-octave drifting clouds tinted warmly by sun
  vec2 cp=d.xz/(y+0.18)*1.55+vec2(uT*0.008,uT*0.003);
  float c=vnoise(cp)*0.55+vnoise(cp*2.15+3.1)*0.28+vnoise(cp*4.4+7.3)*0.17;
  float mask=smoothstep(0.54,0.78,c)*smoothstep(0.02,0.22,y);
  vec3 cCol=mix(vec3(0.96,0.97,1.0),uSunCol,0.35*uWarm+0.25*pow(s,3.0));
  cCol=mix(cCol,vec3(0.18,0.26,0.40),uNight*0.82);
  col=mix(col,cCol,mask*mix(0.72,0.30,uNight));
  gl_FragColor=vec4(col,1.0);
}`
  }));
  scene.add(new T3.Mesh(hubTrack(new T3.SphereGeometry(148,28,16)),skyMat));
  HUB.skyMat=skyMat;

  const hubGlowTex=()=>{
    const c=document.createElement('canvas'); c.width=c.height=32;
    const x=c.getContext('2d'), g=x.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,'rgba(255,255,255,1)');
    g.addColorStop(.32,'rgba(255,244,218,.82)');
    g.addColorStop(.70,'rgba(255,220,160,.24)');
    g.addColorStop(1,'rgba(255,220,160,0)');
    x.fillStyle=g; x.fillRect(0,0,32,32);
    const t=new T3.CanvasTexture(c); t.needsUpdate=true;
    return hubTrack(t);
  };
  const glowSprite=(night||evening)?hubGlowTex():null;

  if(night){
    const sp=[], n=240;
    for(let i=0;i<n;i++){
      const th=hubHash('sa'+i)*TAU, ph=.18+hubHash('sb'+i)*1.2;
      sp.push(Math.cos(th)*Math.cos(ph)*134,Math.sin(ph)*134,Math.sin(th)*Math.cos(ph)*134);
    }
    const sg=hubTrack(new T3.BufferGeometry());
    sg.setAttribute('position',new T3.Float32BufferAttribute(sp,3));
    scene.add(new T3.Points(sg,hubTrack(new T3.PointsMaterial({color:0xfff2dc,size:1.55,map:glowSprite,transparent:true,alphaTest:.02,depthWrite:false,sizeAttenuation:true,fog:false}))));
  }

  // 3-point outdoor lighting with real-time directional soft shadows!
  const hemiSky=night?0x5876b0:evening?0xffc496:morning?0xffe4c6:0xeaf4ff;
  const hemiGnd=night?0x2e2436:hubColor(pal.shal).lerp(new T3.Color('#ffffff'),.22);
  scene.add(new T3.HemisphereLight(hemiSky,hemiGnd,night?.72:evening?.78:.72));

  const sun=new T3.DirectionalLight(night?0xa4c4f4:evening?0xffa460:morning?0xffd8b2:0xfff6e2,night?.58:evening?1.04:1.05);
  sun.position.copy(sunDir).multiplyScalar(42);
  sun.castShadow=true;
  const smSize=W<H?512:1024;
  sun.shadow.mapSize.set(smSize,smSize);
  sun.shadow.camera.left=-22; sun.shadow.camera.right=22;
  sun.shadow.camera.top=22; sun.shadow.camera.bottom=-22;
  sun.shadow.camera.near=5; sun.shadow.camera.far=95;
  sun.shadow.bias=-0.0006;
  sun.shadow.normalBias=0.035;
  scene.add(sun);
  HUB.sunLight=sun;

  const rim=new T3.DirectionalLight(night?0x5084cc:0xbce6ff,night?.45:.38);
  rim.position.set(-sun.position.x*.7,14,-sun.position.z*.7);
  scene.add(rim);

  // GLSL Marina Ocean Shader: Fresnel sky reflections, dual-scrolling normal ripples, sun glitter, pier shoreline foam & dock-light shimmer!
  const wGeo=hubTrack(new T3.PlaneGeometry(260,260,64,64));
  wGeo.rotateX(-Math.PI/2);
  const wDeep=hubColor(pal.deep), wShal=hubColor(pal.shal);
  if(night){wDeep.multiplyScalar(.24); wShal.multiplyScalar(.28);}
  else if(evening){wDeep.lerp(new T3.Color('#201c34'),.35); wShal.lerp(new T3.Color('#4a3444'),.24);}
  const fogCol=new T3.Color(night?0x0c1728:evening?0x7e4d46:hubColor(pal.hor));
  const detTex=(G.u&&G.u.uDet&&G.u.uDet.value)?G.u.uDet.value:g3Detail();
  const waterMat=hubTrack(new T3.ShaderMaterial({
    uniforms:{
      uT:{value:0},
      uDet:{value:detTex},
      uDeep:{value:wDeep},
      uShal:{value:wShal},
      uZen:{value:cZen.clone()},
      uHor:{value:cHor.clone()},
      uFogCol:{value:fogCol},
      uFogD:{value:night?.0095:.0048},
      uSun:{value:sunDir.clone()},
      uSunCol:{value:cSun.clone()},
      uGlow:{value:night?1.0:evening?0.62:0.0}
    },
    vertexShader:`uniform float uT; varying vec3 vW; varying float vH;
void main(){
  vec4 w=modelMatrix*vec4(position,1.0);
  float h=sin(w.x*0.17+uT*1.35)*0.095+cos(w.z*0.14-uT*1.05)*0.080+sin((w.x+w.z)*0.09+uT*0.75)*0.055;
  w.y+=h; vH=h; vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
    fragmentShader:`uniform float uT,uFogD,uGlow; uniform sampler2D uDet;
uniform vec3 uDeep,uShal,uZen,uHor,uFogCol,uSun,uSunCol;
varying vec3 vW; varying float vH;
float boxD(vec2 p,vec2 c,vec2 b){vec2 q=abs(p-c)-b; return length(max(q,0.0))+min(max(q.x,q.y),0.0);}
void main(){
  vec3 V=cameraPosition-vW; float d=length(V); V/=max(d,0.001);
  vec2 uv1=vW.xz*0.042+vec2(uT*0.032,uT*0.022);
  vec2 uv2=vW.zx*0.018+vec2(-uT*0.018,uT*0.014);
  vec3 t1=texture2D(uDet,uv1).rgb;
  vec3 t2=texture2D(uDet,uv2).rgb;
  vec2 g=((t1.rg-0.5)*0.55+(t2.rg-0.5)*0.75);
  // Subtle large swell slope
  g+=vec2(cos(vW.x*0.17+uT*1.35)*0.05,-sin(vW.z*0.14-uT*1.05)*0.045);
  vec3 n=normalize(vec3(-g.x,1.0,-g.y));
  float nv=max(dot(n,V),0.0);
  float fres=0.035+0.965*pow(1.0-nv,4.4);
  vec3 R=reflect(-V,n); R.y=abs(R.y);
  vec3 sky=mix(uHor,uZen,pow(R.y,0.52));
  // Distance to the 4 marina deck rectangles for turquoise shallows & shoreline foam
  float dPier=min(
    min(boxD(vW.xz,vec2(0.0,1.0),vec2(7.0,10.8)),boxD(vW.xz,vec2(-10.8,-1.6),vec2(4.1,8.2))),
    min(boxD(vW.xz,vec2(10.2,-3.2),vec2(3.6,6.5)),boxD(vW.xz,vec2(0.0,-15.5),vec2(15.2,6.1)))
  );
  float nearShore=smoothstep(18.0,0.0,dPier);
  vec3 body=mix(uDeep,uShal,clamp(0.18+0.44*nv*nv+0.38*nearShore+0.35*vH,0.0,1.0));
  vec3 col=mix(body,sky,fres*0.84);
  // Crisp sun/moon water glitter path
  float sd=max(dot(R,uSun),0.0);
  col+=uSunCol*(pow(sd,280.0)*1.60+pow(sd,22.0)*0.16);
  // Stretched neon & lantern reflections dancing across dark evening/night ripples (Velvet Bar, East Stage, Gantry & Yacht underglow!)
  if(uGlow>0.01){
    float rip=0.45+0.55*pow(0.5+0.5*sin(t1.b*14.0+uT*3.0+g.x*6.0),1.4);
    float beat=0.78+0.22*sin(uT*5.8);
    float dBar=length((vW.xz-vec2(-13.8,-2.5))*vec2(1.0,0.68));
    float dPierL=length(vW.xz-vec2(0.0,2.5));
    float dStg=length((vW.xz-vec2(13.2,-6.0))*vec2(1.0,0.72));
    float dYachtE=length(vW.xz-vec2(22.5,3.2));
    float dYachtW=length(vW.xz-vec2(-20.0,5.6));
    col+=vec3(1.0,0.62,0.30)*(exp(-dBar*0.085)*0.72+exp(-dPierL*0.070)*0.38)*uGlow*rip;
    col+=vec3(1.0,0.28,0.58)*exp(-dBar*0.13)*0.34*uGlow*rip;
    col+=vec3(0.20,0.88,1.0)*exp(-dStg*0.082)*0.74*uGlow*rip*beat;
    col+=vec3(1.0,0.26,0.54)*exp(-dStg*0.125)*0.36*uGlow*rip*(1.25-beat*0.35);
    col+=vec3(0.14,0.86,0.98)*(exp(-dYachtE*0.15)+exp(-dYachtW*0.15))*0.42*uGlow*rip;
  }
  // Animated shoreline foam lapping right along the pier pilings & seawall
  float foamNoise=t1.b*0.6+t2.b*0.4;
  float shoreWave=smoothstep(1.65,0.0,abs(dPier-0.25-sin(uT*1.8+foamNoise*5.0)*0.22));
  float foam=shoreWave*smoothstep(0.36,0.68,foamNoise+0.18)*0.72;
  col=mix(col,mix(vec3(0.92,0.96,0.98),uHor,0.22),clamp(foam,0.0,0.78));
  float fg=1.0-exp(-pow(d*uFogD,2.0));
  gl_FragColor=vec4(mix(col,uFogCol,clamp(fg,0.0,1.0)),1.0);
}`
  }));
  const water=new T3.Mesh(wGeo,waterMat);
  water.position.y=-1.15;
  scene.add(water);
  HUB.water=water; HUB.waterMat=waterMat; HUB.waterPos=null; HUB.waterBase=null;

  // ZONE A/C/D/B: PBR Walkable Marina Pier Decks & Concrete Paddock Apron (satin-damp reflective sheen at night/evening!)
  const stonePier=['doh','olb','gyr'].includes(townCode);
  const deckRough=night?(stonePier?.48:.46):evening?(stonePier?.56:.54):(stonePier?.68:.60);
  const deckEnv=night?.56:evening?.46:.34;
  const deckMat=hubStd({map:hubDeckTex(stonePier,4,7),roughness:deckRough,metalness:.04,envMapIntensity:deckEnv});
  const deck=new T3.Mesh(hubTrack(new T3.BoxGeometry(14.0,.42,21.6)),deckMat);
  deck.position.set(0,-.21,1.0); deck.receiveShadow=true;
  scene.add(deck); HUB.walkMeshes.push(deck);

  // ZONE C: West Waterfront Bar & Lounge Deck
  const westMat=hubStd({map:hubDeckTex(stonePier,2.5,5),roughness:deckRough,metalness:.04,envMapIntensity:deckEnv});
  const westDeck=new T3.Mesh(hubTrack(new T3.BoxGeometry(8.2,.42,16.4)),westMat);
  westDeck.position.set(-10.8,-.21,-1.6); westDeck.receiveShadow=true;
  scene.add(westDeck); HUB.walkMeshes.push(westDeck);

  // ZONE D: East Sound Stage & Lookout Jetty
  const eastMat=hubStd({map:hubDeckTex(stonePier,2.2,4),roughness:deckRough,metalness:.04,envMapIntensity:deckEnv});
  const eastDeck=new T3.Mesh(hubTrack(new T3.BoxGeometry(7.2,.42,13.0)),eastMat);
  eastDeck.position.set(10.2,-.21,-3.2); eastDeck.receiveShadow=true;
  scene.add(eastDeck); HUB.walkMeshes.push(eastDeck);

  // ZONE B: Walkable Concrete Paddock Apron with painted PIT 01 / PADDOCK / TOWN GATE markings
  const apronMat=hubStd({map:hubApronTex(night,accentHex),roughness:night||evening?.64:.78,metalness:.03,envMapIntensity:.28});
  const apron=new T3.Mesh(hubTrack(new T3.BoxGeometry(30.4,.44,12.2)),apronMat);
  apron.position.set(0,-.22,-15.5); apron.receiveShadow=true;
  scene.add(apron); HUB.walkMeshes.push(apron);

  // Painted yellow paddock safety stripe separating apron & pier
  const stripeM=hubTrack(new T3.MeshBasicMaterial({color:night?'#9a7f2d':'#e5be3b'}));
  const lineA=new T3.Mesh(hubTrack(new T3.BoxGeometry(28,.02,.18)),stripeM);
  lineA.position.set(0,.012,-9.8); scene.add(lineA);

  // Perimeter curbs only along open water edges
  const timberMat=hubStd({color:stonePier?'#6c7072':'#3b2b1e',roughness:.74,metalness:.04});
  const curb=(w,d,cx,cz)=>{const m=new T3.Mesh(hubTrack(new T3.BoxGeometry(w,.16,d)),timberMat); m.position.set(cx,.08,cz); m.castShadow=true; m.receiveShadow=true; scene.add(m);};
  curb(.28,5.2,-6.86,9.2);
  curb(.28,8.4,6.86,7.5);
  curb(4.6,.28,-4.5,11.66);
  curb(4.6,.28,4.5,11.66);
  curb(.28,16.4,-14.76,-1.6);
  curb(8.2,.28,-10.8,6.46);
  curb(.28,13.0,13.66,-3.2);
  curb(7.2,.28,10.2,3.16);

  // South Launch Ramp / Practice Slip sloping into the bay
  const ramp=new T3.Mesh(hubTrack(new T3.BoxGeometry(4.4,.18,3.2)),hubStd({color:'#4a5259',roughness:.58,metalness:.08}));
  ramp.position.set(0,-.48,12.9); ramp.rotation.x=.34; ramp.receiveShadow=true; scene.add(ramp);
  hubAddSpot(scene,{kind:'launch',id:'launch',name:'Launch Slip · Practice Ride',x:0,z:10.3,r0:1.05,r1:1.25,rad:2.6,color:'#35d6e8',zone:'pier'});

  // Pilings & perimeter dock lanterns
  const pileGeo=hubTrack(new T3.CylinderGeometry(.20,.23,2.5,10));
  const capGeo=hubTrack(new T3.CylinderGeometry(.22,.22,.08,10));
  const lampMat=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffcb78:0xdce4e8}));
  const capMat=hubStd({color:'#231a14',roughness:.45,metalness:.45});
  const postMat=hubStd({color:'#262d34',roughness:.38,metalness:.65});
  const pileCoords=[
    [-14.9,-8.0],[-14.9,-2.0],[-14.9,4.0],[-14.9,6.6],[-10.8,6.6],[-7.0,11.4],
    [7.0,11.4],[7.0,6.6],[13.8,3.2],[13.8,-2.5],[13.8,-8.2]
  ];
  pileCoords.forEach(([px,pz],idx)=>{
    const p=new T3.Mesh(pileGeo,timberMat); p.position.set(px,-.25,pz); p.castShadow=true; p.receiveShadow=true; scene.add(p);
    const cap=new T3.Mesh(capGeo,capMat); cap.position.set(px,1.02,pz); scene.add(cap);
    if(idx%2===0){
      const bulb=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.11,.11,.18,8)),lampMat);
      bulb.position.set(px,.88,pz); scene.add(bulb);
    }
  });

  // Tall string-light poles & catenary warm festoon bulbs spanning the main pier
  const bulbGeo=hubTrack(new T3.SphereGeometry(.075,6,5));
  const wireMat=hubTrack(new T3.MeshBasicMaterial({color:0x1b2026}));
  const bulbMat=hubTrack(new T3.MeshBasicMaterial({color:night||evening?0xffd37a:0xe8ecee}));
  for(const sz of [-3.5,3.6]){
    for(const sx of [-6.8,6.8]){
      const pole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.055,.07,5.2,6)),postMat);
      pole.position.set(sx,2.6,sz); pole.castShadow=true; scene.add(pole);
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
    const pl1=new T3.PointLight(0xffb45c,night?1.65:.95,24,1.6); pl1.position.set(-4.5,3.3,-2.5); scene.add(pl1);
    const pl2=new T3.PointLight(0xffb45c,night?1.65:.95,24,1.6); pl2.position.set(4.5,3.3,2.5); scene.add(pl2);
    const pl3=new T3.PointLight(0x6fd4ff,night?.85:.42,20,1.6); pl3.position.set(0,3.2,-14.5); scene.add(pl3);

    // Warm drifting lantern embers / coastal fireflies floating gently across the pier & bar deck
    const ec=56, ep=new Float32Array(ec*3);
    for(let i=0;i<ec;i++){
      ep[i*3]=(hubHash('ex'+i)-.5)*28;
      ep[i*3+1]=.4+hubHash('ey'+i)*3.8;
      ep[i*3+2]=-14+hubHash('ez'+i)*24;
    }
    const eg=hubTrack(new T3.BufferGeometry());
    const eAttr=new T3.BufferAttribute(ep,3);
    eg.setAttribute('position',eAttr);
    const ePts=new T3.Points(eg,hubTrack(new T3.PointsMaterial({
      color:0xffcf78,size:night?.22:.16,map:glowSprite,transparent:true,alphaTest:.02,opacity:night?.78:.52,
      blending:T3.AdditiveBlending,depthWrite:false
    })));
    scene.add(ePts);
    HUB.embers=ePts; HUB.emberPos=eAttr;
  }

  // Paddock entrance gantry arch (Blender aluminum box-truss + Nine Waters World Tour backlit sign) + animated feather flags
  const gantryHost=new T3.Group(); gantryHost.position.set(0,0,-9.3);
  const gantryFb=new T3.Group();
  const gPoleM=hubStd({color:'#c5cfd6',roughness:.30,metalness:.75,envMapIntensity:.65});
  for(const gx of [-4.6,4.6]){
    const leg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.11,.13,4.2,8)),gPoleM); leg.position.set(gx,2.1,0); gantryFb.add(leg);
  }
  const board=new T3.Mesh(
    hubTrack(new T3.BoxGeometry(9.6,1.15,.22)),
    hubStd({map:hubBannerTex(HUB_TOWN_TITLE[townCode]||'PRO TOUR PADDOCK',accentHex,HUB.opts&&HUB.opts.placeName),roughness:.44,metalness:.08})
  );
  board.position.set(0,3.85,0); gantryFb.add(board);
  gantryHost.add(hubCast(gantryFb));
  scene.add(gantryHost);
  hubAttachProp(gantryHost,gantryFb,'marina-arch');

  // 4 fluttering race feather flags across the waterfront
  const flagCoords=[[-6.6,-9.4,accentHex,0],[6.6,-9.4,'#35d6e8',1.6],[-13.4,-9.4,'#ffd048',3.1],[12.8,-9.4,accentHex,4.5]];
  flagCoords.forEach(([fx,fz,fc,ph])=>{
    const fl=hubBuildFeatherFlag(fc,ph); fl.position.set(fx,0,fz); scene.add(fl);
  });

  // Two paddock canopy bays flanking the gantry: West -> Bay 7 Factory Pit, East -> Pro Blue Hospitality & Tire Canopy!
  const tentColors=[hubColor(accentHex,'#ff8a3d'),new T3.Color('#1f6fd1')];
  const poleMat=hubStd({color:'#c8d2d8',roughness:.30,metalness:.72});
  const redM=hubStd({color:'#c9362b',roughness:.34,metalness:.48,envMapIntensity:.55});
  const darkM=hubStd({color:'#1d232a',roughness:.68,metalness:.14});
  let westPitFb=null, eastPitFb=null;
  [-4.1,3.9].forEach((tx,i)=>{
    const tz=-7.0, host=new T3.Group(); host.position.set(tx,0,tz);
    const tg=new T3.Group();
    const roofM=hubStd({color:tentColors[i],roughness:.76,metalness:.04});
    const roof=new T3.Mesh(hubTrack(new T3.ConeGeometry(2.7,.95,4)),roofM);
    roof.rotation.y=Math.PI/4; roof.position.y=3.15; tg.add(roof);
    const valance=new T3.Mesh(hubTrack(new T3.BoxGeometry(3.8,.28,3.8)),roofM);
    valance.position.y=2.56; tg.add(valance);
    for(const lx of [-1.82,1.82]) for(const lz of [-1.82,1.82]){
      const leg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.045,2.6,6)),poleMat);
      leg.position.set(lx,1.3,lz); tg.add(leg);
    }
    host.add(hubCast(tg));
    scene.add(host);
    if(i===0){
      westPitFb=tg;
      hubAttachProp(host,tg,'pit-bay');
    }else{
      eastPitFb=tg;
      hubAttachProp(host,tg,'pit-east');
    }
  });

  // ZONE A/B PROP: Interactive Wrench Bench hotspot (fallback tool chest hidden once Blender pit-bay loads)
  const chest=new T3.Mesh(hubTrack(new T3.BoxGeometry(1.1,.95,.55)),redM); chest.position.set(-4.6+4.1,.48,-7.8+7.0); chest.castShadow=true; chest.receiveShadow=true;
  if(westPitFb) westPitFb.add(chest); else scene.add(chest);
  hubAddSpot(scene,{kind:'bench',id:'bench',name:'Wrench Bench · Tune & Repair',x:-4.6,z:-7.4,r0:.85,r1:1.02,rad:2.5,color:accentHex,zone:'pier'});
  for(let k=0;k<3;k++){
    const jug=new T3.Mesh(hubTrack(new T3.BoxGeometry(.26,.42,.26)),k===1?hubStd({color:'#e8b828',roughness:.44,metalness:.10}):redM);
    jug.position.set(-3.4+4.1+k*.34,.21,-7.9+7.0); jug.castShadow=true;
    if(westPitFb) westPitFb.add(jug); else scene.add(jug);
  }
  // Fallback east pit tires & cooler (hidden automatically once Blender pit-east finishes loading)
  const tireGeo=hubTrack(new T3.TorusGeometry(.32,.12,8,14));
  for(let k=0;k<2;k++){
    const tr=new T3.Mesh(tireGeo,darkM); tr.rotation.x=Math.PI/2; tr.position.set(5.4-3.9,.12+k*.22,-6.8+7.0); tr.castShadow=true;
    if(eastPitFb) eastPitFb.add(tr); else scene.add(tr);
  }
  const cooler=new T3.Mesh(hubTrack(new T3.BoxGeometry(.72,.44,.44)),hubStd({color:'#237cc2',roughness:.36,metalness:.08}));
  cooler.position.set(3.2-3.9,.22,-7.6+7.0); cooler.castShadow=true;
  if(eastPitFb) eastPitFb.add(cooler); else scene.add(cooler);
  const lid=new T3.Mesh(hubTrack(new T3.BoxGeometry(.76,.08,.48)),hubStd({color:'#eef2f5',roughness:.36,metalness:.05}));
  lid.position.set(3.2-3.9,.46,-7.6+7.0); lid.castShadow=true;
  if(eastPitFb) eastPitFb.add(lid); else scene.add(lid);

  // ZONE B: Standings & Race Schedule Display Board (back center of apron)
  const brdG=new T3.Group(); brdG.position.set(0,0,-19.2);
  for(const bx of [-1.85,1.85]){
    const leg=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.07,.08,2.6,6)),gPoleM); leg.position.set(bx,1.3,0); brdG.add(leg);
  }
  const brdFace=new T3.Mesh(
    hubTrack(new T3.BoxGeometry(3.8,1.9,.16)),
    hubStd({map:hubBoardTex(HUB.opts&&HUB.opts.board,accentHex),roughness:.38,metalness:.08})
  );
  brdFace.position.set(0,1.75,0); brdG.add(brdFace);
  scene.add(hubCast(brdG));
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

  // ZONE C: West Waterfront Bar / Velvet Tide Lounge Pavilion (Blender hero asset!) + Bistro Tables + Marina Torches
  const isDry=townCode==='doh';
  const barHost=new T3.Group(); barHost.position.set(-12.4,0,-2.5);
  const barFb=hubBuildWaterfrontBar(accentHex,night,evening);
  barHost.add(barFb);
  if(night||evening){
    const barLight=new T3.PointLight(0xffb45c,night?1.65:.95,18,1.5); barLight.position.set(1.8,2.6,0); barHost.add(barLight);
  }
  scene.add(barHost);
  if(!isDry) hubAttachProp(barHost,barFb,'velvet-bar');
  hubAddSpot(scene,{kind:'bar',id:'bar',name:isDry?'Waterfront Lounge · Work the Room':'Velvet Tide Bar · Work the Room',x:-10.0,z:-2.5,r0:.95,r1:1.12,rad:2.7,color:accentHex,zone:'bar'});
  const b1=hubBuildBistro(accentHex,night,evening,isDry); b1.position.set(-8.2,0,2.8); scene.add(b1);
  const b2=hubBuildBistro(accentHex,night,evening,isDry); b2.position.set(-10.6,0,3.6); scene.add(b2);
  const umbPole=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.045,.055,2.5,6)),gPoleM); umbPole.position.set(-12.6,1.25,4.6); umbPole.castShadow=true; scene.add(umbPole);
  const umbTop=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.75,.55,8)),hubStd({color:accentHex||'#ff8a3d',roughness:.76}));
  umbTop.position.set(-12.6,2.45,4.6); umbTop.castShadow=true; scene.add(umbTop);
  [[-14.2,-6.8],[-14.2,1.6],[-14.2,5.8]].forEach(([tx,tz],ti)=>{
    const tc=hubBuildTorch(night,evening,ti*2.1); tc.position.set(tx,0,tz); scene.add(tc);
  });

  // ZONE D: East Sound Stage (Blender EAST JETTY LIVE hero stage + live pulsing EQ overlay!), Spectator Bleachers & Sunset Lookout Bench
  const stageHost=new T3.Group(); stageHost.position.set(11.6,0,-6.2);
  const stageFb=hubBuildSoundStage(accentHex,night,evening);
  stageHost.add(stageFb);
  const eqCols=[accentHex||'#35d6e8','#5ce8ff','#ff6fa3','#ffd058','#35d6e8'];
  for(let ei=0;ei<5;ei++){
    const eqM=hubTrack(new T3.MeshBasicMaterial({color:eqCols[ei]}));
    const bar=new T3.Mesh(hubTrack(new T3.BoxGeometry(.055,.22,.095)),eqM);
    bar.position.set(-.45,.74,(ei-2)*.18-.05);
    stageHost.add(bar);
    HUB.eqBars.push({mesh:bar,phase:ei*1.15+.4});
  }
  if(night||evening){
    const stgLight=new T3.PointLight(0x52e0ff,night?1.25:.65,16,1.5); stgLight.position.set(-1.1,2.6,.2); stageHost.add(stgLight);
  }
  scene.add(stageHost);
  hubAttachProp(stageHost,stageFb,'sound-stage');
  hubAddSpot(scene,{kind:'mic',id:'mic',name:'Dockside Mic · Freestyle / Studio',x:10.1,z:-5.6,r0:.9,r1:1.08,rad:2.6,color:'#35d6e8',zone:'east'});
  const bleach=hubBuildBleachers(); bleach.position.set(11.9,0,-2.0); scene.add(bleach);
  const bWood=hubStd({color:'#6e4c30',roughness:.66,metalness:.04});
  const benchSeat=new T3.Mesh(hubTrack(new T3.BoxGeometry(.56,.10,2.2)),bWood); benchSeat.position.set(12.2,.48,1.2); benchSeat.castShadow=true; benchSeat.receiveShadow=true; scene.add(benchSeat);
  for(const bz of [.4,2.0]){
    const leg=new T3.Mesh(hubTrack(new T3.BoxGeometry(.44,.44,.12)),darkM); leg.position.set(12.2,.22,bz); leg.castShadow=true; scene.add(leg);
  }
  hubAddSpot(scene,{kind:'lookout',id:'lookout',name:'Waterfront Overlook · Catch Breath',x:11.2,z:1.2,r0:.85,r1:1.02,rad:2.5,color:'#ff6fa3',zone:'east'});

  // Place-specific 3D venue prop accents so Pits, Bar/Club, and Beach/Water spots feel visually distinct
  const pk=String((HUB.opts&&HUB.opts.placeKind)||'').toLowerCase();
  if(/pits|shop|paddock|garage|hauler|work|yard|techbay/.test(pk)){
    const drumM=hubStd({color:'#1f5ca8',roughness:.36,metalness:.55});
    const drumG=hubTrack(new T3.CylinderGeometry(.30,.30,.86,12));
    [[6.4,-12.2],[7.1,-12.4],[6.75,-11.7]].forEach(([dx,dz])=>{
      const d=new T3.Mesh(drumG,drumM); d.position.set(dx,.43,dz); d.castShadow=true; scene.add(d);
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
      const p=new T3.Mesh(hubTrack(new T3.CylinderGeometry(.04,.05,2.35,6)),gPoleM); p.position.set(ux,1.18,uz); p.castShadow=true; scene.add(p);
      const c=new T3.Mesh(hubTrack(new T3.ConeGeometry(1.45,.46,8)),hubStd({color:umbCols[ui],roughness:.76}));
      c.position.set(ux,2.32,uz); c.castShadow=true; scene.add(c);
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

  // Enable ACES Filmic Tone Mapping + Soft PCF Shadows while inside the 3D Marina (restored cleanly in hub3Dispose)
  if(G.r){
    HUB.prevRender={
      tm:G.r.toneMapping,
      exp:G.r.toneMappingExposure,
      sh:G.r.shadowMap?G.r.shadowMap.enabled:false,
      shType:G.r.shadowMap?G.r.shadowMap.type:T3.PCFShadowMap
    };
    G.r.toneMapping=T3.ACESFilmicToneMapping;
    G.r.toneMappingExposure=night?1.18:evening?1.10:morning?1.06:1.02;
    if(G.r.shadowMap){
      G.r.shadowMap.enabled=true;
      G.r.shadowMap.type=T3.PCFSoftShadowMap;
    }
  }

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

  // Subtle ambient-occlusion contact disc directly under feet (complements real-time directional shadows)
  const shGeo=hubTrack(new T3.CircleGeometry(.36,18));
  const shMat=hubTrack(new T3.MeshBasicMaterial({color:0x04070c,transparent:true,opacity:night?.24:.26,depthWrite:false}));
  const addShadow=grp=>{const s=new T3.Mesh(shGeo,shMat); s.rotation.x=-Math.PI/2; s.position.y=.014; grp.add(s);};

  // Player avatar: chosen hero model (m1 cycles race/club/casual by time of day; f1/m2/f2 use their rigged pro model)
  const plGroup=new T3.Group(); plGroup.position.set(0,0,5.6);
  const plFb=hubBuildActor('player',HUB.opts.accent,true);
  plGroup.add(plFb); addShadow(plGroup); scene.add(plGroup);
  HUB.pl={group:plGroup,fallback:plFb,color:HUB.opts.accent||'#35d6e8',x:0,z:5.6,yaw:Math.PI,speed:0,bob:0,emote:0,mixer:null,acts:null,rigWrap:null,rigRoot:null,rigData:null,rigHandProps:null,moveBlend:0,lookYaw:0,lookPitch:0,mode:'idle'};
  const av=HUB.opts.me&&HUB.opts.me.avatar;
  const heroRig=av&&/^(f1|m2|f2)$/.test(av)?'hero-'+av:HUB.opts.raceDay?'hero-race':(night||evening)?'hero-club':'hero-casual';
  hubAttachRig(HUB.pl,heroRig,false);

  // Present NPCs distributed across all 4 zones — every NPC gets a distinct gender-matched photorealistic 2K PBR GLB rig!
  const HUB_RIGS={
    camille:{rig:'camille',g:'w'},nico:{rig:'nico',g:'m'},vale:{rig:'vale',g:'w'},
    dalia:{rig:'dalia',g:'w'},jali:{rig:'jali',g:'w'},lux:{rig:'lux',g:'w'},
    nour:{rig:'nour',g:'w'},rory:{rig:'rory',g:'m'},yoyi:{rig:'yoyi',g:'m'},
    quinn:{rig:'quinn',g:'w'},sienna:{rig:'sienna',g:'w'},mateo:{rig:'mateo',g:'m'},
    marisa:{rig:'marisa',g:'w'},teo:{rig:'teo',g:'m'},ari:{rig:'ari',g:'m'},
    marlo:{rig:'marlo',g:'w'},boyd:{rig:'boyd',g:'m'},hap:{rig:'hap',g:'m'}
  };
  const RIG_POOL_W=['vale','camille','sienna','dalia','jali','lux','nour','quinn','marisa','marlo'];
  const RIG_POOL_M=['nico','mateo','rory','yoyi','teo','ari','boyd','hap'];
  const people=Array.isArray(HUB.opts.people)?HUB.opts.people.slice(0,10):[];
  // Reserve exact personal rigs first so named cast present here always keep their signature 2K model
  const usedRig=new Set();
  const exactMap=new Map();
  for(const p of people){
    const entry=HUB_RIGS[p.id];
    const pGen=p.gender||(p.g==='she'?'w':p.g==='he'?'m':'');
    if(entry&&(!pGen||pGen===entry.g)&&!usedRig.has(entry.rig)){
      usedRig.add(entry.rig);
      exactMap.set(p.id,entry.rig);
    }
  }
  const pickFallbackRig=(id,pGen)=>{
    const pool=pGen==='w'?RIG_POOL_W:pGen==='m'?RIG_POOL_M:RIG_POOL_W.concat(RIG_POOL_M);
    const start=Math.floor(hubHash('rig'+id)*pool.length);
    for(let k=0;k<pool.length;k++){
      const cand=pool[(start+k)%pool.length];
      if(!usedRig.has(cand)){usedRig.add(cand); return cand;}
    }
    return null;
  };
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
      mark:p.mark||'',rom:!!p.rom,canDate:!!p.canDate,hasBeat:!!p.hasBeat,racer:!!p.racer,
      isClaim:!!p.isClaim,isRival:!!p.isRival,
      canChat:!!p.canChat,canFollow:!!p.canFollow,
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
      dramaT:0,dramaCd:0,
      sayTxt:'',sayT:0,sayCd:0,
      mixer:null,acts:null,rigWrap:null,rigRoot:null,rigData:null,rigHandProps:null,mode:'idle'
    };
    const pGen=p.gender||(p.g==='she'?'w':p.g==='he'?'m':'');
    const rigName=exactMap.get(p.id)||pickFallbackRig(p.id,pGen);
    if(rigName) hubAttachRig(npc,rigName,false);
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
  if(G.r&&HUB.prevRender){
    G.r.toneMapping=HUB.prevRender.tm;
    G.r.toneMappingExposure=HUB.prevRender.exp;
    if(G.r.shadowMap){
      G.r.shadowMap.enabled=HUB.prevRender.sh;
      G.r.shadowMap.type=HUB.prevRender.shType;
    }
    HUB.prevRender=null;
  }
  const disposeActor=a=>{
    if(!a) return;
    if(a.rigHandProps&&a.rigHandProps.group&&a.rigHandProps.group.parent){
      a.rigHandProps.group.parent.remove(a.rigHandProps.group);
    }
    a.rigHandProps=null;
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
  HUB.eqBars=[]; HUB.embers=null; HUB.emberPos=null; HUB.sunLight=null;
  HUB.walkMeshes=[]; HUB.pickTargets=[]; HUB.floats=[];
  HUB.pl=null; HUB.ski=null; HUB.skiRing=null; HUB.autoMark=null;
  HUB.water=null; HUB.waterPos=null; HUB.waterBase=null; HUB.waterMat=null; HUB.skyMat=null; HUB.scene=null; HUB.cam=null;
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

// Trigger an in-world 3D character reaction (wave/nod, speech bubble, +Bond badge & tactile shoulder particle burst)
function hub3Emote(id,kind,line,badge){
  if(!HUB.on) return false;
  hubAudSfx(kind||'wave');
  if(HUB.pl) HUB.pl.emote=1.1;
  const n=HUB.npcs.find(o=>o.id===id);
  if(!n) return false;
  n.greet=1.7;
  if(line){n.sayTxt=String(line).slice(0,115); n.sayT=5.4; n.sayCd=7.0;}
  const col=kind==='flirt'?'#ff6fa3':kind==='grudge'||kind==='tune'?'#35d6e8':kind==='follow'?'#ffd058':'#ffe066';
  if(badge){
    HUB.floats.push({x:n.x,y:2.35,z:n.z,text:badge,col,t:2.6,max:2.6});
  }
  const sym=kind==='flirt'?'♥':kind==='mic'||kind==='stage'?'♪':'✦';
  for(let k=0;k<3;k++){
    HUB.floats.push({
      x:n.x+(Math.random()-.5)*.75,
      y:1.65+Math.random()*.45,
      z:n.z+(Math.random()-.5)*.75,
      text:sym,col,t:1.15+k*.2,max:1.55
    });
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
function hubSyncHandProps(hp,showProp){
  if(!hp) return;
  hp.drink.visible=showProp==='bar';
  hp.wrench.visible=showProp==='wrench';
  hp.mic.visible=showProp==='stage';
}

function hub3AnimateRig(actor,dt,moving,running,greeting,talking,actState,spd,lookTargetYaw){
  const st=actState||'';
  const curSpd=typeof spd==='number'?spd:(running?4.8:moving?2.2:0);
  const drama=(actor.dramaT||0)>0;
  const propKind=(!moving&&greeting<=0&&!talking&&!drama&&(st==='bar'||st==='wrench'||st==='stage'))?st:'';
  hubSyncHandProps(actor.rigHandProps,propKind);
  if(actor.fallback&&actor.fallback.userData&&actor.fallback.userData.limbs){
    hubSyncHandProps(actor.fallback.userData.limbs.handProps,propKind);
  }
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
          if(drama){
            // Live tense head-shake & crossed-posture reaction during love-triangle drama!
            hubMulBone(B.spine2,-.05*idleW,0,0);
            hubMulBone(B.head,.04*idleW,Math.sin(HUB.clock*8.5)*.22*idleW,0);
            hubMulBone(B.foreR,-.22*idleW,0,0);
          }else if(st==='wrench'){
            const wr=Math.sin(HUB.clock*6.5+ph)*idleW;
            hubMulBone(B.spine,.20*idleW,0,0);
            hubMulBone(B.head,.14*idleW,Math.sin(HUB.clock*1.4+ph)*.10*idleW,0);
            hubMulBone(B.foreR,-.32*idleW+wr*.22,0,0);
          }else if(st==='stage'){
            const bt=HUB.clock*5.4+ph;
            hubMulBone(B.spine2,Math.sin(bt)*.055*idleW,Math.cos(bt*.5)*.05*idleW,0);
            hubMulBone(B.head,Math.sin(bt*2)*.075*idleW,Math.sin(bt*.5)*.09*idleW,0);
            hubMulBone(B.foreR,-.36*idleW+Math.sin(bt)*.10*idleW,0,0);
          }else if(st==='bar'){
            const sip=Math.sin(HUB.clock*.95+ph)>.45?1:0;
            hubMulBone(B.foreR,(-.28-sip*.24)*idleW,0,0);
            hubMulBone(B.head,(-sip*.06+Math.sin(HUB.clock*.9+ph)*.035)*idleW,Math.sin(HUB.clock*.6+ph)*.18*idleW,0);
          }else if(greeting>0){
            const gw=Math.sin(greeting*Math.PI)*idleW;
            hubMulBone(B.spine2,.04*gw,0,0);
            hubMulBone(B.head,.08*gw,0,0);
            hubMulBone(B.foreR,-.34*gw,0,.20*Math.sin(HUB.clock*10)*gw);
          }else if(talking){
            hubMulBone(B.spine2,Math.sin(HUB.clock*2.2+ph)*.025*idleW,Math.sin(HUB.clock*1.3+ph)*.04*idleW,0);
            hubMulBone(B.head,Math.sin(HUB.clock*2.8+ph)*.06*idleW,Math.sin(HUB.clock*1.5+ph)*.07*idleW,0);
            hubMulBone(B.foreR,-.16*idleW+Math.sin(HUB.clock*3.4+ph)*.12*idleW,0,0);
          }else if(st==='lookout'||st==='board'){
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
    const damp=1-Math.exp(-7.5*dt);
    const setFore=(lX,rX)=>{
      if(L.foreL) L.foreL.rotation.x+=(lX-L.foreL.rotation.x)*damp;
      if(L.foreR) L.foreR.rotation.x+=(rX-L.foreR.rotation.x)*damp;
    };
    if(moving){
      actor.bob+=dt*(running?11:7.5);
      const sw=Math.sin(actor.bob)*(running?.65:.42);
      L.legL.rotation.x=sw; L.legR.rotation.x=-sw;
      L.armL.rotation.x=-sw*.85; L.armR.rotation.x=sw*.85;
      L.armL.rotation.z*=.85; L.armR.rotation.z*=.85; L.head.rotation.y*=.85; L.head.rotation.x*=.85;
      setFore(running?-.72:-.24,running?-.72:-.24);
      actor.fallback.position.y=Math.abs(Math.sin(actor.bob))*.05;
    }else{
      actor.bob+=dt*2.0;
      L.legL.rotation.x*=.85; L.legR.rotation.x*=.85;
      if(drama){
        L.armL.rotation.x+=(-0.45-L.armL.rotation.x)*damp;
        L.armR.rotation.x+=(-0.45-L.armR.rotation.x)*damp;
        L.armL.rotation.z+=(-0.22-L.armL.rotation.z)*damp;
        L.armR.rotation.z+=(0.22-L.armR.rotation.z)*damp;
        setFore(-.85,-.85);
        L.head.rotation.y=Math.sin(HUB.clock*8.5)*.32;
        L.head.rotation.x=.06;
        actor.fallback.position.y=0;
      }else if(greeting>0){
        L.armR.rotation.x+=(-2.25-L.armR.rotation.x)*(1-Math.exp(-10*dt));
        L.armR.rotation.z=Math.sin(HUB.clock*10)*.24-.20;
        L.armL.rotation.x*=.85; L.armL.rotation.z*=.85;
        setFore(-.15,-.55);
        L.head.rotation.x=Math.sin(HUB.clock*5)*.08;
        L.head.rotation.y*=.85;
        actor.fallback.position.y=0;
      }else if(st==='wrench'){
        const wr=Math.sin(HUB.clock*7.2+actor.bob);
        L.armR.rotation.x+=(-0.82+wr*.28-L.armR.rotation.x)*damp;
        L.armR.rotation.z+=(-0.16-L.armR.rotation.z)*damp;
        L.armL.rotation.x+=(-0.62-wr*.14-L.armL.rotation.x)*damp;
        L.armL.rotation.z+=(0.15-L.armL.rotation.z)*damp;
        setFore(-.65,-.75+wr*.25);
        L.head.rotation.x+=(0.24-L.head.rotation.x)*damp;
        L.head.rotation.y=Math.sin(HUB.clock*1.5+actor.bob)*.14;
        actor.fallback.position.y=-.03+Math.abs(wr)*.015;
      }else if(st==='stage'){
        const bt=HUB.clock*5.8+actor.bob;
        L.armL.rotation.x+=(-0.55+Math.sin(bt)*.24-L.armL.rotation.x)*damp;
        L.armR.rotation.x+=(-0.68+Math.cos(bt)*.18-L.armR.rotation.x)*damp;
        L.armL.rotation.z+=(0.20-L.armL.rotation.z)*damp;
        L.armR.rotation.z+=(-0.18-L.armR.rotation.z)*damp;
        setFore(-.62,-1.18+Math.sin(bt)*.12);
        L.head.rotation.x=Math.sin(bt*2)*.14;
        L.head.rotation.y=Math.sin(bt*.5)*.18;
        actor.fallback.position.y=Math.abs(Math.sin(bt))*.04;
      }else if(st==='bar'){
        const sip=Math.sin(HUB.clock*.95+actor.bob)>.35;
        const wantR=sip?-1.05:-0.42+Math.sin(HUB.clock*2.2+actor.bob)*.10;
        L.armR.rotation.x+=(wantR-L.armR.rotation.x)*damp;
        L.armR.rotation.z+=(-0.12-L.armR.rotation.z)*damp;
        L.armL.rotation.x+=(-0.22-L.armL.rotation.x)*damp;
        L.armL.rotation.z*=.85;
        setFore(-.22,sip?-1.25:-.92);
        L.head.rotation.x=sip?-.10:Math.sin(HUB.clock*1.8+actor.bob)*.06;
        L.head.rotation.y=Math.sin(HUB.clock*1.1+actor.bob)*.22;
        actor.fallback.position.y=0;
      }else if(st==='board'){
        L.armR.rotation.x+=(-0.95+Math.sin(HUB.clock*1.4+actor.bob)*.14-L.armR.rotation.x)*damp;
        L.armR.rotation.z*=.85; L.armL.rotation.x*=.85; L.armL.rotation.z*=.85;
        setFore(-.15,-.48);
        L.head.rotation.x+=(-0.12-L.head.rotation.x)*damp;
        L.head.rotation.y=Math.sin(HUB.clock*.9+actor.bob)*.28;
        actor.fallback.position.y=0;
      }else if(st==='lookout'){
        L.armL.rotation.x+=(-0.22-L.armL.rotation.x)*damp;
        L.armR.rotation.x+=(-0.22-L.armR.rotation.x)*damp;
        L.armL.rotation.z*=.85; L.armR.rotation.z*=.85;
        setFore(-.28,-.28);
        L.head.rotation.x=Math.sin(HUB.clock*.8+actor.bob)*.04;
        L.head.rotation.y=Math.sin(HUB.clock*.62+actor.bob)*.36;
        actor.fallback.position.y=0;
      }else if(talking){
        L.armR.rotation.x+=(-0.48+Math.sin(HUB.clock*3.6+actor.bob)*.22-L.armR.rotation.x)*damp;
        L.armL.rotation.x+=(-0.28+Math.cos(HUB.clock*2.8+actor.bob)*.14-L.armL.rotation.x)*damp;
        L.armR.rotation.z*=.85; L.armL.rotation.z*=.85;
        setFore(-.48,-.72+Math.sin(HUB.clock*3.6+actor.bob)*.16);
        L.head.rotation.x=Math.sin(HUB.clock*2.4+actor.bob)*.08;
        L.head.rotation.y=Math.sin(HUB.clock*1.5+actor.bob)*.16;
        actor.fallback.position.y=0;
      }else{
        L.armL.rotation.x*=.85; L.armR.rotation.x*=.85; L.armL.rotation.z*=.85; L.armR.rotation.z*=.85;
        setFore(-.14,-.14);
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

  // Update ALL NPCs: Co-Op Partner, Walk-With-Me Companion, Proactive Approach, Emergent Drama, or Autonomous Dockside Routine
  let best=null, bestD=3.1;
  let nearPair=null;
  const followNpc=HUB.followId?HUB.npcs.find(o=>o.id===HUB.followId):null;
  for(let i=0;i<HUB.npcs.length;i++){
    const n=HUB.npcs[i];
    const isFollower=n.id===HUB.followId;
    const isCoop=HUB.coop&&HUB.coop.npcId===n.id;
    const dx=pl.x-n.x, dz=pl.z-n.z, d=Math.hypot(dx,dz);
    const close=d<4.2;
    if(n.sayT>0) n.sayT=Math.max(0,n.sayT-dt);
    if(n.sayCd>0) n.sayCd=Math.max(0,n.sayCd-dt);
    if(n.dramaT>0) n.dramaT=Math.max(0,n.dramaT-dt);
    if(n.dramaCd>0) n.dramaCd=Math.max(0,n.dramaCd-dt);

    // Live Emergent Love-Triangle Drama: walking past a romantic claim with ANOTHER romanceable partner!
    if(!isFollower&&!isCoop&&!HUB.focusId&&n.isClaim&&followNpc&&followNpc.id!==n.id&&followNpc.rom&&d<5.8&&n.dramaCd<=0){
      n.dramaT=3.4;
      n.dramaCd=38.0;
      const dramaLines=[
        `"Really? Walking right past me with ${followNpc.name}?"`,
        `"Didn't realize you already had company on this dock."`,
        `"Bold move bringing ${followNpc.name} right through my corner."`
      ];
      n.sayTxt=dramaLines[Math.floor(hubHash('dr'+n.id+Math.floor(HUB.clock))*dramaLines.length)];
      n.sayT=5.4; n.sayCd=14.0;
      HUB.floats.push({x:n.x,y:2.42,z:n.z,text:'⚡ CAUGHT',col:'#ff4d5a',t:2.6,max:2.6});
      hubAudSfx('grudge');
      if(HUB.opts&&HUB.opts.onDrama) try{HUB.opts.onDrama(n.id,followNpc.id);}catch(e){}
    }else if(close&&!n.wasNear&&!isFollower&&!isCoop&&!n.approaching){
      n.greet=1.35;
      if(n.sayCd<=0){
        if((n.racer||n.isRival)&&Math.random()<.45){
          const taunts=[
            `"Keep talking on the planks — see you at buoy one."`,
            `"Nice setup. Still looks half a boat length slow."`,
            `"Hope that pump's dialed — water's mean out past the slip."`
          ];
          n.sayTxt=taunts[Math.floor(Math.random()*taunts.length)];
          n.sayT=4.6; n.sayCd=16.0;
        }else if(n.greetLine){
          n.sayTxt=n.greetLine.slice(0,95);
          n.sayT=4.4;
          n.sayCd=15.0;
        }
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
      // Side-by-side companion choreography: stays just off your right shoulder while walking or pausing
      const goalX=pl.x-Math.sin(pl.yaw)*1.05+Math.cos(pl.yaw)*1.12;
      const goalZ=pl.z-Math.cos(pl.yaw)*1.05-Math.sin(pl.yaw)*1.12;
      const fdx=goalX-n.x, fdz=goalZ-n.z, fd=Math.hypot(fdx,fdz);
      if(fd>.78){
        npcRunning=fd>3.2||running;
        const fSpd=npcRunning?5.5:3.3;
        const [nx,nz]=hubMoveClamped(n.x,n.z,n.x+(fdx/fd)*fSpd*dt,n.z+(fdz/fd)*fSpd*dt,n.id);
        if(Math.hypot(nx-n.x,nz-n.z)>.005){
          n.x=nx; n.z=nz; n.group.position.set(n.x,0,n.z);
          const wy=Math.atan2(fdx,fdz);
          n.yaw+=angDiff(wy,n.yaw)*(1-Math.exp(-9.5*dt));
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
      if(n.dramaT>0){
        n.ring.material.color.set('#ff3b4e');
        n.ring.material.opacity=.72+.22*Math.sin(HUB.clock*12);
        n.ring.scale.setScalar(1.16+.08*Math.sin(HUB.clock*12));
      }else{
        n.ring.material.color.set(hasP?'#ffd058':n.racer?'#ff5a36':n.canDate?'#ff6fa3':n.color);
        n.ring.material.opacity=isFollower||hasP?.68:nearMe?.58+.18*Math.sin(HUB.clock*4.5):.18;
        n.ring.scale.setScalar(nearMe||hasP?1.08+.05*Math.sin(HUB.clock*4.5):1);
      }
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

  // Living waterfront animations: GLSL ocean & clouds, stage EQ, lantern embers, boats, skis, flags, torches, palms, birds
  const t=HUB.clock;
  if(HUB.waterMat&&HUB.waterMat.uniforms) HUB.waterMat.uniforms.uT.value=t;
  if(HUB.skyMat&&HUB.skyMat.uniforms) HUB.skyMat.uniforms.uT.value=t;
  for(const eq of HUB.eqBars){
    const pulse=.35+Math.abs(Math.sin(t*5.6+eq.phase))*.95+Math.abs(Math.cos(t*11.2+eq.phase*1.7))*.45;
    eq.mesh.scale.y=pulse;
  }
  if(HUB.emberPos){
    const ep=HUB.emberPos;
    for(let i=0;i<ep.count;i++){
      let ex=ep.getX(i)+Math.sin(t*.7+i*1.3)*dt*.16;
      let ey=ep.getY(i)+dt*(.14+(i%5)*.03);
      let ez=ep.getZ(i)+Math.cos(t*.55+i*.9)*dt*.12;
      if(ey>4.4){ey=.35; ex=(hubHash('rx'+i+Math.floor(t))-.5)*26;}
      ep.setXYZ(i,ex,ey,ez);
    }
    ep.needsUpdate=true;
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

  // Smooth third-person camera (or cinematic two-shot with subtle handheld breathing for Co-Op & In-World 3D Dialogue!)
  const k=1-Math.exp(-7.2*dt);
  const coopNpc=HUB.coop?HUB.npcs.find(o=>o.id===HUB.coop.npcId):null;
  const focusNpc=!coopNpc&&HUB.focusId?HUB.npcs.find(o=>o.id===HUB.focusId):null;
  if(coopNpc&&HUB.coop.phase==='play'){
    const midX=(pl.x+coopNpc.x)*.5, midZ=(pl.z+coopNpc.z)*.5;
    const ang=(HUB.coop.act==='lookout'||HUB.coop.act==='mic'?-2.35:HUB.coop.act==='bar'?0.38:-0.85)+Math.sin(t*.42)*.06;
    HUB.v2.set(midX+Math.cos(ang)*3.5,2.05+Math.sin(t*.85)*.035,midZ+Math.sin(ang)*3.5);
    HUB.v3.set(midX,HUB.coop.lookY||1.45,midZ);
  }else if(focusNpc){
    const midX=(pl.x+focusNpc.x)*.5, midZ=(pl.z+focusNpc.z)*.5;
    const dx=focusNpc.x-pl.x, dz=focusNpc.z-pl.z, dl=Math.max(.5,Math.hypot(dx,dz));
    const rx=-dz/dl, rz=dx/dl;
    const sway=Math.sin(t*.68)*.045;
    HUB.v2.set(pl.x-dx/dl*2.3+rx*(1.45+sway),1.88+Math.sin(t*.92)*.028,pl.z-dz/dl*2.3+rz*(1.45+sway));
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
// ---------- the bridge to the story ----------
// The game is Holeshot: Plate One, a story (src/tour) laid over this page. It is a script of its own and reaches the racing
// only through window.HS, below (docs/tour/tech.md 3.5). While the story is on screen window.CITYON is true and nothing here
// runs or draws. The story has the pro season (the save pro.ptour1, in shell.js), its own racer (ME) and one wallet; free
// play keeps its garage, its tour and every one of its saved keys, and nothing in a pro session writes them.
// The three callbacks of one HS.open, and what each may do (tech.md 3.5):
//   done(result): data, at the flag, once. The result plate is still on screen and the player has not left it, so the
//     story books the result and must not take the screen back here (no HS.city(true), nothing shown).
//   moto(report): data. The report of a moto as it is booked; with a whole weekend in one open that is moto 1's, and
//     the weekend's result follows through done when the last moto closes it.
//   exit(): the screen is the story's. The player left the plate or the pits, or retired; the racing is quiet.
// All three are forgotten at exit, so nothing later (HS.forfeit, HS.skip, another open) can call a stale one.
// HX holds what the story asked for. Its first line lasts the session (HS.city); the rest is set afresh by every HS.open.
const HX={on:false,pro:false,prefix:'pro.',me:9,back:'Back to the tour',split:true,capMode:'sum',wget:()=>0,wset:()=>{},
  kind:'',disc:1,svc:1,purse:1,top:1,turn:1,launch:1,edge:null,shop:false,done:null,exit:null,moto:null,won:0,run:null,
  form:null,fear:null,aggr:null,mark:null,band:null,cond:null,night:false,strip:'',grid:null,guest:null,opp:-1,nopts:false,livery:null,seqAt:0,
  site:null,rev:false,laps:0,bet:0,level:0,one:true,look:null};
// Everything one HS.open sets, back to nothing. The purse is the story's in pro (S3), so the racing pays none.
function hxReset(){
  Object.assign(HX,{kind:'',disc:1,svc:1,purse:HX.on?0:1,top:1,turn:1,launch:1,edge:null,shop:false,done:null,exit:null,moto:null,won:0,run:null,
    form:null,fear:null,aggr:null,mark:null,band:null,cond:null,night:false,strip:'',grid:null,guest:null,opp:-1,nopts:false,livery:null,seqAt:0,
    site:null,rev:false,laps:0,bet:0,level:0,one:HX.split,look:null});
}
// Saved keys in a pro session carry the session's prefix; free play's carry none.
const PKEY=k=>HX.on?HX.prefix+k:k;
const pcost=(p,l)=>Math.round(p.cost[l]*HX.disc/10)*10;
// The one cap (tech.md 0.2): every story effect on the player's ski is held to 0.02 in total across top, turn and launch,
// all three scaled down together past it. rules.capMode 'axis' caps each on its own instead. A rival's form goes through
// the same cap in gridUp, with its fear counted inside.
function clampEdge(e){return capForm(e,HX.capMode);}
// A rider named by ri or by id ('nico'): the ri, or -1.
function riOf(v){const i=typeof v==='number'?v:RIDER_ID.indexOf(String(v)); return i>=0&&i<RIDERS.length&&i===Math.floor(i)?i:-1;}
// The other ski on the drag strip or in a duel when it is a guest (a town hero, built from people.json): what shows of it.
function dragRival(){return HX.guest||(HX.opp>=0?RIDERS[HX.opp]:{name:'Rival',full:'Rival',num:0,hull:'#b3261e',trim:'#fcfdfb'});}
let free=null;      // what free play had loaded, kept while the story has the page

// The story takes the page. o: {pro, prefix, me, back, split, capMode}.
function cityOn(o){
  if(HX.on){
    // The story is back on screen while a result or the pits is still up: the racing lets go without a second report,
    // and this open's callbacks are forgotten.
    if(!window.CITYON){HX.done=HX.moto=HX.exit=null; hsQuiet();}
    return;
  }
  o=o||{};
  free={gar,r:sel.r,c:sel.c,paint:sel.paint,riv,autoPace,gmode,ladder,opt:Object.assign({},opt),qual:QUAL};
  Object.assign(HX,{on:true,pro:true,prefix:typeof o.prefix==='string'&&/^[a-z][a-z0-9]*\.$/.test(o.prefix)?o.prefix:'pro.',
    me:o.me>=0&&o.me<RACERS.length?o.me|0:9,back:o.back?String(o.back).slice(0,40):'Back to the tour',split:o.split!==false,capMode:o.capMode==='axis'?'axis':'sum'});
  hxReset();
  loadMe(); loadPro();
  gar=proGarage(); sel.r=HX.me; sel.c=pro.c; sel.paint=-1;
  // the pro field finds its own level, kept apart from free play's
  riv='auto'; {const a=parseFloat(load(PKEY('o8.pace'))); autoPace=a>=0&&a<=1?a:.5;}
  // steering and aids chosen in the pits are the tour's own; until one is, free play's stand
  for(const q of OPTS){const v=load(PKEY('o8.'+q[0])); if(q[0]!=='sound'&&q[2].some(c=>c[0]===v)) opt[q[0]]=v;}
  // the picture level the governor kept for the tour today, never sharper than free play's now
  {const q=qLoad(); if(q<QUAL) QUAL=q;}
  gmode='pro';
  mode='idle'; paused=false; resAt=0; el.start.hidden=true; el.result.hidden=true; el.pause.hidden=true; setLive(false);
  audioFrame(); audioSleep();
  document.body.classList.add('city'); document.body.classList.remove('drag'); el.toSetup.textContent='Retire: counts as a DNF'; el.toCity.textContent=HX.back;
  window.CITYON=true;
}
// Free play takes the page back, exactly as it was left.
function cityOff(){
  if(!HX.on) return;
  // nothing of the season is written here: every booking saved itself
  HX.on=false; HX.pro=false; hxReset();
  gar=free.gar; sel.r=free.r; sel.c=free.c; sel.paint=free.paint; riv=free.riv; autoPace=free.autoPace; gmode=free.gmode; ladder=free.ladder;
  Object.assign(opt,free.opt); QUAL=free.qual; free=null; pro=null;
  cer=null; cele=null; conf=[]; el.cer.hidden=true; document.body.classList.remove('cering','hubing');
  proPlate(false);
  document.body.classList.remove('city'); document.body.classList.toggle('drag',gmode==='drag'); el.toSetup.textContent='Back to setup'; el.toCity.textContent='Back to the tour'; el.go.hidden=false;
  mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=false; setLive(false); hudLabels();
  window.CITYON=false; stage(); refreshSetup(); resize();
}
// A livery for one open: colours as #rrggbb, a number, or blank plates. Anything else is dropped.
function liveryOf(v){
  if(!v||typeof v!=='object') return null;
  const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)?x.toLowerCase():null, n=Math.round(+v.num);
  const L={hull:hex(v.hull),trim:hex(v.trim),slash:hex(v.slash),plate:hex(v.plate),num:n>=0&&n<=199&&v.num!=null&&v.num!==''?n:null,blank:!!v.blank};
  return L.hull||L.trim||L.slash||L.plate||L.num!=null||L.blank?L:null;
}
// A guest ski: a name, a number, colours and ratings, each held to what the roster's own run to.
function guestOf(v){
  if(!v||typeof v!=='object') return null;
  const hex=(x,d)=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)?x.toLowerCase():d, txt=(x,n,d)=>String(x==null?'':x).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n)||d;
  const rate=(x,d)=>x>0?clamp(+x,.9,1.16):d, full=txt(v.full||v.name,32,'Rival'), n=Math.round(+v.num);
  return {name:txt(v.name,14,full.split(' ')[0]),full,num:n>=0&&n<=999?n:0,hull:hex(v.hull,'#b3261e'),trim:hex(v.trim,'#fcfdfb'),
    launch:rate(v.launch,1.03),corner:rate(v.corner,1.03),chopR:rate(v.chopR,1.03),craft:v.craft>=0&&v.craft<CRAFTS.length?v.craft|0:null,team:v.team?txt(v.team,24,''):''};
}
// The story opens the racing: c.mode is 'tour' (the next moto of this stop), 'quali', 'practice', 'duel', 'drag' or 'run'
// (tech.md 3.4). Every other key is optional (tech.md 3.5) and lasts for this open only. A run goes straight to the line;
// the others come up in the pits. False when there is nothing to open.
function hsOpen(c){
  if(!HX.on||!c||['tour','quali','practice','duel','drag','run'].indexOf(c.mode)<0) return false;
  if((c.mode==='tour'||c.mode==='quali')&&proDone()) return false;
  if(window.CITYON===false&&(mode==='race'||mode==='count')) return false;     // one thing at a time
  hxReset();
  const fn=f=>typeof f==='function'?f:null, e=clampEdge(c.edge), run=c.mode==='run';
  // a course or a rider the racing does not know is said out loud: the run falls back to the first course, the grid slot is dropped
  if(run&&c.run&&c.run.site!=null&&!SITES.some(s=>s.id===c.run.site)) console.warn('HS.open: no course "'+c.run.site+'" for a run; riding '+SITES[0].id);
  if(c.site!=null&&!SITES.some(s=>s.id===c.site)) console.warn('HS.open: no course "'+c.site+'"');
  if(Array.isArray(c.grid)) for(const v of c.grid) if(riOf(v)<0) console.warn('HS.open: no rider "'+v+'" in grid');
  const opp=c.guest!=null?c.guest:c.rival, oi=opp!=null&&typeof opp!=='object'?riOf(opp):-1;
  Object.assign(HX,{kind:c.mode,done:fn(c.done),exit:fn(c.exit),moto:fn(c.moto),edge:e,top:1+e.top,turn:1+e.turn,launch:1+e.launch,
    form:c.form&&typeof c.form==='object'?c.form:null,fear:c.fear&&typeof c.fear==='object'?c.fear:null,aggr:c.aggr&&typeof c.aggr==='object'?c.aggr:null,
    mark:Array.isArray(c.mark)?c.mark.map(riOf).filter(i=>i>=0&&i!==HX.me):null,band:c.band&&typeof c.band==='object'?c.band:null,
    cond:c.cond||null,night:!!(c.night||run&&c.run&&c.run.night),strip:c.strip?String(c.strip).slice(0,60):'',grid:Array.isArray(c.grid)?c.grid.map(riOf):null,
    guest:opp&&typeof opp==='object'?guestOf(opp):null,opp:oi>=0&&oi!==HX.me?oi:-1,nopts:!!c.nopts,livery:liveryOf(c.livery||run&&c.run&&c.run.livery),seqAt:pro.seq,
    site:typeof c.site==='string'&&SITES.some(s=>s.id===c.site)?c.site:null,rev:!!c.rev,laps:c.laps>0?Math.min(9,c.laps|0):0,bet:+c.bet||0,level:clamp(c.level|0,0,2),
    one:c.split==null?HX.split:c.split!==false,
    run:run?Object.assign({type:'drop',name:'Run',site:'river',rev:false,laps:1,cops:1,level:0,pace:.3},c.run):null});
  if(HX.kind==='duel'&&!HX.guest&&HX.opp<0) HX.opp=RIDER_ID.indexOf('nico');
  gmode=c.mode==='tour'?'pro':c.mode;
  el.toSetup.textContent=gmode==='run'?(HX.run.type==='chase'?'Give yourself up':'Dump the load and give up'):gmode==='practice'?'Back to the pits':
    gmode==='quali'?'Abandon the lap':gmode==='pro'?'Retire: counts as a DNF':'Give it up';
  hudLabels(); document.body.classList.toggle('drag',gmode==='drag');
  sel.r=HX.me; sel.c=pro.c; sel.paint=-1;
  // the class build, fresh for every open: no wear in pro (S2)
  gar=proGarage();
  if(gmode==='drag'){const o=HX.opp>=0?HX.opp:(sel.r+1)%RACERS.length; ladder={round:HX.level,opp:[o,o,o]};}
  tab='h';
  cer=null; cele=null; conf=[]; el.cer.hidden=true; document.body.classList.remove('cering','hubing');
  mode='idle'; paused=false; resAt=0; resAction=startCountdown; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=false;
  // One sound switch with the tour: its setting in You (tour.snd, on unless '0'), read at every open, since it can change between them.
  opt.sound=(()=>{try{return localStorage.getItem('tour.snd')!=='0';}catch(e){return true;}})()?'on':'off';
  window.CITYON=false; stage(); refreshSetup(); resize();
  if(gmode==='run') startCountdown();
  return true;
}
// The racing lets go of the screen: plates down, sound asleep, nothing running.
function hsQuiet(){
  cer=null; cele=null; conf=[]; el.cer.hidden=true; document.body.classList.remove('cering','hubing');
  mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=true; setLive(false); audioFrame(); audioSleep();
  if(typeof g3Preview==='function'&&HX.kind==='preview') g3Preview(false);
  if(typeof hub3Set==='function'&&HX.kind==='hub') hub3Set(false);
  window.CITYON=true;
}
// back to the story, from the pits or from a result
function hsExit(){
  if(!HX.on) return;
  const f=HX.exit; HX.done=HX.moto=HX.exit=null;
  hsQuiet();
  if(f) try{f();}catch(e){}
}
// the story hears about a race once, when it is decided
function hsDone(res){
  const f=HX.done; HX.done=null;
  if(gmode==='run'&&!el.again.hidden) el.again.textContent=HX.back;
  if(f) try{f(res);}catch(e){}
}
// a moto's report, as soon as it is booked
function hsMoto(rep){const f=HX.moto; if(f) try{f(rep);}catch(e){}}
// Retiring from a started race. A moto is booked with the player out; anything else is reported as given up.
function hsRetire(){
  if(!HX.on||(mode!=='race'&&mode!=='count')) return;
  if(gmode==='run'){runFinish('quit'); el.result.hidden=true;}
  else if(gmode==='drag') hsDone({kind:'drag',win:false,red:false,quit:true,dnf:1});
  else proRetire();
  hsExit();
}
window.HS={
  // on: the story takes the page. o: {pro:true, prefix:'pro.', me:9, back:'Back to the tour', split, capMode}. off: free play.
  city(on,o){if(on) cityOn(o); else cityOff();},
  // clean money is the story's: how to read it and how to set it
  wallet(g,s){if(typeof g==='function') HX.wget=g; if(typeof s==='function') HX.wset=s;},
  // The player's racer: {name, full, num, hull, trim, slash, plate, gear:[a,b], craft}. Checked (the number rule of tech.md 3.2)
  // and saved under pro.racer. Returns {ok, me} or {ok:false, err:'name'|'num'|'colour'}. With no spec: the racer as it stands.
  racer(spec){
    if(spec==null) return {ok:true,me:Object.assign({},ME)};
    const r=meCheck(spec); if(!r.ok) return r;
    ME=r.me; saveMe();
    if(HX.on&&pro&&pro.m===0&&!pro.hist.length){pro.c=ME.craft; savePro();}
    return {ok:true,me:Object.assign({},ME)};
  },
  // The creation turntable: the player's painted ski turning behind the form. r3.js draws it once g3Preview is built (R6);
  // until then the racing shows the home water with the ski in the spec's colours and the idle camera going round.
  preview(on,spec,at){
    if(!HX.on) return false;
    if(!on){if(HX.kind==='preview'){hsQuiet(); HX.kind='';} else document.body.classList.remove('hubing'); return true;}
    const r=spec?meCheck(spec):{ok:true,me:ME}, me=r.ok?r.me:ME;
    hxReset(); HX.kind='preview'; HX.site=PRO_HOME.sites[0]; HX.look=me;
    gmode='practice'; gar=proGarage(); sel.r=HX.me; sel.c=me.craft|0; sel.paint=-1;
    mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=true; setLive(false);
    window.CITYON=false; stage(); resize();
    if(typeof g3Preview==='function') g3Preview(true,me,at);
    document.body.classList.add('hubing');
    return r.ok;
  },
  // The walkable 3D paddock/marina hub in story mode.
  hub(on,opts){
    if(!HX.on||typeof hub3Set!=='function') return false;
    if(!on){if(HX.kind==='hub'){hsQuiet(); HX.kind='';} else document.body.classList.remove('hubing'); return true;}
    if(!G.on) return false;
    hxReset(); HX.kind='hub';
    mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=true; setLive(false);
    audioFrame(); audioSleep();
    window.CITYON=false; resize();
    const ok=hub3Set(true,opts);
    document.body.classList.toggle('hubing',!!ok);
    if(!ok){hsQuiet(); HX.kind='';}
    return ok;
  },
  hubStick(x,y,run){if(typeof hub3Stick==='function') hub3Stick(x,y,run);},
  hubAction(actKind){return typeof hub3Trigger==='function'?hub3Trigger(actKind):false;},
  hubEmote(id,kind,line,badge){return typeof hub3Emote==='function'?hub3Emote(id,kind,line,badge):false;},
  hubFollow(id){return typeof hub3Follow==='function'?hub3Follow(id):false;},
  hubFocus(id){return typeof hub3Focus==='function'?hub3Focus(id):false;},
  hubWalkTo(kind,id){return typeof hub3WalkTo==='function'?hub3WalkTo(kind,id):false;},
  hubActivity(npcId,actType){return typeof hub3StartActivity==='function'?hub3StartActivity(npcId,actType):false;},
  hubStopActivity(){return typeof hub3StopActivity==='function'?hub3StopActivity():false;},
  hubPlans(ids){return typeof hub3SetPlans==='function'?hub3SetPlans(ids):false;},
  // the field of twelve, the player's own racer in their slot
  riders(){
    return RIDERS.map((r,i)=>{const me=i===HX.me, q=me?ME:r;
      return {ri:i,id:RIDER_ID[i],name:q.name,full:q.full,num:q.num,hull:q.hull,trim:q.trim,real:!me&&!!RIDER_REAL[i],rival:i>=RACERS.length,me,team:r.team||'',
        launch:r.launch,corner:r.corner,chopR:r.chopR};});
  },
  // the season's stops
  calendar(){
    return PRO_TOUR.map((T,i)=>{const s=SITES.find(x=>x.id===T.site);
      return {stop:i,c:T.c,site:T.site,name:s.name,rev:!!T.rev,laps:T.laps,motos:T.motos,crown:T.crown|0,cond:T.cond.slice(),crownCond:T.crownCond?T.crownCond.slice():null,
        may:T.may.slice(),variants:Object.keys(VARIANTS[T.site]||{}),grid:T.grid,alt:T.alt||null,chop:s.chop};});
  },
  // where the season stands
  info(){
    if(!HX.on||!pro) return null;
    const T=proT(), st=proStandings(), me=st.find(r=>r.me), done=proDone();
    return {stop:pro.stop,m:pro.m,mid:pro.m>0,motos:done?0:proMotos(T),total:PRO_TOUR.length,c:done?'':T.c,site:done?'':T.site,nopts:!done&&proCrown(T,pro.m),
      pts:me.pts,pos:me.pos,gap:me.gap,leader:{ri:st[0].ri,real:st[0].real,me:st[0].me},alive:me.alive,seq:pro.seq,pace:autoPace,done,
      champ:done?{ri:st[0].ri,me:st[0].me}:null,crown:pro.crownRes||null,live:pro.live,grid:!!(pro.grid&&pro.grid.stop===pro.stop),plate:ME.num};
  },
  standings(){return HX.on&&pro?proStandings():[];},
  // each weekend done, in short
  weekends(){
    if(!HX.on||!pro) return [];
    return pro.hist.map(h=>({stop:h.stop,c:PRO_TOUR[h.stop].c,ord:h.ord.slice(),place:h.ord.indexOf(pro.r)+1,m:h.mo.map(o=>o.indexOf(pro.r)+1),wk:h.wk[pro.r],
      series:h.series[pro.r],winner:h.ord[0],skipped:!!h.skipped,retired:!!h.retired,forfeit:!!h.forfeit,band:!!h.band,crown:h.crown?h.crown.ord.indexOf(pro.r)+1:0}));
  },
  // reports booked after seq `since`, oldest first; the last eight are kept, through a reload
  report(since){return HX.on&&pro?pro.rep.filter(r=>r.seq>(+since||0)).map(r=>JSON.parse(JSON.stringify(r))):[];},
  open:hsOpen,
  // gives up the next moto of this stop without riding it; returns its report, and the weekend's if that closed it.
  // forfeit and skip only return their reports: no callback of any open is called
  forfeit(o){return HX.on&&pro&&!proDone()?proForfeit(o||{}):null;},
  // a stop the rider was not at: every moto of it still to run is booked with the player out; returns the weekend's report
  skip(o){return HX.on&&pro&&!proDone()?proSkip(o||{}):null;},
  // after the epilogue: a new season with the same racer; the champion rides with plate 1
  newSeason(o){
    if(!HX.on) return false;
    if(o&&o.champ){if(ME.num!==1) ME.num0=ME.num; ME.num=1;} else if(ME.num===1) ME.num=ME.num0||ME_DEFAULT.num;
    saveMe();
    pro=freshPro(); savePro(); return true;
  },
  // a new season from creation: the racer, the season and the field's level all start over
  resetAll(){
    if(!HX.on) return false;
    ME=Object.assign({},ME_DEFAULT); saveMe();
    pro=freshPro(); savePro(); autoPace=.5; store(PKEY('o8.pace'),'0.500'); return true;
  },
  pinOpen(){return typeof pinOpen==='function'?pinOpen():false;},
  pinState(){return typeof pinState==='function'?pinState():null;},
  // for tests: what the racing holds just now, read only
  _peek(){
    return {on:HX.on,pro:HX.pro,prefix:HX.prefix,kind:HX.kind,gmode,mode,edge:HX.edge,top:HX.top,turn:HX.turn,launch:HX.launch,purse:HX.purse,cond:wd&&wd.site.cond||null,
      chop:wd?wd.env.chop:0,night:!!(wd&&wd.site.night),site:site.id,laps:LAPS,pace:autoPace,me:Object.assign({},ME),
      skis:skis.map(s=>({ri:s.ri,me:!!s.me,name:s.name,full:s.full,num:s.num,hull:s.hull,trim:s.trim,slash:s.slash||null,plate:s.plate||null,blank:!!s.blank,base:s.base||null,
        top:s.top,turn:s.turn,launch:s.launch,stab:s.stab,form:s.form||null,fear:!!s.fear,aggr:s.aggr==null?null:s.aggr,idx:s.idx,off:s.off,guest:!!s.guest,team:s.team||'',
        key:typeof g3SkinKey==='function'&&s.sh?g3SkinKey(s,0):'',skin:s.skin||null}))};
  }
};

// ---------- Backwave-style Spatial Tap-to-Pin & 30s Gameplay Replay Debugger ----------
const PIN={open:false,ring:[],inputs:[],lastIn:null,raceCfg:null,acc:0,lastSnap:null,thumb:'',screen:null,world:null,tag:'',lastId:'',wasPaused:false,wired:false};
const pinR=v=>Math.round((+v||0)*100)/100;

function pinInputReset(){
  PIN.inputs.length=0;
  PIN.lastIn=null;
  PIN.raceCfg={
    site:site?site.id:'',rev:!!rev,gmode,laps:LAPS|0,
    craft:typeof myCraft==='function'?myCraft():sel.c|0,
    aids:opt.aids,feel:opt.feel,ctrl:opt.ctrl,cam:opt.cam
  };
}

function pinInput(){
  if(PIN.open) return;
  const t=pinR(wd?wd.t:clock);
  const st=pinR(inp.steer), br=pinR(inp.brk), tp=taps|0;
  const prev=PIN.lastIn;
  if(prev&&prev[1]===st&&prev[2]===br&&prev[3]===tp) return;
  const ev=[t,st,br,tp];
  PIN.lastIn=ev;
  PIN.inputs.push(ev);
  const cut=t-30.5;
  while(PIN.inputs.length>300||(PIN.inputs.length>1&&PIN.inputs[0][0]<cut)) PIN.inputs.shift();
}

function pinSample(fps){
  const draws=G.r&&G.r.info&&G.r.info.render?G.r.info.render.calls:0;
  if(typeof HUB!=='undefined'&&HUB.on&&HUB.pl){
    const c=HUB.cam?HUB.cam.position:{x:0,y:0,z:0};
    const lk=HUB.camLook||{x:0,y:0,z:0};
    return {
      t:Date.now(),kind:'hub',
      town:(HUB.opts&&HUB.opts.town)||'mia',
      place:(HUB.opts&&HUB.opts.placeName)||'',
      zone:HUB.zone||'',
      light:(HUB.opts&&HUB.opts.light)||'afternoon',
      x:pinR(HUB.pl.x),z:pinR(HUB.pl.z),yaw:pinR(HUB.pl.yaw),speed:pinR(HUB.pl.speed),
      near:HUB.near?(HUB.near.kind+':'+(HUB.near.id||HUB.near.name||'')):'',
      cam:[pinR(c.x),pinR(c.y),pinR(c.z)],
      look:[pinR(lk.x),pinR(lk.y),pinR(lk.z)],
      fps:Math.round(fps||60),draws
    };
  }
  const c=G.cam?G.cam.position:{x:0,y:0,z:0};
  return {
    t:Date.now(),kind:'race',mode,gmode,
    site:site?site.id:'',rev:!!rev,
    x:pl?pinR(pl.x):0,y:pl?pinR(pl.y):0,z:pl?pinR(pl.z):0,
    yaw:pl?pinR(pl.h):0,mph:pl?Math.round(pl.v*MPH):0,
    lap:pl?pl.lap:0,off:pl?pinR(pl.off):0,
    steer:pinR(inp.steer),brk:pinR(inp.brk),
    air:pl?pinR(pl.air):0,flow:pl?(pl.flow|0):0,aids:opt.aids,
    cam:[pinR(c.x),pinR(c.y),pinR(c.z)],
    fps:Math.round(fps||60),draws
  };
}

function pinTick(raw){
  if(PIN.open) return;
  const active=(typeof HUB!=='undefined'&&HUB.on)||mode==='race'||mode==='count';
  if(!active) return;
  PIN.acc+=raw||.016;
  if(PIN.acc<.5) return;
  PIN.acc=0;
  const fps=raw>0?Math.min(120,1/raw):60;
  PIN.ring.push(pinSample(fps));
  if(PIN.ring.length>60) PIN.ring.shift();
}

function pinCaptureThumb(){
  try{
    if(G.on&&G.r){
      if(typeof HUB!=='undefined'&&HUB.on&&HUB.scene&&HUB.cam) G.r.render(HUB.scene,HUB.cam);
      else if(G.scene&&G.cam) G.r.render(G.scene,G.cam);
    }
    const maxW=480, cw=Math.max(1,W||window.innerWidth||430), ch=Math.max(1,H||window.innerHeight||800);
    const sc=Math.min(1,maxW/cw), tw=Math.max(64,Math.round(cw*sc)), th=Math.max(64,Math.round(ch*sc));
    const out=document.createElement('canvas'); out.width=tw; out.height=th;
    const ox=out.getContext('2d');
    if(G.on&&gcv&&gcv.width>0&&gcv.height>0) ox.drawImage(gcv,0,0,tw,th);
    if(cv&&cv.width>0&&cv.height>0) ox.drawImage(cv,0,0,tw,th);
    return out.toDataURL('image/jpeg',0.72);
  }catch(e){return '';}
}

function pinRaycast(nx,ny){
  if(!T3||!G.on) return null;
  const isHub=typeof HUB!=='undefined'&&HUB.on&&HUB.scene&&HUB.cam;
  const cam=isHub?HUB.cam:G.cam, scene=isHub?HUB.scene:G.scene;
  if(!cam||!scene) return null;
  try{
    const ray=new T3.Raycaster();
    ray.setFromCamera(new T3.Vector2(nx*2-1,-(ny*2-1)),cam);
    const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object&&h.object.visible&&h.object!==G.sky);
    if(hits.length){
      const h=hits[0], pt=h.point;
      let nm=h.object.name||'';
      if(!nm&&h.object.parent&&h.object.parent.name) nm=h.object.parent.name;
      return {x:pinR(pt.x),y:pinR(pt.y),z:pinR(pt.z),dist:pinR(h.distance),hit:nm||'mesh'};
    }
    // Fallback intersection with water/ground plane y=0
    const dir=ray.ray.direction, org=ray.ray.origin;
    if(Math.abs(dir.y)>1e-4){
      const t=-org.y/dir.y;
      if(t>0&&t<4000) return {x:pinR(org.x+dir.x*t),y:0,z:pinR(org.z+dir.z*t),dist:pinR(t),hit:'plane'};
    }
  }catch(e){}
  return null;
}

function pinWireUI(){
  if(PIN.wired) return;
  PIN.wired=true;
  const ov=$('pinOv'), img=$('pinImg'), dot=$('pinDot'), form=$('pinForm'), note=$('pinNote');
  const send=$('pinSend'), cancel=$('pinCancel'), done=$('pinDone'), copy=$('pinCopy'), close=$('pinClose');
  const tags=$('pinTags'), meta=$('pinMeta'), hint=$('pinHint'), pauseBtn=$('pinBtn');
  if(pauseBtn) pauseBtn.addEventListener('click',()=>pinOpen());
  if(!ov) return;

  const setDot=(cx,cy)=>{
    const rc=ov.getBoundingClientRect();
    const nx=clamp((cx-rc.left)/Math.max(1,rc.width),0,1);
    const ny=clamp((cy-rc.top)/Math.max(1,rc.height),0,1);
    PIN.screen={nx:pinR(nx),ny:pinR(ny),w:Math.round(rc.width),h:Math.round(rc.height)};
    PIN.world=pinRaycast(nx,ny);
    dot.style.left=(nx*100).toFixed(2)+'%';
    dot.style.top=(ny*100).toFixed(2)+'%';
    dot.hidden=false;
    form.hidden=false;
    hint.textContent='Tap anywhere to move pin · Add note below';
    const wTxt=PIN.world?`3D (${PIN.world.x}, ${PIN.world.y}, ${PIN.world.z}${PIN.world.hit?' · '+PIN.world.hit:''})`:`Screen ${(nx*100)|0}%, ${(ny*100)|0}%`;
    const inTxt=PIN.inputs.length?` · ${PIN.inputs.length} inputs`:'';
    meta.textContent=`${PIN.ring.length} replay frames (~${Math.round(PIN.ring.length/2)}s)${inTxt} · ${wTxt}`;
  };

  img.addEventListener('pointerdown',e=>{
    if(!PIN.open||!done.hidden) return;
    e.preventDefault();
    setDot(e.clientX,e.clientY);
  });

  if(tags) tags.addEventListener('click',e=>{
    const b=e.target&&e.target.closest?e.target.closest('[data-ptag]'):null;
    if(!b) return;
    const t=b.getAttribute('data-ptag')||'';
    PIN.tag=PIN.tag===t?'':t;
    for(const btn of tags.querySelectorAll('[data-ptag]')) btn.classList.toggle('on',btn.getAttribute('data-ptag')===PIN.tag);
  });

  if(cancel) cancel.addEventListener('click',()=>pinClose());
  if(close) close.addEventListener('click',()=>pinClose());
  if(copy) copy.addEventListener('click',()=>{
    const txt=`Pin ${PIN.lastId}${PIN.tag?' ['+PIN.tag+']':''}: ${note.value.trim()}`;
    try{navigator.clipboard&&navigator.clipboard.writeText(txt);}catch(e){}
    copy.textContent='Copied!';
    setTimeout(()=>{copy.textContent='Copy ID';},1200);
  });

  if(form) form.addEventListener('submit',async e=>{
    e.preventDefault();
    const txt=(note.value||'').trim();
    if(!txt&&!PIN.tag){note.focus(); return;}
    send.disabled=true; send.textContent='Saving...';
    const isRace=PIN.lastSnap&&PIN.lastSnap.kind==='race';
    const payload={
      note:txt||PIN.tag,
      tag:PIN.tag,
      screen:PIN.screen,
      world:PIN.world,
      snap:PIN.lastSnap,
      raceCfg:isRace?PIN.raceCfg:null,
      replay30s:PIN.ring.slice(-60),
      inputs30s:isRace?PIN.inputs.slice(-300):[],
      thumb:PIN.thumb
    };
    let id='', savedRemote=false;
    try{
      const r=await fetch('/api/pin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
      if(r.ok){const j=await r.json(); if(j&&j.id){id=j.id; savedRemote=true;}}
    }catch(err){}
    if(!id){
      id='HS-'+Math.random().toString(36).slice(2,6).toUpperCase();
    }
    // Always keep a compact local backup too so offline sessions never lose a pin
    try{
      const loc=JSON.parse(localStorage.getItem('holeshot.pins')||'[]');
      loc.unshift({id,t:Date.now(),tag:PIN.tag,note:payload.note,screen:PIN.screen,world:PIN.world,snap:PIN.lastSnap,raceCfg:payload.raceCfg,replayCount:payload.replay30s.length,inputCount:payload.inputs30s.length});
      if(loc.length>20) loc.length=20;
      localStorage.setItem('holeshot.pins',JSON.stringify(loc));
    }catch(err){}
    PIN.lastId=id;
    const clipTxt=`Pin ${id}${PIN.tag?' ['+PIN.tag+']':''}: ${payload.note}`;
    try{if(navigator.clipboard) await navigator.clipboard.writeText(clipTxt);}catch(err){}
    $('pinDoneId').textContent=id;
    $('pinDoneMsg').textContent=(savedRemote?'Saved online & copied':'Saved locally & copied')+' — paste "'+id+'" in chat and I will inspect the exact frame, 3D spot & 30s replay.';
    form.hidden=true;
    done.hidden=false;
    send.disabled=false; send.textContent='Save & Copy';
  });
}

function pinOpen(){
  pinWireUI();
  const ov=$('pinOv'); if(!ov) return false;
  PIN.wasPaused=paused;
  PIN.lastSnap=pinSample(60);
  if(!PIN.ring.length) PIN.ring.push(PIN.lastSnap);
  // Temporarily hide pause modal while grabbing a clean gameplay screenshot
  const wasPauseVis=!el.pause.hidden;
  if(wasPauseVis) el.pause.hidden=true;
  PIN.thumb=pinCaptureThumb();
  PIN.open=true;
  if(mode==='race'||mode==='count') paused=true;
  if(typeof HUB!=='undefined'&&HUB.on){HUB.stick={x:0,y:0,run:false}; HUB.keys={w:0,s:0,a:0,d:0,run:0};}
  const img=$('pinImg'); if(img) img.src=PIN.thumb||'';
  $('pinDot').hidden=true;
  $('pinForm').hidden=true;
  $('pinDone').hidden=true;
  $('pinNote').value='';
  PIN.tag=''; PIN.screen=null; PIN.world=null;
  for(const btn of $('pinTags').querySelectorAll('[data-ptag]')) btn.classList.remove('on');
  $('pinHint').textContent='Tap the exact spot to drop a pin';
  ov.hidden=false;
  return true;
}

function pinClose(){
  const ov=$('pinOv'); if(ov) ov.hidden=true;
  PIN.open=false;
  if(PIN.wasPaused&&(mode==='race'||mode==='count')) el.pause.hidden=false;
  else if(mode==='race'||mode==='count') resumeGame();
}

function pinState(){
  return {open:PIN.open,frames:PIN.ring.length,inputs:PIN.inputs.length,raceCfg:PIN.raceCfg,lastId:PIN.lastId,world:PIN.world,screen:PIN.screen,snap:PIN.lastSnap};
}

if(typeof document!=='undefined'){
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',pinWireUI);
  else pinWireUI();
}

const pick=(k,n,dflt)=>{const v=parseInt(load(k),10); return v>=0&&v<n?v:dflt;};
sel.r=pick('racer',RACERS.length,RACERS.length-1);   // a new player rides as Dustin
sel.c=pick('craft',CRAFTS.length,0); sel.s=pick('site',SITES.length,0);
//<R2 pro courses>
if(SITES[sel.s].pro) sel.s=0;
//</R2>
sel.paint=pick('paint',PAINTS.length,-1);
{const r=load('o10.riv'), a=parseFloat(load('o8.pace')); if(RIV.indexOf(r)>=0) riv=r; if(a>=0&&a<=1) autoPace=a;}
for(const o of OPTS){const v=load('o8.'+o[0]); if(o[2].some(c=>c[0]===v)) opt[o[0]]=v;}
loadTour(); loadGar();
{const m=load('mode'); gmode=['tour','drag','items','crates'].indexOf(m)>=0?m:'single';}
document.body.classList.toggle('drag',gmode==='drag'); newLadder();
if(gmode==='tour'&&tourLive()){sel.r=tour.r; sel.c=tour.c;}
buildOpts(el.optsMore,'m'); buildOpts(el.optsPause,'p');
resAction=startCountdown;
G.on=g3Init(); gcv.hidden=!G.on; if(G.on) g3Models(); QUAL=qLoad();
if(!G.on) buildSprites();
resize(); stage(); refreshSetup(); resize();
requestAnimationFrame(frame);
})();
