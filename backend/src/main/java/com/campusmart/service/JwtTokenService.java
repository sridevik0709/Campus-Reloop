package com.campusmart.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;

/**
 * Pure Java HMAC-SHA256 stateless token service for student authentication.
 * Avoids plain-text passwords and keeps authorization transparent for students.
 */
@Service
public class JwtTokenService {

    private final byte[] secretBytes;
    private static final long TOKEN_VALIDITY_SECONDS = 60L * 60L * 24L * 7L; // 7 days

    public JwtTokenService(@Value("${campusreloop.jwt.secret:CampusReLoopTeam7OopMicroProjectSuperSecretKey2026!}") String secret) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
    }

    public String generateToken(Long userId, String email, String usn) {
        long exp = Instant.now().getEpochSecond() + TOKEN_VALIDITY_SECONDS;
        String header = base64Url("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");
        String payloadJson = String.format(
                "{\"sub\":%d,\"email\":\"%s\",\"usn\":\"%s\",\"exp\":%d}",
                userId,
                escapeJson(email),
                escapeJson(usn),
                exp
        );
        String payload = base64Url(payloadJson);
        String signature = sign(header + "." + payload);
        return header + "." + payload + "." + signature;
    }

    public Long extractUserIdFromHeader(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authorizationHeader.substring(7).trim();
        return verifyAndExtractUserId(token);
    }

    public Long verifyAndExtractUserId(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return null;
        }
        String expectedSig = sign(parts[0] + "." + parts[1]);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8))) {
            return null;
        }
        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        Long exp = extractLongField(payloadJson, "\"exp\":");
        if (exp == null || exp < Instant.now().getEpochSecond()) {
            return null;
        }
        return extractLongField(payloadJson, "\"sub\":");
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to sign token", e);
        }
    }

    private String base64Url(String raw) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    private String escapeJson(String input) {
        return input == null ? "" : input.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private Long extractLongField(String json, String key) {
        int idx = json.indexOf(key);
        if (idx < 0) return null;
        int start = idx + key.length();
        int end = start;
        while (end < json.length() && (Character.isDigit(json.charAt(end)) || json.charAt(end) == '-')) {
            end++;
        }
        if (end == start) return null;
        return Long.parseLong(json.substring(start, end));
    }
}
