# Voices on the radio

Every voice is made up: described in words and spoken by an open speech model on the machine that builds the game. Nobody's real voice is used or copied.

1. `say.py jobs.json out` speaks each job (a description of the voice and a few lines) into one sound file. It needs the open Qwen3-TTS VoiceDesign weights (Apache 2.0) and takes about twenty times as long as the speech lasts.
2. `cut.py out/linwood-a.wav close,saw,wait ...` finds each line in the recording, cuts it out, makes it sound like a marine radio, writes `public/voice/<key>.mp3` and puts its length into `src/story/lines/*.json`,
   which holds the words. It also prints what a speech recogniser hears in the finished file, as a check that it can be understood.
