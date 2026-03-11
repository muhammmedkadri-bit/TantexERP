import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Dock } from "@/components/ui/dock";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Tantex ERP | Modern Ön Muhasebe",
  description: "İşletmenizi modern ve güvenli bir şekilde yönetin.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-background`} suppressHydrationWarning>
        <div className="w-full h-screen flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="container mx-auto p-4 md:p-5 lg:p-6 pb-32 md:pb-40 w-full max-w-none">
              {children}
            </div>
          </main>
        </div>
        <Dock />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
