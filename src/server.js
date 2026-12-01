//definindo as extensões baixados
const express = require ('express')
const mysql = require ('mysql2/promise')
const bcrypt = require ('bcrypt')
const  cookieParser = require ("cookie-parser")
const helmet = require ("helmet")
const jwt = require('jsonwebtoken')
require('dotenv').config()
const multer = require("multer")
const { v2: cloudinary } = require('cloudinary')
const app = express()
app.use(express.json())
app.use(express.static('public'))
app.use(cookieParser());
app.use(helmet());

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024 }, // limita o upload de imagens a 2MB
    fileFilter: (req, file, cb) => {
        const permitidos = ["image/jpeg", "image/png", "image/webp"]; // define os formatos aceitos
        cb(null, permitidos.includes(file.mimetype));
    }
});

const TEMPO_COOKIE = 60 * 24 * 30
const ssl = process.env.DB_SSL_CA ? {ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n"), rejectUnauthorized: true} : {rejectUnauthorized: true}
const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    port: Number(process.env.DB_PORT),
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: ssl,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
}

const db = mysql.createPool(dbConfig);

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});


const opcoesCookies = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: TEMPO_COOKIE * 60 * 1000
}

async function criarBanco() {
    await db.execute(`
    create table if not exists Usuario (
	id int auto_increment primary key,
    nome varchar(100) not null,
    email varchar(100) not null unique,
    senhaHash varchar(100) not null,
    avatar varchar(255) default 'css/fotos/semFoto.png'
    ) ENGINE=InnoDB;`)

    await db.execute(`create table if not exists ADM (
	id int auto_increment primary key,
	email varchar(100) not null,
    senhaHash varchar(100) not null
    ) ENGINE = InnoDB;`)

    await db.execute(`create table if not exists Review (
    id int auto_increment primary key,
    idUsuario int not null,
    nomeItem varchar(100) not null,
    categoria varchar(100) not null,
    descricao varchar(500) not null,
    estrelas int not null,
    fotoURL varchar(500) not null,
    upvotes int not null,
    downvotes int not null,
    fotoPublicId varchar(255),
    foreign key (idUsuario) references Usuario(id)
    ) ENGINE = InnoDB;`)

    await db.execute(`create table if not exists Votos (
    id int auto_increment primary key,
    idUsuario int not null,
    idReview int not null,
    tipo enum('upvote', 'downvote') not null,
    foreign key (idUsuario) references Usuario(id),
    foreign key (idReview) references Review(id),
    unique (idUsuario, idReview)
    ) ENGINE = InnoDB;`) 
    await iniciar()
    }

    async function iniciar() {
    try {
        const [ADM] = await db.execute("SELECT id FROM ADM WHERE email = ?", [process.env.ADMIN_EMAIL])
        if (ADM.length === 0) {
            const senhaHash = await bcrypt.hash(process.env.ADMIN_SENHA, 10)
            await db.execute ("INSERT INTO ADM (email, senhaHash) VALUES (?,?) ", [process.env.ADMIN_EMAIL, senhaHash]);
            console.log("Admin criado")
        } 
        } catch (erro) {
    console.error("Erro ao inicializar o administrador:", erro);
    throw erro;
}}

async function enviarCloudinary(arquivo) {
    return new Promise((resolve, reject) => {

        const stream = cloudinary.uploader.upload_stream(
            {folder: 'avaliacoes', resource_type: 'image', allowed_formats: ['jpg', 'png', 'webp']},
            (erro, resultado) => {
                if (erro) {
                    return reject(erro);
                }
                resolve(resultado);
            }
        );
        stream.end(arquivo.buffer);
    });
}


function login (res, usuario) {
    const token = jwt.sign(
        { sub: String(usuario.id), cargo: 'user'
        },
        process.env.JWT_SECRET,
        { expiresIn: `${TEMPO_COOKIE}m`}
    )  
    res.cookie("acess_token", token, opcoesCookies)
}


