package com.csit321g1.lukydizy.memoria.revisions;

import java.util.List;

import jakarta.validation.constraints.NotBlank;

public final class ResourceRevisionDto {

    private ResourceRevisionDto() {
    }

    public record RevisionSnapshot(String title, String description, String content) {
    }

    public record RevisionItem(String id, String createdAt, RevisionSnapshot snapshot) {
    }

    public record RevisionListResponse(List<RevisionItem> revisions) {
    }

    public record RestoreRevisionRequest(@NotBlank(message = "Revision ID is required.") String revisionId) {
    }

    public record RestoreRevisionResponse(
        String resourceType,
        String resourceId,
        String title,
        String content
    ) {
    }
}
