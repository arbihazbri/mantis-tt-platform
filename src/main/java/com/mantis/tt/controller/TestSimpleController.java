package com.mantis.tt.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.context.annotation.Profile;

@RestController
@Profile("dev")
public class TestSimpleController {

    @GetMapping("/api/test/simple")
    public ResponseEntity<String> testGet() {
        return ResponseEntity.ok("Test GET works!");
    }

    @PostMapping("/api/test/simple")
    public ResponseEntity<String> testPost(@RequestBody String body) {
        return ResponseEntity.ok("Test POST works! Body: " + body);
    }
}