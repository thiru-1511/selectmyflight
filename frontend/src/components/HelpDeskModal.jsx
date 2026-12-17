import React, { useState } from 'react';
import { X, Headphones, HelpCircle, Send, CheckCircle2, ChevronDown, ChevronUp, MessageSquare, MapPin, Phone, Mail, Building2 } from 'lucide-react';

const FAQS = [
  {
    q: 'How do I cancel my booking and get a refund?',
    a: 'Go to "My Trips" in the top navigation bar, locate your confirmed flight, and click "Cancel Trip". Your refund is calculated automatically and credited within 3-5 business days.'
  },
  {
    q: 'Can I change my travel dates after booking?',
    a: 'Yes, date changes are permitted up to 24 hours prior to departure for a nominal fee of ₹1,000 plus any fare difference between the flights.'
  },
  {
    q: 'What is the free baggage allowance included with my ticket?',
    a: 'Standard Economy fares include 1 cabin bag up to 7 kg free, plus 15 kg to 25 kg of checked luggage depending on the airline carrier.'
  },
  {
    q: 'How do I access my Digital Boarding Pass?',
    a: 'Your boarding pass is generated immediately after payment. You can also view and print it anytime from the "My Trips" dashboard.'
  }
];

const SMF_BRANCHES = [
  {
    city: 'Chennai Central Desk',
    state: 'Tamil Nadu, India',
    address: '#42 Anna Salai (Mount Road), Thousand Lights, Chennai 600002',
    phone: '+91 44 2851 4090',
    whatsapp: '+91 98401 23456',
    email: 'chennai@selectmyflight.com',
    hours: 'Mon – Sat: 9:30 AM – 7:30 PM'
  },
  {
    city: 'Kochi Regional Office',
    state: 'Kerala, India',
    address: 'Ground Floor, MG Road (Near Metro Station), Ernakulam, Kochi 682016',
    phone: '+91 484 236 8890',
    whatsapp: '+91 98470 56789',
    email: 'kochi@selectmyflight.com',
    hours: 'Mon – Sat: 9:00 AM – 7:00 PM'
  },
  {
    city: 'Sharjah Corporate Desk',
    state: 'United Arab Emirates',
    address: 'Office 402, Al Rolla Square Commercial Complex, Sharjah, UAE',
    phone: '+971 6 561 7890',
    whatsapp: '+971 50 123 4567',
    email: 'uae@selectmyflight.com',
    hours: 'Sat – Thu: 9:00 AM – 9:00 PM'
  },
  {
    city: 'Vellore Branch',
    state: 'Tamil Nadu, India',
    address: '#18 Katpadi Main Road (Opposite Auxilium College), Vellore 632007',
    phone: '+91 416 224 5560',
    whatsapp: '+91 94432 11223',
    email: 'vellore@selectmyflight.com',
    hours: 'Mon – Sat: 9:30 AM – 7:00 PM'
  },
  {
    city: 'Vaniyambadi Branch',
    state: 'Tamil Nadu, India',
    address: '#5 Big Mosque Street, Khaderpet, Vaniyambadi 635751',
    phone: '+91 4174 242 110',
    whatsapp: '+91 98940 99887',
    email: 'vaniyambadi@selectmyflight.com',
    hours: 'Mon – Sat: 9:30 AM – 6:30 PM'
  }
];

