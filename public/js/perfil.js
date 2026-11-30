async function load() {
    const resposta = await fetch("/api/logado");
    if (!resposta.ok) {
        location.href = "index.html";
    }
}
load();

const formBt = document.getElementById("mudar-nome");
 
formBt.addEventListener("submit", async function(e) {
    e.preventDefault();
    const nome = document.getElementsByClassName("novoNome")[0].value.trim();
 
        if (nome === "") {
            alert("Digite um nome!");
            return;
        }
 
        const resposta = await fetch("/api/perfil", {
            method: "PUT",
            headers: {"Content-Type" : "application/json"},
            body: JSON.stringify({ nome:nome })
        })
 
        if(resposta.ok) {
            const nomes = document.getElementById("nomeAlterar");

            nomes.innerHTML = nome;
            
            alert("Nome alterado com sucessso");
        } else {
        alert("Erro ao alterar nome!");
        }
})

nome()

async function nome() {
    const nome = document.getElementById("nomeAlterar");
    const nomehe = document.getElementById("nomehead");
    //get
        const resposta = await fetch("/api/perfil")
    
        const dados = await resposta.json()
        console.log(dados)
    nome.innerHTML = dados; //igual a resposta do get
    nomehe.innerHTML = dados;
}

const ButtonSair = document.getElementById("logoutButtonSair");
ButtonSair.addEventListener("click", async () => {
    try {
        await fetch("/api/logout",{
            method: "POST"
        })
    } finally {
        location.href = "index.html"
    }
});

const modalAvatares = document.getElementById("modalFotosPerfil");
const btAbrir = document.getElementById("ButtonAbrirMol");
const btFechar = document.getElementById("buttonSairMol");
const tipoAvatar = document.querySelectorAll(".tipoAvatar");
 
if (btAbrir) {
    btAbrir.addEventListener("click", () => {
    modalAvatares.style.display = "flex";
    })
}
 
if (btFechar) {
    btFechar.addEventListener("click", () => {
    modalAvatares.style.display = "none";
    })
}
 
tipoAvatar.forEach(img => {
    img.addEventListener("click", async () => {
        const fotoEscolhida = img.getAttribute("src");
 
        try {
            const resposta = await fetch("/api/alterarFoto", {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({avatar: fotoEscolhida})
            })
            const resultado = await resposta.json()
            if (!resposta.ok) {
                throw new Error(resultado.erro)
            }
            document.getElementById("fotoPerfil").src = fotoEscolhida
            document.getElementById("fotoHeader").src = fotoEscolhida
            modalAvatares.style.display = "none";
        } catch (erro) {
            alert(erro.message)
        }
    })
})
 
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

carregarFoto();