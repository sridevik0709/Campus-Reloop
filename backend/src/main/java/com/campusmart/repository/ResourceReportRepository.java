package com.campusmart.repository;

import com.campusmart.resource.ResourceReportEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResourceReportRepository extends JpaRepository<ResourceReportEntity, Long> {
    List<ResourceReportEntity> findAllByOrderByCreatedAtDesc();
    long countByResourceIdAndStatus(Long resourceId, String status);
    boolean existsByReporterIdAndResourceIdAndStatus(Long reporterId, Long resourceId, String status);
    void deleteByResourceId(Long resourceId);
}
