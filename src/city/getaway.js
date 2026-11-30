const GETAWAY_W=7,GETAWAY_H=5;
const GETAWAY_GRID=["...#...",".#...#.",".......",".#.#.#.","......."].join("");
const GETAWAY_DIRS={north:[0,-1,"↑"],west:[-1,0,"←"],south:[0,1,"↓"],east:[1,0,"→"]};
const GETAWAY_KEYS={ArrowUp:"north",ArrowLeft:"west",ArrowDown:"south",ArrowRight:"east"};
const GETAWAY_ROUTES={quick:{name:"Quick drop",pay:180,turns:12,heat:6,rep:2},double:{name:"Double load",pay:360,turns:15,heat:12,rep:4}};
let roadRun=null;

function getawayBrief(){
  modal("Behind the Wheel",`<p>A dock runner slides a key across the hood. “That's your ride for the night. One box already in the trunk. There's another one waiting if you've got the nerve.”</p>
  <div class="drive-offer"><b>Quick drop · $180</b><span>One delivery · +6 heat</span><b>Double load · $360</b><span>Extra pickup · heavier pursuit · +12 heat</span></div>
  <p class="note">A run uses 2 hours and 18 energy. Getting caught costs up to $75. Running out of moves pays nothing. Leave the car early to take less heat.</p>`,[
    ["Drive the quick drop",()=>startGetaway("quick")],["Take the double load",()=>startGetaway("double")],["Walk away",0]]);
}

function getawayState(route,day,heat){
  const flip=day%2===0,hard=route==="double",reinforced=hard||heat>=40;
  const grid=flip?GETAWAY_GRID.match(/.{7}/g).reverse().join(""):GETAWAY_GRID;
  const cell=index=>flip?(GETAWAY_H-1-Math.floor(index/GETAWAY_W))*GETAWAY_W+index%GETAWAY_W:index;
  return {route,grid,player:cell(14),exit:cell(hard?6:34),pickup:hard?cell(10):null,
    patrols:reinforced?[cell(30),cell(4)]:[cell(30)],turn:0,alert:Math.min(5,Math.max(1,Math.ceil(heat/20))+(hard?1:0))};
}

function startGetaway(route){
  if(S.over||S.at!=="docks"||!isOpen(L.docks.o,S.h)||S.en<25)return;
  const day=S.day;
  S.en-=12;
  tick(2);
  if(S.over||open()||S.at!=="docks")return;
  roadRun=getawayState(route,day,S.heat);
  showGetaway();
}

function getawayNeighbor(grid,index,direction){
  const [dx,dy]=GETAWAY_DIRS[direction],x=index%GETAWAY_W+dx,y=Math.floor(index/GETAWAY_W)+dy;
  const next=y*GETAWAY_W+x;
  return x>=0&&x<GETAWAY_W&&y>=0&&y<GETAWAY_H&&grid[next]==="."?next:null;
}

function getawayDistances(grid,player){
  const distance=Array(grid.length).fill(Infinity),queue=[player];
  distance[player]=0;
  for(const tile of queue)for(const direction in GETAWAY_DIRS){
    const next=getawayNeighbor(grid,tile,direction);
    if(next!==null&&distance[next]===Infinity){distance[next]=distance[tile]+1;queue.push(next)}
  }
  return distance;
}

function getawayStep(run,direction){
  const next=getawayNeighbor(run.grid,run.player,direction);
  if(next===null)return "blocked";
  run.player=next;run.turn++;
  if(run.patrols.includes(next))return "caught";
  if(next===run.pickup)run.pickup=null;
  if(next===run.exit&&run.pickup===null)return "delivered";
  const distance=getawayDistances(run.grid,next);
  run.patrols=run.patrols.map((patrol,index)=>{
    if(index===0?(run.route==="double"?run.turn%4===0:run.turn%2===1):run.turn%2===0)return patrol;
    return Object.keys(GETAWAY_DIRS).map(dir=>getawayNeighbor(run.grid,patrol,dir))
      .filter(tile=>tile!==null).reduce((best,tile)=>distance[tile]<distance[best]?tile:best,patrol);
  });
  if(run.patrols.includes(next))return "caught";
  return run.turn>=GETAWAY_ROUTES[run.route].turns?"late":"driving";
}

