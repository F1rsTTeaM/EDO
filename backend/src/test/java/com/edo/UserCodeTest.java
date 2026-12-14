package com.edo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.edo.repository.UserRepository;

import jakarta.servlet.Filter;

@SpringBootTest
class UserCodeTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private UserRepository userRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(springSecurityFilterChain)
                .build();
        userRepository.deleteAll();
    }

    @Test
    void registerGivesUniqueNineDigitCode() throws Exception {
        register("alice", "alice@example.com");
        register("bob", "bob@example.com");

        Integer aliceCode = userRepository.findByUsername("alice").orElseThrow().getUserCode();
        Integer bobCode = userRepository.findByUsername("bob").orElseThrow().getUserCode();

        assertThat(aliceCode).isNotNull().isBetween(100_000_000, 999_999_999);
        assertThat(bobCode).isNotNull().isBetween(100_000_000, 999_999_999);
        assertThat(aliceCode).isNotEqualTo(bobCode);
    }

    @Test
    void loginDoesNotChangeUserCode() throws Exception {
        register("alice", "alice@example.com");
        Integer before = userRepository.findByUsername("alice").orElseThrow().getUserCode();

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"username":"alice","password":"secret123"}
                        """))
                .andExpect(status().isOk());

        Integer after = userRepository.findByUsername("alice").orElseThrow().getUserCode();
        assertThat(after).isEqualTo(before);
    }

    private void register(String username, String email) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"username":"%s","email":"%s","password":"secret123","role":"SENDER"}
                        """.formatted(username, email)))
                .andExpect(status().isCreated());
    }
}
