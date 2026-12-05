import React, { useState } from 'react';
import { Tag, Sparkles, Copy, Check, Percent, GraduationCap, Gift, CreditCard, ArrowRight } from 'lucide-react';

const PROMO_OFFERS = [
  {
    code: 'FLYSMF10',
    title: '10% Flat Instant Discount',
    desc: 'Valid across all domestic & international routes with zero minimum spend.',
    category: 'Universal Deal',
    discount: '10% OFF',
    icon: Sparkles,
    color: '#00d2ff',
    bg: 'rgba(0, 210, 255, 0.1)',
    image: '/assets/images/hero_flight_banner.jpg'
  },
  {
    code: 'STUDENT',
    title: 'Student Saver + 10kg Extra Baggage',
    desc: 'Special student fare discount with free additional baggage allowance.',
    category: 'Student Special',
    discount: '₹1,200 OFF',
    icon: GraduationCap,
    color: '#00e676',
    bg: 'rgba(0, 230, 118, 0.1)',
    image: '/assets/images/destination_london.jpg'
  },
  {
    code: 'FESTIVE',
    title: 'International Gateway Voucher',
    desc: 'Get flat discount on Emirates, British Airways & Singapore Airlines flights.',
    category: 'Airline Partner',
    discount: '₹1,500 OFF',
    icon: Gift,
    color: '#f5af19',
    bg: 'rgba(245, 175, 25, 0.1)',
    image: '/assets/images/destination_dubai.jpg'
  },
  {
    code: 'ICICISMF',
    title: 'Bank Credit & Debit Card Offer',
    desc: 'Instant cashback when paying via ICICI, HDFC, or Axis Bank cards.',
    category: 'Bank Offer',
    discount: '₹2,000 OFF',
    icon: CreditCard,
    color: '#ff4d6d',
    bg: 'rgba(255, 77, 109, 0.1)',
    image: '/assets/images/cabin_luxury_suite.jpg'
  }
];

export default function OffersDeals({ onApplyCode }) {
  const [copiedCode, setCopiedCode] = useState(null);

  const handleCopy = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    if (onApplyCode) onApplyCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div style={{ maxWidth: 1200, margin: '20px auto 40px auto', padding: '0 clamp(12px, 3vw, 24px)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(245, 175, 25, 0.12)', color: '#f5af19', padding: '4px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
            <Tag size={14} /> EXCLUSIVE AIRLINE OFFERS & PROMO CODES
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-main)' }}>
            Featured Deals & Flight Coupons
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
            Copy promotional codes to claim instant airline discounts, student concessions, and bank rebates at checkout.
          </p>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
        gap: 16
      }}>
        {PROMO_OFFERS.map((deal) => {
          const IconComponent = deal.icon;
          const isCopied = copiedCode === deal.code;

          return (
            <div
              key={deal.code}
              className="glass-card live-shimmer-card"
              style={{
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: `1px solid ${deal.color}55`,
                position: 'relative',
                overflow: 'hidden',
                transition: 'transform 0.25s ease, box-shadow 0.25s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = `0 16px 36px ${deal.color}33`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '';
              }}
            >
              {/* Live Moving Deal Background Image */}
              <div
                className="live-bg-kenburns"
                style={{
                  backgroundImage: `url('${deal.image}')`,
                  opacity: 0.35,
                  zIndex: 0
                }}
              />
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(155deg, rgba(9, 15, 29, 0.84) 0%, rgba(15, 23, 42, 0.92) 100%)',
                pointerEvents: 'none',
                zIndex: 0
              }} />

              {/* Top Accent Dot */}
              <div style={{
                position: 'absolute',
                top: 0,
                right: 0,
                background: deal.color,
                color: '#090f1d',
                fontSize: 10,
                fontWeight: 800,
                padding: '4px 10px',
                borderBottomLeftRadius: 8,
                zIndex: 2
              }}>
                {deal.category}
              </div>

              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <div style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: deal.bg,
                    color: deal.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: `1px solid ${deal.color}44`
                  }}>
                    <IconComponent size={20} />
                  </div>
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 900, color: '#ffffff' }}>
                      {deal.discount}
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1', fontWeight: 600 }}>
                      {deal.title}
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5, marginBottom: 16 }}>
                  {deal.desc}
                </p>
              </div>

              {/* Code Box & Copy Action */}
              <div style={{
                position: 'relative',
                zIndex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(9, 15, 29, 0.75)',
                border: `1px dashed ${deal.color}66`,
                borderRadius: 8,
                padding: '8px 12px'
              }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: 14, color: deal.color, letterSpacing: 1 }}>
                  {deal.code}
                </span>

                <button
                  type="button"
                  onClick={() => handleCopy(deal.code)}
                  style={{
                    background: isCopied ? '#059669' : 'rgba(255, 255, 255, 0.14)',
                    color: '#ffffff',
                    border: isCopied ? 'none' : '1px solid rgba(255, 255, 255, 0.25)',
                    borderRadius: 6,
                    padding: '5px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    transition: 'all 0.2s'
                  }}
                >
                  {isCopied ? (
                    <>
                      <Check size={13} /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={13} /> Copy Code
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
