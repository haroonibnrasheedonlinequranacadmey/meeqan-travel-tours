/* Meeqan WhatsApp live-chat style launcher — opens WhatsApp with a prefilled message. */
(() => {
  if (document.getElementById("meeqan-wa-widget")) return;
  const phone = "923097570707";
  const style = document.createElement("style");
  style.textContent = `
    #meeqan-wa-widget{position:fixed;right:22px;bottom:22px;z-index:9999;font-family:Arial,sans-serif}
    #meeqan-wa-widget *{box-sizing:border-box}
    #meeqan-wa-toggle{width:62px;height:62px;border:0;border-radius:50%;background:#20c96b;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 5px 20px #0003;transition:transform .2s}
    #meeqan-wa-toggle:hover{transform:scale(1.06)}
    #meeqan-wa-toggle svg{width:35px;height:35px}
    #meeqan-wa-panel{position:absolute;right:0;bottom:78px;width:min(360px,calc(100vw - 28px));height:470px;max-height:calc(100dvh - 125px);background:#efeae2;border-radius:17px;overflow:hidden;box-shadow:0 12px 38px #0004;display:none;flex-direction:column}
    #meeqan-wa-panel.is-open{display:flex}
    .meeqan-wa-head{background:#075e54;color:#fff;padding:15px 16px;display:flex;align-items:center;gap:12px;min-height:82px}
    .meeqan-wa-logo{width:48px;height:48px;border-radius:50%;background:#fff;color:#075e54;display:grid;place-items:center;font:700 15px Georgia,serif;flex:0 0 48px;border:2px solid #d8c49b}
    .meeqan-wa-head strong{display:block;font-size:16px;line-height:1.35}
    .meeqan-wa-head small{display:block;font-size:12px;color:#d5eee8;margin-top:3px}
    #meeqan-wa-close{margin-left:auto;border:0;background:transparent;color:#fff;font-size:27px;cursor:pointer;line-height:1;padding:4px}
    .meeqan-wa-body{padding:20px 15px;flex:1;overflow:auto;background-color:#efeae2;background-image:radial-gradient(#d9d2c8 0.65px,transparent .65px);background-size:13px 13px}
    .meeqan-wa-welcome{background:#fff;border-radius:4px 13px 13px 13px;padding:14px 15px;max-width:88%;box-shadow:0 1px 2px #0001;color:#303a36;font-size:14px;line-height:1.55}
    .meeqan-wa-welcome b{display:block;color:#66736e;font-size:12px;margin-bottom:7px}
    .meeqan-wa-welcome time{display:block;text-align:right;color:#9aa39f;font-size:10px;margin-top:8px}
    .meeqan-wa-compose{background:#f7f7f7;padding:11px;display:flex;align-items:center;gap:8px}
    #meeqan-wa-message{min-width:0;flex:1;height:48px;resize:none;border:1px solid #a8c6bc;border-radius:24px;padding:14px 15px;font:14px Arial,sans-serif;outline:none;background:#fff;color:#26332e}
    #meeqan-wa-message:focus{border-color:#128c7e}
    #meeqan-wa-send{width:46px;height:46px;border:0;border-radius:50%;background:#128c7e;color:white;display:grid;place-items:center;cursor:pointer}
    #meeqan-wa-send svg{width:22px;height:22px}
    @media(max-width:480px){#meeqan-wa-widget{right:15px;bottom:17px}#meeqan-wa-panel{right:-5px;bottom:74px;height:min(470px,calc(100dvh - 115px))}}
    @media(prefers-reduced-motion:reduce){#meeqan-wa-toggle{transition:none}}
  `;
  document.head.appendChild(style);
  const root = document.createElement("div");
  root.id = "meeqan-wa-widget";
  root.innerHTML = `
    <section id="meeqan-wa-panel" role="dialog" aria-label="Chat with Meeqan Travel and Tours" aria-hidden="true">
      <header class="meeqan-wa-head">
        <div class="meeqan-wa-logo" aria-hidden="true">M</div>
        <div><strong>Meeqan Travel &amp; Tours</strong><small>Typically replies within 1 hour</small></div>
        <button id="meeqan-wa-close" type="button" aria-label="Close chat">×</button>
      </header>
      <div class="meeqan-wa-body">
        <div class="meeqan-wa-welcome"><b>Meeqan Travel &amp; Tours</b>Assalam-o-Alaikum! 👋<br>Welcome to Meeqan Travel &amp; Tours. How can we help you today?<time>Now</time></div>
      </div>
      <form class="meeqan-wa-compose" id="meeqan-wa-form">
        <textarea id="meeqan-wa-message" rows="1" aria-label="Type a message" placeholder="Type a message..."></textarea>
        <button id="meeqan-wa-send" type="submit" aria-label="Send WhatsApp message">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2.2 21.1 22 12 2.2 2.9l.1 7.1 14.1 2-14.1 2z"/></svg>
        </button>
      </form>
    </section>
    <button id="meeqan-wa-toggle" type="button" aria-label="Open WhatsApp chat" aria-expanded="false">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.02 3.2A12.65 12.65 0 0 0 5.1 22.23L3.4 28.5l6.43-1.68A12.7 12.7 0 1 0 16.02 3.2Zm0 22.97c-2 0-3.96-.54-5.67-1.57l-.4-.24-3.82 1 1.02-3.72-.26-.42a10.26 10.26 0 1 1 9.13 4.95Zm5.63-7.68c-.31-.16-1.84-.91-2.12-1.01-.28-.1-.49-.16-.7.16-.21.31-.8 1.01-.98 1.22-.18.21-.36.23-.67.08-.31-.16-1.31-.48-2.49-1.53-.92-.82-1.54-1.84-1.72-2.15-.18-.31-.02-.48.14-.63.14-.14.31-.36.47-.54.16-.18.21-.31.31-.52.1-.21.05-.39-.03-.54-.08-.16-.7-1.69-.96-2.31-.25-.6-.5-.52-.7-.53h-.6c-.21 0-.54.08-.82.39-.28.31-1.08 1.06-1.08 2.59s1.11 3 1.26 3.21c.16.21 2.19 3.35 5.3 4.69.74.32 1.32.51 1.77.65.74.24 1.42.21 1.96.13.6-.09 1.84-.75 2.1-1.48.26-.73.26-1.35.18-1.48-.08-.13-.28-.21-.59-.36Z"/></svg>
    </button>`;
  document.body.appendChild(root);
  const panel = root.querySelector("#meeqan-wa-panel");
  const toggle = root.querySelector("#meeqan-wa-toggle");
  const close = root.querySelector("#meeqan-wa-close");
  const input = root.querySelector("#meeqan-wa-message");
  function setOpen(open){panel.classList.toggle("is-open",open);panel.setAttribute("aria-hidden",String(!open));toggle.setAttribute("aria-expanded",String(open));if(open)input.focus();}
  toggle.addEventListener("click",()=>setOpen(!panel.classList.contains("is-open")));
  close.addEventListener("click",()=>setOpen(false));
  root.querySelector("#meeqan-wa-form").addEventListener("submit",event=>{
    event.preventDefault();
    const message=input.value.trim() || "Assalam-o-Alaikum! I would like to enquire about Meeqan Travel & Tours services.";
    window.open("https://wa.me/"+phone+"?text="+encodeURIComponent(message),"_blank","noopener,noreferrer");
  });
  document.addEventListener("keydown",event=>{if(event.key==="Escape")setOpen(false);});
  // Replace the old direct-link bubble so only the interactive launcher remains.
  document.querySelectorAll("a.floating-whatsapp").forEach(link=>link.remove());
})();
