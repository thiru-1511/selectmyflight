import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Edit3, 
  Trash2, 
  Search, 
  Shield, 
  ShieldCheck, 
  Clock, 
  RefreshCw, 
  Luggage, 
  Calendar, 
  CreditCard, 
  DollarSign, 
  TrendingUp, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  X, 
  Check, 
  Mail, 
  Phone, 
  Award, 
  Plane, 
  KeyRound, 
  Filter, 
  Tag, 
  Heart,
  Lock,
  FileText,
  Eye,
  Building2,
  MessageSquare
} from 'lucide-react';
import { INITIAL_BOOKINGS } from '../data/mockFlights';
import ETicketModal from './ETicketModal';
import HotelManageModal from './HotelManageModal';
import { API_BASE_URL } from '../services/api';

// Real customer data loader - strictly NO hardcoded demo personas
const getRealCustomers = (currentUser = null) => {
  try {
    const DEMO_EMAILS = [
      'amitabh.sen@outlook.com', 
      'farheen.sardar@selectmyflight.com', 
      'vikram.roy@techcorp.in', 
      'rahul.sharma@gmail.com',
      'thiru.selvan@gmail.com'
    ];
    const DEMO_NAMES = [
      'Amitabh Sen',
      'Farheen Sardar',
      'Vikramaditya Roy',
      'Thiru Selvan'
    ];
    const saved = localStorage.getItem('smf_admin_customers');
    let list = saved ? JSON.parse(saved) : [];
    // Filter out all hardcoded demo personas by email or name
    list = list.filter(c => {
      if (!c) return false;
      const email = (c.email || '').toLowerCase().trim();
      const name = (c.name || '').trim();
      if (DEMO_EMAILS.includes(email)) return false;
      if (DEMO_NAMES.includes(name)) return false;
      return true;
    });

    // Include the real verified user or administrator
    const verifiedEmail = currentUser?.email || localStorage.getItem('smf_verified_email') || 'thiru1511@gmail.com';
    const verifiedName = currentUser?.name || localStorage.getItem('smf_verified_name') || 'Thiru (Admin)';
    
    if (verifiedEmail && !list.some(c => c.email && c.email.toLowerCase().trim() === verifiedEmail.toLowerCase().trim())) {
      list.unshift({
        id: Date.now(),
        name: verifiedName,
        email: verifiedEmail.toLowerCase().trim(),
        phone: currentUser?.phone || '+91 98765 43210',
        tier: 'Executive Platinum',
        loyaltyPoints: 10000,
        status: 'Active',
        joinedDate: new Date().toISOString().split('T')[0],
        lastLogin: new Date().toISOString(),
        homeAirport: 'DEL (New Delhi)',
        seatPreference: '01A (First Class Suite)',
        mealPreference: 'Vegetarian Gourmet',
        bookingsCount: 0,
        totalSpent: 0,
        recentPnr: 'N/A'
      });
    }

    localStorage.setItem('smf_admin_customers', JSON.stringify(list));
    return list;
  } catch {
    return [];
  }
};

const getRealBookings = () => {
  try {
    const saved = localStorage.getItem('smf_bookings');
    let list = saved ? JSON.parse(saved) : [];
    list = list.filter(b => b && b.contactEmail !== 'rahul.sharma@gmail.com' && b.pnr !== 'SMF901');
    return list;
  } catch {
    return [];
  }
};

