package com.selectmyflight.service;

import com.selectmyflight.model.Flight;
import com.selectmyflight.repository.FlightRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class AiChatbotService {

    @Autowired
    private FlightRepository flightRepository;

    public Map<String, Object> processQuery(String userQuery) {
        Map<String, Object> response = new HashMap<>();
        String queryLower = userQuery != null ? userQuery.toLowerCase().trim() : "";

        List<Flight> allFlights = flightRepository.findAll();
        List<Flight> recommendedFlights = new ArrayList<>();
        List<Map<String, Object>> recommendedPackages = new ArrayList<>();
        List<Map<String, Object>> recommendedHotels = new ArrayList<>();
        List<Map<String, String>> recommendedActions = new ArrayList<>();
        String replyText;

        // 1. All Website Features / Services Overview
        if (queryLower.contains("feature") || queryLower.contains("service") || queryLower.contains("what can you do")
                || queryLower.contains("all option") || queryLower.contains("menu") || queryLower.contains("website")) {
            replyText = """
                    ✨ **SelectMyFlight Complete Website Features:**
                    • ✈️ **Smart Flight Search & 3D Cabin Seat Map** — Compare 50+ airlines, flexible date fares & pick interactive seats
                    • 🌴 **Curated Holiday Packages** — All-inclusive Dubai, Bali, Kerala, Singapore & Rajasthan getaways
                    • 🏨 **Luxury & Boutique Hotels** — 5★/7★ suites like Burj Al Arab, Atlantis The Royal, Marina Bay Sands & The Savoy
                    • 🧠 **SkyGenie TripCraft** — AI day-by-day itinerary generator with 1-click bundle booking
                    • 🛂 **UAE & Global Visa Services** — 99.2% approval rate (30/60-day Dubai visas, A2A, Singapore eVisa)
                    • 📡 **Live Flight Status & Global Radar** — Real-time gate, terminal, baggage belt & airborne telemetry
                    • 🎫 **Manage Booking, Web Check-In & Refund Tracker** — QR boarding passes & direct PNR refund status
                    • 🏷️ **Deals & Price Drop Alerts** — Coupons (`FLYSMF10`, `STUDENT`, `FESTIVE`, `ICICISMF`) & automatic route alerts

                    Tap any feature or booking portal below to open it directly on SelectMyFlight!""";
            recommendedActions.add(buildAction("✈️ Search & Book Flights", "search", "plane", "CORE ENGINE"));
            recommendedActions.add(buildAction("🌴 Book Holiday Packages", "packages", "palmtree", "ALL-INCLUSIVE"));
            recommendedActions.add(buildAction("🏨 Book Luxury Hotels", "hotels", "hotel", "NEW PORTAL"));
            recommendedActions.add(buildAction("🛂 Apply Visa Online", "visa", "visa", "99.2% APPROVAL"));
            recommendedActions.add(buildAction("📡 Live Flight Radar", "status", "radar", "LIVE"));
            recommendedActions.add(buildAction("🎫 My Trips & E-Tickets", "trips", "ticket", "PNR"));
            recommendedActions.add(buildAction("🏷️ Offers & Promo Codes", "deals", "tag", "UP TO ₹2,000 OFF"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 2. Hotels & Resorts
        else if (queryLower.contains("hotel") || queryLower.contains("stay") || queryLower.contains("resort")
                || queryLower.contains("room") || queryLower.contains("burj") || queryLower.contains("atlantis")
                || queryLower.contains("marina bay") || queryLower.contains("savoy") || queryLower.contains("shard")
                || queryLower.contains("villa")) {
            recommendedHotels = getMatchingHotels(queryLower);
            replyText = """
                    🏨 **Luxury & Boutique Hotels on SelectMyFlight:**
                    Choose from verified 4★–7★ stays with free cancellation, breakfast options & instant e-vouchers:
                    • **Burj Al Arab Jumeirah (Dubai)** — From ₹58,000/night (7-Star Suite)
                    • **Atlantis The Royal Resort (Dubai)** — From ₹34,500/night (20% Deal)
                    • **Rove Downtown Dubai** — From ₹7,800/night (Best Value)
                    • **Marina Bay Sands (Singapore)** — From ₹38,000/night (SkyPark Infinity Pool)
                    • **The Savoy London** — From ₹48,900/night (Heritage Luxury)

                    Click **Book Hotel on Website** below to pick your room suite & confirm instant e-voucher!""";
            recommendedActions.add(buildAction("🏨 Open Hotel Booking Portal", "hotels", "hotel", "BOOK NOW"));
            recommendedActions.add(buildAction("✈️ Pair with Flights", "search", "plane", "SAVE MORE"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 3. Visas & Immigration Services
        else if (queryLower.contains("visa") || queryLower.contains("immigration") || queryLower.contains("a2a")
                || queryLower.contains("evisa") || queryLower.contains("passport")) {
            replyText = """
                    🛂 **SelectMyFlight Official Visa Services (99.2% Approval Rate):**
                    • **Dubai / UAE 30-Day Tourist Visa** — ₹6,850 (24–48 hours processing)
                    • **Dubai / UAE 60-Day Express Visa** — ₹13,500 (24-hour express)
                    • **UAE Airport-to-Airport (A2A) Visa Change** — ₹21,900 (Same-day exit & re-entry)
                    • **Singapore 30-Day Multiple Entry eVisa** — Fast digital eVisa processing

                    Click **Apply Visa Online** below to upload documents and submit directly on our Visa Portal!""";
            recommendedActions.add(buildAction("🛂 Apply Visa Online", "visa", "visa", "99.2% APPROVAL"));
            recommendedActions.add(buildAction("🌴 View Dubai Packages (Visa Incl.)", "packages", "palmtree", "ALL-INCLUSIVE"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 4. Offers, Deals & Promo Codes
        else if (queryLower.contains("offer") || queryLower.contains("deal") || queryLower.contains("promo")
                || queryLower.contains("coupon") || queryLower.contains("discount") || queryLower.contains("voucher")) {
            replyText = """
                    🏷️ **Active SelectMyFlight Promo Codes & Deals:**
                    • **FLYSMF10** — Flat **10% Instant Discount** on domestic & international flights
                    • **STUDENT** — **₹1,200 OFF + 10kg Extra Baggage** on student fares
                    • **FESTIVE** — **₹1,500 OFF** on Emirates, British Airways & Singapore Airlines
                    • **ICICISMF** — **₹2,000 Cashback/OFF** via ICICI, HDFC & Axis Bank cards

                    Tap **View Deals & Coupons** to copy a code and apply it at checkout!""";
            recommendedActions.add(buildAction("🏷️ View Deals & Coupons", "deals", "tag", "UP TO ₹2,000 OFF"));
            recommendedActions.add(buildAction("✈️ Search & Book Flights", "search", "plane", "APPLY CODE"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 5. Live Flight Status, Radar, Manage Booking, Web Check-In, Price Alerts, TripCraft
        else if (queryLower.contains("status") || queryLower.contains("radar") || queryLower.contains("track")
                || queryLower.contains("check-in") || queryLower.contains("checkin") || queryLower.contains("web check")
                || queryLower.contains("alert") || queryLower.contains("itinerary") || queryLower.contains("tripcraft")
                || queryLower.contains("my trip") || queryLower.contains("boarding pass")) {
            replyText = """
                    📡 **Live Telemetry, TripCraft & Self-Service Tools:**
                    • **Live Flight Status & Radar** — Track airborne aircraft, terminal gates & baggage carousels in real time
                    • **Manage Booking & Web Check-In** — Retrieve PNR, download QR e-tickets or modify dates
                    • **SkyGenie TripCraft** — Generate day-by-day AI itineraries with bundled flights + hotels
                    • **Price Drop Alerts** — Get email/alert notifications when route fares drop

                    Launch any tool directly below!""";
            recommendedActions.add(buildAction("📡 Live Flight Radar", "status", "radar", "LIVE"));
            recommendedActions.add(buildAction("🎫 My Trips & Web Check-In", "trips", "ticket", "QR PASS"));
            recommendedActions.add(buildAction("🧠 TripCraft AI Planner", "itinerary", "sparkles", "AI PLANNER"));
            recommendedActions.add(buildAction("🔔 Set Price Alert", "alerts", "bell", "SAVE"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 6. Fastest / Shortest Duration Flights
        else if (queryLower.contains("shortest") || queryLower.contains("fastest") || queryLower.contains("quickest")) {
            String dest = extractDestination(queryLower);
            List<Flight> candidateFlights = (dest != null)
                    ? flightRepository.findByDestinationCode(dest)
                    : allFlights;

            Flight fastest = candidateFlights.stream()
                    .min(Comparator.comparing(Flight::getDurationMinutes))
                    .orElse(null);

            if (fastest != null) {
                recommendedFlights.add(fastest);
                int hours = fastest.getDurationMinutes() / 60;
                int mins = fastest.getDurationMinutes() % 60;
                replyText = String.format("✈️ The fastest flight is **%s** (%s) from %s to %s with a duration of only **%dh %02dm** at ₹%,.2f!\nClick **Book Ticket** on the flight card below to choose your 3D cabin seat and checkout.",
                        fastest.getAirlineName(), fastest.getFlightNumber(), fastest.getOriginCode(), fastest.getDestinationCode(), hours, mins, fastest.getBasePrice());
            } else {
                replyText = "I found our direct express routes. Here are the top fastest options available right now:";
                recommendedFlights = allFlights.stream()
                        .sorted(Comparator.comparing(Flight::getDurationMinutes))
                        .limit(3)
                        .collect(Collectors.toList());
            }
            recommendedActions.add(buildAction("✈️ Open Flight Search", "search", "plane", "BOOK TICKET"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 7. Budget Flights
        else if (queryLower.contains("under") || queryLower.contains("budget") || queryLower.contains("cheap") || queryLower.contains("cheapest")) {
            BigDecimal budget = extractBudget(queryLower);
            if (budget == null) {
                budget = new BigDecimal("15000.00");
            }

            final BigDecimal finalBudget = budget;
            String dest = extractDestination(queryLower);

            List<Flight> filtered = allFlights.stream()
                    .filter(f -> f.getBasePrice().compareTo(finalBudget) <= 0)
                    .filter(f -> dest == null || f.getDestinationCode().equalsIgnoreCase(dest))
                    .sorted(Comparator.comparing(Flight::getBasePrice))
                    .limit(4)
                    .collect(Collectors.toList());

            if (!filtered.isEmpty()) {
                recommendedFlights = filtered;
                replyText = String.format("🎉 Great news! I found %d great flight options under ₹%,.0f. Select any flight below to pick your seat and complete booking on SelectMyFlight:",
                        filtered.size(), finalBudget);
            } else {
                replyText = String.format("No direct flights found strictly below ₹%,.0f for that route, but here are the lowest priced flights starting shortly above your budget:", finalBudget);
                recommendedFlights = allFlights.stream()
                        .sorted(Comparator.comparing(Flight::getBasePrice))
                        .limit(3)
                        .collect(Collectors.toList());
            }
            recommendedActions.add(buildAction("✈️ View All Flights on Website", "search", "plane", "BOOK NOW"));
            recommendedActions.add(buildAction("🏷️ Apply Promo Code (FLYSMF10)", "deals", "tag", "10% OFF"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 8. Holiday Planner & Vacation Package Inquiries
        else if (queryLower.contains("holiday") || queryLower.contains("package") || queryLower.contains("vacation")
                || queryLower.contains("tour") || queryLower.contains("honeymoon") || queryLower.contains("bali")
                || queryLower.contains("kerala") || queryLower.contains("maldives") || queryLower.contains("rajasthan")
                || queryLower.contains("jaipur") || queryLower.contains("beach") || queryLower.contains("getaway")) {

            recommendedPackages = getMatchingHolidayPackages(queryLower);

            if (queryLower.contains("bali")) {
                replyText = "🌴 **Tropical Bali Escape (6 Days / 5 Nights)**\n• Includes: Roundtrip flights + Private Pool Villa in Ubud + 5★ Seminyak beachfront stay\n• Highlights: Nusa Penida speedboat tour, Rice Terrace swing, Tanah Lot sunset\n• Fares from **₹49,800/person** (Save 18% bundled).";
            } else if (queryLower.contains("dubai")) {
                replyText = "✨ **Dubai Extravaganza & Desert Wonder (5 Days / 4 Nights)**\n• Includes: Return flights + 4★ Downtown Hotel + UAE Visa included\n• Highlights: Burj Khalifa 124th floor, Red Dune 4x4 Desert Safari & BBQ, Marina Dhow Dinner Cruise\n• Fares from **₹42,500/person**.";
            } else if (queryLower.contains("kerala")) {
                replyText = "🌿 **Magical Kerala — Backwaters & Tea Hills (6 Days / 5 Nights)**\n• Includes: Return flights to Cochin + Private Houseboat in Alleppey + Munnar tea hills resort\n• Highlights: Periyar spice plantation, private chauffeur sedan, all houseboat meals\n• Fares from **₹28,900/person**.";
            } else if (queryLower.contains("singapore")) {
                replyText = "🏙️ **Futuristic Singapore & Sentosa (5 Days / 4 Nights)**\n• Includes: Roundtrip flights + 4★ City Hotel + Universal Studios & Gardens by the Bay passes\n• Fares from **₹54,000/person**.";
            } else if (queryLower.contains("rajasthan") || queryLower.contains("jaipur")) {
                replyText = "🏰 **Royal Rajasthan & Heritage Palaces (5 Days / 4 Nights)**\n• Includes: Flights to Jaipur + Heritage Haveli stays + Amber Fort & Lake Pichola Udaipur\n• Fares from **₹24,500/person**.";
            } else if (queryLower.contains("beach") || queryLower.contains("honeymoon")) {
                replyText = "🏖️ **Top Recommended Beach & Honeymoon Holidays:**\n1. **Bali Private Pool Villa Escape** (6D/5N) – ₹49,800\n2. **Magical Kerala Houseboat & Hills** (6D/5N) – ₹28,900\n3. **Dubai Extravaganza & Marina Cruise** (5D/4N) – ₹42,500\n\nClick **Book Holiday** below to customize and confirm directly on our Holiday Packages Portal!";
            } else {
                replyText = "🌴 **AI-Curated Holiday Packages Available:**\nAll packages include return flights, 4★/5★ hotels, breakfast & private airport transfers. Click **Book Holiday** below to open the Holiday Packages Portal:";
            }

            String dest = extractDestination(queryLower);
            if (dest != null) {
                recommendedFlights = flightRepository.findByDestinationCode(dest).stream().limit(2).collect(Collectors.toList());
            }
            recommendedActions.add(buildAction("🌴 Open Holiday Packages Portal", "packages", "palmtree", "BOOK PACKAGE"));
            recommendedActions.add(buildAction("🏨 Browse Hotels", "hotels", "hotel", "STAYS"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 9. Destination queries like "flight to Dubai", "trip to London", "Singapore", "Goa"
        else if (containsDestination(queryLower)) {
            String dest = extractDestination(queryLower);
            List<Flight> destFlights = flightRepository.findByDestinationCode(dest);
            if (!destFlights.isEmpty()) {
                recommendedFlights = destFlights.stream()
                        .sorted(Comparator.comparing(Flight::getBasePrice))
                        .limit(3)
                        .collect(Collectors.toList());
                Flight lowest = recommendedFlights.get(0);
                replyText = String.format("🌟 Here are the best available flights to **%s**! Fares start from just **₹%,.2f** on %s.\nTap **Book** on a flight to go straight to 3D Seat Selection & Checkout, or browse stays & packages below:",
                        getCityName(dest), lowest.getBasePrice(), lowest.getAirlineName());
            } else {
                replyText = "Here are our most popular flight routes:";
                recommendedFlights = allFlights.stream().limit(3).collect(Collectors.toList());
            }
            recommendedHotels = getMatchingHotels(queryLower);
            recommendedActions.add(buildAction("✈️ Search All Flights", "search", "plane", "FLIGHTS"));
            recommendedActions.add(buildAction("🌴 Holiday Packages", "packages", "palmtree", "PACKAGES"));
            recommendedActions.add(buildAction("🏨 Hotels in " + getCityName(dest), "hotels", "hotel", "HOTELS"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 10. Personalized Trip Recommendations
        else if (queryLower.contains("personal") || queryLower.contains("recommend") || queryLower.contains("for me")
                || queryLower.contains("suggest") || queryLower.contains("idea") || queryLower.contains("where to go")) {

            replyText = """
                    🎯 **Personalized Trip Recommendations for You:**
                    • **Weekend Beach Escape:** Goa (GOI) — 2h 35m non-stop, starting ₹5,800
                    • **International Luxury:** Dubai (DXB) — 4h 05m Emirates + Burj Al Arab / Atlantis stays
                    • **All-Inclusive Holiday:** 6-Day Bali Ubud Villa & Beach Package — ₹49,800

                    Click any Flight, Holiday Package, or Hotel card below to go directly to booking on SelectMyFlight!""";

            recommendedPackages = getAllHolidayPackages().stream().limit(2).collect(Collectors.toList());
            recommendedHotels = getAllHotels().stream().limit(2).collect(Collectors.toList());
            recommendedFlights = allFlights.stream()
                    .sorted(Comparator.comparing(Flight::getBasePrice))
                    .limit(3)
                    .collect(Collectors.toList());
            recommendedActions.add(buildAction("✈️ Book Flights", "search", "plane", "FLIGHTS"));
            recommendedActions.add(buildAction("🌴 Book Holidays", "packages", "palmtree", "PACKAGES"));
            recommendedActions.add(buildAction("🏨 Book Hotels", "hotels", "hotel", "HOTELS"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 11. Baggage or Refund inquiries
        else if (queryLower.contains("baggage") || queryLower.contains("luggage") || queryLower.contains("weight")) {
            replyText = "🧳 **SelectMyFlight Baggage Policy:**\n• Cabin Baggage: 1 bag up to 7 kg is free across all flights.\n• Checked Baggage: 15 kg – 30 kg depending on airline & cabin class.\n• Pre-booking extra baggage during seat/add-on selection saves up to 45%!";
            recommendedActions.add(buildAction("💺 Open 3D Seat & Add-on Map", "cabin", "armchair", "ADD-ONS"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        } else if (queryLower.contains("cancel") || queryLower.contains("refund") || queryLower.contains("change")) {
            replyText = "🛡️ **Fare & Refund Terms:**\n• Most flights on SelectMyFlight are refundable up to 24 hours prior to departure.\n• Standard cancellation fee is ₹1,500 and date change fee is ₹1,000.\n• Track instant step-by-step bank/card refunds directly using our Refund Tracker or My Trips dashboard!";
            recommendedActions.add(buildAction("🔄 Track Instant Refund", "refund", "refresh", "TRACKER"));
            recommendedActions.add(buildAction("🎫 Open My Trips", "trips", "ticket", "PNR"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }
        // 12. General greeting & Full Concierge Overview
        else {
            replyText = """
                    Hello! I am **SkyGenie AI**, your 24/7 SelectMyFlight concierge. Everything on SelectMyFlight is right here:
                    • ✈️ **Book Flight Tickets** — Compare fares & choose 3D cabin seats
                    • 🌴 **Holiday Packages** — Dubai, Bali, Kerala, Singapore & Rajasthan
                    • 🏨 **Luxury & Boutique Hotels** — Instant room vouchers & free cancellation
                    • 🛂 **Visas, Live Flight Radar, PNR Check-In & Promo Codes (`FLYSMF10`)**

                    Pick a trending deal below or tap any portal button to book directly on the website!""";

            recommendedPackages = getAllHolidayPackages().stream().limit(2).collect(Collectors.toList());
            recommendedHotels = getAllHotels().stream().limit(2).collect(Collectors.toList());
            recommendedFlights = allFlights.stream()
                    .sorted(Comparator.comparing(Flight::getBasePrice))
                    .limit(2)
                    .collect(Collectors.toList());
            recommendedActions.add(buildAction("✈️ Book Flight Tickets", "search", "plane", "FLIGHTS"));
            recommendedActions.add(buildAction("🌴 Holiday Packages", "packages", "palmtree", "HOLIDAYS"));
            recommendedActions.add(buildAction("🏨 Book Hotels", "hotels", "hotel", "HOTELS"));
            recommendedActions.add(buildAction("🛂 Visas & Live Radar", "visa", "visa", "SERVICES"));
            recommendedActions.add(buildAction("🏠 Return Home", "search", "home", "HOME"));
        }

        response.put("reply", replyText);
        response.put("recommendedFlights", recommendedFlights);
        response.put("recommendedPackages", recommendedPackages);
        response.put("recommendedHotels", recommendedHotels);
        response.put("recommendedActions", recommendedActions);
        response.put("timestamp", new Date());

        return response;
    }

    private Map<String, String> buildAction(String label, String tab, String icon, String badge) {
        Map<String, String> action = new LinkedHashMap<>();
        action.put("label", label);
        action.put("tab", tab);
        action.put("icon", icon);
        action.put("badge", badge);
        return action;
    }

    private List<Map<String, Object>> getMatchingHolidayPackages(String query) {
        List<Map<String, Object>> all = getAllHolidayPackages();
        if (query.contains("bali")) {
            return all.stream().filter(p -> "DPS".equals(p.get("destinationCode"))).collect(Collectors.toList());
        } else if (query.contains("dubai")) {
            return all.stream().filter(p -> "DXB".equals(p.get("destinationCode"))).collect(Collectors.toList());
        } else if (query.contains("kerala")) {
            return all.stream().filter(p -> "COK".equals(p.get("destinationCode"))).collect(Collectors.toList());
        } else if (query.contains("singapore")) {
            return all.stream().filter(p -> "SIN".equals(p.get("destinationCode"))).collect(Collectors.toList());
        } else if (query.contains("rajasthan") || query.contains("jaipur")) {
            return all.stream().filter(p -> "JAI".equals(p.get("destinationCode"))).collect(Collectors.toList());
        }
        return all.stream().limit(3).collect(Collectors.toList());
    }

    private List<Map<String, Object>> getMatchingHotels(String query) {
        List<Map<String, Object>> all = getAllHotels();
        String dest = extractDestination(query);
        if (dest != null) {
            List<Map<String, Object>> byCity = all.stream()
                    .filter(h -> dest.equalsIgnoreCase(String.valueOf(h.get("cityCode"))))
                    .collect(Collectors.toList());
            if (!byCity.isEmpty()) {
                return byCity;
            }
        }
        if (query.contains("cheap") || query.contains("budget") || query.contains("value")) {
            return all.stream()
                    .sorted(Comparator.comparingInt(h -> ((Number) h.get("pricePerNight")).intValue()))
                    .limit(3)
                    .collect(Collectors.toList());
        }
        return all.stream().limit(3).collect(Collectors.toList());
    }

    private List<Map<String, Object>> getAllHolidayPackages() {
        List<Map<String, Object>> list = new ArrayList<>();

        list.add(buildPackage("pkg-dubai-5d", "Dubai Extravaganza & Desert Wonder", "Dubai, UAE", "DXB",
                "5 Days / 4 Nights", 42500, 49900, 4.9, "BESTSELLER", "#00d2ff",
                "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&q=80",
                "Return Flights + 4★ Downtown Hotel + Burj Khalifa + 4x4 Desert Safari BBQ"));

        list.add(buildPackage("pkg-bali-6d", "Tropical Bali — Ubud Jungle & Beach Luxury", "Bali, Indonesia", "DPS",
                "6 Days / 5 Nights", 49800, 58000, 4.9, "HONEYMOON SPECIAL", "#f5af19",
                "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=900&q=80",
                "Return Flights + Private Pool Villa + Beach Resort + Nusa Penida Speedboat"));

        list.add(buildPackage("pkg-kerala-6d", "Magical Kerala — Backwaters & Tea Hills", "Kerala, India", "COK",
                "6 Days / 5 Nights", 28900, 34500, 4.8, "NATURE RETREAT", "#00e676",
                "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=900&q=80",
                "Return Flights + Alleppey Private Houseboat + Munnar Tea Hills + Chauffeur AC Car"));

        list.add(buildPackage("pkg-singapore-5d", "Futuristic Singapore & Sentosa Wonderland", "Singapore", "SIN",
                "5 Days / 4 Nights", 54000, 62000, 4.9, "FAMILY FAVORITE", "#c084fc",
                "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=900&q=80",
                "Return Flights + 4★ City Hotel + Universal Studios Pass + Gardens by the Bay"));

        list.add(buildPackage("pkg-rajasthan-5d", "Royal Rajasthan — Jaipur & Udaipur Heritage", "Rajasthan, India", "JAI",
                "5 Days / 4 Nights", 24500, 29500, 4.8, "ROYAL HERITAGE", "#fb923c",
                "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=900&q=80",
                "Flights + Heritage Haveli Stays + Amber Fort + Udaipur Lake Pichola Cruise"));

        return list;
    }

    private Map<String, Object> buildPackage(String id, String title, String dest, String code, String duration,
                                             int price, int origPrice, double rating, String badge, String badgeColor,
                                             String heroImage, String highlights) {
        Map<String, Object> pkg = new LinkedHashMap<>();
        pkg.put("id", id);
        pkg.put("title", title);
        pkg.put("destination", dest);
        pkg.put("destinationCode", code);
        pkg.put("duration", duration);
        pkg.put("pricePerPerson", price);
        pkg.put("originalPrice", origPrice);
        pkg.put("rating", rating);
        pkg.put("badge", badge);
        pkg.put("badgeColor", badgeColor);
        pkg.put("heroImage", heroImage);
        pkg.put("highlights", highlights);
        return pkg;
    }

    private List<Map<String, Object>> getAllHotels() {
        List<Map<String, Object>> hotels = new ArrayList<>();

        hotels.add(buildHotel("htl-dxb-1", "Burj Al Arab Jumeirah — 7-Star Suite", "DXB", "Dubai",
                "Jumeirah Beach, Dubai", 5, 9.8, 58000, "ULTRA 7-STAR SUITE",
                "/assets/images/hotel_burj_al_arab.jpg",
                "Private Infinity Pool • 24h Butler • Private Beach • Breakfast Included"));

        hotels.add(buildHotel("htl-dxb-2", "Atlantis The Royal Resort & Residences", "DXB", "Dubai",
                "Palm Jumeirah, Dubai", 5, 9.6, 34500, "20% LUXURY DEAL",
                "/assets/images/destination_dubai.jpg",
                "Infinity Sky Pool • Michelin Dining • Private Beach • Free Cancellation"));

        hotels.add(buildHotel("htl-dxb-3", "Rove Downtown Dubai", "DXB", "Dubai",
                "Zabeel 2, Downtown Dubai", 4, 8.9, 7800, "BEST VALUE",
                "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=900&q=80",
                "Outdoor Pool • 24/7 Gym • Free Beach Shuttle • Free WiFi"));

        hotels.add(buildHotel("htl-sin-1", "Marina Bay Sands Singapore", "SIN", "Singapore",
                "10 Bayfront Ave, Marina Bay", 5, 9.7, 38000, "ICONIC SKYPARK",
                "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=900&q=80",
                "SkyPark Infinity Pool • Bay View • Free Cancellation • Luxury Spa"));

        hotels.add(buildHotel("htl-lhr-1", "The Savoy London — Fairmont Heritage", "LHR", "London",
                "Strand, Covent Garden, London", 5, 9.5, 48900, "HERITAGE LUXURY",
                "/assets/images/hotel_savoy_london.jpg",
                "River Thames Views • Butler Service • Indoor Pool • Afternoon Tea"));

        hotels.add(buildHotel("htl-goi-1", "Taj Exotica Beach Resort & Spa", "GOI", "Goa",
                "Benaulim Beach, South Goa", 5, 9.4, 16500, "BEACHFRONT",
                "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900&q=80",
                "Private Beachfront Villas • Pool • Jiva Spa • Breakfast Included"));

        return hotels;
    }

    private Map<String, Object> buildHotel(String id, String name, String cityCode, String cityName, String location,
                                           int stars, double score, int pricePerNight, String badge,
                                           String image, String highlights) {
        Map<String, Object> h = new LinkedHashMap<>();
        h.put("id", id);
        h.put("name", name);
        h.put("cityCode", cityCode);
        h.put("cityName", cityName);
        h.put("location", location);
        h.put("starRating", stars);
        h.put("reviewScore", score);
        h.put("pricePerNight", pricePerNight);
        h.put("discountBadge", badge);
        h.put("image", image);
        h.put("highlights", highlights);
        h.put("freeCancellation", true);
        return h;
    }

    private boolean containsDestination(String query) {
        return extractDestination(query) != null;
    }

    private String extractDestination(String query) {
        if (query.contains("dubai") || query.contains("dxb")) return "DXB";
        if (query.contains("london") || query.contains("lhr")) return "LHR";
        if (query.contains("singapore") || query.contains("sin")) return "SIN";
        if (query.contains("mumbai") || query.contains("bom")) return "BOM";
        if (query.contains("delhi") || query.contains("del")) return "DEL";
        if (query.contains("goa") || query.contains("goi")) return "GOI";
        if (query.contains("bali") || query.contains("dps")) return "DPS";
        if (query.contains("kerala") || query.contains("cok")) return "COK";
        return null;
    }

    private String getCityName(String code) {
        return switch (code) {
            case "DXB" -> "Dubai";
            case "LHR" -> "London";
            case "SIN" -> "Singapore";
            case "BOM" -> "Mumbai";
            case "DEL" -> "New Delhi";
            case "GOI" -> "Goa";
            case "DPS" -> "Bali";
            case "COK" -> "Kerala";
            default -> code;
        };
    }

    private BigDecimal extractBudget(String query) {
        Pattern pattern = Pattern.compile("(?:under|below|less than|budget of)?\\s*(?:rs\\.?|inr|₹)?\\s*(\\d+[,\\d]*)");
        Matcher matcher = pattern.matcher(query);
        if (matcher.find()) {
            String numStr = matcher.group(1).replace(",", "");
            try {
                return new BigDecimal(numStr);
            } catch (Exception ignored) {}
        }
        return null;
    }
}
