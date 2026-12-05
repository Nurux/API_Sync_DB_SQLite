const utils = require('../utils');

const argon2 = require('argon2');

const express = require('express');
const router = express.Router();

const { db } = require('../database/db');
const { randomUUID } = require('crypto');

const Login = require('../middleware/Mid_login');

//Lista todos os usuarios
router.get('/todos', Login, (req, res) => {
    const usuarios = db.prepare('SELECT public_id, nome FROM Usuario').all();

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
        const user_json = req.body?.user;

        if (!user_json) {
            return res.status(400).json({
                erro: 'BAD REQUEST',
                msg: 'Body inválido'
            });
        }

        const { nome, senha } = user_json;

        const textoPreenchido = valor => typeof valor === 'string' && valor.trim() !== '';

        if (!textoPreenchido(nome) || !textoPreenchido(senha)) {
            return res.status(400).json({
                msg: 'Nome e senha devem ser textos não vazios'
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

//Atualizar um usuario
router.patch('/att_cadastro/:publicId', Login, async (req, res) => {
    const colunas_permitidas = {
        nome: {
            coluna: 'nome',
            transformar: utils.normalizarNomeParceiro,
        },
        senha: {
            coluna: 'senha',
            transformar: senha => argon2.hash(senha, { type: argon2.argon2id }),
        },
    };

    const body = req.body ?? {};

    const public_id = req.params.publicId;

    if (!public_id) {
        return res.status(400).json({
            erro: 'BAD REQUEST',
            msg: 'Body inválido (1)'
        });
    }

    if (req.usuario.id !== req.params.publicId) {
        return res.status(403).json({ msg: 'Sem permissão para alterar este usuário' });
    }

    const campos = Object.entries(colunas_permitidas).filter(([campo]) => Object.hasOwn(body, campo));

    if (campos.length === 0) {
        return res.status(400).json({ msg: 'Informe pelo menos um campo para atualizar' });
    }

    for (const [campo] of campos) {
        const valor = body[campo];

        if (typeof valor !== 'string' || valor.trim() === '') {
            return res.status(400).json({ msg: `Campo inválido: ${campo}` });
        }
    }

    const valores = [];
    for (const [campo, { transformar }] of campos) {
        valores.push(await transformar(body[campo]));
    }

    const set = campos.map(([, { coluna }]) => `${coluna} = ?`).join(', ');

    const result = db.prepare(`
        UPDATE Usuario
        SET ${set}
        WHERE public_id = ?
    `).run(...valores, public_id);

    if (result.changes === 0) {
        return res.status(404).json({ msg: 'Usuario não encontrado' });
    }

    return res.status(200).json({
        msg: 'Usuário alterado com sucesso!',
        resultado: result.changes
    });


});

//Remove um usuario
router.delete('/dell/:publicId', Login, (req, res) => {
    const public_id = req.params.publicId;

    if (!public_id) {
        res.status(401).send({
            error: 'BAD REQUEST'
        });
    }

    if (req.usuario.id !== req.params.publicId) {
        return res.status(403).json({ msg: 'Sem permissão para excluir este usuário' });
    }

    const dell = db.prepare("DELETE FROM Usuario WHERE PUBLIC_ID = ?")

    try {
        const result = dell.run(public_id);

        if(result.changes === 0){
            return res.status(404).send({
                msg: "Usuario não encontrado, exclusão não foi concluida"
            });
        }

        return res.status(204).end();

    } catch (error) {
        return res.status(505).send({
            msg: 'Erro no Banco',
            content: error
        })
    }
})

module.exports = router;