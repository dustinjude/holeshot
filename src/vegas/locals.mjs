export const venues = Object.fromEntries(Object.entries({
  home:['Room 17','Fremont East',0,24,'Someone has drawn a bus route on the back of the motel’s ice machine. It stops one block short of your door.'],
  walk:['Fremont Walk','Fremont East',6,24,'Under the canopy, a folding table sells maps of places the tour buses never go.'],
  scrap:['The Letter Yard','North Strip',7,19,'A red lowercase e lies on its back in the gravel. It still hums when the wind is right.'],
  vesper:['Black Satin','North Strip',21,4,'A tiny cabaret behind a wall of black glass. Even the exit sign has a handmade shade.'],
  lake:['Lake Mead Launch','Lake Mead',6,20,'Depth marks creep up the pale stone. At the ramp a listening buoy clicks against its mooring.'],
  garage:['Dead Reckoning Marine','Boulder Highway',8,19,'Hulls hang from ceiling slings above a wall of hand-calibrated gauges.'],
  wash:['Suds & Slots','Fremont East',6,23,'The drums run in waltz time. Between them, show costumes dry on numbered brass hooks.'],
  club:['The Velvet Mile','The Strip',20,6,'Look past the casino floor: the showroom wings are narrower than a motel hallway.'],
  diner:['Graveyard Grill','Boulder Highway',5,22,'Every order comes with two forks, even at the counter. The kitchen window faces the employee bus stop.'],
  market:['Neon Bazaar','Spring Mountain',17,2,'Every stall has its own idea of supper. The last bus is the only closing bell.'],
  pawn:['Silver Dollar Exchange','Fremont East',9,19,'A shop for unwanted things. Behind the glass is a very wanted box of printing type.'],
  bar:['The Split Rail','Arts District',17,4,'The cocktail list is a hand-printed postcard. Some customers come only for the postmark.'],
  court:['Huntridge Court','Huntridge',6,22,'The chain nets are new. The painted scoreboard stops at ninety-nine.'],
  gym:['Silver Gloves','Huntridge',6,23,'Speed ropes tap out uneven rhythms on a sprung wooden floor.'],
  docks:['Boulder Freight','Boulder Highway',20,4,'Night dispatch runs from a glazed booth between the truck scales and the ice locker.'],
  marina:['Copper Basin Club','Lake Mead',7,22,'A chalkboard gives boat times in two columns: what was promised, and what actually floats.'],
}).map(([id,[n,district,start,end,d]])=>[id,{n,district,o:[start,end],d}]));

function local(n,role,g,at,off,rom,v,quote,know,look){
  return {n,role,g,at,off,rom,v,quote,know,look,cold:'“Not tonight. Let’s leave it there.”',mood:{flat:quote,up:know[0],down:know[1]}};
}

