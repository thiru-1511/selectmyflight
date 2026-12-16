package com.selectmyflight.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Service
public class MetaWhatsAppService {

    @Value("${meta.whatsapp.api-version:v21.0}")
    private String apiVersion;

    @Value("${meta.whatsapp.phone-number-id:}")
    private String phoneNumberId;

    @Value("${meta.whatsapp.access-token:}")
    private String accessToken;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public boolean isConfigured() {
        return phoneNumberId != null
                && !phoneNumberId.isBlank()
                && !phoneNumberId.contains("YOUR_PHONE_NUMBER_ID")
                && accessToken != null
                && !accessToken.isBlank()
                && !accessToken.contains("YOUR_ACCESS_TOKEN");
    }

    /**
     * Sends a plain text reply via Meta WhatsApp Cloud API.
     */
    public Map<String, Object> sendTextMessage(String toPhone, String messageText) {
        String normalizedTo = normalizePhone(toPhone);
        if (normalizedTo.isBlank() || messageText == null || messageText.isBlank()) {
            return Map.of("sent", false, "reason", "Missing phone or message");
        }

        String safeBody = messageText.length() > 4000
                ? messageText.substring(0, 3990) + "..."
                : messageText;

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("messaging_product", "whatsapp");
        payload.put("recipient_type", "individual");
        payload.put("to", normalizedTo);
        payload.put("type", "text");
        payload.put("text", Map.of("preview_url", false, "body", safeBody));

        return postToMetaMessagesApi(normalizedTo, payload, safeBody);
    }

    /**
     * Sends an interactive message with up to 3 quick-reply buttons via Meta WhatsApp Cloud API.
     */
    public Map<String, Object> sendInteractiveButtons(String toPhone, String bodyText, List<Map<String, String>> buttons) {
        return sendInteractiveButtons(toPhone, null, bodyText, null, buttons);
    }

    /**
     * Sends a styled interactive reply-button card with optional header and footer.
     */
    public Map<String, Object> sendInteractiveButtons(String toPhone, String headerText, String bodyText,
                                                      String footerText, List<Map<String, String>> buttons) {
        String normalizedTo = normalizePhone(toPhone);
        if (normalizedTo.isBlank() || buttons == null || buttons.isEmpty()) {
            return sendTextMessage(toPhone, bodyText);
        }

        String interactiveBody = bodyText != null ? bodyText.trim() : "";
        if (interactiveBody.length() > 1000) {
            sendTextMessage(toPhone, interactiveBody);
            interactiveBody = "👇 Tap an option below to continue:";
        }

        List<Map<String, Object>> actionButtons = new ArrayList<>();
        for (int i = 0; i < Math.min(3, buttons.size()); i++) {
            Map<String, String> btn = buttons.get(i);
            String title = truncate(btn.getOrDefault("title", "Option"), 20);
            actionButtons.add(Map.of(
                    "type", "reply",
                    "reply", Map.of(
                            "id", truncate(btn.getOrDefault("id", "btn_" + i), 256),
                            "title", title
                    )
            ));
        }

        Map<String, Object> interactive = buildInteractiveBase("button", headerText, interactiveBody, footerText);
        interactive.put("action", Map.of("buttons", actionButtons));

        return sendInteractivePayload(normalizedTo, interactive, interactiveBody);
    }

    /**
     * Sends a modern WhatsApp Interactive List Menu (up to 10 grouped items in a bottom sheet).
     */
    public Map<String, Object> sendInteractiveList(String toPhone, String headerText, String bodyText,
                                                   String footerText, String buttonLabel,
                                                   List<Map<String, Object>> sections) {
        String normalizedTo = normalizePhone(toPhone);
        if (normalizedTo.isBlank() || sections == null || sections.isEmpty()) {
            return sendTextMessage(toPhone, bodyText);
        }

        String safeBody = truncate(bodyText != null ? bodyText.trim() : "Choose an option below:", 1000);
        List<Map<String, Object>> sanitizedSections = new ArrayList<>();
        int totalRows = 0;

        for (Map<String, Object> sec : sections) {
            if (totalRows >= 10) break;
            Object rowsObj = sec.get("rows");
            if (!(rowsObj instanceof List<?> rawRows) || rawRows.isEmpty()) continue;

            List<Map<String, String>> cleanRows = new ArrayList<>();
            for (Object item : rawRows) {
                if (totalRows >= 10) break;
                if (item instanceof Map<?, ?> rowMap) {
                    String id = truncate(String.valueOf(rowMap.get("id") != null ? rowMap.get("id") : "row_" + totalRows), 200);
                    String title = truncate(String.valueOf(rowMap.get("title") != null ? rowMap.get("title") : "Option"), 24);
                    String desc = rowMap.get("description") != null ? truncate(String.valueOf(rowMap.get("description")), 72) : "";
                    Map<String, String> row = new LinkedHashMap<>();
                    row.put("id", id);
                    row.put("title", title);
                    if (!desc.isBlank()) row.put("description", desc);
                    cleanRows.add(row);
                    totalRows++;
                }
            }

            if (!cleanRows.isEmpty()) {
                Map<String, Object> cleanSec = new LinkedHashMap<>();
                String secTitle = sec.get("title") != null ? truncate(String.valueOf(sec.get("title")), 24) : "Options";
                cleanSec.put("title", secTitle);
                cleanSec.put("rows", cleanRows);
                sanitizedSections.add(cleanSec);
            }
        }

        if (sanitizedSections.isEmpty()) {
            return sendTextMessage(toPhone, bodyText);
        }

        Map<String, Object> interactive = buildInteractiveBase("list", headerText, safeBody, footerText);
        interactive.put("action", Map.of(
                "button", truncate(buttonLabel != null && !buttonLabel.isBlank() ? buttonLabel : "Explore Menu", 20),
                "sections", sanitizedSections
        ));

        return sendInteractivePayload(normalizedTo, interactive, safeBody);
    }

