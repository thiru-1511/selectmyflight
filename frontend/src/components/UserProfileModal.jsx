import React, { useState, useEffect } from 'react';
import { X, User, Award, Shield, CheckCircle2, Star, Save, Wallet, Gift, Users, Plus, Trash2, Copy, Check } from 'lucide-react';
import { api } from '../services/api';

export default function UserProfileModal({ isOpen, user, initialSection = 'profile', onClose, onUpdateUser, onSwitchAccount }) {
  const [formData, setFormData] = useState({
    name: user?.name || localStorage.getItem('smf_verified_name') || '',
    email: user?.email || localStorage.getItem('smf_verified_email') || '',
    phone: user?.phone || '',
    preferredSeat: user?.preferredSeat || 'Window',
    preferredClass: user?.preferredClass || 'Business',
    preferredMeal: user?.preferredMeal || 'Royal Rajasthani Thali (Veg)',
    homeAirport: user?.homeAirport || 'DEL'
  });

  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState(initialSection || 'profile'); // 'profile', 'wallet', 'travelers'
  const [wallet, setWallet] = useState(null);
  const [referralInput, setReferralInput] = useState('');
  const [referralMsg, setReferralMsg] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [travelers, setTravelers] = useState([]);
  const [newTraveler, setNewTraveler] = useState({
    title: 'Mr',
    firstName: '',
    lastName: '',
    gender: 'Male',
    age: '28',
    passportNumber: '',
    mealPreference: 'Vegetarian Gourmet'
  });

  useEffect(() => {
    if (!isOpen) return;
    setActiveSection(initialSection || 'profile');
    const email = formData.email;
    if (!email) return;
    api.getCustomerWallet(email).then(setWallet);
    api.getSavedTravelers(email).then(setTravelers);
  }, [isOpen, initialSection, formData.email]);

  const handleApplyReferral = async () => {
    if (!referralInput.trim()) return;
    const res = await api.redeemReferralCode(formData.email, referralInput.trim());
    setReferralMsg({ ok: res.success, text: res.message || 'Done' });
    if (res.success && res.wallet) {
      setWallet(res.wallet);
      setReferralInput('');
    }
  };

  const handleAddTraveler = async (e) => {
    e.preventDefault();
    if (!newTraveler.firstName.trim()) return;
    const created = await api.saveTravelerProfile({ ...newTraveler, userEmail: formData.email });
    setTravelers(prev => [created, ...prev]);
    setNewTraveler({ title: 'Mr', firstName: '', lastName: '', gender: 'Male', age: '28', passportNumber: '', mealPreference: 'Vegetarian Gourmet' });
  };

  const handleRemoveTraveler = async (id) => {
    await api.deleteSavedTraveler(id, formData.email);
    setTravelers(prev => prev.filter(t => t.id !== id));
  };

  React.useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || localStorage.getItem('smf_verified_name') || '',
        email: user.email || localStorage.getItem('smf_verified_email') || '',
        phone: user.phone || '',
        preferredSeat: user.preferredSeat || 'Window',
        preferredClass: user.preferredClass || 'Economy',
        preferredMeal: user.preferredMeal || 'Royal Rajasthani Thali (Veg)',
        homeAirport: user.homeAirport || 'DEL'
      });
    }
  }, [user]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateUser(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const userInitials = (formData.name || 'T')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--card-border, rgba(255, 255, 255, 0.1))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0284c7, #2563eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 800,
              fontSize: 17,
              flexShrink: 0
            }}>
              {userInitials || 'T'}
            </div>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0 }}>
                {formData.name || 'Traveler Profile'}
              </h3>
              <div style={{ fontSize: 11, color: '#f5af19', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700, marginTop: 2 }}>
                <Star size={12} fill="#f5af19" /> SelectMyFlight Gold Elite • {(wallet?.loyaltyPoints ?? 4250).toLocaleString()} Miles
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'var(--card-subtle-bg, rgba(255, 255, 255, 0.08))',
              border: '1px solid var(--card-border, rgba(255, 255, 255, 0.15))',
              color: 'var(--text-main, #cbd5e1)',
              width: 32,
              height: 32,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Section Tabs */}
        <div style={{ display: 'flex', gap: 6, padding: '12px 24px 0 24px', borderBottom: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))' }}>
          {[
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'wallet', label: `Wallet (₹${Number(wallet?.walletBalance ?? 2500).toLocaleString()})`, icon: Wallet },
            { id: 'travelers', label: `Co-Travelers (${travelers.length})`, icon: Users }
          ].map(tab => {
            const IconComp = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                style={{
                  background: active ? 'rgba(2, 132, 199, 0.16)' : 'transparent',
                  border: 'none',
                  borderBottom: active ? '2px solid #0284c7' : '2px solid transparent',
                  color: active ? '#38bdf8' : 'var(--text-muted, #64748b)',
                  padding: '8px 12px',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <IconComp size={14} /> {tab.label}
              </button>
            );
          })}
        </div>

        {activeSection === 'wallet' && (
          <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ background: 'rgba(0, 230, 118, 0.1)', border: '1px solid rgba(0, 230, 118, 0.35)', borderRadius: 12, padding: 14 }}>
                <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700 }}>SMF WALLET BALANCE</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#00e676', marginTop: 4 }}>
                  ₹{Number(wallet?.walletBalance ?? 2500).toLocaleString()}
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>Redeemable directly at Checkout</div>
              </div>
              <div style={{ background: 'rgba(245, 175, 25, 0.1)', border: '1px solid rgba(245, 175, 25, 0.35)', borderRadius: 12, padding: 14 }}>
                <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 700 }}>LOYALTY MILES</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: '#f5af19', marginTop: 4 }}>
                  {Number(wallet?.loyaltyPoints ?? 4250).toLocaleString()} pts
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 2 }}>+5% earned on every flight booking</div>
              </div>
            </div>

            <div style={{ background: 'var(--card-subtle-bg, rgba(255,255,255,0.04))', border: '1px solid var(--card-border, rgba(255,255,255,0.1))', borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Gift size={14} /> REFER A FRIEND & EARN ₹500 EACH
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, background: 'rgba(0,0,0,0.2)', padding: '8px 12px', borderRadius: 8 }}>
                <code style={{ fontSize: 14, fontWeight: 800, color: '#fbbf24' }}>{wallet?.referralCode || 'SMF-REF500'}</code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(wallet?.referralCode || 'SMF-REF500');
                    setCopiedRef(true);
                    setTimeout(() => setCopiedRef(false), 2000);
                  }}
                  style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', padding: '5px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                >
                  {copiedRef ? <Check size={12} /> : <Copy size={12} />} {copiedRef ? 'Copied' : 'Copy Code'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <input
                  type="text"
                  placeholder="Have a friend's referral code? Enter here..."
                  value={referralInput}
                  onChange={(e) => setReferralInput(e.target.value)}
                  style={{ flex: 1, background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '8px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600 }}
                />
                <button type="button" onClick={handleApplyReferral} className="btn-primary" style={{ padding: '8px 14px', fontSize: 12 }}>
                  Claim ₹500
                </button>
              </div>
              {referralMsg && (
                <div style={{ marginTop: 8, fontSize: 12, fontWeight: 700, color: referralMsg.ok ? '#00e676' : '#f87171' }}>
                  {referralMsg.text}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'travelers' && (
          <div style={{ padding: '20px 24px', maxHeight: 460, overflowY: 'auto' }}>
            <form onSubmit={handleAddTraveler} style={{ background: 'var(--card-subtle-bg, rgba(255,255,255,0.03))', border: '1px solid var(--card-border, rgba(255,255,255,0.08))', borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#38bdf8', marginBottom: 10 }}>SAVE FAMILY OR COLLEAGUE PROFILE (1-CLICK CHECKOUT AUTOFILL)</div>
              <div style={{ display: 'grid', gridTemplateColumns: '75px 1fr 1fr', gap: 8, marginBottom: 8 }}>
                <select value={newTraveler.title} onChange={(e) => setNewTraveler({ ...newTraveler, title: e.target.value })} style={{ background: 'var(--input-bg, #fff)', color: 'var(--input-text, #0f172a)', border: '1.5px solid var(--input-border, #cbd5e1)', borderRadius: 6, padding: 8, fontSize: 12 }}>
                  <option>Mr</option><option>Ms</option><option>Mrs</option><option>Master</option>
                </select>
                <input type="text" required placeholder="First Name *" value={newTraveler.firstName} onChange={(e) => setNewTraveler({ ...newTraveler, firstName: e.target.value })} style={{ background: 'var(--input-bg, #fff)', color: 'var(--input-text, #0f172a)', border: '1.5px solid var(--input-border, #cbd5e1)', borderRadius: 6, padding: 8, fontSize: 12 }} />
                <input type="text" placeholder="Last Name" value={newTraveler.lastName} onChange={(e) => setNewTraveler({ ...newTraveler, lastName: e.target.value })} style={{ background: 'var(--input-bg, #fff)', color: 'var(--input-text, #0f172a)', border: '1.5px solid var(--input-border, #cbd5e1)', borderRadius: 6, padding: 8, fontSize: 12 }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
                <input type="text" placeholder="Passport No (e.g. Z8923411)" value={newTraveler.passportNumber} onChange={(e) => setNewTraveler({ ...newTraveler, passportNumber: e.target.value })} style={{ background: 'var(--input-bg, #fff)', color: 'var(--input-text, #0f172a)', border: '1.5px solid var(--input-border, #cbd5e1)', borderRadius: 6, padding: 8, fontSize: 12 }} />
                <select value={newTraveler.gender} onChange={(e) => setNewTraveler({ ...newTraveler, gender: e.target.value })} style={{ background: 'var(--input-bg, #fff)', color: 'var(--input-text, #0f172a)', border: '1.5px solid var(--input-border, #cbd5e1)', borderRadius: 6, padding: 8, fontSize: 12 }}>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
                <button type="submit" className="btn-primary" style={{ padding: '8px 14px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Plus size={14} /> Save
                </button>
              </div>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {travelers.length === 0 ? (
                <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: 14 }}>No saved co-travelers yet. Add family or colleagues above!</div>
              ) : (
                travelers.map((trv) => (
                  <div key={trv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main, #fff)' }}>
                        {trv.title} {trv.firstName} {trv.lastName} <span style={{ fontSize: 11, color: '#94a3b8' }}>({trv.gender})</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#38bdf8' }}>
                        {trv.passportNumber ? `Passport: ${trv.passportNumber}` : 'Domestic Traveler'}
                      </div>
                    </div>
                    <button type="button" onClick={() => handleRemoveTraveler(trv.id)} style={{ background: 'rgba(239,68,68,0.15)', border: 'none', color: '#f87171', padding: 6, borderRadius: 6, cursor: 'pointer' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Profile Form */}
        {activeSection === 'profile' && <form onSubmit={handleSave} style={{ padding: '24px' }}>
          {saved && (
            <div style={{
              background: 'rgba(0, 230, 118, 0.15)',
              border: '1px solid #00e676',
              borderRadius: 8,
              padding: '10px 14px',
              color: '#00e676',
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 16
            }}>
              <CheckCircle2 size={16} /> Traveler preferences successfully updated!
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-muted, #475569)', marginBottom: 6 }}>Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                style={{
                  width: '100%',
                  background: 'var(--input-bg, #ffffff)',
                  border: '1.5px solid var(--input-border, #cbd5e1)',
                  color: 'var(--input-text, #0f172a)',
                  padding: '10px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-muted, #475569)', marginBottom: 6 }}>Contact Phone</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                style={{
                  width: '100%',
                  background: 'var(--input-bg, #ffffff)',
                  border: '1.5px solid var(--input-border, #cbd5e1)',
                  color: 'var(--input-text, #0f172a)',
                  padding: '10px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600
                }}
              />
            </div>
          </div>

          {/* Travel Preferences */}
          <div style={{
            background: 'var(--card-subtle-bg, rgba(255, 255, 255, 0.03))',
            border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
            borderRadius: 10,
            padding: '16px',
            marginBottom: 20
          }}>
            <h4 style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent-cyan, #0284c7)', textTransform: 'uppercase', marginBottom: 12 }}>
              Default Travel Preferences
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #475569)', marginBottom: 4 }}>Seat Preference</label>
                <select
                  value={formData.preferredSeat}
                  onChange={(e) => setFormData({ ...formData, preferredSeat: e.target.value })}
                  style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}
                >
                  <option value="Window">Window Seat</option>
                  <option value="Aisle">Aisle Seat</option>
                  <option value="Extra Legroom">Extra Legroom</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #475569)', marginBottom: 4 }}>Preferred Class</label>
                <select
                  value={formData.preferredClass}
                  onChange={(e) => setFormData({ ...formData, preferredClass: e.target.value })}
                  style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}
                >
                  <option value="Economy">Economy</option>
                  <option value="Premium Economy">Premium Economy</option>
                  <option value="Business">Business Class</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #475569)', marginBottom: 4 }}>Home Hub</label>
                <select
                  value={formData.homeAirport}
                  onChange={(e) => setFormData({ ...formData, homeAirport: e.target.value })}
                  style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '8px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}
                >
                  <option value="DEL">New Delhi (DEL)</option>
                  <option value="BOM">Mumbai (BOM)</option>
                  <option value="BLR">Bengaluru (BLR)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted, #475569)', marginBottom: 4 }}>Frequent Flyer ID</label>
                <input
                  type="text"
                  readOnly
                  value="SMF-GOLD-88902"
                  style={{ width: '100%', background: 'var(--card-subtle-bg, rgba(255, 255, 255, 0.04))', border: '1.5px solid var(--card-border, rgba(255, 255, 255, 0.1))', color: '#f5af19', padding: '8px', borderRadius: 6, fontSize: 12, fontWeight: 800 }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button
              type="submit"
              className="btn-primary"
              style={{ flex: 2, padding: '12px', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <Save size={16} /> Save Preferences
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                if (onSwitchAccount) onSwitchAccount();
              }}
              style={{
                flex: 1,
                padding: '12px',
                fontSize: 13,
                fontWeight: 700,
                background: 'rgba(2, 132, 199, 0.12)',
                border: '1.5px solid rgba(2, 132, 199, 0.35)',
                color: 'var(--accent-cyan, #0284c7)',
                borderRadius: 8,
                cursor: 'pointer'
              }}
            >
              Switch User
            </button>
          </div>
        </form>}
      </div>
    </div>
  );
}