function admin (res, usuario) {
    const token = jwt.sign(
    { sub: String(usuario.id), cargo: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: `${TEMPO_COOKIE}m` }
    )  
    res.cookie("acess_tokenADM", token, opcoesCookies)
}


if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("Ausência do JWT segredo")
}

async function consultar(sql, valores = []) {
    const conexao = await mysql.createConnection(dbConfig)
    try{
        const [resultado] = await conexao.execute(sql, valores)
        return resultado
    } finally{
        await conexao.end()
    }
}


// Upvote
app.post("/api/upvote", requerLogin, async (req, res) => {
    try {
        const { id } = req.body;
        const idUsuario = req.idUsuario;

        const verificar = await consultar(
            "SELECT tipo FROM Votos WHERE idUsuario = ? AND idReview = ?",
            [idUsuario, id]
        );
        if (verificar.length > 0) {
            if (verificar[0].tipo === "upvote") {
                return res.status(400).json({ erro: "Você já deu upvote!" });
            }
            await consultar(
                "UPDATE Votos SET tipo = 'upvote' WHERE idUsuario = ? AND idReview = ?",
                [idUsuario, id]
            );
            await consultar(
                "UPDATE Review SET downvotes = downvotes - 1, upvotes = upvotes + 1 WHERE id = ?",
                [id]
            );
            return res.json({ mensagem: "Voto alterado para upvote!" });
        }

        await consultar(
            "INSERT INTO Votos (idUsuario, idReview, tipo) VALUES (?, ?, 'upvote')",
            [idUsuario, id]
        );

        await consultar(
            "UPDATE Review SET upvotes = upvotes + 1 WHERE id = ?",
            [id]
        );

        res.json({ mensagem: "Upvote registrado!" });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: "Erro ao votar" });
    }
});

// Downvote
app.post("/api/downvote", requerLogin, async (req, res) => {
    try {
        const { id } = req.body;
        const idUsuario = req.idUsuario;

        const verificar = await consultar(
            "SELECT tipo FROM Votos WHERE idUsuario = ? AND idReview = ?",
            [idUsuario, id]
        );
        if (verificar.length > 0) {
            if (verificar[0].tipo === "downvote") {
                return res.status(400).json({ erro: "Você já deu downvote!" });
            }
            await consultar(
                "UPDATE Votos SET tipo = 'downvote' WHERE idUsuario = ? AND idReview = ?",
                [idUsuario, id]
            );
            await consultar(
                "UPDATE Review SET upvotes = upvotes - 1, downvotes = downvotes + 1 WHERE id = ?",
                [id]
            );
            return res.json({ mensagem: "Voto alterado para downvote!" });
        }
        await consultar(
            "INSERT INTO Votos (idUsuario, idReview, tipo) VALUES (?, ?, 'downvote')",
            [idUsuario, id]
        );
        await consultar(
            "UPDATE Review SET downvotes = downvotes + 1 WHERE id = ?",
            [id]
        );

        res.json({ mensagem: "downvote registrado!" });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: "Erro ao votar" });
    }
});

//Cadastro
app.post('/api/cadastro', async (req, res ) =>{
    try{
        const {nomeC, emailC, senhaC} = req.body
        if(!nomeC || !emailC || !senhaC){
            return res.status(400).json({erro: 'Preencha todos os campos'})
        }
        if(senhaC.length < 8){
             return res.status(400).json({erro: 'A senha deve ter no mínimo 8 caracteres'})
        }
        if(nomeC.trim().length < 3){
            return res.status(400).json({erro: 'O nome de usuário deve ter no mínimo 3 caracteres'})
        }

        const senhaHash = await bcrypt.hash(senhaC, 10)  
        const sql = ` 
        INSERT INTO Usuario (nome, email, senhaHash) 
        VALUES (?,?,?)
        ` 

        const resultado = await consultar(sql, [
            nomeC.trim(),
            emailC.trim().toLowerCase(),
            senhaHash
            ])
            login (res, {id: resultado.insertId})
        res.json({
            mensagem: 'Cadastro Realizado!',
            id: resultado.insertId
        })
    } catch(erro){

        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({erro: 'Esse e-mail já está cadastrado.'});
        }
        return res.status(409).json({erro: 'erro de conexão'})
    }
})

