function vegasDistricts(){
  const venues={
    home:['Room 17','Room 17','A weekly off Fremont. The motel sign has a vacancy light but no V. Your ski trailer takes up most of the parking space.'],
    wash:['Suds & Slots','Suds & Slots','Your landlady runs a laundry under the motel office. Dealers bring their whites before dawn. Nobody here has exact change.'],
    diner:['Dot’s Graveyard Grill','Dot’s Grill','Vinyl stools and steak specials on East Fremont. The breakfast rush starts when the last casino shift clocks out.'],
    court:['Huntridge Court','Huntridge','Chain nets slap in the dry wind. Off-duty acrobats play three on three under a square of shade cloth.'],
    bar:['The Split Rail','Split Rail','A locals’ bar behind a wedding chapel. Brides drink free; their exes pay double. Nia keeps a list.'],
    pawn:['Silver Dollar Pawn','Silver Dollar','Wedding sets, wireless mics and one gold-plated trim tab. Sal knows exactly which window faces the payday office.'],
    garage:["Tommy’s Desert Marine","Tommy’s",'Three service bays on Boulder Highway. There is more lake dust in the test tank than water. The fast skis all come through here.'],
    docks:['Boulder Freight','Freight Yard','Supply trailers idle behind a boat warehouse. By night the loading gates open onto a different economy.'],
    gym:['Silver Gloves','Silver Gloves','A boxing club tucked behind the convention halls. June tapes wrists for the undercard and knows who really gets paid.'],
    lake:['Lake Mead Launch','Lake Mead','Sun-white rock, blue water and a starting tree on a barge. Kit keeps a second vest for anyone willing to race.'],
    scrap:["Hutch’s Boneyard",'Boneyard','Retired show signs lean against sun-bleached hulls. Hutch can find you a prop or a six-foot illuminated letter Q.'],
    market:['Neon Bazaar','Neon Bazaar','Chinatown cooks and costume makers share the night shift. The good noodles sell out just after midnight.'],
    club:['The Velvet Mile','Velvet Mile','A casino showroom where the carpet never sees daylight. Ruby sings the last set; Orrin works the rope and mixes her sound.'],
    walk:['Fremont Walk','Fremont','Under the canopy: buskers, blinking arcade cabinets and a radio mic pointed at anyone with a story.'],
    marina:['Copper Basin Club','Copper Basin','Lake slips for casino money. Invitations are printed on better stock than your lease.'],
    vesper:['Black Satin','Black Satin','A late-night cabaret in a converted wedding showroom. No cameras. The wardrobe rail holds more history than the vault.'],
  };
  for(const [key,[n,s,d]] of Object.entries(venues))Object.assign(L[key],{n,s,d});
  P.sera.role='Ruby Saye · showroom headliner';P.remy.role='Orrin Bell · house sound and door';P.marcus.role='Kit Navarro · casino heir and rival rider';
}

