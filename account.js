import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,onAuthStateChanged,signOut,updateProfile,reload} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
const $=id=>document.getElementById(id);
const notice=t=>{$('authNotice').textContent=t;};
try{
const res=await fetch('https://tsuki-gantt.takuro619.chatgpt.site/api/signup-config',{cache:'no-store',credentials:'omit'});
if(!res.ok)throw Error();
 const config=await res.json();
 const auth=initializeAuth(initializeApp(config),{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});auth.languageCode='ja';
 const verificationSettings={url:'https://project-schedule-board.github.io/PSB/?email=return',handleCodeInApp:false};
 const landing=new URL(location.href);
 const returnedFromEmail=landing.searchParams.get('email')==='return';
 if(returnedFromEmail){landing.searchParams.delete('email');history.replaceState(null,'',landing);}
 let mode='login',locked=false;
 function setMode(next){
  mode=next;const registering=next==='register';
  $('authTitle').textContent=registering?'新規登録':'ログイン';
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
  $('credentials').hidden=!!user;$('recover').hidden=!!user;$('flipCredentials').hidden=!!user;
  $('authSignout').hidden=!user;$('authLoading').hidden=true;
  if(user)$('authTitle').textContent=user.emailVerified?'ログイン':'メールアドレスを確認';
  $('newSignout').hidden=!user;$('verifyAgain').hidden=!user||user.emailVerified;
  $('openProfileName').hidden=!user?.emailVerified;
 }
 let authSeq=0;
 onAuthStateChanged(auth,async user=>{
  const seq=++authSeq;
  if(returnedFromEmail&&user&&!user.emailVerified){try{await reload(user);}catch{}if(seq!==authSeq)return;}
  buttonState(user);
  if(!user){window.ganttAuthBridge.clear();setMode('login');if(returnedFromEmail)notice('Project Schedule Board に戻りました。登録したメールアドレスとパスワードでログインしてください。');return;}
  if(!user.emailVerified){window.ganttAuthBridge.clear();notice('Project Schedule Board の確認メールを開き、確認後に「続行」を押してください。');return;}
  notice('予定を読み込んでいます…');
  const ready=await window.ganttAuthBridge.load(()=>user.getIdToken(),user.displayName);
  if(seq!==authSeq)return;
  if(ready){notice('');$('name').focus({preventScroll:true});}
  else notice('予定を読み込めませんでした。ページを再読み込みしてください。');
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
     await sendEmailVerification(user,verificationSettings);
     notice('Project Schedule Board の確認メールを送りました。メールのリンクで確認したあと、「続行」でアプリに戻れます。');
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
 $('verifyAgain').onclick=()=>run($('verifyAgain'),async()=>{if(auth.currentUser){await sendEmailVerification(auth.currentUser,verificationSettings);notice('確認メールを再送しました。確認後に「続行」でアプリに戻れます。');}});
 const profileDialog=$('profileNameDialog'),profileName=$('profileName'),profileNotice=$('profileNameNotice'),saveProfile=$('saveProfileName');
 $('openProfileName').onclick=()=>{
  const user=auth.currentUser;
  if(!user?.emailVerified)return;
  const menu=$('accountMenu');
  menu.open=false;menu.querySelector('summary').focus();
  profileName.value=user.displayName||'';profileNotice.textContent='';
  profileDialog.showModal();profileName.focus();profileName.select();
 };
 $('cancelProfileName').onclick=()=>profileDialog.close();
 profileName.oninput=()=>{profileNotice.textContent='';};
 $('profileNameForm').onsubmit=async e=>{
  e.preventDefault();
  const user=auth.currentUser,displayName=profileName.value.trim();
  if(saveProfile.disabled||!user?.emailVerified)return;
  if(!displayName){profileNotice.textContent='ユーザー名を入力してください。';profileName.focus();return;}
  saveProfile.disabled=true;profileNotice.textContent='';
  try{
   if(displayName!==user.displayName)await updateProfile(user,{displayName});
   if(auth.currentUser===user)window.ganttAuthBridge.name(displayName);
   profileDialog.close();
  }catch{profileNotice.textContent='ユーザー名を保存できませんでした。もう一度お試しください。';}
  finally{saveProfile.disabled=false;}
 };
 for(const id of ['newSignout','authSignout']){
  $(id).onclick=()=>run($(id),async()=>{await signOut(auth);window.ganttAuthBridge.clear();location.reload();});
 }
}catch{
 $('authLoading').textContent='ログイン画面を読み込めませんでした。ページを再読み込みしてください。';
}

