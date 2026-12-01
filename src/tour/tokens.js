// ---------- tokens ----------
// Joined into tour.js at //@tokens (docs/tour/tech.md 2.10; WRITING.md 4.1). Fills the text tokens in a line and returns
// plain text: the kernel escapes whatever comes back (panelText, choiceOf), so a player's name or a town's name can never
// carry markup into the page. It replaces the kernel's stand-in through HOOK.tok.
//
// Pronoun tokens ({he:k} and the rest) follow the person's casting (people.js castOf): a two-casting person's locked or
// current casting, else a one-casting person's g. The player has no pronouns. Player tokens follow the save; {me} and
// {mylast} print the racing name (Dustin Charrier by default), and the checker keeps them out of crime and ♥ lines.
// Real riders never enter story text: {leader} and {winner} name a rival or the player, else "the points leader" and
// "the winner". An unknown token, or a pronoun token for someone not loaded, is left as written, so a slip shows instead of vanishing.

const TOKP={m:{he:"he",him:"him",his:"his",hers:"his",himself:"himself",man:"man",son:"son",brother:"brother",king:"king",mr:"Mr",nephew:"nephew"},
  w:{he:"she",him:"her",his:"her",hers:"hers",himself:"herself",man:"woman",son:"daughter",brother:"sister",king:"queen",mr:"Ms",nephew:"niece"},
  x:{he:"they",him:"them",his:"their",hers:"theirs",himself:"themselves",man:"person",son:"child",brother:"sibling",king:"monarch",mr:"Mx",nephew:"nibling"}};
const up1=s=>s?s[0].toUpperCase()+s.slice(1):s;
const ordn=n=>n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th");
// A person's pronoun set: m, w or x (x for anyone unknown, so a token never prints a wrong gender).
const pronOf=k=>{const c=HOOK.castOf(k);if(c==="m"||c==="w")return c;const g=P[k]&&P[k].g;return g==="he"?"m":g==="she"?"w":"x"};

// Colour words for the hull description ("the blue-and-yellow ski"), by the nearest of a few plain colours.
const HUES=[["black",[20,20,20]],["white",[240,240,240]],["grey",[128,128,128]],["silver",[192,192,192]],["red",[200,30,30]],["orange",[240,130,20]],
  ["yellow",[245,200,30]],["green",[30,150,60]],["teal",[0,128,128]],["blue",[30,90,210]],["navy",[20,30,90]],["purple",[120,50,160]],["pink",[240,120,170]],["gold",[200,160,60]]];
function hueName(hex){
  const m=/^#?([0-9a-f]{6})$/i.exec(String(hex||""));if(!m)return "";
  const n=parseInt(m[1],16),c=[n>>16,(n>>8)&255,n&255];let best="",d0=1e9;
  for(const [nm,v] of HUES){const d=(c[0]-v[0])**2+(c[1]-v[1])**2+(c[2]-v[2])**2;if(d<d0){d0=d;best=nm}}
  return best;
}
// {desc}: the chrome wrap while VOS sponsors you (it replaces your livery on the water, tech 2.2), else the description
// the law wrote, else your own livery.
function descText(){
  if(S.spon&&S.spon.vos)return "the chrome ski";
  const d=S.desc||(S.me&&S.me.liv)||{},a=hueName(d.hull),b=hueName(d.trim);
  return a&&b&&a!==b?"the "+a+"-and-"+b+" ski":a?"the "+a+" ski":"the ski";
}
// A rival (a tour person on the water) by name, the player as "you", anyone else as the fallback.
const rivalName=(id,fall)=>id==="me"||id==="you"?"you":P[id]&&P[id].tour?P[id].n:fall;

function tokFill(s,k){
  // Trophy names start with "The" (house style). After a "the " already written, the token drops its own article,
  // so "the {trophy}" never prints "the The ...".
  s=String(s==null?"":s).replace(/\b(the)\s+\{trophy\}/gi,(m,t)=>t+" {trophy:the}");
  return s.replace(/\{(\w+)(?::(\w+))?\}/g,(m,a,b)=>{
    if(a==="trophy"&&b==="the")return String((typeof CITY0!=="undefined"&&CITY0.trophy)||"").replace(/^the\s+/i,"");
    if(b){if(!P[b])return m;const lo=a[0].toLowerCase()+a.slice(1),set=TOKP[pronOf(b)];
      if(set[lo]==null)return m;return a===lo?set[lo]:up1(set[lo])}
    const me=S.me||{};
    switch(a){
      case "me":return [me.first,me.last].filter(Boolean).join(" ");
      case "mylast":return me.last||"";
      case "mynum":return "Number "+me.num;
      case "desc":return descText();
      case "place":{const p=resNow().p;return p?ordn(p):""}
      case "pos":return tab().pos?ordn(tab().pos):"";
      case "leader":return rivalName(tab().leaderk||tab().leader,"the points leader");
      case "winner":return rivalName(resNow().winner,"the winner");
      case "town":return CITY0.n||"";
      case "trophy":return CITY0.trophy||"";
      case "days":return String(daysToLine());
      default:return m}
  });
}
HOOK.tok=(s,k)=>tokFill(s,k);
