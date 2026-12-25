/* Meeqan CRM — Supabase-connected frontend.
   All CRM records are stored in Supabase. No localStorage/demo records are used. */
const supabaseClient = window.meeqanSupabase;
const CRM = {
  modules: [
    ["overview","Dashboard Overview"],["notifications","Notifications"],["customers","Customers"],
    ["inquiries","Inquiries & Leads"],["bookings","Bookings"],["packages","Packages"],
    ["hotels","Hotels"],["flights","Flights & Ticketing"],["transport","Transport"],
    ["visas","Visa Management"],["tours","Tours & Ziyarat"],["payments","Payments & Invoices"],
    ["quotations","Quotations"],["quotation-items","Quotation Items"],["invoices","Invoices"],["invoice-items","Invoice Items"],["expenses","Expenses"],["suppliers","Suppliers"],["supplier-transactions","Supplier Ledger"],["staff","Staff Management"],["reports","Reports & Analytics"],["website-content","Website Content"],
    ["settings","Settings"]
  ]
};
const PAGE_MAP = {
  customers: {table:"customers", singular:"Customer", order:"created_at",
    toUi:r=>({id:r.id,code:r.customer_code||shortId(r.id,"CUS"),name:r.full_name||r.name||"",email:r.email||"",phone:r.phone||r.whatsapp||"",country:r.country||"",created:dateOnly(r.created_at||r.created),status:r.status||"Active",notes:r.notes||""}),
    fromUi:o=>({full_name:o.name,email:o.email||null,phone:o.phone||null,country:o.country||null,status:o.status||"Active",notes:o.notes||null})},
  inquiries: {table:"inquiries", singular:"Inquiry", order:"created_at",
    toUi:r=>({id:r.id,code:r.lead_code||shortId(r.id,"LD"),name:r.customer_name||r.full_name||r.name||"",contact:r.phone||r.contact||r.email||"",interest:r.service_type||r.interest||r.message||"",followup:dateOnly(r.follow_up_at||r.followup),status:({"new":"New","contacted":"Contacted","follow_up":"Follow-up","confirmed":"Confirmed","cancelled":"Cancelled"})[String(r.status||"new").toLowerCase()]||r.status||"New",notes:r.message||r.notes||""}),
    fromUi:o=>({customer_name:o.name||"Unknown",name:o.name||null,phone:o.contact||null,contact:o.contact||null,service_type:o.interest||"Umrah",interest:o.interest||null,follow_up_at:o.followup||null,followup:o.followup||null,message:o.notes||null,status:({"New":"new","Contacted":"contacted","Follow-up":"follow_up","Confirmed":"confirmed","Cancelled":"cancelled"})[o.status]||"new"})},
  bookings: {table:"bookings", singular:"Booking", order:"created_at",
    toUi:r=>({id:r.id,code:r.booking_number||r.booking_code||shortId(r.id,"BK"),customer:r.customer||r.customer_name||"",service:r.service_type||r.service||"Umrah",date:dateOnly(r.travel_date||r.date),amount:Number(r.total_amount??r.amount??0),status:({pending:"Pending",confirmed:"Confirmed",in_progress:"In progress",completed:"Completed",cancelled:"Cancelled"})[String(r.status||"pending").toLowerCase()]||r.status||"Pending",notes:r.notes||""}),
    fromUi:o=>{const s=String(o.status||"Pending").trim().toLowerCase().replace(/[\s-]+/g,"_");const status=({pending:"pending",confirmed:"confirmed",in_progress:"in_progress",completed:"completed",cancelled:"cancelled",canceled:"cancelled"})[s]||"pending";return {customer:o.customer||null,service:o.service||null,service_type:o.service||"Umrah",travel_date:o.date||null,date:o.date||null,total_amount:Number(o.amount||0),amount:Number(o.amount||0),currency:"PKR",status,notes:o.notes||null}}},
  packages: {table:"packages", singular:"Package", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"PKG"),name:r.name||"",destination:r.destination||"",duration:r.duration||r.duration_days||"",price:Number(r.price||0),status:r.status||(r.active===false?"Inactive":"Active"),description:r.description||""}),
    fromUi:o=>({name:o.name,destination:o.destination||null,duration:o.duration||null,duration_days:Number.parseInt(o.duration,10)||null,price:Number(o.price||0),status:o.status||"Active",active:o.status!=="Inactive",description:o.description||null})},
  hotels: {table:"hotels", singular:"Hotel", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"HTL"),name:r.name||"",city:r.city||"",country:r.country||"",contact:r.contact||r.phone||"",status:r.status||(r.active===false?"Inactive":"Active"),notes:r.notes||""}),
    fromUi:o=>({name:o.name,city:o.city||"Not specified",country:o.country||null,contact:o.contact||null,phone:o.contact||null,status:o.status||"Active",active:o.status!=="Inactive",notes:o.notes||null})},
  flights: {table:"flight_requests", singular:"Flight Request", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"FLT"),customer:r.customer||r.customer_name||"",route:r.route||[r.origin,r.destination].filter(Boolean).join(" → "),date:dateOnly(r.date||r.departure_date),pnr:r.pnr||r.reference_number||"",status:({requested:"Requested",quoted:"Quoted",booked:"Booked",ticketed:"Ticketed",cancelled:"Cancelled"})[String(r.status||"requested").toLowerCase()]||r.status||"Requested",notes:r.notes||""}),
    fromUi:o=>({customer:o.customer||null,route:o.route||null,date:o.date||null,departure_date:o.date||null,pnr:o.pnr||null,reference_number:o.pnr||null,status:({requested:"requested",quoted:"quoted",booked:"booked",ticketed:"ticketed",cancelled:"cancelled"})[String(o.status||"Requested").trim().toLowerCase()]||"requested",notes:o.notes||null,passengers:1})},
  transport: {table:"transport_requests", singular:"Transport Request", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"TR"),customer:r.customer||r.customer_name||"",vehicle:r.vehicle||r.vehicle_type||"",date:dateOnly(r.date||r.pickup_at),driver:r.driver||"",status:({requested:"Requested",confirmed:"Confirmed",completed:"Completed",cancelled:"Cancelled"})[String(r.status||"requested").toLowerCase()]||r.status||"Requested",notes:r.notes||""}),
    fromUi:o=>({customer:o.customer||null,vehicle:o.vehicle||null,vehicle_type:o.vehicle||null,date:o.date||null,pickup_at:o.date||null,driver:o.driver||null,status:({"Requested":"requested","Confirmed":"confirmed","Completed":"completed","Cancelled":"cancelled"})[o.status]||"requested",notes:o.notes||null,passengers:1})},
  visas: {table:"visa_cases", singular:"Visa Application", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"VISA"),applicant:r.applicant||r.passport_name||r.applicant_name||"",country:r.country||"",type:r.type||r.visa_type||"",submitted:dateOnly(r.submitted||r.created_at),status:({"not_started":"Documents needed","in_progress":"In progress","submitted":"Submitted","approved":"Approved","rejected":"Rejected"})[String(r.application_status||"not_started").toLowerCase()]||r.status||"Documents needed",notes:r.notes||r.document_notes||""}),
    fromUi:o=>({applicant:o.applicant||"Unknown",passport_name:o.applicant||"Unknown",country:o.country||null,type:o.type||null,submitted:o.submitted||null,status:o.status||"Documents needed",application_status:({"Documents needed":"not_started","In progress":"in_progress","Submitted":"submitted","Approved":"approved","Rejected":"rejected"})[o.status]||"not_started",notes:o.notes||null})},
  tours: {table:"tours", singular:"Tour", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"TOUR"),name:r.name||"",destination:r.destination||"",date:dateOnly(r.start_date),capacity:r.capacity||0,status:r.status||"Planned",description:r.description||""}),
    fromUi:o=>({name:o.name,destination:o.destination||null,start_date:o.date||null,capacity:Number(o.capacity||0),status:o.status||"Planned",description:o.description||null})},
  payments: {table:"payments", singular:"Payment", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"PAY"),reference:r.reference_number||r.reference||"",customer:r.customer_id||"",customerName:r.customer_display||r.customer||"",invoice:r.invoice_id||"",invoiceName:r.invoice_display||"",booking:r.booking_id||"",bookingName:r.booking_display||"",amount:Number(r.amount||0),currency:r.currency||"PKR",method:r.payment_method||"",date:dateOnly(r.payment_date||r.due),status:({pending:"Pending",verified:"Verified",rejected:"Rejected",refunded:"Refunded"})[String(r.status||"pending").toLowerCase()]||r.status||"Pending",notes:r.notes||""}),
    fromUi:o=>({invoice_id:o.invoice||null,customer_id:o.customer||null,booking_id:o.booking||null,reference_number:o.reference||null,reference:o.reference||null,amount:Number(o.amount||0),currency:o.currency||"PKR",payment_method:o.method||null,payment_date:o.date||undefined,due:o.date||null,status:({"Pending":"pending","Verified":"verified","Rejected":"rejected","Refunded":"refunded"})[o.status]||"pending",notes:o.notes||null,recorded_by:currentSession?.user?.id})},

  quotations: {table:"quotations", singular:"Quotation", order:"created_at",
    toUi:r=>({id:r.id,code:r.quotation_number,customer:r.customer_id||"",customerName:r.customer_display||"",booking:r.booking_id||"",bookingName:r.booking_display||"",issue:dateOnly(r.issue_date),valid:dateOnly(r.valid_until),status:r.status||"draft",currency:r.currency||"PKR",subtotal:Number(r.subtotal||0),discount:Number(r.discount||0),tax:Number(r.tax||0),total:Number(r.total||0),notes:r.notes||""}),
    fromUi:o=>({customer_id:o.customer||null,booking_id:o.booking||null,issue_date:o.issue||undefined,valid_until:o.valid||null,status:o.status||"draft",currency:o.currency||"PKR",subtotal:Number(o.subtotal||0),discount:Number(o.discount||0),tax:Number(o.tax||0),total:Number(o.total||0),notes:o.notes||null,created_by:currentSession?.user?.id})},
  invoices: {table:"invoices", singular:"Invoice", order:"created_at",
    toUi:r=>({id:r.id,code:r.invoice_number,customer:r.customer_id||"",customerName:r.customer_display||"",booking:r.booking_id||"",bookingName:r.booking_display||"",issue:dateOnly(r.issue_date),due:dateOnly(r.due_date),status:r.status||"draft",currency:r.currency||"PKR",subtotal:Number(r.subtotal||0),discount:Number(r.discount||0),tax:Number(r.tax||0),total:Number(r.total||0),paid:Number(r.paid_amount||0),notes:r.notes||""}),
    fromUi:o=>({customer_id:o.customer||null,booking_id:o.booking||null,issue_date:o.issue||undefined,due_date:o.due||null,status:o.status||"draft",currency:o.currency||"PKR",subtotal:Number(o.subtotal||0),discount:Number(o.discount||0),tax:Number(o.tax||0),total:Number(o.total||0),paid_amount:Number(o.paid||0),notes:o.notes||null,created_by:currentSession?.user?.id})},

  "quotation-items": {table:"quotation_items", singular:"Quotation Item", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"QTI"),parent:r.quotation_id||"",parentName:r.parent_display||"",description:r.description||"",quantity:Number(r.quantity||1),unit_price:Number(r.unit_price||0),line_total:Number(r.line_total||0)}),
    fromUi:o=>({quotation_id:o.parent,description:o.description,quantity:Number(o.quantity||1),unit_price:Number(o.unit_price||0),line_total:Number(o.quantity||1)*Number(o.unit_price||0)})},
  "invoice-items": {table:"invoice_items", singular:"Invoice Item", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"INI"),parent:r.invoice_id||"",parentName:r.parent_display||"",description:r.description||"",quantity:Number(r.quantity||1),unit_price:Number(r.unit_price||0),line_total:Number(r.line_total||0)}),
    fromUi:o=>({invoice_id:o.parent,description:o.description,quantity:Number(o.quantity||1),unit_price:Number(o.unit_price||0),line_total:Number(o.quantity||1)*Number(o.unit_price||0)})},
  expenses: {table:"expenses", singular:"Expense", order:"expense_date",
    toUi:r=>({id:r.id,code:r.expense_number,category:r.category||"General",description:r.description||"",supplier:r.supplier_id||"",supplierName:r.supplier_display||"",booking:r.booking_id||"",bookingName:r.booking_display||"",amount:Number(r.amount||0),currency:r.currency||"PKR",date:dateOnly(r.expense_date),method:r.payment_method||"",reference:r.reference_number||"",status:r.status||"paid",notes:r.notes||""}),
    fromUi:o=>({category:o.category||"General",description:o.description,supplier_id:o.supplier||null,booking_id:o.booking||null,amount:Number(o.amount||0),currency:o.currency||"PKR",expense_date:o.date||undefined,payment_method:o.method||null,reference_number:o.reference||null,status:o.status||"paid",notes:o.notes||null,created_by:currentSession?.user?.id})},
  suppliers: {table:"suppliers", singular:"Supplier", order:"created_at",
    toUi:r=>({id:r.id,code:r.supplier_code,name:r.name||"",contact:r.contact_person||"",phone:r.phone||"",email:r.email||"",country:r.country||"",service:r.service_type||"",status:r.status||"Active",notes:r.notes||""}),
    fromUi:o=>({name:o.name,contact_person:o.contact||null,phone:o.phone||null,email:o.email||null,country:o.country||null,service_type:o.service||null,status:o.status||"Active",notes:o.notes||null,created_by:currentSession?.user?.id})},
  "supplier-transactions": {table:"supplier_transactions", singular:"Supplier Transaction", order:"transaction_date",
    toUi:r=>({id:r.id,code:shortId(r.id,"STX"),supplier:r.supplier_id||"",supplierName:r.supplier_display||"",booking:r.booking_id||"",bookingName:r.booking_display||"",type:r.type||r.transaction_type||"payable",amount:Number(r.amount||0),currency:r.currency||"PKR",date:dateOnly(r.transaction_date),reference:r.reference_number||"",notes:r.notes||""}),
    fromUi:o=>({supplier_id:o.supplier,booking_id:o.booking||null,transaction_type:o.type||"bill",amount:Number(o.amount||0),currency:o.currency||"PKR",transaction_date:o.date||undefined,reference_number:o.reference||null,notes:o.notes||null,created_by:currentSession?.user?.id})},
  staff: {table:"profiles", singular:"Staff Member", order:"created_at",
    toUi:r=>({id:r.id,name:r.full_name||r.name||"",email:r.email||"",role:String(r.role||"staff").replace("_"," ").replace(/\b\w/g,m=>m.toUpperCase()),lastactive:dateOnly(r.lastactive||r.created_at),status:r.active===false||String(r.status||"").toLowerCase()==="inactive"?"Inactive":"Active"}),
    fromUi:o=>({full_name:o.name,role:String(o.role||"staff").toLowerCase().replace(/\s+/g,"_"),active:o.status!=="Inactive",status:o.status||"Active"})},
  "website-content": {table:"website_content", singular:"Content Item", order:"updated_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"WEB"),page:r.page_key||r.page||"home",title:r.title||"",content:r.content||"",updated:dateOnly(r.updated_at||r.updated),by:r.updated_by||r.by||"",status:r.status||"Draft"}),
    fromUi:o=>({page_key:o.page||"home",page:o.page||"home",title:o.title,content:o.content||null,status:o.status||"Draft"})}
};
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateOnly=v=>v?String(v).slice(0,10):"";
const shortId=(id,prefix)=>id?prefix+"-"+String(id).replaceAll("-","").slice(0,8).toUpperCase():"";
let currentSession=null,currentProfile=null,currentData=[],pageConfig=null;

