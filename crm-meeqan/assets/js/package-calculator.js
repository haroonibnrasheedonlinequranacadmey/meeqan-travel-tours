(()=>{"use strict";
const db=window.meeqanSupabase,$=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const state={packages:[],hotels:[],inventory:[],seasonal:[],contracts:[]};
const money=(n,c)=>esc(c)+" "+Number(n||0).toLocaleString("en-PK",{minimumFractionDigits:2,maximumFractionDigits:2});
const say=(m,bad=false)=>{const e=$("#pc-message");if(e){e.textContent=m;e.classList.toggle("error",bad)}};
const number=id=>Math.max(0,Number($("#"+id)?.value||0));
const date=id=>$("#"+id)?.value||"";
const setOptions=(id,items,label)=>{const e=$("#"+id);if(!e)return;const old=e.value;e.innerHTML='<option value="">Select…</option>'+items.map(x=>'<option value="'+esc(x.id)+'">'+esc(label(x))+'</option>').join("");if(items.some(x=>x.id===old))e.value=old};
const parseDate=d=>new Date(d+"T00:00:00Z");
const nightsBetween=(a,b)=>Math.max(0,Math.round((parseDate(b)-parseDate(a))/86400000));
const roomEstimate=(hotelId,roomType,from,to,rooms)=>{
 if(!hotelId||!roomType||!from||!to||to<=from||rooms<1)return {ok:false,reason:"Select a hotel, room type, valid dates and room quantity."};
 const inv=state.inventory.find(x=>x.hotel_id===hotelId&&x.active!==false&&String(x.room_type).trim().toLowerCase()===roomType.trim().toLowerCase());
 const contractMap=new Map(state.contracts.map(x=>[x.id,x]));let total=0,currency=null,seasonal=false,missing=false;
 for(let d=parseDate(from);d<parseDate(to);d.setUTCDate(d.getUTCDate()+1)){
  const day=d.toISOString().slice(0,10);
  const rate=state.seasonal.filter(x=>x.hotel_id===hotelId&&String(x.room_type).trim().toLowerCase()===roomType.trim().toLowerCase()&&x.is_active&&x.start_date<=day&&x.end_date>=day&&(!x.contract_id||(contractMap.get(x.contract_id)?.status==="active"&&contractMap.get(x.contract_id)?.start_date<=day&&contractMap.get(x.contract_id)?.end_date>=day))).sort((a,b)=>String(b.start_date).localeCompare(String(a.start_date)))[0];
  if(rate)seasonal=true;const amount=rate?Number(rate.nightly_rate):Number(inv?.default_rate||0);const curr=rate?.currency||inv?.currency||null;
  if(!rate&&!inv)missing=true;if(currency&&curr&&currency!==curr)return {ok:false,reason:"Hotel rates use multiple currencies. Set consistent rates or calculate these separately."};currency=currency||curr;total+=amount;
 }
 if(missing)return {ok:false,reason:"No saved hotel rate/inventory exists for every requested night. Enter a confirmed cost manually in Other group costs."};
 return {ok:true,total:total*rooms,currency:currency||"SAR",seasonal,nights:nightsBetween(from,to)};
};
const calculate=()=>{
 const pkg=state.packages.find(x=>x.id===$("#pc-package").value);if(!pkg){say("Select a package to begin.",true);return}
 const adults=number("pc-adults"),children=number("pc-children"),infants=number("pc-infants"),pax=adults+children+infants;if(!pax){say("Passenger count must be at least 1.",true);return}
 const currency=$("#pc-currency").value||pkg.currency||"PKR",basis=$("#pc-price-basis").value;
 const listed=Number(pkg.price||0),packageSale=basis==="group"?listed:listed*pax;
 const sellInput=Number($("#pc-selling-price").value||0),saleBeforeDiscount=sellInput*(basis==="group"?1:pax);
 const discountPct=Math.min(100,number("pc-discount")),taxPct=number("pc-tax");
 const discount=saleBeforeDiscount*discountPct/100,afterDiscount=saleBeforeDiscount-discount,tax=afterDiscount*taxPct/100,netSales=afterDiscount+tax;
 const hotelA=roomEstimate($("#pc-makkah-hotel").value,$("#pc-makkah-room").value,date("pc-makkah-in"),date("pc-makkah-out"),Math.max(0,number("pc-makkah-rooms")));
 const hotelB=roomEstimate($("#pc-madinah-hotel").value,$("#pc-madinah-room").value,date("pc-madinah-in"),date("pc-madinah-out"),Math.max(0,number("pc-madinah-rooms")));
 const fx={};document.querySelectorAll("[data-pc-fx]").forEach(e=>fx[e.dataset.pcFx]=Number(e.value||0));
 const convert=(amount,from)=>{if(!from||from===currency)return amount;const rate=fx[from];return rate>0?amount*rate:null};
 const costLines=[];
 const add=(label,amount,from)=>{const converted=convert(amount,from||currency);if(converted===null)costLines.push({label,amount,currency:from||"unknown",converted:null});else costLines.push({label,amount,currency:from||currency,converted})};
 if(hotelA.ok&&$("#pc-makkah-hotel").value)add("Makkah accommodation",hotelA.total,hotelA.currency);else if($("#pc-makkah-hotel").value)costLines.push({label:"Makkah accommodation",converted:null,reason:hotelA.reason});
 if(hotelB.ok&&$("#pc-madinah-hotel").value)add("Madinah accommodation",hotelB.total,hotelB.currency);else if($("#pc-madinah-hotel").value)costLines.push({label:"Madinah accommodation",converted:null,reason:hotelB.reason});
 add("Transport (group total)",number("pc-transport"),$("#pc-transport-currency").value||currency);
 add("Visa services (per passenger)",number("pc-visa")*pax,$("#pc-visa-currency").value||currency);
 add("Flights (per passenger)",number("pc-flight")*pax,$("#pc-flight-currency").value||currency);
 add("Other services (group total)",number("pc-other"),$("#pc-other-currency").value||currency);
 const unresolved=costLines.filter(x=>x.converted===null);
 const totalCost=costLines.reduce((n,x)=>n+(x.converted??0),0),profit=netSales-totalCost,margin=netSales>0?profit/netSales*100:0;
 $("#pc-price-summary").value=money(packageSale,pkg.currency||currency)+(basis==="group"?" · group listed price":" · listed price × passengers");
 $("#pc-cost-lines").innerHTML=costLines.map(x=>'<tr><td>'+esc(x.label)+'</td><td>'+(x.converted===null?'<span class="pc-warn">'+esc(x.reason||"Missing manual FX rate for "+x.currency)+'</span>':money(x.converted,currency))+'</td></tr>').join("");
 $("#pc-total-cost").textContent=money(totalCost,currency);
 $("#pc-per-pax").textContent=money(totalCost/pax,currency);
 $("#pc-sales").textContent=money(netSales,currency);
 $("#pc-profit").textContent=money(profit,currency);
 $("#pc-margin").textContent=Number.isFinite(margin)?margin.toFixed(2)+"%":"—";
 $("#pc-discount-value").textContent=money(discount,currency);
 $("#pc-tax-value").textContent=money(tax,currency);
 $("#pc-pax-total").textContent=String(pax);
 $("#pc-result").hidden=false;
 say(unresolved.length?"Estimate incomplete: "+unresolved.length+" cost line(s) need a saved rate or manual FX rate. Do not treat this as a confirmed quotation.":"Estimate only. Hotel rates came from saved seasonal rates or default inventory; confirm supplier rates before quoting. Formula: net sales = selling price × selected basis − discount + tax; profit = net sales − listed operating costs.");
};
const load=async()=>{
 if(!db){say("Supabase client is unavailable.",true);return}
 const {data:{session}}=await db.auth.getSession();if(!session){say("Please sign in to the CRM.",true);return}
 const p=await db.from("profiles").select("active,role").eq("id",session.user.id).maybeSingle();if(p.error||!p.data?.active){say("Your CRM profile is inactive or unavailable.",true);return}
 const queries=await Promise.all([
  db.from("packages").select("id,name,price,currency,active,status,duration_days").order("name"),
  db.from("hotels").select("id,name,city,active,status").eq("active",true).order("name"),
  db.from("hotel_room_inventory").select("hotel_id,room_type,total_rooms,default_rate,currency,active").eq("active",true),
  db.from("hotel_seasonal_rates").select("hotel_id,contract_id,room_type,start_date,end_date,nightly_rate,currency,is_active").eq("is_active",true),
  db.from("hotel_contracts").select("id,status,start_date,end_date").eq("status","active")
 ]);
 const failed=queries.find(x=>x.error);if(failed){say("Could not load pricing data: "+failed.error.message,true);return}
 [state.packages,state.hotels,state.inventory,state.seasonal,state.contracts]=queries.map(x=>x.data||[]);
 setOptions("pc-package",state.packages.filter(x=>x.active!==false&&x.status!=="Inactive"),x=>x.name+" · "+money(x.price,x.currency||"PKR"));
 setOptions("pc-makkah-hotel",state.hotels.filter(x=>x.city==="Makkah"),x=>x.name);
 setOptions("pc-madinah-hotel",state.hotels.filter(x=>x.city==="Madinah"),x=>x.name);
 say("Loaded "+state.packages.length+" package(s), "+state.hotels.length+" hotel(s), "+state.inventory.length+" inventory rate(s) and "+state.seasonal.length+" seasonal rate(s).");
};
const updateRooms=(hotelId,selectId)=>{const h=state.inventory.filter(x=>x.hotel_id===hotelId);const e=$("#"+selectId);if(!e)return;e.innerHTML='<option value="">Select room type…</option>'+[...new Set(h.map(x=>x.room_type))].map(x=>'<option>'+esc(x)+'</option>').join("");};
document.addEventListener("DOMContentLoaded",()=>{
 if(!$("#package-calculator"))return;
 $("#pc-package").addEventListener("change",()=>{const p=state.packages.find(x=>x.id===$("#pc-package").value);if(!p)return;$("#pc-currency").value=p.currency||"PKR";$("#pc-selling-price").value=Number(p.price||0);$("#pc-price-basis").value="person";["pc-transport-currency","pc-visa-currency","pc-flight-currency","pc-other-currency"].forEach(id=>$("#"+id).value=p.currency||"PKR");});
 $("#pc-makkah-hotel").addEventListener("change",e=>updateRooms(e.target.value,"pc-makkah-room"));
 $("#pc-madinah-hotel").addEventListener("change",e=>updateRooms(e.target.value,"pc-madinah-room"));
 $("#pc-calculate").addEventListener("click",calculate);
 $("#pc-print").addEventListener("click",()=>window.print());
 $("#pc-reset").addEventListener("click",()=>{$("#pc-form").reset();$("#pc-result").hidden=true;say("Calculator reset.");});
 load().catch(e=>say(e.message||"Could not load pricing data.",true));
});
})();