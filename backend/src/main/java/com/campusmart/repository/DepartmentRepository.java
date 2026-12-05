package com.campusmart.repository;

import com.campusmart.department.DepartmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<DepartmentEntity, Long> {
    Optional<DepartmentEntity> findByCodeIgnoreCase(String code);
    Optional<DepartmentEntity> findByNameIgnoreCase(String name);
    boolean existsByCodeIgnoreCase(String code);
    boolean existsByNameIgnoreCase(String name);
    List<DepartmentEntity> findByActiveTrueOrderByNameAsc();
    List<DepartmentEntity> findAllByOrderByActiveDescNameAsc();
}
