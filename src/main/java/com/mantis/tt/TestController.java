package com.mantis.tt;

import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.annotation.security.PermitAll;

@RestController
@RequestMapping("/test")
@PermitAll
@Hidden
public class TestController {

    @GetMapping("/hello")
    public String hello() {
        return "Hello Mantis TT! L'app fonctionne! 🚀";
    }
}