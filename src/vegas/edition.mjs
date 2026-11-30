const labels = {
  'Side Hustle City':'The Velvet Mile', 'Side Hustle Mobile':'Mile Dispatch', 'Side Hustle<br>Holeshot':'The Velvet<br>Mile',
  'Tide Room':'Velvet Mile', 'Low End':'Split Rail', 'Vesper Pier':'Black Satin', 'Crown Point':'Copper Basin',
  "Lucky's":"Dot’s", 'Iron Den':'Silver Gloves', 'Spin Cycle':'Suds & Slots', 'Night Market':'Neon Bazaar',
  'Gold Line':'Silver Dollar', 'Boardwalk':'Fremont Walk', 'the Lake':'Lake Mead', 'The Lake':'Lake Mead',
  'Marcus':'Kit', 'Seraphine':'Ruby', 'Remy':'Orrin', 'parishes':'counties', 'parish':'county', 'bayou':'wash',
  'live oak':'mesquite', 'levee':'floodwall', 'second line':'street band',
};
const entries = Object.entries(labels).flatMap(([key,value])=>[[key,value],[key.toUpperCase(),value.toUpperCase()]]);
const lookup = new Map(entries);
const pattern = new RegExp(`\\b(?:${[...lookup.keys()].sort((a,b)=>b.length-a.length).map(key=>key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')})(?![\\w])`,'g');
export const vegasText = text => text.replace(pattern, key=>lookup.get(key));
