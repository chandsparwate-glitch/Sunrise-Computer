import FarmerCard from "../../dashboard/FarmerCard";
export default async function CardPrintPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return <main style={{maxWidth:1200,margin:"24px auto",padding:"16px"}}><FarmerCard previewId={id}/></main>;
}
