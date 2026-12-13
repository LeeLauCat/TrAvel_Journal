const DB_NAME = "dear-travels-db";
const STORE = "memories";
let db, pendingPhotos = [], map, tileLayer, mapMarkers = [], currentMemoryId = null;
const $ = id => document.getElementById(id);
const views = ["home","trips","map","gallery","scrapbook"];

function openDatabase(){
  return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"id"});
    req.onsuccess=()=>{db=req.result;resolve(db)};
    req.onerror=()=>reject(req.error)})
  }
function storeRequest(mode,action,value){
  return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),s=tx.objectStore(STORE),r=action==="getAll"?s.getAll():action==="delete"?s.delete(value):s.put(value);
    r.onsuccess=()=>resolve(r.result);
    r.onerror=()=>reject(r.error)})
  }
const getMemories=()=>storeRequest("readonly","getAll"),saveMemory=m=>storeRequest("readwrite","put",m),deleteMemory=id=>storeRequest("readwrite","delete",id);
const escapeHTML=(s="")=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function formatDate(date){
  if(!date)return "DATE NOT ADDED";
  const d=new Date(date+"T12:00:00");
  return d.toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"}).toUpperCase()
}
function showToast(msg){
  const t=$("toast");
  t.textContent=msg;
  t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),2400)
}
function firstPhoto(m){
  return m.photos?.[0]||""
}
function cardHTML(m){
  const photo=firstPhoto(m);return `<article class="memory-card ${m.sample?"":""}" data-id="${m.id}"><div class="memory-photo">${photo?`<img src="${photo}" alt="${escapeHTML(m.destination)}, ${escapeHTML(m.country)}">`:"𓇼"}${m.sample?'<span class="">SAMPLE</span>':""}${m.photos?.length>1?`<span class="photo-count">▧ ${m.photos.length} photos</span>`:""}</div><div class="memory-info"><div class="memory-date">${m.sample?"TRAVEL INSPIRATION":formatDate(m.date)}</div><h3>${escapeHTML(m.destination)}</h3><p>${escapeHTML(m.country||m.notes||"A little memory to keep")}</p></div></article>`}
function bindCards(container){container.querySelectorAll(".memory-card").forEach(c=>c.addEventListener("click",()=>openScrapbook(c.dataset.id)))}

