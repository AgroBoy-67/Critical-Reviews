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


async function carregarFoto() {
    try {
        const fotoPerfil = document.getElementById("fotoPerfil");
        const fotoHeader = document.getElementById("fotoHeader");
 
        const resposta = await fetch("/api/alterarFoto");
        if (!resposta.ok) return;
 
        const avatar = await resposta.json();
        if (fotoPerfil && avatar) fotoPerfil.src = avatar;
        if (fotoHeader && avatar) fotoHeader.src = avatar;
    } catch (erro) {
        alert(erro.message);
    }
}
carregarFoto()
 
nome();
 
async function load() {
    const resposta = await fetch("/api/logado");
    if (!resposta.ok) {
        location.href = "index.html";
    }
}
load();