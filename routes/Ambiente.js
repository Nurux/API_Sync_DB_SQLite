const express = require('express');
const router = express.Router();

const { db } = require('../database/db');

const Login = require('../middleware/Mid_login');

router.get('/all/:id_project', Login, (req, res) => {
    const id = req.params.id_project

    if (!id) {
        return res.status(400).send({
            error: 'BAD_REQUEST'
        });
    }

    const verify_user = db.prepare("SELECT 1 FROM User_Project WHERE id_project = ? AND id_public_user = ?").get(id, req.usuario.id)

    if (!verify_user) {
        return res.status(403).json({ msg: 'Sem permissão para acessar este projeto' });
    }

    const select = db.prepare("SELECT * FROM Ambiente WHERE id_project = ?").all(id);

    return res.status(200).json({
        mensagem: 'Ambientes',
        resultado: select
    });

});

router.post('/cadastro', Login, (req, res) => {
    const { name, type, adress, password, id_project } = req.body?.evironmnet ?? {};

    if (!name || !password || !type || !adress || !id_project) {
        return res.status(400).json({
            erro: 'BAD REQUEST',
            msg: 'Body inválido'
        });
    }

    const verify_user = db.prepare("SELECT 1 FROM User_Project WHERE id_project = ? AND id_public_user = ?").get(id_project, req.usuario.id)

    if (!verify_user) {
        return res.status(403).json({ msg: 'Sem permissão para acessar este projeto' });
    }

    const insert = db.prepare('INSERT INTO Ambiente (name_environment, type_environment, adress_environment, password_environment, id_project) VALUES(?,?,?,?,?)')
    const result = insert.run(name, type, adress, password, id_project);

    return res.status(201).send({
        msg: 'Ambiente Cadastrado com Sucesso',
        resultado: result
    })

});

//Atualizar infos Ambiente
router.patch('/att_environment', Login, (req, res) => {
    const colunasPermitidas = {
        nome: 'name_environment',
        tipo: 'type_environment',
        endereco: 'adress_environment',
        senha: 'password_environment',
    };

    const body = req.body ?? {};
    const { id_environment, id_project } = body;

    if (!id_environment || !id_project) {
        return res.status(400).json({ msg: 'Informe os IDs do ambiente e do projeto' });
    }

    const verify_user = db.prepare("SELECT 1 FROM User_Project WHERE id_project = ? AND id_public_user = ?").get(id_project, req.usuario.id)

    if (!verify_user) {
        return res.status(403).json({ msg: 'Sem permissão para acessar este projeto' });
    }

    const campos = Object.entries(colunasPermitidas).filter(([campo]) => Object.hasOwn(body, campo));

    if (campos.length === 0) {
        return res.status(400).json({ msg: 'Informe pelo menos um campo para atualizar' });
    }

    const valores = campos.map(([campo]) => body[campo]);

    if (valores.some(valor => typeof valor !== 'string' || valor.trim() === '')) {
        return res.status(400).json({ msg: 'Os campos enviados devem ser textos não vazios' });
    }



    const set = campos.map(([, coluna]) => `${coluna} = ?`).join(', ');

    const result = db.prepare(`
        UPDATE Ambiente
        SET ${set}
        WHERE id_environment = ? AND id_project = ?
    `).run(...valores, id_environment, id_project);

    if (result.changes === 0) {
        return res.status(404).json({ msg: 'Ambiente não encontrado no projeto' });
    }

    return res.json({ msg: 'Ambiente atualizado com sucesso' });
});

//Excluir Ambiente
router.delete('/delete', Login, (req, res) => {
    const { id_project, id_environment } = req.body ?? {};

    if (!id_project || !id_environment) {
        return res.status(400).send({
            msg: 'BAD_REQUEST'
        })
    }

    const verify_user = db.prepare("SELECT 1 FROM User_Project WHERE id_project = ? AND id_public_user = ?").get(id_project, req.usuario.id)

    if (!verify_user) {
        return res.status(403).json({ msg: 'Sem permissão para acessar este projeto' });
    }

    const delet = db.prepare('DELETE FROM Ambiente WHERE id_environment = ? AND id_project = ?');

    try {
        const result = delet.run(id_environment, id_project);

        if (result.changes === 0) {
            return res.status(404).send({
                msg: 'NOT FOUND'
            });
        }

        return res.status(204).end()

    } catch (error) {
        console.log('[ERRO-INTERNO]\n' + error);

        return res.status(500).send({
            msg: 'Erro no Interno'
        })

    }

});

module.exports = router;