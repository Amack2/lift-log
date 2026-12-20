(function(){
var CFG=window.LL_CONFIG||{},recov=false,sb=null,UID=null,uidRes,uidP=new Promise(function(r){uidRes=r}),cache={},loaded=false,L=[],lastW={};
function clone(x){return JSON.parse(JSON.stringify(x))}
function segs(p){return p.split("/").length}
function parent(p){return p.slice(0,p.lastIndexOf("/"))}
function colDocs(cp){var n=segs(cp)+1,out=[];Object.keys(cache).forEach(function(k){if(k.indexOf(cp+"/")===0&&segs(k)===n)out.push({id:k.slice(k.lastIndexOf("/")+1),data:function(){return clone(cache[k])}})});return out}
function snapDoc(p){var has=cache.hasOwnProperty(p);return{exists:has,id:p.slice(p.lastIndexOf("/")+1),data:function(){return has?clone(cache[p]):undefined}}}
function fire(l){try{l.cb(l.kind==="doc"?snapDoc(l.path):{docs:colDocs(l.path)})}catch(e){}}
function notify(p){L.forEach(function(l){if(!loaded)return;if(l.kind==="doc"?l.path===p:parent(p)===l.path)fire(l)})}
function uuid(){return(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)).replace(/-/g,"").slice(0,20)}
function fail(e){var x=new Error(e&&e.message||"error");x.code=e&&e.code||"error";return x}
async function dbSet(p,body){cache[p]=clone(body);lastW[p]=Date.now();notify(p);
  var r=await sb.from("docs").upsert({user_id:UID,path:p,data:body,updated_at:new Date().toISOString()},{onConflict:"user_id,path"});if(r.error)throw fail(r.error)}
async function dbDel(p){delete cache[p];lastW[p]=Date.now();notify(p);var r=await sb.from("docs").delete().eq("user_id",UID).eq("path",p);if(r.error)throw fail(r.error)}
function docRef(p){return{id:p.slice(p.lastIndexOf("/")+1),path:p,collection:function(n){return colRef(p+"/"+n)},set:function(b){return dbSet(p,b)},delete:function(){return dbDel(p)},
  get:function(){return Promise.resolve(snapDoc(p))},onSnapshot:function(cb,er){var l={kind:"doc",path:p,cb:cb};L.push(l);if(loaded)setTimeout(function(){fire(l)},0);return function(){L=L.filter(function(x){return x!==l})}}}}
function colRef(p){return{path:p,doc:function(id){return docRef(p+"/"+id)},add:async function(b){var id=uuid();await dbSet(p+"/"+id,b);return docRef(p+"/"+id)},
  onSnapshot:function(cb,er){var l={kind:"col",path:p,cb:cb};L.push(l);if(loaded)setTimeout(function(){fire(l)},0);return function(){L=L.filter(function(x){return x!==l})}}}}
var DB={doc:docRef,collection:colRef};
async function loadAll(){var from=0,step=1000;for(;;){var r=await sb.from("docs").select("path,data").eq("user_id",UID).range(from,from+step-1);if(r.error)throw fail(r.error);
  r.data.forEach(function(x){cache[x.path]=x.data});if(r.data.length<step)break;from+=step}
  loaded=true;L.forEach(fire)}
function live(){sb.channel("docs-"+UID).on("postgres_changes",{event:"*",schema:"public",table:"docs",filter:"user_id=eq."+UID},function(pl){
  var p=(pl.new&&pl.new.path)||(pl.old&&pl.old.path);if(!p||Date.now()-(lastW[p]||0)<6000)return;
  if(pl.eventType==="DELETE")delete cache[p];else cache[p]=pl.new.data;notify(p)}).subscribe()}
var DL={save:async function(o){var d=o.data;if(typeof d!=="string"&&!(d instanceof Blob))d=JSON.stringify(d);var b=d instanceof Blob?d:new Blob([d],{type:/\.csv$/.test(o.filename)?"text/csv":"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500)}};
window.claude={use:async function(n){return n==="user"?{id:function(){return uidP}}:n==="db"?DB:n==="downloads"?DL:null}};
// ---- sign-in screen ----
var box=document.createElement("div");box.id="ll-auth";
box.innerHTML='<div class="ll-card"><h1>Lift Log</h1><p class="ll-sub">Sign in to keep your training on every device.</p><div id="ll-body"></div></div>';
var css=document.createElement("style");css.textContent="#ll-auth{position:fixed;inset:0;z-index:9999;background:var(--bg,#f6f5f2);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif;color:var(--ink,#1d1d1b)}#ll-auth .ll-card{width:100%;max-width:380px;background:var(--card,#fff);border:1px solid var(--line,#dedcd5);border-radius:14px;padding:24px}#ll-auth h1{margin:0 0 4px;font-size:24px}.ll-sub{color:var(--mute,#6b6a64);margin:0 0 16px}#ll-auth label{display:block;margin:10px 0 4px;font-size:13px;color:var(--mute,#6b6a64)}#ll-auth input{width:100%;padding:11px;font-size:16px;border:1px solid var(--line,#dedcd5);border-radius:8px;background:transparent;color:inherit}#ll-auth button{width:100%;margin-top:14px;padding:12px;font-size:16px;border-radius:8px;border:0;background:var(--acc,#1f5eff);color:var(--accink,#fff);cursor:pointer}#ll-auth button.ll-link{background:none;color:var(--acc,#1f5eff);margin-top:8px;padding:6px;font-size:14px}#ll-auth button.ll-g{background:transparent;color:inherit;border:1px solid var(--line,#dedcd5);margin-top:0}.ll-or{text-align:center;color:var(--mute,#6b6a64);font-size:13px;margin:12px 0 0}#ll-msg{min-height:20px;margin-top:10px;font-size:14px}#ll-msg.err{color:var(--bad,#b3261e)}";
document.head.appendChild(css);
function ui(mode,msg,isErr){var b=document.getElementById("ll-body");
  if(!sb){b.innerHTML='<p>This copy isn\'t connected to a database yet. Add your Supabase address and key at the top of index.html (see SETUP.md).</p>';return}
  var pw=mode!=="forgot",h=(mode==="in"||mode==="up")?'<button id="ll-g" class="ll-g">Continue with Google</button><div class="ll-or">or use email</div>':'';h+='<label>Email</label><input id="ll-e" type="email" autocomplete="email">';
  if(mode==="newpw")h='';
  if(pw)h+='<label>'+(mode==="newpw"?"New password":"Password")+'</label><input id="ll-p" type="password" autocomplete="'+(mode==="up"?"new-password":"current-password")+'">';
  h+='<button id="ll-go">'+({in:"Sign in",up:"Create account",forgot:"Send reset email",newpw:"Save new password"})[mode]+'</button><div id="ll-msg" class="'+(isErr?"err":"")+'">'+(msg||"")+'</div>';
  if(mode==="in")h+='<button class="ll-link" id="ll-s1">New here? Create an account</button><button class="ll-link" id="ll-s2">Forgot password</button>';
  else if(mode!=="newpw")h+='<button class="ll-link" id="ll-s0">Back to sign in</button>';
  b.innerHTML=h;var $=function(i){return document.getElementById(i)};
  if($("ll-g"))$("ll-g").onclick=async function(){var r=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});if(r&&r.error)ui(mode,r.error.message,1)};
  if($("ll-s0"))$("ll-s0").onclick=function(){ui("in")};if($("ll-s1"))$("ll-s1").onclick=function(){ui("up")};if($("ll-s2"))$("ll-s2").onclick=function(){ui("forgot")};
  $("ll-go").onclick=async function(){var e=$("ll-e")&&$("ll-e").value.trim(),p=$("ll-p")&&$("ll-p").value,r;
    try{if(mode==="in")r=await sb.auth.signInWithPassword({email:e,password:p});
      else if(mode==="up"){if(!p||p.length<8){ui(mode,"Use at least 8 characters.",1);return}r=await sb.auth.signUp({email:e,password:p});if(!r.error&&!r.data.session){ui("in","Check your email to confirm your account, then sign in.");return}}
      else if(mode==="forgot"){r=await sb.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});if(!r.error){ui("in","Reset link sent. Check your email.");return}}
      else if(mode==="newpw"){r=await sb.auth.updateUser({password:p});if(!r.error){recov=false;location.hash="";var ss=(await sb.auth.getSession()).data.session;if(ss)start(ss);else ui("in","Password updated.");return}}
      if(r&&r.error)ui(mode,r.error.message,1)}catch(x){ui(mode,"Could not reach the server.",1)}}}
async function start(s){if(UID||!s)return;UID=s.user.id;box.style.display="none";try{await loadAll();live();uidRes(UID)}catch(e){box.style.display="";ui("in","Could not load your data: "+(e.message||"error"),1)}}
window.llCoach={
  links:async function(){var r1=await sb.from("coach_links").select("lifter_id,lifter_email").eq("coach_id",UID),r2=await sb.from("coach_links").select("coach_id,coach_email").eq("lifter_id",UID);
    if(r1.error||r2.error)throw fail(r1.error||r2.error);
    return{me:UID,lifters:r1.data.map(function(x){return{id:x.lifter_id,email:x.lifter_email||"Lifter"}}),coaches:r2.data.map(function(x){return{id:x.coach_id,email:x.coach_email||"Coach"}})}},
  createInvite:async function(){var r=await sb.rpc("create_invite");if(r.error)throw fail(r.error);return r.data},
  accept:async function(c){if(!c)throw new Error("Enter the code first.");var r=await sb.rpc("accept_invite",{p_code:c});if(r.error)throw fail(r.error)},
  unlink:async function(c,l){var r=await sb.from("coach_links").delete().eq("coach_id",c).eq("lifter_id",l);if(r.error)throw fail(r.error)},
  loadLifter:async function(id){var out={profile:null,programs:{},sessions:{}},from=0,step=1000,pre="data/users/"+id+"/profile";
    for(;;){var r=await sb.from("docs").select("path,data").eq("user_id",id).range(from,from+step-1);if(r.error)throw fail(r.error);
      r.data.forEach(function(x){if(x.path===pre)out.profile=x.data;else if(x.path.indexOf(pre+"/programs/")===0)out.programs[x.path.slice((pre+"/programs/").length)]=x.data;else if(x.path.indexOf(pre+"/sessions/")===0)out.sessions[x.path.slice((pre+"/sessions/").length)]=x.data});
      if(r.data.length<step)break;from+=step}return out},
  saveProgram:async function(id,pid,body){pid=pid||uuid();var p="data/users/"+id+"/profile/programs/"+pid;var r=await sb.from("docs").upsert({user_id:id,path:p,data:body,updated_at:new Date().toISOString()},{onConflict:"user_id,path"});if(r.error)throw fail(r.error);return pid}
};
window.llSignOut=async function(){try{await sb.auth.signOut()}catch(e){}location.reload()};
document.addEventListener("DOMContentLoaded",async function(){document.body.appendChild(box);
  try{if(CFG.url&&CFG.key&&window.supabase)sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})}catch(e){}
  if(!sb){ui("in");return}
  sb.auth.onAuthStateChange(function(ev,s){if(ev==="PASSWORD_RECOVERY"){recov=true;ui("newpw")}else if(s&&!recov)start(s)});
  var r=await sb.auth.getSession();if(r.data&&r.data.session&&!recov)start(r.data.session);else if(!recov)ui("in")});
})();
