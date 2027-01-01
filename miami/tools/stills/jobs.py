# The stills of the first week, in words:   python jobs.py <work folder> [only these, by name]        writes <work>/queue/*.json for worker.py
# After the seed, where the usual does not do: how firmly the face is held, and after how many of the five steps it comes in. Looser and later leaves the scene and the mood more room.
# Tall, for a phone held upright. The face belongs in the upper half: the lower third is dark, with the words over it. Everybody is a grown-up, and dressed.
import json, os, sys
K = '36 year old adult woman with faint laugh lines, straight black hair pulled back, large gold hoop earrings'
L = '56 year old adult Black man, short grey hair, grey moustache'
P = '58 year old adult Black woman, short silver grey hair, thin gold glasses'
R = '34 year old adult man, wavy dark hair, short beard'
E = 'photorealistic, film grain'
J = {
  'linwood-pump': ('linwood', f'cinematic film still, golden hour, {L}, wiping his greasy hands with an oily rag, plain tan work shirt with rolled sleeves, wooden dock, small grey boat behind him, strong orange sunset rim light, {E}', 311),
  'kesia-white': ('kesia', f'cinematic film still at night, {K}, yellow rain jacket, arms folded, one eyebrow raised, teasing half smile, wooden dock, large white motor yacht with dark windows right behind her, teal and orange light, {E}', 412),
  'kesia-cake': ('kesia', f'cinematic film still at night, woman holding a white plate with a big slice of birthday cake with frosting in front of her, {K}, zipped up yellow rain jacket, sitting in a cluttered boat workshop, tired half smile, one warm work lamp, deep shadows, {E}', 523, .45, 2),
  'linwood-blanket': ('linwood', f'cinematic film still, pitch black night, {L}, wrapped in a thick grey wool blanket, wet face, sitting on a wooden dock under one yellow lamp, hurt and tired, hard warm lamp light from one side, black background, {E}', 624, .5, 2),
  'renan-eggs': ('renan', f'cinematic film still, bright morning, {R}, white linen shirt, frying eggs in a black pan on a small gas camping stove, big charming smile, cluttered boat workshop with an open door to blue water, sunbeams, {E}', 715),
  'philomene-line': ('philomene', f'cinematic film still, bright midday, {P}, navy wool sweater with white collar, standing on the deck of an old orange tugboat, holding a thick coiled rope, stern level look, blue bay and sky behind, hard sunlight, {E}', 816),
  'kesia-sheet': ('kesia', f'cinematic film still at dusk, woman holding up one sheet of white paper, {K}, dark canvas work jacket over a grey crew neck sweatshirt, serious soft look, wooden dock, pink and violet sky over calm water, {E}', 927, .45, 2),
  'renan-small': ('renan', f'cinematic film still, noon, sad man looking down, mouth closed, {R}, white linen shirt, sitting in the doorway of a boat workshop, holding a coffee cup in both hands, lonely and sorry, bright water behind, {E}', 128, .4, 2),
}
W, only = sys.argv[1], sys.argv[2:]
for i, (n, (who, words, seed, *how)) in enumerate(J.items()):
    if not only or n in only: json.dump({'name': n, 'prompt': words, 'w': 768, 'h': 1344, 'seed': seed, 'steps': 5, 'face': who, 'hold': how[0] if how else .6, 'after': how[1] if how else 1}, open(f'{W}/queue/{i:02d}-{n}.json', 'w'))
