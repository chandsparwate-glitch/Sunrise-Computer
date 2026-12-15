"use client";
import { PortalLanguageProvider, usePortalLanguage } from "./PortalLanguage";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

const notices = [
  "सनराईज डिजिटल सेवामध्ये आपले स्वागत आहे.",
  "नवीन डिजिटल सेवा लवकरच उपलब्ध होतील.",
  "सेवांविषयी माहितीसाठी व्हॉट्सॲपवर 9673447388 या क्रमांकावर संपर्क करा.",
];

function PortalFrame({ children }: { children: ReactNode }) {
  const {language,setLanguage}=usePortalLanguage();
  const pathname=usePathname();
  const [paused,setPaused]=useState(false);
  return (
    <div className="portal-layout-frame">
      <style>{`
.portal-layout-frame .portal-notice-label{width:240px;flex:0 0 240px;box-sizing:border-box;justify-content:center;transition:width .2s ease,flex-basis .2s ease}
.portal-layout-frame:has(.portal .shell.collapsed) .portal-notice-label{width:76px;flex-basis:76px}
.portal-layout-frame:has(.portal .shell.collapsed) .portal-notice-text{display:none}
@media(min-width:681px) and (max-width:950px){.portal-layout-frame .portal-notice-label{width:190px;flex-basis:190px}}
@media(max-width:680px){.portal-layout-frame .portal-notice-label,.portal-layout-frame:has(.portal .shell.collapsed) .portal-notice-label{width:auto;flex-basis:auto}.portal-layout-frame:has(.portal .shell.collapsed) .portal-notice-text{display:inline}}
.portal-notice-language{display:flex;align-items:center;gap:3px;padding:4px 10px;flex-shrink:0}.portal-notice-language button{font:inherit;border:0;border-radius:6px;background:transparent;padding:5px 9px;color:#163d5a;cursor:pointer}.portal-notice-language button[aria-pressed=true]{background:#163d5a;color:white}@media(max-width:480px){.portal-notice-language{padding:3px;gap:0}.portal-notice-language button{padding:4px;font-size:11px}.portal-layout-frame .portal-notice-text{display:none!important}}
 .portal-ticker{min-width:0;flex:1;overflow:hidden;display:flex;align-items:center;padding:0;white-space:nowrap}.portal-ticker-track{display:flex;flex:none;width:max-content;animation:portal-news-scroll 32s linear infinite;will-change:transform}.portal-ticker-group{display:flex;align-items:center;gap:45px;padding-right:45px;flex:none}.portal-ticker-group span{font-size:13px;white-space:nowrap}.portal-ticker-group strong{color:#176d77;margin-right:5px}.portal-ticker:hover .portal-ticker-track,.portal-ticker-track.paused{animation-play-state:paused}.portal-ticker-control{border:0;background:transparent;color:#163d5a;cursor:pointer;padding:0 8px;flex-shrink:0;font-weight:bold}@keyframes portal-news-scroll{from{transform:translateX(0)}to{transform:translateX(-50%)}}@media(prefers-reduced-motion:reduce){.portal-layout-frame .portal-notice-label{transition:none}.portal-ticker-track{animation:none}.portal-ticker{overflow-x:auto}.portal-ticker-group[aria-hidden=true]{display:none}.portal-ticker-control{display:none}}
`}</style>
      {pathname.startsWith("/portal/dashboard") && (
        <section
          aria-label={language==="mr"?"पोर्टल सूचना":"Portal announcements"}
          style={{
            display: "flex",
            alignItems: "stretch",
            background: "#eef6fc",
            color: "#163d5a",
            borderBottom: "1px solid #c9dce8",
            width: "100%",
            fontFamily: "system-ui, sans-serif",
            fontSize: 13,
          }}
        >
          <div className="portal-notice-label" style={{ display: "flex", alignItems: "center", gap: 7, background: "#163d5a", color: "white", padding: "10px 15px", fontWeight: 700, flexShrink: 0 }}>
            <span aria-hidden="true">🔔</span> <span className="portal-notice-text">नवीन सूचना</span>
          </div>
          <div className="portal-ticker" lang="mr">
            <div className={"portal-ticker-track"+(paused?" paused":"")}>
              {[0,1].map(copy=><div className="portal-ticker-group" key={copy} aria-hidden={copy===1?true:undefined}>{notices.map((notice,index)=><span key={index}><strong>{index+1}.</strong> {notice}</span>)}</div>)}
            </div>
          </div>
          <button type="button" className="portal-ticker-control" onClick={()=>setPaused(v=>!v)} aria-label={paused?"सूचना सुरू करा":"सूचना थांबवा"} title={paused?"सूचना सुरू करा":"सूचना थांबवा"}>{paused?"▶":"Ⅱ"}</button>
          <div className="portal-notice-language" aria-label="Language / भाषा">
            <button type="button" aria-pressed={language==="en"} onClick={()=>setLanguage("en")}>English</button>
            <button type="button" aria-pressed={language==="mr"} onClick={()=>setLanguage("mr")}>मराठी</button>
          </div>
        </section>
      )}
      {children}
    </div>
  );
}

export default function PortalLayout({children}:{children:ReactNode}){return <PortalLanguageProvider><PortalFrame>{children}</PortalFrame></PortalLanguageProvider>}
