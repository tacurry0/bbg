// Recent notices are immediately available. Earlier entries load on demand.
// Every release remains in release-history-v383.json, including its translations.
(()=>{
 'use strict';
 const rows=[{"version":386,"title":"東京ドームを刷新し、3球場の3Dモデルを追加","detail":"東京ドームを再制作版に変更し、富山・広島・ナゴヤに専用モデルを追加しました。","items":["モモンガのロゴを背景透過版に変更しました。"],"zh-TW":{"title":"更新東京巨蛋並新增三座3D球場","detail":"更新東京巨蛋模型，新增富山、廣島與名古屋球場模型。","items":["Momonga 隊徽改用透明背景。"]},"ko":{"title":"도쿄돔 교체 및 3D 구장 3곳 추가","detail":"도쿄돔 모델을 교체하고 도야마, 히로시마, 나고야 구장 모델을 추가했습니다.","items":["모몽가 로고 배경을 투명하게 변경했습니다."]}},
 {"version":385,"title":"5球場の3Dモデルとモモンガの新ロゴ","detail":"天母・臺南亞太・新莊・澄清湖・光州に専用3Dモデルを追加しました。","items":["モモンガのチームロゴを更新しました。"],"zh-TW":{"title":"五座球場3D模型與新隊徽","detail":"新增天母、臺南亞太、新莊、澄清湖與光州的3D球場。","items":["更新 Momonga 隊徽。"]},"ko":{"title":"구장 5곳의 3D 모델과 새 로고","detail":"톈무, 타이난, 신좡, 청칭후, 광주에 3D 구장을 추가했습니다.","items":["모몽가 팀 로고를 변경했습니다."]}},
 {"version":384,"title":"6球場の3D化と送球中のカメラを安定化","detail":"中継や挟殺で送球先が変わるたびに画面が急旋回しないよう、カメラの向きを保ちながらボールを追うようにしました。","items":["台中・横浜・ZOZOマリン・ベルーナ・新潟・大邱に専用3Dモデルを追加しました。","送球が近づいたら、受け手も画面に収めるよう調整しました。"],"zh-TW":{"title":"新增六座球場模型並穩定傳球時的鏡頭","detail":"接力傳球或夾殺時，鏡頭會保持方向跟隨球，減少切換傳球目標時的突然旋轉。","items":["臺中、橫濱、千葉、所澤、新潟及大邱新增專屬3D球場。","球接近目標時，調整畫面讓接球員也入鏡。"]},"ko":{"title":"구장 6곳 추가 및 송구 시 카메라 안정화","detail":"중계 플레이나 협살 때 송구 대상이 바뀌어도 화면이 급회전하지 않도록 카메라 방향을 유지하며 공을 따라갑니다.","items":["타이중, 요코하마, 지바, 도코로자와, 니가타, 대구에 3D 구장을 추가했습니다.","공이 가까워지면 받는 선수도 화면에 들어오도록 조정했습니다."]}},
 {"version":383,"title":"通常対戦の操作・映像・画面・音をまとめて改修","detail":"打撃入力の時刻補正、選手の接地と動作、球場の質感、見やすい対戦設定とHUDを更新しました。結果画面から投球開始を含むハイライトを見返せます。","items":["画質4段階・演出3段階・揺れ軽減を設定できます。","球種の軌道とバットの接触表現、捕球・足音・観客音を調整しました。","ホームの初回読込みを軽量化。キャラボイスと楽曲の同時再生は維持しています。","オンライン対戦は両者をv383へ更新してください。"],"zh-TW":{"title":"整合更新一般對戰的操作、畫面與音效","detail":"更新打擊輸入時間校正、球員落地動作、球場材質與對戰設定介面。可從賽果畫面重看包含投球過程的精彩片段。","items":["可選擇四種畫質、三種演出節奏及減少晃動。","調整球路、球棒接觸表現、接球聲、腳步聲與觀眾音效。","減少首頁初次載入量，保留角色語音與音樂同時播放。","線上對戰雙方請更新至 v383。"]},"ko":{"title":"일반 대전의 조작·영상·화면·사운드 통합 개선","detail":"타격 입력 시각 보정, 선수의 접지와 동작, 구장 질감, 대전 설정과 HUD를 개선했습니다. 결과 화면에서 투구 시작부터 담은 하이라이트를 다시 볼 수 있습니다.","items":["화질 4단계, 연출 3단계, 화면 흔들림 줄이기를 설정할 수 있습니다.","구종의 궤적과 배트 접촉 표현, 포구·발걸음·관중 소리를 조정했습니다.","홈의 초기 로딩을 줄이고 캐릭터 음성과 음악의 동시 재생을 유지했습니다.","온라인 대전은 양쪽 모두 v383으로 업데이트해 주세요."]}},{"version":382,"title":"みーちゃんの凡退ボイスと試合音声を調整","detail":"「つよすぎでち」はみーちゃん自身の凡退時に、安打ボイスは安打確定時に流れます。キャラボイス、応援歌、結果曲を同時再生できるようにしました。","items":["モモンガを含むキャラボイスは、先に流れた音声の終了を待たずに再生します。"],"zh-TW":{"title":"調整咪醬出局語音與比賽音效","detail":"咪醬自己出局或安打確定時會播放對應語音。角色語音、應援曲與結果音樂可以同時播放。","items":["包含飛鼠在內的角色語音可以直接播放，無須等待上一段音效結束。"]},"ko":{"title":"미이짱의 범타 음성과 경기 오디오 조정","detail":"미이짱 본인이 아웃되거나 안타가 확정될 때 해당 음성이 재생됩니다. 캐릭터 음성, 응원곡, 결과 음악을 동시에 재생할 수 있습니다.","items":["모몬가를 비롯한 캐릭터 음성은 이전 소리가 끝날 때까지 기다리지 않고 재생됩니다."]}},{"version":381,"title":"みーちゃんのボイスと顔フォルムを追加","detail":"安打、被安打、ピンチ、凡退、イニング終了に合わせて、みーちゃんのボイスが流れます。","items":["5種類の顔を選手ごとに抽選し、試合中は固定します。チームエディタで各フォルムを確認できます。"],"zh-TW":{"title":"新增咪醬的語音與五種表情","detail":"安打、被安打、得點圈危機、讓打者出局與半局結束時，會播放咪醬的語音。","items":["每位球員隨機選用五種表情之一，同一場比賽中維持固定。可在球隊編輯器預覽各種表情。"]},"ko":{"title":"미이짱 음성과 얼굴 5종 추가","detail":"안타, 피안타, 득점권 위기, 타자 아웃, 이닝 종료 상황에 맞춰 미이짱 음성이 재생됩니다.","items":["선수마다 얼굴 5종 중 하나가 무작위로 정해지며, 경기 중에는 유지됩니다. 팀 편집기에서 각 얼굴을 미리 볼 수 있습니다."]}}];
 function register(list){
  const messages=globalThis.NightballMessages||={};
  for(const r of list){
   messages['v'+r.version+' '+r.title]=['zh-TW','ko'].map(lang=>'v'+r.version+' '+r[lang].title);
   messages[r.detail]=['zh-TW','ko'].map(lang=>r[lang].detail);
   r.items.forEach((t,i)=>{messages[t]=['zh-TW','ko'].map(lang=>r[lang].items[i]);});
  }
 }
 register(rows);globalThis.NightballReleases=rows;
 let pending=null;
 globalThis.NightReleaseHistory={count:179,register,load(){
  if(!pending)pending=fetch('./release-history-v383.json').then(response=>{if(!response.ok)throw Error('history');return response.json();}).then(list=>{
   if(!Array.isArray(list)||list.length!==179||list.some(r=>!Number.isFinite(r.version)||!r.title||!r.detail||!Array.isArray(r.items)||!r['zh-TW']||!r.ko))throw Error('history');
   register(list);return list;
  }).catch(error=>{pending=null;throw error;});
  return pending;
 }};
})();
