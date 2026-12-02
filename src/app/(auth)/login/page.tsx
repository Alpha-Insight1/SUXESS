"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Full-bleed background photo */}
      <Image
        src="/login-bg.jpg"
        alt="Suxess Schools students"
        fill
        priority
        quality={85}
        className="object-cover object-center"
        sizes="100vw"
      />

      {/* Brand green + dark overlay for contrast and professionalism */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-emerald-950/80 via-green-900/70 to-slate-900/75"
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_transparent_0%,_rgba(0,0,0,0.35)_100%)]"
        aria-hidden
      />

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 py-10 flex flex-col lg:flex-row items-center justify-center gap-10 lg:gap-16">
        {/* Brand panel — desktop */}
        <div className="hidden lg:flex flex-col text-white max-w-md">
          <Image
            src="/logo.png"
            alt="Suxess Schools"
            width={96}
            height={96}
            className="rounded-full bg-white/95 p-1.5 object-contain shadow-lg mb-6"
            priority
          />
          <h1 className="text-4xl font-bold tracking-tight drop-shadow-sm">
            Suxess Fees
          </h1>
          <p className="mt-3 text-lg text-green-100/95 leading-relaxed">
            Secure access for directors and campus secretaries. Track fees,
            attendance, and operations across all branches.
          </p>
          <p className="mt-6 text-sm text-green-200/80">
            Suxess Schools · Arepo · Ofada Mowe
          </p>
        </div>

        {/* Login card */}
        <div className="w-full max-w-md">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl shadow-black/30 border border-white/40 p-8">
            {/* Mobile logo */}
            <div className="flex flex-col items-center mb-8 lg:items-start">
              <Image
                src="/logo.png"
                alt="Suxess Schools"
                width={88}
                height={88}
                className="mb-3 object-contain lg:hidden"
                priority
              />
              <h1 className="text-2xl font-bold text-brand-green lg:hidden">
                Suxess Fees
              </h1>
              <h2 className="hidden lg:block text-xl font-semibold text-gray-900">
                Sign in
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Admin &amp; secretary login
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {error && (
                <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-100">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-brand-green focus:border-transparent outline-none transition"
                  placeholder="admin@suxess.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-brand-green focus:border-transparent outline-none transition"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-green hover:bg-brand-dark text-white font-medium py-2.5 rounded-lg transition disabled:opacity-60 shadow-md shadow-green-900/20"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="text-center text-xs text-gray-400 mt-8">
              Built by{" "}
              <span className="font-semibold text-gray-600">Alpha Insight</span>
            </p>
            <p className="text-center text-xs text-gray-400 mt-2 lg:hidden">
              Suxess Schools · Arepo · Ofada Mowe
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
