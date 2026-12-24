import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { adminApi } from '../../services/api';
import { useDocumentMeta } from '../../utils/seo';
import { formatDate, formatINR } from '../../utils/format';

export function AdminCustomersPage() {
  useDocumentMeta({ title: 'Admin Customers' });
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    adminApi
      .customers(search)
      .then((res) => setCustomers(res.customers || []))
      .catch(() => {});
  }, [search]);

  return (
    <div className="space-y-6">
      <div>
        <p className="label-micro text-burgundy mb-1">Clientele</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Customer Management</h1>
      </div>

      <div className="bg-white border border-border p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-stone" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or phone..." className="flex-1 text-sm bg-transparent focus:outline-none" />
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {customers.map((c) => (
          <div key={c._id} className="bg-white border border-border p-4 text-xs space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium text-sm text-obsidian truncate">{c.name}</p>
                <p className="text-[11px] text-stone truncate">{c.email}</p>
              </div>
              <span className="shrink-0 font-medium text-obsidian">{formatINR(c.totalSpent)}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone pt-2 border-t border-border/70">
              <span>{c.orderCount} order{c.orderCount === 1 ? '' : 's'}</span>
              <span>Joined {formatDate(c.createdAt)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block bg-white border border-border overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-[10px] uppercase tracking-[0.16em] text-stone border-b border-border bg-ivory/50">
            <tr>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Joined</th>
              <th className="py-3 px-4">Orders</th>
              <th className="py-3 px-4 text-right">Total Spent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="py-3 px-4">
                  <p className="font-medium text-obsidian">{c.name}</p>
                  <p className="text-[10px] text-stone">{c.email}</p>
                </td>
                <td className="py-3 px-4 text-stone">{c.phone || '—'}</td>
                <td className="py-3 px-4 text-stone">{formatDate(c.createdAt)}</td>
                <td className="py-3 px-4 text-obsidian">{c.orderCount}</td>
                <td className="py-3 px-4 text-right text-obsidian">{formatINR(c.totalSpent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
