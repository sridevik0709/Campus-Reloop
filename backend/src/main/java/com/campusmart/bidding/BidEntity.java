package com.campusmart.bidding;

import com.campusmart.item.ItemEntity;
import com.campusmart.user.UserEntity;
import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * JPA Entity mapped to 'bids'.
 */
@Entity
@Table(name = "bids")
public class BidEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "item_id", nullable = false)
    private ItemEntity item;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "bidder_id", nullable = false)
    private UserEntity bidder;

    @Column(name = "bid_amount", nullable = false)
    private Double bidAmount;

    @Column(nullable = false, length = 30)
    private String status = "ACTIVE"; // ACTIVE, OUTBID, ACCEPTED, REJECTED

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null || status.isBlank()) {
            status = "ACTIVE";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public ItemEntity getItem() { return item; }
    public void setItem(ItemEntity item) { this.item = item; }

    public UserEntity getBidder() { return bidder; }
    public void setBidder(UserEntity bidder) { this.bidder = bidder; }

    public Double getBidAmount() { return bidAmount; }
    public void setBidAmount(Double bidAmount) { this.bidAmount = bidAmount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
