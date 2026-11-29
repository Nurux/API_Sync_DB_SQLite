function normalizarNomeParceiro(nome) {
    return nome.trim().toUpperCase()
}

function dataHoraAtual() {
    const formatoSaoPaulo = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });
    const partes = formatoSaoPaulo.formatToParts(new Date());
    const { year, month, day, hour, minute, second } = Object.fromEntries(
        partes.map(({ type, value }) => [type, value])
    );

    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

module.exports = { normalizarNomeParceiro, dataHoraAtual };