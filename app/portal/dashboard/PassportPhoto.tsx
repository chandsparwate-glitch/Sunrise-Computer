"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {portalBrowser} from "../supabaseBrowser";
const s={"active": "ppm-active", "choices": "ppm-choices", "consent": "ppm-consent", "fields": "ppm-fields", "panel": "ppm-panel", "paper": "ppm-paper", "preview": "ppm-preview", "price": "ppm-price", "root": "ppm-root", "single": "ppm-single", "sliders": "ppm-sliders", "summary": "ppm-summary", "swatches": "ppm-swatches", "table": "ppm-table", "upload": "ppm-upload", "wallet": "ppm-wallet", "workspace": "ppm-workspace"};
const PHOTO_STYLE='.ppm-root{display:grid;gap:14px;color:#17364b}.ppm-summary{display:flex;align-items:center;gap:12px;padding:14px 18px;background:#fff;border:1px solid #d8e3ed;border-radius:12px}.ppm-summary>div:first-child{flex:1}.ppm-summary h2,.ppm-panel h3{margin:0 0 5px;font-size:20px;color:#163c51}.ppm-summary p,.ppm-panel p{margin:0;font-size:14px;color:#536c7b}.ppm-price,.ppm-wallet{border-radius:8px;padding:10px 16px;font-weight:700;background:#e6f3eb;color:#226443}.ppm-wallet{background:#173f65;color:white;min-width:150px;font-size:13px}.ppm-wallet strong{display:block;font-size:22px}.ppm-workspace{display:grid;grid-template-columns:minmax(270px, .85fr) minmax(0,1.15fr);gap:14px;align-items:start}.ppm-panel{display:grid;gap:12px;background:white;padding:16px;border:1px solid #d8e3ed;border-radius:12px;min-width:0}.ppm-panel label{display:grid;gap:6px;font-size:14px;font-weight:600}.ppm-panel select,.ppm-panel input[type=file]{border:1px solid #c8d7df;border-radius:7px;padding:8px;min-width:0;width:100%;background:white;color:#17364b;font:inherit}.ppm-upload{background:#f3f8fa;border:1px dashed #98b9ca;padding:12px;border-radius:9px}.ppm-fields,.ppm-sliders{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ppm-choices,.ppm-swatches{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ppm-root button{border:1px solid #c6d5df;background:#fff;color:#17364b;padding:9px 13px;border-radius:7px;font-size:14px;font-weight:600;cursor:pointer}.ppm-root button.ppm-active{background:#17636b;color:white;border-color:#17636b}.ppm-root button:disabled{opacity:.5;cursor:not-allowed}.ppm-swatches button{display:flex;align-items:center;gap:6px}.ppm-swatches i{width:14px;height:14px;border:1px solid #a8b9c0;border-radius:3px}.ppm-sliders label span{display:flex;justify-content:space-between}.ppm-root input[type=range]{width:100%;accent-color:#17636b}.ppm-preview{display:flex;align-items:start;justify-content:center;gap:18px;padding:12px;background:#eaf0f5;border-radius:9px;min-height:270px}.ppm-single{width:31%;max-width:185px;display:grid;place-items:center;background:white;box-shadow:0 2px 9px #203b4322;overflow:hidden}.ppm-single img{width:100%;height:100%;object-fit:contain}.ppm-single span{font-size:12px;color:#80929e}.ppm-paper{width:57%;position:relative;background:#fff;box-shadow:0 3px 10px #203b4333}.ppm-paper img{position:absolute;display:block}.ppm-panel .ppm-consent{display:flex;align-items:center;gap:8px;font-size:13px}.ppm-consent input{width:16px;height:16px;accent-color:#17636b}.ppm-table{overflow-x:auto}.ppm-table table{width:100%;border-collapse:collapse;text-align:left;font-size:14px}.ppm-table th,.ppm-table td{padding:8px;border-bottom:1px solid #dae5ed}.ppm-table th{background:#e8f2f5}.ppm-table img{height:42px;width:34px;object-fit:cover;display:block}.ppm-table button{white-space:nowrap}@media(max-width:850px){.ppm-workspace{grid-template-columns:1fr}.ppm-summary{flex-wrap:wrap}.ppm-summary>div:first-child{flex-basis:100%}}';
type Saved={id:string;created_at:string;photo:string;size:string;paper:string;copies:number;cutBorder:boolean};
const sizes:Record<string,[number,number]>={"35x45":[35,45],"51x51":[51,51],"35x35":[35,35]};
const papers:Record<string,[number,number]>={"4x6":[101.6,152.4],"5x7":[127,177.8],A4:[210,297],"A4 Landscape":[297,210]};
const CUT_BORDER_MM=0.18;
const CUT_BORDER_COLOR="#bfc5ca";
function layout(size:string,paper:string,copies:number,cutBorder=false){
 const [w,h]=sizes[size], [pw,ph]=papers[paper], gap=2;
 const edge=cutBorder?CUT_BORDER_MM:0;
 const maxCols=Math.floor((pw-10-2*edge+gap)/(w+gap)),maxRows=Math.floor((ph-10-2*edge+gap)/(h+gap));
 // Start at the printable top-left edge and pack each row before starting another.
 const cols=Math.max(1,Math.min(copies,maxCols));
 const maxCopies=Math.max(0,maxCols)*Math.max(0,maxRows);
 const rows=Math.ceil(copies/cols),fit=Number.isInteger(copies)&&copies>=1&&copies<=maxCopies;
 return {w,h,pw,ph,gap,cols,rows,fit,maxCopies,left:5+edge,top:5+edge};
}
// Load the browser bundle directly, avoiding Next.js CommonJS interop issues.
type SegmentEngine={
 setOptions(options:{modelSelection:number;selfieMode:boolean}):void;
 onResults(callback:(r:{segmentationMask:CanvasImageSource})=>void):void;
 send(input:{image:HTMLCanvasElement}):Promise<void>;
 close():Promise<void>;
};
type SegmentCtor=new(options:{locateFile:(file:string)=>string})=>SegmentEngine;
let segmentLoader:Promise<SegmentCtor>|null=null;
function getSegmentConstructor():Promise<SegmentCtor>{
 const host=window as Window & {SelfieSegmentation?:SegmentCtor};
 if(typeof host.SelfieSegmentation==="function")return Promise.resolve(host.SelfieSegmentation);
 if(segmentLoader)return segmentLoader;
 const loading=new Promise<SegmentCtor>((resolve,reject)=>{
  const script=document.createElement("script");
  const fail=(message:string)=>{clearTimeout(timer);script.onload=null;script.onerror=null;script.remove();reject(new Error(message));};
  const timer=setTimeout(()=>fail("Background model could not load. Check the local photo-segmentation files."),12000);
  script.async=true;
  script.src="/photo-segmentation/selfie_segmentation.js";
  script.onload=()=>{clearTimeout(timer);const ctor=host.SelfieSegmentation;if(typeof ctor==="function")resolve(ctor);else fail("Background model unavailable. Reinstall the local photo model.");};
  script.onerror=()=>fail("Background model file missing. Reinstall the local photo model.");
  document.head.appendChild(script);
 });
 segmentLoader=loading.catch(error=>{segmentLoader=null;throw error});
 return segmentLoader;
}
// MediaPipe runs entirely in the browser using locally hosted model assets.
async function makeCutout(image:HTMLImageElement):Promise<HTMLCanvasElement>{
 const SelfieSegmentation=await getSegmentConstructor();
 const engine=new SelfieSegmentation({locateFile:(file:string)=>"/photo-segmentation/"+file});
 const input=document.createElement("canvas"),scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
 input.width=Math.max(1,Math.round(image.naturalWidth*scale));input.height=Math.max(1,Math.round(image.naturalHeight*scale));
 input.getContext("2d")!.drawImage(image,0,0,input.width,input.height);
 const result=document.createElement("canvas");result.width=input.width;result.height=input.height;
 let received=false;
 try{
 engine.setOptions({modelSelection:0,selfieMode:false});
 engine.onResults(r=>{
  const c=result.getContext("2d",{willReadFrequently:true})!;c.clearRect(0,0,result.width,result.height);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
  c.drawImage(r.segmentationMask,0,0,result.width,result.height);
  // Keep a soft matte for hair and shoulder edges, suppress faint background leakage.
  const mask=c.getImageData(0,0,result.width,result.height),m=mask.data;
  let minAlpha=255,maxAlpha=0,minGray=255,maxGray=0;
  for(let k=0;k<m.length;k+=4){minAlpha=Math.min(minAlpha,m[k+3]);maxAlpha=Math.max(maxAlpha,m[k+3]);minGray=Math.min(minGray,m[k]);maxGray=Math.max(maxGray,m[k]);}
  const grayscale=minAlpha===255&&maxAlpha===255&&maxGray-minGray>20;
  let visible=0;
  for(let k=0;k<m.length;k+=4){
   const a=grayscale?m[k]:m[k+3];
   const refined=Math.round(Math.max(0,Math.min(1,(a-10)/235))*255);
   m[k]=255;m[k+1]=255;m[k+2]=255;m[k+3]=refined;
   if(refined>=128)visible++;
  }
  if(visible<result.width*result.height*.015)return;
  c.putImageData(mask,0,0);
  c.globalCompositeOperation="source-in";c.drawImage(input,0,0,result.width,result.height);c.globalCompositeOperation="source-over";received=true;
 });
 await engine.send({image:input});
 if(!received)throw new Error("Person detection did not produce a mask.");
 return result;
 }finally{await engine.close()}
}
function drawPhoto(image:HTMLImageElement,canvas:HTMLCanvasElement,size:string,zoom:number,x:number,y:number,angle:number,light:number,contrast:number,sharp:number,bg:string,cutout:HTMLCanvasElement|null,enhance:boolean){
 const [w,h]=sizes[size];canvas.width=Math.round(w/25.4*300);canvas.height=Math.round(h/25.4*300);
 const c=canvas.getContext("2d",{willReadFrequently:true})!;const customBg=bg!=="original"&&cutout!==null;if(!customBg){c.fillStyle="#fff";c.fillRect(0,0,canvas.width,canvas.height);}
 const rad=angle*Math.PI/180,iw=image.naturalWidth,ih=image.naturalHeight;
 const scale=Math.max((Math.abs(Math.cos(rad))*canvas.width+Math.abs(Math.sin(rad))*canvas.height)/iw,(Math.abs(Math.sin(rad))*canvas.width+Math.abs(Math.cos(rad))*canvas.height)/ih)*zoom/100;
 c.save();c.translate(canvas.width/2+x*canvas.width/100,canvas.height/2+y*canvas.height/100);c.rotate(rad);c.filter="brightness("+light+"%) contrast("+contrast+"%)";c.imageSmoothingQuality="high";c.drawImage(bg!=="original"&&cutout?cutout:image,-iw*scale/2,-ih*scale/2,iw*scale,ih*scale);c.restore();
 const W=canvas.width,H=canvas.height, d=c.getImageData(0,0,W,H),a=d.data;
 // Mild shadow adjustment, no AI face reconstruction.
 if(enhance){for(let k=0;k<a.length;k+=4){if(!a[k+3])continue;const lum=.299*a[k]+.587*a[k+1]+.114*a[k+2];const delta=lum>8&&lum<225?4*Math.sin(Math.PI*lum/255):0;for(let v=0;v<3;v++)a[k+v]+=delta;}}
 if(sharp){const original=new Uint8ClampedArray(a),f=sharp/100;for(let yy=1;yy<H-1;yy++)for(let xx=1;xx<W-1;xx++){const k=(yy*W+xx)*4;if(customBg&&Math.min(original[k+3],original[k-1],original[k+7],original[k-W*4+3],original[k+W*4+3])<240)continue;for(let z=0;z<3;z++)a[k+z]=original[k+z]*(1+4*f)-f*(original[k-4+z]+original[k+4+z]+original[k-W*4+z]+original[k+W*4+z])}}
 c.putImageData(d,0,0);
 if(customBg){c.globalCompositeOperation="destination-over";c.fillStyle=bg;c.fillRect(0,0,canvas.width,canvas.height);c.globalCompositeOperation="source-over"}
}
export default function PassportPhoto(){
 const [client]=useState(()=>portalBrowser());const [image,setImage]=useState<HTMLImageElement|null>(null);
 const [size,setSize]=useState("35x45"),[paper,setPaper]=useState("A4"),[copies,setCopies]=useState(6),[zoom,setZoom]=useState(100),[x,setX]=useState(0),[y,setY]=useState(0),[angle,setAngle]=useState(0),[light,setLight]=useState(100),[contrast,setContrast]=useState(100),[sharp,setSharp]=useState(0),[bg,setBg]=useState("original");
 const [customCopies,setCustomCopies]=useState(false);
 const [customColor,setCustomColor]=useState("#87ceeb");const requestedBg=useRef("original");
 const [cutout,setCutout]=useState<HTMLCanvasElement|null>(null);
 const [enhance,setEnhance]=useState(true),[segmenting,setSegmenting]=useState(false);const segmentLock=useRef(false),imageVersion=useRef(0);
 const [photo,setPhoto]=useState(""),[saved,setSaved]=useState<Saved|null>(null),[wallet,setWallet]=useState<number|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[consent,setConsent]=useState(false);
 const pending=useRef<string|null>(null),lock=useRef(false),generation=useRef(0);
 const cutBorder=bg.toLowerCase()==="#ffffff"&&cutout!==null;
 const grid=useMemo(()=>layout(size,paper,copies,cutBorder),[size,paper,copies,cutBorder]);
 async function refresh(){const {data:{user}}=await client.auth.getUser();if(!user)return;const {data}=await client.from("portal_wallets").select("balance_paise").eq("user_id",user.id).maybeSingle();setWallet(data?Number(data.balance_paise):null)}

 useEffect(()=>{void refresh()},[client]);
 useEffect(()=>{if(!image)return;const id=++generation.current;const t=setTimeout(()=>{if(id!==generation.current)return;try{const canvas=document.createElement("canvas");drawPhoto(image,canvas,size,zoom,x,y,angle,light,contrast,sharp,bg,cutout,enhance);setPhoto(canvas.toDataURL("image/jpeg",.92));}catch{setMessage("Photo could not be processed.")}},25);return()=>clearTimeout(t)},[image,size,zoom,x,y,angle,light,contrast,sharp,bg,cutout,enhance]);
 function change(fn:()=>void){if(busy||lock.current)return;pending.current=null;setSaved(null);fn()}
 function sheetChange(fn:()=>void){if(busy||lock.current)return;pending.current=null;setSaved(null);fn()}
 async function upload(file?:File){if(!file||busy)return;if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>15*1024*1024){setMessage("Choose JPG, PNG or WEBP under 15 MB.");return}setBusy(true);setMessage("");try{const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();if(im.naturalWidth*im.naturalHeight>40000000)throw Error("Image too large. Choose a smaller image.");pending.current=null;setSaved(null);setConsent(false);setPhoto("");setZoom(100);setX(0);setY(0);setAngle(0);setLight(100);setContrast(102);setSharp(12);requestedBg.current="original";setBg("original");setCutout(null);setImage(im);setEnhance(true);imageVersion.current++;setMessage("Photo ready. Choose a background colour.");}finally{URL.revokeObjectURL(url)}}catch(e){setMessage(e instanceof Error?e.message:"Cannot read image")}finally{setBusy(false)}}
 async function chooseBackground(color:string){
 if(!image||busy||lock.current)return;
 requestedBg.current=color;
 if(color==="original"){change(()=>setBg(color));return}
 if(cutout){change(()=>setBg(color));return}
 if(segmentLock.current)return;
 segmentLock.current=true;setSegmenting(true);setMessage("Removing background…");
 const version=imageVersion.current;let timer:ReturnType<typeof setTimeout>|undefined;
 try{
 const foreground=await Promise.race([makeCutout(image),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error("Model timed out. Check AI installation and retry.")),25000)})]);
 if(version!==imageVersion.current)return;
 pending.current=null;setSaved(null);setCutout(foreground);setBg(requestedBg.current);setMessage(requestedBg.current==="original"?"Original background restored.":"Background removed.");
 }catch(e){if(version===imageVersion.current)setMessage(e instanceof Error?e.message:"Background removal failed. Try again with a clear portrait.");}
 finally{if(timer)clearTimeout(timer);segmentLock.current=false;setSegmenting(false)}
 }
 async function pay(){
 if(saved||lock.current||busy)return;
 if(!image||!photo){setMessage("Upload a photo first.");return}
 if(!grid.fit){setMessage("Choose between 1 and "+grid.maxCopies+" photos for this paper size.");return}
 if(!consent){setMessage("Tick the customer permission checkbox before confirming.");return}
 if(segmenting){setMessage("Please wait for background removal.");return}
 lock.current=true;setBusy(true);setMessage("");try{const id=pending.current??(typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),(v,i)=>{const b=i===6?(v&15)|64:i===8?(v&63)|128:v;return ([4,6,8,10].includes(i)?"-":"")+b.toString(16).padStart(2,"0")}).join(""));pending.current=id;const out=document.createElement("canvas");if(!image)throw Error("Photo unavailable.");drawPhoto(image,out,size,zoom,x,y,angle,light,contrast,sharp,bg,cutout,enhance);const job:Saved={id,created_at:new Date().toISOString(),photo:out.toDataURL("image/jpeg",.92),size,paper,copies,cutBorder};const {error}=await client.rpc("portal_pay_photo_sheet",{p_id:id});if(error){
 if(error.code==="PGRST202"||error.code==="42883"||error.message.includes("Could not find the function"))throw Error("Photo payment setup missing. Run 08_photo_payment_setup.sql in Supabase SQL Editor.");
 if(/insufficient balance/i.test(error.message))throw Error("Insufficient wallet balance. ₹5 required.");
 throw Error(error.message||"Payment could not be confirmed. Retry the same request.");
 }
 setSaved(job);setMessage("Photo sheet ready. Reprint and download free.");try{await refresh()}catch{/* Payment succeeded; keep downloads available. */}}catch(e){setMessage(e instanceof Error?e.message:"Payment failed")}finally{lock.current=false;setBusy(false)}}
 async function output(kind:"pdf"|"jpg"|"print"){if(!saved||busy)return;setBusy(true);try{const g=layout(saved.size,saved.paper,saved.copies,saved.cutBorder),im=new Image();im.src=saved.photo;await im.decode();const px=300/25.4;const c=document.createElement("canvas");c.width=Math.round(g.pw*px);c.height=Math.round(g.ph*px);const ctx=c.getContext("2d")!;ctx.fillStyle="white";ctx.fillRect(0,0,c.width,c.height);for(let i=0;i<saved.copies;i++){const xx=(g.left+(i%g.cols)*(g.w+g.gap))*px,yy=(g.top+Math.floor(i/g.cols)*(g.h+g.gap))*px;ctx.drawImage(im,xx,yy,g.w*px,g.h*px);if(saved.cutBorder){const t=CUT_BORDER_MM*px;ctx.strokeStyle=CUT_BORDER_COLOR;ctx.lineWidth=t;ctx.strokeRect(xx-t/2,yy-t/2,g.w*px+t,g.h*px+t)}}
 if(kind==="jpg"){const a=document.createElement("a");a.href=c.toDataURL("image/jpeg",.95);a.download="Passport-Photo-Sheet.jpg";a.click()}
 else if(kind==="pdf"){const {jsPDF}=await import("jspdf");const doc=new jsPDF({unit:"mm",format:[g.pw,g.ph],orientation:g.pw>g.ph?"landscape":"portrait"});doc.addImage(c.toDataURL("image/jpeg",.95),"JPEG",0,0,g.pw,g.ph);doc.save("Passport-Photo-Sheet.pdf")}
 else{const frame=document.createElement("iframe");frame.style.cssText="position:fixed;left:-10000px;top:0;width:800px;height:900px;border:0";document.body.appendChild(frame);const w=frame.contentWindow;if(!w){frame.remove();throw Error("Print unavailable")}const d=w.document;const style=d.createElement("style");style.textContent="@page{size:"+g.pw+"mm "+g.ph+"mm;margin:0}html,body{margin:0;padding:0}img{display:block;width:"+g.pw+"mm;height:"+g.ph+"mm}";d.head.append(style);const pic=d.createElement("img");pic.src=c.toDataURL("image/jpeg",.95);d.body.append(pic);await pic.decode();w.addEventListener("afterprint",()=>frame.remove(),{once:true});w.focus();w.print()}
 }catch(e){setMessage(e instanceof Error?e.message:"Output failed")}finally{setBusy(false)}}
 const sliders:[string,number,(v:number)=>void,number,number][]=[["Zoom",zoom,setZoom,100,250],["Rotate",angle,setAngle,-180,180],["Brightness",light,setLight,60,150],["Contrast",contrast,setContrast,60,150],["Sharpness",sharp,setSharp,0,90]];
 const [dragging,setDragging]=useState(false);const drag=useRef<{px:number;py:number;x:number;y:number;w:number;h:number}|null>(null);
 return <section className={s.root}><style>{PHOTO_STYLE+" .ppm-bgtools,.ppm-enhance{display:grid!important;gap:7px;padding:10px;border:1px solid #d8e3ed;border-radius:8px;background:#f8fbfc}.ppm-bgtools .ppm-swatches{display:flex!important;visibility:visible!important;flex-wrap:wrap}.ppm-bgtools button{display:inline-flex!important;visibility:visible!important}.ppm-root .ppm-preview{align-items:center;justify-content:center;background:#e7edf2;gap:22px}.ppm-root .ppm-paper{width: min(48%,205px);max-height:none}.ppm-root .ppm-single{width:min(40%,150px)}.ppm-root .ppm-summary{border-left:4px solid #17636b}.portal .ppm-root .ppm-panel{display:grid;gap:10px;padding:14px}.ppm-hint{font-size:13px;color:#536c7b}.ppm-single{user-select:none}.ppm-single img{pointer-events:none}.ppm-preview{min-height:0}.ppm-paper{max-width:205px}.ppm-single{max-width:150px}.ppm-root .ppm-summary{padding:10px 14px}.ppm-root .ppm-panel h3{font-size:18px}.ppm-root .ppm-sliders input{margin:0}.ppm-root .ppm-sliders{gap:8px} .ppm-root .ppm-workspace{grid-template-columns:minmax(270px,.74fr) minmax(0,1.26fr);gap:12px}.ppm-root .ppm-panel{gap:8px!important;padding:12px!important}.ppm-root .ppm-panel label{gap:4px}.ppm-root .ppm-upload{padding:8px}.ppm-root .ppm-panel select,.ppm-root .ppm-panel input[type=file]{padding:6px}.ppm-root .ppm-panel button{padding:7px 11px}.ppm-root .ppm-bgtools,.ppm-root .ppm-enhance{padding:8px;gap:5px}.ppm-root .ppm-fields,.ppm-root .ppm-sliders{gap:7px}.ppm-root .ppm-preview{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.78fr);align-items:center;justify-items:center;gap:16px;padding:14px}.ppm-root .ppm-single{width:100%;max-width:270px;min-width:0}.ppm-root .ppm-paper{width:100%;max-width:245px;min-width:0;justify-self:end}.ppm-root .ppm-custom-count{width:85px;min-width:0;font:inherit;padding:7px;border:1px solid #c8d7df;border-radius:7px;color:#17364b;background:white}.ppm-root .ppm-copy-label{display:grid;gap:5px;font-size:14px;font-weight:600}.ppm-root .ppm-preview-status{font-size:13px;color:#536c7b}.ppm-root .ppm-payment button.ppm-active{background:#17636b;color:#fff;min-height:40px}.ppm-root .ppm-payment-error{padding:8px 10px;border-radius:7px;background:#fff5e8;color:#8a480a}.ppm-root .ppm-consent input{flex:0 0 16px;margin:0}.ppm-root .ppm-consent{line-height:1.4}@media(max-width:1050px){.ppm-root .ppm-workspace{grid-template-columns:1fr}}@media(max-width:500px){.ppm-root .ppm-preview{grid-template-columns:1fr}.ppm-root .ppm-paper{justify-self:center}} .ppm-root .ppm-color-picker{position:relative;display:inline-flex!important;align-items:center;gap:6px!important;min-height:35px;min-width:38px;justify-content:center;padding:7px 9px;border:1px solid #c6d5df;border-radius:7px;background:#fff;color:#17364b;font-size:14px;font-weight:600;cursor:pointer;overflow:hidden}.ppm-root .ppm-color-picker.ppm-color-selected{border-color:#17636b;background:#e5f3f3;box-shadow:inset 0 0 0 1px #17636b}.ppm-root .ppm-color-picker:focus-within{outline:2px solid #17636b;outline-offset:2px}.ppm-root .ppm-color-rainbow{width:20px;height:20px;flex:0 0 20px;border-radius:50%;background:conic-gradient(#f43f5e,#f59e0b,#e5e52b,#22c55e,#06b6d4,#6366f1,#d946ef,#f43f5e)}.ppm-root .ppm-color-picker input[type=color]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0;margin:0;border:0}.ppm-root .ppm-color-picker:has(input:disabled){opacity:.5;cursor:not-allowed} .ppm-root .ppm-bgtools .ppm-swatches{display:flex!important;flex-wrap:nowrap!important;gap:5px;overflow-x:auto;align-items:center;max-width:100%;min-width:0}.ppm-root .ppm-bgtools .ppm-swatches button{flex:0 0 auto;white-space:nowrap;font-size:13px;padding:7px 8px;gap:4px}.ppm-root .ppm-bgtools .ppm-swatches i{width:12px;height:12px;flex:0 0 12px}.ppm-root .ppm-bgtools .ppm-color-picker{flex:0 0 35px;min-width:35px;box-sizing:border-box;padding:5px}.ppm-root .ppm-upload{padding:0;border:0;background:transparent}.ppm-root .ppm-custom-slot{display:flex;flex:0 0 82px;width:82px;min-width:0}.ppm-root .ppm-custom-slot button,.ppm-root .ppm-custom-slot .ppm-custom-count{box-sizing:border-box;width:100%;min-width:0;max-width:100%;height:34px}.ppm-root .ppm-custom-slot .ppm-custom-count{border-color:#17636b;text-align:center;font-weight:600;outline-offset:1px}"}</style><div className={s.summary}><div><h2>Passport Photo Maker</h2></div><div className={s.price}>₹5 / sheet</div><div className={s.wallet}>Wallet Balance<strong>{wallet===null?"—":"₹"+(wallet/100).toFixed(2)}</strong></div></div><div className={s.workspace}><section className={s.panel}><h3>Edit Photo</h3><label className={s.upload}><input aria-label="Choose customer photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{void upload(e.target.files?.[0]);e.target.value=""}}/></label><div className={s.fields}><label>Photo Size<select value={size} disabled={busy||!image} onChange={e=>change(()=>setSize(e.target.value))}>{Object.keys(sizes).map(k=><option key={k} value={k}>{k.replace("x"," × ")} mm</option>)}</select></label><label>Paper Size<select value={paper} disabled={busy||!image} onChange={e=>sheetChange(()=>setPaper(e.target.value))}>{Object.keys(papers).map(k=><option key={k}>{k}</option>)}</select></label></div><div className="ppm-copy-label">Copies<div className={s.choices}>{[6,10,12].map(n=><button key={n} type="button" disabled={busy||!image} className={!customCopies&&copies===n?s.active:""} onClick={()=>sheetChange(()=>{setCustomCopies(false);setCopies(n)})}>{n} Photos</button>)}<div className="ppm-custom-slot">{customCopies?<input className="ppm-custom-count" aria-label="Custom number of copies" type="number" inputMode="numeric" min={1} max={grid.maxCopies} step={1} value={copies||""} disabled={busy||!image} autoFocus onFocus={e=>e.currentTarget.select()} onChange={e=>{const v=e.target.value;sheetChange(()=>setCopies(v===""?0:Number(v)))}}/>:<button type="button" disabled={busy||!image} onClick={()=>sheetChange(()=>{setCustomCopies(true);setCopies(Math.max(1,Math.min(copies,grid.maxCopies)))})}>Custom</button>}</div></div>{customCopies&&<small className="ppm-preview-status">Maximum {grid.maxCopies} photos on this sheet</small>}</div><div className="ppm-bgtools"><strong>Background</strong><div className={s.swatches}>{[["Original","original"],["White","#ffffff"],["Blue","#b5d9f4"],["Grey","#e2e5e9"]].map(([label,color])=><button key={color} type="button" disabled={busy||!image} className={bg===color?s.active:""} onClick={()=>void chooseBackground(color)}>{color!=="original"&&<i style={{background:color}}/>}{label}</button>)}<label className={"ppm-color-picker"+(bg===customColor?" ppm-color-selected":"")}><span className="ppm-color-rainbow" aria-hidden="true"/><input aria-label="Choose any background color" title="Choose any background color" type="color" value={customColor} disabled={busy||!image} onChange={e=>{const color=e.target.value;setCustomColor(color);void chooseBackground(color)}}/></label></div>{segmenting&&<small>Removing background…</small>}</div><div className="ppm-enhance"><strong>Photo Enhancement</strong><div className={s.choices}><button type="button" disabled={busy||!image} className={enhance?s.active:""} onClick={()=>change(()=>{setEnhance(true);setLight(100);setContrast(104);setSharp(18)})}>Auto Enhance</button><button type="button" disabled={busy||!image} className={!enhance?s.active:""} onClick={()=>change(()=>{setEnhance(false);setLight(100);setContrast(100);setSharp(0)})}>Natural</button></div></div><div className={s.sliders}>{sliders.map(([label,val,fn,min,max])=><label key={label}><span>{label} <b>{val}</b></span><input type="range" min={min} max={max} value={val} disabled={busy||!image} onChange={e=>change(()=>fn(+e.target.value))}/></label>)}</div></section><section className={s.panel}><h3>Photo & Sheet Preview</h3><p className="ppm-hint">Drag to position · choose a background colour</p><div className={s.preview}><div className={s.single} style={{aspectRatio:grid.w/grid.h,touchAction:"none",cursor:image&&!busy?"grab":"default"}} onPointerDown={e=>{if(!image||busy||lock.current)return;const r=e.currentTarget.getBoundingClientRect();drag.current={px:e.clientX,py:e.clientY,x,y,w:r.width,h:r.height};setDragging(true);setSaved(null);pending.current=null;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const d=drag.current;if(!d||lock.current)return;setX(Math.max(-40,Math.min(40,d.x+(e.clientX-d.px)/d.w*100)));setY(Math.max(-40,Math.min(40,d.y+(e.clientY-d.py)/d.h*100)))}} onPointerUp={()=>{if(!drag.current)return;drag.current=null;setDragging(false);if(image){const c=document.createElement("canvas");drawPhoto(image,c,size,zoom,x,y,angle,light,contrast,sharp,bg,cutout,enhance);setPhoto(c.toDataURL("image/jpeg",.92))}}} onPointerCancel={()=>{drag.current=null;setDragging(false)}}>{photo?<img src={photo} alt="Photo preview" draggable={false}/>:<span>Upload photo</span>}</div><div className={s.paper} style={{aspectRatio:grid.pw/grid.ph}}>{photo&&grid.fit&&Array.from({length:copies},(_,i)=><img key={i} src={photo} alt="" style={{left:(grid.left+(i%grid.cols)*(grid.w+grid.gap))/grid.pw*100+"%",top:(grid.top+Math.floor(i/grid.cols)*(grid.h+grid.gap))/grid.ph*100+"%",width:grid.w/grid.pw*100+"%",height:grid.h/grid.ph*100+"%",outline:cutBorder?"0.7px solid "+CUT_BORDER_COLOR:undefined}}/>)}</div></div>{!grid.fit&&<p role="alert">Choose 1–{grid.maxCopies} photos for this size, or select larger paper.</p>}{!saved&&<label className={s.consent}><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> Customer permits processing this photo (required).</label>}<div className={s.choices+" ppm-payment"}>{saved?<><button type="button" disabled={busy} className={s.active} onClick={()=>void output("pdf")}>Download PDF</button><button type="button" disabled={busy} onClick={()=>void output("jpg")}>Download JPG</button><button type="button" disabled={busy} onClick={()=>void output("print")}>Print</button></>:<button type="button" className={s.active} disabled={busy||dragging||segmenting} onClick={()=>void pay()}>{busy?"Processing…":"Confirm & Pay ₹5"}</button>}</div>{message&&<p role="status" aria-live="polite" className={saved?"":"ppm-payment-error"}>{message}</p>}</section></div></section>
}
