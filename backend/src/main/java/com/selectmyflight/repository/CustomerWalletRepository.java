package com.selectmyflight.repository;

import com.selectmyflight.model.CustomerWallet;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CustomerWalletRepository extends JpaRepository<CustomerWallet, Long> {
    Optional<CustomerWallet> findByEmailIgnoreCase(String email);
    Optional<CustomerWallet> findByReferralCodeIgnoreCase(String referralCode);
}