    /**
     * Sends a sleek WhatsApp Interactive Card with a native one-tap Call-To-Action URL button.
     */
    public Map<String, Object> sendInteractiveCtaUrl(String toPhone, String headerText, String bodyText,
                                                     String footerText, String displayText, String url) {
        String normalizedTo = normalizePhone(toPhone);
        if (normalizedTo.isBlank() || url == null || url.isBlank()) {
            return sendTextMessage(toPhone, bodyText);
        }

        String safeBody = bodyText != null ? bodyText.trim() : "";
        if (safeBody.length() > 1000) {
            sendTextMessage(toPhone, safeBody);
            safeBody = "👇 Tap the button below to continue on SelectMyFlight:";
        }

        Map<String, Object> interactive = buildInteractiveBase("cta_url", headerText, safeBody, footerText);
        interactive.put("action", Map.of(
                "name", "cta_url",
                "parameters", Map.of(
                        "display_text", truncate(displayText != null && !displayText.isBlank() ? displayText : "Open Website", 20),
                        "url", url.trim()
                )
        ));

        return sendInteractivePayload(normalizedTo, interactive, safeBody);
    }

    private Map<String, Object> buildInteractiveBase(String type, String headerText, String bodyText, String footerText) {
        Map<String, Object> interactive = new LinkedHashMap<>();
        interactive.put("type", type);
        if (headerText != null && !headerText.isBlank()) {
            interactive.put("header", Map.of("type", "text", "text", truncate(headerText.trim(), 60)));
        }
        interactive.put("body", Map.of("text", truncate(bodyText != null ? bodyText.trim() : "", 1024)));
        if (footerText != null && !footerText.isBlank()) {
            interactive.put("footer", Map.of("text", truncate(footerText.trim(), 60)));
        }
        return interactive;
    }

    private Map<String, Object> sendInteractivePayload(String normalizedTo, Map<String, Object> interactive, String previewText) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("messaging_product", "whatsapp");
        payload.put("recipient_type", "individual");
        payload.put("to", normalizedTo);
        payload.put("type", "interactive");
        payload.put("interactive", interactive);
        return postToMetaMessagesApi(normalizedTo, payload, previewText);
    }

    private String truncate(String val, int maxLen) {
        if (val == null) return "";
        String trimmed = val.trim();
        if (trimmed.length() <= maxLen) return trimmed;
        return trimmed.substring(0, maxLen);
    }

    /**
     * Marks an incoming WhatsApp message as read (blue ticks).
     */
    public void markMessageAsRead(String messageId) {
        if (!isConfigured() || messageId == null || messageId.isBlank()) {
            return;
        }
        try {
            Map<String, Object> payload = Map.of(
                    "messaging_product", "whatsapp",
                    "status", "read",
                    "message_id", messageId
            );
            String json = objectMapper.writeValueAsString(payload);
            String url = String.format("https://graph.facebook.com/%s/%s/messages", apiVersion, phoneNumberId.trim());

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Authorization", "Bearer " + accessToken.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            httpClient.sendAsync(request, HttpResponse.BodyHandlers.ofString());
        } catch (Exception e) {
            System.err.println("⚠️ Meta mark-read warning: " + e.getMessage());
        }
    }

    private Map<String, Object> postToMetaMessagesApi(String toPhone, Map<String, Object> payload, String previewText) {
        if (!isConfigured()) {
            System.out.println("==========================================================");
            System.out.println("💬 [META WHATSAPP BOT SIMULATOR - Set phone-number-id to send live]");
            System.out.println("To: " + toPhone);
            System.out.println("Message:\n" + previewText);
            System.out.println("==========================================================");
            return Map.of("sent", false, "simulated", true, "to", toPhone, "message", "Configure meta.whatsapp.phone-number-id to dispatch live.");
        }

        try {
            String json = objectMapper.writeValueAsString(payload);
            String url = String.format("https://graph.facebook.com/%s/%s/messages", apiVersion, phoneNumberId.trim());

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Authorization", "Bearer " + accessToken.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            boolean ok = response.statusCode() >= 200 && response.statusCode() < 300;
            System.out.println("📲 [Meta WhatsApp Cloud API] To=" + toPhone + " | HTTP=" + response.statusCode() + " | Body=" + response.body());

            return Map.of(
                    "sent", ok,
                    "statusCode", response.statusCode(),
                    "response", response.body()
            );
        } catch (Exception e) {
            System.err.println("❌ [Meta WhatsApp Cloud API] Error: " + e.getMessage());
            return Map.of("sent", false, "error", e.getMessage());
        }
    }

    public String normalizePhone(String phone) {
        if (phone == null) return "";
        String digits = phone.replaceAll("[^0-9]", "");
        if (digits.length() == 10) {
            return "91" + digits;
        }
        return digits;
    }
}
