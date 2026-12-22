package com.giaohang;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class GiaoHangApplication {

    public static void main(String[] args) {
        SpringApplication.run(GiaoHangApplication.class, args);
    }
}
