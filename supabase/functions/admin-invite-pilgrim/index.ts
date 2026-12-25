import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return reply({error:"Method not allowed."},405);
 const auth=req.headers.get("Authorization")||"";
 if(!auth.startsWith("Bearer ")) return reply({error:"CRM Admin sign-in required."},401);
 const url=Deno.env.get("SUPABASE_URL"), pub=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY"), secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY");
 if(!url||!pub||!secret) return reply({error:"Secure invitation service is not configured."},500);
 const callerClient=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:auth}}});
 const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:authData,error:authError}=await callerClient.auth.getUser();
 if(authError||!authData.user) return reply({error:"Session expired. Please sign in again."},401);
 const {data:profile,error:profileError}=await admin.from("profiles").select("role,active").eq("id",authData.user.id).maybeSingle();
 if(profileError) return reply({error:"Unable to verify Admin permissions."},500);
 if(!profile||profile.role!=="admin"||profile.active!==true) return reply({error:"Only an active CRM Admin can invite a pilgrim."},403);
 let body:Record<string,unknown>; try{body=await req.json()}catch{return reply({error:"Invalid request."},400)}
 const email=String(body.email||"").trim().toLowerCase(), customerId=String(body.customer_id||"").trim(), bookingId=String(body.booking_id||"").trim(), fullName=String(body.full_name||"").trim(), phone=String(body.phone||"").trim();
 const expiry=body.expires_at?new Date(String(body.expires_at)):null;
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!uuid.test(customerId)||(bookingId&&!uuid.test(bookingId))) return reply({error:"Enter a valid email and select an existing CRM customer."},400);
 if(!expiry||!Number.isFinite(expiry.getTime())||expiry.getTime()<=Date.now()) return reply({error:"Choose a future portal expiry date. Pilgrim access must be temporary."},400);
 const {data:customer,error:customerError}=await admin.from("customers").select("id,full_name,email").eq("id",customerId).maybeSingle();
 if(customerError) return reply({error:"Unable to verify the selected customer."},500);
 if(!customer) return reply({error:"Selected CRM customer was not found."},404);
 if(bookingId){const {data:booking,error:bookingError}=await admin.from("bookings").select("id,customer_id").eq("id",bookingId).maybeSingle();if(bookingError)return reply({error:"Unable to verify the selected booking."},500);if(!booking||booking.customer_id!==customerId)return reply({error:"The selected booking does not belong to this customer."},400);}
 const {data:existing,error:existingError}=await admin.from("customer_accounts").select("user_id,customer_id").eq("customer_id",customerId).maybeSingle();
 if(existingError) return reply({error:"Unable to check existing portal access."},500);
 if(existing) return reply({error:"This customer already has a portal account. Use the existing account controls instead."},409);
 const redirectTo="https://haroonibnrasheedonlinequranacadmey.github.io/meeqan-travel-tours/customer-portal.html";
 const {data:invited,error:inviteError}=await admin.auth.admin.inviteUserByEmail(email,{redirectTo,data:{account_type:"customer",full_name:fullName||customer.full_name,phone}});
 if(inviteError||!invited?.user) return reply({error:inviteError?.message||"Invitation could not be sent."},400);
 const userId=invited.user.id;
 const {data:existingUserLink,error:userLinkError}=await admin.from("customer_accounts").select("customer_id").eq("user_id",userId).maybeSingle();
 if(userLinkError) return reply({error:"Invitation was sent, but portal mapping could not be checked. Please review the account before resending."},500);
 if(existingUserLink&&existingUserLink.customer_id!==customerId) return reply({error:"This login is already linked to another customer. Invitation sent, but no new access was granted; Admin review is required."},409);
 if(!existingUserLink){
  const {error:linkError}=await admin.from("customer_accounts").insert({user_id:userId,customer_id:customerId,booking_id:bookingId||null,status:"invited",expires_at:expiry?.toISOString()||null,invited_by:authData.user.id,invited_at:new Date().toISOString()});
  if(linkError) return reply({error:"Invitation was sent, but customer linking failed. Please review and link the account from Customer Portal Accounts.",invitation_sent:true},500);
 }else{
  const {error:updateError}=await admin.from("customer_accounts").update({booking_id:bookingId||null,status:"invited",expires_at:expiry?.toISOString()||null,invited_by:authData.user.id,invited_at:new Date().toISOString()}).eq("user_id",userId).eq("customer_id",customerId);
  if(updateError) return reply({error:"Invitation was sent, but access expiry could not be saved. Please review the account.",invitation_sent:true},500);
 }
 return reply({success:true,invitation_sent:true,email,customer_name:customer.full_name,expires_at:expiry?.toISOString()||null});
});