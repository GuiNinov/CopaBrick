import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/session";

export default async function CadastroPage() {
  const user = await getCurrentUser();
  if (user) redirect("/jogos");
  return <AuthForm mode="register" />;
}
