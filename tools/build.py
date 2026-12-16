s=open('src/liftlog.html').read()
shim=open('src/shim.js').read()
btn='<button class="btn" data-act="backup">Back up my data</button>'
assert s.count(btn)==1
j0='function jugCard(){'
assert s.count(j0)==1
s=s.replace(j0,'function acctCard(){return\'<section class="card"><h3>Account</h3><p class="note">Your training is saved to your account and follows you to any device.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="backup">Back up my data</button><button class="btn" data-act="restore">Restore from backup</button><button class="btn" data-act="signout">Sign out</button></div><input type="file" id="rfile" accept=".json,application/json" style="display:none"><div id="bkbox"></div></section>\'}\n'+j0)
assert s.count('h+=jugCard();')==1
s=s.replace('h+=jugCard();','h+=jugCard();h+=acctCard();')
a='else if(a==="backup"){'
assert s.count(a)==1
s=s.replace(a,'else if(a==="restore"){var rf=document.getElementById("rfile");if(rf)rf.click()}\n  else if(a==="signout"){window.llSignOut&&window.llSignOut()}\n  '+a)
cfg='''<script>
// Public project address and key (safe to be public; database rules protect each person's data).
window.LL_CONFIG={url:"https://zpagpymreenkaczxjild.supabase.co",key:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpwYWdweW1yZWVua2FjenhqaWxkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNTIwNTIsImV4cCI6MjExMjgyODA1Mn0.7LZbOZuzRms3WQUF8x8AxHQ4PB80pJWFHCb4ysK-Sxs"};
</script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script>
'''+shim+'''
</script>
'''
i=s.index('<script>')
s=s[:i]+cfg+s[i:]
s=s.replace('<title>Lift Log</title>','<title>Lift Log</title>\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="icon.svg">\n<meta name="theme-color" content="#1f5eff">\n<meta name="apple-mobile-web-app-capable" content="yes">',1)
open('public/index.html','w').write(s)
print(len(s))

s=open('public/index.html').read()
imp='''
document.addEventListener("change",function(e){var t=e.target;if(!t||t.id!=="rfile"||!t.files||!t.files[0])return;var f=t.files[0],rd=new FileReader();
  rd.onload=async function(){var bx=document.getElementById("bkbox");function say(m){alert(m)}
    try{var j=JSON.parse(rd.result);if(!j||typeof j!=="object"||(!j.programs&&!j.sessions&&!j.settings))throw 0;
      if(!dbOK){say("Sign in first.");return}
      if(!confirm("Restore this backup? It will be merged into your account (same ids are overwritten)."))return;
      var n=0,ops=[];
      if(j.settings){Object.keys(DEF).forEach(function(k){if(j.settings[k]!==undefined&&j.settings[k]!==null)S[k]=j.settings[k]});ops.push(profileRef.set(JSON.parse(JSON.stringify(S))));n++}
      Object.keys(j.programs||{}).forEach(function(id){PROGS[id]=j.programs[id];ops.push(progCol.doc(id).set(j.programs[id]));n++});
      Object.keys(j.sessions||{}).forEach(function(id){SESS[id]=j.sessions[id];ops.push(sessCol.doc(id).set(j.sessions[id]));n++});
      Object.keys(j.activities||{}).forEach(function(id){ACTS[id]=j.activities[id];ops.push(actCol.doc(id).set(j.activities[id]));n++});
      await Promise.all(ops);t.value="";if(!S.active||!PROGS[S.active]){var k0=Object.keys(PROGS)[0];if(k0)S.active=k0}render();say("Restored "+n+" items.")}
    catch(x){say("That file couldn't be restored. Use a backup made with Back up my data.")}};
  rd.readAsText(f)});
'''
i=s.rindex('</script>')
s=s[:i]+imp+s[i:]
open('public/index.html','w').write(s)
