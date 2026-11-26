import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SparkdProvider } from "@/lib/store";
import { AppShell } from "@/components/shell";
import "./globals.css";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
  title: "Sparkd — secret list, mutual spark",
  description:
    "Verify your Instagram in 10 seconds. Secretly list up to 3 handles. Unlock a First Date Pass only if both pick each other.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${font.variable} font-sans`}>
        <SparkdProvider>
          <AppShell>{children}</AppShell>
        </SparkdProvider>
      </body>
    </html>
  );
}
