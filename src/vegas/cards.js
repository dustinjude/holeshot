function vegasCards(){
  const deck=Array.from({length:52},(_,index)=>Math.min(10,index%13+1));
  const card=()=>deck.splice(Math.floor(Math.random()*deck.length),1)[0];
  const points=hand=>{const base=hand.reduce((sum,value)=>sum+value,0);return base<=11&&hand.includes(1)?base+10:base;};
  const player=[card(),card()],house=[card(),card()];S.cash-=20;save();
  function settle(){while(points(player)<=21&&points(house)<17)house.push(card());const you=points(player),dealer=points(house),paid=you>21?0:dealer>21||you>dealer?40:you===dealer?20:0;
    S.cash+=paid;const line=`Your ${you}, house ${dealer}. `+(paid===40?'You won $20.':paid===20?'Push. Your $20 comes back.':'The house keeps the stake.');log(line);tick(1);modal('Twenty-one',line,[['Leave the table',0]]);}
  function round(){if(points(player)>=21)return settle();modal('Twenty-one',`Your cards: ${player.map(value=>value===1?'A':value).join(' · ')} (${points(player)}). Dealer shows ${house[0]===1?'A':house[0]}.`,[['Hit',()=>{player.push(card());round();}],['Stand',settle]]);}
  round();
}
