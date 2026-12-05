package com.campusmart.repository;

import com.campusmart.exchange.ExchangeCreditEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ExchangeCreditRepository extends JpaRepository<ExchangeCreditEntity, Long> {
    @Query("SELECT COALESCE(SUM(c.creditsDelta), 0) FROM ExchangeCreditEntity c WHERE c.user.id = :userId")
    Integer getBalanceByUserId(@Param("userId") Long userId);

    List<ExchangeCreditEntity> findByUserIdOrderByCreatedAtDesc(Long userId);
}
