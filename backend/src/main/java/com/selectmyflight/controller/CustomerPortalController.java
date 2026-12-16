package com.selectmyflight.controller;

import com.selectmyflight.model.Booking;
import com.selectmyflight.model.CustomerWallet;
import com.selectmyflight.model.SavedTraveler;
import com.selectmyflight.repository.BookingRepository;
import com.selectmyflight.repository.CustomerWalletRepository;
import com.selectmyflight.repository.SavedTravelerRepository;
import com.selectmyflight.service.MetaWhatsAppService;
import com.selectmyflight.service.WhatsAppBotService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/customer")
public class CustomerPortalController {

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Autowired
    private CustomerWalletRepository walletRepository;

    @Autowired
    private SavedTravelerRepository savedTravelerRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private MetaWhatsAppService metaWhatsAppService;

    @Autowired
    private WhatsAppBotService whatsAppBotService;

    @GetMapping("/wallet")
    public ResponseEntity<CustomerWallet> getOrCreateWallet(@RequestParam(defaultValue = "thiru1511@gmail.com") String email) {
        String cleanEmail = email.trim().toLowerCase(Locale.ROOT);
        CustomerWallet wallet = walletRepository.findByEmailIgnoreCase(cleanEmail).orElseGet(() -> {
            CustomerWallet w = new CustomerWallet();
            w.setEmail(cleanEmail);
            String prefix = cleanEmail.split("@")[0].replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
            if (prefix.isBlank()) prefix = "SMF";
            w.setReferralCode("SMF-" + (prefix.length() > 6 ? prefix.substring(0, 6) : prefix) + "500");
            return walletRepository.save(w);
        });
        return ResponseEntity.ok(wallet);
    }

    @PostMapping("/wallet/redeem-referral")
    public ResponseEntity<Map<String, Object>> redeemReferral(@RequestBody Map<String, String> req) {
        String email = req.getOrDefault("email", "thiru1511@gmail.com").trim().toLowerCase(Locale.ROOT);
        String code = req.getOrDefault("referralCode", "").trim().toUpperCase(Locale.ROOT);

        CustomerWallet wallet = getOrCreateWallet(email).getBody();
        if (wallet == null || code.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Enter a valid referral code."));
        }
        if (code.equalsIgnoreCase(wallet.getReferralCode())) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "You cannot apply your own referral code."));
        }
        if (wallet.getReferredBy() != null && !wallet.getReferredBy().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Referral bonus already claimed on your account."));
        }

        wallet.setReferredBy(code);
        wallet.setWalletBalance(wallet.getWalletBalance().add(new BigDecimal("500.00")));
        wallet.setLoyaltyPoints(wallet.getLoyaltyPoints() + 500);
        wallet.setUpdatedAt(LocalDateTime.now());
        walletRepository.save(wallet);

        // Credit referrer if present in MySQL
        walletRepository.findByReferralCodeIgnoreCase(code).ifPresent(refWallet -> {
            refWallet.setWalletBalance(refWallet.getWalletBalance().add(new BigDecimal("500.00")));
            refWallet.setReferralsCount(refWallet.getReferralsCount() + 1);
            refWallet.setUpdatedAt(LocalDateTime.now());
            walletRepository.save(refWallet);
        });

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "₹500 Referral Bonus + 500 Loyalty Miles credited to your SMF Wallet!",
                "wallet", wallet
        ));
    }

    @GetMapping("/travelers")
    public ResponseEntity<List<SavedTraveler>> getSavedTravelers(@RequestParam(defaultValue = "thiru1511@gmail.com") String email) {
        return ResponseEntity.ok(savedTravelerRepository.findByUserEmailIgnoreCaseOrderByCreatedAtDesc(email.trim().toLowerCase(Locale.ROOT)));
    }

    @PostMapping("/travelers")
    public ResponseEntity<SavedTraveler> saveTraveler(@RequestBody SavedTraveler traveler) {
        if (traveler.getUserEmail() == null || traveler.getUserEmail().isBlank()) {
            traveler.setUserEmail("thiru1511@gmail.com");
        } else {
            traveler.setUserEmail(traveler.getUserEmail().trim().toLowerCase(Locale.ROOT));
        }
        traveler.setCreatedAt(LocalDateTime.now());
        return ResponseEntity.ok(savedTravelerRepository.save(traveler));
    }

    @DeleteMapping("/travelers/{id}")
    public ResponseEntity<Map<String, Object>> deleteTraveler(@PathVariable Long id) {
        if (savedTravelerRepository.existsById(id)) {
            savedTravelerRepository.deleteById(id);
            return ResponseEntity.ok(Map.of("success", true));
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/whatsapp-reminder")
    public ResponseEntity<Map<String, Object>> sendWhatsAppFlightReminder(@RequestBody Map<String, String> req) {
        String phone = req.getOrDefault("phone", "");
        String pnr = req.getOrDefault("pnr", "SMF901");
        String flightNumber = req.getOrDefault("flightNumber", "6E-2041");
        String route = req.getOrDefault("route", "DEL ➔ BOM");
        String gate = req.getOrDefault("gate", "T3-B14");
        String terminal = req.getOrDefault("terminal", "T3");
        String seat = req.getOrDefault("seat", "14B");

        if (phone.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("sent", false, "message", "Customer WhatsApp phone number is required."));
        }

        Optional<Booking> bookingOpt = bookingRepository.findByPnr(pnr.toUpperCase(Locale.ROOT));
        if (bookingOpt.isPresent()) {
            Booking b = bookingOpt.get();
            gate = b.getGate() != null ? b.getGate() : gate;
            terminal = b.getTerminal() != null ? b.getTerminal() : terminal;
        }

        String baseUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        String reminderMsg = String.format("""
                ⏰ *24h Flight Check-In & Gate Reminder*
                
                🏷️ *PNR:* %s
                ✈️ *Flight:* %s (%s)
                🚪 *Gate:* %s | *Terminal:* %s
                💺 *Seat:* %s
                🟢 *Status:* ON TIME — Web Check-In Open!
                
                🌐 View live status & QR Boarding Pass: %s/#trips""",
                pnr, flightNumber, route, gate, terminal, seat, baseUrl);

        Map<String, Object> delivery = metaWhatsAppService.sendTextMessage(phone, reminderMsg);
        whatsAppBotService.saveChatLog(phone, "Flight Reminder", "24h Check-In Reminder (" + pnr + ")", reminderMsg, delivery);
        return ResponseEntity.ok(delivery);
    }
}
