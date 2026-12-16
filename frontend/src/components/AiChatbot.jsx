import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  X,
  Sparkles,
  Plane,
  ArrowRight,
  Palmtree,
  Clock,
  Home,
  Building2,
  Grid,
  Star,
  MapPin,
  ShieldCheck,
  Radio,
  Tag,
  Ticket
} from 'lucide-react';
import { api } from '../services/api';
import { FEATURES_LIST } from '../data/featureList';

const DEFAULT_ACTIONS = [
  { label: '✈️ Book Flight Tickets', tab: 'search', icon: 'plane', badge: 'FLIGHTS' },
  { label: '🌴 Book Holiday Packages', tab: 'packages', icon: 'palmtree', badge: 'HOLIDAYS' },
  { label: '🏨 Book Luxury Hotels', tab: 'hotels', icon: 'hotel', badge: 'HOTELS' },
  { label: '🛂 Visa Services', tab: 'visa', icon: 'visa', badge: 'VISAS' },
  { label: '📡 Live Flight Radar', tab: 'status', icon: 'radar', badge: 'LIVE' },
  { label: '🏠 Return Home', tab: 'search', icon: 'home', badge: 'HOME' }
];

const INITIAL_AI_MESSAGE = {
  sender: 'ai',
  text:
    "👋 Welcome to **SkyGenie AI Concierge**! Everything on **SelectMyFlight.com** is available right here:\n" +
    "• ✈️ **Flight Tickets:** Compare 50+ airlines, flexible fares & 3D Cabin Seat Maps\n" +
    "• 🌴 **Holiday Packages:** Dubai (₹42,500), Bali (₹49,800), Kerala (₹28,900), Singapore (₹54,000) & Rajasthan (₹24,500)\n" +
    "• 🏨 **Luxury & Boutique Hotels:** Burj Al Arab, Atlantis The Royal, Marina Bay Sands & The Savoy\n" +
    "• 🛂 **Visas, Live Flight Radar, PNR Check-In, Refunds & Promo Codes (`FLYSMF10`, `STUDENT`, `FESTIVE`)**\n\n" +
    "Ask anything below or tap any booking portal / website feature to go directly there!",
  recommendedFlights: [],
  recommendedPackages: [],
  recommendedHotels: [],
  recommendedActions: DEFAULT_ACTIONS,
  showFeatureDirectory: true
};