//Login
app.post('/api/login', async (req, res) =>{

    try{
    const {emailL, senhaL} = req.body
    if(!emailL || !senhaL){
        return res.status(400).json({erro: 'Preencha todos os campos'})
    }

    const sql = `SELECT * from Usuario WHERE email = ?`
    const resultado = await consultar(sql, [
            emailL.trim().toLowerCase()
            ])
            
     if (resultado.length === 0) {
            return res.status(401).json({
                erro: 'E-mail ou senha incorretos'
            })
        }

        const senhaVerify = await bcrypt.compare(
            senhaL,
            resultado[0].senhaHash
        )
        if (!senhaVerify) {
            return res.status(401).json({erro: 'E-mail ou senha incorretos'})
        }
        login(res, resultado[0])
        return res.json({mensagem: 'Login realizado com sucesso!'})

        } 
        catch(erro) {
        console.error(erro)
        return res.status(500).json({
            erro: 'Erro interno do servidor'
        })
    }
})


//AvaliaçãoEnvio
app.post('/api/avaliacoes', requerLogin, upload.single('imagem'), async (req, res) => {
    try{  
        const idUsuario = req.idUsuario;
        if (!req.file) {
            return res.status(400).json({
                erro: "Envie uma imagem válida (JPG, PNG ou WEBP)."
            })}
        const {categoria, nomeItem, descricao, estrelas} = req.body
        if(!categoria || !nomeItem || !descricao || Number(estrelas) === 0){
            return res.status(400).json({erro: 'Preencha todos os campos'})
        }
        if(Number(estrelas) > 5 || Number(estrelas) < 1){
             return res.status(400).json({erro: 'A avaliação máxima deve ser de 5 estrelas ou ser de no mínimo 1 estrela'})
        }
        if(descricao.trim().length > 200){
            return res.status(400).json({erro: 'Máximo de 200 caracteres já preechidos para a descrição'})
        }

        if(nomeItem.trim().length > 12){
            return res.status(400).json({erro: 'Máximo de 12 caracteres já preechidos para o nome do item'})
        }


        const resultadoCloudinary = await enviarCloudinary(req.file);
        const fotoURL = resultadoCloudinary.secure_url;
        const fotoPublicId = resultadoCloudinary.public_id;
        let upvotes = 0
        let downvotes = 0


        const sql = `
            INSERT INTO Review (
                idUsuario, nomeItem, categoria, descricao,
                estrelas, fotoURL, fotoPublicId, upvotes, downvotes
            )
            VALUES (?,?,?,?,?,?,?,?,?)
        `;

        const resultado = await consultar(sql, [
            idUsuario,
            nomeItem.trim(),
            categoria,
            descricao.trim(),
            Number(estrelas),
            fotoURL,
            fotoPublicId,
            upvotes,
            downvotes
        ]);
        res.json({
            mensagem: 'Cadastro Realizado!',
            id: resultado.insertId
        })
        } catch(erro) {
            console.error(erro)
            return res.status(500).json({erro: 'Erro ao salvar avaliação'})
        }
})

app.use((erro, req, res, next) => {
    if (erro instanceof multer.MulterError) {
        return res.status(400).json({ erro: "Imagem muito grande (máximo 2 MB)." });
    }
    next(erro);
}); // aviso de erro pra caso a imagem não de

// BUSCAR AVALIAÇÕES
app.get("/api/avaliacoes", async (req, res) => {
    try {
        const avaliacoes = await consultar(`
            SELECT Review.id, Review.nomeItem, Review.categoria, Review.descricao, Review.estrelas,
            Review.fotoURL, Review.upvotes, Review.downvotes, Usuario.nome AS nomeUsuario
            FROM Review INNER JOIN Usuario ON Review.idUsuario = Usuario.id ORDER BY Review.id DESC`);
        res.json(avaliacoes);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            erro: "Erro ao buscar avaliações"
        });
    }
});

