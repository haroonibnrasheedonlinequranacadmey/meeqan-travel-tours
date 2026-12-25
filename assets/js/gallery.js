(function(){
 const root=document.getElementById('meeqanGallery'); if(!root)return;
 const hotels=Array.isArray(window.MEEQAN_HOTELS)?window.MEEQAN_HOTELS:[];
 const all=hotels.flatMap(function(h){
  const photos=Array.isArray(h.gallery)&&h.gallery.length?h.gallery:[h.image];
  return photos.filter(Boolean).map(function(src,i){return {hotel:h,src:src,index:i};});
 });
 const city=document.getElementById('galleryCity'), search=document.getElementById('gallerySearch');
 const pager=document.getElementById('galleryPager'), pageSize=24;
 let page=1;
 function esc(v){
  return String(v==null?'':v).replace(/[&<>"]/g,function(c){
   return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];
  });
 }
 function render(){
  const term=(search&&search.value||'').trim().toLowerCase();
  const selected=city&&city.value||'all';
  const items=all.filter(function(x){
   return (selected==='all'||x.hotel.city===selected)&&(!term||(x.hotel.name+' '+x.hotel.city+' '+x.hotel.location).toLowerCase().includes(term));
  });
  const pages=Math.max(1,Math.ceil(items.length/pageSize));
  page=Math.min(page,pages);
  const visible=items.slice((page-1)*pageSize,page*pageSize);
  root.innerHTML=visible.map(function(x){
   const url='hotel-details.html?hotel='+encodeURIComponent(x.hotel.slug);
   return '<article class="mee-gallery-card"><a href="'+url+'" aria-label="Open '+esc(x.hotel.name)+' details on Meeqan"><img src="'+esc(x.src)+'" alt="'+esc(x.hotel.name)+' hotel photograph '+(x.index+1)+'" loading="lazy"></a><div><span>'+esc(x.hotel.city)+' · HOTEL · PHOTO '+(x.index+1)+'</span><h3><a href="'+url+'">'+esc(x.hotel.name)+'</a></h3><a class="mee-gallery-source" href="'+url+'">View hotel details on Meeqan ↗</a></div></article>';
  }).join('')||'<p class="gallery-placeholder">No matching hotel photographs. Try another search.</p>';
  const count=document.getElementById('galleryCount');
  if(count)count.textContent=items.length+' property photographs · '+hotels.length+' hotel listings · Page '+page+' of '+pages;
  if(pager){
   pager.innerHTML='';
   if(pages>1){
    const prev=document.createElement('button');prev.type='button';prev.textContent='← Previous';prev.disabled=page===1;prev.addEventListener('click',function(){page--;render();root.scrollIntoView({behavior:'smooth',block:'start'});});pager.appendChild(prev);
    const label=document.createElement('span');label.textContent='Page '+page+' / '+pages;label.setAttribute('aria-live','polite');pager.appendChild(label);
    const next=document.createElement('button');next.type='button';next.textContent='Next →';next.disabled=page===pages;next.addEventListener('click',function(){page++;render();root.scrollIntoView({behavior:'smooth',block:'start'});});pager.appendChild(next);
   }
  }
 }
 if(search)search.addEventListener('input',function(){page=1;render();});
 if(city)city.addEventListener('change',function(){page=1;render();});
 if(!hotels.length){
  root.innerHTML='<p class="gallery-placeholder">Hotel photographs are temporarily unavailable. Please browse the hotel directory.</p>';
  return;
 }
 render();
})();