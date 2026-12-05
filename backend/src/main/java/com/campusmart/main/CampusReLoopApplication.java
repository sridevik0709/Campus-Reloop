package com.campusmart.main;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

/**
 * Spring Boot Web Application Entrypoint for Campus ReLoop.
 * Scans all com.campusmart.* modules, JPA entities, and Spring Data repositories.
 */
@SpringBootApplication(scanBasePackages = "com.campusmart")
@EntityScan(basePackages = "com.campusmart")
@EnableJpaRepositories(basePackages = "com.campusmart.repository")
public class CampusReLoopApplication {

    public static void main(String[] args) {
        SpringApplication.run(CampusReLoopApplication.class, args);
    }
}
