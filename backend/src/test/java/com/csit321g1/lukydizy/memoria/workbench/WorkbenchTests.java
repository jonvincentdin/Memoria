package com.csit321g1.lukydizy.memoria.workbench;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;
@SpringBootTest @AutoConfigureMockMvc @ActiveProfiles("test")
class WorkbenchTests {
    @Autowired MockMvc mvc; @Autowired ObjectMapper mapper;
    @Test void isolatesOwnedDocumentsAndIgnoresSpoofedOwnerAndId() throws Exception {
        String response = mvc.perform(post("/api/workbench/diagram").with(user("workbench-owner")).with(csrf()).contentType("application/json").content("{\"title\":\"Biology\",\"id\":\"spoofed\",\"ownerId\":\"intruder\"}" )).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String id = mapper.readTree(response).get("id").asString();
        mvc.perform(get("/api/workbench/diagram").with(user("workbench-intruder"))).andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mvc.perform(put("/api/workbench/diagram/"+id).with(user("workbench-intruder")).with(csrf()).contentType("application/json").content("{\"title\":\"Changed\"}")).andExpect(status().isNotFound());
        mvc.perform(delete("/api/workbench/diagram/"+id).with(user("workbench-intruder")).with(csrf())).andExpect(status().isNotFound());
        mvc.perform(get("/api/workbench/diagram").with(user("workbench-owner"))).andExpect(jsonPath("$[0].title").value("Biology"));
        mvc.perform(delete("/api/workbench/diagram/"+id).with(user("workbench-owner")).with(csrf())).andExpect(status().isNoContent());
    }
    @Test void enforcesAuthCsrfAndSupportedKinds() throws Exception {
        mvc.perform(get("/api/workbench/userSettings")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/workbench/tag").with(user("workbench-owner")).contentType("application/json").content("{}")).andExpect(status().isForbidden());
        mvc.perform(get("/api/workbench/secrets").with(user("workbench-owner"))).andExpect(status().isBadRequest());
        mvc.perform(post("/api/workbench/aiConnection").with(user("workbench-owner")).with(csrf()).contentType("application/json").content("{}")).andExpect(status().isBadRequest());
    }
}
