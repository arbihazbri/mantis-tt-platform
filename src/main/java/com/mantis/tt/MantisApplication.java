package com.mantis.tt;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

@SpringBootApplication
@ComponentScan(basePackages = {"com.mantis.tt"})
public class MantisApplication {

    public static void main(String[] args) {
        SpringApplication.run(MantisApplication.class, args);
    }
}