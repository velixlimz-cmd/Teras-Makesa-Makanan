import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase, LOGO_BUCKET } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { StoreSettings, Profile, UserRole } from '../types/database';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import './SettingsPage.css';

export function SettingsPage() {
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
    if (isAdmin) loadProfiles();
  }, [isAdmin]);

  const loadSettings = async () => {
    const { data } = await supabase.from('store_settings').select('*').limit(1).single();
    if (data) setSettings(data as StoreSettings);
  };

  const loadProfiles = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at');
    if (data) setProfiles(data as Profile[]);
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSaving(true);

    let logoUrl = settings.logo_url;
    if (logoFile) {
      const path = `logo-${Date.now()}.${logoFile.name.split('.').pop()}`;
      await supabase.storage.from(LOGO_BUCKET).upload(path, logoFile);
      const { data } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(path);
      logoUrl = data.publicUrl;
    }

    const { error } = await supabase
      .from('store_settings')
      .update({
        store_name: settings.store_name,
        address: settings.address,
        phone: settings.phone,
        printer_name: settings.printer_name,
        printer_width: settings.printer_width,
        tax_percent: settings.tax_percent,
        logo_url: logoUrl,
      })
      .eq('id', settings.id);

    if (error) toast.error(error.message);
    else {
      toast.success('Pengaturan disimpan');
      loadSettings();
    }
    setSaving(false);
  };

  const updateRole = async (id: string, role: UserRole) => {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success('Role diperbarui');
      loadProfiles();
    }
  };

  if (!settings) return <div className="page">Memuat...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Pengaturan</h1>
        <p className="page-subtitle">Profil toko, printer & manajemen role</p>
      </div>

      <div className="settings-grid">
        <Card padding="lg">
          <h3 className="card-heading">🏪 Pengaturan Toko</h3>
          <div className="logo-preview">
            {settings.logo_url ? (
              <img src={settings.logo_url} alt="Logo" />
            ) : (
              <span>🍽️</span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">Logo Toko</label>
            <input
              type="file"
              accept="image/*"
              className="form-input"
              onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Nama Toko</label>
            <input
              className="form-input"
              value={settings.store_name}
              onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Alamat</label>
            <textarea
              className="form-input"
              rows={2}
              value={settings.address || ''}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Telepon</label>
            <input
              className="form-input"
              value={settings.phone || ''}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
            />
          </div>
          <Button fullWidth loading={saving} onClick={handleSaveSettings}>
            Simpan Pengaturan
          </Button>
        </Card>

        <Card padding="lg">
          <h3 className="card-heading">🖨️ Printer Settings</h3>
          <div className="form-group">
            <label className="form-label">Nama Printer</label>
            <input
              className="form-input"
              value={settings.printer_name || ''}
              onChange={(e) => setSettings({ ...settings, printer_name: e.target.value })}
              placeholder="Thermal Printer 58mm"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Lebar Kertas (mm)</label>
            <select
              className="form-input"
              value={settings.printer_width}
              onChange={(e) =>
                setSettings({ ...settings, printer_width: Number(e.target.value) })
              }
            >
              <option value={58}>58mm</option>
              <option value={80}>80mm</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Pajak (%)</label>
            <input
              className="form-input"
              type="number"
              value={settings.tax_percent}
              onChange={(e) =>
                setSettings({ ...settings, tax_percent: Number(e.target.value) })
              }
            />
          </div>
        </Card>

        {isAdmin && (
          <Card padding="lg" className="roles-card">
            <h3 className="card-heading">👥 Role Management</h3>
            <p className="settings-hint">Atur role admin atau kasir untuk setiap pengguna</p>
            <div className="roles-list">
              {profiles.map((p) => (
                <div key={p.id} className="role-row">
                  <div>
                    <strong>{p.full_name}</strong>
                    <span>{p.email}</span>
                  </div>
                  <select
                    className="form-input role-select"
                    value={p.role}
                    onChange={(e) => updateRole(p.id, e.target.value as UserRole)}
                  >
                    <option value="admin">Admin</option>
                    <option value="kasir">Kasir</option>
                  </select>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
