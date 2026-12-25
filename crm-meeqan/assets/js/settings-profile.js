(()=>{"use strict";
const db=window.meeqanSupabase,$=s=>document.querySelector(s);
const message=(value,bad=false)=>{const e=$("#profile-message");if(e){e.textContent=value;e.classList.toggle("error",bad)}};
const load=async()=>{
 if(!db){message("Supabase client unavailable.",true);return}
 const {data:{session},error:sessionError}=await db.auth.getSession();
 if(sessionError||!session){message("Please sign in again.",true);return}
 const {data,error}=await db.from("profiles").select("id,full_name,email,role,active,address,mobile,phone").eq("id",session.user.id).maybeSingle();
 if(error||!data||data.active===false){message(error?.message||"Active profile not found.",true);return}
 $("#account-user-id").value=data.id;
 $("#account-full-name").value=data.full_name||"";
 $("#account-email").value=data.email||session.user.email||"";
 $("#account-role").value=data.role||"";
 $("#account-address").value=data.address||"";$("#account-mobile").value=data.mobile||"";$("#account-phone").value=data.phone||"";
 message("Profile information loaded from your signed-in CRM account.");
 const logoInput=$("#business-logo-file"),logoPreview=$("#business-logo-preview"),logoEmpty=$("#business-logo-empty"),logoMessage=$("#business-logo-message");
 const showLogo=path=>{if(!path||!logoPreview)return;const url=db.storage.from("meeqan-brand-assets").getPublicUrl(path).data?.publicUrl;if(url){logoPreview.src=url;logoPreview.style.display="block";if(logoEmpty)logoEmpty.style.display="none";}};
 const {data:logoSetting}=await db.from("crm_settings").select("value").eq("key","business_logo_path").maybeSingle();
 showLogo(logoSetting?.value?.path);
 if(logoInput){
   if(data.role!=="admin"){logoInput.disabled=true;if(logoMessage)logoMessage.textContent="Only an active Admin can upload or replace the business logo.";}
   logoInput.addEventListener("change",async()=>{
     const file=logoInput.files?.[0];if(!file)return;
     if(data.role!=="admin"){if(logoMessage)logoMessage.textContent="Admin permission required.";return;}
     const allowed={"image/png":"png","image/jpeg":"jpg","image/webp":"webp"};
     if(!allowed[file.type]||file.size>5*1024*1024){if(logoMessage)logoMessage.textContent="Choose a PNG, JPG or WebP image no larger than 5 MB.";logoInput.value="";return;}
     logoInput.disabled=true;if(logoMessage)logoMessage.textContent="Uploading logo…";
     try{
       const path="branding/"+Date.now()+"-"+crypto.randomUUID()+"."+allowed[file.type];
       const uploaded=await db.storage.from("meeqan-brand-assets").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
       if(uploaded.error)throw uploaded.error;
       const saved=await db.from("crm_settings").upsert({key:"business_logo_path",value:{path},updated_by:session.user.id},{onConflict:"key"}).select("key").single();
       if(saved.error)throw saved.error;
       showLogo(path);if(logoMessage)logoMessage.textContent="Business logo uploaded and saved successfully.";
     }catch(error){if(logoMessage)logoMessage.textContent=error.message||"Logo upload failed.";}
     finally{logoInput.disabled=false;logoInput.value="";}
   });
 }
};
const changePassword=async e=>{
 e.preventDefault();const form=e.currentTarget,password=$("#new-password").value,confirm=$("#confirm-new-password").value;
 const checks=[password.length>=6,/[A-Z]/.test(password),/[a-z]/.test(password),/[0-9]/.test(password),/[^A-Za-z0-9]/.test(password)];
 if(!checks.every(Boolean)){message("Password must contain at least 6 characters, uppercase, lowercase, a number and a special character.",true);return}
 if(password!==confirm){message("New password and confirmation do not match.",true);return}
 const button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent="Updating…";
 const {error}=await db.auth.updateUser({password});
 if(error){message(error.message||"Password update failed.",true);button.disabled=false;button.textContent="Update Password";return}
 message("Password updated. Signing out this session; please sign in again.");
 await db.auth.signOut();setTimeout(()=>location.replace("crm-login.html"),1000);
};
document.addEventListener("DOMContentLoaded",()=>{
 if(!$("#account-profile"))return;
 load().catch(e=>message(e.message||"Unable to load profile.",true));
 $("#change-password-form").addEventListener("submit",changePassword);
 $("#save-profile-contact").addEventListener("click",async()=>{
   const button=$("#save-profile-contact"),status=$("#contact-profile-message");
   button.disabled=true;button.textContent="Saving…";
   try{
     const {error}=await db.rpc("update_my_profile_contact",{
       p_address:$("#account-address").value.trim(),
       p_mobile:$("#account-mobile").value.trim(),
       p_phone:$("#account-phone").value.trim()
     });
     if(error)throw error;
     if(status)status.textContent="Your contact details have been saved.";
   }catch(error){if(status)status.textContent=error.message||"Unable to save contact details.";}
   finally{button.disabled=false;button.textContent="Save Contact Details";}
 });
});
})();