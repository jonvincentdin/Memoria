package com.csit321g1.lukydizy.memoria.sharing;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BookShareRepository extends JpaRepository<BookShareEntity, String> {
    Optional<BookShareEntity> findByBookId(String bookId);
    Optional<BookShareEntity> findBySlug(String slug);
    void deleteByOwnerId(String ownerId);
}
