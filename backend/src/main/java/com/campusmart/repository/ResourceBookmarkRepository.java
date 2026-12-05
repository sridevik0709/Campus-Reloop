package com.campusmart.repository;

import com.campusmart.resource.ResourceBookmarkEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResourceBookmarkRepository extends JpaRepository<ResourceBookmarkEntity, Long> {
    Optional<ResourceBookmarkEntity> findByUserIdAndResourceId(Long userId, Long resourceId);
    List<ResourceBookmarkEntity> findByUserIdOrderByCreatedAtDesc(Long userId);
    boolean existsByUserIdAndResourceId(Long userId, Long resourceId);
    long countByResourceId(Long resourceId);
    void deleteByResourceId(Long resourceId);
}
