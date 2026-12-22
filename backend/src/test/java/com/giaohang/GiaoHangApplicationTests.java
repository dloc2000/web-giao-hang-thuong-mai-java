package com.giaohang;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class GiaoHangApplicationTests {

    @Test
    void contextLoads() {
        // Verifies Spring application context starts cleanly when DB is configured.
    }
}
