# The stills of the first week, in words:   python jobs.py <work folder> [only these, by name]        writes <work>/queue/*.json for worker.py
# Tall, for a phone held upright. The face belongs in the upper half: the lower third is dark, with the words over it. Everybody is a grown-up, and dressed.
import json, os, sys
K = '31 year old adult woman, straight black hair pulled back, large gold hoop earrings'
L = '56 year old adult Black man, short grey hair, grey moustache'
P = '58 year old adult Black woman, short silver grey hair, thin gold glasses'
R = '34 year old adult man, wavy dark hair, short beard'
E = 'photorealistic film still, 35mm film grain'
J = {
  'linwood-pump': ('linwood', f'{L}, tan work vest over navy shirt, standing on a wooden dock holding a greasy round metal pump part in both hands, dry patient look, plain grey patrol boat behind, warm low evening sun, waist up, {E}', 311),
  'kesia-white': ('kesia', f'{K}, yellow rain jacket over grey tee, small headlamp on her forehead, holding a ring of keys, amused look, night, wooden dock, big dark white motor yacht behind her, waist up, {E}', 412),
  'kesia-cake': ('kesia', f'{K}, yellow rain jacket over grey tee, sitting on a wooden crate inside a small boat workshop at night, holding a paper plate with birthday cake, tired half smile, one warm work lamp, tools on the wall, {E}', 513),
  'linwood-blanket': ('linwood', f'{L}, soaking wet hair, grey wool blanket round his shoulders over a wet navy shirt, sitting on a dock at night, holding a small metal ring in his open palm, hurt tired look, one dock lamp, {E}', 614),
  'renan-eggs': ('renan', f'{R}, white linen shirt buttoned, cooking eggs in a pan on a small camping stove inside a boat workshop, bright morning light through the open door, big charming smile, waist up, {E}', 715),
  'philomene-line': ('philomene', f'{P}, navy wool sweater, white collar, standing at the rail of an old orange and black tow boat, thick rope in her hands, stern level look, bright midday, blue bay behind, waist up, {E}', 816),
  'kesia-sheet': ('kesia', f'{K}, plain dark work jacket over grey tee, standing on a wooden dock at dusk, holding one folded sheet of paper, serious soft look, pink and blue sky, water behind, waist up, {E}', 917),
  'renan-small': ('renan', f'{R}, white linen shirt buttoned, sitting on a wooden crate in the doorway of a boat workshop, elbows on his knees, sad small smile, looking down at a coffee cup, noon light, water behind, {E}', 118),
}
W, only = sys.argv[1], sys.argv[2:]
for i, (n, (who, words, seed)) in enumerate(J.items()):
    if not only or n in only: json.dump({'name': n, 'prompt': words, 'w': 768, 'h': 1344, 'seed': seed, 'steps': 5, 'face': who, 'hold': .55}, open(f'{W}/queue/{i:02d}-{n}.json', 'w'))
