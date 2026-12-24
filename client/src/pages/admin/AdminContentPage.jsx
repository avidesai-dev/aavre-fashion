import { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentMeta } from '../../utils/seo';
import { formatDate } from '../../utils/format';

export function AdminContentPage() {
  useDocumentMeta({ title: 'Admin Content' });
  const { settings, refreshSettings } = useSettings();
  const { showToast } = useToast();
  const [homepage, setHomepage] = useState(settings.homepage || {});
  const [announcement, setAnnouncement] = useState(settings.announcementBar || {});
  const [subscribers, setSubscribers] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHomepage(settings.homepage || {});
    setAnnouncement(settings.announcementBar || {});
    adminApi.newsletter().then((r) => setSubscribers(r.subscribers || [])).catch(() => {});
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings({ homepage, announcementBar: announcement });
      await refreshSettings();
      showToast('Storefront content updated.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="label-micro text-burgundy mb-1">Editorial CMS</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Content & Newsletter</h1>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-border p-6 sm:p-8 space-y-6">
        <h2 className="font-serif text-2xl border-b border-border pb-3">Homepage Banners & Copy</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-micro block mb-1">Announcement Bar Text</label>
            <input value={announcement.text || ''} onChange={(e) => setAnnouncement({ ...announcement, text: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-micro block mb-1">Hero Eyebrow</label>
            <input value={homepage.heroEyebrow || ''} onChange={(e) => setHomepage({ ...homepage, heroEyebrow: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-micro block mb-1">Hero Title</label>
            <input value={homepage.heroTitle || ''} onChange={(e) => setHomepage({ ...homepage, heroTitle: e.target.value })} className="input-editorial" />
          </div>
          <div className="sm:col-span-2">
            <label className="label-micro block mb-1">Hero Subtitle</label>
            <textarea rows={2} value={homepage.heroSubtitle || ''} onChange={(e) => setHomepage({ ...homepage, heroSubtitle: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-micro block mb-1">Campaign Title</label>
            <input value={homepage.promoTitle || ''} onChange={(e) => setHomepage({ ...homepage, promoTitle: e.target.value })} className="input-editorial" />
          </div>
          <div>
            <label className="label-micro block mb-1">Campaign Image URL</label>
            <input value={homepage.promoImage || ''} onChange={(e) => setHomepage({ ...homepage, promoImage: e.target.value })} className="input-editorial" />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Content'}</button>
      </form>

      <div className="bg-white border border-border p-6">
        <h2 className="font-serif text-2xl border-b border-border pb-3 mb-4">
          Newsletter Subscribers ({subscribers.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] uppercase tracking-[0.16em] text-stone border-b border-border">
              <tr>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Source</th>
                <th className="py-2">Subscribed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {subscribers.map((s) => (
                <tr key={s._id}>
                  <td className="py-2.5 pr-4 text-obsidian">{s.email}</td>
                  <td className="py-2.5 pr-4 text-stone uppercase text-[10px]">{s.source}</td>
                  <td className="py-2.5 text-stone">{formatDate(s.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
