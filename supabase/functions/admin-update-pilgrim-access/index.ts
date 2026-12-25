import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed."},405);
 const authorization=req.headers.get("Authorization")||"";if(!authorization.startsWith("Bearer "))return reply({error:"Admin sign-in required."},401);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY"),secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||Deno.env.get("SUPABASE_SECRET_KEY");
 if(!url||!key||!secret)return reply({error:"Access management is not configured."},500);
 const caller=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:authorization}}});
 const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:authData,error:authError}=await caller.auth.getUser();if(authError||!authData.user)return reply({error:"Session expired."},401);
 const {data:profile,error:profileError}=await admin.from("profiles").select("role,active").eq("id",authData.user.id).maybeSingle();
 if(profileError)return reply({error:"Unable to verify Admin."},500);if(!profile||profile.role!=="admin"||profile.active!==true)return reply({error:"Only active Admins can manage portal access."},403);
 let body:Record<string,unknown>;try{body=await req.json()}catch{return reply({error:"Invalid request."},400)}
 const userId=String(body.user_id||"").trim(),status=String(body.status||"").trim(),expiry=body.expires_at?new Date(String(body.expires_at)):null;
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 if(!uuid.test(userId)||!["active","suspended","expired","completed","archived"].includes(status))return reply({error:"Choose a valid customer account and access status."},400);
 if(expiry&&!Number.isFinite(expiry.getTime()))return reply({error:"Invalid expiry date."},400);
 if(status==="active"&&expiry&&expiry.getTime()<=Date.now())return reply({error:"An active account needs a future expiry date."},400);
 const patch:Record<string,unknown>={status,expires_at:expiry?.toISOString()||null,updated_at:new Date().toISOString()};
 if(status==="completed")patch.completed_at=new Date().toISOString();
 if(status==="archived")patch.archived_at=new Date().toISOString();
 const {data,error}=await admin.from("customer_accounts").update(patch).eq("user_id",userId).select("user_id,status,expires_at").maybeSingle();
 if(error)return reply({error:"Could not update customer portal access."},500);if(!data)return reply({error:"Customer portal account not found."},404);
 return reply({success:true,account:data});
});