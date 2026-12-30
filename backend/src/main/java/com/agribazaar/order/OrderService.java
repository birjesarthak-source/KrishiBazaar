package com.agribazaar.order;

import com.agribazaar.analytics.CropDemand;
import com.agribazaar.analytics.CropDemandRepository;
import com.agribazaar.common.BadRequestException;
import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.common.UnauthorizedActionException;
import com.agribazaar.crop.CropListing;
import com.agribazaar.crop.CropListingRepository;
import com.agribazaar.customer.Customer;
import com.agribazaar.customer.CustomerRepository;
import com.agribazaar.farmer.Farmer;
import com.agribazaar.farmer.FarmerRepository;
import com.agribazaar.order.dto.OrderDtos;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

/**
 * Coordinates direct customer enquiries and farm-pickup orders without online payment gateways.
 * Updates CropDemand records on real customer activity so Analytics reflects actual demand.
 */
@Service
public class OrderService {

    private static final Set<String> VALID_ENQUIRY_STATUSES = Set.of("PENDING", "ACCEPTED", "REJECTED", "CLOSED");
    private static final Set<String> VALID_ORDER_STATUSES = Set.of("PENDING", "CONFIRMED", "READY_FOR_PICKUP", "COMPLETED", "CANCELLED");

    private final EnquiryRepository enquiryRepository;
    private final OrderRepository orderRepository;
    private final CropListingRepository listingRepository;
    private final CustomerRepository customerRepository;
    private final FarmerRepository farmerRepository;
    private final CropDemandRepository demandRepository;

    public OrderService(
            EnquiryRepository enquiryRepository,
            OrderRepository orderRepository,
            CropListingRepository listingRepository,
            CustomerRepository customerRepository,
            FarmerRepository farmerRepository,
            CropDemandRepository demandRepository
    ) {
        this.enquiryRepository = enquiryRepository;
        this.orderRepository = orderRepository;
        this.listingRepository = listingRepository;
        this.customerRepository = customerRepository;
        this.farmerRepository = farmerRepository;
        this.demandRepository = demandRepository;
    }

