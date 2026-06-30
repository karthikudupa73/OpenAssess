import { AnimatedBackground } from "@/components/AnimatedBackground";
import { LoginForm } from "@/components/login-form";

export default function Home() {
  return (
    <div className="relative min-h-screen min-h-dvh w-full overflow-x-hidden">
      <AnimatedBackground />

      <main className="relative z-10 flex min-h-screen min-h-dvh w-full items-center justify-center px-4 py-10 sm:px-6">
        <LoginForm />
      </main>
    </div>
  );
}