async function seedSampleMemories(){
 if(localStorage.getItem("dear-travels")==="yes")return;
 const existing=await getMemories(),ids=new Set(existing.map(m=>m.id));
 const samples=[
 {id:"sample-cape-town",destination:"Cape Town",country:"South Africa",date:"",notes:"A little inspiration from the Mother City — ocean air, Table Mountain views and golden afternoons by the water.",lat:-33.9249,lng:18.4241,photos:["https://images.unsplash.com/photo-1795436538204-a814d11266a6?auto=format&fit=crop&w=1400&q=85"],sample:true,credit:"Brandon Dinwoodie",source:"https://unsplash.com/photos/table-mountain-and-ocean-in-cape-town-TQXPJCABCyQ"},
 {id:"sample-zanzibar",destination:"Zanzibar",country:"Tanzania",date:"",notes:"A daydream of powder-soft sand, palm trees and the bright blue Indian Ocean.",lat:-6.1659,lng:39.2026,photos:["https://images.unsplash.com/photo-1755517767062-009808cf5c8d?auto=format&fit=crop&w=1400&q=85"],sample:true,credit:"Travel to Alkebulan",source:"https://unsplash.com/photos/tropical-beach-with-palm-trees-and-clear-turquoise-water-P26_qP917_4"},
 {id:"sample-victoria-falls",destination:"Victoria Falls",country:"Zimbabwe",date:"",notes:"A reminder of how beautiful and powerful nature can be — mist, greenery and the thunder of the falls.",lat:-17.9243,lng:25.8572,photos:["https://images.unsplash.com/photo-1759164882609-58b00ec3b09a?auto=format&fit=crop&w=1400&q=85"],sample:true,credit:"Ed Wingate",source:"https://unsplash.com/photos/victoria-falls-at-sunrise-with-lush-green-foliage-x-tYGWDu1Sc"},
 {id:"sample-marrakech",destination:"Marrakech",country:"Morocco",date:"",notes:"Terracotta rooftops, winding medina streets and warm North African sunshine.",lat:31.6295,lng:-7.9811,photos:["https://images.unsplash.com/photo-1775768299618-e883ba83d96b?auto=format&fit=crop&w=1400&q=85"],sample:true,credit:"Vanessa Zhu",source:"https://unsplash.com/photos/orange-buildings-with-a-palm-tree-under-blue-sky-mw2qfMuvung"},
 {id:"sample-serengeti",destination:"Serengeti",country:"Tanzania",date:"",notes:"Wide-open savannah, wildlife and the soft golden light of an African evening.",lat:-2.3333,lng:34.8333,photos:["https://images.unsplash.com/photo-1715945935232-0f9dd5bdcf01?auto=format&fit=crop&w=1400&q=85"],sample:true,credit:"Irina Zhikh",source:"https://unsplash.com/photos/a-gazelle-walking-down-a-dirt-road-next-to-a-dead-tree-BH4GnQ0dD4g"}
 ];
 for(const m of samples)if(!ids.has(m.id))await saveMemory(m);
 localStorage.setItem("dear-travels-samples-seeded","yes");
}
async function render(){
 const memories=(await getMemories()).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
 const places=memories.filter(m=>Number.isFinite(m.lat)&&Number.isFinite(m.lng));
 const photoCount=memories.reduce((n,m)=>n+(m.photos?.length||0),0);
 $("tripCount").textContent=memories.length;$("placeCount").textContent=new Set(memories.map(m=>(m.country||m.destination).toLowerCase()).filter(Boolean)).size;$("photoCount").textContent=photoCount;
 $("recentGrid").innerHTML=memories.slice(0,3).map(cardHTML).join("");$("tripsGrid").innerHTML=memories.map(cardHTML).join("");
 $("homeEmpty").style.display=memories.length?"none":"block";$("tripsEmpty").style.display=memories.length?"none":"block";$("tripSummary").textContent=`${memories.length} ${memories.length===1?"memory":"memories"} in your collection`;
 $("galleryGrid").innerHTML=memories.flatMap(m=>(m.photos||[]).map((p,i)=>`<article class="gallery-item" style="--tilt:${((i%3)-1)*.8}deg"><img src="${p}" alt="Photo from ${escapeHTML(m.destination)}"><p>${escapeHTML(m.destination)}</p><small>${m.sample?`Sample photo · <a href="${m.source}" target="_blank" rel="noopener">${escapeHTML(m.credit)} / Unsplash</a>`:formatDate(m.date)}</small></article>`)).join("");
 $("galleryEmpty").style.display=photoCount?"none":"block";$("mapPlaces").textContent=`${places.length} ${places.length===1?"place":"places"} pinned`;
 $("visitedList").innerHTML=places.map(m=>`<button class="visited-chip" data-map-id="${m.id}">♡ ${escapeHTML(m.destination)}</button>`).join("");
 $("visitedList").querySelectorAll("[data-map-id]").forEach(b=>b.addEventListener("click",()=>focusMapPin(b.dataset.mapId)));
 bindCards($("recentGrid"));bindCards($("tripsGrid"));
 if(map)await updateMapMarkers(places);
}
function openView(name){
 views.forEach(v=>$(v+"View").classList.toggle("active",v===name));
 document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
 $("pageLabel").textContent=name==="home"?"OVERVIEW":name==="map"?"PLACES I'VE BEEN":name==="scrapbook"?"MY TRAVEL STORY":name.toUpperCase();
 $("sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"});
 if(name==="map")ensureMap();
}
function getCartoKey(){return localStorage.getItem("dear-travels-carto-key")||""}
function setMapKeyStatus(message){const el=$("mapKeyStatus");if(el)el.textContent=message}
function applyCartoLayer(){
 if(!map)return;
 const key=getCartoKey();
 if(tileLayer){map.removeLayer(tileLayer);tileLayer=null}
 if(!key){setMapKeyStatus("A key is needed to display the Voyager map. Your location pins are still saved.");return}
 const url='https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5of9_1_06cc4b4358a1aed1e51e1c3c';
 tileLayer=L.tileLayer(url,{maxZoom:20,maxNativeZoom:18,subdomains:"abcd",attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, &copy; <a href="https://carto.com/attribution/">CARTO</a>'});
 tileLayer.on("tileerror",()=>setMapKeyStatus("Map tiles could not load. Check the key, internet connection and key restrictions."));
 tileLayer.on("tileload",()=>setMapKeyStatus("Voyager map connected · CARTO + OpenStreetMap"));
 tileLayer.addTo(map);
 setMapKeyStatus("Loading CARTO Voyager map…");
}
function ensureMap(){
 const holder=$("travelMap");
 if(!window.L){holder.innerHTML='<div class="map-error">The map library could not load. Check your internet connection and try again.<button id="mapTryAgain">Try again</button></div>';$ ("mapTryAgain")?.addEventListener("click",()=>location.reload());return}
 if(!map){
   holder.innerHTML="";
   map=L.map("travelMap",{zoomControl:true,scrollWheelZoom:false,worldCopyJump:true}).setView([2,20],3);
   applyCartoLayer();
 }
 requestAnimationFrame(()=>{map.invalidateSize(true);refreshMapData()});
}
async function refreshMapData(){
 if(!map)return;
 const places=(await getMemories()).filter(m=>Number.isFinite(m.lat)&&Number.isFinite(m.lng));
 await updateMapMarkers(places);
}
async function updateMapMarkers(places){
 if(!map)return;
 mapMarkers.forEach(m=>map.removeLayer(m));mapMarkers=[];
 places.forEach(m=>{
   const marker=L.marker([m.lat,m.lng]).addTo(map);
   marker.bindPopup(`<strong>${escapeHTML(m.destination)}</strong><br>${escapeHTML(m.country||"")}<br><small>${m.sample?"":formatDate(m.date)}</small><br><a href="#" data-open-memory="${m.id}">Open scrapbook ↗</a>`);
   marker.on("popupopen",e=>{const link=e.popup.getElement().querySelector("[data-open-memory]");link?.addEventListener("click",ev=>{ev.preventDefault();openScrapbook(m.id)})});
   mapMarkers.push(marker);
 });
 if(places.length){const bounds=L.featureGroup(mapMarkers).getBounds();map.fitBounds(bounds.pad(.18),{maxZoom:5});}
 else map.setView([2,20],3);
}
async function focusMapPin(id){openView("map");setTimeout(async()=>{const m=(await getMemories()).find(x=>x.id===id);if(m&&map){map.setView([m.lat,m.lng],7);const marker=mapMarkers.find(x=>x.getLatLng().lat===m.lat&&x.getLatLng().lng===m.lng);marker?.openPopup()}},250)}
async function openScrapbook(id){
 const m=(await getMemories()).find(x=>x.id===id);if(!m)return;currentMemoryId=id;
 const photos=m.photos||[],cover=firstPhoto(m);
 $("scrapbookPage").innerHTML=`
  <div class="scrapbook-cover">${cover?`<img src="${cover}" alt="${escapeHTML(m.destination)} travel photograph">`:""}<div class="cover-caption"><span class="eyebrow">${m.sample?"A PLACE TO DREAM ABOUT":"A PAGE FROM MY PASSPORT"}</span><h1>${escapeHTML(m.destination)}</h1><p>${escapeHTML(m.country||"A special place")} · ${m.sample?"Travel inspiration":formatDate(m.date)}</p></div></div>
  <div class="scrapbook-body">
   <div class="scrapbook-meta"><span>♡ ${escapeHTML(m.country||"Destination not specified")}</span><span>✧ ${m.sample?"DATE TO BE DECIDED":formatDate(m.date)}</span><span>▧ ${photos.length} ${photos.length===1?"photo":"photos"}</span></div>
   <div class="scrapbook-columns">
    <section class="handwritten-note"><p class="${m.notes?"":"empty-note"}">${escapeHTML(m.notes||"This page is waiting for your story. Add a few words about what made this place unforgettable…")}</p></section>
    <aside class="scrapbook-side"><h3>A little pin on the map</h3><div class="scrapbook-location"><strong>${escapeHTML(m.destination)}</strong>${escapeHTML(m.country||"")}<br>${Number.isFinite(m.lat)&&Number.isFinite(m.lng)?`${m.lat.toFixed(4)}, ${m.lng.toFixed(4)}`:"Add coordinates when editing this memory to show it on your map."}${Number.isFinite(m.lat)&&Number.isFinite(m.lng)?`<br><a href="https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lng}#map=9/${m.lat}/${m.lng}" target="_blank" rel="noopener">View on OpenStreetMap ↗</a>`:""}</div></aside>
   </div>
   <section class="scrapbook-gallery-section"><div class="scrapbook-gallery-heading">Photographs <span class="soft-note">${photos.length} little ${photos.length===1?"moment":"moments"}</span></div>
    ${photos.length?`<div class="scrapbook-photo-grid">${photos.map((p,i)=>`<figure class="scrapbook-photo" style="--tilt:${(i%3-1)*1}deg"><img src="${p}" alt="Memory ${i+1} from ${escapeHTML(m.destination)}"><figcaption>${m.sample?"A place to dream about":`Memory ${i+1}`}</figcaption></figure>`).join("")}</div>`:'<p class="soft-note">No photographs added to this page yet. Edit this memory to add your own pictures.</p>'}
   </section>
   ${m.sample?`<div class="sample-disclaimer">SAMPLE DESTINATION · This is an inspiration entry, not a personal trip. ${m.credit?`Photo: ${escapeHTML(m.credit)} via Unsplash. <a href="${m.source}" target="_blank" rel="noopener">View photo source</a>.`:""}</div>`:""}
  </div>`;
 openView("scrapbook");
}
function openModal(memory=null){
 $("memoryForm").reset();pendingPhotos=[];$("photoPreview").innerHTML="";$("entryId").value="";
 $("modalTitle").textContent=memory?"Edit travel memory":"New travel memory";
 if(memory){$("entryId").value=memory.id;$("destination").value=memory.destination;$("country").value=memory.country||"";$("visitDate").value=memory.date||"";$("notes").value=memory.notes||"";$("latitude").value=memory.lat??"";$("longitude").value=memory.lng??"";pendingPhotos=[...(memory.photos||[])];renderPhotoPreview()}
 $("memoryModal").classList.add("open");$("memoryModal").setAttribute("aria-hidden","false");$("destination").focus();
}
function closeModal(){$("memoryModal").classList.remove("open");$("memoryModal").setAttribute("aria-hidden","true")}
function renderPhotoPreview(){$("photoPreview").innerHTML=pendingPhotos.map(p=>`<img src="${p}" alt="Selected photo preview">`).join("")}
function readFile(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}

document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>openView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>openView(b.dataset.go)));
["openAdd","heroAdd","emptyAdd","tripsAdd","galleryAdd"].forEach(id=>$(id).addEventListener("click",()=>openModal()));
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("closeModal").addEventListener("click",closeModal);$("cancelModal").addEventListener("click",closeModal);
$("memoryModal").addEventListener("click",e=>{if(e.target===$("memoryModal"))closeModal()});
$("photos").addEventListener("change",async e=>{for(const f of e.target.files)if(f.type.startsWith("image/"))pendingPhotos.push(await readFile(f));renderPhotoPreview();e.target.value=""});
$("memoryForm").addEventListener("submit",async e=>{
 e.preventDefault();const lat=$("latitude").value.trim(),lng=$("longitude").value.trim();
 if((lat&&!lng)||(!lat&&lng)){showToast("Please enter both map coordinates, or leave both blank.");return}
 const id=$("entryId").value||crypto.randomUUID();
 const old=(await getMemories()).find(m=>m.id===id);
 const memory={id,destination:$("destination").value.trim(),country:$("country").value.trim(),date:$("visitDate").value,notes:$("notes").value.trim(),lat:lat?Number(lat):null,lng:lng?Number(lng):null,photos:pendingPhotos,sample:old?.sample||false,credit:old?.credit,source:old?.source};
 if(lat&&(memory.lat < -90||memory.lat > 90||memory.lng < -180||memory.lng > 180)){showToast("Please check your latitude and longitude.");return}
 try{await saveMemory(memory);closeModal();await render();if(map)await refreshMapData();showToast("Your memory has been tucked away ♡");if(currentMemoryId===id)openScrapbook(id)}
 catch(err){showToast("Could not save. Try using fewer or smaller photos.");console.error(err)}
});
$("backToTrips").addEventListener("click",()=>openView("trips"));
$("editCurrent").addEventListener("click",async()=>{const m=(await getMemories()).find(x=>x.id===currentMemoryId);if(m)openModal(m)});
$("deleteCurrent").addEventListener("click",async()=>{if(!currentMemoryId||!confirm("Delete this travel memory and its photographs?"))return;await deleteMemory(currentMemoryId);currentMemoryId=null;await render();openView("trips");showToast("Memory removed.")});
$("cartoApiKey").value=getCartoKey();
$("saveCartoKey").addEventListener("click",()=>{
 const key=$("cartoApiKey").value.trim();
 if(!key){localStorage.removeItem("dear-travels-carto-key");setMapKeyStatus("Key cleared. Add a CARTO key to load Voyager.");if(map&&tileLayer){map.removeLayer(tileLayer);tileLayer=null}return}
 localStorage.setItem("dear-travels-carto-key",key);
 if(map)applyCartoLayer();
 setMapKeyStatus("Key saved in this browser. Checking the Voyager tiles…");
 showToast("CARTO map key saved ♡");
});
$("refreshMap").addEventListener("click",async()=>{if(!map){ensureMap();return}map.invalidateSize(true);await refreshMapData();showToast("Your map has been refreshed ♡")});
(async()=>{try{await openDatabase();await seedSampleMemories();await render()}catch(e){console.error(e);showToast("Your browser could not open local journal storage.")}})();
