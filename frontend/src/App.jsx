import { useEffect, useState, useRef } from 'react'
import './App.css'

const API = 'http://localhost:8080/api/produtos'
const API_VENDAS = 'http://localhost:8080/api/vendas'
const API_AUTH = 'http://localhost:8080/api/auth'

function App() {
    const [produtos, setProdutos] = useState([])
    const [carregando, setCarregando] = useState(true)
    const [erro, setErro] = useState('')
    const [telaAdmin, setTelaAdmin] = useState(false)

    const [autenticado, setAutenticado] = useState(false)
    const [verificandoSessao, setVerificandoSessao] = useState(true)
    const [usuario, setUsuario] = useState('')
    const [senha, setSenha] = useState('')
    const [erroLogin, setErroLogin] = useState('')
    const [entrando, setEntrando] = useState(false)

    const [nome, setNome] = useState('')
    const [tamanho, setTamanho] = useState('')
    const [preco, setPreco] = useState('')
    const [quantidade, setQuantidade] = useState('')
    const [imagem, setImagem] = useState(null)
    const [chaveCampoImagem, setChaveCampoImagem] = useState(0)

    const [produtoEditando, setProdutoEditando] = useState(null)
    const [salvando, setSalvando] = useState(false)
    const [mensagem, setMensagem] = useState('')
    const [erroFormulario, setErroFormulario] = useState('')

    const formularioRef = useRef(null)

    const [vendas, setVendas] = useState([])
    const [carregandoVendas, setCarregandoVendas] = useState(false)
    const [produtoVendaId, setProdutoVendaId] = useState('')
    const [quantidadeVenda, setQuantidadeVenda] = useState('1')
    const [registrandoVenda, setRegistrandoVenda] = useState(false)
    const [mensagemVenda, setMensagemVenda] = useState('')
    const [erroVenda, setErroVenda] = useState('')

    const produtoSelecionado = produtos.find(
        (produto) => produto.id === Number(produtoVendaId)
    )

    const faturamentoTotal = vendas.reduce(
        (total, venda) => total + Number(venda.valorTotal || 0),
        0
    )

    const quantidadeProdutos = produtos.length

    const estoqueDisponivel = produtos.reduce(
        (total, produto) => total + Number(produto.quantidade || 0),
        0
    )

    const ultimasVendas = [...vendas]
        .sort((a, b) => new Date(b.dataVenda) - new Date(a.dataVenda))
        .slice(0, 5)

    function formatarMoeda(valor) {
        return Number(valor || 0).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        })
    }

    async function carregarProdutos() {
        setCarregando(true)

        try {
            const resposta = await fetch(API)

            if (!resposta.ok) {
                throw new Error('Não foi possível carregar os produtos.')
            }

            const dados = await resposta.json()
            setProdutos(dados)
            setErro('')
        } catch {
            setErro('Não foi possível carregar os produtos. Verifique se o backend está funcionando.')
        } finally {
            setCarregando(false)
        }
    }

    async function carregarVendas() {
        setCarregandoVendas(true)

        try {
            const resposta = await fetch(API_VENDAS, {
                credentials: 'include'
            })

            if (resposta.status === 401 || resposta.status === 403) {
                setAutenticado(false)
                setVendas([])
                throw new Error('Sua sessão expirou. Entre novamente.')
            }

            if (!resposta.ok) {
                throw new Error('Não foi possível carregar o histórico de vendas.')
            }

            const dados = await resposta.json()
            setVendas(dados)
            setErroVenda('')
        } catch (erro) {
            setErroVenda(erro.message || 'Não foi possível carregar o histórico de vendas.')
        } finally {
            setCarregandoVendas(false)
        }
    }

    async function registrarVenda(evento) {
        evento.preventDefault()
        setMensagemVenda('')
        setErroVenda('')

        const quantidade = Number(quantidadeVenda)

        if (!produtoSelecionado) {
            setErroVenda('Selecione um produto.')
            return
        }

        if (!Number.isInteger(quantidade) || quantidade <= 0) {
            setErroVenda('Informe uma quantidade válida.')
            return
        }

        if (quantidade > produtoSelecionado.quantidade) {
            setErroVenda('A quantidade informada é maior que o estoque disponível.')
            return
        }

        setRegistrandoVenda(true)

        try {
            const resposta = await fetch(API_VENDAS, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    produtoId: produtoSelecionado.id,
                    quantidade: quantidade
                })
            })

            if (resposta.status === 401 || resposta.status === 403) {
                setAutenticado(false)
                throw new Error('Sua sessão expirou. Entre novamente.')
            }

            if (!resposta.ok) {
                let mensagemErro = 'Não foi possível registrar a venda.'

                try {
                    const dadosErro = await resposta.json()

                    if (dadosErro.erro) {
                        mensagemErro = dadosErro.erro
                    } else if (dadosErro.message) {
                        mensagemErro = dadosErro.message
                    }
                } catch {
                    // Mantém a mensagem padrão quando a resposta não contém JSON.
                }

                throw new Error(mensagemErro)
            }

            setMensagemVenda('Venda registrada com sucesso!')
            setQuantidadeVenda('1')

            await carregarProdutos()
            await carregarVendas()

        } catch (erro) {
            setErroVenda(erro.message)
        } finally {
            setRegistrandoVenda(false)
        }
    }

    useEffect(() => {
        carregarProdutos()
    }, [])

    useEffect(() => {
        async function verificarSessao() {
            try {
                const resposta = await fetch(`${API_AUTH}/me`, {
                    credentials: 'include'
                })

                if (!resposta.ok) {
                    throw new Error('Sessão não encontrada.')
                }

                const dados = await resposta.json()

                setAutenticado(true)
                setUsuario(dados.usuario)

            } catch {
                setAutenticado(false)
            } finally {
                setVerificandoSessao(false)
            }
        }

        verificarSessao()
    }, [])

    useEffect(() => {
        if (telaAdmin && autenticado) {
            carregarVendas()
        }
    }, [telaAdmin, autenticado])

    function limparFormulario() {
        setNome('')
        setTamanho('')
        setPreco('')
        setQuantidade('')
        setImagem(null)
        setProdutoEditando(null)
        setChaveCampoImagem((chaveAtual) => chaveAtual + 1)
    }

    function editarProduto(produto) {
        setProdutoEditando(produto)
        setNome(produto.nome)
        setTamanho(produto.tamanho)
        setPreco(produto.preco)
        setQuantidade(produto.quantidade)
        setImagem(null)
        setMensagem('')
        setErroFormulario('')
        setChaveCampoImagem((chaveAtual) => chaveAtual + 1)

        setTimeout(() => {
            formularioRef.current?.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            })
        }, 100)
    }

    async function cadastrarOuAtualizar(evento) {
        evento.preventDefault()

        setSalvando(true)
        setMensagem('')
        setErroFormulario('')

        try {
            const dadosProduto = {
                nome: nome,
                tamanho: tamanho,
                preco: Number(preco),
                quantidade: Number(quantidade)
            }

            const editando = produtoEditando !== null

            const resposta = await fetch(
                editando ? `${API}/${produtoEditando.id}` : API,
                {
                    method: editando ? 'PUT' : 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(dadosProduto)
                }
            )

            if (resposta.status === 401 || resposta.status === 403) {
                setAutenticado(false)
                throw new Error('Sua sessão expirou. Entre novamente.')
            }

            if (!resposta.ok) {
                throw new Error('Não foi possível salvar o produto.')
            }

            const produtoSalvo = await resposta.json()

            if (imagem) {
                const dadosImagem = new FormData()
                dadosImagem.append('arquivo', imagem)

                const respostaImagem = await fetch(
                    `${API}/${produtoSalvo.id}/imagem`,
                    {
                        method: 'POST',
                        credentials: 'include',
                        body: dadosImagem
                    }
                )

                if (respostaImagem.status === 401 || respostaImagem.status === 403) {
                    setAutenticado(false)
                    throw new Error('Sua sessão expirou. Entre novamente.')
                }

                if (!respostaImagem.ok) {
                    throw new Error('Os dados foram salvos, mas houve um problema ao enviar a imagem.')
                }
            }

            limparFormulario()

            setMensagem(
                editando
                    ? 'Produto atualizado com sucesso!'
                    : 'Produto cadastrado com sucesso!'
            )

            await carregarProdutos()

        } catch (erro) {
            setErroFormulario(erro.message)
            await carregarProdutos()
        } finally {
            setSalvando(false)
        }
    }

    async function excluirProduto(id) {
        const confirmar = window.confirm(
            'Tem certeza de que deseja excluir este produto?'
        )

        if (!confirmar) {
            return
        }

        setMensagem('')
        setErroFormulario('')

        try {
            const resposta = await fetch(`${API}/${id}`, {
                method: 'DELETE',
                credentials: 'include'
            })

            if (resposta.status === 401 || resposta.status === 403) {
                setAutenticado(false)
                throw new Error('Sua sessão expirou. Entre novamente.')
            }

            if (!resposta.ok) {
                throw new Error('Não foi possível excluir o produto.')
            }

            if (produtoEditando?.id === id) {
                limparFormulario()
            }

            setMensagem('Produto excluído com sucesso!')
            await carregarProdutos()

        } catch (erro) {
            setErroFormulario(erro.message)
        }
    }

    async function fazerLogin(evento) {
        evento.preventDefault()

        setErroLogin('')
        setEntrando(true)

        try {
            const resposta = await fetch(`${API_AUTH}/login`, {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    usuario: usuario,
                    senha: senha
                })
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(dados.erro || 'Não foi possível entrar.')
            }

            setAutenticado(true)
            setUsuario(dados.usuario)
            setSenha('')
            setErroLogin('')

        } catch (erro) {
            setErroLogin(erro.message)
        } finally {
            setEntrando(false)
        }
    }

    async function fazerLogout() {
        try {
            await fetch(`${API_AUTH}/logout`, {
                method: 'POST',
                credentials: 'include'
            })
        } finally {
            setAutenticado(false)
            setTelaAdmin(false)
            setSenha('')
            setUsuario('')
            setVendas([])
            limparFormulario()
        }
    }

    return (
        <div className="pagina" translate="no">

            <header className="cabecalho">
                <a
                    href="#inicio"
                    className="marca"
                    onClick={() => setTelaAdmin(false)}
                >
                    <img src="/logo-brecho-tc.png" alt="Logo Brechó TC" />
                    <span className="nome-marca">BRECHÓ TC</span>
                </a>

                <p className="frase-cabecalho">Peças únicas, novas histórias.</p>

                <nav>
                    <a href="#inicio" onClick={() => setTelaAdmin(false)}>
                        <span>Início</span>
                    </a>

                    <a href="#produtos" onClick={() => setTelaAdmin(false)}>
                        <span>Produtos</span>
                    </a>

                    <a href="#sobre" onClick={() => setTelaAdmin(false)}>
                        <span>Sobre</span>
                    </a>

                    <button
                        className="botao-admin"
                        onClick={() => {
                            setTelaAdmin(true)
                            setMensagem('')
                            setErroFormulario('')
                            setErroLogin('')
                        }}
                    >
                        <span>Área administrativa</span>
                    </button>
                </nav>
            </header>

            {telaAdmin ? (

                verificandoSessao ? (

                    <main className="administracao">
                        <p>Verificando acesso...</p>
                    </main>

                ) : !autenticado ? (

                    <main className="administracao">
                        <section
                            className="formulario-produto"
                            style={{
                                maxWidth: '430px',
                                margin: '70px auto',
                                padding: '30px'
                            }}
                        >
                            <span className="subtitulo">ACESSO RESTRITO</span>

                            <h1>Login administrativo</h1>

                            <p>
                                Entre com suas credenciais para acessar o
                                gerenciamento do Brechó TC.
                            </p>

                            <form onSubmit={fazerLogin}>
                                <div className="campo">
                                    <label htmlFor="usuario">Usuário</label>

                                    <input
                                        id="usuario"
                                        type="text"
                                        value={usuario}
                                        onChange={(evento) =>
                                            setUsuario(evento.target.value)
                                        }
                                        required
                                    />
                                </div>

                                <div className="campo">
                                    <label htmlFor="senha">Senha</label>

                                    <input
                                        id="senha"
                                        type="password"
                                        value={senha}
                                        onChange={(evento) =>
                                            setSenha(evento.target.value)
                                        }
                                        required
                                    />
                                </div>

                                {erroLogin && (
                                    <p className="mensagem-erro">
                                        <span>{erroLogin}</span>
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    className="botao-salvar"
                                    disabled={entrando}
                                >
                                    <span>
                                        {entrando ? 'Entrando...' : 'Entrar'}
                                    </span>
                                </button>
                            </form>

                            <button
                                className="botao-voltar"
                                onClick={() => setTelaAdmin(false)}
                            >
                                <span>Voltar para o início</span>
                            </button>
                        </section>
                    </main>

                ) : (

                    <main className="administracao">
                        <span className="subtitulo">GERENCIAMENTO</span>

                        <h1>Área administrativa</h1>

                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '12px',
                            marginBottom: '20px'
                        }}>
                            <span>Administrador: {usuario}</span>

                            <button
                                className="botao-voltar"
                                onClick={fazerLogout}
                            >
                                <span>Sair da área administrativa</span>
                            </button>
                        </div>

                        <p className="descricao-admin">
                            <span>
                                Gerencie os produtos cadastrados no Brechó TC.
                            </span>
                        </p>

                        <section style={{
                            margin: '30px 0 42px',
                            padding: '26px',
                            background: '#ffffff',
                            border: '1px solid #e8e1d8',
                            borderRadius: '16px',
                            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)'
                        }}>
                            <h2 style={{ marginBottom: '16px' }}>
                                Visão geral
                            </h2>

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                                gap: '16px'
                            }}>
                                <article style={{
                                    background: '#f5f1eb',
                                    borderRadius: '12px',
                                    padding: '20px'
                                }}>
                                    <p style={{
                                        margin: '0 0 8px',
                                        color: '#66594d'
                                    }}>
                                        Faturamento total
                                    </p>

                                    <h2 style={{
                                        margin: 0,
                                        color: '#456b4b'
                                    }}>
                                        {formatarMoeda(faturamentoTotal)}
                                    </h2>

                                    <small>
                                        Somatório das vendas registradas
                                    </small>
                                </article>

                                <article style={{
                                    background: '#f5f1eb',
                                    borderRadius: '12px',
                                    padding: '20px'
                                }}>
                                    <p style={{
                                        margin: '0 0 8px',
                                        color: '#66594d'
                                    }}>
                                        Total de vendas
                                    </p>

                                    <h2 style={{ margin: 0 }}>
                                        {vendas.length}
                                    </h2>

                                    <small>
                                        Transações registradas
                                    </small>
                                </article>

                                <article style={{
                                    background: '#f5f1eb',
                                    borderRadius: '12px',
                                    padding: '20px'
                                }}>
                                    <p style={{
                                        margin: '0 0 8px',
                                        color: '#66594d'
                                    }}>
                                        Produtos cadastrados
                                    </p>

                                    <h2 style={{ margin: 0 }}>
                                        {quantidadeProdutos}
                                    </h2>

                                    <small>
                                        Tipos de produtos no catálogo
                                    </small>
                                </article>

                                <article style={{
                                    background: '#f5f1eb',
                                    borderRadius: '12px',
                                    padding: '20px'
                                }}>
                                    <p style={{
                                        margin: '0 0 8px',
                                        color: '#66594d'
                                    }}>
                                        Estoque disponível
                                    </p>

                                    <h2 style={{ margin: 0 }}>
                                        {estoqueDisponivel}
                                    </h2>

                                    <small>
                                        Unidades disponíveis no total
                                    </small>
                                </article>
                            </div>

                            <div style={{ marginTop: '22px' }}>
                                <h3>Vendas recentes</h3>

                                {carregandoVendas && (
                                    <p>
                                        <span>
                                            Carregando resumo das vendas...
                                        </span>
                                    </p>
                                )}

                                {!carregandoVendas &&
                                    ultimasVendas.length === 0 && (
                                        <p>
                                            <span>
                                                Nenhuma venda registrada até o momento.
                                            </span>
                                        </p>
                                    )}

                                {!carregandoVendas &&
                                    ultimasVendas.length > 0 && (
                                        <div style={{ overflowX: 'auto' }}>
                                            <table style={{
                                                width: '100%',
                                                borderCollapse: 'collapse',
                                                textAlign: 'left'
                                            }}>
                                                <thead>
                                                <tr>
                                                    <th style={{
                                                        padding: '10px',
                                                        borderBottom: '1px solid #ddd'
                                                    }}>
                                                        Produto
                                                    </th>

                                                    <th style={{
                                                        padding: '10px',
                                                        borderBottom: '1px solid #ddd'
                                                    }}>
                                                        Quantidade
                                                    </th>

                                                    <th style={{
                                                        padding: '10px',
                                                        borderBottom: '1px solid #ddd'
                                                    }}>
                                                        Valor
                                                    </th>

                                                    <th style={{
                                                        padding: '10px',
                                                        borderBottom: '1px solid #ddd'
                                                    }}>
                                                        Data
                                                    </th>
                                                </tr>
                                                </thead>

                                                <tbody>
                                                {ultimasVendas.map((venda) => (
                                                    <tr key={venda.id}>
                                                        <td style={{
                                                            padding: '10px',
                                                            borderBottom: '1px solid #eee'
                                                        }}>
                                                            <span>
                                                                {venda.produto?.nome || 'Produto não informado'}
                                                            </span>
                                                        </td>

                                                        <td style={{
                                                            padding: '10px',
                                                            borderBottom: '1px solid #eee'
                                                        }}>
                                                            <span>
                                                                {venda.quantidade}
                                                            </span>
                                                        </td>

                                                        <td style={{
                                                            padding: '10px',
                                                            borderBottom: '1px solid #eee'
                                                        }}>
                                                            <span>
                                                                {formatarMoeda(venda.valorTotal)}
                                                            </span>
                                                        </td>

                                                        <td style={{
                                                            padding: '10px',
                                                            borderBottom: '1px solid #eee'
                                                        }}>
                                                            <span>
                                                                {venda.dataVenda
                                                                    ? new Date(venda.dataVenda).toLocaleDateString('pt-BR')
                                                                    : 'Não informada'}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                            </div>
                        </section>

                        <form
                            ref={formularioRef}
                            className="formulario-produto"
                            onSubmit={cadastrarOuAtualizar}
                        >
                            <h2>
                                <span>
                                    {produtoEditando
                                        ? 'Editar produto'
                                        : 'Cadastrar produto'}
                                </span>
                            </h2>

                            <div className="campo">
                                <label htmlFor="nome">
                                    Nome do produto
                                </label>

                                <input
                                    id="nome"
                                    type="text"
                                    value={nome}
                                    onChange={(evento) =>
                                        setNome(evento.target.value)
                                    }
                                    placeholder="Ex: Camisa Casual"
                                    required
                                />
                            </div>

                            <div className="campo">
                                <label htmlFor="tamanho">Tamanho</label>

                                <input
                                    id="tamanho"
                                    type="text"
                                    value={tamanho}
                                    onChange={(evento) =>
                                        setTamanho(evento.target.value)
                                    }
                                    placeholder="Ex: P, M, G ou GG"
                                    required
                                />
                            </div>

                            <div className="linha-campos">
                                <div className="campo">
                                    <label htmlFor="preco">Preço (R$)</label>

                                    <input
                                        id="preco"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={preco}
                                        onChange={(evento) =>
                                            setPreco(evento.target.value)
                                        }
                                        placeholder="Ex: 49.90"
                                        required
                                    />
                                </div>

                                <div className="campo">
                                    <label htmlFor="quantidade">
                                        Quantidade
                                    </label>

                                    <input
                                        id="quantidade"
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={quantidade}
                                        onChange={(evento) =>
                                            setQuantidade(evento.target.value)
                                        }
                                        placeholder="Ex: 10"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="campo">
                                <label htmlFor="imagem">
                                    <span>
                                        {produtoEditando
                                            ? 'Nova imagem (opcional)'
                                            : 'Imagem do produto'}
                                    </span>
                                </label>

                                <input
                                    key={chaveCampoImagem}
                                    id="imagem"
                                    type="file"
                                    accept="image/png, image/jpeg, image/webp"
                                    onChange={(evento) =>
                                        setImagem(evento.target.files[0] || null)
                                    }
                                />

                                <small>
                                    <span>
                                        Formatos aceitos: JPG, PNG e WEBP. Limite de 5 MB.
                                    </span>

                                    {produtoEditando && (
                                        <span>
                                            {' '}Deixe vazio para manter a imagem atual.
                                        </span>
                                    )}
                                </small>
                            </div>

                            {mensagem && (
                                <p className="mensagem-sucesso">
                                    <span>{mensagem}</span>
                                </p>
                            )}

                            {erroFormulario && (
                                <p className="mensagem-erro">
                                    <span>{erroFormulario}</span>
                                </p>
                            )}

                            <button
                                type="submit"
                                className="botao-salvar"
                                disabled={salvando}
                            >
                                <span>
                                    {salvando
                                        ? 'Salvando...'
                                        : produtoEditando
                                            ? 'Salvar alterações'
                                            : 'Cadastrar produto'}
                                </span>
                            </button>

                            {produtoEditando && (
                                <button
                                    type="button"
                                    className="botao-voltar"
                                    onClick={limparFormulario}
                                >
                                    <span>Cancelar edição</span>
                                </button>
                            )}
                        </form>

                        <section className="formulario-produto">
                            <h2>
                                <span>Registrar venda</span>
                            </h2>

                            <form onSubmit={registrarVenda}>
                                <div className="campo">
                                    <label>Selecione o produto</label>

                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                                        gap: '14px',
                                        marginTop: '10px'
                                    }}>
                                        {produtos.map((produto) => {
                                            const selecionado =
                                                Number(produtoVendaId) === produto.id

                                            const semEstoque =
                                                produto.quantidade <= 0

                                            return (
                                                <button
                                                    key={produto.id}
                                                    type="button"
                                                    onClick={() => {
                                                        if (semEstoque) return

                                                        setProdutoVendaId(String(produto.id))
                                                        setMensagemVenda('')
                                                        setErroVenda('')
                                                    }}
                                                    disabled={semEstoque}
                                                    aria-pressed={selecionado}
                                                    style={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        alignItems: 'stretch',
                                                        gap: '9px',
                                                        padding: '10px',
                                                        textAlign: 'left',
                                                        border: selecionado
                                                            ? '2px solid #72543b'
                                                            : '1px solid #d8d0c5',
                                                        borderRadius: '10px',
                                                        background: selecionado
                                                            ? '#f2e9dc'
                                                            : '#fff',
                                                        cursor: semEstoque
                                                            ? 'not-allowed'
                                                            : 'pointer',
                                                        opacity: semEstoque ? 0.55 : 1,
                                                        boxShadow: selecionado
                                                            ? '0 0 0 2px rgba(114, 84, 59, 0.12)'
                                                            : '0 2px 7px rgba(0, 0, 0, 0.05)',
                                                        transition: 'border-color 0.2s, background 0.2s'
                                                    }}
                                                >
                                                    {produto.imagem ? (
                                                        <img
                                                            src={`http://localhost:8080${produto.imagem}`}
                                                            alt={produto.nome}
                                                            className="imagem-produto"
                                                        />
                                                    ) : (
                                                        <div style={{
                                                            width: '100%',
                                                            height: '145px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            borderRadius: '7px',
                                                            background: '#eee',
                                                            color: '#777'
                                                        }}>
                                                            Sem imagem
                                                        </div>
                                                    )}

                                                    <span style={{
                                                        fontWeight: 700,
                                                        color: '#302820'
                                                    }}>
                                                        {produto.nome}
                                                    </span>

                                                    <span style={{
                                                        color: '#66594d',
                                                        fontSize: '14px'
                                                    }}>
                                                        {Number(produto.preco).toLocaleString('pt-BR', {
                                                            style: 'currency',
                                                            currency: 'BRL'
                                                        })}
                                                    </span>

                                                    <span style={{
                                                        color: semEstoque ? '#a33' : '#66594d',
                                                        fontSize: '13px'
                                                    }}>
                                                        {semEstoque
                                                            ? 'Sem estoque'
                                                            : `Estoque: ${produto.quantidade}`}
                                                    </span>

                                                    {selecionado && (
                                                        <span style={{
                                                            color: '#72543b',
                                                            fontWeight: 700,
                                                            fontSize: '13px'
                                                        }}>
                                                            Produto selecionado
                                                        </span>
                                                    )}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>

                                <div className="campo">
                                    <label htmlFor="quantidadeVenda">
                                        Quantidade vendida
                                    </label>

                                    <input
                                        id="quantidadeVenda"
                                        type="number"
                                        min="1"
                                        max={produtoSelecionado
                                            ? produtoSelecionado.quantidade
                                            : undefined}
                                        step="1"
                                        value={quantidadeVenda}
                                        onChange={(evento) =>
                                            setQuantidadeVenda(evento.target.value)
                                        }
                                        required
                                    />
                                </div>

                                {produtoSelecionado && (
                                    <p>
                                        <span>
                                            Valor total: {(
                                            Number(produtoSelecionado.preco) *
                                            Number(quantidadeVenda || 0)
                                        ).toLocaleString('pt-BR', {
                                            style: 'currency',
                                            currency: 'BRL'
                                        })}
                                        </span>
                                    </p>
                                )}

                                {mensagemVenda && (
                                    <p className="mensagem-sucesso">
                                        <span>{mensagemVenda}</span>
                                    </p>
                                )}

                                {erroVenda && (
                                    <p className="mensagem-erro">
                                        <span>{erroVenda}</span>
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    className="botao-salvar"
                                    disabled={registrandoVenda || !produtoSelecionado}
                                >
                                    <span>
                                        {registrandoVenda
                                            ? 'Registrando...'
                                            : 'Confirmar venda'}
                                    </span>
                                </button>
                            </form>
                        </section>

                        <section className="gerenciar-produtos">
                            <h2>
                                <span>Histórico de vendas</span>
                            </h2>

                            {carregandoVendas && (
                                <p>
                                    <span>Carregando vendas...</span>
                                </p>
                            )}

                            {!carregandoVendas &&
                                vendas.length === 0 &&
                                !erroVenda && (
                                    <p>
                                        <span>Nenhuma venda registrada.</span>
                                    </p>
                                )}

                            {erroVenda && (
                                <p className="mensagem-erro">
                                    <span>{erroVenda}</span>
                                </p>
                            )}

                            <div className="lista-admin">
                                {vendas.map((venda) => (
                                    <article
                                        className="cartao-admin"
                                        key={venda.id}
                                    >
                                        <div className="informacoes-admin">
                                            <h3>
                                                <span>Venda #{venda.id}</span>
                                            </h3>

                                            <p>
                                                <span>
                                                    Produto: {venda.produto?.nome || 'Produto não informado'}
                                                </span>
                                            </p>

                                            <p>
                                                <span>
                                                    Quantidade: {venda.quantidade}
                                                </span>
                                            </p>

                                            <p>
                                                <span>
                                                    Valor unitário: {Number(venda.valorUnitario).toLocaleString('pt-BR', {
                                                    style: 'currency',
                                                    currency: 'BRL'
                                                })}
                                                </span>
                                            </p>

                                            <p>
                                                <span>
                                                    Valor total: {Number(venda.valorTotal).toLocaleString('pt-BR', {
                                                    style: 'currency',
                                                    currency: 'BRL'
                                                })}
                                                </span>
                                            </p>

                                            <p>
                                                <span>
                                                    Data: {venda.dataVenda
                                                    ? new Date(venda.dataVenda).toLocaleString('pt-BR')
                                                    : 'Não informada'}
                                                </span>
                                            </p>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>

                        <section className="gerenciar-produtos">
                            <h2>
                                <span>Produtos cadastrados</span>
                            </h2>

                            {carregando && (
                                <p>
                                    <span>Carregando produtos...</span>
                                </p>
                            )}

                            {!carregando && produtos.length === 0 && (
                                <p>
                                    <span>Nenhum produto cadastrado.</span>
                                </p>
                            )}

                            <div className="lista-admin">
                                {produtos.map((produto) => (
                                    <article
                                        className="cartao-admin"
                                        key={produto.id}
                                    >
                                        {produto.imagem ? (
                                            <img
                                                src={`http://localhost:8080${produto.imagem}`}
                                                alt={produto.nome}
                                            />
                                        ) : (
                                            <div className="imagem-vazia">
                                                <span>Sem imagem</span>
                                            </div>
                                        )}

                                        <div className="informacoes-admin">
                                            <h3>
                                                <span>{produto.nome}</span>
                                            </h3>

                                            <p>
                                                <span>
                                                    Tamanho: {produto.tamanho}
                                                </span>
                                            </p>

                                            <p>
                                                <span>
                                                    Preço: {Number(produto.preco).toLocaleString('pt-BR', {
                                                    style: 'currency',
                                                    currency: 'BRL'
                                                })}
                                                </span>
                                            </p>

                                            <p>
                                                <span>
                                                    Quantidade: {produto.quantidade}
                                                </span>
                                            </p>

                                            <div className="acoes-produto">
                                                <button
                                                    className="botao-editar"
                                                    onClick={() => editarProduto(produto)}
                                                >
                                                    <span>Editar</span>
                                                </button>

                                                <button
                                                    className="botao-excluir"
                                                    onClick={() => excluirProduto(produto.id)}
                                                >
                                                    <span>Excluir</span>
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>

                        <button
                            className="botao-voltar-inicio"
                            onClick={() => {
                                setTelaAdmin(false)
                                limparFormulario()
                            }}
                        >
                            <span>Voltar para a página inicial</span>
                        </button>

                    </main>

                )

            ) : (

                <main>
                    <section className="apresentacao" id="inicio">
                        <div className="conteudo-apresentacao">
                            <span className="subtitulo">
                                BRECHÓ TONY COUNTRY
                            </span>

                            <h1>
                                <span>
                                    Um novo estilo para roupas que já têm uma história.
                                </span>
                            </h1>

                            <p>
                                <span>
                                    Descubra peças únicas e encontre um estilo que combina
                                    com você.
                                </span>
                            </p>

                            <a href="#produtos" className="botao">
                                <span>Explorar produtos</span>
                            </a>
                        </div>
                    </section>

                    <section className="produtos" id="produtos">
                        <span className="subtitulo">NOSSA SELEÇÃO</span>

                        <h2>
                            Peças com história, estilo com personalidade.
                        </h2>

                        {carregando && (
                            <p>
                                <span>Carregando produtos...</span>
                            </p>
                        )}

                        {erro && (
                            <p>
                                <span>{erro}</span>
                            </p>
                        )}

                        {!carregando && !erro && produtos.length === 0 && (
                            <p>
                                <span>
                                    Nenhum produto cadastrado no momento.
                                </span>
                            </p>
                        )}

                        <div className="lista-produtos">
                            {produtos.map((produto) => (
                                <article
                                    className={`cartao-produto ${produto.quantidade <= 0 ? 'esgotado' : ''}`}
                                    key={produto.id}
                                >
                                    {produto.imagem && (
                                        <img
                                            src={`http://localhost:8080${produto.imagem}`}
                                            alt={produto.nome}
                                            className="imagem-produto"
                                        />
                                    )}

                                    <h3>
                                        <span>{produto.nome}</span>
                                    </h3>

                                    <p>
                                        <span>
                                            Tamanho: {produto.tamanho}
                                        </span>
                                    </p>

                                    <p>
                                        <span>
                                            Preço: {Number(produto.preco).toLocaleString('pt-BR', {
                                            style: 'currency',
                                            currency: 'BRL'
                                        })}
                                        </span>
                                    </p>

                                    <p>
                                        <span>
                                            Quantidade disponível: {produto.quantidade}
                                        </span>
                                    </p>

                                    {produto.quantidade > 0 ? (
                                        <span className="disponivel">
                                            Disponível
                                        </span>
                                    ) : (
                                        <span className="indisponivel">
                                            Indisponível
                                        </span>
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>

                    <section className="sobre" id="sobre">
                        <h2>Sobre o Brechó TC</h2>

                        <p>
                            <span>
                                Um espaço para renovar o estilo, descobrir peças especiais
                                e dar novas histórias às roupas.
                            </span>
                        </p>
                    </section>
                </main>

            )}

            <footer>
                <p>
                    <span>Brechó TC - Todos os direitos reservados.</span>
                </p>
            </footer>

        </div>
    )
}

export default App
