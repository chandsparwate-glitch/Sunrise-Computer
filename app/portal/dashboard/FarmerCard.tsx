"use client";
import {useState,useEffect,useRef} from "react";
import {portalBrowser} from "../supabaseBrowser";
import {readFarmerPdf} from "./readFarmerPdf";
import styles from "./farmer-card.module.css";
type Land={district:string;taluka:string;village:string;survey:string;sub:string;area:string};
const titleCase=(value:string)=>value.toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu,(_,prefix:string,letter:string)=>prefix+letter.toUpperCase());
const blank=()=>({district:"",taluka:"",village:"",survey:"",sub:"",area:""});
type Snapshot={name:string;address:string;mobile:string;last4:string;farmer:string;photo:string;lands:Land[]};
type History={id:string;created_at:string;status:"pending"|"approved";card:Snapshot};
const states=["Maharashtra","Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu","Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"];
export default function FarmerCard({previewId}:{previewId?:string}={}){
 const [mode,setMode]=useState<"pdf"|"auto">("auto"),[name,setName]=useState(""),[address,setAddress]=useState(""),[mobile,setMobile]=useState(""),[aadhaar,setAadhaar]=useState(""),[farmer,setFarmer]=useState(""),[photo,setPhoto]=useState(""),[pdf,setPdf]=useState(""),[lands,setLands]=useState<Land[]>([blank()]);
 const [printAadhaar,setPrintAadhaar]=useState(false);
 const [autoAadhaar,setAutoAadhaar]=useState(""),[state,setState]=useState("Maharashtra"),[lang,setLang]=useState("English");
 const [history,setHistory]=useState<History[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[last4,setLast4]=useState(""),[loaded,setLoaded]=useState(false);
 const [page,setPage]=useState(0),[more,setMore]=useState(false);
 const [wallet,setWallet]=useState<number|null>(null);
 const [client]=useState(()=>portalBrowser());
 async function refresh(){const {data,error}=await client.from("portal_farmer_cards").select("id,created_at,status,card").order("created_at",{ascending:false}).order("id",{ascending:false}).range(page*10,Math.min(49,page*10+10));if(error){setMessage("History unavailable: "+error.message);return}setMore(page<4&&(data||[]).length>10);setHistory((data||[]).slice(0,10) as History[])}
 useEffect(()=>{if(!previewId)void refresh()},[client,page,previewId]);
 async function refreshStats(){
 const {data:{user}}=await client.auth.getUser();if(!user)return;
 const w=await client.from("portal_wallets").select("balance_paise").eq("user_id",user.id).maybeSingle();
 setWallet(w.error||!w.data?null:Number(w.data.balance_paise));
 }
 useEffect(()=>{if(previewId)return;void refreshStats();const timer=setInterval(()=>void refreshStats(),15000);return()=>clearInterval(timer)},[client,previewId]);
 useEffect(()=>{if(!previewId)return;let active=true;setMessage("Loading card…");void (async()=>{try{const {data:{user}}=await client.auth.getUser();if(!user)throw new Error("Please sign in to view this card.");const {data,error}=await client.from("portal_farmer_cards").select("id,created_at,status,card").eq("id",previewId).eq("user_id",user.id).eq("status","approved").single();if(error||!data)throw new Error("Card not found or access denied.");if(active)openCard(data as History)}catch(e){if(active)setMessage(e instanceof Error?e.message:"Unable to open card.")}})();return()=>{active=false}},[client,previewId]);
 const processing=useRef(false);
 const designs=[{name:"Classic Green",color:"#245b40",className:styles.classic},{name:"Royal Blue",color:"#174976",className:styles.royal},{name:"Harvest Gold",color:"#92621d",className:styles.harvest},{name:"Earth Brown",color:"#704536",className:styles.earth},{name:"Modern Teal",color:"#116b69",className:styles.teal}];
 const previewRef=useRef<HTMLDivElement>(null);
 const [pdfBusy,setPdfBusy]=useState(false);
 const [design,setDesign]=useState(0);
 const [sideView,setSideView]=useState<"both"|"front"|"back">("both");
 useEffect(()=>{if(!previewId&&mode==="pdf"&&loaded&&!busy)previewRef.current?.scrollIntoView({behavior:"smooth",block:"start"})},[mode,loaded,busy]);
 async function captureCards(){
 if(!previewRef.current)throw new Error("Card preview not ready.");
 const {toPng}=await import("html-to-image");
 const cards=Array.from(previewRef.current.querySelectorAll<HTMLElement>("."+styles.card));
 if(cards.length!==2)throw new Error("Card preview not ready.");
 await document.fonts.ready;
 return Promise.all(cards.map(card=>toPng(card,{pixelRatio:3,backgroundColor:"#fffdf5"})));
 }
 async function downloadCard(){
 if(!loaded||busy||pdfBusy)return;
 setPdfBusy(true);try{
 const [images,{jsPDF}]=await Promise.all([captureCards(),import("jspdf")]);
 const pdf=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
 for(let side=0;side<2;side++){
 pdf.addImage(images[side],"PNG",12+side*91.6,10,85.6,53.98,side===0?"front":"back");
 }
 pdf.save("Farmer-Card-A4.pdf");
 }catch(e){setMessage(e instanceof Error?e.message:"PDF download failed.");}finally{setPdfBusy(false)}
 }
 function printCard(side:"both"|"front"|"back"="both"){
 if(!loaded||busy||pdfBusy||!previewRef.current)return;
 const cards=Array.from(previewRef.current.querySelectorAll<HTMLElement>("."+styles.card));
 if(cards.length!==2){setMessage("Card preview not ready.");return}
 const frame=document.createElement("iframe");frame.style.cssText="position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0";document.body.appendChild(frame);
 const win=frame.contentWindow;
 if(!win){frame.remove();setMessage("Print unavailable.");return}
 const cleanup=()=>frame.remove();
 win.addEventListener("afterprint",cleanup,{once:true});
 try{
 win.document.title="Farmer Card Print";
 const style=win.document.createElement("style");
 style.textContent="@page{size:A4 portrait;margin:0}html,body{margin:0;padding:0;background:white}body{box-sizing:border-box;width:210mm;padding:10mm 12mm;print-color-adjust:exact;-webkit-print-color-adjust:exact}.sheet{display:flex;gap:6mm;break-inside:avoid}.slot{position:relative;width:85.6mm;height:53.98mm;overflow:hidden;flex:none}.slot *{print-color-adjust:exact;-webkit-print-color-adjust:exact}";
 if(side!=="both")style.textContent+="@page{size:85.6mm 53.98mm;margin:0}body{width:85.6mm;padding:0}.sheet{gap:0}";
 win.document.head.appendChild(style);
 const sheet=win.document.createElement("div");sheet.className="sheet";win.document.body.replaceChildren(sheet);
 for(const source of (side==="both"?cards:[cards[side==="front"?0:1]])){
 const slot=win.document.createElement("div");slot.className="slot";sheet.appendChild(slot);
 const clone=source.cloneNode(true) as HTMLElement;
 const originals=[source,...Array.from(source.querySelectorAll<HTMLElement>("*"))];
 const copies=[clone,...Array.from(clone.querySelectorAll<HTMLElement>("*"))];
 originals.forEach((el,i)=>{const c=getComputedStyle(el);for(let j=0;j<c.length;j++){const key=c[j];copies[i].style.setProperty(key,c.getPropertyValue(key))}});
 // Foreground image bands keep their color even when browser background graphics are off.
 const color=designs[design].color;
 const tile=win.document.createElement("canvas");tile.width=4;tile.height=4;const ctx=tile.getContext("2d");
 if(ctx){ctx.fillStyle=color;ctx.fillRect(0,0,4,4);const uri=tile.toDataURL("image/png");
 for(const selector of ["."+styles.band,"."+styles.foot,"."+styles.backFoot,"th"]){
 const nodes=Array.from(clone.querySelectorAll<HTMLElement>(selector));
 for(const el of nodes){el.style.setProperty("position","relative");el.style.setProperty("isolation","isolate");el.style.setProperty("background","none");
 const layer=win.document.createElement("img");layer.src=uri;layer.alt="";layer.setAttribute("aria-hidden","true");layer.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:fill;z-index:-1;pointer-events:none;print-color-adjust:exact;-webkit-print-color-adjust:exact";el.prepend(layer);
 }}
 }
 copies.forEach(el=>{el.style.setProperty("print-color-adjust","exact","important");el.style.setProperty("-webkit-print-color-adjust","exact","important")});
 const rect=source.getBoundingClientRect(),scale=85.6*96/25.4/rect.width;
 clone.style.setProperty("position","absolute");clone.style.setProperty("left","0");clone.style.setProperty("top","0");clone.style.setProperty("margin","0");clone.style.setProperty("width",rect.width+"px");clone.style.setProperty("height",rect.height+"px");clone.style.setProperty("box-sizing","border-box");clone.style.setProperty("transform-origin","top left");clone.style.setProperty("transform","scale("+scale+")");clone.style.setProperty("box-shadow","none");slot.appendChild(clone);
 }
 const images=Array.from(sheet.querySelectorAll("img"));
 Promise.race([Promise.all(images.map(img=>img.decode().catch(()=>{}))),new Promise(resolve=>setTimeout(resolve,1500))]).then(()=>{if(frame.isConnected){win.focus();win.print()}});
 }catch(e){cleanup();setMessage(e instanceof Error?e.message:"Print preparation failed.");}
 }

 const [reviewHash,setReviewHash]=useState("");
 async function uploadPaid(file:File|undefined){
 if(!file||processing.current)return;
 if((file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf"))||file.size>15*1024*1024){setMessage("Choose a PDF under 15 MB.");return}
 processing.current=true;setPrintAadhaar(false);setReviewHash("");setBusy(true);setLoaded(false);setName("");setAddress("");setFarmer("");setMobile("");setAadhaar("");setLast4("");setPhoto("");setLands([blank()]);setMessage("Reading PDF…");
 try{
 const result=await readFarmerPdf(file,setMessage);const {hash,card}=result;const extracted="aadhaar" in result?result.aadhaar||"": "";setAadhaar(extracted);setName(card.name);setAddress(card.address);setFarmer(card.farmer);setMobile(card.mobile);setLast4(card.last4);setPhoto(card.photo);setLands(card.lands);if("review" in result&&result.review){setReviewHash(hash);setMessage("Ready to review");return}setMessage("Saving card…");
 const {data:id,error}=await client.rpc("portal_buy_farmer_pdf",{p_hash:hash,p_card:card});if(error)throw new Error(error.message);
 const {data,error:readError}=await client.from("portal_farmer_cards").select("id,created_at,status,card").eq("id",id).single();
 if(readError||!data)throw new Error("Card saved. Reopen from history.");
 openCard(data as History);setAadhaar(extracted);setMessage("Card ready");
 if(page!==0)setPage(0);else await refresh();await refreshStats();
 }catch(e){setMessage(e instanceof Error?e.message:"Unable to process PDF.");}finally{processing.current=false;setBusy(false)}
 }
 async function confirmScan(){
 if(!reviewHash||processing.current)return;
 if(aadhaar.length!==0&&aadhaar.length!==12){setMessage("Enter exactly 12 Aadhaar digits or leave blank.");return}
 if(!name.trim()||!address.trim()||!/^\d{11}$/.test(farmer.trim())){setMessage("Check name, address and 11-digit Farmer ID.");return}
 const missing=lands.findIndex(l=>!l.district.trim()||!l.taluka.trim()||!l.village.trim()||!l.survey.trim()||!l.area.trim());
 if(missing>=0){setMessage("Complete land details in row "+(missing+1)+".");return}
 processing.current=true;setBusy(true);
 try{const card:Snapshot={name,address,mobile,farmer,last4:aadhaar.length===12?aadhaar.slice(-4):last4,photo,lands};const {data:id,error}=await client.rpc("portal_buy_farmer_pdf",{p_hash:reviewHash,p_card:card});if(error)throw new Error(error.message);const {data,error:re}=await client.from("portal_farmer_cards").select("id,created_at,status,card").eq("id",id).single();if(re||!data)throw new Error("Card saved. Reopen from history.");setReviewHash("");openCard(data as History);if(aadhaar.length===12){setAadhaar(aadhaar);}setMessage("Card ready.");if(page!==0)setPage(0);else await refresh();await refreshStats()}catch(e){setMessage(e instanceof Error?e.message:"Unable to save card.")}finally{processing.current=false;setBusy(false)}
 }
 function openCard(h:History){if(previewId)setPrintAadhaar(false);const c=h.card;setMode("pdf");setPdf("");setName(c.name);setAddress(c.address);setMobile(c.mobile);setAadhaar("");setLast4(c.last4);setFarmer(c.farmer);setPhoto(c.photo);setLands(c.lands);setLoaded(true);setMessage("");}
 const photoRef=useRef(""),pdfRef=useRef("");
 useEffect(()=>()=>{if(photoRef.current)URL.revokeObjectURL(photoRef.current);if(pdfRef.current)URL.revokeObjectURL(pdfRef.current)},[]);
 function attach(file:File|undefined,kind:"photo"|"pdf"){if(!file)return;if(kind==="photo"&&!["image/png","image/jpeg","image/webp"].includes(file.type))return;if(kind==="pdf"&&(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf")))return;if(file.size>15*1024*1024)return;const ref=kind==="photo"?photoRef:pdfRef;if(ref.current)URL.revokeObjectURL(ref.current);ref.current=URL.createObjectURL(file);if(kind==="photo")setPhoto(ref.current);else setPdf(ref.current)}
 function editLand(i:number,k:keyof Land,v:string){setLands(old=>old.map((x,j)=>j===i?{...x,[k]:v}:x))}
 const canPrintAadhaar=aadhaar.length===12&&(!last4||aadhaar.endsWith(last4));
 const shown=printAadhaar&&canPrintAadhaar?(aadhaar.replace(/(\d{4})(?=\d)/g,"$1 ")):(last4?"XXXX XXXX "+last4:aadhaar.length===12?"XXXX XXXX "+aadhaar.slice(-4):"—");
 return <section className={styles.root+(previewId?" "+styles.studio:"")}>{previewId&&!loaded&&<div className={styles.editor} role="status">{message||"Loading card…"}</div>}{!previewId&&<><div className={styles.topRow}><div className={styles.stats}><div><span>Wallet Balance</span><strong>{wallet===null?"—":new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(wallet/100)}</strong></div></div><div className={styles.options}><button className={mode==="auto"?styles.active:""} onClick={()=>setMode("auto")}>Aadhaar Fetch <strong>₹25</strong><small>Coming soon</small></button><button className={mode==="pdf"?styles.active:""} onClick={()=>setMode("pdf")}>Upload PDF <strong>₹10</strong><small>Automatic card preparation</small></button></div></div>
 {mode==="auto"?<div className={styles.editor}><div className={styles.autoFields}><label>Aadhaar No.<input inputMode="numeric" maxLength={12} value={autoAadhaar} onChange={e=>setAutoAadhaar(e.target.value.replace(/\D/g,""))} autoComplete="off"/></label><label>State<select value={state} onChange={e=>setState(e.target.value)}>{states.map(x=><option key={x}>{x}</option>)}</select></label><label>Language<select value={lang} onChange={e=>setLang(e.target.value)}>{["English","Marathi","Hindi"].map(x=><option key={x}>{x}</option>)}</select></label><button type="button" className={styles.submitFetch} disabled={autoAadhaar.length!==12} onClick={()=>setMessage("Aadhaar Fetch coming soon. No charge collected.")}>Submit ₹25</button></div></div>:<div className={styles.editor}><div className={styles.uploadHeading}><h3>Farmer Details</h3><input aria-label="Farmer PDF" type="file" accept="application/pdf" disabled={busy} onChange={e=>{void uploadPaid(e.target.files?.[0]);e.target.value=""}}/><span className={styles.inlineStatus} role="status" aria-live="polite">{busy?"⏳ ":""}{message}</span></div>{pdf&&<a href={pdf} target="_blank" rel="noopener noreferrer">Open source PDF in new tab</a>}<section className={styles.detailPartition}><h3>Personal Details</h3><div className={styles.personalLayout}><div className={styles.fields}>
 <label>Full Name (English)<input maxLength={70} readOnly={!reviewHash} value={name} onChange={e=>setName(titleCase(e.target.value))}/></label><label>Farmer ID<input maxLength={24} readOnly={!reviewHash} value={farmer} onChange={e=>setFarmer(e.target.value)}/></label><label className={styles.addressField}>Address (English)<textarea maxLength={150} readOnly={!reviewHash} value={address} onChange={e=>setAddress(titleCase(e.target.value))}/></label><div className={styles.aadhaarField}><label>Aadhaar No. (optional)<input inputMode="numeric" maxLength={12} autoComplete="off" placeholder={last4?"XXXX XXXX "+last4:"Enter Aadhaar if available"} value={aadhaar} onChange={e=>{setPrintAadhaar(false);if(reviewHash)setLast4("");setAadhaar(e.target.value.replace(/\D/g,"").slice(0,12))}}/></label><label className={styles.check}><input type="checkbox" checked={printAadhaar&&canPrintAadhaar} disabled={!canPrintAadhaar||busy||pdfBusy} onChange={e=>setPrintAadhaar(e.target.checked)}/> Print full Aadhaar with farmer consent</label></div><label>Mobile No.<input inputMode="numeric" maxLength={10} value={mobile} onChange={e=>setMobile(e.target.value.replace(/\D/g,""))}/></label></div><label className={styles.personalPhoto}>Photo{photo?<img src={photo} alt="Extracted farmer photo" style={{width:105,height:135,objectFit:"cover"}}/>:<span>—</span>}</label></div></section>

 <section className={styles.detailPartition}><h3>Land Details</h3><div className={styles.landEdit}>{lands.map((l,i)=><div key={i}>{(["district","taluka","village","survey","sub","area"] as const).map((k,j)=><label key={k}>{["District","Taluka","Village","Survey","Sub Survey","Area (Ha)"][j]}<input maxLength={["district","taluka","village"].includes(k)?24:14} readOnly={!reviewHash} value={l[k]} onChange={e=>editLand(i,k,["district","taluka","village"].includes(k)?titleCase(e.target.value):e.target.value)}/></label>)}<button disabled={!reviewHash||lands.length===1} onClick={()=>setLands(old=>old.filter((_,j)=>j!==i))}>×</button><button type="button" aria-label="Add land row" disabled={!reviewHash||lands.length>=7} onClick={()=>setLands(old=>[...old.slice(0,i+1),blank(),...old.slice(i+1)])}>+</button></div>)}</div>{reviewHash&&<button type="button" className={styles.confirmPay} disabled={busy} onClick={confirmScan}>{busy?"Processing…":"Confirm Details & Pay ₹10"}</button>}{reviewHash&&message&&message!=="Ready to review"&&<p role="status">{message}</p>}</section></div>}
 </>}{mode==="pdf"&&loaded&&<section className={styles.resultPanel}><div className={styles.resultHeading}><h3>{previewId?"Smart Card Print Studio":"Card Preview"}</h3><div className={styles.actions}><button className={styles.print} disabled={pdfBusy||busy} onClick={downloadCard}>{pdfBusy?"Preparing PDF…":"Download PDF"}</button><button disabled={pdfBusy||busy} onClick={()=>printCard()}>Normal Print (A4)</button></div></div>{previewId&&<div className={styles.pvcActions}><strong>PVC Smart Card · 85.6 × 53.98 mm</strong><button onClick={()=>setSideView("both")}>Both Sides</button><button onClick={()=>setSideView("front")}>Front Side</button><button onClick={()=>setSideView("back")}>Back Side</button><button className={styles.print} onClick={()=>printCard("front")}>PVC Print Front</button><button className={styles.print} onClick={()=>printCard("back")}>PVC Print Back</button></div>}{previewId&&message&&<p role="status">{message}</p>}<div className={styles.designPicker} aria-label="Select card design">{designs.map((d,i)=><button type="button" key={d.name} disabled={pdfBusy||busy} aria-pressed={design===i} className={design===i?styles.selectedDesign:""} onClick={()=>setDesign(i)}><span className={styles.designSwatch} style={{background:d.color}}/><span>{d.name}</span></button>)}</div><div ref={previewRef} className={styles.preview+" "+designs[design].className+" "+(sideView==="front"?styles.frontOnly:sideView==="back"?styles.backOnly:"")}><div className={styles.card}><div className={styles.band}><span className={styles.mark} aria-hidden="true">🌾</span><div><b>FARMER ID</b><small>For Information Only</small></div><b className={styles.smart}>SMART CARD</b></div><div className={styles.front}><div className={styles.photo}>{photo?<img src={photo} alt="Farmer photo"/>:"PHOTO"}</div><div className={styles.details}><label>FULL NAME</label><b>{name||"Sample Farmer Name"}</b><label>ADDRESS</label><span>{address||"Village, Taluka, District, State"}</span><div className={styles.pair}><div><label>MOBILE NO.</label><b>{mobile||"—"}</b></div><div><label>AADHAAR NO.</label><b>{shown}</b></div></div><label>FARMER ID NO.</label><b className={styles.id}>{farmer||"—"}</b></div></div><div className={styles.fieldsArt}/><div className={styles.foot}/></div>
 <div className={styles.card}><div className={styles.band}><span className={styles.mark} aria-hidden="true">🌾</span><div><b>FARMER ID</b><small>For Information Only</small></div><b className={styles.smart}>SMART CARD</b></div><div className={styles.back}><h4>LAND DETAILS</h4><table><thead><tr>{["District","Taluka","Village","Survey","Sub Survey","Area (Ha)"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{lands.map((l,i)=><tr key={i}>{[l.district,l.taluka,l.village,l.survey,l.sub,l.area].map((v,j)=><td key={j}>{v.trim()||(j===4?"*":"—")}</td>)}</tr>)}</tbody></table></div><div className={styles.fieldsArt}/><div className={styles.backFoot}>केवळ माहितीसाठी • शासकीय ओळखपत्र किंवा जमीन मालकीचा पुरावा नाही.</div></div></div></section>}
 {!previewId&&<>{mode==="pdf"&&<div className={styles.editor}><p>New PDF: ₹10. Upload only with the farmer’s permission. Missing mobile number can be entered manually for printing.</p></div>}
 <div className={styles.editor}><h3>Recent 50 Cards</h3><p>Approved means card preparation completed by the operator, not government approval.</p>{mode==="auto"&&message&&<p role="status">{message}</p>}<div className={styles.history}><table><thead><tr>{["Farmer Name","Date / Time","Status","Action"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{h.card.name}</td><td>{new Date(h.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</td><td><span className={h.status==="approved"?styles.approved:styles.pending}>{h.status==="approved"?"Approved":"Pending"}</span></td><td><button disabled={busy||h.status!=="approved"} onClick={()=>window.open("/portal/farmer-card/"+encodeURIComponent(h.id),"_blank","noopener,noreferrer")}>Open / Download</button></td></tr>)}</tbody></table>{!history.length&&<p>No saved cards on this page.</p>}</div><div className={styles.actions}><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page+1} of up to 5</span><button disabled={!more} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
 </>} </section>
}
