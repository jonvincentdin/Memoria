package com.csit321g1.lukydizy.memoria.workbench;

import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceNotFoundException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.core.type.TypeReference;

@RestController @RequestMapping("/api/workbench")
public class WorkbenchController {
    private static final Set<String> WRITABLE = Set.of("userSettings", "resourceMeta", "tag", "diagram", "shareCollection", "studySession", "quizDraft", "attemptDetail", "resourceRevision");
    private static final Set<String> EMPTY = Set.of("resourceShare", "resourceInvite", "publicResourceLink", "shareCollectionMember", "shareCollectionItem", "shareFeedback", "workspace", "notification", "integrationConnection", "aiConnection", "activeSession", "bookProgress", "shareCollectionProgress");
    private final WorkbenchRepository records;
    private final ObjectMapper mapper;
    public WorkbenchController(WorkbenchRepository records, ObjectMapper mapper) { this.records = records; this.mapper = mapper; }
    private void check(String kind) { if (!WRITABLE.contains(kind) && !EMPTY.contains(kind)) throw new InvalidRequestException("Unsupported document kind."); }
    private WorkbenchRecord owned(String kind, String id) { check(kind); return records.findByIdAndOwnerIdAndKind(id, CurrentUser.id(), kind).orElseThrow(() -> new ResourceNotFoundException("Document not found.")); }
    private String json(Map<String,Object> input) {
        Map<String,Object> safe = new LinkedHashMap<>(input);
        safe.remove("id"); safe.remove("ownerId"); safe.remove("userId"); safe.remove("createdAt"); safe.remove("updatedAt");
        String content = mapper.writeValueAsString(safe);
        if (content.length() > 500_000) throw new InvalidRequestException("Document is too large.");
        return content;
    }
    private Map<String,Object> response(WorkbenchRecord record) {
        Map<String,Object> data = mapper.readValue(record.getContent(), new TypeReference<Map<String,Object>>() {});
        data.put("id", record.getId()); data.put("createdAt", record.getCreatedAt()); data.put("updatedAt", record.getUpdatedAt());
        return data;
    }
    @GetMapping("/{kind}") @Transactional(readOnly = true)
    public List<Map<String,Object>> list(@PathVariable String kind) { check(kind); return records.findByOwnerIdAndKindOrderByUpdatedAtDesc(CurrentUser.id(), kind).stream().map(this::response).toList(); }
    @PostMapping("/{kind}") @ResponseStatus(HttpStatus.CREATED) @Transactional
    public Map<String,Object> create(@PathVariable String kind, @RequestBody Map<String,Object> input) {
        check(kind); if (!WRITABLE.contains(kind)) throw new InvalidRequestException("This feature is not configured.");
        return response(records.save(new WorkbenchRecord(CurrentUser.id(),kind,json(input))));
    }
    @PutMapping("/{kind}/{id}") @Transactional
    public Map<String,Object> update(@PathVariable String kind, @PathVariable String id, @RequestBody Map<String,Object> input) { WorkbenchRecord record = owned(kind,id); record.update(json(input)); return response(records.save(record)); }
    @DeleteMapping("/{kind}/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) @Transactional
    public void delete(@PathVariable String kind, @PathVariable String id) { records.delete(owned(kind,id)); }
}
