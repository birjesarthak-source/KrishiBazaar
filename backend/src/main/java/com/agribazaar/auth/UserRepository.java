package com.agribazaar.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByMobileNumber(String mobileNumber);
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findBySupabaseUserId(String supabaseUserId);
    boolean existsByMobileNumber(String mobileNumber);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsBySupabaseUserId(String supabaseUserId);
    long countByRole(UserRole role);
}
