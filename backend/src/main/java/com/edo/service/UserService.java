package com.edo.service;

import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.edo.config.JwtService;
import com.edo.dto.AuthRequest;
import com.edo.dto.AuthResponse;
import com.edo.dto.RegisterRequest;
import com.edo.model.Role;
import com.edo.model.User;
import com.edo.repository.UserRepository;

@Service
public class UserService {

    private static final int MIN_USER_CODE = 100_000_000;
    private static final int MAX_USER_CODE = 1_000_000_000;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Пользователь с таким именем уже есть");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Пользователь с таким email уже есть");
        }

        User user = new User();
        user.setUsername(request.getUsername().trim());
        user.setEmail(request.getEmail().trim().toLowerCase(Locale.ROOT));
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(parseRole(request.getRole()));
        user.setUserCode(generateUserCode());
        userRepository.save(user);

        return buildResponse(user);
    }

    public AuthResponse login(AuthRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Неверное имя пользователя или пароль"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Неверное имя пользователя или пароль");
        }

        return buildResponse(user);
    }

    private AuthResponse buildResponse(User user) {
        AuthResponse response = new AuthResponse();
        response.setToken(jwtService.generateToken(user.getUsername(), user.getRole().name()));
        response.setUsername(user.getUsername());
        response.setRole(user.getRole().name());
        response.setUserCode(user.getUserCode());
        return response;
    }

    private Role parseRole(String role) {
        if (role == null || role.isBlank()) {
            return Role.ROLE_SENDER;
        }

        String name = role.trim().toUpperCase(Locale.ROOT);
        if (!name.startsWith("ROLE_")) {
            name = "ROLE_" + name;
        }

        try {
            return Role.valueOf(name);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Неизвестная роль: " + role);
        }
    }

    private Integer generateUserCode() {
        int code;
        do {
            code = ThreadLocalRandom.current().nextInt(MIN_USER_CODE, MAX_USER_CODE);
        } while (userRepository.existsByUserCode(code));
        return code;
    }
}
