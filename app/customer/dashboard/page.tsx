import { requireCustomer, getCurrentUser } from '@/lib/auth/actions';

export default async function CustomerDashboard() {
  await requireCustomer();
  const user = await getCurrentUser();

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back{user?.email ? ', ' + (user.email.split('@')[0]) : ''}</h1>
      <p className="mt-1 text-neutral-600 text-sm">Your shipments will appear here once you create one.</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <a
          href="/shipments/new"
          className="rounded-2xl border bg-white p-6 hover:shadow-sm transition"
        >
          <div className="font-medium">Start a new shipment</div>
          <div className="text-sm text-neutral-500 mt-1">5-step wizard — book vehicles or household goods</div>
        </a>
        <a
          href="/track"
          className="rounded-2xl border bg-white p-6 hover:shadow-sm transition"
        >
          <div className="font-medium">Track a shipment</div>
          <div className="text-sm text-neutral-500 mt-1">View public status with shipment number</div>
        </a>
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-medium mb-3">Your shipments</h2>
        <div className="rounded-xl border bg-white p-6 text-neutral-500 text-sm">
          No shipments yet. When you create one, it will show up here with status, destination, and last update.
        </div>
      </div>
    </div>
  );
}
