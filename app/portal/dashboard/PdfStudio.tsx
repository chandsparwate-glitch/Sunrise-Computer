"use client";
import {useEffect,useRef,useState} from "react";
import PdfEditorTrial from "./PdfEditorTrial";
import type {PDFDocumentProxy} from "pdfjs-dist";
const MB=1024*1024;
const fileSize=(n:number)=>n>=MB?(n/MB).toFixed(2)+" MB":(n/1024).toFixed(2)+" KB";
const download=(blob:Blob,name:string)=>{const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
async function openPdf(file:File){
 const pdfjs=await import("pdfjs-dist");
 pdfjs.GlobalWorkerOptions.workerSrc="/pdf.worker.min.mjs";
 const doc=await pdfjs.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
 if(doc.numPages>50){await doc.destroy();throw Error("Please use a PDF with at most 50 pages.");}
 return doc;
}
function toBlob(canvas:HTMLCanvasElement){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image encoding failed.")),"image/jpeg",.94))}
async function pageImage(doc:PDFDocumentProxy,index:number){
 const page=await doc.getPage(index);const normal=page.getViewport({scale:1});
 const scale=Math.min(2,1900/Math.max(normal.width,normal.height));const view=page.getViewport({scale});
 const c=document.createElement("canvas");c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);
 await page.render({canvasContext:c.getContext("2d")!,viewport:view}).promise;
 const blob=await toBlob(c),ratio=Math.min(600/c.width,805/c.height);
 const result={data:new Uint8Array(await blob.arrayBuffer()),width:Math.round(c.width*ratio),height:Math.round(c.height*ratio),url:c.toDataURL("image/jpeg",.9)};
 c.width=1;c.height=1;page.cleanup();return result;
}
async function getLines(doc:PDFDocumentProxy,index:number){
 const page=await doc.getPage(index);const content=await page.getTextContent();
 const lines:{text:string;size:number}[]=[];let line="",size=0,lastY:number|null=null,endX:number|null=null;
 function flush(){if(line.trim())lines.push({text:line.trimEnd(),size:size||11});line="";size=0;lastY=null;endX=null;}
 for(const item of content.items){
  if(!("str" in item))continue;
  const x=item.transform[4],y=item.transform[5],height=Math.abs(item.height)||Math.hypot(item.transform[2],item.transform[3])||11;
  if(lastY!==null&&Math.abs(y-lastY)>Math.max(2,height*.45))flush();
  if(line&&endX!==null&&x-endX>height*.14&&!line.endsWith(" ")&&!item.str.startsWith(" "))line+=" ";
  line+=item.str;size=Math.max(size,height);lastY=y;endX=x+item.width;
  if(item.hasEOL)flush();
 }
 flush();page.cleanup();return lines;
}
function PdfWord(){
 const [file,setFile]=useState<File|null>(null),[doc,setDoc]=useState<PDFDocumentProxy|null>(null),[mode,setMode]=useState<"text"|"image">("text"),[busy,setBusy]=useState(false),[status,setStatus]=useState(""),[result,setResult]=useState<Blob|null>(null),[preview,setPreview]=useState(""),[wordPreview,setWordPreview]=useState(""),[scanned,setScanned]=useState(0);
 const docRef=useRef<PDFDocumentProxy|null>(null),alive=useRef(true),run=useRef(0);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;run.current++;void docRef.current?.destroy()}},[]);
 async function select(f?:File){
  if(!f||busy)return;
  if(f.size>30*MB||(!/\.pdf$/i.test(f.name)&&f.type!=="application/pdf")){setStatus("Choose a PDF under 30 MB.");return}
  const id=++run.current;setBusy(true);setStatus("Reading PDF…");setResult(null);setPreview("");setWordPreview("");setScanned(0);setFile(null);setDoc(null);
  const old=docRef.current;docRef.current=null;let next:PDFDocumentProxy|null=null;
  try{if(old)await old.destroy();next=await openPdf(f);
   if(!alive.current||id!==run.current){await next.destroy();return}
   const img=await pageImage(next,1);if(!alive.current||id!==run.current){await next.destroy();return}
   docRef.current=next;setDoc(next);setFile(f);setPreview(img.url);setStatus("");
  }catch(e){if(next&&docRef.current!==next)await next.destroy().catch(()=>{});if(alive.current)setStatus(e instanceof Error?e.message:"PDF could not be opened.")}
  finally{if(alive.current)setBusy(false)}
 }
 async function convert(){
  if(!doc||!file||busy)return;const id=++run.current;setBusy(true);setResult(null);setWordPreview("");setScanned(0);setStatus("Preparing Word document…");
  try{
   const {Document,Packer,Paragraph,TextRun,ImageRun}=await import("docx");
   const sections=[];let scanCount=0,excerpt="";
   for(let n=1;n<=doc.numPages;n++){
    if(!alive.current||id!==run.current)return;
    setStatus("Converting page "+n+" of "+doc.numPages+"…");
    const lines=mode==="text"?await getLines(doc,n):[];
    if(mode==="text"&&lines.some(l=>l.text.trim())){
     if(!excerpt)excerpt=lines.slice(0,18).map(l=>l.text).join("\n");
     sections.push({properties:{page:{margin:{top:720,bottom:720,left:720,right:720}}},children:lines.map(l=>new Paragraph({spacing:{after:55},children:[new TextRun({text:l.text,size:Math.round(Math.max(8,Math.min(26,l.size))*2)})]}))});
    }else{
     if(mode==="text")scanCount++;
     const img=await pageImage(doc,n);
     sections.push({properties:{page:{margin:{top:720,bottom:720,left:720,right:720}}},children:[new Paragraph({children:[new ImageRun({type:"jpg",data:img.data,transformation:{width:img.width,height:img.height}})]})]});
    }
   }
   const word=new Document({sections});const blob=await Packer.toBlob(word);
   if(!alive.current||id!==run.current)return;
   setResult(blob);setScanned(scanCount);setWordPreview(excerpt);setStatus("Word document ready.");
  }catch(e){if(alive.current)setStatus(e instanceof Error?e.message:"Conversion failed.")}
  finally{if(alive.current)setBusy(false)}
 }
 return <div className="pds-grid"><section className="pds-panel"><h3>PDF to Word <small>Free</small></h3>
 <input className="pds-upload" aria-label="Choose PDF" type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e=>{void select(e.target.files?.[0]);e.target.value=""}}/>
 {file&&doc&&<p className="pds-info">{file.name} · {doc.numPages} pages · {fileSize(file.size)}</p>}
 <label className="pds-label">Conversion Mode</label><div className="pds-row">
 <button type="button" disabled={busy} className={mode==="text"?"pds-active":""} onClick={()=>{setMode("text");setResult(null);setStatus("");setWordPreview("");setScanned(0)}}>Editable Text</button>
 <button type="button" disabled={busy} className={mode==="image"?"pds-active":""} onClick={()=>{setMode("image");setResult(null);setStatus("");setWordPreview("");setScanned(0)}}>Retain Page Layout</button></div>
 <p className="pds-info">{mode==="text"?"Text is editable in Word. Complex tables, images and layout may not transfer. Scanned pages are included as images.":"Preserves page appearance as images in Word. Page text will not be editable."}</p>
 <button type="button" className="pds-primary" disabled={!doc||busy} onClick={()=>void convert()}>{busy?"Processing…":"Convert to Word"}</button>
 <button type="button" className="pds-download" disabled={!result||busy} onClick={()=>result&&download(result,(file?.name||"document").replace(/\.pdf$/i,"")+".docx")}>Download Word (.docx)</button>
 {status&&<p role="status" className="pds-status">{status}</p>}
 {result&&<p className="pds-info">DOCX · {fileSize(result.size)}{scanned>0?" · "+scanned+" page(s) included as non-editable images.":""}</p>}
 </section><section className="pds-panel"><h3>Document Preview</h3><div className="pds-preview-grid"><div className="pds-preview"><strong>Original PDF</strong>{preview?<img alt="Original first page" src={preview}/>:<div className="pds-empty">Choose PDF</div>}</div><div className="pds-preview"><strong>{mode==="text"?"Extracted text":"Output page layout"}</strong>{wordPreview&&mode==="text"?<pre>{wordPreview}</pre>:result&&preview?<img alt="Representative rendered page" src={preview}/>:<div className="pds-empty">Not converted</div>}</div></div></section></div>;
}
export default function PdfStudio(){
 const [mode,setMode]=useState<"word"|"edit">("word");
 return <div className="pds-root"><style>{CSS}</style><div className="pds-tabs"><button type="button" className={mode==="word"?"pds-active":""} onClick={()=>setMode("word")}>PDF to Word</button><button type="button" className={mode==="edit"?"pds-active":""} onClick={()=>setMode("edit")}>PDF Editor</button></div>{mode==="word"?<PdfWord/>:<PdfEditorTrial/>}</div>;
}
const CSS=`
.pds-root{display:grid;gap:12px;color:#18384a}.pds-root *{box-sizing:border-box}.pds-tabs,.pds-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pds-tabs{padding:9px 12px;border:1px solid #dce5eb;background:#fff;border-radius:10px}
.pds-root button{font:inherit;font-size:14px;font-weight:650;background:white;color:#18384a;border:1px solid #cbd8df;border-radius:7px;padding:9px 13px;cursor:pointer}.pds-root button.pds-active,.pds-root button.pds-primary{background:#17636b;color:white;border-color:#17636b}.pds-root button.pds-download{background:#e6f3eb;color:#235f43}.pds-root button:disabled{opacity:.48;cursor:not-allowed}
.pds-grid{display:grid;grid-template-columns:minmax(270px,.76fr) minmax(0,1.24fr);gap:12px;align-items:start}.pds-panel{display:grid;gap:11px;background:#fff;border:1px solid #dce5eb;border-radius:12px;padding:15px;min-width:0}.pds-panel h3{font-size:19px!important;margin:0!important;color:#18384a;display:flex;gap:10px;align-items:center;justify-content:space-between}.pds-panel h3 small{font-size:12px;background:#e6f3eb;color:#235f43;padding:5px 9px;border-radius:6px}
.pds-upload{width:100%;border:1px solid #d1dfe6;padding:8px;border-radius:7px;background:#f5f9fa;font:inherit;font-size:14px}.pds-label{font-size:14px;font-weight:650}.pds-info,.pds-status{font-size:13px;color:#566e7c;line-height:1.5;margin:0;overflow-wrap:anywhere}.pds-status{padding:8px;background:#edf5f6;border-radius:6px;color:#1d5c65}
.pds-preview-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#e9eef2;padding:12px;border-radius:8px}.pds-preview{min-width:0;display:grid;gap:7px;align-content:start;font-size:13px;text-align:center}.pds-preview img,.pds-empty,.pds-preview pre{width:100%;max-height:400px;object-fit:contain;background:white;border:1px solid #dce5eb;border-radius:5px}.pds-empty{display:grid;place-items:center;aspect-ratio:210/297;color:#78909e}.pds-preview pre{font-family:inherit;font-size:11px;line-height:1.5;white-space:pre-wrap;overflow:auto;overflow-wrap:anywhere;text-align:left;padding:8px;margin:0;min-height:140px}
@media(max-width:900px){.pds-grid{grid-template-columns:1fr}}@media(max-width:480px){.pds-preview-grid{grid-template-columns:1fr}}
`;
