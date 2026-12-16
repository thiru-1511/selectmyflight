import React, { useState, useEffect } from 'react';
import { Plane, Calendar, Users, ArrowRightLeft, Search, Sparkles, ShieldCheck, Clock, RefreshCw } from 'lucide-react';
import { AIRPORTS } from '../data/mockFlights';
import { useLanguage } from '../context/LanguageContext';

const HERO_SCENES = [
  { label: 'Sky Flight', code: 'DXB', origin: 'DEL', fare: '₹14,890', tag: 'LIVE CORRIDOR', image: '/assets/images/hero_flight_banner.jpg' },
  { label: 'Goa Palms', code: 'GOI', origin: 'BOM', fare: '₹3,950', tag: 'BEACH ESCAPE', image: '/assets/images/destination_goa.jpg' },
  { label: 'Dubai Skyline', code: 'DXB', origin: 'DEL', fare: '₹14,890', tag: 'TRENDING #1', image: '/assets/images/destination_dubai.jpg' },
  { label: 'Manhattan', code: 'JFK', origin: 'DEL', fare: '₹48,200', tag: 'LONG HAUL', image: '/assets/images/destination_newyork.jpg' },
  { label: 'London Thames', code: 'LHR', origin: 'DEL', fare: '₹41,500', tag: 'DIRECT A350', image: '/assets/images/destination_london.jpg' }
];

