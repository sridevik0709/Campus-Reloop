package com.campusmart.repository;

import com.campusmart.lab.LabManualEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LabManualRepository extends JpaRepository<LabManualEntity, Long> {
    List<LabManualEntity> findAllByOrderByDepartmentAscSemesterAscLabNameAscExperimentNumberAsc();
    List<LabManualEntity> findByUploaderIdOrderByCreatedAtDesc(Long uploaderId);
    boolean existsByDepartmentIgnoreCase(String department);
}
