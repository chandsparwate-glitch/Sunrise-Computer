import { redirect } from "next/navigation";
import { portalServer } from "../supabaseServer";
import DashboardClient from "./DashboardClient";
export default async function Dashboard(){
 const supabase=await portalServer();
 const {data:{user},error}=await supabase.auth.getUser();
 if(error||!user)redirect("/portal/login");
 const [p,w,l]=await Promise.all([supabase.from("portal_profiles").select("customer_code,full_name,mobile,account_type").eq("id",user.id).single(),supabase.from("portal_wallets").select("balance_paise").eq("user_id",user.id).single(),supabase.from("portal_wallet_ledger").select("id,reference,kind,amount_paise,balance_after_paise,created_at").eq("user_id",user.id).order("id",{ascending:false}).limit(100)]);
 if(p.error||w.error||!p.data||!w.data)return <main style={{padding:30}}>Account setup is incomplete. Please contact Sunrise support. <a href="/portal">Return to portal</a></main>;
 return <DashboardClient profile={p.data} email={user.email??""} balance={Number(w.data.balance_paise)} ledger={l.data??[]} ledgerError={!!l.error}/>;
}
