import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,onAuthStateChanged,signOut,updateProfile} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
const $=id=>document.getElementById(id);
const notice=t=>{$('authNotice').textContent=t;};
const res=await fetch('https://tsuki-gantt.takuro619.chatgpt.site/api/signup-config',{cache:'no-store',credentials:'omit'});
if(res.ok){
 const config=await res.json();
 const auth=initializeAuth(initializeApp(config),{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});auth.languageCode='ja';
 let mode='login',locked=false;
 $('registration').hidden=false;
 function setMode(next){
  mode=next;const registering=next==='register';
  $('submitCredentials').textContent=registering?'登録して確認メールを送る':'ログイン';
  $('flipCredentials').textContent=registering?'ログインに戻る':'新規登録';
  $('loginPassword').autocomplete=registering?'new-password':'current-password';
  $('loginPassword').minLength=registering?12:1;
  $('loginPassword').value='';
  $('signupNameGroup').hidden=!registering;
  $('signupName').disabled=!registering;
  $('signupName').required=registering;
 }
 $('flipCredentials').onclick=()=>{setMode(mode==='login'?'register':'login');notice('');};
 function buttonState(user){
  $('credentials').hidden=!!user;$('recover').hidden=!!user;
  $('newSignout').hidden=!user;$('verifyAgain').hidden=!user||user.emailVerified;
  $('profileNameForm').hidden=!user?.emailVerified||!!user.displayName;
 }
 onAuthStateChanged(auth,async user=>{
  buttonState(user);
  if(!user)return;
  if(!user.emailVerified){notice('確認メールのリンクを開いたあと、一度ログアウトしてログインし直してください。');return;}
  notice('');await window.ganttAuthBridge.load(()=>user.getIdToken(),user.displayName);
 });
 async function run(button,op){
  if(locked)return;
  locked=true;button.disabled=true;
  try{await op();}
  catch{notice('操作を完了できませんでした。入力内容を確認して、少し時間をおいて再度お試しください。');}
  finally{locked=false;button.disabled=false;}
 }
 $('credentials').onsubmit=e=>{
  e.preventDefault();
  return run($('submitCredentials'),async()=>{
   const email=$('loginEmail').value.trim(),password=$('loginPassword').value;
   try{
    if(mode==='register'){
     const displayName=$('signupName').value.trim();
     if(!displayName){notice('ユーザー名を入力してください。');$('signupName').focus();return;}
     const {user}=await createUserWithEmailAndPassword(auth,email,password);
     await updateProfile(user,{displayName});
     await sendEmailVerification(user);
     notice('確認メールを送りました。メールのリンクを開いてからログインしてください。');
    }else{
     const {user}=await signInWithEmailAndPassword(auth,email,password);
     if(!user.emailVerified)notice('メールアドレスの確認が必要です。メールをご確認ください。');
    }
   }finally{$('loginPassword').value='';}
  });
 };
 $('recover').onclick=()=>{
  if(!$('loginEmail').reportValidity())return;
  return run($('recover'),async()=>{
   const email=$('loginEmail').value.trim();
   try{await sendPasswordResetEmail(auth,email);}catch(e){if(!['auth/user-not-found','auth/invalid-credential'].includes(e?.code))throw e;}
   notice('登録済みのアドレスなら、パスワード再設定メールが届きます。');
  });
 };
 $('verifyAgain').onclick=()=>run($('verifyAgain'),async()=>{if(auth.currentUser){await sendEmailVerification(auth.currentUser);notice('確認メールを再送しました。');}});
 $('profileNameForm').onsubmit=e=>{
  e.preventDefault();
  return run(e.currentTarget.querySelector('button'),async()=>{
   const user=auth.currentUser,displayName=$('profileName').value.trim();
   if(!user?.emailVerified||!displayName)return;
   await updateProfile(user,{displayName});
   window.ganttAuthBridge.name(displayName);
   $('profileNameForm').hidden=true;
  });
 };
 $('newSignout').onclick=()=>run($('newSignout'),async()=>{await signOut(auth);window.ganttAuthBridge.clear();location.reload();});
}