export default function HeroSearch({ searchParams, setSearchParams, onSearch, onQuickPrompt, loading = false, currentUser }) {
  const { t } = useLanguage();
  const [tripType, setTripType] = useState('one-way'); // 'one-way', 'round-trip', 'multi-city'
  const [heroBg, setHeroBg] = useState(HERO_SCENES[0].image);

  // Auto-cycle hero destination backgrounds every 4.5s for a live cinema crossfade
  useEffect(() => {
    const timer = setInterval(() => {
      setHeroBg((prev) => {
        const idx = HERO_SCENES.findIndex((s) => s.image === prev);
        return HERO_SCENES[(idx + 1) % HERO_SCENES.length].image;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleSwap = () => {
    setSearchParams(prev => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin
    }));
  };

  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      {/* Background Hero Banner */}
      <div style={{
        position: 'relative',
        minHeight: 460,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(18px, 4vw, 36px) clamp(10px, 3vw, 16px) clamp(40px, 6vw, 80px) clamp(10px, 3vw, 16px)',
        overflow: 'hidden'
      }}>
        {/* Multi-Layer Crossfading Live Ken Burns Backdrops */}
        {HERO_SCENES.map((sc) => {
          const isActive = heroBg === sc.image;
          return (
            <div
              key={sc.image}
              className="live-bg-kenburns"
              style={{
                backgroundImage: `url('${sc.image}')`,
                opacity: isActive ? 1 : 0,
                zIndex: 0
              }}
            />
          );
        })}
        {/* Aurora Ambient Light Sweep */}
        <div className="live-aurora-layer" style={{ zIndex: 0 }} />
        {/* Gradient Scrim */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to bottom, var(--hero-overlay-top, rgba(9, 15, 29, 0.35)), var(--hero-overlay-bottom, rgba(9, 15, 29, 0.92)))',
            pointerEvents: 'none',
            zIndex: 0
          }}
        />
        {/* Live Animated Sky Flight Corridors Overlay */}
        <svg
          viewBox="0 0 1200 320"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: 260,
            pointerEvents: 'none',
            zIndex: 1,
            opacity: 0.72
          }}
        >
          <defs>
            <linearGradient id="heroArcCyan" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00d2ff" stopOpacity="0" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#f5af19" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path id="heroFlightArc1" d="M -40 190 Q 420 20 1240 140" fill="none" stroke="url(#heroArcCyan)" strokeWidth="1.8" strokeDasharray="7,7" className="live-route-arc" />
          <path id="heroFlightArc2" d="M -40 90 Q 620 210 1240 45" fill="none" stroke="url(#heroArcCyan)" strokeWidth="1.4" strokeDasharray="5,8" className="live-route-arc" />
          <circle cx="290" cy="108" r="4" fill="#38bdf8" />
          <circle cx="290" cy="108" r="10" fill="none" stroke="#38bdf8" strokeWidth="1.2" className="live-radar-ring" />
          <circle cx="880" cy="102" r="4" fill="#f5af19" />
          <circle cx="880" cy="102" r="10" fill="none" stroke="#f5af19" strokeWidth="1.2" className="live-radar-ring" />
          <polygon points="-7,-5 10,0 -7,5 -3,0" fill="#ffffff">
            <animateMotion dur="9s" repeatCount="indefinite" rotate="auto">
              <mpath href="#heroFlightArc1" />
            </animateMotion>
          </polygon>
          <polygon points="-6,-4 8,0 -6,4 -2,0" fill="#f5af19">
            <animateMotion dur="12s" repeatCount="indefinite" rotate="auto">
              <mpath href="#heroFlightArc2" />
            </animateMotion>
          </polygon>
        </svg>
        {/* Live Gliding Aircraft Across Hero Sky */}
        <div className="live-hero-plane-track">
          <div className="live-hero-plane">
            <span style={{ width: 80, height: 2, background: 'linear-gradient(90deg, transparent, rgba(56, 189, 248, 0.85))', display: 'inline-block' }} />
            <Plane size={20} style={{ transform: 'rotate(42deg)' }} />
          </div>
        </div>
        <div style={{ maxWidth: 1200, width: '100%', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 2 }}>
          {/* Interactive Scene Switcher Dock with Live Mini Thumbnails */}
          <div className="scroll-touch-x" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, maxWidth: '100%', background: 'rgba(6, 12, 26, 0.72)', backdropFilter: 'blur(14px)', border: '1px solid rgba(56, 189, 248, 0.3)', padding: '6px 10px', borderRadius: 30, marginBottom: 14, boxShadow: '0 8px 25px rgba(0,0,0,0.45)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 800, color: '#00e676', textTransform: 'uppercase', marginRight: 2, whiteSpace: 'nowrap' }}>
              <span className="live-dot" style={{ width: 6, height: 6 }} /> LIVE VIEW:
            </span>
            {HERO_SCENES.map((sc) => {
              const isActive = heroBg === sc.image;
              return (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => setHeroBg(sc.image)}
                  style={{
                    background: isActive ? 'linear-gradient(135deg, #00d2ff, #2563eb)' : 'rgba(255, 255, 255, 0.08)',
                    color: '#fff',
                    border: isActive ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.14)',
                    padding: '3px 10px 3px 4px',
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    boxShadow: isActive ? '0 0 14px rgba(0, 210, 255, 0.45)' : 'none',
                    transition: 'all 0.25s ease'
                  }}
                >
                  <img
                    src={sc.image}
                    alt={sc.label}
                    className="live-img-motion"
                    style={{ width: 20, height: 20, borderRadius: '50%', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.4)' }}
                  />
                  <span>{sc.label}</span>
                </button>
              );
            })}
          </div>

          {/* Home Page Prominent Traveler Greeting Badge */}
          <div style={{ margin: '0 auto 16px auto', display: 'flex', justifyContent: 'center' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(9, 15, 29, 0.75)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1.5px solid var(--accent-cyan, #0284c7)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5), 0 0 15px rgba(2, 132, 199, 0.25)',
              padding: '6px 16px',
              borderRadius: 30
            }}>
              <div style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #0284c7, #2563eb)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 11
              }}>
                {currentUser?.name ? currentUser.name[0].toUpperCase() : '✈'}
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                {currentUser?.name ? (
                  <>👋 Welcome back, <strong style={{ color: '#38bdf8', fontWeight: 800 }}>{currentUser.name}</strong>!</>
                ) : (
                  <>✈️ Welcome to <strong style={{ color: '#38bdf8', fontWeight: 800 }}>SelectMyFlight.com</strong></>
                )}
              </span>
              <span style={{
                fontSize: 10,
                background: 'rgba(245, 175, 25, 0.2)',
                color: '#f5af19',
                border: '1px solid rgba(245, 175, 25, 0.4)',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: 12,
                textTransform: 'uppercase',
                letterSpacing: 0.5
              }}>
                {currentUser?.name ? (currentUser.frequentFlyerTier || 'Gold Elite') : 'Live AI Portal'}
              </span>
            </div>
          </div>

          <h1 className="hero-heading" style={{
            fontSize: 'clamp(28px, 5vw, 54px)',
            fontWeight: 800,
            lineHeight: 1.15,
            marginBottom: 12,
            letterSpacing: -0.5,
            textShadow: '0 4px 20px rgba(0,0,0,0.85)'
          }}>
            {t('search.heading', 'Fly Smarter. Compare Faster.')} <br />
            <span style={{
              color: '#38bdf8',
              fontWeight: 900,
              textShadow: '0 2px 14px rgba(0, 0, 0, 0.95), 0 0 25px rgba(56, 189, 248, 0.6)'
            }}>
              {t('search.subheading', 'Zero Hidden Fees.')}
            </span>
          </h1>

          <p className="hero-subheading" style={{
            fontSize: 'clamp(13px, 2vw, 16px)',
            color: '#f8fafc',
            maxWidth: 680,
            margin: '0 auto 24px auto',
            lineHeight: 1.5,
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.9)',
            fontWeight: 500
          }}>
            {t('search.desc', 'Real-time multi-airline flight comparison, flexible date matrices, and AI travel concierge.')}
          </p>

          {/* Search Card Container */}
          <div className="glass-card live-glow-frame" style={{
            maxWidth: 1100,
            margin: '0 auto',
            padding: 'clamp(12px, 3vw, 20px)',
            textAlign: 'left'
          }}>
            {/* Trip Type Tabs & Cabin Class Selector */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div className="scroll-touch-x" style={{ display: 'flex', gap: 6, background: 'var(--input-bg, rgba(255, 255, 255, 0.05))', padding: 4, borderRadius: 10, border: '1px solid var(--card-border, rgba(255, 255, 255, 0.1))' }}>
                {['one-way', 'round-trip', 'multi-city'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTripType(type)}
                    style={{
                      background: tripType === type ? 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))' : 'transparent',
                      color: tripType === type ? '#ffffff' : 'var(--text-muted)',
                      border: 'none',
                      padding: '7px 14px',
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.2s'
                    }}
                  >
                    {type === 'one-way' ? t('search.oneWay', 'One-Way') : type === 'round-trip' ? t('search.roundTrip', 'Round-Trip') : t('search.multiCity', 'Multi-City')}
                  </button>
                ))}
              </div>

              {/* Cabin Class Selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 700 }}>{t('search.cabinClass', 'Class:')}</span>
                <select
                  value={searchParams.cabinClass}
                  onChange={(e) => setSearchParams(prev => ({ ...prev, cabinClass: e.target.value }))}
                  style={{
                    background: 'var(--input-bg, rgba(255, 255, 255, 0.08))',
                    color: 'var(--text-main)',
                    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.15))',
                    padding: '6px 12px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    outline: 'none',
                    cursor: 'pointer',
                    minHeight: 36
                  }}
                >
                  <option value="All">All Classes (Economy, Business...)</option>
                  <option value="Economy">Economy</option>
                  <option value="Premium Economy">Premium Economy</option>
                  <option value="Business">Business Class</option>
                  <option value="First">First Class</option>
                </select>
              </div>
            </div>

            {/* Main Search Inputs Grid (Responsive & Pixel-Perfect Alignment) */}
            <div className="hero-search-grid" style={{
              display: 'grid',
              gridTemplateColumns: tripType === 'round-trip' 
                ? 'repeat(auto-fit, minmax(180px, 1fr))' 
                : 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12,
              alignItems: 'flex-end'
            }}>
              {/* Origin & Destination Group with Centered Swap Icon */}
              <div className="hero-route-box" style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 8,
                gridColumn: 'span 2',
                minWidth: 0
              }}>
                {/* Origin */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {t('search.from', 'From (Origin)')}
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: 'var(--input-bg, rgba(255, 255, 255, 0.06))',
                    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.15))',
                    borderRadius: 10,
                    padding: '0 12px',
                    height: 48,
                    gap: 8
                  }}>
                    <Plane size={16} color="var(--accent-cyan)" />
                    <select
                      value={searchParams.origin}
                      onChange={(e) => setSearchParams(prev => ({ ...prev, origin: e.target.value }))}
                      style={{
                        background: 'transparent',
                        color: 'var(--text-main)',
                        border: 'none',
                        outline: 'none',
                        width: '100%',
                        fontSize: 14,
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      {AIRPORTS.map(a => (
                        <option key={a.code} value={a.code}>
                          {a.city} ({a.code}) - {a.flag}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Swap Button (48px Height Aligned) */}
                <button
                  type="button"
                  onClick={handleSwap}
                  className="hero-swap-btn"
                  title="Swap Origin & Destination"
                  style={{
                    background: 'rgba(2, 132, 199, 0.12)',
                    border: '1px solid var(--card-border, rgba(0, 210, 255, 0.3))',
                    color: 'var(--accent-cyan, #0284c7)',
                    width: 44,
                    height: 48,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'transform 0.25s ease, background-color 0.2s',
                    flexShrink: 0
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'rotate(180deg)'}
                  onMouseLeave={(e) => e.currentTarget.style.transform = 'rotate(0deg)'}
                >
                  <ArrowRightLeft size={16} />
                </button>

                {/* Destination */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {t('search.to', 'To (Destination)')}
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: 'var(--input-bg, rgba(255, 255, 255, 0.06))',
                    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.15))',
                    borderRadius: 10,
                    padding: '0 12px',
                    height: 48,
                    gap: 8
                  }}>
                    <Plane size={16} color="var(--accent-cyan)" style={{ transform: 'rotate(90deg)' }} />
                    <select
                      value={searchParams.destination}
                      onChange={(e) => setSearchParams(prev => ({ ...prev, destination: e.target.value }))}
                      style={{
                        background: 'transparent',
                        color: 'var(--text-main)',
                        border: 'none',
                        outline: 'none',
                        width: '100%',
                        fontSize: 14,
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      {AIRPORTS.map(a => (
                        <option key={a.code} value={a.code}>
                          {a.city} ({a.code}) - {a.flag}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Departure Date */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {t('search.departure', 'Departure Date')}
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--input-bg, rgba(255, 255, 255, 0.06))',
                  border: '1px solid var(--input-border, rgba(255, 255, 255, 0.15))',
                  borderRadius: 10,
                  padding: '0 12px',
                  height: 48,
                  gap: 8
                }}>
                  <Calendar size={16} color="var(--accent-cyan)" />
                  <input
                    type="date"
                    value={searchParams.departureDate}
                    onChange={(e) => setSearchParams(prev => ({ ...prev, departureDate: e.target.value }))}
                    style={{
                      background: 'transparent',
                      color: 'var(--text-main)',
                      border: 'none',
                      outline: 'none',
                      width: '100%',
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0
                    }}
                  />
                </div>
              </div>

              {/* Return Date (Shown for Round-Trip) */}
              {tripType === 'round-trip' && (
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {t('search.return', 'Return Date')}
                  </label>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: 'var(--input-bg, rgba(255, 255, 255, 0.06))',
                    border: '1px solid var(--input-border, rgba(255, 255, 255, 0.15))',
                    borderRadius: 10,
                    padding: '0 12px',
                    height: 48,
                    gap: 8
                  }}>
                    <Calendar size={16} color="var(--accent-gold)" />
                    <input
                      type="date"
                      value={searchParams.returnDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]}
                      onChange={(e) => setSearchParams(prev => ({ ...prev, returnDate: e.target.value }))}
                      style={{
                        background: 'transparent',
                        color: 'var(--text-main)',
                        border: 'none',
                        outline: 'none',
                        width: '100%',
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Passengers Count */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  {t('search.travelers', 'Travelers')}
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--input-bg, rgba(255, 255, 255, 0.06))',
                  border: '1px solid var(--input-border, rgba(255, 255, 255, 0.15))',
                  borderRadius: 10,
                  padding: '0 12px',
                  height: 48,
                  gap: 8
                }}>
                  <Users size={16} color="var(--accent-gold)" />
                  <select
                    value={searchParams.passengers}
                    onChange={(e) => setSearchParams(prev => ({ ...prev, passengers: parseInt(e.target.value) }))}
                    style={{
                      background: 'transparent',
                      color: 'var(--text-main)',
                      border: 'none',
                      outline: 'none',
                      width: '100%',
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    <option value={1}>1 Adult (12+ yrs)</option>
                    <option value={2}>2 Adults</option>
                    <option value={3}>3 Adults (Family)</option>
                    <option value={4}>4+ Group</option>
                  </select>
                </div>
              </div>

              {/* Search Button (48px Height Aligned) */}
              <div>
                <button
                  type="button"
                  id="hero-search-flights-btn"
                  onClick={() => {
                    onSearch();
                    setTimeout(() => {
                      document.getElementById('flight-results-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 100);
                  }}
                  disabled={loading}
                  className="btn-primary"
                  style={{
                    width: '100%',
                    height: 48,
                    fontSize: 15,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.75 : 1,
                    borderRadius: 10,
                    padding: '0 18px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {loading ? <RefreshCw size={18} className="spin-anim" /> : <Search size={18} />}
                  <span>{loading ? t('search.searching', 'Searching...') : t('search.searchFlights', 'Search Flights')}</span>
                </button>
              </div>
            </div>

            {/* Quick Inspiration Chips (Swipeable on Mobile) */}
            <div style={{
              marginTop: 16,
              paddingTop: 12,
              borderTop: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))'
            }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: 6 }}>Quick Searches:</span>
              <div className="scroll-touch-x" style={{ paddingBottom: 4 }}>
                <button
                  type="button"
                  onClick={() => onQuickPrompt('DEL', 'DXB')}
                  className="btn-secondary"
                  style={{ fontSize: 11, padding: '5px 12px', borderRadius: 20, whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  ✈️ Delhi to Dubai (DXB)
                </button>
                <button
                  type="button"
                  onClick={() => onQuickPrompt('DEL', 'BOM')}
                  className="btn-secondary"
                  style={{ fontSize: 11, padding: '5px 12px', borderRadius: 20, whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  ⚡ Delhi to Mumbai (Express)
                </button>
                <button
                  type="button"
                  onClick={() => onQuickPrompt('DEL', 'LHR')}
                  className="btn-secondary"
                  style={{ fontSize: 11, padding: '5px 12px', borderRadius: 20, whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  🇬🇧 London Direct (LHR)
                </button>
                <button
                  type="button"
                  onClick={() => onQuickPrompt('BLR', 'SIN')}
                  className="btn-secondary"
                  style={{ fontSize: 11, padding: '5px 12px', borderRadius: 20, whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  🇸🇬 Bengaluru to Singapore
                </button>
              </div>
            </div>
          </div>

          {/* Live Moving Destination Showcase Strip */}
          <div className="hero-dest-strip" style={{
            maxWidth: 1100,
            margin: '22px auto 0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
            gap: 12
          }}>
            {HERO_SCENES.map((sc) => {
              const isSelected = heroBg === sc.image;
              return (
                <div
                  key={sc.label}
                  onClick={() => {
                    setHeroBg(sc.image);
                    onQuickPrompt(sc.origin, sc.code);
                  }}
                  className="live-shimmer-card"
                  style={{
                    position: 'relative',
                    height: 112,
                    borderRadius: 16,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: isSelected ? '2px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.22)',
                    boxShadow: isSelected ? '0 10px 28px rgba(0, 210, 255, 0.35)' : '0 8px 20px rgba(0, 0, 0, 0.4)',
                    textAlign: 'left',
                    transition: 'transform 0.25s ease, border-color 0.25s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; }}
                >
                  <img
                    src={sc.image}
                    alt={sc.label}
                    className="live-img-motion"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(5, 11, 24, 0.92) 8%, rgba(5, 11, 24, 0.2) 65%, transparent 100%)'
                  }} />
                  <span style={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    background: 'rgba(6, 12, 26, 0.78)',
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    color: '#38bdf8',
                    fontSize: 9,
                    fontWeight: 800,
                    padding: '2px 7px',
                    borderRadius: 10,
                    letterSpacing: 0.4
                  }}>
                    {sc.tag}
                  </span>
                  <div style={{ position: 'absolute', bottom: 8, left: 10, right: 10, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#ffffff', textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}>
                        {sc.label}
                      </div>
                      <div style={{ fontSize: 10, color: '#cbd5e1', fontWeight: 600 }}>
                        {sc.origin} ➔ {sc.code}
                      </div>
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 900, color: '#00e676', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
                      {sc.fare}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
