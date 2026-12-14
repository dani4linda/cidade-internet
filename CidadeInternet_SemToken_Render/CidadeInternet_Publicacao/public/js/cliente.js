const formSolicitacao = document.querySelector('#formSolicitacao');
const resultadoSolicitacao = document.querySelector('#resultadoSolicitacao');
const formConsulta = document.querySelector('#formConsulta');
const resultadoConsulta = document.querySelector('#resultadoConsulta');

formSolicitacao.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const dados = Object.fromEntries(new FormData(formSolicitacao));
  resultadoSolicitacao.textContent = 'Enviando solicitação...';

  try {
    const resposta = await fetch('/api/solicitacoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.erro);
    resultadoSolicitacao.innerHTML = `Solicitação enviada. Anote seu protocolo: <strong>${resultado.protocolo}</strong>`;
    formSolicitacao.reset();
  } catch (erro) {
    resultadoSolicitacao.textContent = erro.message || 'Não foi possível enviar. Tente novamente.';
  }
});

formConsulta.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const dados = new FormData(formConsulta);
  const protocolo = encodeURIComponent(dados.get('protocolo'));
  const email = encodeURIComponent(dados.get('email'));
  resultadoConsulta.textContent = 'Consultando...';

  try {
    const resposta = await fetch(`/api/consultar?protocolo=${protocolo}&email=${email}`);
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.erro);
    const data = new Date(resultado.data).toLocaleString('pt-BR');
    resultadoConsulta.textContent = `Serviço: ${resultado.servico} | Status: ${resultado.status} | Pedido em: ${data}`;
  } catch (erro) {
    resultadoConsulta.textContent = erro.message || 'Não foi possível consultar o pedido.';
  }
});
