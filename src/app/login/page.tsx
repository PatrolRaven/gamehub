import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";

export const metadata: Metadata = {
  title: "Вход",
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Вход в аккаунт</h1>
      <p className="mb-8 text-slate-400">
        Аккаунт нужен только для будущих облачных функций. Избранное и
        библиотека по-прежнему хранятся в этом браузере.
      </p>
      <AuthForm mode="login" />
    </div>
  );
}
