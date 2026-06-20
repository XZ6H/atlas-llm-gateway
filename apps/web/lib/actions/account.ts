"use server"

import { endSession, startSession } from "@/lib/auth/user-session"
import { createUser, getUserByEmail } from "@/lib/db/users"
import { hashPassword, verifyPassword } from "@/lib/gateway/crypto"
import { LoginSchema, SignupSchema } from "@/lib/schemas/account"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { redirect } from "next/navigation"

export type AuthFormState = { error?: string }

export async function signupAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = SignupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) {
    return { error: "Enter a valid email and a password of at least 8 characters." }
  }
  const db = getDb() as unknown as AnyPgDb
  if (await getUserByEmail(db, parsed.data.email)) {
    return { error: "An account with that email already exists. Try logging in." }
  }
  const user = await createUser(db, {
    email: parsed.data.email,
    passwordHash: hashPassword(parsed.data.password),
  })
  await startSession(user.id)
  redirect("/dashboard")
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })
  if (!parsed.success) return { error: "Invalid email or password." }

  const db = getDb() as unknown as AnyPgDb
  const user = await getUserByEmail(db, parsed.data.email)
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return { error: "Invalid email or password." }
  }
  await startSession(user.id)
  redirect("/dashboard")
}

export async function logoutAction(): Promise<void> {
  await endSession()
  redirect("/")
}
