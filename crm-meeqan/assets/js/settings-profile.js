(()=>{"use strict";
const db=window.meeqanSupabase,$=s=>document.querySelector(s);
const message=(value,bad=false)=>{const e=$("#profile-message");if(e){e.textContent=value;e.classList.toggle("error",bad)}};
const load=async()=>{
 if(!db){message("Supabase client unavailable.",true);return}
 const {data:{session},error:sessionError}=await db.auth.getSession();
 if(sessionError||!session){message("Please sign in again.",true);return}
 const {data,error}=await db.from("profiles").select("id,full_name,email,role,active").eq("id",session.user.id).maybeSingle();
 if(error||!data||data.active===false){message(error?.message||"Active profile not found.",true);return}
 $("#account-user-id").value=data.id;
 $("#account-full-name").value=data.full_name||"";
 $("#account-email").value=data.email||session.user.email||"";
 $("#account-role").value=data.role||"";
 message("Profile information loaded from your signed-in CRM account.");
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
});
})();