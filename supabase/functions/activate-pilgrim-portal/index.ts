import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed."},405);
 const authorization=req.headers.get("Authorization")||"";
 if(!authorization.startsWith("Bearer "))return reply({error:"Sign in required."},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY"),secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY");
 if(!url||!key||!secret)return reply({error:"Portal activation is not configured."},500);
 const userClient=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:authorization}}});
 const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:authData,error:authError}=await userClient.auth.getUser();
 if(authError||!authData.user)return reply({error:"Session expired. Please sign in again."},401);
 const {data:link,error:linkError}=await admin.from("customer_accounts").select("user_id,status,expires_at,booking_id").eq("user_id",authData.user.id).maybeSingle();
 if(linkError)return reply({error:"Unable to verify portal invitation."},500);
 if(!link)return reply({error:"This login has not been linked to a Meeqan customer. Contact Meeqan support."},403);
 if(!link.expires_at||new Date(link.expires_at).getTime()<=Date.now()){
  await admin.from("customer_accounts").update({status:"expired"}).eq("user_id",authData.user.id);
  return reply({error:"Your trip access has expired. Contact Meeqan if you need help."},403);
 }
 if(!link.booking_id)return reply({error:"Meeqan must link your account to your confirmed trip before access can be activated."},403);
 if(link.status==="invited"){
  const {error}=await admin.from("customer_accounts").update({status:"active"}).eq("user_id",authData.user.id).eq("status","invited");
  if(error)return reply({error:"Your invitation could not be activated. Please contact Meeqan."},500);
  return reply({success:true,status:"active"});
 }
 if(link.status!=="active")return reply({error:"Your Meeqan portal access is currently "+link.status+". Please contact Meeqan support."},403);
 return reply({success:true,status:"active"});
});