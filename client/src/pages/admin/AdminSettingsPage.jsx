import { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { useDocumentMeta } from '../../utils/seo';

export function AdminSettingsPage() {
  useDocumentMeta({ title: 'Admin Settings' });
  const { settings, refreshSettings } = useSettings();
  const { showToast } = useToast();
  const [contact, setContact] = useState(settings.contact || {});
  const [shipping, setShipping] = useState(settings.shipping || {});
  const [tax, setTax] = useState(settings.tax || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setContact(settings.contact || {});
    setShipping(settings.shipping || {});
    setTax(settings.tax || {});
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings({
        contact,
        shipping: {
          ...shipping,
          freeThreshold: Number(shipping.freeThreshold),
          standardFee: Number(shipping.standardFee),
          expressFee: Number(shipping.expressFee),
        },
        tax: { ...tax, ratePercent: Number(tax.ratePercent) },
      });
      await refreshSettings();
      showToast('Store settings saved.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="label-micro text-burgundy mb-1">Configuration</p>
        <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Store Settings</h1>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-border p-6 sm:p-8 space-y-8">
        <section className="space-y-4">
          <h2 className="font-serif text-2xl border-b border-border pb-2">Contact Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-micro block mb-1">Concierge Email</label>
              <input value={contact.email || ''} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1">Phone</label>
              <input value={contact.phone || ''} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="input-editorial" />
            </div>
            <div className="sm:col-span-2">
              <label className="label-micro block mb-1">Atelier Address</label>
              <input value={contact.address || ''} onChange={(e) => setContact({ ...contact, address: e.target.value })} className="input-editorial" />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-serif text-2xl border-b border-border pb-2">Shipping Rules (INR)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-micro block mb-1">Free Shipping Over</label>
              <input type="number" value={shipping.freeThreshold ?? 5000} onChange={(e) => setShipping({ ...shipping, freeThreshold: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1">Standard Fee</label>
              <input type="number" value={shipping.standardFee ?? 250} onChange={(e) => setShipping({ ...shipping, standardFee: e.target.value })} className="input-editorial" />
            </div>
            <div>
              <label className="label-micro block mb-1">Express Fee</label>
              <input type="number" value={shipping.expressFee ?? 550} onChange={(e) => setShipping({ ...shipping, expressFee: e.target.value })} className="input-editorial" />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-serif text-2xl border-b border-border pb-2">Tax (GST)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="label-micro block mb-1">GST Rate (%)</label>
              <input type="number" value={tax.ratePercent ?? 12} onChange={(e) => setTax({ ...tax, ratePercent: e.target.value })} className="input-editorial" />
            </div>
            <label className="flex items-center gap-2 text-xs text-obsidian pt-5">
              <input type="checkbox" checked={Boolean(tax.inclusive)} onChange={(e) => setTax({ ...tax, inclusive: e.target.checked })} className="accent-burgundy" />
              Prices are GST inclusive
            </label>
          </div>
        </section>

        <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Settings'}</button>
      </form>
    </div>
  );
}
