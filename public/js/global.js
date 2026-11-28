async function nome() {
    const nome = document.getElementById("nomeAlterar");
    const nomehe = document.getElementById("nomehead");

    const resposta = await fetch("/api/perfil");
    const dados = await resposta.json();

    if (resposta.ok) {
        if (nome) {
            nome.textContent = dados;
        }

        if (nomehe) {
            nomehe.textContent = dados;
        }
    }
}

nome();

async function load() {
    const resposta = await fetch("/api/logado");
    if (!resposta.ok) {
        location.href = "index.html";
    }
}
load();