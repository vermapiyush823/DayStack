import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/QueryProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "DayStack",
    template: "%s · DayStack",
  },
  description:
    "Ultra-mobile daily command center for Today, Prep, Gym, and Work.",
  applicationName: "DayStack",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DayStack",
  },
  icons: {
    icon: "/icons/icon-192x192.png",
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable} h-[100dvh] overflow-hidden antialiased`}
    >
      <body className="h-[100dvh] overflow-hidden overscroll-y-none bg-[#09090B] text-zinc-100 flex flex-col">
        <QueryProvider>
          {children}
          <Toaster
            position="top-center"
            theme="dark"
            richColors
            toastOptions={{
              className:
                "border border-[#27272A] bg-[#18181B] text-zinc-100 shadow-xl",
            }}
          />
        </QueryProvider>
      </body>
    </html>
  );
}
