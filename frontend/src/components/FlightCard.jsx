import React, { useState } from 'react';
import { Plane, Clock, Briefcase, Info, CheckCircle2, XCircle, ArrowRight, ShieldCheck, Heart, Lock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const AIRLINE_COLORS = {
  '6E': '#0052cc',
  'AI': '#d91c34',
  'UK': '#6d28d9',
  'EK': '#d71920',
  'BA': '#075aaa',
  'SQ': '#f59e0b',
  'SG': '#ef4444'
};

export default function FlightCard({ flight, isCheapest, isFastest, currency, onSelectFlight, onLockFare, onViewRules, isSaved, onToggleWishlist }) {
  const { t } = useLanguage();
  const [logoError, setLogoError] = useState(false);
  const hasValidLogoUrl = typeof flight?.airlineLogo === 'string' && /^(https?:\/\/|\/)/i.test(flight.airlineLogo);
  const formatDuration = (mins) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  };

  const convertPrice = (inrPrice) => {
    if (currency === 'USD') return Math.round(inrPrice / 85);
    if (currency === 'EUR') return Math.round(inrPrice / 92);
    if (currency === 'GBP') return Math.round(inrPrice / 108);
    return inrPrice;
  };

  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';

  return (
    <div className="glass-card" style={{
      padding: '20px',
      marginBottom: '16px',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Top Header: Badge, Status, & Wishlist Heart */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {isCheapest && (
            <span className="badge-cheapest" style={{ fontSize: 10, padding: '3px 8px' }}>
              🏷️ {t('flights.cheapest', 'Cheapest')}
            </span>
          )}
          {isFastest && (
            <span className="badge-fastest" style={{ fontSize: 10, padding: '3px 8px' }}>
              ⚡ {t('flights.fastest', 'Fastest')} ({formatDuration(flight.durationMinutes)})
            </span>
          )}
          {flight.isLiveDuffel && (
            <span style={{
              background: 'linear-gradient(135deg, rgba(0, 210, 255, 0.25), rgba(58, 123, 213, 0.25))',
              border: '1px solid rgba(0, 210, 255, 0.45)',
              color: '#00d2ff',
              fontSize: 10,
              fontWeight: 800,
              padding: '3px 8px',
              borderRadius: 20,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4
            }}>
              ⚡ {t('flights.liveGds', 'Live GDS Fare')}
            </span>
          )}
          <span style={{
            background: flight.stops === 0 ? 'var(--card-subtle-bg, rgba(255, 255, 255, 0.08))' : 'rgba(245, 175, 25, 0.15)',
            color: flight.stops === 0 ? 'var(--text-muted)' : '#f5af19',
            fontSize: 10,
            fontWeight: 700,
            padding: '3px 8px',
            borderRadius: 20,
            border: '1px solid var(--card-border, rgba(255, 255, 255, 0.1))'
          }}>
            {flight.stops === 0 ? t('flights.nonStop', 'Non-Stop') : `${flight.stops} ${flight.stops > 1 ? t('flights.stops', 'Stops') : t('flights.stop', 'Stop')}`}
          </span>
        </div>

        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={() => onToggleWishlist(flight)}
          title={isSaved ? "Remove from Saved" : "Save Flight to Wishlist"}
          style={{
            background: isSaved ? 'rgba(255, 82, 82, 0.2)' : 'rgba(255, 255, 255, 0.05)',
            border: isSaved ? '1px solid #ff5252' : '1px solid rgba(255, 255, 255, 0.15)',
            color: isSaved ? '#ff5252' : '#94a3b8',
            width: 34,
            height: 34,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
            flexShrink: 0
          }}
        >
          <Heart size={16} fill={isSaved ? '#ff5252' : 'none'} />
        </button>
      </div>

      {/* Main Content (Responsive Grid: Airline | Times | Baggage | Price) */}
      <div className="flight-card-inner">
        {/* Airline Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {hasValidLogoUrl && !logoError ? (
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              flexShrink: 0,
              overflow: 'hidden',
              padding: 4
            }}>
              <img
                src={flight.airlineLogo}
                alt={flight.airlineName}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={() => setLogoError(true)}
              />
            </div>
          ) : (
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: flight.airlineColor || AIRLINE_COLORS[flight.airlineCode] || '#0052cc',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: 0.5,
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              flexShrink: 0
            }}>
              {flight.airlineCode || 'SM'}
            </div>
          )}
          <div>
            <h4 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              {flight.airlineName}
            </h4>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span>{flight.flightNumber}</span>
              <span>•</span>
              <span>{flight.aircraftModel}</span>
            </div>
          </div>
        </div>

        {/* Schedule & Times */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          justifyContent: 'space-between',
          background: 'var(--card-subtle-bg, rgba(255, 255, 255, 0.03))',
          border: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
          padding: '10px 14px',
          borderRadius: 10
        }}>
          {/* Departure */}
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)' }}>
              {flight.departureTime}
            </div>
            <div style={{ fontSize: 12, color: 'var(--accent-cyan, #00d2ff)', fontWeight: 700 }}>
              {flight.originCode}
            </div>
          </div>

          {/* Flight Path Line */}
          <div style={{ textAlign: 'center', flex: 1, padding: '0 8px' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>
              {formatDuration(flight.durationMinutes)}
            </div>
            <div style={{
              position: 'relative',
              height: 2,
              background: 'linear-gradient(90deg, #00d2ff, #f5af19)',
              margin: '0 auto'
            }}>
              <Plane size={12} color="#00d2ff" style={{
                position: 'absolute',
                top: -5,
                left: '50%',
                transform: 'translateX(-50%)'
              }} />
            </div>
            <div style={{ fontSize: 10, color: flight.stops === 0 ? '#00e676' : '#f5af19', fontWeight: 600, marginTop: 2 }}>
              {flight.stops === 0 ? 'Direct' : `${flight.stops} Stop`}
            </div>
          </div>

          {/* Arrival */}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-main)' }}>
              {flight.arrivalTime}
            </div>
            <div style={{ fontSize: 12, color: 'var(--accent-cyan, #00d2ff)', fontWeight: 700 }}>
              {flight.destinationCode}
            </div>
          </div>
        </div>

        {/* Baggage & Policies */}
        <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Briefcase size={13} color="var(--accent-cyan, #00d2ff)" />
            <span>Cabin: <strong>{flight.cabinBaggageKg}kg</strong> | Check-in: <strong>{flight.checkedBaggageKg}kg</strong></span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {flight.refundable ? (
              <span style={{ color: '#00e676', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600 }}>
                <CheckCircle2 size={12} /> Free Cancellation Available
              </span>
            ) : (
              <span style={{ color: '#f5af19', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600 }}>
                <Info size={12} /> Non-Refundable
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onViewRules(flight)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--accent-cyan, #00d2ff)',
              fontSize: 11,
              textAlign: 'left',
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: 0,
              marginTop: 2
            }}
          >
            {t('flights.fareRules', 'Fare & Baggage Rules')}
          </button>
        </div>

        {/* Pricing & Booking Button */}
        <div className="flight-card-price-col" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          borderLeft: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
          paddingLeft: 16
        }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, whiteSpace: 'nowrap' }}>
              {t('flights.perTraveler', 'Per Traveler')}
            </div>
            <div style={{ fontSize: 21, fontWeight: 800, color: 'var(--text-main)', letterSpacing: -0.5, whiteSpace: 'nowrap' }}>
              {currencySymbol}{convertPrice(flight.basePrice).toLocaleString()}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {onLockFare && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLockFare(flight);
                }}
                title="Hold this exact fare for 24 hours with a ₹499 refundable lock"
                style={{
                  minHeight: 42,
                  padding: '9px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                  borderRadius: 10,
                  background: 'rgba(245, 175, 25, 0.14)',
                  border: '1px solid rgba(245, 175, 25, 0.45)',
                  color: '#fbbf24',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Lock size={13} /> Lock 24h ({currencySymbol}{convertPrice(499)})
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectFlight(flight);
              }}
              className="btn-primary"
              style={{
                minHeight: 42,
                padding: '10px 14px',
                fontSize: 13,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              <span>{t('flights.selectSeats', 'Select Seats')}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
