import Link from "next/link";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <header className="border-b border-neutral-200">
        <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">Haadi Shipping</Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link href="/services" className="hover:underline">Services</Link>
            <Link href="/track" className="hover:underline">Track</Link>
            <Link href="/faq" className="hover:underline">FAQ</Link>
            <Link href="/contact" className="hover:underline">Contact</Link>
            <Link href="/login" className="ml-2 rounded-full border border-neutral-200 px-3 py-1 hover:bg-neutral-50">Log in</Link>
            <Link href="/signup" className="rounded-full bg-neutral-950 px-3 py-1 text-white hover:bg-black">Get started</Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
