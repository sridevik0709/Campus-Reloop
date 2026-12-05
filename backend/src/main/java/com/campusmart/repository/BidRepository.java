package com.campusmart.repository;

import com.campusmart.bidding.BidEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BidRepository extends JpaRepository<BidEntity, Long> {
    List<BidEntity> findByItemIdOrderByBidAmountDescCreatedAtDesc(Long itemId);
    Optional<BidEntity> findTopByItemIdOrderByBidAmountDesc(Long itemId);
    long countByBidderIdAndStatus(Long bidderId, String status);
    List<BidEntity> findByStatusOrderByCreatedAtDesc(String status);
}
