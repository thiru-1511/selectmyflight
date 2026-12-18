import React, { useState, useEffect } from 'react';
import { X, Check, Utensils, Briefcase, Zap, ArrowRight, Plane, Users, User, CheckCircle2, Sparkles, Plus, Minus, Loader2 } from 'lucide-react';
import { ADDONS, INITIAL_FLIGHTS } from '../data/mockFlights';
import { duffelService } from '../services/duffelService';
import { useLanguage } from '../context/LanguageContext';

const PASSENGER_COLORS = [
  { bg: 'rgba(0, 210, 255, 0.25)', border: '#00d2ff', text: '#00d2ff', badge: 'P1', name: 'Passenger 1' },
  { bg: 'rgba(245, 175, 25, 0.25)', border: '#f5af19', text: '#f5af19', badge: 'P2', name: 'Passenger 2' },
  { bg: 'rgba(0, 230, 118, 0.25)', border: '#00e676', text: '#00e676', badge: 'P3', name: 'Passenger 3' },
  { bg: 'rgba(192, 132, 252, 0.25)', border: '#c084fc', text: '#c084fc', badge: 'P4', name: 'Passenger 4' },
  { bg: 'rgba(244, 63, 94, 0.25)', border: '#f43f5e', text: '#f43f5e', badge: 'P5', name: 'Passenger 5' },
  { bg: 'rgba(56, 189, 248, 0.25)', border: '#38bdf8', text: '#38bdf8', badge: 'P6', name: 'Passenger 6' }
];

