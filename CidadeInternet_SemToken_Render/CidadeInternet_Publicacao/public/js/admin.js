const formLoginAdmin = document.querySelector('#formLoginAdmin');
const mensagemAdmin = document.querySelector('#mensagemAdmin');
const painelLogin = document.querySelector('#painelLogin');
const painelSolicitacoes = document.querySelector('#painelSolicitacoes');
const listaSolicitacoes = document.querySelector('#listaSolicitacoes');
const botaoSair = document.querySelector('#botaoSair');

formLoginAdmin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const dados = Object.fromEntries(new FormData(formLoginAdmin));
  mensagemAdmin.textContent = 'Verificando acesso...';

  try {
    const resposta = await fetch('/api/admin/entrar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados)
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.erro);

    painelLogin.hidden = true;
    painelSolicitacoes.hidden = false;
    carregarSolicitacoes();
  } catch (erro) {
    mensagemAdmin.textContent = erro.message;
  }
});

async function iniciarPainel() {
  try {
    const resposta = await fetch('/api/admin/status');
    const estado = await resposta.json();
    if (estado.autenticado) {
      painelLogin.hidden = true;
      painelSolicitacoes.hidden = false;
      carregarSolicitacoes();
    }
  } catch (erro) {
    mensagemAdmin.textContent = 'Não foi possível verificar o acesso.';
  }
}

async function carregarSolicitacoes() {
  try {
    const resposta = await fetch('/api/admin/solicitacoes');
    const pedidos = await resposta.json();
    if (!resposta.ok) throw new Error(pedidos.erro);

    if (pedidos.length === 0) {
      listaSolicitacoes.innerHTML = '<p>Nenhuma solicitação recebida ainda.</p>';
      return;
    }

    listaSolicitacoes.innerHTML = pedidos.map(pedido => `
      <article class="pedido-admin">
        <div>
          <span class="categoria">${escapar(pedido.protocolo)}</span>
          <h3>${escapar(pedido.nome)}</h3>
          <p>${escapar(pedido.servico)} · ${escapar(pedido.telefone)}</p>
          <small>${escapar(pedido.email)}</small>
          <p>${escapar(pedido.mensagem || 'Sem mensagem adicional.')}</p>
        </div>
        <label class="status-pedido">Andamento
          <select data-id="${escapar(pedido.id)}">
            <option ${pedido.status === 'Recebida' ? 'selected' : ''}>Recebida</option>
            <option ${pedido.status === 'Em análise' ? 'selected' : ''}>Em análise</option>
            <option ${pedido.status === 'Concluída' ? 'selected' : ''}>Concluída</option>
          </select>
        </label>
      </article>
    `).join('');

    listaSolicitacoes.querySelectorAll('select[data-id]').forEach(select => {
      select.addEventListener('change', atualizarStatus);
    });
  } catch (erro) {
    listaSolicitacoes.textContent = erro.message || 'Não foi possível carregar os pedidos.';
  }
}

async function atualizarStatus(evento) {
  const id = evento.target.dataset.id;
  try {
    const resposta = await fetch(`/api/admin/solicitacoes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: evento.target.value })
    });
    const resultado = await resposta.json();
    if (!resposta.ok) throw new Error(resultado.erro);
    mensagemAdmin.textContent = resultado.mensagem;
  } catch (erro) {
    mensagemAdmin.textContent = erro.message;
    carregarSolicitacoes();
  }
}

function escapar(valor) {
  return String(valor).replace(/[&<>"']/g, letra => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[letra]);
}

botaoSair.addEventListener('click', async () => {
  await fetch('/api/admin/sair', { method: 'POST' });
  window.location.reload();
});

iniciarPainel();
