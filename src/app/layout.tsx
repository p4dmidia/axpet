import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { Footer } from "@/components/layout/Footer";
import { CarameloWidget } from "@/components/caramelo/CarameloWidget";
import { CookieConsentBanner } from "@/components/legal/CookieConsentBanner";
import { PwaServiceWorkerRegister } from "@/components/pwa/PwaServiceWorkerRegister";
import { PwaInstallBanner } from "@/components/pwa/PwaInstallBanner";
import { GuidedTourWidget } from "@/components/tour/GuidedTourWidget";
import { getAuthUser, getCurrentUserContext } from "@/lib/auth";
import { getRuntimeEnv } from "@/lib/env";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

const baloo2 = Baloo_2({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-baloo2",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AXPET — Rede Social Pet",
  description:
    "Conectando tutores, pets, empresas e serviços em um só lugar! Rede social pet, serviços, agendamentos, loja e Caramelo IA.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "AXPET",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#5B1A7E",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let unreadNotifications = 0;
  let carameloWelcome =
    "Oi! Eu sou o Caramelo IA 🐾 Como posso ajudar você e seu pet hoje?";
  let telepetUrl = "";
  let revistaUrl = "";
  let tourCompleted = true;
  let tourInitialStep = 0;
  let tourInitialPaused = false;

  const supabaseReady = isSupabaseConfigured();

  // Passo 1 (paralelo): valida sessão + lê configurações globais
  const [authUser, settingsRes] = await Promise.all([
    getAuthUser(),
    supabaseReady
      ? createClient()
          .then((sb) =>
            sb
              .from("platform_settings")
              .select("caramelo_welcome_message, telepet_url, revista_url")
              .eq("id", 1)
              .maybeSingle()
          )
          .catch(() => ({ data: null }))
      : Promise.resolve({ data: null }),
  ]);

  if (settingsRes?.data?.caramelo_welcome_message) {
    carameloWelcome = settingsRes.data.caramelo_welcome_message;
  }
  if (settingsRes?.data?.telepet_url) {
    telepetUrl = settingsRes.data.telepet_url;
  }
  if (settingsRes?.data?.revista_url) {
    revistaUrl = settingsRes.data.revista_url;
  }

  // Passo 2 (TUDO em paralelo): perfil/provider + notificações + progresso do tour
  let currentUser = null;
  let tourRole: "tutor" | "provider" | "company" | "admin" = "tutor";

  if (supabaseReady && authUser) {
    try {
      const supabase = await createClient();
      const [ctx, notifRes, tourRowsRes] = await Promise.all([
        getCurrentUserContext(),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", authUser.id)
          .eq("is_read", false),
        supabase
          .from("user_tour_progress")
          .select("*")
          .eq("user_id", authUser.id),
      ]);

      currentUser = ctx;
      tourRole = currentUser?.profile.is_admin
        ? "admin"
        : currentUser?.provider?.type === "company"
        ? "company"
        : currentUser?.provider
        ? "provider"
        : "tutor";
      unreadNotifications = notifRes.count ?? 0;

      const matchingTour = (tourRowsRes.data ?? []).find(
        (t) => t.tour_key === tourRole
      ) as
        | {
            tour_key: string;
            dismissed?: boolean;
            completed_at?: string | null;
            last_step_index?: number | null;
            is_paused?: boolean | null;
          }
        | undefined;
      tourCompleted = Boolean(
        matchingTour?.dismissed || matchingTour?.completed_at
      );
      tourInitialStep = Number(matchingTour?.last_step_index ?? 0) || 0;
      tourInitialPaused = Boolean(matchingTour?.is_paused) && !tourCompleted;
    } catch {
      unreadNotifications = 0;
    }
  }

  const headerUser = currentUser
    ? {
        fullName: currentUser.profile.full_name,
        email: currentUser.profile.email,
        isProvider: currentUser.profile.is_provider || Boolean(currentUser.provider),
        isAdmin: currentUser.profile.is_admin,
        unreadNotifications,
      }
    : null;

  const publicRuntimeEnv = {
    NEXT_PUBLIC_SUPABASE_URL: getRuntimeEnv("NEXT_PUBLIC_SUPABASE_URL") ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      getRuntimeEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") ?? "",
    NEXT_PUBLIC_APP_URL: getRuntimeEnv("NEXT_PUBLIC_APP_URL") ?? "",
  };

  return (
    <html lang="pt-BR" className={`${baloo2.variable} ${nunito.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__AXPET_ENV__=${JSON.stringify(publicRuntimeEnv)};window.__AXPET_PWA_PROMPT__=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__AXPET_PWA_PROMPT__=e;window.dispatchEvent(new Event("axpet:pwa-prompt-ready"));});`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="paw-pattern flex min-h-screen flex-col bg-[#FBF8FD] text-[#2B2B33]"
      >
        <Header
          user={headerUser}
          telepetUrl={telepetUrl}
          revistaUrl={revistaUrl}
        />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileNav />
        <PwaServiceWorkerRegister />
        <PwaInstallBanner />
        {currentUser && (
          <GuidedTourWidget
            userId={currentUser.userId}
            userName={currentUser.profile.full_name}
            tourRole={tourRole}
            alreadyCompleted={tourCompleted}
            initialStepIndex={tourInitialStep}
            initialPaused={tourInitialPaused}
          />
        )}
        <CookieConsentBanner />
        <CarameloWidget
          welcomeMessage={carameloWelcome}
          isLoggedIn={Boolean(currentUser)}
        />
      </body>
    </html>
  );
}
