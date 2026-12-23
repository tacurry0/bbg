from pathlib import Path
import torch
import soundfile as sf
import subprocess
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(4)
torch.manual_seed(421)
out=Path("audition")
out.mkdir(exist_ok=True)
model=Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice",device_map="cpu",dtype=torch.float32,attn_implementation="sdpa")
for key,lang,voice,text,direction in [
 ("Taiwan","Chinese","Dylan","第一棒，游擊手，背號九十號！江、坤、宇！","你是台灣職棒主場的熱血男主持人，帶全場球迷一起歡呼。開頭短促有節奏，背號時升高音調，稍微停頓，最後三個字逐字有力地高聲帶喊，最後的宇拉長，充滿興奮和笑意！"),
 ("Japan","Japanese","Ono_Anna","一番、ショート、ジャン・クンユー。背番号、九十。","プロ野球の本拠地で、スタンドの奥までよく通る明るい女性の場内アナウンス。前半は軽やかにつなげ、選手名を一段高く華やかに伸ばし、背番号はゆったりと丁寧に締める。"),
 ("English","English","Ryan","Leading off, playing shortstop, number ninety... Kun-Yu Chiang!","Live baseball stadium announcer. Project a rich, resonant, smiling baritone. Start with quick connected phrasing, lift your energy on ninety, leave a beat of anticipation, then belt the name triumphantly, sustaining the last vowel!"),
 ("Taiwan-Calm","Chinese","Dylan","第一棒，游擊手，背號九十號！江、坤、宇！","台灣棒球場的客隊介紹，放鬆、沉穩而清晰，語速流暢自然。連貫地帶過棒次和守備位置，溫暖地強調名字，不喊叫。")
]:
 print(key,flush=True)
 with torch.inference_mode():
  samples,sr=model.generate_custom_voice(text=text,language=lang,speaker=voice,instruct=direction,max_new_tokens=160)
 sf.write("take.wav",samples[0],sr)
 subprocess.run(["lame","--silent","-b","160","take.wav",str(out/(key+".mp3"))],check=True)
 print(len(samples[0])/sr)