app.get("/api/avaliacoesSeu", requerLogin, async (req, res) => {
    try {
        const avaliacoes = await consultar(`
        SELECT * FROM Review WHERE idUsuario = ?`, [req.idUsuario]);
        res.json(avaliacoes);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            erro: "Erro ao buscar avaliações"
        });
    }
})

app.post("/api/logout", (req, res) => {
    res.clearCookie("acess_token", opcoesCookies);
    res.json ({message: "Saiu da conta"})
}) 

app.post("/api/logoutADM", (req, res) => {
    res.clearCookie("acess_tokenADM", opcoesCookies);
    res.json ({message: "Admin saiu da conta"})
})  

//ADM
app.post('/api/admin', async (req, res) =>{

    try{
       const {email, senha} = req.body

       if(!email || !senha){
        return res.status(400).json({erro: 'Preencha todos os campos'})
       }
       const sql = `SELECT * FROM ADM WHERE email = ?`
       const resultado = await consultar(sql, [
        email.trim().toLowerCase()
       ])
       
     if (resultado.length === 0) {
            return res.status(401).json({
                erro: 'E-mail ou senha incorretos'
            })
        }

        const senhaVerify = await bcrypt.compare(
            senha,
            resultado[0].senhaHash
        )
        if (!senhaVerify) {
            return res.status(401).json({erro: 'E-mail ou senha incorretos'})
        }
        admin(res, resultado[0])
        return res.json({mensagem: 'Login de ADM realizado com sucesso!'})

        } 
        catch(erro) {
        console.error(erro)
        return res.status(500).json({
            erro: 'Erro interno do servidor'
        })
    }
})

//Verificar se a pessoa fez Login
app.get("/api/logado", requerLogin, async (req, res) => {
    try {
        const Usuario = await buscarUsuarioID(req.idUsuario);
        if (!Usuario) {
            return res.status(401).json({ erro: "Usuário não encontrado." });
        }
        res.json({ Usuario });
    } catch (erro) {
        res.status(500).json({ erro: "Erro interno do servidor." });
    }
});

//Verificar se a pessoa é ADM
app.get("/api/ADM", requerAdmin, async (req, res) => {
    try {
        const adm = await buscarADMID(req.idAdmin);
        if (!adm) {
            return res.status(401).json({ erro: "ADM não encontrado." });
        }
        res.json({ adm });
    } catch (erro) {
        res.status(500).json({ erro: "Erro interno do servidor." });
    }
});

//Consultas ADM
app.get("/api/usuarios", requerAdmin, async (req,res) => {
    try {
        const usuarios = await consultar(
            "SELECT id,nome,email FROM Usuario"
        )
        res.json(usuarios)
    }
    catch (erro) {
        res.status(500).json({
            erro: "Erro ao consultar o banco de dados."
        })
    }
})

app.delete("/api/deletarAvaliacao/:id", requerLogin, async (req, res) => {
    try {
        const { id } = req.params;
        const avaliacao = await consultar(
            "SELECT fotoPublicId FROM Review WHERE id = ? AND idUsuario = ?",
            [id, req.idUsuario]
        );
        if (avaliacao.length === 0) {
            return res.status(404).json({
                erro: "Avaliação não encontrada"
            });
        }
        await consultar(
            "DELETE FROM Votos WHERE idReview = ?",
            [id]
        );
        const resultado = await consultar(
            "DELETE FROM Review WHERE id = ? AND idUsuario = ?",
            [id, req.idUsuario]
        );
        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                erro: "Avaliação não encontrada"
            });
        }
        if (avaliacao[0].fotoPublicId) {
            try {
                const imagem = await cloudinary.uploader.destroy(
                    avaliacao[0].fotoPublicId
                );

                console.log("Cloudinary:", imagem.result);
            } catch (erroCloudinary) {
                console.error("Erro ao excluir imagem:", erroCloudinary);
            }
        }
        res.json({
            mensagem: "Avaliação excluída!"
        });
    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            erro: "Erro ao excluir avaliação"
        });
    }
});
//CONSULTAS DO ADM
app.get("/api/usuariosID", requerAdmin, async (req,res) => {
    try {
        const usuarios = await consultar(
            "SELECT id,nome,email FROM Usuario ORDER BY id"
        )
        res.json(usuarios)
    }
    catch (erro) {
        res.status(500).json({
            erro: "Erro ao consultar o banco de dados."
        })
    }
})


