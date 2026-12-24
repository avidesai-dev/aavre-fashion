import { useEffect, useState, useRef } from 'react';
import { Plus, Pencil, Trash2, Search, Upload, Archive } from 'lucide-react';
import { productApi, catalogApi, adminApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useDocumentMeta } from '../../utils/seo';
import { formatINR } from '../../utils/format';
import { Modal } from '../../components/ui/Modal';
import { SafeImage } from '../../components/ui/SafeImage';

const EMPTY_FORM = {
  name: '',
  slug: '',
  subtitle: '',
  description: '',
  fabricDetails: '',
  gender: 'women',
  category: '',
  price: '',
  originalPrice: '',
  sku: '',
  stock: 10,
  sizes: 'S, M, L, XL',
  colors: 'Warm Ivory:#F3EFE8, Obsidian:#211C1B',
  imageUrl: '',
  isFeatured: false,
  isNewArrival: true,
  isBestseller: false,
  isActive: true,
};

export function AdminProductsPage() {
  useDocumentMeta({ title: 'Admin Products' });
  const { showToast } = useToast();
  const fileRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        productApi.list({ limit: 60, includeInactive: 'true', search: search || undefined }),
        catalogApi.categories(),
      ]);
      setProducts(pRes.products || []);
      setCategories(cRes.categories || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category: categories[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name || '',
      slug: p.slug || '',
      subtitle: p.subtitle || '',
      description: p.description || '',
      fabricDetails: p.fabricDetails || '',
      gender: p.gender || 'women',
      category: p.category?._id || p.category || '',
      price: p.price || '',
      originalPrice: p.originalPrice || '',
      sku: p.sku || '',
      stock: p.stock ?? 0,
      sizes: (p.sizes || []).join(', '),
      colors: (p.colors || []).map((c) => `${c.name}:${c.hex}`).join(', '),
      imageUrl: p.images?.[0]?.url || '',
      isFeatured: Boolean(p.isFeatured),
      isNewArrival: Boolean(p.isNewArrival),
      isBestseller: Boolean(p.isBestseller),
      isActive: Boolean(p.isActive),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadImage(file);
      setForm((prev) => ({ ...prev, imageUrl: res.url }));
      showToast('Image uploaded to Cloudinary.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedSizes = form.sizes.split(',').map((s) => s.trim()).filter(Boolean);
      const parsedColors = form.colors
        .split(',')
        .map((pair) => {
          const [name, hex] = pair.split(':').map((s) => s.trim());
          return name ? { name, hex: hex || '#211C1B' } : null;
        })
        .filter(Boolean);

      const sizes = parsedSizes.length ? parsedSizes : ['S', 'M', 'L'];
      const colors = parsedColors.length ? parsedColors : [{ name: 'Obsidian', hex: '#211C1B' }];
      const totalStock = Math.max(0, Number(form.stock) || 0);
      const variantCount = sizes.length * colors.length;
      const perVariant = Math.floor(totalStock / variantCount);
      const remainder = totalStock % variantCount;
      const variants = editing?.variants?.length
        ? editing.variants
        : sizes.flatMap((size, si) =>
            colors.map((c, ci) => ({
              size,
              color: c.name,
              stock: perVariant + (si * colors.length + ci < remainder ? 1 : 0),
            }))
          );

      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        fabricDetails: form.fabricDetails.trim(),
        gender: form.gender,
        category: form.category,
        price: Number(form.price),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
        sku: form.sku.trim(),
        stock: totalStock,
        sizes,
        colors,
        variants,
        images: [{ url: form.imageUrl.trim() || '/images/men/prod-men-jacket.jpg', alt: form.name.trim() }],
        isFeatured: form.isFeatured,
        isNewArrival: form.isNewArrival,
        isBestseller: form.isBestseller,
        isActive: form.isActive,
      };

      if (editing) {
        await productApi.update(editing._id, payload);
        showToast('Product updated.');
      } else {
        await productApi.create(payload);
        showToast('Product created.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const executeRemove = async (archive) => {
    if (!confirmTarget) return;
    try {
      await productApi.remove(confirmTarget._id, archive);
      showToast(archive ? 'Product archived.' : 'Product permanently deleted.');
      setConfirmTarget(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="label-micro text-burgundy mb-1">Catalogue</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Product Management</h1>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary w-full sm:w-auto">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="bg-white border border-border p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-stone shrink-0" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products by name or SKU..."
          className="flex-1 text-sm bg-transparent focus:outline-none min-w-0"
        />
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-4 md:hidden">
        {loading ? (
          <div className="bg-white border border-border p-8 text-center text-xs text-stone">
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white border border-border p-8 text-center text-xs text-stone">
            No products found.
          </div>
        ) : (
          products.map((p) => (
            <div key={p._id} className="bg-white border border-border p-4 flex gap-4">
              <div className="w-16 shrink-0">
                <SafeImage src={p.images?.[0]?.url} alt={p.name} aspectClass="aspect-[3/4]" />
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-sm text-obsidian truncate">{p.name}</p>
                    <span
                      className={`shrink-0 px-1.5 py-0.5 text-[9px] uppercase tracking-wider border ${
                        p.isActive
                          ? 'bg-emerald-900/10 text-emerald-900 border-emerald-900/20'
                          : 'bg-stone/10 text-stone border-stone/20'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Archived'}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone mt-0.5">
                    {p.sku} · {p.category?.name || p.gender}
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-xs">
                    <span className="text-obsidian font-medium">{formatINR(p.price)}</span>
                    <span className={`ml-2 ${p.stock <= 5 ? 'text-burgundy font-medium' : 'text-stone'}`}>
                      {p.stock} in stock
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-2 text-obsidian border border-border hover:border-obsidian"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(p)}
                      className="p-2 text-stone border border-border hover:text-burgundy hover:border-burgundy"
                      aria-label={`Archive or delete ${p.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white border border-border overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-[10px] uppercase tracking-[0.16em] text-stone border-b border-border bg-ivory/50">
            <tr>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">SKU</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Price</th>
              <th className="py-3 px-4">Stock</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {loading ? (
              <tr><td colSpan={7} className="py-8 text-center text-stone">Loading products...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center text-stone">No products match your search.</td></tr>
            ) : products.map((p) => (
              <tr key={p._id} className="hover:bg-ivory/40">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 shrink-0">
                      <SafeImage src={p.images?.[0]?.url} alt={p.name} aspectClass="aspect-[3/4]" />
                    </div>
                    <div>
                      <p className="font-medium text-obsidian">{p.name}</p>
                      <p className="text-[10px] uppercase tracking-wider text-stone">{p.gender}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-stone whitespace-nowrap">{p.sku}</td>
                <td className="py-3 px-4 text-stone whitespace-nowrap">{p.category?.name || '—'}</td>
                <td className="py-3 px-4 text-obsidian whitespace-nowrap">{formatINR(p.price)}</td>
                <td className="py-3 px-4 whitespace-nowrap">
                  <span className={p.stock <= 5 ? 'text-burgundy font-medium' : 'text-obsidian'}>{p.stock}</span>
                </td>
                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] border ${p.isActive ? 'bg-emerald-900/10 text-emerald-900 border-emerald-900/20' : 'bg-stone/10 text-stone border-stone/20'}`}>
                    {p.isActive ? 'Active' : 'Archived'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <button type="button" onClick={() => openEdit(p)} className="p-1.5 text-obsidian hover:text-burgundy" aria-label="Edit">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => setConfirmTarget(p)} className="p-1.5 text-stone hover:text-burgundy ml-1" aria-label="Archive or Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'Add New Product'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-micro block mb-1">Product Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1">SKU *</label>
              <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="input-editorial" placeholder="AVR-XX-301" />
            </div>
            <div>
              <label className="label-micro block mb-1">Gender *</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="input-editorial">
                <option value="women">Women</option>
                <option value="men">Men</option>
                <option value="unisex">Unisex</option>
              </select>
            </div>
            <div>
              <label className="label-micro block mb-1">Category *</label>
              <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-editorial">
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name} ({c.gender})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-micro block mb-1">Price (INR) *</label>
              <input required type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1">Original Price (Optional)</label>
              <input type="number" min={0} value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1">Stock Quantity</label>
              <input type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1">Sizes (comma separated)</label>
              <input value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} className="input-editorial" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-micro block mb-1">Product Image URL or Upload *</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input required value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-editorial flex-1" placeholder="/images/... or https://..." />
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleImageUpload} className="hidden" />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="btn-outline !py-2.5 !px-4 shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                </button>
              </div>
              {form.imageUrl && (
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="w-12 shrink-0">
                    <SafeImage src={form.imageUrl} alt="Preview" aspectClass="aspect-[3/4]" />
                  </div>
                  <span className="text-[11px] text-stone truncate">{form.imageUrl}</span>
                </div>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="label-micro block mb-1">Colours (Name:#HEX, comma separated)</label>
              <input value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} className="input-editorial" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-micro block mb-1">Description *</label>
              <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-editorial" />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-2 text-xs text-obsidian">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-burgundy" /> Featured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isNewArrival} onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })} className="accent-burgundy" /> New Arrival</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isBestseller} onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })} className="accent-burgundy" /> Bestseller</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-burgundy" /> Active</label>
          </div>

          <div className="pt-4 flex flex-col-reverse sm:flex-row justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-outline !py-2.5 !px-5">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary !py-2.5 !px-6">{saving ? 'Saving...' : 'Save Product'}</button>
          </div>
        </form>
      </Modal>

      {/* Archive / Delete Confirmation Modal */}
      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Manage Product Status"
        maxWidth="max-w-md"
      >
        {confirmTarget && (
          <div className="space-y-5">
            <p className="text-sm text-stone leading-relaxed">
              Choose how to proceed with <strong className="text-obsidian">{confirmTarget.name}</strong> ({confirmTarget.sku}).
              Archiving preserves order history while hiding the garment from the storefront.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => executeRemove(true)}
                className="btn-primary flex-1 !py-2.5"
              >
                <Archive className="w-3.5 h-3.5" /> Archive
              </button>
              <button
                type="button"
                onClick={() => executeRemove(false)}
                className="btn-burgundy flex-1 !py-2.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
