"use server";

import { signIn, signOut } from "@/auth";

export async function connectGmail() {
  await signIn("google", { redirectTo: "/scan" });
}

export async function disconnect() {
  await signOut({ redirectTo: "/" });
}
