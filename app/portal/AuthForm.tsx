"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { usePortalLanguage } from "./PortalLanguage";
import { portalBrowser } from "./supabaseBrowser";
export default function AuthForm({register=false}:{register?:boolean}){
 const {language,setLanguage}=usePortalLanguage();
 const t=(en:string,mr:string)=>language==="mr"?mr:en;
 const router=useRouter();
 const [name,setName]=useState("");const [mobile,setMobile]=useState("");const [email,setEmail]=useState("");const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [kind,setKind]=useState("personal");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [success,setSuccess]=useState(false);
 const [verification,setVerification]=useState(false);
 const [otp,setOtp]=useState("");
 const [deadline,setDeadline]=useState(0);
 const [remaining,setRemaining]=useState(0);
 const lock=useRef(false);
 useEffect(()=>{
   function tick(){setRemaining(Math.max(0,Math.ceil((deadline-Date.now())/1000)))}
   tick();const interval=setInterval(tick,1000);return ()=>clearInterval(interval);
 },[deadline]);
 function cooldown(){setDeadline(Date.now()+60000);setRemaining(60)}
 async function resend(){
   if(lock.current||Date.now()<deadline)return;
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){setMessage(t("Enter your registered email.","नोंदणीकृत ईमेल टाका."));return;}
   lock.current=true;setBusy(true);setMessage("");setSuccess(false);
   try{
     const {error}=await portalBrowser().auth.resend({type:"signup",email:email.trim()});
     if(error)throw error;
     cooldown();setOtp("");setSuccess(true);
     setMessage(t("If the account is awaiting verification, a new code has been requested. Check your inbox or spam.","खाते पडताळणी बाकी असल्यास नवीन कोड पाठवण्याची विनंती केली आहे. इनबॉक्स किंवा स्पॅम तपासा."));
   }catch{setMessage(t("Could not resend. Wait a minute and try again.","कोड पुन्हा पाठवता आला नाही. एक मिनिट थांबून प्रयत्न करा."));cooldown()}
   finally{lock.current=false;setBusy(false)}
 }
 async function verify(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(lock.current||!/^\d{6}$/.test(otp))return;
   lock.current=true;setBusy(true);setMessage("");setSuccess(false);
   try{
     const {data,error}=await portalBrowser().auth.verifyOtp({email:email.trim(),token:otp,type:"email"});
     if(error||!data.session)throw error??new Error("No session");
     router.replace("/portal/dashboard");router.refresh();
   }catch{setMessage(t("Invalid or expired code. Check the latest email or request a new code.","कोड चुकीचा किंवा कालबाह्य आहे. नवीन ईमेल तपासा किंवा पुन्हा कोड मागवा."))}
   finally{lock.current=false;setBusy(false)}
 }
 async function submit(e:FormEvent<HTMLFormElement>){
 e.preventDefault();if(lock.current)return;setMessage("");setSuccess(false);
 if(register&&(password!==confirm||!/^\d{10}$/.test(mobile)||name.trim().length<2)){setMessage(t("Check name, mobile and password confirmation.","नाव, मोबाइल व पासवर्ड पुन्हा तपासा."));return}
 lock.current=true;setBusy(true);
 try{
 const supabase=portalBrowser();
 if(register){
 const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim(),mobile,account_type:kind},emailRedirectTo:window.location.origin+"/portal/auth/confirm"}});
 if(error)throw error;
 if(!data.session){setPassword("");setConfirm("");setVerification(true);cooldown();setSuccess(true);setMessage(t("Check your email for the six-digit code. If you already have an account, sign in instead.","सहा अंकी कोडसाठी ईमेल तपासा. खाते आधीच असल्यास लॉगिन करा."));return}
 }else{
 const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error?.code==="email_not_confirmed"){setPassword("");setVerification(true);setMessage(t("Your email is not verified. Enter the code from your email or request a new one.","ईमेल पडताळलेला नाही. ईमेलमधील कोड टाका किंवा नवीन कोड मागवा."));return}if(error)throw error;
 }
 router.replace("/portal/dashboard");router.refresh();
 }catch(e){setMessage(t("Unable to complete request. Check your details or try again later.","विनंती पूर्ण झाली नाही. माहिती तपासा किंवा पुन्हा प्रयत्न करा."));console.error("Portal authentication failed",e instanceof Error?e.message:"Unknown error");}finally{lock.current=false;setBusy(false)}
 }
 return <div className="pa"><style>{css}</style><div className="pa-top"><Link href="/portal">← {t("Back to portal","पोर्टलवर परत")}</Link><div><button onClick={()=>setLanguage("en")} aria-pressed={language==="en"}>English</button><button onClick={()=>setLanguage("mr")} aria-pressed={language==="mr"}>मराठी</button></div></div><div className={register&&!verification?"pa-shell pa-register":"pa-shell"}>{register&&!verification&&<aside className="pa-intro"><span className="pa-intro-tag">SUNRISE DIGITAL SEVA</span><h2>{t("Your digital journey starts here.","तुमच्या डिजिटल प्रवासाची सुरुवात.")}</h2><p>{t("One account for everyday digital services.","दैनंदिन डिजिटल सेवांसाठी एकच खाते.")}</p><ul><li>✓ {t("Email verification","ईमेल पडताळणी")}</li><li>✓ {t("Personal & cyber café accounts","वैयक्तिक व नेट कॅफे खाते")}</li><li>✓ {t("English & Marathi support","इंग्रजी व मराठी सुविधा")}</li></ul><small>{t("Sunrise Computer, Sangadi","सनराईज कंप्यूटर, सानगडी")}</small></aside>}<section className={register&&!verification?"pa-wide":"pa-narrow"}><Image src="/portal-logo.png" width={48} height={48} alt="Sunrise Digital Seva" unoptimized/><h1>{verification?t("Verify your email","ईमेल पडताळणी"):register?t("Create your account","खाते तयार करा"):t("Welcome back","पुन्हा स्वागत आहे")}</h1><p>Sunrise Digital Seva</p>{verification?<form onSubmit={verify}>
 <label>{t("Registered email address","नोंदणीकृत ईमेल")}<input required type="email" autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);setOtp("");setMessage("")}} disabled={busy}/></label>
 <label>{t("6-digit verification code","६ अंकी पडताळणी कोड")}<input className="pa-otp" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/[^0-9]/g,"").slice(0,6))} autoFocus/></label>
 {message&&<div role="status" className={success?"ok":"err"}>{message}</div>}
 <button className="pa-submit" disabled={busy||otp.length!==6}>{busy?t("Please wait…","कृपया थांबा…"):t("Verify & Register","पडताळणी व नोंदणी")}</button>
 <button type="button" className="pa-resend" onClick={resend} disabled={busy||remaining>0}>{remaining>0?t("Resend in "+remaining+"s",remaining+" सेकंदांनंतर पुन्हा पाठवा"):t("Resend OTP","OTP पुन्हा पाठवा")}</button>
 <button type="button" className="pa-resend" disabled={busy} onClick={()=>{setVerification(false);setOtp("");setMessage("");setSuccess(false)}}>{t("Change email / back","ईमेल बदला / मागे जा")}</button>
 </form>:<form className={register?"pa-grid":""} onSubmit={submit}>
 {register&&<><label>{t("Full name","पूर्ण नाव")}<input required maxLength={100} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label><label>{t("Mobile number","मोबाइल नंबर")}<input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} autoComplete="tel-national" value={mobile} onChange={e=>setMobile(e.target.value)}/></label><label>{t("Account type","खाते प्रकार")}<select value={kind} onChange={e=>setKind(e.target.value)}><option value="personal">{t("Personal user","वैयक्तिक वापर")}</option><option value="cafe">{t("Cyber café / business","नेट कॅफे / व्यवसाय")}</option></select></label></>}
 <label>{t("Email address","ईमेल")}<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>{t("Password","पासवर्ड")}<input required type="password" autoComplete={register?"new-password":"current-password"} minLength={register?8:1} value={password} onChange={e=>setPassword(e.target.value)}/></label>
 {register&&<label>{t("Confirm password","पासवर्ड पुन्हा टाका")}<input required type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>}
 {message&&<div role="status" className={success?"ok":"err"}>{message}</div>}<button className="pa-submit" disabled={busy}>{busy?t("Please wait…","कृपया थांबा…"):register?t("Send email OTP","ईमेल OTP पाठवा"):t("Secure login","सुरक्षित लॉगिन")}</button></form>}
 {!verification&&<button type="button" className="pa-existing" disabled={busy} onClick={()=>{setVerification(true);setPassword("");setConfirm("");setMessage("");setSuccess(false)}}>{t("Already received an OTP? Verify here","OTP आधीच मिळाला आहे? येथे टाका")}</button>}
 <p><Link href={register?"/portal/login":"/portal/register"}>{register?t("Already registered? Login","आधी नोंदणी केली आहे? लॉगिन"):t("New user? Register","नवीन ग्राहक? नोंदणी करा")}</Link></p></section></div></div>
}
const css=`.pa{background:#f1f6f8;min-height:100dvh;padding:12px;font-family:system-ui;color:#142c43}.pa *{box-sizing:border-box}.pa-top{display:flex;justify-content:space-between;align-items:center;max-width:1100px;margin:0 auto 8px}.pa-top a,.pa section a{color:#176d77}.pa-top button{border:1px solid #d8e2e8;background:white;padding:7px 12px;border-radius:7px}.pa-top button[aria-pressed=true]{background:#163d5a;color:white}.pa section{background:white;max-width:430px;margin:auto;padding:18px;border:1px solid #dce6ec;border-radius:18px;text-align:center}.pa section img{margin:auto}.pa h1{font-size:25px;margin:5px 0}.pa p{font-size:14px;color:#637589}.pa form{display:grid;gap:10px;text-align:left;margin:12px 0}.pa label{display:grid;gap:4px;font-size:13px;font-weight:600}.pa input,.pa select{width:100%;border:1px solid #cbd9e2;border-radius:8px;padding:9px;font:inherit;background:white}.pa-submit{background:#f7b740;color:#142c43;font-weight:700;border:0;border-radius:9px;padding:12px;cursor:pointer}.pa-submit:disabled{opacity:.65}.pa .pa-otp{text-align:center;font-size:25px;letter-spacing:8px;font-weight:700}.pa-resend{background:white;border:1px solid #cbd9e2;color:#176d77;padding:9px;border-radius:8px;cursor:pointer}.pa-resend:disabled{opacity:.55;cursor:default}.pa .err,.pa .ok{padding:10px;border-radius:8px;font-size:13px;background:#fff0ed;color:#8b2424}.pa .ok{background:#e9f8ef;color:#18683e} .pa section.pa-wide{max-width:690px}.pa .pa-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px}.pa-grid .pa-submit,.pa-grid .ok,.pa-grid .err{grid-column:1/-1}.pa-existing{background:none;border:0;color:#176d77;text-decoration:underline;padding:5px;font-size:13px;cursor:pointer}.pa h1{margin:3px 0;font-size:23px}.pa p{margin:4px 0}.pa input,.pa select{min-height:37px;padding:7px 9px}.pa-top button{padding:5px 9px}.pa .pa-submit{padding:9px}.pa form{gap:8px}.pa section img{display:block}.pa .pa-grid label{min-width:0}.pa .pa-narrow{max-width:420px}@media(max-width:540px){.pa .pa-grid{grid-template-columns:1fr}.pa section{padding:14px}.pa-top{flex-wrap:wrap;gap:6px}.pa{padding:8px}}@media(min-width:541px) and (max-height:650px){.pa section{padding:12px}.pa section img{width:36px;height:36px}.pa h1{font-size:20px}.pa form{margin:8px 0;gap:6px}.pa-top{margin-bottom:5px}} .pa{background:radial-gradient(ellipse at 12% 15%,#e1f2f1,transparent 55%),#f1f6f8}.pa-shell{max-width:430px;margin:12px auto}.pa-register{display:grid;grid-template-columns:minmax(0,0.8fr) minmax(0,1.4fr);max-width:960px;border:1px solid #dce6ec;border-radius:20px;overflow:hidden;background:white;box-shadow:0 12px 34px #173f5412}.pa-register .pa-wide{width:100%;max-width:none;border:0;border-radius:0;margin:0;padding:22px 24px}.pa-intro{display:flex;flex-direction:column;justify-content:center;background:linear-gradient(140deg,#142c43,#176c75);color:white;padding:24px;gap:12px;min-width:0}.pa-intro-tag{color:#ffbe54;font-size:11px;font-weight:800;letter-spacing:.08em}.pa-intro h2{font-size:clamp(23px,3vw,34px);line-height:1.2;margin:0}.pa-intro p,.pa-intro small{color:#c8e1e7}.pa-intro ul{list-style:none;padding:0;margin:8px 0;display:grid;gap:10px;font-size:13px}.pa input:focus,.pa select:focus{outline:2px solid #56a9ad;outline-offset:1px}.pa .pa-submit{background:linear-gradient(100deg,#ffbf48,#ffd17a)}@media(max-width:750px){.pa-register{display:block;max-width:600px}.pa-intro{display:none}.pa-register .pa-wide{padding:16px}}@media(min-width:751px) and (max-height:650px){.pa-shell{margin:4px auto}.pa-register .pa-wide{padding:12px 18px}.pa-intro{padding:18px}}`;
