/* Meeqan customer self-service portal. All customer data access is enforced by Supabase RLS. */
(() => {
  const client = window.meeqanSupabase;
  const $ = id => document.getElementById(id);
  const authPanel = $("auth-panel"), dashboard = $("dashboard-panel"), message = $("auth-message");
  const loginForm = $("login-form"), registerForm = $("register-form"), resetForm = $("reset-form"), newPasswordForm = $("new-password-form");
  if (!client) { message.textContent = "Secure connection is unavailable. Please contact Meeqan."; message.className = "portal-message error"; return; }
  $("year").textContent = new Date().getFullYear();
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const showMessage = (text, type="") => { message.textContent = text; message.className = "portal-message" + (type ? " "+type : ""); };
  let customerVouchers = [];
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const queryParams = new URLSearchParams(window.location.search);
  let inviteFlow = hashParams.get("type") === "invite" || queryParams.get("type") === "invite";
  const authError = hashParams.get("error_description") || queryParams.get("error_description");
  if (authError) showMessage(decodeURIComponent(authError.replace(/\\+/g, " ")), "error");
  const showMode = mode => {
    loginForm.hidden = mode !== "login"; registerForm.hidden = mode !== "register"; resetForm.hidden = mode !== "reset"; newPasswordForm.hidden = mode !== "password";
    $("tab-login").classList.toggle("active", mode === "login"); $("tab-register").classList.toggle("active", mode === "register");
    $("tab-login").parentElement.hidden = mode === "reset" || mode === "password"; showMessage("");
  };
  $("tab-login").addEventListener("click", () => showMode("login"));
  $("tab-register").addEventListener("click", () => showMode("register"));
  $("forgot-link").addEventListener("click", e => { e.preventDefault(); $("reset-email").value = $("login-email").value.trim(); showMode("reset"); });
  $("back-login").addEventListener("click", e => { e.preventDefault(); showMode("login"); });
  const busy = (form, value, label) => { const button=form.querySelector('button[type="submit"]'); if(button){button.disabled=value;button.textContent=value?"Please wait…":label;} };
  loginForm.addEventListener("submit", async e => {
    e.preventDefault(); showMessage(""); busy(loginForm,true,"Sign In to Customer Portal");
    const {error}=await client.auth.signInWithPassword({email:$("login-email").value.trim(),password:$("login-password").value});
    busy(loginForm,false,"Sign In to Customer Portal");
    if(error){showMessage(error.message || "Unable to sign in.", "error");return;}
    await loadPortal();
  });
  registerForm.addEventListener("submit", async e => {
    e.preventDefault();
    const email=$("register-email").value.trim().toLowerCase();
    const password=$("register-password").value;
    if(password.length<8){showMessage("Please use a password with at least 8 characters.","error");return;}
    busy(registerForm,true,"Create Customer Account");
    const {data,error}=await client.auth.signUp({
      email,
      password,
      options:{
        emailRedirectTo:window.location.origin+window.location.pathname,
        data:{
          account_type:"customer",
          full_name:$("register-name").value.trim(),
          phone:$("register-phone").value.trim(),
          country:$("register-country").value.trim()
        }
      }
    });
    busy(registerForm,false,"Create Customer Account");
    if(error){showMessage(error.message||"Unable to create your account.","error");return;}
    if(data?.session) await client.auth.signOut();
    showMode("login");
    showMessage("Your account request has been created. Check your email to verify your address. After verification, Meeqan will link your login to your customer record and booking. You can then sign in here.","success");
  });
  resetForm.addEventListener("submit", async e => {
    e.preventDefault(); busy(resetForm,true,"Send Password Reset Email");
    const {error}=await client.auth.resetPasswordForEmail($("reset-email").value.trim(),{redirectTo:window.location.origin+window.location.pathname});
    busy(resetForm,false,"Send Password Reset Email");
    showMessage(error ? (error.message || "Unable to send reset email.") : "Password reset email sent. Check your inbox.", error?"error":"success");
  });
  newPasswordForm.addEventListener("submit", async e => {
    e.preventDefault();
    const password=$("new-password").value, confirm=$("confirm-password").value;
    if(password.length<8){showMessage("Use a password with at least 8 characters.","error");return;}
    if(password!==confirm){showMessage("Passwords do not match.","error");return;}
    busy(newPasswordForm,true,"Update Password");
    const {error}=await client.auth.updateUser({password});
    busy(newPasswordForm,false,"Update Password");
    if(error){showMessage(error.message || "Unable to update password.","error");return;}
    inviteFlow=false;
    showMessage("Password saved. Opening your customer portal…","success");
    await loadPortal();
  });
  $("voucher-list").addEventListener("click",e=>{
    const button=e.target.closest("[data-voucher-print]");if(!button)return;
    const v=customerVouchers[Number(button.dataset.voucherPrint)];if(!v)return;
    const rows=[["Voucher number",v.voucher_number],["Verification code",v.verification_code],["Type",v.voucher_type],["Service",v.service_name],["Destination",v.destination],["Lead traveller",v.lead_guest_name],["Travel dates",(v.start_date||"—")+" to "+(v.end_date||"—")],["Travellers",v.guest_count],["Room / Vehicle",v.room_type||v.room_or_vehicle],["Hotel address",v.hotel_address],["Amount",v.total_amount+" "+v.currency],["Status",v.status]];
    const win=window.open("","_blank");if(!win){showMessage("Please allow pop-ups to print your voucher.","error");return;}win.opener=null;
    win.document.write("<!doctype html><html><head><title>Meeqan Voucher</title><style>body{font:15px Arial;padding:32px;color:#173b35}h1{color:#073b36}table{width:100%;border-collapse:collapse}td{padding:10px;border-bottom:1px solid #ddd}td:first-child{font-weight:bold;width:32%}</style></head><body><h1>Meeqan Travel & Tours</h1><h2>Official Travel Voucher</h2><table>"+rows.map(r=>"<tr><td>"+escapeHtml(r[0])+"</td><td>"+escapeHtml(r[1]??"—")+"</td></tr>").join("")+"</table><p>For verification, use the voucher number and verification code above.</p><script>window.onload=()=>window.print()<\/script></body></html>");
    win.document.close();
  });
  $("signout-button").addEventListener("click", async () => { await client.auth.signOut(); dashboard.hidden=true;authPanel.hidden=false;showMode("login"); });
  async function loadPortal(){
    showMessage(""); const {data:{session},error:sessionError}=await client.auth.getSession();
    if(sessionError || !session){dashboard.hidden=true;authPanel.hidden=false;return;}
    const {data:activation,error:activationError}=await client.functions.invoke("activate-pilgrim-portal",{body:{}});
    if(activationError||!activation?.success){dashboard.hidden=true;authPanel.hidden=false;showMessage(activation?.error||activationError?.message||"Your invitation is not active. Contact Meeqan support.","error");return;}
    if(inviteFlow){showMode("password");showMessage("Welcome to Meeqan. Please create your private password to continue.","success");return;}
    const {data:link,error:linkError}=await client.from("customer_accounts").select("customer_id,booking_id,status,expires_at").eq("user_id",session.user.id).maybeSingle();
    if(linkError || !link){await client.auth.signOut();dashboard.hidden=true;authPanel.hidden=false;showMessage(linkError?.message || "This login is not linked to a customer profile yet. Please contact Meeqan to link an existing customer account.", "error");return;}
    const customerId=link.customer_id;
    const scoped = query => link.booking_id ? query.eq("booking_id",link.booking_id) : query;
    if(link.status!=="active"||(link.expires_at&&new Date(link.expires_at).getTime()<=Date.now())){await client.auth.signOut();dashboard.hidden=true;authPanel.hidden=false;showMessage("Your trip portal access has ended. Please contact Meeqan if you need assistance.","error");return;}
    const [customerRes,bookingRes,quotationRes,invoiceRes,paymentRes,visaRes,flightRes,transportRes,pilgrimRes,voucherRes,paymentProofRes,travelDocsRes,supportRes,notificationsRes]=await Promise.all([
      client.from("customers").select("full_name,email,phone,country").eq("id",customerId).maybeSingle(),
      link.booking_id ? client.from("bookings").select("booking_number,service_type,travel_date,return_date,passengers,status,total_amount,currency,created_at").eq("id",link.booking_id).limit(1) : client.from("bookings").select("booking_number,service_type,travel_date,return_date,passengers,status,total_amount,currency,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(30),
      scoped(client.from("quotations").select("quotation_number,issue_date,valid_until,status,currency,total,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(30)),
      scoped(client.from("invoices").select("invoice_number,issue_date,due_date,status,currency,total,paid_amount,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(30)),
      scoped(client.from("payments").select("amount,currency,payment_method,reference_number,payment_date,status,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(30)),
      scoped(client.from("visa_cases").select("country,type,submitted,application_status,documents_status,passport_expiry,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(20)),
      scoped(client.from("flight_requests").select("airline,origin,destination,departure_date,return_date,passengers,status,reference_number,pnr,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(20)),
      scoped(client.from("transport_requests").select("pickup_location,dropoff_location,pickup_at,vehicle_type,passengers,status,created_at").eq("customer_id",customerId).order("created_at",{ascending:false}).limit(20)),
      scoped(client.from("pilgrim_submissions").select("id,full_name,date_of_birth,nationality,phone,address,passport_number,passport_issue_date,passport_expiry_date,family_members,document_paths,status,admin_note,created_at").eq("user_id",session.user.id)).order("created_at",{ascending:false}).limit(10),
      scoped(client.from("vouchers").select("voucher_number,verification_code,voucher_type,service_name,destination,start_date,end_date,guest_count,room_or_vehicle,currency,total_amount,status,hotel_address,room_type,lead_guest_name,created_at").eq("customer_id",customerId)).in("status",["Final","Confirmed","Used","Expired"]).order("created_at",{ascending:false}).limit(30),
      scoped(client.from("pilgrim_payment_submissions").select("id,amount,currency,payment_method,payment_date,reference_number,status,admin_note,created_at").eq("user_id",session.user.id)).order("created_at",{ascending:false}).limit(20),
      scoped(client.from("pilgrim_travel_documents").select("id,document_type,title,description,storage_path,file_name,created_at").eq("user_id",session.user.id).eq("is_published",true)).order("created_at",{ascending:false}).limit(50),
      scoped(client.from("pilgrim_support_requests").select("id,category,subject,message,status,admin_reply,created_at,updated_at").eq("user_id",session.user.id)).order("created_at",{ascending:false}).limit(30),
      scoped(client.from("pilgrim_notifications").select("id,category,title,body,read_at,created_at").eq("user_id",session.user.id)).order("created_at",{ascending:false}).limit(50)
    ]);
    const failed=[customerRes,bookingRes,quotationRes,invoiceRes,paymentRes,visaRes,flightRes,transportRes,pilgrimRes,voucherRes,paymentProofRes,travelDocsRes,supportRes,notificationsRes].find(x=>x.error);
    if(failed){showMessage(failed.error.message || "Unable to load your account records.", "error");return;}
    customerVouchers=voucherRes.data||[];
    const travelDocs=await Promise.all((travelDocsRes.data||[]).map(async d=>{
      const {data,error}=await client.storage.from("meeqan-private-documents").createSignedUrl(d.storage_path,300);
      return '<div class="portal-row"><span><strong>'+escapeHtml(d.title)+'</strong><small>'+escapeHtml(d.document_type.replaceAll("_"," "))+' · '+escapeHtml(d.file_name)+'</small></span><span>'+(error?'<span class="portal-pill">Unavailable</span>':'<a class="portal-link" target="_blank" rel="noopener" href="'+escapeHtml(data.signedUrl)+'">Open / Download</a>')+'</span></div>';
    }));
    $("travel-document-list").innerHTML=travelDocs.length?travelDocs.join(""):'<div class="portal-empty">Your approved travel documents will appear here when Meeqan uploads them.</div>';

    const proofRows=paymentProofRes.data||[];
    const supportRows=supportRes.data||[];
    $("support-list").innerHTML=supportRows.length?supportRows.map(x=>'<div class="portal-row"><span><strong>'+escapeHtml(x.subject)+'</strong><small>'+escapeHtml(x.category)+' · '+escapeHtml(x.message)+(x.admin_reply?" · Meeqan reply: "+escapeHtml(x.admin_reply):"")+'</small></span><span class="portal-pill">'+escapeHtml(x.status)+'</span></div>').join(""):'<div class="portal-empty">No support requests yet.</div>';
    const notices=notificationsRes.data||[];
    $("notification-list").innerHTML=notices.length?notices.map(n=>'<div class="portal-row"><span><strong>'+escapeHtml(n.title)+'</strong><small>'+escapeHtml(n.body)+' · '+escapeHtml(new Date(n.created_at).toLocaleString())+'</small></span><span>'+(n.read_at?'<span class="portal-pill">Read</span>':'<button class="portal-primary" type="button" data-notification-read="'+escapeHtml(n.id)+'">Mark read</button>')+'</span></div>').join(""):'<div class="portal-empty">No notifications yet. Meeqan will post important trip updates here.</div>';

    $("payment-proof-list").innerHTML=proofRows.length?proofRows.map(x=>'<div class="portal-row"><span><strong>'+escapeHtml(Number(x.amount||0).toLocaleString())+' '+escapeHtml(x.currency)+'</strong><small>'+escapeHtml(x.payment_date)+' · '+escapeHtml(x.payment_method)+' · '+escapeHtml(x.reference_number||"No reference")+(x.admin_note?" · Meeqan: "+escapeHtml(x.admin_note):"")+'</small></span><span class="portal-pill">'+escapeHtml(x.status)+'</span></div>').join(""):'<div class="portal-empty">No payment proofs submitted yet.</div>';

    $("voucher-list").innerHTML=customerVouchers.length?customerVouchers.map((v,i)=>'<div class="portal-row"><span><strong>'+escapeHtml(v.voucher_number||"Official Voucher")+' · '+escapeHtml(v.voucher_type||"Travel service")+'</strong><small>'+escapeHtml(v.service_name||v.destination||"Meeqan service")+' · '+escapeHtml(v.start_date||"Date pending")+(v.end_date?" to "+escapeHtml(v.end_date):"")+' · '+escapeHtml(v.guest_count||1)+' traveller(s)</small></span><span><span class="portal-pill">'+escapeHtml(v.status)+'</span> <button class="portal-primary" type="button" data-voucher-print="'+i+'">Print / Save PDF</button></span></div>').join(""):'<div class="portal-empty">Your approved vouchers will appear here when Meeqan issues them.</div>';
    const customer=customerRes.data||{};
    const submissions=pilgrimRes.data||[];
    const latest=submissions[0];
    if(latest){$("pilgrim-name").value=latest.full_name||"";$("pilgrim-dob").value=latest.date_of_birth||"";$("pilgrim-nationality").value=latest.nationality||"";$("pilgrim-phone").value=latest.phone||"";$("pilgrim-address").value=latest.address||"";$("pilgrim-passport").value=latest.passport_number||"";$("pilgrim-issue").value=latest.passport_issue_date||"";$("pilgrim-expiry").value=latest.passport_expiry_date||"";$("pilgrim-family").value=(latest.family_members||[]).map(x=>[x.full_name,x.date_of_birth,x.passport_number].filter(Boolean).join(" | ")).join("\n");}
    $("pilgrim-submission-list").innerHTML=submissions.length?submissions.map(x=>'<div class="portal-row"><span><strong>'+escapeHtml(x.full_name||"Traveller details")+'</strong><small>'+escapeHtml(new Date(x.created_at).toLocaleDateString())+(x.admin_note?' · Meeqan: '+escapeHtml(x.admin_note):'')+'</small></span><span class="portal-pill">'+escapeHtml(x.status||"Submitted")+'</span></div>').join(""):'<div class="portal-empty">No details submitted yet.</div>';
    $("welcome-name").textContent="Welcome, "+(customer.full_name||"Customer");
    $("customer-email").textContent=customer.email||session.user.email||"";
    const bookings=bookingRes.data||[],quotations=quotationRes.data||[],invoices=invoiceRes.data||[],payments=paymentRes.data||[],visas=visaRes.data||[],flights=flightRes.data||[],transports=transportRes.data||[];
    $("booking-count").textContent=bookings.length;$("quotation-count").textContent=quotations.length;$("invoice-count").textContent=invoices.length;$("payment-count").textContent=payments.length;$("visa-count").textContent=visas.length;
    $("booking-list").innerHTML=bookings.length?bookings.map(b=>'<div class="portal-row"><span><strong>'+escapeHtml(b.booking_number||"Booking")+' · '+escapeHtml(b.service_type||"Travel service")+'</strong><small>Travel: '+escapeHtml(b.travel_date||"To be scheduled")+(b.return_date?" · Return: "+escapeHtml(b.return_date):"")+' · Passengers: '+escapeHtml(b.passengers??1)+' · '+escapeHtml(Number(b.total_amount||0).toLocaleString())+' '+escapeHtml(b.currency||"PKR")+'</small></span><span class="portal-pill">'+escapeHtml(b.status||"Pending")+'</span></div>').join(""):'<div class="portal-empty">No bookings are linked to your account yet.</div>';
    $("quotation-list").innerHTML=quotations.length?quotations.map(q=>'<div class="portal-row"><span><strong>'+escapeHtml(q.quotation_number||"Quotation")+'</strong><small>Issued: '+escapeHtml(q.issue_date||"")+' · Valid until: '+escapeHtml(q.valid_until||"Not specified")+' · '+escapeHtml(Number(q.total||0).toLocaleString())+' '+escapeHtml(q.currency||"PKR")+'</small></span><span class="portal-pill">'+escapeHtml(q.status||"Draft")+'</span></div>').join(""):'<div class="portal-empty">No quotations are linked to your account yet.</div>';
    $("invoice-list").innerHTML=invoices.length?invoices.map(i=>'<div class="portal-row"><span><strong>'+escapeHtml(i.invoice_number||"Invoice")+' · '+escapeHtml(Number(i.total||0).toLocaleString())+' '+escapeHtml(i.currency||"PKR")+'</strong><small>Issued: '+escapeHtml(i.issue_date||"")+' · Due: '+escapeHtml(i.due_date||"Not specified")+' · Paid: '+escapeHtml(Number(i.paid_amount||0).toLocaleString())+'</small></span><span class="portal-pill">'+escapeHtml(i.status||"Draft")+'</span></div>').join(""):'<div class="portal-empty">No invoices are linked to your account yet.</div>';
    $("flight-list").innerHTML=flights.length?flights.map(f=>'<div class="portal-row"><span><strong>'+escapeHtml(f.airline||"Flight request")+' · '+escapeHtml(f.origin||"")+' → '+escapeHtml(f.destination||"")+'</strong><small>Departure: '+escapeHtml(f.departure_date||"Not scheduled")+' · Passengers: '+escapeHtml(f.passengers??1)+' · Reference: '+escapeHtml(f.pnr||f.reference_number||"Pending")+'</small></span><span class="portal-pill">'+escapeHtml(f.status||"Requested")+'</span></div>').join(""):'<div class="portal-empty">No flight requests are linked to your account yet.</div>';
    $("transport-list").innerHTML=transports.length?transports.map(t=>'<div class="portal-row"><span><strong>'+escapeHtml(t.vehicle_type||"Transport request")+'</strong><small>'+escapeHtml(t.pickup_location||"Pickup pending")+' → '+escapeHtml(t.dropoff_location||"Drop-off pending")+' · '+escapeHtml(t.pickup_at||"Time pending")+' · Passengers: '+escapeHtml(t.passengers??1)+'</small></span><span class="portal-pill">'+escapeHtml(t.status||"Requested")+'</span></div>').join(""):'<div class="portal-empty">No transport requests are linked to your account yet.</div>';
    $("payment-list").innerHTML=payments.length?payments.map(p=>'<div class="portal-row"><span><strong>'+escapeHtml(Number(p.amount||0).toLocaleString())+' '+escapeHtml(p.currency||"PKR")+'</strong><small>'+escapeHtml(p.payment_date||"")+' · '+escapeHtml(p.payment_method||"Payment")+' · '+escapeHtml(p.reference_number||"No reference")+'</small></span><span class="portal-pill">'+escapeHtml(p.status||"Pending")+'</span></div>').join(""):'<div class="portal-empty">No payment records are linked to your account yet.</div>';
    $("visa-list").innerHTML=visas.length?visas.map(v=>'<div class="portal-row"><span><strong>'+escapeHtml(v.country||"Visa application")+' · '+escapeHtml(v.type||"Visa")+'</strong><small>Documents: '+escapeHtml(v.documents_status||"Pending")+(v.passport_expiry?" · Passport expiry: "+escapeHtml(v.passport_expiry):"")+'</small></span><span class="portal-pill">'+escapeHtml(v.application_status||"Not started")+'</span></div>').join(""):'<div class="portal-empty">No visa applications are linked to your account yet.</div>';
    authPanel.hidden=true;dashboard.hidden=false;
  }

  $("pilgrim-details-form").addEventListener("submit",async e=>{
    e.preventDefault();const status=$("pilgrim-message");status.textContent="Submitting your details securely…";
    const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="Please sign in again.";return;}
    const {data:link}=await client.from("customer_accounts").select("customer_id,booking_id").eq("user_id",session.user.id).maybeSingle();if(!link){status.textContent="Customer account link not found.";return;}
    const family= $("pilgrim-family").value.split("\n").map(line=>line.trim()).filter(Boolean).map(line=>{const [full_name,date_of_birth,passport_number]=line.split("|").map(x=>x.trim());return {full_name,date_of_birth:date_of_birth||null,passport_number:passport_number||null};});
    const paths=[];const file=$("pilgrim-document").files[0];
    if(file){if(!["application/pdf","image/jpeg","image/png","image/webp"].includes(file.type)){status.textContent="Please upload a PDF, JPG, PNG or WebP file.";return;}if(file.size>10*1024*1024){status.textContent="Please choose a file smaller than 10 MB.";return;}const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const path=session.user.id+"/pilgrim/"+Date.now()+"-"+safe;const {error:uploadError}=await client.storage.from("meeqan-private-documents").upload(path,file,{upsert:false,contentType:file.type});if(uploadError){status.textContent="Document upload failed: "+uploadError.message;return;}paths.push({path,name:file.name});}
    const payload={customer_id:link.customer_id,user_id:session.user.id,booking_id:link.booking_id||null,submission_type:"traveller_details",full_name:$("pilgrim-name").value.trim(),date_of_birth:$("pilgrim-dob").value||null,nationality:$("pilgrim-nationality").value.trim(),phone:$("pilgrim-phone").value.trim(),address:$("pilgrim-address").value.trim(),passport_number:$("pilgrim-passport").value.trim(),passport_issue_date:$("pilgrim-issue").value||null,passport_expiry_date:$("pilgrim-expiry").value||null,family_members:family,document_paths:paths,status:"submitted",submitted_at:new Date().toISOString()};
    const {error}=await client.from("pilgrim_submissions").insert(payload);if(error){status.textContent="Could not submit: "+error.message;return;}
    $("pilgrim-document").value="";status.textContent="Thank you. Your details have been sent to Meeqan for review.";await loadPortal();
  });

  $("support-form").addEventListener("submit",async e=>{
    e.preventDefault();const status=$("support-status");status.textContent="Sending your question to Meeqan…";
    const {data:{session}}=await client.auth.getSession();if(!session){status.textContent="Please sign in again.";return;}
    const {data:link,error:linkError}=await client.from("customer_accounts").select("customer_id,booking_id").eq("user_id",session.user.id).maybeSingle();
    if(linkError||!link||!link.booking_id){status.textContent="Your trip booking is not linked yet. Please contact Meeqan.";return;}
    const {error}=await client.from("pilgrim_support_requests").insert({customer_id:link.customer_id,user_id:session.user.id,booking_id:link.booking_id,category:$("support-category").value,subject:$("support-subject").value.trim(),message:$("support-message").value.trim(),status:"open"});
    if(error){status.textContent="Your message could not be sent: "+error.message;return;}
    e.target.reset();status.textContent="Your question has been sent. Meeqan will reply in this portal.";await loadPortal();
  });
  $("notification-list").addEventListener("click",async e=>{
    const button=e.target.closest("[data-notification-read]");if(!button)return;
    button.disabled=true;const {error}=await client.from("pilgrim_notifications").update({read_at:new Date().toISOString()}).eq("id",button.dataset.notificationRead);
    if(error){showMessage(error.message||"Could not update notification.", "error");button.disabled=false;return;}
    await loadPortal();
  });
  $("payment-proof-form").addEventListener("submit",async e=>{
    e.preventDefault();const message=$("proof-message");message.textContent="Sending your payment proof securely…";
    const {data:{session}}=await client.auth.getSession();if(!session){message.textContent="Please sign in again.";return;}
    const {data:link,error:linkError}=await client.from("customer_accounts").select("customer_id,booking_id").eq("user_id",session.user.id).maybeSingle();
    if(linkError||!link){message.textContent="Your customer link could not be verified. Contact Meeqan.";return;}
    const amount=Number($("proof-amount").value),date=$("proof-date").value,currency=$("proof-currency").value,method=$("proof-method").value,reference=$("proof-reference").value.trim(),note=$("proof-note").value.trim(),file=$("proof-file").files[0];
    if(!Number.isFinite(amount)||amount<=0||!date){message.textContent="Enter a valid amount and payment date.";return;}
    if(!file&&!reference){message.textContent="Add a receipt file or transaction reference.";return;}
    let proofPath=null;
    if(file){
      if(!["application/pdf","image/jpeg","image/png","image/webp"].includes(file.type)){message.textContent="Upload a PDF, JPG, PNG or WebP receipt.";return;}
      if(file.size>10*1024*1024){message.textContent="Receipt must be smaller than 10 MB.";return;}
      const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"_"),path=session.user.id+"/payments/"+Date.now()+"-"+safe;
      const {error}=await client.storage.from("meeqan-private-documents").upload(path,file,{upsert:false,contentType:file.type});
      if(error){message.textContent="Receipt upload failed: "+error.message;return;}proofPath=path;
    }
    const {error}=await client.from("pilgrim_payment_submissions").insert({customer_id:link.customer_id,user_id:session.user.id,booking_id:link.booking_id||null,amount,currency,payment_method:method,payment_date:date,reference_number:reference||null,proof_path:proofPath,customer_note:note||null,status:"submitted"});
    if(error){message.textContent="Payment proof could not be sent: "+error.message;return;}
    e.target.reset();message.textContent="Payment proof sent. Meeqan Accounts will review it; your balance is not changed until verified.";await loadPortal();
  });

  client.auth.onAuthStateChange((event) => {
    if(event==="PASSWORD_RECOVERY"){authPanel.hidden=false;dashboard.hidden=true;showMode("password");showMessage("Choose a new password for your account.");}
    if(event==="SIGNED_IN" && inviteFlow){authPanel.hidden=false;dashboard.hidden=true;showMode("password");showMessage("Welcome to Meeqan. Please create your private password to continue.","success");}
  });
  loadPortal().catch(error=>showMessage(error.message||"Unable to load customer portal.","error"));
})();
