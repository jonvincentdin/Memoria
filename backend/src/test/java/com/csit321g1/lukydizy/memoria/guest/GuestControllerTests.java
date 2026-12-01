package com.csit321g1.lukydizy.memoria.guest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.csit321g1.lukydizy.memoria.notes.NoteRepository;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GuestControllerTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private NoteRepository notes;

    @BeforeEach
    void setUp() {
        jdbc.update("DELETE FROM notes");
    }

    @Test
    void unauthenticatedGuestCanExtractTextAndJsonWithoutPersistingToDatabase() throws Exception {
        MockMultipartFile txtFile = new MockMultipartFile(
            "file",
            "biology-notes.txt",
            "text/plain",
            "Mitochondria are the powerhouse of the cell.".getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/guest/extract").file(txtFile).with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("biology-notes"))
            .andExpect(jsonPath("$.text").value("Mitochondria are the powerhouse of the cell."));

        MockMultipartFile jsonFile = new MockMultipartFile(
            "file",
            "export.json",
            "application/json",
            "{\"title\":\"Cell Biology\",\"content\":\"# Cells\\nEukaryotes have a nucleus.\"}".getBytes(StandardCharsets.UTF_8)
        );

        mockMvc.perform(multipart("/api/guest/extract").file(jsonFile).with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Cell Biology"))
            .andExpect(jsonPath("$.text").value("# Cells\nEukaryotes have a nucleus."));

        assertEquals(0, notes.count());
    }

    @Test
    void guestExtractRejectsUnsupportedFileTypes() throws Exception {
        MockMultipartFile badFile = new MockMultipartFile(
            "file",
            "photo.png",
            "image/png",
            new byte[] { 1, 2, 3, 4 }
        );

        mockMvc.perform(multipart("/api/guest/extract").file(badFile).with(csrf()))
            .andExpect(status().isBadRequest());

        assertEquals(0, notes.count());
    }
}
