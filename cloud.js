// Gmail login aur cloud sync. Har account ka data: users/{uid}
let user=null, busy=false, again=false, ref=null;
const KEYS=['owner','pg','rate','rooms','tenants','meters','paid','dueDay','sent'];
const pack=()=>JSON.stringify(Object.fromEntries(KEYS.map(k=>[k,D[k]])));
const backup=json=>{try{localStorage.setItem('sharmapg_backup',json)}catch(e){}};
const choose=m=>new Promise(res=>ask(m,()=>res(true),()=>res(false),'Cloud wala','Phone wala'));
function adopt(c){D={...fresh,...JSON.parse(c.data),uid:user.uid,base:c.rev,dirty:false,setup:D.setup};store();render()}

async function sync(){
  if(!user)return;
  if(busy){again=true;return}
  busy=true;
  try{
    const snap=await ref.get({source:'server'}), c=snap.exists?snap.data():null;
    const same=D.uid===user.uid;
    if(!same){
      if(D.uid){backup(pack());if(!c)D={...fresh}}           // dusre account ka data upload nahi hoga
      if(c){
        if(!D.uid&&D.tenants.length){
          if(await choose('Is phone aur cloud dono mein data hai. Kaunsa rakhein?')){backup(pack());adopt(c)}
          else{D.base=c.rev;D.dirty=true}
        }else adopt(c);
      }else D.dirty=true;
      D.uid=user.uid;store();
    }else if(c&&c.rev!==D.base){
      if(!D.dirty)adopt(c);
      else if(await choose('Dusre phone se bhi badlav hua hai. Kaunsa data rakhein?')){backup(pack());adopt(c)}
      else D.base=c.rev;
    }else if(!c)D.dirty=true;

    if(D.dirty){
      const rev=Date.now()+'-'+Math.random().toString(36).slice(2), data=pack(), base=D.base;
      await firebase.firestore().runTransaction(async t=>{
        const s=await t.get(ref);
        if(s.exists&&s.data().rev!==base){again=true;throw new Error('badal gaya')}
        t.set(ref,{data,rev});
      });
      D.base=rev;D.dirty=pack()!==data;if(D.dirty)again=true;store();
    }
    afterLogin();
  }catch(e){
    console.warn(e);
    if(!again)say(e.code==='permission-denied'?'Cloud ne roka. Firestore Rules check karein.':'Cloud sync nahi hua. Internet on karke app dobara kholein.');
  }
  busy=false;
  if(again){again=false;setTimeout(sync,500)}
}
function afterLogin(){
  $('glogin').hidden=true;
  if(D.setup)return;
  if(D.owner&&D.pg){D.setup=true;store();$('setup').hidden=true;render()}
  else{$('so').value=D.owner||user.displayName||'';$('sp').value=D.pg;$('names').hidden=false}
}
const cloudOn=!!(window.FIREBASE_CONFIG&&FIREBASE_CONFIG.apiKey);
if(cloudOn){
  $('names').hidden=true;$('glogin').hidden=false;
  if(window.firebase){
    firebase.initializeApp(FIREBASE_CONFIG);
    firebase.auth().onAuthStateChanged(u=>{
      user=u;
      if(u){ref=firebase.firestore().collection('users').doc(u.uid);sync()}
      else{D.setup=false;store();$('names').hidden=true;$('glogin').hidden=false;$('setup').hidden=false}
    });
    addEventListener('online',sync);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
  }
}
function google(){
  if(!window.firebase)return say('Internet on karke app dobara kholein.');
  firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider())
    .catch(e=>say('Login nahi hua: '+e.code));
}
