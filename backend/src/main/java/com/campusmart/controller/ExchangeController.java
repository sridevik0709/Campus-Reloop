package com.campusmart.controller;

import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.service.AuthService;
import com.campusmart.service.ExchangeService;
import com.campusmart.user.UserEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exchanges")
public class ExchangeController {

    private final ExchangeService exchangeService;
    private final AuthService authService;

    public ExchangeController(ExchangeService exchangeService, AuthService authService) {
        this.exchangeService = exchangeService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<ExchangeService.ExchangeOverviewDTO> listExchanges(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity user = authService.optionalUser(authHeader);
        return ResponseEntity.ok(exchangeService.getExchangeOverview(user));
    }

    @PostMapping
    public ResponseEntity<ExchangeService.ExchangeRequestDTO> proposeExchange(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody CreateExchangeRequest request
    ) throws ItemAlreadySoldException {
        UserEntity requester = authService.requireUser(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED).body(
                exchangeService.createExchangeRequest(
                        requester, request.requestedItemId(), request.offeredItemId(), request.message()
                )
        );
    }

    @PostMapping("/{id:\\d+}/accept")
    public ResponseEntity<ExchangeService.ExchangeRequestDTO> acceptExchange(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) throws ItemAlreadySoldException {
        UserEntity owner = authService.requireUser(authHeader);
        return ResponseEntity.ok(exchangeService.acceptExchange(owner, id));
    }

    @PostMapping("/{id:\\d+}/reject")
    public ResponseEntity<ExchangeService.ExchangeRequestDTO> rejectExchange(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(exchangeService.rejectExchange(user, id));
    }

    public record CreateExchangeRequest(
            @NotNull Long requestedItemId,
            @NotNull Long offeredItemId,
            String message
    ) {}
}
