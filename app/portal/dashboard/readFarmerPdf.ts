import {readScannedFarmer} from "./readScannedFarmer";
export async function readFarmerPdf(file:File,progress:(s:string)=>void=()=>{}){
 const pdfjs=await import("pdfjs-dist");
 pdfjs.GlobalWorkerOptions.workerSrc="/pdf.worker.min.mjs";
 const bytes=await file.arrayBuffer();
 const {sha256}=await import("@noble/hashes/sha256");
 const hash=Array.from(sha256(new Uint8Array(bytes)),b=>b.toString(16).padStart(2,"0")).join("");
 const doc=await pdfjs.getDocument({data:bytes, isEvalSupported:false}).promise;
 try{
 for(let n=1;n<=doc.numPages;n++){
 const page=await doc.getPage(n),vp=page.getViewport({scale:1});
 if(Math.abs(vp.width-595.28)>3||Math.abs(vp.height-841.89)>3)continue;
 const content=await page.getTextContent();
 const items=content.items.flatMap(i=> "str" in i?[{t:i.str,x:i.transform[4],y:vp.height-i.transform[5]}]:[]).filter(i=>i.t.trim());
 const region=(x:number,X:number,y:number,Y:number)=>items.filter(i=>i.x>=x&&i.x<X&&i.y>=y&&i.y<Y).sort((a,b)=>a.y-b.y||a.x-b.x).map(i=>i.t).join(" ").trim();
 const title=(s:string)=>s.toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu,(_,a:string,b:string)=>a+b.toUpperCase());
 if(!region(125,165,75,90).includes("Name")||!region(125,165,125,140).includes("Aadhaar")||!region(345,530,90,102).includes("District"))continue;
 const name=title(region(165,238,75,90)),address=title(region(318,540,70,87)),farmer=region(100,290,145,163).replace(/^.*?Farmer ID\s*:\s*/i,"").replace(/\D/g,""),aadhaar=region(165,238,125,140).replace(/\D/g,"");
 const rows=items.filter(i=>i.x>=505&&i.x<530&&i.y>=102&&i.y<154&&/^\d+(\.\d+)?$/.test(i.t.trim()));
 const lands=rows.map(r=>{const val=(a:number,b:number)=>region(a,b,r.y-2,r.y+2);const khasra=val(460,500).split("/");return {district:title(val(343,376)),taluka:title(val(376,402)),village:title(val(402,434)),survey:khasra.shift()||"",sub:khasra.join("/")||"*",area:r.t.trim()}});
 if(!name||!address||farmer.length!==11||aadhaar.length!==12||!lands.length||lands.length>7||lands.some(l=>!l.district||!l.taluka||!l.village||!l.survey))continue;
 const scale=4,viewport=page.getViewport({scale}),canvas=document.createElement("canvas");canvas.width=viewport.width;canvas.height=viewport.height;
 await page.render({canvasContext:canvas.getContext("2d")!,viewport}).promise;
 const crop=document.createElement("canvas");crop.width=220;crop.height=277;crop.getContext("2d")!.drawImage(canvas,65.48*scale,67.465*scale,54.992*scale,69.165*scale,0,0,220,277);
 return {hash,aadhaar,card:{name,address,farmer,last4:aadhaar.slice(-4),mobile:"",photo:crop.toDataURL("image/jpeg",.85),lands}};
 }
 return {hash,card:await readScannedFarmer(doc,progress),review:true};
 }finally{await doc.destroy()}
}
