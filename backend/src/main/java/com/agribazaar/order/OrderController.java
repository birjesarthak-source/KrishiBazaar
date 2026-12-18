package com.agribazaar.order;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.config.AuthenticatedUser;
import com.agribazaar.order.dto.OrderDtos;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** REST controller for customer enquiries and direct farm pickup orders. */
@RestController
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/api/enquiries")
    public ResponseEntity<ApiResponse<OrderDtos.EnquiryResponse>> createEnquiry(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody OrderDtos.CreateEnquiryRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Enquiry sent directly to the farmer.", orderService.createEnquiry(user.userId(), req)));
    }

    @GetMapping("/api/customers/enquiries")
    public ResponseEntity<ApiResponse<List<OrderDtos.EnquiryResponse>>> getCustomerEnquiries(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getCustomerEnquiries(user.userId())));
    }

    @GetMapping("/api/farmers/enquiries")
    public ResponseEntity<ApiResponse<List<OrderDtos.EnquiryResponse>>> getFarmerEnquiries(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getFarmerEnquiries(user.userId())));
    }

    @PatchMapping("/api/enquiries/{id}/status")
    public ResponseEntity<ApiResponse<OrderDtos.EnquiryResponse>> updateEnquiryStatus(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody OrderDtos.EnquiryStatusRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Enquiry updated.", orderService.updateEnquiryStatus(user.userId(), id, req)));
    }

    @PostMapping("/api/orders")
    public ResponseEntity<ApiResponse<OrderDtos.OrderResponse>> createOrder(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody OrderDtos.CreateOrderRequest req
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Pickup order placed directly with the farmer.", orderService.createOrder(user.userId(), req)));
    }

    @GetMapping("/api/customers/orders")
    public ResponseEntity<ApiResponse<List<OrderDtos.OrderResponse>>> getCustomerOrders(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getCustomerOrders(user.userId())));
    }

    @GetMapping("/api/farmers/orders")
    public ResponseEntity<ApiResponse<List<OrderDtos.OrderResponse>>> getFarmerOrders(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getFarmerOrders(user.userId())));
    }

    @PatchMapping("/api/orders/{id}/status")
    public ResponseEntity<ApiResponse<OrderDtos.OrderResponse>> updateOrderStatus(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody OrderDtos.OrderStatusRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Order status updated.",
                orderService.updateOrderStatus(user.userId(), user.role(), id, req)
        ));
    }
}
