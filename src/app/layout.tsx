import type { Metadata } from "next";
import localFont from "next/font/local";
import ThemeToggle from "@/components/layout/ThemeToggle";
import "./globals.css";

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Canchas Miravalle",
  description: "Propuesta de agenda y reservas de canchas para el Colegio Miravalle, en Cartago.",
  icons: { icon: "/miravalle-mark.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-CR" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            const preference = localStorage.getItem('miravalle-theme');
            if (preference === 'light' || preference === 'dark') document.documentElement.dataset.theme = preference;
          } catch {}
        ` }} />
      </head>
      <body className="antialiased">
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}