app.get("/api/usuariosIDdesc",requerAdmin, async (req,res) => {
    try {
        const usuarios = await consultar(
            "SELECT id,nome,email FROM Usuario ORDER BY id DESC"
        )
        res.json(usuarios)
    }
    catch (erro) {
        res.status(500).json({
            erro: "Erro ao consultar o banco de dados."
        })
    }
})

app.get("/api/usuariosAZ",requerAdmin, async (req,res) => {
    try {
        const usuarios = await consultar(
            "SELECT id,nome,email FROM Usuario ORDER BY nome"
        )
        res.json(usuarios)
    }
    catch (erro) {
        res.status(500).json({
            erro: "Erro ao consultar o banco de dados."
        })
    }
})

app.get("/api/usuariosZA",requerAdmin, async (req,res) => {
    try {
        const usuarios = await consultar(
            "SELECT id,nome,email FROM Usuario ORDER BY nome DESC"
        )
        res.json(usuarios)
    }
    catch (erro) {
        res.status(500).json({
            erro: "Erro ao consultar o banco de dados."
        })
    }
})


app.get("/api/contar",requerAdmin, async (req,res) => {
    try {
        const usuarios = await consultar(
            "SELECT COUNT(*) AS total FROM Usuario"
        )
        res.json(usuarios[0])
    }
    catch (erro) {
        res.status(500).json({
            erro: "Erro ao consultar o banco de dados."
        })
    }
})


app.get("/api/graficos", requerLogin, async (req, res) => {
    try {
        const [Review] = await db.execute(`
            SELECT nomeItem, categoria, estrelas FROM Review`)
            const resposta = await fetch(`${process.env.PYTHON_URL}/graficos`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({Review})
            })
            if (!resposta.ok) {
                throw new Error("Falha ao gerar gráficos no Python");
            }

            console.log("Status Python:", resposta.status);
            console.log("Tipo de resposta:", resposta.headers.get("content-type"));
            const imagem = Buffer.from(await resposta.arrayBuffer())
            res.setHeader("Content-Type", "image/png")
            res.setHeader("Content-Disposition", "inline; filename = graficos.png")
            res.send(imagem)
    } catch (erro) {
        console.log(erro)
        res.status(500).json({erro: "Erro de comunicação com o Python"})
    }
})

