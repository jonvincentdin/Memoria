package com.csit321g1.lukydizy.memoria.revisions;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionDto.RestoreRevisionRequest;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionDto.RestoreRevisionResponse;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionDto.RevisionListResponse;

@RestController
@RequestMapping("/api/revisions")
public class ResourceRevisionController {

    private final ResourceRevisionService service;

    public ResourceRevisionController(ResourceRevisionService service) {
        this.service = service;
    }

    /** Lists saved revision snapshots for an owned note or reviewer, newest first. */
    @GetMapping
    public RevisionListResponse list(
        @RequestParam("resourceType") String resourceType,
        @RequestParam("resourceId") String resourceId
    ) {
        return service.list(resourceType, resourceId);
    }

    /** Restores a saved revision snapshot onto its owned note or reviewer. */
    @PostMapping
    public RestoreRevisionResponse restore(@Valid @RequestBody RestoreRevisionRequest request) {
        return service.restore(request.revisionId());
    }
}
