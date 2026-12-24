import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { catalogApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useDocumentMeta } from '../../utils/seo';
import { SafeImage } from '../../components/ui/SafeImage';
import { Modal } from '../../components/ui/Modal';

export function AdminCollectionsPage() {
  useDocumentMeta({ title: 'Admin Collections' });
  const { showToast } = useToast();
  const [collections, setCollections] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', season: 'Autumn / Winter 2026', tagline: '', description: '', bannerImage: '/images/campaigns/seasonal-campaign.jpg', isFeatured: true });

  const load = () => catalogApi.collections({ includeInactive: 'true' }).then((r) => setCollections(r.collections || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await catalogApi.createCollection({ ...form, cardImage: form.bannerImage });
      showToast('Collection created.');
      setOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this collection?')) return;
    try {
      await catalogApi.deleteCollection(id);
      showToast('Collection deleted.');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <p className="label-micro text-burgundy mb-1">Editorial Capsules</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Collections</h1>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="btn-primary"><Plus className="w-4 h-4" /> New Collection</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {collections.map((c) => (
          <div key={c._id} className="bg-white border border-border overflow-hidden flex flex-col">
            <SafeImage src={c.bannerImage || c.cardImage} alt={c.name} aspectClass="aspect-[16/9]" />
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="label-micro text-sand">{c.season}</p>
                  <h2 className="font-serif text-2xl text-obsidian">{c.name}</h2>
                </div>
                <button type="button" onClick={() => handleDelete(c._id)} className="text-stone hover:text-burgundy p-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-stone mt-2 flex-1">{c.tagline}</p>
              <p className="text-[11px] text-obsidian mt-3">{c.productCount || 0} linked products</p>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Collection">
        <form onSubmit={handleCreate} className="space-y-4">
          <input required placeholder="Collection Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-editorial" />
          <input placeholder="Season" value={form.season} onChange={(e) => setForm({ ...form, season: e.target.value })} className="input-editorial" />
          <input placeholder="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="input-editorial" />
          <textarea rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-editorial" />
          <input placeholder="Banner Image URL" value={form.bannerImage} onChange={(e) => setForm({ ...form, bannerImage: e.target.value })} className="input-editorial" />
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-outline !py-2">Cancel</button>
            <button type="submit" className="btn-primary !py-2">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
