export default function FAQ() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Frequently asked questions</h1>
      <div className="space-y-6 text-sm">
        <div>
          <div className="font-medium">How long does shipping typically take?</div>
          <div className="text-neutral-600 mt-1">3–8 weeks depending on destination port, schedule, and customs clearance on the Africa side.</div>
        </div>
        <div>
          <div className="font-medium">What documents are required?</div>
          <div className="text-neutral-600 mt-1">Vehicle title or bill of sale, valid government ID, and signed acknowledgments. More detail coming soon.</div>
        </div>
        <div>
          <div className="font-medium">How do I pay?</div>
          <div className="text-neutral-600 mt-1">Invoices are viewable in the customer portal. Payments are recorded manually by staff (cash, wire, etc.) in the current phase.</div>
        </div>
      </div>
    </div>
  );
}
