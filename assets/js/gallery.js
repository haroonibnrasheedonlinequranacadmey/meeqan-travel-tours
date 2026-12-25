(function(){
 const root=document.getElementById('meeqanGallery'); if(!root)return;
 const hotels=Array.isArray(window.MEEQAN_HOTELS)?window.MEEQAN_HOTELS:[];
 const all=hotels.flatMap(function(h){
  const photos=Array.isArray(h.gallery)&&h.gallery.length?h.gallery:[h.image];
  return photos.filter(Boolean).slice(0,2).map(function(src,i){return {hotel:h,src:src,index:i};});
 });
 const city=document.getElementById('galleryCity'), search=document.getElementById('gallerySearch');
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
  root.innerHTML=items.map(function(x){
   const url='hotel-details.html?hotel='+encodeURIComponent(x.hotel.slug);
   return '<article class="mee-gallery-card"><a href="'+url+'"><img src="'+esc(x.src)+'" alt="'+esc(x.hotel.name)+' hotel photograph '+(x.index+1)+'" loading="lazy"></a><div><span>'+esc(x.hotel.city)+' · HOTEL</span><h3><a href="'+url+'">'+esc(x.hotel.name)+'</a></h3><a class="mee-gallery-source" href="'+esc(x.hotel.photoSource||'https://meezabgroup.com/')+'" target="_blank" rel="noopener noreferrer">Photo source / property details ↗</a></div></article>';
  }).join('')||'<p class="gallery-placeholder">No matching hotel photographs. Try another search.</p>';
  const count=document.getElementById('galleryCount');
  if(count)count.textContent=items.length+' property photographs · '+hotels.length+' hotel listings';
 }
 if(search)search.addEventListener('input',render);
 if(city)city.addEventListener('change',render);
 if(!hotels.length){
  root.innerHTML='<p class="gallery-placeholder">Hotel photographs are temporarily unavailable. Please browse the hotel directory.</p>';
  return;
 }
 render();
})();