package brecho_tc_backend.service;

import brecho_tc_backend.dto.VendaRequest;
import brecho_tc_backend.model.Produto;
import brecho_tc_backend.model.Venda;
import brecho_tc_backend.repository.ProdutoRepository;
import brecho_tc_backend.repository.VendaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class VendaService {

    private final VendaRepository vendaRepository;
    private final ProdutoRepository produtoRepository;

    public VendaService(
            VendaRepository vendaRepository,
            ProdutoRepository produtoRepository) {
        this.vendaRepository = vendaRepository;
        this.produtoRepository = produtoRepository;
    }

    @Transactional
    public Venda registrar(VendaRequest requisicao) {
        if (requisicao.getProdutoId() == null) {
            throw new IllegalArgumentException("Selecione um produto.");
        }

        if (requisicao.getQuantidade() == null || requisicao.getQuantidade() <= 0) {
            throw new IllegalArgumentException("A quantidade vendida deve ser maior que zero.");
        }

        Produto produto = produtoRepository.findById(requisicao.getProdutoId())
                .orElseThrow(() -> new IllegalArgumentException("Produto não encontrado."));

        if (produto.getQuantidade() == null || produto.getQuantidade() < requisicao.getQuantidade()) {
            throw new IllegalArgumentException("Estoque insuficiente para realizar essa venda.");
        }

        if (produto.getPreco() == null || produto.getPreco() <= 0) {
            throw new IllegalArgumentException("O produto não possui um preço válido.");
        }

        BigDecimal valorUnitario = BigDecimal.valueOf(produto.getPreco());
        BigDecimal valorTotal = valorUnitario.multiply(
                BigDecimal.valueOf(requisicao.getQuantidade())
        );

        produto.setQuantidade(produto.getQuantidade() - requisicao.getQuantidade());
        produtoRepository.save(produto);

        Venda venda = new Venda();
        venda.setProduto(produto);
        venda.setQuantidade(requisicao.getQuantidade());
        venda.setValorUnitario(valorUnitario);
        venda.setValorTotal(valorTotal);
        venda.setDataVenda(java.time.LocalDateTime.now());

        return vendaRepository.save(venda);
    }

    public List<Venda> listarTodas() {
        return vendaRepository.findAllByOrderByDataVendaDesc();
    }
}
