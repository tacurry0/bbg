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
takes=[["J1","Japanese","Ono_Anna","一番、ショート、ジャン・クンユー。背番号、九十。","日本の野球場のベテラン女性ウグイス嬢。高く澄んで、ほほえみが伝わる地声。一番からショートへ音を上げて滑らかにつなぎ、ジャンでふわっと高く入り、クンユーの長い母音をゆっくり弧を描くように下ろす。背番号は短く穏やかに。"],["J2","Japanese","Ono_Anna","いちばん、ショート。ジャン、クンユー。せばんごう、きゅうじゅう。","球場の場内放送を担当する日本人女性です。低めの落ち着いた声にほんのり笑みをのせてください。打順はさらっと、守備位置の最後は軽く上向きに。姓名だけゆったりと音程を広げ、最後はやわらかく着地させます。"],["J3","Japanese","Ono_Anna","一番、ショート、ジャン・クンユー。背番号、きゅうじゅう。","Classic Japanese baseball stadium PA, native Japanese female announcer. Sing the words lightly in the traditional uguisu-jo cadence. Glide upward through the position, let the name bloom on a long clear high note and taper down with a smile. Return to a lower conversational register for the number. No cheering."],["J4","Japanese","Sohee","いちばん、ショート、ジャン・クンユー。背番号、九十。","自然な標準語の女性場内アナウンス。客席の遠くまで届く、明るく芯のある声。ショートから名前へ一息でつなぐ。名前の最初を高く、最後のユーに余韻を残す。背番号だけさりげなく落ち着かせる。"],["J5","Japanese","Ono_Anna","二番、ショート、源田、壮亮。背番号、六。","日本のプロ野球の女性場内アナウンス。透明感のある伸びやかな発声で、名前はげんだ、そうすけ。二番は軽く、ショートで上げ、げんだで張り、そうすけでやさしく下げる。一呼吸して背番号を端正に添える。"],["J6","Japanese","Ono_Anna","にばん、ショート、げんだそうすけ。せばんごう、ろく。","日本の球場で聞く、親しみのある明るい女性のウグイス嬢。テンポよく柔らかな抑揚で。ショートの長音を軽く伸ばし、げんだそうすけは一息で美しく響かせる。最後のろくは短くキレ良く。"],["K1","Korean","Sohee","일 번 타자, 유격수, 등번호 구십 번, 장쿤위.","한국 프로야구 장내 방송. 맑은 여성 목소리로 박자를 가볍게 타면서 번호와 수비 위치를 매끄럽게 연결하고 이름을 밝고 또렷하게 마무리합니다. 응원이나 함성 없이."],["K2","Korean","Sohee","일 번 타자, 유격수 장쿤위. 등번호 구십 번.","차분하고 깊은 중저음의 베테랑 여성 아나운서. 포지션과 이름을 한 호흡에 이어서 자연스럽게 읽고, 이름의 끝을 부드럽게 내린 다음 번호는 간결하게 전달합니다."],["K3","Korean","Aiden","일 번 타자, 유격수, 등번호 구십 번, 장쿤위.","정중한 프로야구 장내 안내 방송. 울림이 좋은 낮은 남성 목소리, 안정된 호흡. 이름 앞에 한 박자 쉬고 이름에만 힘을 실어 주세요. 외치지 마세요."],["T1","Chinese","Dylan","第一棒，游擊手，背號九十號，江坤宇。","台灣職棒正式場內播報。男聲溫暖渾厚，棒次和守位自然連讀，背號略快，姓名清楚舒展，尾音穩穩收住。不要吶喊。"],["T2","Chinese","Vivian","第一棒，游擊手，江坤宇。背號九十號。","台灣華語，正式球場女播音員，明亮親切，帶一點微笑。江坤宇三字自然連貫，稍停再俐落報背號。"],["T3","Chinese","Serena","第一棒，游擊手，背號九十號，江坤宇。","台灣棒球場的資深女性播音員。音色圓潤，從容大方，節奏稍慢，背號之後留半拍，再用清晰有力的聲音介紹姓名。不帶動觀眾。"],["E1","English","Ryan","Leading off, playing shortstop, number ninety, Kun-Yu Chiang.","Traditional American baseball public address announcer. A warm, deep, unhurried baritone. Connect the first clauses, then let the surname resonate before a gentle downward finish. No shouting."],["E2","English","Aiden","Batting first, the shortstop, Kun-Yu Chiang. Number ninety.","Polished American ballpark PA. Clear lighter male voice. Smooth brisk rhythm, place a bright natural accent on the name and lower the pitch to finish the number."],["E3","English","Vivian","Leading off, the shortstop, number ninety, Kun-Yu Chiang.","Formal stadium public address in clear American English. Warm female voice. Flow from the lineup slot to the position, pause briefly after ninety, project the full name with a smile. Restrained, no cheering."]]
for key,lang,voice,text,direction in takes[int(sys.argv[1])::3]:
 torch.manual_seed(41170+takes.index([key,lang,voice,text,direction]))
 print(key,flush=True)
 with torch.inference_mode():
  samples,sr=model.generate_custom_voice(text=text,language=lang,speaker=voice,instruct=direction,max_new_tokens=160)
 sf.write("take.wav",samples[0],sr)
 subprocess.run(["lame","--silent","-b","160","take.wav",str(out/(key+".mp3"))],check=True)
 print(len(samples[0])/sr)
