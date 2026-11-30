"use client";

import { useActionState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn, type LoginState } from "./actions";

const initialState: LoginState = { error: "" };

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(signIn, initialState);

  return (
    <form action={action} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">อีเมล</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="owner@example.com"
          required
          disabled={!configured || pending}
          className="h-12 rounded-xl border-stone-200 bg-white px-4"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">รหัสผ่าน</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="กรอกรหัสผ่าน"
          required
          disabled={!configured || pending}
          className="h-12 rounded-xl border-stone-200 bg-white px-4"
        />
      </div>
      {state.error ? (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {state.error}
        </p>
      ) : null}
      <Button
        type="submit"
        disabled={!configured || pending}
        className="h-12 w-full rounded-xl bg-rose-600 text-base font-semibold text-white hover:bg-rose-700"
      >
        {pending ? <LoaderCircle className="animate-spin" /> : null}
        เข้าสู่ระบบ
        {!pending ? <ArrowRight className="ml-auto" /> : null}
      </Button>
    </form>
  );
}
