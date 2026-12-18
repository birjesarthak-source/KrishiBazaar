package com.agribazaar.order;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Order> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    long countByStatus(String status);
}
