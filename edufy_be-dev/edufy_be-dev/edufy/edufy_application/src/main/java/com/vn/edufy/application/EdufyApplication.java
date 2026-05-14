package com.vn.edufy.application;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ComponentScan(basePackages = "com.vn.*")
public class EdufyApplication {
    public static void main(String[] args) {
        SpringApplication.run(EdufyApplication.class, args);
    }
}