//chat bot
app.post("/api/chat", async (req, res) => {
    try {
        const { mensagem } = req.body;

        const respostaPy = await fetch(`${process.env.PYTHON_URL}/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mensagem }),
            signal: AbortSignal.timeout(30000)
        });

        const texto = await respostaPy.text();

        console.log("Status Python:", respostaPy.status);
        console.log("Resposta Python:", texto);

        let resultado;

        try {
            resultado = JSON.parse(texto);
        } catch {
            throw new Error("Python não retornou um JSON válido: " + texto);
        }

        if (!respostaPy.ok) {
            return res.status(respostaPy.status).json(resultado);
        }

        res.json(resultado);

    } catch (erro) {
        console.error("Erro na comunicação:", erro);

        res.status(500).json({
            erro: "Erro de comunicação com o Python"
        });
    }
});

app.get("/api/perfil", requerLogin, async (req, res) => {
    try{
        const resultado = await consultar(`
            SELECT nome FROM Usuario WHERE id = ?`, [req.idUsuario])
            return res.json(resultado[0]["nome"])
            
    } catch (erro) {
        console.log(erro)
        res.status(500).json({ erro: "Erro ao buscar Nome"})
    }
})

app.put("/api/perfil", requerLogin, async (req,res) => {
    try {
        const { nome } = req.body;
 
        if(!nome || nome.trim() === "") {
            return res.status(400).json({ erro: "Digite um nome válido"})
        }
        await consultar(`
            UPDATE Usuario SET nome = ? WHERE id= ?`, [nome, req.idUsuario])
            res.json({ mensagem: "Nome alterado com sucesso"})
    } catch (erro) {
        console.log(erro)
        res.status(500).json({ erro: "Erro ao mudar nome."})
    }
})

//Alterar fotos
const avataresCriticalReview = [
    "css/fotos/semFoto.png",
    "css/fotos/foto_perfil_1.png",
    "css/fotos/foto_perfil_2.png",
    "css/fotos/foto_perfil_3.png",
    "css/fotos/foto_perfil_4.png",
    "css/fotos/foto_perfil_5.png",
    "css/fotos/foto_perfil_6.png",
    "css/fotos/foto_perfil_7.png",
    "css/fotos/foto_perfil_8.png",
    "css/fotos/foto_perfil_9.png",
    "css/fotos/foto_perfil_10.png"
];
    //colocar mais fotos...
 
app.put("/api/alterarFoto", requerLogin, async (req, res) => {
    try {
        const {avatar} = req.body
 
        if (!avatar ||!avataresCriticalReview.includes(avatar)) {
            return res.status(400).json({erro: "Não foi selecionada nenhuma foto"})
        }
        await consultar(`UPDATE Usuario SET avatar = ? WHERE id = ?`, [avatar, req.idUsuario])
 
        res.json({mensagem: "Avatar atualizado", avatar})
    } catch (erro) {
        res.status(500).json({erro: "Erro ao atualizar a foto"})
    }
})
 
app.get("/api/alterarFoto", requerLogin, async (req, res) => {
    try {
        const resultado = await consultar(`SELECT avatar FROM Usuario WHERE id = ?`, [req.idUsuario]);
        return res.json(resultado[0]["avatar"]);
    } catch (erro) {
        console.log(erro)
        res.status(500).json({erro: "Erro ao buscar as fotos"})
    }
})

//funçoes fofos
async function buscarUsuarioID(id) {
    const resultado = await consultar(
        "SELECT id, nome, email, avatar FROM Usuario WHERE id = ?",
        [id]
    );
    return resultado[0];
}

//funçoes fofos
async function buscarADMID(id) {
    const resultado = await consultar(
        "SELECT id, email FROM ADM WHERE id = ?",
        [id]
    );
    return resultado[0];
}

function requerLogin(req, res, next) {
    const token = req.cookies.acess_token;

    if (!token) {
        return res.status(401).json({ erro: "Faça login." });
    }
    try {
        const JwtVerificar = jwt.verify(token, process.env.JWT_SECRET);
        req.idUsuario = Number(JwtVerificar.sub);
        next();
    } catch {
        return res.status(401).json({ erro: "Faça login novamente." });
    }
}

function requerAdmin(req, res, next) {
    const token = req.cookies.acess_tokenADM;

    if (!token) {
        return res.status(401).json({ erro: "Faça login." });
    }

    try {
        const JwtVerificar = jwt.verify(token, process.env.JWT_SECRET);
        if (JwtVerificar.cargo !== "admin") {
            return res.status(403).json({ erro: "Acesso negado." });
        }
        req.idAdmin = Number(JwtVerificar.sub);
        next();

    } catch {
        return res.status(401).json({ erro: "Faça login novamente." });
    }
}



//Deixe isso por ultimooooo
criarBanco()
.then(() => app.listen(process.env.PORT || 3000, "0.0.0.0", () => {console.log("Servidor Rodando")}))
.catch((erro) => {console.log(erro)
    process.exit(1)
})