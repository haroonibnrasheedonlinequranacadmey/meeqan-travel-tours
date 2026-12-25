/* Meeqan Urdu Voice Assistant — conversation only; no CRM data access. */
(() => {
  if (window.__meeqanVoiceAssistantLoaded) return;
  window.__meeqanVoiceAssistantLoaded = true;
  const style = document.createElement("style");
  style.textContent = `
  #mq-voice-launch{position:fixed;right:22px;bottom:22px;z-index:9998;border:0;border-radius:999px;background:#123a5b;color:#fff;padding:13px 18px;font-weight:700;box-shadow:0 8px 28px #10243a44}
  #mq-voice-panel{position:fixed;right:22px;bottom:82px;z-index:9999;width:min(390px,calc(100vw - 28px));height:min(560px,calc(100dvh - 112px));background:#fff;border:1px solid #dce5ee;border-radius:18px;box-shadow:0 18px 55px #10243a35;display:none;flex-direction:column;overflow:hidden;color:#172b3e}
  #mq-voice-panel.open{display:flex}#mq-voice-head{background:#102b45;color:white;padding:15px 17px;display:flex;justify-content:space-between;align-items:center}
  #mq-voice-head small{display:block;color:#c5d8e8;font-weight:400}#mq-voice-close{border:0;background:transparent;color:white;font-size:23px}
  #mq-voice-messages{padding:14px;overflow:auto;flex:1;background:#f5f8fb;display:flex;flex-direction:column;gap:10px}
  .mq-bubble{max-width:88%;padding:10px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;font-size:14px}
  .mq-user{align-self:flex-end;background:#dceeff}.mq-ai{align-self:flex-start;background:#fff;border:1px solid #e1e8ef}
  #mq-voice-status{font-size:12px;color:#617487;padding:5px 14px;min-height:24px}
  #mq-voice-form{padding:10px;border-top:1px solid #e3eaf0;display:flex;gap:7px;align-items:center}
  #mq-voice-input{min-width:0;flex:1;border:1px solid #d6e0e9;border-radius:12px;padding:11px;outline:none}
  .mq-vbtn{border:0;border-radius:11px;padding:10px 12px;background:#1769aa;color:white;font-weight:700}.mq-vbtn.secondary{background:#eaf2f8;color:#163b5a}
  #mq-voice-foot{font-size:10px;color:#788898;text-align:center;padding:0 10px 9px}
  @media(max-width:480px){#mq-voice-launch{right:14px;bottom:14px}#mq-voice-panel{right:10px;bottom:72px;width:calc(100vw - 20px);height:min(590px,calc(100dvh - 90px))}}
  `;
  document.head.appendChild(style);
  const launch=document.createElement("button");launch.id="mq-voice-launch";launch.type="button";launch.textContent="🎙 اردو AI معاون";
  const panel=document.createElement("section");panel.id="mq-voice-panel";panel.setAttribute("aria-label","اردو وائس معاون");
  panel.innerHTML='<header id="mq-voice-head"><div><strong>میقان اردو معاون</strong><small>آواز یا تحریر میں بات کریں</small></div><button id="mq-voice-close" aria-label="بند کریں">×</button></header><div id="mq-voice-messages"><div class="mq-bubble mq-ai">السلام علیکم! میں آپ کا اردو گفتگو معاون ہوں۔ آپ مجھ سے بات یا سوال کر سکتے ہیں۔</div></div><div id="mq-voice-status">تیار ہوں۔ مائیک دباکر بولیں۔</div><form id="mq-voice-form"><button class="mq-vbtn secondary" id="mq-voice-mic" type="button" title="بولیں">🎤</button><input id="mq-voice-input" autocomplete="off" placeholder="یہاں اردو میں لکھیں…"><button class="mq-vbtn" type="submit">بھیجیں</button></form><div id="mq-voice-foot">صرف گفتگو — بکنگ یا CRM ریکارڈز تک رسائی نہیں</div>';
  document.body.append(launch,panel);
  const $=id=>panel.querySelector("#"+id), messages=$("mq-voice-messages"), status=$("mq-voice-status"), input=$("mq-voice-input");
  const history=[];
  let busy=false,recognition=null;
  launch.addEventListener("click",()=>panel.classList.add("open"));
  $("mq-voice-close").addEventListener("click",()=>panel.classList.remove("open"));
  function bubble(text,who){const el=document.createElement("div");el.className="mq-bubble "+(who==="user"?"mq-user":"mq-ai");el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight;return el;}
  function speak(text){if(!("speechSynthesis" in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="ur-PK";u.rate=.94;window.speechSynthesis.speak(u);}
  async function send(text){
    text=String(text||"").trim();if(!text||busy)return;
    busy=true;input.value="";bubble(text,"user");history.push({role:"user",text});status.textContent="جواب تیار ہو رہا ہے…";
    const pending=bubble("سوچ رہا ہوں…","ai");
    try{
      const session=await window.meeqanSupabase?.auth?.getSession();
      const token=session?.data?.session?.access_token;
      if(!token)throw new Error("براہ کرم پہلے CRM میں لاگ اِن کریں۔");
      const result=await window.meeqanSupabase.functions.invoke("meeqan-urdu-assistant",{body:{messages:history},headers:{Authorization:"Bearer "+token}});
      if(result.error)throw new Error(result.data?.error||"AI معاون سے رابطہ نہیں ہو سکا۔");
      const reply=result.data?.reply;if(!reply)throw new Error(result.data?.error||"جواب موصول نہیں ہوا۔");
      pending.textContent=reply;history.push({role:"model",text:reply});speak(reply);status.textContent="جواب مکمل۔ دوبارہ بات کر سکتے ہیں۔";
    }catch(e){pending.textContent=e.message||"معذرت، ابھی جواب نہیں مل سکا۔";status.textContent="رابطے میں مسئلہ ہے۔";}
    finally{busy=false;messages.scrollTop=messages.scrollHeight;}
  }
  $("mq-voice-form").addEventListener("submit",e=>{e.preventDefault();send(input.value);});
  $("mq-voice-mic").addEventListener("click",()=>{
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){status.textContent="اس براؤزر میں آواز سے لکھنے کی سہولت دستیاب نہیں۔ Chrome استعمال کریں یا پیغام لکھیں۔";return;}
    if(recognition){try{recognition.stop()}catch{} recognition=null;return;}
    recognition=new SR();recognition.lang="ur-PK";recognition.interimResults=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>status.textContent="سن رہا ہوں… اب بولیں۔";
    recognition.onerror=()=>status.textContent="آواز واضح نہیں ملی۔ دوبارہ کوشش کریں یا لکھیں۔";
    recognition.onresult=e=>{const said=e.results?.[0]?.[0]?.transcript||"";input.value=said;status.textContent="آپ کا پیغام سن لیا۔ بھیجنے کے لیے بٹن دبائیں۔";};
    recognition.onend=()=>{recognition=null;};recognition.start();
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&recognition){try{recognition.stop()}catch{}recognition=null;}});
})();