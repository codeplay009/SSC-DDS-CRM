import React, { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import api from '../../api/axios';
import { X, Search } from 'lucide-react';

export const AdminMembers: React.FC = () => {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  // New Member Form State
  const [newMember, setNewMember] = useState({
    memberId: '', name: '', username: '', email: '', phone: '', password: ''
  });

  // Modal State
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [memberHistory, setMemberHistory] = useState<{deposits: any[], withdrawals: any[]}>({ deposits: [], withdrawals: [] });
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [editCreds, setEditCreds] = useState({ username: '', password: '' });

  const fetchMembers = async () => {
    try {
      const res = await api.get('/admin/members');
      setMembers(res.data);
    } catch (err) {
      console.error('Failed to fetch members', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/members', newMember);
      alert('Member added successfully!');
      setShowAddForm(false);
      setNewMember({ memberId: '', name: '', username: '', email: '', phone: '', password: '' });
      fetchMembers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to add member');
    }
  };

  const openMemberModal = async (member: any) => {
    setSelectedMember(member);
    setEditCreds({ username: member.username, password: '' });
    setLoadingHistory(true);
    try {
      const res = await api.get(`/admin/members/${member._id}/history`);
      setMemberHistory(res.data);
    } catch(e) {
      console.error('Failed to fetch history', e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { username: editCreds.username };
      if (editCreds.password) {
        payload.password = editCreds.password;
      }
      await api.put(`/admin/members/${selectedMember._id}`, payload);
      alert('Credentials updated successfully!');
      fetchMembers(); // refresh main list
      setSelectedMember(null); // close modal
    } catch(err: any) {
      alert(err.response?.data?.message || 'Failed to update credentials');
    }
  };

  if (loading) return <div className="dashboard-content">Loading...</div>;

  return (
    <div className="dashboard-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--primary)' }}>Manage Members</h1>
        <Button onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? 'Cancel' : 'Add New Member'}
        </Button>
      </div>

      {showAddForm && (
        <Card className="animate-fade-in" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '1.5rem' }}>Create New Member Profile</h2>
          <form onSubmit={handleAddMember} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            <Input label="Member ID" value={newMember.memberId} onChange={e => setNewMember({...newMember, memberId: e.target.value})} required />
            <Input label="Full Name" value={newMember.name} onChange={e => setNewMember({...newMember, name: e.target.value})} required />
            <Input label="Username" value={newMember.username} onChange={e => setNewMember({...newMember, username: e.target.value})} required />
            <Input label="Password" type="password" value={newMember.password} onChange={e => setNewMember({...newMember, password: e.target.value})} required />
            <Input label="Email (for receipts)" type="email" value={newMember.email} onChange={e => setNewMember({...newMember, email: e.target.value})} />
            <Input label="Phone" value={newMember.phone} onChange={e => setNewMember({...newMember, phone: e.target.value})} />
            <div style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
              <Button type="submit">Create Member</Button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '1rem' }}>ID</th>
                <th style={{ padding: '1rem' }}>Name</th>
                <th style={{ padding: '1rem' }}>Username</th>
                <th style={{ padding: '1rem' }}>Balance</th>
                <th style={{ padding: '1rem', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {members.map(m => (
                <tr key={m._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '1rem', fontWeight: 500, verticalAlign: 'top' }}>{m.memberId}</td>
                  <td style={{ padding: '1rem', verticalAlign: 'top' }} className="text-break">
                    <div style={{ fontWeight: 600, marginBottom: '0.4rem', lineHeight: '1.4' }}>{m.name || 'N/A'}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{m.email}</div>
                  </td>
                  <td style={{ padding: '1rem', verticalAlign: 'top' }} className="text-break">{m.username}</td>
                  <td style={{ padding: '1rem', color: 'var(--success)', verticalAlign: 'top' }}>₹{m.currentBalance.toLocaleString()}</td>
                  <td style={{ padding: '1rem', textAlign: 'right', verticalAlign: 'top' }}>
                    <Button variant="outline" onClick={() => openMemberModal(m)}>View & Edit</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Member Modal */}
      {selectedMember && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          zIndex: 1000, padding: '1rem'
        }}>
          <div style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            borderRadius: '16px', width: '100%', maxWidth: '800px',
            maxHeight: '90vh', overflowY: 'auto', padding: '2rem',
            position: 'relative'
          }} className="animate-fade-in">
            <button 
              onClick={() => setSelectedMember(null)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={24} />
            </button>
            
            <h2 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>{selectedMember.name}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>ID: {selectedMember.memberId} | Balance: <strong style={{color:'var(--success)'}}>₹{selectedMember.currentBalance.toLocaleString()}</strong></p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
              
              {/* Credentials Section */}
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <h3 style={{ marginBottom: '1rem' }}>Update Login Credentials</h3>
                <form onSubmit={handleUpdateCredentials} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: '1 1 200px' }}>
                    <Input 
                      label="Username" 
                      value={editCreds.username} 
                      onChange={(e) => setEditCreds({...editCreds, username: e.target.value})} 
                      required 
                    />
                  </div>
                  <div style={{ flex: '1 1 200px' }}>
                    <Input 
                      label="New Password" 
                      type="password" 
                      placeholder="Leave blank to keep current" 
                      value={editCreds.password} 
                      onChange={(e) => setEditCreds({...editCreds, password: e.target.value})} 
                    />
                  </div>
                  <Button type="submit">Update</Button>
                </form>
              </div>

              {/* Ledger Section */}
              <div>
                <h3 style={{ marginBottom: '1rem' }}>Transaction Ledger</h3>
                {loadingHistory ? (
                  <p>Loading ledger...</p>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                    
                    {/* Deposits */}
                    <div>
                      <h4 style={{ color: 'var(--success)', marginBottom: '0.5rem' }}>Deposits</h4>
                      {memberHistory.deposits.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No deposits found.</p>
                      ) : (
                        <div style={{ maxHeight: '300px', overflowY: 'auto', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', padding: '0.5rem' }}>
                          {memberHistory.deposits.map(d => (
                            <div key={d._id} style={{ padding: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>{new Date(d.depositDate).toLocaleDateString()}</span>
                                <span style={{ color: 'var(--success)' }}>+₹{d.amount}</span>
                              </div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
                                UTR: {d.utr} | Status: {d.confirmedBy ? 'Confirmed' : 'Pending'}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Withdrawals */}
                    <div>
                      <h4 style={{ color: 'var(--danger)', marginBottom: '0.5rem' }}>Withdrawals</h4>
                      {memberHistory.withdrawals.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No withdrawals found.</p>
                      ) : (
                        <div style={{ maxHeight: '300px', overflowY: 'auto', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', padding: '0.5rem' }}>
                          {memberHistory.withdrawals.map(w => (
                            <div key={w._id} style={{ padding: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>{new Date(w.requestedAt).toLocaleDateString()}</span>
                                <span style={{ color: 'var(--danger)' }}>-₹{w.requestedAmount}</span>
                              </div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.2rem' }}>
                                Status: {w.status.toUpperCase()}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};
