"use server"

import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  verifyAdminPassword,
} from "@/lib/auth/session"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export type LoginFormState = { error?: string }

export async function loginAction(
  _prev: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const password = formData.get("password")
  if (typeof password !== "string" || password.length === 0) {
    return { error: "Password required" }
  }

  if (!verifyAdminPassword(password)) {
    // Same generic message — don't reveal whether the password exists
    return { error: "Invalid password" }
  }

  const token = await createSessionToken()
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  })

  const redirectTo = formData.get("redirect_to")
  const safeRedirect =
    typeof redirectTo === "string" && redirectTo.startsWith("/admin")
      ? (redirectTo as "/admin/models")
      : ("/admin/models" as const)
  redirect(safeRedirect)
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(SESSION_COOKIE_NAME)
  redirect("/admin/login")
}
