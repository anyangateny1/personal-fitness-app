import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { env, getServerEnv } from "@/lib/env";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: env.NEXT_PUBLIC_APP_NAME,
  description:
    "Private, mobile-first personal gym tracker for workout logging, structured training programs, and strength analytics.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: env.NEXT_PUBLIC_APP_NAME,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const serverEnv = getServerEnv();

  return (
    <html lang="en" className={geistSans.variable} suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AppShell
            authConfig={{
              backendUrl: serverEnv.AMPLIFY_BACKEND_URL,
              publishableKey: serverEnv.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
            }}
          >
            {children}
          </AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
