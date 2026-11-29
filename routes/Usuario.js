const utils = require('../utils');

const argon2 = require('argon2');

const express = require('express');
const router = express.Router();

const { db } = require('../database/db');
const { randomUUID } = require('crypto');

const Login = require('../middleware/Mid_login');

//Lista todos os usuarios
router.get('/todos', Login, (req, res) => {
    const usuarios = db.prepare('SELECT * FROM Usuario').all();

    res.json(usuarios);
});

//Lista o usuario pelo id_publico
router.get('/:publicId', Login, (req, res) => {
    const usuario = db.prepare(`
        SELECT public_id, nome
        FROM Usuario
        WHERE public_id = ?
    `).get(req.params.publicId);

    if (!usuario) {
        return res.status(404).json({
            erro: 'Usuário não encontrado'
        });
    }

    res.json(usuario);
});

//Cadastra usuario
router.post('/cadastro', Login, async (req, res) => {
    try {
        const user_json = req.body.user;

        if (!user_json) {
            return res.status(400).json({
                erro: 'BAD REQUEST',
                msg: 'Body inválido'
            });
        }

        const { nome, senha } = user_json;

        if (!nome || !senha) {
            return res.status(400).json({
                erro: 'BAD REQUEST',
                msg: 'Nome e senha são obrigatórios'
            });
        }

        const publicId = randomUUID();

        // Gera o hash da senha
        const hash = await argon2.hash(senha, {
            type: argon2.argon2id
        });

        // Prepara o INSERT
        const insert = db.prepare(`
            INSERT INTO Usuario (public_id, nome, senha)
            VALUES (?, ?, ?)
        `);

        // Executa a inserção
        const result = insert.run(publicId, utils.normalizarNomeParceiro(nome), hash);

        return res.status(201).json({
            mensagem: 'Usuário criado com sucesso!',
            public_id: publicId,
            resultado: result.lastInsertRowid
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            erro: 'INTERNAL SERVER ERROR',
            msg: 'Erro ao cadastrar usuário'
        });
    }
});

//Atualizar um usuarios
router.put('/att_cadastro/:publicId', Login, async (req, res) => {
    const public_id = req.params.publicId;

    if (!public_id) {
        return res.status(400).json({
            erro: 'BAD REQUEST',
            msg: 'Body inválido (1)'
        });
    }

    const nome = req.body.nome;
    const senha = req.body.senha;

    if (!nome && !senha) {
        return res.status(400).json({
            erro: 'BAD REQUEST',
            msg: 'Body inválido'
        });
    }

    const valid_public_id = db.prepare("SELECT COUNT(*) AS OK FROM Usuario WHERE PUBLIC_ID = ?").get(public_id);

    if (valid_public_id.OK == 0) {
        return res.status(404).json({
            erro: 'Public_Id Invalido'
        });
    }

    let result = null;

    if (!nome) {
        // Gera o novo hash da senha
        const hash_novo = await argon2.hash(senha, {
            type: argon2.argon2id
        });

        const update = db.prepare("UPDATE Usuario SET SENHA = ? WHERE PUBLIC_ID = ?");

        result = update.run(hash_novo, public_id);
    } else if (!senha) {
        const update = db.prepare("UPDATE Usuario SET NOME = ? WHERE PUBLIC_ID = ?");
        
        result = update.run(utils.normalizarNomeParceiro(nome), public_id);
    } else {
        // Gera o novo hash da senha
        const hash_novo = await argon2.hash(senha, {
            type: argon2.argon2id
        });

        const update = db.prepare("UPDATE Usuario SET SENHA = ?, NOME = ? WHERE PUBLIC_ID = ?");

        result = update.run(hash_novo, utils.normalizarNomeParceiro(nome), public_id);
    }

    if (!result) {
        return res.status(500).send({
            error: 'Erro Interno'
        });
    }

    return res.status(201).json({
        mensagem: 'Usuário alterado com sucesso!',
        resultado: result.changes
    });



});

module.exports = router;