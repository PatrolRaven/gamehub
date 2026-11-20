import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Регистрация",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Создать аккаунт</h1>
      <p className="mb-8 text-slate-400">
        Достаточно email и пароля. Подтверждение почты и восстановление пароля
        появятся позже — сейчас эти функции не реализованы.
      </p>
      <AuthForm mode="register" />
    </div>
  );
}
