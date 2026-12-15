import { redirect } from "next/navigation";
import { portalServer } from "../supabaseServer";
import AdminWallet from "./AdminWallet";
export const dynamic="force-dynamic";
export default async function AdminPage(){
 const db=await portalServer();
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user)redirect("/portal/login");
 const {data:profile}=await db.from("portal_profiles").select("role,full_name").eq("id",user.id).single();
 if(profile?.role!=="admin")redirect("/portal/dashboard");
 return <AdminWallet name={profile.full_name}/>;
}