function toast(msg,error=false){
  const t=$("#toast"); if(!t)return;
  t.textContent=msg; t.classList.add("show");
  if(error)t.style.background="#b42318";
  setTimeout(()=>{t.classList.remove("show");t.style.background=""},3200);
}
function role(){return String(currentProfile?.role||"").toLowerCase()}
function canAccessPage(page){
  if(role()==="admin")return true;
  if(role()==="staff")return page!=="staff" && !["payments","quotations","quotation-items","invoices","invoice-items","expenses","suppliers","supplier-transactions"].includes(page);
  if(role()==="accounts")return ["dashboard","overview","payments","quotations","quotation-items","invoices","invoice-items","expenses","suppliers","supplier-transactions","reports"].includes(page);
  return false;
}
function canWrite(page){
  const currentRole=role();
  if(page==="staff") return currentRole==="admin";
  if(["customers","inquiries","bookings","packages","hotels","flights","transport","visas","tours","website-content"].includes(page)) return ["admin","staff"].includes(currentRole);
  if(["payments","quotations","quotation-items","invoices","invoice-items","expenses","suppliers","supplier-transactions"].includes(page)) return ["admin","accounts"].includes(currentRole);
  return false;
}
function canDelete(page){return role()==="admin" && page!=="staff"}
function setConnectionUI(){
  const name=currentProfile?.full_name||currentSession?.user?.email||"CRM User";
  const roleText=(currentProfile?.role||"staff").replace("_"," ");
  $$(".user-chip").forEach(chip=>{
    const strong=chip.querySelector("strong"); const small=chip.querySelector("small"); const avatar=chip.querySelector(".avatar");
    if(strong)strong.textContent=name; if(small)small.textContent=`Supabase connected · ${roleText}`; if(avatar)avatar.textContent=name.trim().charAt(0).toUpperCase()||"M";
  });
  $(".sidebar-bottom").forEach(el=>el.innerHTML=`CRM Workspace<br><span>Supabase connected · ${esc(roleText)}</span>`);
  $(".nav a[data-page]").forEach(link=>{link.hidden=!canAccessPage(link.dataset.page);});
}
async function enforceLogin(){
  if(!supabaseClient){location.replace("crm-login.html");return false}
  if(document.body.dataset.page==="login")return true;
  const {data:{session},error}=await supabaseClient.auth.getSession();
  if(error||!session){location.replace("crm-login.html");return false}
  const {data:profile,error:profileError}=await supabaseClient.from("profiles").select("id,full_name,role,active").eq("id",session.user.id).maybeSingle();
  if(profileError){await supabaseClient.auth.signOut();location.replace("crm-login.html?error=profile");return false}
  if(!profile||profile.active===false){await supabaseClient.auth.signOut();location.replace("crm-login.html");return false}
  currentSession=session; currentProfile=profile;
  if(!canAccessPage(document.body.dataset.page)){location.replace("dashboard.html?access=denied");return false}
  setConnectionUI(); return true;
}
async function initLogin(){
  const form=$("#login-form"), resetForm=$("#reset-form"), newPasswordForm=$("#new-password-form");
  if(!form)return;
  const show=which=>{form.hidden=which!=="login";if(resetForm)resetForm.hidden=which!=="reset";if(newPasswordForm)newPasswordForm.hidden=which!=="password"};
  $("#forgot-password")?.addEventListener("click",e=>{e.preventDefault();$("#reset-email").value=$("#email").value.trim();$("#reset-message").textContent="";show("reset")});
  $("#back-login")?.addEventListener("click",e=>{e.preventDefault();show("login")});
  form.addEventListener("submit",async e=>{
    e.preventDefault();const email=$("#email").value.trim(),password=$("#password").value;
    if(!email||!password){toast("Enter your email and password.",true);return}
    const b=form.querySelector('button[type="submit"]');if(b)b.disabled=true;
    const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
    if(b)b.disabled=false;if(error){toast(error.message||"Login failed.",true);return}
    if(!data.user){toast("Login failed. Please try again.",true);return}
    const {data:profile,error:pe}=await supabaseClient.from("profiles").select("id,full_name,role,active").eq("id",data.user.id).maybeSingle();
    if(pe){await supabaseClient.auth.signOut();toast(`CRM profile lookup failed: ${pe.message||"Unable to read profile."}`,true);return}
    if(!profile){await supabaseClient.auth.signOut();toast("Your CRM profile is not configured. Contact the administrator.",true);return}
    if(profile.active===false){await supabaseClient.auth.signOut();toast("Your CRM account is inactive.",true);return}
    location.replace("dashboard.html");
  });
  resetForm?.addEventListener("submit",async e=>{
    e.preventDefault();const email=$("#reset-email").value.trim(),msg=$("#reset-message");msg.textContent="";
    if(!email){msg.textContent="Enter your email address.";return}
    const b=resetForm.querySelector('button[type="submit"]');if(b){b.disabled=true;b.textContent="Sending..."}
    const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
    if(b){b.disabled=false;b.textContent="Send Password Reset Email"}
    msg.textContent=error?(error.message||"Unable to send reset email."):"Password reset email sent. Check your inbox and open the reset link.";
  });
  newPasswordForm?.addEventListener("submit",async e=>{
    e.preventDefault();const password=$("#new-password").value,confirm=$("#confirm-password").value,msg=$("#new-password-message");msg.textContent="";
    if(password.length<6){msg.textContent="Password must be at least 6 characters.";return}
    if(password!==confirm){msg.textContent="Passwords do not match.";return}
    const b=newPasswordForm.querySelector('button[type="submit"]');if(b){b.disabled=true;b.textContent="Updating..."}
    const {error}=await supabaseClient.auth.updateUser({password});
    if(b){b.disabled=false;b.textContent="Update Password"}
    msg.textContent=error?(error.message||"Unable to update password."):"Password updated successfully.";
    if(!error){await supabaseClient.auth.signOut();setTimeout(()=>show("login"),1200)}
  });
  supabaseClient.auth.onAuthStateChange(event=>{if(event==="PASSWORD_RECOVERY")show("password")});
  if(new URLSearchParams(location.hash.replace(/^#/,"")).get("type")==="recovery")show("password");
}
function setupMeeqanAppShell(){
 const page=document.body.dataset.page||"dashboard",topLeft=$(".topbar-left");
 if(topLeft){
  if(!topLeft.querySelector(".brand")){const brand=document.createElement("a");brand.className="brand topbar-brand";brand.href="dashboard.html";brand.innerHTML='<span class="brand-mark">M</span><span><strong>MEEQAN</strong><small>TRAVEL & TOURS</small></span>';topLeft.prepend(brand);}
  if(!$("#app-shell-actions")){const actions=document.createElement("div");actions.id="app-shell-actions";actions.className="topbar-shell-actions";actions.innerHTML='<button type="button" class="shell-action" id="back-to-apps">← Apps</button>';topLeft.appendChild(actions);$("#back-to-apps")?.addEventListener("click",()=>{if(page!=="dashboard")location.href="dashboard.html";});}
 }
 document.querySelectorAll(".sidebar,.mobile-overlay,.menu-toggle").forEach(el=>el.remove());
 if(page==="dashboard"){
  const content=$(".content");if(!content)return;
  content.innerHTML='<section class="dashboard-overview"><div class="dashboard-welcome"><div><div class="eyebrow">MEEQAN TRAVEL & TOURS · LIVE OVERVIEW</div><h1>Business Dashboard</h1><p>Your operations at a glance. Live data from your Meeqan CRM.</p></div><span class="live-pill"><i></i> LIVE DATABASE</span></div><section class="grid stats" id="dashboard-stats"><article class="stat stat-glow"><strong>…</strong><small>Loading live data</small></article></section><section class="analytics-grid"><article class="analytics-panel"><div class="analytics-head"><span>Business Activity</span><small>Live database overview</small></div><div class="activity-bars" id="activity-bars"></div></article><article class="analytics-panel"><div class="analytics-head"><span>Quick Health</span><small>Current</small></div><div class="quick-health" id="quick-health"></div></article></section></section><section class="launcher-screen" id="meeqan-app-launcher"><div class="launcher-heading"><div><div class="eyebrow">WORKSPACE</div><h2>Management Center</h2><p>Choose an app to open its complete workspace.</p></div><span class="launcher-count" id="launcher-count"></span></div><div class="launcher-grid" id="launcher-grid"></div></section>';
  const icons={overview:"▥",notifications:"♢",customers:"♙",inquiries:"✉",bookings:"▣",packages:"◇",hotels:"⌂",flights:"✈",transport:"⇄",visas:"▤",tours:"◎",payments:"＄",quotations:"▧","quotation-items":"☷",invoices:"▤","invoice-items":"☷",expenses:"↘",suppliers:"♙","supplier-transactions":"⇄",staff:"♧",reports:"▤","website-content":"▧",settings:"⚙"};
  const availableModules=CRM.modules.filter(([id])=>canAccessPage(id));const grid=$("#launcher-grid");if(grid)grid.innerHTML=availableModules.map(([id,label],i)=>'<a class="launcher-tile" href="'+(id==="overview"?"overview.html":id+".html")+'" aria-label="Open '+label+'"><span class="launcher-icon icon-tone-'+(i%6)+'">'+(icons[id]||"▦")+'</span><strong>'+label+'</strong></a>').join("");if($("#launcher-count"))$("#launcher-count").textContent=availableModules.length+" APPS";
 }
}
function applyMeeqanBackground(){const content=$(".content");if(content){content.style.backgroundImage="none";content.classList.remove("crm-content-backdrop");}}
async function loadRows(page){
  const cfg=PAGE_MAP[page]; if(!cfg)return [];
  const {data,error}=await supabaseClient.from(cfg.table).select("*");
  if(error)throw error;
  let sourceRows=data||[];
  if(["payments","quotations","quotation-items","invoices","invoice-items","expenses","supplier-transactions"].includes(page)){
    const [customers,suppliers,bookings]=await Promise.all([
      supabaseClient.from("customers").select("id,full_name,name"),
      supabaseClient.from("suppliers").select("id,name"),
      supabaseClient.from("bookings").select("id,booking_number,customer")
    ]);
    if(customers.error||suppliers.error||bookings.error)throw customers.error||suppliers.error||bookings.error;
    const [quotations,invoices]=await Promise.all([
      ["quotation-items"].includes(page)?supabaseClient.from("quotations").select("id,quotation_number"):Promise.resolve({data:[],error:null}),
      ["invoice-items","payments"].includes(page)?supabaseClient.from("invoices").select("id,invoice_number"):Promise.resolve({data:[],error:null})
    ]);
    if(quotations.error||invoices.error)throw quotations.error||invoices.error;
    const cm=new Map((customers.data||[]).map(x=>[x.id,x.full_name||x.name||"Customer"]));
    const sm=new Map((suppliers.data||[]).map(x=>[x.id,x.name||"Supplier"]));
    const bm=new Map((bookings.data||[]).map(x=>[x.id,x.booking_number||x.customer||"Booking"]));
    const qm=new Map((quotations.data||[]).map(x=>[x.id,x.quotation_number||"Quotation"]));
    const im=new Map((invoices.data||[]).map(x=>[x.id,x.invoice_number||"Invoice"]));
    sourceRows=sourceRows.map(x=>({...x,customer_display:cm.get(x.customer_id)||x.customer||"",supplier_display:sm.get(x.supplier_id)||"",booking_display:bm.get(x.booking_id)||"",parent_display:page==="quotation-items"?(qm.get(x.quotation_id)||""):(im.get(x.invoice_id)||""),invoice_display:im.get(x.invoice_id)||""}));
  }
  const rows=sourceRows.slice().sort((a,b)=>{
    const av=a?.[cfg.order]||a?.updated_at||a?.created_at||"";
    const bv=b?.[cfg.order]||b?.updated_at||b?.created_at||"";
    return String(bv).localeCompare(String(av));
  });
  return rows.map(cfg.toUi);
}
function renderTable(data){
  const cfg=PAGE_CONFIG;if(!cfg)return;
  const q=($("#search")?.value||"").toLowerCase();
  const rows=data.filter(r=>Object.values(r).join(" ").toLowerCase().includes(q));
  const tbody=$("#data-rows");if(!tbody)return;
  tbody.innerHTML=rows.map(row=>`<tr>${cfg.keys.map(k=>{
    let val=row[k]??"—";
    if(k==="status")return `<td><span class="status ${esc(String(val).toLowerCase().replaceAll(" ","-"))}">${esc(val)}</span></td>`;
    if(k==="amount"||k==="price")return `<td>${esc(Number(val||0).toLocaleString("en-PK"))}</td>`;
    return `<td>${esc(val)}</td>`;
  }).join("")}<td>${canWrite(document.body.dataset.page)?`<button class="btn" data-edit="${esc(row.id)}">Edit</button>`:""} ${canDelete(document.body.dataset.page)?`<button class="btn danger" data-delete="${esc(row.id)}">Delete</button>`:""}</td></tr>`).join("")||`<tr><td colspan="${cfg.keys.length+1}" class="empty">No records found.</td></tr>`;
  if($("#record-count"))$("#record-count").textContent=`${rows.length} record${rows.length===1?"":"s"}`;
}
async function openForm(row={}){
  const cfg=PAGE_CONFIG;if(!cfg)return;
  const modal=$("#record-modal"); if(!modal)return;
  $("#record-id").value=row.id||"";$("#modal-title").textContent=pageConfig?.table==="profiles"?(row.id?"Edit Staff Member":"Invite Staff Member"):(row.id?"Edit "+cfg.singular:"Add "+cfg.singular);
  const fields=$("#form-fields");
  const formFields=document.body.dataset.page==="staff" ? (row.id ? cfg.fields.filter(f=>f.key!=="email") : cfg.fields.filter(f=>f.key!=="status")) : cfg.fields;
  const choices=async type=>{
    const defs={
      customer:{table:"customers",value:"id",label:r=>r.full_name||r.name||r.email||"Customer"},
      supplier:{table:"suppliers",value:"id",label:r=>r.name||"Supplier"},
      booking:{table:"bookings",value:"id",label:r=>r.booking_number||r.customer||"Booking"},
      quotation:{table:"quotations",value:"id",label:r=>r.quotation_number||"Quotation"},
      invoice:{table:"invoices",value:"id",label:r=>r.invoice_number||"Invoice"}
    };
    const d=defs[type];if(!d)return [];
    const {data,error}=await supabaseClient.from(d.table).select("*").limit(300);
    if(error)throw error;
    return (data||[]).map(r=>({value:r[d.value],label:d.label(r)}));
  };
  try{
    const parts=await Promise.all(formFields.map(async f=>{
      const val=row[f.key]??"";
      if(f.type==="select")return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><select id="f-${f.key}" name="${f.key}" ${f.required?"required":""}>${f.options.map(o=>`<option value="${esc(o)}" ${String(val||f.options[0])===o?"selected":""}>${esc(o)}</option>`).join("")}</select></div>`;
      if(["customer","supplier","booking","quotation","invoice"].includes(f.type)){
        const opts=await choices(f.type);
        return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><select id="f-${f.key}" name="${f.key}" ${f.required?"required":""}><option value="">— Not linked —</option>${opts.map(o=>`<option value="${esc(o.value)}" ${String(val)===String(o.value)?"selected":""}>${esc(o.label)}</option>`).join("")}</select></div>`;
      }
      if(f.type==="textarea")return `<div class="field full"><label for="f-${f.key}">${esc(f.label)}</label><textarea id="f-${f.key}" name="${f.key}" rows="3">${esc(val)}</textarea></div>`;
      return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><input id="f-${f.key}" name="${f.key}" type="${f.type}" value="${esc(val)}" ${f.required?"required":""} ${f.readonly?"readonly":""} ${f.type==="number"?`min="${f.min??0}" step="${f.step??"0.01"}"`:""}></div>`;
    }));
    fields.innerHTML=parts.join("");
    const invoiceSelect=fields.querySelector('[name="invoice"]');
    invoiceSelect?.addEventListener("change",async()=>{
      if(!invoiceSelect.value)return;
      const {data,error}=await supabaseClient.from("invoices").select("customer_id,booking_id,currency").eq("id",invoiceSelect.value).maybeSingle();
      if(error||!data){toast(error?.message||"Unable to load invoice details.",true);return;}
      const customerSelect=fields.querySelector('[name="customer"]');
      const bookingSelect=fields.querySelector('[name="booking"]');
      const currencySelect=fields.querySelector('[name="currency"]');
      if(customerSelect)customerSelect.value=data.customer_id||"";
      if(bookingSelect)bookingSelect.value=data.booking_id||"";
      if(currencySelect)currencySelect.value=data.currency||"PKR";
    });
    modal.classList.add("open");modal.setAttribute("aria-hidden","false");
  }catch(error){toast("Unable to load linked records: "+(error.message||"Please retry"),true)}
}
function closeForm(){$("#record-modal")?.classList.remove("open");$("#record-modal")?.setAttribute("aria-hidden","true")}
async function writeWithSchemaFallback(builderFactory,payload){
  let working={...payload};
  for(let attempt=0;attempt<12;attempt++){
    let result;
    try{result=await builderFactory(working)}catch(error){return {error,data:null}}
    const {data,error}=result||{};
    if(!error)return {error:null,data};
    const msg=String(error.message||"");
    const m=msg.match(/column\s+[\"']?([A-Za-z0-9_]+)[\"']?\s+does not exist/i)
      || msg.match(/Could not find the ['"]([A-Za-z0-9_]+)['"] column of ['"][A-Za-z0-9_]+['"] in the schema cache/i);
    if(!m || !(m[1] in working))return {error,data:null};
    delete working[m[1]];
  }
  return {error:new Error("Unable to save record because the Supabase table schema could not be reconciled."),data:null};
}
async function initCrud(){
  const page=document.body.dataset.page; const cfg=PAGE_MAP[page]; if(!cfg)return;
  pageConfig=cfg;
  try{currentData=await loadRows(page);renderTable(currentData)}catch(e){toast(e.message||"Unable to load records from Supabase.",true);renderTable([])}
  $("#search")?.addEventListener("input",()=>renderTable(currentData));
  $("#add-record")?.addEventListener("click",()=>{if(canWrite(page))openForm()});
  $("#record-form")?.addEventListener("submit",async e=>{
    e.preventDefault(); if(!canWrite(page)){toast("Your role does not have permission for this action.",true);return}
    const id=$("#record-id").value; const ui={};
    const formFields=page==="staff" ? (id ? PAGE_CONFIG.fields.filter(f=>f.key!=="email") : PAGE_CONFIG.fields.filter(f=>f.key!=="status")) : PAGE_CONFIG.fields;
    formFields.forEach(f=>{const el=$(`[name="${f.key}"]`,e.currentTarget);ui[f.key]=el?el.value.trim():""});
    if(page==="staff" && !id){
      const requestedRole=String(ui.role||"Staff").toLowerCase();
      if(!["staff","accounts"].includes(requestedRole)){toast("Only Staff or Accounts can be invited here.",true);return}
      const {data,error}=await supabaseClient.functions.invoke("invite-crm-staff",{body:{email:ui.email,full_name:ui.name,role:requestedRole}});
      if(error || data?.error){toast(data?.error||error?.message||"Unable to send staff invitation.",true);return}
      toast("Staff invitation sent. Ask them to check their email.");
      closeForm();currentData=await loadRows(page);renderTable(currentData);return;
    }
    let payload=cfg.fromUi(ui);
    if(page==="invoices" && Number(ui.paid||0)>Number(ui.total||0)){toast("Paid amount cannot exceed invoice total.",true);return;}
    if(page==="payments" && !ui.customer && !ui.booking && !ui.invoice){toast("Link this payment to an invoice, customer or booking before saving.",true);return;}
    if(!id && page==="customers")payload.created_by=currentSession.user.id;
    if(!id && page==="bookings")payload.created_by=currentSession.user.id;
    if(!id && page==="inquiries" && role()!=="read_only")payload.assigned_to=currentSession.user.id;
    if(!id && page==="website-content")payload.updated_by=currentSession.user.id;
    if(id && page==="website-content")payload.updated_by=currentSession.user.id;
    const result=await writeWithSchemaFallback(working=>id
      ? supabaseClient.from(cfg.table).update(working).eq("id",id).select("id")
      : supabaseClient.from(cfg.table).insert(working).select("id"), payload);
    const {error,data}=result;
    if(error){toast(error.message||"Save failed.",true);return}
    if(!data?.length){toast("Supabase did not confirm a saved record. Refresh and try again.",true);return}
    toast(id?"Record updated successfully.":"Record added successfully.");
    closeForm();currentData=await loadRows(page);renderTable(currentData);
  });
  $("#data-rows")?.addEventListener("click",async e=>{
    const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
    if(edit){const row=currentData.find(r=>r.id===edit.dataset.edit);if(row){if(page==="staff" && row.role==="Admin"){toast("The Admin owner profile is protected.",true);return}openForm(row)}}
    if(del && canDelete(page) && confirm("Delete this record?")){
      const {data,error}=await supabaseClient.from(cfg.table).delete().eq("id",del.dataset.delete).select("id");
      if(error){toast(error.message||"Delete failed.",true);return}
      if(!data?.length){toast("Supabase did not confirm the record was deleted.",true);return}
      toast("Record deleted.");currentData=await loadRows(page);renderTable(currentData);
    }
  });
  $("#export-csv")?.addEventListener("click",()=>{
    const csv=[PAGE_CONFIG.headers.join(","),...currentData.map(r=>PAGE_CONFIG.keys.map(k=>`"${String(r[k]??"").replaceAll('"','""')}"`).join(","))].join("\r\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`${page}.csv`;a.click();URL.revokeObjectURL(a.href);
  });
  $("#cancel-form")?.addEventListener("click",closeForm);$("#close-modal")?.addEventListener("click",closeForm);
  $("#record-modal")?.addEventListener("click",e=>{if(e.target.id==="record-modal")closeForm()});
  if(!canWrite(page))$("#add-record")?.setAttribute("disabled","true");
}
async function initDashboard(){
 const resources=[["inquiries","Leads","✉"],["customers","Customers","♙"],["bookings","Bookings","▣"],["packages","Packages","◇"],["hotels","Hotels","⌂"],["flight_requests","Flights","✈"],["transport_requests","Transport","⇄"],["visa_cases","Visas","▤"]];
 const box=$("#dashboard-stats"),activity=$("#activity-bars"),health=$("#quick-health");
 // Render visible chart structure immediately; live Supabase totals fill it as soon as available.
 const renderActivity=counts=>{
  const max=Math.max(1,...counts);
  if(activity)activity.innerHTML=resources.map((r,i)=>{const n=counts[i]||0,h=Math.max(12,Math.round(n/max*100));return '<div class="activity-item"><div class="activity-bar-wrap"><span class="activity-bar bar-'+(i%6)+'" style="height:'+h+'%"></span></div><small>'+r[1]+'</small><b>'+n+'</b></div>';}).join("");
 };
 const renderHealth=(customers,staff)=>{
  if(health)health.innerHTML='<div class="health-ring ring-cyan" style="--ring:'+Math.max(12,Math.min(100,customers*10))+'%"><div><strong>'+customers+'</strong><small>Customers</small><em>LIVE</em></div></div><div class="health-ring ring-orange" style="--ring:'+Math.max(12,Math.min(100,staff*10))+'%"><div><strong>'+staff+'</strong><small>Staff</small><em>LIVE</em></div></div>';
 };
 renderActivity(resources.map(()=>0));renderHealth(0,0);
 const statsLabels=[["Total Leads","All incoming inquiries","✉"],["New Leads","Awaiting first contact","NEW"],["Customers","Customer records","♙"],["Staff","CRM team profiles","♧"],["Bookings","Travel reservations","▣"],["Packages","Travel packages","◇"],["Pending Payments","Awaiting verification","＄"],["Visa Cases","Visa applications","▤"]];
 if(box)box.innerHTML=statsLabels.map((s,i)=>'<article class="stat stat-glow glow-'+(i%4)+'"><div class="stat-top"><span>'+s[0]+'</span><span class="stat-icon">'+s[2]+'</span></div><strong>…</strong><small>'+s[1]+'</small></article>').join("");
 const count=async(table,query)=>{try{let q=supabaseClient.from(table).select("id",{count:"exact",head:true});if(query)q=query(q);const r=await q;return {count:r.count??0,error:r.error||null};}catch(e){return {count:0,error:e};}};
 const tasks=resources.map(r=>count(r[0]));
 const extraTasks=[count("inquiries",q=>q.eq("status","new")),count("payments",q=>q.eq("status","pending")),count("profiles",q=>q.eq("active",true).in("role",["staff","accounts"]))];
 const [results,extras]=await Promise.all([Promise.all(tasks),Promise.all(extraTasks)]);
 const counts=results.map(x=>x.count),newLeads=extras[0].count,pending=extras[1].count,staff=extras[2].count,customers=counts[1]||0;
 renderActivity(counts);renderHealth(customers,staff);
 const values=[counts[0],newLeads,customers,staff,counts[2],counts[3],pending,counts[7]];
 if(box)box.innerHTML=statsLabels.map((s,i)=>'<article class="stat stat-glow glow-'+(i%4)+'"><div class="stat-top"><span>'+s[0]+'</span><span class="stat-icon">'+s[2]+'</span></div><strong>'+values[i]+'</strong><small>'+s[1]+'</small></article>').join("");
 if([...results,...extras].some(x=>x.error))toast("Some dashboard totals could not be loaded. Showing available data; check CRM table permissions.",true);
}
function startDashboardAutoRefresh(){
  if(!["overview","dashboard"].includes(document.body.dataset.page))return;
  const refresh=()=>{if(document.visibilityState==="visible")initDashboard().catch(e=>toast(e.message||"Dashboard refresh failed.",true));};
  window.addEventListener("focus",refresh);
  document.addEventListener("visibilitychange",refresh);
  setInterval(refresh,10000);
}
async function initNotifications(){
  const {data,error}=await supabaseClient.from("notifications").select("*").limit(50);
  const panel=$(".panel");if(!panel)return;
  if(error){toast(error.message||"Unable to load notifications.",true);return}
  panel.innerHTML=`<div class="panel-head"><h3>Notification center</h3><span class="muted">${data?.length||0} notification${(data?.length||0)===1?"":"s"}</span></div>`;
  if(!data?.length){panel.insertAdjacentHTML("beforeend",`<div class="empty">No notifications right now. New bookings, payments, visa updates, and follow-up reminders will appear here.</div>`);return}
  const list=document.createElement("div");list.className="list";
  list.innerHTML=data.map(n=>`<div class="list-item"><span><strong>${esc(n.title)}</strong><small>${esc(n.body||"")} · ${esc(new Date(n.created_at).toLocaleString())}</small></span><span class="status ${n.is_read?"completed":"new"}">${n.is_read?"Read":"New"}</span></div>`).join("");
  panel.appendChild(list);
  const {error:markError}=await supabaseClient.from("notifications").update({is_read:true}).eq("is_read",false);
  if(markError)toast(markError.message||"Notifications loaded, but read status could not be updated.",true);
}
async function initReports(){
  const [payments,bookings,inquiries,visas]=await Promise.all([
    supabaseClient.from("payments").select("*"),
    supabaseClient.from("bookings").select("*"),
    supabaseClient.from("inquiries").select("*"),
    supabaseClient.from("visa_cases").select("*")
  ]);
  const failed=[payments,bookings,inquiries,visas].find(result=>result.error);
  if(failed)throw failed.error;
  const revenue=(payments.data||[]).filter(p=>String(p.status||"").toLowerCase()==="verified").reduce((s,p)=>s+Number(p.amount||0),0);
  const outstanding=(payments.data||[]).filter(p=>String(p.status||"").toLowerCase()==="pending").reduce((s,p)=>s+Number(p.amount||0),0);
  const conversion=(inquiries.data||[]).length?Math.round((inquiries.data||[]).filter(x=>String(x.status||"").toLowerCase()==="confirmed").length/(inquiries.data||[]).length*100):0;
  const visaPipeline=(visas.data||[]).filter(x=>!["approved","rejected"].includes(String(x.application_status||x.status||"not_started").toLowerCase())).length;
  const stats=[["Revenue",`PKR ${revenue.toLocaleString("en-PK")}`,"Live paid payments"],["Bookings",bookings.data?.length||0,"Live booking records"],["Lead conversion",`${conversion}%`,"Converted inquiries"],["Visa pipeline",visaPipeline,"Open visa applications"]];
  const grid=$(".stats");if(grid)grid.innerHTML=stats.map(s=>`<div class="stat"><div class="stat-top">${s[0]}</div><strong>${s[1]}</strong><small>${s[2]}</small></div>`).join("");
  const staffResult=await supabaseClient.from("profiles").select("id",{count:"exact",head:true}).eq("active",true).in("role",["staff","accounts"]);
  if(staffResult.error)throw staffResult.error;
  const panel=$(".panel");if(panel)panel.innerHTML=`<div class="panel-head"><h3>Live business reports</h3><span class="muted">Updated from Supabase</span></div>
  <div class="list">
    <div class="list-item"><span><strong>Bookings by date / service</strong><small>${bookings.data?.length||0} total bookings across ${new Set((bookings.data||[]).map(x=>x.service_type)).size} services</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Revenue and outstanding balances</strong><small>Paid PKR ${revenue.toLocaleString("en-PK")} · Outstanding PKR ${outstanding.toLocaleString("en-PK")}</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Inquiry conversion and follow-ups</strong><small>${(inquiries.data||[]).filter(x=>String(x.status||"").toLowerCase()==="confirmed").length} confirmed · ${(inquiries.data||[]).filter(x=>x.follow_up_at||x.followup).length} with follow-up dates</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Visa application status</strong><small>${visaPipeline} applications currently open</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Staff activity and workload</strong><small>${staffResult.count||0} staff profiles configured</small></span><span class="status completed">Live</span></div>
  </div>`;
}
async function initSettings(){
  const {data,error}=await supabaseClient.from("crm_settings").select("*");
  if(error){toast(error.message||"Unable to load CRM settings.",true);return}
  const settings=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));
  const name=$("#business-name"),email=$("#business-email"),currency=$("#default-currency"),tz=$("#timezone");
  if(name)name.value=settings.business_name?.value??settings.business_name??"Meeqan Travel & Tours";
  if(email)email.value=settings.business_email?.value??settings.business_email??"";
  if(currency)currency.value=settings.default_currency?.value??settings.default_currency??"PKR";
  if(tz)tz.value=settings.timezone?.value??settings.timezone??"Asia/Karachi";
  $("#save-settings")?.addEventListener("click",async()=>{
    if(!["admin","staff"].includes(role())){toast("Only Admin or Staff can save settings.",true);return}
    const rows=[
      {key:"business_name",value:{value:name.value.trim()}},
      {key:"business_email",value:{value:email.value.trim()}},
      {key:"default_currency",value:{value:currency.value}},
      {key:"timezone",value:{value:tz.value}}
    ];
    const result=await writeWithSchemaFallback(working=>supabaseClient.from("crm_settings").upsert(working).select("key"),rows.map(r=>({...r,updated_by:currentSession.user.id})));
    const {error,data}=result;
    if(error){toast(error.message||"Unable to save settings.",true);return}
    if(data?.length!==rows.length){toast("Supabase did not confirm all settings were saved. Please retry.",true);return}
    toast("Settings saved to Supabase.");
  });
  if(!["admin","staff"].includes(role()))$("#save-settings")?.setAttribute("disabled","true");
}
async function initPage(){
  const page=document.body.dataset.page;
  setupLayout();
  if(page==="overview"||page==="dashboard"){const result=await initDashboard();startDashboardAutoRefresh();return result;}
  if(page==="notifications")return initNotifications();
  if(page==="reports")return initReports();
  if(page==="settings")return initSettings();
  return initCrud();
}
(async()=>{if(await enforceLogin()){if(document.body.dataset.page==="login")await initLogin();else{try{await initPage()}catch(e){toast(e.message||"Unable to load CRM.",true)}}}})();function setupLayout(){
 setupMeeqanAppShell();
 $("#logout")?.addEventListener("click",async()=>{await supabaseClient.auth.signOut();location.href="crm-login.html"});
 if($("#today"))$("#today").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",year:"numeric",month:"short",day:"numeric"});
}
async function loadRows(page){
  const cfg=PAGE_MAP[page]; if(!cfg)return [];
  const {data,error}=await supabaseClient.from(cfg.table).select("*");
  if(error)throw error;
  const rows=(data||[]).slice().sort((a,b)=>{
    const av=a?.[cfg.order]||a?.updated_at||a?.created_at||"";
    const bv=b?.[cfg.order]||b?.updated_at||b?.created_at||"";
    return String(bv).localeCompare(String(av));
  });
  return rows.map(cfg.toUi);
}
function renderTable(data){
  const cfg=PAGE_CONFIG;if(!cfg)return;
  const q=($("#search")?.value||"").toLowerCase();
  const rows=data.filter(r=>Object.values(r).join(" ").toLowerCase().includes(q));
  const tbody=$("#data-rows");if(!tbody)return;
  tbody.innerHTML=rows.map(row=>`<tr>${cfg.keys.map(k=>{
    let val=row[k]??"—";
    if(k==="status")return `<td><span class="status ${esc(String(val).toLowerCase().replaceAll(" ","-"))}">${esc(val)}</span></td>`;
    if(k==="amount"||k==="price")return `<td>${esc(Number(val||0).toLocaleString("en-PK"))}</td>`;
    return `<td>${esc(val)}</td>`;
  }).join("")}<td>${canWrite(document.body.dataset.page)?`<button class="btn" data-edit="${esc(row.id)}">Edit</button>`:""} ${canDelete(document.body.dataset.page)?`<button class="btn danger" data-delete="${esc(row.id)}">Delete</button>`:""}</td></tr>`).join("")||`<tr><td colspan="${cfg.keys.length+1}" class="empty">No records found.</td></tr>`;
  if($("#record-count"))$("#record-count").textContent=`${rows.length} record${rows.length===1?"":"s"}`;
}
function openForm(row={}){
  const cfg=PAGE_CONFIG;if(!cfg)return;
  const modal=$("#record-modal"); if(!modal)return;
  $("#record-id").value=row.id||"";$("#modal-title").textContent=pageConfig?.table==="profiles"?(row.id?"Edit Staff Member":"Invite Staff Member"):(row.id?"Edit "+cfg.singular:"Add "+cfg.singular);
  const fields=$("#form-fields");
  const formFields=document.body.dataset.page==="staff" ? (row.id ? cfg.fields.filter(f=>f.key!=="email") : cfg.fields.filter(f=>f.key!=="status")) : cfg.fields;
  fields.innerHTML=formFields.map(f=>{
    const val=row[f.key]??"";
    if(f.type==="select")return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><select id="f-${f.key}" name="${f.key}" ${f.required?"required":""}>${f.options.map(o=>`<option value="${esc(o)}" ${String(val||f.options[0])===o?"selected":""}>${esc(o)}</option>`).join("")}</select></div>`;
    if(f.type==="textarea")return `<div class="field full"><label for="f-${f.key}">${esc(f.label)}</label><textarea id="f-${f.key}" name="${f.key}" rows="3">${esc(val)}</textarea></div>`;
    return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><input id="f-${f.key}" name="${f.key}" type="${f.type}" value="${esc(val)}" ${f.required?"required":""} ${f.type==="number"?`min="${f.min??0}" step="${f.step??"0.01"}"`:""}></div>`;
  }).join("");
  modal.classList.add("open");modal.setAttribute("aria-hidden","false");
}
function closeForm(){$("#record-modal")?.classList.remove("open");$("#record-modal")?.setAttribute("aria-hidden","true")}
async function writeWithSchemaFallback(builderFactory,payload){
  let working={...payload};
  for(let attempt=0;attempt<12;attempt++){
    let result;
    try{result=await builderFactory(working)}catch(error){return {error,data:null}}
    const {data,error}=result||{};
    if(!error)return {error:null,data};
    const msg=String(error.message||"");
    const m=msg.match(/column\s+[\"']?([A-Za-z0-9_]+)[\"']?\s+does not exist/i)
      || msg.match(/Could not find the ['"]([A-Za-z0-9_]+)['"] column of ['"][A-Za-z0-9_]+['"] in the schema cache/i);
    if(!m || !(m[1] in working))return {error,data:null};
    delete working[m[1]];
  }
  return {error:new Error("Unable to save record because the Supabase table schema could not be reconciled."),data:null};
}
async function initCrud(){
  const page=document.body.dataset.page; const cfg=PAGE_MAP[page]; if(!cfg)return;
  pageConfig=cfg;
  try{currentData=await loadRows(page);renderTable(currentData)}catch(e){toast(e.message||"Unable to load records from Supabase.",true);renderTable([])}
  $("#search")?.addEventListener("input",()=>renderTable(currentData));
  $("#add-record")?.addEventListener("click",()=>{if(canWrite(page))openForm()});
  $("#record-form")?.addEventListener("submit",async e=>{
    e.preventDefault(); if(!canWrite(page)){toast("Your role does not have permission for this action.",true);return}
    const id=$("#record-id").value; const ui={};
    const formFields=page==="staff" ? (id ? PAGE_CONFIG.fields.filter(f=>f.key!=="email") : PAGE_CONFIG.fields.filter(f=>f.key!=="status")) : PAGE_CONFIG.fields;
    formFields.forEach(f=>{const el=$(`[name="${f.key}"]`,e.currentTarget);ui[f.key]=el?el.value.trim():""});
    if(page==="staff" && !id){
      const requestedRole=String(ui.role||"Staff").toLowerCase();
      if(!["staff","accounts"].includes(requestedRole)){toast("Only Staff or Accounts can be invited here.",true);return}
      const {data,error}=await supabaseClient.functions.invoke("invite-crm-staff",{body:{email:ui.email,full_name:ui.name,role:requestedRole}});
      if(error || data?.error){toast(data?.error||error?.message||"Unable to send staff invitation.",true);return}
      toast("Staff invitation sent. Ask them to check their email.");
      closeForm();currentData=await loadRows(page);renderTable(currentData);return;
    }
    let payload=cfg.fromUi(ui);
    if(!id && page==="customers")payload.created_by=currentSession.user.id;
    if(!id && page==="bookings")payload.created_by=currentSession.user.id;
    if(!id && page==="inquiries" && role()!=="read_only")payload.assigned_to=currentSession.user.id;
    if(!id && page==="website-content")payload.updated_by=currentSession.user.id;
    if(id && page==="website-content")payload.updated_by=currentSession.user.id;
    const result=await writeWithSchemaFallback(working=>id
      ? supabaseClient.from(cfg.table).update(working).eq("id",id).select("id")
      : supabaseClient.from(cfg.table).insert(working).select("id"), payload);
    const {error,data}=result;
    if(error){toast(error.message||"Save failed.",true);return}
    if(!data?.length){toast("Supabase did not confirm a saved record. Refresh and try again.",true);return}
    toast(id?"Record updated successfully.":"Record added successfully.");
    closeForm();currentData=await loadRows(page);renderTable(currentData);
  });
  $("#data-rows")?.addEventListener("click",async e=>{
    const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
    if(edit){const row=currentData.find(r=>r.id===edit.dataset.edit);if(row){if(page==="staff" && row.role==="Admin"){toast("The Admin owner profile is protected.",true);return}openForm(row)}}
    if(del && canDelete(page) && confirm("Delete this record?")){
      const {data,error}=await supabaseClient.from(cfg.table).delete().eq("id",del.dataset.delete).select("id");
      if(error){toast(error.message||"Delete failed.",true);return}
      if(!data?.length){toast("Supabase did not confirm the record was deleted.",true);return}
      toast("Record deleted.");currentData=await loadRows(page);renderTable(currentData);
    }
  });
  $("#export-csv")?.addEventListener("click",()=>{
    const csv=[PAGE_CONFIG.headers.join(","),...currentData.map(r=>PAGE_CONFIG.keys.map(k=>`"${String(r[k]??"").replaceAll('"','""')}"`).join(","))].join("\r\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`${page}.csv`;a.click();URL.revokeObjectURL(a.href);
  });
  $("#cancel-form")?.addEventListener("click",closeForm);$("#close-modal")?.addEventListener("click",closeForm);
  $("#record-modal")?.addEventListener("click",e=>{if(e.target.id==="record-modal")closeForm()});
  if(!canWrite(page))$("#add-record")?.setAttribute("disabled","true");
}
async function initDashboard(){
  const resources=[
    ["customers","Customers","♙"],["bookings","Bookings","▣"],["inquiries","Inquiries","✉"],
    ["payments","Payments","＄"],["packages","Packages","◇"],["hotels","Hotels","⌂"],
    ["flight_requests","Flights","✈"],["transport_requests","Transport","⇄"],
    ["visa_cases","Visas","▤"],["tours","Tours","◎"]
  ];
  if(role()==="accounts")resources.splice(0,resources.length,["payments","Payments","＄"]);
  const box=$("#dashboard-stats"),activity=$("#activity-bars"),health=$("#quick-health");
  const drawBars=values=>{
    if(!activity)return;
    const max=Math.max(1,...values);
    activity.innerHTML=resources.map(([table,label],i)=>{
      const value=values[i]||0;
      const height=value?Math.max(16,Math.round(value/max*100)):18+(i%4)*13;
      return '<div class="activity-item"><div class="activity-bar-wrap"><span class="activity-bar bar-'+(i%6)+'" style="height:'+height+'%"></span></div><small>'+label+'</small><b>'+value+'</b></div>';
    }).join("");
  };
  const drawHealth=(customers,staff)=>{
    if(!health)return;
    const c=Math.max(14,Math.min(100,customers*10));
    const t=Math.max(14,Math.min(100,staff*10));
    health.innerHTML='<div class="health-ring ring-cyan" style="--ring:'+c+'%"><div><strong>'+customers+'</strong><small>Customers</small><em>LIVE</em></div></div><div class="health-ring ring-orange" style="--ring:'+t+'%"><div><strong>'+staff+'</strong><small>Staff</small><em>LIVE</em></div></div>';
  };
  // Paint the charts immediately so they never remain empty while database requests run.
  drawBars(resources.map(()=>0));drawHealth(0,0);
  if(box)box.innerHTML=resources.map(([table,label,icon])=>'<div class="stat stat-glow"><div class="stat-top"><span>Total '+label+'</span><span class="stat-icon">'+icon+'</span></div><strong>…</strong><small>Loading live data</small></div>').join("");
  const count=async (table,query)=>{
    try{let q=supabaseClient.from(table).select("id",{count:"exact",head:true});if(query)q=query(q);const r=await q;return {count:r.count??0,error:r.error||null};}
    catch(error){return {count:0,error};}
  };
  const [results,staffResult]=await Promise.all([Promise.all(resources.map(([table])=>count(table))),count("profiles",q=>q.eq("active",true).in("role",["staff","accounts"]))]);
  const values=results.map(r=>r.count||0);
  drawBars(values);drawHealth(values[0]||0,staffResult.count||0);
  if(box)box.innerHTML=resources.map(([table,label,icon],i)=>'<div class="stat stat-glow glow-'+(i%4)+'"><div class="stat-top"><span>Total '+label+'</span><span class="stat-icon">'+icon+'</span></div><strong>'+(results[i].count||0)+'</strong><small>Live Supabase data</small></div>').join("");
  if([...results,staffResult].some(r=>r.error))toast("Some dashboard totals could not be loaded. Showing available data where permitted.",true);
}

function startDashboardAutoRefresh(){
  if(document.body.dataset.page!=="dashboard")return;
  const refresh=()=>{if(document.visibilityState==="visible")initDashboard().catch(e=>toast(e.message||"Dashboard refresh failed.",true));};
  window.addEventListener("focus",refresh);
  document.addEventListener("visibilitychange",refresh);
  setInterval(refresh,10000);
}
async function initNotifications(){
  const {data,error}=await supabaseClient.from("notifications").select("*").limit(50);
  const panel=$(".panel");if(!panel)return;
  if(error){toast(error.message||"Unable to load notifications.",true);return}
  panel.innerHTML=`<div class="panel-head"><h3>Notification center</h3><span class="muted">${data?.length||0} notification${(data?.length||0)===1?"":"s"}</span></div>`;
  if(!data?.length){panel.insertAdjacentHTML("beforeend",`<div class="empty">No notifications right now. New bookings, payments, visa updates, and follow-up reminders will appear here.</div>`);return}
  const list=document.createElement("div");list.className="list";
  list.innerHTML=data.map(n=>`<div class="list-item"><span><strong>${esc(n.title)}</strong><small>${esc(n.body||"")} · ${esc(new Date(n.created_at).toLocaleString())}</small></span><span class="status ${n.is_read?"completed":"new"}">${n.is_read?"Read":"New"}</span></div>`).join("");
  panel.appendChild(list);
  const {error:markError}=await supabaseClient.from("notifications").update({is_read:true}).eq("is_read",false);
  if(markError)toast(markError.message||"Notifications loaded, but read status could not be updated.",true);
}
async function initReports(){
  const [payments,bookings,inquiries,visas]=await Promise.all([
    supabaseClient.from("payments").select("*"),
    supabaseClient.from("bookings").select("*"),
    supabaseClient.from("inquiries").select("*"),
    supabaseClient.from("visa_cases").select("*")
  ]);
  const failed=[payments,bookings,inquiries,visas].find(result=>result.error);
  if(failed)throw failed.error;
  const revenue=(payments.data||[]).filter(p=>String(p.status||"").toLowerCase()==="verified").reduce((s,p)=>s+Number(p.amount||0),0);
  const outstanding=(payments.data||[]).filter(p=>String(p.status||"").toLowerCase()==="pending").reduce((s,p)=>s+Number(p.amount||0),0);
  const conversion=(inquiries.data||[]).length?Math.round((inquiries.data||[]).filter(x=>String(x.status||"").toLowerCase()==="confirmed").length/(inquiries.data||[]).length*100):0;
  const visaPipeline=(visas.data||[]).filter(x=>!["approved","rejected"].includes(String(x.application_status||x.status||"not_started").toLowerCase())).length;
  const stats=[["Revenue",`PKR ${revenue.toLocaleString("en-PK")}`,"Live paid payments"],["Bookings",bookings.data?.length||0,"Live booking records"],["Lead conversion",`${conversion}%`,"Converted inquiries"],["Visa pipeline",visaPipeline,"Open visa applications"]];
  const grid=$(".stats");if(grid)grid.innerHTML=stats.map(s=>`<div class="stat"><div class="stat-top">${s[0]}</div><strong>${s[1]}</strong><small>${s[2]}</small></div>`).join("");
  const staffResult=await supabaseClient.from("profiles").select("id",{count:"exact",head:true}).eq("active",true).in("role",["staff","accounts"]);
  if(staffResult.error)throw staffResult.error;
  const panel=$(".panel");if(panel)panel.innerHTML=`<div class="panel-head"><h3>Live business reports</h3><span class="muted">Updated from Supabase</span></div>
  <div class="list">
    <div class="list-item"><span><strong>Bookings by date / service</strong><small>${bookings.data?.length||0} total bookings across ${new Set((bookings.data||[]).map(x=>x.service_type)).size} services</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Revenue and outstanding balances</strong><small>Paid PKR ${revenue.toLocaleString("en-PK")} · Outstanding PKR ${outstanding.toLocaleString("en-PK")}</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Inquiry conversion and follow-ups</strong><small>${(inquiries.data||[]).filter(x=>String(x.status||"").toLowerCase()==="confirmed").length} confirmed · ${(inquiries.data||[]).filter(x=>x.follow_up_at||x.followup).length} with follow-up dates</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Visa application status</strong><small>${visaPipeline} applications currently open</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Staff activity and workload</strong><small>${staffResult.count||0} staff profiles configured</small></span><span class="status completed">Live</span></div>
  </div>`;
}
async function initSettings(){
  const {data,error}=await supabaseClient.from("crm_settings").select("*");
  if(error){toast(error.message||"Unable to load CRM settings.",true);return}
  const settings=Object.fromEntries((data||[]).map(x=>[x.key,x.value]));
  const name=$("#business-name"),email=$("#business-email"),currency=$("#default-currency"),tz=$("#timezone");
  if(name)name.value=settings.business_name?.value??settings.business_name??"Meeqan Travel & Tours";
  if(email)email.value=settings.business_email?.value??settings.business_email??"";
  if(currency)currency.value=settings.default_currency?.value??settings.default_currency??"PKR";
  if(tz)tz.value=settings.timezone?.value??settings.timezone??"Asia/Karachi";
  $("#save-settings")?.addEventListener("click",async()=>{
    if(!["admin","staff"].includes(role())){toast("Only Admin or Staff can save settings.",true);return}
    const rows=[
      {key:"business_name",value:{value:name.value.trim()}},
      {key:"business_email",value:{value:email.value.trim()}},
      {key:"default_currency",value:{value:currency.value}},
      {key:"timezone",value:{value:tz.value}}
    ];
    const result=await writeWithSchemaFallback(working=>supabaseClient.from("crm_settings").upsert(working).select("key"),rows.map(r=>({...r,updated_by:currentSession.user.id})));
    const {error,data}=result;
    if(error){toast(error.message||"Unable to save settings.",true);return}
    if(data?.length!==rows.length){toast("Supabase did not confirm all settings were saved. Please retry.",true);return}
    toast("Settings saved to Supabase.");
  });
  if(!["admin","staff"].includes(role()))$("#save-settings")?.setAttribute("disabled","true");
}
async function initPage(){
  const page=document.body.dataset.page;
  setupLayout();
  if(page==="overview"||page==="dashboard"){const result=await initDashboard();startDashboardAutoRefresh();return result;}
  if(page==="notifications")return initNotifications();
  if(page==="reports")return initReports();
  if(page==="settings")return initSettings();
  return initCrud();
}
(async()=>{if(await enforceLogin()){if(document.body.dataset.page==="login")await initLogin();else{try{await initPage()}catch(e){toast(e.message||"Unable to load CRM.",true)}}}})();
