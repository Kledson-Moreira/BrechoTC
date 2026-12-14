
package brecho_tc_backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

@Configuration
public class ImagemConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        Path pastaImagens = Path.of(
                System.getProperty("user.dir"),
                "backend",
                "uploads",
                "produtos"
        ).toAbsolutePath().normalize();

        String caminho = pastaImagens.toUri().toString();

        registry.addResourceHandler("/uploads/produtos/**")
                .addResourceLocations(caminho);
    }
}
