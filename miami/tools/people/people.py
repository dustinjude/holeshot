# Who there is: how each body is shaped and what it wears. Everybody is a grown-up. Skin, hair and cloth get their colours in the game (src/gfx/people/looks.ts).
# `race` mixes the three sets of features the base mesh comes with; `old` is 0 at about 25 years and 1 at about 90. `cut` is the height at which trousers are cut to
# shorts and `hem` the height short shorts are drawn down to (metres), `sleeve` where a sleeve ends (1 is the elbow), `only` takes the top (2) or the trousers (3) of an
# outfit, `ease` lets a top hang loose, `skirt` says that it has one.
BODIES = {
    # women
    "w1": dict(
        tall=1.68,
        hair="ponytail01",
        shape=dict(sex="female", old=0.08, muscle=0.55, weight=0.47, race=(0.2, 0.1, 0.7)),
        wear=[dict(name="female_casualsuit02", ease=34, hem=0.66), dict(name="shoes05", kind=4)],
    ),
    "w2": dict(
        tall=1.72,
        hair="long01",
        shape=dict(sex="female", old=0.05, muscle=0.5, weight=0.42, race=(0.1, 0.5, 0.4)),
        wear=[dict(name="female_elegantsuit01", sleeve=0.45, ease=20, skirt=True), dict(name="shoes02", kind=4)],
    ),
    "w3": dict(
        tall=1.62,
        hair="bob02",
        shape=dict(sex="female", old=0.35, muscle=0.5, weight=0.72, race=(0.5, 0, 0.5)),
        wear=[dict(name="female_casualsuit01", ease=34), dict(name="shoes02", kind=4)],
    ),
    "w4": dict(
        tall=1.70,
        hair="afro01",
        shape=dict(sex="female", old=0.12, muscle=0.6, weight=0.45, race=(0.85, 0, 0.15)),
        wear=[dict(name="female_elegantsuit01", sleeve=0.24, only=2, ease=20), dict(name="female_casualsuit02", only=3, hem=0.67), dict(name="shoes05", kind=4)],
    ),
    # men
    "m1": dict(
        tall=1.80,
        hair=dict(top=0.018, side=0.006, front=0.007),
        shape=dict(sex="male", old=0.08, muscle=0.6, weight=0.5, race=(0.1, 0.1, 0.8)),
        wear=[dict(name="male_casualsuit04", cut=0.56), dict(name="shoes05", kind=4)],
    ),
    "m2": dict(
        tall=1.76,
        hair=dict(top=0.012, side=0.005, front=0.002),
        shape=dict(sex="male", old=0.15, muscle=0.5, weight=0.4, race=(0.8, 0, 0.2)),
        wear=[dict(name="male_casualsuit03", sleeve=1.25), dict(name="shoes01", kind=4)],
    ),
    "m3": dict(
        tall=1.74,
        hair=dict(top=0.012, side=0.006, front=0.003, high=0.012),
        shape=dict(sex="male", old=0.45, muscle=0.5, weight=0.8, race=(0.1, 0.1, 0.8)),
        wear=[dict(name="male_casualsuit06", cut=0.54), dict(name="shoes02", kind=4)],
    ),
    "m4": dict(
        tall=1.84,
        hair=dict(top=0.022, side=0.007, front=0.010),
        shape=dict(sex="male", old=0.1, muscle=0.72, weight=0.52, race=(0.3, 0.4, 0.3)),
        wear=[dict(name="male_casualsuit01", sleeve=0.6), dict(name="shoes05", kind=4)],
    ),
    # at work
    "h1": dict(
        tall=1.78,
        hair=dict(top=0.013, side=0.005, front=0.003),
        glasses=False,
        shape=dict(sex="male", old=0.3, muscle=0.62, weight=0.58, race=(0.4, 0.1, 0.5)),
        wear=[dict(name="male_casualsuit04", only=2), dict(name="male_casualsuit01", only=3), dict(name="shoes03", kind=4)],
    ),
    "h2": dict(
        tall=1.67,
        hair="ponytail01",
        glasses=False,
        shape=dict(sex="female", old=0.22, muscle=0.58, weight=0.52, race=(0.5, 0.1, 0.4)),
        wear=[dict(name="female_casualsuit01", ease=34), dict(name="shoes03", kind=4)],
    ),
    "p1": dict(
        tall=1.81,
        hair=dict(top=0.006, side=0.005),
        cap=True,
        shape=dict(sex="male", old=0.35, muscle=0.6, weight=0.56, race=(0.4, 0.1, 0.5)),
        wear=[dict(name="male_casualsuit01", sleeve=0.75), dict(name="shoes03", kind=4)],
    ),
    # The four of the story, each with a face of their own: `like` is the portrait the head is shaped after (likeness.py).
    "kesia": dict(
        tall=1.69,
        hair=dict(top=0.009, side=0.007, front=0.001, bun=0.034, wave=0.015, full=0.022),
        glasses=False,
        like="kesia",
        hoops=0.026,
        shape=dict(sex="female", old=0.1, muscle=0.6, weight=0.46, race=(0.4, 0.15, 0.45)),
        wear=[dict(name="male_casualsuit05", inner=3), dict(name="shoes03", kind=4)],
    ),
    "linwood": dict(
        tall=1.80,
        hair=dict(top=0.007, side=0.0045, high=0.014, wave=0.015, full=0.03),
        glasses=False,
        like="linwood",
        shape=dict(sex="male", old=0.48, muscle=0.55, weight=0.6, race=(0.9, 0, 0.1)),
        wear=[dict(name="male_casualsuit01", sleeve=1.3), dict(name="shoes03", kind=4)],
    ),
    "philomene": dict(
        tall=1.66,
        hair=dict(top=0.038, side=0.027, front=-0.010, wave=0.07, full=0.07, over_ears=0.006),
        glasses="wire",
        like="philomene",
        hoops=0.009,
        shape=dict(sex="female", old=0.5, muscle=0.5, weight=0.68, race=(0.9, 0, 0.1)),
        wear=[dict(name="male_casualsuit05", inner=5), dict(name="shoes03", kind=4)],
    ),
    "renan": dict(
        tall=1.82,
        hair=dict(top=0.018, side=0.012, front=0.008, wave=0.13, full=0.04),
        glasses=False,
        like="renan",
        shape=dict(sex="male", old=0.12, muscle=0.62, weight=0.48, race=(0.1, 0.05, 0.85)),
        wear=[dict(name="male_casualsuit03", sleeve=1.25), dict(name="shoes01", kind=4)],
    ),
}
# Nobody looks grim: the corners of the mouth a little up and the brows not drawn down. Guests are out to enjoy themselves.
def mood(name):
    smile = 0.42 if name in ("h1", "h2", "p1") else 0.85
    units = {"mouth-corner-puller": smile, "eyebrows-left-up": 0.35, "eyebrows-right-up": 0.35, "eye-left-slit": 0.25 * smile, "eye-right-slit": 0.25 * smile}
    return [("expression/units/caucasian/" + k, v) for k, v in units.items()]


# Women's hair is made out of the assets' loose cards, as thick as this; men's is cut short on the skull: `top`, `side` and `front` say how thick it is, `high` how far it
# has gone back over the forehead (form.py).
HAIR = {"afro01": dict(thick=0.007), "long01": dict(thick=0.006)}
