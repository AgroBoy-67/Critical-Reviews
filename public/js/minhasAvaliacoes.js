async function load() {
    const resposta = await fetch("/api/logado");
    if (!resposta.ok) {
        location.href = "index.html";
    }
}
load();


const BaseAvaliacoeSEU = document.getElementById("avaliacoesSEU")

//sua avaliação

async function suasAvaliacoes() {
    try {
        const resposta = await fetch("/api/avaliacoesSeu");
        const avaliacoesSEU = await resposta.json();

        if (avaliacoesSEU.length === 0) {
            BaseAvaliacoeSEU.innerHTML = `
                <p class='nadaAvaliado'>
                    Você Não Fez Nenhuma Avaliação Até Este Momento...
                </p>`;
            return;
        }

        BaseAvaliacoeSEU.innerHTML = "";

        avaliacoesSEU.forEach(avaliacao => {
            BaseAvaliacoeSEU.innerHTML += `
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

                            <button type="button" class="delAvaliacao" data-id="${avaliacao.id}">
                                Deletar
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        // Eventos dos botões de deletar
        const botoesDeletar = BaseAvaliacoeSEU.querySelectorAll(".delAvaliacao");

        botoesDeletar.forEach(botao => {
            botao.addEventListener("click", async () => {
                const confirmar = confirm("Tem certeza que deseja excluir sua postagem?");

                if (!confirmar) return;

                const id = botao.dataset.id;

                const resposta = await fetch(`/api/deletarAvaliacao/${id}`, {
                    method: "DELETE"
                });

                if (resposta.ok) {
                    suasAvaliacoes();
                } else {
                    alert("Erro ao excluir avaliação");
                }
            });
        });

    } catch (erro) {
        console.error(erro);
    }
}

suasAvaliacoes()