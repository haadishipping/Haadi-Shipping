import { requireStaffOrAdmin } from '@/lib/auth/actions';
import { createClient } from '@/lib/supabase/server';
import { createShipment, bulkCreateShipmentsFromText, triggerAiAgentRun } from '@/lib/actions/shipments';
import { revalidatePath } from 'next/cache';

export default async function AdminShipmentsPage() {
  await requireStaffOrAdmin();
  const supabase = await createClient();

  const [{ data: shipments }, { data: subs }, { data: shippers }] = await Promise.all([
    (supabase as any).from('shipments').select('*').order('created_at', { ascending: false }).limit(50),
    (supabase as any).from('shipment_subscriptions').select('*, shippers(full_name,email), shipments(reference_number)').order('created_at', { ascending: false }).limit(60),
    (supabase as any).from('shippers').select('*').order('created_at', { ascending: false }).limit(40),
  ]);

  async function runAgentAction() {
    'use server';
    await triggerAiAgentRun();
    revalidatePath('/admin/shipments');
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Shipments & AI Agent</h1>
          <p className="text-sm text-neutral-600">Bulk upload. Manage shipment records. Run AI update agent for subscribed shippers.</p>
        </div>
        <form action={runAgentAction}>
          <button className="rounded-full border px-5 h-10 text-sm hover:bg-neutral-50">Run AI update agent now</button>
        </form>
      </div>

      {/* bulk upload and direct create */}
      <div className="grid md:grid-cols-2 gap-8 mb-12">
        <div>
          <h2 className="text-sm font-medium mb-2">Bulk add shipments (CSV lines)</h2>
          <form
            action={async (fd) => {
              'use server';
              const text = fd.get('bulk') as string;
              await bulkCreateShipmentsFromText(text);
              revalidatePath('/admin/shipments');
            }}
            className="space-y-2"
          >
            <textarea name="bulk" rows={6} className="w-full font-mono text-sm border p-3 rounded" placeholder={`HA-2026-0042,Lagos,Los Angeles,maersk,400KJFQWT,+234123456789,Chinedu Okoro`} />
            <p className="text-xs text-neutral-500">Format (comma separated): ref,dest_city,origin,carrrier,tracking#,shipper_email,phone,shipper_name</p>
            <button className="rounded bg-neutral-950 text-white text-sm px-5 py-2">Import / create shipments</button>
          </form>
        </div>

        <div>
          <h2 className="text-sm font-medium mb-2">Create one shipment</h2>
          <form action={createShipment} className="grid grid-cols-2 gap-3">
            <input name="reference_number" required placeholder="HA-2026-0099" className="border rounded px-3 py-1 text-sm col-span-2 md:col-span-1" />
            <input name="destination_city" required placeholder="Accra" className="border rounded px-3 py-1 text-sm" />
            <input name="origin_city" placeholder="Newark, NJ" className="border rounded px-3 py-1 text-sm" />
            <input name="carrier" placeholder="Maersk" className="border rounded px-3 py-1 text-sm" />
            <input name="carrier_tracking_number" placeholder="123456789ABC" className="border rounded px-3 py-1 text-sm" />
            <button className="col-span-2 text-sm h-10 border rounded hover:bg-neutral-50">Create shipment</button>
          </form>
        </div>
      </div>

      {/* Recent subscriptions (paid updates) + shippers */}
      <div className="mb-12">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-medium">Active subscribers (AI email/SMS)</h2>
          <span className="text-sm text-neutral-500">{subs?.length || 0} shown</span>
        </div>

        <div className="rounded-xl border divide-y bg-white">
          {(subs || []).length === 0 && <div className="p-4 text-sm text-neutral-500">No active subscriptions yet — add shipments and promote /subscribe.</div>}
          {(subs || []).map((s: any) => (
            <div key={s.id} className="p-4 flex justify-between text-sm">
              <div>
                <span className="font-medium text-neutral-900">{s.shipments?.reference_number}</span>
                <span className="mx-3 text-neutral-400">→</span>
                <span>{s.shippers?.full_name} ({s.shippers?.email})</span>
                {s.paid_until && <span className="ml-3 text-emerald-600">Paid until {new Date(s.paid_until).toLocaleDateString()}</span>}
              </div>
              <div className="text-neutral-400 text-xs">{new Date(s.created_at).toLocaleDateString()}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Shipments table */}
      <h2 className="font-medium mb-3">Recent shipments</h2>
      <div className="overflow-auto rounded-xl border bg-white text-sm">
        <table className="min-w-full divide-y">
          <thead>
            <tr className="text-left text-neutral-500 text-xs">
              <th className="p-3">Ref</th>
              <th className="p-3">Dest</th>
              <th className="p-3">Status</th>
              <th className="p-3">Carrier / Tracking</th>
              <th className="p-3">Last ETA</th>
              <th className="p-3">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(shipments || []).map((sh: any) => (
              <tr key={sh.id}>
                <td className="p-3 font-mono text-xs whitespace-nowrap">{sh.reference_number}</td>
                <td className="p-3">{sh.destination_city}</td>
                <td className="p-3 uppercase text-xs tracking-wider text-neutral-600">{sh.status}</td>
                <td className="p-3 text-xs">{sh.carrier || '—'} {sh.carrier_tracking_number ? <span className="font-mono opacity-70">{sh.carrier_tracking_number}</span> : ''}</td>
                <td className="p-3 text-xs text-neutral-500">{sh.latest_eta ? new Date(sh.latest_eta).toLocaleDateString() : '—'}</td>
                <td className="p-3 text-xs text-neutral-500">{new Date(sh.updated_at).toLocaleDateString()}</td>
              </tr>
            ))}
            {(!shipments || shipments.length === 0) && <tr><td colSpan={6} className="p-6 text-neutral-500">No shipments yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Registered shippers quick view */}
      <h2 className="font-medium mt-8 mb-2">Recent shippers signed up for marketing updates</h2>
      <div className="text-sm bg-white border rounded-xl overflow-hidden">
        <table className="min-w-full">
          <thead className="text-left text-xs text-neutral-500">
            <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Phone</th><th className="p-3">Joined</th></tr>
          </thead>
          <tbody className="divide-y">
            {(shippers || []).map((ss: any) => (
              <tr key={ss.id}>
                <td className="p-3">{ss.full_name}</td>
                <td className="p-3 font-mono text-xs">{ss.email}</td>
                <td className="p-3 text-xs">{ss.phone || '—'}</td>
                <td className="p-3 text-xs text-neutral-500">{new Date(ss.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-neutral-500 mt-4">Run the AI agent regularly or from this page. It respects paid_periods + sends only recent cadence.</p>
    </div>
  );
}
