/* Meeqan CRM — Supabase-connected frontend.
   All CRM records are stored in Supabase. No localStorage/demo records are used. */
const supabaseClient = window.meeqanSupabase;
const CRM = {
  modules: [
    ["overview","Dashboard Overview"],["travel-suite","Travel ERP Suite"],["admin-center","Admin Control Center"],["employee-portal","Employee Self-Service"],["notifications","Notifications"],["operations-reports","Operations Reports"],["customers","Customers"],
    ["inquiries","Inquiries & Leads"],["bookings","Bookings"],["travel-operations","Travel Operations"],["customer-accounts","Customer Portal Accounts"],["packages","Packages"],
    ["hotels","Hotels"],["fleet-manager","Fleet & Service Media"],["hotel-contracts","Hotel Contracts"],["hotel-seasonal-rates","Seasonal Room Rates"],["flights","Flights & Ticketing"],["ticketing","Ticket Groups & Sales"],["transport","Transport"],
    ["visas","Visa Management"],["tours","Tours & Ziyarat"],["payments","Payments & Invoices"],
    ["suppliers","Suppliers"],["accounts","Accounts & Finance"],["finance-center","Finance Workspace"],["vouchers","Voucher Management"],["quotations","Quotations"],["quotation-items","Quotation Items"],["invoices","Invoices"],["invoice-items","Invoice Items"],["expenses","Expenses"],["supplier-transactions","Supplier Ledger"],["staff","Staff Management"],["reports","Reports & Analytics"],["website-content","Website Content"],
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
    toUi:r=>({id:r.id,code:r.booking_number||r.booking_code||shortId(r.id,"BK"),customer:r.customer||r.customer_name||"",service:r.service_type||r.service||"Umrah",date:dateOnly(r.travel_date||r.date),returnDate:dateOnly(r.return_date),passengers:Number(r.passengers||1),origin:r.flight_origin||"",destination:r.flight_destination||"",airline:r.airline||"",pnr:r.pnr||"",bookingType:r.booking_type||"",visaCompany:r.visa_company||"",amount:Number(r.total_amount??r.amount??0),currency:r.currency||"PKR",status:({pending:"Pending",confirmed:"Confirmed",in_progress:"In progress",completed:"Completed",cancelled:"Cancelled"})[String(r.status||"pending").toLowerCase()]||r.status||"Pending",notes:r.notes||""}),
    fromUi:o=>{const s=String(o.status||"Pending").trim().toLowerCase().replace(/[\s-]+/g,"_");const status=({pending:"pending",confirmed:"confirmed",in_progress:"in_progress",completed:"completed",cancelled:"cancelled",canceled:"cancelled"})[s]||"pending";return {customer:o.customer||null,service:o.service||null,service_type:o.service||"Umrah",travel_date:o.date||null,date:o.date||null,return_date:o.returnDate||null,passengers:Math.max(1,Number(o.passengers||1)),flight_origin:o.origin||null,flight_destination:o.destination||null,airline:o.airline||null,pnr:o.pnr||null,booking_type:o.bookingType||null,visa_company:o.visaCompany||null,total_amount:Number(o.amount||0),amount:Number(o.amount||0),currency:o.currency||"PKR",status,notes:o.notes||null}}},
  packages: {table:"packages", singular:"Package", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"PKG"),name:r.name||"",destination:r.destination||"",duration:r.duration||r.duration_days||"",price:Number(r.price||0),currency:r.currency||"PKR",includes:r.includes||"",status:r.status||(r.active===false?"Inactive":"Active"),description:r.description||""}),
    fromUi:o=>({name:o.name,destination:o.destination||null,duration:o.duration||null,duration_days:Number.parseInt(o.duration,10)||null,price:Number(o.price||0),currency:o.currency||"PKR",includes:o.includes||null,status:o.status||"Active",active:o.status!=="Inactive",description:o.description||null})},
  hotels: {table:"hotels", singular:"Hotel", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"HTL"),name:r.name||"",city:r.city||"",country:r.country||"",address:r.address||"",phone:r.phone||r.contact||"",contact:r.contact||r.phone||"",website:r.website||"",roomType:r.room_type||"",status:r.status||(r.active===false?"Inactive":"Active"),notes:r.notes||""}),
    fromUi:o=>({name:o.name,city:o.city||"Not specified",country:o.country||null,address:o.address||null,phone:o.phone||o.contact||null,contact:o.contact||o.phone||null,website:o.website||null,room_type:o.roomType||null,status:o.status||"Active",active:o.status!=="Inactive",notes:o.notes||null})},
  "hotel-contracts": {table:"hotel_contracts", singular:"Hotel Contract", order:"created_at",
    toUi:r=>({id:r.id,code:r.contract_number,hotel:r.hotel_id,supplier:r.supplier_id||"",start:dateOnly(r.start_date),end:dateOnly(r.end_date),currency:r.currency,status:r.status,notes:r.notes||""}),
    fromUi:o=>({contract_number:o.code||("HC-"+Date.now()),hotel_id:o.hotel,supplier_id:o.supplier||null,start_date:o.start,end_date:o.end,currency:o.currency||"SAR",status:o.status||"draft",notes:o.notes||null,created_by:currentSession?.user?.id})},
  "hotel-seasonal-rates": {table:"hotel_seasonal_rates", singular:"Hotel Seasonal Rate", order:"created_at",
    toUi:r=>({id:r.id,hotel:r.hotel_id,contract:r.contract_id||"",season:r.season_name,room:r.room_type,start:dateOnly(r.start_date),end:dateOnly(r.end_date),rate:Number(r.nightly_rate||0),currency:r.currency,meal:r.meal_plan,minNights:r.min_nights,active:r.is_active?"Active":"Inactive"}),
    fromUi:o=>({hotel_id:o.hotel,contract_id:o.contract||null,season_name:o.season,room_type:o.room,start_date:o.start,end_date:o.end,nightly_rate:Number(o.rate||0),currency:o.currency||"SAR",meal_plan:o.meal||"R/O",min_nights:Number(o.minNights||1),is_active:o.active==="Active",created_by:currentSession?.user?.id})},
  flights: {table:"flight_requests", singular:"Flight Request", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"FLT"),customer:r.customer||r.customer_name||"",airline:r.airline||"",origin:r.origin||"",destination:r.destination||"",route:r.route||[r.origin,r.destination].filter(Boolean).join(" → "),date:dateOnly(r.departure_date||r.date),returnDate:dateOnly(r.return_date),passengers:Number(r.passengers||1),pnr:r.pnr||r.reference_number||"",status:({requested:"Requested",quoted:"Quoted",booked:"Booked",ticketed:"Ticketed",cancelled:"Cancelled"})[String(r.status||"requested").toLowerCase()]||r.status||"Requested",notes:r.notes||""}),
    fromUi:o=>({customer:o.customer||null,airline:o.airline||null,origin:o.origin||null,destination:o.destination||null,route:o.route||[o.origin,o.destination].filter(Boolean).join(" → ")||null,date:o.date||null,departure_date:o.date||null,return_date:o.returnDate||null,passengers:Math.max(1,Number(o.passengers||1)),pnr:o.pnr||null,reference_number:o.pnr||null,status:({requested:"requested",quoted:"quoted",booked:"booked",ticketed:"ticketed",cancelled:"cancelled"})[String(o.status||"Requested").trim().toLowerCase()]||"requested",notes:o.notes||null})},
  transport: {table:"transport_requests", singular:"Transport Request", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"TR"),customer:r.customer||r.customer_name||"",pickup:r.pickup_location||"",dropoff:r.dropoff_location||"",vehicle:r.vehicle||r.vehicle_type||"",date:dateOnly(r.date||r.pickup_at),passengers:Number(r.passengers||1),amount:Number(r.amount||0),currency:r.currency||"SAR",driver:r.driver||"",status:({requested:"Requested",confirmed:"Confirmed",completed:"Completed",cancelled:"Cancelled"})[String(r.status||"requested").toLowerCase()]||r.status||"Requested",notes:r.notes||""}),
    fromUi:o=>({customer:o.customer||null,pickup_location:o.pickup||null,dropoff_location:o.dropoff||null,vehicle:o.vehicle||null,vehicle_type:o.vehicle||null,date:o.date||null,pickup_at:o.date||null,passengers:Math.max(1,Number(o.passengers||1)),amount:Number(o.amount||0),currency:o.currency||"SAR",driver:o.driver||null,status:({"Requested":"requested","Confirmed":"confirmed","Completed":"completed","Cancelled":"cancelled"})[o.status]||"requested",notes:o.notes||null})},
  visas: {table:"visa_cases", singular:"Visa Application", order:"created_at",
    toUi:r=>({id:r.id,code:shortId(r.id,"VISA"),applicant:r.applicant||r.passport_name||r.applicant_name||"",country:r.country||"",type:r.type||r.visa_type||"",submitted:dateOnly(r.submitted||r.created_at),documentsStatus:({pending:"Pending",received:"Received",verified:"Verified",incomplete:"Incomplete"})[String(r.documents_status||"pending").toLowerCase()]||"Pending",status:({"not_started":"Documents needed","in_progress":"In progress","submitted":"Submitted","approved":"Approved","rejected":"Rejected"})[String(r.application_status||"not_started").toLowerCase()]||r.status||"Documents needed",notes:r.notes||r.document_notes||""}),
    fromUi:o=>({applicant:o.applicant||"Unknown",passport_name:o.applicant||"Unknown",country:o.country||null,type:o.type||null,submitted:o.submitted||null,documents_status:({Pending:"pending",Received:"received",Verified:"verified",Incomplete:"incomplete"})[o.documentsStatus]||"pending",status:o.status||"Documents needed",application_status:({"Documents needed":"not_started","In progress":"in_progress","Submitted":"submitted","Approved":"approved","Rejected":"rejected"})[o.status]||"not_started",notes:o.notes||null})},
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
    fromUi:o=>({page_key:o.page||"home",page:o.page||"home",title:o.title,content:o.content||null,status:o.status||"Draft"})},
  accounts: {table:"chart_of_accounts", singular:"Account", order:"account_code",
    toUi:r=>({id:r.id,code:r.account_code||"",name:r.account_name||"",type:r.account_type||"",status:r.is_active===false?"Inactive":"Active"}),
    fromUi:o=>({account_code:o.code,account_name:o.name,account_type:o.type,is_active:o.status!=="Inactive"})},
};
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateOnly=v=>v?String(v).slice(0,10):"";
const shortId=(id,prefix)=>id?prefix+"-"+String(id).replaceAll("-","").slice(0,8).toUpperCase():"";
let currentSession=null,currentProfile=null,currentData=[],pageConfig=null,relationCache={suppliers:[],bookings:[],hotels:[],contracts:[]};

