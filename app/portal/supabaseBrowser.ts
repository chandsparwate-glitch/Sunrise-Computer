"use client";
import { createBrowserClient } from "@supabase/ssr";
export function portalBrowser(){
 return createBrowserClient(process.env.NEXT_PUBLIC_PORTAL_SUPABASE_URL!,process.env.NEXT_PUBLIC_PORTAL_SUPABASE_PUBLISHABLE_KEY!);
}
