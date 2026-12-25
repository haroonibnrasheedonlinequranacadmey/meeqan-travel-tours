(function(){
 const grid=document.getElementById("umrahPackageGrid");
 if(!grid)return;
 const city=document.getElementById("packageCity");
 const duration=document.getElementById("packageDuration");
 const query=document.getElementById("packageSearch");
 const count=document.getElementById("packageCount");
 const esc=function(v){
  return String(v==null?"":v).replace(/[&<>"']/g,function(c){
   return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];
  });
 };
 const flightHtml=function(f,label){
  if(!f)return '<p><strong>'+label+':</strong> Not specified on the published source page.</p>';
  return '<div class="umrah-flight"><h5>'+label+'</h5><p><strong>'+esc(f.from)+' ('+esc(f.fromCode)+') → '+esc(f.to)+' ('+esc(f.toCode)+')</strong></p><p>'+esc(f.flight||"Flight number not listed")+' · '+esc(f.date||"Date not listed")+' · '+esc(f.time||"Time not listed")+'</p><p>Baggage: '+esc(f.baggage||"Confirm with airline")+'</p></div>';
 };
 function showError(){
  count.textContent="Package catalogue could not be loaded. Please refresh or contact Meeqan.";
  grid.innerHTML='<p class="package-note">The package list is temporarily unavailable. You can still request the latest Umrah options using the enquiry form below.</p>';
 }
 fetch("assets/data/umrah-package-details.json?v=20261225.178",{cache:"no-cache"})
  .then(function(res){if(!res.ok)throw new Error("Package data unavailable");return res.json();})
  .then(function(payload){
   const data=Array.isArray(payload.records)?payload.records:[];
   if(!data.length)throw new Error("No package records");
   const cityValues=Array.from(new Set(data.map(p=>p.city).filter(Boolean))).sort();
   cityValues.forEach(function(v){
    if(!Array.from(city.options).some(o=>o.value===v||o.text===v)){
     const option=document.createElement("option");option.value=v;option.textContent=v;city.appendChild(option);
    }
   });
   const durations=Array.from(new Set(data.map(p=>Number(p.days)).filter(Boolean))).sort((a,b)=>a-b);
   durations.forEach(function(v){
    if(!Array.from(duration.options).some(o=>o.value===String(v))){
     const option=document.createElement("option");option.value=String(v);option.textContent=v+" days";duration.appendChild(option);
    }
   });
   function render(){
    const term=(query.value||"").trim().toLowerCase();
    const rows=data.filter(function(p){
     return (!city.value||p.city===city.value)&&(!duration.value||String(p.days)===duration.value)&&
      (!term||[p.code,p.city,p.airline,p.makkahHotel,p.madinahHotel,p.title].join(" ").toLowerCase().includes(term));
    });
    const groups=new Map();
    rows.forEach(function(p){const key=p.city+"|"+p.code;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(p);});
    count.textContent=rows.length+" itinerary options · "+groups.size+" package groups · "+(payload.sourceTotal||data.length)+" source options in the full catalogue";
    grid.innerHTML=Array.from(groups.values()).map(function(options){
     const p=options[0];
     const makkah=Array.from(new Set(options.map(x=>x.makkahHotel).filter(Boolean)));
     const madinah=Array.from(new Set(options.map(x=>x.madinahHotel).filter(Boolean)));
     const optionHtml=options.map(function(v,i){
      const opt=String(v.optionNumber||i+1);
      return '<section class="umrah-option"><h4>Option '+esc(opt)+' · '+esc(v.airline||"Airline to confirm")+'</h4>'+
       '<div class="umrah-stays"><p><strong>Makkah:</strong> '+esc(v.makkahHotel||"Not specified")+' · '+(v.makkahNights?esc(v.makkahNights):"Not specified")+' nights</p>'+
       '<p><strong>Madinah:</strong> '+esc(v.madinahHotel||"Not specified")+' · '+(v.madinahNights?esc(v.madinahNights):"Not specified")+' nights</p></div>'+
       flightHtml(v.outbound,"Outbound flight")+flightHtml(v.return,"Return flight")+
       '<p><strong>Package includes:</strong> '+esc((v.inclusions||[]).join(", ")||"Confirm with Meeqan")+'</p>'+
       '<p class="reference-note">Published source itinerary only. Dates do not include a confirmed year; reconfirm dates, fare, hotel, seats and baggage before booking.</p>'+
       '<p class="umrah-option-links"><a class="text-link" href="'+esc(v.sourceUrl)+'" target="_blank" rel="noopener noreferrer">View source itinerary ↗</a> · <a class="text-link" href="contact-us.html?service=Umrah%20Package&package='+encodeURIComponent("UG-"+v.code)+'">Enquire with Meeqan ↗</a></p></section>';
     }).join("");
     return '<article class="package-card"><div class="package-content"><span class="pill">'+'UG-'+esc(p.code)+' · '+esc(p.city.toUpperCase())+'</span>'+
      '<h3>'+esc(p.days)+' Days Umrah Journey</h3><p><strong>'+options.length+'</strong> hotel / flight option'+(options.length===1?"":"s")+'</p>'+
      '<p><strong>Makkah hotels:</strong> '+esc(makkah.join(", ")||"See options below")+'</p>'+
      '<p><strong>Madinah hotels:</strong> '+esc(madinah.join(", ")||"See options below")+'</p>'+
      '<p class="package-price-note">Current price: on request · Availability: reconfirmation required</p>'+
      '<details class="umrah-options"><summary>View all '+options.length+' itinerary option'+(options.length===1?"":"s")+'</summary>'+optionHtml+'</details></div></article>';
    }).join("")||'<p class="package-note">No package matches those filters. Try another city or duration.</p>';
   }
   [city,duration,query].forEach(function(el){el.addEventListener("input",render);el.addEventListener("change",render);});
   render();
  }).catch(showError);
})();