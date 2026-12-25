/* Meeqan JARVIS — voice-only Urdu assistant. Conversation only; no CRM data access. */
(() => {
  if (window.__meeqanVoiceAssistantLoaded) return;
  window.__meeqanVoiceAssistantLoaded = true;
  const style=document.createElement("style");
  style.textContent=`
  #mq-voice-launch{position:fixed;right:24px;bottom:24px;z-index:9998;border:1px solid #ffffff55;border-radius:999px;background:linear-gradient(135deg,#102b49,#087f91);color:#fff;padding:14px 22px;font-weight:850;box-shadow:0 12px 34px #071d3455;cursor:pointer}
  #mq-voice-panel{position:fixed;right:20px;bottom:86px;z-index:9999;width:min(370px,calc(100vw - 24px));min-height:420px;background:radial-gradient(circle at 50% 30%,#173d5a,#071827 72%);border:1px solid #4b8295;border-radius:26px;box-shadow:0 26px 85px #071d3480;display:none;flex-direction:column;align-items:center;justify-content:space-between;padding:20px;color:#fff;font-family:inherit}
  #mq-voice-panel.open{display:flex}
  #mq-jv-top{width:100%;display:flex;align-items:center;justify-content:space-between}
  #mq-jv-title{font-size:19px;font-weight:900;letter-spacing:4px;color:#c7f8ff}
  #mq-jv-sub{font-size:10px;letter-spacing:2px;color:#8eb8c9;margin-top:3px}
  #mq-jv-close{border:1px solid #ffffff30;background:#ffffff12;color:white;border-radius:12px;width:36px;height:36px;font-size:22px;cursor:pointer}
  #mq-jv-core{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;text-align:center;gap:18px}
  #mq-jv-orb{width:148px;height:148px;border-radius:50%;display:grid;place-items:center;font-size:42px;color:#d9ffff;background:radial-gradient(circle at 35% 28%,#8df7f0,#168ca5 45%,#123a67 78%);box-shadow:0 0 25px #21c6d888,inset 0 0 22px #ffffff66;position:relative}
  #mq-jv-orb:before,#mq-jv-orb:after{content:"";position:absolute;inset:-13px;border:1px solid #54d5df88;border-radius:50%;animation:mqjvwave 2.4s ease-out infinite}
  #mq-jv-orb:after{animation-delay:1.2s}
  #mq-voice-panel.mq-listening #mq-jv-orb{animation:mqjvpulse 1.2s ease-in-out infinite}
  #mq-voice-panel.mq-speaking #mq-jv-orb{animation:mqjvspeak .5s ease-in-out infinite alternate}
  #mq-voice-panel.mq-thinking #mq-jv-orb{animation:mqjvthink 2s linear infinite}
  @keyframes mqjvwave{0%{transform:scale(.88);opacity:.8}100%{transform:scale(1.35);opacity:0}}
  @keyframes mqjvpulse{50%{transform:scale(1.07);box-shadow:0 0 48px #21c6d8}}
  @keyframes mqjvspeak{to{transform:scale(1.06);filter:brightness(1.25)}}
  @keyframes mqjvthink{to{filter:hue-rotate(55deg)}}
  #mq-jv-state{font-size:16px;font-weight:800;color:#e5fbff}
  #mq-jv-hint{font-size:11px;color:#91b7c8;max-width:260px;line-height:1.7}
  #mq-jv-controls{width:100%;display:flex;justify-content:center;gap:12px;padding:12px 0 2px}
  .mq-jv-btn{border:1px solid #7db5c866;background:#ffffff12;color:#e9fbff;border-radius:14px;padding:12px 18px;font-size:13px;font-weight:800;cursor:pointer}
  .mq-jv-btn.primary{background:linear-gradient(135deg,#0d8498,#1c9d9b);border-color:#62d6d0;min-width:132px}
  .mq-jv-btn.active{background:#8b2631;border-color:#f5a5aa}
  #mq-jv-foot{font-size:9px;color:#7196a9;text-align:center;padding-top:12px}
  @media(max-width:480px){#mq-voice-launch{right:14px;bottom:14px}#mq-voice-panel{right:8px;bottom:72px;width:calc(100vw - 16px);min-height:400px}}
  @media(prefers-reduced-motion:reduce){#mq-jv-orb,#mq-jv-orb:before,#mq-jv-orb:after{animation:none!important}}
  `;
  document.head.appendChild(style);
  const launch=document.createElement("button");
  launch.id="mq-voice-launch";launch.type="button";launch.textContent="✦  JARVIS سے بات کریں";
  const panel=document.createElement("section");panel.id="mq-voice-panel";panel.setAttribute("aria-label","JARVIS voice assistant");
  panel.innerHTML=`
    <div id="mq-jv-top"><div><div id="mq-jv-title">J A R V I S</div><div id="mq-jv-sub">MEEQAN VOICE ASSISTANT</div></div><button id="mq-jv-close" type="button" aria-label="Close">×</button></div>
    <div id="mq-jv-core"><div id="mq-jv-orb">✦</div><div id="mq-jv-state">السلام علیکم، میں JARVIS ہوں</div><div id="mq-jv-hint">بات شروع کرنے کے لیے مائیک دبائیں۔ میں سنوں گا اور آواز میں جواب دوں گا۔</div></div>
    <div id="mq-jv-controls"><button class="mq-jv-btn primary" id="mq-jv-mic" type="button">🎙 بات کریں</button><button class="mq-jv-btn" id="mq-jv-stop" type="button">■ روکیں</button></div>
    <div id="mq-jv-foot">صرف آواز میں گفتگو · CRM ریکارڈز تک رسائی نہیں</div>`;
  document.body.append(launch,panel);
  const $=id=>panel.querySelector("#"+id),state=$("mq-jv-state"),hint=$("mq-jv-hint"),mic=$("mq-jv-mic");
  let history=[],busy=false,recognition=null,listening=false,closed=false,voiceEnabled=true;
  function mode(m,t,h){panel.classList.remove("mq-listening","mq-speaking","mq-thinking");if(m)panel.classList.add("mq-"+m);state.textContent=t;hint.textContent=h||"";}
  function stopListening(){listening=false;if(recognition){try{recognition.onend=null;recognition.stop();}catch{}recognition=null;}mic.classList.remove("active");mic.textContent="🎙 بات کریں";}
  function startListening(){
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){mode("","مائیک دستیاب نہیں","Chrome میں مائیک کی اجازت چیک کریں۔");return;}
    if(closed||busy||listening)return;
    recognition=new SR();recognition.lang="ur-PK";recognition.interimResults=false;recognition.continuous=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>{listening=true;mic.classList.add("active");mic.textContent="■ سن رہا ہوں";mode("listening","JARVIS سن رہا ہے…","اب اردو میں بات کریں۔ بات مکمل ہونے پر جواب دوں گا۔");};
    recognition.onresult=e=>{const said=e.results?.[0]?.[0]?.transcript?.trim();if(said)send(said);};
    recognition.onerror=e=>{listening=false;recognition=null;mic.classList.remove("active");mic.textContent="🎙 دوبارہ بولیں";mode("","مائیک کی اجازت درکار ہے",e.error==="not-allowed"?"Browser میں Microphone Allow کریں۔":"دوبارہ مائیک دباکر کوشش کریں۔");};
    recognition.onend=()=>{listening=false;recognition=null;mic.classList.remove("active");mic.textContent="🎙 بات کریں";if(!busy&&!closed)mode("","میں سننے کے لیے تیار ہوں","مائیک دبائیں اور بات جاری رکھیں۔");};
    try{recognition.start();}catch{recognition=null;listening=false;mode("","مائیک شروع نہیں ہوا","صفحہ ریفریش کرکے دوبارہ کوشش کریں۔");}
  }
  function speak(text){
    if(!voiceEnabled||!("speechSynthesis" in window)){mode("","جواب مکمل","مائیک دباکر بات جاری رکھیں۔");busy=false;return;}
    window.speechSynthesis.cancel();
    const voices=window.speechSynthesis.getVoices(),urdu=voices.filter(v=>/^ur(-|_|$)/i.test(v.lang)||/urdu/i.test(v.name));
    const female=v=>/female|woman|zira|heera|hira|uzma|sara|sania|saba|ayesha|aisha|susan|jenny|aria/i.test(v.name);
    const chosen=urdu.find(female)||voices.find(v=>/^hi(-|_|$)/i.test(v.lang)&&female(v))||voices.find(female)||urdu[0]||null;
    const u=new SpeechSynthesisUtterance(text);u.lang=chosen?.lang||"ur-PK";u.voice=chosen||null;u.rate=.9;u.pitch=1.08;
    u.onstart=()=>mode("speaking","JARVIS جواب دے رہا ہے…","");u.onend=()=>{busy=false;mode("","اب آپ کی باری ہے","بات جاری رکھنے کے لیے مائیک دبائیں۔");};u.onerror=()=>{busy=false;mode("","جواب مکمل نہیں ہو سکا","ڈیوائس کی آواز اور browser voices چیک کریں۔");};
    window.speechSynthesis.speak(u);
  }
  async function send(said){
    if(!said||busy)return;stopListening();if("speechSynthesis"in window)window.speechSynthesis.cancel();
    busy=true;mode("thinking","JARVIS سمجھ رہا ہے…","");history.push({role:"user",text:said});
    try{
      const session=await window.meeqanSupabase?.auth?.getSession(),token=session?.data?.session?.access_token;
      if(!token)throw new Error("پہلے CRM میں لاگ اِن کریں۔");
      const result=await window.meeqanSupabase.functions.invoke("meeqan-urdu-assistant",{body:{messages:history},headers:{Authorization:"Bearer "+token}});
      if(result.error)throw new Error(result.data?.error||"AI سے رابطہ نہیں ہو سکا۔");
      const reply=result.data?.reply;if(!reply)throw new Error(result.data?.error||"جواب موصول نہیں ہوا۔");
      history.push({role:"model",text:reply});speak(reply);
    }catch(e){busy=false;mode("","JARVIS سے رابطہ نہیں ہو سکا",e.message||"دوبارہ کوشش کریں۔");}
  }
  launch.addEventListener("click",()=>{closed=false;panel.classList.add("open");mode("","JARVIS تیار ہے","مائیک دبائیں، میں سن رہا ہوں۔");});
  $("mq-jv-close").addEventListener("click",()=>{closed=true;stopListening();if("speechSynthesis"in window)window.speechSynthesis.cancel();panel.classList.remove("open");});
  mic.addEventListener("click",()=>{if(listening){stopListening();mode("","سننا روک دیا","دوبارہ بات کرنے کے لیے مائیک دبائیں۔");}else{if("speechSynthesis"in window)window.speechSynthesis.cancel();startListening();}});
  $("mq-jv-stop").addEventListener("click",()=>{stopListening();if("speechSynthesis"in window)window.speechSynthesis.cancel();busy=false;mode("","JARVIS رک گیا","جب چاہیں مائیک دبا کر دوبارہ بات کریں۔");});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopListening();if("speechSynthesis"in window)window.speechSynthesis.cancel();}});
})();