/* Meeqan VIP AI — JARVIS. Authenticated CRM insights, grounded web search, Urdu/Roman Urdu voice + chat. */
(() => {
  if (window.__meeqanVipAI) return;
  window.__meeqanVipAI = true;
  const css = document.createElement("style");
  css.textContent = `
  #mq-voice-launch{position:fixed;right:25px;bottom:24px;z-index:9998;border:1px solid #d9b66e;border-radius:999px;background:linear-gradient(120deg,#101c2b,#163b4a 55%,#9a7335);color:#fff;padding:14px 22px;font-weight:850;letter-spacing:.2px;box-shadow:0 12px 36px #071d3466;cursor:pointer}
  #mq-voice-panel{position:fixed;right:18px;bottom:84px;z-index:9999;width:min(430px,calc(100vw - 24px));height:min(700px,calc(100vh - 104px));background:linear-gradient(155deg,#101c2b,#071521 70%,#102c36);border:1px solid #c4a15b88;border-radius:25px;box-shadow:0 28px 90px #020a14bb;display:none;flex-direction:column;overflow:hidden;color:#f4f7f8;font-family:inherit}
  #mq-voice-panel.open{display:flex}
  #mq-jv-top{display:flex;align-items:center;justify-content:space-between;padding:17px 18px 13px;border-bottom:1px solid #d7b66a2b;background:#ffffff05}
  #mq-jv-brand{display:flex;align-items:center;gap:11px}
  #mq-jv-logo{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(140deg,#d8b56e,#86602c);color:#13202c;font-size:21px;font-weight:900;box-shadow:0 5px 20px #c49a4b44}
  #mq-jv-title{font-size:16px;font-weight:900;letter-spacing:2.8px;color:#f5d99a}
  #mq-jv-sub{font-size:9px;letter-spacing:1.7px;color:#a5bdc5;margin-top:3px}
  #mq-jv-close{border:1px solid #ffffff25;background:#ffffff0c;color:white;border-radius:11px;width:34px;height:34px;font-size:21px;cursor:pointer}
  #mq-jv-status{display:flex;align-items:center;gap:7px;padding:9px 18px;font-size:10px;color:#a8c0c8;background:#ffffff04}
  #mq-jv-dot{width:7px;height:7px;border-radius:50%;background:#53d3a0;box-shadow:0 0 10px #53d3a0}
  #mq-jv-welcome{padding:15px 18px 9px;display:flex;align-items:center;gap:12px}
  #mq-jv-orb{width:52px;height:52px;flex:0 0 52px;border-radius:50%;display:grid;place-items:center;font-size:23px;color:#17222c;background:radial-gradient(circle at 35% 28%,#fff1c8,#d4aa60 52%,#78542c);box-shadow:0 0 24px #d8b56e44}
  #mq-voice-panel.mq-listening #mq-jv-orb{animation:mqvipulse 1.2s ease-in-out infinite}
  #mq-voice-panel.mq-thinking #mq-jv-orb{animation:mqvirotate 2.5s linear infinite}
  #mq-voice-panel.mq-speaking #mq-jv-orb{animation:mqvispeak .45s ease-in-out infinite alternate}
  @keyframes mqvipulse{50%{transform:scale(1.09);box-shadow:0 0 32px #d8b56e99}}
  @keyframes mqvirotate{to{filter:hue-rotate(35deg)}}
  @keyframes mqvispeak{to{transform:scale(1.07);filter:brightness(1.2)}}
  #mq-jv-state{font-size:13px;font-weight:850;color:#f6e4bd}
  #mq-jv-hint{font-size:10px;color:#9db6bf;line-height:1.5;margin-top:3px}
  #mq-jv-messages{flex:1;min-height:80px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:10px 15px 14px;scroll-behavior:smooth}
  .mq-jv-msg{max-width:91%;padding:11px 13px;border-radius:15px;font-size:12px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
  .mq-jv-msg.user{align-self:flex-end;background:linear-gradient(135deg,#176b77,#174b5b);color:#fff;border:1px solid #4ab1b244;border-bottom-right-radius:5px}
  .mq-jv-msg.bot{align-self:flex-start;background:#ffffff0c;border:1px solid #d7b66a25;color:#eff5f6;border-bottom-left-radius:5px}
  .mq-jv-sources{display:flex;flex-direction:column;gap:5px;margin-top:9px;padding-top:7px;border-top:1px solid #ffffff20}
  .mq-jv-sources a{font-size:10px;color:#f0cf87;text-decoration:none;overflow-wrap:anywhere}
  #mq-jv-chips{display:flex;gap:7px;overflow-x:auto;padding:8px 14px 10px;scrollbar-width:thin}
  .mq-jv-chip{flex:0 0 auto;border:1px solid #d8b56e55;background:#d8b56e12;color:#f1d89f;border-radius:999px;padding:7px 10px;font-size:10px;font-weight:750;cursor:pointer}
  #mq-jv-controls{display:flex;justify-content:center;gap:8px;padding:8px 14px;border-top:1px solid #ffffff17}
  .mq-jv-btn{border:1px solid #ffffff25;background:#ffffff0c;color:#e9f3f5;border-radius:12px;padding:9px 12px;font-size:11px;font-weight:800;cursor:pointer}
  .mq-jv-btn.primary{background:linear-gradient(135deg,#c9a35e,#97713c);border-color:#e6c783;color:#16212b;min-width:115px}
  .mq-jv-btn.active{background:#842c36;border-color:#e6a2a8}
  #mq-jv-compose{display:flex;gap:7px;padding:10px 13px 13px;border-top:1px solid #ffffff17}
  #mq-jv-input{flex:1;min-width:0;border:1px solid #78939c66;background:#ffffff0c;color:#fff;border-radius:12px;padding:12px;font-size:12px;outline:none}
  #mq-jv-input:focus{border-color:#d8b56e}
  #mq-jv-input::placeholder{color:#9db0b8}
  #mq-jv-send{border:0;background:linear-gradient(135deg,#d8b56e,#99713a);color:#14212b;border-radius:12px;padding:0 15px;font-weight:900;cursor:pointer}
  #mq-jv-foot{font-size:9px;color:#78939c;text-align:center;padding:0 12px 10px}
  @media(max-width:480px){#mq-voice-launch{right:13px;bottom:13px;padding:12px 16px}#mq-voice-panel{right:7px;bottom:70px;width:calc(100vw - 14px);height:calc(100vh - 82px);max-height:760px}}
  @media(prefers-reduced-motion:reduce){#mq-jv-orb{animation:none!important}}
  `;
  document.head.appendChild(css);
  const launch=document.createElement("button");launch.id="mq-voice-launch";launch.type="button";launch.textContent="✦  Meeqan VIP AI";
  const panel=document.createElement("section");panel.id="mq-voice-panel";panel.setAttribute("aria-label","Meeqan VIP AI assistant");
  panel.innerHTML=`
    <div id="mq-jv-top"><div id="mq-jv-brand"><div id="mq-jv-logo">✦</div><div><div id="mq-jv-title">MEEQAN JARVIS</div><div id="mq-jv-sub">VIP EXECUTIVE AI ASSISTANT</div></div></div><button id="mq-jv-close" type="button" aria-label="Close">×</button></div>
    <div id="mq-jv-status"><span id="mq-jv-dot"></span><span>Secure CRM session · AI ready</span></div>
    <div id="mq-jv-welcome"><div id="mq-jv-orb">✦</div><div><div id="mq-jv-state">Assalam-o-alaikum! Main tayyar hoon.</div><div id="mq-jv-hint">Roman Urdu, Urdu ya English mein likhein ya bol kar poochein.</div></div></div>
    <div id="mq-jv-messages" aria-live="polite"><div class="mq-jv-msg bot">Assalam-o-alaikum! Main Meeqan VIP AI hoon. Main aapke allowed CRM records ka analysis, reports, customer message drafts aur web research mein madad kar sakta hoon.</div></div>
    <div id="mq-jv-chips"><button class="mq-jv-chip" data-prompt="Aaj ki sales aur finance report banao">📊 Aaj ki report</button><button class="mq-jv-chip" data-prompt="Pending payments aur outstanding invoices dikhao">💳 Pending payments</button><button class="mq-jv-chip" data-prompt="Recent bookings aur unki status summary do">🕋 Recent bookings</button><button class="mq-jv-chip" data-prompt="Latest Umrah visa requirements web par search karo aur sources do">🌐 Web research</button><button class="mq-jv-chip" data-prompt="Customer ke liye professional Umrah quotation ka draft tayyar karo">🧾 Quotation draft</button></div>
    <div id="mq-jv-controls"><button class="mq-jv-btn primary" id="mq-jv-mic" type="button">🎙 Bolein</button><button class="mq-jv-btn" id="mq-jv-stop" type="button">■ Rokein</button><button class="mq-jv-btn" id="mq-jv-voice" type="button">🔊 Voice ON</button><button class="mq-jv-btn" id="mq-jv-clear" type="button">↺ New chat</button></div>
    <form id="mq-jv-compose"><input id="mq-jv-input" type="text" autocomplete="off" placeholder="Yahan message likhein..."><button id="mq-jv-send" type="submit">Send ➤</button></form>
    <div id="mq-jv-foot">CRM access follows your signed-in role and database permissions · Changes require confirmation</div>`;
  document.body.append(launch,panel);
  const $=id=>panel.querySelector("#"+id),state=$("mq-jv-state"),hint=$("mq-jv-hint"),mic=$("mq-jv-mic"),messages=$("mq-jv-messages"),input=$("mq-jv-input");
  const STORE="meeqanVipConversationV1";
  let history=[];try{history=JSON.parse(sessionStorage.getItem(STORE)||"[]");if(!Array.isArray(history))history=[];}catch{history=[];}
  let busy=false,recognition=null,listening=false,closed=true,voiceEnabled=true;
  function setMode(mode,title,sub){panel.classList.remove("mq-listening","mq-speaking","mq-thinking");if(mode)panel.classList.add("mq-"+mode);state.textContent=title;hint.textContent=sub||"";}
  function persist(){try{sessionStorage.setItem(STORE,JSON.stringify(history.slice(-16)));}catch{}}
  function addMessage(text,who,sources=[]){
    const el=document.createElement("div");el.className="mq-jv-msg "+who;el.textContent=text;
    if(sources.length){const box=document.createElement("div");box.className="mq-jv-sources";const label=document.createElement("strong");label.textContent="Sources";label.style.fontSize="10px";box.appendChild(label);
      sources.forEach(src=>{const a=document.createElement("a");a.href=src.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="↗ "+(src.title||src.url);box.appendChild(a);});el.appendChild(box);}
    messages.appendChild(el);messages.scrollTop=messages.scrollHeight;
  }
  function renderHistory(){messages.innerHTML="";if(!history.length){addMessage("Nayi guftagu shuru karein. Main aapki madad ke liye tayyar hoon.","bot");return;}history.slice(-12).forEach(m=>addMessage(m.text,m.role==="user"?"user":"bot"));}
  function stopListening(){listening=false;if(recognition){try{recognition.onend=null;recognition.stop();}catch{}recognition=null;}mic.classList.remove("active");mic.textContent="🎙 Bolein";}
  function startListening(){
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){setMode("","Microphone not supported","Chrome ya Edge mein microphone use karein.");return;}
    if(closed||busy||listening)return;
    recognition=new SR();recognition.lang="ur-PK";recognition.interimResults=false;recognition.continuous=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>{listening=true;mic.classList.add("active");mic.textContent="■ Sun raha hoon";setMode("listening","JARVIS sun raha hai…","Ab Urdu ya Roman Urdu mein baat karein.");};
    recognition.onresult=e=>{const said=e.results?.[0]?.[0]?.transcript?.trim();if(said)send(said);};
    recognition.onerror=e=>{listening=false;recognition=null;mic.classList.remove("active");mic.textContent="🎙 Dobara bolein";setMode("","Microphone permission chahiye",e.error==="not-allowed"?"Browser mein microphone Allow karein.":"Dobara mic dabakar koshish karein.");};
    recognition.onend=()=>{listening=false;recognition=null;mic.classList.remove("active");mic.textContent="🎙 Bolein";if(!busy&&!closed)setMode("","Main sunne ke liye tayyar hoon","Mic dabayein ya message type karein.");};
    try{recognition.start();}catch{recognition=null;listening=false;setMode("","Mic start nahi hua","Page refresh karke dobara try karein.");}
  }
  function speak(text){
    if(!voiceEnabled||!("speechSynthesis"in window)){busy=false;setMode("","Jawab tayyar hai","Aap agla sawal pooch sakte hain.");return;}
    speechSynthesis.cancel();const voices=speechSynthesis.getVoices(),urdu=voices.filter(v=>/^ur(-|_|$)/i.test(v.lang)||/urdu/i.test(v.name));
    const chosen=urdu[0]||voices.find(v=>/^hi(-|_|$)/i.test(v.lang))||null;
    const u=new SpeechSynthesisUtterance(text);u.lang=chosen?.lang||"ur-PK";u.voice=chosen;u.rate=.94;u.pitch=1;
    u.onstart=()=>setMode("speaking","JARVIS jawab de raha hai…","");u.onend=()=>{busy=false;setMode("","Aapki baari hai","Baat jari rakhein ya naya sawal likhein.");};u.onerror=()=>{busy=false;setMode("","Jawab screen par mojood hai","Device ki awaaz check karein.");};speechSynthesis.speak(u);
  }
  async function send(value){
    const said=String(value||"").trim();if(!said||busy)return;stopListening();if("speechSynthesis"in window)speechSynthesis.cancel();
    busy=true;addMessage(said,"user");setMode("thinking","JARVIS soch raha hai…","CRM data aur zaroorat par web sources check ho rahe hain.");
    history.push({role:"user",text:said});persist();
    try{
      const session=await window.meeqanSupabase?.auth?.getSession(),token=session?.data?.session?.access_token;
      if(!token)throw new Error("Pehle Meeqan CRM mein sign in karein.");
      const result=await window.meeqanSupabase.functions.invoke("meeqan-urdu-assistant",{body:{messages:history},headers:{Authorization:"Bearer "+token}});
      if(result.error)throw new Error(result.data?.error||"AI se rabta nahi ho saka.");
      const reply=result.data?.reply;if(!reply)throw new Error(result.data?.error||"Jawab receive nahi hua.");
      history.push({role:"model",text:reply});persist();addMessage(reply,"bot",result.data?.sources||[]);speak(reply);
    }catch(e){busy=false;history.pop();persist();setMode("","JARVIS se rabta nahi ho saka",e.message||"Dobara koshish karein.");addMessage("Maazrat: "+(e.message||"Dobara koshish karein."),"bot");}
  }
  launch.addEventListener("click",()=>{closed=false;panel.classList.add("open");input.focus();setMode("","JARVIS tayyar hai","Roman Urdu mein likhein ya mic dabakar baat karein.");});
  $("mq-jv-close").addEventListener("click",()=>{closed=true;stopListening();if("speechSynthesis"in window)speechSynthesis.cancel();panel.classList.remove("open");});
  mic.addEventListener("click",()=>{if(listening){stopListening();setMode("","Sunna rok diya","Dobara mic dabakar baat karein.");}else{if("speechSynthesis"in window)speechSynthesis.cancel();startListening();}});
  $("mq-jv-compose").addEventListener("submit",e=>{e.preventDefault();if(busy)return;const v=input.value;input.value="";send(v);});
  $("mq-jv-voice").addEventListener("click",()=>{voiceEnabled=!voiceEnabled;$("mq-jv-voice").textContent=voiceEnabled?"🔊 Voice ON":"🔇 Voice OFF";if(!voiceEnabled&&"speechSynthesis"in window)speechSynthesis.cancel();});
  $("mq-jv-stop").addEventListener("click",()=>{stopListening();if("speechSynthesis"in window)speechSynthesis.cancel();busy=false;setMode("","JARVIS ruk gaya","Jab chahein dobara shuru karein.");});
  $("mq-jv-clear").addEventListener("click",()=>{stopListening();if("speechSynthesis"in window)speechSynthesis.cancel();history=[];persist();renderHistory();busy=false;setMode("","Nayi guftagu tayyar hai","Aap apna sawal pooch sakte hain.");});
  $("mq-jv-chips").addEventListener("click",e=>{const b=e.target.closest("[data-prompt]");if(b)send(b.dataset.prompt);});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopListening();if("speechSynthesis"in window)speechSynthesis.cancel();}});
  if(history.length)renderHistory();
})();