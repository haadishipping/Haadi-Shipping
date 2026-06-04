import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Haadi Shipping",
  description: "Shipping vehicles and goods from the U.S. to Africa. Reliable ocean container logistics.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Public / marketing top nav - shared by top level pages */}
        <nav className="border-b border-neutral-200 bg-white">
          <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight">Haadi Shipping</Link>
            <div className="flex items-center gap-5 text-sm">
              <Link href="/services" className="hover:underline">Services</Link>
              <Link href="/track" className="hover:underline">Track</Link>
              <Link href="/subscribe" className="hover:underline">Get updates</Link>
              <Link href="/faq" className="hover:underline">FAQ</Link>
              <Link href="/contact" className="hover:underline">Contact</Link>
              <span className="w-px h-4 bg-neutral-200 mx-1" />
              <Link href="/login" className="rounded-full px-3 py-1 border border-neutral-200 hover:bg-neutral-50">Log in</Link>
              <Link href="/signup" className="rounded-full bg-neutral-950 px-3 py-1 text-white hover:bg-black">Sign up</Link>
            </div>
          </div>
        </nav>
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}
