import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth/session";
import { LoginForm } from "./LoginForm";

export default async function AdminHome() {
  if (await isAdminAuthenticated()) {
    redirect("/admin/sync");
  }
  return <LoginForm />;
}
