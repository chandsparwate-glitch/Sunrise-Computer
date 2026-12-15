export function supportUrl(language: "en" | "mr") {
 const message = language === "mr" ? "नमस्कार, मला सनराईज डिजिटल सेवा पोर्टल आणि उपलब्ध सेवांविषयी माहिती हवी आहे." : "Hello, I would like to know more about Sunrise Digital Seva Portal and its available services.";
 return "https://wa.me/919673447388?text=" + encodeURIComponent(message);
}
