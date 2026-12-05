package com.campusmart.repository;

import com.campusmart.item.ItemEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<ItemEntity, Long> {

    /**
     * Acquires a pessimistic database row lock during concurrent purchase/bid operations
     * to guarantee that sold items cannot suffer duplicate concurrent sales.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM ItemEntity i WHERE i.id = :id")
    Optional<ItemEntity> findByIdForUpdate(@Param("id") Long id);

    List<ItemEntity> findBySellerIdOrderByCreatedAtDesc(Long sellerId);

    List<ItemEntity> findByAvailabilityStatusOrderByCreatedAtDesc(String availabilityStatus);

    long countBySellerId(Long sellerId);

    long countBySellerIdAndAvailabilityStatus(Long sellerId, String availabilityStatus);

    long countByAvailabilityStatus(String availabilityStatus);

    long countByAvailabilityStatusIn(List<String> statuses);

    boolean existsByDepartmentIgnoreCase(String department);
}
