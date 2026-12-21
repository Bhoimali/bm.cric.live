import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, updateDoc, onSnapshot, query, orderBy, limit, serverTimestamp, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = id => document.getElementById(id);
$("year").textContent = new Date().getFullYear();
$("menuBtn").onclick=()=>$("mainNav").classList.toggle("open");
document.querySelectorAll("#mainNav a").forEach(a=>a.onclick=()=>$("mainNav").classList.remove("open"));
$("refreshBtn").onclick=()=>location.reload();
$("closeModal").onclick=()=>$("matchModal").classList.add("hidden");
$("matchModal").onclick=e=>{if(e.target===$("matchModal"))$("matchModal").classList.add("hidden")};

let db,auth,currentUser=null,userRole=null,unsubscribeMatches=null;
const demoMode = firebaseConfig.apiKey==="YOUR_API_KEY";
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2600)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function scoreText(m){return `${m.runs||0}/${m.wickets||0}`}
function renderMatches(items){
 const host=$("matchList");
 if(!items.length){host.innerHTML='<div class="empty">अभी कोई मैच नहीं है। Admin लॉगिन करके मैच जोड़ें।</div>';return}
 host.innerHTML=items.map(m=>`<article class="match-card"><div class="match-top"><span>${esc(m.tournament||"Friendly Match")}</span><span class="status">${m.status==="live"?"● LIVE":esc(m.status||"UPCOMING").toUpperCase()}</span></div><div class="match-teams"><div><strong>${esc(m.teamA||"Team A")}</strong><small>${scoreText(m)} · ${Number(m.overs||0).toFixed(1)} ov</small></div><span class="versus">VS</span><div><strong>${esc(m.teamB||"Team B")}</strong><small>${m.secondRuns==null?"Yet to bat":`${m.secondRuns}/${m.secondWickets||0}`}</small></div></div><div class="match-bottom"><span>${esc(m.venue||"Venue not set")}</span><button data-match="${m.id}">Match Centre →</button></div></article>`).join("");
 host.querySelectorAll("[data-match]").forEach(b=>b.onclick=()=>openMatch(items.find(x=>x.id===b.dataset.match)));
 const live=items.find(x=>x.status==="live");if(live){$("heroScoreA").textContent=scoreText(live);$("heroOversA").textContent=`${Number(live.overs||0).toFixed(1)} OV`; $("heroScoreB").textContent=live.secondRuns==null?"Yet to bat":`${live.secondRuns}/${live.secondWickets||0}`}
}
function openMatch(m){
 if(!m)return;
 const video=m.youtubeUrl?`<div class="video-wrap"><iframe src="${youtubeEmbed(m.youtubeUrl)}" title="YouTube live" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>`:'<p class="muted">इस मैच के लिए YouTube Live लिंक उपलब्ध नहीं है।</p>';
 $("matchDetail").innerHTML=`<p class="eyebrow">${esc(m.tournament||"BM CRIC LIVE")}</p><h2>${esc(m.teamA||"Team A")} vs ${esc(m.teamB||"Team B")}</h2>${video}<div class="score-detail"><div class="muted">LIVE SCORE</div><strong>${scoreText(m)}</strong> <span>${Number(m.overs||0).toFixed(1)} Overs</span><p>${esc(m.commentary||"मैच अपडेट उपलब्ध नहीं है।")}</p></div><h3>Match Information</h3><p>${esc(m.venue||"Venue not set")} · ${esc(m.matchType||"Cricket")}</p><h3>Recent Events</h3><div>${(m.events||[]).slice(-12).reverse().map(e=>`<span class="score-chip">${esc(e.label)}</span>`).join(" ")||"अभी कोई बॉल अपडेट नहीं।"}</div>`;
 $("matchModal").classList.remove("hidden");
}
function youtubeEmbed(url){
 try{const u=new URL(url);let id=u.searchParams.get("v");if(u.hostname.includes("youtu.be"))id=u.pathname.slice(1);if(u.pathname.includes("/live/"))id=u.pathname.split("/live/")[1].split("/")[0];if(u.pathname.includes("/embed/"))id=u.pathname.split("/embed/")[1].split("/")[0];return `https://www.youtube.com/embed/${encodeURIComponent(id||"")}?autoplay=0&mute=0&rel=0`}catch{return ""}
}
function renderCollection(id,items,titleField,subField){
 $(id).innerHTML=items.length?items.map(x=>`<article class="tile"><h3>${esc(x[titleField]||"")}</h3><p>${esc(x[subField]||"")}</p></article>`).join(""):'<div class="empty">अभी जानकारी उपलब्ध नहीं है।</div>';
}
async function loadCollections(){
 if(demoMode)return;
 try{
  const [ts,teams,players]=await Promise.all([getDocs(collection(db,"tournaments")),getDocs(collection(db,"teams")),getDocs(query(collection(db,"players"),orderBy("runs","desc"),limit(6)))]);
  renderCollection("tournamentList",ts.docs.map(d=>d.data()),"name","format");
  renderCollection("teamList",teams.docs.map(d=>d.data()),"name","city");
  renderCollection("playerList",players.docs.map(d=>d.data()),"name","role");
 }catch(e){console.warn(e)}
}
function subscribeMatches(){
 if(unsubscribeMatches)unsubscribeMatches();
 unsubscribeMatches=onSnapshot(query(collection(db,"matches"),orderBy("createdAt","desc"),limit(30)),s=>renderMatches(s.docs.map(d=>({id:d.id,...d.data()}))),e=>{console.error(e);toast("मैच लोड नहीं हुए। Firebase rules जाँचें।")});
}
$("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();if(demoMode){$("loginMsg").textContent="पहले firebase-config.js में Firebase config भरें।";return}
 try{await signInWithEmailAndPassword(auth,$("email").value,$("password").value);$("loginMsg").textContent="Login सफल।"}

 
catch(err){
  console.error("LOGIN ERROR FULL:", err);

  $("loginMsg").textContent =
    "Login Error: " + (err.message || err.code || String(err));
}

 
});
function authError(c){return c==="auth/invalid-credential"?"Email या password गलत है।":"Login नहीं हुआ: "+c}
function renderControlPanel(){
 $("controlPanel").classList.remove("hidden");
 $("controlPanel").innerHTML=`<div class="section-head"><div><p class="eyebrow">SIGNED IN: ${esc(userRole.toUpperCase())}</p><h2>Match Control Room</h2></div><button class="btn ghost small" id="logoutBtn">Logout</button></div>
 <div class="admin-grid"><div class="admin-box"><h3>नया मैच बनाएं</h3><form id="createMatch"><input name="tournament" placeholder="Tournament name" required><div class="form-row"><input name="teamA" placeholder="Team A" required><input name="teamB" placeholder="Team B" required></div><div class="form-row"><input name="venue" placeholder="Venue"><select name="matchType"><option>Cricket</option><option>Kabaddi</option></select></div><input name="youtubeUrl" placeholder="YouTube Live URL (optional)"><button class="btn primary">Create Match</button></form></div>
 <div class="admin-box"><h3>मैच चुनें</h3><select id="controlMatch"><option value="">Select match</option></select><p class="muted">Scoring के लिए मैच चुनें।</p><div id="scoringArea"></div></div>
 <div class="admin-box"><h3>टूर्नामेंट जोड़ें</h3><form id="createTournament"><input name="name" placeholder="Tournament name" required><input name="format" placeholder="Format / season"><button class="btn primary">Add Tournament</button></form></div>
 <div class="admin-box"><h3>टीम जोड़ें</h3><form id="createTeam"><input name="name" placeholder="Team name" required><input name="city" placeholder="Village / city"><button class="btn primary">Add Team</button></form></div></div>`;
 $("logoutBtn").onclick=()=>signOut(auth);
 $("createMatch").onsubmit=createMatch;
 $("createTournament").onsubmit=e=>saveSimple(e,"tournaments");
 $("createTeam").onsubmit=e=>saveSimple(e,"teams");
 refreshControlMatches();
}
async function saveSimple(e,col){e.preventDefault();const data=Object.fromEntries(new FormData(e.target));try{await addDoc(collection(db,col),{...data,createdAt:serverTimestamp(),createdBy:currentUser.uid});e.target.reset();toast("जानकारी सेव हो गई।")}catch(err){toast("Save error: "+err.message)}}
async function createMatch(e){
 e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const type=d.matchType;try{await addDoc(collection(db,"matches"),{...d,status:"upcoming",runs:0,wickets:0,overs:0,balls:0,secondRuns:null,secondWickets:0,events:[],createdAt:serverTimestamp(),createdBy:currentUser.uid});e.target.reset();toast("मैच बन गया।")}catch(err){toast("Match create error: "+err.message)}
}
async function refreshControlMatches(){
 const snap=await getDocs(query(collection(db,"matches"),orderBy("createdAt","desc"),limit(50)));const sel=$("controlMatch");if(!sel)return;
 const docs=snap.docs.map(d=>({id:d.id,...d.data()}));sel.innerHTML='<option value="">Select match</option>'+docs.map(m=>`<option value="${m.id}">${esc(m.teamA)} vs ${esc(m.teamB)} (${esc(m.status)})</option>`).join("");
 sel.onchange=()=>renderScoring(docs.find(m=>m.id===sel.value));
}
function renderScoring(m){
 const host=$("scoringArea");if(!host)return;if(!m){host.innerHTML="";return}
 if(m.matchType==="Kabaddi"){host.innerHTML=`<p><b>${esc(m.teamA)}</b> ${m.runs||0} - ${m.secondRuns||0} <b>${esc(m.teamB)}</b></p><div class="score-buttons"><button data-k="raidA">A Raid +1</button><button data-k="raidB">B Raid +1</button><button data-k="tackleA">A Tackle +1</button><button data-k="tackleB">B Tackle +1</button></div><p class="muted">यह शुरुआती point entry है; official raid timer, player-out और revival rules आगे जोड़ने होंगे।</p>`;host.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>kabaddiPoint(m,b.dataset.k));return}
 host.innerHTML=`<p><b>${esc(m.teamA)}</b> <strong>${scoreText(m)}</strong> (${Number(m.overs||0).toFixed(1)} ov)</p><div class="score-buttons">${[0,1,2,3,4,6].map(n=>`<button data-run="${n}">${n} Run</button>`).join("")}<button class="danger" id="wicketBtn">Wicket</button><button id="wideBtn">Wide +1</button><button id="noBallBtn">No Ball +1</button></div><div class="form-row" style="margin-top:12px"><input id="commentaryInput" placeholder="Commentary"><button class="btn primary" id="saveCommentary">Save Commentary</button></div><div style="margin-top:12px"><button class="btn ghost small" id="startMatch">Set Live</button> <button class="btn ghost small" id="endMatch">End Match</button> <button class="btn ghost small" id="undoBtn">Undo last ball</button></div>`;
 host.querySelectorAll("[data-run]").forEach(b=>b.onclick=()=>cricketEvent(m,{runs:Number(b.dataset.run),label:b.dataset.run+" run"}));
 $("wicketBtn").onclick=()=>cricketEvent(m,{wicket:1,label:"Wicket"});
 $("wideBtn").onclick=()=>cricketEvent(m,{runs:1,extra:"wide",label:"Wide +1"});
 $("noBallBtn").onclick=()=>cricketEvent(m,{runs:1,extra:"no-ball",label:"No Ball +1"});
 $("saveCommentary").onclick=()=>updateDoc(doc(db,"matches",m.id),{commentary:$("commentaryInput").value});
 $("startMatch").onclick=()=>updateDoc(doc(db,"matches",m.id),{status:"live"});
 $("endMatch").onclick=()=>updateDoc(doc(db,"matches",m.id),{status:"completed"});
 $("undoBtn").onclick=()=>undoLast(m);
}
async function cricketEvent(m,event){
 try{const ref=doc(db,"matches",m.id);await runTransaction(db,async tx=>{const s=await tx.get(ref);if(!s.exists())throw Error("Match missing");const d=s.data();const old={runs:d.runs||0,wickets:d.wickets||0,overs:d.overs||0,balls:d.balls||0,events:d.events||[]};let runs=old.runs+(event.runs||0),wickets=old.wickets+(event.wicket||0),balls=old.balls+(event.extra?0:1),overs=old.overs;
 if(balls>=6){overs+=Math.floor(balls/6);balls=balls%6}const eventRecord={...event,at:Date.now(),before:old};tx.update(ref,{runs,wickets,overs:overs+balls/10,balls,events:[...old.events,{...event,at:Date.now()}].slice(-120),lastState:old,status:"live"})});}
 catch(e){toast("Scoring error: "+e.message)}
}
async function undoLast(m){try{const ref=doc(db,"matches",m.id);await runTransaction(db,async tx=>{const s=await tx.get(ref);const d=s.data();if(!d.lastState)throw Error("Undo उपलब्ध नहीं");tx.update(ref,{...d.lastState,lastState:null})});toast("Last update undo हुआ")}catch(e){toast(e.message)}}
async function kabaddiPoint(m,key){const side=key.endsWith("A")?"runs":"secondRuns";try{const ref=doc(db,"matches",m.id);await runTransaction(db,async tx=>{const s=await tx.get(ref);const d=s.data();tx.update(ref,{[side]:(d[side]||0)+1,status:"live",lastKabaddiEvent:key})})}catch(e){toast(e.message)}}
if(!demoMode){
 
 

onAuthStateChanged(auth, async user => {
  currentUser = user;

  if (!user) {
    userRole = null;
    $("controlPanel").classList.add("hidden");
    return;
  }

  try {
    console.log("LOGIN UID:", user.uid);

    const snap = await getDoc(doc(db, "users", user.uid));

    console.log("USER DOCUMENT EXISTS:", snap.exists());

    if (!snap.exists()) {
      $("loginMsg").textContent =
        "Error: Firestore users में Admin UID का Document नहीं मिला।";
      return;
    }

    userRole = snap.data().role;

    console.log("USER ROLE:", userRole);

    if (!["admin", "scorer"].includes(userRole)) {
      $("loginMsg").textContent =
        "Error: गलत Role मिला: " + userRole;
      return;
    }

    renderControlPanel();

    $("loginMsg").textContent = "Admin Panel सफलतापूर्वक खुल गया।";

  } catch (e) {
    console.error("ADMIN PANEL ERROR:", e);

    $("loginMsg").textContent =
      "Admin Panel Error: " + e.message;
  }
});

 
}else{
 $("matchList").innerHTML='<div class="empty">Demo preview: Firebase config जोड़ने पर आपके वास्तविक लाइव मैच यहाँ दिखाई देंगे।</div>';
 $("tournamentList").innerHTML='<div class="tile"><h3>BM Society Cup</h3><p>Example tournament card</p></div>';
 $("teamList").innerHTML='<div class="tile"><h3>Team A</h3><p>Example team</p></div><div class="tile"><h3>Team B</h3><p>Example team</p></div>';
 $("playerList").innerHTML='<div class="tile"><h3>Top Player</h3><p>Example profile</p></div>';
}
