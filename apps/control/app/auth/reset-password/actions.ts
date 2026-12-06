"use server";

import { redirect } from "next/navigation";

export async function updateRecoveredPassword() {
  redirect("/login?fout=herstel");
}
