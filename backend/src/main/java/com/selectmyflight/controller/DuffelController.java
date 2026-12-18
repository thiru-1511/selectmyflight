package com.selectmyflight.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/duffel")
public class DuffelController {

    @Value("${duffel.api.token:}")
    private String duffelApiToken;

    @Value("${duffel.api.base-url:https://api.duffel.com}")
    private String duffelBaseUrl;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private boolean hasValidToken() {
        return duffelApiToken != null
                && !duffelApiToken.isBlank()
                && !duffelApiToken.contains("your_duffel_token_here");
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        boolean configured = hasValidToken();
        String mode = !configured ? "unconfigured"
                : (duffelApiToken.trim().startsWith("duffel_live_") ? "live" : "test");
        return ResponseEntity.ok(Map.of(
                "configured", configured,
                "mode", mode
        ));
    }

    @PostMapping(value = "/offer-requests", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> createOfferRequest(@RequestBody String payload) {
        if (!hasValidToken()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"DUFFEL_API_TOKEN is not configured on backend.\"}");
        }
        try {
            String base = duffelBaseUrl.endsWith("/")
                    ? duffelBaseUrl.substring(0, duffelBaseUrl.length() - 1)
                    : duffelBaseUrl;
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(base + "/air/offer_requests?return_offers=true"))
                    .header("Authorization", "Bearer " + duffelApiToken.trim())
                    .header("Duffel-Version", "v2")
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .timeout(Duration.ofSeconds(20))
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            return ResponseEntity.status(response.statusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(response.body());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"Duffel proxy request failed\"}");
        }
    }

    @GetMapping(value = "/seat-maps", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> getSeatMaps(@RequestParam("offerId") String offerId) {
        if (!hasValidToken()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"DUFFEL_API_TOKEN is not configured on backend.\"}");
        }
        try {
            String base = duffelBaseUrl.endsWith("/")
                    ? duffelBaseUrl.substring(0, duffelBaseUrl.length() - 1)
                    : duffelBaseUrl;
            String encodedId = URLEncoder.encode(offerId, StandardCharsets.UTF_8);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(base + "/air/seat_maps?offer_id=" + encodedId))
                    .header("Authorization", "Bearer " + duffelApiToken.trim())
                    .header("Duffel-Version", "v2")
                    .header("Accept", "application/json")
                    .timeout(Duration.ofSeconds(15))
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            return ResponseEntity.status(response.statusCode())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(response.body());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body("{\"error\":\"Duffel seat map lookup failed\"}");
        }
    }
}
