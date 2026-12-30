package com.agribazaar.order;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.common.BadRequestException;
import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.config.AuthenticatedUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * REST endpoints for price negotiation counteroffers, expiry, history, and in-app notifications.
 * Enforces strict farmer/customer ownership on every enquiry.
 */
@RestController
public class NegotiationController {

    private final EnquiryRepository enquiryRepository;
    private final NegotiationEventRepository eventRepository;
    private final NotificationRepository notificationRepository;
    private final OrderService orderService;

    public NegotiationController(
            EnquiryRepository enquiryRepository,
            NegotiationEventRepository eventRepository,
            NotificationRepository notificationRepository,
            OrderService orderService
    ) {
        this.enquiryRepository = enquiryRepository;
        this.eventRepository = eventRepository;
        this.notificationRepository = notificationRepository;
        this.orderService = orderService;
    }

    @PostMapping("/api/enquiries/{id}/counter")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> sendCounterOffer(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body
    ) {
        Enquiry e = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));
        if (!e.getFarmer().getUser().getId().equals(user.userId())) {
            throw new BadRequestException("Only the farmer who owns this listing can send a counteroffer.");
        }
        if (e.getExpiresAt() != null && Instant.now().isAfter(e.getExpiresAt())) {
            e.setStatus("EXPIRED");
            enquiryRepository.save(e);
            throw new BadRequestException("This negotiation offer has expired.");
        }

        Object rawPrice = body != null ? body.get("counterPricePerUnit") : null;
        if (rawPrice == null) {
            throw new BadRequestException("counterPricePerUnit is required.");
        }
        BigDecimal counterPrice = new BigDecimal(rawPrice.toString());
        if (counterPrice.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Counteroffer price must be greater than zero.");
        }
        String note = body.get("note") != null ? body.get("note").toString().trim() : null;

        e.setCounterPricePerUnit(counterPrice);
        e.setFarmerReply(note);
        e.setStatus("COUNTERED");
        e.setLastActorRole("FARMER");
        e.setExpiresAt(Instant.now().plus(Duration.ofHours(48)));
        enquiryRepository.save(e);

        recordEvent(e.getId(), user.userId(), "FARMER", "COUNTEROFFER", counterPrice, e.getRequestedQuantity(), note);
        notifyUser(
                e.getCustomer().getUser().getId(),
                "COUNTEROFFER",
                "Farmer sent a counteroffer",
                "Counteroffer of ₹" + counterPrice + "/" + e.getCropListing().getUnit() + " for " + e.getCropListing().getCropName() + ".",
                e.getId()
        );

        return ResponseEntity.ok(ApiResponse.ok("Counteroffer sent to customer.", Map.of(
                "enquiryId", e.getId(),
                "status", e.getStatus(),
                "counterPricePerUnit", counterPrice,
                "expiresAt", e.getExpiresAt()
        )));
    }

    @PatchMapping("/api/enquiries/{id}/customer-respond")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> customerRespond(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        Enquiry e = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));
        if (!e.getCustomer().getUser().getId().equals(user.userId())) {
            throw new BadRequestException("Only the customer who created this enquiry can respond.");
        }
        if (e.getExpiresAt() != null && Instant.now().isAfter(e.getExpiresAt())) {
            e.setStatus("EXPIRED");
            enquiryRepository.save(e);
            throw new BadRequestException("This counteroffer has expired.");
        }

        String action = body != null && body.get("action") != null ? body.get("action").trim().toUpperCase() : "";
        String note = body != null ? body.get("note") : null;
        if (!"ACCEPT".equals(action) && !"REJECT".equals(action)) {
            throw new BadRequestException("action must be ACCEPT or REJECT.");
        }

        e.setStatus("ACCEPT".equals(action) ? "ACCEPTED" : "REJECTED");
        e.setLastActorRole("CUSTOMER");
        if ("ACCEPT".equals(action) && e.getCounterPricePerUnit() != null) {
            e.setOfferedPricePerUnit(e.getCounterPricePerUnit());
        }
        enquiryRepository.save(e);
        if ("ACCEPT".equals(action)) {
            orderService.createPickupOrderFromEnquiry(e);
        }

        recordEvent(e.getId(), user.userId(), "CUSTOMER", action, e.getOfferedPricePerUnit(), e.getRequestedQuantity(), note);
        notifyUser(
                e.getFarmer().getUser().getId(),
                "ACCEPT".equals(action) ? "OFFER_ACCEPTED" : "OFFER_REJECTED",
                "ACCEPT".equals(action) ? "Customer accepted your counteroffer" : "Customer rejected your counteroffer",
                e.getCropListing().getCropName() + " negotiation was " + e.getStatus().toLowerCase() + ".",
                e.getId()
        );

        return ResponseEntity.ok(ApiResponse.ok("Response recorded.", Map.of(
                "enquiryId", e.getId(),
                "status", e.getStatus(),
                "agreedPricePerUnit", e.getOfferedPricePerUnit() != null ? e.getOfferedPricePerUnit() : e.getCropListing().getPricePerUnit()
        )));
    }

    @GetMapping("/api/enquiries/{id}/history")
    public ResponseEntity<ApiResponse<List<NegotiationEvent>>> getHistory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        Enquiry e = enquiryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));
        boolean isOwner = e.getFarmer().getUser().getId().equals(user.userId())
                || e.getCustomer().getUser().getId().equals(user.userId())
                || "ADMIN".equalsIgnoreCase(user.role());
        if (!isOwner) {
            throw new BadRequestException("You do not have permission to view this negotiation history.");
        }
        return ResponseEntity.ok(ApiResponse.ok(eventRepository.findByEnquiryIdOrderByCreatedAtAsc(id)));
    }

    @GetMapping("/api/notifications")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMyNotifications(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        if (user == null) {
            throw new BadRequestException("Authentication required.");
        }
        List<Notification> items = notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(user.userId());
        long unreadCount = notificationRepository.countByUserIdAndReadFalse(user.userId());
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "unreadCount", unreadCount,
                "notifications", items
        )));
    }

    @PatchMapping("/api/notifications/{id}/read")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> markNotificationRead(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!n.getUserId().equals(user.userId())) {
            throw new BadRequestException("Cannot modify another user's notification.");
        }
        n.setRead(true);
        notificationRepository.save(n);
        return ResponseEntity.ok(ApiResponse.ok("Marked as read.", null));
    }

    private void recordEvent(Long enquiryId, Long actorUserId, String role, String action, BigDecimal price, BigDecimal qty, String note) {
        NegotiationEvent ev = new NegotiationEvent();
        ev.setEnquiryId(enquiryId);
        ev.setActorUserId(actorUserId);
        ev.setActorRole(role);
        ev.setAction(action);
        ev.setOfferedPricePerUnit(price);
        ev.setQuantity(qty);
        ev.setNote(note);
        eventRepository.save(ev);
    }

    private void notifyUser(Long userId, String type, String title, String message, Long refId) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setReferenceId(refId);
        notificationRepository.save(n);
    }
}
