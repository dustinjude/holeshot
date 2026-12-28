# Voices on the radio

Every voice is made up: described in words and spoken by an open speech model on the machine that builds the game. Nobody's real voice is used or copied.

1. `say.py jobs.json out` speaks each job (a description of the voice and a few lines) into one sound file. It needs the open Qwen3-TTS VoiceDesign weights (Apache 2.0) and takes about twenty times as long as the speech lasts.
2. `cut.py <whisper folder> miami/src/story/lines miami/public/voice out/linwood-a.wav close,saw,wait ...` finds each line in the recording, cuts it out, treats it by its `how` in the lines (`radio`: a marine radio;
   `near`: somebody two metres away, over an engine that idles), writes `public/voice/<key>.mp3` and puts its length into the file the line is in. It also prints what a speech recogniser hears in the finished file, as
   a check that it can be understood. A line is heard in the game as soon as its `secs` is more than 0; where a near voice comes from is decided there (`speak` in src/audio/sound.ts).
