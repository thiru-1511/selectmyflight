import React, { useState } from 'react';
import { X, CheckCircle2, Download, Printer, FileText, QrCode, Plane, ShieldCheck, User, Users, MessageSquare } from 'lucide-react';
import { GPayLogo, PhonePeLogo, PaytmLogo, UpiLogo, RazorpayLogo, VisaLogo, MastercardLogo, RupayLogo } from './PaymentLogos';
import { INITIAL_FLIGHTS } from '../data/mockFlights';
import { api } from '../services/api';

export default function ETicketModal({ booking, currency, onClose, onViewMyTrips }) {
  const [showInvoice, setShowInvoice] = useState(Boolean(booking?.initialShowInvoice));
  const [activePassengerIdx, setActivePassengerIdx] = useState(0);
  const [waSentStatus, setWaSentStatus] = useState(null);

  if (!booking) return null;

  const rawFlight = booking.flight || (booking.flightId ? INITIAL_FLIGHTS.find(f => f.id === booking.flightId) : null) || INITIAL_FLIGHTS[0] || {};
  const flight = {
    originCode: rawFlight.originCode || booking.origin || 'DEL',
    destinationCode: rawFlight.destinationCode || booking.destination || 'BOM',
    airlineName: rawFlight.airlineName || booking.airlineName || 'SelectMyFlight Express',
    flightNumber: rawFlight.flightNumber || booking.flightNumber || '6E-2041',
    departureTime: rawFlight.departureTime || booking.departureTime || '06:00',
    arrivalTime: rawFlight.arrivalTime || booking.arrivalTime || '08:15',
    durationMinutes: rawFlight.durationMinutes || 135,
    basePrice: rawFlight.basePrice || 4850,
    aircraftModel: rawFlight.aircraftModel || 'Boeing 787-9 Dreamliner',
    ...rawFlight
  };

  const { passengers = [], pnr, travelDate, gate, terminal, totalAmount, discountAmount, paymentMethod } = booking;
  const safePassengers = passengers && passengers.length > 0 ? passengers : [
    { title: 'Mr', firstName: 'Traveler', lastName: '', seatNumber: '01A', mealPreference: 'Standard' }
  ];
  const activePassenger = safePassengers[activePassengerIdx] || safePassengers[0];

  const convertPrice = (inrPrice) => (currency === 'USD' ? Math.round(inrPrice / 85) : inrPrice);
  const currencySymbol = currency === 'USD' ? '$' : '₹';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1600, padding: 'clamp(6px, 2vw, 20px)' }}>
      <div className="modal-content booking-3d-backdrop eticket-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 760, width: '100%', maxHeight: '96vh', overflowY: 'auto', position: 'relative' }}>
        {/* 3D Horizon Grid Background */}
        <div className="booking-3d-grid" />

        {/* 3D Floating SelectMyFlight Logo Watermark & Orbital Ring */}
        <div className="logo-3d-watermark-container">
          <div className="logo-3d-orbit-ring" />
          <img 
            src="/assets/images/selectmyflight_logo.png" 
            alt="SelectMyFlight 3D Logo" 
            className="logo-3d-watermark" 
          />
        </div>

        {/* Header */}
        <div className="eticket-modal-header" style={{
          padding: 'clamp(14px, 2.5vw, 20px) clamp(14px, 3vw, 24px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          background: 'linear-gradient(135deg, rgba(0, 230, 118, 0.1), rgba(0, 210, 255, 0.05))',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backdropFilter: 'blur(16px)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: 'rgba(0, 230, 118, 0.2)', color: '#00e676', padding: 6, borderRadius: '50%' }}>
              <CheckCircle2 size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0 }}>
                {showInvoice ? 'Official Tax Invoice & Receipt' : 'E-Ticket & Digital Boarding Pass'}
              </h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted, #94a3b8)' }}>
                PNR: <strong style={{ color: 'var(--accent-cyan, #0284c7)' }}>{pnr}</strong> • {safePassengers.length} {safePassengers.length === 1 ? 'Traveler' : 'Travelers'} • SelectMyFlight Verified
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setShowInvoice(!showInvoice)}
              style={{
                background: showInvoice ? 'rgba(0, 210, 255, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: showInvoice ? '#00d2ff' : '#cbd5e1',
                padding: '6px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <FileText size={14} />
              {showInvoice ? 'View Boarding Pass' : 'View Tax Invoice'}
            </button>

            <button
              onClick={onClose}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: 'none',
                color: '#cbd5e1',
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
        </div>

        {/* Modal Body */}
        <div style={{ padding: 'clamp(14px, 2.5vw, 24px)' }}>
          {!showInvoice ? (
            /* Boarding Pass View */
            <div>
              {/* Multi-passenger Boarding Pass Switcher */}
              {safePassengers.length > 1 && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 16,
                  overflowX: 'auto',
                  paddingBottom: 4
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#94a3b8', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <Users size={14} color="#00d2ff" />
                    <span>Select Boarding Pass:</span>
                  </div>
                  {safePassengers.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePassengerIdx(idx)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 8,
                        background: activePassengerIdx === idx ? 'rgba(0, 210, 255, 0.22)' : 'rgba(255, 255, 255, 0.05)',
                        border: activePassengerIdx === idx ? '1px solid #00d2ff' : '1px solid rgba(255, 255, 255, 0.1)',
                        color: activePassengerIdx === idx ? '#00d2ff' : '#cbd5e1',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <span>P{idx + 1}: {p.firstName} {p.lastName}</span>
                      <span style={{ background: '#00e676', color: '#000', fontSize: 10, fontWeight: 900, padding: '1px 5px', borderRadius: 4 }}>
                        {p.seatNumber}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Boarding Pass Card */}
              <div style={{
                background: 'linear-gradient(135deg, #16223f 0%, #0d1527 100%)',
                border: '1px solid rgba(0, 210, 255, 0.3)',
                borderRadius: 16,
                overflow: 'hidden',
                boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
              }}>
                {/* Header Bar */}
                <div style={{
                  background: '#ffffff',
                  padding: '12px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  color: '#090f1d'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img 
                      src="/assets/images/selectmyflight_logo.png" 
                      alt="SelectMyFlight.com" 
                      style={{ height: 28, width: 'auto', objectFit: 'contain' }}
                    />
                    <span style={{ fontSize: 13, fontWeight: 800, color: '#090f1d', letterSpacing: 0.5 }}>FastTrack Pass</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 14, letterSpacing: 1, color: '#090f1d' }}>
                    PNR: {pnr}
                  </div>
                </div>

                {/* Route & Times */}
                <div style={{ padding: '20px', borderBottom: '1px dashed rgba(255, 255, 255, 0.15)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>ORIGIN</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>{flight.originCode}</div>
                      <div style={{ fontSize: 13, color: '#00d2ff' }}>{flight.departureTime}</div>
                    </div>

                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>{Math.floor(flight.durationMinutes / 60)}h {flight.durationMinutes % 60}m</div>
                      <div style={{ width: 100, height: 2, background: '#00d2ff', position: 'relative', margin: '4px auto' }}>
                        <Plane size={12} color="#00d2ff" style={{ position: 'absolute', top: -5, left: '45%' }} />
                      </div>
                      <div style={{ fontSize: 10, color: '#00e676', fontWeight: 700 }}>NON-STOP</div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>DESTINATION</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#fff' }}>{flight.destinationCode}</div>
                      <div style={{ fontSize: 13, color: '#00d2ff' }}>{flight.arrivalTime}</div>
                    </div>
                  </div>
                </div>

                {/* Specs Grid */}
                <div className="eticket-specs-grid" style={{ padding: '14px clamp(12px, 2vw, 20px)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 12, background: 'rgba(255, 255, 255, 0.02)' }}>
                  <div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>PASSENGER</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{activePassenger.title} {activePassenger.firstName} {activePassenger.lastName}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>SEAT</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#00d2ff' }}>{activePassenger.seatNumber || '01A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>GATE / TERMINAL</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{gate || 'T3-B14'} ({terminal || 'T3'})</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>DATE</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>{travelDate}</div>
                  </div>
                </div>

                {/* Barcode / QR */}
                <div style={{ padding: '14px 20px', borderTop: '1px dashed rgba(255, 255, 255, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(0,0,0,0.3)' }}>
                  <div style={{ display: 'flex', gap: 3 }}>
                    {[3, 1, 4, 2, 5, 2, 1, 4, 3, 2, 5, 1, 3, 4, 2, 1, 3, 5, 2, 4, 1].map((w, i) => (
                      <div key={i} style={{ width: w, height: 32, background: '#00d2ff', opacity: 0.8 }} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <QrCode size={30} color="#00d2ff" />
                    <div style={{ fontSize: 9, color: '#94a3b8' }}>Scan for automated baggage & security</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Tax Invoice View */
            <div style={{
              background: 'var(--card-subtle-bg, #f8fafc)',
              border: '1.5px solid var(--card-border, #cbd5e1)',
              borderRadius: 12,
              padding: '24px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--card-border, #cbd5e1)', paddingBottom: 16, marginBottom: 16 }}>
                <div>
                  <div style={{
                    background: '#ffffff',
                    padding: '4px 10px',
                    borderRadius: 6,
                    display: 'inline-block',
                    marginBottom: 8,
                    border: '1px solid #e2e8f0'
                  }}>
                    <img 
                      src="/assets/images/selectmyflight_logo.png" 
                      alt="SelectMyFlight.com" 
                      style={{ height: 26, width: 'auto', objectFit: 'contain', display: 'block' }}
                    />
                  </div>
                  <h4 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: '4px 0 2px 0' }}>TAX INVOICE / RECEIPT</h4>
                  <div style={{ fontSize: 11, color: 'var(--text-muted, #475569)' }}>Invoice No: INV-2026-{pnr} • GSTIN: 07AAACS9821L1Z4</div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--text-muted, #475569)' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>SelectMyFlight Technologies Ltd.</div>
                  <div style={{ color: 'var(--text-muted, #475569)', fontSize: 11 }}>Date: {new Date().toLocaleDateString()}</div>
                </div>
              </div>

              {/* Passenger & Billing Details */}
              <div className="eticket-invoice-billed-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 18, fontSize: 12 }}>
                <div>
                  <div style={{ color: 'var(--text-muted, #475569)' }}>Billed To:</div>
                  <div style={{ fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{safePassengers.map(p => `${p.title} ${p.firstName} ${p.lastName} (Seat ${p.seatNumber})`).join(', ')}</div>
                  <div style={{ color: 'var(--text-muted, #475569)' }}>{booking.contactEmail || localStorage.getItem('smf_verified_email') || 'guest@selectmyflight.com'}</div>
                  <div style={{ color: 'var(--text-muted, #475569)' }}>{booking.contactPhone || '+91 98765 43210'}</div>
                  {(booking.companyName || booking.companyGstin) && (
                    <div style={{ marginTop: 4, fontSize: 11, fontWeight: 700, color: '#0284c7' }}>
                      Corp: {booking.companyName || 'Corporate Travel'} {booking.companyGstin ? `• GSTIN: ${booking.companyGstin}` : ''}
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted, #475569)' }}>Payment Reference:</div>
                  <div style={{ fontWeight: 700, color: 'var(--accent-green, #059669)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <RazorpayLogo size={14} /> Status: PAID IN FULL
                  </div>
                  <div style={{ color: 'var(--text-muted, #475569)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    {paymentMethod?.includes('Google Pay') ? <GPayLogo size={16} /> : paymentMethod?.includes('PhonePe') ? <PhonePeLogo size={16} /> : paymentMethod?.includes('Paytm') ? <PaytmLogo size={16} /> : <UpiLogo size={16} />}
                    <span>{paymentMethod || 'Razorpay UPI'}</span>
                  </div>
                  <div style={{ color: 'var(--accent-cyan, #0284c7)', fontSize: 11, fontFamily: 'monospace', marginTop: 2 }}>Razorpay ID: {booking.paymentId || `pay_rzp_${Date.now().toString().slice(-8)}`}</div>
                </div>
              </div>

              {/* Itemized Table */}
              <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', marginBottom: 16 }}>
                <table style={{ width: '100%', minWidth: 420, borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--card-border, #cbd5e1)', textAlign: 'left', color: 'var(--text-muted, #475569)' }}>
                    <th style={{ padding: '8px 0' }}>Description</th>
                    <th style={{ padding: '8px 0', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody style={{ color: 'var(--text-main, #0f172a)' }}>
                  <tr style={{ borderBottom: '1px solid var(--card-border, #e2e8f0)' }}>
                    <td style={{ padding: '8px 0' }}>Airfare ({flight.airlineName} {flight.flightNumber} • {flight.originCode} to {flight.destinationCode} • {safePassengers.length} {safePassengers.length === 1 ? 'Traveler' : 'Travelers'})</td>
                    <td style={{ padding: '8px 0', textAlign: 'right' }}>{currencySymbol}{convertPrice(flight.basePrice * safePassengers.length)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--card-border, #e2e8f0)' }}>
                    <td style={{ padding: '8px 0' }}>Seat Allocations ({safePassengers.map(p => p.seatNumber).join(', ')}) & Dining Add-ons</td>
                    <td style={{ padding: '8px 0', textAlign: 'right' }}>{currencySymbol}{convertPrice(Math.max(0, totalAmount - (flight.basePrice * safePassengers.length) + (discountAmount || 0)))}</td>
                  </tr>
                  {discountAmount > 0 && (
                    <tr style={{ borderBottom: '1px solid var(--card-border, #e2e8f0)', color: 'var(--accent-green, #059669)' }}>
                      <td style={{ padding: '8px 0' }}>Promotional Discount Applied</td>
                      <td style={{ padding: '8px 0', textAlign: 'right' }}>-{currencySymbol}{convertPrice(discountAmount)}</td>
                    </tr>
                  )}
                  <tr>
                    <td style={{ padding: '12px 0', fontWeight: 800, color: 'var(--text-main, #0f172a)', fontSize: 14 }}>Total Paid (inclusive of all taxes)</td>
                    <td style={{ padding: '12px 0', textAlign: 'right', fontWeight: 800, color: 'var(--accent-cyan, #0284c7)', fontSize: 16 }}>{currencySymbol}{convertPrice(totalAmount).toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
              </div>

              <div style={{ fontSize: 11, color: 'var(--text-muted, #475569)', borderTop: '1px solid var(--card-border, #cbd5e1)', paddingTop: 10 }}>
                This is a computer-generated tax invoice. No physical signature is required.
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {waSentStatus && (
            <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 8, background: 'rgba(37, 211, 102, 0.14)', border: '1px solid rgba(37, 211, 102, 0.4)', color: '#4ade80', fontSize: 12, fontWeight: 700 }}>
              {waSentStatus}
            </div>
          )}
          <div className="eticket-footer-btns" style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <button onClick={handlePrint} className="btn-primary" style={{ flex: 1, padding: '12px', fontSize: 13 }}>
              <Printer size={15} /> {showInvoice ? 'Print / Download Tax Invoice' : `Print / Download Boarding Pass (${activePassenger.firstName} - ${activePassenger.seatNumber})`}
            </button>
            <button
              type="button"
              onClick={async () => {
                const phone = (booking.contactPhone || '918248197160').replace(/\D/g, '') || '918248197160';
                const res = await api.sendWhatsAppFlightReminder({
                  phone,
                  pnr: pnr || 'SMF901',
                  flightNumber: flight.flightNumber,
                  route: `${flight.originCode} ➔ ${flight.destinationCode}`,
                  gate: gate || 'T3-B14',
                  terminal: terminal || 'T3',
                  seat: activePassenger.seatNumber || '01A'
                });
                setWaSentStatus(res.sent ? `📲 Boarding Pass & Gate Reminder sent to +${phone} on WhatsApp!` : '📲 Reminder queued (verify phone in Meta Sandbox if testing).');
              }}
              style={{
                background: 'rgba(37, 211, 102, 0.16)',
                border: '1px solid #25D366',
                color: '#4ade80',
                padding: '12px 16px',
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <MessageSquare size={15} /> Send to WhatsApp
            </button>
            <button onClick={onViewMyTrips} className="btn-secondary" style={{ flex: 1, padding: '12px', fontSize: 13, justifyContent: 'center' }}>
              <Plane size={15} /> View in My Trips
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
