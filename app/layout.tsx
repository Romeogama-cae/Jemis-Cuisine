import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Playfair_Display } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/AuthContext';
import { LanguageProvider } from '@/components/LanguageContext';
import { CustomerAuthProvider } from '@/components/CustomerAuthContext';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-playfair',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: "Jemi's Cuisine — Restaurant-Lounge Asiatique & Fusion à Kinshasa",
  description:
    "Jemi's Cuisine à la Galerie La Fontaine (Gombe, Kinshasa) : cuisine asiatique et fusion, sushis, plats végétariens, cocktails, réservations, commandes et espace d’administration.",
  openGraph: {
    title: "Jemi's Cuisine — Restaurant-Lounge Asiatique & Fusion à Kinshasa",
    description:
      "Jemi's Cuisine à la Galerie La Fontaine (Gombe, Kinshasa) : cuisine asiatique et fusion, sushis, plats végétariens, cocktails, réservations et commandes.",
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Jemi's Cuisine — Restaurant-Lounge Asiatique & Fusion à Kinshasa",
    description:
      "Jemi's Cuisine à la Galerie La Fontaine (Gombe, Kinshasa) : cuisine asiatique et fusion, sushis, plats végétariens, cocktails, réservations et commandes.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${playfair.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#121110] text-[#EFEAE2] antialiased"
      >
        <LanguageProvider>
          <CustomerAuthProvider>
            <AuthProvider>{children}</AuthProvider>
          </CustomerAuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
