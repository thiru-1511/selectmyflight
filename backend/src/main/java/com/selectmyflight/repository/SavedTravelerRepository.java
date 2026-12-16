package com.selectmyflight.repository;

import com.selectmyflight.model.SavedTraveler;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SavedTravelerRepository extends JpaRepository<SavedTraveler, Long> {
    List<SavedTraveler> findByUserEmailIgnoreCaseOrderByCreatedAtDesc(String userEmail);
}
