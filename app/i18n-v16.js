// DigiMaa v1.2.16 strings: onboarding clarity, Voice + Touch labels, City & state / ZIP, default person name,
// and strict completion-phrase matching across all 16 languages. © Net Zero Strategic, LLC
const V16K=['lookQ','childQ','touch','voice','cityQ','cityPh','cityHelp','personDef'];
const V16T={
en:[
  'Choose a routine name, icon and color',
  "Person's name (optional)",
  'Touch only (tap Done, no mic)',
  'Voice + Touch (say "I am done" or tap Done)',
  'City and state, or ZIP code (for weather)',
  'e.g. Colmar, PA or 18915',
  'Enter city and state or a ZIP code once (e.g. Colmar, PA or 18915). Only that goes to Open-Meteo for the temperature. No GPS, no location permission.',
  'Person {n}'
],
es:[
  'Elige el nombre, icono y color de la rutina',
  'Nombre de la persona (opcional)',
  'Solo táctil (pulsa Listo, sin micrófono)',
  'Voz + Táctil (di "ya terminé" o pulsa Listo)',
  'Ciudad y estado, o código postal (para el tiempo)',
  'ej. Colmar, PA o 18915',
  'Escribe tu ciudad y estado o código postal una vez. Solo eso se envía a Open-Meteo para el tiempo. Sin GPS ni permiso de ubicación.',
  'Persona {n}'
],
fr:[
  'Choisis un nom, une icône et une couleur',
  'Nom de la personne (facultatif)',
  'Tactile uniquement (appuie sur Fini, sans micro)',
  'Voix + Tactile (dis « j\'ai fini » ou appuie sur Fini)',
  'Ville et région, ou code postal (pour la météo)',
  'ex. Colmar, PA ou 18915',
  'Saisis ta ville et région ou ton code postal une fois. Seule cette info va à Open-Meteo. Aucun GPS, aucune autorisation de position.',
  'Personne {n}'
],
de:[
  'Wähle Name, Symbol und Farbe für die Routine',
  'Name der Person (optional)',
  'Nur Tippen (Fertig drücken, kein Mikrofon)',
  'Sprache + Tippen (sag „ich bin fertig“ oder drück Fertig)',
  'Stadt und Bundesland oder PLZ (fürs Wetter)',
  'z. B. Colmar, PA oder 18915',
  'Gib Stadt und Region oder Postleitzahl einmal ein. Nur das geht an Open-Meteo fürs Wetter. Kein GPS, keine Standortfreigabe.',
  'Person {n}'
],
pt:[
  'Escolha o nome, ícone e cor da rotina',
  'Nome da pessoa (opcional)',
  'Só toque (aperte Pronto, sem microfone)',
  'Voz + Toque (diga "terminei" ou aperte Pronto)',
  'Cidade e estado, ou CEP (para o clima)',
  'ex. Colmar, PA ou 18915',
  'Digite cidade e estado ou CEP uma vez. Só isso vai para o Open-Meteo para a temperatura. Sem GPS nem permissão de localização.',
  'Pessoa {n}'
],
it:[
  'Scegli nome, icona e colore della routine',
  'Nome della persona (facoltativo)',
  'Solo tocco (premi Fatto, senza microfono)',
  'Voce + Tocco (di\' "ho finito" o premi Fatto)',
  'Città e stato o CAP (per il meteo)',
  'es. Colmar, PA o 18915',
  'Inserisci città e regione o CAP una volta. Solo questo va a Open-Meteo per il meteo. Niente GPS, nessun permesso di posizione.',
  'Persona {n}'
],
hi:[
  'दिनचर्या का नाम, आइकन और रंग चुनें',
  'व्यक्ति का नाम (वैकल्पिक)',
  'केवल टच (हो गया दबाओ, माइक नहीं)',
  'आवाज़ + टच ("हो गया" बोलो या हो गया दबाओ)',
  'शहर और राज्य, या पिन/ज़िप कोड (मौसम के लिए)',
  'जैसे Colmar, PA या 18915',
  'अपना शहर व राज्य या ज़िप कोड एक बार लिखें। मौसम के लिए केवल यही Open-Meteo को जाता है। कोई GPS या लोकेशन अनुमति नहीं।',
  'व्यक्ति {n}'
],
ta:[
  'வழக்கத்தின் பெயர், சின்னம் மற்றும் நிறத்தைத் தேர்ந்தெடு',
  'நபரின் பெயர் (விருப்பம்)',
  'தொடுதல் மட்டும் (முடிந்தது அழுத்து, மைக் இல்லை)',
  'குரல் + தொடுதல் ("முடிந்தது" சொல் அல்லது அழுத்து)',
  'நகரம் & மாநிலம், அல்லது அஞ்சல் குறியீடு (வானிலைக்கு)',
  'எ.கா. Colmar, PA அல்லது 18915',
  'நகரம் & மாநிலம் அல்லது அஞ்சல் குறியீட்டை ஒருமுறை உள்ளிடவும். வானிலைக்கு அது மட்டுமே Open-Meteo-க்கு செல்லும். GPS இல்லை.',
  'நபர் {n}'
],
te:[
  'దినచర్య పేరు, చిహ్నం, రంగు ఎంచుకోండి',
  'వ్యక్తి పేరు (ఐచ్ఛికం)',
  'టచ్ మాత్రమే (అయిపోయింది నొక్కు, మైక్ లేదు)',
  'వాయిస్ + టచ్ ("అయిపోయింది" అను లేదా నొక్కు)',
  'నగరం & రాష్ట్రం, లేదా పిన్/జిప్ కోడ్ (వాతావరణం కోసం)',
  'ఉదా. Colmar, PA లేదా 18915',
  'నగరం & రాష్ట్రం లేదా జిప్ కోడ్ ఒకసారి నమోదు చేయండి. ఉష్ణోగ్రత కోసం అది మాత్రమే Open-Meteoకు వెళ్తుంది. GPS లేదు.',
  'వ్యక్తి {n}'
],
kn:[
  'ದಿನಚರಿಯ ಹೆಸರು, ಐಕಾನ್ ಮತ್ತು ಬಣ್ಣ ಆಯ್ಕೆಮಾಡಿ',
  'ವ್ಯಕ್ತಿಯ ಹೆಸರು (ಐಚ್ಛಿಕ)',
  'ಟಚ್ ಮಾತ್ರ (ಆಯ್ತು ಒತ್ತು, ಮೈಕ್ ಇಲ್ಲ)',
  'ಧ್ವನಿ + ಟಚ್ ("ಆಯ್ತು" ಎನ್ನು ಅಥವಾ ಆಯ್ತು ಒತ್ತು)',
  'ನಗರ & ರಾಜ್ಯ, ಅಥವಾ ಪಿನ್/ಜಿಪ್ ಕೋಡ್ (ಹವಾಮಾನಕ್ಕೆ)',
  'ಉದಾ. Colmar, PA ಅಥವಾ 18915',
  'ನಗರ ಮತ್ತು ರಾಜ್ಯ ಅಥವಾ ಜಿಪ್ ಕೋಡ್ ಒಮ್ಮೆ ನಮೂದಿಸಿ. ಹವಾಮಾನಕ್ಕೆ ಅದು ಮಾತ್ರ Open-Meteoಗೆ ಹೋಗುತ್ತದೆ. GPS ಇಲ್ಲ.',
  'ವ್ಯಕ್ತಿ {n}'
],
ml:[
  'ദിനചര്യയുടെ പേരും ഐക്കണും നിറവും തിരഞ്ഞെടുക്കൂ',
  'ആളുടെ പേര് (ഓപ്ഷണൽ)',
  'ടച്ച് മാത്രം (കഴിഞ്ഞു അമർത്തൂ, മൈക്ക് ഇല്ല)',
  'ശബ്ദം + ടച്ച് ("കഴിഞ്ഞു" പറയൂ അല്ലെങ്കിൽ അമർത്തൂ)',
  'നഗരവും സംസ്ഥാനവും, അല്ലെങ്കിൽ പിൻ/സിപ് കോഡ് (കാലാവസ്ഥയ്ക്ക്)',
  'ഉദാ. Colmar, PA അല്ലെങ്കിൽ 18915',
  'നഗരവും സംസ്ഥാനവും അല്ലെങ്കിൽ സിപ് കോഡ് ഒരിക്കൽ നൽകുക. കാലാവസ്ഥയ്ക്കായി അത് മാത്രമേ Open-Meteo-ലേക്ക് പോകൂ. GPS ഇല്ല.',
  'ആൾ {n}'
],
zh:[
  '选择任务名称、图标和颜色',
  '姓名（可选）',
  '仅触摸（按“完成”，不用麦克风）',
  '语音 + 触摸（说“我做完了”或按“完成”）',
  '城市和州/省，或邮编（用于天气）',
  '例如 Colmar, PA 或 18915',
  '输入一次城市和州/省或邮编。仅此信息会发给 Open-Meteo 获取温度。无 GPS，无定位权限。',
  '人员 {n}'
],
ja:[
  'ルーティンの名前・アイコン・色を選ぶ',
  '使う人の名前（任意）',
  'タッチのみ（「できた」を押す・マイクなし）',
  '音声 + タッチ（「おわった」と言う、または押す）',
  '市区町村と州/県、または郵便番号（天気用）',
  '例: Colmar, PA または 18915',
  '都市名や郵便番号を一度入力してください。天気取得のためにそれだけが Open-Meteo に送られます。GPSは使いません。',
  '人 {n}'
],
ko:[
  '루틴 이름, 아이콘, 색상 고르기',
  '사람 이름 (선택)',
  '터치만 (완료 누르기, 마이크 없음)',
  '음성 + 터치 ("다 했어" 말하기 또는 완료 누르기)',
  '도시 및 주/도, 또는 우편번호 (날씨용)',
  '예: Colmar, PA 또는 18915',
  '도시와 주/도 또는 우편번호를 한 번만 입력하세요. 날씨 확인을 위해 이 정보만 Open-Meteo로 전송됩니다. GPS 없음.',
  '사람 {n}'
],
ar:[
  'اختر اسم الروتين والأيقونة واللون',
  'اسم الشخص (اختياري)',
  'لمس فقط (اضغط تم، بدون ميكروفون)',
  'صوت + لمس (قل «انتهيت» أو اضغط تم)',
  'المدينة والولاية، أو الرمز البريدي (للطقس)',
  'مثال: Colmar, PA أو 18915',
  'أدخل المدينة والولاية أو الرمز البريدي مرة واحدة. يُرسل ذلك فقط إلى Open-Meteo للطقس. بدون GPS أو إذن موقع.',
  'شخص {n}'
],
ru:[
  'Выберите название, значок и цвет распорядка',
  'Имя человека (необязательно)',
  'Только касание (нажми Готово, без микрофона)',
  'Голос + Касание (скажи «я закончил» или нажми Готово)',
  'Город и регион или индекс (для погоды)',
  'напр. Colmar, PA или 18915',
  'Введите город и регион или индекс один раз. Только это передаётся в Open-Meteo для погоды. Без GPS и геолокации.',
  'Человек {n}'
]};
for(const l in V16T)if(I18N[l])V16K.forEach((k,j)=>{I18N[l][k]=V16T[l][j]});

