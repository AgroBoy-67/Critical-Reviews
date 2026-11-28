
async function load() {
    const resposta = await fetch("/api/logado");

    if (!resposta.ok) {
        location.href = "index.html";
    }
}
load();

const BaseAvaliacoes = document.getElementById("avaliacoes");

// Avaliações
async function carregarAvaliacoes() {
    try {
        const resposta = await fetch("/api/avaliacoes");
        const avaliacoes = await resposta.json();

        if (!resposta.ok) {
            throw new Error("Erro ao carregar avaliações");
        }

        if (avaliacoes.length === 0) {
            BaseAvaliacoes.innerHTML = "<p>Nenhuma avaliação publicada ainda.</p>";
            return;
        }

        BaseAvaliacoes.innerHTML = avaliacoes.map(avaliacao => `
            <div class="card-avaliacao">
                <div class="card-imagem">
                    <img src="${avaliacao.fotoURL}" alt="Imagem de ${avaliacao.nomeItem}">
                </div>

                <div class="card-conteudo">
                    <div class="card-topo">
                        <span class="categoria-review">${avaliacao.categoria}</span>
                        <span class="nota-review">★ ${avaliacao.estrelas}/5</span>
                    </div>

                    <h2>${avaliacao.nomeItem}</h2>

                    <div class="card-rodape">
                        <span class="autor-review">
                            Publicado por ${avaliacao.nomeUsuario}
                        </span>

                        <div class="votos-review">
                            <button type="button" class="upvoteB">Up Votes:</button>
                            <p>${avaliacao.upvotes}</p>

                            <button type="button" class="downvoteB">Down Votes:</button>
                            <p>${avaliacao.downvotes}</p>
                        </div>
                    </div>
                </div>
            </div>
        `).join("");

        // Botões de votação
const upvoteB = BaseAvaliacoes.querySelectorAll(".upvoteB");
const downvoteB = BaseAvaliacoes.querySelectorAll(".downvoteB");

for (let i = 0; i < avaliacoes.length; i++) {

    upvoteB[i].addEventListener("click", async () => {
    await fetch("/api/upvote", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id: avaliacoes[i].id})
    });
    carregarAvaliacoes();
    });

    downvoteB[i].addEventListener("click", async () => {
    await fetch("/api/downvote", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({id: avaliacoes[i].id})
    });
    carregarAvaliacoes();
    });

}
    } catch (erro) {
        console.error(erro);
        BaseAvaliacoes.innerHTML = "<p>Erro ao carregar avaliações.</p>";
    }
}

carregarAvaliacoes();
