
package brecho_tc_backend.service;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import java.util.Locale;

@Service
public class ImagemService {

    private final Path diretorio = Path.of(
            System.getProperty("user.dir"),
            "backend",
            "uploads",
            "produtos"
    );

    public String salvar(MultipartFile arquivo) throws IOException {

        if (arquivo == null || arquivo.isEmpty()) {
            throw new RuntimeException("Selecione uma imagem.");
        }

        if (arquivo.getSize() > 5 * 1024 * 1024) {
            throw new RuntimeException("A imagem deve ter no máximo 5 MB.");
        }

        String nomeOriginal = arquivo.getOriginalFilename();

        if (nomeOriginal == null || !nomeOriginal.contains(".")) {
            throw new RuntimeException("Arquivo sem extensão válida.");
        }

        String extensao = nomeOriginal.substring(
                nomeOriginal.lastIndexOf(".")
        ).toLowerCase(Locale.ROOT);

        if (!extensao.equals(".jpg")
                && !extensao.equals(".jpeg")
                && !extensao.equals(".png")
                && !extensao.equals(".webp")) {
            throw new RuntimeException(
                    "Formato inválido. Use JPG, PNG ou WEBP."
            );
        }

        Files.createDirectories(diretorio);

        String nomeArquivo = UUID.randomUUID() + extensao;

        Path destino = diretorio.resolve(nomeArquivo);

        arquivo.transferTo(destino);

        return "/uploads/produtos/" + nomeArquivo;
    }
}