function renderFormattedText(text) {
  if (!text) return null;
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} style={{ color: '#fff', fontWeight: 800 }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          style={{
            background: 'rgba(0, 210, 255, 0.16)',
            color: '#67e8f9',
            padding: '1px 5px',
            borderRadius: 4,
            fontSize: '0.92em'
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function getActionIcon(iconKey) {
  switch (iconKey) {
    case 'palmtree':
      return <Palmtree size={13} />;
    case 'hotel':
      return <Building2 size={13} />;
    case 'visa':
      return <ShieldCheck size={13} />;
    case 'radar':
      return <Radio size={13} />;
    case 'tag':
      return <Tag size={13} />;
    case 'ticket':
      return <Ticket size={13} />;
    case 'home':
      return <Home size={13} />;
    case 'sparkles':
      return <Sparkles size={13} />;
    default:
      return <Plane size={13} />;
  }
}

export default function AiChatbot({
  isOpen,
  onClose,
  onSelectFlight,
  onNavigateToTab,
  onOpenFeature,
  currency
}) {
  const [messages, setMessages] = useState([INITIAL_AI_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAllFeaturesPanel, setShowAllFeaturesPanel] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, showAllFeaturesPanel]);

  const navigateDirectToWebsite = (featureOrTab) => {
    if (onOpenFeature) {
      onOpenFeature(featureOrTab);
    } else if (onNavigateToTab) {
      onNavigateToTab(featureOrTab);
    }
    if (onClose) onClose();
  };

  const handleReturnHome = () => {
    if (onNavigateToTab) {
      onNavigateToTab('search');
    }
    if (onClose) {
      onClose();
    }
  };

  const handleShowMainMenu = () => {
    setShowAllFeaturesPanel(true);
    setMessages(prev => [
      ...prev,
      {
        ...INITIAL_AI_MESSAGE,
        text: "🏠 **SkyGenie Home & Complete Website Directory**\nPick any website feature below or jump directly to Ticket, Holiday Package, or Hotel booking!"
      }
    ]);
  };

  const handleSend = async (queryText) => {
    const textToSend = queryText || input;
    if (!textToSend.trim()) return;

    const userMsg = { sender: 'user', text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    if (!queryText) setInput('');
    setLoading(true);

    try {
      const response = await api.askAiChat(textToSend);
      const isFeaturesQuery =
        textToSend.toLowerCase().includes('feature') ||
        textToSend.toLowerCase().includes('all website');
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: response.reply,
          recommendedFlights: response.recommendedFlights || [],
          recommendedPackages: response.recommendedPackages || [],
          recommendedHotels: response.recommendedHotels || [],
          recommendedActions: response.recommendedActions || DEFAULT_ACTIONS,
          showFeatureDirectory: isFeaturesQuery
        }
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: "I'm having trouble connecting to the live flight engine right now, but you can jump directly to any SelectMyFlight portal below:",
          recommendedFlights: [],
          recommendedPackages: [],
          recommendedHotels: [],
          recommendedActions: DEFAULT_ACTIONS
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const convertPrice = (inrPrice) => {
    return currency === 'USD' ? Math.round((inrPrice || 0) / 85) : inrPrice || 0;
  };
  const currencySymbol = currency === 'USD' ? '$' : '₹';

  if (!isOpen) return null;

  return (
    <div className="skygenie-chat-window">
      {/* Chatbot Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #16223f, #0d1527)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #00d2ff, #3a7bd5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 15px rgba(0, 210, 255, 0.4)'
            }}
          >
            <Bot size={20} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
              SkyGenie AI
              <span className="live-dot" />
            </div>
            <div style={{ fontSize: 11, color: '#00d2ff', fontWeight: 600 }}>
              Full Website Concierge • Flights, Holidays & Hotels
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => setShowAllFeaturesPanel(prev => !prev)}
            title="Toggle All Website Features"
            style={{
              background: showAllFeaturesPanel ? 'rgba(0, 210, 255, 0.22)' : 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(0, 210, 255, 0.35)',
              color: '#67e8f9',
              padding: '6px 10px',
              borderRadius: 8,
              fontSize: 11,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer'
            }}
          >
            <Grid size={13} />
            <span>Features</span>
          </button>

          <button
            type="button"
            onClick={handleReturnHome}
            title="Return to SelectMyFlight Home"
            style={{
              background: 'linear-gradient(135deg, rgba(245, 175, 25, 0.2), rgba(241, 39, 17, 0.2))',
              border: '1px solid rgba(245, 175, 25, 0.5)',
              color: '#fbbf24',
              padding: '6px 10px',
              borderRadius: 8,
              fontSize: 11,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              cursor: 'pointer'
            }}
          >
            <Home size={13} />
            <span>Return Home</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close SkyGenie AI"
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              color: '#cbd5e1',
              width: 30,
              height: 30,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Collapsible Full Website Feature Directory */}
      {showAllFeaturesPanel && (
        <div
          style={{
            background: 'rgba(9, 16, 34, 0.96)',
            borderBottom: '1px solid rgba(0, 210, 255, 0.25)',
            padding: '10px 14px',
            maxHeight: 220,
            overflowY: 'auto'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#00d2ff', textTransform: 'uppercase', letterSpacing: 0.6 }}>
              ✨ All SelectMyFlight Website Features ({FEATURES_LIST.length})
            </span>
            <button
              type="button"
              onClick={handleReturnHome}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#fbbf24',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              <Home size={12} /> Return Home
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 6 }}>
            {FEATURES_LIST.map((feat) => {
              const IconComp = feat.icon;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => navigateDirectToWebsite(feat.id)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: `1px solid ${feat.color}44`,
                    borderRadius: 8,
                    padding: '7px 9px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    color: '#e2e8f0'
                  }}
                >
                  <IconComp size={14} color={feat.color} style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {feat.title}
                    </div>
                    <div style={{ fontSize: 9, color: feat.color, fontWeight: 700 }}>
                      {feat.actionLabel} →
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Chat Messages Body */}
      <div
        style={{
          flex: 1,
          padding: '14px 16px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 14
        }}
      >
        {messages.map((m, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '92%'
            }}
          >
            <div
              style={{
                background:
                  m.sender === 'user'
                    ? 'linear-gradient(135deg, #00d2ff, #3a7bd5)'
                    : 'rgba(255, 255, 255, 0.06)',
                color: '#e2e8f0',
                border: m.sender === 'user' ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: m.sender === 'user' ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                padding: '10px 14px',
                fontSize: 13,
                lineHeight: 1.55,
                whiteSpace: 'pre-wrap'
              }}
            >
              {m.sender === 'user' ? m.text : renderFormattedText(m.text)}
            </div>

            {/* Inline All-Features Preview on Welcome or Feature Query */}
            {m.sender === 'ai' && m.showFeatureDirectory && (
              <div
                style={{
                  marginTop: 8,
                  padding: '10px',
                  borderRadius: 10,
                  background: 'rgba(13, 21, 39, 0.9)',
                  border: '1px solid rgba(0, 210, 255, 0.25)'
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: '#00d2ff', marginBottom: 7, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>🌐 ALL WEBSITE FEATURES & PORTALS</span>
                  <span style={{ color: '#94a3b8', fontWeight: 600 }}>Tap to open directly</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {FEATURES_LIST.map((feat) => {
                    const IconComp = feat.icon;
                    return (
                      <button
                        key={feat.id}
                        type="button"
                        onClick={() => navigateDirectToWebsite(feat.id)}
                        style={{
                          background: 'rgba(255, 255, 255, 0.06)',
                          border: `1px solid ${feat.color}55`,
                          color: '#f8fafc',
                          padding: '5px 9px',
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}
                      >
                        <IconComp size={12} color={feat.color} />
                        <span>{feat.actionLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recommended Holiday Package Cards */}
            {m.recommendedPackages && m.recommendedPackages.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: '#f5af19',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Palmtree size={14} color="#f5af19" />
                  <span>Holiday Packages — Book on Website</span>
                </div>
                {m.recommendedPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    style={{
                      background: 'linear-gradient(135deg, rgba(16, 26, 48, 0.98), rgba(11, 18, 33, 0.98))',
                      border: '1px solid rgba(245, 175, 25, 0.35)',
                      borderRadius: 12,
                      overflow: 'hidden',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)'
                    }}
                  >
                    <div style={{ position: 'relative', height: 110, overflow: 'hidden' }}>
                      <img
                        src={pkg.heroImage}
                        alt={pkg.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to top, rgba(11, 18, 33, 0.95) 0%, rgba(11, 18, 33, 0.2) 60%, transparent 100%)'
                        }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 8,
                          background: pkg.badgeColor || '#00d2ff',
                          color: '#000',
                          fontSize: 9,
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 10
                        }}
                      >
                        {pkg.badge || 'ALL-INCLUSIVE'}
                      </span>
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 6,
                          left: 8,
                          fontSize: 11,
                          color: '#e2e8f0',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}
                      >
                        <Clock size={12} color="#f5af19" /> {pkg.duration}
                      </span>
                    </div>

                    <div style={{ padding: '10px 12px' }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#fff', marginBottom: 4 }}>
                        {pkg.title}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8, lineHeight: 1.4 }}>
                        {pkg.highlights}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                          paddingTop: 8,
                          gap: 8,
                          flexWrap: 'wrap'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 10, color: '#94a3b8' }}>Per Person</div>
                          <div style={{ fontSize: 15, fontWeight: 800, color: '#00e676' }}>
                            {currencySymbol}{convertPrice(pkg.pricePerPerson).toLocaleString()}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => navigateDirectToWebsite('packages')}
                            className="btn-primary"
                            style={{
                              padding: '6px 12px',
                              fontSize: 11,
                              borderRadius: 8,
                              background: 'linear-gradient(135deg, #f5af19, #f12711)',
                              color: '#fff',
                              border: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              cursor: 'pointer',
                              fontWeight: 700
                            }}
                          >
                            <Palmtree size={12} /> Book on Website <ArrowRight size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Recommended Hotel Cards */}
            {m.recommendedHotels && m.recommendedHotels.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: '#a78bfa',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Building2 size={14} color="#a78bfa" />
                  <span>Luxury & Boutique Hotels — Book on Website</span>
                </div>
                {m.recommendedHotels.map((hotel) => (
                  <div
                    key={hotel.id}
                    style={{
                      background: 'linear-gradient(135deg, rgba(16, 26, 48, 0.98), rgba(11, 18, 33, 0.98))',
                      border: '1px solid rgba(167, 139, 250, 0.35)',
                      borderRadius: 12,
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    }}
                  >
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      {hotel.image && (
                        <img
                          src={hotel.image}
                          alt={hotel.name}
                          style={{ width: 64, height: 64, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>
                            {hotel.name}
                          </span>
                          <span style={{ fontSize: 10, background: 'rgba(167, 139, 250, 0.2)', color: '#c4b5fd', padding: '1px 6px', borderRadius: 6, fontWeight: 700 }}>
                            {hotel.discountBadge}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <MapPin size={11} color="#a78bfa" /> {hotel.location} • <Star size={11} color="#fbbf24" /> {hotel.reviewScore}
                        </div>
                        <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>
                          {hotel.highlights}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                        paddingTop: 8
                      }}
                    >
                      <div>
                        <span style={{ fontSize: 15, fontWeight: 800, color: '#00e676' }}>
                          {currencySymbol}{convertPrice(hotel.pricePerNight).toLocaleString()}
                        </span>
                        <span style={{ fontSize: 10, color: '#94a3b8' }}> / night</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateDirectToWebsite('hotels')}
                        className="btn-primary"
                        style={{
                          padding: '6px 12px',
                          fontSize: 11,
                          borderRadius: 8,
                          background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                          color: '#fff',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          cursor: 'pointer',
                          fontWeight: 700
                        }}
                      >
                        <Building2 size={12} /> Book Hotel <ArrowRight size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Recommended Flight Cards */}
            {m.recommendedFlights && m.recommendedFlights.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: '#00d2ff',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <Plane size={13} color="#00d2ff" />
                  <span>Matching Flight Tickets — Book Directly</span>
                </div>
                {m.recommendedFlights.map(flight => (
                  <div
                    key={flight.id}
                    style={{
                      background: 'rgba(18, 28, 54, 0.95)',
                      border: '1px solid rgba(0, 210, 255, 0.3)',
                      borderRadius: 10,
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>
                        {flight.airlineName} • {flight.flightNumber}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        {flight.originCode} ({flight.departureTime}) ➔ {flight.destinationCode} ({flight.arrivalTime})
                      </div>
                      <div style={{ fontSize: 12, color: '#00d2ff', fontWeight: 800, marginTop: 2 }}>
                        {currencySymbol}{convertPrice(flight.basePrice).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectFlight) {
                          onSelectFlight(flight);
                        } else {
                          navigateDirectToWebsite('search');
                        }
                        if (onClose) onClose();
                      }}
                      className="btn-primary"
                      style={{ padding: '6px 12px', fontSize: 12, minHeight: 36, whiteSpace: 'nowrap' }}
                    >
                      Book Ticket <ArrowRight size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Direct Website Portal & Return Home Action Buttons */}
            {m.sender === 'ai' && m.recommendedActions && m.recommendedActions.length > 0 && (
              <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {m.recommendedActions.map((act, aIdx) => {
                  const isHome = act.icon === 'home';
                  return (
                    <button
                      key={`${act.tab}-${aIdx}`}
                      type="button"
                      onClick={() => (isHome ? handleReturnHome() : navigateDirectToWebsite(act.tab))}
                      style={{
                        background: isHome
                          ? 'rgba(245, 175, 25, 0.16)'
                          : 'rgba(0, 210, 255, 0.12)',
                        border: isHome
                          ? '1px solid rgba(245, 175, 25, 0.5)'
                          : '1px solid rgba(0, 210, 255, 0.35)',
                        color: isHome ? '#fbbf24' : '#7dd3fc',
                        padding: '6px 10px',
                        borderRadius: 8,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5
                      }}
                    >
                      {getActionIcon(act.icon)}
                      <span>{act.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div style={{ alignSelf: 'flex-start', color: '#00d2ff', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} className="spin-slow" /> SkyGenie is searching flights, hotels, holidays & website portals...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompts + Quick Main Menu / Return Home */}
      <div
        className="scroll-touch-x"
        style={{
          padding: '8px 14px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          gap: 6
        }}
      >
        <button
          type="button"
          onClick={handleShowMainMenu}
          style={{
            background: 'rgba(245, 175, 25, 0.15)',
            border: '1px solid rgba(245, 175, 25, 0.45)',
            color: '#fbbf24',
            padding: '6px 12px',
            borderRadius: 14,
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer',
            flexShrink: 0,
            whiteSpace: 'nowrap'
          }}
        >
          🏠 Main Menu
        </button>
        {[
          "✨ All Website Features",
          "✈️ Flights to Dubai",
          "🌴 Curated Holiday Packages",
          "🏨 Luxury Hotels in Dubai & Singapore",
          "🛂 UAE & Global Visa Services",
          "🏷️ Promo Codes & Deals",
          "📡 Live Flight Status & PNR",
          "🎯 Personalized Trip Recommendations",
          "🧳 Baggage & Refund Policy"
        ].map((prompt, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleSend(prompt)}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#cbd5e1',
              padding: '6px 12px',
              borderRadius: 14,
              fontSize: 11,
              cursor: 'pointer',
              flexShrink: 0,
              whiteSpace: 'nowrap',
              transition: 'all 0.2s'
            }}
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        style={{
          padding: '10px 14px',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          gap: 8,
          background: '#0d1527',
          alignItems: 'center'
        }}
      >
        <input
          type="text"
          placeholder="Ask about flights, hotels, holidays, visas, PNR..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{
            flex: 1,
            background: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: 8,
            color: '#fff',
            padding: '8px 12px',
            fontSize: 13,
            outline: 'none',
            minHeight: 'auto'
          }}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '0 16px', borderRadius: 8, height: 40, minHeight: 40 }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
