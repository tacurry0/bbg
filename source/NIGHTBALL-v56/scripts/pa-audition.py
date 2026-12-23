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
import sys
takes=[["K1","Korean","Sohee","일 번 타자, 유격수. 등번호 구십 번, 장쿤위 선수입니다.","프로야구장 장내 아나운서입니다. 맑고 힘 있게 멀리 전달하세요. 앞부분은 리듬감 있게 이어 읽고 장쿤위에 미소와 환영을 담아 또렷하게 강조하세요."],["K2","Korean","Ryan","자, 다 같이 외쳐 주세요! 등번호 구십 번! 장! 쿤! 위!","A charismatic Korean baseball cheer captain projecting over a packed stadium. Speak fluent Korean with a wide smile. Race into the invitation, take one beat, then punch out the three syllables in a powerful, evenly spaced rising chant. Sustain the last syllable."],["K3","Korean","Sohee","끝내기 기회입니다! 여러분의 함성으로 맞아 주세요! 장쿤위!","한국 야구장 홈팀의 응원 리더처럼. 역전의 기대감으로 숨이 벅차고 신나는 목소리. 첫 문장은 짧게, 중간은 빠르게, 마지막 이름은 환하게 웃으면서 힘껏 길게 외쳐 주세요!"],["K4","Korean","Aiden","일 번 타자, 유격수, 등번호 구십 번… 장쿤위!","Speak Korean as a veteran stadium announcer with a deep resonant bass. Tight, crisp rhythm at first, suspenseful pause before the name, then a full powerful low chest voice on the name."],["T1","Chinese","Dylan","各位兄弟！一棒，游擊手，背號九十號！江——坤——宇！","台灣職棒洲際主場的熱血男司儀。開頭像在跟滿場球迷打招呼，再一口氣報完棒次和背號。吸一口氣，三個字一拍一字，帶全場齊喊，宇字明亮拉長。"],["T2","Chinese","Vivian","掌聲歡迎，第一棒，游擊手，九十號，江坤宇！","台灣華語，笑容燦爛的女主持人，充滿活力，像現場迎接老朋友那樣親切。前段輕快連讀，名字揚起來，收尾乾淨。"],["T3","Chinese","Dylan","滿壘！現場的球迷朋友，讓我聽到你們的聲音！江！坤！宇！","台灣職棒滿壘關鍵時刻。低沉緊湊地說滿壘，聲量一路往上推，像在對最後一排的球迷大喊。留一拍再用力喊出名字，三個字節奏分明！"],["E1","English","Ryan","Leading off for the Brothers, at shortstop, number ninety… Kun-Yu Chiang!","Classic big-league stadium PA. Rich gravelly low baritone, relaxed and assured, connected delivery. Hold a beat after ninety, then open up into a long sonorous surname that carries across the park."],["E2","English","Aiden","On your feet, Brothers fans! Here comes number ninety, Kun-Yu Chiang!","Young American stadium hype host with bright, confident swagger. Explode on FEET, grin through the pickup, leave a short space and call the name like the crowd is shouting it with you!"],["E3","English","Ryan","Bases loaded. Two down. And now… number ninety, Kun-Yu Chiang!","Live night game, a chance to win it. Begin quietly, low and tense with two clipped phrases. Build suspense on 'and now', then burst into a joyous, ringing name call."],["J1","Japanese","Ono_Anna","一番、ショート、ジャン・クンユー選手。背番号、九十。","日本のプロ野球の場内放送。澄んだ声を遠くに届ける。いちばん、ショートを軽く弾ませて一息でつなぐ。ジャンから一段高く、クンユーのユーを柔らかく伸ばす。背番号は低めに落ち着いて締める。"],["J2","Japanese","Sohee","さあ、チャンスで迎えるのは、この選手！　背番号九十、ジャン・クンユー！","日本語で、ホーム球場の女性スタジアムディージェー。期待に満ちた笑顔で観客に語りかける。前半は軽快に、背番号の後で一拍置き、最後の選手名を伸びやかにコールする！"]]
for key,lang,voice,text,direction in takes[int(sys.argv[1])::3]:
 torch.manual_seed(20260+takes.index([key,lang,voice,text,direction]))
 print(key,flush=True)
 with torch.inference_mode():
  samples,sr=model.generate_custom_voice(text=text,language=lang,speaker=voice,instruct=direction,max_new_tokens=160)
 sf.write("take.wav",samples[0],sr)
 subprocess.run(["lame","--silent","-b","160","take.wav",str(out/(key+".mp3"))],check=True)
 print(len(samples[0])/sr)
