import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { isAdminRole } from "@/lib/roles";

export default async function Home() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  if (isAdminRole(session.user.role)) {
    redirect("/admin");
  }

  redirect("/my-reports");
}