    @Transactional
    public OrderDtos.EnquiryResponse createEnquiry(Long customerUserId, OrderDtos.CreateEnquiryRequest req) {
        Customer customer = customerRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new BadRequestException("Only registered customers can send enquiries."));
        CropListing listing = listingRepository.findById(req.getCropListingId())
                .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));

        Enquiry e = new Enquiry();
        e.setCustomer(customer);
        e.setFarmer(listing.getFarmer());
        e.setCropListing(listing);
        e.setRequestedQuantity(req.getRequestedQuantity());
        e.setOfferedPricePerUnit(req.getOfferedPricePerUnit());
        e.setMessage(req.getMessage().trim());
        e.setStatus("PENDING");
        e = enquiryRepository.save(e);

        recordDemandSignal(listing.getCropName(), listing.getFarmer().getState(), 1, BigDecimal.ZERO);
        return toEnquiryDto(e);
    }

    public List<OrderDtos.EnquiryResponse> getCustomerEnquiries(Long customerUserId) {
        Customer customer = customerRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        return enquiryRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId())
                .stream().map(this::toEnquiryDto).toList();
    }

    public List<OrderDtos.EnquiryResponse> getFarmerEnquiries(Long farmerUserId) {
        Farmer farmer = farmerRepository.findByUserId(farmerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found."));
        return enquiryRepository.findByFarmerIdOrderByCreatedAtDesc(farmer.getId())
                .stream().map(this::toEnquiryDto).toList();
    }

    @Transactional
    public OrderDtos.EnquiryResponse updateEnquiryStatus(Long farmerUserId, Long enquiryId, OrderDtos.EnquiryStatusRequest req) {
        Farmer farmer = farmerRepository.findByUserId(farmerUserId)
                .orElseThrow(() -> new UnauthorizedActionException("Only farmers can respond to enquiries."));
        Enquiry enquiry = enquiryRepository.findById(enquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));
        if (!enquiry.getFarmer().getId().equals(farmer.getId())) {
            throw new UnauthorizedActionException("You can only respond to your own enquiries.");
        }
        String nextStatus = req.getStatus().trim().toUpperCase();
        if (!VALID_ENQUIRY_STATUSES.contains(nextStatus)) {
            throw new BadRequestException("Invalid enquiry status.");
        }
        enquiry.setStatus(nextStatus);
        if (req.getFarmerReply() != null) {
            enquiry.setFarmerReply(req.getFarmerReply().trim());
        }
        Enquiry saved = enquiryRepository.save(enquiry);
        if ("ACCEPTED".equals(nextStatus)) {
            createPickupOrderFromEnquiry(saved);
        }
        return toEnquiryDto(saved);
    }

    /**
     * Converts an accepted enquiry into a Pickup Order (idempotently).
     * Stock is deducted only when the farmer marks the pickup as COMPLETED.
     */
    @Transactional
    public Order createPickupOrderFromEnquiry(Enquiry enquiry) {
        String marker = "Enquiry #" + enquiry.getId();
        List<Order> existingOrders = orderRepository.findByFarmerIdOrderByCreatedAtDesc(enquiry.getFarmer().getId());
        for (Order existing : existingOrders) {
            String notes = existing.getPickupNotes();
            if (notes != null && (notes.equals(marker) || notes.startsWith(marker + " ") || notes.startsWith(marker + ":"))) {
                return existing;
            }
        }

        CropListing listing = enquiry.getCropListing();
        BigDecimal agreedPrice = enquiry.getOfferedPricePerUnit() != null
                && enquiry.getOfferedPricePerUnit().compareTo(BigDecimal.ZERO) > 0
                ? enquiry.getOfferedPricePerUnit()
                : listing.getPricePerUnit();
        BigDecimal qty = enquiry.getRequestedQuantity();
        BigDecimal total = agreedPrice.multiply(qty);

        Customer customer = enquiry.getCustomer();
        String address = (customer.getAddress() != null && !customer.getAddress().isBlank())
                ? customer.getAddress().trim()
                : (listing.getPickupAddress() != null && !listing.getPickupAddress().isBlank()
                        ? listing.getPickupAddress().trim()
                        : customer.getDistrict() + ", " + customer.getState());

        Order order = new Order();
        order.setCustomer(customer);
        order.setFarmer(enquiry.getFarmer());
        order.setTotalAmount(total);
        order.setDeliveryAddress(address);
        String reply = enquiry.getFarmerReply() != null ? enquiry.getFarmerReply().trim() : "";
        order.setPickupNotes(reply.isEmpty() ? marker : marker + " - " + reply);
        order.setStatus("READY_FOR_PICKUP");

        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setCropListing(listing);
        item.setQuantity(qty);
        item.setUnitPrice(agreedPrice);
        item.setSubtotal(total);
        order.getItems().add(item);

        return orderRepository.save(order);
    }

    @Transactional
    public OrderDtos.OrderResponse createOrder(Long customerUserId, OrderDtos.CreateOrderRequest req) {
        Customer customer = customerRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new BadRequestException("Only registered customers can place pickup orders."));
        CropListing listing = listingRepository.findById(req.getCropListingId())
                .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));
        if (!"AVAILABLE".equalsIgnoreCase(listing.getStatus())) {
            throw new BadRequestException("This crop listing is no longer available.");
        }
        if (req.getQuantity().compareTo(listing.getQuantityAvailable()) > 0) {
            throw new BadRequestException("Requested quantity exceeds available stock (" + listing.getQuantityAvailable() + " " + listing.getUnit() + ").");
        }

        BigDecimal subtotal = listing.getPricePerUnit().multiply(req.getQuantity());
        Order order = new Order();
        order.setCustomer(customer);
        order.setFarmer(listing.getFarmer());
        order.setTotalAmount(subtotal);
        order.setDeliveryAddress(req.getDeliveryAddress().trim());
        order.setPickupNotes(req.getPickupNotes() != null ? req.getPickupNotes().trim() : "");
        order.setStatus("PENDING");

        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setCropListing(listing);
        item.setQuantity(req.getQuantity());
        item.setUnitPrice(listing.getPricePerUnit());
        item.setSubtotal(subtotal);
        order.getItems().add(item);

        // Stock is deducted only when the farmer marks the pickup as COMPLETED.
        order = orderRepository.save(order);
        return toOrderDto(order);
    }

    public List<OrderDtos.OrderResponse> getCustomerOrders(Long customerUserId) {
        Customer customer = customerRepository.findByUserId(customerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found."));
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId())
                .stream().map(this::toOrderDto).toList();
    }

    public List<OrderDtos.OrderResponse> getFarmerOrders(Long farmerUserId) {
        Farmer farmer = farmerRepository.findByUserId(farmerUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found."));
        return orderRepository.findByFarmerIdOrderByCreatedAtDesc(farmer.getId())
                .stream().map(this::toOrderDto).toList();
    }

    @Transactional
    public OrderDtos.OrderResponse updateOrderStatus(Long actorUserId, String actorRole, Long orderId, OrderDtos.OrderStatusRequest req) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found."));

        String nextStatus = req.getStatus().trim().toUpperCase();
        if (!VALID_ORDER_STATUSES.contains(nextStatus)) {
            throw new BadRequestException("Invalid order status.");
        }

        if ("CUSTOMER".equalsIgnoreCase(actorRole)) {
            Customer customer = customerRepository.findByUserId(actorUserId)
                    .orElseThrow(() -> new UnauthorizedActionException("Customer account required."));
            if (!order.getCustomer().getId().equals(customer.getId())) {
                throw new UnauthorizedActionException("You can only cancel your own orders.");
            }
            if (!"CANCELLED".equals(nextStatus) || !"PENDING".equalsIgnoreCase(order.getStatus())) {
                throw new BadRequestException("Customers can only cancel orders while status is PENDING.");
            }
        } else {
            Farmer farmer = farmerRepository.findByUserId(actorUserId)
                    .orElseThrow(() -> new UnauthorizedActionException("Farmer account required."));
            if (!order.getFarmer().getId().equals(farmer.getId())) {
                throw new UnauthorizedActionException("You can only update orders for your crops.");
            }
        }

        String previousStatus = order.getStatus();
        if ("COMPLETED".equalsIgnoreCase(previousStatus) && !"COMPLETED".equals(nextStatus)) {
            throw new BadRequestException("A completed pickup order cannot be changed.");
        }
        order.setStatus(nextStatus);

        if ("COMPLETED".equals(nextStatus) && !"COMPLETED".equalsIgnoreCase(previousStatus)) {
            for (OrderItem item : order.getItems()) {
                CropListing listing = item.getCropListing();
                BigDecimal remaining = listing.getQuantityAvailable().subtract(item.getQuantity());
                if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
                    listing.setQuantityAvailable(BigDecimal.ZERO);
                    listing.setStatus("SOLD");
                } else {
                    listing.setQuantityAvailable(remaining);
                }
                listingRepository.save(listing);
                recordDemandSignal(listing.getCropName(), listing.getFarmer().getState(), 0, item.getQuantity());
            }
        }

        return toOrderDto(orderRepository.save(order));
    }

    private void recordDemandSignal(String cropName, String state, long enquiryDelta, BigDecimal qtyDelta) {
        try {
            CropDemand demand = demandRepository
                    .findFirstByCropNameIgnoreCaseAndStateIgnoreCase(cropName, state)
                    .orElseGet(() -> {
                        CropDemand d = new CropDemand();
                        d.setCropName(cropName);
                        d.setState(state);
                        d.setPeriodLabel("Current Cycle");
                        d.setEstimatedBaseline(false);
                        return d;
                    });
            demand.setEnquiryCount(demand.getEnquiryCount() + enquiryDelta);
            demand.setOrderQuantityTotal(demand.getOrderQuantityTotal().add(qtyDelta));
            demandRepository.save(demand);
        } catch (Exception ignored) {
        }
    }

    private OrderDtos.EnquiryResponse toEnquiryDto(Enquiry e) {
        return new OrderDtos.EnquiryResponse(
                e.getId(),
                e.getCropListing().getId(),
                e.getCropListing().getCropName(),
                e.getCropListing().getUnit(),
                e.getCropListing().getPricePerUnit(),
                e.getCustomer().getId(),
                e.getCustomer().getUser().getFullName(),
                e.getCustomer().getUser().getMobileNumber(),
                e.getFarmer().getId(),
                e.getFarmer().getUser().getFullName(),
                e.getFarmer().getUser().getMobileNumber(),
                e.getRequestedQuantity(),
                e.getOfferedPricePerUnit(),
                e.getMessage(),
                e.getStatus(),
                e.getFarmerReply(),
                e.getCreatedAt()
        );
    }

    private OrderDtos.OrderResponse toOrderDto(Order o) {
        List<OrderDtos.OrderItemDto> itemDtos = o.getItems().stream()
                .map(i -> new OrderDtos.OrderItemDto(
                        i.getCropListing().getId(),
                        i.getCropListing().getCropName(),
                        i.getCropListing().getUnit(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getSubtotal()
                ))
                .toList();

        Farmer f = o.getFarmer();
        return new OrderDtos.OrderResponse(
                o.getId(),
                o.getCustomer().getId(),
                o.getCustomer().getUser().getFullName(),
                o.getCustomer().getUser().getMobileNumber(),
                f.getId(),
                f.getUser().getFullName(),
                f.getUser().getMobileNumber(),
                f.getDistrict() + ", " + f.getState(),
                o.getTotalAmount(),
                o.getDeliveryAddress(),
                o.getPickupNotes(),
                o.getStatus(),
                itemDtos,
                o.getCreatedAt()
        );
    }
}