function vegasLeads(add){
  if(!S.f.vtEnd){
    const lead=S.f.vtRace?['Who owns the encore?','Fremont Walk · before midnight','walk']:S.f.vtMix?['Kit has the master','Lake Mead · 6am–8pm','lake']:S.f.vtSide?['Find the second voice','Split Rail · from 6pm, the next day','bar']:['The missing encore','Velvet Mile · after 10pm','club'];
    add(52,'radio',...lead);
  }
  if(!S.f.vrEnd)add(38,'here',S.f.vrDay?'Take the offer to Winnie':'A price on Room 17',S.f.vrDay?'Suds & Slots · the following day':'Room 17 · check the door on day 2',S.f.vrDay?'wash':'home');
}
function vegasActions(add){
  const flags=S.f,at=S.at,night=S.h>=22||S.h<4;
  const outcome=(key,amount,words)=>{meet(key);bond(key,amount);trust(key,amount);rem(key,words);log(words);};
  if(at==='club'){
    if(flags.vtEnd==='air'){
      const fee=flags.vtRace==='master'?140:70;
      add('Produce the encore broadcast',`2 hrs · ${$$(fee)} · once every 3 days`,S.en>=18&&(!flags.vtBooking||S.day>=flags.vtBooking+3),()=>{flags.vtBooking=S.day;S.cash+=fee;xp('charm',2);tick(2);log('Both names went out on the late show. Your production fee: '+$$(fee)+'.');});
    }
    if(flags.vtEnd==='artists'&&night){
      const ally=flags.vtSide==='ruby'?'sera':'remy';
      add('After the last set','1 hr · private time · once per night',flags.vtVisit!==S.day,()=>modal('After the last set',ally==='sera'?'Ruby slips out of her stage heels. “No cameras this time. Want to stay?”':'Orrin lets the room tone run. “Got used to hearing your voice back here. Stay a little?”',[
        ['Stay and listen',()=>{flags.vtVisit=S.day;outcome(ally,4,'You stayed after closing, long after anybody was paying you.');S.mood=cl(S.mood+10);tick(1);}],['Call it a night',0]]));
    }
    const shifts=flags.vShift||0,rate=pay(85+Math.min(5,shifts)*15);
    add(shifts>=3?'Run the VIP list':'Work the showroom door',`4 hrs · ${$$(rate)} · once per day`,S.en>=24&&flags.vWorkDay!==S.day,()=>{
      flags.vWorkDay=S.day;flags.vShift=shifts+1;S.cash+=rate;S.en=cl(S.en-10);xp('charm',2);meet('remy');bond('remy',2);tick(4);
      log(shifts===2?'Orrin hands over the brass clipboard. From your next shift, the VIP list is yours.':'Four hours on the velvet rope. Your cut: '+$$(rate)+'.');
    });
    add('Play twenty-one','$20 in game cash · 1 hr',S.cash>=20&&S.en>=10,vegasCards);
    if(night&&!flags.vtSide)add('The missing encore','Ruby & Orrin · backstage',true,()=>modal('The missing encore','Ruby Saye steps offstage with her heels in one hand. “The casino bought my last song. Nobody asked the other voice on it.” At the booth Orrin Bell is winding an empty tape box. Both want a witness. Who gets your word?',[
      ['Stay with Ruby',()=>{flags.vtSide='ruby';flags.vtDay=S.day;outcome('sera',6,'Ruby wrote her real name on your wrist. Meet her at the Split Rail tomorrow night.');tick(1);}],
      ['Hear Orrin out',()=>{flags.vtSide='orrin';flags.vtDay=S.day;outcome('remy',6,'Orrin wants his late husband credited on the encore. Meet at the Split Rail tomorrow night.');tick(1);}],['Not tonight',0]]),2);
  }
  if(at==='bar'&&flags.vtSide&&!flags.vtMix&&S.day>flags.vtDay){
    const ruby=flags.vtSide==='ruby';add('Listen to the booth feed','1 hr · the missing encore',true,()=>modal('The second voice',ruby?'Ruby lights up when the harmony comes in. “I don’t want to sing over him again.” She squeezes your hand. A reporter is waiting outside.':'Orrin plays the uncredited vocal. At the end a man laughs into the mic. “That laugh is what I came for,” he says. A reporter is at the door.',[
      ['Go on record',()=>{flags.vtMix='press';S.rep=cl(S.rep+4);log('The morning papers want names. Kit offers the master in a race at Lake Mead.');tick(1);}],
      ['Keep this between you',()=>{flags.vtMix='private';outcome(ruby?'sera':'remy',5,'You kept the recording private. Kit offers the master on the water at Lake Mead.');tick(1);}] ]),2);
  }
  if(at==='lake'&&flags.vtMix&&!flags.vtRace)add('Race Kit for the master','1,000 feet · win or lose, the story continues',S.en>=15,()=>enterRace('drag',{level:0,masterTape:true}),2);
  if(at==='walk'&&flags.vtRace&&!flags.vtEnd){
    const source=flags.vtRace==='master'?'the studio master':'the rough booth feed';
    add('Decide who gets the encore','1 hr · Fremont listening party',true,()=>modal('The last word','You have '+source+'. '+(flags.vtMix==='press'?'The reporter brought a photographer.':'No cameras. Nobody knows you have it.')+' Ruby stands by the mic. Orrin waits at the fader.',[
      ['Broadcast both names',()=>{flags.vtEnd='air';S.rep=cl(S.rep+8);outcome('remy',6,'Both singers got their names in lights. The city heard the encore.');tick(1);}],
      ['Give the artists the reel',()=>{flags.vtEnd='artists';outcome('sera',8,'Ruby and Orrin took the recording home. No casino owns that moment.');tick(1);}] ]),2);
  }
  if(at==='home'&&S.day>=2&&!flags.vrDay)add('Read the offer on your door','Room 17 · the motel buyout',true,()=>modal('Vacant possession','A developer will pay you to get the weekly tenants to sign away their rooms. Fifty dollars is tucked under the door as a “courtesy.” Winnie has lived above the laundry for twenty years.',[
    ['Pocket the advance',()=>{flags.vrSide='agent';flags.vrDay=S.day;S.cash+=50;log('You took the $50. Winnie wants a word at the laundry tomorrow.');}],['Return it and warn the tenants',()=>{flags.vrSide='tenants';flags.vrDay=S.day;outcome('winnie',3,'Winnie called a tenants’ meeting at the laundry for tomorrow.');}] ]),2);
  if(at==='wash'&&flags.vrDay&&!flags.vrEnd&&S.day>flags.vrDay)add('Sit in on the motel vote','2 hrs · cash or a neighbor’s trust',true,()=>modal('No vacancy',flags.vrSide==='agent'?'Winnie lays your signed receipt on the folding table. “You can still tell them no.”':'Winnie passes the coffee. “A block of tenants is harder to buy than one.” The developer makes one last offer.',[
    ['Stand with the tenants',()=>{flags.vrEnd='union';outcome('winnie',12,'The tenants won a repair fund. Winnie saves you paid laundry relief shifts.');tick(2);}],['Take the finder’s fee · $240',()=>{flags.vrEnd='sold';S.cash+=240;meet('winnie');scar('winnie',15);rem('winnie','Took the developer’s fee');log('Paid $240. Winnie clears your cup without looking at you.');tick(2);}] ]),2);
  if(at==='wash'&&flags.vrEnd==='union')add('Cover a tenant relief shift','2 hrs · $65 · once per day',S.en>=15&&flags.vrShift!==S.day,()=>{flags.vrShift=S.day;S.cash+=65;tick(2);log('Two hours at the laundry covered groceries for you and a break for Winnie.');});
}
function vegasFinishTape(result){S.f.vtRace=result.win&&!result.dnf?'master':'feed';log(S.f.vtRace==='master'?'Kit handed you the studio master. Take it to Fremont Walk.':'Kit kept the master. You can still play the booth feed on Fremont Walk.');}
function vegasCards(){
  const deck=Array.from({length:52},(_,index)=>Math.min(10,index%13+1));
  const drawCard=()=>deck.splice(Math.floor(r()*deck.length),1)[0];
  const points=hand=>{const base=hand.reduce((sum,card)=>sum+card,0);return base<=11&&hand.includes(1)?base+10:base;};
  const player=[drawCard(),drawCard()],house=[drawCard(),drawCard()];S.cash-=20;save();
  function settle(){while(points(player)<=21&&points(house)<17)house.push(drawCard());const you=points(player),dealer=points(house),paid=you>21?0:dealer>21||you>dealer?40:you===dealer?20:0;
    S.cash+=paid;const line=`Your ${you}, house ${dealer}. `+(paid===40?'You won $20.':paid===20?'Push. Your $20 comes back.':'The house keeps the stake.');log(line);tick(1);modal('Twenty-one',line,[['Leave the table',0]]);}
  function round(){if(points(player)>=21)return settle();modal('Twenty-one',`Your cards: ${player.map(card=>card===1?'A':card).join(' · ')} (${points(player)}). Dealer shows ${house[0]===1?'A':house[0]}.`,[['Hit',()=>{player.push(drawCard());round();}],['Stand',settle]]);}
  round();
}
