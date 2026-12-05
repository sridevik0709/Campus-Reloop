package com.campusmart.repository;

import com.campusmart.user.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {
    Optional<UserEntity> findByEmailIgnoreCase(String email);
    Optional<UserEntity> findByUsnIgnoreCase(String usn);
    List<UserEntity> findByDepartmentIgnoreCase(String department);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByUsnIgnoreCase(String usn);
    boolean existsByDepartmentIgnoreCase(String department);
    boolean existsByRoleIgnoreCase(String role);
}
