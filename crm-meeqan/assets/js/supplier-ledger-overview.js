/* Meeqan supplier ledger overview — read-only aggregation of existing supplier_transactions. */
(()=>{
  const client=window.meeqanSupabase;
  const $=id=>document.getElementById(id);
  const totals=$("supplier-ledger-totals"), rows=$("supplier-ledger-summary-rows"), search=$("supplier-ledger-search");
  if(!client||!totals||!rows)return;
  let summary=[];
  const money=(n,c)=>new Intl.NumberFormat(undefined,{style:"currency",currency:c,maximumFractionDigits:2}).format(n||0);
  const cell=(tr,value)=>{const td=document.createElement("td");td.textContent=value??"—";tr.appendChild(td);return td};
  async function load(){
    totals.replaceChildren();rows.replaceChildren();
    const loading=document.createElement("div");loading.className="stat-card";loading.textContent="Loading supplier balances…";totals.appendChild(loading);
    const [s,t]=await Promise.all([
      client.from("suppliers").select("id,name,supplier_code").order("name"),
      client.from("supplier_transactions").select("id,supplier_id,transaction_type,amount,currency,transaction_date,reference_number")
    ]);
    if(s.error||t.error){
      totals.replaceChildren();const e=document.createElement("div");e.className="muted";e.textContent="Could not load supplier ledger: "+(s.error?.message||t.error?.message||"Unknown error");totals.appendChild(e);
      const tr=document.createElement("tr");cell(tr,"Check your signed-in role and supplier ledger access.");rows.appendChild(tr);return;
    }
    const names=new Map((s.data||[]).map(x=>[x.id,x]));
    const map=new Map();
    for(const x of (t.data||[])){
      const key=x.supplier_id+"|"+(x.currency||"PKR");
      if(!map.has(key))map.set(key,{supplier_id:x.supplier_id,name:names.get(x.supplier_id)?.name||"Unknown supplier",code:names.get(x.supplier_id)?.supplier_code||"",currency:x.currency||"PKR",bills:0,payments:0,refunds:0,count:0});
      const a=map.get(key),v=Number(x.amount)||0;a.count++;
      if(x.transaction_type==="bill")a.bills+=v;
      else if(x.transaction_type==="payment")a.payments+=v;
      else if(x.transaction_type==="refund")a.refunds+=v;
    }
    summary=[...map.values()].map(x=>({...x,balance:x.bills-x.payments-x.refunds})).sort((a,b)=>a.name.localeCompare(b.name));
    render();
  }
  function render(){
    const q=(search?.value||"").trim().toLowerCase(),shown=summary.filter(x=>(x.name+" "+x.code).toLowerCase().includes(q));
    totals.replaceChildren();
    const byCurrency=new Map();
    for(const x of summary){const v=byCurrency.get(x.currency)||{bills:0,paid:0,refunds:0,balance:0};v.bills+=x.bills;v.paid+=x.payments;v.refunds+=x.refunds;v.balance+=x.balance;byCurrency.set(x.currency,v)}
    if(!byCurrency.size){const e=document.createElement("div");e.className="stat-card";e.textContent="No supplier transactions recorded yet.";totals.appendChild(e)}
    for(const [currency,v] of byCurrency){
      for(const [label,value] of [["Bills",v.bills],["Payments",v.paid],["Refunds",v.refunds],["Outstanding "+currency,v.balance]]){
        const card=document.createElement("div");card.className="stat-card";const span=document.createElement("span");span.textContent=label;const strong=document.createElement("strong");strong.textContent=money(value,currency);card.append(span,strong);totals.appendChild(card);
      }
    }
    rows.replaceChildren();
    if(!shown.length){const tr=document.createElement("tr");const td=cell(tr,q?"No matching supplier accounts.":"No supplier balances yet.");td.colSpan=6;rows.appendChild(tr);return}
    for(const x of shown){const tr=document.createElement("tr");cell(tr,x.name+" ("+x.code+")");cell(tr,x.currency);cell(tr,money(x.bills,x.currency));cell(tr,money(x.payments,x.currency));cell(tr,money(x.refunds,x.currency));const td=cell(tr,money(x.balance,x.currency));td.style.fontWeight="700";rows.appendChild(tr)}
  }
  search?.addEventListener("input",render);
  $("refresh-supplier-ledger")?.addEventListener("click",load);
  load();
})();