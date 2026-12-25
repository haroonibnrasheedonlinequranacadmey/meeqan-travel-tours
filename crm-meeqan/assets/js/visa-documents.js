(()=>{"use strict";
const db=window.meeqanSupabase;
const $=s=>document.querySelector(s);
const bucket="meeqan-private-documents";
const allowed=new Set(["application/pdf","image/png","image/jpeg","image/webp"]);
let ready=false;
const message=(text,bad=false)=>{const el=$("#visa-document-message");if(el){el.textContent=text;el.classList.toggle("error",bad)}};
const safeName=name=>String(name||"document").normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"_").replace(/^\.+/,"").slice(-100)||"document";
const cell=(row,text)=>{const td=document.createElement("td");td.textContent=text;row.append(td);return td};
async function loadCases(){
 const select=$("#visa-document-case");
 const {data,error}=await db.from("visa_cases").select("id,applicant,passport_name,created_at").order("created_at",{ascending:false}).limit(500);
 if(error)throw error;
 select.replaceChildren(new Option("Select visa application",""));
 (data||[]).forEach(item=>select.add(new Option((item.applicant||item.passport_name||"Applicant")+" · "+item.id.slice(0,8),item.id)));
}
async function listFiles(){
 const id=$("#visa-document-case").value,body=$("#visa-document-rows");
 body.replaceChildren();
 if(!id){const tr=document.createElement("tr");cell(tr,"Select a visa application to view its private documents.");body.append(tr);return}
 message("Loading private documents…");
 const {data,error}=await db.storage.from(bucket).list("visa-files/"+id,{limit:100,sortBy:{column:"created_at",order:"desc"}});
 if(error)throw error;
 const files=(data||[]).filter(x=>x.name&&!x.id===false);
 if(!files.length){const tr=document.createElement("tr");cell(tr,"No private documents uploaded for this application.");body.append(tr);message("Documents loaded.");return}
 for(const file of files){
   const tr=document.createElement("tr");cell(tr,file.name);cell(tr,file.created_at?new Date(file.created_at).toLocaleString():"—");
   const td=document.createElement("td"),button=document.createElement("button");button.type="button";button.className="btn";button.textContent="Secure Download";
   button.addEventListener("click",async()=>{button.disabled=true;try{const {data,error}=await db.storage.from(bucket).createSignedUrl("visa-files/"+id+"/"+file.name,60);if(error)throw error;window.open(data.signedUrl,"_blank","noopener");}catch(e){message(e.message||"Unable to create secure download link.",true)}finally{button.disabled=false}});
   td.append(button);tr.append(td);body.append(tr);
 }
 message(files.length+" private document(s) loaded. Download links expire after 60 seconds.");
}
async function init(){
 if(!db){message("Supabase connection unavailable.",true);return}
 const {data:{session},error:sessionError}=await db.auth.getSession();
 if(sessionError||!session){message("Sign in to manage private visa documents.",true);return}
 const {data:profile,error}=await db.from("profiles").select("role,active").eq("id",session.user.id).maybeSingle();
 if(error||!profile||profile.active===false||!["admin","staff"].includes(String(profile.role).toLowerCase())){message("Only active Admin and Staff accounts can access visa documents.",true);return}
 await loadCases();ready=true;
}
document.addEventListener("DOMContentLoaded",()=>{
 if(!$("#visa-private-documents"))return;
 $("#visa-document-case").addEventListener("change",()=>listFiles().catch(e=>message(e.message||"Unable to list documents.",true)));
 $("#visa-document-refresh").addEventListener("click",()=>listFiles().catch(e=>message(e.message||"Unable to refresh documents.",true)));
 $("#visa-document-upload").addEventListener("click",async()=>{
   if(!ready){message("Private document access is not ready.",true);return}
   const id=$("#visa-document-case").value,file=$("#visa-document-file").files?.[0],button=$("#visa-document-upload");
   if(!id){message("Select a visa application first.",true);return}
   if(!file){message("Choose a document to upload.",true);return}
   if(!allowed.has(file.type)||file.size>10*1024*1024){message("Only PDF, PNG, JPG or WebP files up to 10 MB are allowed.",true);return}
   button.disabled=true;message("Uploading securely…");
   try{
     const path="visa-files/"+id+"/"+crypto.randomUUID()+"-"+safeName(file.name);
     const {error}=await db.storage.from(bucket).upload(path,file,{cacheControl:"0",upsert:false,contentType:file.type});
     if(error)throw error;
     $("#visa-document-file").value="";
     await listFiles();
     message("Private visa document uploaded successfully.");
   }catch(e){message(e.message||"Document upload failed.",true)}
   finally{button.disabled=false}
 });
 init().catch(e=>message(e.message||"Unable to initialize private visa documents.",true));
});
})();