// v1.2.16 strict completion command matching:
// - DW_PHRASE: explicit completion phrases (match exact or within a short confirmation, e.g. up to +2 words).
// - DW_EXACT: single short/ambiguous words (ONLY match if the entire trimmed transcript is literally that word,
//   never inside a longer sentence like "whatever done" or "is it done").
const DW_PHRASE={
en:["i am done","i'm done","im done","all done","i finished","i'm finished","im finished","i am finished"],
es:["ya terminé","ya termine","he terminado","terminé","termine"],
fr:["j'ai fini","j ai fini","c'est fait","c est fait","j'ai terminé","j ai termine"],
de:["ich bin fertig","bin fertig"],
pt:["terminei","já terminei","ja terminei","acabei","já acabei","ja acabei"],
it:["ho finito","finito tutto"],
hi:["हो गया","मैंने कर लिया","ho gaya","maine kar liya"],
ta:["முடிந்தது","முடிஞ்சது","ஆச்சு","முடித்துவிட்டேன்"],
te:["అయిపోయింది","అయింది","పూర్తయింది"],
kn:["ಆಯ್ತು","ಮುಗೀತು","ಮುಗಿಯಿತು"],
ml:["കഴിഞ്ഞു","തീർന്നു","ആയി"],
zh:["我做完了","做完了"],
ja:["おわった","終わった","できた","おわりました","終わりました"],
ko:["다 했어","다했어","끝났어","다 끝났어"],
ar:["انتهيت","خلصت","لقد انتهيت"],
ru:["я закончил","я закончила","я всё","я все","я сделал","я сделала"]};

const DW_EXACT={
en:["done","finished"],
es:["listo","hecho","ya","sí","si"],
fr:["fini","terminé","termine","oui"],
de:["fertig","erledigt","geschafft","ja"],
pt:["pronto","feito","sim"],
it:["finito","fatto","sì","si"],
hi:["खत्म","हाँ","हा"],
ta:["ஆம்"],
te:["అవును"],
kn:["ಹೌದು"],
ml:["അതെ"],
zh:["完成","好了","是"],
ja:["完了","はい"],
ko:["완료","응"],
ar:["تم","نعم"],
ru:["готово","сделал","сделала","да"]};