export default function HelpDeskModal({ isOpen, onClose, onOpenAiChat }) {
  const [activeTab, setActiveTab] = useState('faq'); // 'faq', 'ticket', 'branches'
  const [expandedFaq, setExpandedFaq] = useState(0);

  // Ticket Form
  const [ticketData, setTicketData] = useState({
    name: localStorage.getItem('smf_verified_name') || '',
    email: localStorage.getItem('smf_verified_email') || '',
    pnr: '',
    category: 'Booking & E-Ticket',
    message: ''
  });
  const [ticketSubmitted, setTicketSubmitted] = useState(null);

  if (!isOpen) return null;

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    const ticketId = 'TICK-' + Math.floor(10000 + Math.random() * 90000);
    setTicketSubmitted(ticketId);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 660, maxHeight: '90vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--card-border, #e2e8f0)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: 'rgba(2, 132, 199, 0.12)', color: 'var(--accent-cyan, #0284c7)', padding: 8, borderRadius: 8 }}>
              <Headphones size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0 }}>
                24/7 Customer Support & Help Desk
              </h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted, #475569)' }}>
                Instant answers, support tickets, and physical branch desks
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'var(--card-subtle-bg, #f1f5f9)',
              border: '1px solid var(--card-border, #cbd5e1)',
              color: 'var(--text-main, #0f172a)',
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

        {/* Tab Switcher */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)'
        }}>
          <button
            onClick={() => setActiveTab('faq')}
            style={{
              flex: 1,
              padding: '12px',
              border: 'none',
              background: activeTab === 'faq' ? 'rgba(0, 210, 255, 0.15)' : 'transparent',
              color: activeTab === 'faq' ? '#00d2ff' : '#94a3b8',
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer'
            }}
          >
            Frequently Asked Questions
          </button>
          <button
            onClick={() => setActiveTab('ticket')}
            style={{
              flex: 1,
              padding: '12px',
              border: 'none',
              background: activeTab === 'ticket' ? 'rgba(0, 210, 255, 0.15)' : 'transparent',
              color: activeTab === 'ticket' ? '#00d2ff' : '#94a3b8',
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer'
            }}
          >
            Submit Ticket
          </button>
          <button
            onClick={() => setActiveTab('branches')}
            style={{
              flex: 1,
              padding: '12px',
              border: 'none',
              background: activeTab === 'branches' ? 'rgba(0, 210, 255, 0.15)' : 'transparent',
              color: activeTab === 'branches' ? '#00d2ff' : '#94a3b8',
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer'
            }}
          >
            Our Branches & Desks
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px' }}>
          {activeTab === 'faq' ? (
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {FAQS.map((item, idx) => {
                  const isOpen = expandedFaq === idx;
                  return (
                    <div
                      key={idx}
                      style={{
                        background: 'rgba(255, 255, 255, 0.04)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 10,
                        overflow: 'hidden'
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedFaq(isOpen ? null : idx)}
                        style={{
                          width: '100%',
                          padding: '14px 16px',
                          background: 'none',
                          border: 'none',
                          color: '#fff',
                          fontSize: 14,
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <span>{item.q}</span>
                        {isOpen ? <ChevronUp size={16} color="#00d2ff" /> : <ChevronDown size={16} color="#94a3b8" />}
                      </button>
                      {isOpen && (
                        <div style={{ padding: '0 16px 14px 16px', fontSize: 13, color: '#cbd5e1', lineHeight: 1.6 }}>
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* SkyGenie Quick Escalate */}
              <div style={{
                marginTop: 24,
                background: 'rgba(2, 132, 199, 0.08)',
                border: '1px solid rgba(2, 132, 199, 0.25)',
                borderRadius: 12,
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12
              }}>
                <div style={{ fontSize: 13, color: 'var(--text-main, #0f172a)' }}>
                  Need an answer immediately? Chat live with <strong>SkyGenie AI</strong>!
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAiChat();
                  }}
                  className="btn-primary"
                  style={{ padding: '8px 14px', fontSize: 12 }}
                >
                  <MessageSquare size={14} /> Open AI Chat
                </button>
              </div>
            </div>
          ) : activeTab === 'ticket' ? (
            <div>
              {ticketSubmitted ? (
                <div style={{ textAlign: 'center', padding: '30px 10px' }}>
                  <CheckCircle2 size={48} color="var(--accent-green, #059669)" style={{ margin: '0 auto 12px auto' }} />
                  <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                    Support Ticket Created!
                  </h3>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent-cyan, #0284c7)', margin: '8px 0' }}>
                    Ticket ID: {ticketSubmitted}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-muted, #475569)', maxWidth: 420, margin: '0 auto 20px auto' }}>
                    Our senior airline customer relations team has received your request. A specialist will follow up via email within 2 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTicketSubmitted(null)}
                    className="btn-secondary"
                    style={{ padding: '8px 18px' }}
                  >
                    Submit Another Request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleTicketSubmit}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted, #475569)', marginBottom: 4, fontWeight: 700 }}>Your Name</label>
                      <input
                        type="text"
                        required
                        value={ticketData.name}
                        onChange={(e) => setTicketData({ ...ticketData, name: e.target.value })}
                        style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '10px 12px', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted, #475569)', marginBottom: 4, fontWeight: 700 }}>Email Address</label>
                      <input
                        type="email"
                        required
                        value={ticketData.email}
                        onChange={(e) => setTicketData({ ...ticketData, email: e.target.value })}
                        style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '10px 12px', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted, #475569)', marginBottom: 4, fontWeight: 700 }}>Issue Category</label>
                      <select
                        value={ticketData.category}
                        onChange={(e) => setTicketData({ ...ticketData, category: e.target.value })}
                        style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '10px 12px', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' }}
                      >
                        <option value="Booking & E-Ticket">Booking & E-Ticket</option>
                        <option value="Refund & Cancellation">Refund & Cancellation</option>
                        <option value="Baggage & Meals">Baggage & Meals</option>
                        <option value="Flight Delay or Rescheduling">Flight Delay or Rescheduling</option>
                        <option value="Special Assistance">Special Assistance</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted, #475569)', marginBottom: 4, fontWeight: 700 }}>PNR Reference (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. SMF901"
                        value={ticketData.pnr}
                        onChange={(e) => setTicketData({ ...ticketData, pnr: e.target.value })}
                        style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '10px 12px', borderRadius: 8, fontSize: 13, boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <div style={{ marginBottom: 18 }}>
                    <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted, #475569)', marginBottom: 4, fontWeight: 700 }}>How can we help?</label>
                    <textarea
                      required
                      rows="4"
                      placeholder="Describe your inquiry or requested change..."
                      value={ticketData.message}
                      onChange={(e) => setTicketData({ ...ticketData, message: e.target.value })}
                      style={{ width: '100%', background: 'var(--input-bg, #ffffff)', border: '1.5px solid var(--input-border, #cbd5e1)', color: 'var(--input-text, #0f172a)', padding: '10px 12px', borderRadius: 8, fontSize: 13, resize: 'none', boxSizing: 'border-box' }}
                    />
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', fontSize: 14 }}>
                    <Send size={16} /> Submit Support Ticket
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 14 }}>
                <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0 }}>
                  SelectMyFlight Authorized Branch Desks
                </h4>
                <p style={{ fontSize: 12, color: 'var(--text-muted, #475569)', marginTop: 2 }}>
                  Visit any of our physical corporate and travel agency branches across India and the UAE for walk-in air ticketing and visa submissions.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {SMF_BRANCHES.map((b, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'var(--card-subtle-bg, #f1f5f9)',
                      border: '1px solid var(--card-border, #cbd5e1)',
                      borderRadius: 12,
                      padding: '14px 16px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 12
                    }}
                  >
                    <div style={{ flex: '1 1 280px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <Building2 size={15} color="var(--accent-cyan, #0284c7)" />
                        <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>{b.city}</span>
                        <span style={{ fontSize: 10, background: 'rgba(2, 132, 199, 0.12)', color: 'var(--accent-cyan, #0284c7)', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                          {b.state}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted, #475569)', margin: '4px 0 8px 0', lineHeight: 1.4 }}>
                        <MapPin size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
                        {b.address}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        ⏰ Office Hours: <strong style={{ color: '#cbd5e1' }}>{b.hours}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
                      <a
                        href={`tel:${b.phone.replace(/\s+/g, '')}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          background: 'rgba(0, 210, 255, 0.12)',
                          border: '1px solid rgba(0, 210, 255, 0.3)',
                          color: '#00d2ff',
                          padding: '6px 12px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none'
                        }}
                      >
                        <Phone size={13} /> {b.phone}
                      </a>
                      <a
                        href={`https://wa.me/919176598883?text=${encodeURIComponent('Hello, can I get more information about SelectMyFlight?')}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          background: 'rgba(0, 230, 118, 0.12)',
                          border: '1px solid rgba(0, 230, 118, 0.3)',
                          color: '#00e676',
                          padding: '6px 12px',
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: 'none'
                        }}
                      >
                        <MessageSquare size={13} /> WhatsApp Desk
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
