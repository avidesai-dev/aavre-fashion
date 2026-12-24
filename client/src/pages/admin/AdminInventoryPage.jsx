import { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useDocumentMeta } from '../../utils/seo';

export function AdminInventoryPage() {
  useDocumentMeta({ title: 'Admin Inventory' });
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState('');

  const load = () => {
    adminApi
      .inventory(filter)
      .then((res) => setProducts(res.products || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [filter]);

  const updateVariantStock = async (product, idx, newStock) => {
    const nextVariants = product.variants.map((v, i) =>
      i === idx ? { ...v, stock: Math.max(0, Number(newStock) || 0) } : v
    );
    try {
      await adminApi.updateInventory(product._id, { variants: nextVariants });
      showToast('Inventory updated.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="label-micro text-burgundy mb-1">Stock Control</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Inventory Management</h1>
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border border-border bg-white px-4 py-2 text-xs">
          <option value="">All Stock</option>
          <option value="low">Low Stock (≤ 8)</option>
          <option value="out">Out of Stock</option>
        </select>
      </div>

      <div className="space-y-4">
        {products.map((p) => (
          <div key={p._id} className="bg-white border border-border p-5">
            <div className="flex items-center justify-between gap-4 border-b border-border pb-3 mb-4">
              <div>
                <h2 className="font-serif text-xl text-obsidian">{p.name}</h2>
                <p className="text-[10px] uppercase tracking-wider text-stone">{p.sku} · {p.gender}</p>
              </div>
              <span className={`px-2.5 py-1 text-[10px] uppercase tracking-wider border ${p.stock <= 8 ? 'bg-burgundy/10 text-burgundy border-burgundy/30' : 'bg-ivory text-obsidian border-border'}`}>
                Total: {p.stock}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {(p.variants || []).map((v, i) => (
                <div key={`${v.size}-${v.color}`} className="border border-border p-2.5 text-xs bg-ivory/40">
                  <p className="font-medium text-obsidian">{v.size}</p>
                  <p className="text-[10px] text-stone truncate mb-1.5">{v.color}</p>
                  <input
                    type="number"
                    min={0}
                    defaultValue={v.stock}
                    onBlur={(e) => {
                      if (Number(e.target.value) !== v.stock) {
                        updateVariantStock(p, i, e.target.value);
                      }
                    }}
                    className="w-full border border-border bg-white px-2 py-1 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
