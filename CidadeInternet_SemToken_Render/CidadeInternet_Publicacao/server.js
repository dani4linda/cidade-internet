require('dotenv').config();

const express = require('express');
const session = require('express-session');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const porta = process.env.PORT || 3000;
const arquivoDados = path.join(__dirname, 'data', 'solicitacoes.json');
const usuarioAdmin = process.env.ADMIN_USER || 'admin';
const senhaAdmin = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'Cidade@2026');
const segredoSessao = process.env.SESSION_SECRET || 'chave-local-da-cidade-internet';
const servicos = ['Internet residencial', 'Internet empresarial', 'Internet rural por fibra', 'Internet rural via rádio', 'Link dedicado'];
const tentativas = new Map();

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  name: 'cidade.sid',
  secret: segredoSessao,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 3
  }
}));
app.use(express.static(path.join(__dirname, 'public')));

function lerSolicitacoes() {
  try {
    return JSON.parse(fs.readFileSync(arquivoDados, 'utf8'));
  } catch (erro) {
    return [];
  }
}

function salvarSolicitacoes(lista) {
  fs.writeFileSync(arquivoDados, JSON.stringify(lista, null, 2));
}

function exigirAdmin(req, res, next) {
  if (!req.session.admin) {
    return res.status(401).json({ erro: 'Entre na área administrativa primeiro.' });
  }
  next();
}

function gerarProtocolo() {
  return 'CI-' + crypto.randomInt(100000, 999999);
}

app.get('/cliente', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cliente.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/api/status', (req, res) => {
  res.json({ funcionando: true });
});

app.post('/api/solicitacoes', (req, res) => {
  const nome = String(req.body.nome || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const telefone = String(req.body.telefone || '').trim();
  const servico = String(req.body.servico || '').trim();
  const mensagem = String(req.body.mensagem || '').trim().slice(0, 400);

  if (!nome || !/^\S+@\S+\.\S+$/.test(email) || !telefone || !servicos.includes(servico)) {
    return res.status(400).json({ erro: 'Preencha nome, e-mail, telefone e escolha um serviço.' });
  }

  const lista = lerSolicitacoes();
  const pedido = {
    id: crypto.randomUUID(),
    protocolo: gerarProtocolo(),
    nome,
    email,
    telefone,
    servico,
    mensagem,
    status: 'Recebida',
    data: new Date().toISOString()
  };

  lista.unshift(pedido);
  salvarSolicitacoes(lista);
  res.json({ mensagem: 'Solicitação registrada com sucesso.', protocolo: pedido.protocolo });
});

app.get('/api/consultar', (req, res) => {
  const protocolo = String(req.query.protocolo || '').trim().toUpperCase();
  const email = String(req.query.email || '').trim().toLowerCase();
  const pedido = lerSolicitacoes().find(item => item.protocolo === protocolo && item.email === email);

  if (!pedido) {
    return res.status(404).json({ erro: 'Não encontramos uma solicitação com esses dados.' });
  }

  res.json({
    protocolo: pedido.protocolo,
    servico: pedido.servico,
    status: pedido.status,
    data: pedido.data
  });
});

app.get('/api/admin/status', (req, res) => {
  res.json({ autenticado: Boolean(req.session.admin) });
});

app.post('/api/admin/entrar', (req, res) => {
  const chave = req.sessionID;
  const dadosTentativa = tentativas.get(chave) || { quantidade: 0, bloqueadoAte: 0 };

  if (Date.now() < dadosTentativa.bloqueadoAte) {
    return res.status(429).json({ erro: 'Acesso temporariamente bloqueado. Aguarde alguns minutos e tente novamente.' });
  }

  if (!senhaAdmin) {
    return res.status(503).json({ erro: 'A senha administrativa ainda não foi configurada no serviço.' });
  }

  const usuario = String(req.body.usuario || '');
  const senha = String(req.body.senha || '');

  if (usuario !== usuarioAdmin || senha !== senhaAdmin) {
    dadosTentativa.quantidade += 1;
    if (dadosTentativa.quantidade >= 5) {
      dadosTentativa.quantidade = 0;
      dadosTentativa.bloqueadoAte = Date.now() + 10 * 60 * 1000;
    }
    tentativas.set(chave, dadosTentativa);
    req.session.loginTentativa = true;
    return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });
  }

  tentativas.delete(chave);
  req.session.regenerate((erro) => {
    if (erro) {
      return res.status(500).json({ erro: 'Não foi possível iniciar sua sessão. Tente novamente.' });
    }

    req.session.admin = true;
    req.session.save((erroAoSalvar) => {
      if (erroAoSalvar) {
        return res.status(500).json({ erro: 'Não foi possível salvar seu acesso. Tente novamente.' });
      }
      res.json({ mensagem: 'Acesso administrativo liberado.' });
    });
  });
});

app.get('/api/admin/solicitacoes', exigirAdmin, (req, res) => {
  res.json(lerSolicitacoes());
});

app.patch('/api/admin/solicitacoes/:id', exigirAdmin, (req, res) => {
  const statusPermitidos = ['Recebida', 'Em análise', 'Concluída'];
  const novoStatus = String(req.body.status || '');

  if (!statusPermitidos.includes(novoStatus)) {
    return res.status(400).json({ erro: 'Escolha um status válido.' });
  }

  const lista = lerSolicitacoes();
  const pedido = lista.find(item => item.id === req.params.id);

  if (!pedido) {
    return res.status(404).json({ erro: 'Solicitação não encontrada.' });
  }

  pedido.status = novoStatus;
  salvarSolicitacoes(lista);
  res.json({ mensagem: 'Status atualizado.' });
});

app.post('/api/admin/sair', exigirAdmin, (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('cidade.sid');
    res.json({ mensagem: 'Você saiu do painel.' });
  });
});

app.listen(porta, () => {
  console.log('Cidade Internet disponível em http://localhost:' + porta);
});