function getawayMap(run){
  const point=tile=>[tile%GETAWAY_W*48+24,Math.floor(tile/GETAWAY_W)*48+24];
  const marker=(tile,icon)=>`<use href="#drive-${icon}" x="${point(tile)[0]-12}" y="${point(tile)[1]-12}"/>`;
  const tiles=[...run.grid].map((cell,index)=>{
    const [x,y]=point(index);
    if(cell==="#")return `<rect x="${x-20}" y="${y-20}" width="40" height="40" rx="3" class="drive-block"/>`;
    const roads=["east","south"].map(dir=>getawayNeighbor(run.grid,index,dir)).filter(tile=>tile!==null);
    return roads.map(tile=>`<path class="drive-road" d="M${x} ${y} L${point(tile).join(" ")}"/><path class="drive-lane" d="M${x} ${y} L${point(tile).join(" ")}"/>`).join("")+`<circle cx="${x}" cy="${y}" r="3" class="drive-junction"/>`;
  }).join("");
  return `<svg class="drive-map" viewBox="0 0 336 240" aria-hidden="true">
    <defs><g id="drive-car"><rect x="1" y="4" width="22" height="16" rx="4" fill="#2de2e6"/><path d="M9 7h7v10H9z" fill="#11222d"/><path d="M22 8v2m0 4v2" stroke="#fff" stroke-width="2"/></g>
    <g id="drive-patrol"><rect x="1" y="4" width="22" height="16" rx="4" fill="#ff557c"/><path d="M7 12h5" stroke="#fff" stroke-width="3"/><path d="M12 12h5" stroke="#325dff" stroke-width="3"/></g>
    <g id="drive-target"><path d="M12 1 23 12 12 23 1 12Z" fill="#ffd166"/><circle cx="12" cy="12" r="3" fill="#191512"/></g></defs>
    ${tiles}${marker(run.pickup??run.exit,"target")}${run.patrols.map(tile=>marker(tile,"patrol")).join("")}${marker(run.player,"car")}</svg>`;
}

function showGetaway(direction){
  const run=roadRun,route=GETAWAY_ROUTES[run.route],remaining=route.turns-run.turn;
  const coords=tile=>`column ${tile%GETAWAY_W+1}, row ${Math.floor(tile/GETAWAY_W)+1}`;
  draw("Behind the Wheel",`<div id="getaway-board" role="group" tabindex="-1" aria-label="Getaway driving board" aria-describedby="drive-status">
    <div class="drive-slate"><span>${route.name} / ${$$(route.pay)}</span><span aria-label="Job alert ${run.alert} out of 5">${"★".repeat(run.alert)}<i>${"★".repeat(5-run.alert)}</i></span></div>
    <div id="drive-status" class="drive-status" aria-live="polite"><strong>${run.pickup!==null?"Pick up the second box":"Reach the drop"}</strong><b>${remaining} ${remaining===1?"move":"moves"} left</b><span class="drive-sr">You: ${coords(run.player)}. Target: ${coords(run.pickup??run.exit)}. Patrols: ${run.patrols.map(coords).join("; ")}.</span></div>
    ${getawayMap(run)}
    <div class="drive-legend"><span>You</span><span>Patrol</span><span>Target</span></div>
    <p class="drive-help">Tap a direction or use the arrow keys. Each block gives the patrols a chance to move.</p>
    <div class="drive-pad">${Object.entries(GETAWAY_DIRS).map(([dir,spec])=>`<button data-drive="${dir}" aria-label="Drive ${dir}" aria-describedby="drive-status"${getawayNeighbor(run.grid,run.player,dir)===null?" disabled":""}>${spec[2]}</button>`).join("")}</div>
  </div>`,[["Abandon the car",()=>settleGetaway("abandoned")]]);
  const button=direction&&$("sheet").querySelector(`[data-drive="${direction}"]:not(:disabled)`);
  (button||$("getaway-board")).focus({preventScroll:true});
}

function driveGetaway(direction){
  if(!roadRun||!$("getaway-board")||!Object.hasOwn(GETAWAY_DIRS,direction))return;
  const outcome=getawayStep(roadRun,direction);
  if(outcome==="blocked")return;
  if(outcome==="driving")showGetaway(direction);
  else did1(()=>{$("modal").classList.remove("show");settleGetaway(outcome)});
}

function settleGetaway(outcome){
  const run=roadRun;
  if(!run)return;
  roadRun=null;
  const route=GETAWAY_ROUTES[run.route],win=outcome==="delivered",fine=outcome==="caught"?Math.min(75,S.cash):0;
  const heat=win?route.heat:outcome==="caught"?15:outcome==="late"?8:4;
  const title={delivered:"Keys on the dash",caught:"Boxed in",late:"The drop went cold",abandoned:"On foot"}[outcome];
  const result={delivered:`The buyer checks the cargo and counts out ${$$(route.pay)}. Word gets around: +${route.rep} respect.`,caught:`The patrol boxes you in. The cargo is gone and you're out ${$$(fine)}.`,late:"The buyer has already left. You ditch the car without getting paid.",abandoned:"You leave the box and the keys behind. No pay, but you walk away."}[outcome];
  S.cash+=win?route.pay:-fine;
  if(win)S.rep=cl(S.rep+route.rep);
  log(`Behind the Wheel: ${result}`);
  crime(heat);
  modal(title,`${result} <p class="note">Heat +${heat}</p>`,[["Back to the city",0]]);
}
