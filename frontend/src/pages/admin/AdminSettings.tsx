import React, { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import api from '../../api/axios';

export const AdminSettings: React.FC = () => {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [baseRate, setBaseRate] = useState('');

  const fetchConfig = async () => {
    try {
      const res = await api.get('/admin/config');
      setConfig(res.data);
      setBaseRate(res.data.baseAnnualInterestRate?.toString() || '6');
    } catch (err) {
      console.error('Failed to fetch config', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.put('/admin/config', {
        ...config,
        baseAnnualInterestRate: Number(baseRate)
      });
      alert('Settings updated successfully!');
      fetchConfig();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div className="dashboard-content">Loading...</div>;

  return (
    <div className="dashboard-content animate-fade-in" style={{ display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: '800px' }}>
        <h1 style={{ color: 'var(--primary)', marginBottom: '2rem' }}>System Settings</h1>
        
        <Card style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem' }}>Global Configuration</h2>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <Input 
              label="Base Annual Interest Rate (%)" 
              type="number" 
              step="0.1"
              value={baseRate} 
              onChange={e => setBaseRate(e.target.value)} 
              required 
            />
            
            <div style={{ marginTop: '1rem' }}>
              <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase' }}>Calculation Method</label>
              <div style={{ padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginTop: '0.5rem', color: 'var(--text-main)' }}>
                {config?.calculationMethod || 'pro-rata'}
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Currently locked to Pro-Rata calculation logic.
              </p>
            </div>

            <Button type="submit" isLoading={isSaving} style={{ width: 'fit-content', marginTop: '1rem' }}>
              Save Settings
            </Button>
          </form>
        </Card>

        <Card>
          <h2 style={{ marginBottom: '1.5rem' }}>Pro-Rata Slabs Overview</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Current active interest/penalty rules based on member tenure.
          </p>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '0.75rem 0' }}>Min Months</th>
                <th style={{ padding: '0.75rem 0' }}>Max Months</th>
                <th style={{ padding: '0.75rem 0' }}>Type</th>
                <th style={{ padding: '0.75rem 0' }}>Multiplier (%)</th>
              </tr>
            </thead>
            <tbody>
              {config?.slabs?.map((slab: any, idx: number) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.75rem 0' }}>{slab.minMonths}</td>
                  <td style={{ padding: '0.75rem 0' }}>{slab.maxMonths || '∞'}</td>
                  <td style={{ padding: '0.75rem 0' }}>
                    <span className={`badge ${slab.type === 'interest' ? 'badge-success' : 'badge-danger'}`}>
                      {slab.type}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 0' }}>{slab.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
};
