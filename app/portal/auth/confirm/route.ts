import { NextRequest, NextResponse } from "next/server";
import { portalServer } from "../../supabaseServer";
export async function GET(request:NextRequest){
 const token_hash=request.nextUrl.searchParams.get("token_hash");
 const code=request.nextUrl.searchParams.get("code");
 const client=await portalServer();
 const result=token_hash?await client.auth.verifyOtp({token_hash,type:"email"}):code?await client.auth.exchangeCodeForSession(code):null;
 return NextResponse.redirect(new URL(result&&!result.error?"/portal/dashboard":"/portal/login?confirmation=failed",request.url));
}
