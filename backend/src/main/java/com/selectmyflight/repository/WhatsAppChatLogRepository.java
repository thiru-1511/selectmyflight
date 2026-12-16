package com.selectmyflight.repository;

import com.selectmyflight.model.WhatsAppChatLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WhatsAppChatLogRepository extends JpaRepository<WhatsAppChatLog, Long> {
    List<WhatsAppChatLog> findAllByOrderByCreatedAtDesc();
}
