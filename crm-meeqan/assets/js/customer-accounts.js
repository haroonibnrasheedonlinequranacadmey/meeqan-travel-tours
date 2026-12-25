(() => {
  const client = window.meeqanSupabase;
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let pendingUsers = [], unlinkedCustomers = [], customerBookings = [], linkedAccounts = [];
  function toast(message, error=false) {
    const el=$("toast"); el.textContent=message; el.classList.add("show");
    if(error) el.style.background="#b42318";
    setTimeout(()=>{el.classList.remove("show");el.style.background="";},3500);
  }
  function setMessage(message,error=false){const el=$("link-message");el.textContent=message;el.style.color=error?"#b42318":"";}
  function draw(data) {
    pendingUsers=data.pending_portal_users||[];
    unlinkedCustomers=data.unlinked_customers||[];
    customerBookings=data.customer_bookings||[];
    linkedAccounts=data.linked_accounts||[];
    $("travel-doc-user").innerHTML='<option value="">Select linked pilgrim</option>'+linkedAccounts.map(x=>'<option value="'+esc(x.user_id)+'">'+esc(x.customer_name||"Customer")+' · '+esc(x.email||"")+'</option>').join("");
    $("pending-count").textContent=pendingUsers.length+" unlinked portal account(s)";
    $("linked-count").textContent=(data.linked_accounts||[]).length+" linked account(s)";
    $("pending-rows").innerHTML=pendingUsers.length?pendingUsers.map(u=>'<tr><td>'+esc(u.full_name||"Customer")+'</td><td>'+esc(u.email)+'</td><td>'+ (u.email_confirmed?'<span class="status active">Verified</span>':'<span class="status pending">Not verified</span>')+'</td><td>'+esc(u.created_at?new Date(u.created_at).toLocaleDateString():"—")+'</td></tr>').join(""):'<tr><td colspan="4" class="empty">No pending portal accounts.</td></tr>';
    const linked=data.linked_accounts||[];
    $("linked-rows").innerHTML=linked.length?linked.map(x=>'<tr><td>'+esc(x.email||"—")+'</td><td>'+esc(x.customer_name||"—")+(x.booking?.booking_number?" · "+esc(x.booking.booking_number):"")+'</td><td>'+esc(x.customer_email||"—")+'</td><td>'+esc(x.status||"active")+'</td><td>'+esc(x.expires_at?new Date(x.expires_at).toLocaleDateString():"No expiry")+'</td><td>'+esc(x.created_at?new Date(x.created_at).toLocaleDateString():"—")+'</td><td><select data-pbooking="'+esc(x.user_id)+'"><option value="">Choose booking</option>'+customerBookings.filter(b=>b.customer_id===x.customer_id).map(b=>'<option value="'+esc(b.id)+'" '+(b.id===x.booking_id?'selected':'')+'>'+esc(b.booking_number||"Booking")+'</option>').join("")+'</select><select data-pstatus="'+esc(x.user_id)+'"><option value="" selected disabled>Choose action</option><option value="active">Active</option><option value="suspended">Suspend</option><option value="completed">Trip completed</option><option value="archived">Archive</option><option value="expired">Expire</option></select><input type="date" data-pexpiry="'+esc(x.user_id)+'" value="'+esc(x.expires_at?String(x.expires_at).slice(0,10):"")+'"><button class="btn" type="button" data-psave="'+esc(x.user_id)+'">Save</button></td></tr>').join(""):'<tr><td colspan="7" class="empty">No customer accounts have been linked yet.</td></tr>';
    const verified=pendingUsers.filter(u=>u.email_confirmed);
    $("portal-user").innerHTML='<option value="">Select verified portal user</option>'+verified.map(u=>'<option value="'+esc(u.user_id)+'">'+esc(u.full_name||u.email)+' · '+esc(u.email)+'</option>').join("");
    $("invite-customer").innerHTML='<option value="">Select existing CRM customer</option>'+unlinkedCustomers.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.full_name||"Customer")+' · '+esc(c.email||"No email")+' · '+esc(c.phone||"No phone")+'</option>').join("");
    $("crm-customer").innerHTML='<option value="">Select existing CRM customer</option>'+unlinkedCustomers.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.full_name||"Customer")+' · '+esc(c.email||"No email")+' · '+esc(c.phone||"No phone")+'</option>').join("");
    $("link-button").disabled=!verified.length||!unlinkedCustomers.length;
    $("invite-button").disabled=!unlinkedCustomers.length;
    setMessage(verified.length+" verified portal account(s) are ready for manual linking. "+unlinkedCustomers.length+" CRM customer record(s) are not yet linked.");
  }


  async function loadSupportRequests(){
    const [requests,customers]=await Promise.all([
      client.from("pilgrim_support_requests").select("id,customer_id,user_id,booking_id,category,subject,message,status,admin_reply,created_at").order("created_at",{ascending:false}).limit(100),
      client.from("customers").select("id,full_name,email")
    ]);
    if(requests.error||customers.error){$("pilgrim-support-rows").innerHTML='<tr><td colspan="6" class="empty">Unable to load support requests.</td></tr>';return;}
    const byId=new Map((customers.data||[]).map(x=>[x.id,x]));
    $("pilgrim-support-rows").innerHTML=(requests.data||[]).length?(requests.data||[]).map(r=>{
      const c=byId.get(r.customer_id)||{};
      return '<tr><td>'+esc(c.full_name||c.email||"Customer")+'</td><td>'+esc(r.subject)+'<small>'+esc(r.category)+'</small></td><td>'+esc(r.message)+'</td><td><select data-support-status="'+esc(r.id)+'"><option value="open" '+(r.status==="open"?"selected":"")+'>Open</option><option value="in_progress" '+(r.status==="in_progress"?"selected":"")+'>In progress</option><option value="resolved" '+(r.status==="resolved"?"selected":"")+'>Resolved</option><option value="closed" '+(r.status==="closed"?"selected":"")+'>Closed</option></select></td><td><textarea data-support-reply="'+esc(r.id)+'" maxlength="3000" rows="3" placeholder="Write a reply">'+esc(r.admin_reply||"")+'</textarea></td><td><button class="btn" type="button" data-support-save="'+esc(r.id)+'">Send reply</button></td></tr>';
    }).join(""):'<tr><td colspan="6" class="empty">No support requests yet.</td></tr>';
  }
  $("pilgrim-support-rows").addEventListener("click",async e=>{
    const button=e.target.closest("[data-support-save]");if(!button)return;
    const id=button.dataset.supportSave,status=$("pilgrim-support-rows").querySelector('[data-support-status="'+id+'"]').value,reply=$("pilgrim-support-rows").querySelector('[data-support-reply="'+id+'"]').value.trim();
    if(!reply){toast("Write a short reply for the customer.",true);return;}
    const patch={status,admin_reply:reply,updated_at:new Date().toISOString()};
    if(status==="resolved")patch.resolved_at=new Date().toISOString();
    button.disabled=true;
    const {error}=await client.from("pilgrim_support_requests").update(patch).eq("id",id);
    if(error){toast("Support reply could not be saved: "+error.message,true);button.disabled=false;return;}
    toast("Reply sent. A notification is now in the customer's portal.");await loadSupportRequests();
  });
  async function loadTravelDocuments(){
    const [docs,customers]=await Promise.all([
      client.from("pilgrim_travel_documents").select("id,customer_id,user_id,booking_id,document_type,title,description,storage_path,file_name,is_published,created_at").order("created_at",{ascending:false}).limit(150),
      client.from("customers").select("id,full_name,email")
    ]);
    if(docs.error||customers.error){$("travel-doc-rows").innerHTML='<tr><td colspan="6" class="empty">Unable to load travel documents.</td></tr>';return;}
    const byId=new Map((customers.data||[]).map(x=>[x.id,x]));
    const rows=await Promise.all((docs.data||[]).map(async d=>{
      const {data,error}=await client.storage.from("meeqan-private-documents").createSignedUrl(d.storage_path,300);
      const c=byId.get(d.customer_id)||{};
      const booking=customerBookings.find(x=>x.id===d.booking_id);
      return '<tr><td>'+esc(c.full_name||c.email||"Customer")+'</td><td>'+esc(d.title)+'<small>'+esc(d.file_name)+'</small></td><td>'+esc(d.document_type)+'</td><td>'+esc(booking?.booking_number||"Booking")+'</td><td>'+esc(d.is_published?"Published":"Admin only")+'</td><td>'+(error?"Unavailable":'<a target="_blank" rel="noopener" href="'+esc(data.signedUrl)+'">Open file</a>')+'</td></tr>';
    }));
    $("travel-doc-rows").innerHTML=rows.length?rows.join(""):'<tr><td colspan="6" class="empty">No travel documents uploaded yet.</td></tr>';
  }
  $("travel-doc-user").addEventListener("change",()=>{
    const account=linkedAccounts.find(x=>x.user_id===$("travel-doc-user").value);
    const options=customerBookings.filter(b=>b.customer_id===account?.customer_id);
    $("travel-doc-booking").innerHTML='<option value="">Select booking</option>'+options.map(b=>'<option value="'+esc(b.id)+'" '+(b.id===account?.booking_id?'selected':'')+'>'+esc(b.booking_number||"Booking")+(b.travel_date?" · "+esc(b.travel_date):"")+'</option>').join("");
  });
  $("travel-doc-upload").addEventListener("click",async()=>{
    const userId=$("travel-doc-user").value,bookingId=$("travel-doc-booking").value,file=$("travel-doc-file").files[0],title=$("travel-doc-title").value.trim(),message=$("travel-doc-message");
    const account=linkedAccounts.find(x=>x.user_id===userId);
    if(!account||!bookingId||!file||title.length<2){message.textContent="Select a pilgrim, booking, document file and title.";return;}
    if(account.booking_id!==bookingId){message.textContent="Assign this booking to the pilgrim account first in Linked accounts.";return;}
    if(!["application/pdf","image/jpeg","image/png","image/webp"].includes(file.type)){message.textContent="Upload a PDF, JPG, PNG or WebP file.";return;}
    if(file.size>10*1024*1024){message.textContent="File must be smaller than 10 MB.";return;}
    const {data:{session}}=await client.auth.getSession();if(!session){message.textContent="Admin session expired. Sign in again.";return;}
    const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"_"),visibility=$("travel-doc-publish").checked?"published":"admin-only",path=userId+"/"+bookingId+"/"+visibility+"/"+Date.now()+"-"+safe;
    $("travel-doc-upload").disabled=true;message.textContent="Uploading private document…";
    const {error:uploadError}=await client.storage.from("meeqan-private-documents").upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError){message.textContent="Upload failed: "+uploadError.message;$("travel-doc-upload").disabled=false;return;}
    const {error}=await client.from("pilgrim_travel_documents").insert({customer_id:account.customer_id,user_id:userId,booking_id:bookingId,document_type:$("travel-doc-type").value,title,description:$("travel-doc-description").value.trim()||null,storage_path:path,file_name:file.name,mime_type:file.type,file_size:file.size,is_published:$("travel-doc-publish").checked,created_by:session.user.id});
    if(error){await client.storage.from("meeqan-private-documents").remove([path]);message.textContent="Document record could not be saved: "+error.message;$("travel-doc-upload").disabled=false;return;}
    $("travel-doc-file").value="";$("travel-doc-title").value="";$("travel-doc-description").value="";message.textContent="Travel document uploaded successfully.";toast("Travel document saved.");$("travel-doc-upload").disabled=false;await loadTravelDocuments();
  });
  async function loadPilgrimReviews(){
    const [subs,customers,paymentProofs]=await Promise.all([
      client.from("pilgrim_submissions").select("id,customer_id,user_id,full_name,passport_number,passport_expiry_date,family_members,document_paths,status,admin_note,created_at").order("created_at",{ascending:false}).limit(100),
      client.from("customers").select("id,full_name,email"),
      client.from("pilgrim_payment_submissions").select("id,customer_id,amount,currency,payment_method,payment_date,reference_number,proof_path,status,admin_note,created_at").order("created_at",{ascending:false}).limit(100)
    ]);
    if(subs.error||customers.error||paymentProofs.error){$("pilgrim-review-rows").innerHTML='<tr><td colspan="7" class="empty">Unable to load pilgrim submissions.</td></tr>';return;}
    const byId=new Map((customers.data||[]).map(c=>[c.id,c]));
    const paymentRows=await Promise.all((paymentProofs.data||[]).map(async p=>{
      let receipt="—";
      if(p.proof_path){const {data,error}=await client.storage.from("meeqan-private-documents").createSignedUrl(p.proof_path,300);if(!error)receipt='<a target="_blank" rel="noopener" href="'+esc(data.signedUrl)+'">View receipt</a>';}
      const c=byId.get(p.customer_id)||{};
      return '<tr><td>'+esc(c.full_name||c.email||"Customer")+'</td><td>'+esc(Number(p.amount).toLocaleString())+' '+esc(p.currency)+'</td><td>'+esc(p.payment_date)+' · '+esc(p.payment_method)+'</td><td>'+esc(p.reference_number||"—")+'</td><td>'+receipt+'</td><td>'+esc(p.status)+'</td><td><select data-pay-status="'+esc(p.id)+'"><option value="" selected disabled>Choose review</option><option value="approved">Approve proof</option><option value="correction_requested">Request correction</option><option value="rejected">Reject proof</option></select><input data-pay-note="'+esc(p.id)+'" maxlength="500" placeholder="Note for customer" value="'+esc(p.admin_note||"")+'"><button class="btn" type="button" data-pay-save="'+esc(p.id)+'">Save review</button></td></tr>';
    }));
    $("pilgrim-payment-rows").innerHTML=paymentRows.length?paymentRows.join(""):'<tr><td colspan="7" class="empty">No payment proofs submitted yet.</td></tr>';
    const rows=await Promise.all((subs.data||[]).map(async s=>{
      const docs=await Promise.all((s.document_paths||[]).map(async d=>{
        const {data,error}=await client.storage.from("meeqan-private-documents").createSignedUrl(d.path,300);
        return error?"":'<a target="_blank" rel="noopener" href="'+esc(data.signedUrl)+'">'+esc(d.name||"View document")+'</a>';
      }));
      const c=byId.get(s.customer_id)||{};
      const family=(s.family_members||[]).map(x=>x.full_name).filter(Boolean).join(", ");
      return '<tr><td>'+esc(c.full_name||c.email||"Customer")+'</td><td>'+esc(s.full_name||"—")+'</td><td>'+esc(s.passport_number||"—")+'<small>'+esc(s.passport_expiry_date||"")+'</small></td><td>'+esc(family||"No family listed")+'</td><td>'+esc(s.status)+'</td><td>'+docs.filter(Boolean).join(" · ")+'</td><td><select data-review-status="'+esc(s.id)+'"><option value="" selected disabled>Choose review</option><option value="approved">Approve details</option><option value="correction_requested">Request correction</option><option value="rejected">Reject</option></select><input data-review-note="'+esc(s.id)+'" maxlength="500" placeholder="Note for customer" value="'+esc(s.admin_note||"")+'"><button class="btn" type="button" data-review-save="'+esc(s.id)+'">Save review</button></td></tr>';
    }));
    $("pilgrim-review-rows").innerHTML=rows.length?rows.join(""):'<tr><td colspan="7" class="empty">No pilgrim details have been submitted yet.</td></tr>';
  }
  $("pilgrim-payment-rows").addEventListener("click",async e=>{
    const button=e.target.closest("[data-pay-save]");if(!button)return;
    const id=button.dataset.paySave,status=$("pilgrim-payment-rows").querySelector('[data-pay-status="'+id+'"]').value,note=$("pilgrim-payment-rows").querySelector('[data-pay-note="'+id+'"]').value.trim();
    if(!status){toast("Choose a payment proof review action.",true);return;}
    const {data:{session}}=await client.auth.getSession();button.disabled=true;
    const {error}=await client.from("pilgrim_payment_submissions").update({status,admin_note:note,reviewed_by:session.user.id,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",id);
    if(error){toast("Payment proof review could not be saved: "+error.message,true);button.disabled=false;return;}
    toast("Payment proof review saved. Record verified funds separately in Payments.");await loadPilgrimReviews();
  });
  $("pilgrim-review-rows").addEventListener("click",async e=>{
    const button=e.target.closest("[data-review-save]");if(!button)return;
    const id=button.dataset.reviewSave,status=$("pilgrim-review-rows").querySelector('[data-review-status="'+id+'"]').value,note=$("pilgrim-review-rows").querySelector('[data-review-note="'+id+'"]').value.trim();
    if(!status){toast("Choose an approval, correction or rejection action.",true);return;}
    const {data:{session}}=await client.auth.getSession();button.disabled=true;
    const {error}=await client.from("pilgrim_submissions").update({status,admin_note:note,reviewed_by:session.user.id,reviewed_at:new Date().toISOString()}).eq("id",id);
    if(error){toast("Review could not be saved: "+error.message,true);button.disabled=false;return;}
    toast("Pilgrim details review saved.");await loadPilgrimReviews();
  });
  async function load() {
    const {data:{session},error:sessionError}=await client.auth.getSession();
    if(sessionError||!session){location.replace("crm-login.html");return;}
    const {data:profile,error:profileError}=await client.from("profiles").select("full_name,role,active").eq("id",session.user.id).maybeSingle();
    if(profileError||!profile||profile.role!=="admin"||profile.active!==true){await client.auth.signOut();location.replace("crm-login.html?access=denied");return;}
    $("admin-name").textContent=profile.full_name||session.user.email||"CRM Admin";
    const {data,error}=await client.functions.invoke("admin-list-customer-links",{body:{}});
    if(error||!data?.success){setMessage(data?.error||error?.message||"Unable to load customer portal accounts.",true);$("pending-rows").innerHTML='<tr><td colspan="4" class="empty">Unable to load records.</td></tr>';return;}
    draw(data);
    await loadPilgrimReviews();
    await loadTravelDocuments();\n    await loadSupportRequests();
  }
  $("invite-customer").addEventListener("change",()=>{
    const c=unlinkedCustomers.find(x=>x.id===$("invite-customer").value);
    if(c){$("invite-email").value=c.email||"";$("invite-name").value=c.full_name||"";$("invite-phone").value=c.phone||"";}
    const options=customerBookings.filter(b=>b.customer_id===$("invite-customer").value);
    $("invite-booking").innerHTML='<option value="">No specific booking</option>'+options.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.booking_number||"Booking")+(b.travel_date?" · "+esc(b.travel_date):"")+'</option>').join("");
  });
  const setSuggestedExpiry=(bookingId,inputId)=>{
    const booking=customerBookings.find(b=>b.id===bookingId);if(!booking?.return_date)return;
    const parts=booking.return_date.split("-").map(Number);const date=new Date(Date.UTC(parts[0],parts[1]-1,parts[2]+7));
    $(inputId).value=date.toISOString().slice(0,10);
  };
  $("invite-booking").addEventListener("change",()=>setSuggestedExpiry($("invite-booking").value,"invite-expiry"));
  $("crm-customer").addEventListener("change",()=>{
    const options=customerBookings.filter(b=>b.customer_id===$("crm-customer").value);
    $("link-booking").innerHTML='<option value="">Select booking</option>'+options.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.booking_number||"Booking")+(b.travel_date?" · "+esc(b.travel_date):"")+'</option>').join("");
  });
  $("link-booking").addEventListener("change",()=>setSuggestedExpiry($("link-booking").value,"link-expiry"));
  $("invite-button").addEventListener("click",async()=>{
    const customerId=$("invite-customer").value,email=$("invite-email").value.trim(),name=$("invite-name").value.trim(),phone=$("invite-phone").value.trim(),expiry=$("invite-expiry").value,bookingId=$("invite-booking").value;
    if(!customerId||!email||!bookingId||!expiry){$("invite-message").textContent="Select a customer, their Umrah booking and an access expiry date.";return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$("invite-message").textContent="Enter a valid email address.";return;}
    const customer=unlinkedCustomers.find(x=>x.id===customerId);
    if(!confirm("Send a secure customer-only portal invitation to "+email+" for "+(customer?.full_name||"this customer")+"? This does not grant CRM Admin or Staff access."))return;
    $("invite-button").disabled=true;$("invite-message").textContent="Sending secure invitation…";
    const {data,error}=await client.functions.invoke("admin-invite-pilgrim",{body:{customer_id:customerId,booking_id:bookingId||null,email,full_name:name,phone,expires_at:expiry?new Date(expiry+"T23:59:59").toISOString():null}});
    if(error||!data?.success){$("invite-message").textContent=data?.error||error?.message||"Invitation could not be sent.";$("invite-button").disabled=false;return;}
    $("invite-message").textContent="Invitation email sent to "+email+". The customer must open the link and set their own password.";
    toast("Secure pilgrim invitation sent.");$("invite-customer").value="";$("invite-email").value="";$("invite-name").value="";$("invite-phone").value="";$("invite-expiry").value="";$("invite-booking").value="";
    await load();
  });
  $("link-button").addEventListener("click",async()=>{
    const userId=$("portal-user").value, customerId=$("crm-customer").value, bookingId=$("link-booking").value, expiry=$("link-expiry").value;
    if(!userId||!customerId||!bookingId||!expiry){setMessage("Select the verified portal account, its customer booking and an access expiry date.",true);return;}
    const user=pendingUsers.find(x=>x.user_id===userId), customer=unlinkedCustomers.find(x=>x.id===customerId);
    if(!confirm("Confirm linking "+(user?.email||"this portal account")+" to "+(customer?.full_name||"this CRM customer")+"? This grants access to the customer's linked bookings, invoices, payments and visa/flight/transport records."))return;
    $("link-button").disabled=true; setMessage("Linking account securely…");
    const {data,error}=await client.functions.invoke("admin-link-customer",{body:{user_id:userId,customer_id:customerId,booking_id:bookingId,expires_at:new Date(expiry+"T23:59:59").toISOString()}});
    if(error||!data?.success){setMessage(data?.error||error?.message||"Account linking failed.",true);$("link-button").disabled=false;return;}
    toast(data.already_linked?"This account was already linked.":"Customer portal account linked successfully.");
    $("portal-user").value="";$("crm-customer").value="";$("link-booking").value="";$("link-expiry").value="";
    await load();
  });
  $("linked-rows").addEventListener("click",async e=>{
    const button=e.target.closest("[data-psave]");if(!button)return;
    const userId=button.dataset.psave,status=$("linked-rows").querySelector('[data-pstatus="'+userId+'"]').value,expiry=$("linked-rows").querySelector('[data-pexpiry="'+userId+'"]').value,bookingId=$("linked-rows").querySelector('[data-pbooking="'+userId+'"]').value;
    if(status==="active"&&(!bookingId||!expiry)){toast("Select a booking and a future expiry date before activating access.",true);return;}
    if(!confirm("Update this customer's portal access to "+status+"? Archived records and financial history will remain saved."))return;
    button.disabled=true;
    const {data,error}=await client.functions.invoke("admin-update-pilgrim-access",{body:{user_id:userId,status,booking_id:bookingId||null,expires_at:expiry?new Date(expiry+"T23:59:59").toISOString():null}});
    if(error||!data?.success){toast(data?.error||error?.message||"Access update failed.",true);button.disabled=false;return;}
    toast("Portal access updated.");await load();
  });
  $("logout").addEventListener("click",async()=>{await client.auth.signOut();location.replace("crm-login.html");});
  if(!client){setMessage("Secure Supabase connection is unavailable.",true);return;}
  load().catch(e=>setMessage(e.message||"Unable to load customer account manager.",true));
})();