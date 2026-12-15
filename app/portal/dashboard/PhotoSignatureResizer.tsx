"use client";

import {useEffect,useRef,useState} from "react";
import type {ChangeEvent,PointerEvent} from "react";

type Spec={width:string;height:string;min:string;max:string};
type Kind="photo"|"signature";
type Preset={label:string;photo:Spec;signature:Spec;note:string};
const spec=(w:number,h:number,min:number,max:number):Spec=>({width:String(w),height:String(h),min:String(min),max:String(max)});
const blank=():Spec=>({width:"",height:"",min:"0",max:""});
const presets:Preset[]=[
 {label:"MPSC",photo:spec(130,160,0,50),signature:spec(130,55,0,50),note:"Reference: earlier MPSC online manual. Verify dimensions and KB limits in the current application."},
 {label:"IBPS",photo:spec(200,230,20,50),signature:spec(140,60,10,20),note:"Reference: IBPS CRP CSA XV (2025) upload instructions. Verify the specific recruitment notice."},
 {label:"Online Recruitment",photo:blank(),signature:blank(),note:"Enter the width, height and file-size limits stated in the recruitment notice."},
 {label:"Police Verification",photo:{width:"160",height:"200",min:"0",max:""},signature:{width:"256",height:"64",min:"0",max:""},note:"Photo 160 × 200 px; signature 256 × 64 px. Enter the KB limits shown on the current form."},
 {label:"Custom",photo:blank(),signature:blank(),note:"Set the dimensions and KB limits for your form."},
];
const MAX_PIXELS=12_000_000;
const kb=(n:number)=>(n/1024).toFixed(2)+" KB";
const limit=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
function validDimensions(s:Spec){
 const w=Number(s.width),h=Number(s.height);
 return Number.isInteger(w)&&Number.isInteger(h)&&w>=16&&h>=16&&w<=4000&&h<=4000&&w*h<=MAX_PIXELS;
}
function validSpec(s:Spec){
 const min=Number(s.min||0),max=Number(s.max);
 return validDimensions(s)&&Number.isFinite(min)&&Number.isFinite(max)&&min>=0&&max>=1&&max<=10000&&min<=max;
}
type Crop={x:number;y:number;w:number;h:number};
function fullCrop(im:HTMLImageElement):Crop{return {x:0,y:0,w:im.naturalWidth,h:im.naturalHeight}}
// Whitespace trimming preserves handwriting; no signature reconstruction.
function signatureCrop(im:HTMLImageElement):Crop{
 const ratio=Math.min(1,1200/Math.max(im.naturalWidth,im.naturalHeight));
 const c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio));
 const ctx=c.getContext("2d",{willReadFrequently:true})!;
 ctx.fillStyle="white";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
 const data=ctx.getImageData(0,0,c.width,c.height).data;
 let l=c.width,r=-1,t=c.height,b=-1;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const i=(y*c.width+x)*4; const lum=.299*data[i]+.587*data[i+1]+.114*data[i+2];
  if(lum<160){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
 }
 if(r<l||b<t)return fullCrop(im);
 const pad=Math.max(4,Math.ceil(Math.max(r-l,b-t)*.035));
 l=Math.max(0,l-pad);t=Math.max(0,t-pad);r=Math.min(c.width-1,r+pad);b=Math.min(c.height-1,b+pad);
 return {x:l/ratio,y:t/ratio,w:Math.min(im.naturalWidth-l/ratio,(r-l+1)/ratio),h:Math.min(im.naturalHeight-t/ratio,(b-t+1)/ratio)};
}
type Settings={zoom:number;x:number;y:number;rotate:number;fit:"cover"|"contain"};
const base=(kind:Kind):Settings=>({zoom:100,x:0,y:0,rotate:0,fit:kind==="photo"?"cover":"contain"});
function renderImage(canvas:HTMLCanvasElement,im:HTMLImageElement,crop:Crop,w:number,h:number,settings:Settings){
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext("2d")!;
 c.fillStyle="#fff";c.fillRect(0,0,w,h);c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
 const a=settings.rotate*Math.PI/180,rotW=Math.abs(Math.cos(a))*crop.w+Math.abs(Math.sin(a))*crop.h,rotH=Math.abs(Math.sin(a))*crop.w+Math.abs(Math.cos(a))*crop.h;
 const cover=Math.max((Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a))*h)/crop.w,(Math.abs(Math.sin(a))*w+Math.abs(Math.cos(a))*h)/crop.h);
 const scale=(settings.fit==="contain"?Math.min(w/rotW,h/rotH):cover)*settings.zoom/100;
 c.save();c.translate(w/2+settings.x*w/100,h/2+settings.y*h/100);c.rotate(a);
 c.drawImage(im,crop.x,crop.y,crop.w,crop.h,-crop.w*scale/2,-crop.h*scale/2,crop.w*scale,crop.h*scale);c.restore();
}
const toJpeg=(c:HTMLCanvasElement,q:number)=>new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b&&b.type==="image/jpeg"?resolve(b):reject(Error("JPEG encoding failed.")),"image/jpeg",q));
// Optional legal JPEG COM segments meet a byte-size floor without modifying pixels.
async function padJpeg(blob:Blob,target:number){
 let remaining=target-blob.size;
 if(remaining<=0)return blob;
 const bytes=new Uint8Array(await blob.arrayBuffer());
 if(bytes[0]!==255||bytes[1]!==216)throw Error("Invalid JPEG output.");
 const chunks:BlobPart[]=[bytes.slice(0,2)];
 while(remaining>0){
  let total=Math.max(4,Math.min(65537,remaining));
  if(remaining>65537&&remaining-total<4)total-=4-(remaining-total);
  const segment=new Uint8Array(total);segment[0]=255;segment[1]=254;
  const field=total-2;segment[2]=field>>8;segment[3]=field&255;segment.fill(32,4);
  chunks.push(segment);remaining-=total;
 }
 chunks.push(bytes.slice(2));return new Blob(chunks,{type:"image/jpeg"});
}
async function compress(c:HTMLCanvasElement,min:number,max:number,allowPadding:boolean,allowStronger=false){
 const hi=await toJpeg(c,1);
 let best:Blob|null=hi.size<=max?hi:null,quality=1;
 if(!best){
  const floor=allowStronger ? 0.15 : 0.70;
  const low=await toJpeg(c,floor);
  if(low.size>max)throw Error(allowStronger?"Cannot meet the maximum KB at these dimensions. Change the limits only if the form permits.":"The KB limit requires stronger compression. Increase Max KB if permitted, or enable stronger compression and inspect the preview.");
  best=low;quality=floor;let a=floor,b=1;
  for(let i=0;i<12;i++){const q=(a+b)/2,blob=await toJpeg(c,q);if(blob.size<=max){best=blob;quality=q;a=q}else b=q;}
 }
 let padded=false;
 if(best.size<min){
  if(!allowPadding)throw Error("Image is below the minimum KB even at the best fitting JPEG quality. Enable optional JPEG metadata padding if your portal accepts it.");
  if(min-best.size<4&&best.size+4>max)throw Error("The KB range is too narrow. Adjust the permitted limits.");
  best=await padJpeg(best,min);padded=true;
 }
 if(best.size<min||best.size>max)throw Error("Output is outside the requested KB range.");
 return {blob:best,padded,quality};
}
type Output={url:string;blob:Blob;w:number;h:number;padded:boolean;quality:number};
function ImageEditor({kind,target,onTarget}:{kind:Kind;target:Spec;onTarget:(key:keyof Spec,value:string)=>void}){
 const [image,setImage]=useState<HTMLImageElement|null>(null),[source,setSource]=useState<{name:string;size:number}|null>(null);
 const [crop,setCrop]=useState<Crop|null>(null),[settings,setSettings]=useState<Settings>(()=>base(kind));
 const [output,setOutput]=useState<Output|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[allowPadding,setAllowPadding]=useState(false);
 const [expanded,setExpanded]=useState(false),[allowStronger,setAllowStronger]=useState(false);
 const expandRef=useRef<HTMLButtonElement>(null);const cardRef=useRef<HTMLElement>(null);
 const canvasRef=useRef<HTMLCanvasElement>(null),fileRef=useRef<HTMLInputElement>(null),outputRef=useRef<string|null>(null),generation=useRef(0);
 const drag=useRef<{px:number;py:number;x:number;y:number;w:number;h:number}|null>(null);
 const alive=useRef(true);
 const isPhoto=kind==="photo";
 const valid=validSpec(target);
 const dimsValid=validDimensions(target);
 const w=dimsValid?Number(target.width):isPhoto?200:140,h=dimsValid?Number(target.height):isPhoto?230:60;
 function clearOutput(){generation.current++;if(outputRef.current){URL.revokeObjectURL(outputRef.current);outputRef.current=null}setOutput(null);setMessage("")}
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;generation.current++;if(outputRef.current)URL.revokeObjectURL(outputRef.current)}},[]);
 useEffect(()=>{clearOutput()},[target.width,target.height,target.min,target.max]);
 useEffect(()=>{
  if(!image||!crop||!canvasRef.current)return;
  const resolution=expanded?1000:640;
  const scale=resolution/Math.max(w,h);renderImage(canvasRef.current,image,crop,Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),settings);
 },[image,crop,w,h,settings,expanded]);
 function edit(next:Partial<Settings>){if(busy)return;clearOutput();setSettings(s=>({...s,...next}))}
 async function upload(e:ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value="";
  if(!file||busy)return;
  if(!/^(image\/jpeg|image\/png|image\/webp)$/.test(file.type)||file.size>20*1024*1024){setMessage("Choose a JPG, PNG or WEBP image under 20 MB.");return}
  clearOutput();const job=generation.current;setBusy(true);
  const url=URL.createObjectURL(file);
  try{
   const im=new Image();im.src=url;await im.decode();
   if(!alive.current||job!==generation.current)return;
   if(im.naturalWidth*im.naturalHeight>40_000_000)throw Error("Image is too large to process safely.");
   setImage(im);setSource({name:file.name,size:file.size});setCrop(isPhoto?fullCrop(im):signatureCrop(im));setSettings(base(kind));
  }catch(error){if(alive.current)setMessage(error instanceof Error?error.message:"Unable to open image.");}
  finally{URL.revokeObjectURL(url);if(alive.current)setBusy(false)}
 }
 function reset(){if(!image||busy)return;clearOutput();setCrop(fullCrop(image));setSettings(base(kind))}
 function trim(){if(!image||busy)return;clearOutput();setCrop(signatureCrop(image));setSettings(base(kind))}
 async function resize(){
  if(busy||!image||!crop)return;
  if(!valid){setMessage("Enter valid width, height and KB limits.");return}
  clearOutput();const job=generation.current;setBusy(true);
  try{
   const c=document.createElement("canvas");renderImage(c,image,crop,w,h,settings);
   const min=Math.ceil(Number(target.min||0)*1024),max=Math.floor(Number(target.max)*1024);
   const result=await compress(c,min,max,allowPadding,allowStronger);
   if(!alive.current||job!==generation.current)return;
   const url=URL.createObjectURL(result.blob);outputRef.current=url;setOutput({url,blob:result.blob,w,h,padded:result.padded,quality:result.quality});
  }catch(error){if(alive.current&&job===generation.current)setMessage(error instanceof Error?error.message:"Resize failed.")}
  finally{if(alive.current)setBusy(false)}
 }
 function download(){if(!output)return;const a=document.createElement("a");a.href=output.url;a.download=kind+".jpg";a.click()}
 function startDrag(e:PointerEvent<HTMLCanvasElement>){if(busy||!image)return;const r=e.currentTarget.getBoundingClientRect();drag.current={px:e.clientX,py:e.clientY,w:r.width,h:r.height,x:settings.x,y:settings.y};e.currentTarget.setPointerCapture(e.pointerId)}
 function moveDrag(e:PointerEvent<HTMLCanvasElement>){const d=drag.current;if(!d)return;edit({x:limit(d.x+(e.clientX-d.px)/d.w*100,-100,100),y:limit(d.y+(e.clientY-d.py)/d.h*100,-100,100)})}
 useEffect(()=>{
  if(!expanded)return;
  expandRef.current?.focus();
  const onKey=(e:KeyboardEvent)=>{
   if(e.key==="Escape"){setExpanded(false);return}
   if(e.key==="Tab"&&cardRef.current){
    const controls=Array.from(cardRef.current.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),[tabindex='0']"));
    const first=controls[0],last=controls[controls.length-1];
    if(!first||!last)return;
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
   }
  };
  window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey);
 },[expanded]);
 return <><div className={"psr-backdrop"+(expanded?" psr-backdrop-open":"")} onClick={()=>setExpanded(false)} aria-hidden="true"/><section ref={cardRef} className={"psr-card"+(expanded?" psr-expanded":"")} role={expanded?"dialog":undefined} aria-modal={expanded?true:undefined} aria-label={expanded?(isPhoto?"Photo editor":"Signature editor"):undefined}>
   <div className="psr-card-title"><span className="psr-symbol" aria-hidden="true">{isPhoto?"▣":"✎"}</span><h3>{isPhoto?"Photograph":"Signature"}</h3><button type="button" ref={expandRef} className="psr-quiet" onClick={()=>setExpanded(v=>!v)} aria-label={expanded?"Close full editor":"Expand editor"}>{expanded?"× Close":"⛶ Expand"}</button><button type="button" className="psr-quiet" disabled={!image||busy} onClick={reset}>Reset crop</button></div>
   <div className="psr-control"><input ref={fileRef} aria-label={isPhoto?"Upload photograph":"Upload signature"} type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy}/>{source&&<p className="psr-file" title={source.name}>{kb(source.size)} · {image?.naturalWidth} × {image?.naturalHeight} px</p>}</div>
   <div className="psr-fields">{([["width","Width (px)"],["height","Height (px)"],["min","Min KB"],["max","Max KB"]] as [keyof Spec,string][]).map(([key,label])=><label key={key}>{label}<input type="number" min={key==="min"?0:1} step="1" value={target[key]} onChange={e=>onTarget(key,e.target.value)} disabled={busy} placeholder={key==="min"?"0":"Enter"}/></label>)}</div>
   <div className="psr-stage">
    <div className="psr-preview"><strong>Crop preview</strong><div className="psr-preview-area">{image?<canvas ref={canvasRef} aria-label="Drag image to adjust crop" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} style={{aspectRatio:w/h}}/>:<div className={"psr-empty "+(!isPhoto?"psr-empty-sign":"")}>{isPhoto?"Upload photo":"Upload signature"}</div>}</div></div>
    <div className="psr-preview"><strong>Resized file</strong><div className="psr-preview-area">{output?<img src={output.url} alt={"Resized "+kind}/>:<div className={"psr-empty "+(!isPhoto?"psr-empty-sign":"")}>Not resized</div>}</div>{output&&<div className="psr-result">{output.w} × {output.h} px · {kb(output.blob.size)}</div>}</div>
   </div>
   <div className="psr-tools"><label>Zoom <b>{settings.zoom}%</b><input type="range" min="50" max="250" value={settings.zoom} onChange={e=>edit({zoom:Number(e.target.value)})} disabled={!image||busy}/></label><label>Rotate <b>{settings.rotate}°</b><input type="range" min="-180" max="180" value={settings.rotate} onChange={e=>edit({rotate:Number(e.target.value)})} disabled={!image||busy}/></label></div>
   <div className="psr-actions"><button type="button" className={settings.fit==="cover"?"psr-chosen":""} disabled={!image||busy} onClick={()=>edit({fit:"cover"})}>Fill / crop</button><button type="button" className={settings.fit==="contain"?"psr-chosen":""} disabled={!image||busy} onClick={()=>edit({fit:"contain"})}>Keep full image</button>{!isPhoto&&<button type="button" disabled={!image||busy} onClick={trim}>Trim white space</button>}</div>
   <div className="psr-options"><label className="psr-check"><input type="checkbox" checked={allowStronger} onChange={e=>{clearOutput();setAllowStronger(e.target.checked)}} disabled={busy}/> Stronger compression only if needed</label>{Number(target.min)>0&&<label className="psr-check"><input type="checkbox" checked={allowPadding} onChange={e=>{clearOutput();setAllowPadding(e.target.checked)}} disabled={busy}/> Minimum KB metadata</label>}</div>
   <div className="psr-actions psr-bottom"><button type="button" className="psr-primary" disabled={!image||busy} onClick={()=>void resize()}>{busy?"Processing…":"Resize "+(isPhoto?"Photo":"Signature")}</button><button type="button" className="psr-download" disabled={!output||busy} onClick={download}>Download JPG</button></div>
   {message&&<p className="psr-error" role="status">{message}</p>}
   {output&&output.quality<.70&&<p className="psr-note">Stronger JPEG compression used. Check the image carefully before submitting.</p>}
   {output?.padded&&<p className="psr-note">Minimum file size reached with JPEG comment metadata. Check that the recruitment site accepts the file.</p>}
 </section></>
}
export default function PhotoSignatureResizer(){
 const [preset,setPreset]=useState(0),[photo,setPhoto]=useState<Spec>(presets[0].photo),[signature,setSignature]=useState<Spec>(presets[0].signature);
 function choose(i:number){setPreset(i);setPhoto({...presets[i].photo});setSignature({...presets[i].signature})}
 return <div className="psr-root">
  <style>{CSS}</style>
  <section className="psr-head"><div className="psr-presets">{presets.map((p,i)=><button key={p.label} type="button" title={p.note} className={preset===i?"psr-chosen":""} onClick={()=>choose(i)}>{p.label}</button>)}</div><span className="psr-free">Free</span></section>
  <div className="psr-grid"><ImageEditor kind="photo" target={photo} onTarget={(k,v)=>setPhoto(s=>({...s,[k]:v}))}/><ImageEditor kind="signature" target={signature} onTarget={(k,v)=>setSignature(s=>({...s,[k]:v}))}/></div>
  <p className="psr-privacy">Images stay in this browser. Use the applicant's own photo and signature. No upload to a server or wallet deduction; verify the preset and downloaded file against the current application requirements.</p>
 </div>
}
const CSS=`
.psr-root{display:grid;gap:12px;color:#17384b;min-width:0}
.psr-root *{box-sizing:border-box}.psr-root button,.psr-root input{font:inherit}
.psr-head,.psr-card{background:white;border:1px solid #d8e2e7;border-radius:12px;padding:15px}
.psr-head-top,.psr-card-title{display:flex;align-items:center;gap:10px;justify-content:space-between}
.psr-root h2{margin:0!important;font-size:22px!important;color:#183e54}
.psr-root h3{margin:0!important;font-size:19px!important;color:#183e54;flex:1}
.psr-head p,.psr-note,.psr-privacy{font-size:13px;color:#516b7b;margin:8px 0 0;line-height:1.45}
.psr-free{color:#176449;background:#e5f4eb;border-radius:7px;font-weight:700;padding:6px 14px}
.psr-presets,.psr-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.psr-presets{margin-top:12px}
.psr-root button{border:1px solid #c7d5dc;background:#fff;color:#19384b;padding:8px 12px;border-radius:7px;font-size:14px;line-height:1.25;font-weight:650;cursor:pointer;white-space:nowrap}
.psr-root button.psr-chosen,.psr-root button.psr-primary{color:white;background:#17636b;border-color:#17636b}
.psr-root button.psr-download{background:#e5f3eb;border-color:#a8d7be;color:#155b40}
.psr-root button:disabled{opacity:.45;cursor:not-allowed}
.psr-root button:focus-visible,.psr-root input:focus-visible{outline:2px solid #14898f;outline-offset:2px}
.psr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
.psr-card{display:grid;gap:11px;min-width:0}
.psr-symbol{width:34px;height:34px;border-radius:8px;display:grid;place-items:center;background:#e4f1ee;color:#17636b;font-size:22px;font-weight:700}
.psr-root .psr-quiet{font-size:12px;padding:6px 8px}
.psr-control{padding:8px;background:#f5f9fa;border:1px solid #d8e3e8;border-radius:8px}
.psr-root input[type=file]{width:100%;font-size:14px;min-width:0}
.psr-file{font-size:12px;margin:7px 0 0;color:#587082;overflow-wrap:anywhere}
.psr-fields{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.psr-fields label,.psr-tools label{display:grid;gap:4px;font-size:13px;font-weight:650}
.psr-fields input{min-width:0;width:100%;padding:8px 6px;border:1px solid #cbd8df;border-radius:6px;background:#fff;color:#19384b}
.psr-stage{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#e8eef2;padding:10px;border-radius:8px}
.psr-preview{display:flex;flex-direction:column;gap:6px;min-width:0;font-size:13px;text-align:center}
.psr-preview-area{min-height:180px;display:grid;place-items:center;overflow:hidden;padding:4px}
.psr-preview-area canvas,.psr-preview-area img{display:block;max-width:100%;max-height:205px;width:auto;height:auto;object-fit:contain;box-shadow:0 1px 6px #28445730;background:white}
.psr-preview-area canvas{touch-action:none;cursor:grab}.psr-preview-area canvas:active{cursor:grabbing}
.psr-empty{display:grid;place-items:center;min-height:125px;width:min(95%,110px);background:#f8fafb;border:1px dashed #a4b6c2;border-radius:5px;color:#627889;font-size:12px;padding:4px}
.psr-empty-sign{width:95%;max-width:170px;min-height:70px}
.psr-result{color:#215e43;font-weight:700;overflow-wrap:anywhere}
.psr-tools{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.psr-tools label{grid-template-columns:1fr auto}.psr-tools input{grid-column:1/-1;width:100%;accent-color:#17636b;margin:0}
.psr-check{font-size:12px;display:flex;align-items:center;gap:6px;color:#526875}.psr-check input{accent-color:#17636b}
.psr-bottom{border-top:1px solid #e1e7eb;padding-top:10px}
.psr-bottom button{flex:1}
.psr-error{margin:0;background:#fff3df;color:#8e460b;padding:8px;border-radius:6px;font-size:13px}
@media(max-width:1000px){.psr-grid{grid-template-columns:1fr}}@media(max-width:480px){.psr-fields{grid-template-columns:1fr 1fr}.psr-preview-area{min-height:125px}.psr-preview-area canvas,.psr-preview-area img{max-height:145px}}

/* Compact desktop editor; retain scrolling on smaller screens. */
.portal .psr-root{gap:8px}
.portal .psr-root .psr-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px}
.portal .psr-root .psr-presets{margin:0;gap:5px}
.portal .psr-root .psr-free{padding:5px 10px;flex:0 0 auto;font-size:13px}
.portal .psr-root .psr-grid{gap:10px}
.portal .psr-root .psr-card{gap:7px;padding:10px;align-content:start}
.portal .psr-root .psr-card-title{gap:6px}
.portal .psr-root .psr-symbol{width:28px;height:28px;font-size:18px;flex:0 0 28px}
.portal .psr-root h3{font-size:18px!important}
.portal .psr-root button{padding:6px 9px;font-size:13px}
.portal .psr-root .psr-quiet{font-size:11px;padding:5px 7px}
.portal .psr-root .psr-control{display:flex;align-items:center;gap:8px;padding:5px 7px;min-width:0}
.portal .psr-root .psr-control input{width:min(65%,250px);min-width:0}
.portal .psr-root .psr-control .psr-file{margin:0;font-size:11px;flex:1;text-align:right;line-height:1.25}
.portal .psr-root .psr-fields{gap:6px}
.portal .psr-root .psr-fields label,.portal .psr-root .psr-tools label{font-size:12px;gap:3px}
.portal .psr-root .psr-fields input{min-height:32px;height:32px;padding:4px 6px!important;font-size:13px!important}
.portal .psr-root .psr-stage{gap:6px;padding:6px}
.portal .psr-root .psr-preview{gap:3px;font-size:12px}
.portal .psr-root .psr-preview-area{height:clamp(90px,16vh,150px);min-height:0;padding:2px}
.portal .psr-root .psr-preview-area img,.portal .psr-root .psr-preview-area canvas{max-height:100%;max-width:100%;width:auto;height:auto;object-fit:contain}
.portal .psr-root .psr-empty{min-height:0;height:90%;width:min(100%,110px)}
.portal .psr-root .psr-empty-sign{height:55%;width:95%;max-width:160px}
.portal .psr-root .psr-result{font-size:11px}
.portal .psr-root .psr-actions{gap:5px}
.portal .psr-root .psr-tools{gap:8px}
.portal .psr-root .psr-options{display:flex;gap:5px 12px;flex-wrap:wrap}
.portal .psr-root .psr-check{font-size:11px;line-height:1.2;margin:0}
.portal .psr-root .psr-bottom{padding-top:6px}
.portal .psr-root .psr-bottom button{min-height:32px}
.psr-backdrop{display:none}.psr-backdrop-open{display:block;position:fixed;inset:0;background:#0c263b99;z-index:10000}
.portal .psr-root .psr-expanded{position:fixed;z-index:10001;inset:12px;margin:auto;width:min(1050px,calc(100vw - 24px));max-height:calc(100dvh - 24px);height:fit-content;overflow:auto;padding:16px;gap:10px;box-shadow:0 16px 60px #10283b60}
.portal .psr-root .psr-expanded .psr-preview-area{height:clamp(110px,35vh,330px)}
.portal .psr-root .psr-expanded .psr-card-title h3{font-size:21px!important}
@media(max-height:720px){.portal .psr-root .psr-preview-area{height:100px}.portal .psr-root .psr-expanded .psr-preview-area{height:clamp(110px,30vh,250px)}}
@media(max-width:480px){.portal .psr-root .psr-control{align-items:flex-start;flex-wrap:wrap}.portal .psr-root .psr-control input{width:100%}.portal .psr-root .psr-control .psr-file{text-align:left}.portal .psr-root .psr-card-title{flex-wrap:wrap}.portal .psr-root .psr-preview-area{height:110px}}


.portal .psr-root .psr-preview-area{position:relative;display:block!important;overflow:hidden;min-width:0;min-height:0}
.portal .psr-root .psr-preview-area>canvas,.portal .psr-root .psr-preview-area>img{position:absolute!important;inset:0!important;margin:auto!important;display:block!important;width:auto!important;height:auto!important;max-width:calc(100% - 4px)!important;max-height:calc(100% - 4px)!important;object-fit:contain!important;min-width:0!important;min-height:0!important}
.portal .psr-root .psr-preview-area>.psr-empty{position:absolute;inset:0;margin:auto}

`;