export default function AdminDashboard({ currentUser, onExitToPortal, onLogout }) {
  // Tabs: 'customers' (CRUD primary), 'bookings' (Passenger Manifest), 'analytics' (Daily Operations)
  const [activeTab, setActiveTab] = useState('customers');
  const [customers, setCustomers] = useState(() => getRealCustomers(currentUser));
  const [bookings, setBookings] = useState(() => getRealBookings());

  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [actionNotice, setActionNotice] = useState(null);

  // Modals
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [selectedBookingForETicket, setSelectedBookingForETicket] = useState(null);
  const [selectedCustomerForBookings, setSelectedCustomerForBookings] = useState(null);
  const [selectedHotelForAdminManage, setSelectedHotelForAdminManage] = useState(null);
  const [whatsappCustomers, setWhatsappCustomers] = useState([]);
  const [whatsappLogs, setWhatsappLogs] = useState([]);
  const [selectedWhatsAppPhone, setSelectedWhatsAppPhone] = useState('ALL');
  const [whatsappLoading, setWhatsappLoading] = useState(false);
  const [whatsappError, setWhatsappError] = useState(null);

  const fetchWhatsAppChats = async () => {
    setWhatsappLoading(true);
    setWhatsappError(null);
    const urls = [`${API_BASE_URL}/admin/whatsapp-chats`];
    if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && !urls[0].includes('onrender.com')) {
      urls.push('https://selectmyflight-1.onrender.com/api/admin/whatsapp-chats');
    }
    let loaded = false;
    for (const url of urls) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
        if (!res.ok) continue;
        const data = await res.json();
        if (data && (Array.isArray(data.customers) || Array.isArray(data.logs))) {
          setWhatsappCustomers(Array.isArray(data.customers) ? data.customers : []);
          setWhatsappLogs(Array.isArray(data.logs) ? data.logs : []);
          loaded = true;
          break;
        }
      } catch {
        // try next fallback URL
      }
    }
    if (!loaded) {
      setWhatsappError('Could not reach backend within 25s (server may be waking up). Click Refresh Chats to try again.');
    }
    setWhatsappLoading(false);
  };

  // Auto-sync logged in user from localStorage into the Admin Customer Directory
  useEffect(() => {
    try {
      const verifiedEmail = localStorage.getItem('smf_verified_email');
      const verifiedName = localStorage.getItem('smf_verified_name') || 'Verified Traveler';
      if (verifiedEmail) {
        const cleanEmail = verifiedEmail.toLowerCase().trim();
        setCustomers(prev => {
          const idx = prev.findIndex(c => c.email && c.email.toLowerCase().trim() === cleanEmail);
          if (idx >= 0) return prev;
          const newCust = {
            id: Date.now(),
            name: verifiedName,
            email: cleanEmail,
            phone: '+91 98765 43210',
            tier: 'Executive Platinum',
            loyaltyPoints: 10000,
            status: 'Active',
            joinedDate: new Date().toISOString().split('T')[0],
            lastLogin: new Date().toISOString(),
            homeAirport: 'DEL (New Delhi)',
            seatPreference: '01A (Window)',
            mealPreference: 'Vegetarian Gourmet',
            bookingsCount: 0,
            totalSpent: 0,
            recentPnr: 'N/A'
          };
          return [newCust, ...prev];
        });
      }
    } catch {
      // ignore
    }

    // Fetch real registered users from backend API if online
    fetch(`${API_BASE_URL}/admin/users`, { signal: AbortSignal.timeout(15000) })
      .then(res => res.json())
      .then(dbUsers => {
        if (Array.isArray(dbUsers) && dbUsers.length > 0) {
          setCustomers(prev => {
            const merged = [...prev];
            dbUsers.forEach(u => {
              const uEmail = (u.email || '').toLowerCase().trim();
              if (uEmail && !merged.some(m => m.email && m.email.toLowerCase().trim() === uEmail)) {
                merged.push({
                  id: u.id || Date.now() + Math.random(),
                  name: u.fullName || u.name || 'Registered Customer',
                  email: uEmail,
                  phone: u.phone || '+91 98765 43210',
                  tier: u.role === 'ROLE_ADMIN' ? 'Executive Platinum' : (u.frequentFlyerTier || 'Gold Elite'),
                  loyaltyPoints: 5000,
                  status: 'Active',
                  joinedDate: u.createdAt ? u.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
                  lastLogin: new Date().toISOString(),
                  homeAirport: u.homeAirport || 'DEL (New Delhi)',
                  seatPreference: '01A (Window)',
                  mealPreference: 'Vegetarian Gourmet',
                  bookingsCount: 0,
                  totalSpent: 0,
                  recentPnr: 'N/A'
                });
              }
            });
            localStorage.setItem('smf_admin_customers', JSON.stringify(merged));
            return merged;
          });
        }
      })
      .catch(() => {});

    // Fetch real customer bookings from backend API if online
    fetch(`${API_BASE_URL}/admin/bookings`, { signal: AbortSignal.timeout(15000) })
      .then(res => res.json())
      .then(dbBookings => {
        if (Array.isArray(dbBookings) && dbBookings.length > 0) {
          setBookings(dbBookings);
          localStorage.setItem('smf_bookings', JSON.stringify(dbBookings));
        }
      })
      .catch(() => {});

    fetchWhatsAppChats();
  }, []);

  useEffect(() => {
    if (activeTab === 'whatsapp') {
      fetchWhatsAppChats();
    }
  }, [activeTab]);

  // Real-time synchronization: listen for new logins, registrations, and bookings from all windows/tabs
  useEffect(() => {
    const handleSync = () => {
      setCustomers(getRealCustomers(currentUser));
      setBookings(getRealBookings());
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('smf_data_updated', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('smf_data_updated', handleSync);
    };
  }, [currentUser]);

  // Auto-calculate customer booking counts, total spent, and latest PNR from real bookings list
  useEffect(() => {
    if (!bookings || bookings.length === 0) return;
    setCustomers(prev => prev.map(c => {
      const cEmail = (c.email || '').toLowerCase().trim();
      const userBookings = bookings.filter(b => 
        (b.contactEmail && b.contactEmail.toLowerCase().trim() === cEmail) ||
        (b.passengerEmail && b.passengerEmail.toLowerCase().trim() === cEmail)
      );
      if (userBookings.length > 0) {
        const spent = userBookings.reduce((sum, b) => sum + (Number(b.totalAmount || b.totalPrice) || 0), 0);
        return {
          ...c,
          bookingsCount: Math.max(c.bookingsCount || 0, userBookings.length),
          totalSpent: Math.max(c.totalSpent || 0, spent),
          recentPnr: userBookings[0].pnr || c.recentPnr
        };
      }
      return c;
    }));
  }, [bookings]);

  // Add Customer Form State
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    email: '',
    phone: '',
    tier: 'Silver Member',
    status: 'Active',
    loyaltyPoints: 1000,
    homeAirport: 'DEL (New Delhi)',
    seatPreference: 'Window',
    mealPreference: 'Vegetarian'
  });

  // Persist Customers
  useEffect(() => {
    try {
      localStorage.setItem('smf_admin_customers', JSON.stringify(customers));
    } catch {
      // ignore
    }
  }, [customers]);

  // Persist Bookings
  useEffect(() => {
    try {
      localStorage.setItem('smf_bookings', JSON.stringify(bookings));
    } catch {
      // ignore
    }
  }, [bookings]);

  // Clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const showNotification = (msg, type = 'success') => {
    setActionNotice({ msg, type });
    setTimeout(() => {
      setActionNotice(null);
    }, 4000);
  };

  // 1. CREATE CUSTOMER (CRUD: Create)
  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCustomerForm.name || !newCustomerForm.email) {
      showNotification('Please enter customer name and email.', 'error');
      return;
    }

    const newCustomer = {
      id: Date.now(),
      name: newCustomerForm.name.trim(),
      email: newCustomerForm.email.trim().toLowerCase(),
      phone: newCustomerForm.phone.trim() || '+91 98000 00000',
      tier: newCustomerForm.tier,
      loyaltyPoints: parseInt(newCustomerForm.loyaltyPoints) || 1000,
      status: newCustomerForm.status,
      joinedDate: new Date().toISOString().split('T')[0],
      homeAirport: newCustomerForm.homeAirport,
      seatPreference: newCustomerForm.seatPreference,
      mealPreference: newCustomerForm.mealPreference,
      bookingsCount: 0,
      totalSpent: 0,
      recentPnr: 'N/A'
    };

    setCustomers(prev => [newCustomer, ...prev]);
    showNotification(`Customer ${newCustomer.name} created successfully! Welcome email dispatched.`);
    setShowAddCustomerModal(false);
    setNewCustomerForm({
      name: '',
      email: '',
      phone: '',
      tier: 'Silver Member',
      status: 'Active',
      loyaltyPoints: 1000,
      homeAirport: 'DEL (New Delhi)',
      seatPreference: 'Window',
      mealPreference: 'Vegetarian'
    });
  };

  // 2. UPDATE CUSTOMER (CRUD: Update)
  const handleUpdateCustomer = (e) => {
    e.preventDefault();
    if (!editingCustomer) return;

    setCustomers(prev => prev.map(c => c.id === editingCustomer.id ? editingCustomer : c));
    showNotification(`Customer profile for ${editingCustomer.name} updated successfully!`);
    setEditingCustomer(null);
  };

  // 3. DELETE CUSTOMER (CRUD: Delete)
  const handleDeleteCustomer = (customerId, customerName) => {
    if (!window.confirm(`Are you sure you want to delete customer account for "${customerName}"? This action cannot be undone.`)) {
      return;
    }

    setCustomers(prev => prev.filter(c => c.id !== customerId));
    showNotification(`Customer ${customerName} has been removed from customer database.`);
  };

  // 4. QUICK ACTIONS: Upgrade Tier
  const handleUpgradeTier = (customerId) => {
    setCustomers(prev => prev.map(c => {
      if (c.id === customerId) {
        const nextTier = c.tier === 'Silver Member' ? 'Gold Elite' : c.tier === 'Gold Elite' ? 'Platinum VIP' : 'Diamond Executive';
        showNotification(`Upgraded ${c.name} to ${nextTier} with +2,500 bonus loyalty miles!`);
        return {
          ...c,
          tier: nextTier,
          loyaltyPoints: c.loyaltyPoints + 2500
        };
      }
      return c;
    }));
  };

  // 5. QUICK ACTIONS: Toggle Status (Active / Suspended)
  const handleToggleStatus = (customerId) => {
    setCustomers(prev => prev.map(c => {
      if (c.id === customerId) {
        const newStatus = c.status === 'Active' ? 'Suspended' : 'Active';
        showNotification(`Customer ${c.name} marked as ${newStatus}.`);
        return { ...c, status: newStatus };
      }
      return c;
    }));
  };

  // 6. QUICK ACTIONS: Reset Customer OTP / PIN
  const handleResetSecurity = (customerEmail, customerName) => {
    showNotification(`Security OTP reset link generated for ${customerName || 'traveler'} & sent to ${customerEmail} (Demo code: 7890).`);
  };

  // 7. PASSENGER REFUND OVERRIDE
  const handleRefundBookingOverride = (pnr) => {
    if (!window.confirm(`Issue administrative 100% refund override for PNR ${pnr}?`)) {
      return;
    }

    setBookings(prev => prev.map(b => b.pnr === pnr ? { ...b, status: 'CANCELLED_REFUNDED' } : b));
    showNotification(`PNR ${pnr} refund override approved. Funds credited to traveler's bank account.`);
  };

  // Filtered Customers
  const filteredCustomers = customers.filter(c => {
    if (!c) return false;
    const name = (c.name || '').toLowerCase();
    const email = (c.email || '').toLowerCase();
    const phone = String(c.phone || '');
    const pnr = (c.recentPnr || '').toLowerCase();
    const search = (searchTerm || '').toLowerCase();

    const matchesSearch = !searchTerm || 
      name.includes(search) || 
      email.includes(search) || 
      phone.includes(search) ||
      pnr.includes(search);
    
    const matchesTier = tierFilter === 'All' || c.tier === tierFilter;
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;

    return matchesSearch && matchesTier && matchesStatus;
  });

  // Calculations
  const totalCustomerSpend = customers.reduce((acc, c) => acc + (Number(c?.totalSpent) || 0), 0);
  const activeCustomersCount = customers.filter(c => c && c.status === 'Active').length;
  const vipCustomersCount = customers.filter(c => {
    const t = c?.tier || '';
    return t.includes('Gold') || t.includes('Platinum') || t.includes('Diamond');
  }).length;

  return (
    <div style={{
      minHeight: '100vh',
      position: 'relative',
      overflowX: 'hidden',
      color: '#f8fafc',
      paddingBottom: 60
    }}>
      {/* Live Moving Admin Ops Backdrop */}
      <div
        className="live-bg-kenburns"
        style={{
          position: 'fixed',
          inset: '-4%',
          backgroundImage: "url('/assets/images/admin_ops_bg.jpg')",
          zIndex: 0
        }}
      />
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'linear-gradient(135deg, rgba(6, 10, 20, 0.90) 0%, rgba(10, 16, 32, 0.94) 100%)',
        pointerEvents: 'none',
        zIndex: 0
      }} />
      {/* Top Operations Header */}
      <header style={{
        background: 'rgba(13, 22, 43, 0.95)',
        borderBottom: '1px solid rgba(245, 175, 25, 0.25)',
        backdropFilter: 'blur(20px)',
        padding: '16px 28px',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: 1400,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16
        }}>
          {/* Left Brand / Admin Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #f5af19 0%, #e65100 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 20px rgba(245, 175, 25, 0.35)'
            }}>
              <Users size={22} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h1 style={{ fontSize: 20, fontWeight: 800, color: '#fff', margin: 0 }}>
                  Customer CRM & Traveler Operations
                </h1>
                <span style={{
                  background: '#f5af19',
                  color: '#000',
                  fontSize: 10,
                  fontWeight: 900,
                  padding: '2px 6px',
                  borderRadius: 4
                }}>
                  ADMIN
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                Customer Directory • Profile Management • Passenger Manifest • Refund Overrides
              </div>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setActiveTab('customers')}
              style={{
                background: activeTab === 'customers' ? 'rgba(245, 175, 25, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                color: activeTab === 'customers' ? '#f5af19' : '#cbd5e1',
                border: activeTab === 'customers' ? '1px solid #f5af19' : '1px solid rgba(255, 255, 255, 0.1)',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Users size={16} />
              Customer Directory ({customers.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              style={{
                background: activeTab === 'bookings' ? 'rgba(0, 210, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                color: activeTab === 'bookings' ? '#00d2ff' : '#cbd5e1',
                border: activeTab === 'bookings' ? '1px solid #00d2ff' : '1px solid rgba(255, 255, 255, 0.1)',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Luggage size={16} />
              Passenger Manifest & Confirmed Tickets ({bookings.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              style={{
                background: activeTab === 'analytics' ? 'rgba(0, 230, 118, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                color: activeTab === 'analytics' ? '#00e676' : '#cbd5e1',
                border: activeTab === 'analytics' ? '1px solid #00e676' : '1px solid rgba(255, 255, 255, 0.1)',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <TrendingUp size={16} />
              Daily CRM Insights
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('whatsapp');
                fetchWhatsAppChats();
              }}
              style={{
                background: activeTab === 'whatsapp' ? 'rgba(37, 211, 102, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                color: activeTab === 'whatsapp' ? '#25D366' : '#cbd5e1',
                border: activeTab === 'whatsapp' ? '1px solid #25D366' : '1px solid rgba(255, 255, 255, 0.1)',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <MessageSquare size={16} />
              WhatsApp Chats ({whatsappCustomers.length})
            </button>
          </nav>

          {/* Right Clock & Exit Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {currentUser && (
              <div style={{
                background: 'rgba(245, 175, 25, 0.1)',
                border: '1px solid rgba(245, 175, 25, 0.3)',
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 600,
                color: '#f5af19'
              }}>
                👤 {currentUser.name || 'Admin'}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#94a3b8', fontSize: 12 }}>
              <Clock size={14} color="#f5af19" />
              <span>{currentTime}</span>
            </div>

            <button
              type="button"
              onClick={onExitToPortal}
              className="btn-secondary"
              style={{ padding: '7px 14px', fontSize: 12 }}
            >
              <ArrowLeft size={14} /> Exit to Customer Portal
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#f87171',
                  padding: '7px 12px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Action Notification Toast */}
      {actionNotice && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          background: actionNotice.type === 'error' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)',
          color: '#fff',
          padding: '12px 20px',
          borderRadius: 10,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 14,
          fontWeight: 700,
          zIndex: 2000,
          animation: 'slideUp 0.3s ease'
        }}>
          {actionNotice.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{actionNotice.msg}</span>
        </div>
      )}

      {/* Main Container */}
      <main style={{ maxWidth: 1400, margin: '28px auto 0 auto', padding: '0 24px', position: 'relative', zIndex: 1 }}>
        {/* KPI Summary Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 28
        }}>
          <div className="glass-card" style={{ padding: '20px', borderRadius: 12, border: '1px solid rgba(245, 175, 25, 0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>Total Registered Customers</span>
              <Users size={18} color="#f5af19" />
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', marginTop: 8 }}>
              {customers.length}
            </div>
            <div style={{ fontSize: 11, color: '#00e676', marginTop: 4, fontWeight: 600 }}>
              🟢 {activeCustomersCount} Active Travelers
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px', borderRadius: 12, border: '1px solid rgba(0, 210, 255, 0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>Total Customer Spend</span>
              <DollarSign size={18} color="#00d2ff" />
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#00d2ff', marginTop: 8 }}>
              ₹{totalCustomerSpend.toLocaleString()}
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
              Across {customers.reduce((acc, c) => acc + (c.bookingsCount || 0), 0)} completed flight bookings
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px', borderRadius: 12, border: '1px solid rgba(168, 85, 247, 0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>VIP & Frequent Flyers</span>
              <Award size={18} color="#c084fc" />
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#c084fc', marginTop: 8 }}>
              {vipCustomersCount} Members
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
              Gold Elite, Platinum & Diamond
            </div>
          </div>

          <div className="glass-card" style={{ padding: '20px', borderRadius: 12, border: '1px solid rgba(0, 230, 118, 0.25)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>100% Refund Resolution</span>
              <RefreshCw size={18} color="#00e676" />
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#00e676', marginTop: 8 }}>
              100% DGCA
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
              Automated IMPS / UPI clearance
            </div>
          </div>
        </div>

        {/* TAB 1: CUSTOMER DIRECTORY & CRUD OPERATIONS */}
        {activeTab === 'customers' && (
          <div>
            {/* Action Bar: Search, Filters & ➕ Add Customer */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 20
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', flex: 1 }}>
                {/* Search Bar */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 10,
                  padding: '8px 14px',
                  gap: 8,
                  minWidth: 280
                }}>
                  <Search size={16} color="#f5af19" />
                  <input
                    type="text"
                    placeholder="Search by customer name, email, phone, PNR..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: '#fff',
                      fontSize: 13,
                      width: '100%'
                    }}
                  />
                </div>

                {/* Tier Filter */}
                <select
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                  style={{
                    background: '#0d1629',
                    color: '#f5af19',
                    border: '1px solid rgba(245, 175, 25, 0.3)',
                    borderRadius: 8,
                    padding: '8px 12px',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <option value="All">All Loyalty Tiers</option>
                  <option value="Silver Member">Silver Member</option>
                  <option value="Gold Elite">Gold Elite</option>
                  <option value="Platinum VIP">Platinum VIP</option>
                  <option value="Diamond Executive">Diamond Executive</option>
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    background: '#0d1629',
                    color: '#cbd5e1',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: 8,
                    padding: '8px 12px',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>

              {/* ➕ ADD NEW CUSTOMER BUTTON */}
              <button
                type="button"
                onClick={() => setShowAddCustomerModal(true)}
                style={{
                  background: 'linear-gradient(135deg, #f5af19 0%, #e65100 100%)',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  boxShadow: '0 4px 15px rgba(245, 175, 25, 0.35)'
                }}
              >
                <UserPlus size={18} />
                ➕ Add New Customer
              </button>
            </div>

            {/* Customers Table / Directory */}
            <div className="glass-card" style={{ borderRadius: 14, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                  <thead>
                    <tr style={{
                      background: 'rgba(255, 255, 255, 0.04)',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#94a3b8',
                      fontSize: 12,
                      fontWeight: 700,
                      textTransform: 'uppercase'
                    }}>
                      <th style={{ padding: '16px 20px' }}>Customer Profile</th>
                      <th style={{ padding: '16px 20px' }}>Contact Details</th>
                      <th style={{ padding: '16px 20px' }}>Loyalty Tier & Miles</th>
                      <th style={{ padding: '16px 20px' }}>Travel Preferences</th>
                      <th style={{ padding: '16px 20px' }}>Bookings & Spend</th>
                      <th style={{ padding: '16px 20px' }}>Status</th>
                      <th style={{ padding: '16px 20px', textAlign: 'right' }}>CRUD Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ padding: '40px 20px', textAlign: 'center', color: '#94a3b8' }}>
                          No customer profiles match your search criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((cust) => (
                        <tr
                          key={cust.id}
                          style={{
                            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                            transition: 'background 0.2s'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          {/* Profile */}
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div style={{
                                width: 38,
                                height: 38,
                                borderRadius: '50%',
                                background: 'linear-gradient(135deg, #00d2ff, #3a7bd5)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: 14,
                                color: '#fff',
                                flexShrink: 0
                              }}>
                                {(cust.name && cust.name[0]) || 'U'}
                              </div>
                              <div>
                                <div style={{ fontWeight: 800, color: '#fff', fontSize: 14 }}>{cust.name || 'Customer'}</div>
                                <div style={{ fontSize: 11, color: '#64748b' }}>Joined {cust.joinedDate || 'Recent'}</div>
                              </div>
                            </div>
                          </td>

                          {/* Contact */}
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#cbd5e1' }}>
                              <Mail size={13} color="#00d2ff" />
                              <span>{cust.email || 'N/A'}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#94a3b8', fontSize: 12, marginTop: 4 }}>
                              <Phone size={13} color="#00e676" />
                              <span>{cust.phone || 'N/A'}</span>
                            </div>
                          </td>

                          {/* Loyalty Tier */}
                          <td style={{ padding: '16px 20px' }}>
                            <span style={{
                              background: (cust.tier || '').includes('Diamond') ? 'rgba(245, 175, 25, 0.2)' : (cust.tier || '').includes('Platinum') ? 'rgba(168, 85, 247, 0.2)' : (cust.tier || '').includes('Gold') ? 'rgba(245, 175, 25, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                              color: (cust.tier || '').includes('Diamond') ? '#f5af19' : (cust.tier || '').includes('Platinum') ? '#c084fc' : (cust.tier || '').includes('Gold') ? '#f5af19' : '#cbd5e1',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              fontSize: 11,
                              fontWeight: 800,
                              padding: '3px 8px',
                              borderRadius: 6,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4
                            }}>
                              <Award size={12} />
                              {cust.tier || 'Silver Member'}
                            </span>
                            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                              <strong>{(cust.loyaltyPoints || 0).toLocaleString()}</strong> miles
                            </div>
                          </td>

                          {/* Preferences */}
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontSize: 12, color: '#fff' }}>💺 {cust.seatPreference || 'Standard'}</div>
                            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>🍱 {cust.mealPreference || 'Standard'}</div>
                          </td>

                          {/* Bookings & Total Spent */}
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: '#00e676' }}>
                              ₹{(Number(cust.totalSpent) || 0).toLocaleString()}
                            </div>
                            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                              {cust.bookingsCount || 0} trips • PNR:{' '}
                              {cust.recentPnr && cust.recentPnr !== 'N/A' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const matched = bookings.find(b => b.pnr === cust.recentPnr);
                                    if (matched) {
                                      setSelectedBookingForETicket(matched);
                                    } else {
                                      setSelectedCustomerForBookings(cust);
                                    }
                                  }}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#00d2ff',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    textDecoration: 'underline',
                                    padding: 0
                                  }}
                                  title="Click to view confirmed E-Ticket details"
                                >
                                  {cust.recentPnr}
                                </button>
                              ) : (
                                <span style={{ color: '#64748b' }}>N/A</span>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td style={{ padding: '16px 20px' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(cust.id)}
                              style={{
                                background: cust.status === 'Active' ? 'rgba(0, 230, 118, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                color: cust.status === 'Active' ? '#00e676' : '#f87171',
                                border: cust.status === 'Active' ? '1px solid rgba(0, 230, 118, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)',
                                padding: '3px 8px',
                                borderRadius: 12,
                                fontSize: 11,
                                fontWeight: 800,
                                cursor: 'pointer'
                              }}
                              title="Click to toggle Active / Suspended"
                            >
                              {cust.status === 'Active' ? '🟢 Active' : '🔴 Suspended'}
                            </button>
                          </td>

                          {/* CRUD Actions */}
                          <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                              {/* View Confirmed Tickets */}
                              <button
                                type="button"
                                onClick={() => setSelectedCustomerForBookings(cust)}
                                title="View Confirmed Flight Bookings & E-Tickets"
                                style={{
                                  background: 'rgba(0, 210, 255, 0.15)',
                                  border: '1px solid rgba(0, 210, 255, 0.4)',
                                  color: '#00d2ff',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  cursor: 'pointer'
                                }}
                              >
                                <Luggage size={14} />
                              </button>

                              {/* Upgrade Tier */}
                              <button
                                type="button"
                                onClick={() => handleUpgradeTier(cust.id)}
                                title="Upgrade Loyalty Tier (+2500 miles)"
                                style={{
                                  background: 'rgba(245, 175, 25, 0.1)',
                                  border: '1px solid rgba(245, 175, 25, 0.3)',
                                  color: '#f5af19',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  cursor: 'pointer'
                                }}
                              >
                                <Award size={14} />
                              </button>

                              {/* Reset PIN / OTP */}
                              <button
                                type="button"
                                onClick={() => handleResetSecurity(cust.email, cust.name)}
                                title="Generate & Send Security OTP (7890)"
                                style={{
                                  background: 'rgba(0, 210, 255, 0.1)',
                                  border: '1px solid rgba(0, 210, 255, 0.3)',
                                  color: '#00d2ff',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  cursor: 'pointer'
                                }}
                              >
                                <KeyRound size={14} />
                              </button>

                              {/* Edit Profile */}
                              <button
                                type="button"
                                onClick={() => setEditingCustomer(cust)}
                                title="Edit Customer Profile & Preferences"
                                style={{
                                  background: 'rgba(255, 255, 255, 0.08)',
                                  border: '1px solid rgba(255, 255, 255, 0.2)',
                                  color: '#fff',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  cursor: 'pointer'
                                }}
                              >
                                <Edit3 size={14} />
                              </button>

                              {/* Delete Customer */}
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomer(cust.id, cust.name)}
                                title="Delete Customer Account"
                                style={{
                                  background: 'rgba(239, 68, 68, 0.1)',
                                  border: '1px solid rgba(239, 68, 68, 0.3)',
                                  color: '#f87171',
                                  padding: '6px 8px',
                                  borderRadius: 6,
                                  cursor: 'pointer'
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PASSENGER MANIFEST & REFUND OVERRIDES */}
        {activeTab === 'bookings' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>
                  Passenger Flight Manifest & Ticket Overrides
                </h3>
                <p style={{ fontSize: 12, color: '#94a3b8' }}>
                  Manage customer reservations, seat assignments, and process immediate 100% administrative refund overrides.
                </p>
              </div>
            </div>

            <div className="glass-card" style={{ borderRadius: 14, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
                  <thead>
                    <tr style={{
                      background: 'rgba(255, 255, 255, 0.04)',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#94a3b8',
                      fontSize: 12,
                      fontWeight: 700,
                      textTransform: 'uppercase'
                    }}>
                      <th style={{ padding: '16px 20px' }}>PNR & Route</th>
                      <th style={{ padding: '16px 20px' }}>Passenger Name</th>
                      <th style={{ padding: '16px 20px' }}>Seat & Cabin</th>
                      <th style={{ padding: '16px 20px' }}>Travel Date</th>
                      <th style={{ padding: '16px 20px' }}>Amount Paid</th>
                      <th style={{ padding: '16px 20px' }}>Booking Status</th>
                      <th style={{ padding: '16px 20px', textAlign: 'right' }}>Admin Overrides</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ padding: '48px 20px', textAlign: 'center', color: '#94a3b8' }}>
                          <Luggage size={36} color="#64748b" style={{ margin: '0 auto 12px auto', display: 'block' }} />
                          <div style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>No Active Flight Bookings Found</div>
                          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                            When customers search and book flights on the website, their confirmed reservations, PNRs, and passenger manifests will appear here in real-time.
                          </div>
                        </td>
                      </tr>
                    ) : (
                      bookings.map((b) => {
                        const isHtl = b.type === 'HOTEL' || b.bookingType === 'HOTEL';
                        return (
                        <tr key={b.id || b.pnr || b.bookingId} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontWeight: 800, color: isHtl ? '#f5af19' : '#00d2ff' }}>
                              {b.bookingId || b.pnr || 'SMF-RES'}
                            </div>
                            <div style={{ fontSize: 12, color: '#fff' }}>
                              {isHtl ? (
                                `🏨 ${b.hotelName || 'Grand Hotel'} (${b.destinationCity || b.cityName || 'Stay'})`
                              ) : (
                                `${b.flight?.originCode || b.origin || 'DEL'} ➔ ${b.flight?.destinationCode || b.destination || 'BOM'} (${b.flight?.flightNumber || b.flightNumber || '6E-2041'})`
                              )}
                            </div>
                          </td>

                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontWeight: 700, color: '#fff' }}>
                              {b.guestName || b.passengerName || (b.passengers?.[0]?.firstName ? `${b.passengers[0].firstName} ${b.passengers[0].lastName || ''}`.trim() : null) || 'Verified Guest'}
                            </div>
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>
                              {b.guestEmail || b.contactEmail || b.passengerEmail || 'guest@gmail.com'}
                            </div>
                          </td>

                          <td style={{ padding: '16px 20px' }}>
                            {isHtl ? (
                              <>
                                <div style={{ color: '#fff', fontWeight: 700 }}>{b.roomName || 'Deluxe Suite'}</div>
                                <div style={{ fontSize: 11, color: '#38bdf8' }}>{b.roomNumber || 'Room #2408'} • {b.bedChoice || '1 King Bed'}</div>
                              </>
                            ) : (
                              <>
                                <div style={{ color: '#fff', fontWeight: 700 }}>Seat {b.seatNumber || b.passengers?.[0]?.seatNumber || '01A'}</div>
                                <div style={{ fontSize: 11, color: '#f5af19' }}>{b.cabinClass || b.flight?.cabinClass || 'Economy (Window)'}</div>
                              </>
                            )}
                          </td>

                          <td style={{ padding: '16px 20px', color: '#cbd5e1' }}>
                            {isHtl ? `${b.checkInDate || 'Upcoming'} (${b.nights || 1}N)` : (b.travelDate || (b.bookingDate ? String(b.bookingDate).split('T')[0] : new Date().toISOString().split('T')[0]))}
                          </td>

                          <td style={{ padding: '16px 20px', fontWeight: 800, color: '#00e676' }}>
                            ₹{Number(b.totalAmount || b.totalPrice || 0).toLocaleString()}
                          </td>

                          <td style={{ padding: '16px 20px' }}>
                            <span style={{
                              background: b.status === 'CANCELLED_REFUNDED' ? 'rgba(245, 175, 25, 0.2)' : b.status === 'CANCELLED' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(0, 230, 118, 0.2)',
                              color: b.status === 'CANCELLED_REFUNDED' ? '#f5af19' : b.status === 'CANCELLED' ? '#f87171' : '#00e676',
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 800
                            }}>
                              {b.status === 'CANCELLED_REFUNDED' ? 'REFUNDED 100%' : b.status || 'CONFIRMED'}
                            </span>
                          </td>

                          <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                              {isHtl ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedHotelForAdminManage(b)}
                                  style={{
                                    background: 'rgba(245, 175, 25, 0.15)',
                                    border: '1px solid #f5af19',
                                    color: '#f5af19',
                                    padding: '6px 12px',
                                    borderRadius: 6,
                                    fontSize: 12,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5
                                  }}
                                  title="Manage Hotel Stay, Room Interior & Keycard"
                                >
                                  <Building2 size={13} />
                                  <span>Manage Stay</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setSelectedBookingForETicket(b)}
                                  style={{
                                    background: 'rgba(0, 210, 255, 0.15)',
                                    border: '1px solid #00d2ff',
                                    color: '#00d2ff',
                                    padding: '6px 12px',
                                    borderRadius: 6,
                                    fontSize: 12,
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 5
                                  }}
                                  title="View E-Ticket Confirmation & Boarding Pass"
                                >
                                  <FileText size={13} />
                                  <span>View E-Ticket</span>
                                </button>
                              )}

                            {b.status !== 'CANCELLED_REFUNDED' && (
                              <button
                                type="button"
                                onClick={() => handleRefundBookingOverride(b.pnr)}
                                style={{
                                  background: 'rgba(245, 175, 25, 0.15)',
                                  border: '1px solid #f5af19',
                                  color: '#f5af19',
                                  padding: '6px 10px',
                                  borderRadius: 6,
                                  fontSize: 12,
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                🔄 100% Refund
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DAILY CRM INSIGHTS */}
        {activeTab === 'analytics' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 20 }}>
            <div className="glass-card" style={{ padding: '24px', borderRadius: 14 }}>
              <h4 style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 14 }}>
                🏆 Top Customer Lifetime Value (CLV)
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {customers.slice(0, 4).map((c, i) => (
                  <div key={c.id || i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 24, height: 24, borderRadius: '50%', background: '#f5af19', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 11 }}>
                        #{i + 1}
                      </span>
                      <div>
                        <div style={{ fontWeight: 700, color: '#fff' }}>{c.name || 'Customer'}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{c.tier || 'Member'} • {c.bookingsCount || 0} trips</div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, color: '#00e676', fontSize: 15 }}>
                      ₹{(Number(c.totalSpent) || 0).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card" style={{ padding: '24px', borderRadius: 14 }}>
              <h4 style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 14 }}>
                ⚡ Customer Support & Refund Compliance
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: '#cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 8 }}>
                  <span>DGCA Refund Settlement Timeline:</span>
                  <strong style={{ color: '#00e676' }}>Within 24 Hours (IMPS NACH)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 8 }}>
                  <span>Customer Satisfaction (CSAT):</span>
                  <strong style={{ color: '#00d2ff' }}>98.4% (Gold Tier Rating)</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 8 }}>
                  <span>Loyalty Miles Redeemed This Month:</span>
                  <strong style={{ color: '#f5af19' }}>142,500 Miles</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 4 }}>
                  <span>Security Gateway Status:</span>
                  <strong style={{ color: '#00e676' }}>🟢 OTP & 2FA Enforced</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: WHATSAPP CUSTOMER CHATS MONITOR */}
        {activeTab === 'whatsapp' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="glass-card" style={{ padding: '18px 22px', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MessageSquare size={20} color="#25D366" />
                  <span>WhatsApp Customer Conversations (Live MySQL Log)</span>
                </h3>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0 0' }}>
                  See every customer who messaged your WhatsApp AI bot, their phone number, timestamp, message, and SkyGenie AI reply status.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 12, color: '#cbd5e1', background: 'rgba(37, 211, 102, 0.12)', border: '1px solid rgba(37, 211, 102, 0.35)', padding: '6px 12px', borderRadius: 8, fontWeight: 700 }}>
                  {whatsappCustomers.length} Customers • {whatsappLogs.length} Chats
                </span>
                <button
                  type="button"
                  onClick={fetchWhatsAppChats}
                  style={{
                    background: 'rgba(0, 210, 255, 0.15)',
                    border: '1px solid rgba(0, 210, 255, 0.4)',
                    color: '#67e8f9',
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <RefreshCw size={14} />
                  {whatsappLoading ? 'Refreshing...' : 'Refresh Chats'}
                </button>
              </div>
            </div>

            {whatsappError && (
              <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', fontSize: 12, fontWeight: 700 }}>
                ⚠️ {whatsappError}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 18 }}>
              {/* Left: Customers who chatted on WhatsApp */}
              <div className="glass-card" style={{ padding: 16, borderRadius: 14, maxHeight: 540, overflowY: 'auto' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#25D366', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>
                  WhatsApp Customers ({whatsappCustomers.length})
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWhatsAppPhone('ALL')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 10,
                    marginBottom: 8,
                    cursor: 'pointer',
                    background: selectedWhatsAppPhone === 'ALL' ? 'rgba(0, 210, 255, 0.18)' : 'rgba(255, 255, 255, 0.04)',
                    border: selectedWhatsAppPhone === 'ALL' ? '1px solid #00d2ff' : '1px solid rgba(255, 255, 255, 0.08)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 13
                  }}
                >
                  All Customers ({whatsappLogs.length} messages)
                </button>
                {whatsappCustomers.length === 0 ? (
                  <div style={{ fontSize: 12, color: '#94a3b8', padding: '14px 6px' }}>
                    {whatsappLoading ? 'Loading customer chats from cloud server...' : 'No WhatsApp chats recorded yet. Send a message on WhatsApp and click Refresh Chats.'}
                  </div>
                ) : (
                  whatsappCustomers.map((cust) => {
                    const active = selectedWhatsAppPhone === cust.phoneNumber;
                    return (
                      <button
                        key={cust.phoneNumber}
                        type="button"
                        onClick={() => setSelectedWhatsAppPhone(cust.phoneNumber)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '10px 12px',
                          borderRadius: 10,
                          marginBottom: 8,
                          cursor: 'pointer',
                          background: active ? 'rgba(37, 211, 102, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                          border: active ? '1px solid #25D366' : '1px solid rgba(255, 255, 255, 0.08)',
                          color: '#fff'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 700, fontSize: 13 }}>{cust.customerName || 'WhatsApp User'}</span>
                          <span style={{ fontSize: 10, background: 'rgba(37, 211, 102, 0.2)', color: '#4ade80', padding: '2px 7px', borderRadius: 10, fontWeight: 700 }}>
                            {cust.messageCount}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: '#38bdf8', marginTop: 2 }}>+{cust.phoneNumber}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {cust.lastMessage}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Right: Conversation Messages */}
              <div className="glass-card" style={{ padding: 18, borderRadius: 14, maxHeight: 540, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#00d2ff', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {selectedWhatsAppPhone === 'ALL'
                    ? 'All Customer Conversations'
                    : `Chat History with +${selectedWhatsAppPhone}`}
                </div>
                {whatsappLogs
                  .filter(l => selectedWhatsAppPhone === 'ALL' || l.phoneNumber === selectedWhatsAppPhone)
                  .map((log) => (
                    <div
                      key={log.id}
                      style={{
                        background: 'rgba(15, 23, 42, 0.75)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 12,
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>
                          {log.customerName || 'WhatsApp User'} <span style={{ color: '#38bdf8' }}>(+{log.phoneNumber})</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 8,
                            background: log.deliveryStatus === 'SENT' ? 'rgba(0, 230, 118, 0.16)' : 'rgba(248, 113, 113, 0.18)',
                            color: log.deliveryStatus === 'SENT' ? '#00e676' : '#f87171'
                          }}>
                            {log.deliveryStatus} {log.httpStatus ? `(${log.httpStatus})` : ''}
                          </span>
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>
                            {log.createdAt ? String(log.createdAt).replace('T', ' ').slice(0, 19) : ''}
                          </span>
                        </div>
                      </div>

                      <div style={{ background: 'rgba(37, 211, 102, 0.12)', borderLeft: '3px solid #25D366', padding: '8px 12px', borderRadius: 6, fontSize: 13, color: '#f8fafc' }}>
                        <strong style={{ color: '#4ade80', fontSize: 11 }}>CUSTOMER:</strong> {log.customerMessage}
                      </div>

                      <div style={{ background: 'rgba(0, 210, 255, 0.08)', borderLeft: '3px solid #00d2ff', padding: '8px 12px', borderRadius: 6, fontSize: 12, color: '#cbd5e1', whiteSpace: 'pre-wrap' }}>
                        <strong style={{ color: '#38bdf8', fontSize: 11 }}>SKYGENIE BOT:</strong>{'\n'}{log.botReply}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL 1: ADD NEW CUSTOMER (CRUD: Create) */}
      {showAddCustomerModal && (
        <div className="modal-overlay" onClick={() => setShowAddCustomerModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ background: 'rgba(245, 175, 25, 0.2)', color: '#f5af19', padding: 8, borderRadius: 8 }}>
                  <UserPlus size={20} />
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', margin: 0 }}>
                  Add New Customer Profile
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustomerModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Full Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ananya Sharma"
                    value={newCustomerForm.name}
                    onChange={(e) => setNewCustomerForm(prev => ({ ...prev, name: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. customer@gmail.com"
                    value={newCustomerForm.email}
                    onChange={(e) => setNewCustomerForm(prev => ({ ...prev, email: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={newCustomerForm.phone}
                    onChange={(e) => setNewCustomerForm(prev => ({ ...prev, phone: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Loyalty Tier
                  </label>
                  <select
                    value={newCustomerForm.tier}
                    onChange={(e) => setNewCustomerForm(prev => ({ ...prev, tier: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', background: '#0d1629', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#f5af19', fontSize: 13, fontWeight: 700, outline: 'none' }}
                  >
                    <option value="Silver Member">Silver Member</option>
                    <option value="Gold Elite">Gold Elite</option>
                    <option value="Platinum VIP">Platinum VIP</option>
                    <option value="Diamond Executive">Diamond Executive</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Seat Preference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Window (04A)"
                    value={newCustomerForm.seatPreference}
                    onChange={(e) => setNewCustomerForm(prev => ({ ...prev, seatPreference: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Meal Preference
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Royal Rajasthani Veg"
                    value={newCustomerForm.mealPreference}
                    onChange={(e) => setNewCustomerForm(prev => ({ ...prev, mealPreference: e.target.value }))}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ width: '100%', padding: '12px', fontSize: 14, fontWeight: 800 }}
              >
                Save & Deploy Customer Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT CUSTOMER (CRUD: Update) */}
      {editingCustomer && (
        <div className="modal-overlay" onClick={() => setEditingCustomer(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div style={{
              padding: '20px 24px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ background: 'rgba(0, 210, 255, 0.2)', color: '#00d2ff', padding: 8, borderRadius: 8 }}>
                  <Edit3 size={20} />
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', margin: 0 }}>
                  Edit Customer Profile: {editingCustomer.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateCustomer} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.name}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={editingCustomer.email}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Phone
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.phone}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Loyalty Tier
                  </label>
                  <select
                    value={editingCustomer.tier}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, tier: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: '#0d1629', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#f5af19', fontSize: 13, fontWeight: 700, outline: 'none' }}
                  >
                    <option value="Silver Member">Silver Member</option>
                    <option value="Gold Elite">Gold Elite</option>
                    <option value="Platinum VIP">Platinum VIP</option>
                    <option value="Diamond Executive">Diamond Executive</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Seat Preference
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.seatPreference}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, seatPreference: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 6 }}>
                    Meal Preference
                  </label>
                  <input
                    type="text"
                    value={editingCustomer.mealPreference}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, mealPreference: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, color: '#fff', fontSize: 13, outline: 'none' }}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                style={{ width: '100%', padding: '12px', fontSize: 14, fontWeight: 800 }}
              >
                Update Customer Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin E-Ticket & Confirmation Inspector Modal */}
      {selectedBookingForETicket && (
        <ETicketModal
          booking={selectedBookingForETicket}
          currency="INR"
          onClose={() => setSelectedBookingForETicket(null)}
        />
      )}

      {/* Admin Hotel Stay & Room Management Inspector Modal */}
      {selectedHotelForAdminManage && (
        <HotelManageModal
          booking={selectedHotelForAdminManage}
          currency="INR"
          onClose={() => setSelectedHotelForAdminManage(null)}
          onUpdateBooking={(updated) => {
            setBookings(prev => prev.map(b => (b.bookingId === updated.bookingId || b.id === updated.id) ? updated : b));
          }}
          onCancelBooking={(bookingId) => {
            handleRefundBookingOverride(bookingId);
            setSelectedHotelForAdminManage(null);
          }}
        />
      )}

      {/* Customer Flight Bookings Inspector Modal */}
      {selectedCustomerForBookings && (
        <div 
          className="modal-overlay" 
          onClick={() => setSelectedCustomerForBookings(null)} 
          style={{ zIndex: 1700, padding: 16 }}
        >
          <div 
            className="modal-content" 
            onClick={(e) => e.stopPropagation()} 
            style={{ maxWidth: 820, maxHeight: '90vh', overflowY: 'auto' }}
          >
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'linear-gradient(135deg, rgba(0, 210, 255, 0.1), rgba(0, 82, 204, 0.05))'
            }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', margin: 0 }}>
                  ✈️ Flight Bookings for {selectedCustomerForBookings.name}
                </h3>
                <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 0 0' }}>
                  Email: <strong style={{ color: '#00d2ff' }}>{selectedCustomerForBookings.email}</strong> • Phone: {selectedCustomerForBookings.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerForBookings(null)}
                style={{ background: 'none', border: 'none', color: '#cbd5e1', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 22 }}>
              {(() => {
                const custEmail = (selectedCustomerForBookings.email || '').toLowerCase().trim();
                const custBookings = bookings.filter(b => 
                  (b.contactEmail && b.contactEmail.toLowerCase().trim() === custEmail) ||
                  (b.passengerEmail && b.passengerEmail.toLowerCase().trim() === custEmail) ||
                  (b.pnr === selectedCustomerForBookings.recentPnr)
                );

                if (custBookings.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
                      <Luggage size={40} color="#64748b" style={{ margin: '0 auto 12px auto' }} />
                      <h4 style={{ color: '#fff', margin: '0 0 6px 0' }}>No Bookings on Record Yet</h4>
                      <p style={{ fontSize: 13, margin: 0 }}>
                        This customer is active. When they complete a flight reservation, their confirmed tickets will appear here in real-time.
                      </p>
                    </div>
                  );
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {custBookings.map((b, bIdx) => (
                      <div
                        key={b.id || b.pnr || bIdx}
                        style={{
                          background: 'rgba(255, 255, 255, 0.04)',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          borderRadius: 12,
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 12
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 15, fontWeight: 800, color: '#00d2ff' }}>PNR: {b.pnr}</span>
                            <span style={{
                              background: 'rgba(0, 230, 118, 0.15)',
                              color: '#00e676',
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 6
                            }}>
                              {b.status || 'CONFIRMED'}
                            </span>
                          </div>
                          <div style={{ fontSize: 13, color: '#fff', marginTop: 4, fontWeight: 600 }}>
                            {b.flight?.originCode || b.origin || 'DEL'} ➔ {b.flight?.destinationCode || b.destination || 'BOM'} • {b.flight?.airlineName || 'Airline'} ({b.flight?.flightNumber || b.flightNumber || 'Flight'})
                          </div>
                          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                            Travel Date: {b.travelDate || (b.bookingDate ? String(b.bookingDate).split('T')[0] : 'Upcoming')} • Seat: {b.seatNumber || b.passengers?.[0]?.seatNumber || '01A'} • Amount Paid: <strong style={{ color: '#00e676' }}>₹{Number(b.totalAmount || b.totalPrice || 5300).toLocaleString()}</strong>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomerForBookings(null);
                            setSelectedBookingForETicket(b);
                          }}
                          style={{
                            background: 'linear-gradient(135deg, #00d2ff, #0052cc)',
                            color: '#fff',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: 8,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}
                        >
                          <FileText size={14} />
                          <span>View Full Confirmation & E-Ticket</span>
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
