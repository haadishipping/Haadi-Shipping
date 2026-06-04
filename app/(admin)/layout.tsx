export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-neutral-100">
      <aside className="w-64 bg-white border-r p-4 text-sm">
        <div className="font-semibold mb-4 px-3">Haadi Shipping</div>
        <nav className="space-y-1">
          <a href="/admin" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Home</a>
          <a href="/admin/customers" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Customers</a>
          <a href="/admin/shipments" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Shipments</a>
          <a href="/admin/yard" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Yard Queue</a>
          <a href="/admin/containers" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Containers</a>
          <a href="/admin/unidentified" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Unidentified</a>
          <div className="my-2 border-t" />
          <a href="/admin/settings" className="block px-3 py-1.5 rounded hover:bg-neutral-100 text-neutral-500">Settings (Admin)</a>
        </nav>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  );
}
