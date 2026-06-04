import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-neutral-950">
      {/* Top nav */}
      <nav className="border-b border-neutral-200">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <div className="font-semibold tracking-tight">Haadi Shipping</div>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/services" className="hover:underline">Services</Link>
            <Link href="/track" className="hover:underline">Track</Link>
            <Link href="/subscribe" className="hover:underline">Get updates</Link>
            <Link href="/faq" className="hover:underline">FAQ</Link>
            <Link href="/contact" className="hover:underline">Contact</Link>
            <div className="w-px h-4 bg-neutral-200 mx-1" />
            <Link href="/login" className="rounded-full px-4 py-1.5 border border-neutral-200 hover:bg-neutral-50 transition">Log in</Link>
            <Link href="/signup" className="rounded-full bg-neutral-950 text-white px-4 py-1.5 hover:bg-black transition">Get started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-24">
        <div className="max-w-3xl">
          <div className="inline-block rounded-full border border-neutral-200 px-3 py-1 text-xs tracking-[0.5px] uppercase mb-4 text-neutral-500">
            U.S. to Africa • Ocean Freight
          </div>
          <h1 className="text-6xl leading-[1.05] font-semibold tracking-tighter">
            Ship your vehicle from the U.S. to Africa.
          </h1>
          <p className="mt-5 text-xl text-neutral-600 max-w-xl">
            Reliable ocean container shipping for cars, motorcycles, and household goods.
            Clear tracking, verified documents, and professional handling from yard to destination.
          </p>
          <div className="mt-8 flex gap-3">
            <Link
              href="/signup"
              className="inline-flex h-12 items-center justify-center rounded-full bg-neutral-950 px-8 text-white text-sm font-medium hover:bg-black transition"
            >
              Book a shipment
            </Link>
            <Link
              href="/track"
              className="inline-flex h-12 items-center justify-center rounded-full border border-neutral-200 px-8 text-sm font-medium hover:bg-neutral-50 transition"
            >
              Track a shipment
            </Link>
          </div>
          <p className="mt-3 text-sm text-neutral-500">No account needed to track public shipments.</p>
        </div>
      </section>

      {/* How it works (3 steps) */}
      <section className="border-t border-neutral-200 bg-neutral-50 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-2xl font-semibold tracking-tight mb-8">How it works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Book", desc: "Create a shipment, provide shipper and consignee details, and list your vehicles or goods." },
              { step: "02", title: "Drop off", desc: "Bring your vehicle to our U.S. yard. Our team inspects, photographs, verifies documents, and prepares for loading." },
              { step: "03", title: "Track", desc: "Follow your shipment across the ocean. Receive clear status updates, container info, and delivery confirmation." },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl bg-white border border-neutral-200 p-8">
                <div className="text-xs font-mono tracking-[2px] text-neutral-400 mb-4">{s.step}</div>
                <div className="text-xl font-semibold mb-2">{s.title}</div>
                <p className="text-neutral-600 text-[15px] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services teaser */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex items-end justify-between mb-8">
          <h2 className="text-2xl font-semibold tracking-tight">What we ship</h2>
          <Link href="/services" className="text-sm text-neutral-500 hover:text-neutral-800">View all services →</Link>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            "Vehicles (RoRo & containers)",
            "Motorcycles",
            "Household goods",
            "Full & shared container options",
          ].map((label, idx) => (
            <div key={idx} className="rounded-xl border border-neutral-200 px-5 py-4 text-sm font-medium">
              {label}
            </div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="border-t border-neutral-200 mt-auto">
        <div className="mx-auto max-w-6xl px-6 h-20 flex items-center justify-between text-sm text-neutral-500">
          <div>© {new Date().getFullYear()} Haadi Shipping. Professional U.S.–Africa logistics.</div>
          <div className="flex gap-5">
            <Link href="/faq">FAQ</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