export default function SeatMapModal({ 
  flight: initialFlight, 
  currency, 
  onClose, 
  onProceedToCheckout, 
  isPreviewMode = false,
  initialPassengerCount = 1 
}) {
  const { t } = useLanguage();
  const [activeFlight, setActiveFlight] = useState(initialFlight || INITIAL_FLIGHTS[0]);
  
  useEffect(() => {
    if (initialFlight) {
      setActiveFlight(initialFlight);
    }
  }, [initialFlight]);

  // Passenger count state (1 to 6)
  const [passengerCount, setPassengerCount] = useState(Math.max(1, Math.min(6, initialPassengerCount || 1)));
  const [activePassengerIndex, setActivePassengerIndex] = useState(0);

  // Duffel Live Seat Map state
  const [liveSeatMapLoading, setLiveSeatMapLoading] = useState(false);
  const [liveSeatMap, setLiveSeatMap] = useState(null);
  const [liveSeatMapReason, setLiveSeatMapReason] = useState(null);
  const [logoError, setLogoError] = useState(false);
  const hasValidLogoUrl = typeof activeFlight?.airlineLogo === 'string' && /^(https?:\/\/|\/)/i.test(activeFlight.airlineLogo);

  const RATES_TO_INR = { USD: 86.5, EUR: 93.8, GBP: 111.2, AED: 23.5, INR: 1.0 };

  // Parse live Duffel seat map payload into clean sections + pricing lookup
  const liveCabinData = React.useMemo(() => {
    const cabin = liveSeatMap?.cabins?.[0];
    if (!cabin || !Array.isArray(cabin.rows) || cabin.rows.length === 0) return null;

    const seatMetaMap = {};
    const availableSeats = [];
    const parsedRows = [];

    cabin.rows.forEach((row, rIdx) => {
      const sections = Array.isArray(row.sections) ? row.sections : [];
      const rowSections = [];
      let rowLabel = '';

      sections.forEach((sec) => {
        const els = Array.isArray(sec.elements) ? sec.elements : [];
        const hasSeat = els.some(el => el?.type === 'seat' && el?.designator);
        if (hasSeat) {
          const mapped = els
            .filter(el => (el?.type === 'seat' && el?.designator) || el?.type === 'empty')
            .map((el) => {
              if (el.type === 'empty') return { isEmpty: true };
              const code = String(el.designator).trim();
              if (!rowLabel) {
                const numMatch = code.match(/^(\d+)/);
                if (numMatch) rowLabel = numMatch[1];
              }
              const services = Array.isArray(el.available_services) ? el.available_services : [];
              const isBooked = services.length === 0;
              let priceInr = 0;
              if (!isBooked && services[0]?.total_amount != null) {
                const rawAmt = parseFloat(services[0].total_amount) || 0;
                const curr = services[0].total_currency || 'USD';
                priceInr = Math.round(rawAmt * (RATES_TO_INR[curr] || 86.5));
              }
              const tier = priceInr >= 2000 ? 'premium' : priceInr > 0 ? 'legroom' : 'standard';
              const seatClass = tier === 'premium' ? 'Preferred / Front' : tier === 'legroom' ? 'Extra Legroom / Paid' : 'Standard Seat';
              seatMetaMap[code] = { isBooked, priceInr, seatClass, tier };
              if (!isBooked) availableSeats.push(code);
              return { code, isBooked, priceInr, seatClass, tier };
            });
          rowSections.push(mapped);
        }
      });

      if (rowSections.length > 0) {
        parsedRows.push({
          key: row.id || `row_${rIdx}`,
          rowLabel: rowLabel || String(rIdx + 1),
          sections: rowSections
        });
      }
    });

    if (parsedRows.length === 0) return null;
    return {
      isLive: true,
      cabinClassName: cabin.cabin_class || activeFlight?.cabinClass || 'Economy',
      configLabel: `${parsedRows.length}-Row Live Airline Map`,
      rows: parsedRows,
      seatMetaMap,
      availableSeats
    };
  }, [liveSeatMap, activeFlight?.cabinClass]);

  useEffect(() => {
    let active = true;
    if (activeFlight?.isLiveDuffel && activeFlight?.duffelOfferId) {
      setLiveSeatMapLoading(true);
      setLiveSeatMapReason(null);
      duffelService.getSeatMapsWithStatus(activeFlight.duffelOfferId).then(({ maps, reason }) => {
        if (active) {
          if (maps && maps.length > 0) {
            setLiveSeatMap(maps[0]);
            setLiveSeatMapReason(null);
          } else {
            setLiveSeatMap(null);
            setLiveSeatMapReason(reason || 'Airline did not publish a pre-booking seat map for this fare.');
          }
          setLiveSeatMapLoading(false);
        }
      }).catch(() => {
        if (active) {
          setLiveSeatMap(null);
          setLiveSeatMapReason('Could not reach airline GDS seat map service.');
          setLiveSeatMapLoading(false);
        }
      });
    } else {
      setLiveSeatMap(null);
      setLiveSeatMapReason(null);
    }
    return () => { active = false; };
  }, [activeFlight?.duffelOfferId, activeFlight?.isLiveDuffel]);

  // Cabin Models for Switcher
  const currentAircraft = activeFlight?.aircraftModel || 'Airbus A320neo';
  const AIRCRAFT_MODELS = [
    { name: currentAircraft },
    { name: 'Airbus A320neo' },
    { name: 'Airbus A321neo' },
    { name: 'Boeing 737 MAX 8' },
    { name: 'Boeing 787-9 Dreamliner' },
    { name: 'Airbus A350-900 XWB' }
  ].filter((v, i, a) => a.findIndex(t => t.name === v.name) === i);

  // Build exact aircraft-specific standard cabin layout when live GDS map is unavailable
  const standardCabinData = React.useMemo(() => {
    const model = String(activeFlight?.aircraftModel || 'Airbus A320neo').toLowerCase();
    const cabin = String(activeFlight?.cabinClass || 'Economy').toLowerCase();
    const isBusinessCabin = cabin.includes('business') || cabin.includes('first');
    const isWidebody = /787|777|a350|a330|a380/.test(model);
    const isRegional = /atr|q400|dhc|crj|e175|e190/.test(model);
    const isA321 = /a321/.test(model);

    let totalRows = 29;
    let sectionCols = [['A', 'B', 'C'], ['D', 'E', 'F']];
    let exitRows = [12, 13];
    let configLabel = '3-3 Single Aisle (29 Rows)';

    if (isBusinessCabin) {
      totalRows = isWidebody ? 8 : 4;
      sectionCols = isWidebody ? [['A'], ['D', 'G'], ['K']] : [['A', 'C'], ['D', 'F']];
      exitRows = [];
      configLabel = isWidebody ? '1-2-1 Business Suites (8 Rows)' : '2-2 Business Cabin (4 Rows)';
    } else if (isWidebody) {
      totalRows = 32;
      sectionCols = [['A', 'B', 'C'], ['D', 'E', 'G'], ['H', 'J', 'K']];
      exitRows = [14, 24];
      configLabel = '3-3-3 Widebody (32 Rows)';
    } else if (isRegional) {
      totalRows = 18;
      sectionCols = [['A', 'C'], ['D', 'F']];
      exitRows = [9];
      configLabel = '2-2 Regional Turboprop (18 Rows)';
    } else if (isA321) {
      totalRows = 36;
      sectionCols = [['A', 'B', 'C'], ['D', 'E', 'F']];
      exitRows = [11, 24];
      configLabel = '3-3 Narrowbody (36 Rows)';
    }

    const seedText = `${activeFlight?.flightNumber || 'SM'}_${activeFlight?.originCode || 'DEL'}_${activeFlight?.destinationCode || 'BOM'}`;
    let seed = 0;
    for (let i = 0; i < seedText.length; i++) seed = (seed * 31 + seedText.charCodeAt(i)) % 997;

    const seatMetaMap = {};
    const availableSeats = [];
    const parsedRows = [];

    for (let r = 1; r <= totalRows; r++) {
      const isFrontRow = r === 1;
      const isExit = exitRows.includes(r);
      const isPreferred = !isBusinessCabin && r >= 2 && r <= 5;

      const rowSections = sectionCols.map((cols) =>
        cols.map((col, cIdx) => {
          const code = `${r}${col}`;
          const hash = (seed + r * 17 + col.charCodeAt(0) * 13 + cIdx * 7) % 19;
          const isBooked = hash === 2 || hash === 9 || hash === 15;
          let priceInr = 0;
          let tier = 'standard';
          let seatClass = 'Economy Standard';

          if (isBusinessCabin) {
            tier = 'premium';
            priceInr = 0;
            seatClass = 'Business Class';
          } else if (isFrontRow || isExit) {
            tier = 'legroom';
            priceInr = 600;
            seatClass = isExit ? 'Exit Row Extra Legroom' : 'Front Row Extra Legroom';
          } else if (isPreferred) {
            tier = 'premium';
            priceInr = 350;
            seatClass = 'Preferred Forward Seat';
          } else if (col === 'A' || col === 'F' || col === 'K') {
            tier = 'standard';
            priceInr = 150;
            seatClass = 'Window Seat';
          }

          seatMetaMap[code] = { isBooked, priceInr, seatClass, tier };
          if (!isBooked) availableSeats.push(code);
          return { code, isBooked, priceInr, seatClass, tier };
        })
      );

      parsedRows.push({
        key: `std_row_${r}`,
        rowLabel: String(r),
        isExitRow: isExit,
        sections: rowSections
      });
    }

    return {
      isLive: false,
      isWidebody: isWidebody && !isBusinessCabin,
      cabinClassName: activeFlight?.cabinClass || 'Economy',
      configLabel,
      rows: parsedRows,
      seatMetaMap,
      availableSeats
    };
  }, [activeFlight?.aircraftModel, activeFlight?.cabinClass, activeFlight?.flightNumber, activeFlight?.originCode, activeFlight?.destinationCode]);

  const activeCabin = liveCabinData || standardCabinData;
  const defaultAvailableSeats = activeCabin.availableSeats;

  // Dynamic Quick Pick presets derived from the active seat map
  const quickPickPresets = React.useMemo(() => {
    const findPair = (filterFn) => {
      for (const row of activeCabin.rows) {
        for (const sec of row.sections) {
          const valid = sec.filter(s => !s.isEmpty && !s.isBooked && filterFn(s));
          if (valid.length >= 2) return [valid[0].code, valid[1].code];
        }
      }
      return null;
    };
    const findTrio = () => {
      for (const row of activeCabin.rows) {
        for (const sec of row.sections) {
          const valid = sec.filter(s => !s.isEmpty && !s.isBooked);
          if (valid.length >= 3) return [valid[0].code, valid[1].code, valid[2].code];
        }
      }
      return activeCabin.availableSeats.slice(0, 3);
    };
    const preferredPair = findPair(s => s.tier === 'premium') || activeCabin.availableSeats.slice(0, 2);
    const legroomPair = findPair(s => s.tier === 'legroom') || findPair(() => true) || activeCabin.availableSeats.slice(2, 4);
    const familyTrio = findTrio();
    return { preferredPair, legroomPair, familyTrio };
  }, [activeCabin]);

  // Multi-seat state: array of seat codes matching passengerCount
  const [selectedSeats, setSelectedSeats] = useState(() => {
    const count = Math.max(1, Math.min(6, initialPassengerCount || 1));
    return defaultAvailableSeats.slice(0, count);
  });

  // Sync default selected seats when active cabin (live GDS map or aircraft switch) changes
  useEffect(() => {
    if (defaultAvailableSeats.length > 0) {
      setSelectedSeats(defaultAvailableSeats.slice(0, passengerCount));
      setActivePassengerIndex(0);
    }
  }, [liveCabinData, activeFlight?.aircraftModel, activeFlight?.cabinClass]);

  const [selectedMeal, setSelectedMeal] = useState(ADDONS[0].name);
  const [selectedBaggage, setSelectedBaggage] = useState(0); // 0, 5, 10
  const [priorityBoarding, setPriorityBoarding] = useState(false);

  // Sync passenger count changes
  const handlePassengerCountChange = (newCount) => {
    const count = Math.max(1, Math.min(6, newCount));
    setPassengerCount(count);

    if (count > selectedSeats.length) {
      // Find extra available seats
      const updated = [...selectedSeats];
      for (const seat of defaultAvailableSeats) {
        const isSeatOccupied = !!activeCabin.seatMetaMap[seat]?.isBooked;
        if (!isSeatOccupied && !updated.includes(seat)) {
          updated.push(seat);
          if (updated.length === count) break;
        }
      }
      setSelectedSeats(updated);
    } else if (count < selectedSeats.length) {
      setSelectedSeats(selectedSeats.slice(0, count));
      if (activePassengerIndex >= count) {
        setActivePassengerIndex(count - 1);
      }
    }
  };

  const getSeatPriceByCode = (seatCode) => {
    if (!seatCode) return 0;
    return activeCabin.seatMetaMap?.[seatCode]?.priceInr || 0;
  };

  const getSeatClassByCode = (seatCode) => {
    if (!seatCode) return activeCabin.cabinClassName || 'Economy Class';
    return activeCabin.seatMetaMap?.[seatCode]?.seatClass || 'Standard Seat';
  };

  // Handle seat click on the aircraft map
  const handleSeatClick = (seatCode) => {
    const isOccupied = !!activeCabin.seatMetaMap?.[seatCode]?.isBooked;
    if (isOccupied) return;
    
    const existingIndex = selectedSeats.indexOf(seatCode);

    if (existingIndex !== -1) {
      // If clicking a seat that is already selected, set active passenger to that seat's owner
      setActivePassengerIndex(existingIndex);
      return;
    }

    // Assign clicked seat to current active passenger
    setSelectedSeats(prev => {
      const updated = [...prev];
      if (activePassengerIndex < updated.length) {
        updated[activePassengerIndex] = seatCode;
      } else {
        updated.push(seatCode);
      }
      return updated;
    });

    // Automatically advance to the next passenger if more than 1 passenger
    if (passengerCount > 1) {
      setActivePassengerIndex(prev => (prev + 1) % passengerCount);
    }
  };

  // Quick Pick preset group handler
  const handleQuickPickGroup = (presetSeats) => {
    const availablePresets = (presetSeats || []).filter(
      s => activeCabin.seatMetaMap[s] && !activeCabin.seatMetaMap[s].isBooked
    );
    const chosen = availablePresets.length > 0
      ? availablePresets
      : activeCabin.availableSeats.slice(0, Math.max(2, presetSeats?.length || 2));
    if (chosen.length === 0) return;
    setPassengerCount(chosen.length);
    setSelectedSeats(chosen);
    setActivePassengerIndex(0);
  };

  // Calculate total seat addon price for all chosen seats
  const totalSeatAddonPrice = selectedSeats.reduce((acc, seatCode) => {
    if (!seatCode) return acc;
    return acc + getSeatPriceByCode(seatCode);
  }, 0);

  const currentMealPrice = (() => {
    const meal = ADDONS.find(a => a.name === selectedMeal);
    return meal ? meal.price : 0;
  })();

  const currentBaggagePrice = selectedBaggage === 5 ? 1200 : selectedBaggage === 10 ? 2200 : 0;
  const currentPriorityPrice = priorityBoarding ? 650 : 0;

  const totalMealAmount = currentMealPrice * passengerCount;
  const totalPriorityAmount = currentPriorityPrice * passengerCount;
  const totalAddonAmount = totalSeatAddonPrice + totalMealAmount + currentBaggagePrice + totalPriorityAmount;
  const baseAirfareTotal = (activeFlight?.basePrice || 4850) * passengerCount;
  const grandTotal = baseAirfareTotal + totalAddonAmount;

  const convertPrice = (inrPrice) => {
    if (currency === 'USD') return Math.round(inrPrice / 85);
    if (currency === 'EUR') return Math.round(inrPrice / 92);
    if (currency === 'GBP') return Math.round(inrPrice / 108);
    return inrPrice;
  };
  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';

  const handleContinue = () => {
    if (onProceedToCheckout) {
      const primarySeat = selectedSeats[0] || defaultAvailableSeats[0] || '01A';

      const seatsList = selectedSeats.map((s, idx) => ({
        passengerIndex: idx + 1,
        seatNumber: s,
        seatClass: getSeatClassByCode(s),
        price: getSeatPriceByCode(s)
      }));

      onProceedToCheckout({
        flight: activeFlight,
        passengerCount,
        selectedSeatsList: selectedSeats,
        seat: {
          seatNumber: selectedSeats.join(', '),
          seatClass: getSeatClassByCode(primarySeat),
          price: totalSeatAddonPrice,
          selectedSeatsList: selectedSeats,
          detailedSeats: seatsList
        },
        meal: {
          name: selectedMeal,
          price: totalMealAmount,
          perPersonPrice: currentMealPrice
        },
        extraBaggageKg: selectedBaggage,
        extraBaggagePrice: currentBaggagePrice,
        priorityBoarding,
        priorityPrice: totalPriorityAmount,
        totalAddons: totalAddonAmount,
        baseAirfareTotal,
        grandTotal
      });
    } else {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1500, padding: 'clamp(6px, 2vw, 20px)' }}>
      <div 
        className="modal-content booking-3d-backdrop seat-map-modal-card" 
        onClick={(e) => e.stopPropagation()} 
        style={{ 
          maxWidth: 980, 
          width: '100%',
          maxHeight: '96vh', 
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          position: 'relative',
          borderRadius: 20
        }}
      >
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
        <div style={{
          padding: 'clamp(12px, 2.5vw, 18px) clamp(14px, 3vw, 24px)',
          borderBottom: '1px solid var(--card-border, rgba(255, 255, 255, 0.1))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, rgba(0, 210, 255, 0.08), rgba(245, 175, 25, 0.05))',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)'
        }}>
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
                padding: 4,
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                flexShrink: 0
              }}>
                <img
                  src={activeFlight.airlineLogo}
                  alt={activeFlight?.airlineName || 'Airline'}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  onError={() => setLogoError(true)}
                />
              </div>
            ) : (
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: activeFlight?.airlineColor || '#0052cc',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 900,
                fontSize: 16,
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                flexShrink: 0
              }}>
                {activeFlight?.airlineCode || 'SM'}
              </div>
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: 'clamp(16px, 2.5vw, 21px)', fontWeight: 900, color: 'var(--text-main, #0f172a)', margin: 0 }}>
                  💺 {activeFlight?.airlineName || 'Airline'} {t('seatmap.title', 'Seat Selection')}
                </h3>
                {liveCabinData ? (
                  <span style={{
                    background: 'linear-gradient(135deg, rgba(0, 230, 118, 0.2), rgba(0, 210, 255, 0.2))',
                    color: '#00e676',
                    border: '1px solid rgba(0, 230, 118, 0.45)',
                    fontSize: 10,
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 12,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}>
                    ⚡ LIVE GDS SEAT MAP
                  </span>
                ) : activeFlight?.isLiveDuffel && !liveSeatMapLoading ? (
                  <span style={{
                    background: 'rgba(245, 175, 25, 0.16)',
                    color: '#f5af19',
                    border: '1px solid rgba(245, 175, 25, 0.4)',
                    fontSize: 10,
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: 12,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}>
                    ✈ STANDARD CABIN LAYOUT
                  </span>
                ) : null}
                {isPreviewMode && (
                  <span style={{
                    background: 'rgba(0, 210, 255, 0.15)',
                    color: '#00d2ff',
                    border: '1px solid rgba(0, 210, 255, 0.3)',
                    fontSize: 10,
                    fontWeight: 800,
                    padding: '2px 6px',
                    borderRadius: 4
                  }}>
                    CABIN EXPLORER
                  </span>
                )}
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted, #94a3b8)', margin: '4px 0 0 0' }}>
                Flight {activeFlight?.flightNumber || 'SM-101'} • {activeFlight?.originCode} ➔ {activeFlight?.destinationCode} ({activeFlight?.aircraftModel || 'Boeing 787-9 Dreamliner'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              color: '#cbd5e1',
              width: 36,
              height: 36,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Passenger Count & Active Passenger Assignment Strip */}
        <div style={{
          padding: 'clamp(10px, 2vw, 14px) clamp(12px, 3vw, 24px)',
          background: 'linear-gradient(90deg, rgba(0, 210, 255, 0.07) 0%, rgba(245, 175, 25, 0.05) 100%)',
          borderBottom: '1px solid var(--card-border, rgba(255, 255, 255, 0.08))',
          display: 'flex',
          flexDirection: 'column',
          gap: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            {/* Passenger Counter */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-cyan, #00d2ff)', fontSize: 13, fontWeight: 800 }}>
                <Users size={16} />
                <span>{t('seatmap.travelersCount', 'Travelers:')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0, 0, 0, 0.4)', borderRadius: 8, border: '1px solid var(--accent-cyan, rgba(0, 210, 255, 0.3))', padding: '2px' }}>
                <button
                  type="button"
                  onClick={() => handlePassengerCountChange(passengerCount - 1)}
                  disabled={passengerCount <= 1}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: passengerCount <= 1 ? '#475569' : 'var(--accent-cyan, #00d2ff)',
                    padding: '4px 8px',
                    cursor: passengerCount <= 1 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  title="Remove passenger"
                >
                  <Minus size={13} />
                </button>
                <span style={{ color: '#fff', fontWeight: 900, fontSize: 13, minWidth: 22, textAlign: 'center' }}>
                  {passengerCount}
                </span>
                <button
                  type="button"
                  onClick={() => handlePassengerCountChange(passengerCount + 1)}
                  disabled={passengerCount >= 6}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: passengerCount >= 6 ? '#475569' : 'var(--accent-cyan, #00d2ff)',
                    padding: '4px 8px',
                    cursor: passengerCount >= 6 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  title="Add passenger"
                >
                  <Plus size={13} />
                </button>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted, #94a3b8)' }}>
                ({passengerCount} {passengerCount === 1 ? 'Traveler' : 'Travelers • Multi-Seat'})
              </span>
            </div>

            {/* Hint */}
            <div style={{ fontSize: 11.5, color: '#00e676', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Sparkles size={13} />
              <span>{t('seatmap.assignHint', 'Tap passenger below to assign seat:')}</span>
            </div>
          </div>

          {/* Passenger Tabs (Touch-Scrollable Horizontal Bar) */}
          <div className="scroll-touch-x" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {Array.from({ length: passengerCount }).map((_, idx) => {
              const seatCode = selectedSeats[idx] || 'Not Selected';
              const isSelected = activePassengerIndex === idx;
              const colorInfo = PASSENGER_COLORS[idx % PASSENGER_COLORS.length];

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePassengerIndex(idx)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 10px',
                    borderRadius: 8,
                    background: isSelected ? colorInfo.bg : 'rgba(255, 255, 255, 0.04)',
                    border: isSelected ? `2px solid ${colorInfo.border}` : '1px solid var(--card-border, rgba(255, 255, 255, 0.1))',
                    color: isSelected ? '#fff' : '#cbd5e1',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: isSelected ? `0 0 12px ${colorInfo.border}44` : 'none',
                    flexShrink: 0,
                    whiteSpace: 'nowrap'
                  }}
                >
                  <span style={{
                    background: colorInfo.border,
                    color: '#000',
                    fontSize: 9.5,
                    fontWeight: 900,
                    padding: '1px 5px',
                    borderRadius: 4
                  }}>
                    {colorInfo.badge}
                  </span>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: isSelected ? colorInfo.text : '#fff' }}>
                      Passenger {idx + 1}
                    </div>
                    <div style={{ fontSize: 10, color: seatCode !== 'Not Selected' ? '#00e676' : 'var(--text-muted, #94a3b8)', fontWeight: 700 }}>
                      Seat: {seatCode}
                    </div>
                  </div>
                  {isSelected && <CheckCircle2 size={12} color={colorInfo.border} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fleet Model Selector & Quick Pick Groups */}
        <div style={{
          padding: '8px clamp(12px, 3vw, 24px)',
          background: 'rgba(0, 0, 0, 0.2)',
          borderBottom: '1px solid var(--card-border, rgba(255, 255, 255, 0.06))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8
        }}>
          {/* Quick Preset Pairs */}
          <div className="scroll-touch-x" style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', flex: '1 1 auto', minWidth: 0, paddingBottom: 2 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted, #94a3b8)', fontWeight: 700, flexShrink: 0 }}>Quick Pick:</span>
            <button
              type="button"
              onClick={() => handleQuickPickGroup(quickPickPresets.preferredPair)}
              style={{
                background: quickPickPresets.preferredPair.length >= 2 && quickPickPresets.preferredPair.every(s => selectedSeats.includes(s)) ? 'rgba(245, 175, 25, 0.3)' : 'rgba(245, 175, 25, 0.1)',
                border: '1px solid #f5af19',
                color: '#f5af19',
                padding: '3px 8px',
                borderRadius: 6,
                fontSize: 10.5,
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              👑 2 Front ({quickPickPresets.preferredPair.join(', ') || '2'})
            </button>
            <button
              type="button"
              onClick={() => handleQuickPickGroup(quickPickPresets.legroomPair)}
              style={{
                background: quickPickPresets.legroomPair.length >= 2 && quickPickPresets.legroomPair.every(s => selectedSeats.includes(s)) ? 'rgba(0, 210, 255, 0.3)' : 'rgba(0, 210, 255, 0.1)',
                border: '1px solid var(--accent-cyan, #00d2ff)',
                color: 'var(--accent-cyan, #00d2ff)',
                padding: '3px 8px',
                borderRadius: 6,
                fontSize: 10.5,
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              🚀 2 Legroom ({quickPickPresets.legroomPair.join(', ') || '2'})
            </button>
            <button
              type="button"
              onClick={() => handleQuickPickGroup(quickPickPresets.familyTrio)}
              style={{
                background: quickPickPresets.familyTrio.length >= 3 && quickPickPresets.familyTrio.every(s => selectedSeats.includes(s)) ? 'rgba(0, 230, 118, 0.3)' : 'rgba(255, 255, 255, 0.06)',
                border: '1px solid #00e676',
                color: '#00e676',
                padding: '3px 8px',
                borderRadius: 6,
                fontSize: 10.5,
                fontWeight: 800,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              👨‍👩‍👦 3 Family ({quickPickPresets.familyTrio.join(', ') || '3'})
            </button>
          </div>

          {/* Aircraft Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <Plane size={13} color="var(--accent-cyan, #00d2ff)" />
            <select
              value={activeFlight?.aircraftModel || 'Airbus A320neo'}
              onChange={(e) => {
                setLiveSeatMap(null);
                setActiveFlight(prev => ({ ...prev, aircraftModel: e.target.value }));
              }}
              style={{
                background: 'var(--modal-bg, #111a33)',
                border: '1px solid var(--accent-cyan, rgba(0, 210, 255, 0.3))',
                color: 'var(--accent-cyan, #00d2ff)',
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: 6,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {AIRCRAFT_MODELS.map(m => (
                <option key={m.name} value={m.name} style={{ background: '#0d1527', color: '#fff' }}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Modal Body */}
        <div className="seat-modal-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          padding: 'clamp(12px, 2.5vw, 20px)'
        }}>
          {/* Left: Aircraft Visual Seat Grid */}
          <div>
            {liveSeatMapLoading && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(0, 210, 255, 0.1)',
                border: '1px solid rgba(0, 210, 255, 0.3)',
                borderRadius: 8,
                padding: '8px 12px',
                marginBottom: 12,
                fontSize: 12,
                color: '#00d2ff'
              }}>
                <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                <span>Checking real-time seat inventory with {activeFlight?.airlineName || 'airline'} GDS...</span>
              </div>
            )}
            {!liveSeatMapLoading && activeFlight?.isLiveDuffel && !liveCabinData && liveSeatMapReason && (
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                background: 'rgba(245, 175, 25, 0.1)',
                border: '1px solid rgba(245, 175, 25, 0.35)',
                borderRadius: 8,
                padding: '8px 12px',
                marginBottom: 12,
                fontSize: 11.5,
                color: '#fbbf24',
                lineHeight: 1.4
              }}>
                <span>ℹ️</span>
                <span>
                  <strong>{activeFlight?.airlineName || 'Carrier'} GDS notice:</strong> {liveSeatMapReason} Showing the <strong>{activeFlight?.aircraftModel || 'Aircraft'}</strong> ({activeCabin.configLabel}) layout below.
                </span>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span>Interactive Aircraft Cabin Map</span>
                  <span style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    color: liveCabinData ? '#00e676' : '#38bdf8',
                    background: liveCabinData ? 'rgba(0, 230, 118, 0.14)' : 'rgba(56, 189, 248, 0.12)',
                    border: liveCabinData ? '1px solid rgba(0, 230, 118, 0.35)' : '1px solid rgba(56, 189, 248, 0.35)',
                    padding: '2px 7px',
                    borderRadius: 10
                  }}>
                    {liveCabinData
                      ? `✓ ${activeCabin.availableSeats.length} Live Seats (${activeCabin.rows.length} Rows)`
                      : activeCabin.configLabel}
                  </span>
                </h4>
                <div style={{ fontSize: 11, color: 'var(--text-muted, #475569)', marginTop: 2 }}>
                  Assigning for: <strong style={{ color: PASSENGER_COLORS[activePassengerIndex % PASSENGER_COLORS.length].border }}>Passenger {activePassengerIndex + 1} ({PASSENGER_COLORS[activePassengerIndex % PASSENGER_COLORS.length].badge})</strong>
                </div>
              </div>
              <div style={{
                background: 'rgba(2, 132, 199, 0.12)',
                border: '1px solid rgba(2, 132, 199, 0.35)',
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: 12,
                color: 'var(--accent-cyan, #0284c7)',
                fontWeight: 700
              }}>
                Selected: <strong style={{ color: 'var(--accent-cyan, #0284c7)', fontSize: 13 }}>{selectedSeats.filter(Boolean).join(', ') || 'None'}</strong> ({selectedSeats.length}/{passengerCount} Seats)
              </div>
            </div>

            {/* Seat Class Legends */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 14, fontSize: 11, color: '#cbd5e1', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: '#f5af19', display: 'inline-block' }} />
                <span>{liveCabinData ? 'Preferred / Paid' : activeCabin.cabinClassName.toLowerCase().includes('business') ? 'Business Suite' : `Preferred Front (+${currencySymbol}${convertPrice(350)})`}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: '#00d2ff', display: 'inline-block' }} />
                <span>{liveCabinData ? 'Paid Seat' : `Exit / Legroom (+${currencySymbol}${convertPrice(600)})`}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: 'rgba(255,255,255,0.18)', display: 'inline-block' }} />
                <span>Standard</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: '#1e293b', border: '1px solid #334155', display: 'inline-block' }} />
                <span>Occupied</span>
              </div>
            </div>

            {/* Visual Aircraft Body Frame */}
            <div className="aircraft-fuselage-frame" style={{
              background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(13, 22, 43, 0.8) 100%)',
              border: '2px solid rgba(0, 210, 255, 0.25)',
              borderRadius: '50px 50px 20px 20px',
              padding: 'clamp(14px, 3vw, 20px) clamp(6px, 2vw, 14px)',
              position: 'relative',
              overflowX: 'auto',
              maxWidth: '100%',
              margin: '0 auto'
            }}>
              {/* Cockpit Nose Indicator */}
              <div style={{
                textAlign: 'center',
                fontSize: 10,
                color: 'var(--accent-cyan, #00d2ff)',
                fontWeight: 900,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                marginBottom: 14,
                padding: '4px 8px',
                background: 'rgba(0, 210, 255, 0.08)',
                borderRadius: 20
              }}>
                ▲ FRONT OF AIRCRAFT / COCKPIT ▲
              </div>

              {/* Rows Container */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: activeCabin.isWidebody ? 310 : 230, alignItems: 'center', maxHeight: 390, overflowY: 'auto', paddingRight: 4 }}>
                {activeCabin.rows.map((cabinRow) => (
                  <React.Fragment key={cabinRow.key}>
                    {cabinRow.isExitRow && (
                      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 9, fontWeight: 800, color: '#00d2ff', letterSpacing: 1, padding: '2px 8px', background: 'rgba(0, 210, 255, 0.08)', borderRadius: 4 }}>
                        <span>◀ EXIT</span>
                        <span>EXTRA LEGROOM ROW {cabinRow.rowLabel}</span>
                        <span>EXIT ▶</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: activeCabin.isWidebody ? 'clamp(3px, 1vw, 7px)' : 'clamp(6px, 1.5vw, 12px)', width: '100%' }}>
                      <div style={{ minWidth: 22, textAlign: 'right', fontSize: 10.5, color: 'var(--accent-cyan, #00d2ff)', fontWeight: 800 }}>
                        {cabinRow.rowLabel}
                      </div>
                      {cabinRow.sections.map((secSeats, sIdx) => (
                        <React.Fragment key={`${cabinRow.key}_sec_${sIdx}`}>
                          {sIdx > 0 && (
                            <div style={{ width: activeCabin.isWidebody ? 6 : 'clamp(8px, 2vw, 14px)', textAlign: 'center', fontSize: 9, color: '#64748b' }}>|</div>
                          )}
                          <div style={{ display: 'flex', gap: activeCabin.isWidebody ? 2 : 'clamp(3px, 1vw, 5px)' }}>
                            {secSeats.map((s, seatIdx) => {
                              if (s.isEmpty) {
                                return (
                                  <div
                                    key={`${cabinRow.key}_empty_${sIdx}_${seatIdx}`}
                                    style={{ width: activeCabin.isWidebody ? 'clamp(22px, 5vw, 28px)' : 'clamp(30px, 7.2vw, 36px)', height: 1 }}
                                  />
                                );
                              }
                              const seatPassengerIndex = selectedSeats.indexOf(s.code);
                              const isSelected = seatPassengerIndex !== -1;
                              const passengerColor = isSelected ? PASSENGER_COLORS[seatPassengerIndex % PASSENGER_COLORS.length] : null;
                              let bgColor = 'rgba(255, 255, 255, 0.1)';
                              let borderColor = 'rgba(255, 255, 255, 0.22)';
                              if (s.isBooked) {
                                bgColor = '#1e293b';
                                borderColor = '#334155';
                              } else if (isSelected) {
                                bgColor = passengerColor.border;
                                borderColor = '#ffffff';
                              } else if (s.tier === 'premium') {
                                bgColor = 'rgba(245, 175, 25, 0.22)';
                                borderColor = 'rgba(245, 175, 25, 0.6)';
                              } else if (s.tier === 'legroom') {
                                bgColor = 'rgba(0, 210, 255, 0.2)';
                                borderColor = 'rgba(0, 210, 255, 0.5)';
                              }

                              return (
                                <button
                                  key={s.code}
                                  type="button"
                                  disabled={s.isBooked}
                                  onClick={() => handleSeatClick(s.code)}
                                  title={s.isBooked ? `${s.code} (Occupied)` : isSelected ? `${s.code} (Passenger ${seatPassengerIndex + 1})` : `${s.code} - ${s.seatClass} (${s.priceInr > 0 ? `+${currencySymbol}${convertPrice(s.priceInr)}` : 'Included'})`}
                                  className="cabin-seat-btn"
                                  style={{
                                    width: activeCabin.isWidebody ? 'clamp(22px, 5vw, 28px)' : 'clamp(30px, 7.2vw, 36px)',
                                    height: activeCabin.isWidebody ? 'clamp(24px, 5.2vw, 30px)' : 'clamp(30px, 7.2vw, 36px)',
                                    borderRadius: 6,
                                    background: bgColor,
                                    border: isSelected ? `2px solid ${passengerColor.border}` : `1px solid ${borderColor}`,
                                    color: isSelected ? '#000' : s.isBooked ? '#475569' : '#fff',
                                    fontSize: activeCabin.isWidebody ? '8px' : 'clamp(8.5px, 2vw, 10px)',
                                    fontWeight: 900,
                                    cursor: s.isBooked ? 'not-allowed' : 'pointer',
                                    transition: 'all 0.15s ease',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: 0
                                  }}
                                >
                                  <span>{s.code}</span>
                                  {isSelected && (
                                    <span style={{ fontSize: 7.5, fontWeight: 900, background: '#000', color: passengerColor.border, padding: '0 2px', borderRadius: 2, marginTop: 1, lineHeight: 1 }}>
                                      {passengerColor.badge}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </React.Fragment>
                      ))}
                    </div>
                  </React.Fragment>
                ))}
              </div>

              <div style={{
                textAlign: 'center',
                fontSize: 11,
                color: 'var(--text-muted, #94a3b8)',
                marginTop: 12,
                fontWeight: 700
              }}>
                💡 Tap any seat above to assign for the selected passenger badge (P1, P2, etc.).
              </div>
            </div>
          </div>

          {/* Right: In-Flight Dining & Baggage Add-ons */}
          <div>
            {/* Gourmet Meal Selection */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Utensils size={18} color="var(--accent-cyan, #0284c7)" />
                  <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0 }}>
                    Gourmet In-Flight Dining
                  </h4>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted, #475569)' }}>For all {passengerCount} travelers</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ADDONS.map((addon) => {
                  const isMealSelected = selectedMeal === addon.name;
                  const itemTotal = addon.price * passengerCount;
                  return (
                    <div
                      key={addon.name}
                      onClick={() => setSelectedMeal(addon.name)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: isMealSelected ? 'rgba(2, 132, 199, 0.12)' : 'var(--card-subtle-bg, #f1f5f9)',
                        border: isMealSelected ? '1.5px solid var(--accent-cyan, #0284c7)' : '1px solid var(--card-border, #cbd5e1)',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 18,
                          height: 18,
                          borderRadius: '50%',
                          border: isMealSelected ? '5px solid var(--accent-cyan, #0284c7)' : '2px solid #64748b',
                          background: '#fff'
                        }} />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: isMealSelected ? 'var(--accent-cyan, #0284c7)' : 'var(--text-main, #0f172a)' }}>
                            {addon.name}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted, #475569)' }}>
                            {addon.description}
                          </div>
                        </div>
                      </div>

                      <div style={{ fontSize: 13, fontWeight: 800, color: addon.price === 0 ? 'var(--accent-green, #059669)' : 'var(--text-main, #0f172a)' }}>
                        {addon.price === 0 ? 'Included' : `+${currencySymbol}${convertPrice(itemTotal)} (${currencySymbol}${convertPrice(addon.price)}/pax)`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Extra Baggage Add-on */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Briefcase size={18} color="var(--accent-gold, #d97706)" />
                <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main, #0f172a)', margin: 0 }}>
                  Pre-Book Excess Baggage
                </h4>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {[
                  { kg: 0, price: 0, label: 'Standard (15kg)' },
                  { kg: 5, price: 1200, label: '+5kg Extra' },
                  { kg: 10, price: 2200, label: '+10kg Extra' }
                ].map((b) => (
                  <div
                    key={b.kg}
                    onClick={() => setSelectedBaggage(b.kg)}
                    style={{
                      padding: '10px 8px',
                      borderRadius: 8,
                      textAlign: 'center',
                      background: selectedBaggage === b.kg ? 'rgba(217, 119, 6, 0.15)' : 'var(--card-subtle-bg, #f1f5f9)',
                      border: selectedBaggage === b.kg ? '1.5px solid var(--accent-gold, #d97706)' : '1px solid var(--card-border, #cbd5e1)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{b.label}</div>
                    <div style={{ fontSize: 12, color: 'var(--accent-gold, #d97706)', marginTop: 2, fontWeight: 800 }}>
                      {b.price === 0 ? 'Free' : `+${currencySymbol}${convertPrice(b.price)}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Priority Boarding */}
            <div
              onClick={() => setPriorityBoarding(prev => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: 10,
                background: priorityBoarding ? 'rgba(5, 150, 105, 0.12)' : 'var(--card-subtle-bg, #f1f5f9)',
                border: priorityBoarding ? '1.5px solid var(--accent-green, #059669)' : '1px solid var(--card-border, #cbd5e1)',
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Zap size={18} color="var(--accent-green, #059669)" />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>Priority Check-in & Boarding</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted, #475569)' }}>Dedicated queue for {passengerCount} travelers</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--accent-green, #059669)' }}>
                  +{currencySymbol}{convertPrice(totalPriorityAmount)}
                </div>
                <div style={{ fontSize: 11, color: priorityBoarding ? 'var(--accent-green, #059669)' : 'var(--text-muted, #475569)', fontWeight: 600 }}>
                  {priorityBoarding ? '✓ Added' : 'Click to Add'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer with Price Summary and Continue Button */}
        <div className="seat-modal-footer" style={{
          padding: '14px 20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--modal-bg, rgba(9, 15, 29, 0.98))',
          position: 'sticky',
          bottom: 0,
          zIndex: 10,
          flexWrap: 'wrap',
          gap: 14
        }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted, #94a3b8)' }}>
              Base: {currencySymbol}{convertPrice(activeFlight?.basePrice || 4850)} × {passengerCount} {passengerCount === 1 ? 'passenger' : 'passengers'} ({currencySymbol}{convertPrice(baseAirfareTotal)}) + Add-ons: {currencySymbol}{convertPrice(totalAddonAmount)}
            </div>
            <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--accent-green, #00e676)' }}>
              Total: {currencySymbol}{convertPrice(grandTotal).toLocaleString()}
            </div>
          </div>

          <div className="seat-modal-footer-btns" style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
              style={{ padding: '10px 18px', fontSize: 13 }}
            >
              {onProceedToCheckout ? t('common.cancel', 'Cancel') : t('common.close', 'Close')}
            </button>
            <button
              type="button"
              onClick={handleContinue}
              className="btn-primary"
              style={{ padding: '11px 24px', fontSize: 14, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              {onProceedToCheckout ? `Proceed with ${passengerCount} ${passengerCount === 1 ? 'Seat' : 'Seats'} (${selectedSeats.join(', ')})` : 'Select Configuration'}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
