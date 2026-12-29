package com.agribazaar.auth;

import com.agribazaar.common.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

/**
 * Sends transactional 6-digit Email OTP messages via Brevo Transactional Email API.
 * Brevo is used strictly for email delivery; OTP generation and verification happen in Spring Boot.
 */
@Service
public class BrevoEmailService {

    private static final String BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

    private final RestTemplate restTemplate = new RestTemplate();
    private final String apiKey;
    private final String senderEmail;
    private final String senderName;

    public BrevoEmailService(
            @Value("${brevo.api-key:}") String apiKey,
            @Value("${brevo.sender-email:}") String senderEmail,
            @Value("${brevo.sender-name:KrishiBazaar}") String senderName
    ) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.senderEmail = senderEmail != null ? senderEmail.trim() : "";
        this.senderName = senderName != null && !senderName.isBlank() ? senderName.trim() : "KrishiBazaar";
    }

    public void sendOtpEmail(String recipientEmail, String otpCode) {
        if (apiKey.isBlank() || senderEmail.isBlank()) {
            throw new BadRequestException("Email service is not configured. Set BREVO_API_KEY and BREVO_SENDER_EMAIL.");
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("api-key", apiKey);

        Map<String, Object> payload = Map.of(
                "sender", Map.of("name", senderName, "email", senderEmail),
                "to", List.of(Map.of("email", recipientEmail)),
                "subject", "Verify your KrishiBazaar account",
                "htmlContent", buildOtpHtml(otpCode)
        );

        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    BREVO_API_URL,
                    HttpMethod.POST,
                    new HttpEntity<>(payload, headers),
                    String.class
            );
            if (!response.getStatusCode().is2xxSuccessful()) {
                throw new BadRequestException("Failed to deliver verification email via Brevo.");
            }
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Unable to send verification email. Please try again shortly.");
        }
    }

    private String buildOtpHtml(String otpCode) {
        return """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>Verify your KrishiBazaar account</title>
                </head>
                <body style="margin:0;padding:0;background-color:#f4f7f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f7f5;padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
                          <tr>
                            <td style="background:linear-gradient(135deg,#15803d 0%,#166534 100%);padding:28px 32px;text-align:center;">
                              <div style="font-size:24px;font-weight:800;color:#ffffff;">KrishiBazaar</div>
                              <div style="font-size:13px;color:#dcfce7;margin-top:4px;">Farm-to-Table Marketplace &amp; Mandi Intelligence</div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:32px;">
                              <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#111827;">Verify your KrishiBazaar account</h1>
                              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4b5563;">
                                Enter the 6-digit verification code below on the KrishiBazaar verification screen to continue.
                              </p>
                              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                                <tr>
                                  <td align="center" style="background-color:#f0fdf4;border:1.5px dashed #16a34a;border-radius:12px;padding:20px 16px;">
                                    <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#15803d;margin-bottom:8px;">Your 6-Digit Verification Code</div>
                                    <div style="font-size:36px;font-weight:800;letter-spacing:10px;color:#14532d;font-family:'Courier New',Courier,monospace;">""" + otpCode + """
                                    </div>
                                  </td>
                                </tr>
                              </table>
                              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#4b5563;">
                                <strong>Expiry:</strong> This code expires in <strong>5 minutes</strong> and can only be used once.
                              </p>
                              <div style="border-top:1px solid #e5e7eb;padding-top:16px;font-size:12px;line-height:1.5;color:#6b7280;">
                                If you did not request this code, you can safely ignore this email. Never share your OTP with anyone.
                              </div>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """;
    }
}
