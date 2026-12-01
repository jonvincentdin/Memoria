package com.csit321g1.lukydizy.memoria.sharing;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ResourceShareRepository extends JpaRepository<ResourceShareEntity, String> {
    List<ResourceShareEntity> findByResourceTypeAndResourceIdOrderByCreatedAtAsc(String resourceType, String resourceId);
    Optional<ResourceShareEntity> findByResourceTypeAndResourceIdAndGranteeId(String resourceType, String resourceId, String granteeId);
    boolean existsByResourceTypeAndResourceIdAndGranteeIdAndPermissionIn(String resourceType, String resourceId, String granteeId, Collection<String> permissions);
    List<ResourceShareEntity> findByGranteeIdOrderByCreatedAtDesc(String granteeId);
    void deleteByOwnerId(String ownerId);
    void deleteByGranteeId(String granteeId);
    void deleteByResourceTypeAndResourceId(String resourceType, String resourceId);

    /** True when the user was granted VIEW or EDIT (edit=false), or EDIT (edit=true). */
    default boolean hasAccess(String resourceType, String resourceId, String userId, boolean edit) {
        return existsByResourceTypeAndResourceIdAndGranteeIdAndPermissionIn(resourceType, resourceId, userId, edit ? List.of("EDIT") : List.of("VIEW", "EDIT"));
    }
}
