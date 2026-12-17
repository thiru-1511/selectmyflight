package com.selectmyflight.service;

import com.selectmyflight.model.Booking;
import com.selectmyflight.model.Flight;
import com.selectmyflight.model.Passenger;
import com.selectmyflight.model.WhatsAppChatLog;
import com.selectmyflight.repository.WhatsAppChatLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class WhatsAppBotService {

    private static final Pattern PNR_PATTERN = Pattern.compile("\\b((?:SMF|PNR[- ]?)(?=[A-Z0-9]*\\d)[A-Z0-9]{2,8})\\b", Pattern.CASE_INSENSITIVE);
    private final Map<String, String> userLanguages = new ConcurrentHashMap<>();

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Autowired
    private AiChatbotService aiChatbotService;

    @Autowired
    private BookingService bookingService;

    @Autowired
    private MetaWhatsAppService metaWhatsAppService;

    @Autowired
    private WhatsAppChatLogRepository chatLogRepository;

    /**
     * Handles an incoming WhatsApp message from Meta webhook, sends a modern interactive reply,
     * and logs the customer exchange to MySQL.
     */
    public void handleIncomingMessage(String fromPhone, String senderName, String messageText, String messageId) {
        metaWhatsAppService.markMessageAsRead(messageId);

        BotReply reply = generateBotReply(fromPhone, senderName, messageText);
        Map<String, Object> deliveryResult = dispatchBotReply(fromPhone, reply);
        saveChatLog(fromPhone, senderName, messageText, reply.text(), deliveryResult);
    }

    public Map<String, Object> dispatchBotReply(String toPhone, BotReply reply) {
        if (reply.ctaUrl() != null && !reply.ctaUrl().isBlank()
                && reply.listSections() != null && !reply.listSections().isEmpty()) {
            Map<String, Object> ctaRes = metaWhatsAppService.sendInteractiveCtaUrl(
                    toPhone,
                    reply.header(),
                    reply.text(),
                    reply.footer(),
                    reply.ctaText(),
                    reply.ctaUrl()
            );
            if (Boolean.TRUE.equals(ctaRes.get("sent"))) {
                String menuPrompt = (reply.listPrompt() != null && !reply.listPrompt().isBlank())
                        ? reply.listPrompt()
                        : "👇 *Tap Explore Menu below to browse flights, holidays, hotels & PNR:*";
                metaWhatsAppService.sendInteractiveList(
                        toPhone,
                        null,
                        menuPrompt,
                        null,
                        reply.listButtonLabel(),
                        reply.listSections()
                );
            }
            return ctaRes;
        }
        if (reply.listSections() != null && !reply.listSections().isEmpty()) {
            return metaWhatsAppService.sendInteractiveList(
                    toPhone,
                    reply.header(),
                    reply.text(),
                    reply.footer(),
                    reply.listButtonLabel(),
                    reply.listSections()
            );
        }
        if (reply.ctaUrl() != null && !reply.ctaUrl().isBlank()) {
            Map<String, Object> ctaRes = metaWhatsAppService.sendInteractiveCtaUrl(
                    toPhone,
                    reply.header(),
                    reply.text(),
                    reply.footer(),
                    reply.ctaText(),
                    reply.ctaUrl()
            );
            if (Boolean.TRUE.equals(ctaRes.get("sent"))
                    && reply.followUpButtons() != null
                    && !reply.followUpButtons().isEmpty()) {
                metaWhatsAppService.sendInteractiveButtons(
                        toPhone,
                        null,
                        "👇 Quick Navigation:",
                        null,
                        reply.followUpButtons()
                );
            }
            return ctaRes;
        }
        if (reply.buttons() != null && !reply.buttons().isEmpty()) {
            return metaWhatsAppService.sendInteractiveButtons(
                    toPhone,
                    reply.header(),
                    reply.text(),
                    reply.footer(),
                    reply.buttons()
            );
        }
        return metaWhatsAppService.sendTextMessage(toPhone, reply.text());
    }

    public void saveChatLog(String fromPhone, String senderName, String customerMessage,
                            String botReply, Map<String, Object> deliveryResult) {
        try {
            WhatsAppChatLog log = new WhatsAppChatLog();
            log.setPhoneNumber(fromPhone != null ? fromPhone.replaceAll("\\D", "") : "unknown");
            log.setCustomerName(senderName != null && !senderName.isBlank() ? senderName.trim() : "WhatsApp User");
            log.setCustomerMessage(customerMessage != null ? customerMessage : "");
            log.setBotReply(botReply != null ? botReply : "");
            boolean sent = deliveryResult != null && Boolean.TRUE.equals(deliveryResult.get("sent"));
            boolean simulated = deliveryResult != null && Boolean.TRUE.equals(deliveryResult.get("simulated"));
            Object statusObj = deliveryResult != null ? deliveryResult.get("statusCode") : null;
            int httpCode = statusObj instanceof Number n ? n.intValue() : (sent ? 200 : 0);
            log.setHttpStatus(httpCode);
            log.setDeliveryStatus(simulated ? "SIMULATED" : (sent ? "SENT" : "FAILED"));
            log.setCreatedAt(LocalDateTime.now());
            chatLogRepository.save(log);
        } catch (Exception e) {
            System.err.println("⚠️ Failed to persist WhatsApp chat log: " + e.getMessage());
        }
    }

    public BotReply generateBotReply(String senderName, String rawMessage) {
        return generateBotReply("default", senderName, rawMessage);
    }

    /**
     * Generates clean, modern, step-by-step WhatsApp replies using Interactive List Menus,
     * Quick Reply Buttons, and one-tap CTA Website Buttons.
     */
    public BotReply generateBotReply(String fromPhone, String senderName, String rawMessage) {
        String text = rawMessage != null ? rawMessage.trim() : "";
        String lower = text.toLowerCase(Locale.ROOT);
        String greetingName = (senderName != null && !senderName.isBlank()) ? senderName : "Traveler";
        String baseUrl = getCleanBaseUrl();
        String phoneKey = (fromPhone != null && !fromPhone.isBlank()) ? fromPhone.replaceAll("\\D", "") : "default";

        // 0. Language Menu Picker
        if (lower.contains("switch language") || lower.equals("language") || lower.equals("lang")) {
            return BotReply.buttons(
                    "🌐 Choose Your Language",
                    "Select your preferred language below.\nYou can switch anytime while chatting!",
                    "SelectMyFlight SkyGenie AI",
                    List.of(
                            Map.of("id", "lang_en", "title", "English"),
                            Map.of("id", "lang_hi", "title", "हिंदी Hindi"),
                            Map.of("id", "lang_ta", "title", "தமிழ் Tamil")
                    )
            );
        }

        // 0a. Multi-Language Switching (English / Hindi / Tamil)
        if (lower.contains("hindi") || lower.equals("lang hi") || lower.contains("हिंदी")) {
            userLanguages.put(phoneKey, "HI");
            return buildLocalizedMenuReply("HI", greetingName);
        }
        if (lower.contains("tamil") || lower.equals("lang ta") || lower.contains("தமிழ்") || lower.equals("vanakkam")) {
            userLanguages.put(phoneKey, "TA");
            return buildLocalizedMenuReply("TA", greetingName);
        }
        if (lower.equals("english") || lower.equals("lang en")) {
            userLanguages.put(phoneKey, "EN");
            return buildLocalizedMenuReply("EN", greetingName);
        }
        String activeLang = userLanguages.getOrDefault(phoneKey, "EN");

        // 1. Welcome / Main Menu / All Features / Pre-filled Info Inquiries / Return to Main Page
        if (lower.isBlank()
                || lower.matches("^(h+i+|h+e+l+o+|hey+|hola|namaste)$")
                || lower.equals("start") || lower.equals("menu") || lower.equals("main menu")
                || lower.equals("help") || lower.equals("home")
                || lower.contains("more information") || lower.contains("more info")
                || lower.contains("get started")
                || lower.matches("^(hi|hello|hey)[,!.\\s]+(can i|i need|i want|please|tell me|selectmyflight).*")
                || lower.contains("return main") || lower.contains("main page")
                || lower.contains("return home") || lower.contains("all features")) {
            if (lower.equals("namaste")) {
                activeLang = "HI";
                userLanguages.put(phoneKey, "HI");
            }
            return buildLocalizedMenuReply(activeLang, greetingName);
        }

        // 2. Check PNR Status prompt (before PNR lookup so "Check PNR Status" shows guidance)
        if (lower.contains("check pnr") || lower.equals("pnr") || lower.equals("my booking") || lower.equals("booking status")) {
            return BotReply.buttons(
                    "🎫 Check PNR & Boarding Pass",
                    "To view your live gate, terminal, seat & e-ticket:\n\n1️⃣ Simply reply with your PNR code (example: *SMF901*)\n2️⃣ Or tap *Track Demo SMF901* below to try it now.",
                    "Reply \"Menu\" anytime for Home",
                    List.of(
                            Map.of("id", "btn_demo_pnr", "title", "Track Demo SMF901"),
                            Map.of("id", "btn_flights", "title", "Search Flights"),
                            Map.of("id", "btn_home", "title", "🏠 Return Main Page")
                    )
            );
        }

        // 3. Direct PNR Lookup in MySQL bookings table (e.g., "SMF901", "Track Demo SMF901")
        Matcher pnrMatcher = PNR_PATTERN.matcher(text.toUpperCase(Locale.ROOT));
        if (pnrMatcher.find()) {
            String pnrCode = pnrMatcher.group(1).replace("PNR", "").replace("-", "").trim();
            Optional<Booking> bookingOpt = bookingService.getBookingByPnr(pnrCode);
            if (bookingOpt.isPresent()) {
                return BotReply.cta(
                        "🎫 Live E-Ticket & Gate Pass",
                        formatBookingStatus(bookingOpt.get()),
                        "Reply \"Menu\" anytime • Tap below for PDF E-Ticket",
                        "🎫 View E-Ticket",
                        baseUrl + "/#trips"
                );
            }
            return BotReply.buttons(
                    "🔎 PNR Not Found",
                    String.format("We couldn't find booking *%s*.\n\n• Double-check your PNR (example: *SMF901*)\n• Or tap *Track Demo SMF901* to see a live pass.", pnrCode),
                    "Reply \"Menu\" for Main Menu",
                    List.of(
                            Map.of("id", "btn_demo_pnr", "title", "Track Demo SMF901"),
                            Map.of("id", "btn_flights", "title", "Search Flights"),
                            Map.of("id", "btn_home", "title", "🏠 Return Main Page")
                    )
            );
        }

        // 4. 24h Flight Reminder & Gate Alert Request
        if (lower.contains("reminder") || lower.contains("gate alert") || lower.contains("delay alert")) {
            String body = """
                    SelectMyFlight sends real-time WhatsApp alerts for:
                    • 24h Web Check-In reminder & seat pass
                    • Live Departure Gate & Terminal updates
                    • Instant Delay or Boarding notifications
                    
                    *How to activate:*
                    1️⃣ Tap *Open My Trips* below
                    2️⃣ Select your trip & click *WhatsApp Reminder*""";
            return BotReply.cta(
                    "⏰ 24h Flight & Gate Alerts",
                    body,
                    "Reply \"Menu\" anytime for Main Menu",
                    "⏰ Open My Trips",
                    baseUrl + "/#trips"
            );
        }

        // 5. Holidays & Hotels combo prompt
        if (lower.contains("holidays & hotels")) {
            return BotReply.buttons(
                    "🌴🏨 Holidays & Luxury Stays",
                    """
                    Choose what you would like to explore:
                    
                    🌴 *Holiday Packages:* Dubai, Bali, Kerala, Singapore & Rajasthan (from ₹24,500)
                    🏨 *Luxury Hotels:* Burj Al Arab, Atlantis & 5★ Resorts with breakfast""",
                    "Select an option below",
                    List.of(
                            Map.of("id", "btn_holidays", "title", "Holiday Packages"),
                            Map.of("id", "btn_hotels", "title", "Luxury Hotels"),
                            Map.of("id", "btn_home", "title", "🏠 Return Main Page")
                    )
            );
        }

        // 6. TripCraft AI Itinerary
        if (lower.contains("tripcraft") || lower.contains("itinerary") || lower.contains("plan my trip")) {
            String body = """
                    Build your custom hour-by-hour trip plan in seconds:
                    
                    • Morning, Afternoon & Evening sightseeing
                    • Handpicked dining spots & local transit tips
                    • Estimated daily budget breakdown
                    
                    *3 Easy Steps:*
                    1️⃣ Tap *Open TripCraft* below
                    2️⃣ Enter your destination & days
                    3️⃣ Save or book flights + hotel together!""";
            return BotReply.cta(
                    "🧠 TripCraft AI Trip Planner",
                    body,
                    "Reply \"Menu\" anytime for Main Menu",
                    "🧠 Open TripCraft",
                    baseUrl + "/#itinerary"
            );
        }

        // 7. Live Flight Radar
        if (lower.contains("radar") || lower.contains("flight status") || lower.contains("live flight")) {
            String body = """
                    Track any domestic or international flight live:
                    
                    • Real-time GPS path & altitude
                    • Exact Departure/Arrival times & delays
                    • Live Gate, Terminal & Baggage belt info
                    
                    Tap *Open Live Radar* below to track flights now.""";
            return BotReply.cta(
                    "📡 Live Flight Radar",
                    body,
                    "Reply \"Menu\" anytime for Main Menu",
                    "📡 Open Live Radar",
                    baseUrl + "/#status"
            );
        }

        // 8. Deals, Promo Codes & SMF Wallet
        if (lower.contains("deal") || lower.contains("promo") || lower.contains("offer") || lower.contains("wallet") || lower.contains("discount")) {
            String body = """
                    Save instantly on every flight, hotel & holiday:
                    
                    🏷️ *FLYSMF10* — Flat 10% OFF all flights
                    🎓 *STUDENT* — Extra baggage + ₹1,200 OFF
                    🎉 *FESTIVE* — Up to ₹4,000 OFF international
                    💳 *ICICISMF* — Bank instant cashback
                    💰 *SMF Wallet* — Earn 5% Loyalty Miles every trip
                    
                    Tap *View All Deals* below to apply codes at checkout.""";
            return BotReply.cta(
                    "🏷️ Deals, Promo Codes & Wallet",
                    body,
                    "Reply \"Menu\" anytime for Main Menu",
                    "🏷️ View All Deals",
                    baseUrl + "/#deals"
            );
        }

        // 9. Search Flights quick tap
        if (lower.contains("search flights")) {
            Map<String, Object> aiResult = aiChatbotService.processQuery("cheap flights");
            return buildStructuredCardReply(aiResult, baseUrl, "flights");
        }

        // 10. Holiday Packages quick tap
        if (lower.contains("holiday packages")) {
            Map<String, Object> aiResult = aiChatbotService.processQuery("holiday packages");
            return buildStructuredCardReply(aiResult, baseUrl, "packages");
        }

        // 11. Luxury Hotels quick tap
        if (lower.contains("luxury hotels")) {
            Map<String, Object> aiResult = aiChatbotService.processQuery("luxury hotels");
            return buildStructuredCardReply(aiResult, baseUrl, "hotels");
        }

        // 12. E-Visa Services quick tap
        if (lower.contains("visa")) {
            Map<String, Object> aiResult = aiChatbotService.processQuery("visa services");
            return buildStructuredCardReply(aiResult, baseUrl, "visa");
        }

        // 13. All other natural-language travel queries
        Map<String, Object> aiResult = aiChatbotService.processQuery(text);
        String focus = inferWebsiteFocus(lower, aiResult);
        return buildStructuredCardReply(aiResult, baseUrl, focus);
    }

    @SuppressWarnings("unchecked")
    private BotReply buildStructuredCardReply(Map<String, Object> aiResult, String baseUrl, String focus) {
        StringBuilder sb = new StringBuilder();
        Object flightsObj = aiResult.get("recommendedFlights");
        boolean hasFlights = flightsObj instanceof List<?> flightList && !flightList.isEmpty();
        Object pkgObj = aiResult.get("recommendedPackages");
        boolean hasPackages = pkgObj instanceof List<?> pkgList && !pkgList.isEmpty();
        Object hotelObj = aiResult.get("recommendedHotels");
        boolean hasHotels = hotelObj instanceof List<?> hotelList && !hotelList.isEmpty();

        if (hasFlights) {
            List<?> flightList = (List<?>) flightsObj;
            int idx = 1;
            for (Object item : flightList) {
                if (item instanceof Flight f && idx <= 3) {
                    int h = f.getDurationMinutes() / 60;
                    int m = f.getDurationMinutes() % 60;
                    sb.append(String.format("%s *%s (%s)*\n   %s ➔ %s  |  %s–%s (%dh %02dm)  |  *₹%,.0f*\n\n",
                            badgeNumber(idx), f.getAirlineName(), f.getFlightNumber(),
                            f.getOriginCode(), f.getDestinationCode(),
                            f.getDepartureTime(), f.getArrivalTime(), h, m, f.getBasePrice()));
                    idx++;
                }
            }
            sb.append("""
                    *Easy 3-Step Booking:*
                    1️⃣ Tap *✈️ Book Flights* below
                    2️⃣ Pick your seat on our 3D Cabin Map
                    3️⃣ Apply *FLYSMF10* (10% off) & pay via UPI/Card""");
            return BotReply.cta(
                    "✈️ Live Flight Fares",
                    sb.toString(),
                    "Reply \"Menu\" anytime • Or ask e.g. \"Delhi to Dubai\"",
                    "✈️ Book Flights",
                    baseUrl + "/"
            );
        }

        if (hasPackages) {
            List<?> pkgList = (List<?>) pkgObj;
            int idx = 1;
            for (Object item : pkgList) {
                if (item instanceof Map<?, ?> pkg && idx <= 3) {
                    sb.append(String.format("%s *%s*\n   %s  |  *₹%s/person* (Flights + Hotel + Meals)\n\n",
                            badgeNumber(idx), pkg.get("title"), pkg.get("duration"), pkg.get("pricePerPerson")));
                    idx++;
                }
            }
            sb.append("""
                    *Easy 3-Step Booking:*
                    1️⃣ Tap *🌴 Book Holiday* below
                    2️⃣ Choose travel date & customize stay
                    3️⃣ Confirm & get instant WhatsApp itinerary""");
            return BotReply.cta(
                    "🌴 All-Inclusive Holiday Packages",
                    sb.toString(),
                    "Reply \"Menu\" anytime • Free AI trip customization",
                    "🌴 Book Holiday",
                    baseUrl + "/#packages"
            );
        }

        if (hasHotels) {
            List<?> hotelList = (List<?>) hotelObj;
            int idx = 1;
            for (Object item : hotelList) {
                if (item instanceof Map<?, ?> hotel && idx <= 3) {
                    sb.append(String.format("%s *%s* (%s)\n   ⭐ %s Rating  |  *₹%s/night* • Breakfast Included\n\n",
                            badgeNumber(idx), hotel.get("name"), hotel.get("cityName"),
                            hotel.get("reviewScore"), hotel.get("pricePerNight")));
                    idx++;
                }
            }
            sb.append("""
                    *Easy 3-Step Booking:*
                    1️⃣ Tap *🏨 Book Hotels* below
                    2️⃣ Choose room, dates & instant add-ons
                    3️⃣ Get instant confirmation voucher""");
            return BotReply.cta(
                    "🏨 Luxury & Boutique Stays",
                    sb.toString(),
                    "Reply \"Menu\" anytime • Zero hidden fees",
                    "🏨 Book Hotels",
                    baseUrl + "/#hotels"
            );
        }

        if ("visa".equals(focus)) {
            String visaBody = """
                    *99.2% Approval Rate • Fast Digital E-Visas*
                    
                    1️⃣ *Dubai 30 / 60 Days* — Express tourist e-visa
                    2️⃣ *Airport-to-Airport (A2A)* — Same-day renewal
                    3️⃣ *Singapore & Thailand* — Zero-hassle filing
                    
                    *Easy 3-Step Process:*
                    1️⃣ Tap *🛂 Apply Visa Now* below
                    2️⃣ Upload passport photo & travel date
                    3️⃣ Track approval live on SelectMyFlight""";
            return BotReply.cta(
                    "🛂 Express E-Visa Center",
                    visaBody,
                    "Reply \"Menu\" anytime for Main Menu",
                    "🛂 Apply Visa Now",
                    baseUrl + "/#visa"
            );
        }

        // General clean AI answer + matching CTA button
        String baseReply = formatMarkdownForWhatsApp((String) aiResult.getOrDefault("reply", ""));
        if (baseReply.length() > 820) {
            baseReply = baseReply.substring(0, 815) + "...";
        }

        String header = "✈️ SelectMyFlight Concierge";
        String ctaLabel = "🌐 Open Website";
        String targetUrl = baseUrl + "/";
        if ("trips".equals(focus)) {
            header = "🎫 My Trips & Refunds";
            ctaLabel = "🎫 Open My Trips";
            targetUrl = baseUrl + "/#trips";
        } else if ("status".equals(focus)) {
            header = "📡 Live Flight Radar";
            ctaLabel = "📡 Open Live Radar";
            targetUrl = baseUrl + "/#status";
        } else if ("itinerary".equals(focus)) {
            header = "🧠 TripCraft AI Planner";
            ctaLabel = "🧠 Open TripCraft";
            targetUrl = baseUrl + "/#itinerary";
        }

        return BotReply.cta(
                header,
                baseReply,
                "Reply \"Menu\" anytime for all services",
                ctaLabel,
                targetUrl
        );
    }

    private BotReply buildLocalizedMenuReply(String lang, String greetingName) {
        List<Map<String, Object>> sections = List.of(
                Map.of(
                        "title", "Book & Explore",
                        "rows", List.of(
                                Map.of("id", "menu_flights", "title", "✈️ Search Flights", "description", "Live fares, airlines & 3D cabin seat map"),
                                Map.of("id", "menu_packages", "title", "🌴 Holiday Packages", "description", "Dubai, Bali, Kerala, Singapore & Rajasthan"),
                                Map.of("id", "menu_hotels", "title", "🏨 Luxury Hotels", "description", "4★–7★ resorts with instant confirmation"),
                                Map.of("id", "menu_visa", "title", "🛂 E-Visa Services", "description", "Dubai 30/60d, A2A & Singapore (99.2% rate)")
                        )
                ),
                Map.of(
                        "title", "Tools, Deals & Help",
                        "rows", List.of(
                                Map.of("id", "menu_pnr", "title", "🎫 Check PNR Status", "description", "Live gate, terminal, seat & PDF e-ticket"),
                                Map.of("id", "menu_tripcraft", "title", "🧠 TripCraft AI", "description", "Smart day-by-day travel itinerary planner"),
                                Map.of("id", "menu_radar", "title", "📡 Live Flight Radar", "description", "Track real-time delays & flight telemetry"),
                                Map.of("id", "menu_deals", "title", "🏷️ Deals & Promo Codes", "description", "FLYSMF10 (10% off), Student & SMF Wallet"),
                                Map.of("id", "menu_lang", "title", "🌐 Switch Language", "description", "English • हिंदी (Hindi) • தமிழ் (Tamil)")
                        )
                )
        );

        String baseUrl = getCleanBaseUrl();
        String loginUrl = baseUrl + "/#auth";
        if ("HI".equals(lang)) {
            String body = String.format("""
                    ✈️ *SelectMyFlight* में आपका स्वागत है, *%s*! 🛫✨
                    
                    मैं *SkyGenie AI* हूँ — आपकी 24/7 ट्रैवल सहायता:
                    • ✈️ सस्ती फ्लाइट्स और 3D सीट मैप
                    • 🌴 दुबई, बाली, केरल हॉलिडे पैकेज
                    • 🏨 5★ होटल, ई-वीज़ा और लाइव PNR स्टेटस""", greetingName);
            return BotReply.welcomeWithMenu(
                    body,
                    "24/7 SkyGenie AI • सुरक्षित लॉगिन",
                    "🔐 लॉगिन पोर्टल",
                    loginUrl,
                    "👇 *नीचे मेनू बटन दबाएँ* या सीधे लिखें (जैसे: _\"Dubai flights\"_ या _\"SMF901\"_):",
                    "📋 मेनू खोलें",
                    sections
            );
        }

        if ("TA".equals(lang)) {
            String body = String.format("""
                    ✈️ *SelectMyFlight*-க்கு நல்வரவு, *%s*! 🛫✨
                    
                    நான் *SkyGenie AI* — உங்கள் 24/7 பயண உதவியாளர்:
                    • ✈️ குறைந்த விலை விமானம் & 3D சீட் தேர்வு
                    • 🌴 துபாய், பாலி, கேரளா சுற்றுலா தொகுப்புகள்
                    • 🏨 சொகுசு ஹோட்டல், விசா & நேரலை PNR நிலை""", greetingName);
            return BotReply.welcomeWithMenu(
                    body,
                    "24/7 SkyGenie AI • பாதுகாப்பான உள்நுழைவு",
                    "🔐 உள்நுழைவு",
                    loginUrl,
                    "👇 *கீழே உள்ள மெனு பட்டனைத் தட்டவும்* அல்லது நேராக அனுப்பவும் (உதா: _\"Dubai flights\"_):",
                    "📋 மெனு திறக்க",
                    sections
            );
        }

        String body = String.format("""
                ✈️ *Welcome to SelectMyFlight*, *%s*! 🛫✨
                
                I'm *SkyGenie AI*, your 24/7 travel assistant:
                • ✈️ *Flights & 3D Seats* — Compare 50+ airlines
                • 🌴 *Holiday Packages* — Dubai, Bali, Kerala & more
                • 🏨 *Luxury Hotels & E-Visas* — Instant confirmation
                • 🎫 *PNR, Live Radar & Offers* — Gate & delay alerts""", greetingName);
        return BotReply.welcomeWithMenu(
                body,
                "Tap Login Portal to sign in or book online",
                "🔐 Login Portal",
                loginUrl,
                "👇 Tap *Explore Menu* below or message what you need (e.g. _\"Dubai flights\"_ or _\"SMF901\"_):",
                "📋 Explore Menu",
                sections
        );
    }

    private String inferWebsiteFocus(String lower, Map<String, Object> aiResult) {
        if (lower.contains("hotel") || lower.contains("stay") || lower.contains("resort") || lower.contains("burj") || lower.contains("atlantis")) return "hotels";
        if (lower.contains("holiday") || lower.contains("package") || lower.contains("bali") || lower.contains("kerala") || lower.contains("rajasthan")) return "packages";
        if (lower.contains("visa") || lower.contains("a2a")) return "visa";
        if (lower.contains("status") || lower.contains("radar")) return "status";
        if (lower.contains("itinerary") || lower.contains("tripcraft")) return "itinerary";
        if (lower.contains("refund") || lower.contains("cancel") || lower.contains("trip")) return "trips";
        Object hotels = aiResult.get("recommendedHotels");
        if (hotels instanceof List<?> h && !h.isEmpty()) return "hotels";
        return "flights";
    }

    private String formatBookingStatus(Booking b) {
        String paxNames = "Traveler";
        String seats = b.getSelectedSeat() != null ? b.getSelectedSeat() : "Assigned at Check-In";
        if (b.getPassengers() != null && !b.getPassengers().isEmpty()) {
            List<String> names = new ArrayList<>();
            List<String> seatList = new ArrayList<>();
            for (Passenger p : b.getPassengers()) {
                names.add((p.getFirstName() + " " + (p.getLastName() != null ? p.getLastName() : "")).trim());
                if (p.getSeatNumber() != null && !p.getSeatNumber().isBlank()) {
                    seatList.add(p.getSeatNumber());
                }
            }
            if (!names.isEmpty()) paxNames = String.join(", ", names);
            if (!seatList.isEmpty()) seats = String.join(", ", seatList);
        }

        return """
                🏷️ *PNR:* %s   •   *%s* (%s)
                👤 *Passenger:* %s
                ✈️ *Flight:* %s (%s)
                📍 *Route:* %s ➔ %s
                📅 *Date:* %s   |   🕒 *Dep:* %s
                💺 *Seat:* %s   |   🚪 *Gate:* %s (%s)
                💰 *Paid:* ₹%s""".formatted(
                b.getPnr(),
                b.getStatus(),
                b.getFlightStatus(),
                paxNames,
                b.getFlightNumber() != null ? b.getFlightNumber() : "SMF-101",
                b.getAirlineName() != null ? b.getAirlineName() : "SelectMyFlight",
                b.getOrigin() != null ? b.getOrigin() : "DEL",
                b.getDestination() != null ? b.getDestination() : "BOM",
                b.getTravelDate() != null ? b.getTravelDate().toString() : "Scheduled",
                b.getDepartureTime() != null ? b.getDepartureTime() : "On Schedule",
                seats,
                b.getGate() != null ? b.getGate() : "T3-B14",
                b.getTerminal() != null ? b.getTerminal() : "T3",
                b.getTotalAmount() != null ? b.getTotalAmount().toPlainString() : "0"
        );
    }

    private String badgeNumber(int idx) {
        return switch (idx) {
            case 1 -> "1️⃣";
            case 2 -> "2️⃣";
            case 3 -> "3️⃣";
            default -> "•";
        };
    }

    private String getCleanBaseUrl() {
        String url = (frontendUrl != null && !frontendUrl.isBlank()) ? frontendUrl.trim() : "http://localhost:5173";
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    private String formatMarkdownForWhatsApp(String text) {
        if (text == null) return "";
        return text.replace("**", "*");
    }

    public record BotReply(
            String header,
            String text,
            String footer,
            List<Map<String, String>> buttons,
            String listButtonLabel,
            List<Map<String, Object>> listSections,
            String listPrompt,
            String ctaText,
            String ctaUrl,
            List<Map<String, String>> followUpButtons
    ) {
        public static BotReply text(String text) {
            return new BotReply(null, text, null, null, null, null, null, null, null, null);
        }

        public static BotReply buttons(String header, String text, String footer, List<Map<String, String>> buttons) {
            return new BotReply(header, text, footer, buttons, null, null, null, null, null, null);
        }

        public static BotReply list(String header, String text, String footer, String listButtonLabel,
                                    List<Map<String, Object>> sections) {
            return new BotReply(header, text, footer, null, listButtonLabel, sections, null, null, null, null);
        }

        public static BotReply welcomeWithMenu(String text, String footer, String ctaText, String ctaUrl,
                                               String listPrompt, String listButtonLabel,
                                               List<Map<String, Object>> sections) {
            return new BotReply(null, text, footer, null, listButtonLabel, sections, listPrompt, ctaText, ctaUrl, null);
        }

        public static BotReply cta(String header, String text, String footer, String ctaText, String ctaUrl) {
            List<Map<String, String>> backNav = List.of(
                    Map.of("id", "btn_return_main", "title", "🏠 Return Main Page"),
                    Map.of("id", "btn_check_pnr", "title", "🎫 Check PNR Status")
            );
            return new BotReply(header, text, footer, null, null, null, null, ctaText, ctaUrl, backNav);
        }
    }
}
