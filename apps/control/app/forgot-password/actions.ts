"use server";

import { redirect } from "next/navigation";

export async function requestPasswordReset() {
  redirect("/login?fout=herstel");
}
