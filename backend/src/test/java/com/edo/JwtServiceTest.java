package com.edo;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.edo.config.JwtService;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static final String SECRET_KEY = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
    }

    @Test
    void generateToken_returnsThreePartJwt() {
        String token = jwtService.generateToken("alice", "ROLE_SENDER");

        assertThat(token).isNotBlank();
        assertThat(token.split("\\.")).hasSize(3);
    }

    @Test
    void generateToken_differentUsersProduceDifferentTokens() {
        String alice = jwtService.generateToken("alice", "ROLE_SENDER");
        String bob = jwtService.generateToken("bob", "ROLE_SENDER");

        assertThat(alice).isNotEqualTo(bob);
    }

    @Test
    void generateToken_differentRolesProduceDifferentTokens() {
        String sender = jwtService.generateToken("alice", "ROLE_SENDER");
        String admin = jwtService.generateToken("alice", "ROLE_ADMIN");

        assertThat(sender).isNotEqualTo(admin);
    }

    @Test
    void extractUsername_returnsSubject() {
        String token = jwtService.generateToken("alice", "ROLE_SENDER");

        assertThat(jwtService.extractUsername(token)).isEqualTo("alice");
    }

    @Test
    void claims_containRole() {
        String token = jwtService.generateToken("alice", "ROLE_SENDER");

        Claims claims = jwtService.extractClaim(token, c -> c);

        assertThat(claims.get("role", String.class)).isEqualTo("ROLE_SENDER");
    }

    @Test
    void claims_containSubjectAndExpiration() {
        String token = jwtService.generateToken("alice", "ROLE_SENDER");

        Claims claims = jwtService.extractClaim(token, c -> c);

        assertThat(claims.getSubject()).isEqualTo("alice");
        assertThat(claims.getExpiration()).isAfter(new Date());
    }

    @Test
    void validateToken_validTokenAndUsername_returnsTrue() {
        String token = jwtService.generateToken("alice", "ROLE_SENDER");

        assertThat(jwtService.validateToken(token, "alice")).isTrue();
    }

    @Test
    void validateToken_wrongUsername_returnsFalse() {
        String token = jwtService.generateToken("alice", "ROLE_SENDER");

        assertThat(jwtService.validateToken(token, "bob")).isFalse();
    }

    @Test
    void extractUsername_malformedToken_throws() {
        assertThatThrownBy(() -> jwtService.extractUsername("not.a.jwt"))
                .isInstanceOf(MalformedJwtException.class);
    }

    @Test
    void extractUsername_emptyToken_throws() {
        assertThatThrownBy(() -> jwtService.extractUsername(""))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void extractUsername_wrongSignature_throws() {
        SecretKey foreignKey = Keys.hmacShaKeyFor(
                (SECRET_KEY + "-different").getBytes(StandardCharsets.UTF_8));
        String foreignToken = Jwts.builder()
                .subject("alice")
                .claim("role", "ROLE_SENDER")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(foreignKey)
                .compact();

        assertThatThrownBy(() -> jwtService.extractUsername(foreignToken))
                .isInstanceOf(SignatureException.class);
    }

    @Test
    void extractUsername_expiredToken_throws() {
        String expired = buildToken("alice", "ROLE_SENDER",
                new Date(System.currentTimeMillis() - 200_000),
                new Date(System.currentTimeMillis() - 100_000));

        assertThatThrownBy(() -> jwtService.extractUsername(expired))
                .isInstanceOf(ExpiredJwtException.class);
    }

    private String buildToken(String subject, String role, Date issuedAt, Date expiration) {
        SecretKey key = Keys.hmacShaKeyFor(SECRET_KEY.getBytes(StandardCharsets.UTF_8));
        return Jwts.builder()
                .subject(subject)
                .claim("role", role)
                .issuedAt(issuedAt)
                .expiration(expiration)
                .signWith(key)
                .compact();
    }
}
