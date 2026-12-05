package com.campusmart.repository;

import com.campusmart.resource.AcademicResourceEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AcademicResourceRepository extends JpaRepository<AcademicResourceEntity, Long> {
    List<AcademicResourceEntity> findAllByOrderByCreatedAtDesc();
    List<AcademicResourceEntity> findByUploaderIdOrderByCreatedAtDesc(Long uploaderId);
    boolean existsByDepartmentIgnoreCase(String department);
}
