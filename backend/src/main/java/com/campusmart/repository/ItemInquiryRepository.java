package com.campusmart.repository;

import com.campusmart.item.ItemInquiryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ItemInquiryRepository extends JpaRepository<ItemInquiryEntity, Long> {
    List<ItemInquiryEntity> findByItemIdOrderByCreatedAtDesc(Long itemId);
    List<ItemInquiryEntity> findBySenderIdOrRecipientIdOrderByCreatedAtDesc(Long senderId, Long recipientId);
}
