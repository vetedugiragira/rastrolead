import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RastroLead — Prospecção local", template: "%s | RastroLead" },
  description: "Descubra negócios locais, crie sites de demonstração e acompanhe suas oportunidades em um só lugar.",
  icons: { icon: "/brand-icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
