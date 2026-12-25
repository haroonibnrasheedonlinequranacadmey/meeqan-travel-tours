/* Meeqan Urdu Voice Assistant — premium voice-first conversational UI. Conversation only; no CRM data access. */
(() => {
  if (window.__meeqanVoiceAssistantLoaded) return;
  window.__meeqanVoiceAssistantLoaded = true;

  const style = document.createElement("style");
  style.textContent = `
  #mq-voice-launch{position:fixed;right:24px;bottom:24px;z-index:9998;border:1px solid #ffffff55;border-radius:999px;background:linear-gradient(135deg,#123b60,#087f91);color:#fff;padding:14px 20px;font-weight:800;letter-spacing:.1px;box-shadow:0 12px 34px #071d3455;cursor:pointer}
  #mq-voice-panel{position:fixed;right:22px;bottom:88px;z-index:9999;width:min(430px,calc(100vw - 28px));height:min(690px,calc(100dvh - 112px));background:#f7fbff;border:1px solid #d7e6f0;border-radius:26px;box-shadow:0 26px 85px #071d3466;display:none;flex-direction:column;overflow:hidden;color:#16334b;font-family:inherit}
  #mq-voice-panel.open{display:flex}
  #mq-voice-head{background:radial-gradient(circle at 80% 0%,#147f91 0,transparent 40%),linear-gradient(135deg,#0a233c,#104c68);color:#fff;padding:17px 19px;display:flex;justify-content:space-between;align-items:center;gap:12px}
  #mq-voice-head .mq-brand{display:flex;align-items:center;gap:11px}
  #mq-voice-head .mq-brandmark{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;background:#ffffff1c;border:1px solid #ffffff35;font-size:21px}
  #mq-voice-head strong{display:block;font-size:16px;letter-spacing:.1px}
  #mq-voice-head small{display:block;color:#c6dce9;font-size:11px;margin-top:2px}
  #mq-voice-close{width:34px;height:34px;border:1px solid #ffffff38;border-radius:11px;background:#ffffff12;color:white;font-size:22px;cursor:pointer}
  #mq-voice-stage{background:linear-gradient(180deg,#eaf5fa,#f7fbff);padding:18px 14px 12px;text-align:center;border-bottom:1px solid #e1edf4}
  #mq-voice-orb{width:100px;height:100px;margin:0 auto 9px;border-radius:50%;display:grid;place-items:center;position:relative;background:radial-gradient(circle at 32% 25%,#62d5d5,#1389a1 54%,#123b69 100%);box-shadow:inset 0 2px 10px #ffffff75,0 9px 24px #137b9950;color:#fff;font-size:36px}
  #mq-voice-orb:before,#mq-voice-orb:after{content:"";position:absolute;inset:-7px;border:1px solid #3ca8b966;border-radius:50%;opacity:.45}
  #mq-voice-orb:after{inset:-14px;border-color:#3ca8b944}
  #mq-voice-panel.mq-listening #mq-voice-orb{animation:mqOrbPulse 1.2s ease-in-out infinite}
  #mq-voice-panel.mq-speaking #mq-voice-orb{animation:mqOrbSpeak .75s ease-in-out infinite alternate}
  #mq-voice-panel.mq-thinking #mq-voice-orb{animation:mqOrbThink 1.8s linear infinite}
  @keyframes mqOrbPulse{50%{transform:scale(1.07);box-shadow:0 0 0 12px #20a5b51c,0 0 0 24px #20a5b510,0 10px 30px #137b9955}}
  @keyframes mqOrbSpeak{to{transform:scale(1.055);filter:brightness(1.18)}}
  @keyframes mqOrbThink{to{filter:hue-rotate(45deg)}}
  #mq-voice-state{font-size:13px;font-weight:800;color:#174b69}
  #mq-voice-hint{font-size:11px;color:#6e8798;margin-top:3px}
  #mq-voice-messages{padding:14px;overflow:auto;flex:1;background:linear-gradient(180deg,#f7fbff,#f2f7fb);display:flex;flex-direction:column;gap:10px;min-height:90px}
  .mq-bubble{max-width:88%;padding:11px 13px;border-radius:16px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65;font-size:13px;box-shadow:0 2px 7px #183d5510}
  .mq-user{align-self:flex-end;background:linear-gradient(135deg,#d9f1f4,#e4f0ff);color:#123b58;border-bottom-right-radius:5px}
  .mq-ai{align-self:flex-start;background:#fff;border:1px solid #e2edf3;color:#18384f;border-bottom-left-radius:5px}
  #mq-voice-tools{display:flex;justify-content:center;gap:9px;padding:10px 12px;background:#fff;border-top:1px solid #e4edf3}
  .mq-tool{border:1px solid #dce8ef;border-radius:999px;background:#f5f9fc;color:#35546a;padding:7px 11px;font-size:11px;font-weight:750;cursor:pointer}
  .mq-tool.active{background:#e1f5f3;border-color:#8bcfc8;color:#08736f}
  #mq-voice-form{padding:11px 12px 9px;background:#fff;display:flex;gap:7px;align-items:center}
  #mq-voice-input{min-width:0;flex:1;border:1px solid #d6e3ec;border-radius:13px;padding:12px 13px;outline:none;color:#17364e;background:#fbfdff;font-size:13px}
  #mq-voice-input:focus{border-color:#54aebe;box-shadow:0 0 0 3px #dff3f5}
  .mq-vbtn{border:0;border-radius:13px;padding:11px 13px;background:linear-gradient(135deg,#126e91,#0b8790);color:#fff;font-weight:800;cursor:pointer;white-space:nowrap}
  .mq-vbtn.secondary{width:44px;height:44px;padding:0;background:#e8f2f7;color:#174660;font-size:19px;border:1px solid #d9e7ef}
  .mq-vbtn.mic-live{background:#ffeded;color:#b42318;border-color:#f4c3c3}
  #mq-voice-foot{font-size:10px;color:#8496a4;text-align:center;padding:0 10px 10px;background:#fff}
  @media(max-width:480px){#mq-voice-launch{right:14px;bottom:14px}#mq-voice-panel{right:8px;bottom:72px;width:calc(100vw - 16px);height:min(720px,calc(100dvh - 84px));border-radius:22px}#mq-voice-stage{padding:14px 12px 10px}#mq-voice-orb{width:82px;height:82px;font-size:30px}}
  @media(prefers-reduced-motion:reduce){#mq-voice-orb{animation:none!important}}
  `;
  document.head.appendChild(style);

  const launch=document.createElement("button");
  launch.id="mq-voice-launch";launch.type="button";launch.textContent="🎙  اردو AI سے بات کریں";
  const panel=document.createElement("section");
  panel.id="mq-voice-panel";panel.setAttribute("aria-label","میقان اردو وائس معاون");
  panel.innerHTML=`
    <header id="mq-voice-head">
      <div class="mq-brand"><div class="mq-brandmark">✦</div><div><strong>میقان AI معاون</strong><small>آپ کا اردو گفتگو ساتھی</small></div></div>
      <button id="mq-voice-close" type="button" aria-label="بند کریں">×</button>
    </header>
    <div id="mq-voice-stage"><div id="mq-voice-orb">✦</div><div id="mq-voice-state">السلام علیکم! میں سن رہا ہوں</div><div id="mq-voice-hint">مائیک دبائیں اور اردو میں بات شروع کریں</div></div>
    <div id="mq-voice-messages"><div class="mq-bubble mq-ai">السلام علیکم! 😊 آپ مجھ سے اردو میں بات کر سکتے ہیں۔ مائیک دبائیں، میں آپ کی بات سن کر آواز میں جواب دوں گا۔</div></div>
    <div id="mq-voice-tools"><button class="mq-tool active" id="mq-voice-autospeak" type="button">🔊 آواز آن</button><button class="mq-tool" id="mq-voice-stop" type="button">■ آواز روکیں</button><button class="mq-tool" id="mq-voice-clear" type="button">↻ نئی گفتگو</button></div>
    <form id="mq-voice-form"><button class="mq-vbtn secondary" id="mq-voice-mic" type="button" title="بولنے کے لیے مائیک">🎤</button><input id="mq-voice-input" autocomplete="off" placeholder="یا یہاں اردو میں لکھیں…"><button class="mq-vbtn" type="submit">بھیجیں</button></form>
    <div id="mq-voice-foot">صرف گفتگو — آپ کی بکنگ یا CRM ریکارڈز تک رسائی نہیں</div>`;
  document.body.append(launch,panel);

  const $=id=>panel.querySelector("#"+id);
  const messages=$("mq-voice-messages"),state=$("mq-voice-state"),hint=$("mq-voice-hint"),input=$("mq-voice-input"),mic=$("mq-voice-mic");
  let history=[],busy=false,recognition=null,voiceEnabled=true;
  launch.addEventListener("click",()=>panel.classList.add("open"));
  $("mq-voice-close").addEventListener("click",()=>{panel.classList.remove("open");stopListening();});
  function setMode(mode,label,sub){
    panel.classList.remove("mq-listening","mq-speaking","mq-thinking");
    if(mode)panel.classList.add("mq-"+mode);
    state.textContent=label;hint.textContent=sub||"";
  }
  function bubble(text,who){
    const el=document.createElement("div");el.className="mq-bubble "+(who==="user"?"mq-user":"mq-ai");el.textContent=text;
    messages.appendChild(el);messages.scrollTop=messages.scrollHeight;return el;
  }
  function speak(text){
    if(!voiceEnabled||!("speechSynthesis" in window)){setMode("","جواب مکمل","آپ دوبارہ بات کر سکتے ہیں");return;}
    window.speechSynthesis.cancel();
    const voices=window.speechSynthesis.getVoices();
    const isUrdu=v=>/^ur(-|_|$)/i.test(v.lang)||/urdu/i.test(v.name);
    const isFemale=v=>/female|woman|zira|heera|hira|uzma|sara|sania|saba|ayesha|aisha|susan|jenny|aria/i.test(v.name);
    const urduVoices=voices.filter(isUrdu);
    const femaleUrdu=urduVoices.find(isFemale);
    const hindiFemale=voices.find(v=>/^hi(-|_|$)/i.test(v.lang)&&isFemale(v));
    const femaleVoice=femaleUrdu||hindiFemale||voices.find(isFemale);
    const selectedVoice=femaleVoice||urduVoices[0]||voices.find(v=>/urdu/i.test(v.name));
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang=selectedVoice?.lang||"ur-PK";
    utterance.rate=.9;
    utterance.pitch=femaleVoice?1.08:1.22;
    if(selectedVoice)utterance.voice=selectedVoice;
    utterance.onstart=()=>setMode("speaking","جواب دے رہی ہوں…",femaleVoice?"خواتین کی آواز میں جواب":"آپ کے براؤزر کی دستیاب آواز استعمال ہو رہی ہے");
    utterance.onend=()=>setMode("","جواب مکمل","اب آپ اپنی بات کر سکتے ہیں");
    utterance.onerror=()=>setMode("","جواب مکمل","اگر آواز نہ آئے تو ڈیوائس کی آواز اور دستیاب اردو وائس چیک کریں");
    window.speechSynthesis.speak(utterance);
  }
  function stopListening(){
    if(recognition){try{recognition.onend=null;recognition.stop();}catch{}recognition=null;}
    mic.classList.remove("mic-live");mic.textContent="🎤";
  }
  async function send(text){
    text=String(text||"").trim();if(!text||busy)return;
    stopListening();if("speechSynthesis" in window)window.speechSynthesis.cancel();
    busy=true;input.value="";bubble(text,"user");history.push({role:"user",text});setMode("thinking","آپ کی بات سمجھ رہا ہوں…","ایک لمحہ انتظار کریں");
    const pending=bubble("سوچ رہا ہوں…","ai");
    try{
      const session=await window.meeqanSupabase?.auth?.getSession();
      const token=session?.data?.session?.access_token;
      if(!token)throw new Error("براہ کرم پہلے CRM میں لاگ اِن کریں۔");
      const result=await window.meeqanSupabase.functions.invoke("meeqan-urdu-assistant",{body:{messages:history},headers:{Authorization:"Bearer "+token}});
      if(result.error)throw new Error(result.data?.error||"AI معاون سے رابطہ نہیں ہو سکا۔");
      const reply=result.data?.reply;if(!reply)throw new Error(result.data?.error||"جواب موصول نہیں ہوا۔");
      pending.textContent=reply;history.push({role:"model",text:reply});speak(reply);
    }catch(e){pending.textContent=e.message||"معذرت، ابھی جواب نہیں مل سکا۔";setMode("","رابطے میں مسئلہ ہے","دوبارہ کوشش کریں");}
    finally{busy=false;messages.scrollTop=messages.scrollHeight;}
  }
  $("mq-voice-form").addEventListener("submit",e=>{e.preventDefault();send(input.value);});
  mic.addEventListener("click",()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){setMode("","مائیک دستیاب نہیں","Chrome میں اجازت دیں، یا پیغام لکھ کر بھیجیں");return;}
    if(recognition){stopListening();setMode("","سننا روک دیا","دوبارہ بولنے کے لیے مائیک دبائیں");return;}
    if("speechSynthesis" in window)window.speechSynthesis.cancel();
    recognition=new SR();recognition.lang="ur-PK";recognition.interimResults=true;recognition.continuous=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>{mic.classList.add("mic-live");mic.textContent="■";setMode("listening","سن رہا ہوں…","اب اردو میں بولیں، مکمل ہونے پر خود جواب دوں گا");};
    recognition.onresult=e=>{
      let transcript="";for(let i=e.resultIndex;i<e.results.length;i++)transcript+=e.results[i][0].transcript;
      input.value=transcript;
      if(e.results[e.results.length-1].isFinal){const finalText=transcript.trim();stopListening();if(finalText)send(finalText);}
    };
    recognition.onerror=e=>{stopListening();setMode("","آواز سننے میں مسئلہ","مائیک کی اجازت اور انٹرنیٹ چیک کریں ("+(e.error||"error")+")");};
    recognition.onend=()=>{recognition=null;mic.classList.remove("mic-live");mic.textContent="🎤";if(input.value.trim()&&!busy)setMode("","بات سن لی گئی","جواب کے لیے دوبارہ مائیک دبائیں یا بھیجیں");};
    try{recognition.start();}catch(e){stopListening();setMode("","مائیک شروع نہیں ہوا","صفحہ ریفریش کرکے دوبارہ کوشش کریں");}
  });
  $("mq-voice-autospeak").addEventListener("click",()=>{
    voiceEnabled=!voiceEnabled;$("mq-voice-autospeak").classList.toggle("active",voiceEnabled);
    $("mq-voice-autospeak").textContent=voiceEnabled?"🔊 آواز آن":"🔇 آواز بند";
    if(!voiceEnabled&&"speechSynthesis" in window)window.speechSynthesis.cancel();
  });
  $("mq-voice-stop").addEventListener("click",()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();setMode("","آواز روک دی گئی","مائیک دباکر بات جاری رکھیں");});
  $("mq-voice-clear").addEventListener("click",()=>{
    history=[];stopListening();if("speechSynthesis" in window)window.speechSynthesis.cancel();
    messages.innerHTML="";bubble("نئی گفتگو شروع ہوگئی! بتائیں، میں آپ کی کیا مدد کر سکتا ہوں؟","ai");setMode("","میں سن رہا ہوں","مائیک دبائیں اور اردو میں بات کریں");
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopListening();if("speechSynthesis" in window)window.speechSynthesis.cancel();}});
})();