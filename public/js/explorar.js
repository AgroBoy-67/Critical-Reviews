
async function load() {
    const resposta = await fetch("/api/logado");

    if (!resposta.ok) {
        location.href = "index.html";
    }
}
load();

const BaseAvaliacoes = document.getElementById("avaliacoes");

BaseAvaliacoes.innerHTML=`
            <div id="avaliarInicio"
                <div class="card-avaliacao">
                    <br><br>
                    <div class="card-imagem">
                        <img src="css/fotos/Plus inicio.png" alt="imagem +">
                    </div>
                    <br>
                    <div class="card-conteudo">
                        <h2>Publique a sua opinião!</h2>
                        <div class="card-rodape">
                            
                        </div>
                    </div>
                </div>
            </div>`


// Avaliações
async function carregarAvaliacoes() {
    try {
        const resposta = await fetch("/api/avaliacoes");
        const avaliacoes = await resposta.json();

        if (!resposta.ok) {
            throw new Error("Erro ao carregar avaliações");
        }

        if (avaliacoes.length === 0) {
            BaseAvaliacoes.innerHTML = "<p> class='nadaAvaliado'>Nenhuma Avaliação Publicada Ainda.</p>";
            return;
        }
        else{
            BaseAvaliacoes.innerHTML = ""
        }

BaseAvaliacoes.innerHTML = `
            <a href="avaliar.html" id="card-mais">
                <div class="card-avaliacao">
                    <br><br>
                    <div class="card-imagem">
                        <img src="css/fotos/Plus inicio.png" alt="imagem +">
                    </div>
                    <br>
                    <div class="card-conteudo">
                        <h2>Publique a sua opinião!</h2>
                        <div class="card-rodape">
                        </div>
                    </div>
                </div>
            </a>
`;

avaliacoes.forEach(avaliacao => {
    BaseAvaliacoes.innerHTML += `
        <div class="card-avaliacao">
            <div class="card-imagem">
                <img src="${avaliacao.fotoURL}" alt="Imagem de ${avaliacao.nomeItem}">
            </div>

            <div class="card-conteudo">
                <h2>${avaliacao.nomeItem}</h2>

                <div class="card-topo">
                    <span class="categoria-review">${avaliacao.categoria}</span>
                    <span class="nota-review">★ ${avaliacao.estrelas}/5</span>
                </div>

                <div class="card-rodape">
                    <div class="votos-review">
                        <div class="box-upvote">
                            <button type="button" class="upvoteB">
                                <img src="css/fotos/upvote.png" width="65px">
                            </button>
                            <p>${avaliacao.upvotes}</p>
                        </div>

                        <div class="box-downvote">
                            <p>${avaliacao.downvotes}</p>
                            <button type="button" class="downvoteB">
                                <img src="css/fotos/downvote.png" width="65px">
                            </button>
                        </div>
                    </div>

                    <span class="autor-review">
                        Publicado por ${avaliacao.nomeUsuario}
                    </span>
                </div>
            </div>
        </div>
    `;
});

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
    }
}

carregarAvaliacoes();

