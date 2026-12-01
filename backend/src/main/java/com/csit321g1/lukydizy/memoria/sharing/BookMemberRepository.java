package com.csit321g1.lukydizy.memoria.sharing;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BookMemberRepository extends JpaRepository<BookMemberEntity, String> {
    List<BookMemberEntity> findByBookIdOrderByCreatedAtAsc(String bookId);
    Optional<BookMemberEntity> findByBookIdAndUserId(String bookId, String userId);
    Optional<BookMemberEntity> findByIdAndBookId(String id, String bookId);
    List<BookMemberEntity> findByUserIdOrderByCreatedAtDesc(String userId);
    void deleteByOwnerId(String ownerId);
    void deleteByUserId(String userId);
    void deleteByBookId(String bookId);
}
