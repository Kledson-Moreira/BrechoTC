package brecho_tc_backend.controller;

import brecho_tc_backend.dto.VendaRequest;
import brecho_tc_backend.model.Venda;
import brecho_tc_backend.service.VendaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/vendas")
@CrossOrigin(
        origins = "http://localhost:5173",
        allowCredentials = "true"
)
public class VendaController {

    private final VendaService vendaService;

    public VendaController(VendaService vendaService) {
        this.vendaService = vendaService;
    }

    @PostMapping
    public ResponseEntity<?> registrar(@RequestBody VendaRequest requisicao) {
        try {
            Venda venda = vendaService.registrar(requisicao);
            return ResponseEntity.ok(venda);
        } catch (IllegalArgumentException erro) {
            Map<String, String> resposta = new HashMap<>();
            resposta.put("erro", erro.getMessage());
            return ResponseEntity.badRequest().body(resposta);
        }
    }

    @GetMapping
    public ResponseEntity<List<Venda>> listarTodas() {
        return ResponseEntity.ok(vendaService.listarTodas());
    }
}