export const locals = {
  alma:local('Alma Quill','Motel switchboard operator','she','home','diner',0,'Unhurried and precise. Remembers callers by the pause before they speak.','A wake-up call is a promise. The phone does not know it’s Sunday.',["I used to wake the pastry chef at four. Now I wake her daughter.","People keep asking for a bus that doesn’t exist."],'operator'),
  bo:local('Bo Tan','Hand-lettered transit mapper','he','walk','home',1,'Describes a city in walking minutes. Never calls a person lost.','That dotted line? That’s where the shade ends.',["I draw every route twice. The wheelchair route is never the same.","My best-selling map has a bus on it I’ve never actually seen."],'mapper'),
  zadie:local('Zadie Pruitt','Neon glass bender','she','scrap','pawn',0,'An exacting craftswoman who names colors after groceries. Hates the word vintage.','That pink is grapefruit rind. Everybody orders cherry and then points at grapefruit.',["I learned on letters nobody wanted. Mostly Qs.","There’s one tube in this yard I have never brought myself to cut."],'bender'),
  lev:local('Lev Arcos','Shadow puppeteer','he','vesper','scrap',1,'A dry sense of timing. Demonstrates things with his hands before finding the words.','A rabbit takes two hands. A landlord only needs one.',["That bird in my act is a bent teaspoon and a very good shadow.","Once the lights come up, nobody believes the room was ever that big."],'puppeteer'),
  farah:local('Farah Moss','Hydrophone pilot & drag racer','she','lake','garage',1,'Speaks softly on shore. On the starting line she counts aloud.','Engines are easy to hear. I’m listening for everything they cover up.',["I know the lunch boat by the rattle of a loose spoon.","My dad never got to hear the lake without a motor running."],'pilot'),
  enzo:local('Enzo Gant','Marine instrument tuner','he','garage','lake',0,'Measures by ear and distrusts perfectly round numbers.','Hold still. That gauge is singing half a note sharp.',["The tuning fork in my pocket belonged to a piano mover.","I wrote down the sound of the first launch. Not the time; the sound."],'tuner'),
  pilar:local('Pilar Ahn','Casino linen tracer','she','wash','club',0,'Reads a laundry ticket like a family tree. Never forgets a stitch.','Hotel sheets go missing. The hems always turn up somewhere.',["You can tell who trained a seamstress by her buttonholes.","My mother hid her initials inside the lining. Nobody asked her to sign the outside."],'tracer'),
  cricket:local('Cricket Dune','Quick-change illusion designer','she','club','wash',1,'Bright and blunt. Gives away the trick when the person who made it gets overlooked.','The trick isn’t taking the dress off. It’s giving it somewhere to go.',["My first costume change involved a bedsheet and two very patient cousins.","The audience knows my face. They should know the hands that dress me."],'illusionist'),
  saff:local('Saff Mora','Graveyard breakfast cook','she','diner','market',1,'Tests a recipe by offering the first spoonful to someone else. Measures in busloads.','Breakfast is when you get off work. Eggs don’t own a clock.',["I can cook for eleven in the time it takes the Number Six to turn around.","The last shift never makes the staff buffet. That gets under my skin."],'cook'),
  basil:local('Basil Inoue','Desert pickle seller','he','market','diner',0,'Patient and sly. Labels his jars with dates, not names.','You can hurry a customer. You cannot hurry a radish.',["I put up the first jar when my son lost his first tooth.","There’s a week between perfect and too late. This whole stall is in that week."],'pickler'),
  nell:local('Nell Udo','Letterpress conservator','she','pawn','bar',1,'Chooses short words as if she has to set each one by hand.','Read it in the mirror. The backwards letters have the better view.',["I collect bad spacing. You can identify a whole print shop by one crooked E.","If the type gets melted down, every invitation in this box becomes an only child."],'printer'),
  otto:local('Otto Sanz','Postcard bartender','he','bar','pawn',0,'A courteous gossip who mails an unsigned postcard every Friday.','No stamp, no story. Otherwise it’s just a picture of a fountain.',["I send one to the old address even though it’s a parking lot now.","The best correspondence at this bar is between people who’ve never met."],'postman'),
  aster:local('Aster Moon','Courtside play-by-play caller','he','court','gym',1,'Talks in quick bursts until a play gets interesting; then goes quiet.','Listen to the rims. East basket says yes. West basket sounds like a screen door.',["I built the mic arm onto my chair so I could call and roll at the same time.","The best game I called had no audience. I’m trying to fix that part."],'caller'),
  roz:local('Roz Clay','Competition rope coach','she','gym','court',0,'Counts rhythms with her heel. Refuses to call a missed step a failure.','Trip on three, land on four. Congratulations, you just invented a step.',["We practiced in casino loading bays until they started charging rent.","A trophy is nice. A floor the kids can use next Tuesday would be nicer."],'coach'),
  maribel:local('Maribel Kern','Freight scale keeper','she','docks','marina',0,'Laconic, meticulous, always has carbon paper on her cuff.','Empty crates don’t weigh nothing. Somebody has to write that down.',["I save a copy of every ticket with a handwriting mistake.","A row of zeroes can mean the scale broke. Or that nobody bothered to weigh the thing."],'weigher'),
  ivo:local('Ivo Reed','Launch-window coordinator','he','marina','docks',1,'A compulsive list maker who secretly likes surprises.','If it fits on the chalkboard, it fits on the boat. Usually.',["I schedule a five-minute gap for the pelicans. They’ve never once said thank you.","There’s a blank line on Thursdays. That was my sister’s boat."],'launch'),
};

export const openAt = ([start,end],hour) => start<end ? hour>=start&&hour<end : hour>=start||hour<end;
export function whereabouts(person,hour){
  if(openAt(venues[person.at].o,hour))return person.at;
  return openAt(venues[person.off].o,hour)?person.off:null;
}
