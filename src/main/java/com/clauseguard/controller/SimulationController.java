package com.clauseguard.controller;

import com.clauseguard.model.SimulationEntity;
import com.clauseguard.repository.SimulationRepository;
import com.clauseguard.service.FinancialSimulatorService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/simulations")
@RequiredArgsConstructor
public class SimulationController {

    private final FinancialSimulatorService simulatorService;
    private final SimulationRepository simulationRepository;
    private final ObjectMapper objectMapper;

    @PostMapping
    @SuppressWarnings("unchecked")
    public ResponseEntity<SimulationEntity> runSimulation(@RequestBody Map<String, Object> body) throws Exception {
        String documentId = String.valueOf(body.getOrDefault("document_id", "doc-health-01"));
        String scenarioType = String.valueOf(body.getOrDefault("scenario_type", "health_insurance"));
        Map<String, Object> inputParams = body.get("input_params") instanceof Map<?, ?> m
                ? (Map<String, Object>) m
                : Map.of();

        Map<String, Object> outputResults = simulatorService.simulate(scenarioType, inputParams);

        SimulationEntity sim = SimulationEntity.builder()
                .id("sim-" + UUID.randomUUID().toString().substring(0, 8))
                .documentId(documentId)
                .scenarioType(scenarioType)
                .inputParams(objectMapper.writeValueAsString(inputParams))
                .outputResults(objectMapper.writeValueAsString(outputResults))
                .createdAt(Instant.now().toString())
                .build();

        return ResponseEntity.ok(simulationRepository.save(sim));
    }
}
