package com.agribazaar.voice;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.config.AuthenticatedUser;
import com.agribazaar.voice.dto.AssistantDtos;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/assistant")
public class AssistantController {

    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    @PostMapping("/command")
    public ResponseEntity<ApiResponse<AssistantDtos.AssistantCommandResponse>> executeCommand(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody AssistantDtos.AssistantCommandRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Processed", assistantService.handleCommand(user, request)));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<AssistantDtos.ConversationTurnDto>>> getHistory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) String conversationId
    ) {
        if (user == null) {
            return ResponseEntity.ok(ApiResponse.ok(List.of()));
        }
        return ResponseEntity.ok(ApiResponse.ok(assistantService.getHistory(user, conversationId)));
    }
}
