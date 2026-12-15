import type {PDFDocumentProxy} from "pdfjs-dist";
export async function readScannedFarmer(doc:PDFDocumentProxy,progress:(s:string)=>void){
 const {createWorker,PSM}=await import("tesseract.js");
 const worker=await createWorker("eng",1,{workerPath:"/ocr/worker.min.js",corePath:"/ocr",langPath:"/ocr",gzip:true});
 try{
 await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_BLOCK});
 const render=async(n:number)=>{
 const p=await doc.getPage(n),v=p.getViewport({scale:2668/p.getViewport({scale:1}).width});
 const c=document.createElement("canvas");c.width=Math.round(v.width);c.height=Math.round(v.height);await p.render({canvasContext:c.getContext("2d")!,viewport:v}).promise;
 return c;
 };
 // Landscape registration-form screenshots use a full-width image and a 22.677 pt top margin.
 const first=await render(1);
 if(first.width/first.height<1.3)throw new Error("Scanned layout not recognized.");
 const offset=Math.round(first.width*22.677/841.89);
 const crop=(c:HTMLCanvasElement,x:number,y:number,X:number,Y:number)=>{
 const out=document.createElement("canvas");out.width=Math.max(1,Math.round((X-x)*2));out.height=Math.max(1,Math.round((Y-y)*2));out.getContext("2d")!.drawImage(c,x*2,y*2+offset,out.width,out.height,0,0,out.width,out.height);return out;
 };
 const read=async(c:HTMLCanvasElement,x:number,y:number,X:number,Y:number)=>(await worker.recognize(crop(c,x,y,X,Y))).data.text.trim().replace(/\s+/g," ");
 const title=(s:string)=>s.toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu,(_,a:string,b:string)=>a+b.toUpperCase());
 progress("Reading scanned registration form...");
 const heading=await read(first,350,15,980,60);
 if(!/Farmer Registration Form/i.test(heading))throw new Error("Scanned registration form layout not recognized.");
 const name=title(await read(first,375,257,729,282)),farmer=(await read(first,76,163,330,190)).replace(/\D/g,""),mobile=(await read(first,200,404,410,433)).replace(/\D/g,""),address=title(await read(first,224,490,588,517));
 if(!name||farmer.length!==11||!address)throw new Error("Could not read required farmer details.");
 const photo=crop(first,1177,111,1255,211).toDataURL("image/jpeg",.85);
 const lands:{district:string;taluka:string;village:string;survey:string;sub:string;area:string}[]=[];
 // Detect horizontal table borders by the proportion of dark pixels across the table.
 for(let n=1;n<=doc.numPages;n++){
 progress("Reading land details, page "+n+" / "+doc.numPages);
 const c=n===1?first:await render(n),ctx=c.getContext("2d")!,pixels=ctx.getImageData(0,0,c.width,c.height).data;
 const lines:number[]=[];let previous=-10;
 for(let y=offset+(n===1?680*2:0);y<c.height;y++){
 let dark=0,total=0;for(let x=160;x<2500;x+=8){const i=(y*c.width+x)*4;total++;if(pixels[i]<100&&pixels[i+1]<100&&pixels[i+2]<100)dark++}
 if(dark/total>.85){if(y-previous>5)lines.push((y-offset)/2);previous=y}
 }
 for(let i=0;i+1<lines.length;i++){
 const top=lines[i]+3,bottom=lines[i+1]-3;if(bottom-top<30||bottom-top>125)continue;
 const district=title((await read(c,184,top,263,bottom)).replace(/\s+/g,"")),taluka=title(await read(c,269,top,350,bottom)),village=title(await read(c,358,top,429,bottom)),survey=(await read(c,434,top,485,bottom)).replace(/\s/g,""),sub=(await read(c,491,top,545,bottom)).replace(/\s/g,""),area=(await read(c,947,top,1088,bottom)).match(/\d+\.\d+/)?.[0]||"";
 if(district&&taluka&&village&&/^\d+[A-Za-z]?$/.test(survey)&&area)lands.push({district,taluka,village,survey,sub:sub||"*",area});
 }
 }
 if(!lands.length||lands.length>7)throw new Error("Land details could not be read or exceed the current seven-row card capacity. No charge made.");
 return {name,address,mobile:mobile.length===10?mobile:"",farmer,last4:"",photo,lands};
 }finally{await worker.terminate()}
}
