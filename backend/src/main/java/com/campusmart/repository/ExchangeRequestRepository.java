package com.campusmart.repository;

import com.campusmart.exchange.ExchangeRequestEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExchangeRequestRepository extends JpaRepository<ExchangeRequestEntity, Long> {
    List<ExchangeRequestEntity> findAllByOrderByCreatedAtDesc();
    List<ExchangeRequestEntity> findByRequesterIdOrOwnerIdOrderByCreatedAtDesc(Long requesterId, Long ownerId);
    long countByStatusIgnoreCase(String status);
}
