export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Top customer bar */}
      <div className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between text-sm">
          <div className="font-semibold">Haadi Shipping</div>
          <div className="flex items-center gap-4">
            <span className="text-neutral-500">Customer Portal</span>
            <a href="/account" className="hover:underline">Account</a>
            <a href="/logout" className="text-red-600 hover:underline">Sign out</a>
          </div>
        </div>
      </div>
      {/* For now, simple vertical nav stub */}
      <div className="flex">
        <aside className="hidden md:block w-56 border-r bg-white p-4 text-sm">
          <nav className="space-y-1">
            <a href="/dashboard" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Dashboard</a>
            <a href="/shipments/new" className="block px-3 py-1.5 rounded hover:bg-neutral-100">New Shipment</a>
            <a href="/account" className="block px-3 py-1.5 rounded hover:bg-neutral-100">My Account</a>
          </nav>
        </aside>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
