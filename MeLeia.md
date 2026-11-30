 - CONTADOR DE DROP TABLE NO SQL: 4 - 

TABELA DE AVISO:

AVISOS DO LUIZ: 

- GLOBAL.CSS: Esse arquivo deve ser linkado a todas as páginas .html, pois ele possuí as configurações que todas as páginas devem ter.
- PASTA DE FOTOS: Essa pasta esta dentro da pasta do CSS (/css/fotos), e caso queira salvar alguma imagem coloque ela nessa pasta.
- PASTA DE FONTES: Essa pasta esta dentro da pasta do CSS (/css/fontes), e caso queira salvar alguma fonte coloque ela nessa pasta.

FIM DO AVISOS DO LUIZ

AVISOS DO GUSTAVO: 

-CRIE O ARQUIVO .ENV

DB_HOST=localhost
DB_USER=root
DB_PORT=3306
DB_NAME=CriticalReviews
JWT_SECRET= comando mencionado na linha 27 :/
CLOUDINARY_CLOUD_NAME=zxvuu95i
CLOUDINARY_API_KEY=734487522316168
CLOUDINARY_API_SECRET=srFi83kqx4zZqcUucQ73h86QraY

 - COMANDO JWT PRA COLOCAR NO TERMINAL:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

E VC PROVAVELMENTE TERÁ QUE FAZER OS DOWLOAD DO NPM JÁ Q O GIT NÃO GOSTA MT DO NODE_MODULES  
 - COMANDO PRO DOWNLOAD:
npm install express mysql2 bcrypt cookie-parser helmet jsonwebtoken dotenv multer cloudinary
pip install Flask python-dotenv matplotlib pandas scikit-learn



-SENHA do adm :()
-- senha = JLGMadmin321Critical
-- email = CriticalReviewADM@gmail.com

FIM DOS AVISOS DO GUSTAVO


Código do apagar js:

const bcrypt = require("bcrypt");
const mysql = require("mysql2/promise");
require("dotenv").config()

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    port: process.env.DB_PORT,
    password: "",
    database: process.env.DB_NAME
}

let senha = 'JLGMadmin321Critical';
let email = 'CriticalReviewADM@gmail.com';

async function consultar (sql, valores = []) {
    const conexao = await mysql.createConnection(dbConfig);
    try {
        const [resultado] = await conexao.execute(sql, valores);
        return resultado 
    } finally {
        await conexao.end()
    }
}
async function autenticarAdm(){
    const senhaHash = await bcrypt.hash(senha, 10)

    const sql = `
    INSERT INTO ADM (senhaHash, email) VALUES (?,?)
    `
    const resultado = await consultar(sql, [
        senhaHash.trim(),
        email.trim()
    ])
    console.log("Admin cadastrado com sucesso.")
    console.log("ID:", resultado.insertId);
}

autenticarAdm();