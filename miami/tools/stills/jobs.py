# The stills of the first week, in words:   python jobs.py <work folder> [only these, by name]        writes <work>/queue/*.json for worker.py
# Tall, for a phone held upright. The face belongs in the upper half: the lower third is dark, with the words over it. Everybody is a grown-up, and dressed.
import json, os, sys
K = '31 year old adult woman, straight black hair pulled back, large gold hoop earrings'
L = '56 year old adult Black man, short grey hair, grey moustache'
P = '58 year old adult Black woman, short silver grey hair, thin gold glasses'
R = '34 year old adult man, wavy dark hair, short beard'
E = 'photorealistic film still, 35mm film grain'
J = {
  'linwood-pump': ('linwood', f'cinematic film still, golden hour, {L}, holding up a big greasy steel boat propeller ring in both hands in front of his chest, tan shirt, open plain navy vest, wooden dock, small grey boat behind him, strong orange sunset rim light, {E}', 311),
  'kesia-white': ('kesia', f'cinematic film still at night, {K}, yellow rain jacket, wearing a lit headlamp, dangling a bunch of keys from one raised hand, teasing smile, wooden dock, large dark white motor yacht moored behind her, teal and orange light, {E}', 412),
  'kesia-cake': ('kesia', f'cinematic film still at night, {K}, yellow rain jacket, sitting on a wooden crate in a cluttered boat workshop, holding a plate with a slice of birthday cake and a fork, tired half smile, one warm work lamp, deep shadows, {E}', 513),
  'linwood-blanket': ('linwood', f'cinematic film still at night, {L}, wrapped in a thick grey wool blanket, soaking wet, sitting on a wooden dock, looking down at a small steel ring in his open hand, hurt and tired, one yellow dock lamp, black water behind, {E}', 614),
  'renan-eggs': ('renan', f'cinematic film still, bright morning, {R}, white linen shirt, frying eggs in a black pan on a small gas camping stove, big charming smile, cluttered boat workshop with an open door to blue water, sunbeams, {E}', 715),
  'philomene-line': ('philomene', f'cinematic film still, bright midday, {P}, navy wool sweater with white collar, standing on the deck of an old orange tugboat, holding a thick coiled rope, stern level look, blue bay and sky behind, hard sunlight, {E}', 816),
  'kesia-sheet': ('kesia', f'cinematic film still at dusk, {K}, dark canvas work jacket over grey tee, holding out a folded sheet of white paper, serious soft look, wooden dock, pink and violet sky over calm water, {E}', 917),
  'renan-small': ('renan', f'cinematic film still, noon, {R}, white linen shirt, sitting on a wooden crate in the doorway of a boat workshop, holding a coffee cup in both hands, looking down with a small sad smile, bright water behind, {E}', 118),
}
W, only = sys.argv[1], sys.argv[2:]
for i, (n, (who, words, seed)) in enumerate(J.items()):
    if not only or n in only: json.dump({'name': n, 'prompt': words, 'w': 768, 'h': 1344, 'seed': seed, 'steps': 5, 'face': who, 'hold': .6, 'after': 1}, open(f'{W}/queue/{i:02d}-{n}.json', 'w'))