function toast(msg,error=false){
  const t=$("#toast"); if(!t)return;
  t.textContent=msg; t.classList.add("show");
  if(error)t.style.background="#b42318";
  setTimeout(()=>{t.classList.remove("show");t.style.background=""},3200);
}
function role(){return String(currentProfile?.role||"").toLowerCase()}
function canAccessPage(page){
  if(role()==="admin")return true;
  if(role()==="staff")return !["staff","customer-accounts","payments","quotations","quotation-items","invoices","invoice-items","expenses","suppliers","supplier-transactions","reports","accounts"].includes(page);
  if(role()==="accounts")return ["dashboard","overview","payments","suppliers","accounts","vouchers","quotations","quotation-items","invoices","invoice-items","expenses","supplier-transactions","ticketing"].includes(page);
  return false;
}
function canWrite(page){
  const currentRole=role();
  if(page==="staff" || page==="accounts") return currentRole==="admin";
  if(["customers","inquiries","bookings","packages","hotels","hotel-contracts","hotel-seasonal-rates","flights","ticketing","transport","visas","tours","website-content","vouchers"].includes(page)) return ["admin","staff"].includes(currentRole);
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
  $$(".sidebar-bottom").forEach(el=>el.innerHTML=`CRM Workspace<br><span>Supabase connected · ${esc(roleText)}</span>`);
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
  const icons={overview:"▥",notifications:"♢","operations-reports":"▤",customers:"♙",inquiries:"✉",bookings:"▣",packages:"◇",hotels:"⌂","fleet-manager":"🚘",flights:"✈",ticketing:"🎟",transport:"⇄",visas:"▤",tours:"◎","customer-accounts":"◎","accounts":"▤",payments:"＄",vouchers:"▤",quotations:"▧","quotation-items":"☷",invoices:"▤","invoice-items":"☷",expenses:"↘",suppliers:"♙","supplier-transactions":"⇄",staff:"♧",reports:"▤","website-content":"▧",settings:"⚙"};
  const availableModules=CRM.modules.filter(([id])=>canAccessPage(id));const grid=$("#launcher-grid");if(grid)grid.innerHTML=availableModules.map(([id,label],i)=>'<a class="launcher-tile" href="'+(id==="overview"?"overview.html":id+".html")+'" aria-label="Open '+label+'"><span class="launcher-icon icon-tone-'+(i%6)+'">'+(icons[id]||"▦")+'</span><strong>'+label+'</strong></a>').join("");if($("#launcher-count"))$("#launcher-count").textContent=availableModules.length+" APPS";
 }
}
function applyMeeqanBackground(){const content=$(".content");if(content){content.style.backgroundImage="none";content.classList.remove("crm-content-backdrop");}}
async function loadRows(page){
  const cfg=PAGE_MAP[page]; if(!cfg)return [];
  const {data,error}=await supabaseClient.from(cfg.table).select("*");
  if(error)throw error;
  const rows=(data||[]).slice().sort((a,b)=>{
    const av=a?.[cfg.order]||a?.updated_at||a?.created_at||"";
    const bv=b?.[cfg.order]||b?.updated_at||b?.created_at||"";
    return String(bv).localeCompare(String(av));
  });
  return rows.map(r=>{const ui=cfg.toUi(r);if(page==="hotel-contracts"||page==="hotel-seasonal-rates"){ui.hotelName=relationCache.hotels.find(x=>x.id===r.hotel_id)?.name||"Unknown hotel";ui.supplierName=relationCache.suppliers.find(x=>x.id===r.supplier_id)?.name||"—";if(page==="hotel-seasonal-rates")ui.contractName=relationCache.contracts.find(x=>x.id===r.contract_id)?.contract_number||"—";}return ui;});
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
  const page=document.body.dataset.page;
  let supplierOptions=[];
  if(page==="supplier-transactions" || page==="expenses"){
    const {data,error}=await supabaseClient.from("suppliers").select("id,supplier_code,name,status").order("name");
    if(error){
      if(page==="supplier-transactions"){toast(error.message||"Unable to load registered suppliers.",true);return}
      console.warn("Optional expense supplier list unavailable:",error.message);
    }
    supplierOptions=(data||[]).filter(s=>row.id||String(s.status||"").toLowerCase()==="active");
    if(page==="supplier-transactions" && !supplierOptions.length){
      toast(row.id?"The linked supplier could not be found. Refresh and try again.":"Add an active supplier in Suppliers before recording a bill, payment or refund.",true);
      return;
    }
  }
  $("#record-id").value=row.id||"";$("#modal-title").textContent=pageConfig?.table==="profiles"?(row.id?"Edit Staff Member":"Invite Staff Member"):(row.id?"Edit "+cfg.singular:"Add "+cfg.singular);
  const fields=$("#form-fields");
  const formFields=page==="staff" ? (row.id ? cfg.fields.filter(f=>f.key!=="email") : cfg.fields.filter(f=>f.key!=="status")) : cfg.fields;
  fields.innerHTML=formFields.map(f=>{
    const val=row[f.key]??"";
    if(f.type==="supplier"){
      const hasCurrent=supplierOptions.some(s=>s.id===val);
      const currentOption=val&&!hasCurrent?`<option value="${esc(val)}" selected disabled>Current supplier unavailable</option>`:"";
      return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><select id="f-${f.key}" name="${f.key}" ${f.required?"required":""}><option value="">Choose a registered supplier</option>${currentOption}${supplierOptions.map(s=>{const label=[s.name,s.supplier_code].filter(Boolean).join(" · ")+(String(s.status||"").toLowerCase()==="inactive"?" (Inactive)":"");return `<option value="${esc(s.id)}" ${s.id===val?"selected":""}>${esc(label)}</option>`}).join("")}</select></div>`;
    }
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
async function deleteCrudRow(table,id){
  const existing=await supabaseClient.from(table).select("id").eq("id",id).maybeSingle();
  if(existing.error)return {error:existing.error};
  if(!existing.data)return {message:"This record is no longer in the database. Refresh the page."};
  if(table==="suppliers"){
    const linked=await supabaseClient.from("supplier_transactions").select("id",{count:"exact",head:true}).eq("supplier_id",id);
    if(linked.error)return {error:linked.error};
    if((linked.count||0)>0)return {message:"This supplier has "+linked.count+" ledger transaction(s). Keep the financial history safe: mark the supplier Inactive instead of deleting it."};
  }
  const result=await supabaseClient.from(table).delete().eq("id",id).select("id");
  if(result.error)return {error:result.error};
  if(result.data?.length)return {deleted:true};
  const check=await supabaseClient.from(table).select("id").eq("id",id).maybeSingle();
  if(check.error)return {error:check.error};
  return {message:check.data
    ?"The record still exists. Supabase blocked the delete; check the signed-in Admin role and this table's DELETE policy."
    :"The record was already removed. Refresh the page."};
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
    if(["supplier-transactions","expenses"].includes(page) && ui.supplier && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ui.supplier||"")){
      toast("Choose a registered supplier from the list. A supplier code or number is not a valid Supplier ID.",true);return;
    }
    if(page==="staff" && !id){
      const requestedRole=String(ui.role||"Staff").toLowerCase();
      if(!["staff","accounts"].includes(requestedRole)){toast("Only Staff or Accounts can be invited here.",true);return}
      const {data,error}=await supabaseClient.functions.invoke("invite-crm-staff",{body:{email:ui.email,full_name:ui.name,role:requestedRole}});
      if(error || data?.error){toast(data?.error||error?.message||"Unable to send staff invitation.",true);return}
      toast("Staff invitation sent. Ask them to check their email.");
      closeForm();currentData=await loadRows(page);renderTable(currentData);return;
    }
    let payload=cfg.fromUi(ui);
    if(!id && ["customers","bookings","suppliers","quotations","invoices","expenses"].includes(page))payload.created_by=currentSession.user.id;
    if(!id && page==="suppliers")payload.supplier_code="SUP-"+Date.now();
    if(!id && page==="quotations")payload.quotation_number="QUO-"+Date.now();
    if(!id && page==="invoices")payload.invoice_number="INV-"+Date.now();
    if(!id && page==="expenses")payload.expense_number="EXP-"+Date.now();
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
    const print=e.target.closest("[data-print-doc]");if(print){const popup=window.open("about:blank","_blank");await openFinancePrint(page==="invoices"?"invoice":page==="quotations"?"quotation":"payment",print.dataset.printDoc,popup);return}
    if(edit){const row=currentData.find(r=>r.id===edit.dataset.edit);if(row){if(page==="staff" && row.role==="Admin"){toast("The Admin owner profile is protected.",true);return}openForm(row)}}
    if(del && canDelete(page) && confirm("Delete this record?")){
      const result=await deleteCrudRow(cfg.table,del.dataset.delete);
      if(result.error){toast(result.error.message||"Delete failed.",true);return}
      if(!result.deleted){toast(result.message||"Delete could not be confirmed.",true);return}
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

function printMoney(amount,currency){return esc(currency||"PKR")+" "+Number(amount||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2})}
function printDate(value){if(!value)return "—";const d=new Date(value+"T00:00:00");return Number.isNaN(d.getTime())?esc(value):d.toLocaleDateString("en-PK",{day:"2-digit",month:"short",year:"numeric"})}
async function openFinancePrint(kind,id,popup){
 const win=popup||window.open("about:blank","_blank");if(!win){toast("Allow pop-ups to print or save this document as PDF.",true);return}
 win.document.open();win.document.write("<title>Preparing document…</title><p style='font:16px Arial;padding:30px'>Preparing your document…</p>");win.document.close();
 try{
  const table=kind==="invoice"?"invoices":kind==="quotation"?"quotations":"payments";
  const got=await supabaseClient.from(table).select("*").eq("id",id).single();if(got.error)throw got.error;const doc=got.data;
  let customer=null,booking=null,items=[],invoice=null;
  const jobs=[];
  if(doc.customer_id)jobs.push(supabaseClient.from("customers").select("full_name,name,email,phone,whatsapp,country").eq("id",doc.customer_id).maybeSingle().then(x=>{if(x.error)throw x.error;customer=x.data}));
  if(doc.booking_id)jobs.push(supabaseClient.from("bookings").select("booking_number,service_type,travel_date,return_date,passengers").eq("id",doc.booking_id).maybeSingle().then(x=>{if(x.error)throw x.error;booking=x.data}));
  if(kind==="invoice")jobs.push(supabaseClient.from("invoice_items").select("description,quantity,unit_price,line_total").eq("invoice_id",id).order("created_at").then(x=>{if(x.error)throw x.error;items=x.data||[]}));
  if(kind==="quotation")jobs.push(supabaseClient.from("quotation_items").select("description,quantity,unit_price,line_total").eq("quotation_id",id).order("created_at").then(x=>{if(x.error)throw x.error;items=x.data||[]}));
  if(kind==="payment"&&doc.invoice_id)jobs.push(supabaseClient.from("invoices").select("invoice_number").eq("id",doc.invoice_id).maybeSingle().then(x=>{if(x.error)throw x.error;invoice=x.data}));
  const set=await supabaseClient.from("crm_settings").select("key,value");if(set.error)throw set.error;await Promise.all(jobs);
  const settings=Object.fromEntries((set.data||[]).map(x=>[x.key,x.value?.value??x.value]));
  const company=esc(settings.business_name||"Meeqan Travel & Tours"),email=esc(settings.business_email||"");
  const customerName=esc(customer?.full_name||customer?.name||doc.customer_name||"Valued Customer"),currency=doc.currency||"PKR";
  const receipt=kind==="payment",verified=String(doc.status||"").toLowerCase()==="verified";
  const title=kind==="invoice"?"INVOICE":kind==="quotation"?"CUSTOMER QUOTATION":"PAYMENT RECEIPT";
  const number=kind==="invoice"?doc.invoice_number:kind==="quotation"?doc.quotation_number:(doc.reference_number||doc.reference||("PAY-"+String(doc.id).slice(0,8).toUpperCase()));
  const date=kind==="invoice"?doc.issue_date:kind==="quotation"?doc.issue_date:doc.payment_date;
  const balance=Number(doc.total||0)-Number(doc.paid_amount||0);
  const rows=items.length?items.map((x,i)=>"<tr><td>"+(i+1)+"</td><td>"+esc(x.description)+"</td><td class='num'>"+Number(x.quantity||0)+"</td><td class='num'>"+printMoney(x.unit_price,currency)+"</td><td class='num'>"+printMoney(x.line_total,currency)+"</td></tr>").join(""):"<tr><td>1</td><td>"+esc(doc.notes||(receipt?"Payment received":"Travel services as agreed"))+"</td><td class='num'>1</td><td class='num'>"+printMoney(receipt?doc.amount:doc.subtotal,currency)+"</td><td class='num'>"+printMoney(receipt?doc.amount:doc.subtotal,currency)+"</td></tr>";
  const totals=receipt?"<div><span>Payment amount</span><strong>"+printMoney(doc.amount,currency)+"</strong></div>":"<div><span>Subtotal</span><strong>"+printMoney(doc.subtotal,currency)+"</strong></div><div><span>Discount</span><strong>"+printMoney(doc.discount,currency)+"</strong></div><div><span>Tax</span><strong>"+printMoney(doc.tax,currency)+"</strong></div><div class='grand'><span>Total</span><strong>"+printMoney(doc.total,currency)+"</strong></div>"+(kind==="invoice"?"<div><span>Paid</span><strong>"+printMoney(doc.paid_amount,currency)+"</strong></div><div class='grand'><span>Balance due</span><strong>"+printMoney(balance,currency)+"</strong></div>":"");
  const status=receipt?(verified?"VERIFIED PAYMENT":"NOT VERIFIED — NOT A PAYMENT CONFIRMATION"):String(doc.status||"draft").toUpperCase();
  const extra=receipt?"<p><b>Payment method:</b> "+esc(doc.payment_method||"—")+" &nbsp; <b>Reference:</b> "+esc(doc.reference_number||doc.reference||"—")+"</p>"+(invoice?"<p><b>Invoice:</b> "+esc(invoice.invoice_number)+"</p>":""):booking?"<p><b>Booking:</b> "+esc(booking.booking_number)+" · "+esc(booking.service_type)+" · "+printDate(booking.travel_date)+" · "+esc(booking.passengers)+" passenger(s)</p>":"";
  const html="<!doctype html><html><head><meta charset='utf-8'><title>"+esc(title)+" "+esc(number)+"</title><style>*{box-sizing:border-box}body{margin:0;padding:34px;color:#172b3e;font:13px/1.55 Arial}.sheet{max-width:850px;margin:auto}.head{display:flex;justify-content:space-between;border-bottom:3px solid #173b5d;padding-bottom:20px}h1{font-size:23px;margin:0 0 6px;color:#173b5d}.doc{text-align:right}.doc h2{font-size:19px;margin:0 0 8px}.muted{color:#66788a}.meta{display:flex;justify-content:space-between;margin:24px 0}.pill{border:1px solid #9ab0c3;border-radius:5px;padding:5px 9px;font-size:11px;font-weight:bold}.warning{border-color:#d18a00;color:#8a5200;background:#fff8e8}table{width:100%;border-collapse:collapse;margin-top:16px}th{background:#edf3f8;text-align:left;color:#173b5d}th,td{padding:10px;border-bottom:1px solid #dfe7ee}.num{text-align:right;white-space:nowrap}.totals{margin:18px 0 0 auto;width:min(100%,340px)}.totals div{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #edf0f3}.grand{font-size:16px;color:#173b5d;border-top:2px solid #173b5d}.notes{margin-top:24px;padding:14px;background:#f6f8fa}.foot{border-top:1px solid #dfe7ee;margin-top:40px;padding-top:14px;text-align:center;color:#718096;font-size:11px}.actions{max-width:850px;margin:0 auto 18px;text-align:right}.actions button{padding:9px 15px;background:#173b5d;color:white;border:0;border-radius:5px}@media print{body{padding:0}.actions{display:none}.sheet{max-width:none}tr{break-inside:avoid}}</style></head><body><div class='actions'><button onclick='window.print()'>Print / Save PDF</button></div><main class='sheet'><header class='head'><div><h1>"+company+"</h1><div class='muted'>"+email+"</div></div><div class='doc'><h2>"+title+"</h2><b>"+esc(number||"—")+"</b><div class='muted'>"+printDate(date)+"</div></div></header><section class='meta'><div><b>Bill to</b><div>"+customerName+"</div><div class='muted'>"+esc(customer?.email||"")+"</div><div class='muted'>"+esc(customer?.phone||customer?.whatsapp||"")+"</div><div class='muted'>"+esc(customer?.country||"")+"</div></div><div><span class='pill "+(receipt&&!verified?"warning":"")+"'>"+esc(status)+"</span><p class='muted'>Currency: "+esc(currency)+"</p>"+(kind==="invoice"?"<p class='muted'>Due date: "+printDate(doc.due_date)+"</p>":kind==="quotation"?"<p class='muted'>Valid until: "+printDate(doc.valid_until)+"</p>":"")+"</div></section>"+(extra?"<section>"+extra+"</section>":"")+"<table><thead><tr><th>#</th><th>Description</th><th class='num'>Qty</th><th class='num'>Unit price</th><th class='num'>Amount</th></tr></thead><tbody>"+rows+"</tbody></table><section class='totals'>"+totals+"</section>"+(doc.notes?"<section class='notes'><b>Notes / Terms</b><p>"+esc(doc.notes)+"</p></section>":"")+"<footer class='foot'>Thank you for choosing "+company+". Generated from Meeqan Travel & Tours CRM.</footer></main></body></html>";
  win.document.open();win.document.write(html);win.document.close();win.focus();
 }catch(error){win.document.open();win.document.write("<p style='font:14px Arial;padding:30px;color:#b42318'>Unable to prepare document: "+esc(error.message||"Unknown error")+"</p>");win.document.close();toast(error.message||"Unable to prepare document.",true)}
}

async function initReports(){
 const panel=$(".panel"),today=new Date(),iso=d=>{const x=new Date(d);return new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,10)};
 const start=iso(new Date(today.getFullYear(),today.getMonth(),1)),end=iso(today);
 if(panel)panel.innerHTML="<div class='panel-head'><div><h3>Financial & Business Reports</h3><span class='muted'>Live Supabase figures. Currency totals are kept separate.</span></div><button class='btn' id='report-print'>Print Report</button></div><div class='report-filters'><div class='field'><label for='report-from'>From date</label><input id='report-from' type='date' value='"+start+"'></div><div class='field'><label for='report-to'>To date</label><input id='report-to' type='date' value='"+end+"'></div><div class='field'><label for='report-currency'>Currency view</label><select id='report-currency'><option value='all'>All currencies (separate totals)</option></select></div><div class='field'><label>&nbsp;</label><button class='btn primary' id='report-refresh'>Apply filters</button></div></div><div id='report-status' class='muted' style='padding:0 18px 14px'>Loading live financial data…</div><div id='report-currency-cards' class='grid stats'></div><div class='report-tables'><section><h3>Income & Expenses by Currency</h3><div class='table-wrap'><table><thead><tr><th>Currency</th><th>Verified receipts</th><th>Paid expenses</th><th>Net cash movement</th></tr></thead><tbody id='report-cash'></tbody></table></div></section><section><h3>Invoices & Customer Balances</h3><div class='table-wrap'><table><thead><tr><th>Currency</th><th>Invoice total</th><th>Paid</th><th>Outstanding</th></tr></thead><tbody id='report-invoices'></tbody></table></div></section><section><h3>Supplier Ledger</h3><div class='table-wrap'><table><thead><tr><th>Currency</th><th>Supplier bills</th><th>Supplier payments</th><th>Refunds</th><th>Net payable</th></tr></thead><tbody id='report-suppliers'></tbody></table></div></section><section><h3>Operations Summary</h3><div class='table-wrap'><table><thead><tr><th>Metric</th><th>Count</th></tr></thead><tbody id='report-operations'></tbody></table></div></section></div>";
 const tables=["payments","expenses","invoices","supplier_transactions","quotations","bookings","inquiries","visa_cases"];let data={};
 const dateFor=(r,t)=>t==="payments"?r.payment_date:t==="expenses"?r.expense_date:t==="supplier_transactions"?r.transaction_date:t==="invoices"||t==="quotations"?r.issue_date:r.created_at;
 const fmt=(v,c)=>esc(c)+" "+Number(v||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2});
 const draw=(id,rows,cols)=>{const el=$("#"+id);if(el)el.innerHTML=rows.length?rows.map(r=>"<tr>"+r.map(v=>"<td>"+v+"</td>").join("")+"</tr>").join(""):"<tr><td colspan='"+cols+"' class='empty'>No records in this period.</td></tr>"};
 async function load(){
  const from=$("#report-from").value,to=$("#report-to").value,old=$("#report-currency").value||"all";
  if(from&&to&&from>to){toast("From date must be earlier than or equal to To date.",true);return}
  $("#report-status").textContent="Refreshing live records…";
  const results=await Promise.all(tables.map(t=>supabaseClient.from(t).select("*")));const failed=results.find(x=>x.error);if(failed)throw failed.error;
  data=Object.fromEntries(tables.map((t,i)=>[t,(results[i].data||[]).filter(r=>{const d=String(dateFor(r,t)||"").slice(0,10);return(!from||d>=from)&&(!to||d<=to)})]));
  const currencies=[...new Set(tables.flatMap(t=>data[t].map(r=>r.currency||"PKR")))].sort(),sel=$("#report-currency");
  sel.innerHTML="<option value='all'>All currencies (separate totals)</option>"+currencies.map(c=>"<option value='"+esc(c)+"'>"+esc(c)+"</option>").join("");sel.value=currencies.includes(old)?old:"all";
  const chosen=sel.value==="all"?currencies:[sel.value];
  const sums=chosen.map(c=>{
   const paid=data.payments.filter(x=>x.currency===c&&x.status==="verified").reduce((a,x)=>a+Number(x.amount||0),0);
   const expense=data.expenses.filter(x=>x.currency===c&&x.status==="paid").reduce((a,x)=>a+Number(x.amount||0),0);
   const inv=data.invoices.filter(x=>x.currency===c&&x.status!=="cancelled"),total=inv.reduce((a,x)=>a+Number(x.total||0),0),invPaid=inv.reduce((a,x)=>a+Number(x.paid_amount||0),0);
   const tx=data.supplier_transactions.filter(x=>x.currency===c),bills=tx.filter(x=>x.transaction_type==="bill").reduce((a,x)=>a+Number(x.amount||0),0),payments=tx.filter(x=>x.transaction_type==="payment").reduce((a,x)=>a+Number(x.amount||0),0),refunds=tx.filter(x=>x.transaction_type==="refund").reduce((a,x)=>a+Number(x.amount||0),0);
   return {c,paid,expense,net:paid-expense,total,invPaid,outstanding:Math.max(0,total-invPaid),bills,payments,refunds,payable:bills-payments-refunds};
  });
  $("#report-currency-cards").innerHTML=sums.length?sums.map(x=>"<div class='stat'><div class='stat-top'>"+esc(x.c)+" · Verified receipts</div><strong>"+fmt(x.paid,x.c)+"</strong><small>Paid customer payments</small></div><div class='stat'><div class='stat-top'>"+esc(x.c)+" · Net cash movement</div><strong>"+fmt(x.net,x.c)+"</strong><small>Receipts minus paid expenses</small></div><div class='stat'><div class='stat-top'>"+esc(x.c)+" · Outstanding invoices</div><strong>"+fmt(x.outstanding,x.c)+"</strong><small>Invoice total less paid amount</small></div>").join(""):"<div class='empty'>No currency records for this period.</div>";
  draw("report-cash",sums.map(x=>[esc(x.c),fmt(x.paid,x.c),fmt(x.expense,x.c),"<strong>"+fmt(x.net,x.c)+"</strong>"]),4);
  draw("report-invoices",sums.map(x=>[esc(x.c),fmt(x.total,x.c),fmt(x.invPaid,x.c),"<strong>"+fmt(x.outstanding,x.c)+"</strong>"]),4);
  draw("report-suppliers",sums.map(x=>[esc(x.c),fmt(x.bills,x.c),fmt(x.payments,x.c),fmt(x.refunds,x.c),"<strong>"+fmt(x.payable,x.c)+"</strong>"]),5);
  const ops=[["Bookings",data.bookings.length],["Quotations issued",data.quotations.length],["Invoices issued",data.invoices.length],["Payments verified",data.payments.filter(x=>x.status==="verified").length],["Pending payments",data.payments.filter(x=>x.status==="pending").length],["Paid expenses",data.expenses.filter(x=>x.status==="paid").length],["New inquiries",data.inquiries.length],["Open visa cases",data.visa_cases.filter(x=>!["approved","rejected"].includes(String(x.application_status||"").toLowerCase())).length]];
  draw("report-operations",ops.map(x=>[esc(x[0]),String(x[1])]),2);
  $("#report-status").textContent="Showing "+(from||"all dates")+" to "+(to||"today")+" · "+currencies.length+" currency group(s). Totals are not combined across currencies.";
 }
 $("#report-refresh").addEventListener("click",()=>load().catch(e=>toast(e.message||"Unable to load reports.",true)));
 $("#report-currency").addEventListener("change",()=>load().catch(e=>toast(e.message||"Unable to load reports.",true)));
 $("#report-print").addEventListener("click",()=>window.print());
 await load();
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
  if(page==="vouchers")return initVoucherPage();
  return initCrud();
}
function setupLayout(){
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
  }).join("")}<td>${canWrite(document.body.dataset.page)?`<button class="btn" data-edit="${esc(row.id)}">Edit</button>`:""} ${canDelete(document.body.dataset.page)?`<button class="btn danger" data-delete="${esc(row.id)}">Delete</button>`:""} ${["invoices","quotations","payments"].includes(document.body.dataset.page)?`<button class="btn" data-print-doc="${esc(row.id)}">${document.body.dataset.page==="payments"?"Receipt PDF":"Print / PDF"}</button>`:""}</td></tr>`).join("")||`<tr><td colspan="${cfg.keys.length+1}" class="empty">No records found.</td></tr>`;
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
    if(["hotel","supplier","contract"].includes(f.type)){const rows=relationCache[f.type==="hotel"?"hotels":f.type==="supplier"?"suppliers":"contracts"]||[];const label=x=>f.type==="hotel"?x.name+" · "+x.city:f.type==="supplier"?x.name:x.contract_number;return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><select id="f-${f.key}" name="${f.key}" ${f.required?"required":""}><option value="">${f.required?"Select "+f.label:"None"}</option>${rows.map(x=>`<option value="${esc(x.id)}" ${String(val)===x.id?"selected":""}>${esc(label(x))}</option>`).join("")}</select></div>`;}
    if(f.type==="supplier"||f.type==="booking"){const rows=relationCache[f.type==="supplier"?"suppliers":"bookings"]||[];const label=x=>f.type==="supplier"?(x.name+(x.supplier_code?" · "+x.supplier_code:"")):((x.booking_number||x.id.slice(0,8))+" · "+(x.customer||"Booking"));return `<div class="field"><label for="f-${f.key}">${esc(f.label)}</label><select id="f-${f.key}" name="${f.key}" ${f.required?"required":""}><option value="">${f.type==="supplier"?"Select supplier":"No linked booking"}</option>${rows.map(x=>`<option value="${esc(x.id)}" ${String(val)===x.id?"selected":""}>${esc(label(x))}</option>`).join("")}</select></div>`;}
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
      const result=await deleteCrudRow(cfg.table,del.dataset.delete);
      if(result.error){toast(result.error.message||"Delete failed.",true);return}
      if(!result.deleted){toast(result.message||"Delete could not be confirmed.",true);return}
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
    ["visa_cases","Visas","▤"],["tours","Tours","◎"],["suppliers","Suppliers","♙"],["invoices","Invoices","▧"],["vouchers","Vouchers","▤"]
  ];
  if(role()==="accounts")resources.splice(0,resources.length,["payments","Payments","＄"],["invoices","Invoices","▧"],["vouchers","Vouchers","▤"],["expenses","Expenses","＄"],["supplier_transactions","Supplier Ledger","♙"],["suppliers","Suppliers","♙"]);
  if(role()==="admin")resources.push(["expenses","Expenses","＄"],["supplier_transactions","Supplier Ledger","♙"]);
  const box=$("#dashboard-stats"),activity=$("#activity-bars"),health=$("#quick-health");
  const drawBars=values=>{
    if(!activity)return;
    const max=Math.max(1,...values);
    activity.innerHTML=resources.slice(0,10).map(([table,label],i)=>{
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
  const [payments,bookings,inquiries,visas,invoices,suppliers,expenses,supplierTransactions]=await Promise.all([
    supabaseClient.from("payments").select("*"),
    supabaseClient.from("bookings").select("*"),
    supabaseClient.from("inquiries").select("*"),
    supabaseClient.from("visa_cases").select("*"),
    supabaseClient.from("invoices").select("*"),
    supabaseClient.from("suppliers").select("id,name,status"),
    ["admin","accounts"].includes(role())?supabaseClient.from("expenses").select("amount,currency,status"):Promise.resolve({data:[],error:null}),
    ["admin","accounts"].includes(role())?supabaseClient.from("supplier_transactions").select("amount,currency,transaction_type"):Promise.resolve({data:[],error:null})
  ]);
  const failed=[payments,bookings,inquiries,visas,invoices,suppliers,expenses,supplierTransactions].find(result=>result.error);
  if(failed)throw failed.error;
  const revenue=(payments.data||[]).filter(p=>String(p.status||"").toLowerCase()==="verified").reduce((s,p)=>s+Number(p.amount||0),0);
  const outstanding=(payments.data||[]).filter(p=>String(p.status||"").toLowerCase()==="pending").reduce((s,p)=>s+Number(p.amount||0),0);
  const conversion=(inquiries.data||[]).length?Math.round((inquiries.data||[]).filter(x=>String(x.status||"").toLowerCase()==="confirmed").length/(inquiries.data||[]).length*100):0;
  const visaPipeline=(visas.data||[]).filter(x=>!["approved","rejected"].includes(String(x.application_status||x.status||"not_started").toLowerCase())).length;
  const breakdown=(rows,amountFn)=>{const totals={};(rows||[]).forEach(row=>{const currency=row.currency||"PKR";totals[currency]=(totals[currency]||0)+amountFn(row)});return Object.entries(totals).filter(([,v])=>Math.abs(v)>0.00001).map(([c,v])=>c+" "+v.toLocaleString("en-PK",{maximumFractionDigits:2})).join(" · ")||"No recorded amount";};
  const invoiceOutstanding=breakdown((invoices.data||[]).filter(x=>x.status!=="cancelled"),x=>Math.max(0,Number(x.total||0)-Number(x.paid_amount||0)));
  const paidExpenses=breakdown((expenses.data||[]).filter(x=>x.status==="paid"),x=>Number(x.amount||0));
  const supplierPayables=breakdown(supplierTransactions.data||[],x=>(x.transaction_type==="bill"?1:-1)*Number(x.amount||0));
  const stats=[
    ["Revenue",`PKR ${revenue.toLocaleString("en-PK")}`,"Verified payments"],
    ["Bookings",bookings.data?.length||0,"Live booking records"],
    ["Lead conversion",`${conversion}%`,"Converted inquiries"],
    ["Visa pipeline",visaPipeline,"Open visa applications"],
    ["Invoice outstanding",invoiceOutstanding,"By invoice currency"],
    ["Paid expenses",paidExpenses,"By expense currency"],
    ["Supplier payable",supplierPayables,"Bills less payments/refunds"],
    ["Active suppliers",(suppliers.data||[]).filter(x=>x.status==="Active").length,"Registered suppliers"]
  ];
  const grid=$(".stats");if(grid)grid.innerHTML=stats.map(s=>`<div class="stat"><div class="stat-top">${s[0]}</div><strong>${s[1]}</strong><small>${s[2]}</small></div>`).join("");
  const staffResult=await supabaseClient.from("profiles").select("id",{count:"exact",head:true}).eq("active",true).in("role",["staff","accounts"]);
  if(staffResult.error)throw staffResult.error;
  const panel=$(".panel");if(panel)panel.innerHTML=`<div class="panel-head"><h3>Live business reports</h3><span class="muted">Updated from Supabase</span></div>
  <div class="list">
    <div class="list-item"><span><strong>Bookings by date / service</strong><small>${bookings.data?.length||0} total bookings across ${new Set((bookings.data||[]).map(x=>x.service_type)).size} services</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Revenue and outstanding payments</strong><small>Verified PKR ${revenue.toLocaleString("en-PK")} · Pending PKR ${outstanding.toLocaleString("en-PK")}</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Invoice balances</strong><small>${invoiceOutstanding}</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Operating expenses</strong><small>${paidExpenses}</small></span><span class="status completed">Live</span></div>
    <div class="list-item"><span><strong>Supplier payables</strong><small>${supplierPayables}</small></span><span class="status completed">Live</span></div>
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
  if(page==="vouchers")return initVoucherPage();
  return initCrud();
}
(async()=>{if(await enforceLogin()){if(document.body.dataset.page==="login")await initLogin();else{try{await initPage()}catch(e){toast(e.message||"Unable to load CRM.",true)}}}})();


async function initVoucherPage(){
  const rowsEl=$("#voucher-rows"), form=$("#voucher-form"), modal=$("#voucher-modal");
  let rows=[], customers=[], bookings=[], hotelDirectory=[];
  const money=(n,cur)=>String(cur||"PKR")+" "+Number(n||0).toLocaleString("en-PK",{maximumFractionDigits:2});
  const val=id=>$("#"+id)?.value?.trim()||"";
  const set=(id,v)=>{const el=$("#"+id);if(el)el.value=v??""};
  const customerSelect=$("#v-customer"), bookingSelect=$("#v-booking");
  const fillOptions=()=>{
    customerSelect.innerHTML='<option value="">Select customer (optional)</option>'+customers.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.full_name||x.name||"Customer")+' · '+esc(x.phone||"")+'</option>').join("");
    bookingSelect.innerHTML='<option value="">No linked booking</option>'+bookings.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.booking_number||"Booking")+' · '+esc(x.customer||"")+' · '+esc(x.service_type||"")+'</option>').join("");
  };
  try{
    // Core voucher data must load independently of the optional hotel directory.
    // Accounts users can read vouchers but intentionally cannot browse hotel master data.
    const [cr,br,vr]=await Promise.all([
      supabaseClient.from("customers").select("id,full_name,name,phone").order("created_at",{ascending:false}),
      supabaseClient.from("bookings").select("id,booking_number,customer_id,customer,service_type,travel_date,return_date,passengers,total_amount,currency").order("created_at",{ascending:false}),
      supabaseClient.from("vouchers").select("*").order("created_at",{ascending:false})
    ]);
    if(cr.error)throw new Error("Customers: "+cr.error.message);
    if(br.error)throw new Error("Bookings: "+br.error.message);
    if(vr.error)throw new Error("Vouchers: "+vr.error.message);
    customers=cr.data||[];bookings=br.data||[];rows=vr.data||[];
    const hr=await supabaseClient.from("hotels").select("id,name,city").eq("active",true).order("name");
    if(!hr.error)hotelDirectory=hr.data||[];
    else console.warn("Voucher hotel filters unavailable for this role:",hr.error.message);
    const hotelOptions=hotelDirectory.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name+" · "+x.city)+'</option>').join("");
    $("#v-makkah-hotel").innerHTML='<option value="">Select hotel</option>'+hotelOptions;
    $("#v-madinah-hotel").innerHTML='<option value="">Select hotel</option>'+hotelOptions;
    $("#filter-makkah").innerHTML='<option value="">All Makkah hotels</option>'+hotelDirectory.filter(x=>x.city==="Makkah").map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
    $("#filter-madinah").innerHTML='<option value="">All Madinah hotels</option>'+hotelDirectory.filter(x=>x.city==="Madinah").map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join("");
    fillOptions();draw();
  }catch(error){
    const message=error.message||"Unable to load vouchers.";
    toast(message,true);
    if(rowsEl)rowsEl.innerHTML='<tr><td colspan="8" class="empty">Voucher list could not load: '+esc(message)+'. Check your account access or refresh the page.</td></tr>';
    const count=$("#voucher-count");if(count)count.textContent="Unable to load";
    return;
  }
  function draw(){
    const q=val("voucher-search").toLowerCase(),status=val("filter-status"),group=val("filter-group").toLowerCase(),family=val("filter-family").toLowerCase(),branch=val("filter-branch").toLowerCase(),visa=val("filter-visa").toLowerCase(),room=val("filter-room").toLowerCase(),makkah=val("filter-makkah"),madinah=val("filter-madinah"),unbooked=$("#filter-unbooked").checked;
    const between=(v,a,b)=>{const d=String(v||"").slice(0,10);return (!a||d>=a)&&(!b||d<=b)};
    const filtered=rows.filter(x=>[x.voucher_number,x.verification_code,x.customer_name,x.customer_phone,x.voucher_type,x.destination,x.supplier_name,x.status,x.group_name,x.family_head,x.branch,x.visa_company,x.supplier_reference].join(" ").toLowerCase().includes(q))
      .filter(x=>!status||x.status===status)
      .filter(x=>!group||String(x.group_name||"").toLowerCase().includes(group))
      .filter(x=>!family||String(x.family_head||"").toLowerCase().includes(family))
      .filter(x=>!branch||String(x.branch||"").toLowerCase().includes(branch))
      .filter(x=>!visa||String(x.visa_company||"").toLowerCase().includes(visa))
      .filter(x=>!room||String(x.room_type||"").toLowerCase().includes(room))
      .filter(x=>!makkah||x.makkah_hotel_id===makkah).filter(x=>!madinah||x.madinah_hotel_id===madinah)
      .filter(x=>!unbooked||!x.booking_id)
      .filter(x=>between(x.voucher_date||x.issue_date,val("filter-voucher-from"),val("filter-voucher-to")))
      .filter(x=>between(x.start_date,val("filter-departure-from"),val("filter-departure-to")))
      .filter(x=>between(x.end_date,val("filter-return-from"),val("filter-return-to")));
    const limit=val("filter-limit")==="All"?filtered.length:Number(val("filter-limit")||50),visible=filtered.slice(0,limit);
    rowsEl.innerHTML=visible.map(x=>'<tr><td><strong>'+esc(x.voucher_number)+'</strong><small style="display:block;color:#718096">Issued '+esc(x.issue_date||"")+'</small></td><td>'+esc(x.customer_name)+'<small style="display:block;color:#718096">'+esc(x.customer_phone||"")+'</small></td><td>'+esc(x.voucher_type)+'<small style="display:block;color:#718096">'+esc([x.service_name,x.group_name?"Group: "+x.group_name:"",x.family_head?"Head: "+x.family_head:""].filter(Boolean).join(" · "))+'</small></td><td>'+esc(x.destination||"—")+'</td><td>'+esc(x.start_date||"—")+(x.end_date?" → "+esc(x.end_date):"")+'</td><td>'+money(x.total_amount,x.currency)+'</td><td><span class="status '+esc(String(x.status).toLowerCase())+'">'+esc(x.status)+'</span></td><td><button class="btn" data-print="'+esc(x.id)+'">Print / PDF</button> <button class="btn" data-share="'+esc(x.id)+'">WhatsApp</button> '+'<button class="btn" data-history="'+esc(x.id)+'">History</button> '+(canWrite("vouchers")?'<button class="btn" data-transition="'+esc(x.id)+'">Change status</button> <button class="btn" data-edit="'+esc(x.id)+'">Edit</button> ':"")+(canDelete("vouchers")?'<button class="btn danger" data-delete="'+esc(x.id)+'">Delete</button>':"")+'</td></tr>').join("")||'<tr><td colspan="8" class="empty">No vouchers found. Create the first voucher using “Create Voucher”.</td></tr>';
    $("#voucher-count").textContent=visible.length+" shown · "+filtered.length+" matching voucher"+(filtered.length===1?"":"s");
  }
  function customerChanged(){
    const c=customers.find(x=>x.id===val("v-customer"));
    if(c){set("v-customer-name",c.full_name||c.name||"");set("v-phone",c.phone||"");if(!val("v-lead-guest"))set("v-lead-guest",c.full_name||c.name||"");}
  }
  function bookingChanged(){
    const b=bookings.find(x=>x.id===val("v-booking"));if(!b)return;
    if(b.customer_id){set("v-customer",b.customer_id);customerChanged();}
    if(b.customer)set("v-customer-name",b.customer);if(b.customer&&!val("v-lead-guest"))set("v-lead-guest",b.customer);
    if(b.service_type){set("v-service",b.service_type);const type=b.service_type.toLowerCase();set("v-type",type.includes("flight")?"Flight/Ticket":type.includes("transport")?"Transport":type.includes("tour")?"Tour/Ziyarat":type.includes("hotel")?"Hotel":"Umrah Package");}
    set("v-start",b.travel_date||"");set("v-end",b.return_date||"");set("v-guests",b.passengers||1);set("v-amount",b.total_amount||0);set("v-currency",b.currency||"PKR");
  }
  function openVoucher(x={}){
    set("v-id",x.id||"");set("v-customer",x.customer_id||"");set("v-booking",x.booking_id||"");set("v-customer-name",x.customer_name||"");set("v-phone",x.customer_phone||"");
    set("v-type",x.voucher_type||"Hotel");set("v-voucher-date",x.voucher_date||x.issue_date||new Date().toISOString().slice(0,10));set("v-group-name",x.group_name||"");set("v-family-head",x.family_head||"");set("v-branch",x.branch||"");set("v-visa-company",x.visa_company||"");set("v-makkah-hotel",x.makkah_hotel_id||"");set("v-madinah-hotel",x.madinah_hotel_id||"");set("v-service",x.service_name||"");set("v-supplier",x.supplier_name||"");set("v-reference",x.supplier_reference||"");set("v-destination",x.destination||"");set("v-start",x.start_date||"");set("v-end",x.end_date||"");set("v-guests",x.guest_count||1);set("v-room",x.room_or_vehicle||"");set("v-currency",x.currency||"PKR");set("v-amount",x.total_amount??0);set("v-status",x.status||"Draft");set("v-notes",x.notes||"");set("v-terms",x.terms||"");set("v-airline",x.airline||"");set("v-flight-number",x.flight_number||"");set("v-departure-time",x.departure_time||"");set("v-pickup-time",x.pickup_time||"");set("v-pickup-location",x.pickup_location||"");set("v-dropoff-location",x.dropoff_location||"");set("v-hotel-address",x.hotel_address||"");set("v-room-type",x.room_type||"");set("v-lead-guest",x.lead_guest_name||x.customer_name||"");set("v-service-details",x.service_details?.description||"");
    $("#voucher-modal-title").textContent=x.id?"Edit Voucher":"Create Voucher";
    modal.classList.add("open");modal.setAttribute("aria-hidden","false");
  }
  function closeVoucher(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");}
  function printVoucher(x){
    const w=window.open("","_blank","width=900,height=900");if(!w){toast("Please allow pop-ups to print the voucher.",true);return;}
    const verifyUrl=new URL("../voucher-verify.html?code="+encodeURIComponent(x.verification_code),window.location.href).href;
    const detailRows=[["Group",x.group_name],["Family head",x.family_head],["Branch",x.branch],["Visa company",x.visa_company],["Makkah hotel",hotelDirectory.find(h=>h.id===x.makkah_hotel_id)?.name||""],["Madinah hotel",hotelDirectory.find(h=>h.id===x.madinah_hotel_id)?.name||""],["Lead guest / passenger",x.lead_guest_name],["Airline",x.airline],["Flight number",x.flight_number],["Departure time",x.departure_time],["Pickup time",x.pickup_time],["Pickup location",x.pickup_location],["Drop-off location",x.dropoff_location],["Hotel address",x.hotel_address],["Room type",x.room_type]].filter(r=>r[1]);
    const fields=[["Customer",x.customer_name],["Phone",x.customer_phone],["Voucher type",x.voucher_type],["Service",x.service_name],["Supplier / Hotel",x.supplier_name],["Supplier reference / PNR",x.supplier_reference],["Destination / Route",x.destination],["Travel / Check-in",x.start_date],["Return / Check-out",x.end_date],["Guests / Passengers",x.guest_count],["Room / Vehicle",x.room_or_vehicle],["Status",x.status],["Total amount",money(x.total_amount,x.currency)],["Issue date",x.issue_date],...detailRows];
    w.document.write('<!doctype html><html><head><title>'+esc(x.voucher_number)+'</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:14px Arial,sans-serif;color:#18263b;margin:34px}.head{display:flex;justify-content:space-between;border-bottom:3px solid #0b4777;padding-bottom:16px}.brand{font-size:24px;font-weight:bold;color:#07548b}.no{font-size:20px;font-weight:bold}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:24px 0}.item{border:1px solid #d8e1ea;border-radius:8px;padding:12px}.item small{display:block;color:#64748b;margin-bottom:5px}.item strong{font-size:15px}.section{margin-top:20px}.qr{display:flex;justify-content:space-between;align-items:center;gap:18px;border-top:1px solid #d8e1ea;padding-top:18px;margin-top:26px}.muted{color:#64748b;font-size:12px;overflow-wrap:anywhere}@media print{body{margin:18mm}}@media(max-width:600px){.grid{grid-template-columns:1fr}.qr{align-items:flex-start;flex-direction:column}}</style></head><body><div class="head"><div><div class="brand">MEEQAN TRAVEL & TOURS</div><div class="muted">OFFICIAL SERVICE VOUCHER</div></div><div class="no">'+esc(x.voucher_number)+'</div></div><div class="grid">'+fields.map(([a,b])=>'<div class="item"><small>'+esc(a)+'</small><strong>'+esc(b||"—")+'</strong></div>').join("")+'</div><div class="section"><strong>Service-specific details</strong><p>'+esc(x.service_details?.description||"—")+'</p><strong>Notes</strong><p>'+esc(x.notes||"—")+'</p><strong>Terms & Conditions</strong><p>'+esc(x.terms||"Please present this voucher to the service provider. Subject to supplier confirmation and applicable terms.")+'</p></div><div class="qr"><div><strong>Online voucher verification</strong><p class="muted">Scan the QR code or open the link below to verify the voucher status.</p><a href="'+esc(verifyUrl)+'">'+esc(verifyUrl)+'</a></div><div id="voucher-qr" aria-label="Voucher QR code"></div></div><p class="muted">This voucher confirms the service details shown above. It is not a payment receipt. Please confirm flight tickets and supplier bookings with the issuing provider.</p><script src="https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"><\/script><script>window.onload=function(){if(window.QRCode)new QRCode(document.getElementById("voucher-qr"),{text:'+JSON.stringify(verifyUrl)+',width:150,height:150});setTimeout(function(){window.print()},700)};<\/script></body></html>');
    w.document.close();
  }
  $("#voucher-history-close")?.addEventListener("click",()=>{$("#voucher-history-panel").hidden=true;});
  customerSelect.addEventListener("change",customerChanged);bookingSelect.addEventListener("change",bookingChanged);
  ["voucher-search","filter-status","filter-group","filter-family","filter-branch","filter-visa","filter-makkah","filter-madinah","filter-room","filter-unbooked","filter-voucher-from","filter-voucher-to","filter-departure-from","filter-departure-to","filter-return-from","filter-return-to","filter-limit"].forEach(id=>$("#"+id)?.addEventListener("input",draw));
  $("#voucher-filter-reset").addEventListener("click",()=>{["filter-status","filter-group","filter-family","filter-branch","filter-visa","filter-makkah","filter-madinah","filter-room","filter-voucher-from","filter-voucher-to","filter-departure-from","filter-departure-to","filter-return-from","filter-return-to"].forEach(id=>set(id,""));$("#filter-unbooked").checked=false;set("filter-limit","50");set("voucher-search","");draw()});
  $("#voucher-add").addEventListener("click",()=>{if(canWrite("vouchers"))openVoucher()});
  $("#voucher-close").addEventListener("click",closeVoucher);$("#voucher-cancel").addEventListener("click",closeVoucher);
  modal.addEventListener("click",e=>{if(e.target===modal)closeVoucher()});
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    if(!canWrite("vouchers")){toast("Your role cannot create or edit vouchers. Admin or Staff access is required.",true);return;}
    const saveButton=form.querySelector('button[type="submit"]');
    if(saveButton?.disabled)return;
    if(saveButton){saveButton.disabled=true;saveButton.textContent="Saving voucher…";}
    try{
      const id=val("v-id"),customerName=val("v-customer-name");
      if(!customerName)throw new Error("Please enter the customer name.");
      const startDate=val("v-start"),endDate=val("v-end"),guestCount=Number(val("v-guests")||1),totalAmount=Number(val("v-amount")||0);
      if(startDate&&endDate&&endDate<startDate)throw new Error("End date cannot be before the start date.");
      if(!Number.isInteger(guestCount)||guestCount<1||totalAmount<0||!Number.isFinite(totalAmount))throw new Error("Please check the guest count and amount.");
      const requestedStatus=val("v-status")||"Draft";
      if(!id&&["Final","Void","Used","Expired","Cancelled"].includes(requestedStatus))throw new Error("Create the voucher as Draft or Pending first, then use Change status. Final and Void require Admin approval.");
      const payload={
        customer_id:val("v-customer")||null,booking_id:val("v-booking")||null,group_name:val("v-group-name")||null,
        family_head:val("v-family-head")||null,branch:val("v-branch")||null,visa_company:val("v-visa-company")||null,
        makkah_hotel_id:val("v-makkah-hotel")||null,madinah_hotel_id:val("v-madinah-hotel")||null,
        voucher_date:val("v-voucher-date")||new Date().toISOString().slice(0,10),customer_name:customerName,
        customer_phone:val("v-phone")||null,voucher_type:val("v-type"),service_name:val("v-service")||null,
        supplier_name:val("v-supplier")||null,supplier_reference:val("v-reference")||null,destination:val("v-destination")||null,
        start_date:startDate||null,end_date:endDate||null,guest_count:guestCount,room_or_vehicle:val("v-room")||null,
        currency:val("v-currency")||"PKR",total_amount:totalAmount,notes:val("v-notes")||null,terms:val("v-terms")||null,
        airline:val("v-airline")||null,flight_number:val("v-flight-number")||null,departure_time:val("v-departure-time")||null,
        pickup_time:val("v-pickup-time")||null,pickup_location:val("v-pickup-location")||null,
        dropoff_location:val("v-dropoff-location")||null,hotel_address:val("v-hotel-address")||null,
        room_type:val("v-room-type")||null,lead_guest_name:val("v-lead-guest")||null,
        service_details:{description:val("v-service-details")||""}
      };
      if(!id){payload.issued_by=currentSession.user.id;payload.status=requestedStatus;}
      else payload.updated_at=new Date().toISOString();
      const result=id
        ? await supabaseClient.from("vouchers").update(payload).eq("id",id).select("*")
        : await supabaseClient.from("vouchers").insert(payload).select("*");
      if(result.error){
        const err=result.error;
        const detail=[err.message,err.code&&("Code: "+err.code),err.details&&("Details: "+err.details),err.hint&&("Hint: "+err.hint)].filter(Boolean).join(" · ");
        throw new Error(detail||"Supabase rejected the voucher save.");
      }
      if(!result.data?.length)throw new Error("Supabase did not confirm the voucher save. Check your active account role and database permissions.");
      if(id&&requestedStatus!==rows.find(v=>v.id===id)?.status){
        const transition=await supabaseClient.rpc("transition_voucher_status",{p_voucher_id:id,p_new_status:requestedStatus,p_note:"Changed from Voucher Management"});
        if(transition.error)throw new Error("Voucher details saved, but status was not changed: "+transition.error.message);
      }
      closeVoucher();
      const refreshed=await supabaseClient.from("vouchers").select("*").order("created_at",{ascending:false});
      if(refreshed.error){
        toast("Voucher saved, but list refresh failed: "+refreshed.error.message,true);
        return;
      }
      rows=refreshed.data||[];draw();
      toast(id?"Voucher updated successfully.":"Voucher created successfully.");
    }catch(error){
      console.error("Meeqan voucher save failed:",error);
      toast(error?.message||"Unexpected error while saving the voucher. Check the browser console.",true);
    }finally{
      if(saveButton){saveButton.disabled=false;saveButton.textContent="Save Voucher";}
    }
  });
  rowsEl.addEventListener("click",async e=>{
    const b=e.target.closest("button");if(!b)return;const x=rows.find(v=>v.id===b.dataset.edit||v.id===b.dataset.print||v.id===b.dataset.share||v.id===b.dataset.delete||v.id===b.dataset.transition||v.id===b.dataset.history);if(!x)return;
    if(b.dataset.history){const historyPanel=$("#voucher-history-panel"),historyRows=$("#voucher-history-rows");historyPanel.hidden=false;historyRows.innerHTML='<tr><td colspan="4" class="empty">Loading status history…</td></tr>';$("#voucher-history-title").textContent="Status history · "+x.voucher_number;const h=await supabaseClient.from("voucher_status_history").select("old_status,new_status,note,changed_at,changed_by").eq("voucher_id",x.id).order("changed_at",{ascending:false});if(h.error){historyRows.innerHTML='<tr><td colspan="4" class="empty">History is not available yet. Apply the approved voucher lifecycle migration first.</td></tr>';toast(h.error.message,true);}else{historyRows.innerHTML=(h.data||[]).map(v=>'<tr><td>'+esc(new Date(v.changed_at).toLocaleString())+'</td><td>'+esc(v.old_status||"—")+'</td><td>'+esc(v.new_status)+'</td><td>'+esc(v.note||"—")+'</td></tr>').join("")||'<tr><td colspan="4" class="empty">No history recorded.</td></tr>';historyPanel.scrollIntoView({behavior:"smooth",block:"start"});}return;}
    if(b.dataset.transition){if(!canWrite("vouchers"))return;const choices=["Draft","Pending","Confirmed","Final","Void","Cancelled","Used","Expired"];const next=prompt("Current status: "+x.status+"\nEnter new status: "+choices.join(", "));if(!next)return;const normalized=choices.find(v=>v.toLowerCase()===next.trim().toLowerCase());if(!normalized){toast("Invalid status. Choose: "+choices.join(", "),true);return;}const note=prompt("Optional reason / note:")||null;const tr=await supabaseClient.rpc("transition_voucher_status",{p_voucher_id:x.id,p_new_status:normalized,p_note:note});if(tr.error){toast(tr.error.message||"Status transition failed. Ensure the voucher lifecycle migration is applied.",true);return;}const refreshed=await supabaseClient.from("vouchers").select("*").eq("id",x.id).single();if(refreshed.error){toast("Status changed, but refresh failed: "+refreshed.error.message,true);return;}rows=rows.map(v=>v.id===x.id?refreshed.data:v);draw();toast("Voucher status updated.");return;}
    if(b.dataset.print)printVoucher(x);
    if(b.dataset.share){const verifyUrl=new URL("../voucher-verify.html?code="+encodeURIComponent(x.verification_code),window.location.href).href;const msg="Meeqan Travel & Tours voucher "+x.voucher_number+"\nType: "+x.voucher_type+"\nCustomer: "+x.customer_name+"\nDestination: "+(x.destination||"—")+"\nDates: "+(x.start_date||"—")+" to "+(x.end_date||"—")+"\nStatus: "+x.status+"\nVerify online: "+verifyUrl;window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank","noopener");}
    if(b.dataset.edit)openVoucher(x);
    if(b.dataset.delete&&canDelete("vouchers")&&confirm("Delete this voucher permanently?")){const r=await supabaseClient.from("vouchers").delete().eq("id",x.id).select("id");if(r.error){toast(r.error.message,true);return;}if(!r.data?.length){const check=await supabaseClient.from("vouchers").select("id").eq("id",x.id).maybeSingle();toast(check.data?"Supabase blocked voucher deletion. Check Admin role and voucher DELETE policy.":"Voucher was already removed. Refresh the list.",true);return;}rows=rows.filter(v=>v.id!==x.id);draw();toast("Voucher deleted.");}
  });
  if(!canWrite("vouchers"))$("#voucher-add").disabled=true;
}
