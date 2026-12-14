
package brecho_tc_backend.controller;

import brecho_tc_backend.dto.LoginRequest;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;

    public AuthController(
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository) {

        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest requisicao,
            HttpServletRequest request,
            HttpServletResponse response) {

        if (requisicao.getUsuario() == null ||
                requisicao.getSenha() == null ||
                requisicao.getUsuario().isBlank() ||
                requisicao.getSenha().isBlank()) {

            return ResponseEntity.badRequest()
                    .body(Map.of("erro", "Informe usuário e senha."));
        }

        try {
            Authentication autenticacao =
                    authenticationManager.authenticate(
                            new UsernamePasswordAuthenticationToken(
                                    requisicao.getUsuario(),
                                    requisicao.getSenha()
                            )
                    );

            SecurityContext contexto =
                    SecurityContextHolder.createEmptyContext();

            contexto.setAuthentication(autenticacao);

            SecurityContextHolder.setContext(contexto);

            securityContextRepository.saveContext(
                    contexto,
                    request,
                    response
            );

            return ResponseEntity.ok(
                    Map.of("usuario", autenticacao.getName())
            );

        } catch (AuthenticationException erro) {

            SecurityContextHolder.clearContext();

            return ResponseEntity.status(401)
                    .body(Map.of("erro", "Usuário ou senha inválidos."));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> usuarioAtual(Authentication autenticacao) {

        return ResponseEntity.ok(
                Map.of("usuario", autenticacao.getName())
        );
    }
}
