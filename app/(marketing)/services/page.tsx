export default function Services() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Services</h1>
      <p className="mt-2 text-neutral-600">Ocean container shipping for vehicles, motorcycles, and household goods from the U.S. to Africa.</p>

      <div className="mt-8 grid gap-6">
        {[
          { title: "Vehicles (RoRo & Container)", desc: "Cars, SUVs, trucks. Roll-on/Roll-off or containerized." },
          { title: "Motorcycles", desc: "Safe crating and container stow for motorcycles and powersports." },
          { title: "Household Goods", desc: "Personal effects and furniture in shared or full containers." },
          { title: "Container Share", desc: "Economical LCL container share options on supported lanes." },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl border p-6">
            <div className="font-semibold">{s.title}</div>
            <div className="text-sm text-neutral-600 mt-1">{s.desc}</div>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <a href="/signup" className="inline-flex rounded bg-neutral-950 px-5 h-11 items-center text-white text-sm">Book your first shipment</a>
      </div>
    </div>
  );
}
