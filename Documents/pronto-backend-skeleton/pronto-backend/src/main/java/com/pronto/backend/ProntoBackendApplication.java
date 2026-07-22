package com.pronto.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point for the Pronto backend.
 *
 * Mentor note: this class should stay this small, forever. If you ever feel
 * the urge to add logic here, it almost certainly belongs in a service,
 * config class, or scheduler instead - see Part 3 of the docs for why.
 */
@SpringBootApplication
public class ProntoBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(ProntoBackendApplication.class, args);
    }

}
