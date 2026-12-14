package com.edo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.edo.model.User;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    Optional<User> findByUserCode(Integer userCode);

    boolean existsByUserCode(Integer userCode);
}
