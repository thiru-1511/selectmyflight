package com.selectmyflight.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.selectmyflight.service.MetaWhatsAppService;
import com.selectmyflight.service.WhatsAppBotService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/whatsapp")
public class WhatsAppWebhookController {

    @Value("${meta.whatsapp.verify-token:smf_meta_verify_2026}")
    private String verifyToken;

    @Value("${meta.whatsapp.app-secret:}")
    private String appSecret;

    @Autowired
    private WhatsAppBotService whatsAppBotService;

    @Autowired
    private MetaWhatsAppService metaWhatsAppService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // Prevent Meta webhook retries or echoes from triggering duplicate / unexpected replies
    private final Set<String> processedMessageIds = Collections.synchronizedSet(
            Collections.newSetFromMap(new LinkedHashMap<String, Boolean>(2048, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Boolean> eldest) {
                    return size() > 2000;
                }
            })
    );

    /**
     * 1. Meta Webhook Verification Handshake (GET /api/whatsapp/webhook)
     */
    @GetMapping("/webhook")
    public ResponseEntity<String> verifyWebhook(
            @RequestParam(name = "hub.mode", required = false) String mode,
            @RequestParam(name = "hub.verify_token", required = false) String token,
            @RequestParam(name = "hub.challenge", required = false) String challenge) {

        if ("subscribe".equals(mode) && verifyToken != null && verifyToken.equals(token)) {
            System.out.println("✅ [Meta WhatsApp Webhook] Verified successfully!");
            return ResponseEntity.ok(challenge != null ? challenge : "");
        }

        System.err.println("❌ [Meta WhatsApp Webhook] Verification failed. mode=" + mode + ", token=" + token);
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Verification failed");
    }

    /**
     * 2. Incoming WhatsApp Messages Receiver (POST /api/whatsapp/webhook)
     */
    @PostMapping("/webhook")
    public ResponseEntity<String> receiveWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Hub-Signature-256", required = false) String signatureHeader) {

        if (appSecret != null && !appSecret.isBlank()) {
            if (!isSignatureValid(rawPayload, signatureHeader, appSecret.trim())) {
                System.err.println("❌ [Meta WhatsApp Webhook] Invalid X-Hub-Signature-256 signature");
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Invalid signature");
            }
        }

        try {
            JsonNode root = objectMapper.readTree(rawPayload);
            JsonNode entries = root.path("entry");
            if (entries.isArray()) {
                for (JsonNode entry : entries) {
                    JsonNode changes = entry.path("changes");
                    if (!changes.isArray()) continue;

                    for (JsonNode change : changes) {
                        JsonNode value = change.path("value");
                        JsonNode messages = value.path("messages");
                        if (!messages.isArray() || messages.isEmpty()) continue;

                        JsonNode contacts = value.path("contacts");
                        String businessPhone = value.path("metadata").path("display_phone_number").asText("").replaceAll("\\D", "");
                        long nowSeconds = Instant.now().getEpochSecond();

                        for (JsonNode msg : messages) {
                            String fromPhone = msg.path("from").asText("");
                            String fromDigits = fromPhone.replaceAll("\\D", "");
                            String messageId = msg.path("id").asText("");
                            String msgType = msg.path("type").asText("");
                            long msgTimestamp = msg.path("timestamp").asLong(0L);
                            String textBody = extractMessageText(msg, msgType);
                            String senderName = resolveContactName(contacts, fromPhone);

                            if (!businessPhone.isBlank() && businessPhone.equals(fromDigits)) {
                                continue;
                            }
                            if (msgTimestamp > 0 && (nowSeconds - msgTimestamp) > 180) {
                                System.out.println("⏭️ [Meta WhatsApp Webhook] Ignored stale retried message (" + (nowSeconds - msgTimestamp) + "s old) id=" + messageId);
                                continue;
                            }
                            if (!messageId.isBlank() && !processedMessageIds.add(messageId)) {
                                System.out.println("⏭️ [Meta WhatsApp Webhook] Ignored duplicate messageId=" + messageId);
                                continue;
                            }

                            if (!fromPhone.isBlank() && !textBody.isBlank()) {
                                final String finalName = senderName;
                                System.out.println("📩 [Meta WhatsApp Incoming] From=" + fromPhone + " (" + finalName + ") | Text=" + textBody);
                                CompletableFuture.runAsync(() ->
                                        whatsAppBotService.handleIncomingMessage(fromPhone, finalName, textBody, messageId));
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("⚠️ [Meta WhatsApp Webhook] Parse error: " + e.getMessage());
        }

        return ResponseEntity.ok("EVENT_RECEIVED");
    }

    /**
     * 3. Health / Configuration Check (GET /api/whatsapp/status)
     */
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getWhatsAppStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("configured", metaWhatsAppService.isConfigured());
        status.put("webhookPath", "/api/whatsapp/webhook");
        status.put("verifyTokenConfigured", verifyToken != null && !verifyToken.isBlank());
        return ResponseEntity.ok(status);
    }

    /**
     * 4. Local Bot Test Endpoint (POST /api/whatsapp/test)
     * Body: { "from": "919876543210", "name": "Thiru", "message": "cheap flights to Dubai", "sendViaMeta": false }
     */
    @PostMapping("/test")
    public ResponseEntity<Map<String, Object>> testBot(@RequestBody Map<String, Object> req) {
        String from = String.valueOf(req.getOrDefault("from", "919876543210"));
        String name = String.valueOf(req.getOrDefault("name", "Traveler"));
        String message = String.valueOf(req.getOrDefault("message", "hi"));
        boolean sendViaMeta = Boolean.TRUE.equals(req.get("sendViaMeta"));

        WhatsAppBotService.BotReply reply = whatsAppBotService.generateBotReply(from, name, message);

        Map<String, Object> res = new HashMap<>();
        res.put("header", reply.header() != null ? reply.header() : "");
        res.put("replyText", reply.text());
        res.put("footer", reply.footer() != null ? reply.footer() : "");
        res.put("buttons", reply.buttons() != null ? reply.buttons() : java.util.Collections.emptyList());
        res.put("listButton", reply.listButtonLabel() != null ? reply.listButtonLabel() : "");
        res.put("sections", reply.listSections() != null ? reply.listSections() : java.util.Collections.emptyList());
        res.put("ctaText", reply.ctaText() != null ? reply.ctaText() : "");
        res.put("ctaUrl", reply.ctaUrl() != null ? reply.ctaUrl() : "");
        res.put("followUpButtons", reply.followUpButtons() != null ? reply.followUpButtons() : java.util.Collections.emptyList());

        if (sendViaMeta) {
            Map<String, Object> metaRes = whatsAppBotService.dispatchBotReply(from, reply);
            whatsAppBotService.saveChatLog(from, name, message, reply.text(), metaRes);
            res.put("metaDelivery", metaRes);
        }

        return ResponseEntity.ok(res);
    }

    private String resolveContactName(JsonNode contacts, String fromPhone) {
        if (!contacts.isArray() || contacts.isEmpty()) {
            return "Traveler";
        }
        String digits = fromPhone != null ? fromPhone.replaceAll("\\D", "") : "";
        for (JsonNode contact : contacts) {
            String waId = contact.path("wa_id").asText("").replaceAll("\\D", "");
            if (!digits.isBlank() && digits.equals(waId)) {
                String matched = contact.path("profile").path("name").asText("");
                if (!matched.isBlank()) return matched;
            }
        }
        return contacts.get(0).path("profile").path("name").asText("Traveler");
    }

    private String extractMessageText(JsonNode msg, String msgType) {
        if ("text".equals(msgType)) {
            return msg.path("text").path("body").asText("");
        }
        if ("interactive".equals(msgType)) {
            JsonNode interactive = msg.path("interactive");
            String btnTitle = interactive.path("button_reply").path("title").asText("");
            if (!btnTitle.isBlank()) return btnTitle;
            return interactive.path("list_reply").path("title").asText("");
        }
        if ("button".equals(msgType)) {
            return msg.path("button").path("text").asText("");
        }
        return "";
    }

    private boolean isSignatureValid(String payload, String header, String secret) {
        if (header == null || !header.startsWith("sha256=")) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] rawHmac = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder("sha256=");
            for (byte b : rawHmac) {
                hex.append(String.format("%02x", b));
            }
            return MessageDigest.isEqual(
                    hex.toString().getBytes(StandardCharsets.UTF_8),
                    header.getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception e) {
            return false;
        }
    }
}
