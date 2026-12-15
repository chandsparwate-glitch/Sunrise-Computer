"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
type Language = "en" | "mr";
const Context = createContext<{language:Language;setLanguage:(value:Language)=>void}>({language:"en",setLanguage:()=>{}});
export function PortalLanguageProvider({children}:{children:ReactNode}){
 const [language,setValue]=useState<Language>("en");
 useEffect(()=>{try{if(localStorage.getItem("sunrise-portal-language")==="mr")setValue("mr")}catch{}},[]);
 function setLanguage(value:Language){setValue(value);try{localStorage.setItem("sunrise-portal-language",value)}catch{}}
 return <Context.Provider value={{language,setLanguage}}><div lang={language}>{children}</div></Context.Provider>;
}
export function usePortalLanguage(){return useContext(Context)}
