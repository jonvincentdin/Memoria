package com.csit321g1.lukydizy.memoria.workspaces;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.workspaces.WorkspaceService.WorkspaceException;

@RestController
@RequestMapping("/api/workspaces")
public class WorkspaceController {

    public record CreateRequest(String title) {}

    private final WorkspaceService workspaces;

    public WorkspaceController(WorkspaceService workspaces) { this.workspaces = workspaces; }

    @GetMapping
    public Map<String, List<Map<String, Object>>> list() { return Map.of("workspaces", workspaces.list(CurrentUser.id())); }

    @PostMapping
    public ResponseEntity<Map<String, String>> create(@RequestBody CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", workspaces.create(CurrentUser.id(), request.title())));
    }

    /** Polled every few seconds; answers 304 when nothing changed since the client's version. */
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> read(@PathVariable String id, @RequestHeader(value = "If-None-Match", required = false) String known) {
        Map<String, Object> data = workspaces.read(CurrentUser.id(), id, known);
        if (data == null) return ResponseEntity.status(HttpStatus.NOT_MODIFIED).cacheControl(CacheControl.noStore()).build();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).eTag("\"" + data.get("version") + "\"").body(data);
    }

    @PatchMapping("/{id}")
    public Map<String, Object> change(@PathVariable String id, @RequestBody WorkspaceService.Action action) {
        return workspaces.change(CurrentUser.id(), id, action);
    }

    @DeleteMapping("/{id}")
    public Map<String, Boolean> delete(@PathVariable String id) {
        workspaces.delete(CurrentUser.id(), id);
        return Map.of("ok", true);
    }

    @ExceptionHandler(WorkspaceException.class)
    public ResponseEntity<Map<String, Object>> handle(WorkspaceException exception) {
        Map<String, Object> body = new LinkedHashMap<>(exception.details);
        body.put("error", exception.getMessage());
        return ResponseEntity.status(exception.status).cacheControl(CacheControl.noStore()).body(body);
    }
}
