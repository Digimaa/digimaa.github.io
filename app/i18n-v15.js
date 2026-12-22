// DigiMaa v1.2.15 strings: tester feedback fixes (completion screen, pause, stop question, person delete, edit cancel,
// clearer step wording, and words that mean "not done" so "I am not done" never counts as done). Order = V15K.
// © Net Zero Strategic, LLC
const V15K=['vStep','tStep','completed','homeB','paused','pausedSay','stopQ','yesStop','noGo','delKid','delKidQ','cancel','backB','discardQ','yesB','noB','shareList'];
const V15T={
en:['{s}, and once you are done, say "I am done".','{s}, and then press {b}.','Completed','Home','Paused','The routine is paused. Tap {r} to continue.','Are you sure you want to stop this routine?','Yes, stop','No, keep going','Delete this person','Delete {n} and all of their routines? This cannot be undone.','Cancel','Back','Leave without saving your changes?','Yes','No','Routines in this link'],
es:['{s}, y cuando termines, di "ya terminé".','{s}, y luego pulsa {b}.','Completado','Inicio','En pausa','La rutina está en pausa. Toca {r} para continuar.','¿Seguro que quieres parar esta rutina?','Sí, parar','No, seguir','Borrar a esta persona','¿Borrar a {n} y todas sus rutinas? No se puede deshacer.','Cancelar','Atrás','¿Salir sin guardar los cambios?','Sí','No','Rutinas en este enlace'],
fr:['{s}, et quand tu as fini, dis « j\'ai fini ».','{s}, puis appuie sur {b}.','Terminé','Accueil','En pause','La routine est en pause. Touche {r} pour continuer.','Es-tu sûr de vouloir arrêter cette routine ?','Oui, arrêter','Non, continuer','Supprimer cette personne','Supprimer {n} et toutes ses routines ? Impossible d\'annuler.','Annuler','Retour','Quitter sans enregistrer les changements ?','Oui','Non','Routines dans ce lien'],
de:['{s}, und wenn du fertig bist, sag „ich bin fertig“.','{s}, und dann drück auf {b}.','Erledigt','Startseite','Pausiert','Die Routine ist pausiert. Tippe auf {r}, um weiterzumachen.','Möchtest du diese Routine wirklich beenden?','Ja, beenden','Nein, weitermachen','Diese Person löschen','{n} und alle Routinen dieser Person löschen? Das kann nicht rückgängig gemacht werden.','Abbrechen','Zurück','Ohne Speichern verlassen?','Ja','Nein','Routinen in diesem Link'],
pt:['{s}, e quando terminar, diga "terminei".','{s}, e depois aperte {b}.','Concluído','Início','Pausado','A rotina está pausada. Toque em {r} para continuar.','Tem certeza de que quer parar esta rotina?','Sim, parar','Não, continuar','Excluir esta pessoa','Excluir {n} e todas as rotinas dessa pessoa? Não dá para desfazer.','Cancelar','Voltar','Sair sem salvar as alterações?','Sim','Não','Rotinas neste link'],
it:['{s}, e quando hai finito, di\' "ho finito".','{s}, e poi premi {b}.','Completato','Home','In pausa','La routine è in pausa. Tocca {r} per continuare.','Sei sicuro di voler fermare questa routine?','Sì, ferma','No, continua','Elimina questa persona','Eliminare {n} e tutte le sue routine? Non si può annullare.','Annulla','Indietro','Uscire senza salvare le modifiche?','Sì','No','Routine in questo link'],
hi:['{s}, और जब हो जाए, तो बोलो "हो गया"।','{s}, और फिर {b} दबाओ।','पूरा हुआ','होम','रुका हुआ है','दिनचर्या रुकी हुई है। आगे बढ़ने के लिए {r} दबाओ।','क्या आप सच में यह दिनचर्या बंद करना चाहते हैं?','हाँ, बंद करो','नहीं, जारी रखो','इस व्यक्ति को हटाएँ','{n} और उनकी सारी दिनचर्याएँ हटाएँ? यह वापस नहीं होगा।','रद्द करें','पीछे','बदलाव सहेजे बिना बाहर जाएँ?','हाँ','नहीं','इस लिंक में दिनचर्याएँ'],
ta:['{s}, முடிந்ததும் "முடிந்தது" என்று சொல்.','{s}, பிறகு {b} அழுத்து.','முடிந்தது','முகப்பு','இடைநிறுத்தப்பட்டது','வழக்கம் இடைநிறுத்தப்பட்டுள்ளது. தொடர {r} அழுத்து.','இந்த வழக்கத்தை நிறுத்த வேண்டுமா?','ஆம், நிறுத்து','இல்லை, தொடர்','இந்த நபரை நீக்கு','{n} மற்றும் அவரது எல்லா வழக்கங்களையும் நீக்கவா? இதைத் திரும்பப் பெற முடியாது.','ரத்துசெய்','பின்செல்','மாற்றங்களைச் சேமிக்காமல் வெளியேறவா?','ஆம்','இல்லை','இந்த இணைப்பில் உள்ள வழக்கங்கள்'],
te:['{s}, అయిపోయాక "అయిపోయింది" అని చెప్పు.','{s}, తర్వాత {b} నొక్కు.','పూర్తయింది','హోమ్','ఆపి ఉంది','దినచర్య ఆపి ఉంది. కొనసాగించడానికి {r} నొక్కు.','ఈ దినచర్యను నిజంగా ఆపేయాలా?','అవును, ఆపేయి','వద్దు, కొనసాగించు','ఈ వ్యక్తిని తొలగించు','{n}ని, వారి దినచర్యలన్నింటినీ తొలగించాలా? దీన్ని వెనక్కి తీసుకోలేరు.','రద్దు చేయి','వెనుకకు','మార్పులు సేవ్ చేయకుండా వెళ్లాలా?','అవును','వద్దు','ఈ లింక్‌లోని దినచర్యలు'],
kn:['{s}, ಮುಗಿದ ಮೇಲೆ "ಆಯ್ತು" ಎಂದು ಹೇಳು.','{s}, ನಂತರ {b} ಒತ್ತು.','ಪೂರ್ಣಗೊಂಡಿದೆ','ಮುಖಪುಟ','ವಿರಾಮದಲ್ಲಿದೆ','ದಿನಚರಿ ವಿರಾಮದಲ್ಲಿದೆ. ಮುಂದುವರಿಯಲು {r} ಒತ್ತು.','ಈ ದಿನಚರಿಯನ್ನು ನಿಜವಾಗಿ ನಿಲ್ಲಿಸಬೇಕೇ?','ಹೌದು, ನಿಲ್ಲಿಸು','ಬೇಡ, ಮುಂದುವರಿಸು','ಈ ವ್ಯಕ್ತಿಯನ್ನು ಅಳಿಸು','{n} ಮತ್ತು ಅವರ ಎಲ್ಲಾ ದಿನಚರಿಗಳನ್ನು ಅಳಿಸಬೇಕೇ? ಇದನ್ನು ಹಿಂಪಡೆಯಲು ಆಗುವುದಿಲ್ಲ.','ರದ್ದುಮಾಡು','ಹಿಂದೆ','ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸದೆ ಹೊರಡಬೇಕೇ?','ಹೌದು','ಬೇಡ','ಈ ಲಿಂಕ್‌ನಲ್ಲಿರುವ ದಿನಚರಿಗಳು'],
ml:['{s}, കഴിഞ്ഞാൽ "കഴിഞ്ഞു" എന്ന് പറയൂ.','{s}, എന്നിട്ട് {b} അമർത്തൂ.','പൂർത്തിയായി','ഹോം','നിർത്തിവച്ചിരിക്കുന്നു','ദിനചര്യ നിർത്തിവച്ചിരിക്കുന്നു. തുടരാൻ {r} അമർത്തൂ.','ഈ ദിനചര്യ ശരിക്കും നിർത്തണോ?','അതെ, നിർത്തൂ','വേണ്ട, തുടരൂ','ഈ ആളെ നീക്കുക','{n}-നെയും അവരുടെ എല്ലാ ദിനചര്യകളും നീക്കണോ? ഇത് തിരിച്ചെടുക്കാനാവില്ല.','റദ്ദാക്കുക','പിന്നോട്ട്','മാറ്റങ്ങൾ സേവ് ചെയ്യാതെ പുറത്തുപോകണോ?','അതെ','വേണ്ട','ഈ ലിങ്കിലെ ദിനചര്യകൾ'],
zh:['{s}，做完以后，说"我做完了"。','{s}，然后按{b}。','已完成','主页','已暂停','任务已暂停。点{r}继续。','确定要停止这个任务吗？','是，停止','不，继续','删除这个人','删除{n}和他的所有任务？此操作无法撤销。','取消','返回','不保存修改就离开吗？','是','否','此链接中的任务'],
ja:['{s}。おわったら「おわった」と言ってね。','{s}。それから「{b}」を押してね。','完了','ホーム','一時停止中','ルーティンは一時停止中です。続けるには「{r}」を押してね。','このルーティンを本当にやめますか？','はい、やめる','いいえ、続ける','この人を削除','{n}さんとそのルーティンをすべて削除しますか？元に戻せません。','キャンセル','戻る','変更を保存せずに戻りますか？','はい','いいえ','このリンクのルーティン'],
ko:['{s}, 다 하면 "다 했어"라고 말해.','{s}, 그리고 {b}를 눌러.','완료됨','홈','일시 정지됨','루틴이 일시 정지되었어. 계속하려면 {r}을 눌러.','이 루틴을 정말 그만할까요?','네, 그만하기','아니요, 계속하기','이 사람 삭제','{n}님과 모든 루틴을 삭제할까요? 되돌릴 수 없어요.','취소','뒤로','변경 사항을 저장하지 않고 나갈까요?','네','아니요','이 링크의 루틴'],
ar:['{s}، وعندما تنتهي قل "انتهيت".','{s}، ثم اضغط {b}.','اكتمل','الرئيسية','متوقف مؤقتًا','الروتين متوقف مؤقتًا. اضغط {r} للمتابعة.','هل أنت متأكد أنك تريد إيقاف هذا الروتين؟','نعم، أوقف','لا، تابع','حذف هذا الشخص','حذف {n} وكل الروتينات الخاصة به؟ لا يمكن التراجع عن ذلك.','إلغاء','رجوع','الخروج دون حفظ التغييرات؟','نعم','لا','الروتينات في هذا الرابط'],
ru:['{s}, а когда закончишь, скажи «я закончил».','{s}, а потом нажми «{b}».','Выполнено','Главная','Пауза','Распорядок на паузе. Нажми «{r}», чтобы продолжить.','Ты точно хочешь остановить этот распорядок?','Да, остановить','Нет, продолжить','Удалить этого человека','Удалить {n} и все его распорядки? Это нельзя отменить.','Отмена','Назад','Выйти без сохранения изменений?','Да','Нет','Распорядки в этой ссылке']};
for(const l in V15T)if(I18N[l])V15K.forEach((k,j)=>{I18N[l][k]=V15T[l][j]});
// Words that mean "not / not yet". If any of these is heard, the step is NOT marked done (whatever else was said).
// NEG_ALL is checked in every language (English + Hinglish are often mixed in).
const NEG_ALL=["not","no","nope","nah","never","haven't","havent","hasn't","hasnt","didn't","didnt","don't","dont","isn't","isnt","aren't","arent","ain't","aint","wasn't","wasnt","not yet","almost","nearly","wait","knot","naught","nahi","nahin","nahee","nai","illa","illai","ledu"];
const NEG={
en:[],
es:["no","nunca","todavía","aún","casi","tampoco","espera"],
fr:["pas","ne","n'","jamais","presque","non","pas encore","attends"],
de:["nicht","kein","keine","nein","noch nicht","fast","nie","warte"],
pt:["não","nao","nunca","ainda","quase","espera"],
it:["non","no","mai","ancora","quasi","aspetta"],
hi:["नहीं","नही","ना","न","मत","अभी नहीं","बाकी","रुको","नहीँ"],
ta:["இல்லை","இல்ல","வில்லை","இன்னும்","வேண்டாம்","ஆகல","முடியல"],
te:["లేదు","కాదు","ఇంకా","వద్దు"],
kn:["ಇಲ್ಲ","ಿಲ್ಲ","ಇನ್ನೂ","ಬೇಡ"],
ml:["ഇല്ല","ില്ല","അല്ല","ഇനിയും","ഇതുവരെ","വേണ്ട"],
zh:["没","不","未","还没","别"],
ja:["ない","まだ","ません","なかった","いいえ","いや"],
ko:["안","못","아직","아니","않"],
ar:["لم","لا","ليس","لست","ما","بعد","مش","مو","لسه","لسا","ليش"],
ru:["не","нет","ещё","еще","пока","почти","подожди"]};
// Languages written without spaces between words (or where "not" is a word ending) are checked inside words.
const NEG_INWORD={ta:1,te:1,kn:1,ml:1,zh:1,ja:1,ko:1};
