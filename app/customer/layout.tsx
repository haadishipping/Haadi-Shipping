import Link from 'next/link';
import { signOut } from '@/lib/auth/actions';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Top customer bar */}
      <div className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between text-sm">
          <Link href="/customer/dashboard" className="font-semibold">Haadi Shipping</Link>
          <div className="flex items-center gap-4">
            <span className="text-neutral-500">Customer Portal</span>
            <Link href="/customer/dashboard" className="hover:underline">Dashboard</Link>
            <form action={signOut}>
              <button type="submit" className="text-red-600 hover:underline">Sign out</button>
            </form>
          </div>
        </div>
      </div>
      {/* For now, simple vertical nav stub */}
      <div className="flex">
        <aside className="hidden md:block w-56 border-r bg-white p-4 text-sm">
          <nav className="space-y-1">
            <Link href="/customer/dashboard" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Dashboard</Link>
            <Link href="/shipments/new" className="block px-3 py-1.5 rounded hover:bg-neutral-100">New Shipment</Link>
            <Link href="/customer/dashboard" className="block px-3 py-1.5 rounded hover:bg-neutral-100">My Account</Link>
          </nav>
        </aside>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
