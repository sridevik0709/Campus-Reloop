package com.campusmart.repository;

import com.campusmart.deal.TransactionEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface TransactionRepository extends JpaRepository<TransactionEntity, Long> {
    List<TransactionEntity> findTop10ByBuyerIdOrSellerIdOrderByCreatedAtDesc(Long buyerId, Long sellerId);
    List<TransactionEntity> findAllByOrderByCreatedAtDesc();

    @Query("SELECT COALESCE(SUM(t.savings), 0) FROM TransactionEntity t")
    Double sumTotalSavings();
}
