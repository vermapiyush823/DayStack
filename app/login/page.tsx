import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import {
  Layers,
  Briefcase,
  BookOpen,
  Dumbbell,
  Lock,
  Terminal,
} from "lucide-react";
import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface LoginPageProps {
  searchParams: Promise<{
    callbackUrl?: string;
    error?: string;
  }>;
}

async function LoginCardContent({ searchParams }: LoginPageProps) {
  const session = await auth();
  const params = await searchParams;
  const callbackUrl =
    params.callbackUrl && params.callbackUrl.startsWith("/")
      ? params.callbackUrl
      : "/";

  if (session) {
    redirect(callbackUrl);
  }

  const isDev = process.env.NODE_ENV !== "production";
  const isCredentialsError = params.error === "CredentialsSignin";

  return (
    <Card className="border border-[#27272A] bg-[#18181B] text-zinc-100 shadow-2xl">
      <CardHeader className="space-y-1">
        <CardTitle className="text-lg font-medium text-zinc-50">
          Sign in to your stack
        </CardTitle>
        <CardDescription className="text-zinc-400">
          Sync your daily focus, spaced-repetition queue, and training log.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {params.error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {isCredentialsError
              ? "Invalid username or password. Please try again."
              : `Authentication failed (${params.error}). Please verify your OAuth configuration and try again.`}
          </div>
        )}

        {/* Admin Username & Password Sign-In */}
        <form
          action={async (formData: FormData) => {
            "use server";
            try {
              await signIn("admin-credentials", {
                username: formData.get("username"),
                password: formData.get("password"),
                redirectTo: callbackUrl,
              });
            } catch (error) {
              if (error instanceof AuthError) {
                const errUrl = new URL("/login", "http://localhost");
                errUrl.searchParams.set(
                  "error",
                  error.type || "CredentialsSignin"
                );
                if (callbackUrl !== "/") {
                  errUrl.searchParams.set("callbackUrl", callbackUrl);
                }
                redirect(`${errUrl.pathname}${errUrl.search}`);
              }
              throw error;
            }
          }}
          className="space-y-3"
        >
          <div className="space-y-1.5">
            <Label htmlFor="admin-username" className="text-xs text-zinc-400">
              Username
            </Label>
            <Input
              id="admin-username"
              name="username"
              type="text"
              required
              autoComplete="username"
              placeholder="admin"
              className="h-10 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-600"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password" className="text-xs text-zinc-400">
              Password
            </Label>
            <Input
              id="admin-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="h-10 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-600"
            />
          </div>

          <Button
            type="submit"
            className="h-11 w-full gap-2 bg-zinc-50 text-sm font-medium text-zinc-950 hover:bg-zinc-200"
          >
            <Lock className="h-4 w-4" />
            Sign in
          </Button>
        </form>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center">
            <Separator className="bg-[#27272A]" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span className="bg-[#18181B] px-2 font-mono text-zinc-500">
              Or
            </span>
          </div>
        </div>

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: callbackUrl });
          }}
        >
          <Button
            type="submit"
            variant="outline"
            className="h-11 w-full gap-2.5 border-[#27272A] bg-[#09090B] text-sm font-medium text-zinc-200 hover:bg-zinc-900 hover:text-zinc-50"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            Continue with Google
          </Button>
        </form>

        {isDev && (
          <>
            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <Separator className="bg-[#27272A]" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-[#18181B] px-2 font-mono text-zinc-500">
                  Dev Quick Access
                </span>
              </div>
            </div>

            <form
              action={async (formData: FormData) => {
                "use server";
                await signIn("dev-credentials", {
                  email: formData.get("email"),
                  name: formData.get("name"),
                  redirectTo: callbackUrl,
                });
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="dev-name" className="text-xs text-zinc-400">
                    Name
                  </Label>
                  <Input
                    id="dev-name"
                    name="name"
                    defaultValue="DayStack Builder"
                    className="h-9 border-[#27272A] bg-[#09090B] text-xs text-zinc-100 placeholder:text-zinc-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dev-email" className="text-xs text-zinc-400">
                    Email
                  </Label>
                  <Input
                    id="dev-email"
                    name="email"
                    type="email"
                    defaultValue="dev@daystack.local"
                    className="h-9 border-[#27272A] bg-[#09090B] text-xs text-zinc-100 placeholder:text-zinc-600"
                  />
                </div>
              </div>
              <Button
                type="submit"
                variant="outline"
                className="h-10 w-full gap-2 border-[#27272A] bg-[#09090B] text-xs font-mono text-zinc-300 hover:bg-zinc-900 hover:text-zinc-100"
              >
                <Terminal className="h-3.5 w-3.5 text-zinc-400" />
                Sign in locally (Dev Only)
              </Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-4 py-12 text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/4 h-72 w-72 -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center space-y-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#18181B] shadow-sm">
            <Layers className="h-6 w-6 text-zinc-100" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
              DayStack
            </h1>
            <p className="text-sm text-zinc-400">
              Personal command center for Work, Study, and Fitness.
            </p>
          </div>
          <div className="flex items-center gap-4 pt-1 text-xs font-mono text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--pillar-work)]" />
              <Briefcase className="h-3 w-3 text-indigo-400" />
              Work
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--pillar-study)]" />
              <BookOpen className="h-3 w-3 text-emerald-400" />
              Study
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--pillar-fitness)]" />
              <Dumbbell className="h-3 w-3 text-amber-400" />
              Fitness
            </span>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B]" />
          }
        >
          <LoginCardContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
