package com.csit321g1.lukydizy.memoria.workbench;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface WorkbenchRepository extends JpaRepository<WorkbenchRecord, String> {
    List<WorkbenchRecord> findByOwnerIdAndKindOrderByUpdatedAtDesc(String ownerId, String kind);
    Optional<WorkbenchRecord> findByIdAndOwnerIdAndKind(String id, String ownerId, String kind);
    void deleteByOwnerId(String ownerId);
}
