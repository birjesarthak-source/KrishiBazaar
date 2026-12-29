package com.agribazaar;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Entry point for the KrishiBazaar Spring Boot application.
 * Combines Farmer, Customer, Marketplace, Order, Analytics, and Voice modules
 * into one modular backend connected to MySQL.
 */
@SpringBootApplication
@EnableScheduling
public class KrishiBazaarApplication {
    public static void main(String[] args) {
        SpringApplication.run(KrishiBazaarApplication.class, args);
    }
}
