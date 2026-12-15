package com.edo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.edo.repository.DocumentRepository;
import com.edo.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.Filter;

@SpringBootTest
class DocumentControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter springSecurityFilterChain;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DocumentRepository documentRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(springSecurityFilterChain)
                .build();
        documentRepository.deleteAll();
        userRepository.deleteAll();
    }

    @AfterEach
    void cleanDocuments() {
        documentRepository.deleteAll();
    }

    @Test
    void createAndListDocuments() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        String recipientToken = register("recipient", "recipient@example.com", "RECIPIENT");

        create(senderToken, "My document", userCode("recipient"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("My document"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.senderUsername").value("sender"))
                .andExpect(jsonPath("$.recipientUsername").value("recipient"))
                .andExpect(jsonPath("$.fileName").value("doc.txt"));

        mockMvc.perform(get("/api/documents/outgoing").header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].status").value("PENDING"));

        mockMvc.perform(get("/api/documents/incoming").header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("My document"));

        mockMvc.perform(get("/api/documents/incoming").header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void createWithoutFile() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        register("recipient", "recipient@example.com", "RECIPIENT");

        mockMvc.perform(multipart("/api/documents")
                        .param("title", "No file")
                        .param("recipientCode", userCode("recipient").toString())
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("No file"))
                .andExpect(jsonPath("$.fileName").isEmpty());
    }

    @Test
    void reviewApprove() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        String recipientToken = register("recipient", "recipient@example.com", "RECIPIENT");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(patch("/api/documents/{id}/review", id)
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"APPROVE"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(patch("/api/documents/{id}/review", id)
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"APPROVE"}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Документ не ожидает согласования"));
    }

    @Test
    void reviewRequestRevisionAndUpdate() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        String recipientToken = register("recipient", "recipient@example.com", "RECIPIENT");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(patch("/api/documents/{id}/review", id)
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"REQUEST_REVISION","comment":"fix it"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REVISION"))
                .andExpect(jsonPath("$.reviewComment").value("fix it"));

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/documents/{id}", id)
                        .file(new MockMultipartFile("file", "new.txt", "text/plain", "new".getBytes()))
                        .param("title", "Fixed")
                        .param("description", "new description")
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Fixed"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.fileName").value("new.txt"))
                .andExpect(jsonPath("$.reviewComment").isEmpty());
    }

    @Test
    void reviewRejectNeedsComment() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        String recipientToken = register("recipient", "recipient@example.com", "RECIPIENT");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(patch("/api/documents/{id}/review", id)
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"REJECT"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Для возврата на доработку или отклонения нужен комментарий"));

        mockMvc.perform(patch("/api/documents/{id}/review", id)
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"REJECT","comment":"wrong docs"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.reviewComment").value("wrong docs"));
    }

    @Test
    void reviewBySenderIsForbidden() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        register("recipient", "recipient@example.com", "RECIPIENT");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(patch("/api/documents/{id}/review", id)
                        .header("Authorization", "Bearer " + senderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"action":"APPROVE"}
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Только получатель может вынести решение по документу"));
    }

    @Test
    void createErrors() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");

        mockMvc.perform(multipart("/api/documents")
                        .param("title", "Self")
                        .param("recipientCode", userCode("sender").toString())
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Нельзя отправить документ самому себе"));

        mockMvc.perform(multipart("/api/documents")
                        .param("title", "Lost")
                        .param("recipientCode", "111111111")
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Получатель с кодом 111111111 не найден"));
    }

    @Test
    void updateErrors() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        String recipientToken = register("recipient", "recipient@example.com", "RECIPIENT");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/documents/{id}", id)
                        .param("title", "Changed")
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Редактировать можно только черновик или документ на доработке"));

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/documents/{id}", id)
                        .param("title", "Changed")
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Только отправитель может редактировать документ"));

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/documents/{id}", 999999999L)
                        .param("title", "Changed")
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Документ не найден"));
    }

    @Test
    void reviewWithoutAction() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        String recipientToken = register("recipient", "recipient@example.com", "RECIPIENT");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(patch("/api/documents/{id}/review", id)
                        .header("Authorization", "Bearer " + recipientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.action").exists());
    }

    @Test
    void participantCanViewAndDownloadDocument() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        String recipientToken = register("recipient", "recipient@example.com", "RECIPIENT");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(get("/api/documents/{id}", id)
                        .header("Authorization", "Bearer " + recipientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Doc"))
                .andExpect(jsonPath("$.status").value("PENDING"));

        mockMvc.perform(get("/api/documents/{id}/download", id)
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isOk())
                .andExpect(header().exists("Content-Disposition"))
                .andExpect(content().string("hello"));
    }

    @Test
    void strangerCannotViewDocument() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        register("recipient", "recipient@example.com", "RECIPIENT");
        String otherToken = register("other", "other@example.com", "SENDER");
        Long id = createDocument(senderToken, "Doc", userCode("recipient"));

        mockMvc.perform(get("/api/documents/{id}", id)
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Нет доступа к документу"));

        mockMvc.perform(get("/api/documents/{id}/download", id)
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void downloadWithoutFileReturns404() throws Exception {
        String senderToken = register("sender", "sender@example.com", "SENDER");
        register("recipient", "recipient@example.com", "RECIPIENT");

        MvcResult result = mockMvc.perform(multipart("/api/documents")
                        .param("title", "No file")
                        .param("recipientCode", userCode("recipient").toString())
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isOk())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");

        mockMvc.perform(get("/api/documents/{id}/download", id.longValue())
                        .header("Authorization", "Bearer " + senderToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("У документа нет файла"));
    }

    private String register(String username, String email, String role) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","email":"%s","password":"secret123","role":"%s"}
                                """.formatted(username, email, role)))
                .andExpect(status().isCreated())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private Integer userCode(String username) {
        return userRepository.findByUsername(username).orElseThrow().getUserCode();
    }

    private ResultActions create(String token, String title, Integer recipientCode) throws Exception {
        return mockMvc.perform(multipart("/api/documents")
                .file(new MockMultipartFile("file", "doc.txt", "text/plain", "hello".getBytes()))
                .param("title", title)
                .param("description", "description")
                .param("recipientCode", recipientCode.toString())
                .header("Authorization", "Bearer " + token));
    }

    private Long createDocument(String token, String title, Integer recipientCode) throws Exception {
        MvcResult result = create(token, title, recipientCode)
                .andExpect(status().isOk())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }
}
